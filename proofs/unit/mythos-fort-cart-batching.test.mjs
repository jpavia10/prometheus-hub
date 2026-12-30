/* fort123: cart batching, multi-drop staging, parallel dispatch, and idle villager builder/hauler pool */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, CART } from "../../pillars/mythos/fort/js/haul.js";
import { sum } from "../../pillars/mythos/fort/js/goods.js";
import { FOOT, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { bring } from "../../pillars/mythos/fort/js/foreman.js";
import { inventoryAudit, pendingInflow, warehouseManifest } from "../../pillars/mythos/fort/js/inventory.js";

function makeWorld(list = []) {
  const w = {
    list,
    plot: { x0: 2125, y0: 2125 },
    camp: [2500.5, 2500.5],
    town: () => w.list,
    name: () => "",
    stack: () => 0,
    steps: () => 0,
    get: () => [],
    h: () => 0,
    top: () => 0,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
    paved: () => false,
  };
  return w;
}

const piece = (id, type, x, y) => ({
  id, owner: "joseph", type, x, y, rotation: 0, level: 1,
  ...(FOOT[type] ? { foot: footFor(type, 0) } : {}),
});

test("fort123: single cart batches multiple queued wall stretches up to CART=160 and multi-drops in one trip", () => {
  const w = makeWorld([]);
  const R = new Realm(w);
  R.res.stone = 600;
  const H = new Haul(R);
  // Queue 4 separate 1-tile stone walls (24 stone each = 96 stone total <= 160 CART cap)
  const ids = [];
  for (let i = 0; i < 4; i++) {
    const wall = piece(`wall_${i}`, "wall", 2504 + i * 2, 2500);
    const layIds = R.lay([{ up: wall }]);
    ids.push(layIds[0]);
  }
  assert.equal(H.carts(), 1, "starts with 1 cart");
  // Step once to trigger look & dispatch
  for (let i = 0; i < 6; i++) R.step(0.1);
  const carts = H.hands.filter((h) => h.cart && h.st !== "idle");
  assert.equal(carts.length, 1, "one cart dispatched");
  const cart = carts[0];
  assert.ok(Array.isArray(cart.drops) && cart.drops.length === 4, `expected 4 batched drops, got ${cart.drops && cart.drops.length}`);
  assert.equal(sum(cart.load), 96, "cart fills with total queued stone (4 * 24 = 96 <= 160)");
  assert.ok(sum(cart.load) <= CART, "never exceeds CART capacity");
  // Foreman bring() reports the batched cart for stop #3 as well as stop #1
  assert.match(bring(R, ids[2], R.works[ids[2]], "stone"), /cart/i, "foreman reports batched cart for downstream stop");
  // Run until all 4 walls are delivered and built
  for (let i = 0; i < 800; i++) {
    R.step(0.1);
    if (ids.every((id) => !R.works[id])) break;
  }
  assert.ok(ids.every((id) => !R.works[id]), "all 4 batched wall sites completed");
});

test("fort123: cancelling a mid-route stop in a multi-drop cart preserves exact resource conservation", () => {
  const w = makeWorld([]);
  const R = new Realm(w);
  R.res.stone = 400;
  const H = new Haul(R);
  const initialStone = R.res.stone;
  const wallA = piece("wa", "wall", 2506, 2500);
  const wallB = piece("wb", "wall", 2510, 2500);
  R.pay(R.worth(wallA)); const idA = R.lay([{ up: wallA }])[0];
  R.pay(R.worth(wallB)); const idB = R.lay([{ up: wallB }])[0];
  // Let cart load and start carrying
  for (let i = 0; i < 60; i++) {
    R.step(0.1);
    const c = H.hands.find((h) => h.cart);
    if (c && c.st === "carry") break;
  }
  const cart = H.hands.find((h) => h.cart);
  assert.equal(cart.st, "carry", "cart is carrying batched load");
  assert.equal(cart.drops.length, 2, "cart has 2 stops");
  // Cancel stop A while cart is en route
  R.cancel(idA);
  // Run until stop B finishes and leftover stone for A is returned home
  for (let i = 0; i < 800; i++) {
    R.step(0.1);
    if (!R.works[idB] && H.hands.every((h) => h.st === "idle") && H.heaps.length === 0) break;
  }
  assert.equal(R.works[idB], undefined, "remaining stop B completed");
  // Account for idle villagers' passive stone gathering over R.t seconds
  const gathered = (R.rate.stone || 0) * (Math.floor(R.t) / 60);
  assert.ok(Math.abs(R.res.stone - (initialStone - 24 + gathered)) < 0.25, `stone 100% conserved: got ${R.res.stone}, expected ${initialStone - 24 + gathered}`);
});

test("fort123: multiple idle carts and porters dispatch in parallel on the same tick", () => {
  const wh = piece("wh1", "warehouse", 2500, 2500);
  const h1 = piece("h1", "house", 2504, 2500);
  const h2 = piece("h2", "house", 2508, 2500);
  const w = makeWorld([wh, h1, h2]);
  const R = new Realm(w);
  R.res.stone = 2000; R.res.wood = 2000;
  const H = new Haul(R);
  assert.ok(H.carts() >= 2, "warehouse adds a second cart");
  // Create two large jobs (> 160 each) so both carts have work
  const b1 = piece("g1", "granary", 2514, 2500);
  const b2 = piece("g2", "granary", 2520, 2500);
  w.list.push(b1, b2);
  R.job(b1, "up"); R.job(b2, "up");
  // Single look tick (0.35s) should dispatch BOTH carts in parallel (not 1 per 0.42s)
  R.step(0.35);
  const activeCarts = H.hands.filter((h) => h.cart && h.st !== "idle");
  assert.equal(activeCarts.length, 2, "both carts dispatched in parallel on first tick");
});

test("fort123: builders split across ready sites in parallel when Haul is active", () => {
  const w = makeWorld([]);
  const R = new Realm(w);
  R.res.stone = 1000; R.res.wood = 1000;
  const H = new Haul(R);
  const s1 = piece("s1", "wall", 2503, 2500);
  const s2 = piece("s2", "wall", 2505, 2500);
  const id1 = R.lay([{ up: s1 }])[0];
  const id2 = R.lay([{ up: s2 }])[0];
  // Pre-stage materials so both sites are ready simultaneously
  R.works[id1].got = { ...R.works[id1].need };
  R.works[id2].got = { ...R.works[id2].need };
  R.step(0.1);
  assert.equal(R.works[id1].hands, 1, "builder 1 assigned to site 1");
  assert.equal(R.works[id2].hands, 1, "builder 2 assigned in parallel to site 2");
});

test("a wall queued during loading joins the outgoing cart, a held wall stays at the store",()=>{
  const R=new Realm(makeWorld()), H=new Haul(R);
  R.res.stone=600;
  const queue=i=>{ R.res.stone-=24; return R.lay([{up:piece("late"+i,"wall",2504+i*2,2500)}])[0]; };
  const first=queue(0);
  H.step(.1);
  const cart=H.hands.find(h=>h.cart);
  assert.equal(cart.st,"load");assert.equal(sum(cart.load),24);
  const more=queue(1), hold=queue(2);
  R.works[hold].held=1;
  for(let i=0; i<40&&cart.st==="load";i++)H.step(.1);
  assert.equal(cart.st,"carry");
  assert.deepEqual(cart.drops.map(d=>d.id),[first,more]);
  assert.equal(sum(cart.load),48);
  assert.equal(H.coming(more).stone,24);
  assert.equal(sum(H.coming(hold)),0);
  assert.equal(H.kept().stone,552);
});
test("a nearly full site reserves just the remaining headroom",()=>{
 const R=new Realm(makeWorld()),H=new Haul(R);
 R.res.stone=1000;
 const id=R.lay([{up:piece("heavy","wall",2504,2500)}])[0];
 const w=R.works[id];w.need={stone:900};w.got={stone:550};
 H.step(.1);assert.equal(H.coming(id).stone,10);
});

test("The only cart serves a funded build despite a continuous backlog of overdue yard pickups", () => {
  const house=piece("north","house",2529,2527);
  const R=new Realm(makeWorld([house]));
  const H=new Haul(R);
  R.peace=true;
  R.census();
  R.res.logs=0;
  const w=R.works[house.id]={k:"up",t:0,T:30,hands:0};
  H.bill(w,{logs:30,beams:78,planks:12,stone:60});
  // Three busy lumber yards, each more than half a minute's drive from camp.
  // Even after the first returns, at least one other pickup is overdue.
  for(let i=0;i<3;i++){
    const k="supply"+i;
    R.yards.set(k,{k,b:piece(k,"lumber",2465+i,2501),make:{},goods:{logs:350},x:2465+i,y:2501,old:31});
  }
  let picked=false,completed=false;
  for(let i=0;i<6000;i++){
    H.step(.1);
    assert.equal(H.hands.filter(h=>h.cart).length,1);
    if(H.hands.some(h=>h.cart&&h.of))picked=true;
    if(!sum(H.left(house.id,w))&&sum(w.got)===180)completed=true;
    if(completed&&picked)break;
  }
  assert.ok(picked,"the workplace queue must also receive service");
  assert.ok(completed,"the works must receive both loads despite older pickups");
  assert.deepEqual(w.got,w.need);
});

const now = 1e12;
function batchedWalls(state, count=2) {
  const R=new Realm(makeWorld(),null,now), H=new Haul(R);
  R.res.stone=400;
  const ids=Array.from({length:count},(_,i)=>{
    const wall=piece("paid"+i,"wall",2506+i*2,2500);
    R.pay(R.worth(wall));
    return R.lay([{up:wall}])[0];
  });
  H.step(.1);
  const c=H.hands.find(h=>h.cart);
  for(let i=0;i<600&&c.st!==state;i++)H.step(.1);
  assert.equal(c.st,state);
  assert.equal(c.drops.length,count);
  return {R,H,c,ids};
}
const reload = R=>{
  const save=JSON.parse(JSON.stringify(R.save(now)));
  const town=new Realm(makeWorld(),save,now);
  new Haul(town,save.heaps);
  return town;
};
const stone = R=>inventoryAudit(R).total.stone;

for (const phase of ["carry","drop"]) for (const ix of [0,1]) {
  test(`Cancel stop ${ix+1} during ${phase}, save and reload without losing a refund or cloning an order`,()=>{
    const {R,H,c,ids}=batchedWalls(phase);
    R.cancel(ids[ix]);
    const live=ids[1-ix];
    assert.equal(stone(R),400);
    const before=JSON.stringify([c.load,c.drops,c.st,R.res,R.works]);
    const reopened=reload(R);
    assert.equal(stone(reopened),400);
    assert.equal(reopened.res.stone,352);
    assert.equal(reopened.haul.heaps.length,1);
    assert.equal(reopened.haul.heaps[0].goods.stone,24);
    assert.deepEqual(Object.keys(reopened.works),[live]);
    assert.equal(pendingInflow(R,"stone"),24);
    const m=warehouseManifest(R).byId.get("camp");
    assert.deepEqual(m.outgoing.map(q=>[q.to,q.quantity]),[[live,24]]);
    assert.deepEqual(m.incoming.map(q=>[q.from,q.quantity]),[["return",24]]);
    assert.equal(JSON.stringify([c.load,c.drops,c.st,R.res,R.works]),before);
    for(const town of [R,reopened,reload(reopened)]){
      for(let i=0;i<1200&&(!town.works[live].got.stone||town.res.stone<376);i++)town.haul.step(.1);
      assert.equal(town.works[live].got.stone,24);
      assert.equal(town.res.stone,376);
      assert.equal(pendingInflow(town,"stone"),0);
      assert.equal(stone(town),400);
    }
  });
}

test("Gather at a full store preserves two canceled loads on the ground and the one surviving order at its site",()=>{
  const {R,H,ids}=batchedWalls("carry",3);
  R.cancel(ids[0]);R.cancel(ids[2]);
  R.cap.stone=R.res.stone+5;
  H.gather();H.gather();
  assert.equal(stone(R),400);
  assert.equal(R.res.stone,333);
  assert.equal(R.works[ids[1]].got.stone,24);
  assert.equal(H.heaps[0].goods.stone,43);
  assert.equal(stone(reload(R)),400);
  for(let i=0;i<100;i++)H.step(.1);
  assert.ok(H.hands.every(h=>h.st==="idle"),"leave the overflow until a store has space");
  R.cap.stone+=43;
  for(let i=0;i<800&&R.res.stone<376;i++)H.step(.1);
  assert.equal(R.res.stone,376);
  assert.equal(H.heaps.length,0);
  assert.equal(stone(R),400);
});

test("Cancel before pickup or cancel every stop on a loaded wagon without a double refund",()=>{
  for(const phase of ["load","carry"]){
    const {R,H,ids,c}=batchedWalls(phase);
    R.cancel(ids[1]);
    if(phase==="load")assert.deepEqual(H.save(),[]);
    R.cancel(ids[0]);
    assert.equal(c.st,phase==="load"?"idle":"back");
    assert.equal(stone(reload(R)),400);
    assert.equal(pendingInflow(R,"stone"),phase==="load"?0:48);
    H.gather();H.gather();
    assert.equal(R.res.stone,400);
    assert.equal(stone(R),400);
  }
});

test("A canceled palisade keeps its three timber types after the first stone drop, through reload and offline settlement",()=>{
  const R=new Realm(makeWorld(),null,now), H=new Haul(R);
  R.res.stone=400;
  const initial=inventoryAudit(R).total;
  const ids=["wall","palisade","wall"].map((k,i)=>{
    const b=piece("mixed"+i,k,2506+2*i,2500);
    R.pay(R.worth(b));
    return R.lay([{up:b}])[0];
  });
  for(let i=0;i<500&&!R.works[ids[0]].got.stone;i++)H.step(.1);
  const c=H.hands.find(h=>h.cart);
  assert.deepEqual(c.drops.map(d=>d.id),ids.slice(1));
  const refund={logs:4,beams:10,planks:6};
  R.cancel(ids[1]);
  assert.deepEqual(H.save().map(row=>row[2]),[refund]);
  assert.equal(pendingInflow(R,"wood"),20);
  assert.equal(pendingInflow(R,"stone"),0);
  assert.deepEqual(H.coming(ids[2]),{stone:24});
  const resumed=reload(R);
  for(const town of [R,resumed]){
    town.haul.settle();
    assert.deepEqual(inventoryAudit(town).total,initial);
    for(const k of Object.keys(refund))assert.equal(town.res[k],initial[k]);
    assert.equal(town.works[ids[2]].got.stone,24);
  }
});

test("A full store keeps a returning load after its final delivery, through unloading and a second save",()=>{
  const {R,H,c,ids}=batchedWalls("carry");
  R.cancel(ids[1]);
  R.cap.stone=R.res.stone;
  for(const state of ["back","put","idle"]){
    for(let i=0;i<500&&c.st!==state;i++)H.step(.1);
    assert.equal(c.st,state);
    assert.equal(R.works[ids[0]].got.stone,24);
    assert.equal(H.kept().stone,352);
    assert.equal(pendingInflow(R,"stone"),24);
    assert.deepEqual(H.save().map(row=>row[2]),[{stone:24}]);
    assert.equal(stone(reload(R)),400);
  }
  assert.equal(H.heaps[0].goods.stone,24);
});

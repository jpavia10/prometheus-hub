/* fort123: cart batching, multi-drop staging, parallel dispatch, and idle villager builder/hauler pool */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, CART } from "../../pillars/mythos/fort/js/haul.js";
import { sum } from "../../pillars/mythos/fort/js/goods.js";
import { FOOT, footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { bring } from "../../pillars/mythos/fort/js/foreman.js";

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

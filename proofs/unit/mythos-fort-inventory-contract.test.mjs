/* Priority Zero & NEON-FIX-02 regression suite: Shared Physical Inventory Contract,
   binding storage capacities, building completion gating, and single-entry conservation. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm, GOALS, HOLDS, RES, FINE, costOf } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Trades } from "../../pillars/mythos/fort/js/trades.js";
import { depots } from "../../pillars/mythos/fort/js/stockyard.js";
import { ALL, GOODS, WARES, WOOD, goodsOf, sum } from "../../pillars/mythos/fort/js/goods.js";
import { FOOT, footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";
import {
  CONTRACT_VERSION,
  STORAGE_CLASSES,
  CONTAINERS,
  COMMODITIES,
  IMPORT_TEMPLATES,
  registerCommodity,
  commoditySpec,
  packIntoContainers,
  effectiveBuilding,
  isBuildingActive,
  buildingCapacity,
  storeGoods,
  pendingInflow,
  inventoryAudit,
  allocateStorage
} from "../../pillars/mythos/fort/js/inventory.js";

let seq = 0;
const B = (type, x, y, o = {}) => ({
  id: "inv" + seq++,
  owner: "joseph",
  type,
  x,
  y,
  rotation: 0,
  level: 1,
  ...(FOOT[type] ? { foot: footFor(type, o.rotation || 0) } : {}),
  ...o
});

function world(blocks) {
  const w = {
    list: blocks,
    plot: { x0: 2125, y0: 2125 },
    camp: [2500, 2500],
    town: () => w.list,
    at: null,
    index() {
      const m = new Map();
      for (const b of w.list) {
        for (const [x, y] of tilesOf(b)) {
          const k = x + "," + y;
          const s = m.get(k);
          s ? s.push(b) : m.set(k, [b]);
        }
      }
      w.at = m;
      w.of = w.list;
    },
    get(x, y) {
      if (w.of !== w.list) w.index();
      return w.at.get(Math.floor(x) + "," + Math.floor(y)) || [];
    },
    name: (x, y) => {
      const s = w.get(x, y);
      return s.length ? s[s.length - 1].type : "";
    },
    wet: () => false,
    steep: () => false
  };
  return w;
}

test("shared inventory contract exposes canonical storage classes, containers, active commodities, and inactive import templates", () => {
  assert.match(CONTRACT_VERSION, /^1\./);
  for (const cls of ["yard_bulk", "warehouse_dry", "granary_grain", "granary_produce", "granary_preserved", "vault"]) {
    assert.ok(STORAGE_CLASSES[cls], cls);
  }
  for (const g of [...GOODS, ...WARES]) {
    const spec = commoditySpec(g);
    assert.equal(spec.active, true, g);
    assert.ok(CONTAINERS[spec.container], `${g} container ${spec.container}`);
    assert.ok(STORAGE_CLASSES[spec.storageClass], `${g} class ${spec.storageClass}`);
  }
  // Future imported commodity templates are schema-only (active: false), no invented routes or prices
  for (const imp of ["dried_fruit", "dates", "legumes", "oils", "spices", "textiles", "luxury_goods"]) {
    const spec = IMPORT_TEMPLATES[imp];
    assert.ok(spec, imp);
    assert.equal(spec.imported, true);
    assert.equal(spec.active, false);
    assert.equal(spec.price, undefined);
    assert.equal(spec.route, undefined);
  }
  // Container packing handles whole + partial fill cleanly
  const packed = packIntoContainers("wheat", 150);
  assert.equal(packed.container, "bin");
  assert.equal(packed.full, 2);
  assert.equal(packed.remainder, 30);
  assert.equal(packed.partialFill, 0.5);
  assert.equal(packed.totalContainers, 3);

  // Extensibility via registerCommodity preserves schema contract
  const custom = registerCommodity("test_olive_oil", {
    label: "olive oil",
    resource: "oils",
    storageClass: "granary_preserved",
    container: "amphora",
    imported: true,
    active: false
  });
  assert.equal(custom.unitsPerContainer, CONTAINERS.amphora.unitsPer);
  assert.equal(COMMODITIES.get("test_olive_oil").container, "amphora");
});

test("storage capacity, beds, carts, and depots are granted ONLY after construction completes", () => {
  const wh = B("warehouse", 2506, 2500, { level: 2 });
  const gr = B("granary", 2514, 2500, { level: 1 });
  const hs = B("house", 2520, 2500, { level: 1 });
  const w = world([wh, gr, hs]);
  const r = new Realm(w);
  const haul = new Haul(r);

  // Mark all three as under initial construction ("up"), move ("move"), and lay ("lay")
  r.works[wh.id] = { k: "up", t: 0, T: 60, hands: 0, eta: 0 };
  r.works[gr.id] = { k: "move", t: 0, T: 30, hands: 2, eta: 0 }; /* crew at work: no longer in use */
  r.works[hs.id] = { k: "lay", t: 0, T: 20, hands: 0, eta: 0 };
  r.census();

  assert.equal(isBuildingActive(r, wh), false);
  assert.equal(isBuildingActive(r, gr), false);
  assert.equal(isBuildingActive(r, hs), false);
  assert.equal(r.cap.wood, 900 * FINE, "unfinished warehouse grants zero wood cap");
  assert.equal(r.cap.food, 700, "unfinished granary grants zero food cap");
  assert.equal(r.beds, 9, "unfinished house grants zero beds; the nine camp beds remain");
  assert.equal(haul.carts(), 1, "unfinished warehouse grants zero extra carts");
  assert.equal(depots(r).length, 0, "unfinished warehouse excluded from depots");
  assert.equal(allocateStorage(r).warehouses.length, 0);
  assert.equal(allocateStorage(r).granaries.length, 0);

  // Upgrading ("grow") retains ONLY the previous level (wk.was), not the new level
  r.works[wh.id] = { k: "grow", t: 10, T: 60, was: { ...wh, level: 1 }, to: 2 };
  delete r.works[gr.id];
  delete r.works[hs.id];
  r.census();
  assert.equal(effectiveBuilding(r, wh).level, 1);
  assert.equal(r.cap.wood, 900 * FINE + HOLDS.warehouse.wood, "upgrading warehouse grants level-1 cap only");
  assert.equal(haul.carts(), 2, "upgrading warehouse grants level-1 cart only");

  // Completing upgrade grants level-2 cap
  delete r.works[wh.id];
  r.census();
  assert.ok(r.cap.wood > 900 * FINE + HOLDS.warehouse.wood);
  assert.equal(haul.carts(), 3);
  assert.equal(depots(r).length, 1);
});

test("binding caps prevent overflow from gain, goals, market sales, and offline trades while preserving legacy over-cap saves", () => {
  const mk = B("market", 2505, 2500, { level: 2 });
  const lm = B("lumber", 2515, 2500, { level: 1 });
  const w = world([mk, lm]);
  const r = new Realm(w);

  // Legacy over-cap save: wood is 5000 while cap.wood is 3600
  r.res.logs = 5000;
  r.res.beams = 0;
  r.res.planks = 0;
  const overBefore = r.res.wood;
  assert.ok(overBefore > r.cap.wood);
  assert.ok(r.audit().overflow.wood > 0);

  // Positive gain must NOT grow wood further above cap, nor silently delete existing over-cap stock
  r.gain(10);
  assert.equal(r.res.wood, overBefore, "over-cap wood does not grow and is not silently deleted");

  // Spending/draining lowers over-cap stock, and subsequent positive gain cannot push it back up above cap
  r.res.logs -= 200;
  const afterSpend = r.res.wood;
  r.gain(10);
  assert.equal(r.res.wood, afterSpend, "drained over-cap stock cannot refill back above cap");

  // Goals reward respects binding cap
  r.res.stone = r.cap.stone;
  const goalStone = GOALS.find((g) => g.id === "stone");
  storeGoods(r, goalStone.gift, { mode: "strict" });
  assert.equal(r.res.stone, r.cap.stone, "goal gift never overflows stone cap");

  // Market sell refuses when gold store is already full and never overflows gold cap
  r.res.gold = r.cap.gold;
  assert.match(r.trade("stone", -1), /gold store is full/);
  assert.equal(r.res.gold, r.cap.gold);
  r.res.gold = r.cap.gold - 1;
  const price = r.prices("stone"), stock = r.res.stone;
  assert.match(r.trade("stone", -1), /Make room/);
  assert.equal(r.res.stone, stock);
  assert.equal(r.res.gold, r.cap.gold-1);
  r.res.gold = r.cap.gold-price.sell;
  assert.equal(r.trade("stone",-1), "");
  assert.equal(r.res.stone, stock-price.n);
  assert.equal(r.res.gold, r.cap.gold);
  r.res.stone += 1;
  assert.match(r.trade("stone",1), /Make room/);
  assert.equal(r.res.gold, r.cap.gold);
  assert.equal(r.res.stone, stock-price.n+1);

  // Save/restore preserves over-cap legacy stock without silent deletion
  const saved = JSON.parse(JSON.stringify(r.save(1e12)));
  const r2 = new Realm(w, saved, 1e12);
  assert.ok(Math.abs(r2.res.wood - afterSpend) < 0.1, "legacy over-cap preserved across save/restore");
});

test("single-entry conservation: goods are accounted for in exactly one bucket across reservation, transit, staging, cancel, and full-store return", () => {
  const wh = B("warehouse", 2504, 2500, { level: 1 });
  const hs = B("house", 2514, 2500, { level: 1 });
  const w = world([wh, hs]);
  const r = new Realm(w);
  const haul = new Haul(r);
  new Trades(r);
  r.census();

  const initialWood = r.res.wood;
  const initialStone = r.res.stone;
  const cost = costOf("house", 1);

  // 1. Pay & bill a construction job: resources move from stored -> reserved (zero duplication, zero loss)
  assert.ok(r.pay(cost, 1, "house"));
  const wk = (r.works[hs.id] = { k: "up", t: 0, T: 60, hands: 0, eta: 0 });
  haul.bill(wk, goodsOf(cost, "house"));

  const a1 = r.audit();
  const totalWood1 = (a1.total.logs || 0) + (a1.total.beams || 0) + (a1.total.planks || 0);
  assert.ok(Math.abs(totalWood1 - initialWood) < 0.05, `wood conserved after bill: ${totalWood1} vs ${initialWood}`);
  assert.ok(Math.abs((a1.total.stone || 0) - initialStone) < 0.05, `stone conserved after bill: ${a1.total.stone} vs ${initialStone}`);
  assert.ok(sum(a1.reserved) > 0, "billed materials appear in reserved bucket");

  // 2. Move a carrier into transit ("carry"): goods move from reserved -> inTransit
  haul.hands.push({
    id: 99, cart: true, x: 2508, y: 2500, a: 0, st: "carry",
    w: hs.id, load: { stone: 20 }, drops: [{ id: hs.id, load: { stone: 20 }, yard: [2514, 2500] }],
    t: 0, s: 0, walked: 0
  });
  const a2 = r.audit();
  assert.equal(a2.inTransit.stone, 20);
  assert.ok(Math.abs((a2.total.stone || 0) - initialStone) < 0.05, "stone conserved in transit");

  // 3. Deliver 20 stone to site (staged) & remove carrier
  haul.hands = [];
  wk.got.stone = 20;
  const a3 = r.audit();
  assert.equal(a3.staged.stone, 20);
  assert.ok(Math.abs((a3.total.stone || 0) - initialStone) < 0.05, "stone conserved when staged");

  // 4. Cancel construction: reserved returns to stored, staged becomes a ground heap — zero loss!
  haul.drop(hs.id, wk, hs);
  delete r.works[hs.id];
  const a4 = r.audit();
  assert.ok(Math.abs((a4.total.stone || 0) - initialStone) < 0.05, "stone conserved after cancel");
  assert.equal(a4.heaps.stone, 20, "delivered site goods moved to ground heap");

  // 5. Full store during carrier unload ("put") conserves excess as heap instead of deleting
  r.res.stone = r.cap.stone;
  const beforeFull = r.audit().total.stone;
  haul.hands.push({
    id: 100, cart: true, x: 2504, y: 2500, a: 0, st: "put",
    load: { stone: 15 }, t: 0.05, s: 0, walked: 0
  });
  haul.step(0.1);
  assert.equal(r.res.stone, r.cap.stone, "store did not overflow");
  const afterFull = r.audit();
  assert.ok(Math.abs(afterFull.total.stone - (beforeFull + 15)) < 0.05, "excess stone preserved in heap instead of deleted");

  // 6. Offline settle() preserves un-storable heaps and respects cap
  haul.settle();
  assert.equal(r.res.stone, r.cap.stone);
  assert.ok(haul.heaps.some((h) => h.goods.stone >= 15), "un-storable heap survives settle() without silent deletion");
});

test("allocateStorage partitions goods and food varieties deterministically across multiple warehouses, granaries, vaults, camp, and overflow", () => {
  const w1 = B("warehouse", 2504, 2500, { level: 1 });
  const w2 = B("warehouse", 2512, 2500, { level: 3 });
  const g1 = B("granary", 2520, 2500, { level: 1 });
  const g2 = B("granary", 2528, 2500, { level: 2 });
  const bk = B("bank", 2536, 2500, { level: 1 });
  const w = world([w1, w2, g1, g2, bk]);
  const r = new Realm(w);
  new Haul(r);
  r.census();

  r.res.logs = 400;
  r.res.beams = 250;
  r.res.planks = 150;
  r.res.stone = 1200;
  r.res.iron = 300;
  r.res.food = 600;
  r.larder = { wheat: 250, fruit: 150, fish: 120, honey: 80 };
  r.res.gold = 950;

  const alloc = allocateStorage(r);
  assert.equal(alloc.warehouses.length, 2);
  assert.equal(alloc.granaries.length, 2);
  assert.equal(alloc.vaults.length, 1);

  // Exact integer conservation across buildings + camp + overflow for every commodity
  for (const g of ["logs", "beams", "planks", "stone", "iron", "food", "gold"]) {
    const sumBuildings = [...alloc.warehouses, ...alloc.granaries, ...alloc.vaults]
      .reduce((a, s) => a + (s.goods[g] || 0), 0);
    const totalAlloc = sumBuildings + (alloc.camp.goods[g] || 0) + (alloc.overflow[g] || 0);
    assert.equal(totalAlloc, Math.floor(alloc.kept[g]), `exact integer conservation for ${g}`);
  }

  // Higher-level warehouse receives more stone than level-1 warehouse
  assert.ok((alloc.warehouses[1].goods.stone || 0) > (alloc.warehouses[0].goods.stone || 0));

  // Granaries receive exact larder food varieties and packed containers
  const totalWheat = alloc.granaries.reduce((a, g) => a + (g.larder.wheat || 0), 0) + (alloc.camp.larder.wheat || 0);
  const totalHoney = alloc.granaries.reduce((a, g) => a + (g.larder.honey || 0), 0) + (alloc.camp.larder.honey || 0);
  assert.equal(totalWheat, 250);
  assert.equal(totalHoney, 80);
  assert.equal(alloc.granaries[0].containers.wheat.container, "bin");
  assert.equal(alloc.granaries[0].containers.honey.container, "barrel");
});

test("looking at mismatched or fractional stores is read-only, including the mixed reservation", () => {
  const w = B("warehouse",2505,2500), g = B("granary",2512,2500);
  const r = new Realm(world([w,g]));
  new Haul(r);
  r.census();
  r.res.food = 48.9;
  r.larder = {wheat:29,rye:18,oats:12};
  r.works.awaiting = {need:{food:6},got:{}};
  const snapshot = () => JSON.stringify([r.res,r.larder,r.haul.kept(),r.works]);
  const before = snapshot();
  r.pantry = () => assert.fail("reading a shelf must not adjust the larder");
  const loc = r.storage();
  assert.equal(loc.food.count,54);
  assert.equal(loc.granaries[0].larder.reserved,6);
  assert.equal(sum(loc.granaries[0].larder),54);
  assert.equal(r.audit().reserved.food,6);
  assert.deepEqual(r.storage(),loc);
  assert.equal(snapshot(),before);
});

test("partial collection and a full granary preserve the exact remaining crop varieties", () => {
  const r = new Realm(world([]));
  const h = new Haul(r);
  r.census();
  r.res.food = r.cap.food-21;
  r.larder = {bread:r.res.food};
  const kept = r.res.food;
  const crops = {wheat:19,rye:11,oats:10};
  assert.equal(h.receive({food:40},crops,null,2503,2500).food,21);
  assert.deepEqual(r.larder,{bread:kept,wheat:19,rye:2});
  assert.deepEqual(h.heaps[0].kinds,{rye:9,oats:10});
  assert.equal(r.audit().total.food,kept+40);
  h.settle();
  assert.equal(r.res.food,r.cap.food);
  assert.equal(h.heaps[0].goods.food,19);
  r.res.food -= 19;
  r.larder.bread -= 19;
  h.settle();
  assert.deepEqual(r.larder,{bread:kept-19,wheat:19,rye:11,oats:10});
  assert.equal(h.heaps.length,0);
});

test("multiple producers cannot overbook a last fraction of space, including cargo on its way back", () => {
  const r = new Realm(world([]));
  const h = new Haul(r);
  r.census();
  r.res.stone = r.cap.stone-4.25;
  h.hands.push({st:"back",load:{stone:3}});
  h.heap(2504,2500,{stone:1});
  r.yards = new Map([1,2,3,4].map(id=>[id,{b:{id,type:"quarry"},make:{stone:5},goods:{}}]));
  r.made.stone = r.rate.stone = 20;
  r.gain(1);
  assert.equal(pendingInflow(r,"stone"),4.25);
  assert.equal(r.audit().production.stone,.25);
  r.gain(1);
  assert.equal(r.audit().total.stone,r.cap.stone);
});

test("the last warehouse slot cannot be allocated once to each kind of wood", () => {
  const a=B("warehouse",2504,2500), b=B("warehouse",2512,2500);
  const r = new Realm(world([a,b]));
  new Haul(r);
  r.census();
  const limit = buildingCapacity(a).res.wood;
  r.res.logs = 1;
  r.res.beams = 1;
  r.res.planks = 2*limit-2;
  const locations = r.storage();
  for(const s of locations.warehouses)
    assert.equal(WOOD.reduce((n,g)=>n+(s.goods[g]||0),0),limit);
  for(const g of WOOD)
    assert.equal(locations.warehouses.reduce((n,s)=>n+(s.goods[g]||0),0),r.res[g]);
});

test("live store manifests track the reserved, collected and returning parts of an order once", async()=>{
  const {warehouseManifest,snapshotEconomy}=await import("../../pillars/mythos/fort/js/inventory.js");
  const w=B("warehouse",2503,2500), r=new Realm(world([w])),h=new Haul(r);
  r.census();
  r.res.stone=400;
  r.res.cloth=15;
  r.works.order={need:{stone:35},got:{},t:0,T:60};
  const wagon={id:18,cart:true,w:"order",st:"load",load:{stone:35},from:[2503,2500,w.id]};
  h.hands.push(wagon);
  const at=()=>warehouseManifest(r).byId.get(w.id);
  const before=snapshotEconomy(r);
  assert.equal(before.buckets.reserved.stone,35);
  assert.equal(at().reserved.stone,35);
  assert.deepEqual(at().outgoing,[]);
  const cloth=Object.values(at().bays).flat().find(g=>g.commodity==="cloth");
  assert.equal(cloth.totalContainers,2);
  assert.equal(cloth.partialUnits,3);
  wagon.st="carry";
  assert.equal(at().outgoing[0].quantity,35);
  assert.equal(at().reserved.stone,undefined);
  assert.deepEqual(snapshotEconomy(r).total,before.total);
  delete r.works.order;
  Object.assign(wagon,{w:null,st:"back",store:w.id});
  assert.equal(at().incoming[0].quantity,35);
  assert.equal(at().outgoing.length,0);
  assert.deepEqual(snapshotEconomy(r).total,before.total);
});

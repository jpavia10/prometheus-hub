import test from "node:test";
import assert from "node:assert/strict";
import { Realm, costOf } from "../../pillars/mythos/fort/js/realm.js";
import {
  CONTRACT_VERSION,
  COMMODITIES,
  commoditySpec,
  warehouseManifest,
  warehouseView,
  snapshotEconomy,
  verifyConservation,
  storeGoods
} from "../../pillars/mythos/fort/js/inventory.js";

function makeWorld(blocks = []) {
  const byCoord = new Map();
  for (const b of blocks) {
    const k = `${b.x},${b.y}`;
    const arr = byCoord.get(k) || [];
    arr.push(b);
    byCoord.set(k, arr);
  }
  return {
    plot: { x0: 2450, y0: 2450, x1: 2550, y1: 2550 },
    camp: [2500, 2500],
    town: () => blocks,
    name: () => null,
    bigAt: () => null,
    stack: () => [],
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    wet: () => false,
    steep: () => false,
    get: (x, y) => byCoord.get(`${x},${y}`) || [],
    grade: () => 1,
    loft: () => 0,
  };
}

test("Priority 1: every registered commodity has authoritative storageClass, container, parcelForm, bay, and capacityCost", () => {
  assert.equal(CONTRACT_VERSION, "1.1.0");
  assert.ok(COMMODITIES.size >= 40, "Full commodity registry populated");
  for (const [id, spec] of COMMODITIES.entries()) {
    assert.ok(typeof spec.storageClass === "string" && spec.storageClass.length > 0, `${id} missing storageClass`);
    assert.ok(typeof spec.container === "string" && spec.container.length > 0, `${id} missing container`);
    assert.ok(typeof spec.parcelForm === "string" && spec.parcelForm.length > 0, `${id} missing parcelForm`);
    assert.ok([0, 1, 2, 3].includes(spec.bay), `${id} invalid bay: ${spec.bay}`);
    assert.ok(spec.unitsPerContainer > 0, `${id} invalid unitsPerContainer`);
    assert.ok(spec.capacityCost > 0, `${id} invalid capacityCost`);
  }
  assert.equal(commoditySpec("firewood").capacityCost, 0.25);
  assert.equal(commoditySpec("wheat").bay, 0);
  assert.equal(commoditySpec("iron").bay, 1);
  assert.equal(commoditySpec("cloth").bay, 2);
  assert.equal(commoditySpec("beams").bay, 3);
});

test("Priority 1: warehouseManifest exposes deterministic per-warehouse allocation, reservations, incoming/outgoing, overflow, and bay containers", () => {
  const blocks = [
    { id: "w1", type: "warehouse", level: 2, x: 2500, y: 2500 },
    { id: "w2", type: "warehouse", level: 1, x: 2510, y: 2500 },
    { id: "g1", type: "granary", level: 2, x: 2500, y: 2510 },
  ];
  const R = new Realm(makeWorld(blocks));
  R.res.logs = 120;
  R.res.beams = 200;
  R.res.planks = 80;
  R.res.stone = 350;
  R.res.iron = 90;
  R.res.cloth = 36;
  R.res.food = 180;
  R.larder = { wheat: 100, bread: 50, cheese: 30 };

  // Attach synthetic active haul jobs (incoming to w1, outgoing from w2)
  R.haul = {
    kept: () => ({ ...R.res }),
    jobs: [
      { k: "in", g: "stone", n: 40, cart: true, from: { id: "q1" }, to: { id: "w1", type: "warehouse" } },
      { k: "out", g: "beams", n: 24, cart: true, from: { id: "w2", type: "warehouse" }, to: { id: "site1", type: "house" } },
    ]
  };

  // Call twice to assert strict determinism
  const m1 = warehouseManifest(R);
  const m2 = warehouseManifest(R);
  assert.deepEqual(m1.byId.get("w1").bays, m2.byId.get("w1").bays, "Bay layout must be strictly deterministic");

  const v1 = warehouseView(R, "w1");
  const v2 = warehouseView(R, "w2");
  const vg = warehouseView(R, "g1");
  assert.ok(v1 && v2 && vg);
  assert.equal(v1.incoming.length, 1);
  assert.equal(v1.incoming[0].commodity, "stone");
  assert.equal(v1.incoming[0].quantity, 40);
  assert.equal(v2.outgoing.length, 1);
  assert.equal(v2.outgoing[0].commodity, "beams");

  // Conservation across warehouses + camp + overflow for stone, iron, cloth, beams
  const sumAll = (g) => m1.buildings.reduce((a, b) => a + (b.stored[g] || 0) + (b.overflow[g] || 0), 0);
  assert.equal(sumAll("stone"), 350);
  assert.equal(sumAll("beams"), 200);
  assert.equal(sumAll("cloth"), 36);
  assert.equal(sumAll("iron"), 90);

  // Granary bay 0 preserves individual food varieties (wheat, bread, cheese)
  const granaryGoods = vg.bays[0].map((e) => e.commodity);
  assert.deepEqual(granaryGoods, ["bread", "cheese", "wheat"], "Sorted deterministic larder varieties in bay 0");
  assert.equal(vg.bays[0].find((e) => e.commodity === "wheat").parcelForm, "grain");
  assert.equal(vg.bays[0].find((e) => e.commodity === "cheese").parcelForm, "wheel");

  // Over-capacity inventory is preserved explicitly in overflow, never silently deleted
  R.res.stone = R.cap.stone + 250;
  const mOver = warehouseManifest(R);
  assert.equal(mOver.overflow.stone, 250, "Over-capacity stone tracked explicitly in overflow");
  const totalStoneOver = mOver.buildings.reduce((a, b) => a + (b.stored.stone || 0) + (b.overflow.stone || 0), 0);
  assert.equal(totalStoneOver, Math.floor(R.res.stone), "Zero silent deletion on overflow");
});

test("Priority 1: construction, upgrade, demolition, and save/reload conserve resources and commodity identities", () => {
  const blocks = [
    { id: "w1", type: "warehouse", level: 2, x: 2500, y: 2500 },
    { id: "g1", type: "granary", level: 1, x: 2506, y: 2500 },
  ];
  const now = Date.UTC(2026, 11, 29);
  const R = new Realm(makeWorld(blocks), null, now);
  R.res.logs = 160;
  R.res.beams = 240;
  R.res.planks = 120;
  R.res.stone = 400;
  R.res.iron = 80;
  R.res.cloth = 24;
  R.res.food = 150;
  R.larder = { wheat: 90, rye: 60 };

  // 1. Construction payment conserves exact paid delta
  const beforePay = snapshotEconomy(R);
  const houseCost = costOf("house", 1);
  assert.equal(R.pay(houseCost, 1, "house"), true);
  const afterPay = snapshotEconomy(R);
  const expectedPayDelta = {};
  for (const [k, v] of Object.entries(houseCost)) expectedPayDelta[k] = -v;
  const payCheck = verifyConservation(beforePay, afterPay, expectedPayDelta);
  assert.equal(payCheck.ok, true, `Construction payment drift: ${JSON.stringify(payCheck.diffs)}`);

  // 2. Demolition salvage refund conserves exact salvage delta
  const salvage = R.salvage(houseCost);
  const beforeRefund = snapshotEconomy(R);
  R.refund(salvage, 1);
  const afterRefund = snapshotEconomy(R);
  const refundCheck = verifyConservation(beforeRefund, afterRefund, salvage);
  assert.equal(refundCheck.ok, true, `Demolition refund drift: ${JSON.stringify(refundCheck.diffs)}`);

  // 3. storeGoods respects binding cap and never creates overflow on new inflows
  R.res.iron = R.cap.iron - 5;
  const resStore = storeGoods(R, { iron: 20 });
  assert.equal(resStore.accepted.iron, 5);
  assert.equal(resStore.overflow.iron, 15);
  assert.equal(R.res.iron, R.cap.iron);

  // 4. Save / reload preserves wood subtype identities, larder food varieties, and wares
  const saved = JSON.parse(JSON.stringify(R.save(now)));
  const R2 = new Realm(makeWorld(blocks), saved, now);
  assert.equal(Math.round(R2.res.logs), Math.round(R.res.logs));
  assert.equal(Math.round(R2.res.beams), Math.round(R.res.beams));
  assert.equal(Math.round(R2.res.planks), Math.round(R.res.planks));
  assert.equal(Math.round(R2.res.cloth), 24);
  assert.equal(Math.round(R2.larder.wheat), 90);
  assert.equal(Math.round(R2.larder.rye), 60);
});

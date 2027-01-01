/* Section 5 regression proofs: live Realm core-law wiring.
   Sebastian integration correction: Neon's delivered file was empty. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm, GOALS } from "../../pillars/mythos/fort/js/realm.js";
import { RECIPE } from "../../pillars/mythos/fort/js/trades.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";

let n = 0;
const B = (type, x, y, o = {}) => ({ id: "b" + n++, owner: "joseph", type, x, y, rotation: 0, level: 1, foot: footFor(type, o.rotation || 0), ...o });
function world(blocks) {
  const w = {
    list: blocks, plot: { x0: 2125, y0: 2125 }, town: () => w.list, at: null,
    name: () => "", get: () => [], stack: () => 0, steps: () => 0,
    h: () => 0, top: () => 0, climb: () => 0, wet: () => false, steep: () => false,
  };
  return w;
}

test("zero people means zero folk and strictly zero production rates", () => {
  const r = new Realm(world([B("lumber", 2510, 2500), B("quarry", 2520, 2500), B("sawmill", 2530, 2500)]));
  assert.equal(r.baseCampBeds, 9, "9 reconciled founding camp settlers work before the first home");
  assert.ok(r.folk > 0 && r.rate.wood > 0, "camp folk produce");
  r.baseCampBeds = 0; r.census(); /* camp dispersed: nobody left to work */
  assert.equal(r.beds, 0);
  assert.equal(r.folk, 0);
  for (const k of ["wood", "stone", "iron", "gold"]) assert.equal(r.rate[k], 0, k);
  const keys = ["wood", "stone", "iron", "gold", "logs", "beams", "planks"];
  const before = Object.fromEntries(keys.map((k) => [k, r.res[k]]));
  for (let i = 0; i < 600; i++) r.step(0.1);
  for (const k of keys) {
    assert.equal(r.res[k], before[k], `${k} changed with zero workers`);
  }
});

test("all 40 GOALS declare envoy-wagon arrival metadata", () => {
  assert.equal(GOALS.length, 40);
  for (const g of GOALS) {
    assert.equal(g.visibleArrival, true, g.id);
    assert.equal(g.arrivalKind, "envoy_wagon", g.id);
  }
});

test("goal payment emits an arrival event and records offmap origin", () => {
  const w = world([]);
  const r = new Realm(w);
  w.list.push(B("lumber", 2500, 2500));
  r.changed([w.list[0]]);
  const paid = r.goals();
  assert.deepEqual(paid.map((g) => g.id), ["wood"]);
  const arrival = r.events.find((e) => e.type === "arrival");
  assert.ok(arrival, "arrival event emitted");
  assert.equal(arrival.goalId, "wood");
  assert.equal(arrival.kind, "envoy_wagon");
  const created = r.originLedger.events.filter((e) => e.kind === "create" && e.originType === "offmap_arrival");
  assert.ok(created.length >= 1, "offmap arrival recorded in OriginLedger");
  assert.equal(created[0].originRef.eventId, "goal_wood");
});

test("Realm constructs opening/ledger/assignments and save/restore preserves them", () => {
  const w = world([B("house", 2500, 2500)]);
  const r = new Realm(w);
  assert.ok(r.originLedger);
  assert.ok(r.assignments);
  assert.ok(r.opening);
  assert.equal(r.opening.ledger, r.originLedger);
  assert.equal(r.openingObjectives.length, 4);
  r.opening.phase = "site_selection";
  const saved = JSON.parse(JSON.stringify(r.save()));
  assert.ok(saved.originLedger);
  assert.ok(saved.assignments);
  assert.ok(saved.opening, "opening state is saved");
  const b = new Realm(w, saved);
  assert.equal(b.opening.phase, "site_selection");
  assert.equal(b.opening.ledger, b.originLedger, "restored opening shares restored ledger");
  assert.equal(b.originLedger.checkConservation().ok, true);
});

test("workshop recipe table is the real 34-entry RECIPE map", () => {
  assert.equal(Object.keys(RECIPE).length, 34);
});

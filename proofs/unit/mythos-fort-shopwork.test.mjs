import test from "node:test";
import assert from "node:assert/strict";
import { batchClock, emitPlume, emitSparks, assignCrew, subtractStaged, stageWorkshopStock } from "../../pillars/mythos/fort/js/shopwork.js";
import { footFor } from "../../pillars/mythos/fort/js/pieces.js";

test("batchClock is pure read-only and gates active across pause, fire, instant, unstaffed, and idle", () => {
  const b = { id: "w-1", type: "weaver", level: 3 };
  const run = { need: { hemp: 12 }, out: { cloth: 10 }, t: 12, T: 24 };
  const y = { b, run };
  const before = structuredClone(y);

  const mkR = mode => ({
    stopped: { [b.id]: mode === "pause" },
    fires: { shut: () => mode === "fire" },
    instant: mode === "instant",
    trades: { pace: () => (mode === "unstaffed" ? 0 : 1) },
  });

  const act = batchClock(mkR("active"), y);
  assert.equal(act.active, true);
  assert.equal(act.progress, .5);
  assert.equal(act.product, "cloth");
  assert.equal(act.stop, "");

  for (const mode of ["pause", "fire", "instant", "unstaffed"]) {
    const c = batchClock(mkR(mode), y);
    assert.equal(c.active, false, mode);
    assert.ok(c.stop.length > 0, mode);
  }
  const idle = batchClock(mkR("active"), { b, run: null });
  assert.equal(idle.active, false);
  assert.equal(idle.progress, 0);
  assert.deepEqual(y, before);
});

test("emitPlume and emitSparks produce deterministic bounded particles", () => {
  const puffs = [], sparks = [];
  emitPlume((...a) => puffs.push(a), 1, 2, 3, .25, 4);
  emitSparks((...a) => sparks.push(a), "coalSpark", 0, 1, 0, .5, 5, .1, .2, .8);
  assert.equal(puffs.length, 4);
  assert.equal(sparks.length, 5);
  assert.ok(puffs.every(p => p.every(Number.isFinite) && p[3] > 0 && p[4] >= 0 && p[4] <= .42));
  assert.ok(sparks.every(s => s.slice(1).every(Number.isFinite) && s[5] >= 0));
  const sparks2 = [];
  emitSparks((...a) => sparks2.push(a), "coalSpark", 0, 1, 0, .5, 5, .1, .2, .8);
  assert.deepEqual(sparks, sparks2);
  emitSparks((...a) => sparks2.push(a), "coalSpark", 0, 1, 0, .5, 5, .1, .2, 0);
  assert.equal(sparks2.length, 5, "zero fade emits nothing");
});

test("assignCrew transforms local coords and refuses unstaffed, paused, or night states", () => {
  const b = { id: "s-1", type: "smithy", level: 2 };
  const person = { id: "p-1", w: b.id, age: 25 };
  const o = { x: 10, z: 20, h: 0, yaw: Math.PI / 2 };
  const R = { people: { age: p => p.age }, stopped: {}, fires: { shut: () => false } };
  const calls = [];
  const c = { part: (_k, f) => (f(person) ? person : null) };
  const put = (...a) => calls.push(a);

  const m = assignCrew(c, R, b, o, put, 0, "s-1/op", p => p.w === b.id, "bearded", [.1, .2, .3], .6, true);
  assert.ok(m && m.member === person);
  assert.equal(m(1, 0, 0, 33, .5, ["hammer"]), true);
  assert.equal(calls.length, 1);
  assert.ok(Math.abs(calls[0][1] - 10) < 1e-6 && Math.abs(calls[0][2] - 19) < 1e-6, "yaw=PI/2 maps (1,0)->(0,-1)");

  assert.equal(assignCrew(c, R, b, o, put, .95, "s-1/op", p => p.w === b.id), null);
  assert.equal(assignCrew(c, R, b, o, put, 0, "s-1/op", p => p.w === b.id, "man", undefined, .58, false), null);
});

test("stageWorkshopStock and subtractStaged conserve quantities without mutation", () => {
  const b = { id: "sh-1", type: "smithy", x: 2500, y: 2500, rotation: 0, level: 3, foot: footFor("smithy", 0) };
  const y = { b, goods: { tools: 7, arrows: 25, cloth: 3 } };
  const before = structuredClone(y);
  const specs = [
    { key: "tools", count: 4, place: (i, _n, put) => put("t", i * .1, .1, 0) },
    { key: "arrows", count: 2, unit: 10, place: (i, _n, put) => put("a", i * .1, 0, .2) },
    { count: 1, subtract: false, place: (_i, _n, put) => put("fuel", 0, 0, 0) },
  ];
  const laid = [];
  const S = {
    land: { heightAt: () => 0 },
    cam: { z: 100 },
    w: 1440,
    h: 900,
    project: () => [720, 450],
    laid: { heap: (_k, _s, fn) => fn((...a) => laid.push(a)) },
  };
  assert.equal(stageWorkshopStock(S, y, "smithy", "sh/", specs, "3"), true);
  assert.equal(laid.length, 7);
  assert.deepEqual(subtractStaged(y.goods, specs), { tools: 3, arrows: 5, cloth: 3 });
  assert.deepEqual(y, before);

  // Empty specs skip S.laid.heap completely
  let heaped = false;
  S.laid.heap = () => { heaped = true; };
  assert.equal(stageWorkshopStock(S, y, "smithy", "sh/", [{ key: "tools", count: 0, place: () => {} }]), true);
  assert.equal(heaped, false);
});

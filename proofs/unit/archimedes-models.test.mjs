// Archimedes · Workshop (V4.2): the two models behind "adjust a physical model, measure its response, compare two trials and reset".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const M = createRequire(import.meta.url)("../../pillars/archimedes/models.js");
const lever = (o) => M.clamp("lever", { ...M.defaults("lever"), ...o });
const screw = (o) => M.clamp("screw", { ...M.defaults("screw"), ...o });

test("the balance: torque, the effort that balances it and which way it tips follow the lever law", () => {
  const m = M.leverMeasure(lever({}));                              // 6 kg at 0.4, 2 kg at 1.8, beam 1 kg, pivot 0.8
  assert.equal(m.torque, -1.96);                                     // 9.81 × (6·-0.4 + 2·1.0 + 1·0.2)
  assert.equal(m.tips, "left");
  assert.equal(m.effortNeeded, 2.2);                                 // (2.4 - 0.2) / 1.0
  assert.equal(m.holdForce, 2);
  assert.equal(m.armRatio, 2.5);
  // with the effort the model asks for, it balances (6 kg at 0.4 and a light beam against 4 kg at 1.4: 6·0.4 = 4·0.6)
  const need = M.leverMeasure(lever({ beamM: 0, effortX: 1.4 })).effortNeeded;
  assert.equal(need, 4);
  assert.equal(M.leverMeasure(lever({ beamM: 0, effortX: 1.4, effortM: need })).tips, "balanced");
  const even = M.leverMeasure({ pivot: 1, loadM: 4, loadX: 0.5, effortM: 4, effortX: 1.5, beamM: 2 });
  assert.equal(even.tips, "balanced");
  assert.ok(even.trace.every((d) => d === 0));
  assert.equal(even.hit, null);
  // an effort on the load's side would have to push up
  assert.equal(M.leverMeasure(lever({ effortX: 0.2 })).effortNeeded, -1);
});

test("the balance's tilt: the heavier side goes down to the 15 degree stop, faster with more torque", () => {
  const a = M.leverMeasure(lever({})), b = M.leverMeasure(lever({ loadM: 12 }));
  assert.equal(a.trace[0], 0);
  assert.ok(a.trace.every((d) => d <= 0 && d >= -15));
  assert.equal(Math.min(...a.trace), -15);
  assert.ok(b.hit < a.hit);
  const r = M.leverMeasure(lever({ effortM: 8 }));
  assert.equal(r.tips, "right");
  assert.ok(r.trace.every((d) => d >= 0));
  assert.equal(a.trace.length, 91);                                   // every 1/30 s for 3 s
});

test("the screw: the bucket integral converges, is a fraction of the chamber, and vanishes when too steep", () => {
  const s = screw({});
  const coarse = M.bucket(s, { f: 72, s: 10, r: 10 }).v, fine = M.bucket(s, { f: 288, s: 40, r: 40 }).v;
  assert.ok(Math.abs(coarse - fine) / fine < 0.01);
  const m = M.screwMeasure(s);
  assert.ok(m.fill > 0 && m.fill < 1);
  assert.equal(m.lift, 2);                                            // 4 m at 30 degrees
  assert.ok(Math.abs(m.flowLmin - (3 * m.bucketL * 40)) / m.flowLmin < 0.01);   // blades × bucket × rpm
  assert.ok(Math.abs(m.power - 1000 * 9.81 * (m.flowLmin / 60000) * m.lift) < 1);
  // the condition pitch × tan(angle) < 2π × shaft radius
  const steep = M.screwMeasure(screw({ angle: 60, pitch: 3 }));
  assert.equal(steep.steep, true);
  assert.equal(steep.flowLmin, 0);
  // flow falls as the screw is raised (other settings fixed) and doubles with speed
  assert.ok(m.curve[0] > m.curve[20] && m.curve[20] > m.curve[40]);
  assert.ok(Math.abs(M.screwMeasure(screw({ rpm: 80 })).flowLmin - m.flowLmin * 2) <= 0.2);
  // the usual top speed for a 0.6 m screw: 50 / 0.6^(2/3)
  assert.equal(m.rpmLimit, Math.round((50 / Math.pow(0.6, 2 / 3)) * 10) / 10);
});

test("settings are clamped and snapped to the model's steps", () => {
  const s = M.clamp("screw", { angle: 75, radius: 0.33, blades: 7, rpm: "x" });
  assert.equal(s.angle, 60);
  assert.equal(s.radius, 0.35);
  assert.equal(s.blades, 3);
  assert.equal(s.rpm, 40);
  assert.equal(M.clamp("lever", { pivot: -2 }).pivot, 0.2);
});

test("trials record settings, what the model did and its response; compare shows what changed and the differences", () => {
  const a = M.trial({ id: "a", model: "screw", settings: screw({}), label: "30 degrees" }).trial;
  const b = M.trial({ id: "b", model: "screw", settings: screw({ angle: 40 }), label: "40 degrees" }).trial;
  assert.equal(a.response.length, 51);
  assert.ok(M.valid(a) && M.valid(b));
  const c = M.compare(a, b);
  assert.deepEqual(c.settings.filter((r) => r.changed).map((r) => r.k), ["angle"]);
  const flow = c.measures.find((r) => r.k === "flowLmin");
  assert.ok(flow.delta < 0);
  const l = M.trial({ id: "l", model: "lever", settings: lever({}) }).trial;
  assert.match(M.compare(a, l).error, /same model/);
  assert.match(M.trial({ model: "kite" }).error, /screw or the balance/);
});

test("import adds trials by id, never replaces, and refuses a damaged file whole", () => {
  const a = M.trial({ id: "a", model: "lever", settings: lever({}), label: "here" }).trial;
  const b = M.trial({ id: "b", model: "lever", settings: lever({ pivot: 1 }) }).trial;
  const p = M.plan([a], { schema: "archimedes-trials/1", trials: [{ ...a, label: "changed" }, b] });
  assert.deepEqual(p.add.map((t) => t.id), ["b"]);
  assert.equal(p.kept, 1);
  assert.match(M.plan([a], { schema: "x", trials: [] }).error, /isn't/);
  assert.match(M.plan([a], { schema: "archimedes-trials/1", trials: [{ ...b, response: ["x"] }] }).error, /complete/);
});

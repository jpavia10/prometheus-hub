// Elysium · Retreat (V4.2): the settings behind "choose a quiet view, control sound and motion, hide UI and restore it without a score".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const R = createRequire(import.meta.url)("../../pillars/elysium/retreat.js");

test("every view is a painted world with its depth and lights maps; every sound is a recorded loop in the hub", () => {
  for (const v of R.VIEWS) for (const s of ["", "_depth", "_lights"]) assert.ok(fs.existsSync(`art/worlds/world_${v.id}${s}.webp`), v.id + s);
  const takes = JSON.parse(fs.readFileSync("audio/town/takes.json", "utf8"));
  for (const s of R.SOUNDS) {
    assert.ok(fs.existsSync(`audio/town/${s.id}.webm`) && fs.existsSync(`audio/town/${s.id}.m4a`), s.id);
    assert.ok(!(s.id in takes), `${s.id} is a one-shot, not a loop`);
  }
  for (const m of R.MIXES) for (const id of Object.keys(m.layers)) assert.ok(R.SOUNDS.some((s) => s.id === id), m.id + ": " + id);
});

test("defaults: still under reduced motion, never sounding until asked", () => {
  const d = R.defaults(true), g = R.defaults(false);
  assert.equal(d.motion, "still");
  assert.equal(d.parallax, false);
  assert.equal(g.motion, "gentle");
  assert.equal(d.sound, false);
  assert.equal(R.motionSpeed("still"), 0);
});

test("clamp keeps known choices, drops unknown views, sounds and fields, and bounds levels", () => {
  const p = R.clamp({ view: "nowhere", motion: "spin", master: 3, layers: { river: 0.4, bogus: 1, birds: -2, rainLight: "0.33" }, score: 99, sound: "yes" }, false);
  assert.equal(p.view, "elysium");
  assert.equal(p.motion, "gentle");
  assert.equal(p.master, 1);
  assert.deepEqual(p.layers, { river: 0.4, rainLight: 0.33 });
  assert.equal(p.sound, false);
  assert.ok(!("score" in p));
  assert.deepEqual(Object.keys(p).sort(), ["layers", "light", "master", "mist", "mix", "motion", "parallax", "sound", "view"]);
});

test("a mix is recognised until one level changes, then it is your own", () => {
  const m = R.MIXES[1];
  assert.equal(R.mixOf({ ...m.layers }), m.id);
  assert.equal(R.mixOf({ ...m.layers, birds: 0.5 }), "own");
  assert.equal(R.mixOf({}), "own");
});

test("describe speaks in words: the view, the motion and what you hear; never a number", () => {
  const p = R.clamp({ view: "aether", motion: "still", layers: { fountain: 0.5, birds: 0.3 }, sound: true }, false);
  const d = R.describe(p);
  assert.deepEqual(d, { view: "Dawn over the valley", motion: "Still", sound: "fountain and birds" });
  assert.equal(R.describe({ ...p, sound: false }).sound, "silence");
  assert.ok(!/\d/.test(JSON.stringify(d)));
});

/* Mythos R26 + R27 together: a shrine's law is seen only while the world's own Time of day is not Night. Taking the
   bell by night is unseen and breaks nothing; by day the law is broken, named in a beat, and only its author's
   consequence follows. The world's day and night are its own track, never the real world's. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-15T12:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};
const edit = (w, path, raw) => { const r = M.commit(w, w.rev, M.proposeEdit(w, path, raw), { now: now() }); assert.ok(r.ok, r.error); return r.world; };

function shrine(time) {
  tick = 0;
  let w = M.createWorld({ id: "w-shrine-night", name: "Shrine", seed: 5, now: T0 }).world;
  for (const c of [
    { op: "addPlace", item: { id: "p-shrine", name: "Old Shrine" } },
    { op: "addItem", item: { id: "it-bell", name: "Silver Bell", qty: 1, holder: "Old Shrine" } },
    { op: "addKind", kind: { id: "k-order", label: "Order" } },
    { op: "addTrait", kind: "k-order", trait: { label: "Wrath", type: "int", min: 0, max: 9, default: 0 } },
    { op: "addEntity", entity: { id: "en-keepers", kind: "Order", name: "Keepers", place: "Old Shrine" } },
    { op: "addTrack", item: { id: "tk-time", name: "Time of day", kind: "cycle", every: 9, states: "Day\nNight" } },
    { op: "addLaw", item: { id: "lw-shrine", name: "Shrine Law", who: "Keepers", rule: "forbids", deeds: "taking from Old Shrine",
      witness: "Time of day is not Night", broken: "Keepers Wrath +2" } },
  ]) { const r = M.define(w, w.rev, c, { now: now(), registry: REG }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  w = edit(w, "at", "Old Shrine");
  return time === "Day" ? w : edit(w, "env.tk-time", time); /* a cycle starts at its first state */
}

test("by night the theft is unseen and breaks nothing; by day the law is broken and only its consequence follows", () => {
  const night = turn(shrine("Night"), "get the Silver Bell");
  assert.ok(night.p.story.some((b) => b.kind === "unseen"), "the unseen deed is named");
  assert.ok(!night.p.story.some((b) => b.kind === "breach"));
  assert.equal(night.w.entities[0].values.wrath, 0);

  const day = turn(shrine("Day"), "get the Silver Bell");
  const breach = day.p.story.find((b) => b.kind === "breach");
  assert.ok(breach && /Shrine Law/.test(breach.text), "the breach names the law");
  assert.equal(day.w.entities[0].values.wrath, 2);
  assert.deepEqual(M.verifyHistory(day.w), []);
});

test("the storyteller can neither declare the law broken nor turn the night by narration", () => {
  const w = shrine("Night");
  for (const e of ["Shrine Law is broken", "Time of day turns to Day"]) {
    const p = M.fromSuggestion(w, { narration: "The bell rings.", effects: [e] });
    assert.ok(!p.ok || p.changes.every((c) => !/^broke\.|^env\./.test(c.field)), `"${e}" must not change the world by saying so`);
  }
});

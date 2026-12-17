/* Mythos once-only events: an event marked "once" happens the first time it can and never again; the mark is recorded,
   so it previews, undoes and branches like any change. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-15T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
function world(once = true) {
  tick = 0;
  let w = M.createWorld({ id: "w-once", name: "Reed Fen", seed: 2, now: T0, fields: [{ label: "Eels", type: "int", min: 0, max: 9, default: 1 }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addPlace", item: { id: "p-hut", name: "Reed Hut", text: "Smoke." } });
  d({ op: "addPlace", item: { id: "p-pool", name: "Black Pool", text: "Still.", links: ["Reed Hut"] } });
  d({ op: "addEvent", item: { id: "ev-heron", title: "The heron", chance: 100, when: "at Black Pool", then: "Eels +1", ...(once ? { once: true } : {}) } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Reed Hut"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const turn = (w, a) => { const p = M.step(w, a); assert.ok(p.ok, (p.errors || []).join()); const r = M.commit(w, w.rev, p, { now: now() }); assert.ok(r.ok, r.error); return { w: r.world, p }; };
const heron = (p) => p.story.some((b) => /The heron/.test(b.text));

test("a once-only event happens the first time and never again; an ordinary one repeats", () => {
  let w = world(), t = turn(w, "go to Black Pool");
  assert.ok(heron(t.p) && t.p.changes.some((c) => c.field === "seen.ev-heron" && c.to === true));
  w = t.w; w = turn(w, "go to Reed Hut").w; t = turn(w, "go to Black Pool");
  assert.ok(!heron(t.p));
  assert.equal(t.w.values.eels, 2);
  let o = world(false); o = turn(o, "go to Black Pool").w; o = turn(o, "go to Reed Hut").w;
  assert.ok(heron(turn(o, "go to Black Pool").p));
});

test("undo, history and branches carry the mark; edits and removal forget it", () => {
  let w = turn(world(), "go to Black Pool").w;
  const u = M.undo(w, w.rev, { now: now() }); assert.ok(u.ok, u.error);
  assert.equal((u.world.marks || {}).seen, undefined);
  assert.deepEqual(M.verifyHistory(w), []);
  const b = M.branch(w, w.rev, { id: "w-once-b", now: now() }); assert.ok(b.ok, b.error);
  assert.deepEqual(b.world.marks.seen, ["ev-heron"]);
  const e = M.define(w, w.rev, { op: "updateEvent", id: "ev-heron", item: { title: "The heron", chance: 100, when: "at Black Pool", then: "Eels +1" } }, { now: now() });
  assert.ok(e.ok, e.error); assert.equal(e.world.marks.seen, undefined);
  const r = M.define(w, w.rev, { op: "removeEvent", id: "ev-heron" }, { now: now() });
  assert.ok(r.ok, r.error); assert.equal(r.world.marks.seen, undefined);
  assert.deepEqual(M.verifyHistory(r.world), []);
});

test("a damaged mark is refused, and a world with no once-only events hashes as before", () => {
  const w = turn(world(), "go to Black Pool").w;
  assert.equal(M.validateWorld({ ...w, marks: { ...w.marks, seen: ["ev-nope"] } }).ok, false);
  assert.equal(M.validateWorld({ ...w, events: w.events.map((e) => ({ ...e, once: "yes" })) }).ok, false);
  const plain = world(false);
  assert.ok(!JSON.stringify(plain).includes("seen"));
});

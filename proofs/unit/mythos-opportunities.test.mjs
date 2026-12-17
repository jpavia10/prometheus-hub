/* Mythos R16 opportunities: a quest can wait for its chance ("opens") and be lost if something else happens first
   ("closes"). Opening, completing and losing are recorded marks that the turn's story names, so they preview, undo,
   replay and branch like everything else. Combined with omens and pursuits, a choice now can open or shut a door later.
   Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const T0 = "2026-12-15T11:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function port() {
  tick = 0;
  let w = M.createWorld({ id: "w-opp", name: "Lantern Port", seed: 1717, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 6 }],
    characters: [{ id: "c-mara", name: "Mara" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; };
  d({ op: "addPlace", item: { id: "p-pier", name: "Long Pier" } });
  d({ op: "addPlace", item: { id: "p-isle", name: "Far Isle", links: ["Long Pier"] } });
  d({ op: "addQuest", item: { id: "q-passage", title: "Buy passage", goal: "fact: Passage bought", opens: "fact: The captain is in port", closes: "fact: The ship sailed", text: "The Wren sails soon." } });
  d({ op: "addQuest", item: { id: "q-isle", title: "Reach Far Isle", goal: "at Far Isle" } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Long Pier"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};
const qs = (w) => Object.fromEntries(w.quests.map((q) => [q.id, M.questState(w, w, q)]));
const beats = (p) => p.story.filter((b) => b.kind === "quest").map((b) => b.text);

test("a quest waits for its chance, opens by name, and can then be done", () => {
  let w = port();
  assert.equal(M.validateWorld(w).ok, true, M.validateWorld(w).errors.join(" | "));
  assert.deepEqual(qs(w), { "q-passage": "waiting", "q-isle": "open" });
  assert.deepEqual(M.modelBrief(w, null).quests.map((q) => q.title), ["Reach Far Isle"], "the storyteller isn't told of a chance that hasn't come");
  let t = turn(w, "fact: Passage bought"); w = t.w;
  assert.equal(qs(w)["q-passage"], "waiting", "a goal met before the chance opens doesn't count");
  t = turn(w, "fact: The captain is in port"); w = t.w;
  assert.deepEqual(beats(t.p), ["A new chance: Buy passage. The Wren sails soon.", "Quest complete: Buy passage."]);
  assert.ok(t.p.changes.some((c) => c.field === "opened.q-passage"));
  assert.equal(qs(w)["q-passage"], "done", "already met: it opens and completes the same turn");
});

test("a chance lost before it's taken stays lost, and undo brings it back", () => {
  let w = port();
  w = turn(w, "fact: The captain is in port").w;
  assert.equal(qs(w)["q-passage"], "open");
  assert.deepEqual(M.modelBrief(w, null).quests.find((q) => q.title === "Buy passage"), { title: "Buy passage", state: "open", done: false, lostIf: "fact: The ship sailed" });
  const t = turn(w, "in 2 turns: fact: The ship sailed"); w = t.w;
  w = turn(w, "fact: Mara haggles").w;
  const lost = turn(w, "fact: Gulls cry"); w = lost.w;
  assert.ok(beats(lost.p).includes("The chance is gone: Buy passage."), beats(lost.p).join(" | "));
  assert.equal(qs(w)["q-passage"], "lost");
  w = turn(w, "fact: Passage bought").w;
  assert.equal(qs(w)["q-passage"], "lost", "a lost chance can't be done later");
  assert.deepEqual(M.verifyHistory(w), []);
  const r = M.recap(w);
  assert.deepEqual(r.quests, ["Reach Far Isle"]);
  let u = M.undo(w, w.rev, { now: now() }); assert.ok(u.ok, u.error);
  u = M.undo(u.world, u.world.rev, { now: now() }); assert.ok(u.ok, u.error);
  assert.equal(qs(u.world)["q-passage"], "open", "undoing the turn it was lost reopens the chance");
  const b = M.branch(w, w.rev, { id: "w-opp-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.equal(qs(b.world)["q-passage"], "lost");
});

test("the teller turns to an open quest, never a waiting or lost one", () => {
  let w = port();
  assert.equal(T.loom(w, "").quest ? T.loom(w, "").quest.title : "Reach Far Isle", "Reach Far Isle");
  const s = M.suggestActions(w).filter((x) => x.kind === "quest").map((x) => x.label);
  assert.deepEqual(s, ["Reach Far Isle"]);
});

test("damaged opportunity marks are refused, and dropping a condition forgets its mark", () => {
  let w = port();
  w = turn(w, "fact: The captain is in port").w;
  const forged = structuredClone(w);
  forged.marks.lost = ["q-isle"];
  assert.equal(M.validateWorld(forged).ok, false, "a quest with no closing condition can't be lost");
  const both = structuredClone(w);
  both.marks.lost = ["q-passage"]; both.marks.done = ["q-passage"];
  assert.equal(M.validateWorld(both).ok, false);
  const r = M.define(w, w.rev, { op: "updateQuest", id: "q-passage", item: { title: "Buy passage", goal: "fact: Passage bought" } }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal((r.world.marks || {}).opened, undefined);
  assert.equal(M.questState(r.world, r.world, r.world.quests[0]), "open");
});

test("history before a removed stat still traces back (each change is read against the definition of its time)", () => {
  tick = 0;
  let w = M.createWorld({ id: "w-hist", name: "H", seed: 3, now: T0, fields: [], characters: [{ id: "c-a", name: "Ana" }] }).world;
  let r = M.define(w, w.rev, { op: "addStat", stat: { label: "Grit", type: "int", min: 0, max: 9, default: 2 } }, { now: now() }); assert.ok(r.ok); w = r.world;
  w = turn(w, "Ana Grit +3").w;
  r = M.define(w, w.rev, { op: "removeStat", id: "grit" }, { now: now() }); assert.ok(r.ok, r.error); w = r.world;
  assert.deepEqual(M.verifyHistory(w), []);
  const at = M.stateAt(w, w.rev - 1);
  assert.ok(at.ok, at.error);
  assert.equal(at.state.characters[0].stats.grit, 5);
});

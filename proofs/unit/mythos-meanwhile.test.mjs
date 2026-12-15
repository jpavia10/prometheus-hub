/* Mythos R15 Meanwhile: characters and codex entries pursue goals of their own between the party's turns. A pursuit acts
   only on its trigger and only through the world's own effects; every time it acts, the turn's story says who did what
   and toward which goal, and the changes sit in the same preview the player confirms. Undo takes them back. Nothing
   happens off-screen without a name on it. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T0 = "2026-12-15T10:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function harbor() {
  tick = 0;
  let w = M.createWorld({ id: "w-mean", name: "Tidewater", seed: 1616, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 5 }, { label: "Tolls raised", type: "boolean" }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-vey", name: "Vey" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; };
  d({ op: "addKind", kind: { id: "k-guild", label: "Guild" } });
  d({ op: "addTrait", kind: "k-guild", trait: { label: "Hold", type: "int", min: 0, max: 5, default: 1 } });
  d({ op: "addEntity", entity: { id: "e-chain", kind: "Guild", name: "Chainwardens" } });
  d({ op: "addAgenda", item: { id: "ag-chain", who: "Chainwardens", goal: "Own the harbor", when: "every 2 turns", then: "Chainwardens Hold +1", until: "Chainwardens Hold >= 3", text: "tighten their grip on the harbor chain" } });
  d({ op: "addAgenda", item: { id: "ag-toll", who: "Chainwardens", goal: "Raise the tolls", when: "Chainwardens Hold >= 3", then: "Tolls raised: yes; fact: The harbor toll doubled" } });
  d({ op: "addAgenda", item: { id: "ag-vey", who: "Vey", goal: "Pay off the debt", when: "every turn", then: "Coin -1; Vey remembers: paid a coin toward the debt", until: "Coin <= 2" } });
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p };
};
const meanwhile = (p) => p.story.filter((b) => b.kind === "meanwhile").map((b) => b.text);

test("a blank world has no pursuits, and older worlds keep their digest", () => {
  const w = M.createWorld({ id: "w-b", name: "B", seed: 1, now: T0, fields: [], characters: [] }).world;
  assert.equal(w.agendas, undefined);
  assert.ok(!/agendas|"over"/.test(M.canonical(w)));
});

test("pursuits act on their own triggers, by name, in the preview the player confirms", () => {
  let w = harbor();
  assert.equal(M.validateWorld(w).ok, true, M.validateWorld(w).errors.join(" | "));
  let t = turn(w, "fact: The fog lifts"); w = t.w;
  assert.deepEqual(meanwhile(t.p), ["Meanwhile, Vey pursues “Pay off the debt”."]);
  assert.equal(w.values.coin, 4);
  assert.deepEqual(M.memoriesOf(w, "Vey"), ["paid a coin toward the debt"]);
  t = turn(w, "fact: Gulls"); w = t.w;
  assert.ok(meanwhile(t.p).includes("Meanwhile, Chainwardens tighten their grip on the harbor chain."), meanwhile(t.p).join(" | "));
  assert.equal(w.entities[0].values.hold, 2);
  assert.ok(t.p.changes.some((c) => c.field === "ent.e-chain.hold"), "the pursuit's change is in the same preview");
  t = turn(w, "fact: Rain"); w = t.w;
  assert.equal(w.values.coin, 2);
  assert.ok(meanwhile(t.p).includes("Vey has what they were after: Pay off the debt."));
  assert.deepEqual(w.marks.over, ["ag-vey"]);
  t = turn(w, "fact: Wind"); w = t.w;
  assert.equal(w.values.coin, 2, "a pursuit that's over does nothing more");
  assert.ok(meanwhile(t.p).some((x) => /Chainwardens has what they were after: Own the harbor/.test(x)));
  assert.ok(meanwhile(t.p).some((x) => /Meanwhile, Chainwardens pursues “Raise the tolls”/.test(x)), "one pursuit's result can set off another's");
  assert.equal(w.values.tolls_raised, true);
  assert.ok(w.facts.includes("The harbor toll doubled"));
  assert.deepEqual(M.verifyHistory(w), []);
});

test("undo takes a pursuit's work back with the turn, and replay and branches agree", () => {
  let w = harbor();
  for (const a of ["fact: one", "fact: two", "fact: three"]) w = turn(w, a).w;
  const before = M.stateAt(w, w.rev - 1);
  assert.ok(before.ok);
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(u.world.values.coin, 3);
  assert.equal(((u.world.marks || {}).over || []).length, 0);
  assert.equal(M.digest(u.world), M.digest({ ...u.world, ...before.state }));
  const b = M.branch(w, w.rev, { id: "w-mean-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(b.world.marks.over, ["ag-vey"]);
  assert.equal(M.validateWorld(b.world).ok, true);
});

test("pursuits are checked like rules, and whoever pursues one can't vanish from under it", () => {
  const w = harbor();
  const bad = (c, re) => { const r = M.define(w, w.rev, c, { now: now() }); assert.equal(r.ok, false, c.op); assert.match(r.error, re); };
  bad({ op: "addAgenda", item: { who: "Nobody", goal: "x", when: "every turn", then: "Coin +1" } }, /no one called "Nobody"/);
  bad({ op: "addAgenda", item: { who: "Mara", goal: "x", when: "sometimes maybe", then: "Coin +1" } }, /isn't a condition/);
  bad({ op: "addAgenda", item: { who: "Mara", goal: "x", when: "every turn", then: "Gold +1" } }, /Mara's pursuit/);
  bad({ op: "removeCharacter", id: "c-vey" }, /Vey is pursuing "Pay off the debt"/);
  bad({ op: "removeEntity", id: "e-chain" }, /Chainwardens is pursuing/);
  const forged = structuredClone(w);
  forged.marks = { over: ["ag-ghost"] };
  assert.equal(M.validateWorld(forged).ok, false);
  const r = M.define(w, w.rev, { op: "removeAgenda", id: "ag-vey" }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal(r.world.agendas.length, 2);
});

test("the storyteller sees each pursuit, whose it is and whether it's over", () => {
  let w = harbor();
  for (const a of ["fact: one", "fact: two", "fact: three"]) w = turn(w, a).w;
  const brief = M.modelBrief(w, null);
  assert.deepEqual(brief.pursuits.map((x) => [x.who, x.goal, x.over]), [["Chainwardens", "Own the harbor", false], ["Chainwardens", "Raise the tolls", false], ["Vey", "Pay off the debt", true]]);
});

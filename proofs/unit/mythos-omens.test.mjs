/* Mythos omens: a consequence that comes due turns later ("in 3 turns: Hull -2"). It is kept as an ordinary recorded
   change (marks.due), so it is undone, replayed, branched, saved and validated like any other; when its turn comes it
   happens before rules and quests, says so in the story, and clears itself. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function world() {
  tick = 0;
  let w = M.createWorld({ id: "w-omen", name: "The Salt Drift", seed: 77, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }, { label: "Torches", type: "int", min: 0, max: 9, default: 3 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-ilo", name: "Ilo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Gulls and rope." } });
  d({ op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "Green water.", links: ["Gull Dock"] } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 1, min: -5, max: 5 } });
  d({ op: "addRule", item: { id: "ru-low", name: "Taking water", when: "Hull <= 5", then: "fact: The bilge is taking water", once: true } });
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, (p.errors || []).join(" | "));
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
};

test("something foretold waits its turns, then happens before the rules, says so, and clears itself", () => {
  let w = world();
  const p = M.step(w, "in 3 turns: Hull -3");
  assert.ok(p.ok, (p.errors || []).join(" | "));
  assert.ok(p.story.some((b) => b.kind === "omen" && /Foretold, in 3 turns: Hull -3/.test(b.text)), JSON.stringify(p.story));
  w = M.commit(w, w.rev, p, { now: now() }).world;
  assert.deepEqual(M.foretold(w).map((o) => [o.in, o.change]), [[3, "Hull -3"]]);
  w = turn(w, "look around");
  w = turn(w, "look around");
  assert.equal(w.values.hull, 8, "not yet");
  const due = M.step(w, "look around");
  assert.ok(due.story.some((b) => b.kind === "omen" && /As foretold: Hull -3/.test(b.text)), JSON.stringify(due.story));
  w = M.commit(w, w.rev, due, { now: now() }).world;
  assert.equal(w.values.hull, 5);
  assert.ok(w.facts.includes("The bilge is taking water"), "a rule reacts to what came due, the same turn");
  assert.deepEqual(M.foretold(w), []);
  assert.equal((w.marks && w.marks.due) === undefined || Object.keys(w.marks.due).length === 0, true);
  w = turn(w, "look around");
  assert.equal(w.values.hull, 5, "it happens once");
});

test("next turn, facts and memories can be foretold; each shows its change and turn in the history", () => {
  let w = world();
  w = turn(w, "in 1 turn: fact: The tide turns; in 2 turns: Ilo remembers: the reef sang");
  assert.equal(M.foretold(w).length, 2);
  const e = w.log[w.log.length - 1];
  assert.ok(e.changes.every((c) => /^due\./.test(c.field) && c.label === "Foretold" && c.from === ""), JSON.stringify(e.changes));
  w = turn(w, "look around");
  assert.ok(w.facts.includes("The tide turns"));
  w = turn(w, "look around");
  assert.deepEqual(M.memoriesOf(w, "Ilo"), ["the reef sang"]);
});

test("an omen inside a check lands only on that branch of the roll", () => {
  const w = world();
  const good = M.step(w, "check Torches vs 0 then in 2 turns: Hull +1 else in 2 turns: Hull -2");
  assert.ok(good.ok, (good.errors || []).join(" | "));
  const r = M.commit(w, w.rev, good, { now: now() }).world;
  assert.deepEqual(M.foretold(r).map((o) => o.change), ["Hull +1"]);
});

test("undo takes back what was foretold, and undoing the turn it came due puts it back", () => {
  let w = turn(world(), "in 1 turn: Hull -4");
  let u = M.undo(w, w.rev, { now: now() }); assert.ok(u.ok, u.error);
  assert.deepEqual(M.foretold(u.world), []);
  w = turn(w, "look around");
  assert.equal(w.values.hull, 4);
  u = M.undo(w, w.rev, { now: now() }); assert.ok(u.ok, u.error);
  assert.equal(u.world.values.hull, 8);
  assert.deepEqual(M.foretold(u.world).map((o) => o.change), ["Hull -4"], "the omen waits again");
});

test("replay is exact, a branch keeps the distance, and reload validates it", () => {
  const start = world();
  let w = start;
  w = turn(w, "in 4 turns: Hull -2");
  w = turn(w, "look around");
  const rp = M.replay(start, w.log);
  assert.ok(rp.ok, rp.error);
  assert.equal(M.digest(rp.world), M.digest(w));
  const b = M.branch(w, w.rev, { id: "w-omen-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(M.foretold(b.world).map((o) => [o.in, o.change]), [[3, "Hull -2"]]);
  let bw = b.world;
  for (let i = 0; i < 3; i++) bw = turn(bw, "look around");
  assert.equal(bw.values.hull, 6, "it lands on the branch three turns later, as it would have");
  assert.equal(w.values.hull, 8, "the original is untouched");
  const back = M.importWorld(JSON.stringify(w));
  assert.ok(back.ok, back.error);
});

test("bad omens are refused with a reason, and damaged ones are refused on load", () => {
  const w = world();
  const cases = [["in 0 turns: Hull -1", /1 to 50 turns/], ["in 60 turns: Hull -1", /1 to 50 turns/],
    ["in 2 turns: Sails -1", /no field called "Sails"/], ["in 2 turns: in 1 turn: Hull -1", /can't foretell another/],
    ["in 2 turns: Hull = lots", /./]];
  for (const [a, re] of cases) {
    const p = M.step(w, a);
    assert.equal(p.ok, false, a);
    assert.ok(p.errors.some((e) => re.test(e)), a + " → " + p.errors.join(" | "));
  }
  let full = w;
  full = turn(full, Array.from({ length: 12 }, () => "in 5 turns: Torches -1").join("; "));
  const over = M.step(full, "in 5 turns: Torches -1");
  assert.equal(over.ok, false); assert.ok(over.errors.some((e) => /Up to 12 things/.test(e)));
  const bad = JSON.parse(JSON.stringify(turn(w, "in 2 turns: Hull -1")));
  const id = Object.keys(bad.marks.due)[0];
  for (const v of ["soon", "9:Sails -1", "9:in 1 turn: Hull -1"]) {
    const x = JSON.parse(JSON.stringify(bad)); x.marks.due[id] = v;
    assert.equal(M.validateWorld(x).ok, false, v);
    assert.equal(M.importWorld(JSON.stringify(x)).ok, false, v);
  }
});

test("an AI storyteller sees what is foretold and the grammar to foretell", () => {
  const w = turn(world(), "in 2 turns: Mara and Ilo Trust -1");
  const brief = M.modelBrief(w, REG);
  assert.ok(brief.grammar.some((g) => /in <N> turns:/.test(g)), JSON.stringify(brief.grammar));
  assert.deepEqual(brief.foretold, [{ in: 2, change: "Mara and Ilo Trust -1" }]);
  const parsed = T.parse(JSON.stringify({ narration: "The gulls go quiet.", effects: ["in 2 turns: Hull -1"] }));
  assert.ok(parsed.ok, parsed.error);
  const s = T.tell(w, REG, parsed.suggestion || parsed.answer || parsed.value);
  assert.ok(s.ok, (s.errors || []).join(" | "));
  const r = M.commit(w, w.rev, s.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal(M.foretold(r.world).length, 2);
});

test("the storyteller lets a rushed failure come due later, and harder, and says why", () => {
  const w = world();
  const calm = T.loom(w, "Mara studies the reef");
  const rushed = T.loom(w, "Mara rushes across the reef");
  const ce = calm.effects.find((e) => /^(check|roll) /.test(e)), re = rushed.effects.find((e) => /^(check|roll) /.test(e));
  assert.doesNotMatch(ce, /in 2 turns/);
  assert.match(re, /else .*in 2 turns: (Hull|Torches) -2/, re);
  assert.ok(rushed.why.some((x) => /Rushing hides the cost/.test(x)), rushed.why.join(" | "));
  /* it goes through the engine; whichever way the roll falls, the world stays valid and replayable */
  const t = T.tell(w, REG, rushed);
  assert.ok(t.ok, (t.errors || []).join(" | "));
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  assert.ok(M.validateWorld(r.world).ok);
});

test("an omen whose turn has already passed (set by hand or carried in) lands on the very next turn", () => {
  let w = world();
  for (let i = 0; i < 3; i++) w = turn(w, "look around");
  const e = M.commit(w, w.rev, M.proposeEdit(w, "due.hand-1", "1:Hull -1"), { now: now() });
  assert.ok(e.ok, e.error);
  w = turn(e.world, "look around");
  assert.equal(w.values.hull, 7);
  assert.deepEqual(M.foretold(w), []);
});

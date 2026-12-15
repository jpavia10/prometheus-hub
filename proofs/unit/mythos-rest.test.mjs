/* Mythos R22 rest: a world can answer the party resting ("rest", "we make camp") with its own rules, pursuits and events,
   in the same order as any turn, each named in the story. Only a world that declares a rest trigger offers or reads the
   verb; anywhere else "rest" stays the story's own words and the world plays, hashes and records as before. And hand
   edits now keep the time of the happenings a world watches ("turns since …") the way a turn keeps them.
   Synthetic fixtures only. */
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

function defineAll(w, changes) {
  for (const c of changes) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p, entry: r.entry };
};
const edit = (w, path, raw) => {
  const p = M.proposeEdit(w, path, raw);
  assert.ok(p.ok, `${path}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p, entry: r.entry };
};
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);

/* Emberfall: a camp where the party can rest. Resting mends Breath (a rule with no line of its own), a scavenger band
   picks over the road while the party sleeps, and a dream may come only while resting. */
function ember() {
  tick = 0;
  let w = M.createWorld({ id: "w-ember", name: "Emberfall", seed: 31, now: T0,
    fields: [{ label: "Breath", type: "int", min: 0, max: 6, default: 2 }, { label: "Embers", type: "int", min: 0, max: 9, default: 0 }],
    characters: [{ id: "c-vey", name: "Vey" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-camp", name: "Ash Camp", text: "A ring of warm stones." } },
    { op: "addPlace", item: { id: "p-ridge", name: "Cinder Ridge", links: ["Ash Camp"] } },
    { op: "addKind", kind: { id: "k-band", label: "Band" } },
    { op: "addEntity", entity: { id: "en-scav", kind: "Band", name: "Scavengers" } },
    { op: "addRule", item: { id: "ru-mend", name: "Mending sleep", when: "on rest", then: "Breath +2" } },
    { op: "addRule", item: { id: "ru-road", name: "The climb", when: "every journey", then: "Breath -1", text: "The climb takes the breath." } },
    { op: "addAgenda", item: { id: "ag-scav", who: "Scavengers", goal: "strip the road", when: "every rest", then: "Embers +1", text: "pick over the road while the party sleeps" } },
    { op: "addEvent", item: { id: "ev-dream", title: "A warm dream", chance: 100, when: "when the party rests", then: "fact: Vey dreamed of a lit hearth" } },
  ]);
  return edit(w, "at", "Ash Camp").w;
}

test("a world with rest triggers answers a rest: rules, then pursuits, then events, each named", () => {
  let w = ember();
  assert.equal(M.readTrigger(w, "on rest").kind, "rest");
  for (const t of ["every rest", "after a rest", "when we make camp", "whenever the party rests", "on camp"]) assert.equal(M.readTrigger(w, t).kind, "rest", t);
  /* an ordinary turn draws no rest event and runs no rest rule */
  let t = turn(w, "fact: The wind turns");
  assert.deepEqual(t.p.changes, []);
  assert.deepEqual(beats(t.p, "event"), []);
  w = t.w;
  /* the rest: the action's beat, the rule (named, since it has no line), the pursuit, then the event */
  t = turn(w, "rest");
  assert.deepEqual(t.p.story.map((b) => b.kind), ["rest", "rule", "meanwhile", "event"]);
  assert.deepEqual(beats(t.p, "rest"), ["The party rests at Ash Camp."]);
  assert.deepEqual(beats(t.p, "rule"), ["Mending sleep, as the party rests."]);
  assert.deepEqual(beats(t.p, "meanwhile"), ["Meanwhile, Scavengers pick over the road while the party sleeps."]);
  assert.deepEqual(beats(t.p, "event"), ["A warm dream."]);
  assert.deepEqual(t.p.changes.map((c) => [c.field, c.from, c.to]), [["breath", 2, 4], ["embers", 0, 1]]);
  assert.equal(t.p.narration, "", "the rest is read, not narrated");
  assert.equal(t.w.turns, 2, "a rest is a turn: time passes");
  /* the other words for it */
  for (const a of ["we make camp for the night", "The party rests a while", "take a rest", "camp"]) assert.deepEqual(beats(M.step(t.w, a), "rest"), ["The party rests at Ash Camp."], a);
  /* resting with something else in the same turn is fine; resting on the road is not */
  assert.ok(M.step(t.w, "rest; fact: The stars are out").ok);
  const both = M.step(t.w, "go to Cinder Ridge; rest");
  assert.equal(both.ok, false);
  assert.match(both.errors.join(" | "), /can't rest and travel in the same turn/);
});

test("a rest previews without committing, undoes, replays, branches and verifies", () => {
  const start = ember();
  let w = start;
  const before = M.digest(w);
  const p = M.step(w, "rest");
  assert.equal(M.digest(w), before, "the preview changes nothing");
  assert.notEqual(p.digestAfter, before);
  let t = turn(w, "rest"); w = t.w;
  assert.deepEqual(t.entry.story.map((b) => b.kind), ["rest", "rule", "meanwhile", "event"]);
  t = turn(w, "go to Cinder Ridge"); w = t.w;
  assert.deepEqual(beats(t.p, "rule"), ["The climb takes the breath."], "journey rules still run on journeys, not on rests");
  assert.deepEqual(beats(t.p, "event"), [], "the dream comes only while resting");
  t = turn(w, "rest"); w = t.w;
  assert.deepEqual(beats(t.p, "rest"), ["The party rests at Cinder Ridge."]);
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(u.world.values.breath, w.values.breath - 2);
  assert.deepEqual(M.verifyHistory(u.world), []);
  const b = M.branch(w, w.rev - 1, { id: "w-ember-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(beats(M.step(b.world, "rest"), "rule"), ["Mending sleep, as the party rests."]);
});

test("a waiting event comes first; a storyteller can propose a rest but can't narrate one into being", () => {
  let w = ember();
  w = defineAll(w, [{ op: "addEvent", item: { id: "ev-fork", title: "A fork in the ash", chance: 100, when: "Embers >= 1", once: true, choices: [{ label: "Left", then: "fact: Left" }, { label: "Right", then: "fact: Right" }] } }]);
  w = turn(w, "Embers +1").w;
  assert.equal(w.marks.pending, "ev-fork");
  const p = M.step(w, "rest");
  assert.equal(p.ok, false);
  assert.match(p.errors.join(" | "), /First answer "A fork in the ash"/);
  assert.deepEqual(M.manifest(w, REG).verbs.map((v) => v.form), ["choose N"], "only the answer is offered while it waits");
  w = turn(w, "choose 1").w;
  const man = M.manifest(w, REG);
  assert.ok(man.verbs.some((v) => v.form === "rest"));
  const told = M.fromSuggestion(w, { narration: "The party rests.", effects: [] }, REG);
  assert.equal(told.ok, false, "a rest told as narration is set aside");
  assert.match(told.errors.join(" | "), /narration would change the world/);
  const asked = M.fromSuggestion(w, { narration: "The fire burns low.", effects: ["rest"] }, REG);
  assert.ok(asked.ok, (asked.errors || []).join(" | "));
  assert.deepEqual(beats(asked.proposal, "rest"), ["The party rests at Ash Camp."]);
  /* the brief and the offers say what a rest brings here, in the world's own words */
  assert.deepEqual(M.modelBrief(w, REG).rest, { does: "The party rests for one turn where it is, and the world answers.", brings: "Breath +2" });
  assert.deepEqual(M.suggestActions(w, 12).find((s) => s.kind === "rest"), { label: "Rest", action: "rest", kind: "rest", cost: "Breath +2" });
  assert.equal(M.restCost(w), "Breath +2");
});

test("only a world that answers a rest offers it: a blank world stays blank, and older worlds don't change meaning", () => {
  const blank = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0 }).world;
  const man = M.manifest(blank, REG);
  assert.deepEqual(man.verbs.map((v) => v.form), ["fact: <new fact>", "in <N> turns: <one change> (it happens then, not now)", "roll NdS[+M] [vs T then … else …]"]);
  assert.equal("rest" in M.modelBrief(blank, REG), false);
  assert.deepEqual(M.suggestActions(blank), []);
  const p = M.step(blank, "rest");
  assert.ok(p.ok);
  assert.equal(p.narration, "rest", "with nothing that answers a rest, it is the story's own word");
  assert.deepEqual(p.story, []);
  /* a world with places and journeys but no rest trigger is unchanged too */
  tick = 0;
  let w = M.createWorld({ id: "w-road", name: "Road", seed: 2, now: T0, fields: [{ label: "Day", type: "int", min: 1, max: 99, default: 1 }] }).world;
  w = defineAll(w, [{ op: "addPlace", item: { id: "p-a", name: "Inn" } }, { op: "addRule", item: { id: "ru-d", name: "Days", when: "every journey", then: "Day +1" } }]);
  assert.equal(M.step(w, "we make camp").narration, "we make camp");
  assert.ok(!M.manifest(w, REG).verbs.some((v) => v.form === "rest"));
  assert.ok(!M.suggestActions(w).some((s) => s.kind === "rest"));
  /* a world's own yes-or-no field called "We rest" keeps meaning itself, in a rule's when and as an action */
  w = defineAll(w, [{ op: "addField", field: { label: "We rest", type: "boolean" } }, { op: "addRule", item: { id: "ru-r", name: "Quiet", when: "we rest", then: "Day +1" } }]);
  assert.equal(M.readTrigger(w, "we rest").kind, "edge");
  assert.ok(!M.manifest(w, REG).verbs.some((v) => v.form === "rest"));
  const t = turn(w, "toggle We rest");
  assert.deepEqual(t.p.changes.map((c) => c.field), ["we_rest", "day"]);
});

/* Hand edits and time. Larkspur watches when the party came to the Mill and left the Gate, and when a rumour was learned. */
function lark() {
  tick = 0;
  let w = M.createWorld({ id: "w-lark", name: "Larkspur", seed: 12, now: T0, fields: [{ label: "Grain", type: "int", min: 0, max: 20, default: 0 }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-gate", name: "Gate" } },
    { op: "addPlace", item: { id: "p-mill", name: "Mill", links: ["Gate"] } },
    { op: "addKnowledge", item: { id: "kn-rumour", name: "The Miller's Rumour" } },
    { op: "addRule", item: { id: "ru-settle", name: "Settled in", when: "turns since arriving at Mill >= 2", then: "Grain +3", text: "The mill takes the party in." } },
    { op: "addRule", item: { id: "ru-miss", name: "Missing the gate", when: "turns since leaving Gate >= 3", then: "fact: The gate feels far", text: "The gate feels far." } },
    { op: "addQuest", item: { id: "q-chase", title: "Chase the rumour", goal: "fact: The rumour is true", opens: "knows The Miller's Rumour", closes: "turns since learning The Miller's Rumour >= 2" } },
    { op: "addStanding", item: { id: "sd-mill", who: "Mill", deeds: ["arriving at Mill: +1"] } },
  ]);
  return edit(w, "at", "Gate").w;
}

test("a hand edit keeps the time of a watched happening the way a turn does, and says so", () => {
  let w = lark();
  assert.equal(w.marks.time, undefined, "arriving at the Gate isn't watched, so the first placement keeps no time");
  w = turn(w, "fact: morning").w;
  /* the author corrects where the party is: it is at the Mill, having left the Gate, after turn 1 */
  const e = edit(w, "at", "Mill");
  assert.deepEqual(e.p.changes.map((c) => [c.field, c.from, c.to]), [["at", "p-gate", "p-mill"], ["time.arrive.p-mill", "", 1], ["time.leave.p-gate", "", 1]]);
  assert.deepEqual(e.entry.story, [
    { kind: "time", text: "Set by hand: turns since arriving at Mill count from turn 1." },
    { kind: "time", text: "Set by hand: turns since leaving Gate count from turn 1." }]);
  assert.equal(e.entry.changes[0].field, "at", "the edit's own change comes first, so commit and replay recompute it");
  w = e.w;
  assert.equal(w.standings[0].value, 0, "a correction is never a deed: the Mill's standing doesn't move");
  assert.deepEqual(M.modelBrief(w, null).since, [{ what: "arriving at Mill", turns: 0 }, { what: "leaving Gate", turns: 0 }]);
  /* the same clock as if the party had walked there on turn 1: settled two turns later, missing the gate a turn after */
  let walked = lark();
  const tw = turn(walked, "go to Mill");
  assert.equal(tw.w.marks.time["arrive.p-mill"], 1);
  walked = tw.w;
  const runs = (x) => { const out = []; for (const a of ["fact: a", "fact: b", "fact: c"]) { const t = turn(x, a); out.push([t.w.turns, t.p.story.filter((b) => b.kind === "rule").map((b) => b.text)]); x = t.w; } return out; };
  assert.deepEqual(runs(w), runs(walked));
  assert.deepEqual(runs(w), [[2, []], [3, ["The mill takes the party in."]], [4, ["The gate feels far."]]]);
});

test("edit-kept time undoes, replays, verifies and branches; time itself still can't be hand-edited", () => {
  const start = lark();
  let w = turn(start, "fact: dusk").w;
  let e = edit(w, "known.kn-rumour", "yes");
  assert.deepEqual(e.p.changes.map((c) => c.field), ["known.kn-rumour", "time.known.kn-rumour"]);
  assert.deepEqual(e.entry.story.map((b) => b.text), ["Set by hand: turns since learning The Miller's Rumour count from turn 1."]);
  w = e.w;
  assert.deepEqual(M.verifyHistory(w), []);
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(u.world.marks.time, undefined, "undo takes the kept time back with the edit");
  assert.deepEqual(M.verifyHistory(u.world), []);
  /* the quest the corrected knowledge opens (on the next turn: an edit sets nothing off) is lost two turns after the
     learning, on turn 3, as it would be after a learning in play on turn 1 */
  let t = turn(w, "fact: one"); w = t.w;
  assert.deepEqual(t.p.story.filter((b) => b.kind === "quest").map((b) => b.text), ["A new chance: Chase the rumour."]);
  t = turn(w, "fact: two"); w = t.w;
  assert.equal(w.turns, 3);
  assert.deepEqual(t.p.story.filter((b) => b.kind === "quest").map((b) => b.text), ["The chance is gone: Chase the rumour."]);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  const b = M.branch(w, e.entry.rev, { id: "w-lark-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(M.modelBrief(b.world, null).since, [{ what: "learning The Miller's Rumour", turns: 0 }]);
  assert.equal(M.proposeEdit(w, "time.known.kn-rumour", 0).ok, false);
  /* an edit that sets nothing watched keeps no time and writes no story, exactly as before */
  const plain = edit(w, "grain", "5");
  assert.equal(plain.p.changes.length, 1);
  assert.equal("story" in plain.entry, false);
  /* taking it back by hand is a correction, not a happening, so it keeps no new time */
  const again2 = M.proposeEdit(e.w, "known.kn-rumour", "no");
  assert.deepEqual(again2.changes.map((c) => c.field), ["known.kn-rumour"], "forgetting isn't a happening");
});

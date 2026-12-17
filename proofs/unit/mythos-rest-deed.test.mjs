/* Mythos R23 rest as a deed: resting is a happening ("turns since resting >= 2", "turns since resting at Old Shrine")
   and a deed a standing can answer ("resting at Old Shrine: +1 — The keeper nods."). It is read, kept in time and named
   in the story exactly as arriving, leaving, learning and completing are. Only a turn whose action is a rest can make
   it happen; a hand edit never does. A rest lasts one turn. Synthetic fixtures only. */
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

/* Vigil: an old shrine whose keeper warms to a party that keeps vigil there, and a road where nobody rests in peace.
   No rule, pursuit or event answers a rest: the world uses rest only through a standing's deed and "turns since". */
function vigil() {
  tick = 0;
  let w = M.createWorld({ id: "w-vigil", name: "Vigil", seed: 7, now: T0,
    fields: [{ label: "Calm", type: "int", min: 0, max: 9, default: 0 }],
    characters: [{ id: "c-ona", name: "Ona" }] }).world;
  const lines = M.readDeedLines("resting at Old Shrine: +1 — The keeper nods.\nleaving Old Shrine: -1");
  assert.ok(!lines.error, lines.error);
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-shrine", name: "Old Shrine" } },
    { op: "addPlace", item: { id: "p-road", name: "Low Road", links: ["Old Shrine"] } },
    { op: "addStanding", item: { id: "sd-shrine", who: "Old Shrine", min: -3, max: 3, deeds: lines.deeds } },
    { op: "addRule", item: { id: "ru-blessed", name: "Blessed", when: "Old Shrine standing >= 1", then: "Calm +2", text: "The keeper lights a lamp for the party." } },
    { op: "addRule", item: { id: "ru-weary", name: "Weary", when: "turns since resting >= 2", then: "Calm -1", text: "It has been a while since anyone slept." } },
    { op: "addRule", item: { id: "ru-home", name: "Settled", when: "turns since resting at Old Shrine == 1", then: "fact: The shrine feels like home" } },
  ]);
  return edit(w, "at", "Old Shrine").w;
}

test("resting is read as a happening and a deed, beside arriving, leaving, learning and completing", () => {
  const w = vigil();
  assert.deepEqual(M.readHappening(w, "resting"), { key: "rest" });
  for (const t of ["camping", "making camp", "a rest", "the last rest"]) assert.deepEqual(M.readHappening(w, t), { key: "rest" }, t);
  assert.deepEqual(M.readHappening(w, "resting at Old Shrine"), { key: "rest.p-shrine" });
  assert.deepEqual(M.readHappening(w, "making camp in Low Road"), { key: "rest.p-road" });
  assert.ok(M.readHappening(w, "resting at Nowhere").error);
  assert.deepEqual(M.readDeed(w, "resting at Old Shrine"), { kind: "happen", key: "rest.p-shrine" });
  assert.deepEqual(M.readDeed(w, "resting"), { kind: "happen", key: "rest" });
  assert.match(M.readDeed(w, "sleeping at the Shrine").error, /resting at <place>/);
  assert.equal(M.readCond(w, "turns since resting >= 2").watch, "rest");
  assert.equal(M.readCond(w, "turns since resting at Old Shrine == 1").watch, "rest.p-shrine");
  /* an event whose title happens to be "Resting" keeps meaning itself, so no older world changes meaning */
  const ev = defineAll(w, [{ op: "addEvent", item: { id: "ev-r", title: "Resting", chance: 10, then: "fact: A pause" } }]);
  assert.deepEqual(M.readHappening(ev, "resting"), { key: "event.ev-r" });
  assert.deepEqual(M.readHappening(ev, "resting at Old Shrine"), { key: "rest.p-shrine" });
});

test("a standing answers the party resting there, named, once, and the world's rules answer it the same turn", () => {
  let w = vigil();
  /* using rest through a deed and "turns since" is enough to make rest a verb here */
  assert.ok(M.manifest(w, REG).verbs.some((v) => v.form === "rest"));
  assert.deepEqual(M.suggestActions(w, 12).find((s) => s.kind === "rest"), { label: "Rest", action: "rest", kind: "rest" });
  assert.deepEqual(M.modelBrief(w, REG).rest, { does: "The party rests for one turn where it is, and the world answers." });
  let t = turn(w, "rest"); w = t.w;
  assert.deepEqual(t.p.story.map((b) => b.kind), ["rest", "standing", "rule"]);
  assert.deepEqual(beats(t.p, "rest"), ["The party rests at Old Shrine."]);
  assert.deepEqual(beats(t.p, "standing"), ["Old Shrine standing +1: the party rested at Old Shrine. The keeper nods."]);
  assert.deepEqual(beats(t.p, "rule"), ["The keeper lights a lamp for the party."]);
  assert.deepEqual(t.p.changes.map((c) => [c.field, c.from, c.to]), [["time.rest", "", 1], ["time.rest.p-shrine", "", 1], ["stand.sd-shrine", 0, 1], ["calm", 0, 2]]);
  assert.deepEqual(w.marks.time, { rest: 1, "rest.p-shrine": 1 });
  /* the next turn: "turns since resting at Old Shrine == 1" fires on its own, with no rest */
  t = turn(w, "fact: Morning comes"); w = t.w;
  assert.deepEqual(t.p.factsAdded, ["Morning comes", "The shrine feels like home"]);
  assert.deepEqual(beats(t.p, "standing"), [], "no rest this turn, so the shrine doesn't answer again");
  /* and "turns since resting >= 2" the turn after, again on its own */
  t = turn(w, "fact: Noon"); w = t.w;
  assert.deepEqual(beats(t.p, "rule"), ["It has been a while since anyone slept."]);
  assert.deepEqual(M.modelBrief(w, REG).since, [{ what: "resting", turns: 2 }, { what: "resting at Old Shrine", turns: 2 }]);
  /* resting somewhere else is still a rest, but not one at the shrine */
  t = turn(w, "go to Low Road"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Shrine standing −1: the party left Old Shrine."]);
  t = turn(w, "we make camp for the night"); w = t.w;
  assert.deepEqual(beats(t.p, "rest"), ["The party rests at Low Road."]);
  assert.deepEqual(beats(t.p, "standing"), []);
  assert.deepEqual(w.marks.time, { rest: 5, "rest.p-shrine": 1 });
});

test("a rest deed answers once a turn, even when the world's own reactions ripple after it", () => {
  tick = 0;
  let w = M.createWorld({ id: "w-inn", name: "Inn", seed: 3, now: T0, fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 5 }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-inn", name: "Gull Inn" } },
    { op: "addEvent", item: { id: "ev-bell", title: "Night bell", chance: 100, when: "on rest", then: "Coin -1" } },
    { op: "addStanding", item: { id: "sd-inn", who: "Gull Inn", deeds: [{ on: "resting at Gull Inn", by: 2, text: "A regular now." }, { on: "Night bell", by: 1 }] } },
  ]);
  w = edit(w, "at", "Gull Inn").w;
  const t = turn(w, "rest");
  assert.deepEqual(t.p.story.map((b) => b.kind), ["rest", "standing", "event", "standing"]);
  assert.deepEqual(beats(t.p, "standing"), ["Gull Inn standing +2: the party rested at Gull Inn. A regular now.", "Gull Inn standing +1: Night bell happened."]);
  assert.equal(t.w.standings[0].value, 3);
});

test("a rest deed previews without committing, undoes, replays, branches and verifies", () => {
  const start = vigil();
  let w = start;
  const before = M.digest(w);
  const p = M.step(w, "rest");
  assert.ok(p.ok);
  assert.equal(M.digest(w), before, "the preview changes nothing");
  assert.notEqual(p.digestAfter, before);
  let t = turn(w, "rest"); w = t.w;
  t = turn(w, "fact: Dawn"); w = t.w;
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  const u1 = M.undo(w, w.rev, { now: now() });
  assert.ok(u1.ok, u1.error);
  const u2 = M.undo(u1.world, u1.world.rev, { now: now() });
  assert.ok(u2.ok, u2.error);
  assert.equal(u2.world.standings[0].value, 0);
  assert.deepEqual(u2.world.marks.time || {}, {});
  assert.deepEqual(M.verifyHistory(u2.world), []);
  /* a branch keeps the rest's age: rested one turn before the branch point */
  const b = M.branch(w, w.rev, { id: "w-vigil-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.equal(b.world.turns - b.world.marks.time.rest, 1);
});

test("hand edits can't fake a rest: no time, no standing, and the time itself can't be edited", () => {
  let w = vigil();
  w = turn(w, "go to Low Road").w;
  /* the author putting the party back at the shrine keeps no rest time and moves no standing */
  const e = edit(w, "at", "Old Shrine");
  assert.deepEqual(e.p.changes.map((c) => c.field), ["at"]);
  assert.equal(e.p.story.length, 0);
  assert.equal(e.w.standings[0].value, w.standings[0].value);
  assert.ok(!(e.w.marks.time || {}).rest);
  assert.equal(M.proposeEdit(e.w, "time.rest", 1).ok, false);
  assert.equal(M.proposeEdit(e.w, "time.rest.p-shrine", 1).ok, false);
  /* nor can play move the standing by saying so, or a storyteller narrate a rest into being */
  assert.match(M.step(e.w, "Old Shrine standing +1").errors.join(" | "), /follows what the party does/);
  assert.equal(M.fromSuggestion(e.w, { narration: "The party rests.", effects: [] }, REG).ok, false);
  /* a world record claiming a rest time for a place that isn't there, or a turn not yet played, is refused */
  const bad = structuredClone(e.w); bad.marks.time = { ...(bad.marks.time || {}), "rest.p-nowhere": 1 };
  assert.equal(M.validateWorld(bad).ok, false);
  const late = structuredClone(e.w); late.marks.time = { ...(late.marks.time || {}), rest: late.turns + 1 };
  assert.equal(M.validateWorld(late).ok, false);
});

test("a rest lasts one turn: a longer rest is refused with the reason, only where the world answers a rest", () => {
  const w = vigil();
  for (const a of ["rest 3", "rest for three turns", "we make camp for two nights", "camp for 2 days"]) {
    const p = M.step(w, a);
    assert.equal(p.ok, false, a);
    assert.match(p.errors.join(" | "), /A rest lasts one turn/, a);
  }
  /* resting three times is three turns, each answered on its own */
  let x = w;
  const kinds = [];
  for (let i = 0; i < 3; i++) { const t = turn(x, "rest"); x = t.w; kinds.push(beats(t.p, "standing")); }
  assert.deepEqual(kinds, [["Old Shrine standing +1: the party rested at Old Shrine. The keeper nods."], ["Old Shrine standing +1: the party rested at Old Shrine. The keeper nods."], ["Old Shrine standing +1: the party rested at Old Shrine. The keeper nods."]]);
  assert.equal(x.standings[0].value, 3);
  assert.equal(M.step(x, "rest").story.find((b) => b.kind === "standing").text, "Old Shrine standing stays at 3: the party rested at Old Shrine. The keeper nods.");
  /* a blank world gains nothing: "rest 3" is the story's own words */
  const blank = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0 }).world;
  const p = M.step(blank, "rest 3");
  assert.ok(p.ok);
  assert.equal(p.narration, "rest 3");
  assert.deepEqual(M.suggestActions(blank), []);
  assert.ok(!M.manifest(blank, REG).verbs.some((v) => v.form === "rest"));
  assert.equal("rest" in M.modelBrief(blank, REG), false);
});

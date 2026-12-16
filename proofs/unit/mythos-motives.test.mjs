/* Mythos R31 motives: a person (one of the party's characters, or a codex entry) can want or fear something the world
   has, in the author's own words: an item ("wants the Lock key"), something to learn ("wants to learn The sluice hours")
   or a condition ("fears Tollkeepers standing <= -2"). A motive reads in conditions ("while Orrin wants the Lock key"),
   ends for good with a named beat when what it names comes about, is set aside while its "unless" holds, and, when its
   author wrote what its holder does for it, is acted on: at most once a turn for each person, a few people a turn, picked
   by the world's own seeded draw, with a beat that says who did what and why. A storyteller can't give, change or end a
   motive. Everything previews, undoes, replays, branches and verifies; a world without motives plays and hashes exactly
   as before. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const Tl = require("../../pillars/mythos/table-teller.js");
const T0 = "2026-12-16T10:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
const clone = (v) => JSON.parse(JSON.stringify(v));

function defineAll(w, changes) {
  for (const c of changes) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  return w;
}
const refusedDef = (w, change, re) => {
  const r = M.define(w, w.rev, change, { now: now() });
  assert.equal(r.ok, false, `${change.op} should be refused`);
  assert.match(r.error, re, change.op);
};
const turn = (w, action, seed) => {
  const p = M.step(w, action, seed);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now(), seed });
  assert.ok(r.ok, r.error);
  return { w: r.world, p, entry: r.entry };
};
const refused = (w, action, re) => {
  const p = M.step(w, action);
  assert.equal(p.ok, false, action);
  assert.match(p.errors.join(" | "), re, action);
};
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);
const cond = (w, text, s) => { const c = M.readCond(w, text); assert.ok(c && c.test, `${text}: ${c && c.error}`); return c.test(s || w); };
const states = (w) => Object.fromEntries(M.motivesOf(w).map((x) => [x.id, x.state]));

/* Sluice Town: Orrin and Sefa travel together; the Tollkeepers hold the Sluice; Old Pell mends nets on the Quay. The
   Lock key lies at the Sluice, and a posted notice there tells the sluice hours. Orrin wants the key and wants Sefa to
   know the hours (and tells them, if Orrin knows); Sefa wants to learn the hours; Orrin fears the Tollkeepers' anger
   and pays them when at the Sluice; the Tollkeepers watch the key while Orrin wants it. */
function sluice() {
  tick = 0;
  let w = M.createWorld({ id: "w-sluice", name: "Sluice Town", seed: 31, now: T0, fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 5 }],
    characters: [{ id: "c-orrin", name: "Orrin" }, { id: "c-sefa", name: "Sefa" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-sluice", name: "Sluice", links: ["Quay"] } },
    { op: "addKind", kind: { id: "k-guild", label: "Guild" } },
    { op: "addEntity", entity: { id: "en-toll", kind: "Guild", name: "Tollkeepers", place: "Sluice" } },
    { op: "addEntity", entity: { id: "en-pell", kind: "Guild", name: "Old Pell", place: "Quay" } },
    { op: "addItem", item: { id: "it-key", name: "Lock key", holder: "Sluice", qty: 1 } },
    { op: "addKnowledge", item: { id: "kn-hours", name: "The sluice hours" } },
    { op: "addKnowledge", item: { id: "kn-rate", name: "The toll rate" } },
    { op: "addStanding", item: { id: "sd-toll", who: "Tollkeepers", deeds: ["taking from Sluice: -2", "telling Tollkeepers about anything: +1"] } },
    { op: "addEvent", item: { id: "ev-post", title: "A posted notice", chance: 100, when: "at Sluice", once: true, choices: [{ label: "Read it", then: "Orrin learns The sluice hours" }, { label: "Walk on", then: "Coin -1" }] } },
    { op: "addMotive", item: { id: "mo-key", who: "Orrin", motive: "wants the Lock key" } },
    { op: "addMotive", item: { id: "mo-hours", who: "Sefa", motive: "wants to learn The sluice hours" } },
    { op: "addMotive", item: { id: "mo-share", who: "Orrin", aim: "wants", what: "that Sefa knows The sluice hours", does: "Orrin tells Sefa about The sluice hours", weight: 3 } },
    { op: "addMotive", item: { id: "mo-fear", who: "Orrin", aim: "fears", what: "Tollkeepers standing <= -2", does: "Coin -1", text: "Orrin slips a coin into the toll box", when: "at Sluice" } },
    { op: "addAgenda", item: { id: "ag-watch", who: "Tollkeepers", goal: "Watch the key", when: "while Orrin wants the Lock key", then: "fact: The tollkeepers watch the key" } },
  ]);
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

/* The same town without a single motive, played through a telling, a taking and a handing-over. Its digest and record
   hashes, taken from the R30 engine (c2b4042a) playing these exact actions, must come out byte for byte: motives are
   opt-in, and "Orrin wants a quiet life" stays the story's own words. */
const R30 = { digest: "b609e08d88cd181dd6a4b0fd02d697d2394b64c6c25326b1b11e8e1ad756da0b", hash: "ba06c43fb81f026c22a11bc2fc90cec3403a94beb1712e8bd0577d30662ab815", rev: 20, turns: 7,
  hashes: ["43ca6d0c8f132c3e", "b51d34fb7c68f49c", "54835712ae9f83c2", "d101f0f260e50b62", "fffe9f550f7a7181", "a9a45e579f624e9d", "b1452fadc7537b2c"] };
function plainTown() {
  tick = 0;
  const clock = () => new Date(Date.parse("2026-12-16T09:00:00Z") + ++tick * 60000).toISOString();
  let w = M.createWorld({ id: "w-sluice", name: "Sluice Town", seed: 3131, now: clock(), fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 5 }],
    characters: [{ id: "c-orrin", name: "Orrin" }, { id: "c-sefa", name: "Sefa" }] }).world;
  for (const c of [
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-sluice", name: "Sluice", links: ["Quay"] } },
    { op: "addKind", kind: { id: "k-guild", label: "Guild" } },
    { op: "addEntity", entity: { id: "en-toll", kind: "Guild", name: "Tollkeepers", place: "Sluice" } },
    { op: "addItem", item: { id: "it-key", name: "Lock key", holder: "Sluice", qty: 1 } },
    { op: "addKnowledge", item: { id: "kn-hours", name: "The sluice hours" } },
    { op: "addEvent", item: { id: "ev-post", title: "A posted notice", chance: 100, when: "at Sluice", once: true, choices: [{ label: "Read it", then: "Sefa learns The sluice hours" }, { label: "Walk on", then: "Coin -1" }] } },
    { op: "addStanding", item: { id: "sd-toll", who: "Tollkeepers", deeds: ["taking from Sluice: -2", "telling Tollkeepers about anything: +1"] } },
    { op: "addAgenda", item: { id: "ag-toll", who: "Tollkeepers", goal: "Collect the toll", when: "every 2 turns", then: "Coin -1" } },
    { op: "addRule", item: { id: "ru-wage", name: "Wages", when: "every journey", then: "Coin +1" } }]) {
    const r = M.define(w, w.rev, c, { now: clock() }); assert.ok(r.ok, c.op + ": " + r.error); w = r.world;
  }
  w = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: clock() }).world;
  const start = w, hashes = [];
  for (const a of ["go to Sluice", "choose Read it", "Sefa tells Orrin about The sluice hours", "get the Lock key", "give the Lock key to Orrin", "go to Quay", "Orrin wants a quiet life"]) {
    const c = M.commit(w, w.rev, M.step(w, a), { now: clock() }); assert.ok(c.ok, a + ": " + c.error); w = c.world; hashes.push(c.entry.hash.slice(0, 16));
  }
  w = M.undo(w, w.rev, { now: clock() }).world;
  return { w, start, hashes };
}

test("a world without motives plays, hashes and records exactly as the R30 engine did", () => {
  const { w, start, hashes } = plainTown();
  assert.deepEqual({ digest: M.digest(w), hash: w.log.at(-1).hash, rev: w.rev, turns: w.turns, hashes }, R30);
  assert.equal(w.marks.ended, undefined, "no motive ever ended, so none is kept");
  assert.equal("motives" in w, false);
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), R30.digest);
  assert.ok(w.log.every((e) => (e.story || []).every((b) => b.kind !== "motive" && b.kind !== "resolved")));
  assert.deepEqual(w.log.find((e) => e.action === "Orrin wants a quiet life").changes, [], "wanting stays the story's own words");
  const man = M.manifest(w, null), brief = M.modelBrief(w, null);
  assert.equal("motives" in man, false); assert.equal("motives" in brief, false);
  assert.ok(!man.cannot.some((c) => /motive/i.test(c)));
  assert.ok(!Tl.prompt(w, null, "look around").includes("\"motives\" in the brief"));
});

test("a blank world shows none of it: no motives, no claims, and the words stay the story's", () => {
  const w = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0, characters: [{ id: "c-ana", name: "Ana" }, { id: "c-bo", name: "Bo" }] }).world;
  assert.deepEqual(M.motivesOf(w), []);
  assert.equal(M.motiveClaim(w, "Ana no longer wants the sea"), null);
  for (const a of ["Ana wants the sea", "Bo no longer fears the dark", "Ana gives up on the sea"]) {
    const p = M.step(w, a); assert.ok(p.ok, a); assert.deepEqual(p.changes, []); assert.equal(p.narration, a);
  }
  assert.ok(M.readCond(w, "Ana wants the sea").error, "with no motives, nothing reads as one");
  const sug = M.fromSuggestion(w, { narration: "Ana no longer fears the dark." }, null);
  assert.ok(sug.ok, (sug.errors || []).join(" | "));
});

test("motives are definitions: checked against the world, named in the manifest and the brief", () => {
  let w = sluice();
  assert.equal(M.validateWorld(w).ok, true, M.validateWorld(w).errors.join(" | "));
  assert.deepEqual(w.motives.map((m) => [m.id, m.who, m.aim, m.what]), [
    ["mo-key", "c-orrin", "wants", "the Lock key"], ["mo-hours", "c-sefa", "wants", "to learn The sluice hours"],
    ["mo-share", "c-orrin", "wants", "that Sefa knows The sluice hours"], ["mo-fear", "c-orrin", "fears", "Tollkeepers standing <= -2"]]);
  assert.equal(w.motives[2].weight, 3); assert.equal("weight" in w.motives[0], false, "a weight of 1 is the default and isn't kept");
  /* every name must resolve */
  refusedDef(w, { op: "addMotive", item: { who: "Nobody", motive: "wants the Lock key" } }, /no one called "Nobody"/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Moon key" } }, /"the Moon key" isn't an item, something to learn or a condition this world can read/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants to learn The tide tables" } }, /Nothing called "The tide tables" can be learned/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "longs for the Lock key" } }, /wants or fears/);
  refusedDef(w, { op: "addMotive", item: { who: "Tollkeepers", motive: "wants the Lock key" } }, /Only the party's own people hold items/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", weight: 10 } }, /weight is a whole number from 1 to 9/);
  refusedDef(w, { op: "addMotive", item: { who: "Orrin", motive: "wants The Lock Key" } }, /defined twice/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants The sluice hours" } }, /defined twice/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", unless: "Orrin wants the Lock key" } }, /can't depend on a motive/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", does: "Orrin tells Sefa about The sluice hours" } }, /Sefa's own/);
  refusedDef(defineAll(w, [{ op: "addPromiseKind", item: { name: "Word" } }]), { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", does: "Sefa promises Orrin to get the Lock key by turn 9" } }, /A motive can't make a promise/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", does: "Sefa dances" } }, /isn't a change I can read/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", when: "every turn" } }, /say what they do/);
  refusedDef(w, { op: "addMotive", item: { who: "Sefa", motive: "wants the Lock key", when: "Tide >= 2", does: "Coin -1" } }, /isn't a condition|no field/i);
  refusedDef(w, { op: "addAgenda", item: { who: "Old Pell", goal: "Gossip", when: "while Sefa wants the Lock key", then: "Coin -1" } }, /Sefa has no motive "wants the Lock key"/);
  /* a codex entry can want or fear too, in a condition's words */
  w = defineAll(w, [{ op: "addMotive", item: { id: "mo-pell", who: "Old Pell", motive: "fears that fact: the sluice floods" } }]);
  /* the people and things a motive names can't leave the world under it */
  refusedDef(w, { op: "removeCharacter", id: "c-sefa" }, /Sefa wants to learn The sluice hours\. Remove that motive first/);
  refusedDef(w, { op: "removeEntity", id: "en-pell" }, /Old Pell fears .*Remove that motive first/);
  refusedDef(w, { op: "removeKnowledge", id: "kn-hours" }, /The sluice hours/);
  refusedDef(w, { op: "removeStanding", id: "sd-toll" }, /Tollkeepers standing/);
  /* six to a person */
  const more = ["The toll rate", "that fact: a", "that fact: b", "that fact: c"].map((x, i) => ({ op: "addMotive", item: { id: "mo-x" + i, who: "Orrin", motive: (x.startsWith("that") ? "wants " : "wants to learn ") + x } }));
  w = defineAll(w, more.slice(0, 3));
  refusedDef(w, more[3], /holds up to 6 motives/);
  /* named in the manifest and the brief, by name only */
  const man = M.manifest(w, null), brief = M.modelBrief(w, null);
  assert.deepEqual(man.motives.slice(0, 4), [{ who: "Orrin", motive: "wants the Lock key", state: "open" }, { who: "Sefa", motive: "wants to learn The sluice hours", state: "open" },
    { who: "Orrin", motive: "wants that Sefa knows The sluice hours", state: "open" }, { who: "Orrin", motive: "fears Tollkeepers standing <= -2", state: "open" }]);
  assert.ok(man.cannot.some((c) => /Give anyone a motive, change one or end one by saying so/.test(c)));
  assert.deepEqual(brief.motives[2], { who: "Orrin", motive: "wants that Sefa knows The sluice hours", state: "open", weight: 3, does: "Orrin tells Sefa about The sluice hours" });
  assert.deepEqual(brief.motives[3], { who: "Orrin", motive: "fears Tollkeepers standing <= -2", state: "open", does: "Orrin slips a coin into the toll box" });
  assert.ok(!JSON.stringify(brief.motives).match(/mo-|c-orrin|en-/), "no ids reach the storyteller");
  assert.match(Tl.prompt(w, null, "look around"), /"motives" in the brief/);
});

test("a motive reads in conditions: a pursuit runs while Orrin wants the Lock key, and stops once it's Orrin's", () => {
  let w = sluice();
  assert.equal(cond(w, "Orrin wants the Lock key"), true);
  assert.equal(cond(w, "Orrin wants The Lock Key"), true, "names read as names do elsewhere");
  assert.equal(cond(w, "Orrin wants to have the Lock key"), true, "and the same aim in other words");
  assert.equal(cond(w, "Sefa wants The sluice hours"), true);
  assert.equal(cond(w, "Orrin doesn't want the Lock key"), false);
  assert.equal(cond(w, "Orrin fears Tollkeepers standing <= -2"), true);
  assert.equal(cond(w, "Orrin does not fear Tollkeepers standing <= -2"), false);
  assert.match(M.readCond(w, "Sefa fears the Lock key").error, /Sefa has no motive "fears the Lock key"/);
  let t = turn(w, "go to Sluice"); w = t.w;
  assert.ok(beats(t.p, "meanwhile").some((b) => /Tollkeepers pursues “Watch the key”/.test(b)));
  w = turn(w, "choose Walk on").w;
  w = turn(w, "get the Lock key").w;
  t = turn(w, "give the Lock key to Orrin"); w = t.w;
  assert.deepEqual(beats(t.p, "resolved"), ["Orrin no longer wants the Lock key: Orrin now holds the Lock key."]);
  assert.ok(t.p.changes.some((c) => c.field === "motive.mo-key" && c.from === false && c.to === true && c.label === "Orrin wants the Lock key (ended)"));
  assert.equal(cond(w, "Orrin wants the Lock key"), false);
  t = turn(w, "fact: a quiet turn");
  assert.deepEqual(beats(t.p, "meanwhile"), [], "the pursuit no longer runs");
  /* an ended motive stays ended, even if the key goes back */
  w = turn(t.w, "give the Lock key to Sefa").w;
  assert.equal(states(w)["mo-key"], "ended");
  assert.equal(cond(w, "Orrin wants the Lock key"), false);
});

test("a motive ends when what it names comes about: a want fulfilled, a fear come true, each with a beat and a mark", () => {
  let w = sluice();
  let t = turn(w, "go to Sluice"); w = t.w;
  /* Orrin fears the Tollkeepers' anger, so pays them on arriving; the story says who, which motive and what */
  assert.deepEqual(beats(t.p, "motive"), ["Orrin fears Tollkeepers standing <= -2, so Orrin slips a coin into the toll box."]);
  assert.ok(t.p.changes.some((c) => c.field === "coin" && c.from === 5 && c.to === 4));
  /* reading the notice teaches Orrin the hours; Orrin's want that Sefa know them makes Orrin tell Sefa, a checked
     telling; Sefa's own want to learn them is then fulfilled, and so is Orrin's */
  t = turn(w, "choose Read it"); w = t.w;
  assert.deepEqual(beats(t.p, "motive"), ["Orrin wants that Sefa knows The sluice hours, and acts on it: Orrin tells Sefa about The sluice hours."]);
  assert.deepEqual(beats(t.p, "told"), ["Orrin tells Sefa about The sluice hours."]);
  assert.deepEqual(beats(t.p, "resolved"), ["Sefa no longer wants to learn The sluice hours: Sefa now knows The sluice hours.",
    "Orrin no longer wants that Sefa knows The sluice hours: it has come about."]);
  assert.deepEqual(w.marks.minds, { "c-orrin": ["kn-hours"], "c-sefa": ["kn-hours"] });
  assert.deepEqual(w.marks.ended, ["mo-hours", "mo-share"]);
  /* taking the key angers the Tollkeepers: the fear comes true */
  t = turn(w, "get the Lock key"); w = t.w;
  assert.deepEqual(beats(t.p, "resolved"), ["What Orrin feared has come: Tollkeepers standing <= -2."]);
  assert.deepEqual(states(w), { "mo-key": "open", "mo-hours": "ended", "mo-share": "ended", "mo-fear": "ended" });
  /* an ended motive never acts again */
  w = turn(w, "go to Quay").w;
  t = turn(w, "go to Sluice");
  assert.deepEqual(beats(t.p, "motive"), []);
});

test("knowing feeds a motive: \"unless knows …\" sets it aside, with a beat, and it can't act or be read as wanted", () => {
  let w = sluice();
  w = defineAll(w, [{ op: "updateMotive", id: "mo-key", item: { unless: "knows The sluice hours", does: "Coin -1", text: "Orrin haunts the Sluice" } }]);
  assert.equal(w.motives[0].unless, "knows The sluice hours");
  let t = turn(w, "go to Sluice"); w = t.w;
  /* two of Orrin's motives are ready (the key, and the fear on arriving): the world's draw picks one, by weight */
  assert.equal(beats(t.p, "motive").length, 1, "one motive a turn for each person");
  assert.match(beats(t.p, "motive")[0], /\(drawn from 2 of Orrin's motives, weighing 1 in 2\)\.$/);
  t = turn(w, "choose Read it"); w = t.w;
  assert.ok(beats(t.p, "resolved").includes("Orrin sets aside wanting the Lock key, for now: Orrin knows The sluice hours."));
  assert.equal(states(w)["mo-key"], "quiet");
  assert.equal(cond(w, "Orrin wants the Lock key"), false, "a motive set aside isn't wanted now");
  assert.equal(w.marks.ended.includes("mo-key"), false, "set aside isn't ended");
  t = turn(w, "fact: later");
  assert.ok(!beats(t.p, "motive").some((b) => /Lock key/.test(b)), "and it doesn't act");
  /* "the party knows" stays the party's */
  w = defineAll(t.w, [{ op: "addMotive", item: { id: "mo-rate", who: "Sefa", motive: "wants to learn The toll rate", unless: "the party knows The toll rate" } }]);
  assert.equal(states(w)["mo-rate"], "open");
});

test("people act on motives by the world's own draw: once a turn each, a few people a turn, only what was written", () => {
  const town = () => {
    let w = sluice();
    w = defineAll(w, [
      { op: "removeMotive", id: "mo-fear" },
      { op: "updateMotive", id: "mo-key", item: { does: "fact: Orrin eyes the Lock key", weight: 9 } },
      { op: "updateMotive", id: "mo-share", item: { weight: 1 } },
      { op: "addMotive", item: { id: "mo-s", who: "Sefa", aim: "fears", what: "Coin <= 0", does: "fact: Sefa counts the coins" } },
      { op: "addMotive", item: { id: "mo-t", who: "Tollkeepers", aim: "wants", what: "Coin <= 1", does: "Coin -1" } },
      { op: "addMotive", item: { id: "mo-p", who: "Old Pell", aim: "wants", what: "that fact: nets mended", does: "fact: Old Pell mutters about the nets" } },
      { op: "addEvent", item: { id: "ev-teach", title: "Old notes", chance: 100, when: "fact: teach", once: true, then: "Orrin learns The sluice hours" } },
    ]);
    return w;
  };
  let w = town();
  /* a world without places would find everyone; here everyone with a motive acts wherever they are */
  const t = turn(w, "fact: teach");
  const acts = beats(t.p, "motive");
  assert.equal(acts.length, M.MOTIVE.acts, "at most three people act in a turn");
  const who = acts.map((b) => b.split(" ")[0]);
  assert.equal(new Set(who).size, acts.length, "no one acts twice");
  /* only what the authors wrote happened */
  const facts = ["teach", "Orrin eyes the Lock key", "Sefa counts the coins", "Old Pell mutters about the nets", "The tollkeepers watch the key"];
  assert.ok(t.p.factsAdded.every((f) => facts.includes(f)), t.p.factsAdded.join(" | "));
  assert.ok(t.p.changes.every((c) => /^(coin|seen\.ev-teach|mind\.c-orrin\.kn-hours)$/.test(c.field)), t.p.changes.map((c) => c.field).join(" "));
  /* the same world, action and seed always draw the same */
  assert.deepEqual(M.step(w, "fact: teach").story, t.p.story);
  /* whoever comes first moves on with each turn, so the cap doesn't silence the same person */
  const seen = new Set(who);
  let v = t.w;
  for (let i = 0; i < 3; i++) { const r = turn(v, "fact: on " + i); for (const b of beats(r.p, "motive")) seen.add(b.split(" ")[0]); v = r.w; }
  assert.deepEqual([...seen].sort(), ["Old", "Orrin", "Sefa", "Tollkeepers"]);
  /* Orrin's draw follows the weights: the key (9) far more often than the telling (1), and a telling only when allowed */
  let key = 0, tell = 0;
  const one = defineAll(town(), [{ op: "removeMotive", id: "mo-s" }, { op: "removeMotive", id: "mo-t" }, { op: "removeMotive", id: "mo-p" }]);
  const ready = turn(one, "fact: teach", 7).w;
  for (let seed = 1; seed <= 200; seed++) {
    const p = M.step(ready, "fact: again", seed);
    const b = beats(p, "motive").join(" ");
    if (/the Lock key/.test(b)) key++;
    if (/tells Sefa/.test(b)) { tell++; assert.deepEqual(beats(p, "told"), ["Orrin tells Sefa about The sluice hours."]); }
  }
  assert.equal(key + tell, 200, "Orrin acts every turn on one motive");
  assert.ok(key > 150 && tell > 2, `weights: key ${key}, telling ${tell}`);
  /* once Sefa knows, the telling isn't possible, so that motive can't be drawn: it ends, and the key is all that's left */
  const taught = turn(ready, "fact: again", [...Array(200).keys()].find((s) => /tells Sefa/.test(beats(M.step(ready, "fact: again", s), "motive").join(" ")))).w;
  assert.equal(states(taught)["mo-share"], "ended");
  for (let seed = 1; seed <= 20; seed++) assert.doesNotMatch(beats(M.step(taught, "fact: x", seed), "motive").join(" "), /drawn from/);
});

test("a telling a motive makes is checked as any: the teller must know, the one told mustn't, both must be here", () => {
  let w = sluice();
  w = defineAll(w, [
    { op: "removeMotive", id: "mo-fear" },
    { op: "addMotive", item: { id: "mo-pell", who: "Old Pell", aim: "wants", what: "that Orrin knows The toll rate", does: "Old Pell tells Orrin about The toll rate" } },
    { op: "addEvent", item: { id: "ev-pell", title: "Pell's ledger", chance: 100, when: "fact: ledger", once: true, then: "Old Pell learns The toll rate" } },
  ]);
  /* Pell doesn't know yet: nothing to tell */
  let t = turn(w, "fact: quiet"); w = t.w;
  assert.deepEqual(beats(t.p, "motive"), []);
  t = turn(w, "go to Sluice"); w = t.w;
  w = turn(w, "choose Walk on").w;
  t = turn(w, "fact: ledger"); w = t.w;
  /* Pell knows now, but Pell is on the Quay and the party at the Sluice */
  assert.ok(!beats(t.p, "motive").some((b) => /Old Pell/.test(b)));
  t = turn(w, "go to Quay"); w = t.w;
  assert.deepEqual(beats(t.p, "motive").filter((b) => /Old Pell/.test(b)), ["Old Pell wants that Orrin knows The toll rate, and acts on it: Old Pell tells Orrin about The toll rate."]);
  assert.deepEqual(w.marks.minds["c-orrin"], ["kn-rate"]);
  assert.ok(w.marks.ended.includes("mo-pell"));
});

test("what a motive's holder does is a deed like any: a law judges it and a standing answers it", () => {
  let w = M.createWorld({ id: "w-deed", name: "Deed", seed: 5, now: now(), characters: [{ id: "c-orrin", name: "Orrin" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-sluice", name: "Sluice" } },
    { op: "addKind", kind: { id: "k-guild", label: "Guild" } },
    { op: "addEntity", entity: { id: "en-toll", kind: "Guild", name: "Tollkeepers", place: "Sluice" } },
    { op: "addKnowledge", item: { id: "kn-hours", name: "The sluice hours" } },
    { op: "addStanding", item: { id: "sd-toll", who: "Tollkeepers", deeds: ["telling Tollkeepers about anything: +1"] } },
    { op: "addLaw", item: { id: "lw-quiet", name: "Quiet", who: "Tollkeepers", rule: "forbids", deeds: "telling anyone about The sluice hours" } },
    { op: "addRule", item: { id: "ru-notes", name: "Notes", when: "fact: notes", then: "Orrin learns The sluice hours", once: true } },
    { op: "addMotive", item: { id: "mo-tell", who: "Orrin", aim: "wants", what: "that Tollkeepers knows The sluice hours", does: "Orrin tells Tollkeepers about The sluice hours" } }]);
  w = M.commit(w, w.rev, M.proposeEdit(w, "at", "Sluice"), { now: now() }).world;
  const t = turn(w, "fact: notes");
  assert.deepEqual(t.p.story.map((b) => b.kind), ["learned", "motive", "told", "resolved", "breach", "standing"]);
  assert.deepEqual(beats(t.p, "standing"), ["Tollkeepers standing +1: Orrin told Tollkeepers about The sluice hours."]);
  assert.ok(t.p.changes.some((c) => c.field === "broke.lw-quiet"));
  assert.deepEqual(M.verifyHistory(t.w), []);
});

test("a turn's words and a storyteller can't give, change or end a motive", () => {
  const w = sluice();
  refused(w, "Orrin no longer wants the Lock key", /can't be given, changed or ended by saying so/);
  refused(w, "Orrin gives up on the Lock key", /can't be given, changed or ended by saying so/);
  refused(w, "Sefa now fears the Lock key", /can't be given, changed or ended by saying so/);
  refused(w, "Sefa wants The toll rate", /can't be given, changed or ended by saying so/);
  refused(w, "Orrin stops fearing Tollkeepers standing <= -2", /can't be given, changed or ended by saying so/);
  /* restating a motive, or wanting what the world doesn't have, stays the story's words */
  for (const a of ["Orrin wants the Lock key", "Orrin wants to get the Lock key", "Sefa wants The sluice hours", "Sefa wants a warm meal", "Orrin no longer wants a quiet life"]) { const p = M.step(w, a); assert.ok(p.ok, a); assert.deepEqual(p.changes, [], a); }
  /* a storyteller's narration that would do it is set aside; an effect that would do it is refused */
  let s = M.fromSuggestion(w, { narration: "Orrin no longer wants the Lock key." }, null);
  assert.equal(s.ok, false); assert.match(s.errors.join(" "), /narration would change the world/);
  for (const e of ["Orrin no longer wants the Lock key", "Orrin now wants The toll rate", "Sefa fears the Lock key", "set Orrin wants the Lock key (ended) to yes", "Orrin wants the Lock key (ended) = yes"]) {
    s = M.fromSuggestion(w, { narration: "The sluice groans.", effects: [e] }, null);
    assert.equal(s.ok, false, e);
  }
  assert.ok(!M.manifest(w, null).values.some((v) => /ended/.test(v.name)), "no motive is a value a storyteller can move");
  /* nor can it be fulfilled except by the world itself: a hand-over the engine checks, previewed like any change */
  s = M.fromSuggestion(w, { narration: "Orrin reaches for it.", effects: ["give the Lock key to Orrin"] }, null);
  assert.equal(s.ok, false, "the key lies at the Sluice, not with the party");
  let v = turn(w, "go to Sluice").w;
  v = turn(v, "choose Walk on").w;
  v = turn(v, "get the Lock key").w;
  s = M.fromSuggestion(v, { narration: "Orrin takes it gladly.", effects: ["give the Lock key to Orrin"] }, null);
  assert.ok(s.ok, (s.errors || []).join(" | "));
  assert.ok(s.proposal.changes.some((c) => c.field === "motive.mo-key"), "the world ends it, in the preview the player confirms");
  /* the offline storyteller mentions the strongest open motive only in prose, from the brief */
  const lo = Tl.loom(w, "Orrin studies the water");
  assert.ok(!lo.error, lo.error);
  assert.match(lo.narration, /Orrin still wants that Sefa knows The sluice hours\./);
  assert.ok(!(lo.effects || []).some((e) => /wants|fears/.test(e)));
  const sg = M.fromSuggestion(w, lo, null);
  assert.ok(sg.ok, (sg.errors || []).join(" | "));
  assert.ok(!sg.proposal.changes.some((c) => /^motive\./.test(c.field)));
});

test("undo, replay, rewind, branch and verifyHistory carry motives; an author's edit can end one and be undone", () => {
  let w = sluice();
  const start = w;
  w = turn(w, "go to Sluice").w;
  const before = w;
  w = turn(w, "choose Read it").w;
  const ended = w;
  w = turn(w, "get the Lock key").w;
  w = turn(w, "give the Lock key to Orrin").w;
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log.filter((e) => e.rev > start.rev));
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  const at = M.stateAt(w, ended.rev);
  assert.ok(at.ok, at.error);
  assert.deepEqual(at.state.marks.ended, ["mo-hours", "mo-share"]);
  assert.equal(M.stateAt(w, before.rev).state.marks.ended, undefined);
  const b = M.branch(w, ended.rev, { id: "w-sluice-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(b.world.motives, w.motives);
  assert.deepEqual(b.world.marks.ended, ["mo-hours", "mo-share"]);
  assert.deepEqual(M.verifyHistory(b.world), []);
  /* undo walks it back */
  let u = M.undo(w, w.rev, { now: now() }).world;
  assert.equal(states(u)["mo-key"], "open");
  u = M.undo(u, u.rev, { now: now() }).world;
  u = M.undo(u, u.rev, { now: now() }).world;
  assert.equal(M.digest(u), M.digest(before));
  assert.deepEqual(M.verifyHistory(u), []);
  /* the author may end one by hand, as a recorded edit; it undoes */
  const e = M.proposeEdit(before, "motive.mo-key", "yes");
  assert.ok(e.ok, (e.errors || []).join(" | "));
  const r = M.commit(before, before.rev, e, { now: now() });
  assert.deepEqual(r.world.marks.ended, ["mo-key"]);
  assert.equal(M.digest(M.undo(r.world, r.world.rev, { now: now() }).world), M.digest(before));
  assert.equal(M.proposeEdit(before, "motive.mo-nothing", "yes").ok, false);
  /* definitions are history too: before a motive was added, the past rebuilds without it */
  const atStart = M.stateAt(w, w.log.find((e2) => e2.kind === "define" && /motive/i.test(e2.note || "")).rev - 1);
  assert.ok(atStart.ok, atStart.error);
  assert.equal(atStart.state.motives, undefined);
  /* a motive removed forgets that it ended; changed to be about something else, it hasn't ended */
  let d = defineAll(ended, [{ op: "removeMotive", id: "mo-hours" }]);
  assert.deepEqual(d.marks.ended, ["mo-share"]);
  d = defineAll(d, [{ op: "updateMotive", id: "mo-share", item: { what: "that Orrin knows The toll rate" } }]);
  assert.equal(d.marks.ended, undefined);
  assert.deepEqual(M.stateAt(d, ended.rev).state.marks.ended, ["mo-hours", "mo-share"], "and the past still rebuilds");
  assert.deepEqual(M.verifyHistory(d), []);
});

test("damaged motives are refused when a world is read", () => {
  let base = sluice();
  base = turn(base, "go to Sluice").w;
  base = turn(base, "choose Read it").w;
  assert.equal(M.validateWorld(base).ok, true);
  const bad = (name, mutate) => {
    const w = clone(base); mutate(w);
    assert.equal(M.validateWorld(w).ok, false, name);
  };
  bad("a motive of no one", (w) => { w.motives[0].who = "c-ghost"; });
  bad("neither wanting nor fearing", (w) => { w.motives[0].aim = "loves"; });
  bad("about nothing the world has", (w) => { w.motives[0].what = "the Moon key"; });
  bad("a weight out of range", (w) => { w.motives[2].weight = 0; });
  bad("a weight that isn't whole", (w) => { w.motives[2].weight = 2.5; });
  bad("an unknown part", (w) => { w.motives[0].secret = "x"; });
  bad("doing what can't be read", (w) => { w.motives[2].does = "Orrin sings"; });
  bad("a telling by someone else", (w) => { w.motives[2].does = "Sefa tells Orrin about The sluice hours"; });
  bad("a motive inside a motive", (w) => { w.motives[1].unless = "Orrin wants the Lock key"; });
  bad("an empty list kept", (w) => { w.motives = []; });
  bad("a repeated id", (w) => { w.motives[1].id = "mo-key"; });
  bad("ended for a motive not in the world", (w) => { w.marks.ended = ["mo-ghost"]; });
  bad("ended twice", (w) => { w.marks.ended = ["mo-hours", "mo-hours", "mo-share"]; });
  bad("ended out of order", (w) => { w.marks.ended = ["mo-share", "mo-hours"]; });
  bad("ended that isn't a list", (w) => { w.marks.ended = "mo-hours"; });
  bad("a recorded ending altered", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.changes.find((c) => c.field === "motive.mo-hours").to = "yes"; });
  bad("a motive beat forged", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.story.push({ kind: "motive", text: "Sefa wants the Lock key, so Sefa takes it." }); });
  const w = clone(base); w.marks.ended = ["mo-ghost"];
  assert.equal(M.step(w, "fact: x").ok, false, "a damaged world isn't played");
  assert.equal(M.importWorld ? M.importWorld(JSON.stringify({ format: "prometheus.mythos.world", world: w })).ok : false, false);
});

test("the table shows what a person wants, names motive beats and offers the form", () => {
  const src = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../pillars/mythos/table.css", import.meta.url), "utf8");
  assert.match(src, /function motiveView\(/);
  assert.match(src, /"Wants" : "Fears"/);
  assert.match(src, /motive: "Motive", resolved: "Motive resolved"/);
  assert.match(src, /kind: "Motive", title: "Add a motive"/);
  assert.match(src, /lt-motivelist/);
  assert.match(src, /\/\^motive\\\.\/\.test\(path\)\) return v \? "ended" : "open"/);
  assert.match(css, /\.lt-want\b/);
  assert.match(css, /\.lt-b-motive\b/);
  assert.match(css, /\.lt-b-resolved\b/);
  for (const k of M.BEATS) assert.match(src, new RegExp(`\\b${k}: "`), `a label for ${k} beats`);
});

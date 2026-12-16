/* Mythos R30 minds: each person (one of the party's characters, or a codex entry) can know things of their own. A
   condition reads "Sefa knows The Tide's Hour"; the world teaches a person with "Sefa learns The Tide's Hour" in an event
   choice, a check, a rule, a foretold change, a pursuit or a promise's consequences; and someone who knows it can tell
   another as the turn's own action ("Mara tells Sefa about …", "tell Sefa about …" for the party), only when the teller
   knows it, the one told doesn't yet, and both are present. A storyteller can't make anyone know anything except by that
   checked telling. Everything previews, undoes, replays, branches and verifies; a world where no one knows anything of
   their own plays and hashes exactly as before. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const Tl = require("../../pillars/mythos/table-teller.js");
const T0 = "2026-12-15T11:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
const clone = (v) => JSON.parse(JSON.stringify(v));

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
const refused = (w, action, re) => {
  const p = M.step(w, action);
  assert.equal(p.ok, false, action);
  assert.match(p.errors.join(" | "), re, action);
};
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);
const minds = (w) => (w.marks && w.marks.minds) || {};
const knowsCond = (w, text) => { const c = M.readCond(w, text); assert.ok(c && c.test, `${text}: ${c && c.error}`); return c.test(w); };

/* Lantern Cove: Mara and Sefa travel together; Old Bren keeps the lighthouse. Three things can be known: the tide's
   hour, the keeper's key and the wreck. The world teaches people by a choice, a check, a rule, a foretold change, a
   pursuit and a promise; Bren's standing minds who tells him things, and a law forbids telling of the key. */
function cove() {
  tick = 0;
  let w = M.createWorld({ id: "w-cove", name: "Lantern Cove", seed: 7, now: T0, fields: [{ label: "Day", type: "int", min: 1, max: 99, default: 1 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }] }).world;
  w = defineAll(w, [
    { op: "addField", field: { label: "Wits", type: "int", min: 0, max: 20, default: 10 } },
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-light", name: "Lighthouse", links: ["Quay"] } },
    { op: "addKind", kind: { id: "k-folk", label: "Folk" } },
    { op: "addEntity", entity: { id: "en-bren", kind: "Folk", name: "Old Bren", place: "Lighthouse" } },
    { op: "addKnowledge", item: { id: "kn-tide", name: "The Tide's Hour" } },
    { op: "addKnowledge", item: { id: "kn-key", name: "The Keeper's Key" } },
    { op: "addKnowledge", item: { id: "kn-wreck", name: "The Wreck" } },
    { op: "addEvent", item: { id: "ev-bren", title: "Bren mutters", chance: 100, once: true, when: "at Lighthouse",
      choices: [{ label: "Listen", then: "Sefa learns The Tide's Hour" }, { label: "Leave", then: "Day +1" }] } },
    { op: "addEvent", item: { id: "ev-riddle", title: "Riddle", chance: 100, once: true, when: "fact: riddle",
      choices: [{ label: "Guess", check: "Wits vs 5", then: "Mara learns The Wreck", else: "Day +1" }] } },
    { op: "addRule", item: { id: "ru-soon", name: "Later", when: "fact: soon", then: "in 2 turns: Sefa learns The Keeper's Key", once: true } },
    { op: "addRule", item: { id: "ru-edge", name: "Edge", when: "Day >= 3", then: "Old Bren learns The Wreck", once: true } },
    { op: "addAgenda", item: { id: "ag-bren", who: "Old Bren", goal: "Find the key", when: "fact: dig", then: "Old Bren learns The Keeper's Key" } },
    { op: "addPromiseKind", item: { id: "pk-word", name: "Word", kept: "{to} learns The Wreck" } },
    { op: "addStanding", item: { id: "sd-bren", who: "Old Bren", deeds: ["telling Old Bren about anything: +1", "telling anyone about The Wreck: -2"] } },
    { op: "addLaw", item: { id: "lw-key", name: "Keeper's Silence", who: "Old Bren", rule: "forbids", deeds: "telling anyone about The Keeper's Key" } },
  ]);
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

/* A world with knowledge, standings and a law, where the party learns things but no one is ever taught anything of
   their own. Its digest and record hashes, taken from the R29 engine (fd699c06) playing these exact actions, must come
   out byte for byte: minds are opt-in. */
const R29 = { digest: "f366228b5438716d1fd3d5a3e491227713f4f2548ec0c8fd7ad176afe8d7a5ef", hash: "7cf9a96ef54e4d5763e9a0245342249e3203efc083b59bda6edf44738d67cfd3", rev: 21, turns: 7,
  hashes: ["cab029964882d5df", "5c4bfa468f013a70", "41190650a48dcf89", "69d26bce924a9278", "23dad4c1a185fc88", "e6fb5cd338b6b425", "30ddb7288a3586ba"] };
function lamplight() {
  tick = 0;
  const clock = () => new Date(Date.parse("2026-12-15T11:00:00Z") + ++tick * 60000).toISOString();
  let w = M.createWorld({ id: "w-lamp", name: "Lamplight Cove", seed: 3030, now: clock(), fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 4 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }] }).world;
  for (const c of [
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-light", name: "Lighthouse", links: ["Quay"] } },
    { op: "addKind", kind: { id: "k-folk", label: "Folk" } },
    { op: "addEntity", entity: { id: "en-bren", kind: "Folk", name: "Old Bren", place: "Lighthouse" } },
    { op: "addItem", item: { id: "it-oil", name: "Lamp Oil", holder: "Lighthouse", qty: 1 } },
    { op: "addKnowledge", item: { id: "kn-tide", name: "The Tide's Hour" } },
    { op: "addKnowledge", item: { id: "kn-key", name: "The Keeper's Key", learned: "Old Bren remembers trusted" } },
    { op: "addEvent", item: { id: "ev-bren", title: "Bren mutters", chance: 100, when: "at Lighthouse", once: true, choices: [{ label: "Listen", then: "learn The Tide's Hour" }, { label: "Leave", then: "Coin -1" }] } },
    { op: "addStanding", item: { id: "sd-bren", who: "Old Bren", deeds: ["learning The Tide's Hour: +1", "taking from Lighthouse: -1"] } },
    { op: "addLaw", item: { id: "lw-oil", name: "Lamp Law", who: "Old Bren", rule: "forbids", deeds: "taking from Lighthouse" } },
    { op: "addRule", item: { id: "ru-coin", name: "Wages", when: "every journey", then: "Coin +1" } }]) {
    const r = M.define(w, w.rev, c, { now: clock() }); assert.ok(r.ok, c.op + ": " + r.error); w = r.world;
  }
  w = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: clock() }).world;
  const start = w, hashes = [];
  for (const a of ["go to Lighthouse", "choose Listen", "Mara tells Sefa about the weather", "Old Bren remembers: the party trusted him", "get the Lamp Oil", "go to Quay", "fact: The lamp is lit"]) {
    const c = M.commit(w, w.rev, M.step(w, a), { now: clock() }); assert.ok(c.ok, a + ": " + c.error); w = c.world; hashes.push(c.entry.hash.slice(0, 16));
  }
  w = M.undo(w, w.rev, { now: clock() }).world;
  return { w, start, hashes };
}

test("a world where no one knows anything of their own plays, hashes and records exactly as the R29 engine did", () => {
  const { w, start, hashes } = lamplight();
  assert.deepEqual({ digest: M.digest(w), hash: w.log.at(-1).hash, rev: w.rev, turns: w.turns, hashes }, R29);
  assert.equal(w.marks.minds, undefined, "no minds are kept where no one has come to know anything");
  assert.deepEqual(w.marks.known, ["kn-key", "kn-tide"], "the party's own knowledge is untouched");
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), R29.digest);
  /* talk about something that isn't a thing to know stays the story's own words */
  assert.deepEqual(w.log.find((e) => e.action === "Mara tells Sefa about the weather").changes, []);
});

test("a blank world shows none of it: no minds, no telling, and the words stay the story's", () => {
  const w = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0, characters: [{ id: "c-ana", name: "Ana" }, { id: "c-bo", name: "Bo" }] }).world;
  const man = M.manifest(w, null), brief = M.modelBrief(w, null);
  assert.equal("minds" in man, false); assert.equal("minds" in brief, false);
  assert.ok(!man.verbs.some((v) => /tells/.test(v.form)));
  assert.ok(!man.cannot.some((c) => /tells|learns/.test(c)));
  assert.equal(M.readTell(w, "Ana tells Bo about the sea"), null);
  assert.deepEqual(M.mindsOf(w), []);
  const p = M.step(w, "Ana tells Bo about the sea");
  assert.ok(p.ok); assert.equal(p.narration, "Ana tells Bo about the sea"); assert.deepEqual(p.changes, []);
  assert.ok(M.step(w, "Bo learns the old songs").ok, "with nothing to learn declared, it's only narration");
  assert.ok(M.readCond(w, "Ana knows the old songs").error, "and nothing can be known");
});

test("a person knows things of their own: read in conditions, beside what the party knows", () => {
  let w = cove();
  assert.equal(M.validateWorld(w).ok, true, M.validateWorld(w).errors.join(" | "));
  assert.equal(knowsCond(w, "Sefa knows The Tide's Hour"), false);
  assert.equal(knowsCond(w, "Sefa doesn't know The Tide's Hour"), true);
  assert.equal(knowsCond(w, "Old Bren does not know the tide's hour"), true);
  assert.match(M.readCond(w, "Nobody knows The Tide's Hour").error, /no one called "Nobody" to know anything/);
  assert.ok(M.readCond(w, "knows The Tide's Hour").test, "the party's own form still reads");
  w = turn(w, "go to Lighthouse").w;
  const t = turn(w, "choose Listen"); w = t.w;
  assert.equal(knowsCond(w, "Sefa knows The Tide's Hour"), true);
  assert.equal(knowsCond(w, "Mara knows The Tide's Hour"), false, "what one person knows is theirs alone");
  assert.equal(knowsCond(w, "knows The Tide's Hour"), false, "and isn't the party's");
  assert.deepEqual(minds(w), { "c-sefa": ["kn-tide"] });
  assert.equal(w.marks.known, undefined);
});

test("the world teaches a person: a choice, a check, a foretold change, a rule, a pursuit and a promise, each a learned beat", () => {
  let w = cove();
  let t = turn(w, "go to Lighthouse"); w = t.w;
  t = turn(w, "choose Listen"); w = t.w;
  assert.deepEqual(beats(t.p, "learned"), ["Sefa learns The Tide's Hour."]);
  const c = t.p.changes.find((x) => x.field === "mind.c-sefa.kn-tide");
  assert.deepEqual([c.from, c.to, c.label], [false, true, "Sefa knows The Tide's Hour"]);
  w = turn(w, "go to Quay").w;
  /* a check: the branch that holds teaches */
  w = turn(w, "fact: riddle").w;
  t = turn(w, "choose Guess"); w = t.w;
  assert.deepEqual(beats(t.p, "learned"), ["Mara learns The Wreck."]);
  /* a foretold change, written by the world's own rule, comes due */
  t = turn(w, "fact: soon"); w = t.w;
  assert.deepEqual(beats(t.p, "omen"), ["Foretold, in 2 turns: Sefa learns The Keeper's Key."]);
  assert.equal(minds(w)["c-sefa"].includes("kn-key"), false, "foretold isn't known yet");
  w = turn(w, "fact: wait").w;
  t = turn(w, "fact: wait again"); w = t.w;
  assert.deepEqual(beats(t.p, "learned"), ["Sefa learns The Keeper's Key."]);
  /* a rule that holds from an edge */
  t = turn(w, "Day +2"); w = t.w;
  assert.deepEqual(beats(t.p, "learned"), ["Old Bren learns The Wreck."]);
  /* a pursuit */
  t = turn(w, "fact: dig"); w = t.w;
  assert.deepEqual(beats(t.p, "learned"), ["Old Bren learns The Keeper's Key."]);
  /* a promise kept, whose kind teaches the one it was made to */
  w = turn(w, "Mara promises Sefa to come to Lighthouse within 3 turns").w;
  t = turn(w, "go to Lighthouse"); w = t.w;
  assert.ok(beats(t.p, "kept").length);
  assert.deepEqual(beats(t.p, "learned"), ["Sefa learns The Wreck."]);
  assert.deepEqual(minds(w), { "c-mara": ["kn-wreck"], "c-sefa": ["kn-key", "kn-tide", "kn-wreck"], "en-bren": ["kn-key", "kn-wreck"] });
  assert.deepEqual(M.verifyHistory(w), []);
});

test("an author's teaching is checked when it is written: only a person, and only what can be known", () => {
  const w = cove();
  const bad = (change, re) => { const r = M.define(w, w.rev, change, { now: now() }); assert.equal(r.ok, false, JSON.stringify(change)); assert.match(r.error, re); };
  bad({ op: "addRule", item: { name: "Gossip", when: "every turn", then: "Mara tells Sefa about The Wreck" } }, /can't be foretold, left to a roll or written into the world's own rules/);
  bad({ op: "addEvent", item: { title: "Whisper", chance: 10, then: "in 2 turns: Mara tells Sefa about The Wreck" } }, /can't be foretold/);
  bad({ op: "addRule", item: { name: "Odd", when: "every turn", then: "Sefa learns The Moon" } }, /Nothing called "The Moon" can be learned/);
  bad({ op: "addRule", item: { name: "Odd", when: "every turn", then: "Nobody learns The Wreck" } }, /"Nobody learns The Wreck" isn't a change I can read/);
  const ok = M.define(w, w.rev, { op: "addRule", item: { name: "Lore", when: "Sefa knows The Wreck", then: "Mara learns The Wreck", once: true } }, { now: now() });
  assert.ok(ok.ok, ok.error);
});

test("a telling: the teller knows it, the one told doesn't, both are here; a told beat names it", () => {
  let w = cove();
  refused(w, "Mara tells Sefa about The Tide's Hour", /Mara doesn't know The Tide's Hour, so there's nothing to tell/);
  refused(w, "tell Sefa about The Tide's Hour", /The party doesn't know The Tide's Hour yet/);
  refused(w, "Sefa learns The Tide's Hour", /What Sefa knows comes only from the world itself/);
  refused(w, "Mara tells Mara about The Wreck", /A telling is to someone else/);
  refused(w, "Mara tells the party about The Wreck", /Mara can't teach the party The Wreck/);
  w = turn(w, "go to Lighthouse").w;
  w = turn(w, "choose Listen").w;
  w = turn(w, "go to Quay").w;
  /* Bren is at the lighthouse and the party at the quay */
  refused(w, "Sefa tells Old Bren about The Tide's Hour", /Old Bren isn't where the party is \(Old Bren is at Lighthouse\), so nothing can be told to Old Bren now/);
  let t = turn(w, "Sefa tells Mara about The Tide's Hour"); w = t.w;
  assert.deepEqual(beats(t.p, "told"), ["Sefa tells Mara about The Tide's Hour."]);
  assert.deepEqual(t.p.changes.map((c) => [c.field, c.from, c.to]), [["mind.c-mara.kn-tide", false, true]]);
  assert.equal(t.p.narration, "");
  refused(w, "Sefa tells Mara about The Tide's Hour", /Mara already knows The Tide's Hour/);
  /* both present once the party has walked there, in the same turn */
  t = turn(w, "go to Lighthouse; Sefa tells Old Bren about The Tide's Hour"); w = t.w;
  assert.deepEqual(beats(t.p, "told"), ["Sefa tells Old Bren about The Tide's Hour."]);
  assert.deepEqual(minds(w)["en-bren"], ["kn-tide"]);
  /* the party tells what the party knows */
  assert.equal(knowsCond(w, "knows The Wreck"), false);
  assert.match(M.step(w, "Mara tells Sefa about The Wreck").errors.join(" "), /Mara doesn't know The Wreck/);
  assert.deepEqual(M.verifyHistory(w), []);
});

test("the party tells what it knows; a person who doesn't know is pointed to the party", () => {
  let w = M.createWorld({ id: "w-isle", name: "Isle", seed: 2, now: T0, characters: [{ id: "c-ana", name: "Ana" }, { id: "c-bo", name: "Bo" }] }).world;
  w = defineAll(w, [{ op: "addKnowledge", item: { id: "kn-path", name: "The Hidden Path" } },
    { op: "addEvent", item: { id: "ev-map", title: "A map", chance: 100, once: true, choices: [{ label: "Read it", then: "learn The Hidden Path" }] } }]);
  w = turn(w, "fact: look").w;
  w = turn(w, "choose 1").w;
  refused(w, "Ana tells Bo about The Hidden Path", /Ana doesn't know The Hidden Path.*The party does: "tell Bo about The Hidden Path"/);
  const t = turn(w, "tell Bo about The Hidden Path");
  assert.deepEqual(beats(t.p, "told"), ["The party tells Bo about The Hidden Path."]);
  assert.deepEqual(t.w.marks.minds, { "c-bo": ["kn-path"] });
  assert.equal(knowsCond(t.w, "Bo knows The Hidden Path"), true);
  /* in a world without places, a codex entry is always at hand */
  let v = defineAll(t.w, [{ op: "addKind", kind: { id: "k-p", label: "Person" } }, { op: "addEntity", entity: { id: "en-old", kind: "Person", name: "Hermit" } }]);
  v = turn(v, "Bo tells Hermit about The Hidden Path").w;
  assert.deepEqual(v.marks.minds["en-old"], ["kn-path"]);
});

test("a standing's and a law's deeds can be a telling, read from what the turn recorded", () => {
  let w = cove();
  w = turn(w, "go to Lighthouse").w;
  w = turn(w, "choose Listen").w;
  let t = turn(w, "Sefa tells Old Bren about The Tide's Hour"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Bren standing +1: Sefa told Old Bren about The Tide's Hour."]);
  w = turn(w, "Day +2").w; /* Bren learns the wreck */
  w = turn(w, "fact: dig").w; /* and the key */
  t = turn(w, "Old Bren tells Mara about The Wreck"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Bren standing −2: Old Bren told Mara about The Wreck."]);
  assert.equal(w.standings[0].value, -1);
  t = turn(w, "Old Bren tells Sefa about The Keeper's Key"); w = t.w;
  assert.deepEqual(beats(t.p, "breach"), ["Keeper's Silence is broken: Old Bren told Sefa about The Keeper's Key."]);
  assert.ok(w.marks.broke["lw-key"]);
  /* a deed about a telling that can't be read is refused when written */
  const r = M.define(w, w.rev, { op: "addStanding", item: { who: "Old Bren", deeds: ["telling Nobody about The Wreck: +1"] } }, { now: now() });
  assert.equal(r.ok, false);
  assert.deepEqual(M.verifyHistory(w), []);
});

test("the storyteller can't make anyone know anything, except by a checked telling", () => {
  let w = cove();
  w = turn(w, "fact: riddle").w;
  w = turn(w, "choose Guess").w; /* Mara knows the wreck */
  const said = (s) => M.fromSuggestion(w, s, null);
  for (const n of ["Mara tells Sefa about The Wreck", "Sefa learns The Wreck.", "Old Bren learns The Keeper's Key"]) {
    const r = said({ narration: n, effects: [] });
    assert.equal(r.ok, false, n); assert.match(r.errors.join(" "), /narration would change the world by itself/, n);
  }
  for (const e of ["Sefa learns The Wreck", "in 2 turns: Sefa learns The Wreck", "roll d20 vs 2 then Sefa learns The Wreck", "Old Bren learns The Wreck"]) {
    const r = said({ narration: "", effects: [e] });
    assert.equal(r.ok, false, e); assert.match(r.errors.join(" "), /comes only from the world itself/, e);
  }
  /* whichever way the dice fall: a branch that can't be taken is refused all the same */
  refused(w, "roll d20 vs 99 then Sefa learns The Wreck", /What Sefa knows comes only from the world itself/);
  refused(w, "roll d20 vs 2 then Mara tells Sefa about The Wreck", /can't be foretold, left to a roll/);
  refused(w, "in 1 turn: Mara tells Sefa about The Wreck", /can't be foretold, left to a roll/);
  assert.equal(said({ narration: "", effects: ["set Sefa knows The Wreck"] }).ok, false);
  assert.equal(said({ narration: "", effects: ["Mara tells Sefa about The Hidden Thing"] }).ok, false);
  assert.match(said({ narration: "", effects: ["Sefa tells Mara about The Wreck"] }).errors.join(" "), /Sefa doesn't know The Wreck/);
  assert.match(said({ narration: "", effects: ["Mara tells Old Bren about The Wreck"] }).errors.join(" "), /Old Bren isn't where the party is/);
  /* a fact or a memory that reads like knowing teaches no one */
  const f = said({ narration: "", effects: ["fact: Sefa knows The Wreck"] });
  assert.ok(f.ok && !f.proposal.changes.some((c) => /^mind\./.test(c.field)));
  const m = said({ narration: "", effects: ["Quay remembers: Sefa learns The Wreck"] });
  assert.ok(!m.ok || !m.proposal.changes.some((c) => /^mind\./.test(c.field)));
  /* the one way: a telling the engine checks */
  const ok = said({ narration: "Mara leans close.", effects: ["Mara tells Sefa about The Wreck"] });
  assert.ok(ok.ok, (ok.errors || []).join(" | "));
  assert.deepEqual(ok.proposal.changes.filter((c) => /^mind\./.test(c.field)).map((c) => c.field), ["mind.c-sefa.kn-wreck"]);
  assert.deepEqual(beats(ok.proposal, "told"), ["Mara tells Sefa about The Wreck."]);
  /* the offline teller reads the same telling, and only through the engine */
  const lo = Tl.loom(w, "Mara tells Sefa about The Wreck");
  assert.deepEqual(lo.effects, ["Mara tells Sefa about The Wreck"]);
  const via = M.fromSuggestion(w, lo, null);
  assert.ok(via.ok);
  const r = M.commit(w, w.rev, via.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  assert.deepEqual(r.world.marks.minds["c-sefa"], ["kn-wreck"]);
});

test("the manifest and the brief show what each person knows, by name only", () => {
  let w = cove();
  const man0 = M.manifest(w, null);
  assert.ok(man0.verbs.some((v) => v.form === "<Name> tells <Name> about <something>"));
  assert.ok(man0.cannot.some((c) => /Make a person know something by saying so/.test(c)));
  assert.deepEqual(man0.minds, [{ who: "Mara", knows: [] }, { who: "Sefa", knows: [] }]);
  w = turn(w, "go to Lighthouse").w;
  w = turn(w, "choose Listen").w;
  w = turn(w, "Sefa tells Old Bren about The Tide's Hour").w;
  const brief = M.modelBrief(w, null);
  assert.deepEqual(brief.minds, [{ who: "Mara", knows: [] }, { who: "Sefa", knows: ["The Tide's Hour"] }, { who: "Old Bren", knows: ["The Tide's Hour"] }]);
  assert.ok(!JSON.stringify(brief.minds).includes("kn-"), "no ids reach the storyteller");
  assert.ok(brief.grammar.includes("<Name> tells <Name> about <something>"));
  assert.match(JSON.stringify(Tl.prompt(w, null, "look around")), /People here know things of their own/);
  assert.deepEqual(M.mindsOf(w).map((x) => x.id), ["c-mara", "c-sefa", "en-bren"]);
});

test("undo, replay, rewind, branch and verifyHistory carry what people know; an edit can set it and be undone", () => {
  let w = cove();
  const start = w;
  w = turn(w, "go to Lighthouse").w;
  const before = w;
  w = turn(w, "choose Listen").w;
  const taught = w;
  w = turn(w, "Sefa tells Mara about The Tide's Hour").w;
  w = turn(w, "go to Quay").w;
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log.filter((e) => e.rev > start.rev));
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  const at = M.stateAt(w, taught.rev);
  assert.ok(at.ok, at.error);
  assert.deepEqual(at.state.marks.minds, { "c-sefa": ["kn-tide"] });
  const at0 = M.stateAt(w, before.rev);
  assert.equal(at0.state.marks.minds, undefined);
  const b = M.branch(w, taught.rev, { id: "w-cove-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(b.world.marks.minds, { "c-sefa": ["kn-tide"] });
  assert.deepEqual(M.verifyHistory(b.world), []);
  /* undo walks it back, one recorded change at a time */
  let u = M.undo(w, w.rev, { now: now() }).world;
  u = M.undo(u, u.rev, { now: now() }).world;
  assert.deepEqual(u.marks.minds, { "c-sefa": ["kn-tide"] });
  u = M.undo(u, u.rev, { now: now() }).world;
  assert.equal(u.marks.minds, undefined);
  assert.equal(M.digest(u), M.digest(before));
  assert.deepEqual(M.verifyHistory(u), []);
  /* a direct edit, like any other, previews, records its prior and undoes */
  const e = M.proposeEdit(w, "mind.en-bren.kn-wreck", "yes");
  assert.ok(e.ok, (e.errors || []).join(" | "));
  const r = M.commit(w, w.rev, e, { now: now() });
  assert.ok(r.ok, r.error);
  assert.deepEqual(r.world.marks.minds["en-bren"], ["kn-wreck"]);
  const back = M.undo(r.world, r.world.rev, { now: now() });
  assert.ok(back.ok, back.error);
  assert.equal(M.digest(back.world), M.digest(w));
  assert.equal(M.proposeEdit(w, "mind.en-bren.kn-moon", "yes").ok, false);
  assert.equal(M.proposeEdit(w, "mind.c-nobody.kn-tide", "yes").ok, false);
});

test("a person or a thing to know that leaves the world is forgotten, and earlier states still rebuild", () => {
  let w = cove();
  w = turn(w, "go to Lighthouse").w;
  w = turn(w, "choose Listen").w;
  w = turn(w, "Sefa tells Old Bren about The Tide's Hour").w;
  w = defineAll(w, [{ op: "addKnowledge", item: { id: "kn-song", name: "The Old Song" } }]);
  w = M.commit(w, w.rev, M.proposeEdit(w, "mind.c-mara.kn-song", "yes"), { now: now() }).world;
  const knew = w;
  w = defineAll(w, [{ op: "removeKnowledge", id: "kn-song" }]);
  assert.equal("c-mara" in w.marks.minds, false, "what is no longer in the world is forgotten");
  w = defineAll(w, [{ op: "removeAgenda", id: "ag-bren" }, { op: "removeRule", id: "ru-edge" }, { op: "removeStanding", id: "sd-bren" }, { op: "removeLaw", id: "lw-key" }, { op: "removeEntity", id: "en-bren" }]);
  assert.deepEqual(w.marks.minds, { "c-sefa": ["kn-tide"] });
  assert.equal(M.validateWorld(w).ok, true);
  const at = M.stateAt(w, knew.rev);
  assert.ok(at.ok, at.error);
  assert.deepEqual(at.state.marks.minds, knew.marks.minds);
  w = defineAll(w, [{ op: "removeEvent", id: "ev-bren" }, { op: "removeRule", id: "ru-soon" }, { op: "removeCharacter", id: "c-sefa" }]);
  assert.equal(w.marks.minds, undefined, "the last mind gone, none is kept");
  assert.deepEqual(M.stateAt(w, knew.rev).state.marks.minds, knew.marks.minds, "and the past still rebuilds");
  assert.deepEqual(M.verifyHistory(w), []);
});

test("damaged minds are refused when a world is read", () => {
  let base = cove();
  base = turn(base, "go to Lighthouse").w;
  base = turn(base, "choose Listen").w;
  base = turn(base, "Sefa tells Old Bren about The Tide's Hour").w;
  assert.equal(M.validateWorld(base).ok, true);
  const bad = (name, mutate) => {
    const w = clone(base); mutate(w);
    assert.equal(M.validateWorld(w).ok, false, name);
  };
  bad("a mind of no one", (w) => { w.marks.minds["c-ghost"] = ["kn-tide"]; });
  bad("knowing what isn't in the world", (w) => { w.marks.minds["c-sefa"] = ["kn-moon"]; });
  bad("knowing twice", (w) => { w.marks.minds["c-sefa"] = ["kn-tide", "kn-tide"]; });
  bad("out of order", (w) => { w.marks.minds["c-sefa"] = ["kn-wreck", "kn-tide"]; });
  bad("an empty mind kept", (w) => { w.marks.minds["c-mara"] = []; });
  bad("a mind that isn't a list", (w) => { w.marks.minds["c-sefa"] = "kn-tide"; });
  bad("minds that aren't a record", (w) => { w.marks.minds = ["c-sefa"]; });
  bad("a recorded telling altered", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.changes.find((c) => c.field === "mind.en-bren.kn-tide").to = "yes"; });
  bad("a told beat forged", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.story.push({ kind: "told", text: "Sefa tells Mara about The Wreck." }); });
  const w = clone(base); w.marks.minds["c-ghost"] = ["kn-tide"];
  assert.equal(M.step(w, "fact: x").ok, false, "a damaged world isn't played");
});

test("the table's offers propose a telling only when it would be accepted", () => {
  let w = cove();
  const tells = (who) => Tl.offers(w, who).filter((o) => o.kind === "tell");
  assert.deepEqual(tells("c-mara"), [], "no one knows anything yet");
  w = turn(w, "go to Lighthouse").w;
  w = turn(w, "choose Listen").w;
  const sefa = tells("c-sefa");
  assert.ok(sefa.some((o) => o.label === "Tell Mara about The Tide's Hour"));
  assert.ok(sefa.some((o) => o.label === "Tell Old Bren about The Tide's Hour"));
  assert.deepEqual(tells("c-mara"), [], "Mara knows nothing to tell");
  const o = sefa.find((x) => x.label === "Tell Mara about The Tide's Hour");
  const lo = Tl.loom(w, o.intent), sug = M.fromSuggestion(w, lo, null);
  assert.ok(sug.ok, (sug.errors || []).join(" | "));
  w = M.commit(w, w.rev, sug.proposal, { now: now() }).world;
  assert.deepEqual(tells("c-sefa").map((x) => x.label), ["Tell Old Bren about The Tide's Hour"], "not to someone who already knows");
  w = turn(w, "go to Quay").w;
  assert.deepEqual(tells("c-sefa"), [], "not to someone who isn't here");
});

test("the table shows what each person knows, and names a telling", () => {
  const src = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../pillars/mythos/table.css", import.meta.url), "utf8");
  assert.match(src, /function mindView\(/);
  assert.match(src, /told: "Told"/);
  assert.match(src, /lt-mind/);
  assert.match(css, /\.lt-mind\b/);
  assert.match(css, /\.lt-b-told\b/);
});

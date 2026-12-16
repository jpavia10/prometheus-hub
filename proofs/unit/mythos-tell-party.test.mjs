/* Mythos R33: a person can tell the party. Opt-in for each thing to learn: only what its author marked "tellable" can be
   told to the party ("Orrin tells the party about The toll rate", or the party's own turn "ask Orrin about The toll
   rate"), only by someone who knows it, where the party is, while the party doesn't know it yet. The party then knows it
   exactly as R19's learning does (the known mark, a "learned" beat after the "told" beat, quests, standings and "turns
   since learning …"). A telling is a happening ("turns since telling the party about …"), stamped only from tellings a
   turn made. A motive's "does" may hold its holder's telling of the party. The storyteller can teach the party only
   through that checked form. A world with nothing marked tellable reads, plays and hashes exactly as on the 3c6602c9
   engine. Also R33's fix: a world's own effect held at its limit ("use Flask" with none left) prints no item line for a
   change that didn't happen. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const Tl = require("../../pillars/mythos/table-teller.js");
const T0 = "2026-12-16T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
const clone = (v) => JSON.parse(JSON.stringify(v));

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
const refusedDef = (w, change, re) => {
  const r = M.define(w, w.rev, change, { now: now() });
  assert.equal(r.ok, false, JSON.stringify(change));
  assert.match(r.error, re);
};
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);
const known = (w) => (w.marks && w.marks.known) || [];

/* Toll Canal: Mara and Sefa punt between the Quay and the Lock. Orrin keeps the lock; Wren sells rope on the quay. Orrin
   comes to know the toll rate, Wren the sluice hours and Mara the keeper's name, by the world's own rule. With
   `tellable`, the toll rate and the sluice hours can be told to the party (the keeper's name never can), a quest opens on
   knowing the sluice hours, a rule waits two turns after the party is told the toll rate, Wren's standing answers telling
   the party, and Wren wants the party to know the sluice hours. Without it, the same world as the 3c6602c9 engine knew it. */
function canal(tellable) {
  tick = 0;
  let w = M.createWorld({ id: "w-canal", name: "Toll Canal", seed: 11, now: T0, fields: [{ label: "Day", type: "int", min: 1, max: 99, default: 1 }, { label: "Lamp oil", type: "int", min: 0, max: 5, default: 1 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }] }).world;
  const t = tellable ? { tellable: true } : {};
  const defs = [
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-lock", name: "Lock", links: ["Quay"] } },
    { op: "addKind", kind: { id: "k-folk", label: "Folk" } },
    { op: "addEntity", entity: { id: "en-orrin", kind: "Folk", name: "Orrin", place: "Lock" } },
    { op: "addEntity", entity: { id: "en-wren", kind: "Folk", name: "Wren", place: "Quay" } },
    { op: "addKnowledge", item: { id: "kn-toll", name: "The toll rate", text: "Two coins a hull.", ...t } },
    { op: "addKnowledge", item: { id: "kn-hours", name: "The sluice hours", ...t } },
    { op: "addKnowledge", item: { id: "kn-name", name: "The keeper's name" } },
    { op: "addRule", item: { id: "ru-start", name: "Gossip", when: "fact: begin", then: "Orrin learns The toll rate; Wren learns The sluice hours; Mara learns The keeper's name", once: true } },
    { op: "addRule", item: { id: "ru-lamp", name: "Lamp", when: "every journey", then: "Lamp oil -1", text: "The lamp burns lower." } },
    { op: "addQuest", item: { id: "q-pay", title: "Pay the toll", goal: "knows The toll rate" } },
    { op: "addStanding", item: { id: "sd-orrin", who: "Orrin", deeds: ["learning The toll rate: +1", "telling anyone about anything: +1"] } },
  ];
  if (tellable) defs.push(
    { op: "addQuest", item: { id: "q-pass", title: "Pass the lock", opens: "knows The sluice hours", goal: "Day >= 9" } },
    { op: "addRule", item: { id: "ru-since", name: "Word spreads", when: "turns since telling the party about The toll rate >= 2", then: "fact: The canal knows you asked", once: true, text: "Word of your question has spread." } },
    { op: "addStanding", item: { id: "sd-wren", who: "Wren", deeds: ["telling the party about The sluice hours: +2"] } },
    { op: "addMotive", item: { id: "mo-wren", who: "Wren", aim: "wants", what: "that the party knows The sluice hours", does: "Wren tells the party about The sluice hours", when: "while Day >= 3" } });
  for (const c of defs) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

/* The same world with nothing tellable, played through words that R33 reads in an opted-in world. Its digest, record
   hashes, manifest and brief were taken from the 3c6602c9 engine playing these exact actions, and must come out byte for
   byte: telling the party is opt-in. */
const R32 = { digest: "bdd13d9a6ac1dfca77fb38184b301da151974d96b43b32164b4c88ffdb1f8790", hash: "208a9e59d1179ba73561fbd84aca4996b51abdb46d9f87285eb41e2f0621d16f", rev: 22, turns: 8,
  hashes: ["d8f5a00cb603a744", "c44453b57b78fb9a", "023ad3db86da19ad", "627b6fccfdbf7d9a", "38bc5899132a03ef", "5a44a0852c80e59d", "5a335c776f183622", "208a9e59d1179ba7"],
  manifest: "24d24d3ac29026be8e2c80129cd5984fa60022c9777432c6dfee7a3bf4244362", brief: "9472d838a4bf14a06a29c8e92b81ff7688ed1ce828edeae7460bc490c2cb249e" };
const sha = (o) => M.digest({ schemaVersion: 1, fields: [], values: {}, facts: [JSON.stringify(o)], characters: [] });

test("a world with nothing tellable plays, refuses and hashes exactly as on the 3c6602c9 engine", () => {
  let w = canal(false);
  w = turn(w, "fact: begin").w;
  /* "ask …" stays the story's own words, and telling the party is refused as R30 refused it */
  let t = turn(w, "ask Orrin about The toll rate"); w = t.w;
  assert.equal(t.p.narration, "ask Orrin about The toll rate");
  assert.deepEqual(t.p.changes, []);
  refused(w, "Orrin tells the party about The toll rate", /Orrin can't teach the party The toll rate by telling it/);
  assert.ok(M.readHappening(w, "telling the party about The toll rate").error, "the party is never told anything here");
  assert.equal(M.validateWorld({ ...clone(w), rules: [...w.rules, { id: "ru-x", name: "X", when: "turns since telling the party about The toll rate >= 1", then: "Day +1" }] }).ok, false);
  assert.match(M.readDeed(w, "telling the party about The toll rate").error, /no one called "the party"/);
  w = turn(w, "go to Lock").w;
  t = turn(w, "ask Orrin about The toll rate"); w = t.w;
  assert.deepEqual(t.p.changes, []);
  assert.deepEqual(known(w), []);
  w = turn(w, "Orrin explains the toll rate to the party").w;
  w = turn(w, "Mara tells Sefa about The keeper's name").w;
  w = turn(w, "go to Quay").w;
  w = turn(w, "Day +1").w;
  assert.equal(M.digest(w), R32.digest);
  assert.equal(w.log.at(-1).hash, R32.hash);
  assert.equal(w.rev, R32.rev);
  assert.equal(w.turns, R32.turns);
  assert.deepEqual(w.log.filter((e) => e.kind === "turn").map((e) => e.hash.slice(0, 16)), R32.hashes);
  assert.equal(sha(M.manifest(w, null)), R32.manifest, "the manifest reads as before");
  assert.equal(sha(M.modelBrief(w, null)), R32.brief, "the brief reads as before");
  assert.deepEqual(M.verifyHistory(w), []);
  if (M.canTell) assert.equal(M.canTell(w, { id: "en-orrin" }).canTell, undefined); /* (R33) */
});

test("someone who knows it tells the party: the party knows it as R19 learns it, with a told beat", () => {
  let w = canal(true);
  /* nothing to tell yet */
  refused(w, "ask Wren about The sluice hours", /Wren doesn't know The sluice hours, so there's nothing to tell/);
  refused(w, "Wren tells the party about The sluice hours", /Wren doesn't know The sluice hours, so there's nothing to tell\.$/);
  w = turn(w, "fact: begin").w;
  /* Orrin is at the lock and the party at the quay */
  refused(w, "ask Orrin about The toll rate", /Orrin isn't where the party is \(Orrin is at Lock\), so nothing can be told by Orrin now/);
  refused(w, "Orrin tells the party about The toll rate", /Orrin isn't where the party is/);
  /* the keeper's name isn't marked tellable: as R30, no one can teach it to the party */
  refused(w, "Mara tells the party about The keeper's name", /Mara can't teach the party The keeper's name by telling it/);
  refused(w, "ask Mara about The keeper's name", /Mara can't teach the party The keeper's name by telling it/);
  refused(w, "tell the party about The toll rate", /A telling is to someone else/);
  refused(w, "the party learns The toll rate", /The toll rate is learned only through the world itself/);
  /* walk there and ask, in one turn */
  const t = turn(w, "go to Lock; ask Orrin about The toll rate"); w = t.w;
  assert.deepEqual(beats(t.p, "told"), ["The party asks Orrin about The toll rate, and Orrin tells the party."]);
  assert.deepEqual(beats(t.p, "learned"), ["Learned: The toll rate. Two coins a hull."]);
  const told = t.p.story.findIndex((b) => b.kind === "told");
  assert.equal(t.p.story[told + 1].kind, "learned", "the learning follows the telling");
  assert.deepEqual(known(w), ["kn-toll"]);
  /* the same mark R19 sets, and everything that answers learning answers it */
  assert.ok(t.p.changes.some((c) => c.field === "known.kn-toll" && c.from === false && c.to === true));
  assert.ok(!t.p.changes.some((c) => /^mind\./.test(c.field)), "the party's knowing is the party's mark, not a person's");
  assert.deepEqual(beats(t.p, "quest"), ["Quest complete: Pay the toll."]);
  assert.deepEqual(beats(t.p, "standing"), ["Orrin standing +1: the party learned The toll rate.", "Orrin standing +1: Orrin told the party about The toll rate."]);
  assert.equal(M.readCond(w, "knows The toll rate").test(w), true);
  assert.equal(t.p.narration, "");
  /* refused in plain words once it's known */
  refused(w, "ask Orrin about The toll rate", /^The party already knows The toll rate\.$/);
  refused(w, "Orrin tells the party about The toll rate", /The party already knows The toll rate/);
  refused(w, "ask Orrin about The sluice hours", /Orrin doesn't know The sluice hours, so there's nothing to tell\.$/);
  /* the plain form, by someone the party has with it */
  const named = turn(canalAt(), "Orrin tells the party about The toll rate");
  assert.deepEqual(beats(named.p, "told"), ["Orrin tells the party about The toll rate."]);
  assert.deepEqual(known(named.w), ["kn-toll"]);
});
function canalAt() {
  let w = canal(true);
  w = turn(w, "fact: begin").w;
  return turn(w, "go to Lock").w;
}

test("a telling is a happening: \"turns since telling the party about …\" counts from the telling, and only from one", () => {
  let w = canal(true);
  assert.deepEqual(M.readHappening(w, "telling the party about The toll rate"), { key: "tell.@.kn-toll" });
  assert.deepEqual(M.readHappening(w, "telling anyone about anything"), { key: "tell.*.*" });
  assert.deepEqual(M.readHappening(w, "telling Sefa about The sluice hours"), { key: "tell.c-sefa.kn-hours" });
  assert.match(M.readHappening(w, "telling Nobody about The toll rate").error, /no one called "Nobody"/);
  assert.match(M.readHappening(w, "telling the party about The moon").error, /Nothing called "The moon"/);
  w = turn(w, "fact: begin").w;
  let t = turn(w, "go to Lock; ask Orrin about The toll rate"); w = t.w;
  assert.ok(t.p.changes.some((c) => c.field === "time.tell.@.kn-toll" && c.to === 2), "the telling's turn is kept");
  t = turn(w, "Day +1"); w = t.w;
  assert.deepEqual(beats(t.p, "rule"), [], "one turn since");
  t = turn(w, "Day +1"); w = t.w;
  assert.deepEqual(beats(t.p, "rule"), ["Word of your question has spread."], "two turns since");
  assert.ok(w.facts.includes("The canal knows you asked"));
  /* the party knowing it by a hand edit (an author's correction) is no telling, and keeps no telling's time */
  let h = canal(true);
  h = turn(h, "fact: begin").w;
  const e = M.proposeEdit(h, "known.kn-toll", "yes");
  assert.ok(e.ok, (e.errors || []).join(" | "));
  assert.ok(!e.changes.some((c) => /^time\./.test(c.field)));
  h = M.commit(h, h.rev, e, { now: now() }).world;
  for (let i = 0; i < 3; i++) { const x = turn(h, "Day +1"); h = x.w; assert.deepEqual(beats(x.p, "rule"), []); }
  assert.ok(!h.facts.includes("The canal knows you asked"));
  assert.equal(M.proposeEdit(h, "time.tell.@.kn-toll", 1).ok, false, "a telling's time can't be set by hand");
  /* a law can forbid it, read from the telling the turn recorded */
  let l = canal(true);
  const r = M.define(l, l.rev, { op: "addLaw", item: { id: "lw-hush", name: "Lock Silence", who: "Orrin", rule: "forbids", deeds: "telling the party about The toll rate" } }, { now: now() });
  assert.ok(r.ok, r.error);
  l = turn(r.world, "fact: begin").w;
  const x = turn(l, "go to Lock; ask Orrin about The toll rate");
  assert.deepEqual(beats(x.p, "breach"), ["Lock Silence is broken: Orrin told the party about The toll rate."]);
});

test("a motive's \"does\" can tell the party, checked as any telling; the motive then ends", () => {
  let w = canal(true);
  w = turn(w, "fact: begin").w;
  w = turn(w, "go to Lock; ask Orrin about The toll rate").w;
  /* Day 3, but Wren is on the quay and the party at the lock: Wren can't tell, so Wren doesn't act */
  let t = turn(w, "Day +2"); w = t.w;
  assert.deepEqual(beats(t.p, "motive"), []);
  t = turn(w, "go to Quay"); w = t.w;
  assert.deepEqual(beats(t.p, "motive"), ["Wren, wanting that the party knows The sluice hours: Wren tells the party about The sluice hours."]);
  assert.deepEqual(beats(t.p, "told"), ["Wren tells the party about The sluice hours."]);
  assert.deepEqual(beats(t.p, "learned"), ["Learned: The sluice hours."]);
  assert.deepEqual(beats(t.p, "resolved"), ["Wren no longer wants that the party knows The sluice hours: it has come about."]);
  assert.deepEqual(beats(t.p, "quest"), ["A new chance: Pass the lock."], "a quest that opens on knowing it opens");
  assert.ok(beats(t.p, "standing").includes("Wren standing +2: Wren told the party about The sluice hours."));
  assert.deepEqual(known(w).sort(), ["kn-hours", "kn-toll"]);
  assert.deepEqual(w.marks.ended, ["mo-wren"]);
  /* a motive's telling of the party is its holder's own, of something tellable, never an "ask" */
  const base = canal(true);
  refusedDef(base, { op: "addMotive", item: { who: "Orrin", aim: "wants", what: "that the party knows The keeper's name", does: "Orrin tells the party about The keeper's name" } }, /Orrin can't teach the party The keeper's name/);
  refusedDef(base, { op: "addMotive", item: { who: "Orrin", aim: "wants", what: "that the party knows The toll rate", does: "Wren tells the party about The toll rate" } }, /What Orrin does for a motive is Orrin's own/);
  refusedDef(base, { op: "addMotive", item: { who: "Orrin", aim: "wants", what: "that the party knows The toll rate", does: "ask Orrin about The toll rate" } }, /"Orrin tells the party about The toll rate"/);
  /* and never the world's script: not a rule, an omen or a roll */
  refusedDef(base, { op: "addRule", item: { name: "Leak", when: "every turn", then: "Orrin tells the party about The toll rate" } }, /can't be foretold, left to a roll or written into the world's own rules/);
  refusedDef(base, { op: "addRule", item: { name: "Leak", when: "every turn", then: "ask Orrin about The toll rate" } }, /can't be foretold/);
  refusedDef(base, { op: "addEvent", item: { title: "Rumour", chance: 10, then: "in 2 turns: Orrin tells the party about The toll rate" } }, /can't be foretold/);
  const at = canalAt();
  refused(at, "roll d20 vs 1 then Orrin tells the party about The toll rate", /can't be foretold, left to a roll/);
  refused(at, "in 2 turns: ask Orrin about The toll rate", /can't be foretold/);
});

test("the storyteller teaches the party only through the checked telling", () => {
  let w = canal(true);
  w = turn(w, "fact: begin").w;
  /* narration that would teach is set aside; narration that only tells the story teaches no one */
  let sug = M.fromSuggestion(w, { narration: "Orrin tells the party about The toll rate", effects: [] }, null);
  assert.equal(sug.ok, false);
  assert.match(sug.errors.join(" | "), /The narration would change the world by itself/);
  sug = M.fromSuggestion(w, { narration: "Ask Orrin about The toll rate", effects: [] }, null);
  assert.equal(sug.ok, false);
  sug = M.fromSuggestion(w, { narration: "Orrin leans close and whispers the toll rate to the party.", effects: ["Day +1"], facts: ["The toll is two coins a hull"] }, null);
  assert.ok(sug.ok, (sug.errors || []).join(" | "));
  assert.ok(!sug.proposal.changes.some((c) => /^known\./.test(c.field)), "narration and facts teach no one");
  for (const e of ["learn The toll rate", "the party learns The toll rate", "discover The toll rate"]) {
    const s = M.fromSuggestion(w, { narration: "", effects: [e] }, null);
    assert.equal(s.ok, false, e);
    assert.match(s.errors.join(" | "), /learned only through the world itself/, e);
  }
  sug = M.fromSuggestion(w, { narration: "", effects: ["Mara tells the party about The keeper's name"] }, null);
  assert.equal(sug.ok, false);
  assert.match(sug.errors.join(" | "), /Mara can't teach the party The keeper's name/);
  /* the checked form: refused where Orrin isn't, taken where Orrin is */
  sug = M.fromSuggestion(w, { narration: "The lockkeeper is far off.", effects: ["Orrin tells the party about The toll rate"] }, null);
  assert.equal(sug.ok, false);
  assert.match(sug.errors.join(" | "), /Orrin isn't where the party is/);
  const at = canalAt();
  sug = M.fromSuggestion(at, { narration: "Orrin taps the board by the gate.", effects: ["Orrin tells the party about The toll rate"] }, null);
  assert.ok(sug.ok, (sug.errors || []).join(" | "));
  assert.deepEqual(beats(sug.proposal, "told"), ["Orrin tells the party about The toll rate."]);
  assert.ok(sug.proposal.changes.some((c) => c.field === "known.kn-toll" && c.to === true));
});

test("undo, replay, stateAt, branch and verifyHistory carry a telling of the party", () => {
  let w = canal(true);
  const start = w;
  w = turn(w, "fact: begin").w;
  w = turn(w, "go to Lock").w;
  const before = w;
  w = turn(w, "ask Orrin about The toll rate").w;
  const toldAt = w;
  w = turn(w, "Day +1").w;
  w = turn(w, "Day +1").w;
  assert.ok(w.facts.includes("The canal knows you asked"));
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log.filter((e) => e.rev > start.rev));
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  const at = M.stateAt(w, toldAt.rev);
  assert.ok(at.ok, at.error);
  assert.deepEqual(at.state.marks.known, ["kn-toll"]);
  assert.equal(at.state.marks.time["tell.@.kn-toll"], 3);
  assert.equal(M.stateAt(w, before.rev).state.marks.known, undefined);
  const b = M.branch(w, toldAt.rev, { id: "w-canal-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(b.world.marks.known, ["kn-toll"]);
  assert.equal(b.world.marks.time["tell.@.kn-toll"], 0, "the telling keeps its age on the branch");
  assert.deepEqual(M.verifyHistory(b.world), []);
  let bw = b.world;
  for (let i = 0; i < 2; i++) bw = turn(bw, "Day +1").w;
  assert.ok(bw.facts.includes("The canal knows you asked"), "and still counts there");
  let u = M.undo(w, w.rev, { now: now() }).world;
  u = M.undo(u, u.rev, { now: now() }).world;
  assert.deepEqual(u.marks.known, ["kn-toll"]);
  u = M.undo(u, u.rev, { now: now() }).world;
  assert.equal(M.digest(u), M.digest(before));
  assert.deepEqual(M.verifyHistory(u), []);
  /* a forged told beat or an altered telling breaks the record */
  const forged = clone(w); forged.log.findLast((x) => x.kind === "turn").story.push({ kind: "told", text: "Orrin tells the party about The sluice hours." });
  assert.notDeepEqual(M.verifyHistory(forged), []);
  const damaged = clone(w); damaged.knowledge[0].tellable = "yes";
  assert.equal(M.validateWorld(damaged).ok, false);
});

test("the table's offers ask someone here about what they could tell, only when it would be accepted", () => {
  const asks = (w) => Tl.offers(w, "c-mara", 6).filter((o) => o.kind === "ask");
  let w = canal(true);
  assert.deepEqual(asks(w), [], "no one knows anything yet");
  w = turn(w, "fact: begin").w;
  assert.deepEqual(asks(w).map((x) => x.label), ["Ask Wren about The sluice hours"], "Wren is here; Orrin isn't");
  w = turn(w, "go to Lock").w;
  const o = asks(w);
  assert.deepEqual(o.map((x) => x.label), ["Ask Orrin about The toll rate"]);
  assert.equal(o[0].intent, "ask Orrin about The toll rate");
  assert.equal(M.step(w, o[0].intent).ok, true, "previewed first");
  assert.ok(Tl.offers(w, "c-mara").length <= 4, "within the offer cap");
  const lo = Tl.loom(w, o[0].intent), sug = M.fromSuggestion(w, lo, null);
  assert.ok(sug.ok, (sug.errors || []).join(" | "));
  assert.doesNotMatch(lo.narration, /toll rate/i, "the loom's narration doesn't teach");
  w = M.commit(w, w.rev, sug.proposal, { now: now() }).world;
  assert.deepEqual(known(w), ["kn-toll"]);
  assert.deepEqual(asks(w), [], "not what the party already knows");
  w = turn(w, "go to Quay").w;
  assert.deepEqual(asks(w).map((x) => x.label), ["Ask Wren about The sluice hours"]);
  assert.deepEqual(asks(canal(false)), []);
});

test("the manifest and the brief name the new forms only in a world that opts in", () => {
  const w = canalAt(), plain = canal(false);
  const forms = (x) => M.manifest(x, null).verbs.map((v) => v.form);
  assert.ok(forms(w).includes("<Name> tells the party about <something>"));
  assert.ok(forms(w).includes("ask <Name> about <something>"));
  assert.ok(!forms(plain).some((f) => /the party about|^ask /.test(f)));
  const minds = M.manifest(w, null).minds;
  assert.deepEqual(minds.find((x) => x.who === "Orrin").canTell, ["The toll rate"]);
  assert.equal(minds.find((x) => x.who === "Wren").canTell, undefined, "Wren isn't here");
  const brief = M.modelBrief(w, null);
  assert.ok(brief.grammar.includes("ask <Name> about <something>"));
  assert.match(brief.cannot.join(" "), /tells the party/);
  assert.match(Tl.prompt(w, null, "ask about the toll"), /canTell/);
  assert.doesNotMatch(Tl.prompt(plain, null, "ask about the toll"), /canTell/);
});

test("knowledge's tellable is set or left out, and the table offers it as a tick box", () => {
  let w = canal(false);
  const maybe = M.define(w, w.rev, { op: "updateKnowledge", id: "kn-toll", item: { tellable: "maybe" } }, { now: now() });
  assert.ok(maybe.ok, maybe.error);
  assert.equal(maybe.world.knowledge[0].tellable, undefined, "anything but a tick leaves it out, as \"once\" does");
  const r = M.define(w, w.rev, { op: "updateKnowledge", id: "kn-toll", item: { tellable: true } }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal(r.world.knowledge[0].tellable, true);
  assert.equal(r.world.knowledge[0].text, "Two coins a hull.", "an update keeps the rest");
  const off = M.define(r.world, r.world.rev, { op: "updateKnowledge", id: "kn-toll", item: { tellable: false } }, { now: now() });
  assert.ok(off.ok, off.error);
  assert.equal(off.world.knowledge[0].tellable, undefined);
  const bad = clone(w); bad.knowledge[0].tellable = false;
  assert.equal(M.validateWorld(bad).ok, false);
  const src = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
  assert.match(src, /k: "tellable", label: "Can be told to the party", check: true/);
  assert.match(src, /set\("tellable", it\.tellable\)/);
  assert.match(src, /told: "Told"/);
  const css = readFileSync(new URL("../../pillars/mythos/table.css", import.meta.url), "utf8");
  assert.match(css, /\.lt-deed\.lt-k-ask/);
});

test("a world's own effect held at its limit prints no item line for a change that didn't happen", () => {
  tick = 0;
  let w = M.createWorld({ id: "w-oil", name: "Oil", seed: 3, now: T0, fields: [{ label: "Lamp oil", type: "int", min: 0, max: 5, default: 0 }], characters: [{ id: "c-ana", name: "Ana" }] }).world;
  for (const c of [
    { op: "addItem", item: { id: "it-flask", name: "Flask", qty: 0 } },
    { op: "addRule", item: { id: "ru-burn", name: "Burn", when: "every turn", then: "Lamp oil -1", text: "The lamp gutters." } },
    { op: "addRule", item: { id: "ru-sip", name: "Sip", when: "every turn", then: "use Flask", text: "Ana reaches for the flask." } },
  ]) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; }
  const p = M.step(w, "fact: night");
  assert.ok(p.ok, p.errors.join(" | "));
  /* the rule's own line is the author's and stays; nothing is said of a change that didn't happen */
  assert.deepEqual(p.story.map((b) => [b.kind, b.text]), [["rule", "The lamp gutters."], ["rule", "Ana reaches for the flask."]]);
  assert.deepEqual(p.changes, []);
  /* with a flask to use, the line is there as before */
  const one = M.commit(w, w.rev, M.proposeEdit(w, "item.it-flask", 1), { now: now() }).world;
  const q = M.step(one, "fact: night");
  assert.deepEqual(beats(q, "item"), ["The last Flask is used."]);
  assert.deepEqual(q.changes.map((c) => [c.field, c.from, c.to]), [["item.it-flask", 1, 0]]);
  /* a player's own "use" with none left is still refused, as before */
  refused(w, "use Flask", /There's no Flask to use/);
});

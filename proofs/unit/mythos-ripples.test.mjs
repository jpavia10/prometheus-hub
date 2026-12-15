/* Mythos R19 ripples: what the party knows, the standing places and groups hold toward it, and how long ago things
   happened. Each is a part a world opts into; a world without them plays and hashes exactly as under R18. Knowledge is
   learned only through the world itself (a rule, an event, a choice or a discovery); a standing moves only by the deeds
   its author named, read from what the turn actually recorded, with the cause in the story; "turns since <happening>"
   reads how long ago a watched happening last took place. Everything previews, undoes, replays, branches and verifies.
   Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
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
const stand = (w, id) => w.standings.find((s) => s.id === id).value;
const knows = (w) => (w.marks && w.marks.known) || [];

/* Saltmarsh: a shrine that minds what is taken from it, a guild that minds what the party says and finishes, a secret
   the warden can tell, one learned by praying, and a chance that lasts only three turns after the tide is learned. */
function marsh() {
  tick = 0;
  let w = M.createWorld({ id: "w-marsh", name: "Saltmarsh", seed: 99, now: T0,
    fields: [{ label: "Day", type: "int", min: 1, max: 999, default: 1 }], characters: [{ id: "c-mara", name: "Mara" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-pier", name: "Long Pier" } },
    { op: "addPlace", item: { id: "p-shrine", name: "Old Shrine", links: ["Long Pier"] } },
    { op: "addPlace", item: { id: "p-isle", name: "Far Isle", links: ["Long Pier"] } },
    { op: "addKind", kind: { id: "k-guild", label: "Guild" } },
    { op: "addEntity", entity: { id: "en-nets", kind: "Guild", name: "Netmenders", place: "Long Pier" } },
    { op: "addItem", item: { id: "it-bell", name: "Silver Bell", holder: "Old Shrine", qty: 1 } },
    { op: "addItem", item: { id: "it-cup", name: "Tin Cup", holder: "Old Shrine", qty: 1 } },
    { op: "addKnowledge", item: { id: "kn-tide", name: "The Tide's Hour", text: "The causeway opens at the slack." } },
    { op: "addKnowledge", item: { id: "kn-name", name: "The Drowned Name", learned: "Old Shrine remembers prayed" } },
    { op: "addEvent", item: { id: "ev-warden", title: "The Warden asks", chance: 100, when: "at Long Pier", once: true,
      choices: [{ label: "Tell the truth", then: "learn The Tide's Hour" }, { label: "Lie about the nets", then: "fact: A lie was told" }] } },
    { op: "addQuest", item: { id: "q-nets", title: "Mend the nets", goal: "fact: The nets are mended" } },
    { op: "addQuest", item: { id: "q-tide", title: "Catch the tide", goal: "at Far Isle", opens: "knows The Tide's Hour", closes: "turns since learning The Tide's Hour >= 3" } },
    { op: "addStanding", item: { id: "sd-shrine", who: "Old Shrine", min: -3, max: 5, deeds: ["taking from Old Shrine: -2", "Old Shrine remembers prayed: +1"] } },
    { op: "addStanding", item: { id: "sd-nets", who: "Netmenders", deeds: [{ on: "choosing Lie about the nets", by: -3, text: "Word travels fast on the pier." },
      { on: "learning The Tide's Hour", by: 1 }, { on: "completing Mend the nets", by: 2 }] } },
    { op: "addRule", item: { id: "ru-day", name: "Days pass", when: "every journey", then: "Day +1" } },
    { op: "addRule", item: { id: "ru-sheds", name: "Sheds open", when: "Netmenders standing >= 1", then: "fact: The Netmenders open their sheds", once: true } },
  ]);
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Old Shrine"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

/* The same harbour the R18 engine played: no knowledge, no standings, no "turns since". Its digests and record hashes,
   taken from the R18 engine (96d738c4) playing these exact actions, must come out byte for byte. */
const R18 = { digest: "91e75a8809a3b509359b441a08ebb87cebdf2f0cc64691a54b5c4c5afb6b5579", hash: "6267a72a12593bf48c221d209284b60845c34b2780620c0f5a7772c1f3a32235", rev: 19, turns: 9,
  hashes: ["3c540e7836fd54ba", "0847361ebcace189", "158781670fdc5c3f", "bacef84ffcd8a8b8", "1b4f2d7fe73aa1ea", "def2fecacc927bf0", "16435151071064bb", "a0aebc9862f32ebd", "ff37ff1e409243b9"] };
function plainHarbour() {
  tick = 0;
  const clock = () => new Date(Date.parse("2026-12-15T11:00:00Z") + ++tick * 60000).toISOString();
  let w = M.createWorld({ id: "w-plain", name: "Plain Harbour", seed: 4242, now: clock(), fields: [{ label: "Coin", type: "int", min: 0, max: 99, default: 5 }, { label: "Day", type: "int", min: 1, max: 999, default: 1 }], characters: [{ id: "c-ilo", name: "Ilo" }] }).world;
  for (const c of [{ op: "addPlace", item: { id: "p-a", name: "Quay" } }, { op: "addPlace", item: { id: "p-b", name: "Chapel", links: ["Quay"] } },
    { op: "addItem", item: { id: "it-c", name: "Candle", holder: "Chapel", qty: 1 } },
    { op: "addQuest", item: { id: "q-c", title: "Light the way", goal: "fact: The way is lit", opens: "has Candle", closes: "Coin <= 0" } },
    { op: "addRule", item: { id: "r-d", name: "Days", when: "every journey", then: "Day +1" } },
    { op: "addEvent", item: { id: "e-g", title: "Gulls", chance: 40, when: "at Quay", then: "Coin -1" } },
    { op: "addEvent", item: { id: "e-s", title: "Stranger", chance: 60, once: true, choices: [{ label: "Greet", then: "Quay remembers: Ilo greeted a stranger" }, { label: "Ignore", then: "in 2 turns: fact: The stranger left" }] } }]) {
    const r = M.define(w, w.rev, c, { now: clock() }); assert.ok(r.ok, r.error); w = r.world;
  }
  w = M.commit(w, w.rev, M.proposeEdit(w, "at", "Quay"), { now: clock() }).world;
  const start = w, hashes = [];
  const play = (a) => { const c = M.commit(w, w.rev, M.step(w, a), { now: clock() }); assert.ok(c.ok, a + ": " + c.error); w = c.world; hashes.push(c.entry.hash.slice(0, 16)); };
  for (const a of ["go to Chapel", "get the Candle", "go to Quay", "fact: The way is lit", "Coin +2", "go to Chapel", "go to Quay", "fact: dusk"]) {
    const p = M.step(w, a);
    if (!p.ok && /answer/.test(p.errors[0])) play("choose 1");
    play(a);
  }
  w = M.undo(w, w.rev, { now: clock() }).world;
  return { w, start, hashes };
}

test("a world that uses none of it plays, hashes and records exactly as the R18 engine did", () => {
  const { w, start, hashes } = plainHarbour();
  assert.deepEqual({ digest: M.digest(w), hash: w.log.at(-1).hash, rev: w.rev, turns: w.turns, hashes }, R18);
  assert.equal(w.marks.time, undefined, "no time is kept where nothing asks for it");
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), R18.digest);
  const brief = M.modelBrief(w, null), man = M.manifest(w, null);
  for (const k of ["knows", "standings", "since"]) assert.equal(k in brief, false, k);
  assert.ok(!man.values.some((v) => v.follows));
  assert.ok(!man.cannot.some((c) => /standing|learn/i.test(c)));
});

test("a blank world stays blank: no standing, nothing to learn, no clock", () => {
  const w = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0 }).world;
  const brief = M.modelBrief(w, null), man = M.manifest(w, null);
  assert.deepEqual(man.values, []);
  for (const k of ["knows", "standings", "since"]) assert.equal(k in brief, false, k);
  assert.equal(man.cannot.length, 5);
  const p = M.step(w, "learn the old songs");
  assert.ok(p.ok, "with nothing to learn declared, it's only narration");
  assert.equal(p.narration, "learn the old songs");
  assert.equal(M.readCond(w, "knows the old songs").error !== undefined, true, "and nothing can be known");
});

test("knowledge comes only from the world: a choice, a rule, a discovery; never from saying so", () => {
  let w = marsh();
  assert.equal(M.validateWorld(w).ok, true, M.validateWorld(w).errors.join(" | "));
  assert.deepEqual(M.modelBrief(w, null).knows, [], "the storyteller isn't told what hasn't been learned");
  refused(w, "learn The Tide's Hour", /learned only through the world itself/);
  refused(w, "fact: ashore; discover the tide's hour", /learned only through the world itself/);
  refused(w, "in 2 turns: learn The Tide's Hour", /can't be foretold by saying so/);
  refused(w, "roll d20 vs 2 then in 1 turn: learn The Tide's Hour", /can't be foretold by saying so/);
  const sug = M.fromSuggestion(w, { narration: "", effects: ["learn The Tide's Hour"] }, null);
  assert.equal(sug.ok, false, "a storyteller can't teach the party either");

  /* a discovery: praying at the shrine leaves a memory, and the memory is what teaches the Drowned Name */
  let t = turn(w, "Old Shrine remembers: Mara prayed at dawn"); w = t.w;
  assert.deepEqual(beats(t.p, "learned"), ["Learned: The Drowned Name."]);
  assert.deepEqual(knows(w), ["kn-name"]);
  assert.ok(t.p.changes.some((c) => c.field === "known.kn-name" && c.from === false && c.to === true));

  /* a choice: the warden asks on the pier, and telling the truth teaches the tide */
  t = turn(w, "go to Long Pier"); w = t.w;
  assert.deepEqual(beats(t.p, "event"), ["The Warden asks."]);
  assert.equal(M.questState(w, w, w.quests[1]), "waiting", "the tide's chance waits on knowing it");
  const pre = M.step(w, "choose 1");
  assert.ok(pre.ok);
  assert.deepEqual(knows(w), ["kn-name"], "a preview teaches nothing");
  assert.deepEqual(beats(pre, "learned"), ["Learned: The Tide's Hour. The causeway opens at the slack."]);
  assert.deepEqual(beats(pre, "quest"), ["A new chance: Catch the tide."], "what was learned opens the door this same turn");
  t = turn(w, "choose 1"); w = t.w;
  assert.deepEqual(knows(w), ["kn-name", "kn-tide"]);
  assert.ok(M.readCond(w, "knows the tide's hour").test(w));
  assert.ok(M.readCond(w, "the party knows The Drowned Name").test(w));
  assert.equal(M.readCond(w, "doesn't know The Tide's Hour").test(w), false);
  assert.deepEqual(M.modelBrief(w, null).knows, [{ name: "The Tide's Hour", text: "The causeway opens at the slack." }, { name: "The Drowned Name" }]);

  /* a rule can teach too, and learning twice says nothing new */
  const r = M.define(w, w.rev, { op: "addRule", item: { id: "ru-tell", name: "Gossip", when: "every turn", then: "learn The Tide's Hour" } }, { now: now() });
  assert.ok(r.ok, r.error);
  t = turn(r.world, "fact: gulls");
  assert.deepEqual(beats(t.p, "learned"), []);
  assert.ok(!t.p.changes.some((c) => c.field.startsWith("known.")));
});

test("standing follows the deeds its author named, with the cause in the story", () => {
  let w = marsh();
  refused(w, "Old Shrine standing +3", /follows what the party does/);
  refused(w, "set Netmenders standing to 4", /follows what the party does/);
  refused(w, "roll d20 vs 2 then Old Shrine standing +1", /follows what the party does/);
  refused(w, "in 2 turns: Old Shrine standing +1", /can't be foretold by saying so/);
  assert.equal(M.fromSuggestion(w, { effects: ["Old Shrine's standing +2"] }, null).ok, false);

  /* taking from the shrine costs its regard; the preview shows it and changes nothing */
  const pre = M.step(w, "get the Silver Bell");
  assert.deepEqual(beats(pre, "standing"), ["Old Shrine standing −2: the Silver Bell was taken from Old Shrine."]);
  assert.equal(stand(w, "sd-shrine"), 0, "nothing moves before the player confirms");
  let t = turn(w, "get the Silver Bell; get the Tin Cup"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Shrine standing −2: the Silver Bell and the Tin Cup were taken from Old Shrine."], "one deed answers once a turn, naming everything");
  assert.equal(stand(w, "sd-shrine"), -2);
  t = turn(w, "drop the Tin Cup"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), [], "leaving something isn't taking it");
  t = turn(w, "get the Tin Cup"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Shrine standing −1: the Tin Cup was taken from Old Shrine."], "it moves only as far as its limit");
  w = turn(w, "drop the Tin Cup").w;
  t = turn(w, "get the Tin Cup"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Shrine standing stays at -3: the Tin Cup was taken from Old Shrine."], "and at the limit it says so");

  /* a memory left there lifts it */
  t = turn(w, "Old Shrine remembers: Mara prayed for the drowned"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Old Shrine standing +1: Old Shrine remembers: Mara prayed for the drowned."]);
  assert.equal(stand(w, "sd-shrine"), -2);

  /* a lie to the warden turns the guild; the guild's rule reads the standing in the same turn */
  t = turn(w, "go to Long Pier"); w = t.w;
  t = turn(w, "choose Lie"); w = t.w;
  assert.deepEqual(beats(t.p, "standing"), ["Netmenders standing −3: the party chose “Lie about the nets”. Word travels fast on the pier."]);
  assert.equal(stand(w, "sd-nets"), -3);

  /* finishing the guild's work is a deed of the world's own reactions: it ripples at the end of the turn */
  t = turn(w, "fact: The nets are mended"); w = t.w;
  assert.deepEqual(beats(t.p, "quest"), ["Quest complete: Mend the nets."]);
  assert.deepEqual(beats(t.p, "standing"), ["Netmenders standing +2: Mend the nets was completed."]);
  assert.equal(t.p.story.at(-1).kind, "standing", "after the quest it answers");
  assert.equal(stand(w, "sd-nets"), -1);
  assert.deepEqual(M.verifyHistory(w), []);
});

test("a standing reached by the party's own deed is read by the world's rules that same turn", () => {
  let w = marsh();
  w = turn(w, "go to Long Pier").w;
  const t = turn(w, "choose 1");
  assert.deepEqual(beats(t.p, "standing"), ["Netmenders standing +1: the party learned The Tide's Hour."]);
  assert.ok(t.p.factsAdded.includes("The Netmenders open their sheds"), "the guild's rule answers the standing at once");
  assert.ok(M.readCond(t.w, "Netmenders standing >= 1").test(t.w));
});

test("the world's own scripts and the author can still move a standing; the author's edit undoes", () => {
  let w = marsh();
  w = defineAll(w, [{ op: "addRule", item: { id: "ru-tithe", name: "Tithe", when: "fact: A tithe was paid", then: "Old Shrine standing +2", text: "The shrine-keeper nods." } }]);
  let t = turn(w, "fact: A tithe was paid"); w = t.w;
  assert.equal(stand(w, "sd-shrine"), 2);
  assert.deepEqual(beats(t.p, "standing"), [], "a script's change is its own, shown as the rule's");
  const e = M.proposeEdit(w, "stand.sd-shrine", "4");
  assert.ok(e.ok, e.errors.join());
  w = M.commit(w, w.rev, e, { now: now() }).world;
  assert.equal(stand(w, "sd-shrine"), 4);
  w = M.undo(w, w.rev, { now: now() }).world;
  assert.equal(stand(w, "sd-shrine"), 2);
  assert.equal(M.proposeEdit(w, "time.known.kn-tide", 3).ok, false, "when things happened isn't hand-edited");
  const k = M.proposeEdit(w, "known.kn-tide", "yes");
  assert.ok(k.ok, "the author may correct what the party knows, as a recorded edit");
});

test("turns since a happening: a chance that lasts three turns after the tide is learned", () => {
  let w = marsh();
  w = turn(w, "go to Long Pier").w;
  let t = turn(w, "choose 1"); w = t.w;
  assert.ok(t.p.changes.some((c) => c.field === "time.known.kn-tide" && c.from === "" && c.to === 2), "the learning is given its turn");
  assert.deepEqual(w.marks.time, { "known.kn-tide": 2 }, "only the watched happening has a time");
  assert.deepEqual(M.modelBrief(w, null).since, [{ what: "learning The Tide's Hour", turns: 0 }]);
  assert.equal(M.readCond(w, "turns since learning The Tide's Hour = 0").test(w), true);
  w = turn(w, "fact: wait").w;
  w = turn(w, "fact: wait more").w;
  assert.equal(M.questState(w, w, w.quests[1]), "open");
  t = turn(w, "fact: and more"); w = t.w;
  assert.deepEqual(beats(t.p, "quest"), ["The chance is gone: Catch the tide."]);
  assert.deepEqual(M.modelBrief(w, null).since, [{ what: "learning The Tide's Hour", turns: 3 }]);
  /* undo takes back the loss; a branch from before it keeps the tide's age, so the door shuts on the same turn there */
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(M.questState(u.world, u.world, u.world.quests[1]), "open");
  const b = M.branch(w, w.rev - 1, { id: "w-marsh-b", now: now() });
  assert.ok(b.ok, b.error);
  assert.equal(b.world.turns, 0);
  assert.deepEqual(b.world.marks.time, { "known.kn-tide": -2 });
  assert.deepEqual(M.modelBrief(b.world, null).since, [{ what: "learning The Tide's Hour", turns: 2 }]);
  const bt = turn(b.world, "fact: on the branch");
  assert.deepEqual(beats(bt.p, "quest"), ["The chance is gone: Catch the tide."]);
  /* the same door on the branch can be won instead, if the party goes now */
  const win = turn(b.world, "go to Far Isle");
  assert.deepEqual(beats(win.p, "quest"), ["Quest complete: Catch the tide."]);
});

test("time for arrivals, departures and events, kept only while something watches it", () => {
  tick = 0;
  let w = M.createWorld({ id: "w-time", name: "Tidewatch", seed: 7, now: T0, fields: [{ label: "Day", type: "int", min: 1, max: 99, default: 1 }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-home", name: "Home" } },
    { op: "addPlace", item: { id: "p-sea", name: "Open Sea", links: ["Home"] } },
    { op: "addEvent", item: { id: "ev-squall", title: "Squall", chance: 100, once: true, when: "at Open Sea", then: "fact: Spray" } },
    { op: "addEvent", item: { id: "ev-calm", title: "Calm after", chance: 100, when: "turns since Squall = 1", then: "fact: Calm" } },
    { op: "addRule", item: { id: "ru-ache", name: "Homesick", when: "turns since leaving Home >= 2", then: "fact: Homesick", text: "Home feels far." } },
    { op: "addRule", item: { id: "ru-land", name: "Landfall", when: "turns since arriving at Home = 0", then: "Day +1" } },
  ]);
  w = M.commit(w, w.rev, M.proposeEdit(w, "at", "Home"), { now: now() }).world;
  assert.equal(M.readHappening(w, "the squall happened").key, "event.ev-squall");
  assert.match(M.readHappening(w, "the moon").error, /isn't something whose time this world keeps/);
  let t = turn(w, "go to Open Sea"); w = t.w;
  assert.deepEqual(beats(t.p, "event"), ["Squall."]);
  /* R22: the author set the party down at Home by hand before turn 1, and that arrival is kept like any other */
  assert.deepEqual(w.marks.time, { "arrive.p-home": 0, "event.ev-squall": 1, "leave.p-home": 1 });
  t = turn(w, "fact: drifting"); w = t.w;
  assert.deepEqual(beats(t.p, "event"), ["Calm after."], "an event that comes the turn after another");
  assert.deepEqual(beats(t.p, "rule"), []);
  t = turn(w, "fact: still drifting"); w = t.w;
  assert.deepEqual(beats(t.p, "rule"), ["Home feels far."], "two turns after leaving, the edge is crossed by time alone");
  t = turn(w, "go to Home"); w = t.w;
  assert.equal(w.values.day, 2, "landfall reads its own arrival in the same turn");
  assert.equal(w.marks.time["arrive.p-home"], 4);
  /* remove the condition that watches departures, and the time it kept is let go (recorded, so history walks back) */
  const r = M.define(w, w.rev, { op: "removeRule", id: "ru-ache" }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal("leave.p-home" in r.world.marks.time, false);
  assert.deepEqual(r.entry.prior.marks.time, w.marks.time);
  const back = M.stateAt(r.world, w.rev);
  assert.ok(back.ok, back.error);
  assert.equal(back.state.marks.time["leave.p-home"], 1);
  assert.deepEqual(M.verifyHistory(r.world), []);
});

test("undo, history, replay and branches carry every ripple", () => {
  let w = marsh();
  const start = w;
  for (const a of ["get the Silver Bell", "Old Shrine remembers: Mara prayed", "go to Long Pier", "choose 2", "fact: The nets are mended", "fact: wait", "fact: wait", "fact: wait"]) w = turn(w, a).w;
  assert.deepEqual(M.verifyHistory(w), []);
  const again = M.replay(start, w.log);
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash, "every record replays byte for byte");
  for (let rev = start.rev; rev <= w.rev; rev++) { const s = M.stateAt(w, rev); assert.ok(s.ok, `rev ${rev}: ${s.error}`); }
  /* undo walks every ripple back, one turn at a time, as new revisions */
  let u = w;
  for (let i = 0; i < 8; i++) { const r = M.undo(u, u.rev, { now: now() }); assert.ok(r.ok, r.error); u = r.world; }
  assert.equal(M.digest(u), M.digest(start));
  assert.equal(u.rev, w.rev + 8);
  assert.deepEqual(M.verifyHistory(u), []);
  /* a branch from the lie plays the truth instead; the guild's regard differs between the two */
  const lieRev = w.log.find((e) => e.kind === "turn" && e.action === "choose 2").rev;
  const b = M.branch(w, lieRev - 1, { id: "w-marsh-truth", now: now() });
  assert.ok(b.ok, b.error);
  const truth = turn(b.world, "choose 1").w;
  assert.equal(stand(truth, "sd-nets"), 1);
  assert.equal(stand(M.stateAt(w, lieRev).state, "sd-nets"), -3);
  /* a definition change after play (a deed dropped) keeps what it replaced, so the history before it still rebuilds */
  const sd = w.standings.find((s) => s.id === "sd-nets");
  const r = M.define(w, w.rev, { op: "updateStanding", id: "sd-nets", item: { deeds: sd.deeds.slice(0, 1) } }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.ok(M.stateAt(r.world, lieRev).ok);
  assert.equal(M.define(r.world, r.world.rev, { op: "removeStanding", id: "sd-nets" }, { now: now() }).ok, false, "a rule still reads it");
  const free = M.define(r.world, r.world.rev, { op: "removeRule", id: "ru-sheds" }, { now: now() });
  assert.ok(free.ok, free.error);
  const gone = M.define(free.world, free.world.rev, { op: "removeStanding", id: "sd-nets" }, { now: now() });
  assert.ok(gone.ok, gone.error);
  const old = M.stateAt(gone.world, lieRev);
  assert.ok(old.ok, old.error);
  assert.equal(stand(old.state, "sd-nets"), -3);
});

test("defining: names, removals and references stay whole", () => {
  let w = marsh();
  const no = (c, re) => { const r = M.define(w, w.rev, c, { now: now() }); assert.equal(r.ok, false, c.op); assert.match(r.error, re, c.op); };
  w = defineAll(w, [{ op: "addStanding", item: { id: "sd-isle", who: "Far Isle", label: "welcome" } }]);
  no({ op: "removePlace", id: "p-isle" }, /Far Isle holds a standing/);
  no({ op: "removeEntity", id: "en-nets" }, /holds a standing/);
  no({ op: "removeKnowledge", id: "kn-tide" }, /can be learned|Tide/);
  no({ op: "addStanding", item: { who: "Old Shrine", deeds: ["taking from Old Shrine: 1"] } }, /defined twice/);
  no({ op: "addStanding", item: { who: "Nowhere" } }, /no place or codex entry/);
  no({ op: "addStanding", item: { who: "Far Isle", deeds: ["choosing Run away: -1"] } }, /No event offers the choice/);
  no({ op: "addStanding", item: { who: "Far Isle", deeds: ["sneezing: -1"] } }, /isn't a deed this world can notice/);
  no({ op: "addStanding", item: { who: "Far Isle", deeds: ["taking from Far Isle: 0"] } }, /deed is damaged/);
  no({ op: "addStanding", item: { who: "Far Isle", deeds: ["taking from Far Isle"] } }, /Write a deed as/);
  no({ op: "addKnowledge", item: { name: "The Tide's Hour" } }, /share a name/);
  no({ op: "addQuest", item: { title: "Odd", goal: "turns since completing Nothing >= 2" } }, /no quest called/);
  no({ op: "addQuest", item: { title: "Odd", goal: "knows the moon" } }, /can be learned/);
  /* a standing's name can't take a name the world already reads (here, a guild trait) */
  w = defineAll(w, [{ op: "addTrait", kind: "k-guild", trait: { label: "Regard", type: "int", default: 0 } }]);
  no({ op: "addStanding", item: { who: "Netmenders", label: "Regard" } }, /already the name of something else/);
  /* a second standing on one holder, under its own name, reads and lists separately */
  w = defineAll(w, [{ op: "addStanding", item: { id: "sd-fear", who: "Netmenders", label: "fear", value: 2, min: 0, max: 9, deeds: ["taking from Old Shrine: +1"] } }]);
  assert.ok(M.readCond(w, "Netmenders fear >= 2").test(w));
  const tk = turn(w, "get the Silver Bell");
  assert.deepEqual(beats(tk.p, "standing"), ["Old Shrine standing −2: the Silver Bell was taken from Old Shrine.", "Netmenders fear +1: the Silver Bell was taken from Old Shrine."]);
  /* removing something learned forgets it, once nothing reads it */
  let k = defineAll(w, [{ op: "addKnowledge", item: { id: "kn-x", name: "Spare", learned: "always" } }]);
  k = turn(k, "fact: hm").w;
  assert.ok(knows(k).includes("kn-x"), "a discovery whose condition always holds is learned on the first turn");
  const r = M.define(k, k.rev, { op: "removeKnowledge", id: "kn-x" }, { now: now() });
  assert.ok(r.ok, r.error);
  assert.ok(!knows(r.world).includes("kn-x"));
  assert.equal(M.validateWorld(r.world).ok, true);
});

test("damaged ripples are refused when the world is read", () => {
  let base = marsh();
  base = turn(base, "go to Long Pier").w;
  base = turn(base, "choose 1").w;
  assert.equal(M.validateWorld(base).ok, true);
  const bad = (name, mutate) => {
    const w = clone(base);
    mutate(w);
    const v = M.validateWorld(w);
    assert.equal(v.ok, false, name);
  };
  bad("unknown knowledge key", (w) => { w.knowledge[0].secret = true; });
  bad("knowledge name with a semicolon", (w) => { w.knowledge[0].name = "A; B"; });
  bad("empty knowledge list", (w) => { w.knowledge = []; });
  bad("standing outside its limits", (w) => { w.standings[0].value = 99; });
  bad("standing with an unknown holder", (w) => { w.standings[0].who = "p-gone"; });
  bad("deed that moves nothing", (w) => { w.standings[0].deeds[0].by = 0; });
  bad("deed that can't be read", (w) => { w.standings[0].deeds[0].on = "waving at Old Shrine"; });
  bad("too many deeds", (w) => { w.standings[0].deeds = Array.from({ length: M.LIMITS.deeds + 1 }, () => ({ on: "taking from Old Shrine", by: 1 })); });
  bad("knows something not in the world", (w) => { w.marks.known = ["kn-gone"]; });
  bad("knows twice", (w) => { w.marks.known = ["kn-tide", "kn-tide"]; });
  bad("a time for a happening not in the world", (w) => { w.marks.time = { "known.kn-gone": 1 }; });
  bad("a time from the future", (w) => { w.marks.time = { "known.kn-tide": w.turns + 1 }; });
  bad("a time that isn't a turn", (w) => { w.marks.time = { "known.kn-tide": "4" }; });
  bad("a time nothing watches", (w) => { w.marks.time = { ...w.marks.time, "arrive.p-pier": 1 }; });
  bad("a recorded learning altered", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.changes.find((c) => c.field === "known.kn-tide").to = "yes"; });
  bad("a recorded standing altered", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.changes.find((c) => c.field === "stand.sd-nets").to = 5; });
  bad("a ripple beat forged", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.story.push({ kind: "standing", text: "The shrine adores you." }); });
  bad("an unknown beat kind", (w) => { const e = w.log.findLast((x) => x.kind === "turn"); e.story.push({ kind: "reputation", text: "x" }); });
  /* the store refuses to write over or play a damaged world */
  const w = clone(base); w.standings[0].value = 99;
  assert.equal(M.step(w, "fact: x").ok, false);
  assert.equal(M.commit(w, w.rev, M.step(base, "fact: x")).ok, false);
});

test("the storyteller is told what it may use, and what it may not move", () => {
  let w = marsh();
  w = turn(w, "go to Long Pier").w;
  w = turn(w, "choose 1").w;
  const man = M.manifest(w, null), brief = M.modelBrief(w, null);
  assert.deepEqual(man.values.filter((v) => v.follows), [
    { name: "Old Shrine standing", type: "int", min: -3, max: 5, follows: "deeds" },
    { name: "Netmenders standing", type: "int", min: -10, max: 10, follows: "deeds" }]);
  assert.ok(man.cannot.some((c) => /Move a standing/.test(c)));
  assert.ok(man.cannot.some((c) => /learn something by saying so/.test(c)));
  assert.ok(!man.verbs.some((v) => /learn/i.test(v.form)), "no verb teaches");
  assert.deepEqual(brief.standings[1], { name: "Netmenders standing", value: 1, min: -10, max: 10,
    movedBy: [{ deed: "choosing Lie about the nets", by: -3 }, { deed: "learning The Tide's Hour", by: 1 }, { deed: "completing Mend the nets", by: 2 }] });
  assert.deepEqual(brief.knows.map((k) => k.name), ["The Tide's Hour"]);
  assert.deepEqual(brief.since, [{ what: "learning The Tide's Hour", turns: 0 }]);
  /* a storyteller's proposal that rides on a deed is an ordinary proposal: the ripple shows, nothing commits */
  const back = turn(w, "go to Old Shrine").w;
  const s = M.fromSuggestion(back, { narration: "Mara lifts the bell from its hook", effects: ["get the Silver Bell"] }, null);
  assert.ok(s.ok, (s.errors || []).join());
  assert.deepEqual(beats(s.proposal, "standing"), ["Old Shrine standing −2: the Silver Bell was taken from Old Shrine."]);
  assert.equal(stand(back, "sd-shrine"), 0);
  assert.ok(M.BEATS.includes("learned") && M.BEATS.includes("standing"));
});

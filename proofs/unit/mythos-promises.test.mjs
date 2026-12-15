/* Mythos R24 promises: the party, or one of its people, can promise a person, a place or a codex entry something the
   world can check, by a turn. The engine records it, keeps it the first turn its condition holds and breaks it when its
   turn ends without it, names the cause in a beat and runs only the consequences the author gave that kind of promise.
   Undo, replay, branches and verifyHistory treat it like any change; a world without promises is untouched; the
   storyteller may propose one and the engine reads it; a broken promise is a wrong a later apology is weighed against.
   Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const TL = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const TABLE = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
const T0 = "2026-12-15T13:00:00.000Z";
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
const refused = (w, action) => { const p = M.step(w, action); assert.equal(p.ok, false, `${action} should be refused`); return p.errors.join(" | "); };
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);

/* Ledger Coast: a harbor where Mara owes Sefa a ledger page and the Harbor Watch takes oaths seriously */
function coast(opts = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-coast", name: "Ledger Coast", seed: 11, now: T0,
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }, { id: "c-ilo", name: "Ilo" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-dock", name: "Gull Dock" } },
    { op: "addPlace", item: { id: "p-stair", name: "Salt Stair", links: ["Gull Dock"] } },
    { op: "addItem", item: { id: "it-page", name: "Ledger page", holder: "Salt Stair", qty: 1 } },
    { op: "addRelation", item: { id: "rl-ms", a: "Mara", b: "Sefa", label: "Trust", value: 1, min: -5, max: 5 } },
    { op: "addKind", kind: { id: "kd-guild", label: "Guild" } },
    { op: "addEntity", entity: { id: "en-watch", kind: "Guild", name: "Harbor Watch" } },
    { op: "addStanding", item: { id: "sd-watch", who: "Harbor Watch", min: -5, max: 5 } },
  ]);
  /* conditions about promises read only in a world that allows them */
  if (opts.kinds !== false) w = defineAll(w, [
    { op: "addPromiseKind", item: { id: "pk-word", name: "Word", kept: "{by} and {to} Trust +1", broken: "{by} and {to} Trust -2" } },
    { op: "addPromiseKind", item: { id: "pk-oath", name: "Oath", kept: "{to} standing +2", broken: "{to} standing -3; fact: The Watch posts a notice", text: "Sworn before the Watch." } },
    { op: "addQuest", item: { id: "qu-favour", title: "The Watch's favour", goal: "Harbor Watch standing >= 4", opens: "kept a promise to Harbor Watch" } },
    { op: "addQuest", item: { id: "qu-mend", title: "Mend things with Sefa", goal: "Mara and Sefa Trust >= 5", closes: "Mara broke a promise to Sefa" } },
  ]);
  return turn(w, "go to Gull Dock").w;
}

test("a world without promises stays as it was: no verb, no brief, no state, and the words stay the story's own", () => {
  const blank = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0 }).world;
  assert.equal(blank.promiseKinds, undefined);
  assert.equal(M.modelBrief(blank, REG).promises, undefined);
  assert.ok(!M.manifest(blank, REG).verbs.some((v) => /promise/.test(v.form)));
  assert.ok(!M.manifest(blank, REG).cannot.some((c) => /promise/i.test(c)));
  assert.equal(M.readPromise(blank, "promise Sefa to bring the Ledger page by turn 6"), null);
  let w = coast({ kinds: false });
  const before = M.digest(w);
  assert.equal(M.readPromise(w, "Mara promises Sefa to bring the Ledger page by turn 6"), null);
  const t = turn(w, "Mara promises Sefa to bring the Ledger page by turn 6");
  assert.deepEqual(t.p.changes, [], "without a kind of promise, it is only told");
  assert.equal(t.p.narration, "Mara promises Sefa to bring the Ledger page by turn 6");
  assert.equal((t.w.marks || {}).vows, undefined);
  assert.equal(M.digest({ ...w, promiseKinds: undefined }), before, "an absent kind list hashes as it always did");
  assert.ok(!Object.prototype.hasOwnProperty.call(t.w, "promiseKinds"));
});

test("kinds of promise are defined by the author, and only {to} and {by} stand in for names", () => {
  let w = coast({ kinds: false });
  let r = M.define(w, w.rev, { op: "addPromiseKind", item: { name: "Word", kept: "{who} and {to} Trust +1" } }, { now: now() });
  assert.ok(!r.ok); assert.match(r.error, /only \{to\} and \{by\}/);
  r = M.define(w, w.rev, { op: "addPromiseKind", item: { name: "Word", broken: "Coin -1" } }, { now: now() });
  assert.ok(!r.ok, "a consequence that names no one must read now"); assert.match(r.error, /Word, when broken: .*Coin/);
  w = defineAll(w, [{ op: "addPromiseKind", item: { id: "pk-a", name: "Word" } }]);
  r = M.define(w, w.rev, { op: "addPromiseKind", item: { name: "word" } }, { now: now() });
  assert.ok(!r.ok); assert.match(r.error, /share a name/);
  w = defineAll(w, [{ op: "updatePromiseKind", id: "pk-a", item: { kept: "fact: {by} kept faith" } }]);
  assert.deepEqual(w.promiseKinds, [{ id: "pk-a", name: "Word", kept: "fact: {by} kept faith" }], "an update keeps what it isn't given");
  assert.ok(M.manifest(w, REG).verbs.some((v) => /promise <Who>/.test(v.form)));
  w = defineAll(w, [{ op: "removePromiseKind", id: "pk-a" }]);
  assert.equal(w.promiseKinds, undefined, "the last kind gone, the world doesn't allow promises again");
});

test("a told promise is recorded with who, to whom, what keeps it and its turn, and judged only from the next turn", () => {
  const w = coast();
  const pr = M.readPromise(w, "Mara promises Sefa to bring the Ledger page by turn 6");
  assert.deepEqual(pr, { kind: "pk-word", by: "c-mara", to: "c-sefa", cond: "Sefa has Ledger page", words: "to bring the Ledger page", due: { abs: 6 } });
  assert.deepEqual(M.readPromise(w, "promise Harbor Watch that fact: The ledger is whole within 3 turns as an Oath"),
    { kind: "pk-oath", by: "", to: "en-watch", cond: "fact: The ledger is whole", words: "that fact: The ledger is whole", due: { in: 3 } });
  assert.equal(M.readPromise(w, "we promise Harbor Watch to come to Salt Stair by turn 4 as an Oath").cond, "at Salt Stair");
  const t = turn(w, "Mara promises Sefa to bring the Ledger page by turn 6");
  assert.deepEqual(beats(t.p, "promise"), ["Mara promises Sefa to bring the Ledger page, by turn 6."]);
  const [c] = t.p.changes;
  assert.equal(c.field, `vow.v${w.rev + 1}-1`);
  assert.equal(c.from, "");
  assert.equal(c.to, "open|6|pk-word|c-mara|c-sefa|Sefa has Ledger page|to bring the Ledger page");
  const [v] = M.promisesOf(t.w);
  assert.equal(v.state, "open"); assert.equal(v.who, "Mara"); assert.equal(v.toName, "Sefa"); assert.equal(v.in, 4);
  assert.deepEqual(M.modelBrief(t.w, REG).promises.open, [{ by: "Mara", to: "Sefa", what: "to bring the Ledger page", kind: "Word", due: 6, turnsLeft: 4, keptWhen: "Sefa has Ledger page" }]);
  assert.deepEqual(M.verifyHistory(t.w), []);
});

test("a promise to no one, of nothing the world can check, or with no turn is refused with the reason", () => {
  let w = coast();
  assert.match(refused(w, "Mara promises Nobody to bring the Ledger page by turn 6"), /no one or nowhere called "Nobody"/);
  assert.match(refused(w, "Zed promises Sefa to bring the Ledger page by turn 6"), /no one called "Zed"/);
  assert.match(refused(w, "Mara promises Sefa to sing a song by turn 6"), /isn't something this world can check/);
  assert.match(refused(w, "Mara promises Sefa that Sefa has the Moon by turn 6"), /isn't something this world can check/);
  assert.match(refused(w, "Mara promises Sefa that turns since arriving at Gull Dock >= 2 by turn 6"), /how long ago/);
  assert.match(refused(w, "Mara promises Sefa to bring the Ledger page by turn 6 as a Blood Pact"), /no kind of promise called "Blood Pact"/);
  assert.match(refused(w, "Mara promises Sefa to bring the Ledger page"), /Say when the promise is due/);
  assert.match(refused(w, "Mara promises Sefa to bring the Ledger page by turn 1"), /later turn than this one \(turn 2\)/);
  assert.match(refused(w, "Mara promises Sefa that at Gull Dock by turn 5"), /already holds/);
  assert.match(refused(w, "Mara promises Mara to come to Salt Stair by turn 5"), /made to someone else/);
  /* the kind's consequences must read for this promise: Sefa holds no standing, and the party can't fill {by} */
  assert.match(refused(w, "Mara promises Sefa to come to Salt Stair by turn 5 as an Oath"), /When Oath is kept \(to Sefa\): There's no field called "Sefa standing"/);
  assert.match(refused(w, "promise Sefa to come to Salt Stair by turn 5"), /names who made the promise \(\{by\}\)/);
  /* the player can't settle a promise by saying so, nor edit one by hand */
  w = turn(w, "Mara promises Sefa to bring the Ledger page by turn 6").w;
  const id = Object.keys(w.marks.vows)[0];
  assert.equal(M.proposeEdit(w, "vow." + id, "").ok, false);
});

test("a kept promise names its cause, runs the kind's own consequences and can open a quest the same turn", () => {
  let w = coast();
  w = turn(w, "promise Harbor Watch to come to Salt Stair within 3 turns as an Oath").w;
  assert.equal(M.questState(w, w, w.quests[0]), "waiting");
  const t = turn(w, "go to Salt Stair");
  assert.deepEqual(beats(t.p, "kept"), ["Promise kept: The party promised Harbor Watch to come to Salt Stair, and now at Salt Stair."]);
  assert.deepEqual(beats(t.p, "quest"), ["A new chance: The Watch's favour."], "a quest that asks for a kept promise opens that same turn");
  const fields = t.p.changes.map((c) => c.field);
  assert.ok(fields.includes("stand.sd-watch") && fields.includes("opened.qu-favour"));
  assert.equal(t.w.standings[0].value, 2, "only the Oath's own consequence moved the standing");
  assert.equal(M.promisesOf(t.w)[0].state, "kept");
  assert.equal(M.promisesOf(t.w)[0].at, 3);
  /* nothing more happens on later turns */
  const later = turn(t.w, "wait a while");
  assert.deepEqual(later.p.changes, []);
});

test("a broken promise is named when its turn ends, its consequences run, and a quest can be lost by it", () => {
  let w = coast();
  w = turn(w, "Mara promises Sefa to bring the Ledger page within 2 turns").w;
  let t = turn(w, "Mara looks out to sea");
  assert.deepEqual(t.p.changes, [], "turn 3: not yet due, not kept");
  t = turn(t.w, "Mara looks out to sea again");
  assert.deepEqual(beats(t.p, "broken"), ["Promise broken: Mara promised Sefa to bring the Ledger page by turn 4, and turn 4 ended without it."]);
  assert.deepEqual(beats(t.p, "quest"), ["The chance is gone: Mend things with Sefa."]);
  assert.equal(t.w.relations[0].value, -1, "Word, broken: Trust -2");
  assert.equal(M.promisesOf(t.w)[0].state, "broken");
  assert.deepEqual(M.verifyHistory(t.w), []);
  /* a kept promise and a broken one are told apart by conditions */
  assert.ok(M.readCond(t.w, "Mara broke a promise to Sefa").test(t.w));
  assert.ok(!M.readCond(t.w, "kept a promise to Sefa").test(t.w));
  assert.ok(!M.readCond(t.w, "owes a promise to Sefa").test(t.w));
  assert.ok(!M.readCond(t.w, "the party broke a promise to Sefa").test(t.w), "Mara made it, not the party");
});

test("undo, replay, stateAt and branches carry a promise like any change", () => {
  let w = coast();
  const start = w;
  w = turn(w, "Mara promises Sefa to bring the Ledger page within 2 turns").w;
  w = turn(w, "go to Salt Stair").w;
  w = turn(w, "Mara looks around").w;              // turn 4: broken here
  assert.equal(M.promisesOf(w)[0].state, "broken");
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(M.promisesOf(u.world)[0].state, "open", "undoing the turn that broke it opens it again");
  assert.equal(u.world.relations[0].value, 1);
  assert.deepEqual(M.verifyHistory(u.world), []);
  /* the turn count never runs back, so the reopened promise is settled by the very next turn */
  assert.deepEqual(beats(turn(u.world, "Mara waits").p, "broken"), ["Promise broken: Mara promised Sefa to bring the Ledger page by turn 4, and turn 4 went by without it."]);
  /* replay from the checkpoint reproduces every record */
  const entries = u.world.log.filter((e) => e.rev > start.rev);
  const re = M.replay(start, entries);
  assert.ok(re.ok, re.error);
  assert.equal(M.digest(re.world), M.digest(u.world));
  /* the state at the turn it was made, and a branch from there: the promise keeps its distance */
  const made = u.world.log.find((e) => e.kind === "turn" && /promises/.test(e.action));
  const at = M.stateAt(u.world, made.rev);
  assert.ok(at.ok, at.error + " :: " + M.validateWorld(u.world).errors.join(" / "));
  assert.equal(M.promisesOf(at.state)[0].due, 4);
  const b = M.branch(u.world, made.rev, { now: now(), id: "w-branch" });
  assert.ok(b.ok, b.error);
  const [bv] = M.promisesOf(b.world);
  assert.equal(bv.due, 2, "made on turn 2 for turn 4: two turns ahead on the branch too");
  assert.deepEqual(M.verifyHistory(b.world), []);
  /* on the branch the page is fetched and handed over in time */
  let x = turn(b.world, "go to Salt Stair").w;
  const t = turn(x, "get the Ledger page; give the Ledger page to Sefa");
  assert.deepEqual(beats(t.p, "kept"), ["Promise kept: Mara promised Sefa to bring the Ledger page, and now Sefa has Ledger page."]);
  assert.equal(t.w.relations[0].value, 2, "Word, kept: Trust +1");
  /* a new promise on the branch never takes an id the branch already holds */
  x = turn(t.w, "promise Harbor Watch to come to Gull Dock within 2 turns as an Oath").w;
  assert.equal(Object.keys(x.marks.vows).length, 2);
});

test("an author's choice can make a promise; the world keeps the last promises and refuses taking away what one needs", () => {
  let w = coast();
  w = defineAll(w, [{ op: "addEvent", item: { id: "ev-ask", title: "Sefa asks", chance: 100, once: true, when: "at Gull Dock",
    choices: [{ label: "Give your word", then: "Mara promises Sefa to bring the Ledger page within 3 turns" }, { label: "Say nothing", then: "fact: Sefa turns away" }] } }]);
  let t = turn(w, "Mara waits at the dock");
  assert.equal(t.w.marks.pending, "ev-ask");
  t = turn(t.w, "choose 1");
  assert.deepEqual(beats(t.p, "promise"), ["Mara promises Sefa to bring the Ledger page, by turn 6."]);
  w = t.w;
  /* an author's change can't take away who made an open promise, who is owed it, or its kind */
  for (const [c, re] of [[{ op: "removeCharacter", id: "c-sefa" }, /relationship|still owed/], [{ op: "removePromiseKind", id: "pk-word" }, /still open/]]) {
    const r = M.define(w, w.rev, c, { now: now() });
    assert.ok(!r.ok); assert.match(r.error, re);
  }
  const r = M.define(w, w.rev, { op: "removeItem", id: "it-page" }, { now: now() });
  assert.ok(!r.ok, "an open promise's condition must still read"); assert.match(r.error, /can't be checked any more/);
  /* open promises are capped, and once LIMITS.vows are kept the oldest settled one is let go as a recorded change */
  assert.equal(M.LIMITS.openVows, 8);
  assert.equal(M.LIMITS.vows, 24);
});

test("the storyteller may propose a promise; the engine reads it and refuses one it can't keep", () => {
  const w = coast();
  const ok = M.fromSuggestion(w, { narration: "Mara looks Sefa in the eye.", effects: ["Mara promises Sefa to bring the Ledger page by turn 6"] }, REG);
  assert.ok(ok.ok, (ok.errors || []).join());
  assert.equal(beats(ok.proposal, "promise").length, 1);
  const bad = M.fromSuggestion(w, { narration: "Mara swears.", effects: ["Mara promises the Moon to bring the Ledger page by turn 6"] }, REG);
  assert.equal(bad.ok, false); assert.match(bad.errors[0], /no one or nowhere called "the Moon"/);
  const told = M.fromSuggestion(w, { narration: "Mara promises Sefa to bring the Ledger page by turn 6", effects: [] }, REG);
  assert.equal(told.ok, false); assert.match(told.errors[0], /narration would change the world/);
  const man = M.manifest(w, REG);
  assert.ok(man.cannot.some((c) => /Keep or break a promise by saying so/.test(c)));
  assert.deepEqual(M.modelBrief(w, REG).promises.kinds.map((k) => k.name), ["Word", "Oath"]);
  assert.match(TL.prompt(w, REG, "Mara gives her word"), /This world keeps promises/);
  /* the offline storyteller passes a told promise to the engine as it is, or gives the engine's reason */
  const l = TL.loom(w, "Mara promises Sefa to bring the Ledger page by turn 6");
  assert.deepEqual(l.effects, ["Mara promises Sefa to bring the Ledger page by turn 6"]);
  assert.equal(l.narration, "Mara gives Sefa their word.");
  assert.match(TL.loom(w, "Mara promises Nobody to bring the Ledger page by turn 6").error, /Nobody/);
});

test("a broken promise is a wrong a later apology is weighed against, and amends can put it to rest", () => {
  let w = coast();
  w = turn(w, "Mara promises Sefa to bring the Ledger page within 2 turns").w;
  w = turn(w, "go to Salt Stair").w;
  w = turn(w, "get the Ledger page").w;            // turn 4: the page is Mara's, not Sefa's: broken
  assert.equal(M.promisesOf(w)[0].state, "broken");
  const offer = TL.offers(w, "c-mara").find((o) => /amends/.test(o.label));
  assert.ok(offer, "a broken promise makes an apology worth offering");
  assert.equal(offer.label, "Give back the Ledger page and make amends with Sefa", "what was promised is what the wrong was about");
  const sorry = TL.loom(w, "Mara apologizes to Sefa");
  assert.ok(sorry.why.some((x) => /Sefa remembers being let down by Mara, so the bar is 2 higher/.test(x)), sorry.why.join(" / "));
  assert.ok(sorry.why.some((x) => /still has the Ledger page the wrong was about/.test(x)));
  assert.match(sorry.narration, /Sefa hasn't forgotten: Mara broke the promise to bring the Ledger page \(by turn 4\)/);
  /* amends recorded after the breaking put it to rest */
  const mended = turn(w, "Sefa remembers: Mara made amends").w;
  assert.match(TL.loom(mended, "Mara apologizes to Sefa").why.join(" "), /already forgave Mara/);
});

test("the table labels the promise beats, shows open promises with their turn, and offers the author's form", () => {
  const map = /const BEAT = \{([\s\S]*?)\};/.exec(TABLE)[1];
  for (const kind of ["promise", "kept", "broken"]) assert.ok(M.BEATS.includes(kind)), assert.match(map, new RegExp(`\\b${kind}: "`));
  assert.match(TABLE, /function promisesView\(\)/);
  assert.match(TABLE, /kind: "PromiseKind", title: "Add a kind of promise"/);
  assert.match(TABLE, /if \(\/\^vow\\\.\/\.test\(path\)\) return vowWords\(v\);/);
  assert.match(readFileSync(new URL("../../pillars/mythos/table.css", import.meta.url), "utf8"), /prefers-reduced-motion: reduce\) \{ \.lt-v-fresh \{ animation: none/);
});

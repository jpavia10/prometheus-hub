/* Mythos R26 laws and customs: a place, a codex entry or the whole world can forbid or expect deeds, named in the
   world's own terms. A deed done where a law holds (and seen, where it asks to be seen) breaks or honours it, the beat
   names the law, the deed and what follows, and only what the author wrote follows. Factions answer real breaches:
   a pursuit "when Shrine Law is broken", a standing deed "breaking Shrine Law", a quest or an event reading it.
   Nothing is built in; a world without laws plays and hashes as before. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const TABLE = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
const CSS = readFileSync(new URL("../../pillars/mythos/table.css", import.meta.url), "utf8");
const TELLER = readFileSync(new URL("../../pillars/mythos/table-teller.js", import.meta.url), "utf8");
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
const refused = (w, action) => { const p = M.step(w, action); assert.ok(!p.ok, `${action} should be refused`); return p.errors.join(" | "); };
const edit = (w, path, raw) => { const r = M.commit(w, w.rev, M.proposeEdit(w, path, raw), { now: now() }); assert.ok(r.ok, r.error); return r.world; };
const bad = (w, change) => { const r = M.define(w, w.rev, change, { now: now() }); assert.ok(!r.ok, `${change.op} should be refused`); return r.error; };
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);
const ch = (p) => Object.fromEntries(p.changes.map((c) => [c.field, [c.from, c.to]]));
const blank = () => { tick = 0; return M.createWorld({ id: "w-blank", name: "Nothing Yet", seed: 3, now: T0 }).world; };

/* Thornwick: a village with a shrine kept by an order, and an inn whose guests are expected to rest before moving on.
   The Shrine Law is the Keepers' (it holds where they stand) and is seen only by day; the Guest Custom is the Inn's. */
function thornwick({ laws = true } = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-thorn", name: "Thornwick", seed: 7, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 50, default: 5 }, { label: "Night", type: "boolean", default: false }],
    characters: [{ id: "c-mara", name: "Mara" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-gate", name: "Gate" } },
    { op: "addPlace", item: { id: "p-shrine", name: "Old Shrine", links: ["Gate"] } },
    { op: "addPlace", item: { id: "p-inn", name: "Inn", links: ["Gate", "Old Shrine"] } },
    { op: "addItem", item: { id: "it-bell", name: "Silver Bell", qty: 1, holder: "Old Shrine" } },
    { op: "addItem", item: { id: "it-rope", name: "Rope", qty: 1, holder: "Gate" } },
    { op: "addKind", kind: { id: "k-order", label: "Order" } },
    { op: "addTrait", kind: "k-order", trait: { label: "Wrath", type: "int", min: 0, max: 9, default: 0 } },
    { op: "addEntity", entity: { id: "en-keepers", kind: "Order", name: "Keepers", place: "Old Shrine" } },
  ]);
  if (laws) w = defineAll(w, [
    { op: "addLaw", item: { id: "lw-shrine", name: "Shrine Law", who: "Keepers", rule: "forbids", deeds: "taking from Old Shrine", witness: "not Night",
      broken: "Keepers Wrath +2; fact: The keepers bar the shrine", text: "Nothing leaves the shrine but prayer." } },
    { op: "addLaw", item: { id: "lw-guest", name: "Guest Custom", who: "Inn", rule: "expects", deeds: "resting at Inn", honoured: "Coin +1", broken: "Inn remembers: the party left without resting" } },
    { op: "addAgenda", item: { id: "ag-hunt", who: "Keepers", goal: "Punish thieves", when: "when Shrine Law is broken", then: "Keepers Wrath +1", text: "send out the bell-ringers" } },
    { op: "addQuest", item: { id: "qu-amends", title: "Make amends", goal: "Keepers Wrath <= 0", opens: "Shrine Law is broken" } },
    { op: "addStanding", item: { id: "sd-shrine", who: "Old Shrine", min: -5, max: 5, deeds: [{ on: "breaking Shrine Law", by: -2, text: "The doors close to you." }] } },
    { op: "addEvent", item: { id: "ev-hunt", title: "The Keepers' hunt", chance: 100, when: "turns since breaking Shrine Law == 1", once: true, text: "Torches on the road." } },
  ]);
  return edit(w, "at", "Old Shrine");
}

test("a blank world stays blank: no laws, no brief, no note, and law words stay the story's own", () => {
  const w = blank();
  assert.ok(!("laws" in M.modelBrief(w, REG)));
  assert.ok(!M.manifest(w, REG).cannot.some((c) => /law/i.test(c)));
  assert.deepEqual(M.lawsHere(w), []);
  const p = M.step(w, "The old law is broken");
  assert.ok(p.ok, p.errors.join());
  assert.equal(p.narration, "The old law is broken");
  assert.deepEqual(p.changes, []);
  /* in a blank world a law can name nothing: every deed is refused with the reason */
  assert.match(bad(w, { op: "addLaw", item: { name: "Old Law", rule: "forbids", deeds: "taking from Old Shrine" } }), /isn't a deed this world can notice/);
  /* a world without laws records the same as before: adding a law and removing it leaves the very same state */
  const x = thornwick({ laws: false });
  const d0 = M.digest(x);
  const y = defineAll(x, [{ op: "addLaw", item: { id: "lw-x", name: "Quiet Law", rule: "forbids", deeds: "leaving Gate" } }]);
  assert.notEqual(M.digest(y), d0);
  const z = defineAll(y, [{ op: "removeLaw", id: "lw-x" }]);
  assert.equal(M.digest(z), d0);
  assert.ok(!("laws" in z));
  /* and plays as it did: taking the bell names no law */
  const t = turn(x, "get the Silver Bell");
  assert.deepEqual(t.p.story.map((b) => b.kind), ["item"]);
});

test("a law names only what the world has; anything unknown is refused with the reason", () => {
  const w = thornwick();
  const law = (item) => bad(w, { op: "addLaw", item: { name: "Test Law", rule: "forbids", deeds: "taking from Old Shrine", ...item } });
  assert.match(law({ deeds: "taking from Atlantis" }), /isn't a deed this world can notice/);
  assert.match(law({ who: "Nobody" }), /no place or codex entry called "Nobody"/);
  assert.match(law({ at: "Moonbase" }), /no place called "Moonbase"/);
  assert.match(law({ witness: "Moon is full" }), /Test Law: "Moon is full" isn't a condition/);
  assert.match(law({ broken: "Gold +5" }), /Test Law: There's no field called "Gold"/);
  assert.match(law({ deeds: "breaking Shrine Law" }), /answers what the party does, not another law/);
  assert.match(law({ deeds: "trading at Gate" }), /No one trades in this world/);
  assert.match(law({ deeds: "breaking a promise" }), /no promises to break/);
  assert.match(law({ deeds: "" }), /Name what Test Law forbids/);
  assert.match(law({ honoured: "Coin +1" }), /forbids, and not doing something is never recorded/);
  assert.match(law({ rule: "suggests" }), /either forbids some deeds or expects them/);
  assert.match(law({ name: "Shrine Law" }), /Two laws or customs share a name/);
  assert.match(bad(w, { op: "addLaw", item: { name: "Everywhere Custom", rule: "expects", deeds: "resting", broken: "Coin -1" } }), /applies everywhere, so the party never leaves it/);
  /* what a law depends on can't be taken away first */
  assert.match(bad(defineAll(w, [{ op: "removeAgenda", id: "ag-hunt" }]), { op: "removeEntity", id: "en-keepers" }), /Shrine Law is held there/);
  assert.match(bad(w, { op: "removePlace", id: "p-inn" }), /Guest Custom is held there/);
  assert.match(bad(w, { op: "removeLaw", id: "lw-shrine" }), /breaking/); /* a standing and an event still read it */
});

test("a seen breach names the law, the deed and what follows; the Keepers, a quest, a standing and an event answer it", () => {
  const w = thornwick();
  const rev = w.rev, d0 = M.digest(w);
  const p = M.step(w, "get the Silver Bell");
  assert.ok(p.ok, p.errors.join());
  assert.equal(w.rev, rev); assert.equal(M.digest(w), d0); /* a preview only */
  assert.deepEqual(beats(p, "breach"), ["Shrine Law is broken: the Silver Bell was taken from Old Shrine. What follows: Keepers Wrath +2; fact: The keepers bar the shrine."]);
  assert.deepEqual(beats(p, "standing"), ["Old Shrine standing −2: Shrine Law was broken. The doors close to you."]);
  assert.deepEqual(beats(p, "meanwhile"), ["Meanwhile, Keepers send out the bell-ringers."]);
  assert.deepEqual(beats(p, "quest"), ["A new chance: Make amends."]);
  assert.deepEqual(p.story.map((b) => b.kind), ["item", "breach", "standing", "meanwhile", "quest"]);
  const c = ch(p);
  assert.deepEqual(c["broke.lw-shrine"], ["", 1]);
  assert.deepEqual(c["ent.en-keepers.wrath"], [0, 3]); /* +2 from the law, +1 from the Keepers' own pursuit */
  assert.deepEqual(c["stand.sd-shrine"], [0, -2]);
  assert.deepEqual(c["time.law.lw-shrine"], ["", 1]);
  assert.deepEqual(p.factsAdded, ["The keepers bar the shrine"]);
  let t = turn(w, "get the Silver Bell");
  assert.equal(t.w.marks.broke["lw-shrine"], 1);
  assert.ok(M.readCond(t.w, "Shrine Law is broken").test({ ...t.w, turns: 1 }));
  /* the next turn: "turns since breaking Shrine Law == 1" brings the hunt, and the pursuit stays still */
  t = turn(t.w, "go to Gate");
  assert.deepEqual(beats(t.p, "event"), ["The Keepers' hunt. Torches on the road."]);
  assert.equal(beats(t.p, "meanwhile").length, 0);
  assert.equal(beats(t.p, "breach").length, 0);
  /* elsewhere the Shrine Law doesn't hold: taking the rope from the Gate breaks nothing */
  const r = turn(t.w, "get the Rope");
  assert.deepEqual(r.p.story.map((b) => b.kind), ["item"]);
  /* breaking it again on a later turn: the pursuit acts on each turn it is broken */
  let v = turn(turn(r.w, "drop the Silver Bell").w, "go to Old Shrine").w;
  v = edit(v, "held.it-bell", "Old Shrine");
  const again = turn(v, "get the Silver Bell");
  assert.equal(beats(again.p, "breach").length, 1);
  assert.equal(beats(again.p, "meanwhile").length, 1);
  assert.deepEqual(ch(again.p)["broke.lw-shrine"], [1, again.w.turns]);
});

test("a deed done unseen breaks nothing, and says so", () => {
  let w = edit(thornwick(), "night", true);
  const p = M.step(w, "get the Silver Bell");
  assert.ok(p.ok, p.errors.join());
  assert.deepEqual(beats(p, "unseen"), ["Unseen: the Silver Bell was taken from Old Shrine. Shrine Law holds only when not Night, so it isn't broken."]);
  assert.equal(beats(p, "breach").length, 0);
  assert.equal(beats(p, "meanwhile").length, 0);
  assert.deepEqual(Object.keys(ch(p)), ["held.it-bell"]);
});

test("a custom is honoured once a stay, and broken by leaving without it; rest becomes a verb because of it", () => {
  let w = edit(thornwick(), "at", "Inn");
  assert.ok(M.suggestActions(w, 20).some((s) => s.kind === "rest"), "a custom whose deed is a rest makes rest a verb");
  assert.ok(M.manifest(w, REG).verbs.some((v) => v.form === "rest"));
  /* resting elsewhere honours nothing */
  let t = turn(edit(w, "at", "Gate"), "rest");
  assert.equal(beats(t.p, "honoured").length, 0);
  t = turn(turn(t.w, "go to Inn").w, "rest");
  assert.deepEqual(beats(t.p, "honoured"), ["Guest Custom is honoured: the party rested at Inn. What follows: Coin +1."]);
  assert.deepEqual(ch(t.p), { "honoured.lw-guest": [false, true], coin: [5, 6] });
  t = turn(t.w, "rest");
  assert.equal(beats(t.p, "honoured").length, 0, "once a stay");
  t = turn(t.w, "go to Gate");
  assert.equal(beats(t.p, "breach").length, 0);
  assert.deepEqual(ch(t.p)["honoured.lw-guest"], [true, false]);
  t = turn(turn(t.w, "go to Inn").w, "go to Gate");
  assert.deepEqual(beats(t.p, "breach"), ["Guest Custom is broken: the party left Inn without resting at Inn. What follows: Inn remembers: the party left without resting."]);
  assert.deepEqual(t.p.factsAdded, ["Inn remembers: the party left without resting"]);
  assert.equal(t.w.marks.broke["lw-guest"], t.w.turns);
});

test("trading and breaking a promise are deeds a law can forbid; a promise broken at its turn breaks the law that turn", () => {
  tick = 0;
  let w = M.createWorld({ id: "w-quay", name: "Quay", seed: 5, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 20, default: 6 }, { label: "Lamp oil", type: "int", min: 0, max: 9, default: 0 }],
    characters: [{ id: "c-ona", name: "Ona" }, { id: "c-sefa", name: "Sefa" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-market", name: "Market" } },
    { op: "addPlace", item: { id: "p-pier", name: "Pier", links: ["Market"] } },
    { op: "addMarket", item: { id: "mk-m", who: "Market", goods: "sells Lamp oil for 2 Coin" } },
    { op: "addPromiseKind", item: { id: "pk-word", name: "Word" } },
    { op: "addLaw", item: { id: "lw-charter", name: "Guild Charter", rule: "forbids", deeds: "trading at Market\nbreaking a promise to Sefa", broken: "Coin -1" } },
  ]);
  w = edit(w, "at", "Market");
  let t = turn(w, "buy Lamp oil");
  assert.deepEqual(beats(t.p, "breach"), ["Guild Charter is broken: the party traded with Market. What follows: Coin -1."]);
  assert.deepEqual(ch(t.p).coin, [6, 3]);
  t = turn(t.w, "Ona promises Sefa that Lamp oil >= 5 within 1 turns");
  assert.equal(beats(t.p, "breach").length, 0);
  t = turn(t.w, "go to Pier");
  assert.equal(beats(t.p, "broken").length, 1);
  assert.deepEqual(beats(t.p, "breach"), ["Guild Charter is broken: Ona broke a promise to Sefa. What follows: Coin -1."]);
  assert.deepEqual(t.p.story.map((b) => b.kind).slice(-2), ["broken", "breach"]);
});

test("breaches undo, replay, branch and verify like any change; the record can't be edited by hand", () => {
  const w = thornwick();
  const t = turn(w, "get the Silver Bell");
  assert.deepEqual(M.verifyHistory(t.w), []);
  const u = M.undo(t.w, t.w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(M.digest(u.world), M.digest(w));
  assert.ok(!(u.world.marks.broke || {})["lw-shrine"]);
  const rp = M.replay(w, t.w.log);
  assert.ok(rp.ok, rp.error);
  assert.equal(M.digest(rp.world), M.digest(t.w));
  const at = M.stateAt(t.w, w.rev);
  assert.ok(at.ok, at.error);
  assert.equal(M.digest(at.state), M.digest(w));
  /* a branch keeps the breach's age: broken on the branch's turn 0, so the hunt still comes on its first turn */
  const b = M.branch(t.w, t.w.rev, { now: now(), id: "w-thorn-b" });
  assert.ok(b.ok, b.error);
  assert.equal(b.world.marks.broke["lw-shrine"], 0);
  const first = turn(b.world, "go to Gate");
  assert.deepEqual(beats(first.p, "event"), ["The Keepers' hunt. Torches on the road."]);
  assert.match(M.proposeEdit(t.w, "broke.lw-shrine", 0).errors[0], /isn't in this world/);
  assert.match(M.proposeEdit(t.w, "honoured.lw-guest", true).errors[0], /isn't in this world/);
  /* a damaged record is refused when read */
  const broken = structuredClone(t.w); broken.marks.broke["lw-shrine"] = 99;
  assert.ok(!M.validateWorld(broken).ok);
  const stray = structuredClone(t.w); stray.marks.honoured = ["lw-shrine"];
  assert.ok(!M.validateWorld(stray).ok);
});

test("no one declares a law broken by saying so: not the player, not the storyteller", () => {
  const w = thornwick();
  assert.match(refused(w, "break the Shrine Law"), /Shrine Law is broken or honoured only by what the party does/);
  assert.match(refused(w, "the Guest Custom is honoured"), /Guest Custom/);
  const told = M.fromSuggestion(w, { narration: "Shrine Law is broken." }, REG);
  assert.ok(!told.ok);
  assert.match(told.errors[0], /set aside/);
  const eff = M.fromSuggestion(w, { narration: "A keeper glares.", effects: ["Shrine Law is broken"] }, REG);
  assert.ok(!eff.ok);
  assert.match(eff.errors[0], /only by what the party does/);
  /* a proposal of the deed itself is judged by the world, like the player's */
  const ok = M.fromSuggestion(w, { narration: "Mara reaches for the bell.", effects: ["get the Silver Bell"] }, REG);
  assert.ok(ok.ok, (ok.errors || []).join());
  assert.equal(beats(ok.proposal, "breach").length, 1);
});

test("the manifest and brief mention laws only where they exist, and say where each holds", () => {
  const w = thornwick();
  assert.ok(M.manifest(w, REG).cannot.some((c) => /^Break or honour a law or custom by saying so/.test(c)));
  const brief = M.modelBrief(w, REG);
  assert.deepEqual(brief.laws.map((l) => [l.name, l.heldBy, l.where, l.here]), [["Shrine Law", "Keepers", ["Old Shrine"], true], ["Guest Custom", "Inn", ["Inn"], false]]);
  assert.deepEqual(brief.laws[0].forbids, ["taking from Old Shrine"]);
  assert.equal(brief.laws[0].seenOnlyWhen, "not Night");
  assert.deepEqual(M.lawsHere(w).map((l) => l.name), ["Shrine Law"]);
  assert.deepEqual(M.lawsHere(edit(w, "at", "Gate")), []);
  const t = turn(w, "get the Silver Bell");
  assert.equal(M.lawsHere(t.w)[0].lastBroken, 1);
  assert.equal(M.modelBrief(t.w, REG).laws[0].lastBrokenTurnsAgo, 0);
  /* a law held by the world holds everywhere */
  const x = defineAll(w, [{ op: "addLaw", item: { id: "lw-road", name: "Road Peace", rule: "forbids", deeds: "leaving Gate" } }]);
  assert.deepEqual(M.lawsHere(edit(x, "at", "Inn")).map((l) => [l.name, l.everywhere]), [["Guest Custom", false], ["Road Peace", true]]);
  assert.deepEqual(M.lawsHere(edit(x, "at", "Gate")).map((l) => l.name), ["Road Peace"]);
  assert.match(TELLER, /brief\.laws \? "- This world has laws and customs/);
});

test("the table labels law beats, lists laws in the sheet, offers the form and a quiet note on the stage", () => {
  const map = /const BEAT = \{([\s\S]*?)\};/.exec(TABLE);
  assert.ok(map);
  for (const kind of M.BEATS) assert.match(map[1], new RegExp(`\\b${kind}: "`), `a label for ${kind} beats`);
  assert.match(TABLE, /kind: "Law", title: "Add a law or custom"/);
  assert.match(TABLE, /lt-sec-laws/);
  const view = /function lawsView\(\) \{([\s\S]*?)\n  \}\n/.exec(TABLE);
  assert.ok(view, "lawsView");
  assert.match(view[1], /E\.lawsHere/);
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{ \.lt-law-fresh \{ animation: none !important; \} \}/);
  /* the sheet's Law form reads back what the engine made */
  const w = thornwick(), l = w.laws.find((x) => x.id === "lw-guest");
  assert.equal(M.lawLines(l), "resting at Inn");
  assert.deepEqual(l, { id: "lw-guest", name: "Guest Custom", who: "p-inn", expects: ["resting at Inn"], broken: "Inn remembers: the party left without resting", honoured: "Coin +1" });
  const re = defineAll(w, [{ op: "updateLaw", id: "lw-guest", item: { name: "Guest Custom", who: "Inn", rule: "expects", deeds: "resting at Inn", at: "Inn, Gate", witness: "", broken: "", honoured: "Coin +1", text: "" } }]);
  assert.deepEqual(re.laws.find((x) => x.id === "lw-guest").at, ["p-inn", "p-gate"]);
  assert.ok(!("broken" in re.laws.find((x) => x.id === "lw-guest")));
});

/* Mythos flagship engine (R2 on top of V4.1 31-MYTHOS-01/02): places, character stats, relationships, world rules,
   events with choices, quests, timelines and branches, registry-driven presentation and the storyteller interface.
   Fixtures are synthetic. The R1 fixture file was written by the R1 engine and must read and replay unchanged. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-14T09:00:00.000Z";
const at = (n) => new Date(Date.parse(T0) + n * 60000).toISOString();
let tick = 0;
const now = () => at(++tick);

function def(w, change) {
  const r = M.define(w, w.rev, change, { now: now() });
  assert.ok(r.ok, `${change.op}: ${r.error}`);
  return r.world;
}
function turn(w, action) {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${p.errors.join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, `${action}: ${r.error}`);
  return { w: r.world, p, entry: r.entry };
}
const idOf = (w, key, name) => w[key].find((x) => (x.name || x.title || x.label) === name).id;

/** A small sea-crossing world built from blank, the way an author would at the table. */
function drift() {
  tick = 0;
  let w = M.createWorld({ id: "w-drift", name: "The Salt Drift", seed: 424242, now: T0, premise: "A crew of two crosses an unmapped sea.",
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 10 }, { label: "Food", type: "int", min: 0, max: 12, default: 4 },
      { label: "Credits", type: "int", min: 0, default: 20 }, { label: "Lantern", type: "boolean" }],
    characters: [{ id: "c-mara", name: "Mara", facts: "Reads the stars" }, { id: "c-ilo", name: "Ilo", facts: "Mends anything" }] }).world;
  w = def(w, { op: "addStat", stat: { label: "Wits", type: "int", min: -3, max: 10, default: 1 } });
  w = def(w, { op: "addStat", stat: { label: "Grit", type: "int", min: -3, max: 10, default: 1 } });
  w = def(w, { op: "setStats", id: "c-mara", stats: { wits: 5, grit: 1 } });
  w = def(w, { op: "setStats", id: "c-ilo", stats: { wits: 0, grit: 4 } });
  w = def(w, { op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Salt, rope and gulls." } });
  w = def(w, { op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "The water turns green and still.", links: ["Gull Dock"] } });
  w = def(w, { op: "addPlace", item: { id: "p-isle", name: "Ember Isle", text: "Smoke over black sand.", links: "Glass Reef" } });
  w = def(w, { op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 2, min: -5, max: 5 } });
  w = def(w, { op: "addRule", item: { id: "ru-hunger", name: "Hunger", when: "every turn", then: "Food -1" } });
  w = def(w, { op: "addRule", item: { id: "ru-starve", name: "Starving", when: "Food <= 0", then: "Hull -2; Mara and Ilo Trust -1", text: "The crew goes hungry." } });
  w = def(w, { op: "addRule", item: { id: "ru-smoke", name: "First smoke", when: "at Ember Isle", then: "fact: Someone lives on Ember Isle", once: true, text: "A thread of smoke rises from the trees." } });
  w = def(w, { op: "addQuest", item: { id: "q-isle", title: "Make landfall", goal: "at Ember Isle", text: "Find solid ground." } });
  w = def(w, { op: "addEvent", item: { id: "ev-squall", title: "Squall", text: "Black clouds roll in.", chance: 100, when: "at Glass Reef",
    choices: [{ label: "Reef the sails", check: "Wits vs 12", then: "fact: The sails held", else: "Hull -3" }, { label: "Run before the wind", then: "Mara and Ilo Trust +1; Food -1" }] } });
  w = def(w, { op: "setPresentation", cues: [{ when: "at Glass Reef", cue: "weather", params: { kind: "rain", strength: 0.8 } }, { when: "Hull <= 4", cue: "light.mood", params: { tone: "ember" } }, { when: "always", cue: "made.up", params: {} }] });
  const e = M.proposeEdit(w, "at", "Gull Dock");
  assert.ok(e.ok, e.errors.join());
  const r = M.commit(w, w.rev, e, { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

test("R1 worlds read, hash and replay exactly as the R1 engine wrote them", () => {
  const fx = JSON.parse(readFileSync(new URL("./fixtures/mythos-r1-world.json", import.meta.url), "utf8")).world;
  assert.deepEqual(M.validateWorld(fx), { ok: true, errors: [] });
  assert.equal(M.digest(fx), fx.log[fx.log.length - 1].digestAfter);
  const created = M.createWorld({ id: fx.id, name: fx.name, seed: fx.seed, now: fx.createdAt, fields: fx.fields, characters: fx.characters }).world;
  assert.equal(created.log[0].hash, fx.log[0].hash, "the creation record hashes the same");
  const rp = M.replay(created, fx.log.slice(1));
  assert.ok(rp.ok, rp.error);
  assert.equal(JSON.stringify(rp.world.log), JSON.stringify(fx.log), "every replayed record is byte for byte the same");
  for (const e of fx.log) assert.ok(!("story" in e), "R1 turns carry no story key");
});

test("a blank world grows places, stats, relationships, rules, events and quests, and stays valid at every step", () => {
  const w = drift();
  assert.deepEqual(M.validateWorld(w), { ok: true, errors: [] });
  assert.equal(w.marks.at, "p-dock");
  assert.deepEqual(w.characters.map((c) => c.stats), [{ wits: 5, grit: 1 }, { wits: 0, grit: 4 }]);
  assert.equal(w.places.find((p) => p.id === "p-isle").links[0], "p-reef");
  /* presentation is outside the authoritative state: changing it doesn't move the digest */
  const before = M.digest(w);
  const p2 = M.define(w, w.rev, { op: "setPresentation", cues: [] }, { now: now() });
  assert.ok(p2.ok);
  assert.equal(M.digest(p2.world), before);
  assert.equal(p2.entry.digestBefore, p2.entry.digestAfter);
});

test("a played journey: travel along paths, rules, an event with a stat check, a relationship, a quest, then undo", () => {
  let w = drift(), r;
  /* paths are enforced: the isle is only reached through the reef */
  const blocked = M.step(w, "go to Ember Isle");
  assert.equal(blocked.ok, false);
  assert.match(blocked.errors[0], /no way from Gull Dock to Ember Isle/);
  r = turn(w, "We cast off at dawn; go to Glass Reef"); w = r.w;
  assert.deepEqual(r.p.story.map((b) => b.kind), ["place", "event"]);
  assert.equal(w.values.food, 3, "Hunger ran");
  assert.equal(w.marks.pending, "ev-squall", "the squall waits for an answer");
  assert.equal(r.entry.rolls[0].why, "fate");
  /* while an event waits, nothing else may change the world */
  const busy = M.step(w, "Credits +5");
  assert.equal(busy.ok, false);
  assert.match(busy.errors[0], /First answer "Squall"/);
  assert.deepEqual(M.suggestActions(w).map((s) => s.action), ["choose 1", "choose 2"]);
  r = turn(w, "choose 1 with Mara"); w = r.w;
  const chk = r.entry.rolls.find((x) => x.why === "Mara's Wits");
  assert.ok(chk && chk.mod === 5 && chk.vs === 12);
  assert.equal(w.marks.pending, undefined);
  if (chk.outcome === "success") assert.ok(w.facts.includes("The sails held")); else assert.equal(w.values.hull, 7);
  r = turn(w, "go to Ember Isle"); w = r.w;
  assert.ok(w.facts.includes("Someone lives on Ember Isle"), "the once-rule fired on arrival");
  assert.deepEqual(w.marks.done, ["q-isle"]);
  assert.deepEqual(w.marks.spent, ["ru-smoke"]);
  assert.deepEqual(r.p.story.map((b) => b.kind), ["place", "rule", "quest"]);
  /* this turn Hunger takes the last food, so Starving fires too: Trust ends 2 + 2 - 1 */
  const hullBefore = w.values.hull;
  r = turn(w, "Mara and Ilo Trust +2; Ilo Grit +1; Ilo patches the hull"); w = r.w;
  assert.equal(w.values.food, 0);
  assert.equal(w.relations[0].value, 3);
  assert.equal(w.values.hull, hullBefore - 2);
  assert.equal(w.characters[1].stats.grit, 5);
  assert.deepEqual(r.p.story, [{ kind: "rule", text: "The crew goes hungry." }]);
  /* the edge rule fires once, on the turn Food reaches 0, not on every turn after */
  const hullAtZero = w.values.hull;
  r = turn(w, "We rest"); w = r.w;
  r = turn(w, "Still resting"); w = r.w;
  assert.equal(w.values.hull, hullAtZero, "Starving fired once, on the edge");
  assert.equal(M.validateWorld(w).ok, true);
  /* undo is a new revision that puts the whole richer state back, marks included */
  const back = M.stateAt(w, w.rev - 4);
  assert.ok(back.ok, back.error);
  let u = w;
  for (let i = 0; i < 4; i++) { const x = M.undo(u, u.rev, { now: now() }); assert.ok(x.ok, x.error); u = x.world; }
  assert.equal(M.digest(u), M.digest(back.state));
  assert.equal(u.marks.at, "p-reef", "four undos go back past landfall");
  assert.equal(u.characters[1].stats.grit, 4, "the stat change was undone");
  assert.equal(u.marks.done, undefined, "the quest is open again");
  assert.equal(u.marks.spent, undefined, "the once-rule can fire again");
  assert.ok(!u.facts.includes("Someone lives on Ember Isle"));
  assert.equal(u.rev, w.rev + 4);
  assert.deepEqual(M.validateWorld(u), { ok: true, errors: [] });
});

test("the same world, action and seed always give the same proposal; the log replays to the same records", () => {
  let w = drift();
  const cp = w;
  for (const a of ["go to Glass Reef", "choose 2", "go to Ember Isle", "Lantern = yes; Credits -3", "check Grit vs 8 then Hull +1", "roll 2d6+1 vs 7 then Credits +4 else Food +1"]) {
    const p1 = M.step(w, a), p2 = M.step(w, a);
    assert.deepEqual(p1, p2);
    w = turn(w, a).w;
  }
  const rp = M.replay(cp, w.log.filter((e) => e.rev > cp.rev));
  assert.ok(rp.ok, rp.error);
  assert.equal(JSON.stringify(rp.world.log), JSON.stringify(w.log));
});

test("rules: every N turns, while and edge triggers; numbers clamp at their limits; scripts must read", () => {
  let w = drift();
  w = def(w, { op: "addRule", item: { id: "ru-tide", name: "Tide", when: "every 2 turns", then: "Credits +1" } });
  w = def(w, { op: "addRule", item: { id: "ru-dark", name: "Dark", when: "while not Lantern", then: "Hull -1" } });
  const c0 = w.values.credits, h0 = w.values.hull;
  w = turn(w, "Wait").w; w = turn(w, "Wait").w;
  assert.equal(w.values.credits, c0 + 1);
  assert.equal(w.values.hull, h0 - 2);
  w = turn(w, "Lantern = yes").w;
  assert.equal(w.values.hull, h0 - 2, "while stops when the lantern is lit");
  for (let i = 0; i < 6; i++) w = turn(w, "Wait").w;
  assert.equal(w.values.food, 0, "Hunger clamps at the floor instead of failing the turn");
  /* a rule that names something the world doesn't have is refused when it's written */
  const bad = M.define(w, w.rev, { op: "addRule", item: { name: "Ghost", when: "every turn", then: "Ammo -1" } });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /Ammo/);
  const badWhen = M.define(w, w.rev, { op: "addRule", item: { name: "Ghost", when: "at Nowhere", then: "Food +1" } });
  assert.equal(badWhen.ok, false);
  /* and the world refuses changes that would leave a rule, event or quest unreadable */
  assert.equal(M.define(w, w.rev, { op: "removeField", id: "food" }).ok, false);
  assert.match(M.define(w, w.rev, { op: "removeCharacter", id: "c-mara" }).error, /Trust/);
  assert.match(M.define(w, w.rev, { op: "removePlace", id: w.marks.at }).error, /party is at/);
  assert.equal(M.define(w, w.rev, { op: "removeStat", id: "wits" }).ok, false, "the squall checks Wits");
});

test("malformed nested R2 data is refused without throwing", () => {
  let w = drift();
  w = turn(w, "go to Glass Reef").w;
  const paths = [];
  (function walk(v, p) {
    if (p.length) paths.push(p);
    if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], p.concat(k));
  })({ places: w.places, charFields: w.charFields, relations: w.relations, rules: w.rules, events: w.events, quests: w.quests, marks: w.marks, characters: w.characters }, []);
  const junk = [null, undefined, 7, -1, "", "x".repeat(5000), [], {}, { __proto__: { evil: 1 } }];
  let tries = 0, refused = 0;
  for (const p of paths) for (const j of junk) {
    const bad = JSON.parse(JSON.stringify(w));
    let o = bad;
    for (const k of p.slice(0, -1)) o = o[k];
    o[p[p.length - 1]] = j;
    tries++;
    let v;
    assert.doesNotThrow(() => { v = M.validateWorld(bad); });
    if (!v.ok) refused++;
    assert.doesNotThrow(() => M.step(bad, "go to Ember Isle"));
  }
  assert.ok(tries > 900, `tried ${tries}`);
  assert.ok(refused / tries > 0.9, `refused ${refused} of ${tries}`);
});

test("tampering with R2 history is caught: story, rolls, marks and stat records", () => {
  let w = drift();
  for (const a of ["go to Glass Reef", "choose 1 with Ilo", "go to Ember Isle", "Mara Wits +1"]) w = turn(w, a).w;
  const cases = [
    (x) => { x.log.find((e) => e.story).story[0].text = "Nothing happened."; },
    (x) => { x.log.find((e) => (e.rolls || []).some((r) => r.why === "fate")).rolls[0].why = "luck"; },
    (x) => { x.marks.done = []; },
    (x) => { x.marks = { at: "p-dock" }; },
    (x) => { x.characters[0].stats.wits = 9; },
    (x) => { const e = x.log.find((e) => (e.changes || []).some((c) => c.field.startsWith("char."))); e.changes[0].from = 0; },
    (x) => { const e = x.log.find((e) => (e.changes || []).some((c) => c.field === "at")); e.changes.find((c) => c.field === "at").to = "p-isle"; },
    (x) => { x.log.find((e) => e.story).story.push({ kind: "omen", text: "?" }); },
    (x) => { x.relations[0].value = 5; },
    (x) => { x.events[0].chance = 1; },
  ];
  for (const [i, mut] of cases.entries()) {
    const bad = JSON.parse(JSON.stringify(w));
    mut(bad);
    assert.equal(M.validateWorld(bad).ok, false, `case ${i} should be refused`);
    assert.equal(M.undo(bad, bad.rev).ok, false, `case ${i}: undo refuses`);
  }
});

test("timelines: inspect any revision, through definition changes, and branch from it", () => {
  let w = drift();
  const start = w.rev;
  for (const a of ["go to Glass Reef", "choose 2", "go to Ember Isle", "Credits -5", "Lantern = yes"]) w = turn(w, a).w;
  /* every definition change keeps what it replaced, so the whole kept log rebuilds, back to the world's creation */
  assert.ok(w.log.filter((e) => e.kind === "define" && e.rev > 1 && e.digestBefore !== e.digestAfter).every((e) => e.prior), "each state-changing define keeps its prior parts");
  for (let rev = 1; rev <= w.rev; rev++) {
    const s = M.stateAt(w, rev);
    assert.ok(s.ok, `rev ${rev}: ${s.error}`);
    assert.equal(M.digest(s.state), w.log.find((e) => e.rev === rev).digestAfter);
  }
  assert.equal(M.stateAt(w, 1).state.places, undefined, "at creation the world had no places yet");
  const b = M.branch(w, start + 2, { now: now() });
  assert.ok(b.ok, b.error);
  assert.deepEqual(M.validateWorld(b.world), { ok: true, errors: [] });
  assert.equal(M.digest(b.world), w.log.find((e) => e.rev === start + 2).digestAfter, "the branch starts from exactly that state");
  assert.deepEqual(b.world.origin, { worldId: w.id, rev: start + 2, digest: M.digest(b.world), name: w.name, turn: 2 });
  assert.notEqual(b.world.id, w.id);
  assert.notEqual(b.world.seed, w.seed);
  /* the branch plays on independently */
  const bt = turn(b.world, "Credits +10").w;
  assert.equal(bt.values.credits, w.log.find((e) => e.rev === start + 4).changes.find((c) => c.field === "credits").from + 10);
  const rows = M.timeline(w);
  assert.equal(rows.length, w.log.length);
  assert.ok(rows.every((r) => r.reachable), "every kept revision can be inspected");
});

test("history through definition changes: a damaged prior record is caught, and a define kept without one still stops the walk", () => {
  let w = drift();
  for (const a of ["go to Glass Reef", "choose 2"]) w = turn(w, a).w;
  const reseal = (world) => { let prev = ""; for (const e of world.log) { const body = { ...e }; delete body.hash; e.hash = M.sha256(prev + "|" + M.canonical(body)); prev = e.hash; } return world; };
  const target = w.log.find((e) => e.kind === "define" && e.prior && e.prior.places);
  assert.ok(target, "a define that added a place kept the earlier places");
  /* altered prior, chain resealed so only the digest walk can catch it */
  const bad = reseal(JSON.parse(JSON.stringify(w)));
  const be = bad.log.find((e) => e.rev === target.rev);
  be.prior.places = (be.prior.places || []).concat([{ id: "pl-forged", name: "Forged Cove", text: "", links: [] }]);
  reseal(bad);
  assert.equal(M.validateWorld(bad).ok, false, "a prior that doesn't rebuild the earlier digest fails verification");
  /* an entry with a prior key outside the state, or an empty prior, is refused outright */
  const odd = reseal(JSON.parse(JSON.stringify(w)));
  odd.log.find((e) => e.rev === target.rev).prior = { presentation: [] };
  assert.equal(M.validateWorld(reseal(odd)).ok, false);
  /* a define written without a prior (by an older engine, or too large to keep) is a barrier, as in R1 */
  const old = JSON.parse(JSON.stringify(w));
  delete old.log.find((e) => e.rev === target.rev).prior;
  reseal(old);
  assert.deepEqual(M.validateWorld(old), { ok: true, errors: [] });
  assert.equal(M.stateAt(old, target.rev - 1).code, "blocked");
  assert.ok(M.stateAt(old, target.rev).ok);
  assert.equal(M.timeline(old).find((r) => r.rev === target.rev - 1).reachable, false);
  /* a definition too large to keep is recorded without its prior, and the world still saves */
  let big = drift();
  const huge = "x".repeat(900);
  for (let i = 0; i < 20; i++) big = def(big, { op: "addPlace", item: { name: `Far shore ${i}`, text: huge } });
  const lastDef = big.log[big.log.length - 1];
  assert.ok(M.validateWorld(big).ok);
  assert.equal(lastDef.prior, undefined, "a prior over the size limit is left off");
});

test("presentation comes only from the capability registry: planned providers fall back, invented cues are dropped", () => {
  let w = drift();
  let r = turn(w, "go to Glass Reef"); w = r.w;
  const out = M.present(w, r.entry, REG);
  const ids = out.cues.map((c) => c.id);
  assert.ok(ids.includes("transition.fade") && out.cues.find((c) => c.id === "transition.fade").standsInFor === "transition.travel", "Grok's travel transition falls back to a fade");
  assert.ok(ids.includes("card.event"));
  assert.ok(ids.includes("weather") && out.cues.find((c) => c.id === "weather").params.kind === "rain");
  assert.ok(out.dropped.some((d) => d.id === "made.up" && /registry/.test(d.why)));
  for (const c of out.cues) assert.ok(REG.capabilities.some((x) => x.id === c.id), c.id);
  const withGrok = M.present(w, r.entry, REG, { providers: ["grok"] });
  assert.ok(withGrok.cues.some((c) => c.id === "transition.travel" && c.provider === "grok" && c.params.style === "voyage"));
  /* parameters are held to the registry's own limits */
  const clamp = M.resolveCues([{ cue: "weather", params: { kind: "lava", strength: 9 } }], REG);
  assert.deepEqual(clamp.cues[0].params, { kind: "mist", strength: 1 });
  assert.equal(M.resolveCues([{ cue: "weather" }], { format: "nope" }).cues.length, 0);
});

test("the storyteller proposes through the same door: readable effects only, nothing committed, no invented capabilities", () => {
  const w = drift();
  const brief = M.modelBrief(w, REG);
  assert.equal(brief.place.name, "Gull Dock");
  assert.deepEqual(brief.place.paths, ["Glass Reef"]);
  assert.ok(brief.cues.every((c) => REG.capabilities.find((x) => x.id === c.id).status === "available"));
  const good = M.fromSuggestion(w, { narration: "Gulls scatter as the line comes free", effects: ["go to Glass Reef", "Mara and Ilo Trust +1"], facts: ["The gulls followed"], cues: [{ cue: "light.mood", params: { tone: "cold" } }, { cue: "summon.dragon" }] }, REG);
  assert.ok(good.ok, good.errors.join());
  assert.equal(good.proposal.kind, "turn");
  assert.ok(good.proposal.changes.some((c) => c.field === "rel.r-trust"));
  assert.deepEqual(good.cues.map((c) => c.id), ["light.mood"]);
  assert.ok(good.dropped.some((d) => d.id === "summon.dragon"));
  assert.equal(w.rev, drift().rev, "suggesting commits nothing");
  const c = M.commit(w, w.rev, good.proposal, { now: now() });
  assert.ok(c.ok, c.error);
  /* narration that would itself change the world, invented fields and smuggled clauses are refused */
  assert.equal(M.fromSuggestion(w, { narration: "Hull -5" }, REG).ok, false);
  assert.match(M.fromSuggestion(w, { effects: ["Mana +3"] }, REG).errors[0], /Mana/);
  assert.equal(M.fromSuggestion(w, { effects: ["Credits +1; Hull = 0"] }, REG).ok, false);
  assert.equal(M.fromSuggestion(w, { narration: "The sea; Hull = 0" }, REG).ok, false, "a separator in narration can't start a change");
});

test("the page's registry mirror is identical to capabilities.json, and the stage handles exactly the registered cues", () => {
  const src = readFileSync(new URL("../../pillars/mythos/capabilities.js", import.meta.url), "utf8");
  const sandbox = {};
  new Function("self", "window", "globalThis", src)(sandbox, sandbox, sandbox);
  assert.deepEqual(sandbox.MYTHOS_CAPABILITIES, REG);
  const stage = readFileSync(new URL("../../pillars/mythos/table-stage.js", import.meta.url), "utf8");
  for (const c of REG.capabilities) assert.ok(stage.includes(`"${c.id}"`), `table-stage.js handles ${c.id}`);
});

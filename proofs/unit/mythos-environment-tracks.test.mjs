/* Mythos R27 fictional environment: an author can give a world its own tracks (time of day, season, weather, tide…),
   each a cycle or a weighted table of states that moves every so many turns, on a journey, on rest or by the world's
   own rules. Every move is a seeded draw recorded as a change with a beat that names its cause, so it previews,
   undoes, replays, branches and verifies. Conditions read a track; a track's state can carry presentation cues, checked
   against the registry, that the stage plays through its fictional-environment path. Nothing is read from the real
   sky, clock or place. A blank world stays blank: no default day, night or season. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const read = (p) => readFileSync(new URL(`../../pillars/mythos/${p}`, import.meta.url), "utf8");
const ENGINE = read("table-engine.js"), STAGE = read("table-stage.js"), TABLE = read("table.js"), CSS = read("table.css");
const T0 = "2026-12-15T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p, entry: r.entry };
};
const refused = (w, action) => { const p = M.step(w, action); assert.ok(!p.ok, `${action} should be refused`); return p.errors.join(" | "); };
const beats = (p) => p.story.filter((b) => b.kind === "environment").map((b) => b.text);
const track = (w, name) => w.tracks.find((t) => t.name === name);
const envOf = (w, name) => M.environmentOf(w).find((t) => t.name === name);

/* Tide Coast: a time-of-day cycle that a journey spends three turns of, and a weather table drawn every three turns
   and on rest. A rule burns lamp oil while it is night. */
function coast({ seed = 9 } = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-coast", name: "Tide Coast", seed, now: T0, fields: [{ label: "Oil", type: "int", min: 0, max: 9, default: 5 }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now(), registry: REG }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; };
  d({ op: "addPlace", item: { id: "p-pier", name: "Pier" } });
  d({ op: "addPlace", item: { id: "p-cove", name: "Cove", links: ["Pier"] } });
  d({ op: "addTrack", item: { id: "tk-time", name: "Time of day", kind: "cycle", every: 2, journey: 3,
    states: "Dawn, cue light.mood tone=warm — The sky pales\nDay\nDusk, lasts 1\nNight, lasts 3, cue light.mood tone=dark, cue weather kind=stars strength=0.6 — Night falls" } });
  d({ op: "addTrack", item: { id: "tk-weather", name: "Weather", kind: "table", every: 3, on: "on rest",
    states: [{ name: "Clear", weight: 3 }, { name: "Storm", weight: 1, cues: [{ cue: "weather", params: { kind: "rain", strength: 0.9 } }] }] } });
  d({ op: "addRule", item: { id: "r-lamps", name: "Lamps", when: "while Time of day is Night", then: "Oil -1" } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Pier"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const ACTIONS = ["look around", "wait", "go to Cove", "rest", "wait", "wait"];
function played(opts) {
  let w = coast(opts);
  const out = [];
  for (const a of ACTIONS) { const t = turn(w, a); w = t.w; out.push(t.p); }
  return { w, out };
}

test("a blank world stays blank: no tracks, no default day, night or season, nothing in the manifest", () => {
  const w = M.createWorld({ id: "w-blank", name: "Blank", seed: 1, now: T0 }).world;
  assert.equal(w.tracks, undefined);
  assert.deepEqual(M.environmentOf(w), []);
  const m = M.manifest(w, REG);
  assert.equal(m.environment.tracks, undefined, "no tracks listed in a world without them");
  assert.ok(!JSON.stringify(m).match(/Time of day|\bnight\b|season/i));
  assert.ok(!("environment" in M.modelBrief(w)));
  assert.deepEqual(M.present(w, null, REG).cues, [], "no light or weather appears by itself");
  const p = M.step(w, "wait");
  assert.ok(p.ok);
  assert.deepEqual(beats(p), []);
  assert.ok(p.changes.every((c) => !c.field.startsWith("env.")));
  /* a world without tracks is checked and saved exactly as before: no tracks key appears */
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  assert.ok(!("tracks" in r.world));
  assert.deepEqual(M.verifyHistory(r.world), []);
});

test("time moves every N turns, a journey takes time, and each move's beat names its cause", () => {
  const { w, out } = played();
  const [look, wait1, go, rest, , wait3] = out;
  assert.deepEqual(beats(look), []);
  assert.deepEqual(beats(wait1), ["Time of day turns from Dawn to Day: 2 turns have passed since Dawn."]);
  /* a three-turn journey spends Day and Dusk and lands in Night, which the rule reads in the same turn */
  assert.equal(beats(go)[0], "Time of day turns from Day to Dusk: 2 turns have passed since Day; the journey took 3 turns.");
  assert.equal(beats(go)[1], "Night falls: 1 turn has passed since Dusk.");
  const oil = go.changes.find((c) => c.field === "oil");
  assert.deepEqual([oil.from, oil.to], [5, 4], "the night rule fires the turn night falls");
  /* every move is a recorded change on the track's own path */
  const tod = track(w, "Time of day");
  const ch = wait1.changes.find((c) => c.field === `env.${tod.id}`);
  assert.equal(ch.label, "Time of day");
  assert.deepEqual([ch.from, ch.to], ["dawn@0", "day@2"]);
  /* rest draws the weather table; the beat says so and how the draw fell */
  assert.match(beats(rest).join(" "), /^Weather (holds at|turns from) .*the party rested, drawn \d of 4\.$/);
  /* night lasts three turns, then the cycle wraps to dawn */
  assert.deepEqual(beats(wait3), ["The sky pales: 3 turns have passed since Night."]);
  assert.equal(envOf(w, "Time of day").now, "Dawn");
  assert.equal(envOf(w, "Time of day").next, "Day");
  assert.equal(envOf(w, "Time of day").changesIn, 2);
});

test("draws are seeded: the same world and actions give the same record, and replay rebuilds it", () => {
  const a = played(), b = played();
  assert.equal(M.digest(a.w), M.digest(b.w));
  assert.deepEqual(a.w.log.map((e) => e.hash), b.w.log.map((e) => e.hash));
  assert.deepEqual(M.verifyHistory(a.w), []);
  assert.ok(M.validateWorld(a.w).ok);
  /* replay from the world as it stood before play gives every recorded hash back */
  const start = coast();
  const r = M.replay(start, a.w.log.filter((e) => e.rev > start.rev));
  assert.ok(r.ok, r.error);
  assert.equal(M.digest(r.world), M.digest(a.w));
  /* the weather draw is its own stream: many seeds give both outcomes, but each seed always gives the same one */
  const seen = new Set();
  for (let s = 1; s <= 24; s++) {
    let w = coast({ seed: s });
    w = turn(w, "rest").w;
    const again = turn(coast({ seed: s }), "rest").w;
    assert.equal(envOf(w, "Weather").now, envOf(again, "Weather").now);
    seen.add(envOf(w, "Weather").now);
  }
  assert.deepEqual([...seen].sort(), ["Clear", "Storm"]);
});

test("conditions read a track, and rules may move one; the storyteller and the player can't by saying so", () => {
  let w = coast();
  assert.equal(M.readCond(w, "time of day is dawn").error, undefined);
  assert.equal(M.readCond(w, "Weather is not Storm").error, undefined);
  assert.ok(M.readCond(w, "Weather is Hail").error, "a state the track doesn't have is refused");
  /* a rule may turn a track: reaching the cove breaks the weather, and the beat names the rule */
  const r = M.define(w, w.rev, { op: "addRule", item: { id: "r-bell", name: "Bell", when: "at Cove", then: "Weather turns to Storm" } }, { now: now(), registry: REG });
  assert.ok(r.ok, r.error); w = r.world;
  const t = turn(w, "go to Cove");
  assert.ok(beats(t.p).includes("Weather turns from Clear to Storm: so the rule “Bell” says."), beats(t.p).join(" | "));
  assert.equal(envOf(t.w, "Weather").now, "Storm");
  assert.equal(M.present(t.w, null, REG).cues.find((c) => c.id === "weather").params.kind, "rain");
  /* told effects and narration can't touch a track */
  assert.match(refused(w, "Weather turns to Storm"), /can't be changed by saying so/);
  assert.match(refused(w, "advance Weather"), /can't be changed by saying so/);
  assert.match(refused(w, "in 2 turns: Weather turns to Storm"), /can't be changed by saying so/, "nor foretold");
  assert.ok(M.fromSuggestion(w, { narration: "The weather turns to storm.", effects: [] }, REG).errors.length);
  assert.ok(M.fromSuggestion(w, { narration: "Rain.", effects: ["advance Weather"] }, REG).errors.length);
  assert.ok(M.manifest(w, REG).cannot.some((c) => /Weather|track|environment/i.test(c)));
  /* the author may set a track by hand: a recorded edit, undoable */
  const tod = track(w, "Time of day");
  const e = M.proposeEdit(w, `env.${tod.id}`, "Night");
  assert.equal(e.changes[0].to, `night@${w.turns}`);
  const c = M.commit(w, w.rev, e, { now: now() });
  assert.ok(c.ok, c.error);
  assert.equal(envOf(c.world, "Time of day").now, "Night");
  const u = M.undo(c.world, c.world.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(envOf(u.world, "Time of day").now, "Dawn");
  assert.deepEqual(M.verifyHistory(u.world), []);
});

test("undo, earlier states and branches keep a track's state and its age", () => {
  const { w } = played();
  const u = M.undo(w, w.rev, { now: now() });
  assert.ok(u.ok, u.error);
  assert.equal(envOf(u.world, "Time of day").now, "Night");
  assert.deepEqual(M.verifyHistory(u.world), []);
  /* the state just after the journey: night, which fell on turn 3 */
  const goRev = w.log.find((e) => e.action === "go to Cove").rev;
  const s = M.stateAt(w, goRev);
  assert.ok(s.ok, s.error);
  assert.equal(M.environmentOf(s.state).find((t) => t.name === "Time of day").now, "Night");
  const b = M.branch(w, goRev, { now: now() });
  assert.ok(b.ok, b.error);
  const night = envOf(b.world, "Time of day");
  assert.equal(night.now, "Night");
  assert.equal(night.since, 0, "night fell on the branch's first moment, as it did at turn 3");
  assert.equal(night.changesIn, 3);
});

test("the manifest and the model brief list tracks only where a world has them", () => {
  const w = coast();
  const env = M.manifest(w, REG).environment;
  assert.equal(env.fictional, true);
  assert.deepEqual(env.tracks.map((t) => [t.name, t.kind, t.now]), [["Time of day", "cycle", "Dawn"], ["Weather", "table", "Clear"]]);
  assert.deepEqual(env.tracks[0].states, ["Dawn", "Day", "Dusk", "Night"]);
  assert.equal(env.tracks[1].reads, "Weather is Clear");
  const brief = M.modelBrief(w);
  assert.ok(Array.isArray(brief.environment) && brief.environment.length === 2);
});

test("a track's cues are checked against the registry; only supported effects ever reach the stage", () => {
  const w = coast();
  const d = (item) => M.define(w, w.rev, { op: "addTrack", item }, { now: now(), registry: REG });
  assert.match(d({ name: "Moon", states: "Full, cue dice.tumble\nNew" }).error, /isn't weather, light, scenery or ambience/);
  assert.ok(!d({ name: "Moon", states: "Full, cue weather kind=lava\nNew" }).ok, "an unknown weather kind is refused");
  assert.ok(!d({ name: "Oil", states: "A\nB" }).ok, "a track can't share a name with a field");
  assert.ok(!d({ name: "Pier", states: "A\nB" }).ok, "or with a place");
  assert.deepEqual(M.envCueErrors(track(w, "Time of day"), REG), []);
  /* dawn's warm light, then night's dark light and stars: each a registry cue */
  const caps = new Map(REG.capabilities.map((c) => [c.id, c]));
  const dawn = M.present(w, null, REG).cues;
  assert.deepEqual(dawn.map((c) => [c.id, c.params.tone]), [["light.mood", "warm"]]);
  let n = w;
  for (const a of ["look around", "wait", "go to Cove"]) n = turn(n, a).w;
  const cues = M.present(n, null, REG).cues;
  assert.deepEqual(cues.find((c) => c.id === "light.mood").params, { tone: "dark" });
  assert.equal(cues.find((c) => c.id === "weather").params.kind, "stars");
  for (const c of cues) assert.ok(caps.has(c.id) && ["particles", "light", "background", "ambience"].includes(caps.get(c.id).kind), `${c.id} is a supported environment cue`);
});

test("the stage plays a track's cues through the fictional path and never reads real place or weather", () => {
  const calls = [], props = {};
  const root = { dataset: {}, style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } },
    classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => null, querySelectorAll: () => [], isConnected: true, offsetParent: {} };
  const win = { matchMedia: () => ({ matches: true }), addEventListener() {}, innerHeight: 800, devicePixelRatio: 1,
    PK_ATMOSPHERE: { setScene: (a) => calls.push(["setScene", a]), setAmbience: (a) => calls.push(["setAmbience", a]), release: (a) => calls.push(["release", a]) } };
  const trap = new Proxy({}, { get: (_, k) => { throw new Error(`the stage read navigator.${String(k)}`); } });
  const noFetch = () => { throw new Error("the stage fetched"); };
  new Function("window", "document", "navigator", "fetch", "performance", "requestAnimationFrame", STAGE)(win, { addEventListener() {}, hidden: false }, trap, noFetch, { now: () => 0 }, () => 0);
  win.MYTHOS_STAGE.attach(root);
  let w = coast();
  for (const a of ["look around", "wait", "go to Cove"]) w = turn(w, a).w;
  /* the engine reads nothing outside the world either: a trapped navigator and fetch don't matter to it */
  const saved = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { value: trap, configurable: true });
  const realFetch = globalThis.fetch; globalThis.fetch = noFetch;
  try {
    win.MYTHOS_STAGE.play(M.present(w, null, REG).cues);
    turn(w, "rest");
  } finally {
    if (saved) Object.defineProperty(globalThis, "navigator", saved); else delete globalThis.navigator;
    globalThis.fetch = realFetch;
  }
  assert.equal(root.dataset.mood, "dark");
  assert.equal(root.dataset.weather, "stars");
  assert.ok(calls.every((c) => c[1].owner === "mythos"));
  /* and no source in the table reaches for real location or weather */
  for (const [name, src] of [["engine", ENGINE], ["stage", STAGE], ["table", TABLE]])
    assert.ok(!/navigator\.geolocation|getCurrentPosition|watchPosition|open-meteo|openweathermap|api\.weather|weatherapi/i.test(src), `${name} reads no real place or weather`);
});

test("state lines round-trip for the world sheet's form", () => {
  const w = coast(), t = track(w, "Time of day");
  const lines = M.stateLines(t);
  assert.match(lines, /^Dawn, cue light\.mood tone=warm — The sky pales$/m);
  assert.match(lines, /^Night, lasts 3, cue light\.mood tone=dark, cue weather kind=stars strength=0\.6 — Night falls$/m);
  const back = M.readStateLines(lines);
  assert.ok(!back.error, back.error);
  assert.deepEqual(back.states.map((s) => s.name), ["Dawn", "Day", "Dusk", "Night"]);
  /* redefining keeps the track where it is; removing the current state is refused */
  const r = M.define(w, w.rev, { op: "updateTrack", id: t.id, item: { ...t, states: lines.replace(/^Dawn.*$/m, "Dawn — First light") } }, { now: now(), registry: REG });
  assert.ok(r.ok, r.error);
  assert.equal(envOf(r.world, "Time of day").now, "Dawn");
  assert.equal(envOf(r.world, "Time of day").text, "First light");
  const gone = M.define(w, w.rev, { op: "updateTrack", id: t.id, item: { ...t, states: "Day\nNight" } }, { now: now(), registry: REG });
  assert.ok(!gone.ok);
});

test("the table labels environment beats, shows the strip and the sheet's form, and respects reduced motion", () => {
  assert.ok(M.BEATS.includes("environment"));
  const map = /const BEAT = \{([\s\S]*?)\};/.exec(TABLE);
  for (const kind of M.BEATS) assert.match(map[1], new RegExp(`\\b${kind}: "`), `a label for ${kind} beats`);
  assert.match(TABLE, /lt-sec-env/);
  assert.match(TABLE, /kind: "Track"/);
  assert.match(TABLE, /Add an environment track/);
  assert.match(TABLE, /class: "lt-env"/);
  const reduce = CSS.split("prefers-reduced-motion").slice(1).join(" ");
  assert.match(reduce, /\.lt-env-new\s*\{[^}]*animation:\s*none/);
});

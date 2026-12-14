/* Mythos storyteller: the offline storyteller is deterministic, every answer goes through the engine's own reading,
   malformed answers are recovered or refused with reasons, and an absent or unready model is never assumed. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function sea() {
  tick = 0;
  let w = M.createWorld({ id: "w-sea", name: "The Salt Drift", seed: 777, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 10 }, { label: "Food", type: "int", min: 0, max: 12, default: 6 },
      { label: "Credits", type: "int", min: 0, default: 2 }, { label: "Lamp lit", type: "boolean" }],
    characters: [{ id: "c-mara", name: "Mara", facts: "Reads the stars" }, { id: "c-ilo", name: "Ilo", facts: "Mends anything" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addStat", stat: { label: "Wits", type: "int", min: -3, max: 10, default: 1 } });
  d({ op: "addStat", stat: { label: "Grit", type: "int", min: -3, max: 10, default: 1 } });
  d({ op: "addStat", stat: { label: "Heart", type: "int", min: -3, max: 10, default: 1 } });
  d({ op: "setStats", id: "c-mara", stats: { wits: 5, grit: 1, heart: 2 } });
  d({ op: "setStats", id: "c-ilo", stats: { wits: 0, grit: 4, heart: 3 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Salt, rope and gulls. The last solid planks." } });
  d({ op: "addPlace", item: { id: "p-reef", name: "Glass Reef", text: "The water turns green and still.", links: ["Gull Dock"] } });
  d({ op: "addRelation", item: { id: "r-trust", a: "Mara", b: "Ilo", label: "Trust", value: 2, min: -5, max: 5 } });
  d({ op: "addEvent", item: { id: "ev-squall", title: "Squall", text: "Black clouds.", chance: 100, when: "at Glass Reef",
    choices: [{ label: "Reef the sails", then: "fact: The sails held" }, { label: "Run", then: "Food -1" }] } });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Gull Dock"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const play = (w, sug) => {
  const t = T.tell(w, REG, sug);
  assert.ok(t.ok, (t.errors || []).join(" | "));
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  return { t, w: r.world };
};

test("the offline storyteller tells the same story for the same world, revision and intent", () => {
  const w = sea();
  const a = T.loom(w, "Mara searches the planks for a clue"), b = T.loom(w, "Mara searches the planks for a clue");
  assert.deepEqual(a, b);
  assert.equal(a.source, "loom");
  assert.match(a.effects[0], /^check Wits vs \d+ with Mara then .+ else .+/, "a search is a test of the searcher's Wits");
  assert.ok(a.why.length >= 2, "every proposal says why");
  assert.notDeepEqual(T.loom(w, "Ilo hauls the net with Mara").effects, a.effects);
  const haul = T.loom(w, "Ilo hauls the net with Mara");
  assert.match(haul.effects[0], /^check Grit vs \d+ with Ilo .*Ilo and Mara Trust \+1.* else .*Ilo and Mara Trust -1/, "the first one named acts, and the bond moves either way");
  assert.match(T.loom(w, "Ilo comforts Mara").effects[0], /^check Heart /);
  assert.match(T.loom(w, "light the lamp").effects[0], /then Lamp lit = yes/, "a named switch is what success sets");
});

test("ten offline turns confirm, persist their consequences and replay to the same records", () => {
  let w = sea();
  const start = w;
  const intents = ["Mara searches the planks for a clue", "Ilo mends the hull", "Ilo comforts Mara", "", "Mara reads the stars",
    "Ilo hauls the net with Mara", "sing a song", "Mara bargains with the gulls", "Ilo climbs the mast", "light the lamp"];
  const trust = [];
  for (const i of intents) { ({ w } = play(w, T.loom(w, i))); trust.push(w.relations[0].value); }
  assert.equal(w.turns, 10);
  assert.ok(new Set(trust).size > 1 || trust[0] !== 2, "relationships moved under the turns that involved both");
  const rp = M.replay(start, w.log.slice(start.log.length));
  assert.ok(rp.ok, rp.error);
  assert.equal(M.digest(rp.world), M.digest(w));
  assert.deepEqual(M.verifyHistory(w), [], "the hash chain holds");
});

test("travel is a plain move, and a waiting event is answered before anything else", () => {
  let w = sea();
  const go = T.loom(w, "go to Glass Reef");
  assert.deepEqual(go.effects, ["go to Glass Reef"]);
  ({ w } = play(w, go));
  assert.equal(w.marks.at, "p-reef");
  assert.ok(w.marks.pending, "the squall is waiting");
  const blocked = T.loom(w, "Mara searches the water");
  assert.match(blocked.error, /Squall.*waiting/);
});

test("a proposal for an older revision is refused once the world has moved on", () => {
  const w = sea();
  const t = T.tell(w, REG, T.loom(w, "Mara searches the planks"));
  const moved = play(w, T.loom(w, "Ilo mends the hull")).w;
  const late = M.commit(moved, w.rev, t.proposal, { now: now() });
  assert.equal(late.ok, false);
});

test("the engine reads every answer: narration can't change the world, and unknown changes and cues are named", () => {
  const w = sea();
  assert.equal(T.tell(w, REG, { narration: "Hull -5" }).ok, false, "narration that is itself an effect is refused");
  const bad = T.tell(w, REG, { narration: "A gull lands.", effects: ["Treasure +100"] });
  assert.equal(bad.ok, false);
  assert.match(bad.errors.join(" "), /Treasure/);
  const cues = T.tell(w, REG, { narration: "Rain.", effects: ["Food -1"], cues: [{ cue: "weather", params: { kind: "rain", strength: 0.5 } }, { cue: "laser.show", params: {} }] });
  assert.ok(cues.ok);
  assert.deepEqual(cues.cues.map((c) => c.id), ["weather"]);
  assert.equal(cues.dropped.length, 1, "an unsupported capability is dropped and named, not played");
  assert.equal(cues.source, "paste");
});

test("malformed answers are recovered when it's safe and refused with a reason when it isn't", () => {
  const fenced = T.parse('Sure! ```json\n{"narration":"The wind turns.","effects":["Hull -1",],}\n``` hope that helps');
  assert.ok(fenced.ok);
  assert.deepEqual(fenced.suggestion, { narration: "The wind turns.", effects: ["Hull -1"] });
  assert.equal(fenced.notes.length, 2);
  assert.ok(T.parse("{“narration”: “Rain.”}").ok, "curly quotes are repaired");
  const mixed = T.parse(JSON.stringify({ narration: "x", effects: ["Food -1", 4, null], facts: "One fact", secret: 1 }));
  assert.deepEqual(mixed.suggestion, { narration: "x", effects: ["Food -1"], facts: ["One fact"] });
  assert.ok(mixed.notes.some((n) => /secret/.test(n)) && mixed.notes.some((n) => /weren't text/.test(n)));
  const nested = T.parse('{"narration":"a {brace} in text","effects":[]}');
  assert.equal(nested.suggestion.narration, "a {brace} in text");
  for (const [txt, why] of [["", /empty/], ["no json here", /no JSON/], ["[1,2]", /no JSON/], ['{"narration": 5}', /no narration/],
    ['{"narration": "x",', /no JSON/], ['{"a":', /no JSON/], ["{" + "x".repeat(T.MAX_ANSWER) + "}", /over/], [null, /empty/]]) {
    const r = T.parse(txt);
    assert.equal(r.ok, false, String(txt).slice(0, 30));
    assert.match(r.error, why);
  }
});

test("the brief for another AI holds the intent, the grammar, the registered cues and nothing else to obey", () => {
  const w = sea();
  const p = T.prompt(w, REG, "Mara reads the stars");
  assert.match(p, /The player's intent: Mara reads the stars/);
  const brief = JSON.parse(p.slice(p.indexOf("The brief:") + 10));
  assert.ok(brief.grammar.length > 5 && brief.cues.every((c) => REG.capabilities.some((x) => x.id === c.id)));
  assert.ok(!/@|https?:/.test(p), "no address or link goes out with the brief");
});

test("an on-device model is used only when the browser says it's ready; it is never downloaded", async () => {
  const w = sea();
  assert.equal(await T.deviceStatus(), "absent");
  assert.match((await T.device(w, REG, "x")).error, /No on-device model/);
  let created = 0;
  globalThis.LanguageModel = { availability: async () => "downloadable", create: async () => { created++; return {}; } };
  try {
    assert.equal(await T.deviceStatus(), "downloadable");
    assert.equal((await T.device(w, REG, "x")).ok, false);
    assert.equal(created, 0, "a downloadable model is never created");
    let seen = null;
    globalThis.LanguageModel = { availability: async () => "available", create: async () => ({
      prompt: async (text, o) => { seen = o; return '```json\n{"narration":"The stars wheel.","effects":["Credits +1",]}\n```'; }, destroy() {} }) };
    const ok = await T.device(w, REG, "Mara reads the stars");
    assert.ok(ok.ok, ok.error);
    assert.equal(ok.suggestion.source, "device");
    assert.ok(seen.responseConstraint && seen.responseConstraint.required.includes("effects"), "the answer is constrained to the schema");
    assert.ok(T.tell(w, REG, ok.suggestion).ok);
    globalThis.LanguageModel = { availability: async () => "available", create: async () => ({ prompt: async () => { const e = new Error("x"); e.name = "AbortError"; throw e; } }) };
    assert.equal((await T.device(w, REG, "x")).error, "Stopped.");
    globalThis.LanguageModel = { availability: async () => { throw new Error("boom"); } };
    assert.equal(await T.deviceStatus(), "unavailable");
  } finally { delete globalThis.LanguageModel; }
});

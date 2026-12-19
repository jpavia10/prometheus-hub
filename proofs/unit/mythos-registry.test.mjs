/* Mythos capability registry v2: a machine-readable list of what the table can show, play and offer, so a storyteller
   (the offline loom, a model on the device or an answer pasted from another AI) composes only real interface elements,
   backgrounds, maps, effects, audio and interactions. Shared engines (Carbon's atmosphere and audio focus, Grok's
   transitions) plug in only through the adapters the registry names. Cues never change the world. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const G = require("../../pillars/mythos/table-genesis.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const STAGE = readFileSync(new URL("../../pillars/mythos/table-stage.js", import.meta.url), "utf8");
const T0 = "2026-12-14T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function isle() {
  tick = 0;
  let w = M.createWorld({ id: "w-reg", name: "Ember Isle", seed: 77, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }, { label: "Gate open", type: "boolean" }],
    characters: [{ id: "c-mara", name: "Mara" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addStat", stat: { label: "Wits", type: "int", min: -3, max: 10, default: 2 } });
  d({ op: "addPlace", item: { id: "p-dock", name: "Gull Dock", text: "Salt and gulls." } });
  d({ op: "addPlace", item: { id: "p-sand", name: "Black Sand", text: "Warm underfoot.", links: ["Gull Dock"] } });
  d({ op: "addQuest", item: { id: "q-gate", title: "Open the gate", goal: "Gate open" } });
  d({ op: "setPresentation", cues: [
    { when: "at Black Sand", cue: "backdrop.scene", params: { palette: "dusk", glow: 0.7 } },
    { when: "always", cue: "backdrop.scene", params: { palette: "night-sea", glow: 0.4 } },
    { when: "always", cue: "sound.ambience", params: { bed: "sea", level: 0.3 } }] });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Gull Dock"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, entry: r.entry };
};
const by = (out, id) => out.cues.find((c) => c.id === id);

test("registry v3 is well-formed: every capability says what it is, how long it lasts and what reduced motion does, and every parameter its role", () => {
  assert.equal(REG.format, "prometheus.mythos.capabilities");
  assert.equal(REG.version, 3);
  assert.deepEqual(Object.keys(REG.roles).filter((k) => k !== "note").sort(), ["presentation", "reference", "story"]);
  const ids = new Set();
  for (const c of REG.capabilities) {
    assert.ok(!ids.has(c.id), `${c.id} is listed once`); ids.add(c.id);
    assert.match(c.id, /^[a-z][a-z0-9.-]{0,40}$/);
    assert.ok(["available", "planned"].includes(c.status), c.id);
    assert.ok(typeof c.kind === "string" && typeof c.describe === "string" && c.describe.length > 10, c.id);
    assert.ok(["scene", "once", "turn"].includes(c.lifetime), `${c.id} lifetime`);
    assert.ok(["same", "still", "skip"].includes(c.motion), `${c.id} motion`);
    for (const [k, s] of Object.entries(c.params || {})) {
      assert.match(k, /^[a-z][a-zA-Z0-9]{0,23}$/);
      assert.ok(["presentation", "story", "reference"].includes(s.role), `${c.id}.${k} names its role`);
      if (s.role === "reference") assert.equal(s.refers, "place", `${c.id}.${k} says what it refers to`);
      if (s.role !== "presentation") assert.equal(s.type, "string", `${c.id}.${k}: only words carry story or references`);
      if (s.type === "enum") assert.ok(Array.isArray(s.options) && s.options.length && (s.default === undefined || s.options.includes(s.default)), `${c.id}.${k}`);
      else if (s.type === "number") assert.ok(s.min < s.max && (s.default === undefined || (s.default >= s.min && s.default <= s.max)), `${c.id}.${k}`);
      else if (s.type === "string") assert.ok(s.max === undefined || (s.max > 0 && s.max <= 80), `${c.id}.${k}`);
      else assert.fail(`${c.id}.${k} has an unknown type ${s.type}`);
    }
    if (c.status === "planned") {
      assert.notEqual(c.provider, "mythos", `${c.id}: Mythos never plans its own capability`);
      const a = REG.adapters[c.provider];
      assert.ok(a, `${c.provider} has an adapter contract`);
      assert.ok(c.adapter.startsWith(`window.${a.global}.`) && Object.keys(a.calls).some((n) => c.adapter.endsWith("." + n)), `${c.id} calls a function its contract names`);
      if (c.fallback) assert.equal(REG.capabilities.find((x) => x.id === c.fallback).status, "available", `${c.id} falls back to something real`);
    } else assert.equal(c.provider, "mythos", `${c.id}: everything available is drawn by Mythos itself`);
  }
  /* the new composable vocabulary is all there */
  for (const id of ["backdrop.scene", "map.focus", "ui.banner", "ui.offers", "effect.ripple", "effect.quake", "transition.chapter", "sound.ambience"]) assert.ok(ids.has(id), id);
  /* the stage handles every registered cue, and detects each adapter only by the function its contract names */
  for (const c of REG.capabilities) assert.ok(STAGE.includes(`"${c.id}"`), `table-stage.js handles ${c.id}`);
  for (const a of Object.values(REG.adapters).filter((x) => x.calls)) for (const n of Object.keys(a.calls)) assert.ok(STAGE.includes(`${a.global}.${n}`), `the stage detects ${a.global}.${n}`);
  /* Mythos runs no competing atmosphere or sound-bed engine: no audio element, no looping buffer, no global it owns */
  assert.ok(!/new Audio\(|\.loop\s*=\s*true|window\.PK_ATMOSPHERE\s*=|window\.PK_TRANSITIONS\s*=/.test(STAGE));
});

test("present() composes title cards, map focus, ripples and quakes from what actually happened in the turn", () => {
  let w = isle();
  /* arriving somewhere: a chapter card with the place's name, and the map draws the eye there */
  let r = turn(w, "go to Black Sand"); w = r.w;
  let out = M.present(w, r.entry, REG);
  assert.deepEqual(by(out, "ui.banner").params, { text: "Black Sand", tone: "chapter" });
  assert.deepEqual(by(out, "map.focus").params, { place: "Black Sand" });
  assert.equal(by(out, "transition.fade").standsInFor, "transition.travel");
  assert.equal(by(out, "backdrop.scene").params.palette, "dusk", "the first matching scenery wins");
  /* a failed check shakes the table; a passed one sends out a ring of light */
  r = turn(w, "check Wits vs 40 then Hull +1 else Hull -1"); w = r.w;
  out = M.present(w, r.entry, REG);
  assert.ok(by(out, "effect.quake") && !by(out, "effect.ripple") && by(out, "dice.tumble"));
  r = turn(w, "check Wits vs 1 then Hull +1 else Hull -1"); w = r.w;
  out = M.present(w, r.entry, REG);
  assert.equal(by(out, "effect.ripple").params.color, "cyan");
  assert.ok(!by(out, "effect.quake") && !by(out, "ui.banner"), "a plain turn gets no title card");
  /* a finished quest outranks everything else for the title card, and gets a gold ring */
  r = turn(w, "toggle Gate open; go to Gull Dock"); w = r.w;
  out = M.present(w, r.entry, REG);
  assert.deepEqual(by(out, "ui.banner").params, { text: "Open the gate", tone: "triumph" });
  assert.equal(by(out, "effect.ripple").params.color, "gold");
  assert.ok(by(out, "seal.quest") && by(out, "map.focus"));
  assert.equal(by(out, "backdrop.scene").params.palette, "night-sea");
  /* every cue carries the registry's own lifetime and motion, so the stage needs no list of its own */
  for (const c of out.cues) {
    const cap = REG.capabilities.find((x) => x.id === c.id);
    assert.equal(c.lifetime, cap.lifetime, c.id); assert.equal(c.motion, cap.motion, c.id);
  }
  /* a plain load (no entry) only describes the scene */
  out = M.present(w, null, REG);
  assert.ok(out.cues.every((c) => c.lifetime === "scene"), out.cues.map((c) => c.id).join());
});

test("shared engines come in only through their adapters: no Carbon, no sound bed; no Grok, a plain fade", () => {
  const w = isle();
  let out = M.present(w, null, REG);
  assert.ok(!by(out, "sound.ambience"));
  assert.ok(out.dropped.some((d) => d.id === "sound.ambience" && /carbon-audio isn't here yet/.test(d.why)), "a bed with no fallback is dropped and named");
  out = M.present(w, null, REG, { providers: ["carbon-audio"] });
  assert.deepEqual(by(out, "sound.ambience"), { id: "sound.ambience", provider: "carbon-audio", kind: "sound", params: { bed: "sea", level: 0.3 }, lifetime: "scene", motion: "same", source: "world" });
  const ch = M.resolveCues([{ cue: "transition.chapter", params: { style: "ink" } }], REG);
  assert.equal(ch.cues[0].id, "transition.fade"); assert.equal(ch.cues[0].standsInFor, "transition.chapter");
  const grok = M.resolveCues([{ cue: "transition.chapter", params: { style: "ink" } }], REG, { providers: ["grok"] });
  assert.deepEqual(grok.cues[0].params, { style: "ink" });
  assert.equal(grok.cues[0].provider, "grok");
});

test("an AI's cues are held to the registry: text is cleaned and capped, enums are kept honest, inventions are dropped", () => {
  const w = isle(), before = JSON.stringify(w);
  const sug = M.fromSuggestion(w, {
    narration: "The tide pulls back from the sand.", effects: ["Hull -1"], facts: [],
    cues: [
      { cue: "ui.banner", params: { text: "  The\u0000 Long Low\nTide " + "x".repeat(90), tone: "apocalypse" } },
      { cue: "ui.offers", params: { first: "go to Black Sand", second: "check Wits vs 12 then Hull +1 else Hull -1", third: "   " } },
      { cue: "effect.quake", params: { strength: 7 } },
      { cue: "ui.fireworks", params: { colour: "all" } },
      { cue: "backdrop.scene", params: { palette: "<script>", glow: -3 } },
    ] }, REG);
  assert.ok(sug.ok, (sug.errors || []).join());
  const b = sug.cues.find((c) => c.id === "ui.banner");
  assert.ok(b.params.text.startsWith("The Long Low Tide") && b.params.text.length <= 60 && !/[\u0000-\u001f]/.test(b.params.text));
  assert.equal(b.params.tone, "chapter", "an unknown tone falls back to the registry's default");
  assert.deepEqual(sug.cues.find((c) => c.id === "ui.offers").params, { first: "go to Black Sand", second: "check Wits vs 12 then Hull +1 else Hull -1" }, "a blank offer is left out");
  assert.equal(sug.cues.find((c) => c.id === "effect.quake").params.strength, 1);
  assert.deepEqual(sug.cues.find((c) => c.id === "backdrop.scene").params, { palette: "dusk", glow: 0 });
  assert.ok(sug.dropped.some((d) => d.id === "ui.fireworks"));
  assert.equal(JSON.stringify(w), before, "proposing cues changes nothing");
  /* committing the proposal saves its changes and none of its cues */
  const c = M.commit(w, w.rev, sug.proposal, { now: now() });
  assert.ok(c.ok, c.error);
  assert.deepEqual(c.world.presentation, w.presentation);
  assert.ok(!JSON.stringify(c.entry).includes("Long Low Tide") || c.entry.story.every((s) => !s.text.includes("Long Low Tide")), "a banner's text is never written into the chronicle");
  /* the brief tells a model what each cue does and how long it lasts */
  const brief = M.modelBrief(w, REG);
  const banner = brief.cues.find((x) => x.id === "ui.banner");
  assert.ok(banner.does.length > 10 && banner.lasts === "once" && banner.params.tone.options.includes("omen"));
  assert.ok(!brief.cues.some((x) => x.id === "sound.ambience"), "a cue nobody on the page can play isn't offered");
  assert.ok(M.modelBrief(w, REG, { providers: ["carbon-audio"] }).cues.some((x) => x.id === "sound.ambience"));
});

test("genesis can give a new world its sky: ordinary scenery cues, checked against the registry, shown back in words", () => {
  const a = { name: "Lanternfall", place: { name: "The Bell Market", text: "", next: "" }, look: { palette: "gold-hall", weather: "embers" } };
  const b = G.build(a, { registry: REG, now: T0, id: "w-g", seed: 3 });
  assert.ok(b.ok, b.error);
  assert.ok(b.said.includes("Its sky: gold hall, with embers"));
  assert.deepEqual(b.world.presentation, [
    { when: "always", cue: "backdrop.scene", params: { palette: "gold-hall", glow: 0.6 } },
    { when: "always", cue: "weather", params: { kind: "embers", strength: 0.5 } }]);
  const out = M.present(b.world, null, REG);
  assert.equal(by(out, "backdrop.scene").params.palette, "gold-hall");
  assert.equal(by(out, "weather").params.kind, "embers");
  assert.deepEqual(M.verifyHistory(b.world), [], "the sky is part of an ordinary, verifiable history");
  /* leaving it out leaves no look at all; something the table can't show is refused at the sky card */
  assert.equal(G.build({ name: "Bare" }, { registry: REG }).world.presentation, undefined);
  assert.deepEqual(G.build({ name: "x", look: { palette: "plaid" } }, { registry: REG }), { ok: false, step: "sky", error: "\"plaid\" isn't a light this table can show." });
  assert.equal(G.build({ name: "x", look: { weather: "frogs" } }, { registry: REG }).step, "sky");
  assert.equal(G.STEPS.at(-2).id, "sky");
});

// Mythos (V4.2, DELIVERY item 1): fictional facts are kept apart from presentation cues. Facts live only in the world and change only
// through a turn the engine reads and the player confirms; every cue parameter names its role in capabilities.json (presentation,
// story or reference). Unsupported cues are dropped with a reason and change nothing; the table plays with no storyteller at all.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const M = createRequire(import.meta.url)("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-17T09:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();
function isle() {
  tick = 0;
  let w = M.createWorld({ id: "w-sep", name: "Salt Reach", seed: 11, now: T0,
    fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }], characters: [{ id: "c-ivo", name: "Ivo" }] }).world;
  const d = (c) => { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, r.error); w = r.world; };
  d({ op: "addPlace", item: { id: "p-pier", name: "Long Pier", text: "Planks and rope." } });
  d({ op: "addPlace", item: { id: "p-cove", name: "Seal Cove", text: "Quiet water.", links: ["Long Pier"] } });
  d({ op: "setPresentation", cues: [
    { when: "always", cue: "backdrop.scene", params: { palette: "dusk", glow: 0.4 } },
    { when: "always", cue: "ui.fireworks", params: { colour: "all" } },                  // authored, but no such cue
    { when: "always", cue: "sound.ambience", params: { bed: "sea" } },                    // planned, nobody on the page plays it
  ] });
  const r = M.commit(w, w.rev, M.proposeEdit(w, "at", "Long Pier"), { now: now() });
  assert.ok(r.ok, r.error);
  return r.world;
}

test("the registry says which values are story, which are references and which are only presentation", () => {
  const role = (id, k) => REG.capabilities.find((c) => c.id === id).params[k].role;
  assert.equal(role("ui.banner", "text"), "story");
  assert.equal(role("ui.offers", "first"), "story");
  assert.equal(role("map.focus", "place"), "reference");
  for (const [id, k] of [["ui.banner", "tone"], ["weather", "kind"], ["effect.quake", "strength"], ["backdrop.scene", "palette"], ["atmosphere.scene", "preset"]]) assert.equal(role(id, k), "presentation", `${id}.${k}`);
  assert.match(REG.roles.note, /Facts live only in the world/);
});

test("unsupported cues are dropped with a reason and change nothing: unknown, unplayable, or naming a place the world doesn't hold", () => {
  const w = isle(), saved = JSON.stringify(w);
  const out = M.present(w, null, REG, { extra: [
    { cue: "map.focus", params: { place: "Sunken Palace" } },                   // a storyteller inventing a place
    { cue: "ui.confetti" },
    { cue: "transition.chapter", params: { style: "ink" } },                    // planned: falls back to the fade, which is fine
  ] });
  const why = (id) => (out.dropped.find((d) => d.id === id) || {}).why || "";
  assert.match(why("ui.fireworks"), /not in the registry/);
  assert.match(why("sound.ambience"), /isn't here yet/);
  assert.match(why("ui.confetti"), /not in the registry/);
  assert.match(why("map.focus"), /"Sunken Palace" isn't a place in this world/);
  assert.ok(out.cues.some((c) => c.id === "backdrop.scene") && out.cues.some((c) => c.id === "transition.fade" && c.standsInFor === "transition.chapter"));
  assert.equal(JSON.stringify(w), saved, "presenting never changes the world");
  /* a place the world holds is kept, whatever its case */
  const held = M.present(w, null, REG, { extra: [{ cue: "map.focus", params: { place: "seal cove" } }] });
  assert.deepEqual(held.cues.find((c) => c.id === "map.focus").params, { place: "seal cove" });
});

test("a storyteller's answer: its cues never become facts, an invented place is refused, and committing writes no cue", () => {
  const w = isle(), saved = JSON.stringify(w);
  const sug = M.fromSuggestion(w, { narration: "The tide turns.", effects: ["Hull -1"], facts: [],
    cues: [{ cue: "ui.banner", params: { text: "The Drowned King Returns", tone: "omen" } }, { cue: "map.focus", params: { place: "Drowned Throne" } }, { cue: "ui.offers", params: { first: "go to Seal Cove" } }] }, REG);
  assert.ok(sug.ok, (sug.errors || []).join());
  assert.equal(JSON.stringify(w), saved, "a suggestion changes nothing");
  assert.ok(sug.dropped.some((d) => d.id === "map.focus" && /isn't a place/.test(d.why)));
  assert.ok(sug.cues.some((c) => c.id === "ui.banner") && sug.cues.some((c) => c.id === "ui.offers"));
  const c = M.commit(w, w.rev, sug.proposal, { now: now() });
  assert.ok(c.ok, c.error);
  const text = JSON.stringify(c.world);
  assert.ok(!text.includes("Drowned King") && !text.includes("Drowned Throne"), "story words and invented places never enter the world");
  assert.ok(!(c.world.places || []).some((p) => /Drowned/.test(p.name)));
});

test("inference is optional: with no storyteller and no providers the table still previews, commits and presents a turn", () => {
  const w = isle();
  const p = M.step(w, "go to Seal Cove");
  assert.ok(p.ok, (p.errors || []).join());
  const c = M.commit(w, w.rev, p, { now: now() });
  assert.ok(c.ok, c.error);
  const out = M.present(c.world, c.entry, REG);
  assert.ok(out.cues.length > 0, "the table's own cues come from what happened, without a model");
  assert.ok(out.cues.every((x) => REG.capabilities.some((r) => r.id === x.id && (r.status === "available" || x.standsInFor))));
  const focus = out.cues.find((x) => x.id === "map.focus");
  assert.ok(!focus || focus.params.place === "Seal Cove", "an arrival focuses the place the world moved to");
});

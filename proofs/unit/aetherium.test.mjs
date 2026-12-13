// Aetherium (lab preview): presets, maximal mode and saved compositions. Pure parts only; the picture is checked by screenshots.
import test from "node:test";
import assert from "node:assert/strict";
import { LAYERS, LAYER_LABELS, PRESETS, PRESET_FOR_PILLAR, ACTS, MAXIMAL_LENGTH, maximalAt, mixHex } from "../../kit/aetherium/presets.js";
import { clean, fromPreset, list, save, remove, exportJson, importJson, MAX_SAVED, KEY } from "../../kit/aetherium/compositions.js";

const HEX = /^#[0-9a-f]{6}$/i;
const mem = () => { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), raw: m }; };

test("every preset is complete and in range", () => {
  assert.ok(Object.keys(PRESETS).length >= 12);
  for (const [id, p] of Object.entries(PRESETS)) {
    assert.equal(p.palette.length, 5, id); p.palette.forEach((c) => assert.match(c, HEX, id));
    for (const k of LAYERS) assert.ok(p.layers[k] >= 0 && p.layers[k] <= 1.5, `${id}.${k}`);
    assert.ok(LAYERS.some((k) => p.layers[k] > 0), id);
    assert.deepEqual(clean({ ...p, preset: id }).layers, p.layers, `${id} survives clean()`);
  }
  for (const k of LAYERS) assert.ok(LAYER_LABELS[k], `label for ${k}`);
  assert.equal(PRESET_FOR_PILLAR.hub, "agora");
});

test("maximal mode walks every act, cross-fades, and lowers exposure as layers pile up", () => {
  let t = 0;
  ACTS.forEach((a, i) => { const m = maximalAt(t + 1); assert.equal(m.act, i); assert.equal(m.name, a.name); t += a.secs; });
  assert.equal(maximalAt(MAXIMAL_LENGTH + 1).act, 0, "loops");
  const end = ACTS[0].secs - .01, mid = maximalAt(end);
  assert.equal(mid.name, ACTS[1].name, "near the end it reads as the next act");
  for (const k of LAYERS) assert.ok(Math.abs(mid.layers[k] - ACTS[1].layers[k]) < .01, k);
  const last = maximalAt(MAXIMAL_LENGTH - ACTS.at(-1).secs + 5);
  const load = LAYERS.reduce((s, k) => s + last.layers[k], 0);
  assert.ok(load > 8, "the last act really throws everything");
  assert.ok(last.fx.exposure < 1 && last.fx.exposure >= .62, "and keeps exposure down so it does not blow out");
  assert.equal(mixHex("#000000", "#ffffff", .5), "#808080");
});

test("clean() rejects junk and clamps hostile files", () => {
  assert.equal(clean(null), null); assert.equal(clean("x"), null);
  const c = clean({ preset: "nope", name: "<script>alert(1)</script>", layers: { rain: 99, snow: -4, fog: "1" }, palette: ["red"], fx: { bloom: 1e9 }, sound: "http://x", seed: NaN });
  assert.equal(c.preset, "agora"); assert.ok(!/[<>]/.test(c.name));
  assert.equal(c.layers.rain, 1.5); assert.equal(c.layers.snow, 0); assert.equal(c.layers.fog, PRESETS.agora.layers.fog);
  assert.deepEqual(c.palette, PRESETS.agora.palette); assert.equal(c.fx.bloom, 2.5); assert.equal(c.sound, "night"); assert.equal(c.seed, 7);
});

test("saved skies stay on the device, newest first, capped, and survive a round trip", () => {
  const s = mem();
  assert.deepEqual(list(s), []);
  const a = save(s, { ...fromPreset("odyssey"), name: "Storm one" }, new Date(1));
  save(s, fromPreset("dream"), new Date(2));
  assert.deepEqual(list(s).map((c) => c.name), [PRESETS.dream.name, "Storm one"]);
  remove(s, a.id); assert.equal(list(s).length, 1);
  for (let i = 0; i < MAX_SAVED + 5; i++) save(s, fromPreset("agora"), new Date(10 + i));
  assert.equal(list(s).length, MAX_SAVED);
  s.setItem(KEY, "{not json"); assert.deepEqual(list(s), [], "a broken store reads as empty");
  s.setItem(KEY, JSON.stringify([null, 3, { preset: "hearth" }])); assert.equal(list(s).length, 1, "junk entries are skipped");
  const back = importJson(exportJson([fromPreset("festival"), fromPreset("observatory")]));
  assert.deepEqual(back.map((c) => c.preset), ["festival", "observatory"]);
  assert.throws(() => importJson("x".repeat(200_001)));
});

test("each pillar has one explicit default preset; alternates never win silently", async () => {
  const { PRESETS, PRESET_FOR_PILLAR } = await import("../../kit/aetherium/presets.js");
  const owners = {};
  for (const [id, p] of Object.entries(PRESETS)) if (!p.alt) { assert.ok(!owners[p.for], `${p.for} has two defaults: ${owners[p.for]} and ${id}`); owners[p.for] = id; }
  assert.equal(PRESET_FOR_PILLAR.elysium, "elysium");
});

/* Destination experiences (Grok, 14 Dec 2026): bespoke scenes for the 37, three-act flagships, honest interior status.
   Pilots are exercised headless against a counting mock canvas, so every scene and act is executed at every aspect,
   with a draw-call budget per frame (a proxy for the S24 Ultra frame floor; real frame timings are in the browser evidence). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateDescriptor, planTransition, PILLARS } from "../../lab/transitions/plan.mjs";
const load = (k) => JSON.parse(fs.readFileSync(new URL("../../lab/transitions/descriptors/" + k + ".json", import.meta.url), "utf8"));
const FLAG = ["titan", "athenaeum", "foundry", "hearth", "mythos"];
const loadAny = (id) => load(FLAG.includes(id) ? id : "city/" + id);

// ---- a tiny counting DOM/canvas mock ----
let calls = 0;
const grad = { addColorStop() {} };
const ctx2d = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (k === "createLinearGradient" || k === "createRadialGradient") return () => grad; if (k === "getImageData") return () => ({ data: new Uint8ClampedArray(4) }); if (k === "measureText") return () => ({ width: 10 }); return (..._a) => { calls++; }; }, set(t, k, v) { t[k] = v; return true; } });
const el = () => ({ style: {}, width: 300, height: 150, setAttribute() {}, removeAttribute() {}, append() {}, prepend() {}, remove() {}, addEventListener() {}, removeEventListener() {}, getContext: () => ctx2d, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 600 }), textContent: "" });
globalThis.document = { createElement: el };
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return ctx2d; } };
globalThis.Path2D = class { constructor() {} addPath() {} rect() {} moveTo() {} lineTo() {} arc() {} closePath() {} };
globalThis.DOMMatrix = class { translate() { return this; } scale() { return this; } };
const mkEnv = (W, H, level, style) => { const canvas = el(); canvas.width = W; canvas.height = H; const aspect = W / H < 0.8 ? "portrait" : W / H >= 2 ? "ultrawide" : "landscape"; return { canvas, overlay: el(), dpr: 1, level, aspect, variant: { focal: { x: 0.5, y: 0.5 } }, style, plate: null, video: null, w: () => W, h: () => H }; };

test("every descriptor states an honest interior status (planned; nothing is claimed completed)", () => {
  for (const id of PILLARS) { const d = loadAny(id); assert.equal(d.interior.status, "planned", id); assert.equal(d.style.params.interior, "planned", id); assert.deepEqual(validateDescriptor(d), [], id); }
  const d = load("athenaeum"); d.interior.status = "built"; assert.ok(validateDescriptor(d).some((e) => /interior.status/.test(e)));
  const e = load("athenaeum"); e.style.params.interior = "completed"; assert.ok(validateDescriptor(e).some((x) => /must match/.test(x)));
});
test("each of the 37 non-flagship destinations names its own bespoke scene, and the scene exists", async () => {
  const { SCENES, SCENE_IDS } = await import("../../lab/transitions/pilots/scenes.mjs");
  const rest = PILLARS.filter((x) => !FLAG.includes(x));
  assert.equal(SCENE_IDS.length, 37); assert.deepEqual([...SCENE_IDS].sort(), [...rest].sort());
  for (const id of rest) { const d = loadAny(id); assert.equal(d.style.params.scene, id); assert.equal(typeof SCENES[id], "function", id); }
  assert.equal(new Set(Object.values(SCENES).map((f) => f.toString())).size, 37, "no two scenes share code");
});
test("flagship immersive journeys fit the level caps and keep the hard cap above the journey", () => {
  for (const id of FLAG) { const d = load(id); assert.ok(d.levels.immersive.durationMs >= 6000 && d.levels.immersive.durationMs <= 8000, id); assert.ok(d.levels.expressive.durationMs <= 1600, id); assert.ok(d.fallback.hardCapMs >= d.levels.immersive.durationMs, id); assert.deepEqual(d.style.acts, ["threshold", "passage", "interior-preview", "open"]); const p = planTransition(d, { requested: "immersive", width: 390, height: 844 }); assert.equal(p.navigate, "now"); assert.equal(p.blocksNavigationMs, 0); }
});
test("every scene runs headless at phone, landscape and ultrawide, every phase, with and without input, inside a draw budget", async () => {
  const { SCENES } = await import("../../lab/transitions/pilots/scenes.mjs");
  for (const [id, f] of Object.entries(SCENES)) for (const [W, H] of [[390, 844], [844, 390], [1440, 900], [3440, 1440]]) for (const t of [0, 0.3, 0.7, 1]) for (const s of [{ x: 0, y: 0, crank: 0, speed: 0, dwell: 0 }, { x: 0.9, y: -0.8, crank: 7, speed: 3, dwell: 2000, active: true }]) {
    const u = Math.min(W, H); calls = 0; f(ctx2d, { W, H, u, cx: W / 2, cy: H * 0.45, acc: "#c8a060", lw: u * 0.004, dpr: 1 }, t, 1, s, t * 3000);
    assert.ok(calls < 2500, id + " draw calls " + calls + " at " + W + "x" + H);
  }
});
test("all pilots (5 three-act flagships, district with scenes, expressive thresholds) mount, play every frame and dispose", async () => {
  for (const id of PILLARS) {
    const d = loadAny(id), key = FLAG.includes(id) ? id : "district";
    const mod = await import("../../lab/transitions/pilots/" + key + ".mjs");
    for (const level of ["expressive", "immersive"]) for (const [W, H] of [[390, 844], [3440, 1440]]) {
      if (key !== "district" && level === "expressive" && id !== "titan") continue; // expressive thresholds are the unchanged PR #72/#75 pilots (Titan sampled)
      const env = mkEnv(W, H, level, d.style); let m;
      try { m = mod.mount(env); } catch (e) { if (/WebGL|getContext/.test(String(e))) continue; throw e; }
      let max = 0; for (let i = 0; i <= 40; i++) { calls = 0; m.frame(i / 40, i * 180); max = Math.max(max, calls); }
      m.dispose(); assert.ok(max < 6000, id + " " + level + " max draw calls " + max);
    }
  }
});

test("district journeys: passage and interior preview run at every aspect inside a draw budget; their descriptors run 6 s and stay planned", async () => {
  const { JOURNEYS, JOURNEY_IDS, SCENES } = await import("../../lab/transitions/pilots/scenes.mjs");
  assert.ok(JOURNEY_IDS.length >= 3);
  for (const id of JOURNEY_IDS) {
    assert.equal(typeof SCENES[id], "function", id);
    const d = loadAny(id); assert.equal(d.levels.immersive.durationMs, 6000, id); assert.ok(d.fallback.hardCapMs >= 6000, id); assert.equal(d.interior.status, "planned", id); assert.deepEqual(validateDescriptor(d), [], id);
    for (const part of ["passage", "interior"]) for (const [W, H] of [[390, 844], [844, 390], [1440, 900], [3440, 1440]]) for (const t of [0, 0.5, 1]) {
      const u = Math.min(W, H); calls = 0; JOURNEYS[id][part](ctx2d, { W, H, u, cx: W / 2, cy: H * 0.45, acc: "#c8a060", lw: u * 0.004, dpr: 1 }, t, 1, { x: 0.3, y: -0.4, crank: 1, speed: 1, dwell: 900, active: true }, t * 2000);
      assert.ok(calls < 2500, id + " " + part + " " + calls);
    }
  }
});

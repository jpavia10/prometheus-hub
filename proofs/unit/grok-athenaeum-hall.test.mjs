import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { ROOMS, SECRET, HALL_KEY, hallPref, setHallPref, look, moteStep } from "../../lab/transitions/athenaeum/hall.mjs";
import { atmosphereOf } from "../../lab/transitions/adapter/runtime.mjs";
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
test("every room is a plain in-app hash link to a real Athenaeum route", () => {
  const app = fs.readFileSync(new URL("../../pillars/athenaeum/js/app.js", import.meta.url), "utf8");
  for (const r of [...ROOMS, SECRET]) { assert.match(r.href, /^#[a-z]*$/); const h = r.href.slice(1); if (h) assert.ok(app.includes('"' + h + '"') || app.includes("a === \"" + h + "\""), "route " + h + " exists in app.js"); }
  assert.equal(new Set(ROOMS.map((r) => r.id)).size, ROOMS.length);
});
test("preference: default offer, off persists, back to offer clears the key; a throwing store is safe", () => {
  const s = store(); assert.equal(hallPref(s), "offer"); setHallPref(s, "off"); assert.equal(hallPref(s), "off"); assert.equal(s.m.get(HALL_KEY), "off"); setHallPref(s, "offer"); assert.equal(hallPref(s), "offer"); assert.equal(s.m.size, 0);
  const bad = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); }, removeItem() { throw new Error("x"); } }; assert.equal(hallPref(bad), "offer"); assert.equal(setHallPref(bad, "off"), false);
});
test("look(): consumes a WorldSnapshotV1-derived atmosphere only; garbage is neutral night; still/low tiers never animate", () => {
  const n = look(null); assert.equal(n.variant, "night"); assert.equal(n.tint, null); assert.equal(n.weather, "unknown"); assert.equal(n.animate,false); assert.equal(n.particles,0); assert.equal(look({variant:"__proto__",tier:"high",motionAllowed:true}).variant,"night"); assert.equal(look({variant:"day",tier:"high",motionAllowed:true,mode:"scene-free"}).animate,false);
  const snap = { version: 1, phase: "dusk", variant: "dusk", weather: "rain", source: "actual", mode: "explore", tier: "high", intensity: 1, muted: true };
  const l = look(atmosphereOf(snap)); assert.equal(l.variant, "dusk"); assert.equal(l.weather, "rain"); assert.ok(l.animate); assert.match(l.tint, /^rgba\(/);
  assert.equal(look(atmosphereOf({ ...snap, tier: "still" })).animate, false); assert.equal(look(atmosphereOf({ ...snap, tier: "low" })).particles, 0);
  assert.equal(look({ variant: "x", weather: "<script>", tint: "url(javascript:1)", motionAllowed: false }).tint, null); assert.equal(look({ weather: "<script>" }).weather, "unknown"); assert.equal(look({ motionAllowed: false }).animate, false);
});
test("moteStep: the lantern must linger; leaving decays; once found it stays found", () => {
  let st = { ms: 0, found: false }; st = moteStep(st, true, 300); assert.equal(st.found, false); st = moteStep(st, false, 100); assert.equal(st.ms, 100); st = moteStep(st, true, 700); assert.ok(st.found); assert.deepEqual(moteStep(st, false, 5000), st);
});
test("the hall adds no engine: no timers beyond one offer timeout, no storage but its one preference, no fetch, no WebGL, no audio", () => {
  const src = fs.readFileSync(new URL("../../lab/transitions/athenaeum/hall.mjs", import.meta.url), "utf8");
  assert.ok(!/fetch\(|XMLHttpRequest|AudioContext|getContext\(["']webgl|new Worker|setInterval|sessionStorage|document\.cookie/.test(src));
  assert.ok(!/localStorage\.(getItem|setItem|removeItem)/.test(src), "storage only via hallPref/setHallPref"); assert.equal((src.match(/storage\.(setItem|removeItem)/g) || []).length, 2);
});

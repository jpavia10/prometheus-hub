// The home city's living sky (19 Dec 2026): eased weather, tint by time of day, rare district events,
// and the gold title painted into the sky staying clear. Pure functions only; the drawing is checked by
// tools/review/living-world/ (emulated screenshots and frame times).
import test from "node:test";
import assert from "node:assert/strict";
import { tintFor, weatherTargets, easeToward, districtEvent, titleOverlap, registeredMotion } from "../../city-atlas/atmosphere/site-motion.mjs";

test("weather eases toward a new reading instead of snapping", () => {
  let v = 0.8;
  const steps = [];
  for (let i = 0; i < 10; i++) { v = easeToward(v, 2.4, 0.5); steps.push(v); }
  assert.ok(steps[0] < 1.1, "half a second in, mist has barely moved");
  assert.ok(steps.every((x, i) => i === 0 || x > steps[i - 1]), "it rises every frame");
  assert.ok(steps[9] > 1.7 && steps[9] < 2.4, "five seconds in, most of the way there, not overshooting");
  assert.equal(easeToward(1, 2, -3), 1, "a clock that goes backwards never jumps");
});

test("fog and cloud cover thicken the sky; wind sets the drift", () => {
  const calm = weatherTargets({ atmosphere: { cloudCover: 0.1, fogDensity: 0.05, windSpeedKph: 5, windDirectionDeg: 255 } });
  const storm = weatherTargets({ atmosphere: { cloudCover: 0.95, fogDensity: 0.82, windSpeedKph: 40, windDirectionDeg: 90 } });
  assert.ok(storm.cloud > calm.cloud && storm.mist > calm.mist && storm.wind > calm.wind);
  assert.equal(calm.dir, 1); assert.equal(storm.dir, -1);
  assert.ok(storm.cloud <= 1.45 && storm.mist <= 2.4 && storm.wind <= 2, "capped");
  const none = weatherTargets({});
  assert.ok(Number.isFinite(none.cloud) && Number.isFinite(none.mist), "no reading still gives a sky");
});

test("cloud tint follows the light", () => {
  assert.equal(tintFor({ phase: "night", variant: "night" }), "night");
  assert.equal(tintFor({ phase: "dusk", variant: "dusk" }), "dusk");
  assert.equal(tintFor({ phase: "day", variant: "rain" }), "overcast");
  assert.equal(tintFor({ phase: "day", variant: "day", weather: "clear" }), "day");
});

test("district events are rare, short and only in their weather", () => {
  const day = { phase: "day", variant: "day", season: "winter" };
  const rainyNight = { phase: "night", variant: "rain", season: "winter" };
  const count = (id, s, period) => { let on = 0; for (let t = 0; t < period; t += 0.05) if (districtEvent(id, s, t)) on++; return on * 0.05 / period; };
  assert.ok(count("harbor", rainyNight, 19) < 0.03, "lightning under 3% of the time");
  assert.equal(count("harbor", day, 19), 0, "no lightning on a dry day");
  assert.ok(count("foundry-quarter", day, 16) < 0.16, "the furnace surges, it does not glow constantly");
  assert.ok(count("acropolis", day, 50) < 0.3);
  assert.equal(count("acropolis", rainyNight, 50), 0);
  assert.equal(districtEvent("hearth-district", { phase: "night", season: "winter" }, 3), null, "no fireflies in December");
  assert.equal(districtEvent("hearth-district", { phase: "dusk", season: "summer" }, 3)?.kind, "fireflies");
  assert.equal(districtEvent("titan", rainyNight, 0), null, "protected places get no events");
  // flash-safe: one lightning pulse per 19 s, each under 0.4 s
  let pulses = 0, prev = false;
  for (let t = 0; t < 60; t += 0.02) { const on = !!districtEvent("harbor", rainyNight, t); if (on && !prev) pulses++; prev = on; }
  assert.ok(pulses <= 4, `pulses in a minute: ${pulses}`);
});

test("the painted title stays clear: clouds over it fade", () => {
  assert.equal(titleOverlap(0, 0, 300, 100), 0, "left of the title");
  assert.ok(titleOverlap(1300, 20, 300, 100) > 0.9, "squarely over the title");
  const half = titleOverlap(1000, 20, 300, 100);
  assert.ok(half > 0.3 && half < 0.6);
});

test("the phone's slice of the city has its own lights", () => {
  const city = registeredMotion("city");
  for (const [x, y] of [[1221, 1001], [1714, 940], [1607, 310]])
    assert.ok(city.lamps.some(([lx, ly]) => lx === x && ly === y), `lamp at ${x},${y}`);
  // every city lamp sits inside the painting
  assert.ok(city.lamps.every(([x, y]) => x >= 0 && x <= 2896 && y >= 0 && y <= 1448));
});

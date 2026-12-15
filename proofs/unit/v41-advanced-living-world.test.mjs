import test from "node:test";
import assert from "node:assert/strict";

import { createWorldDirector } from "../../kit/world-director.mjs";
import {
  AETHER_CACHE_KEY,
  DECK_PROFILE_KEY,
  providerObservationMs,
  readDevicePlace,
  qualifyWeatherCompatible,
  readQualifiedWeatherCompatible,
  applyQualifiedResult,
  applyQualifiedWeatherSync,
  connectAetherWeatherBridge,
} from "../../city-atlas/atmosphere/aether-bridge.mjs";

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  let writes = 0;
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      writes++;
      map.set(k, String(v));
    },
    removeItem(k) {
      writes++;
      map.delete(k);
    },
    clear() {
      writes++;
      map.clear();
    },
    getWriteCount() {
      return writes;
    },
    snapshot() {
      return Object.fromEntries(map.entries());
    },
  };
}

// ============================================================================
// Increment 1: Aether PR #107 Qualified Weather Contract
// ============================================================================

test("Aether PR #107: fresh scoped prom.deck.wx qualifies as actual with zero PII or storage writes", () => {
  const now = Date.UTC(2026, 11, 14, 20, 30, 0); // 2026-12-14T20:30:00Z
  const wxPayload = {
    lat: 37.7749,
    lon: -122.4194,
    city: "San Francisco Private Label",
    sampleTime: "2026-12-14T12:15",
    utcOffsetSeconds: -28800,
    at: now - 10 * 60 * 1000,
    now: { code: 0, cloud: 18, wind: 7.5 },
  };
  const profilePayload = { lat: 37.7749, lon: -122.4194, city: "San Francisco Private Label" };
  const rawWx = JSON.stringify(wxPayload);
  const storage = makeMemoryStorage({
    [AETHER_CACHE_KEY]: rawWx,
    [DECK_PROFILE_KEY]: JSON.stringify(profilePayload),
  });

  const place = readDevicePlace(storage);
  assert.deepEqual(place, { lat: 37.7749, lon: -122.4194 });
  assert.equal("city" in place, false, "readDevicePlace must strip city/label");

  const expectedObsMs = providerObservationMs("2026-12-14T12:15", -28800);
  assert.equal(expectedObsMs, Date.UTC(2026, 11, 14, 20, 15, 0));

  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  const qual = applyQualifiedWeatherSync(director.controller, storage, place, now);
  assert.equal(qual.status, "fresh");
  assert.equal(qual.observation.weather, "clear");
  assert.equal(qual.observation.observedAtMs, expectedObsMs);
  assert.equal(qual.observation.stale, false);

  const snap = director.reader.snapshot();
  assert.equal(snap.source, "actual");
  assert.equal(snap.weather, "clear");
  assert.equal(snap.observedAtMs, expectedObsMs);

  // Verify zero PII/coordinates leaked into WorldSnapshotV1
  const serialized = JSON.stringify(snap);
  assert.equal(serialized.includes("37.7749"), false);
  assert.equal(serialized.includes("-122.4194"), false);
  assert.equal(serialized.includes("San Francisco"), false);

  // Verify zero storage mutations and identical cache bytes
  assert.equal(storage.getWriteCount(), 0);
  assert.equal(storage.getItem(AETHER_CACHE_KEY), rawWx);
  director.dispose();
});

test("Aether PR #107: reversible artistic override transitions actual -> artistic -> actual with 0 writes", () => {
  const now = Date.UTC(2026, 11, 14, 15, 0, 0);
  const rawWx = JSON.stringify({
    lat: 40.7128,
    lon: -74.006,
    sampleTime: "2026-12-14T09:45",
    utcOffsetSeconds: -18000,
    at: now - 5 * 60 * 1000,
    now: { code: 1, cloud: 10, wind: 5 },
  });
  const storage = makeMemoryStorage({
    [AETHER_CACHE_KEY]: rawWx,
    [DECK_PROFILE_KEY]: JSON.stringify({ lat: 40.7128, lon: -74.006 }),
  });

  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  applyQualifiedWeatherSync(director.controller, storage, readDevicePlace(storage), now);
  assert.equal(director.reader.snapshot().source, "actual");
  assert.equal(director.reader.snapshot().weather, "clear");

  // Apply temporary reversible artistic override (snow)
  director.controller.setPreview({ variant: "snow" });
  const artisticSnap = director.reader.snapshot();
  assert.equal(artisticSnap.source, "artistic");
  assert.equal(artisticSnap.variant, "snow");

  // Clear preview -> immediately restores qualified actual clear observation
  director.controller.clearPreview();
  const restoredSnap = director.reader.snapshot();
  assert.equal(restoredSnap.source, "actual");
  assert.equal(restoredSnap.weather, "clear");
  assert.equal(storage.getWriteCount(), 0);
  assert.equal(storage.getItem(AETHER_CACHE_KEY), rawWx);
  director.dispose();
});

test("Aether PR #107: stale observation (>60 min) reports source=stale and never actual", () => {
  const now = Date.UTC(2026, 11, 14, 18, 0, 0);
  const storage = makeMemoryStorage({
    [AETHER_CACHE_KEY]: JSON.stringify({
      lat: 34.05,
      lon: -118.24,
      sampleTime: "2026-12-14T08:00", // 16:00Z -> 120 min old
      utcOffsetSeconds: -28800,
      at: now - 115 * 60 * 1000,
      now: { code: 63, cloud: 95, wind: 14 },
    }),
    [DECK_PROFILE_KEY]: JSON.stringify({ lat: 34.05, lon: -118.24 }),
  });

  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  const qual = applyQualifiedWeatherSync(director.controller, storage, readDevicePlace(storage), now);
  assert.equal(qual.status, "stale");
  assert.equal(qual.observation.stale, true);

  const snap = director.reader.snapshot();
  assert.equal(snap.source, "stale");
  assert.notEqual(snap.source, "actual");
  assert.equal(snap.weather, "rain");
  director.dispose();
});

test("Aether PR #107: legacy un-timestamped or unscoped prom.deck.wx degrades to fallback, never actual", () => {
  const now = Date.UTC(2026, 11, 14, 18, 0, 0);
  const place = { lat: 41.88, lon: -87.63 };

  // Legacy cache with fetch timestamp `at` ONLY (no provider sampleTime / utcOffsetSeconds / observedAtMs)
  const legacyNoSample = qualifyWeatherCompatible(
    { lat: 41.88, lon: -87.63, at: now - 60_000, now: { code: 0, cloud: 5, wind: 4 } },
    place,
    now
  );
  assert.equal(legacyNoSample.status, "unavailable");
  assert.equal(legacyNoSample.reason, "unverified-timestamp");
  assert.equal(legacyNoSample.observation, null);

  // Legacy unscoped cache (no lat/lon)
  const legacyUnscoped = qualifyWeatherCompatible(
    { sampleTime: "2026-12-14T11:55", utcOffsetSeconds: -21600, at: now - 60_000, now: { code: 0 } },
    place,
    now
  );
  assert.equal(legacyUnscoped.status, "unavailable");
  assert.equal(legacyUnscoped.reason, "unscoped");

  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  applyQualifiedResult(director.controller, legacyNoSample);
  assert.equal(director.reader.snapshot().source, "fallback");
  director.dispose();
});

test("Aether PR #107: location-mismatch rejects observation to fallback", () => {
  const now = Date.UTC(2026, 11, 14, 18, 0, 0);
  const storage = makeMemoryStorage({
    [AETHER_CACHE_KEY]: JSON.stringify({
      lat: 51.5074,
      lon: -0.1278,
      sampleTime: "2026-12-14T17:50",
      utcOffsetSeconds: 0,
      at: now - 5 * 60 * 1000,
      now: { code: 61, cloud: 80, wind: 10 },
    }),
    [DECK_PROFILE_KEY]: JSON.stringify({ lat: 40.7128, lon: -74.006 }),
  });

  const qual = readQualifiedWeatherCompatible(storage, readDevicePlace(storage), now);
  assert.equal(qual.status, "unavailable");
  assert.equal(qual.reason, "location-mismatch");

  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  applyQualifiedResult(director.controller, qual);
  assert.equal(director.reader.snapshot().source, "fallback");
  director.dispose();
});

test("Aether PR #107: forged/unqualified object is rejected by WeakSet guard", () => {
  const now = Date.UTC(2026, 11, 14, 18, 0, 0);
  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  const forged = {
    status: "fresh",
    observation: {
      weather: "snow",
      observedAtMs: now - 60_000,
      validForMs: 3600000,
      stale: false,
    },
  };
  const applied = applyQualifiedResult(director.controller, forged);
  assert.equal(applied, false);
  assert.equal(director.reader.snapshot().source, "fallback");
  director.dispose();
});

test("Aether bridge subscribes to storage events and disposes listeners cleanly", () => {
  const now = Date.UTC(2026, 11, 14, 18, 0, 0);
  const listeners = new Map();
  const fakeWin = {
    addEventListener(type, fn) {
      listeners.set(type, (listeners.get(type) || 0) + 1);
      this._fn = fn;
    },
    removeEventListener(type) {
      listeners.set(type, (listeners.get(type) || 1) - 1);
    },
  };
  const storage = makeMemoryStorage({
    [DECK_PROFILE_KEY]: JSON.stringify({ lat: 35.68, lon: 139.76 }),
  });
  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  const bridge = connectAetherWeatherBridge({ controller: director.controller, storage, target: fakeWin, doc: null });
  assert.equal(director.reader.snapshot().source, "fallback");
  assert.equal(listeners.get("storage"), 1);

  // Simulate Aether writing fresh scoped observation in another tab
  storage.setItem(
    AETHER_CACHE_KEY,
    JSON.stringify({
      lat: 35.68,
      lon: 139.76,
      sampleTime: "2026-12-15T02:50",
      utcOffsetSeconds: 32400,
      at: now - 120_000,
      now: { code: 71, cloud: 90, wind: 8 },
    })
  );
  bridge.refreshSync(now);
  assert.equal(director.reader.snapshot().source, "actual");
  assert.equal(director.reader.snapshot().weather, "snow");

  bridge.dispose();
  assert.equal(listeners.get("storage"), 0);
  director.dispose();
});


// ============================================================================
// Increment 2: Grok 42-Destination Journey Continuity & Duet Mythos v2 Capabilities
// ============================================================================

import { planTransition, PILLARS as GROK_PILLARS } from "../../lab/transitions/plan.mjs";
import {
  JOURNEY_CONTINUITY_KEY,
  JOURNEY_STAGES,
  atmosphereOfSnapshot,
  recordJourneyHop,
  readJourneyContinuity,
  clearJourneyContinuity,
  prewarmDestinationAtmosphere,
} from "../../city-atlas/atmosphere/continuity.mjs";
import { planWorldTransition } from "../../kit/world-transition-bridge.mjs";
import { installPrometheusRuntime } from "../../kit/prometheus-runtime.mjs";
import {
  CAPABILITIES_REGISTRY,
  MYTHOS_BACKDROP_PALETTES,
  MYTHOS_LIGHT_MOODS,
  MYTHOS_WEATHERS,
  translateMythosTurnCues,
} from "../../kit/atmosphere-capabilities.mjs";
import { createAmbienceEngine, AUDIO_PROFILES } from "../../city-atlas/atmosphere/ambience.mjs";
import { createAudioFocusCoordinator } from "../../kit/audio-focus.mjs";

test("Grok PR #83/#105/#108: atmosphereOfSnapshot matches schema, 6-stage continuity works, and protected gateways leave zero trace", () => {
  const director = createWorldDirector({ initialPreview: { variant: "dusk" }, storage: null });
  const snap = director.reader.snapshot();

  const hearthAtmo = atmosphereOfSnapshot(snap, "hearth");
  for (const key of ["phase", "variant", "weather", "source", "mode", "tier", "motionAllowed", "intensity", "pace", "tint"]) {
    assert.ok(key in hearthAtmo, `missing Grok env.style.atmosphere key: ${key}`);
  }
  assert.equal(hearthAtmo.pace, 1.0);
  assert.equal(Array.isArray(hearthAtmo.tint) && hearthAtmo.tint.length === 3, true);

  // Work mode pace = 0.75, intensity <= 0.35
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ mode: "work" }, rev);
  const workAtmo = atmosphereOfSnapshot(director.reader.snapshot(), "foundry");
  assert.equal(workAtmo.pace, 0.75);
  assert.ok(workAtmo.intensity <= 0.35);

  // Rest mode pace = 1.15
  director.controller.setPreferences({ mode: "rest" }, director.controller.getPreferences().rev);
  assert.equal(atmosphereOfSnapshot(director.reader.snapshot(), "hearth").pace, 1.15);

  // Protected gateways (titan, midas, continuity) stay neutral & still
  for (const priv of ["titan", "midas", "continuity"]) {
    const privAtmo = atmosphereOfSnapshot(snap, priv);
    assert.equal(privAtmo.motionAllowed, false);
    assert.equal(privAtmo.intensity, 0);
    assert.equal(privAtmo.tier, "still");
  }

  // 6-stage forward & return session continuity
  const sess = makeMemoryStorage();
  const t0 = Date.UTC(2026, 11, 14, 20, 0, 0);
  for (const stage of JOURNEY_STAGES) {
    const rec = recordJourneyHop(
      { from: "city", to: "hearth", stage, direction: "forward", snapshot: snap, solarHourOverride: 18.5, now: t0 },
      sess
    );
    assert.equal(rec.stage, stage);
    assert.equal(rec.solarHour, 18.5);
  }
  const readBack = readJourneyContinuity(sess, t0 + 60_000);
  assert.equal(readBack.to, "hearth");
  assert.equal(readBack.solarHour, 18.5);

  // Entering protected threshold immediately wipes session continuity trace
  const blocked = recordJourneyHop({ from: "hearth", to: "midas", stage: "passage", snapshot: snap, now: t0 }, sess);
  assert.equal(blocked, null);
  assert.equal(sess.getItem(JOURNEY_CONTINUITY_KEY), null);

  // Prewarm is non-blocking and cancellable
  const pw = prewarmDestinationAtmosphere("foundry", { immediate: false });
  assert.equal(pw.sceneId, "foundry");
  assert.equal(pw.scheduled, true);
  pw.cancel();
  assert.equal(prewarmDestinationAtmosphere("midas").scheduled, false);

  clearJourneyContinuity(sess);
  director.dispose();
});

test("Grok transition bridge integrates cleanly with lab/transitions/plan.mjs across forward and return journeys", () => {
  assert.equal(GROK_PILLARS.length, 42);
  const director = createWorldDirector({ initialPreview: { variant: "rain" }, storage: null });
  const snap = director.reader.snapshot();

  const forward = planWorldTransition({
    from: "harbor",
    to: "odyssey",
    stage: "passage",
    direction: "forward",
    worldSnapshot: snap,
    tier: "journey",
  });
  assert.equal(forward.navigate, "now");
  assert.equal(forward.maxBlockMs, 0);
  assert.equal(forward.stage, "passage");
  assert.equal(forward.direction, "forward");
  assert.equal(forward.grokAtmosphere.variant, "rain");

  const ret = planWorldTransition({
    from: "odyssey",
    to: "city",
    stage: "city",
    direction: "return",
    worldSnapshot: snap,
  });
  assert.equal(ret.direction, "return");

  // Validate interoperability with lab/transitions/plan.mjs descriptor contract
  const descriptor = {
    descriptor: "prometheus.transition",
    version: 1,
    id: "tx.city~hearth.amber-veil.v1",
    origin: { scene: "city" },
    destination: { pillar: "hearth", scene: "exterior:hearth", route: "pillars/hearth/", routeKind: "hub-page" },
    anchors: { entry: "VEIL", exit: "VEIL" },
    style: { signature: "amber-lantern-veil", atmosphere: forward.grokAtmosphere },
    levels: {
      direct: { durationMs: 0, layers: [] },
      expressive: { durationMs: 700, layers: ["procedural:carbon.veil"] },
      immersive: { durationMs: 1400, layers: ["procedural:carbon.veil"] },
    },
    variants: {
      portrait: { fit: "cover-focal" },
      landscape: { fit: "cover-focal" },
      ultrawide: { inherit: "landscape", fit: "contain-with-wings" },
    },
    accessibility: { reducedMotion: "fade", flashSafe: true, announce: "Entering Hearth" },
    audio: { default: "off", source: "none" },
    fallback: { assetTimeoutMs: 600, hardCapMs: 2500, offline: "procedural" },
  };
  const grokPlan = planTransition(descriptor, { width: 3440, height: 1440, requested: "expressive" });
  assert.equal(grokPlan.navigate, "now");
  assert.equal(grokPlan.blocksNavigationMs, 0);
  assert.equal(grokPlan.aspect, "ultrawide");
  director.dispose();
});

test("Duet Mythos PR #85 v2: all 7 ambience beds (incl. mythos-cave), 10 backdrops, 6 moods, 7 weathers, strict real-world isolation", (t) => {
  assert.ok(AUDIO_PROFILES["mythos-cave"], "mythos-cave audio profile must exist");
  assert.equal(CAPABILITIES_REGISTRY.mythosContract.version, 2);

  const now = Date.UTC(2026, 11, 14, 15, 0, 0);
  const director = createWorldDirector({ now: () => now, zone: "UTC", storage: null });
  const focus = createAudioFocusCoordinator({ useBroadcastChannel: false });
  const ambience = createAmbienceEngine({ focus });
  const fakeWindow = {};
  const installed = installPrometheusRuntime({
    reader: director.createSceneReader(),
    audioFocus: focus,
    ambience,
    target: fakeWindow,
  });
  t.after(() => {
    installed.uninstall();
    ambience.dispose();
    focus.dispose();
    director.dispose();
  });

  // Seed real actual clear weather to verify Mythos NEVER mutates or reads it
  director.controller.setWeatherObservation({
    weather: "clear",
    observedAtMs: now - 5 * 60 * 1000,
    validForMs: 3600000,
    stale: false,
  });
  assert.equal(director.reader.snapshot().source, "actual");
  assert.equal(director.reader.snapshot().weather, "clear");

  // Verify unified host runtime globals
  assert.equal(typeof fakeWindow.PrometheusRuntime.atmosphereOf, "function");
  assert.equal(typeof fakeWindow.PrometheusRuntime.prewarm, "function");
  assert.equal(typeof fakeWindow.PrometheusRuntime.continuity.recordHop, "function");
  assert.equal(typeof fakeWindow.PK_ATMOSPHERE.applyTurnCues, "function");
  assert.equal(typeof fakeWindow.PK_ATMOSPHERE.clearFictional, "function");

  // Exercise all 7 Mythos canonical audio beds
  for (const bed of ["sea", "wind", "fire", "rain", "cave", "city", "silence"]) {
    const res = fakeWindow.PK_ATMOSPHERE.setAmbience({ bed, level: 0.6, owner: "mythos" });
    assert.equal(res.bed, bed);
    if (bed === "cave") assert.equal(res.audioProfile, "mythos-cave");
    if (bed === "silence") assert.equal(res.active, false);
  }
  assert.equal(ambience.hasAudioContext(), false, "setAmbience must never autoplay AudioContext before gesture");

  // Exercise all 10 backdrops, 6 light moods, and 7 fictional weathers
  for (const backdrop of Object.keys(MYTHOS_BACKDROP_PALETTES)) {
    const r = translateMythosTurnCues({ "backdrop.scene": { palette: backdrop } }, director.reader.snapshot());
    assert.equal(r.ok, true);
    assert.equal(r.fictional, true);
    assert.equal(r.source, "fictional");
    assert.equal(r.mutatesWorldState, false);
  }
  for (const mood of Object.keys(MYTHOS_LIGHT_MOODS)) {
    const r = translateMythosTurnCues({ "light.mood": { mood } }, director.reader.snapshot());
    assert.equal(r.ok, true);
    assert.equal(r.lightMood, mood);
  }
  for (const weather of Object.keys(MYTHOS_WEATHERS)) {
    const r = translateMythosTurnCues({ weather: { kind: weather, strength: 0.7 } }, director.reader.snapshot());
    assert.equal(r.ok, true);
    assert.equal(r.fictionalWeather, weather);
  }

  // Full multi-cue turn with cave ambience & snow weather
  const turn = fakeWindow.PK_ATMOSPHERE.applyTurnCues([
    { cap: "atmosphere.scene", args: { preset: "embers", intensity: 0.8 } },
    { cap: "backdrop.scene", args: { palette: "ember" } },
    { cap: "light.mood", args: { mood: "ember" } },
    { cap: "light.candle", args: { warmth: 0.7 } },
    { cap: "weather", args: { kind: "embers", strength: 0.75 } },
    { cap: "sound.ambience", args: { bed: "cave", level: 0.55 } },
  ]);
  assert.equal(turn.ok, true);
  assert.equal(turn.scene.source, "fictional");
  assert.equal(turn.ambience.audioProfile, "mythos-cave");

  // Confirm real WorldDirector stayed completely untouched (still actual clear!)
  assert.equal(director.reader.snapshot().source, "actual");
  assert.equal(director.reader.snapshot().weather, "clear");

  // Clear fictional resets cleanly
  const cleared = fakeWindow.PK_ATMOSPHERE.clearFictional();
  assert.equal(cleared.scene.active, false);
  assert.equal(cleared.ambience.active, false);

  // Shelter acoustic muffle & zero-autoplay interaction cue check
  const muffle = ambience.setShelterMuffle(true);
  assert.equal(muffle.sheltered, true);
  assert.equal(muffle.effectiveCutoffHz, 1750);
  assert.equal(muffle.rainAttenuationDb, -7);
  assert.equal(ambience.triggerInteractionCue("fireplace", 0.6), false, "no autoplay before gesture");
  ambience.setShelterMuffle(false);

  installed.uninstall();
  ambience.dispose();
  focus.dispose();
  director.dispose();
});

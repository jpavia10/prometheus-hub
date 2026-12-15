import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { createWorldDirector } from "../../kit/world-director.mjs";
import {
  AETHER_CACHE_KEY,
  DECK_PROFILE_KEY,
  CANONICAL_UNAVAILABLE_REASON,
  readDevicePlace,
  createArtisticFallbackResult,
  applyCanonicalAetherWeather,
  connectAetherWeatherBridge,
} from "../../city-atlas/atmosphere/aether-bridge.mjs";

const DIFFERENTIAL_FIXTURES = JSON.parse(
  fs.readFileSync(new URL("../../kit/aether-differential-fixtures.json", import.meta.url), "utf8")
);

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  let writes = 0;
  let reads = 0;
  return {
    getItem(k) {
      reads++;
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
    getReadCount() {
      return reads;
    },
    getWriteCount() {
      return writes;
    },
    snapshot() {
      return Object.fromEntries(map.entries());
    },
  };
}

/**
 * Exact reference mirror of ChatGPT's canonical PR #107 `pillars/aether/world-adapter.mjs` (@ 68dd0be4)
 * used strictly inside unit tests as the differential oracle (NEVER shipped as a parallel Carbon runtime qualifier).
 */
function createCanonical68dd0be4Oracle() {
  const FRESH_MS = 60 * 60 * 1000;
  const codes = Object.freeze({
    0: "clear", 1: "clear", 2: "cloudy", 3: "cloudy", 45: "fog", 48: "fog",
    51: "rain", 53: "rain", 55: "rain", 56: "rain", 57: "rain", 61: "rain",
    63: "rain", 65: "rain", 66: "rain", 67: "rain", 71: "snow", 73: "snow",
    75: "snow", 77: "snow", 80: "rain", 81: "rain", 82: "rain", 85: "snow",
    86: "snow", 95: "rain", 96: "rain", 99: "rain",
  });
  const finite = (n, min, max) => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const rounded = (n) => Math.round(n * 1000) / 1000;
  const qualifiedResults = new WeakSet();
  function result(fields) {
    const r = Object.freeze(fields);
    qualifiedResults.add(r);
    return r;
  }
  const fallback = (reason) =>
    result({ version: 1, source: "fallback", confidence: "none", weather: "unknown", observedAtMs: null, freshnessMs: null, reason, observation: null });
  function providerObservationMs(local, offset) {
    if (
      typeof local !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(local) ||
      local.startsWith("0000") ||
      !Number.isInteger(offset) ||
      Math.abs(offset) > 14 * 3600 ||
      offset % 60 !== 0
    ) {
      return null;
    }
    const canonical = local.length === 16 ? local + ":00" : local;
    const nominal = Date.parse(canonical + "Z");
    if (!Number.isFinite(nominal) || new Date(nominal).toISOString().slice(0, 19) !== canonical) return null;
    const res = nominal - offset * 1000;
    return Number.isSafeInteger(res) && res >= 0 ? res : null;
  }
  function qualifyWeather(cache, place, now = Date.now()) {
    if (!finite(now, 0, 8.64e15)) return fallback("clock-unavailable");
    if (!place || !finite(place.lat, -90, 90) || !finite(place.lon, -180, 180)) return fallback("location-unavailable");
    if (!cache || typeof cache !== "object" || Array.isArray(cache)) return fallback("cache-unavailable");
    if (
      cache.isForecast === true ||
      [cache.kind, cache.observationType].some((v) => typeof v === "string" && v.trim().toLowerCase() === "forecast")
    ) {
      return fallback("forecast-rejected");
    }
    if (cache.lat !== place.lat || cache.lon !== place.lon) return fallback("location-mismatch");
    const n = cache.now;
    if (!n || typeof n !== "object" || !Number.isInteger(n.code) || !Object.hasOwn(codes, n.code)) {
      return fallback("condition-unqualified");
    }
    if (!finite(cache.at, 0, now)) return fallback("retrieval-time-unqualified");
    const observedAtMs = providerObservationMs(cache.sampleTime, cache.utcOffsetSeconds);
    if (observedAtMs === null || observedAtMs > now || observedAtMs > cache.at) return fallback("sample-time-unqualified");
    const age = now - observedAtMs;
    const ttl = finite(cache.validForMs, 1, FRESH_MS) ? cache.validForMs : FRESH_MS;
    const stale = cache.stale === true || age > ttl || now - cache.at > ttl;
    const weather = codes[n.code];
    const observation = { weather, observedAtMs, validForMs: ttl, stale };
    if (finite(n.cloud, 0, 100)) observation.cloudCover = rounded(n.cloud / 100);
    if (finite(n.wind, 0, 300)) observation.windSpeedKph = rounded(clamp(n.wind * 1.609344, 0, 160));
    Object.freeze(observation);
    return result({
      version: 1,
      source: stale ? "stale" : "actual",
      confidence: stale ? "limited" : "provider-sample",
      weather,
      observedAtMs,
      freshnessMs: age,
      reason: stale ? "observation-not-current" : "provider-timestamp-qualified",
      observation,
    });
  }
  function readQualifiedWeather(storage, place, now = Date.now()) {
    try {
      return qualifyWeather(JSON.parse(storage.getItem(AETHER_CACHE_KEY) || "null"), place, now);
    } catch {
      return fallback("cache-unreadable");
    }
  }
  function applyWeather(controller, qualified) {
    if (!controller || typeof controller.setWeatherObservation !== "function") return { ok: false, reason: "director-unavailable" };
    try {
      return { ok: true, snapshot: controller.setWeatherObservation(qualifiedResults.has(qualified) ? qualified.observation : null) };
    } catch {
      return { ok: false, reason: "director-rejected" };
    }
  }
  return { readQualifiedWeather, applyWeather, qualifyWeather, providerObservationMs };
}

// ============================================================================
// Increment 1 (PRIORITY ZERO): Canonical-Only Aether Bridge & Differential Fixtures (68dd0be4)
// ============================================================================

function materializeCache(cache, nowMs) {
  const { atOffsetMs, ...rest } = cache;
  return { ...rest, at: Number.isFinite(atOffsetMs) ? nowMs + atOffsetMs : rest.at };
}

test("PRIORITY ZERO: canonical adapter absent -> zero parallel qualification, explicit artistic fallback, 0 reads/writes of prom.deck.wx", async (t) => {
  const now = Date.parse(DIFFERENTIAL_FIXTURES.nowIso);
  const freshCache = materializeCache(DIFFERENTIAL_FIXTURES.cases[0].cache, now);
  const storage = makeMemoryStorage({
    [AETHER_CACHE_KEY]: JSON.stringify(freshCache),
    [DECK_PROFILE_KEY]: JSON.stringify({ data: { place: DIFFERENTIAL_FIXTURES.defaultPlace } }),
  });

  // Verify readDevicePlace reads kit/kit.js:134 `{ data: { place } }` shape and strips private label
  const place = readDevicePlace(storage);
  assert.deepEqual(place, { lat: 12, lon: 34 });
  assert.equal("label" in place, false);

  const director = createWorldDirector({ now: () => now, initialZone: "UTC", storage: null });
  t.after(() => director.dispose());

  // With canonical adapter unavailable (`adapterLoader: () => null`), Carbon NEVER independently qualifies prom.deck.wx as actual!
  const beforeReads = storage.getReadCount();
  const res = await applyCanonicalAetherWeather(director.controller, {
    storage,
    now,
    adapterLoader: () => null,
    activateArtisticFallback: true,
    artisticFallbackVariant: "dusk",
  });
  assert.equal(res.source, "artistic");
  assert.equal(res.adapterAvailable, false);
  assert.equal(res.reason, CANONICAL_UNAVAILABLE_REASON);
  assert.equal(res.observation, null);
  assert.equal(storage.getReadCount(), beforeReads, "must not read prom.deck.wx when canonical adapter is absent");
  assert.equal(storage.getWriteCount(), 0);

  const snap = director.reader.snapshot();
  assert.equal(snap.source, "artistic");
  assert.notEqual(snap.source, "actual");
  assert.equal(snap.previewReason, CANONICAL_UNAVAILABLE_REASON);
  assert.equal(JSON.stringify(snap).includes("SYNTHETIC PRIVATE"), false);
});

test("PRIORITY ZERO: all 16 shared differential fixtures pass identically through canonical PR #107 (68dd0be4) -> WorldDirector with zero PII leakage", async (t) => {
  const oracle = createCanonical68dd0be4Oracle();
  const now = Date.parse(DIFFERENTIAL_FIXTURES.nowIso);
  const defaultPlace = DIFFERENTIAL_FIXTURES.defaultPlace;
  assert.equal(DIFFERENTIAL_FIXTURES.cases.length, 16);

  for (const fx of DIFFERENTIAL_FIXTURES.cases) {
    const rawWx = JSON.stringify(materializeCache(fx.cache, now));
    const storage = makeMemoryStorage({
      [AETHER_CACHE_KEY]: rawWx,
      [DECK_PROFILE_KEY]: JSON.stringify({ data: { place: defaultPlace } }),
    });
    const director = createWorldDirector({ now: () => now, initialZone: "UTC", storage: null });
    try {
      const q = await applyCanonicalAetherWeather(director.controller, {
        storage,
        now,
        adapterLoader: () => oracle,
      });
      assert.equal(q.source, fx.expect.source, `${fx.id}: source mismatch`);
      if (fx.expect.reason) assert.equal(q.reason, fx.expect.reason, `${fx.id}: reason mismatch`);
      if (fx.expect.observationNull) {
        assert.equal(q.observation, null, `${fx.id}: expected null observation`);
      } else {
        assert.ok(q.observation, `${fx.id}: expected non-null observation`);
        assert.equal(q.observation.weather, fx.expect.weather, `${fx.id}: weather mismatch`);
        assert.equal(q.observation.stale, fx.expect.stale, `${fx.id}: stale mismatch`);
        if (fx.expect.observedAtIso != null) assert.equal(q.observation.observedAtMs, Date.parse(fx.expect.observedAtIso));
        if (fx.expect.cloudCover != null) assert.equal(q.observation.cloudCover, fx.expect.cloudCover);
        if (fx.expect.windSpeedKph != null) assert.equal(q.observation.windSpeedKph, fx.expect.windSpeedKph);
      }

      const snap = director.reader.snapshot();
      assert.equal(snap.source, fx.expect.source, `${fx.id}: WorldSnapshotV1 source mismatch`);
      if (!fx.expect.observationNull) {
        assert.equal(snap.weather, fx.expect.weather, `${fx.id}: WorldSnapshotV1 weather mismatch`);
      }

      // Zero identifying location or private alert text in WorldSnapshotV1
      const serialized = JSON.stringify(snap);
      for (const token of DIFFERENTIAL_FIXTURES.forbiddenLeakTokens) {
        assert.equal(serialized.includes(token), false, `${fx.id}: forbidden token '${token}' leaked into WorldSnapshotV1`);
      }
      assert.equal(storage.getWriteCount(), 0, `${fx.id}: zero storage writes allowed`);
      assert.equal(storage.getItem(AETHER_CACHE_KEY), rawWx, `${fx.id}: cache bytes unchanged`);
    } finally {
      director.dispose();
    }
  }
});

test("PRIORITY ZERO: reversible artistic override (actual clear -> artistic snow -> actual clear) and bridge lifecycle", async (t) => {
  const oracle = createCanonical68dd0be4Oracle();
  const now = Date.parse(DIFFERENTIAL_FIXTURES.nowIso);
  const rawWx = JSON.stringify(materializeCache(DIFFERENTIAL_FIXTURES.cases[0].cache, now));
  const storage = makeMemoryStorage({
    [AETHER_CACHE_KEY]: rawWx,
    [DECK_PROFILE_KEY]: JSON.stringify({ data: { place: DIFFERENTIAL_FIXTURES.defaultPlace } }),
  });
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

  const director = createWorldDirector({ now: () => now, initialZone: "UTC", storage: null });
  const bridge = connectAetherWeatherBridge({
    controller: director.controller,
    storage,
    target: fakeWin,
    doc: null,
    adapterLoader: () => oracle,
  });
  t.after(() => {
    bridge.dispose();
    director.dispose();
  });

  await bridge.ready;
  await bridge.refresh(now, { clearPreviewOnLive: true });
  assert.equal(bridge.usingCanonicalAdapter(), true);
  assert.equal(director.reader.snapshot().source, "actual");
  assert.equal(director.reader.snapshot().weather, "clear");
  assert.equal(listeners.get("storage"), 1);

  // Temporary reversible artistic override -> snow
  director.controller.setPreview({ variant: "snow", reason: "user-preview" });
  assert.equal(director.reader.snapshot().source, "artistic");
  assert.equal(director.reader.snapshot().variant, "snow");

  // Clear preview -> restores qualified actual clear with 0 storage writes
  director.controller.clearPreview();
  assert.equal(director.reader.snapshot().source, "actual");
  assert.equal(director.reader.snapshot().weather, "clear");
  assert.equal(storage.getWriteCount(), 0);
  assert.equal(storage.getItem(AETHER_CACHE_KEY), rawWx);

  // Forged object rejected by canonical WeakSet guard
  assert.equal(oracle.applyWeather(director.controller, { observation: { weather: "snow", observedAtMs: now - 1000, stale: false } }).ok, true);
  assert.equal(director.reader.snapshot().source, "fallback");

  // Artistic fallback helper shape
  const artFb = createArtisticFallbackResult();
  assert.equal(artFb.source, "artistic");
  assert.equal(artFb.adapterAvailable, false);

  bridge.dispose();
  assert.equal(listeners.get("storage"), 0);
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
  assert.equal(typeof hearthAtmo.tint === "string" && hearthAtmo.tint.startsWith("rgba("), true, "Grok tint must be CSS rgba string");
  assert.equal(Array.isArray(hearthAtmo.tintRgb) && hearthAtmo.tintRgb.length === 3, true);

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


// ============================================================================
// Increment 3: Distinct District Environmental Personalities & Shared Interaction Engine
// ============================================================================

import {
  DISTRICT_PERSONALITIES,
  getDistrictPersonality,
  evaluatePersonalityModulation,
} from "../../city-atlas/atmosphere/personalities.mjs";
import {
  INTERACTION_KINDS,
  INTERACTION_PREFS_KEY,
  discoverSceneInteractables,
  createEnvironmentalInteractionEngine,
} from "../../city-atlas/atmosphere/interactions.mjs";
import { getSceneProfile } from "../../city-atlas/atmosphere/catalog.mjs";

test("District Personalities: City + all 9 districts resolve distinct physical compositions (Sanctum != Foundry, Hearth != Harbor)", () => {
  const districts = [
    "city",
    "sanctum",
    "foundry-quarter",
    "hearth-district",
    "harbor",
    "acropolis",
    "civic-forum",
    "agora",
    "old-town",
    "theatre",
  ];
  const signatures = new Set();
  for (const id of districts) {
    const p = getDistrictPersonality(getSceneProfile(id));
    assert.ok(DISTRICT_PERSONALITIES[p.id], `missing personality for ${id}`);
    signatures.add(`${p.shadowStyle}|${p.fogAltitude}|${p.waterWaveStyle}|${p.moteStyle}|${p.bellowsHz}`);
  }
  assert.equal(signatures.size, districts.length, "all 10 world/district personalities must have distinct physical signatures");

  // Sanctum vs Foundry physical contrast
  const sanctum = getDistrictPersonality(getSceneProfile("observatory"));
  const foundry = getDistrictPersonality(getSceneProfile("foundry"));
  assert.notEqual(sanctum.fogAltitude, foundry.fogAltitude);
  assert.notEqual(sanctum.waterWaveStyle, foundry.waterWaveStyle);
  assert.ok(sanctum.starClarityBoost > foundry.starClarityBoost);
  assert.equal(sanctum.bellowsHz, 0);
  assert.ok(foundry.bellowsHz > 0);

  // Hearth vs Harbor physical contrast
  const hearth = getDistrictPersonality(getSceneProfile("hearth"));
  const harbor = getDistrictPersonality(getSceneProfile("harbor"));
  assert.notEqual(hearth.shadowStyle, harbor.shadowStyle);
  assert.notEqual(hearth.waterWaveStyle, harbor.waterWaveStyle);
  assert.ok(harbor.waterFreq > hearth.waterFreq);
  assert.ok(harbor.fogDriftScale > hearth.fogDriftScale);

  // Protected neutral threshold has zero animated modulation
  const titan = getDistrictPersonality(getSceneProfile("titan"));
  assert.equal(titan.id, "neutral-threshold");
  assert.equal(titan.shadowStrength, 0);

  const fMod = evaluatePersonalityModulation(foundry, { solarAzimuthDeg: 245 }, 2.2, true);
  assert.ok(fMod.bellowsPulse > 0);
  const aMod = evaluatePersonalityModulation(getDistrictPersonality(getSceneProfile("kairos")), { solarAzimuthDeg: 110 }, 0, false);
  assert.equal(aMod.shadowStyle, "sundial-gnomon");
  assert.ok(aMod.shadowAngleRad < 0, "morning east sun casts west-leaning gnomon shadow");
});

test("Shared Environmental Interaction Engine: all 6 kinds, shelter acoustic muffle, save/restore, reduced motion, protected rejection, dispose", (t) => {
  assert.deepEqual([...INTERACTION_KINDS], ["lantern", "fireplace", "window", "water", "shelter", "beacon"]);

  const director = createWorldDirector({ initialPreview: { variant: "rain" }, storage: null });
  const focus = createAudioFocusCoordinator({ useBroadcastChannel: false });
  const ambience = createAmbienceEngine({ focus });
  const storage = makeMemoryStorage();
  const fakeWin = {};

  const engine = createEnvironmentalInteractionEngine({
    world: director.createSceneReader(),
    ambience,
    preferencesController: director.controller,
    storage,
  });
  const installed = installPrometheusRuntime({
    reader: director.createSceneReader(),
    audioFocus: focus,
    ambience,
    interactions: engine,
    target: fakeWin,
  });
  t.after(() => {
    installed.uninstall();
    engine.dispose();
    ambience.dispose();
    focus.dispose();
    director.dispose();
  });

  // Exposed on window.PrometheusRuntime.interactions
  assert.equal(fakeWin.PrometheusRuntime.interactions.engine, engine);
  assert.equal(typeof fakeWin.PrometheusRuntime.interactions.discover, "function");

  // Hearth discovers fireplace, lantern, window, shelter (plus water on Harbor, beacon on Observatory)
  const hearthItems = discoverSceneInteractables("hearth");
  const hearthKinds = new Set(hearthItems.map((it) => it.kind));
  assert.ok(hearthKinds.has("lantern") && hearthKinds.has("window") && hearthKinds.has("shelter"));
  assert.ok(discoverSceneInteractables("harbor").some((it) => it.kind === "water"));
  assert.ok(discoverSceneInteractables("observatory").some((it) => it.kind === "beacon"));

  // Protected thresholds expose 0 interactables and reject all triggers + saves
  for (const priv of ["titan", "midas", "continuity"]) {
    assert.equal(discoverSceneInteractables(priv).length, 0);
    assert.equal(engine.trigger(priv, "lantern").ok, false);
    assert.equal(engine.saveScenePreference(priv).ok, false);
  }
  assert.equal(storage.getWriteCount(), 0);

  // Exercise fireplace, lantern, window, water, shelter, beacon
  let subCalls = 0;
  const unsub = engine.subscribe(() => subCalls++);

  const fp = engine.trigger("hearth", "fireplace");
  assert.equal(fp.ok, true);
  assert.equal(fp.animated, true);
  assert.ok(fp.state.fireplaceBoost > 0);

  const lt = engine.trigger("hearth", "lantern");
  assert.equal(lt.state.lanternLevel, "bright");
  assert.equal(lt.state.lanternGain, 1.28);

  const wn = engine.trigger("hearth", "window");
  assert.equal(wn.state.windowLevel, "radiant");
  assert.equal(wn.state.windowGain, 1.22);

  const wt = engine.trigger("harbor", "water");
  assert.equal(wt.ok, true);
  assert.equal(wt.animated, true);

  const sh = engine.trigger("hearth", "shelter");
  assert.equal(sh.ok, true);
  assert.equal(sh.state.sheltered, true);
  assert.equal(ambience.isSheltered(), true);
  assert.equal(ambience.getEffectiveCutoffHz(), 1750);

  const bc = engine.trigger("observatory", "beacon");
  assert.equal(bc.ok, true);
  assert.equal(bc.state.beaconAligned, true);

  // Explicit Save Preference -> persists ONLY non-identifying public fields
  const saved = engine.saveScenePreference("hearth");
  assert.equal(saved.ok, true);
  assert.equal(saved.persisted, true);
  const rawSaved = storage.getItem(INTERACTION_PREFS_KEY);
  assert.ok(rawSaved);
  const parsed = JSON.parse(rawSaved);
  assert.deepEqual(Object.keys(parsed.hearth).sort(), ["lanternLevel", "sheltered", "windowLevel"]);
  assert.equal(parsed.hearth.lanternLevel, "bright");
  assert.equal(parsed.hearth.sheltered, true);

  // Reduced-motion alternative: 0 animated particles, instant calm static shift + accessible announcement
  director.controller.setAccessibility({ reducedMotion: true });
  const rmFire = engine.trigger("hearth", "fireplace");
  assert.equal(rmFire.ok, true);
  assert.equal(rmFire.animated, false);
  assert.equal(rmFire.state.impulses.length, 0);
  assert.ok(rmFire.announcement.toLowerCase().includes("reduced-motion"));
  director.controller.setAccessibility({ reducedMotion: false });

  // Restore defaults clears saved preference and resets shelter muffle
  const restored = engine.restoreDefaults("hearth");
  assert.equal(restored.lanternLevel, "warm");
  assert.equal(restored.windowLevel, "cozy");
  assert.equal(restored.sheltered, false);
  assert.equal(ambience.isSheltered(), false);
  assert.equal(storage.getItem(INTERACTION_PREFS_KEY), null);
  assert.ok(subCalls >= 6);

  unsub();
  engine.dispose();
  assert.equal(engine.isDisposed(), true);
  assert.equal(engine.trigger("hearth", "lantern").ok, false);
});


// ============================================================================
// Increment 2 (Wave 4): Cross-Tab Sync, Smooth Transitions, Abort Lease & Mythos R13 Parity
// ============================================================================

import { WORLD_SYNC_CHANNEL } from "../../kit/world-director.mjs";
import { blendResolvedGrades } from "../../city-atlas/atmosphere/compositor.mjs";
import { acquireTransitionAudioLease } from "../../kit/world-transition-bridge.mjs";
import { resolveSceneGrade } from "../../city-atlas/atmosphere/grades.mjs";

test("Cross-tab WorldDirector synchronization propagates mode/preview across tabs while isolating Mythos fictional cues", async (t) => {
  assert.equal(WORLD_SYNC_CHANNEL, "prometheus.world.sync.v1");
  const tabA = createWorldDirector({ storage: null, emitIntervalMs: 0, useBroadcastChannel: true });
  const tabB = createWorldDirector({ storage: null, emitIntervalMs: 0, useBroadcastChannel: true });
  t.after(() => {
    tabA.dispose();
    tabB.dispose();
  });

  // Switch Tab A to Work mode -> Tab B receives sync over BroadcastChannel
  const revA = tabA.controller.getPreferences().rev;
  tabA.controller.setPreferences({ mode: "work", intensity: 0.3 }, revA);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(tabB.reader.snapshot().mode, "work");
  assert.ok(tabB.reader.snapshot().intensity <= 0.35);

  // Switch Tab A to artistic rain preview -> Tab B mirrors preview
  tabA.controller.setPreview({ variant: "rain", reason: "user-preview" });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(tabB.reader.snapshot().variant, "rain");

  // Smooth weather grade transition helper blends continuously between clear day & rain
  const gDay = resolveSceneGrade("hearth", "day", "day", "neutral");
  const gRain = resolveSceneGrade("hearth", "rain", "dusk", "neutral");
  const gMid = blendResolvedGrades(gDay, gRain, 0.5);
  assert.ok(gMid.warmth > gDay.warmth && gMid.warmth < gRain.warmth);
  assert.ok(gMid.wetSheen > gDay.wetSheen && gMid.wetSheen < gRain.wetSheen);

  // Skipped/interrupted Grok transition releases cinematic audio lease immediately on AbortSignal
  const focus = createAudioFocusCoordinator({ useBroadcastChannel: false });
  t.after(() => focus.dispose());
  const ambLease = focus.acquire({ ownerId: "amb", focusClass: "ambience" });
  const ac = new AbortController();
  const txLease = acquireTransitionAudioLease(focus, { ownerId: "grok-tx", durationMs: 4000, signal: ac.signal });
  assert.equal(txLease.isReleased(), false);
  assert.equal(ambLease.getDirective().status, "ducked");
  ac.abort();
  assert.equal(txLease.isReleased(), true);
  assert.equal(ambLease.getDirective().status, "active");
  ambLease.release();

  // Duet Mythos R13 (722d275f): all 10 canonical backdrop.scene palettes + light.mood.tone + honesty report
  for (const pal of ["night-sea", "dusk", "dawn", "storm", "forest", "cavern", "desert", "frost", "void", "gold-hall"]) {
    const r = translateMythosTurnCues(
      [
        { cap: "backdrop.scene", args: { palette: pal, glow: 0.7 } },
        { cap: "light.mood", args: { tone: "ember" } },
      ],
      tabA.reader.snapshot()
    );
    assert.equal(r.ok, true, `palette ${pal} must succeed`);
    assert.equal(r.lightMood, "ember");
    assert.equal(r.honesty.pretendedUnsupported, false);
  }
  const unsupportedTurn = translateMythosTurnCues(
    [
      { cap: "backdrop.scene", args: { palette: "cavern", glow: 0.6 } },
      { cap: "weather", args: { kind: "meteor-swarm", strength: 0.9 } },
      { cap: "hologram.dragon", args: { size: 5 } },
    ],
    tabA.reader.snapshot()
  );
  assert.equal(unsupportedTurn.ok, true);
  assert.equal(unsupportedTurn.honesty.pretendedUnsupported, false);
  assert.equal(unsupportedTurn.honesty.fallbackUsed, true);
  assert.ok(unsupportedTurn.honesty.droppedCapabilities.includes("hologram.dragon"));
  assert.ok(unsupportedTurn.honesty.droppedCapabilities.includes("weather:meteor-swarm"));
});

import {
  getOrBootLivingWorld,
  computePillarAtmosphere,
  resetLivingWorldSingleton,
} from "../../kit/living-world.mjs";
import { resolveShellInitialMode } from "../../city-atlas/atmosphere/shell-boot.mjs";

test("Production Living World singleton (kit/living-world.mjs) boots cleanly, protects private boundaries, exposes Mythos PK_ATMOSPHERE & round-trips continuity", (t) => {
  t.after(() => {
    resetLivingWorldSingleton();
    delete globalThis.PrometheusRuntime;
    delete globalThis.PK_ATMOSPHERE;
  });

  // 1. Protected boundaries strictly return skipped with ZERO globals or storage mutations
  for (const priv of ["continuity", "money", "midas", "titan"]) {
    const store = makeMemoryStorage();
    const res = getOrBootLivingWorld({ pillarId: priv, storage: store, mountUi: false });
    assert.equal(res.skipped, true, `${priv} must be strictly skipped`);
    assert.equal(res.reason, "protected-boundary");
    assert.equal(globalThis.PrometheusRuntime, undefined, `${priv} must not install PrometheusRuntime`);
    assert.equal(globalThis.PK_ATMOSPHERE, undefined, `${priv} must not install PK_ATMOSPHERE`);
    assert.equal(store.getWriteCount(), 0, `${priv} must write zero storage keys`);
    assert.equal(store.getReadCount(), 0, `${priv} must read zero storage keys`);
  }

  // 2. Boot on Hearth with session continuity from City Shell (rain)
  const store = makeMemoryStorage();
  const sess = makeMemoryStorage();
  recordJourneyHop(
    { from: "city", to: "hearth", stage: "application", direction: "forward", snapshot: { variant: "rain", phase: "dusk", season: "autumn", intensity: 0.78 } },
    sess
  );
  const hearthLw = getOrBootLivingWorld({ pillarId: "hearth", storage: store, sessionStore: sess, mountUi: false });
  assert.equal(hearthLw.skipped, false);
  assert.equal(hearthLw.sceneId, "hearth");
  assert.equal(hearthLw.reader.snapshot().variant, "rain", "Hearth must inherit recent journey continuity variant");
  assert.ok(globalThis.PrometheusRuntime, "Grok PrometheusRuntime must be live");
  assert.ok(typeof globalThis.PK_ATMOSPHERE?.setScene === "function", "Duet Mythos setScene must be live");
  assert.ok(typeof globalThis.PK_ATMOSPHERE?.setAmbience === "function", "Duet Mythos setAmbience must be live");

  // 3. computePillarAtmosphere responds to interactions (Stoke Hearth Fire boosts lightGain) and scene-free
  const baseAtmo = computePillarAtmosphere(hearthLw.reader.snapshot(), hearthLw.profile, hearthLw.interactions.getSceneState("hearth"));
  hearthLw.interactions.trigger("hearth", "fireplace");
  const stokedAtmo = computePillarAtmosphere(hearthLw.reader.snapshot(), hearthLw.profile, hearthLw.interactions.getSceneState("hearth"));
  assert.ok(stokedAtmo.lightGain > baseAtmo.lightGain, "Stoking Hearth fireplace must increase PKWorld lightGain");
  const offAtmo = computePillarAtmosphere({ ...hearthLw.reader.snapshot(), mode: "scene-free" }, hearthLw.profile, null);
  assert.equal(offAtmo.motionScale, 0);
  assert.equal(offAtmo.washOpacity, 0);

  // 4. City Shell shell-boot resolves continuity, explicit presets, and off switch cleanly
  assert.deepEqual(resolveShellInitialMode("?hearth-light=off", sess), { enabled: false, initial: null });
  assert.deepEqual(resolveShellInitialMode("?hearth-light=night", sess), { enabled: true, initial: "night" });
  assert.deepEqual(resolveShellInitialMode("", sess), { enabled: true, initial: "rain" });
  clearJourneyContinuity(sess);
  assert.deepEqual(resolveShellInitialMode("", sess), { enabled: true, initial: "live" });

  // 5. Dispose cleans globals cleanly
  hearthLw.dispose();
  assert.equal(hearthLw.isDisposed(), true);
  assert.equal(globalThis.PrometheusRuntime, undefined);
  assert.equal(globalThis.PK_ATMOSPHERE, undefined);
});

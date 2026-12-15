import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WORLD_VARIANTS,
  PREFERENCES_STORAGE_KEY,
  PREFERENCES_BACKUP_KEY,
  computeDeterministicSeed,
  resolveCivilClock,
  resolveSeason,
  adaptWeatherObservation,
  resolvePrecedence,
  createWorldDirector,
} from "../../kit/world-director.mjs";
import {
  SIGNAL_SCHEMA_ID,
  HOME_PULSE_PERIOD_MS,
  HOME_PULSE_MAX_DELTA,
  deriveHomeSignal,
  validateHomeSignal,
  sanitizeHomeSignal,
  evaluateHomePulse,
} from "../../kit/city-signals.mjs";

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

test("V4.1 §4.1 WorldReader capability enforcement: frozen facade with only snapshot and subscribe", () => {
  const store = makeMemoryStorage();
  const dir = createWorldDirector({ storage: store, now: () => Date.UTC(2026, 11, 14, 18, 30, 0), initialZone: "UTC", emitIntervalMs: 0 });
  const world = dir.createSceneReader(["window", "air", "precipitation"]);

  assert.deepEqual(Object.keys(world).sort(), ["snapshot", "subscribe"]);
  assert.equal(typeof world.setPreferences, "undefined");
  assert.equal(typeof world.controller, "undefined");
  assert.ok(Object.isFrozen(world));

  const snap1 = world.snapshot();
  assert.equal(snap1.version, 1);
  assert.equal(snap1.revision, 0);
  assert.ok(Object.isFrozen(snap1));
  assert.ok(Object.isFrozen(snap1.effectIds));
  assert.ok(Object.isFrozen(snap1.atmosphere));
  assert.throws(() => snap1.effectIds.push("arbitrary"));
  assert.throws(() => {
    snap1.atmosphere.cloudCover = 0.99;
  });

  const seen = [];
  const unsub = world.subscribe((s) => seen.push(s.revision));
  assert.deepEqual(seen, [0]);

  // Shell-only validated preference change emits exactly one semantic revision
  const res = dir.controller.setPreferences({ intensity: 0.65 }, 0);
  assert.equal(res.ok, true);
  assert.equal(res.persisted, true);
  assert.deepEqual(seen, [0, 1]);
  assert.equal(world.snapshot().intensity, 0.65);

  // Listener error isolation & idempotent unsubscribe
  const badUnsub = world.subscribe(() => {
    throw new Error("consumer bug");
  });
  dir.controller.setPreferences({ intensity: 0.5 }, 1);
  assert.deepEqual(seen, [0, 1, 2]);
  badUnsub();
  unsub();
  unsub(); // idempotent
  dir.controller.setPreferences({ intensity: 0.4 }, 2);
  assert.deepEqual(seen, [0, 1, 2]);
  dir.dispose();
});

test("V4.1 §4.1 coalesces rapid semantic notifications to <= 4/s", async () => {
  let fakeNow = Date.UTC(2026, 11, 14, 12, 0, 0);
  const dir = createWorldDirector({
    storage: makeMemoryStorage(),
    now: () => fakeNow,
    emitIntervalMs: 60,
  });
  const revs = [];
  dir.reader.subscribe((s) => revs.push(s.revision));
  assert.equal(revs.length, 1);

  // Burst 10 rapid changes within 5ms
  for (let i = 0; i < 10; i++) {
    fakeNow += 1;
    dir.controller.setPreferences({ intensity: +(0.2 + i * 0.05).toFixed(2) }, i);
  }
  assert.ok(revs.length <= 2, "burst should coalesce immediate emissions");
  await new Promise((r) => setTimeout(r, 90));
  assert.equal(revs[revs.length - 1], dir.reader.snapshot().revision);
  assert.ok(revs.length <= 3, "coalesced total should stay bounded");
  dir.dispose();
});

test("V4.1 §4.2 civil clock phase boundaries & 02-AETHER-02 America/Los_Angeles DST/midnight split", () => {
  const before = resolveCivilClock(Date.parse("2026-01-01T07:59:00Z"), "America/Los_Angeles");
  const after = resolveCivilClock(Date.parse("2026-01-01T08:01:00Z"), "America/Los_Angeles");
  assert.equal(before.seedDay, "2025-12-31");
  assert.equal(before.hour, 23);
  assert.equal(before.phase, "night");
  assert.equal(after.seedDay, "2026-01-01");
  assert.equal(after.hour, 0);
  assert.equal(after.phase, "night");

  assert.equal(resolveCivilClock(Date.parse("2026-06-15T05:30:00Z"), "UTC").phase, "dawn");
  assert.equal(resolveCivilClock(Date.parse("2026-06-15T12:00:00Z"), "UTC").phase, "day");
  assert.equal(resolveCivilClock(Date.parse("2026-06-15T18:15:00Z"), "UTC").phase, "dusk");
  assert.equal(resolveCivilClock(Date.parse("2026-06-15T21:00:00Z"), "UTC").phase, "night");
  assert.equal(resolveCivilClock(Date.parse("2026-06-15T12:00:00Z"), "Not/A_Zone").zone, "UTC");
  assert.equal(resolveSeason("2026-12-14"), "winter");
  assert.equal(resolveSeason("2026-12-14", { hemisphere: "south" }), "summer");
});

test("V4.1 §4.1 weather provenance: accepts only pre-qualified observations, rejects raw prom.deck.wx caches & enforces <=60 min freshness", () => {
  const now = Date.UTC(2026, 11, 14, 17, 0, 0);
  // Raw prom.deck.wx cache passed directly (bypassing PR #107 canonical adapter) MUST degrade to fallback, never actual
  const rawLegacyWx = {
    at: now - 15 * 60 * 1000,
    lat: 34.4,
    lon: -118.5,
    now: { code: 63, cloud: 92, rain: 0.18, wind: 14, gust: 22 },
  };
  const rejectedLegacy = adaptWeatherObservation(rawLegacyWx, now);
  assert.equal(rejectedLegacy.source, "fallback");
  assert.equal(rejectedLegacy.observedAtMs, null);

  // Pre-qualified minimal observation (matching PR #107 pillars/aether/world-adapter.mjs output)
  const freshObs = {
    weather: "rain",
    observedAtMs: now - 15 * 60 * 1000,
    validForMs: 60 * 60 * 1000,
    stale: false,
    cloudCover: 0.92,
    windSpeedKph: 22.531,
    lat: 34.4, // even if an unexpected extra key exists, it must never escape
    lon: -118.5,
  };
  const adaptedFresh = adaptWeatherObservation(freshObs, now);
  assert.equal(adaptedFresh.source, "actual");
  assert.equal(adaptedFresh.weather, "rain");
  assert.equal(adaptedFresh.observedAtMs, freshObs.observedAtMs);
  assert.equal("lat" in adaptedFresh, false, "coordinates must be stripped");

  const staleObs = { ...freshObs, observedAtMs: now - 120 * 60 * 1000, stale: true };
  const adaptedStale = adaptWeatherObservation(staleObs, now);
  assert.equal(adaptedStale.source, "stale");
  assert.equal(adaptedStale.stale, true);
  assert.equal(adaptedStale.observedAtMs, staleObs.observedAtMs);

  const missing = adaptWeatherObservation(null, now);
  assert.equal(missing.source, "fallback");
  assert.equal(missing.observedAtMs, null);
});

test("V4.1 §4.2 normative 5-rank mode precedence & pairwise conflict matrix", () => {
  const baseProfile = {
    id: "hearth",
    allowedEffects: ["window", "air", "precipitation", "water", "foliage", "pulse"],
    defaultAmbience: "quiet",
    maxIntensity: 0.84,
    privacy: "decor-public",
  };

  // Rank 1: reduced motion overrides custom/immersive
  const rm = resolvePrecedence({
    accessibility: { reducedMotion: true, muted: false },
    userMode: "explore",
    pillarOverride: { ambience: "custom", intensity: 0.84, effectIds: ["window", "foliage", "pulse"] },
    globalPrefs: { tier: "high", ambience: "immersive" },
    sceneProfile: baseProfile,
  });
  assert.equal(rm.motionAllowed, false);
  assert.equal(rm.tier, "still");
  assert.equal(rm.effectIds.includes("foliage"), false);
  assert.equal(rm.effectIds.includes("pulse"), false);
  assert.equal(rm.effectIds.includes("window"), true);

  // Rank 1: private threshold forces neutral scene-free regardless of actual/immersive
  const priv = resolvePrecedence({
    accessibility: { muted: false },
    userMode: "explore",
    pillarOverride: "immersive",
    globalPrefs: { tier: "high", intensity: 0.84 },
    sceneProfile: { ...baseProfile, id: "midas", privacy: "neutral-private-threshold" },
  });
  assert.equal(priv.mode, "scene-free");
  assert.equal(priv.ambience, "off");
  assert.equal(priv.intensity, 0);
  assert.equal(priv.muted, true);
  assert.deepEqual(priv.effectIds, []);

  // Rank 2: Work mode caps per-pillar immersive at quiet + intensity <= 0.35 + motion false
  const work = resolvePrecedence({
    accessibility: { reducedMotion: false, muted: false },
    userMode: "work",
    pillarOverride: "immersive",
    globalPrefs: { intensity: 0.84, tier: "high" },
    sceneProfile: baseProfile,
  });
  assert.equal(work.mode, "work");
  assert.equal(work.ambience, "quiet");
  assert.equal(work.intensity, 0.35);
  assert.equal(work.motionAllowed, false);
  assert.equal(work.muted, true);

  // Rank 1: saveData caps tier at low and drops particles/steam
  const sd = resolvePrecedence({
    accessibility: { saveData: true, muted: true },
    userMode: "explore",
    globalPrefs: { tier: "high", ambience: "immersive", intensity: 0.8, effectIds: ["window", "particles", "steam"] },
    sceneProfile: { ...baseProfile, allowedEffects: ["window", "particles", "steam"] },
  });
  assert.equal(sd.tier, "low");
  assert.deepEqual(sd.effectIds, ["window"]);

  // Governor caps tier at all ranks
  const gov = resolvePrecedence({
    accessibility: { muted: true },
    userMode: "explore",
    globalPrefs: { tier: "high", ambience: "immersive" },
    sceneProfile: baseProfile,
    governorTier: "low",
  });
  assert.equal(gov.tier, "low");
});

test("V4.1 §4.1 preview expiry (30 min), fictional time scoping, preference concurrency & quota fallback", () => {
  let fakeNow = Date.UTC(2026, 11, 14, 12, 0, 0);
  const store = makeMemoryStorage({
    [PREFERENCES_STORAGE_KEY]: JSON.stringify({
      schemaVersion: 1,
      rev: 2,
      mode: "explore",
      intensity: 0.7,
      customFutureField: "preserve-me",
    }),
  });
  const dir = createWorldDirector({ storage: store, now: () => fakeNow, initialZone: "UTC", emitIntervalMs: 0 });
  assert.equal(dir.controller.getPreferences().customFutureField, "preserve-me");

  // Stale expectedRev rejected
  const staleRes = dir.controller.setPreferences({ intensity: 0.5 }, 1);
  assert.equal(staleRes.ok, false);
  assert.equal(staleRes.error, "stale-revision");

  // Valid update preserves unknown field and writes backup
  const okRes = dir.controller.setPreferences({ intensity: 0.6 }, 2);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.revision, 3);
  assert.ok(store._map.has(PREFERENCES_BACKUP_KEY));
  assert.equal(JSON.parse(store._map.get(PREFERENCES_STORAGE_KEY)).customFutureField, "preserve-me");

  // Preview mode expires after 30 min idle
  dir.controller.setPreview({ variant: "snow" });
  assert.equal(dir.reader.snapshot().variant, "snow");
  assert.equal(dir.reader.snapshot().timeMode, "preview");
  fakeNow += 31 * 60 * 1000;
  dir.controller.tick();
  assert.equal(dir.reader.snapshot().timeMode, "real");
  assert.equal(dir.reader.snapshot().variant, "day");

  // QuotaExceededError falls back to session-only without throwing or corrupting stored bytes
  const beforeBytes = store._map.get(PREFERENCES_STORAGE_KEY);
  const quotaStore = {
    getItem: (k) => store.getItem(k),
    setItem: () => {
      const err = new Error("QuotaExceededError");
      err.name = "QuotaExceededError";
      throw err;
    },
  };
  const qDir = createWorldDirector({ storage: quotaStore, now: () => fakeNow, emitIntervalMs: 0 });
  const qRes = qDir.controller.setPreferences({ intensity: 0.45 }, 3);
  assert.equal(qRes.ok, true);
  assert.equal(qRes.persisted, false);
  assert.equal(qRes.storageStatus, "session-only");
  assert.equal(qDir.reader.snapshot().intensity, 0.45);
  assert.equal(store._map.get(PREFERENCES_STORAGE_KEY), beforeBytes);
  dir.dispose();
  qDir.dispose();
});

test("V4.1 §4.6 prometheus.city.signals.v1 zero-PII household invariance, strict validation & reduced motion", () => {
  assert.equal(SIGNAL_SCHEMA_ID, "prometheus.city.signals.v1");
  const snapDusk = Object.freeze({
    version: 1,
    phase: "dusk",
    variant: "dusk",
    mode: "explore",
    motionAllowed: true,
    tier: "high",
    ambience: "quiet",
    effectIds: ["window", "pulse"],
  });

  // Two synthetic households with completely different private schedules/occupancy must produce byte-identical signal
  const sigA = deriveHomeSignal({ ...snapDusk, household: { occupied: true, member: "CANARY_A", schedule: "07:00" } });
  const sigB = deriveHomeSignal({ ...snapDusk, household: { occupied: false, member: "CANARY_B", schedule: "22:30" } });
  assert.equal(JSON.stringify(sigA), JSON.stringify(sigB));
  assert.deepEqual(sigA, { schemaVersion: 1, pulse: "gentle", mood: "warm" });
  assert.equal(validateHomeSignal(sigA), true);

  // Unknown key rejected
  assert.equal(validateHomeSignal({ schemaVersion: 1, pulse: "gentle", mood: "warm", occupied: true }), false);
  assert.deepEqual(sanitizeHomeSignal({ schemaVersion: 1, pulse: "gentle", mood: "warm", extra: 1 }), {
    schemaVersion: 1,
    pulse: "none",
    mood: "neutral",
  });

  // Reduced motion, work mode, locked, or daylight must suppress pulse
  assert.equal(deriveHomeSignal({ ...snapDusk, motionAllowed: false }).pulse, "none");
  assert.equal(deriveHomeSignal({ ...snapDusk, mode: "work" }).pulse, "none");
  assert.deepEqual(deriveHomeSignal(snapDusk, { locked: true }), { schemaVersion: 1, pulse: "none", mood: "neutral" });
  assert.equal(deriveHomeSignal({ ...snapDusk, phase: "day", variant: "day" }).pulse, "none");

  // Deterministic pulse amplitude bounded <= HOME_PULSE_MAX_DELTA (<= 0.15)
  const samples = [0, 525, 1050, 2100, 3150, HOME_PULSE_PERIOD_MS].map((t) => evaluateHomePulse(sigA, t));
  const span = Math.max(...samples) - Math.min(...samples);
  assert.ok(span > 0.05 && span <= HOME_PULSE_MAX_DELTA + 1e-6);
  assert.equal(evaluateHomePulse({ schemaVersion: 1, pulse: "none", mood: "warm" }, 1050), 0);

  // Deterministic scene seed depends only on public IDs
  assert.equal(computeDeterministicSeed("hearth", "2026-12-14"), computeDeterministicSeed("hearth", "2026-12-14"));
  assert.notEqual(computeDeterministicSeed("hearth", "2026-12-14"), computeDeterministicSeed("harbor", "2026-12-14"));
  assert.deepEqual(WORLD_VARIANTS, ["dawn", "day", "dusk", "night", "rain", "snow"]);
});

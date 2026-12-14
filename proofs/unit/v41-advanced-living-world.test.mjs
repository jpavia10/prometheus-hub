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

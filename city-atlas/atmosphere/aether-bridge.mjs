/* Prometheus Renaissance V4.1 — Aether Qualified Weather Bridge (PR #107 Contract)
 * Connects ChatGPT's qualified Aether weather adapter (`pillars/aether/world-adapter.mjs`)
 * into Carbon's shared WorldDirector without introducing a second weather provider, cache, or fetch.
 *
 * Guarantees:
 *   - Dynamically consumes `pillars/aether/world-adapter.mjs` when merged/present, preserving its
 *     module-private WeakSet verification (`mod.applyWeather(controller, mod.readQualifiedWeather(...))`).
 *   - Provides an exact contract-compatible read-only qualifier when PR #107 is not yet merged on the
 *     current branch, enforcing identical location-scope, provider observation timestamp, and <= 60 min
 *     freshness rules (legacy un-timestamped or un-scoped `prom.deck.wx` entries NEVER claim `"actual"`).
 *   - Zero storage writes (`setItem` / `removeItem` / `clear` are NEVER called).
 *   - Zero PII/geospatial fields (`lat`, `lon`, `city`, `label`, `stationName`) ever leave this adapter
 *     into `WorldSnapshotV1`, signals, or logs.
 *   - Temporary artistic overrides remain strictly reversible (`clearPreview()` returns to qualified weather).
 */

const freeze = Object.freeze;

export const AETHER_CACHE_KEY = "prom.deck.wx";
export const DECK_PROFILE_KEY = "prom.deck.profile";
export const FRESH_MS = 60 * 60 * 1000;
const CLOCK_SKEW_TOLERANCE_MS = 60 * 1000;

const qualifiedResults = new WeakSet();

const WMO_TO_AETHER_WEATHER = freeze({
  0: "clear",
  1: "clear",
  2: "cloudy",
  3: "cloudy",
  45: "fog",
  48: "fog",
  51: "rain",
  53: "rain",
  55: "rain",
  56: "rain",
  57: "rain",
  61: "rain",
  63: "rain",
  65: "rain",
  66: "rain",
  67: "rain",
  71: "snow",
  73: "snow",
  75: "snow",
  77: "snow",
  80: "rain",
  81: "rain",
  82: "rain",
  85: "snow",
  86: "snow",
  95: "storm",
  96: "storm",
  99: "storm",
});

const CONDITION_NORMALIZE = freeze({
  clear: "clear",
  sunny: "clear",
  fair: "clear",
  cloudy: "cloudy",
  overcast: "cloudy",
  partly_cloudy: "cloudy",
  "partly-cloudy": "cloudy",
  fog: "fog",
  mist: "fog",
  haze: "fog",
  rain: "rain",
  drizzle: "rain",
  showers: "rain",
  snow: "snow",
  sleet: "snow",
  blizzard: "snow",
  storm: "storm",
  thunderstorm: "storm",
});

let canonicalModulePromise = null;

/**
 * Lazily probe ChatGPT's canonical PR #107 adapter (`pillars/aether/world-adapter.mjs`).
 * Returns the loaded module if present on the deployment, or `null` when running pre-merge.
 */
export function loadCanonicalAetherAdapter() {
  if (!canonicalModulePromise) {
    canonicalModulePromise = import(/* webpackIgnore: true */ "../../pillars/aether/world-adapter.mjs")
      .then((mod) =>
        mod &&
        typeof mod.readQualifiedWeather === "function" &&
        typeof mod.applyWeather === "function"
          ? mod
          : null
      )
      .catch(() => null);
  }
  return canonicalModulePromise;
}

/**
 * Parse a provider wall-clock local timestamp (`YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`)
 * together with `utcOffsetSeconds` into a UTC epoch timestamp in milliseconds.
 * Matches PR #107 `providerObservationMs(local, offset)`.
 */
export function providerObservationMs(local, offsetSeconds) {
  if (typeof local !== "string" || !Number.isFinite(offsetSeconds)) return null;
  if (Math.abs(offsetSeconds) > 18 * 3600) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(local.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = m[6] !== undefined ? Number(m[6]) : 0;
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null;
  }
  const wallUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(wallUtcMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) {
    return null;
  }
  return wallUtcMs - Math.round(offsetSeconds * 1000);
}

/**
 * Read active device coordinates strictly for location-scope matching against `prom.deck.wx`.
 * Never writes storage and never returns city/label/PII fields.
 */
export function readDevicePlace(storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null) {
  let candidate = null;
  try {
    if (typeof globalThis !== "undefined" && typeof globalThis.PK?.devicePlace === "function") {
      candidate = globalThis.PK.devicePlace();
    }
  } catch {
    candidate = null;
  }
  if (!candidate && storage && typeof storage.getItem === "function") {
    try {
      const raw = storage.getItem(DECK_PROFILE_KEY);
      candidate = raw ? JSON.parse(raw) : null;
    } catch {
      candidate = null;
    }
  }
  if (!candidate || typeof candidate !== "object") return null;
  const lat = Number(candidate.lat);
  const lon = Number(candidate.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return freeze({ lat, lon });
}

function resolveWeatherClass(cache) {
  const direct =
    typeof cache.weather === "string"
      ? cache.weather.toLowerCase().trim()
      : typeof cache.condition === "string"
        ? cache.condition.toLowerCase().trim()
        : "";
  if (direct && CONDITION_NORMALIZE[direct]) return CONDITION_NORMALIZE[direct];
  const code = cache.now && typeof cache.now === "object" ? Number(cache.now.code) : Number(cache.code);
  if (Number.isFinite(code) && Object.prototype.hasOwnProperty.call(WMO_TO_AETHER_WEATHER, code)) {
    return WMO_TO_AETHER_WEATHER[code];
  }
  return null;
}

function readMeasuredCloudCover(cache) {
  if (Number.isFinite(cache.cloudCover) && cache.cloudCover >= 0 && cache.cloudCover <= 1) {
    return +cache.cloudCover.toFixed(4);
  }
  const pct = cache.now && typeof cache.now === "object" ? Number(cache.now.cloud) : NaN;
  if (Number.isFinite(pct) && pct >= 0 && pct <= 100) {
    return +(pct / 100).toFixed(4);
  }
  return undefined;
}

function readMeasuredWindKph(cache) {
  if (Number.isFinite(cache.windSpeedKph) && cache.windSpeedKph >= 0 && cache.windSpeedKph <= 400) {
    return +cache.windSpeedKph.toFixed(2);
  }
  const mph = cache.now && typeof cache.now === "object" ? Number(cache.now.wind) : NaN;
  if (Number.isFinite(mph) && mph >= 0 && mph <= 250) {
    return +(mph * 1.60934).toFixed(2);
  }
  return undefined;
}

function unavailableResult(reason) {
  const res = freeze({
    status: "unavailable",
    reason,
    observation: null,
  });
  qualifiedResults.add(res);
  return res;
}

/**
 * PR #107 contract-compatible qualifier for `prom.deck.wx` cached payloads.
 * Strictly validates location scope, provider observation timestamp, and freshness.
 * Produces ONLY non-identifying meteorological fields in `observation`.
 */
export function qualifyWeatherCompatible(cache, place, now = Date.now()) {
  if (!cache || typeof cache !== "object" || Array.isArray(cache)) {
    return unavailableResult("missing");
  }
  if (
    cache.isForecast === true ||
    cache.observationType === "forecast" ||
    String(cache.kind || "").toLowerCase() === "forecast"
  ) {
    return unavailableResult("forecast-rejected");
  }
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) {
    return unavailableResult("no-device-place");
  }
  if (!Number.isFinite(cache.lat) || !Number.isFinite(cache.lon)) {
    return unavailableResult("unscoped");
  }
  if (cache.lat !== place.lat || cache.lon !== place.lon) {
    return unavailableResult("location-mismatch");
  }

  const fetchedAtMs = Number(cache.at);
  if (!Number.isFinite(fetchedAtMs) || fetchedAtMs <= 0) {
    return unavailableResult("unverified-timestamp");
  }

  let observedAtMs = null;
  if (typeof cache.sampleTime === "string" && Number.isFinite(cache.utcOffsetSeconds)) {
    observedAtMs = providerObservationMs(cache.sampleTime, cache.utcOffsetSeconds);
  } else if (
    cache.now &&
    typeof cache.now === "object" &&
    typeof cache.now.time === "string" &&
    Number.isFinite(cache.utcOffsetSeconds)
  ) {
    observedAtMs = providerObservationMs(cache.now.time, cache.utcOffsetSeconds);
  } else if (Number.isFinite(cache.observedAtMs) && cache.observedAtMs > 0) {
    observedAtMs = cache.observedAtMs;
  }

  if (
    !Number.isFinite(observedAtMs) ||
    observedAtMs <= 0 ||
    observedAtMs > now ||
    fetchedAtMs > now + CLOCK_SKEW_TOLERANCE_MS ||
    observedAtMs > fetchedAtMs + CLOCK_SKEW_TOLERANCE_MS
  ) {
    return unavailableResult("unverified-timestamp");
  }

  const weather = resolveWeatherClass(cache);
  if (!weather) {
    return unavailableResult("invalid-condition");
  }

  const validForMs =
    Number.isFinite(cache.validForMs) && cache.validForMs > 0
      ? Math.min(FRESH_MS, Math.round(cache.validForMs))
      : FRESH_MS;
  const ageMs = now - observedAtMs;
  const stale = ageMs > validForMs;

  const obs = {
    weather,
    observedAtMs,
    validForMs,
    stale,
  };
  const cloudCover = readMeasuredCloudCover(cache);
  if (cloudCover !== undefined) obs.cloudCover = cloudCover;
  const windSpeedKph = readMeasuredWindKph(cache);
  if (windSpeedKph !== undefined) obs.windSpeedKph = windSpeedKph;

  const result = freeze({
    status: stale ? "stale" : "fresh",
    reason: stale ? "expired" : "qualified",
    observation: freeze(obs),
  });
  qualifiedResults.add(result);
  return result;
}

/** Read & qualify `prom.deck.wx` without ever mutating storage. */
export function readQualifiedWeatherCompatible(storage, place, now = Date.now()) {
  if (!storage || typeof storage.getItem !== "function") {
    return unavailableResult("missing-storage");
  }
  let parsed = null;
  try {
    const raw = storage.getItem(AETHER_CACHE_KEY);
    if (!raw) return unavailableResult("missing");
    parsed = JSON.parse(raw);
  } catch {
    return unavailableResult("malformed-cache");
  }
  return qualifyWeatherCompatible(parsed, place, now);
}

/**
 * WeakSet-guarded application of a qualified weather result to `WorldDirector.controller`.
 * Rejects forged or unqualified objects by passing `null` (honest fallback) to the director.
 */
export function applyQualifiedResult(controller, qualified) {
  if (!controller || typeof controller.setWeatherObservation !== "function") return false;
  const verified = qualified && qualifiedResults.has(qualified) ? qualified.observation : null;
  controller.setWeatherObservation(verified);
  return verified !== null;
}

/**
 * Synchronous read + qualification + application to `WorldDirector.controller`.
 * Never writes storage and never leaks coordinates or station metadata.
 */
export function applyQualifiedWeatherSync(
  controller,
  storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null,
  place = readDevicePlace(storage),
  now = Date.now()
) {
  const qualified = readQualifiedWeatherCompatible(storage, place, now);
  applyQualifiedResult(controller, qualified);
  return qualified;
}

/**
 * Async read + qualification + application preferring ChatGPT's canonical PR #107
 * `pillars/aether/world-adapter.mjs` when deployed, falling back seamlessly to the
 * contract-identical qualifier pre-merge.
 */
export async function applyQualifiedWeather(
  controller,
  storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null,
  place = readDevicePlace(storage),
  now = Date.now()
) {
  const canonical = await loadCanonicalAetherAdapter();
  if (canonical) {
    // Pass exact object from canonical.readQualifiedWeather straight to canonical.applyWeather (WeakSet invariant!)
    const qualified = canonical.readQualifiedWeather(storage, place, now);
    canonical.applyWeather(controller, qualified);
    return qualified;
  }
  return applyQualifiedWeatherSync(controller, storage, place, now);
}

/**
 * Bind a live read-only Aether qualified weather bridge to a shell `WorldDirector.controller`.
 * - Qualifies immediately (synchronously on boot, then upgrades to PR #107 canonical module if present).
 * - Reacts to cross-tab `storage` events on `prom.deck.wx` / `prom.deck.profile` and `visibilitychange`.
 * - Zero polling timers, zero network requests, zero storage writes, full `dispose()` cleanup.
 */
export function connectAetherWeatherBridge({
  controller,
  storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null,
  target = typeof globalThis !== "undefined" ? globalThis.window : null,
  doc = typeof globalThis !== "undefined" ? globalThis.document : null,
} = {}) {
  let disposed = false;
  let canonicalMod = null;
  let lastQualification = applyQualifiedWeatherSync(controller, storage);

  function refreshSync(now = Date.now()) {
    if (disposed) return lastQualification;
    const place = readDevicePlace(storage);
    if (canonicalMod) {
      const q = canonicalMod.readQualifiedWeather(storage, place, now);
      canonicalMod.applyWeather(controller, q);
      lastQualification = q;
      return q;
    }
    lastQualification = applyQualifiedWeatherSync(controller, storage, place, now);
    return lastQualification;
  }

  async function refresh(now = Date.now()) {
    if (disposed) return lastQualification;
    if (!canonicalMod) {
      canonicalMod = await loadCanonicalAetherAdapter();
    }
    if (disposed) return lastQualification;
    return refreshSync(now);
  }

  function onStorage(ev) {
    if (disposed) return;
    if (!ev || ev.key === null || ev.key === AETHER_CACHE_KEY || ev.key === DECK_PROFILE_KEY) {
      refreshSync(Date.now());
    }
  }

  function onVisibility() {
    if (disposed || doc?.hidden) return;
    refreshSync(Date.now());
  }

  if (target && typeof target.addEventListener === "function") {
    target.addEventListener("storage", onStorage);
  }
  if (doc && typeof doc.addEventListener === "function") {
    doc.addEventListener("visibilitychange", onVisibility);
  }

  // Probe canonical PR #107 module asynchronously; re-apply once if available
  loadCanonicalAetherAdapter().then((mod) => {
    if (disposed || !mod) return;
    canonicalMod = mod;
    refreshSync(Date.now());
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (target && typeof target.removeEventListener === "function") {
      target.removeEventListener("storage", onStorage);
    }
    if (doc && typeof doc.removeEventListener === "function") {
      doc.removeEventListener("visibilitychange", onVisibility);
    }
  }

  return freeze({
    refresh,
    refreshSync,
    getLastQualification: () => lastQualification,
    usingCanonicalAdapter: () => canonicalMod !== null,
    dispose,
  });
}

/* Prometheus Renaissance V4.1 — Canonical Aether Weather Bridge (PR #107 Only)
 * Connects ChatGPT's canonical Aether weather adapter (`pillars/aether/world-adapter.mjs`, PR #107 @ 68dd0be4)
 * to Carbon's shared `WorldDirector` without maintaining ANY parallel production weather qualifier.
 *
 * Contract guarantees:
 *   1. ZERO parallel weather qualification: Carbon never parses `prom.deck.wx`, WMO codes, `sampleTime`,
 *      or UTC offsets independently. Only ChatGPT's canonical `pillars/aether/world-adapter.mjs` may qualify
 *      a weather cache entry as `"actual"` or `"stale"`.
 *   2. When canonical `pillars/aether/world-adapter.mjs` IS available (or injected via `adapterLoader` in
 *      differential tests), calls `canonical.readQualifiedWeather(storage, place, now)` and passes the exact
 *      uncloned wrapper straight into `canonical.applyWeather(controller, qualified)` (preserving PR #107's
 *      module-private WeakSet guard).
 *   3. When canonical `pillars/aether/world-adapter.mjs` is UNAVAILABLE, never reads `prom.deck.wx` and
 *      never claims `"actual"` or `"stale"`. Instead clears weather observation to `null` and provides an
 *      explicitly identified artistic fallback (`source: "artistic"`, `adapterAvailable: false`,
 *      `reason: "canonical-aether-adapter-unavailable"`).
 *   4. Zero storage writes (`setItem` / `removeItem` / `clear` are never called).
 *   5. Zero PII or coordinates (`lat`, `lon`, `label`, `city`, `alerts`) ever escape into `WorldSnapshotV1`.
 */

const freeze = Object.freeze;

export const AETHER_CACHE_KEY = "prom.deck.wx";
export const DECK_PROFILE_KEY = "prom.deck.profile";
export const CANONICAL_UNAVAILABLE_REASON = "canonical-aether-adapter-unavailable";

let defaultCanonicalPromise = null;

function isCanonicalAdapter(mod) {
  return Boolean(
    mod &&
      typeof mod.readQualifiedWeather === "function" &&
      typeof mod.applyWeather === "function"
  );
}

/**
 * Probe ChatGPT's canonical PR #107 adapter (`pillars/aether/world-adapter.mjs`).
 * Accepts an optional `customLoader` for differential contract verification without mutating globals.
 */
export function loadCanonicalAetherAdapter(customLoader = null) {
  if (typeof customLoader === "function") {
    return Promise.resolve()
      .then(() => customLoader())
      .then((mod) => (isCanonicalAdapter(mod) ? mod : null))
      .catch(() => null);
  }
  if (typeof globalThis !== "undefined" && isCanonicalAdapter(globalThis.PrometheusAetherAdapter)) {
    return Promise.resolve(globalThis.PrometheusAetherAdapter);
  }
  if (!defaultCanonicalPromise) {
    defaultCanonicalPromise = import(/* webpackIgnore: true */ "../../pillars/aether/world-adapter.mjs")
      .then((mod) => (isCanonicalAdapter(mod) ? mod : null))
      .catch(() => null);
  }
  return defaultCanonicalPromise;
}

/**
 * Read active device coordinates strictly for passing as `place` to ChatGPT's canonical
 * `readQualifiedWeather(storage, place, now)`. Supports both `window.PK.devicePlace()` and
 * `prom.deck.profile` (`{ data: { place: { lat, lon } } }` per `kit/kit.js:134` or flat `{ lat, lon }`).
 * Strips `label`, `city`, and all other fields; never writes storage.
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
      if (raw) {
        const parsed = JSON.parse(raw);
        candidate = parsed && typeof parsed === "object" && parsed.data && typeof parsed.data === "object"
          ? parsed.data.place
          : parsed;
      }
    } catch {
      candidate = null;
    }
  }
  if (!candidate || typeof candidate !== "object") return null;
  if (candidate.lat === "" || candidate.lon === "" || candidate.lat == null || candidate.lon == null) return null;
  const lat = Number(candidate.lat);
  const lon = Number(candidate.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return freeze({ lat, lon });
}

/** Explicit artistic-fallback status wrapper returned whenever PR #107 canonical adapter is absent. */
export function createArtisticFallbackResult(reason = CANONICAL_UNAVAILABLE_REASON) {
  return freeze({
    version: 1,
    source: "artistic",
    adapterAvailable: false,
    confidence: "none",
    weather: "unknown",
    observedAtMs: null,
    freshnessMs: null,
    reason,
    observation: null,
  });
}

function defaultArtisticVariant(controller, preferred = null) {
  if (preferred) return preferred;
  try {
    const snap = controller?.getSnapshot?.();
    if (snap && typeof snap.phase === "string") return snap.phase;
  } catch {
    /* ignore */
  }
  return "dusk";
}

/**
 * Apply weather to `WorldDirector.controller` strictly through ChatGPT's canonical PR #107 adapter.
 * When the canonical adapter is unavailable, clears observation to `null` and (when `activateArtisticFallback`
 * is true) explicitly marks the scene as a reversible artistic fallback rather than claiming live conditions.
 */
export async function applyCanonicalAetherWeather(
  controller,
  {
    storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null,
    place = undefined,
    now = Date.now(),
    adapterLoader = null,
    activateArtisticFallback = false,
    artisticFallbackVariant = null,
  } = {}
) {
  const canonical = await loadCanonicalAetherAdapter(adapterLoader);
  if (canonical) {
    const resolvedPlace = place !== undefined ? place : readDevicePlace(storage);
    const qualified = canonical.readQualifiedWeather(storage, resolvedPlace, now);
    canonical.applyWeather(controller, qualified);
    return qualified;
  }
  // Canonical PR #107 adapter unavailable: NEVER independently qualify prom.deck.wx as actual/stale.
  controller?.setWeatherObservation?.(null);
  if (activateArtisticFallback && typeof controller?.setPreview === "function") {
    controller.setPreview({
      variant: defaultArtisticVariant(controller, artisticFallbackVariant),
      reason: CANONICAL_UNAVAILABLE_REASON,
    });
  }
  return createArtisticFallbackResult(CANONICAL_UNAVAILABLE_REASON);
}

/**
 * Connect a live read-only canonical Aether weather bridge to a shell `WorldDirector.controller`.
 * - Delegates 100% of qualification to `pillars/aether/world-adapter.mjs` when deployed.
 * - Falls back to explicitly identified artistic presentation when PR #107 is not yet deployed.
 * - Reacts to cross-tab `storage` events (`prom.deck.wx` / `prom.deck.profile`) and `visibilitychange`.
 * - Zero parallel weather qualification, zero network calls, zero storage writes, complete `dispose()`.
 */
export function connectAetherWeatherBridge({
  controller,
  storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null,
  target = typeof globalThis !== "undefined" ? globalThis.window : null,
  doc = typeof globalThis !== "undefined" ? globalThis.document : null,
  adapterLoader = null,
  artisticFallbackVariant = null,
  eagerProbe = false,
} = {}) {
  let disposed = false;
  let canonicalMod = null;
  let probed = false;
  let lastQualification = createArtisticFallbackResult(CANONICAL_UNAVAILABLE_REASON);

  function applyWithLoaded(now = Date.now(), { activateArtisticFallback = false, clearPreviewOnLive = false } = {}) {
    if (disposed) return lastQualification;
    if (canonicalMod) {
      const place = readDevicePlace(storage);
      const q = canonicalMod.readQualifiedWeather(storage, place, now);
      canonicalMod.applyWeather(controller, q);
      if (clearPreviewOnLive) controller?.clearPreview?.();
      lastQualification = q;
      return q;
    }
    controller?.setWeatherObservation?.(null);
    if (activateArtisticFallback && typeof controller?.setPreview === "function") {
      controller.setPreview({
        variant: defaultArtisticVariant(controller, artisticFallbackVariant),
        reason: CANONICAL_UNAVAILABLE_REASON,
      });
    }
    lastQualification = createArtisticFallbackResult(CANONICAL_UNAVAILABLE_REASON);
    return lastQualification;
  }

  function refreshSync(now = Date.now(), options = {}) {
    return applyWithLoaded(now, options);
  }

  async function refresh(now = Date.now(), options = {}) {
    if (disposed) return lastQualification;
    if (!probed) {
      probed = true;
      canonicalMod = await loadCanonicalAetherAdapter(adapterLoader);
    }
    if (disposed) return lastQualification;
    return applyWithLoaded(now, options);
  }

  function onStorage(ev) {
    if (disposed) return;
    if (!ev || ev.key === null || ev.key === AETHER_CACHE_KEY || ev.key === DECK_PROFILE_KEY) {
      if (canonicalMod) applyWithLoaded(Date.now());
      else refresh(Date.now());
    }
  }

  function onVisibility() {
    if (disposed || doc?.hidden || !canonicalMod) return;
    applyWithLoaded(Date.now());
  }

  if (target && typeof target.addEventListener === "function") {
    target.addEventListener("storage", onStorage);
  }
  if (doc && typeof doc.addEventListener === "function") {
    doc.addEventListener("visibilitychange", onVisibility);
  }

  // Only probe canonical PR #107 module eagerly when an adapter/cache exists or explicitly requested
  // (avoids noisy HTTP 404 console errors on fresh loads before PR #107 merges into main).
  let hasCacheKey = false;
  if (!adapterLoader && storage && typeof storage.getItem === "function") {
    try {
      hasCacheKey = Boolean(storage.getItem(AETHER_CACHE_KEY));
    } catch {
      hasCacheKey = false;
    }
  }
  const shouldAutoProbe =
    typeof adapterLoader === "function" ||
    Boolean(eagerProbe) ||
    hasCacheKey ||
    (typeof globalThis !== "undefined" && isCanonicalAdapter(globalThis.PrometheusAetherAdapter));
  const ready = shouldAutoProbe ? refresh(Date.now()) : Promise.resolve(lastQualification);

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
    ready,
    refresh,
    refreshSync,
    getLastQualification: () => lastQualification,
    usingCanonicalAdapter: () => canonicalMod !== null,
    dispose,
  });
}

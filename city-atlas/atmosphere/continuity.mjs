/* Prometheus Renaissance V4.1 — Cross-Stage Journey Atmospheric Continuity (Grok PR #83/#103/#105/#108)
 * Maintains seamless atmospheric, lighting, solar-time, and audio continuity across all 6 stages:
 *   city -> district -> exterior -> passage -> interior -> application (and return journeys).
 *
 * Guarantees:
 *   - Produces Grok PR #83's exact `env.style.atmosphere` schema (`atmosphereOfSnapshot`) with
 *     smooth district-accurate RGB tints derived from `resolveContinuousSceneGrade`.
 *   - Strictly honors PR #105 neutral protected gateways (`titan`, `midas`, `continuity`, paused `fleet`):
 *     never persists continuity hops for protected thresholds and returns calm neutral tint/zero motion.
 *   - Supports non-blocking idle prewarm (`prewarmDestinationAtmosphere`, PR #108 discipline) with
 *     0 ms frame-1 main-thread blocking and zero WebGL context creation.
 *   - Zero PII, zero occupancy, zero private records, zero network calls.
 */

import { getSceneProfile } from "./catalog.mjs";
import { resolveContinuousSceneGrade } from "./grades.mjs";
import { prewarmSceneMask } from "./compositor.mjs";

const freeze = Object.freeze;

export const JOURNEY_CONTINUITY_KEY = "prometheus.world.continuity.v1";
export const JOURNEY_CONTINUITY_TTL_MS = 15 * 60 * 1000;
export const JOURNEY_STAGES = freeze(["city", "district", "exterior", "passage", "interior", "application"]);
export const PRIVATE_THRESHOLD_IDS = new Set(["titan", "midas", "continuity", "fleet"]);

const NEUTRAL_TINT_RGB = freeze([200, 206, 216]);
const VARIANT_TINT_ALPHA = freeze({
  dawn: 0.1,
  day: 0,
  dusk: 0.13,
  night: 0.22,
  rain: 0.16,
  snow: 0.12,
});

function parseRgb(hex) {
  const clean = String(hex || "#c8ced8").replace(/^#/, "");
  const full = clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [200, 206, 216];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  return freeze([
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ]);
}

function isProtectedScene(sceneId, profile) {
  const clean = typeof sceneId === "string" ? sceneId.trim().toLowerCase() : "";
  return (
    PRIVATE_THRESHOLD_IDS.has(clean) ||
    profile?.privacy === "neutral-private-threshold" ||
    profile?.status === "paused"
  );
}

/**
 * Derive Grok PR #83's canonical `env.style.atmosphere` descriptor directly from Carbon's
 * read-only `WorldSnapshotV1` and optional destination/origin `sceneId`.
 */
export function atmosphereOfSnapshot(worldSnapshot = null, sceneId = null, { solarHourOverride = null } = {}) {
  const profile = sceneId ? getSceneProfile(sceneId) : null;
  const protectedScene = isProtectedScene(sceneId, profile);
  const mode = worldSnapshot?.mode || "explore";
  const ambienceOff = worldSnapshot?.ambience === "off" || mode === "scene-free";
  const variant = worldSnapshot?.variant || "dusk";
  const phase = worldSnapshot?.phase || (variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant);
  const weather =
    typeof worldSnapshot?.weather === "string"
      ? worldSnapshot.weather
      : worldSnapshot?.weather?.condition || (variant === "rain" || variant === "snow" ? variant : "clear");
  const source = worldSnapshot?.source || "artistic";
  const season = worldSnapshot?.season || "neutral";

  if (protectedScene || ambienceOff) {
    return freeze({
      phase,
      variant,
      weather,
      source,
      mode: protectedScene ? "work" : mode,
      tier: "still",
      motionAllowed: false,
      intensity: 0,
      pace: 0.75,
      tint: null,
      tintRgb: NEUTRAL_TINT_RGB,
    });
  }

  const reduced = Boolean(worldSnapshot?.reducedMotion || worldSnapshot?.motionAllowed === false);
  const tier = reduced ? "still" : worldSnapshot?.tier || "high";
  const motionAllowed = !reduced && tier !== "still" && mode !== "scene-free";
  const intensityCap = mode === "work" ? 0.35 : 0.84;
  const rawIntensity = Number.isFinite(worldSnapshot?.intensity) ? worldSnapshot.intensity : 0.78;
  const intensity = +Math.max(0, Math.min(intensityCap, rawIntensity)).toFixed(3);
  const pace = mode === "work" ? 0.75 : mode === "rest" ? 1.15 : 1.0;

  const paletteId = profile?.paletteId || "aegean";
  const grade = resolveContinuousSceneGrade(paletteId, variant, phase, season, solarHourOverride);
  // Blend horizon & directional rim for an evocative, district-accurate journey tint
  const horizonRgb = parseRgb(grade.skyHorizon);
  const rimRgb = parseRgb(grade.rimColor);
  const tintRgb = mixRgb(horizonRgb, rimRgb, phase === "night" ? 0.32 : 0.45);
  const baseA = VARIANT_TINT_ALPHA[variant] ?? 0.12;
  const tint = baseA > 0 && intensity > 0 ? `rgba(${tintRgb[0]},${tintRgb[1]},${tintRgb[2]},${(baseA * intensity).toFixed(3)})` : null;

  return freeze({
    phase,
    variant,
    weather,
    source,
    mode,
    tier,
    motionAllowed,
    intensity,
    pace,
    tint,
    tintRgb,
  });
}

function defaultSessionStorage() {
  try {
    return typeof globalThis !== "undefined" ? globalThis.sessionStorage : null;
  } catch {
    return null;
  }
}

/** Clear any stored session journey continuity record cleanly. */
export function clearJourneyContinuity(storage = defaultSessionStorage()) {
  if (!storage || typeof storage.removeItem !== "function") return false;
  try {
    storage.removeItem(JOURNEY_CONTINUITY_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Record a non-identifying atmospheric continuity handoff in `sessionStorage` across
 * `city -> district -> exterior -> passage -> interior -> application` (and `"return"`).
 * Strictly refuses and clears any trace when entering or leaving protected thresholds (`titan`, `midas`, `continuity`).
 */
export function recordJourneyHop(
  {
    from = "city",
    to = "hearth",
    stage = "exterior",
    direction = "forward",
    snapshot = null,
    solarHourOverride = null,
    now = Date.now(),
  } = {},
  storage = defaultSessionStorage()
) {
  const fromProfile = getSceneProfile(from);
  const toProfile = getSceneProfile(to);
  if (isProtectedScene(from, fromProfile) || isProtectedScene(to, toProfile)) {
    clearJourneyContinuity(storage);
    return null;
  }

  const safeStage = JOURNEY_STAGES.includes(stage) ? stage : "exterior";
  const safeDirection = direction === "return" ? "return" : "forward";
  const variant = snapshot?.variant || "dusk";
  const phase = snapshot?.phase || (variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant);
  const season = snapshot?.season || "neutral";
  const intensity = Number.isFinite(snapshot?.intensity) ? +Math.max(0, Math.min(1, snapshot.intensity)).toFixed(3) : 0.78;
  const solarHour = Number.isFinite(solarHourOverride) ? +(((solarHourOverride % 24) + 24) % 24).toFixed(2) : null;

  const record = freeze({
    version: 1,
    from: fromProfile?.id || String(from || "city").slice(0, 40),
    to: toProfile?.id || String(to || "hearth").slice(0, 40),
    stage: safeStage,
    direction: safeDirection,
    variant,
    phase,
    season,
    paletteId: toProfile?.paletteId || fromProfile?.paletteId || "aegean",
    audioProfile: toProfile?.audioProfile || fromProfile?.audioProfile || "city-overview",
    solarHour,
    intensity,
    atMs: Number.isFinite(now) ? now : Date.now(),
  });

  if (storage && typeof storage.setItem === "function") {
    try {
      storage.setItem(JOURNEY_CONTINUITY_KEY, JSON.stringify(record));
    } catch {
      /* sessionStorage quota/private-mode graceful ignore */
    }
  }
  return record;
}

/**
 * Read active session journey continuity state (expired after 15 minutes or rejected if corrupted/protected).
 */
export function readJourneyContinuity(storage = defaultSessionStorage(), now = Date.now()) {
  if (!storage || typeof storage.getItem !== "function") return null;
  let raw;
  try {
    raw = storage.getItem(JOURNEY_CONTINUITY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || parsed.version !== 1) return null;
    if (isProtectedScene(parsed.from, null) || isProtectedScene(parsed.to, null)) {
      clearJourneyContinuity(storage);
      return null;
    }
    if (!Number.isFinite(parsed.atMs) || now - parsed.atMs > JOURNEY_CONTINUITY_TTL_MS || parsed.atMs > now + 60_000) {
      return null;
    }
    return freeze({
      version: 1,
      from: String(parsed.from || "city").slice(0, 40),
      to: String(parsed.to || "hearth").slice(0, 40),
      stage: JOURNEY_STAGES.includes(parsed.stage) ? parsed.stage : "exterior",
      direction: parsed.direction === "return" ? "return" : "forward",
      variant: String(parsed.variant || "dusk"),
      phase: String(parsed.phase || "dusk"),
      season: String(parsed.season || "neutral"),
      paletteId: String(parsed.paletteId || "aegean"),
      audioProfile: String(parsed.audioProfile || "city-overview"),
      solarHour: Number.isFinite(parsed.solarHour) ? parsed.solarHour : null,
      intensity: Number.isFinite(parsed.intensity) ? parsed.intensity : 0.78,
      atMs: parsed.atMs,
    });
  } catch {
    return null;
  }
}

/**
 * Non-blocking destination atmosphere prewarm (Grok PR #108 startup discipline).
 * Never creates a WebGL context and never blocks frame 1; schedules Path2D mask compilation
 * during browser idle time and returns a cancellable handle.
 */
export function prewarmDestinationAtmosphere(toSceneId, { immediate = false } = {}) {
  const profile = getSceneProfile(toSceneId);
  if (!profile || isProtectedScene(toSceneId, profile)) {
    return freeze({
      sceneId: String(toSceneId || ""),
      scheduled: false,
      completed: false,
      cancel() {},
    });
  }

  let cancelled = false;
  let completed = false;
  let handle = null;

  const run = () => {
    if (cancelled || completed) return;
    completed = prewarmSceneMask(profile);
  };

  if (immediate) {
    run();
  } else if (typeof globalThis.requestIdleCallback === "function") {
    handle = globalThis.requestIdleCallback(run, { timeout: 120 });
  } else if (typeof setTimeout === "function") {
    handle = setTimeout(run, 16);
    handle.unref?.();
  } else {
    run();
  }

  function cancel() {
    if (cancelled) return;
    cancelled = true;
    if (handle !== null) {
      if (typeof globalThis.cancelIdleCallback === "function" && typeof handle === "number") {
        try {
          globalThis.cancelIdleCallback(handle);
        } catch {
          /* ignore */
        }
      }
      if (typeof clearTimeout === "function") {
        clearTimeout(handle);
      }
      handle = null;
    }
  }

  return freeze({
    sceneId: profile.id,
    scheduled: !immediate,
    isCompleted: () => completed,
    cancel,
  });
}

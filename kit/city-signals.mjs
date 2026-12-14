/* Prometheus Renaissance V4.1 — Home Ambient Signal Contract (§4.6)
 * Contract ID: prometheus.city.signals.v1
 * Shape: { schemaVersion: 1, pulse: "none" | "gentle", mood: "neutral" | "warm" | "cool" }
 *
 * Non-identifying by construction:
 * - Derived exclusively from public WorldSnapshotV1 presentation state and an explicit aesthetic boolean.
 * - Zero reads of household records, occupancy, family schedules, Kin, Kairos, Odyssey away flags,
 *   location coordinates, or localStorage.
 * - Never transmitted, logged to history, or indexed by shared search.
 */

export const SIGNAL_SCHEMA_ID = "prometheus.city.signals.v1";
export const PULSE_VALUES = Object.freeze(["none", "gentle"]);
export const MOOD_VALUES = Object.freeze(["neutral", "warm", "cool"]);
export const HOME_PULSE_PERIOD_MS = 4200; // V4.1 §4.6 normative range: 3–5 s
export const HOME_PULSE_MAX_DELTA = 0.12; // V4.1 §4.6 ceiling: <= 0.15

const NEUTRAL_SIGNAL = Object.freeze({
  schemaVersion: 1,
  pulse: "none",
  mood: "neutral",
});

/** Strict validator for prometheus.city.signals.v1: rejects unknown keys or invalid enums. */
export function validateHomeSignal(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const keys = Object.keys(payload);
  if (keys.length !== 3) return false;
  if (!Object.hasOwn(payload, "schemaVersion") || !Object.hasOwn(payload, "pulse") || !Object.hasOwn(payload, "mood")) {
    return false;
  }
  return payload.schemaVersion === 1 && PULSE_VALUES.includes(payload.pulse) && MOOD_VALUES.includes(payload.mood);
}

/** Normalize untrusted signal input to a valid frozen prometheus.city.signals.v1 payload. */
export function sanitizeHomeSignal(payload, locked = false) {
  if (locked || !validateHomeSignal(payload)) return NEUTRAL_SIGNAL;
  return Object.freeze({
    schemaVersion: 1,
    pulse: payload.pulse,
    mood: payload.mood,
  });
}

/**
 * Derive ephemeral Home landmark signal from WorldSnapshotV1.
 * Any household/schedule/occupancy field passed on options or snapshot is strictly ignored.
 */
export function deriveHomeSignal(snapshot, { locked = false, aestheticWarmth = true } = {}) {
  if (locked || !snapshot || typeof snapshot !== "object" || snapshot.version !== 1) {
    return NEUTRAL_SIGNAL;
  }
  if (snapshot.mode === "scene-free" || snapshot.ambience === "off") {
    return NEUTRAL_SIGNAL;
  }

  const phase = snapshot.phase;
  const variant = snapshot.variant;
  const eveningOrNight = phase === "dusk" || phase === "night" || variant === "dusk" || variant === "night";

  let mood = "neutral";
  if (eveningOrNight) {
    mood = aestheticWarmth ? "warm" : "neutral";
  } else if (variant === "dawn" || phase === "dawn") {
    mood = aestheticWarmth ? "warm" : "neutral";
  } else if (variant === "snow") {
    mood = "cool";
  }

  // Gentle pulse ONLY at dusk/night when Rank 1-2 permits Explore/Rest motion (never Work/reduced-motion/locked/day)
  const allowPulse =
    eveningOrNight &&
    snapshot.motionAllowed === true &&
    snapshot.mode !== "work" &&
    snapshot.tier !== "still" &&
    snapshot.ambience !== "off" &&
    (!Array.isArray(snapshot.effectIds) || snapshot.effectIds.includes("window") || snapshot.effectIds.includes("pulse"));

  return Object.freeze({
    schemaVersion: 1,
    pulse: allowPulse ? "gentle" : "none",
    mood,
  });
}

/**
 * Deterministic smooth intensity modulation delta in [-HOME_PULSE_MAX_DELTA/2, +HOME_PULSE_MAX_DELTA/2]
 * with total peak-to-peak delta <= HOME_PULSE_MAX_DELTA (<= 0.15).
 * Always returns 0 when pulse !== "gentle".
 */
export function evaluateHomePulse(signal, timeMs) {
  if (!validateHomeSignal(signal) || signal.pulse !== "gentle") return 0;
  const t = Number.isFinite(timeMs) ? timeMs : 0;
  const phase = ((t % HOME_PULSE_PERIOD_MS) / HOME_PULSE_PERIOD_MS) * Math.PI * 2;
  return +(Math.sin(phase) * (HOME_PULSE_MAX_DELTA * 0.5)).toFixed(4);
}

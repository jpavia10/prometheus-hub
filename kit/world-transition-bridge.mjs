/* Prometheus Renaissance V4.1 — Shared Living World <-> Grok Cinematic Transition Bridge
 * Connects Carbon's shared WorldSnapshotV1, 94-scene catalog, physical color grades, and
 * AudioFocus lease coordinator directly into Grok's cinematic journey system (`kit/media/media.mjs`).
 *
 * Guarantees:
 *   - Never blocks navigation (`navigate: "now"`, `skippable: true`, `maxBlockMs: 0`).
 *   - Translates live world state (variant, phase, season, weather) into Grok `pickSegment` context
 *     so cached `PX.{TYPE}.{subject}...` clips select the matching weather/time/season automatically.
 *   - Smoothstepped grade interpolation (`interpolateTransitionGrade`) eliminates jarring lighting snaps
 *     between districts (e.g., Harbor rain -> Hearth dusk -> Observatory clear night).
 *   - Zero-byte procedural district-motif portal (`renderProceduralPortal`) handles uncached or
 *     offline journeys gracefully, honoring Rank 1 (`reducedMotion`) & Rank 2 (`Work` mode).
 *   - Automatic `"cinematic"` AudioFocus lease (`acquireTransitionAudioLease`) ducks ambience `-18 dB`
 *     over `150ms` attack and releases cleanly over `400ms` (with safety timeout guard).
 *   - Zero private data enters transition plans or media context.
 */

import { journeyPlan, seasonOf } from "./media/media.mjs";
import { getSharedAudioFocus, DUCK_GAIN_LINEAR, DUCK_ATTACK_MS, DUCK_RELEASE_MS } from "./audio-focus.mjs";
import { getSceneProfile } from "../city-atlas/atmosphere/catalog.mjs";
import { resolveSceneGrade } from "../city-atlas/atmosphere/grades.mjs";
import {
  JOURNEY_STAGES,
  atmosphereOfSnapshot,
  recordJourneyHop,
  readJourneyContinuity,
  clearJourneyContinuity,
  prewarmDestinationAtmosphere,
} from "../city-atlas/atmosphere/continuity.mjs";

export {
  JOURNEY_STAGES,
  atmosphereOfSnapshot,
  recordJourneyHop,
  readJourneyContinuity,
  clearJourneyContinuity,
  prewarmDestinationAtmosphere,
};

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/** Canonical atmospheric portal motifs per district (plus city & neutral private threshold). */
export const DISTRICT_MOTIFS = deepFreeze({
  city: {
    id: "aegean-horizon-veil",
    anchor: "HORIZON",
    veilPrimary: "#1d2e4c",
    veilSecondary: "#d89d6a",
    glowColor: "#ffd488",
    style: "horizon-sweep",
  },
  "hearth-district": {
    id: "amber-lantern-veil",
    anchor: "VEIL",
    veilPrimary: "#2b1f1c",
    veilSecondary: "#b86b3a",
    glowColor: "#ffc470",
    style: "lantern-bloom",
  },
  sanctum: {
    id: "starlight-brass-veil",
    anchor: "IRIS",
    veilPrimary: "#121d38",
    veilSecondary: "#4a628e",
    glowColor: "#f2d699",
    style: "astronomical-iris",
  },
  acropolis: {
    id: "limestone-sunbeam-veil",
    anchor: "SHAFT",
    veilPrimary: "#242732",
    veilSecondary: "#c49c66",
    glowColor: "#ffe2a6",
    style: "colonnade-shaft",
  },
  "civic-forum": {
    id: "marble-colonade-veil",
    anchor: "SHAFT",
    veilPrimary: "#1f283a",
    veilSecondary: "#a88f74",
    glowColor: "#f5d49c",
    style: "colonnade-shaft",
  },
  agora: {
    id: "saffron-awning-veil",
    anchor: "HORIZON",
    veilPrimary: "#2e221b",
    veilSecondary: "#c88642",
    glowColor: "#ffd480",
    style: "lantern-bloom",
  },
  "old-town": {
    id: "terracotta-jacaranda-veil",
    anchor: "VEIL",
    veilPrimary: "#2b2029",
    veilSecondary: "#946585",
    glowColor: "#ffc880",
    style: "lantern-bloom",
  },
  theatre: {
    id: "star-curtain-brazier-veil",
    anchor: "IRIS",
    veilPrimary: "#171c36",
    veilSecondary: "#7d4c42",
    glowColor: "#ffb85c",
    style: "astronomical-iris",
  },
  "foundry-quarter": {
    id: "forge-ember-smoke-veil",
    anchor: "VEIL",
    veilPrimary: "#221714",
    veilSecondary: "#99421c",
    glowColor: "#ff923c",
    style: "ember-veil",
  },
  harbor: {
    id: "sea-mist-beacon-veil",
    anchor: "HORIZON",
    veilPrimary: "#15263a",
    veilSecondary: "#4d748c",
    glowColor: "#ffd68a",
    style: "beacon-sweep",
  },
  "neutral-threshold": {
    id: "neutral-private-threshold",
    anchor: "VEIL",
    veilPrimary: "#1c2028",
    veilSecondary: "#2c313c",
    glowColor: "#c8ced8",
    style: "calm-fade",
  },
});

const PHASE_HOUR_HINT = Object.freeze({
  dawn: 6,
  day: 13,
  dusk: 18,
  night: 22,
});

function parseHex(hex) {
  const clean = String(hex || "#808080").replace(/^#/, "");
  const full = clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function lerp(a, b, t) {
  return (Number(a) || 0) + ((Number(b) || 0) - (Number(a) || 0)) * t;
}

function smoothstep(x) {
  const t = Math.max(0, Math.min(1, Number(x) || 0));
  return t * t * (3 - 2 * t);
}

/**
 * Translate a read-only WorldSnapshotV1 into Grok's `pickSegment` / `journeyPlan` context.
 * Strictly strips any non-public metadata; maps weather/variant/phase/season deterministically.
 */
export function transitionContextFromWorld(worldSnapshot = null, options = {}) {
  const date = options.date instanceof Date ? options.date : new Date();
  const variant = worldSnapshot?.variant || "dusk";
  const phase = worldSnapshot?.phase || (variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant);
  const rawSeason = worldSnapshot?.season;
  const season = rawSeason && rawSeason !== "neutral" ? rawSeason : seasonOf(date);

  let weather = null;
  if (variant === "rain" || worldSnapshot?.precipitation?.kind === "rain") weather = "rain";
  else if (variant === "snow" || worldSnapshot?.precipitation?.kind === "snow") weather = "snow";
  else if (variant === "dawn" || variant === "dusk") weather = variant;
  else if (worldSnapshot?.weather?.condition === "fog") weather = "fog";

  const clockHour = Number.isFinite(worldSnapshot?.clock?.localHour) ? worldSnapshot.clock.localHour : null;
  const hour = variant === "night" || phase === "night" ? (clockHour != null && (clockHour >= 19 || clockHour < 6) ? clockHour : 22) : (PHASE_HOUR_HINT[phase] ?? 13);

  return deepFreeze({
    date,
    season,
    hour,
    weather,
    style: typeof options.style === "string" && /^[a-z0-9-]+$/.test(options.style) ? options.style : "painted",
    firstVisit: Boolean(options.firstVisit),
    holiday: Boolean(options.holiday),
  });
}

function motifForProfile(profile) {
  if (!profile) return DISTRICT_MOTIFS.city;
  if (profile.privacy === "neutral-private-threshold") return DISTRICT_MOTIFS["neutral-threshold"];
  if (profile.kind === "city") return DISTRICT_MOTIFS.city;
  return DISTRICT_MOTIFS[profile.districtId] || DISTRICT_MOTIFS.city;
}

/**
 * Build a unified V4.1 transition plan wrapping Grok's `journeyPlan` with shared world grades,
 * district atmospheric motifs, Rank 1-2 accessibility/Work caps, and AudioFocus ducking specs.
 */
export function planWorldTransition({
  from = "city",
  to = "hearth",
  stage = "exterior",
  direction = "forward",
  worldSnapshot = null,
  manifest = null,
  ready = new Set(),
  tier = "express",
  skip = false,
  firstVisit = false,
  style = "painted",
  date = null,
} = {}) {
  const fromProfile = getSceneProfile(from);
  const toProfile = getSceneProfile(to);
  const fromDistrict = fromProfile?.kind === "city" ? "city" : fromProfile?.districtId || from;
  const toDistrict = toProfile?.kind === "city" ? "city" : toProfile?.districtId || to;

  const isPrivateThreshold =
    fromProfile?.privacy === "neutral-private-threshold" || toProfile?.privacy === "neutral-private-threshold";

  const reducedMotion = Boolean(worldSnapshot?.reducedMotion);
  const mode = worldSnapshot?.mode || "explore";
  const ambienceOff = worldSnapshot?.ambience === "off" || mode === "scene-free";
  const effectiveSkip = Boolean(skip || ambienceOff);
  const effectiveReduced = Boolean(reducedMotion || isPrivateThreshold);
  const effectiveTier = mode === "work" ? "express" : tier;

  const context = transitionContextFromWorld(worldSnapshot, { firstVisit, style, date: date || new Date() });
  const rawPlan = journeyPlan({
    from,
    to,
    fromDistrict,
    toDistrict,
    tier: effectiveTier,
    context,
    manifest,
    ready,
    reducedMotion: effectiveReduced,
    skip: effectiveSkip,
    procedural: !effectiveReduced && !effectiveSkip,
  });

  // Cap procedural duration in Work mode so transitions never impede productivity
  let durationMs = rawPlan.durationMs || 0;
  if (rawPlan.mode === "procedural") {
    durationMs = mode === "work" ? Math.min(durationMs || 420, 420) : Math.min(durationMs || 900, 1100);
  }
  if (effectiveReduced && rawPlan.mode === "poster") {
    durationMs = Math.min(durationMs || 250, 250);
  }

  const variant = worldSnapshot?.variant || "dusk";
  const phase = worldSnapshot?.phase || (variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant);
  const season = worldSnapshot?.season || "neutral";

  const fromGrade = resolveSceneGrade(fromProfile?.paletteId || "aegean", variant, phase, season);
  const toGrade = resolveSceneGrade(toProfile?.paletteId || "hearth", variant, phase, season);
  const fromMotif = isPrivateThreshold ? DISTRICT_MOTIFS["neutral-threshold"] : motifForProfile(fromProfile);
  const toMotif = isPrivateThreshold ? DISTRICT_MOTIFS["neutral-threshold"] : motifForProfile(toProfile);

  const safeStage = JOURNEY_STAGES.includes(stage) ? stage : "exterior";
  const safeDirection = direction === "return" ? "return" : "forward";
  const grokAtmosphere = atmosphereOfSnapshot(worldSnapshot, isPrivateThreshold ? "midas" : to);

  return deepFreeze({
    bridgeVersion: 1,
    ...rawPlan,
    navigate: "now",
    skippable: true,
    maxBlockMs: 0,
    audio: "off-until-asked",
    durationMs,
    stage: safeStage,
    direction: safeDirection,
    fromDistrict,
    toDistrict,
    isPrivateThreshold,
    effectiveMode: mode,
    reducedMotion: effectiveReduced,
    grokAtmosphere,
    worldContext: {
      variant,
      phase,
      season: context.season,
      weather: context.weather,
      hour: context.hour,
      style: context.style,
    },
    fromGrade,
    toGrade,
    fromMotif,
    toMotif,
    audioFocusSpec: {
      focusClass: "cinematic",
      duckAmbienceLinear: DUCK_GAIN_LINEAR,
      attackMs: DUCK_ATTACK_MS,
      releaseMs: DUCK_RELEASE_MS,
    },
  });
}

/**
 * Smoothstepped color-grade interpolation between two resolved district grades so visual lighting
 * never snaps abruptly across transitions or district boundaries.
 */
export function interpolateTransitionGrade(fromGrade, toGrade, progress = 0.5) {
  if (!fromGrade) return toGrade || null;
  if (!toGrade) return fromGrade;
  const s = smoothstep(progress);
  return deepFreeze({
    variant: s < 0.5 ? fromGrade.variant : toGrade.variant,
    phase: s < 0.5 ? fromGrade.phase : toGrade.phase,
    season: s < 0.5 ? fromGrade.season : toGrade.season,
    progress: s,
    skyTop: mixHex(fromGrade.skyTop, toGrade.skyTop, s),
    skyHorizon: mixHex(fromGrade.skyHorizon, toGrade.skyHorizon, s),
    archTop: mixHex(fromGrade.archTop, toGrade.archTop, s),
    archBottom: mixHex(fromGrade.archBottom, toGrade.archBottom, s),
    rimColor: mixHex(fromGrade.rimColor, toGrade.rimColor, s),
    hazeColor: mixHex(fromGrade.hazeColor, toGrade.hazeColor, s),
    rimAlpha: lerp(fromGrade.rimAlpha, toGrade.rimAlpha, s),
    hazeAlpha: lerp(fromGrade.hazeAlpha, toGrade.hazeAlpha, s),
    warmth: lerp(fromGrade.warmth, toGrade.warmth, s),
    skyStarAlpha: lerp(fromGrade.skyStarAlpha, toGrade.skyStarAlpha, s),
    wetSheen: lerp(fromGrade.wetSheen, toGrade.wetSheen, s),
    frostAlpha: lerp(fromGrade.frostAlpha, toGrade.frostAlpha, s),
  });
}

/**
 * Render a zero-byte district-motif procedural atmospheric portal onto a 2D canvas.
 * Used when Grok's pregenerated video segments are uncached/offline or in interactive preview.
 * Calling with `progress >= 1` or `plan.mode === "instant"` clears the canvas cleanly.
 */
export function renderProceduralPortal(ctx, width, height, plan, progress = 0) {
  if (!ctx || width <= 0 || height <= 0) return;
  ctx.clearRect(0, 0, width, height);
  if (!plan || plan.mode === "instant" || progress >= 1 || progress <= 0) return;

  const t = Math.max(0, Math.min(1, progress));
  // Smooth bell-curve veil opacity peaking at midpoint (0.48) so destination painting reveals smoothly
  const envelope = Math.sin(t * Math.PI);
  const alpha = Math.min(0.92, envelope * (plan.reducedMotion ? 0.45 : 0.88));
  if (alpha <= 0.01) return;

  const grade = interpolateTransitionGrade(plan.fromGrade, plan.toGrade, t);
  const motif = t < 0.5 ? plan.fromMotif : plan.toMotif;
  const cx = width * (0.46 + 0.08 * t);
  const cy = height * 0.46;
  const maxR = Math.hypot(width, height) * 0.72;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Atmospheric gradient veil bridging origin & destination physical grades
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, grade ? grade.skyTop : motif.veilPrimary);
  bg.addColorStop(0.55, motif.veilPrimary);
  bg.addColorStop(1, grade ? grade.archBottom : motif.veilSecondary);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (!plan.reducedMotion) {
    // 2. Motif-specific luminous aperture
    ctx.globalCompositeOperation = "screen";
    const style = motif.style;

    if (style === "astronomical-iris") {
      const r = maxR * (0.18 + 0.58 * envelope);
      const rg = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
      rg.addColorStop(0, motif.glowColor);
      rg.addColorStop(0.55, motif.veilSecondary);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle brass astrolabe ring
      ctx.strokeStyle = motif.glowColor;
      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = Math.max(1.5, width * 0.0014);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    } else if (style === "beacon-sweep" || style === "horizon-sweep") {
      const sweepX = width * (0.1 + 0.8 * t);
      const beam = ctx.createLinearGradient(sweepX - width * 0.32, 0, sweepX + width * 0.32, height * 0.75);
      beam.addColorStop(0, "rgba(0,0,0,0)");
      beam.addColorStop(0.5, motif.glowColor);
      beam.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, width, height);
    } else if (style === "colonnade-shaft") {
      ctx.globalAlpha = alpha * 0.34;
      for (let i = 0; i < 3; i++) {
        const sx = width * (0.22 + i * 0.28 + (t - 0.5) * 0.08);
        const sg = ctx.createLinearGradient(sx, 0, sx + width * 0.14, height);
        sg.addColorStop(0, motif.glowColor);
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(sx - width * 0.06, 0);
        ctx.lineTo(sx + width * 0.08, 0);
        ctx.lineTo(sx + width * 0.2, height);
        ctx.lineTo(sx + width * 0.02, height);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // lantern-bloom / ember-veil / calm-fade
      const r = maxR * (0.3 + 0.45 * envelope);
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, motif.glowColor);
      rg.addColorStop(0.5, motif.veilSecondary);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = alpha * 0.52;
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);
    }
  }

  ctx.restore();
}

/**
 * Acquire a `"cinematic"` priority lease on `kit/audio-focus.mjs` for the duration of a transition
 * so ambient sound ducks `-18 dB` (150ms attack) and recovers smoothly (400ms release) on completion or skip.
 * Includes an automatic safety release timer so skipped/aborted transitions never strand ducking.
 */
export function acquireTransitionAudioLease(audioFocus = null, { ownerId = "grok-transition", durationMs = 1500, signal = null, onUpdate } = {}) {
  const coordinator = audioFocus || getSharedAudioFocus();
  const safeMs = Math.max(200, Math.min(16000, Number(durationMs) || 1500));
  if (signal?.aborted) {
    return Object.freeze({
      id: "aborted",
      focusClass: "cinematic",
      getDirective: () => Object.freeze({ status: "muted", gainMultiplier: 0, rampMs: 0 }),
      release() {},
      isReleased: () => true,
    });
  }
  const lease = coordinator.acquire({
    ownerId,
    focusClass: "cinematic",
    onUpdate,
  });

  let released = false;
  let guardTimer = null;
  const win = typeof window !== "undefined" ? window : null;

  function release() {
    if (released) return;
    released = true;
    if (guardTimer !== null) {
      clearTimeout(guardTimer);
      guardTimer = null;
    }
    signal?.removeEventListener?.("abort", release);
    win?.removeEventListener?.("pagehide", release);
    lease.release();
  }

  signal?.addEventListener?.("abort", release, { once: true });
  win?.addEventListener?.("pagehide", release, { once: true });

  if (typeof setTimeout === "function") {
    guardTimer = setTimeout(release, safeMs + 250);
    guardTimer.unref?.();
  }

  return Object.freeze({
    id: lease.id,
    focusClass: "cinematic",
    getDirective: lease.getDirective,
    release,
    isReleased: () => released,
  });
}

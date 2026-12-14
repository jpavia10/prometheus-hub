/* Prometheus Renaissance V4.1 — District-Coherent Physical Color Grading & Lighting Roles
 * Six canonical visual states (dawn, day, dusk, night, rain, snow) tuned per district paletteId.
 * Separates sky grading, architectural body grading, directional rim light, emissive warmth,
 * material wet sheen, and seasonal foliage shifts so scenes never suffer from a naive flat filter.
 */

const freeze = Object.freeze;

export const LIGHTING_ROLES = freeze({
  "hearth-amber": freeze({
    core: "#fff4cf",
    mid: "#ffb354",
    outer: "#f26a1b",
    rim: "#ffcf76",
  }),
  "scholarly-gold": freeze({
    core: "#fff7dc",
    mid: "#f6c26b",
    outer: "#d47f2a",
    rim: "#ffe0a3",
  }),
  "furnace-ember": freeze({
    core: "#fff0b8",
    mid: "#ff7e29",
    outer: "#c82d08",
    rim: "#ff8c3a",
  }),
  "astronomical-brass": freeze({
    core: "#fff9e6",
    mid: "#e8be70",
    outer: "#a87032",
    rim: "#f2d699",
  }),
  "harbor-beacon": freeze({
    core: "#fffbe8",
    mid: "#ffc86b",
    outer: "#e07b28",
    rim: "#ffd990",
  }),
});

/**
 * Base physical grade curves per variant:
 * - skyTop / skyHorizon: sky-region gradient (stronger atmospheric tone)
 * - archTop / archBottom: architectural body multiply tint (preserves stone/timber relief)
 * - rimColor / rimAlpha: directional sun or moon raking glow
 * - hazeColor / hazeAlpha: depth-aware atmospheric perspective veil
 * - warmth: emissive window & lantern gain multiplier (0..1)
 * - skyStarAlpha: astronomical zenith starfield visibility (0..1, clipped strictly to skyPolygon)
 * - wetSheen: specular moisture lift on wet stone/water (0..1)
 * - frostAlpha: horizontal ledge/roof snow accumulation visibility (0..1)
 * - dimByPhase: brightness attenuation when precipitation occurs under a given phase
 */
export const BASE_GRADES = freeze({
  dawn: freeze({
    skyTop: "#b8aec9",
    skyHorizon: "#f7c29f",
    archTop: "#ebd4c6",
    archBottom: "#d9c2b8",
    rimColor: "#ffb878",
    rimAlpha: 0.44,
    hazeColor: "#f3cdb8",
    hazeAlpha: 0.24,
    warmth: 0.38,
    skyStarAlpha: 0.08,
    wetSheen: 0.12,
    frostAlpha: 0,
    phaseDim: 0.04,
  }),
  day: freeze({
    skyTop: "#f7fbff",
    skyHorizon: "#fff9ef",
    archTop: "#fffdf8",
    archBottom: "#faf7f2",
    rimColor: "#ffe2b0",
    rimAlpha: 0.14,
    hazeColor: "#dbe9f5",
    hazeAlpha: 0.08,
    warmth: 0.12,
    skyStarAlpha: 0,
    wetSheen: 0,
    frostAlpha: 0,
    phaseDim: 0,
  }),
  dusk: freeze({
    skyTop: "#555482",
    skyHorizon: "#ebae94",
    archTop: "#b899a4",
    archBottom: "#8a7894",
    rimColor: "#ff924d",
    rimAlpha: 0.54,
    hazeColor: "#b89cc2",
    hazeAlpha: 0.22,
    warmth: 0.9,
    skyStarAlpha: 0.14,
    wetSheen: 0.08,
    frostAlpha: 0,
    phaseDim: 0.08,
  }),
  night: freeze({
    skyTop: "#1a2847",
    skyHorizon: "#384d78",
    archTop: "#495d87",
    archBottom: "#2a3959",
    rimColor: "#a8c0f4",
    rimAlpha: 0.26,
    hazeColor: "#637ea8",
    hazeAlpha: 0.18,
    warmth: 1.0,
    skyStarAlpha: 0.92,
    wetSheen: 0.1,
    frostAlpha: 0,
    phaseDim: 0.2,
  }),
  rain: freeze({
    skyTop: "#445168",
    skyHorizon: "#6d8092",
    archTop: "#71808f",
    archBottom: "#566375",
    rimColor: "#b8d4e3",
    rimAlpha: 0.18,
    hazeColor: "#9eb8cb",
    hazeAlpha: 0.36,
    warmth: 0.92,
    skyStarAlpha: 0,
    wetSheen: 0.88,
    frostAlpha: 0,
    phaseDim: 0.14,
  }),
  snow: freeze({
    skyTop: "#97adc9",
    skyHorizon: "#ccddf0",
    archTop: "#c4d5e8",
    archBottom: "#a3b5cc",
    rimColor: "#fff8e8",
    rimAlpha: 0.32,
    hazeColor: "#dce9f7",
    hazeAlpha: 0.34,
    warmth: 0.76,
    skyStarAlpha: 0.04,
    wetSheen: 0.18,
    frostAlpha: 0.92,
    phaseDim: 0.08,
  }),
});

/** District palette nuances (preserve shared world continuity while honoring §8 material identity). */
export const DISTRICT_PALETTES = freeze({
  aegean: freeze({
    label: "Aegean Limestone & Terracotta",
    defaultRole: "hearth-amber",
    hazeTint: "#d5e2ee",
    nightClarity: 1.0,
    fogBias: 0.0,
    rimShift: 1.0,
  }),
  sanctum: freeze({
    label: "High-Altitude Copper & Olive",
    defaultRole: "astronomical-brass",
    hazeTint: "#c8dcf4",
    nightClarity: 1.32, // Crisp astronomical sky clarity
    fogBias: -0.06,
    rimShift: 1.15,
  }),
  acropolis: freeze({
    label: "Classical Marble & Warm Parchment",
    defaultRole: "scholarly-gold",
    hazeTint: "#e2e6ee",
    nightClarity: 1.05,
    fogBias: -0.02,
    rimShift: 1.08,
  }),
  civic: freeze({
    label: "Council Travertine & Slate Blue",
    defaultRole: "scholarly-gold",
    hazeTint: "#cdd8e6",
    nightClarity: 1.0,
    fogBias: 0.0,
    rimShift: 0.95,
  }),
  hearth: freeze({
    label: "Domestic Stone, Warm Timber & Maple",
    defaultRole: "hearth-amber",
    hazeTint: "#e8d6c8",
    nightClarity: 0.95,
    fogBias: 0.04,
    rimShift: 1.08,
  }),
  agora: freeze({
    label: "Sunlit Plaza & Brass Clockwork",
    defaultRole: "scholarly-gold",
    hazeTint: "#e6dcd0",
    nightClarity: 0.96,
    fogBias: 0.0,
    rimShift: 1.02,
  }),
  oldtown: freeze({
    label: "Courtyard Lantern & Cypress",
    defaultRole: "hearth-amber",
    hazeTint: "#dfd5cc",
    nightClarity: 0.98,
    fogBias: 0.03,
    rimShift: 1.04,
  }),
  theatre: freeze({
    label: "Velvet Loggia & Stage Warmth",
    defaultRole: "hearth-amber",
    hazeTint: "#d7cde0",
    nightClarity: 1.0,
    fogBias: 0.02,
    rimShift: 1.05,
  }),
  foundry: freeze({
    label: "Red Brick, Iron & Molten Furnace",
    defaultRole: "furnace-ember",
    hazeTint: "#d4c3b4",
    nightClarity: 0.72,
    fogBias: 0.14,
    rimShift: 1.12,
  }),
  harbor: freeze({
    label: "Sea Salt, Weathered Timber & Beacon",
    defaultRole: "harbor-beacon",
    hazeTint: "#bfd7e8",
    nightClarity: 0.9,
    fogBias: 0.24,
    rimShift: 1.1,
  }),
});

/** Seasonal foliage & subtle atmospheric modulation (no mandatory repaint per V4.1 §4.2). */
export const SEASON_MODIFIERS = freeze({
  spring: freeze({ foliageTint: "#8ec96e", foliageAlpha: 0.14, hazeBoost: 0.04, warmthBias: 0.02 }),
  summer: freeze({ foliageTint: "#6da852", foliageAlpha: 0.08, hazeBoost: 0, warmthBias: 0.05 }),
  autumn: freeze({ foliageTint: "#d87d34", foliageAlpha: 0.24, hazeBoost: 0.08, warmthBias: 0.08 }),
  winter: freeze({ foliageTint: "#9eb4c8", foliageAlpha: 0.18, hazeBoost: 0.1, warmthBias: -0.04 }),
  neutral: freeze({ foliageTint: "#7fa868", foliageAlpha: 0, hazeBoost: 0, warmthBias: 0 }),
});

/** Resolve effective physical grade object for a scene profile, variant, phase, and season. */
export function resolveSceneGrade(paletteId, variant, phase = "day", season = "neutral") {
  const base = BASE_GRADES[variant] || BASE_GRADES.day;
  const pal = DISTRICT_PALETTES[paletteId] || DISTRICT_PALETTES.aegean;
  const seas = SEASON_MODIFIERS[season] || SEASON_MODIFIERS.neutral;

  const precipNightBoost = (variant === "rain" || variant === "snow") && phase === "night" ? 1.18 : 1.0;
  const precipDim =
    variant === "rain" || variant === "snow"
      ? { night: 0.22, dusk: 0.09, dawn: 0.045, day: 0 }[phase] || 0
      : 0;

  return freeze({
    variant,
    phase,
    season,
    paletteId: DISTRICT_PALETTES[paletteId] ? paletteId : "aegean",
    defaultRole: pal.defaultRole,
    skyTop: base.skyTop,
    skyHorizon: base.skyHorizon,
    archTop: base.archTop,
    archBottom: base.archBottom,
    rimColor: base.rimColor,
    rimAlpha: +(Math.min(0.75, base.rimAlpha * pal.rimShift)).toFixed(3),
    hazeColor: variant === "day" || variant === "dusk" ? pal.hazeTint : base.hazeColor,
    hazeAlpha: +(Math.max(0.04, Math.min(0.65, base.hazeAlpha + pal.fogBias + seas.hazeBoost))).toFixed(3),
    warmth: +(Math.max(0.06, Math.min(1.0, (base.warmth + seas.warmthBias) * precipNightBoost))).toFixed(3),
    skyStarAlpha: +(Math.max(0, Math.min(1, base.skyStarAlpha * pal.nightClarity))).toFixed(3),
    wetSheen: base.wetSheen,
    frostAlpha: variant === "snow" ? base.frostAlpha : season === "winter" ? 0.18 : 0,
    phaseDim: +(Math.min(0.32, precipDim)).toFixed(3),
    foliageTint: seas.foliageTint,
    foliageAlpha: seas.foliageAlpha,
  });
}

function parseHexRgb(hex) {
  const clean = String(hex || "#808080").replace(/^#/, "");
  const full = clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a, b, t) {
  const [ar, ag, ab] = parseHexRgb(a);
  const [br, bg, bb] = parseHexRgb(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function lerpNum(a, b, t) {
  return (Number(a) || 0) + ((Number(b) || 0) - (Number(a) || 0)) * t;
}

function smoothstep01(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

// 24-hour continuous solar keyframes (hour -> canonical base grade + solar azimuth in degrees)
const SOLAR_KEYFRAMES = freeze([
  freeze({ hour: 0.0, key: "night", azimuth: 305 }),
  freeze({ hour: 4.5, key: "night", azimuth: 325 }),
  freeze({ hour: 6.25, key: "dawn", azimuth: 72 }),
  freeze({ hour: 8.75, key: "day", azimuth: 112 }),
  freeze({ hour: 13.0, key: "day", azimuth: 178 }),
  freeze({ hour: 17.5, key: "dusk", azimuth: 256 }),
  freeze({ hour: 19.25, key: "dusk", azimuth: 274 }),
  freeze({ hour: 21.0, key: "night", azimuth: 292 }),
  freeze({ hour: 24.0, key: "night", azimuth: 305 }),
]);

/**
 * Continuous 24-hour daylight / sunrise / sunset / nighttime progression (Priority Two).
 * - When `solarHour` is null/undefined, returns exact discrete `resolveSceneGrade` (100% deterministic for previews/tests).
 * - When `solarHour` is 0..24, smoothly blends sky, architecture, rim, haze, star clarity, window warmth, and solar azimuth
 *   across the entire 24-hour solar arc while preserving rain/snow precipitation physics when active.
 */
export function resolveContinuousSceneGrade(paletteId, variant, phase = "day", season = "neutral", solarHour = null) {
  if (!Number.isFinite(solarHour)) {
    return resolveSceneGrade(paletteId, variant, phase, season);
  }
  const h = ((Number(solarHour) % 24) + 24) % 24;
  let prev = SOLAR_KEYFRAMES[0];
  let next = SOLAR_KEYFRAMES[SOLAR_KEYFRAMES.length - 1];
  for (let i = 0; i < SOLAR_KEYFRAMES.length - 1; i++) {
    if (h >= SOLAR_KEYFRAMES[i].hour && h <= SOLAR_KEYFRAMES[i + 1].hour) {
      prev = SOLAR_KEYFRAMES[i];
      next = SOLAR_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, next.hour - prev.hour);
  const s = smoothstep01((h - prev.hour) / span);
  const gA = resolveSceneGrade(paletteId, prev.key, prev.key, season);
  const gB = resolveSceneGrade(paletteId, next.key, next.key, season);

  // Shortest-arc azimuth interpolation across dawn/day/dusk/night
  let dAz = next.azimuth - prev.azimuth;
  if (dAz > 180) dAz -= 360;
  if (dAz < -180) dAz += 360;
  const solarAzimuthDeg = Math.round(((prev.azimuth + dAz * s) % 360 + 360) % 360);

  let blended = {
    variant: variant === "rain" || variant === "snow" ? variant : (s < 0.5 ? gA.variant : gB.variant),
    phase: s < 0.5 ? gA.phase : gB.phase,
    season,
    paletteId: gA.paletteId,
    defaultRole: gA.defaultRole,
    solarHour: +h.toFixed(2),
    solarAzimuthDeg,
    skyTop: lerpHex(gA.skyTop, gB.skyTop, s),
    skyHorizon: lerpHex(gA.skyHorizon, gB.skyHorizon, s),
    archTop: lerpHex(gA.archTop, gB.archTop, s),
    archBottom: lerpHex(gA.archBottom, gB.archBottom, s),
    rimColor: lerpHex(gA.rimColor, gB.rimColor, s),
    rimAlpha: +lerpNum(gA.rimAlpha, gB.rimAlpha, s).toFixed(3),
    hazeColor: lerpHex(gA.hazeColor, gB.hazeColor, s),
    hazeAlpha: +lerpNum(gA.hazeAlpha, gB.hazeAlpha, s).toFixed(3),
    warmth: +lerpNum(gA.warmth, gB.warmth, s).toFixed(3),
    skyStarAlpha: +lerpNum(gA.skyStarAlpha, gB.skyStarAlpha, s).toFixed(3),
    wetSheen: +lerpNum(gA.wetSheen, gB.wetSheen, s).toFixed(3),
    frostAlpha: +lerpNum(gA.frostAlpha, gB.frostAlpha, s).toFixed(3),
    phaseDim: 0,
    foliageTint: gA.foliageTint,
    foliageAlpha: gA.foliageAlpha,
  };

  // Overlay rain or snow material response while keeping continuous diurnal brightness
  if (variant === "rain" || variant === "snow") {
    const precip = resolveSceneGrade(paletteId, variant, blended.phase, season);
    const blendW = variant === "rain" ? 0.62 : 0.68;
    blended = {
      ...blended,
      skyTop: lerpHex(blended.skyTop, precip.skyTop, blendW),
      skyHorizon: lerpHex(blended.skyHorizon, precip.skyHorizon, blendW),
      archTop: lerpHex(blended.archTop, precip.archTop, blendW),
      archBottom: lerpHex(blended.archBottom, precip.archBottom, blendW),
      hazeColor: lerpHex(blended.hazeColor, precip.hazeColor, blendW),
      hazeAlpha: +Math.max(blended.hazeAlpha, precip.hazeAlpha).toFixed(3),
      warmth: +Math.max(blended.warmth, precip.warmth * 0.92).toFixed(3),
      skyStarAlpha: 0,
      wetSheen: precip.wetSheen,
      frostAlpha: precip.frostAlpha,
      phaseDim: precip.phaseDim,
    };
  }

  return freeze(blended);
}

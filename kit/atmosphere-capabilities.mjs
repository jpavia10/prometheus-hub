/* Prometheus Renaissance V4.1 — Machine-Readable Environmental Capabilities Registry (§4.1, §7, §8.2)
 * Exposes a deterministic, frozen schema of every environmental visual, atmospheric, living-life,
 * and spatial-audio capability supported by the Living World runtime so Mythos and future
 * intelligent experiences can dynamically compose supported scenes without touching internals.
 *
 * Guarantees:
 *   1. Exact structural parity with `kit/atmosphere-capabilities.json` (verified in unit tests).
 *   2. Enforces V4.1 §4.2 precedence: Accessibility > User Mode > Per-Pillar > Global > Scene Default.
 *   3. Enforces tier cost budgets (`still: 6`, `low: 12`, `high: 24`) and V4.1 §4.1 actor caps.
 *   4. Rejects arbitrary code, URLs, prototype pollution, and private/real-record payloads.
 *   5. Implements DES-31-MYTHOS-04 deterministic prose fallback whenever an unsupported capability
 *      is requested, never crashing and never mutating real WorldDirector or domain records.
 */

import { WORLD_VARIANTS, WORLD_SEASONS } from "./world-director.mjs";
import { getSceneProfile } from "../city-atlas/atmosphere/catalog.mjs";
import { DISTRICT_PALETTES, LIGHTING_ROLES, resolveSceneGrade } from "../city-atlas/atmosphere/grades.mjs";

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const CAPABILITY_LIST = [
  {
    id: "color-grading",
    category: "lighting",
    label: "District Physical Color Grading",
    cost: 1,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Sky-segmented and architectural color-temperature grading for dawn, day, dusk, night, rain, and snow.",
    params: {
      intensity: { type: "number", min: 0, max: 1, default: 0.78 },
      season: { type: "enum", values: ["neutral", "spring", "summer", "autumn", "winter"], default: "neutral" },
    },
  },
  {
    id: "aerial-depth",
    category: "depth",
    label: "Three-Plane Atmospheric Perspective",
    cost: 2,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Far-horizon Rayleigh haze, midground depth separation, and camera-coupled micro-parallax keeping windows locked 1.000x.",
    params: {
      strength: { type: "number", min: 0, max: 1, default: 0.65 },
      parallax: { type: "boolean", default: true },
    },
  },
  {
    id: "emissive-windows",
    category: "lighting",
    label: "Texture-Modulated Emissive Architecture",
    cost: 2,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Warm interior window apertures, lanterns, doors, and ground light spill preserving architectural mullions and brushwork.",
    params: {
      role: {
        type: "enum",
        values: ["hearth-amber", "scholarly-gold", "furnace-ember", "astronomical-brass", "harbor-beacon"],
        default: "hearth-amber",
      },
      intensity: { type: "number", min: 0, max: 1, default: 0.85 },
      spill: { type: "boolean", default: true },
    },
  },
  {
    id: "directional-rim",
    category: "lighting",
    label: "Solar & Lunar Directional Rim",
    cost: 1,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Directional warm golden-hour rim or cool lunar edge illumination honoring each district's solar azimuth.",
    params: {
      azimuthDeg: { type: "number", min: 0, max: 360, default: 248 },
      intensity: { type: "number", min: 0, max: 1, default: 0.6 },
    },
  },
  {
    id: "crepuscular-shafts",
    category: "lighting",
    label: "Crepuscular Light Shafts",
    cost: 3,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Subtle angled sunbeams or lunar shafts drifting softly through high-altitude air at dawn, dusk, or clear haze.",
    params: {
      intensity: { type: "number", min: 0, max: 1, default: 0.45 },
      spread: { type: "number", min: 0.2, max: 1, default: 0.55 },
    },
  },
  {
    id: "cloud-shadows",
    category: "atmosphere",
    label: "Drifting Cloud Shadows",
    cost: 3,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Slow, large-scale cloud shadow bands gliding gently across rooftops and hillsides in daylight and dusk.",
    params: {
      coverage: { type: "number", min: 0, max: 1, default: 0.35 },
      speed: { type: "number", min: 0.1, max: 2, default: 0.6 },
    },
  },
  {
    id: "depth-fog",
    category: "atmosphere",
    label: "Depth-Aware Valley & Harbor Mist",
    cost: 2,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Layered valley, canal, and harbor fog bands respecting scene elevation and atmospheric visibility.",
    params: {
      density: { type: "number", min: 0, max: 1, default: 0.45 },
      drift: { type: "boolean", default: true },
    },
  },
  {
    id: "precipitation-rain",
    category: "weather",
    label: "Wind-Angled Rain & Wet Reflections",
    cost: 4,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Dual-depth wind-angled rain sheets paired with darkened stone response and elongated specular courtyard reflections.",
    params: {
      intensity: { type: "number", min: 0.1, max: 1, default: 0.7 },
      windSpeed: { type: "number", min: 0, max: 30, default: 8 },
      wetReflections: { type: "boolean", default: true },
    },
  },
  {
    id: "precipitation-snow",
    category: "weather",
    label: "Drifting Snow & Eave Frost",
    cost: 4,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Dual-depth drifting snowflakes combined with selective horizontal frost lines along measured roofs, eaves, and steps.",
    params: {
      intensity: { type: "number", min: 0.1, max: 1, default: 0.65 },
      frostAccumulation: { type: "number", min: 0, max: 1, default: 0.75 },
    },
  },
  {
    id: "astronomical-sky",
    category: "atmosphere",
    label: "Clear-Sky Starfield & Meteor Glint",
    cost: 2,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Sky-polygon-clipped starfield with subtle astronomical clarity and rare deterministic high-altitude meteor glints.",
    params: {
      clarity: { type: "number", min: 0, max: 1, default: 0.85 },
      meteorGlint: { type: "boolean", default: true },
    },
  },
  {
    id: "water-shimmer",
    category: "surface",
    label: "Segmented Water Reflections & Ripples",
    cost: 3,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Perspective-bounded ripple highlights and lantern reflection streaks clipped to harbor, canal, pool, and fountain polygons.",
    params: {
      chop: { type: "number", min: 0, max: 1, default: 0.55 },
      specularIntensity: { type: "number", min: 0, max: 1, default: 0.7 },
    },
  },
  {
    id: "foliage-breeze",
    category: "life",
    label: "Wind-Responsive Canopy Shimmer",
    cost: 2,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Subtle breeze rustle highlights and seasonal tinting over verified maple, olive, jacaranda, cypress, and garden canopies.",
    params: {
      windSpeed: { type: "number", min: 0, max: 30, default: 6 },
      seasonalTint: { type: "boolean", default: true },
    },
  },
  {
    id: "smoke-steam",
    category: "atmosphere",
    label: "Chimney Smoke & Thermal Steam Plumes",
    cost: 3,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Deterministic rising smoke and thermal bathhouse steam wisps anchored to measured chimneys, forges, and hot springs.",
    params: {
      density: { type: "number", min: 0.1, max: 1, default: 0.6 },
      windSpeed: { type: "number", min: 0, max: 30, default: 5 },
    },
  },
  {
    id: "fire-flicker",
    category: "life",
    label: "Hearth & Brazier Fire Flicker",
    cost: 3,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Organic warm-flame luminosity modulation and optional cooling foundry micro-embers anchored to real fire cavities.",
    params: {
      intensity: { type: "number", min: 0.1, max: 1, default: 0.75 },
      embers: { type: "boolean", default: false },
    },
  },
  {
    id: "landmark-life",
    category: "life",
    label: "Believable Landmark Signs of Life",
    cost: 4,
    workModeSafe: false,
    reducedMotionSafe: false,
    description: "Bounded architectural life: Harbor Fresnel lighthouse sweep, Acropolis waterfall spray, and distant gliding silhouettes.",
    params: {
      lighthouseSweep: { type: "boolean", default: true },
      waterfallSpray: { type: "boolean", default: true },
      distantBirds: { type: "boolean", default: true },
    },
  },
  {
    id: "spatial-ambience",
    category: "audio",
    label: "Camera-Coupled Spatial Ambience",
    cost: 2,
    workModeSafe: true,
    reducedMotionSafe: true,
    description: "Optional gesture-gated spatial stereo soundscape blending procedural beds with CC0/OpenAIR stems and AudioFocus ducking.",
    params: {
      profile: {
        type: "enum",
        values: [
          "city-overview",
          "hearth-home",
          "sanctum-hilltop",
          "harbor-waterfront",
          "foundry-workshop",
          "acropolis-courtyard",
          "civic-stone",
          "agora-plaza",
          "oldtown-courtyard",
          "theatre-loggia",
          "mythos-cave",
        ],
        default: "theatre-loggia",
      },
      intensity: { type: "number", min: 0, max: 1, default: 0.45 },
      spatialPan: { type: "boolean", default: true },
    },
  },
];

export const CAPABILITIES_REGISTRY = deepFreeze({
  schemaVersion: 1,
  registryId: "prometheus.atmosphere.capabilities.v1",
  engineVersion: "v4.1-wave4",
  precedence: ["accessibility", "user-mode", "per-pillar", "global-atmosphere", "scene-default"],
  tierBudgets: {
    still: 6,
    low: 12,
    high: 24,
  },
  actorCaps: {
    still: 0,
    low: 4,
    high: 12,
  },
  variants: [...WORLD_VARIANTS],
  seasons: [...WORLD_SEASONS],
  palettes: Object.keys(DISTRICT_PALETTES),
  lightingRoles: Object.keys(LIGHTING_ROLES),
  districtMotifs: {
    sanctum: "starlight-brass-veil",
    acropolis: "limestone-sunbeam-veil",
    "civic-forum": "marble-colonade-veil",
    "hearth-district": "amber-lantern-veil",
    agora: "saffron-awning-veil",
    "old-town": "terracotta-jacaranda-veil",
    theatre: "star-curtain-brazier-veil",
    "foundry-quarter": "forge-ember-smoke-veil",
    harbor: "sea-mist-beacon-veil",
  },
  audioProfiles: [
    "city-overview",
    "hearth-home",
    "sanctum-hilltop",
    "harbor-waterfront",
    "foundry-workshop",
    "acropolis-courtyard",
    "civic-stone",
    "agora-plaza",
    "oldtown-courtyard",
    "theatre-loggia",
    "mythos-cave",
  ],
  mythosContract: {
    version: 2,
    scenes: [
      "clear",
      "dawn",
      "day",
      "dusk",
      "night",
      "night-sea",
      "sea",
      "rain",
      "storm",
      "snow",
      "mist",
      "embers",
      "ash",
      "stars",
      "hearth",
    ],
    ambienceBeds: ["sea", "wind", "fire", "rain", "cave", "city", "silence"],
    backdrops: ["night-sea", "dusk", "dawn", "storm", "forest", "cavern", "desert", "frost", "void", "gold-hall"],
    lightMoods: ["warm", "cold", "eerie", "bright", "dark", "ember"],
    lightMoodParam: "tone",
    weathers: ["none", "rain", "snow", "mist", "embers", "stars", "ash"],
  },
  safety: {
    allowArbitraryCode: false,
    allowExternalUrls: false,
    allowPrivateRecords: false,
    mutatesDomainRecords: false,
    maxEffectsPerScene: 8,
    fallbackPolicy: "DES-31-MYTHOS-04-deterministic-text-fallback",
  },
  capabilities: CAPABILITY_LIST,
});

const CAPABILITY_BY_ID = new Map(CAPABILITIES_REGISTRY.capabilities.map((c) => [c.id, c]));

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf"]);
const PRIVATE_RECORD_KEYS = new Set([
  "household",
  "ledger",
  "vault",
  "records",
  "kindata",
  "private",
  "ssn",
  "email",
  "password",
  "token",
  "apikey",
  "coordinates",
  "address",
  "bankaccount",
]);
const CODE_OR_URL_RE = /(?:<script\b|javascript:|data:|https?:\/\/|\beval\s*\(|\bfunction\s*\(|=>|\bimport\s*\(|\bnew\s+Function\b)/i;

function inspectSafety(value, path = "$", depth = 0, errors = []) {
  if (depth > 6) {
    errors.push(`${path}: nesting depth exceeds safety limit`);
    return errors;
  }
  if (typeof value === "string") {
    if (value.length > 400) errors.push(`${path}: string exceeds 400 char safety limit`);
    if (CODE_OR_URL_RE.test(value)) errors.push(`${path}: arbitrary code or external URL rejected`);
    return errors;
  }
  if (typeof value === "function" || typeof value === "symbol") {
    errors.push(`${path}: executable functions and symbols are rejected`);
    return errors;
  }
  if (!value || typeof value !== "object") return errors;
  if (Array.isArray(value)) {
    if (value.length > 24) errors.push(`${path}: array exceeds 24 item safety limit`);
    value.forEach((item, i) => inspectSafety(item, `${path}[${i}]`, depth + 1, errors));
    return errors;
  }
  for (const key of Object.keys(value)) {
    if (UNSAFE_KEYS.has(key)) {
      errors.push(`${path}.${key}: prototype key rejected`);
      continue;
    }
    if (PRIVATE_RECORD_KEYS.has(key.toLowerCase())) {
      errors.push(`${path}.${key}: private or real-record key rejected`);
      continue;
    }
    inspectSafety(value[key], `${path}.${key}`, depth + 1, errors);
  }
  return errors;
}

function clampParam(spec, raw) {
  if (spec.type === "number") {
    const n = Number(raw);
    if (!Number.isFinite(n)) return spec.default;
    return Math.max(spec.min, Math.min(spec.max, n));
  }
  if (spec.type === "boolean") {
    return typeof raw === "boolean" ? raw : spec.default;
  }
  if (spec.type === "enum") {
    return spec.values.includes(raw) ? raw : spec.default;
  }
  return spec.default;
}

/** Return the frozen machine-readable registry object. */
export function getCapabilitiesRegistry() {
  return CAPABILITIES_REGISTRY;
}

/** Query capabilities by category, mode safety, or reduced-motion safety. */
export function listCapabilities({ category = null, workModeSafe = null, reducedMotionSafe = null } = {}) {
  return deepFreeze(
    CAPABILITIES_REGISTRY.capabilities.filter((cap) => {
      if (category && cap.category !== category) return false;
      if (typeof workModeSafe === "boolean" && cap.workModeSafe !== workModeSafe) return false;
      if (typeof reducedMotionSafe === "boolean" && cap.reducedMotionSafe !== reducedMotionSafe) return false;
      return true;
    })
  );
}

/** Compact deterministic summary string suitable for Mythos / AI tool-use prompts. */
export function describeCapabilitiesForPrompt({ perfTier = "high", mode = "explore" } = {}) {
  const tier = CAPABILITIES_REGISTRY.tierBudgets[perfTier] ? perfTier : "high";
  const budget = CAPABILITIES_REGISTRY.tierBudgets[tier];
  const filtered = CAPABILITIES_REGISTRY.capabilities.filter((c) => (mode === "work" ? c.workModeSafe : true));
  const lines = [
    `Registry: ${CAPABILITIES_REGISTRY.registryId} (${CAPABILITIES_REGISTRY.engineVersion})`,
    `Mode: ${mode} | Tier: ${tier} (cost budget <= ${budget}, max effects <= ${CAPABILITIES_REGISTRY.safety.maxEffectsPerScene})`,
    `Variants: ${CAPABILITIES_REGISTRY.variants.join(", ")} | Seasons: ${CAPABILITIES_REGISTRY.seasons.join(", ")}`,
    "Supported capabilities:",
    ...filtered.map((c) => `- ${c.id} [${c.category}, cost=${c.cost}, workSafe=${c.workModeSafe}, rmSafe=${c.reducedMotionSafe}]: ${c.description}`),
  ];
  return lines.join("\n");
}

/** Validate a scene composition request before rendering; returns { ok, errors, warnings, unsupportedCapabilities }. */
export function validateSceneCompositionRequest(request) {
  const errors = [];
  const warnings = [];
  const unsupportedCapabilities = [];

  if (!request || typeof request !== "object" || Array.isArray(request)) {
    return deepFreeze({ ok: false, errors: ["Request must be a plain object"], warnings, unsupportedCapabilities });
  }

  inspectSafety(request, "$", 0, errors);

  if (request.variant != null && !WORLD_VARIANTS.includes(request.variant)) {
    errors.push(`Unsupported variant '${request.variant}'`);
  }
  if (request.season != null && !WORLD_SEASONS.includes(request.season)) {
    errors.push(`Unsupported season '${request.season}'`);
  }
  if (request.palette != null && !CAPABILITIES_REGISTRY.palettes.includes(request.palette)) {
    errors.push(`Unsupported palette '${request.palette}'`);
  }

  const rawEffects = Array.isArray(request.effects) ? request.effects : [];
  if (rawEffects.length > CAPABILITIES_REGISTRY.safety.maxEffectsPerScene) {
    warnings.push(`Requested ${rawEffects.length} effects; capped at ${CAPABILITIES_REGISTRY.safety.maxEffectsPerScene}`);
  }

  for (const item of rawEffects) {
    const id = typeof item === "string" ? item : item && typeof item.id === "string" ? item.id : null;
    if (!id) {
      errors.push("Each effect entry must be a capability ID string or { id, params } object");
      continue;
    }
    if (!CAPABILITY_BY_ID.has(id)) {
      unsupportedCapabilities.push(id);
      warnings.push(`Unsupported capability '${id}' will degrade to DES-31-MYTHOS-04 deterministic text fallback`);
    }
  }

  return deepFreeze({
    ok: errors.length === 0,
    errors,
    warnings,
    unsupportedCapabilities,
  });
}

function buildDeterministicTextFallback({ sceneId, variant, season, unsupported, strippedByMode, trimmedByBudget }) {
  const parts = [];
  if (unsupported.length) {
    const formatted = unsupported.map((id) => String(id).replace(/[^a-z0-9_-]/gi, " ").replace(/[-_]+/g, " ").trim()).join(", ");
    parts.push(`Narrated atmospheric cue (${sceneId}, ${variant}/${season}): ${formatted} rendered as scene prose rather than unsupported runtime shader.`);
  }
  if (strippedByMode.length) {
    parts.push(`Calmed for accessibility/work mode: ${strippedByMode.join(", ")} held still.`);
  }
  if (trimmedByBudget.length) {
    parts.push(`Trimmed to stay within device performance budget: ${trimmedByBudget.join(", ")}.`);
  }
  return parts.join(" ");
}

/**
 * Compose a safe, bounded, render-ready dynamic scene plan from a Mythos / AI request
 * and the current read-only WorldSnapshotV1.
 * Never mutates WorldDirector, preferences, or real domain records.
 */
export function composeDynamicScene(request, worldSnapshot = null, options = {}) {
  const validation = validateSceneCompositionRequest(request);
  const sceneId = typeof request?.sceneId === "string" && getSceneProfile(request.sceneId) ? request.sceneId : "mythos";
  const profile = getSceneProfile(sceneId);
  const fictional = request?.fictional !== false;

  if (!validation.ok) {
    return deepFreeze({
      ok: false,
      fictional,
      mutatesWorldState: false,
      mutatesDomainRecords: false,
      sceneId,
      errors: validation.errors,
      warnings: validation.warnings,
      unsupportedCapabilities: validation.unsupportedCapabilities,
      effects: [],
      grade: null,
      textFallback: `Scene composition rejected safely (${validation.errors[0]}). Falling back to calm static prose.`,
    });
  }

  // Protected private thresholds stay neutral unconditionally
  if (profile && profile.privacy === "neutral-private-threshold") {
    return deepFreeze({
      ok: true,
      fictional,
      mutatesWorldState: false,
      mutatesDomainRecords: false,
      sceneId,
      privacy: profile.privacy,
      effectiveTier: "still",
      effectiveMode: "work",
      animated: false,
      budgetUsed: 0,
      budgetLimit: 0,
      maxActors: 0,
      effects: [],
      unsupportedCapabilities: validation.unsupportedCapabilities,
      strippedEffects: [],
      trimmedEffects: [],
      warnings: ["Protected private threshold remains neutral-private-threshold"],
      grade: null,
      worldOverride: null,
      textFallback: "Protected private threshold remains visually calm and neutral.",
    });
  }

  // Normative V4.1 precedence: Accessibility > User Mode > Per-Pillar > Global > Scene Default
  const reducedMotion = Boolean(worldSnapshot?.reducedMotion || options.reducedMotion);
  const ambienceOff = worldSnapshot?.ambience === "off" || options.ambience === "off";
  const userMode = worldSnapshot?.mode === "work" || options.mode === "work" ? "work" : "explore";
  const requestedTier = options.perfTier || worldSnapshot?.perfTier || "high";
  const effectiveTier = reducedMotion || ambienceOff ? "still" : CAPABILITIES_REGISTRY.tierBudgets[requestedTier] ? requestedTier : "high";
  const budgetLimit = ambienceOff ? 0 : CAPABILITIES_REGISTRY.tierBudgets[effectiveTier];
  const maxActors = reducedMotion || ambienceOff || userMode === "work" ? 0 : CAPABILITIES_REGISTRY.actorCaps[effectiveTier];
  const intensityCap = ambienceOff ? 0 : userMode === "work" ? 0.35 : 0.92;

  const variant = request.variant || worldSnapshot?.variant || "dusk";
  const phase = request.phase || (variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant);
  const season = request.season || worldSnapshot?.season || "neutral";
  const paletteId = request.palette || profile?.paletteId || "theatre";
  const grade = resolveSceneGrade(paletteId, variant, phase, season);

  const rawEffects = Array.isArray(request.effects) && request.effects.length
    ? request.effects.slice(0, CAPABILITIES_REGISTRY.safety.maxEffectsPerScene)
    : ["color-grading", "aerial-depth", "emissive-windows"];

  const accepted = [];
  const unsupported = [];
  const strippedByMode = [];
  const trimmedByBudget = [];
  const seen = new Set();
  let budgetUsed = 0;

  for (const item of rawEffects) {
    const id = typeof item === "string" ? item : item.id;
    const rawParams = typeof item === "object" && item && item.params && typeof item.params === "object" ? item.params : {};
    if (seen.has(id)) continue;
    seen.add(id);

    const cap = CAPABILITY_BY_ID.get(id);
    if (!cap) {
      unsupported.push(id);
      continue;
    }
    if (ambienceOff) {
      strippedByMode.push(id);
      continue;
    }
    if (reducedMotion && !cap.reducedMotionSafe) {
      strippedByMode.push(id);
      continue;
    }
    if (userMode === "work" && !cap.workModeSafe) {
      strippedByMode.push(id);
      continue;
    }
    if (budgetUsed + cap.cost > budgetLimit) {
      trimmedByBudget.push(id);
      continue;
    }

    const sanitizedParams = {};
    for (const [pk, spec] of Object.entries(cap.params)) {
      let val = clampParam(spec, rawParams[pk]);
      if (pk === "intensity" && typeof val === "number") {
        val = Math.min(val, intensityCap);
      }
      sanitizedParams[pk] = val;
    }

    budgetUsed += cap.cost;
    accepted.push({
      id: cap.id,
      category: cap.category,
      cost: cap.cost,
      params: sanitizedParams,
    });
  }

  const hasEffect = (id) => accepted.some((e) => e.id === id);
  const paramOf = (id, key, fallback) => accepted.find((e) => e.id === id)?.params?.[key] ?? fallback;

  const animated = !reducedMotion && !ambienceOff && effectiveTier !== "still" && userMode !== "work";

  // Build an isolated read-only WorldSnapshot-compatible render override scoped to this scene
  const worldOverride = {
    schemaVersion: 1,
    fictional,
    variant,
    phase,
    season,
    mode: userMode,
    ambience: ambienceOff ? "off" : userMode === "work" ? "quiet" : "immersive",
    reducedMotion,
    perfTier: effectiveTier,
    intensity: Math.min(intensityCap, paramOf("color-grading", "intensity", 0.78)),
    wind: {
      speedKt: paramOf("precipitation-rain", "windSpeed", paramOf("foliage-breeze", "windSpeed", paramOf("smoke-steam", "windSpeed", 6))),
      directionDeg: paramOf("directional-rim", "azimuthDeg", 248),
    },
    cloudCoverage: hasEffect("cloud-shadows") ? paramOf("cloud-shadows", "coverage", 0.4) : variant === "rain" ? 0.85 : 0.25,
    visibilityKm: hasEffect("depth-fog") ? Math.max(1.5, 14 * (1 - paramOf("depth-fog", "density", 0.45))) : 14,
    precipitation: {
      kind: hasEffect("precipitation-snow") || variant === "snow" ? "snow" : hasEffect("precipitation-rain") || variant === "rain" ? "rain" : "none",
      intensity: hasEffect("precipitation-snow")
        ? paramOf("precipitation-snow", "intensity", 0.65)
        : hasEffect("precipitation-rain")
          ? paramOf("precipitation-rain", "intensity", 0.7)
          : variant === "rain" || variant === "snow"
            ? 0.55
            : 0,
    },
    weather: { provenance: "fallback", label: fictional ? "Mythos Story Scene" : "Composed Scene" },
    enabledCapabilities: accepted.map((e) => e.id),
    maxActors,
  };

  const textFallback = buildDeterministicTextFallback({
    sceneId,
    variant,
    season,
    unsupported,
    strippedByMode,
    trimmedByBudget,
  });

  return deepFreeze({
    ok: true,
    fictional,
    mutatesWorldState: false,
    mutatesDomainRecords: false,
    sceneId,
    paletteId,
    variant,
    phase,
    season,
    effectiveTier,
    effectiveMode: userMode,
    animated,
    budgetUsed,
    budgetLimit,
    maxActors,
    effects: accepted,
    unsupportedCapabilities: unsupported,
    strippedEffects: strippedByMode,
    trimmedEffects: trimmedByBudget,
    warnings: validation.warnings,
    grade,
    worldOverride,
    textFallback: textFallback || null,
  });
}

export const MYTHOS_BACKDROP_PALETTES = deepFreeze({
  // Canonical Duet PR #85 / R13 (`722d275f`) backdrop.scene v2 palettes
  "night-sea": { palette: "harbor", variant: "night" },
  dusk: { palette: "theatre", variant: "dusk" },
  dawn: { palette: "sanctum", variant: "dawn" },
  storm: { palette: "harbor", variant: "rain" },
  forest: { palette: "oldtown", variant: "dawn" },
  cavern: { palette: "foundry", variant: "night" },
  desert: { palette: "agora", variant: "day" },
  frost: { palette: "sanctum", variant: "snow" },
  void: { palette: "sanctum", variant: "night" },
  "gold-hall": { palette: "acropolis", variant: "dusk" },
  // Legacy & alias palettes
  default: { palette: "theatre", variant: "dusk" },
  ember: { palette: "foundry", variant: "night" },
  sea: { palette: "harbor", variant: "dusk" },
  stone: { palette: "acropolis", variant: "day" },
  night: { palette: "sanctum", variant: "night" },
  gold: { palette: "agora", variant: "dusk" },
  blood: { palette: "theatre", variant: "night" },
});

export const MYTHOS_LIGHT_MOODS = deepFreeze({
  warm: { role: "hearth-amber", variantHint: "dusk", intensity: 0.78 },
  cold: { role: "astronomical-brass", variantHint: "night", intensity: 0.68 },
  eerie: { role: "harbor-beacon", variantHint: "night", intensity: 0.64 },
  bright: { role: "scholarly-gold", variantHint: "day", intensity: 0.74 },
  dark: { role: "astronomical-brass", variantHint: "night", intensity: 0.56 },
  ember: { role: "furnace-ember", variantHint: "night", intensity: 0.82 },
});

export const MYTHOS_WEATHERS = deepFreeze({
  none: { variantOverride: null, effects: [] },
  rain: { variantOverride: "rain", effects: ["precipitation-rain", "depth-fog"] },
  snow: { variantOverride: "snow", effects: ["precipitation-snow"] },
  mist: { variantOverride: null, effects: ["depth-fog"] },
  embers: { variantOverride: null, effects: ["fire-flicker", "smoke-steam"] },
  stars: { variantOverride: "night", effects: ["astronomical-sky"] },
  ash: { variantOverride: null, effects: ["depth-fog", "smoke-steam"] },
});

const MYTHOS_SCENE_TO_BACKDROP = deepFreeze({
  clear: { variant: "day", palette: "theatre" },
  dawn: { variant: "dawn", palette: "sanctum" },
  day: { variant: "day", palette: "agora" },
  dusk: { variant: "dusk", palette: "theatre" },
  night: { variant: "night", palette: "sanctum" },
  "night-sea": { variant: "night", palette: "harbor" },
  sea: { variant: "dusk", palette: "harbor" },
  rain: { variant: "rain", palette: "harbor" },
  storm: { variant: "rain", palette: "harbor" },
  snow: { variant: "snow", palette: "sanctum" },
  mist: { variant: "dawn", palette: "oldtown" },
  embers: { variant: "night", palette: "foundry" },
  ash: { variant: "dusk", palette: "foundry" },
  stars: { variant: "night", palette: "sanctum" },
  hearth: { variant: "dusk", palette: "hearth" },
});

const MYTHOS_BED_MAP = deepFreeze({
  sea: "harbor-waterfront",
  wind: "sanctum-hilltop",
  fire: "hearth-home",
  rain: "harbor-waterfront",
  cave: "mythos-cave",
  city: "city-overview",
  silence: "silent",
});

/**
 * Translate Duet PR #85 Mythos v2 turn cues (`atmosphere.scene`, `sound.ambience`, `backdrop.scene`,
 * `light.mood`, `light.candle`, `weather`) into a strictly isolated fictional scene composition
 * and bounded audio bed specification. Never reads real weather or device location and never
 * mutates WorldDirector preferences or domain records.
 */
export function translateMythosTurnCues(cues, worldSnapshot = null, options = {}) {
  const errors = [];
  inspectSafety(cues, "$", 0, errors);
  if (errors.length) {
    return deepFreeze({
      ok: false,
      fictional: true,
      source: "fictional",
      mutatesWorldState: false,
      mutatesDomainRecords: false,
      errors,
      composition: null,
      scenePreset: "",
      ambience: { active: false, bed: "silence", audioProfile: "silent", level: 0, owner: "mythos" },
      textFallback: `Mythos cues rejected safely (${errors[0]}).`,
    });
  }

  const knownCueCaps = new Set([
    "atmosphere.scene",
    "backdrop.scene",
    "light.mood",
    "light.candle",
    "weather",
    "sound.ambience",
  ]);
  const droppedCapabilities = [];
  const cueMap = Object.create(null);
  if (Array.isArray(cues)) {
    for (const entry of cues) {
      if (!entry || typeof entry !== "object") continue;
      const cap = typeof entry.cap === "string" ? entry.cap : typeof entry.id === "string" ? entry.id : "";
      if (!cap) continue;
      if (!knownCueCaps.has(cap)) droppedCapabilities.push(cap);
      else cueMap[cap] = entry.args && typeof entry.args === "object" ? entry.args : entry;
    }
  } else if (cues && typeof cues === "object") {
    for (const [k, v] of Object.entries(cues)) {
      if (!knownCueCaps.has(k)) droppedCapabilities.push(k);
      else cueMap[k] = v;
    }
  }

  const sceneCue = cueMap["atmosphere.scene"] || null;
  const backdropCue = cueMap["backdrop.scene"] || null;
  const moodCue = cueMap["light.mood"] || null;
  const candleCue = cueMap["light.candle"] || null;
  const weatherCue = cueMap.weather || null;
  const audioCue = cueMap["sound.ambience"] || null;

  const scenePreset = typeof sceneCue?.preset === "string" ? sceneCue.preset.trim().toLowerCase() : "";
  const backdropKey = typeof backdropCue?.palette === "string"
    ? backdropCue.palette.trim().toLowerCase()
    : typeof backdropCue?.scene === "string"
      ? backdropCue.scene.trim().toLowerCase()
      : typeof backdropCue === "string"
        ? backdropCue.trim().toLowerCase()
        : "";
  const backdropGlow = Number.isFinite(Number(backdropCue?.glow)) ? Math.max(0, Math.min(1, Number(backdropCue.glow))) : null;
  const moodKey = typeof moodCue?.tone === "string"
    ? moodCue.tone.trim().toLowerCase()
    : typeof moodCue?.mood === "string"
      ? moodCue.mood.trim().toLowerCase()
      : typeof moodCue === "string"
        ? moodCue.trim().toLowerCase()
        : "";
  const weatherKey = typeof weatherCue?.kind === "string"
    ? weatherCue.kind.trim().toLowerCase()
    : typeof weatherCue?.weather === "string"
      ? weatherCue.weather.trim().toLowerCase()
      : typeof weatherCue === "string"
        ? weatherCue.trim().toLowerCase()
        : "none";

  const sceneSpec = MYTHOS_SCENE_TO_BACKDROP[scenePreset] || null;
  const backdropSpec = MYTHOS_BACKDROP_PALETTES[backdropKey] || null;
  const moodSpec = MYTHOS_LIGHT_MOODS[moodKey] || null;
  const weatherSpec = MYTHOS_WEATHERS[weatherKey] || MYTHOS_WEATHERS.none;
  if (weatherKey && weatherKey !== "none" && !Object.prototype.hasOwnProperty.call(MYTHOS_WEATHERS, weatherKey)) {
    droppedCapabilities.push(`weather:${weatherKey}`);
  }

  const palette = backdropSpec?.palette || sceneSpec?.palette || "theatre";
  const variant = weatherSpec.variantOverride || sceneSpec?.variant || backdropSpec?.variant || moodSpec?.variantHint || "dusk";
  const intensity = Number.isFinite(Number(sceneCue?.intensity))
    ? Math.max(0, Math.min(1, Number(sceneCue.intensity)))
    : backdropGlow !== null
      ? Math.max(0.25, backdropGlow)
      : moodSpec?.intensity ?? 0.72;
  const candleWarmth = Number.isFinite(Number(candleCue?.warmth))
    ? Math.max(0, Math.min(1, Number(candleCue.warmth)))
    : 0;
  const weatherStrength = Number.isFinite(Number(weatherCue?.strength))
    ? Math.max(0.1, Math.min(1, Number(weatherCue.strength)))
    : 0.65;

  const effects = [
    { id: "color-grading", params: { intensity } },
    { id: "aerial-depth", params: { strength: 0.6 } },
    {
      id: "emissive-windows",
      params: {
        role: moodSpec?.role || (candleWarmth > 0.4 ? "hearth-amber" : "scholarly-gold"),
        intensity: Math.max(0.45, Math.min(1, candleWarmth || intensity)),
      },
    },
  ];

  if (candleWarmth > 0.25) {
    effects.push({ id: "fire-flicker", params: { intensity: candleWarmth, embers: moodKey === "ember" } });
  }
  for (const fx of weatherSpec.effects) {
    if (fx === "precipitation-rain" || fx === "precipitation-snow") {
      effects.push({ id: fx, params: { intensity: weatherStrength } });
    } else if (fx === "depth-fog") {
      effects.push({ id: fx, params: { density: weatherStrength } });
    } else if (fx === "fire-flicker") {
      effects.push({ id: fx, params: { intensity: weatherStrength, embers: true } });
    } else {
      effects.push({ id: fx, params: {} });
    }
  }

  // Isolate Mythos fictional world from real-world weather & variant by passing only accessibility/mode/tier bounds!
  const boundedSnap = worldSnapshot
    ? {
        reducedMotion: Boolean(worldSnapshot.reducedMotion || worldSnapshot.motionAllowed === false),
        mode: worldSnapshot.mode === "work" ? "work" : worldSnapshot.mode === "scene-free" ? "scene-free" : "explore",
        ambience: worldSnapshot.ambience === "off" || worldSnapshot.mode === "scene-free" ? "off" : worldSnapshot.ambience,
        perfTier: worldSnapshot.tier || worldSnapshot.perfTier || "high",
      }
    : null;

  const composition = composeDynamicScene(
    {
      sceneId: "mythos",
      fictional: true,
      variant,
      palette,
      season: "neutral",
      effects,
    },
    boundedSnap,
    options
  );

  const rawBed = typeof audioCue?.bed === "string" ? audioCue.bed.trim().toLowerCase() : "silence";
  const bed = Object.prototype.hasOwnProperty.call(MYTHOS_BED_MAP, rawBed) ? rawBed : "silence";
  const isOff = boundedSnap?.ambience === "off" || boundedSnap?.mode === "scene-free";
  const isWork = boundedSnap?.mode === "work";
  const rawLevel = Number.isFinite(Number(audioCue?.level)) ? Math.max(0, Math.min(1, Number(audioCue.level))) : bed === "silence" ? 0 : 0.45;
  const level = bed === "silence" || isOff ? 0 : +(rawLevel * (isWork ? 0.35 : 1.0)).toFixed(3);

  const ambience = deepFreeze({
    active: level > 0 && MYTHOS_BED_MAP[bed] !== "silent",
    bed,
    audioProfile: level > 0 ? MYTHOS_BED_MAP[bed] : "silent",
    level,
    owner: "mythos",
  });

  const allDropped = [...droppedCapabilities, ...(composition.unsupportedCapabilities || [])];
  const honesty = deepFreeze({
    renderedEffects: (composition.effects || []).map((e) => e.id),
    droppedCapabilities: allDropped,
    fallbackUsed: allDropped.length > 0 || Boolean(composition.textFallback),
    pretendedUnsupported: false,
  });

  return deepFreeze({
    ok: composition.ok,
    fictional: true,
    source: "fictional",
    mutatesWorldState: false,
    mutatesDomainRecords: false,
    scenePreset: scenePreset || backdropKey || weatherKey || "dusk",
    backdrop: backdropKey || "dusk",
    lightMood: moodKey || "warm",
    fictionalWeather: weatherKey in MYTHOS_WEATHERS ? weatherKey : "none",
    composition,
    ambience,
    honesty,
    textFallback:
      allDropped.length > 0
        ? `Unsupported cues dropped honestly (${allDropped.join(", ")}). ${composition.textFallback || ""}`.trim()
        : composition.textFallback,
  });
}

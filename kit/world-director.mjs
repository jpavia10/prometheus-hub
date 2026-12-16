/* Prometheus Renaissance V4.1 — Shared World-State Director & Contract (§4.1, §4.2)
 * Single authoritative presentation state for all 94 planned environments.
 * - Capability-separated: scenes receive only a frozen WorldReader ({ snapshot, subscribe }).
 * - Shell controller privately holds ShellPreferences (setPreferences with expectedRev).
 * - Weather provenance is strictly honest: actual (<=60 min), stale (>60 min with timestamp),
 *   fallback (offline/missing), artistic (explicit preview/override), or fictional (Mythos-scoped).
 * - Zero personal records, zero network calls, zero Kairos/Aether domain mutations.
 */

export const WORLD_VARIANTS = Object.freeze(["dawn", "day", "dusk", "night", "rain", "snow"]);
export const WORLD_PHASES = Object.freeze(["dawn", "day", "dusk", "night"]);
export const WORLD_SEASONS = Object.freeze(["spring", "summer", "autumn", "winter", "neutral"]);
export const WORLD_WEATHERS = Object.freeze(["clear", "cloudy", "rain", "snow", "fog", "unknown"]);
export const WORLD_SOURCES = Object.freeze(["actual", "stale", "fallback", "artistic", "fictional"]);
export const WORLD_TIERS = Object.freeze(["still", "low", "high"]);
export const WORLD_MODES = Object.freeze(["explore", "work", "rest", "scene-free"]);
export const WORLD_AMBIENCES = Object.freeze(["off", "quiet", "immersive", "custom"]);
export const WORLD_TIME_MODES = Object.freeze(["real", "preview", "fixed", "fictional"]);
export const PILLAR_OVERRIDES = Object.freeze(["inherit", "off", "quiet", "immersive", "custom"]);

export const PREFERENCES_STORAGE_KEY = "prometheus.world.preferences.v1";
export const PREFERENCES_BACKUP_KEY = "prometheus.world.preferences.backup.v1";
export const DEFAULT_WEATHER_FRESH_MS = 60 * 60 * 1000; // 60 min V4.1 §4.1 ceiling
export const DEFAULT_PREVIEW_IDLE_MS = 30 * 60 * 1000; // 30 min preview expiry
export const MAX_EMIT_INTERVAL_MS = 250; // Coalesce semantic updates to <= 4/s

export const KNOWN_EFFECT_IDS = Object.freeze([
  "window",
  "air",
  "precipitation",
  "water",
  "fog",
  "foliage",
  "stars",
  "particles",
  "steam",
  "pulse",
  "depth",
  "cloud-shadows",
  "signs-of-life",
]);

const TIER_RANK = Object.freeze({ still: 0, low: 1, high: 2 });
const AMBIENCE_RANK = Object.freeze({ off: 0, quiet: 1, immersive: 2, custom: 3 });

function clamp(n, lo, hi) {
  const v = Number(n);
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) deepFreeze(value[i]);
    } else {
      for (const k of Object.keys(value)) deepFreeze(value[k]);
    }
    Object.freeze(value);
  }
  return value;
}

/** Deterministic uint32 seed from stable public identifiers only (zero occupancy/private data). */
export function computeDeterministicSeed(sceneId, seedDay, profileId = "v1") {
  const input = `prometheus.world.seed.v1|${String(sceneId || "city")}|${String(seedDay || "1970-01-01")}|${String(profileId || "v1")}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Validate IANA timezone string without throwing; fallback to 'UTC'. */
export function normalizeZone(zone) {
  if (typeof zone !== "string" || !zone.trim() || zone.length > 64) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(0);
    return zone;
  } catch {
    return "UTC";
  }
}

/** Resolve civil YYYY-MM-DD, local hour, solar elevation estimate, and V4.1 phase in selected zone. */
export function resolveCivilClock(instantMs, zone = "UTC", solarBands = null) {
  const ms = Number.isFinite(instantMs) ? instantMs : Date.now();
  const safeZone = normalizeZone(zone);
  const d = new Date(ms);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const map = Object.create(null);
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute) || 0;
  const second = Number(map.second) || 0;
  const hourFloat = hour + minute / 60 + second / 3600;
  const seedDay = `${map.year}-${map.month}-${map.day}`;

  let phase;
  if (
    solarBands &&
    Number.isFinite(solarBands.sunriseHour) &&
    Number.isFinite(solarBands.sunsetHour) &&
    solarBands.sunsetHour > solarBands.sunriseHour + 2
  ) {
    const rise = solarBands.sunriseHour;
    const set = solarBands.sunsetHour;
    if (hourFloat >= rise - 1.0 && hourFloat < rise + 1.5) phase = "dawn";
    else if (hourFloat >= rise + 1.5 && hourFloat < set - 1.25) phase = "day";
    else if (hourFloat >= set - 1.25 && hourFloat < set + 1.25) phase = "dusk";
    else phase = "night";
  } else {
    // Normative V4.1 §4.1 neutral bands: dawn 05:00–07:59, day 08:00–16:59, dusk 17:00–19:59, night 20:00–04:59
    if (hour >= 5 && hour < 8) phase = "dawn";
    else if (hour >= 8 && hour < 17) phase = "day";
    else if (hour >= 17 && hour < 20) phase = "dusk";
    else phase = "night";
  }

  // Smooth aesthetic solar elevation curve (-35 deg midnight .. +62 deg solar noon)
  const solarElevationDeg = +(-35 + 97 * Math.max(0, Math.sin(((hourFloat - 6) / 24) * Math.PI * 2))).toFixed(1);
  return Object.freeze({
    seedDay,
    zone: safeZone,
    hour,
    minute,
    hourFloat: +hourFloat.toFixed(4),
    phase,
    solarElevationDeg,
  });
}

/** Resolve season from civil YYYY-MM-DD (northern convention default per V4.1 §4.1; never requires location). */
export function resolveSeason(seedDay, { hemisphere = "north", override = null } = {}) {
  if (override && WORLD_SEASONS.includes(override)) return override;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(seedDay || ""));
  if (!m) return "neutral";
  const month = Number(m[2]);
  let season;
  if (month >= 3 && month <= 5) season = "spring";
  else if (month >= 6 && month <= 8) season = "summer";
  else if (month >= 9 && month <= 11) season = "autumn";
  else season = "winter";
  if (hemisphere === "south") {
    const flip = { spring: "autumn", summer: "winter", autumn: "spring", winter: "summer" };
    return flip[season] || "neutral";
  }
  return season;
}

const WMO_WEATHER_CLASS = Object.freeze({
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
  95: "rain",
  96: "rain",
  99: "rain",
});

function parseEpochMs(val) {
  if (Number.isFinite(val) && val >= 0) return val;
  if (typeof val === "string" && val.trim()) {
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return null;
}

const AETHER_CONDITION_MAP = Object.freeze({
  clear: "clear",
  sunny: "clear",
  fair: "clear",
  cloudy: "cloudy",
  overcast: "cloudy",
  partly_cloudy: "cloudy",
  "partly-cloudy": "cloudy",
  rain: "rain",
  drizzle: "rain",
  showers: "rain",
  storm: "rain",
  thunderstorm: "rain",
  snow: "snow",
  sleet: "snow",
  blizzard: "snow",
  fog: "fog",
  mist: "fog",
  haze: "fog",
  unknown: "unknown",
});

/**
 * Qualified Aether weather input adapter (V4.1 §02-AETHER).
 * Accepts ChatGPT's Aether qualified observation snapshot or legacy prom.deck.wx cache,
 * strips ALL private geospatial/location/station fields (lat, lon, coords, stationName, address, zip),
 * rejects forecast payloads (`isForecast: true`) from claiming `source: "actual"`,
 * and enforces `min(60 min, expiresAt - observedAt)` freshness honesty. Zero network calls.
 */
export function normalizeAetherObservation(raw, { nowMs = Date.now(), maxFreshMs = DEFAULT_WEATHER_FRESH_MS } = {}) {
  if (!raw || typeof raw !== "object") {
    return adaptWeatherObservation(null, nowMs, maxFreshMs);
  }
  const isForecast =
    raw.isForecast === true ||
    raw.observationType === "forecast" ||
    String(raw.kind || "").toLowerCase() === "forecast";

  const observedAtMs =
    parseEpochMs(raw.observedAtMs) ??
    parseEpochMs(raw.observedAt) ??
    parseEpochMs(raw.fetchedAt) ??
    parseEpochMs(raw.at);

  const expiresAtMs =
    parseEpochMs(raw.expiresAtMs) ??
    parseEpochMs(raw.expiresAt);

  // Forecasts never masquerade as live observed sky; degrade to honest fallback.
  if (isForecast || observedAtMs === null) {
    return deepFreeze({
      ...adaptWeatherObservation(null, nowMs, maxFreshMs),
      isForecast,
      qualifiedActual: false,
      provider: typeof raw.provider === "string" ? raw.provider.slice(0, 48) : null,
      expiresAtMs,
    });
  }

  const rawCond = String(raw.weather || raw.condition || raw.kind || "").toLowerCase().trim();
  const mappedWeather = AETHER_CONDITION_MAP[rawCond] || (WORLD_WEATHERS.includes(rawCond) ? rawCond : undefined);

  const validForMs =
    expiresAtMs !== null && expiresAtMs > observedAtMs
      ? Math.min(maxFreshMs, expiresAtMs - observedAtMs)
      : Number.isFinite(raw.validForMs) && raw.validForMs > 0
        ? Math.min(maxFreshMs, raw.validForMs)
        : maxFreshMs;

  // Construct strictly sanitized intermediate object — never copies lat/lon/coords/stationName/address/zip/alerts
  const sanitized = {
    observedAtMs,
    validForMs,
    stale: Boolean(raw.stale) || (expiresAtMs !== null && nowMs > expiresAtMs),
    weather: mappedWeather,
    cloudCover: raw.cloudCover,
    fogDensity: raw.fogDensity,
    windSpeedKph: raw.windSpeedKph ?? (Number.isFinite(raw.windSpeedMph) ? raw.windSpeedMph * 1.60934 : undefined),
    windDirectionDeg: raw.windDirectionDeg,
    visibilityKm: raw.visibilityKm,
    precipitationIntensity: raw.precipitationIntensity,
    wetness: raw.wetness,
    snowAccumulation: raw.snowAccumulation,
    now: raw.now && typeof raw.now === "object"
      ? {
          code: raw.now.code,
          cloud: raw.now.cloud,
          wind: raw.now.wind,
          gust: raw.now.gust,
          rain: raw.now.rain,
          snow: raw.now.snow,
          snowDepth: raw.now.snowDepth,
        }
      : undefined,
  };

  const adapted = adaptWeatherObservation(sanitized, nowMs, maxFreshMs);
  return deepFreeze({
    ...adapted,
    isForecast: false,
    qualifiedActual: adapted.source === "actual",
    provider: typeof raw.provider === "string" ? raw.provider.slice(0, 48) : null,
    expiresAtMs,
  });
}

/**
 * Sanitized read-only weather adapter (V4.1 §4.1).
 * Accepts either a pre-sanitized observation, an Aether qualified snapshot, or a deck/core/weather.js `prom.deck.wx` cached object.
 * Strips coordinates, alerts, and raw text; enforces strict <= 60 min (or provider TTL) freshness.
 */
export function adaptWeatherObservation(raw, nowMs = Date.now(), maxFreshMs = DEFAULT_WEATHER_FRESH_MS) {
  const defaultAtmo = Object.freeze({
    cloudCover: 0.14,
    fogDensity: 0.06,
    windSpeedKph: 8,
    windDirectionDeg: 245,
    visibilityKm: 20,
    precipitationIntensity: 0,
    wetness: 0,
    snowAccumulation: 0,
  });

  if (!raw || typeof raw !== "object") {
    return deepFreeze({
      weather: "clear",
      source: "fallback",
      observedAtMs: null,
      freshnessMs: null,
      stale: false,
      atmosphere: defaultAtmo,
    });
  }

  if (raw.isForecast === true || raw.observationType === "forecast" || String(raw.kind || "").toLowerCase() === "forecast") {
    return deepFreeze({
      weather: "clear",
      source: "fallback",
      observedAtMs: null,
      freshnessMs: null,
      stale: false,
      atmosphere: defaultAtmo,
    });
  }

  const observedAtMs =
    parseEpochMs(raw.observedAtMs) ??
    parseEpochMs(raw.observedAt) ??
    parseEpochMs(raw.fetchedAt) ??
    parseEpochMs(raw.at);

  if (observedAtMs === null || observedAtMs < 0) {
    return deepFreeze({
      weather: "unknown",
      source: "fallback",
      observedAtMs: null,
      freshnessMs: null,
      stale: false,
      atmosphere: defaultAtmo,
    });
  }

  const expiresAtMs = parseEpochMs(raw.expiresAtMs) ?? parseEpochMs(raw.expiresAt);
  const ttlFromExpiry = expiresAtMs !== null && expiresAtMs > observedAtMs ? expiresAtMs - observedAtMs : null;
  const providerTtl =
    ttlFromExpiry !== null
      ? Math.min(maxFreshMs, ttlFromExpiry)
      : Number.isFinite(raw.validForMs) && raw.validForMs > 0
        ? Math.min(maxFreshMs, raw.validForMs)
        : maxFreshMs;
  const ageMs = nowMs - observedAtMs;
  // Reject future-dated clocks > 5 min skew as stale/unverified rather than claiming live.
  const isStale = Boolean(raw.stale) || (expiresAtMs !== null && nowMs > expiresAtMs) || ageMs > providerTtl || ageMs < -5 * 60 * 1000;

  let weather = "unknown";
  let cloudCover = 0.15;
  let fogDensity = 0.05;
  let windSpeedKph = 8;
  let windDirectionDeg = 245;
  let visibilityKm = 20;
  let precipitationIntensity = 0;
  let wetness = 0;
  let snowAccumulation = 0;

  const condKey = typeof raw.weather === "string"
    ? raw.weather.toLowerCase().trim()
    : typeof raw.condition === "string"
      ? raw.condition.toLowerCase().trim()
      : typeof raw.kind === "string"
        ? raw.kind.toLowerCase().trim()
        : "";
  const resolvedCond = AETHER_CONDITION_MAP[condKey] || (WORLD_WEATHERS.includes(condKey) ? condKey : "");

  if (resolvedCond) {
    weather = resolvedCond;
    cloudCover = clamp(raw.cloudCover ?? (weather === "cloudy" || weather === "rain" ? 0.78 : weather === "fog" ? 0.65 : 0.15), 0, 1);
    fogDensity = clamp(raw.fogDensity ?? (weather === "fog" ? 0.82 : weather === "rain" ? 0.25 : 0.06), 0, 1);
    windSpeedKph = clamp(raw.windSpeedKph ?? 10, 0, 160);
    windDirectionDeg = ((Number(raw.windDirectionDeg) || 245) % 360 + 360) % 360;
    visibilityKm = clamp(raw.visibilityKm ?? (weather === "fog" ? 1.5 : weather === "rain" ? 7 : 20), 0.1, 40);
    precipitationIntensity = clamp(raw.precipitationIntensity ?? (weather === "rain" || weather === "snow" ? 0.6 : 0), 0, 1);
    wetness = clamp(raw.wetness ?? (weather === "rain" ? 0.75 : 0), 0, 1);
    snowAccumulation = clamp(raw.snowAccumulation ?? (weather === "snow" ? 0.6 : 0), 0, 1);
  } else if (raw.now && typeof raw.now === "object") {
    // deck/core/weather.js `prom.deck.wx` shape (mph, inches, cm snowDepth, WMO code)
    const n = raw.now;
    weather = WMO_WEATHER_CLASS[n.code] || "unknown";
    cloudCover = clamp((Number(n.cloud) || 0) / 100, 0, 1);
    const windMph = Number(n.gust) || Number(n.wind) || 0;
    windSpeedKph = clamp(windMph * 1.60934, 0, 160);
    fogDensity = weather === "fog" ? 0.82 : weather === "rain" ? clamp(0.18 + cloudCover * 0.22, 0, 0.5) : clamp(cloudCover * 0.14, 0.04, 0.2);
    visibilityKm = weather === "fog" ? 1.4 : weather === "rain" ? 6.5 : weather === "snow" ? 5.0 : 20 - cloudCover * 6;
    if (weather === "rain") {
      precipitationIntensity = clamp(0.35 + (Number(n.rain) || 0) * 3.2, 0.2, 1);
      wetness = clamp(0.55 + precipitationIntensity * 0.45, 0, 1);
    } else if (weather === "snow") {
      precipitationIntensity = clamp(0.35 + (Number(n.snow) || 0) * 2.0, 0.2, 1);
      snowAccumulation = clamp(0.45 + (Number(n.snowDepth) || 0) / 18, 0.35, 1);
    } else if ((Number(n.snowDepth) || 0) > 0.5) {
      snowAccumulation = clamp((Number(n.snowDepth) || 0) / 20, 0.2, 0.9);
    }
  }

  return deepFreeze({
    weather,
    source: isStale ? "stale" : "actual",
    observedAtMs,
    freshnessMs: Math.max(0, Math.round(ageMs)),
    stale: isStale,
    atmosphere: {
      cloudCover: +cloudCover.toFixed(3),
      fogDensity: +fogDensity.toFixed(3),
      windSpeedKph: +windSpeedKph.toFixed(1),
      windDirectionDeg: Math.round(windDirectionDeg),
      visibilityKm: +visibilityKm.toFixed(1),
      precipitationIntensity: +precipitationIntensity.toFixed(3),
      wetness: +wetness.toFixed(3),
      snowAccumulation: +snowAccumulation.toFixed(3),
    },
  });
}

/** Derive canonical visual variant from phase + weather (6 variants total per V4.1 §4.2). */
export function selectVisualVariant(phase, weather, artisticVariant = null) {
  if (artisticVariant && WORLD_VARIANTS.includes(artisticVariant)) return artisticVariant;
  if (weather === "rain") return "rain";
  if (weather === "snow") return "snow";
  return WORLD_PHASES.includes(phase) ? phase : "day";
}

/** Synthesize continuous atmospheric parameters for explicit artistic overrides. */
export function artisticAtmosphereFor(variant, phase, season = "neutral") {
  const presets = {
    dawn: { cloudCover: 0.26, fogDensity: 0.24, windSpeedKph: 9, windDirectionDeg: 225, visibilityKm: 16, precipitationIntensity: 0, wetness: 0.12, snowAccumulation: 0 },
    day: { cloudCover: 0.16, fogDensity: 0.05, windSpeedKph: 11, windDirectionDeg: 255, visibilityKm: 24, precipitationIntensity: 0, wetness: 0, snowAccumulation: 0 },
    dusk: { cloudCover: 0.32, fogDensity: 0.18, windSpeedKph: 10, windDirectionDeg: 265, visibilityKm: 18, precipitationIntensity: 0, wetness: 0.06, snowAccumulation: 0 },
    night: { cloudCover: 0.1, fogDensity: 0.12, windSpeedKph: 7, windDirectionDeg: 240, visibilityKm: 22, precipitationIntensity: 0, wetness: 0.04, snowAccumulation: 0 },
    rain: { cloudCover: 0.88, fogDensity: 0.42, windSpeedKph: 26, windDirectionDeg: 230, visibilityKm: 6, precipitationIntensity: 0.72, wetness: 0.9, snowAccumulation: 0 },
    snow: { cloudCover: 0.74, fogDensity: 0.34, windSpeedKph: 16, windDirectionDeg: 290, visibilityKm: 5.5, precipitationIntensity: 0.62, wetness: 0.15, snowAccumulation: 0.78 },
  };
  const base = { ...(presets[variant] || presets.day) };
  if (season === "winter" && variant !== "snow") {
    base.fogDensity = clamp(base.fogDensity + 0.08, 0, 1);
  } else if (season === "autumn" && variant === "dawn") {
    base.fogDensity = clamp(base.fogDensity + 0.12, 0, 1);
  }
  return Object.freeze(base);
}

/**
 * Single normative 5-rank mode precedence resolver (V4.1 §4.2):
 *   Rank 1: Accessibility & Safety (lock, privateThreshold, graphicsFailed, scene-free, reducedMotion, saveData, mute, governor)
 *   Rank 2: User Mode (work | rest | explore)
 *   Rank 3: Per-Pillar Override (inherit | off | quiet | immersive | custom)
 *   Rank 4: Global Atmosphere (ambience, intensity, tier, effectIds)
 *   Rank 5: Scene Default (sceneProfile.defaultAmbience, maxIntensity, allowedEffects)
 */
export function resolvePrecedence({
  accessibility = {},
  userMode = "explore",
  pillarOverride = null,
  globalPrefs = {},
  sceneProfile = null,
  governorTier = "high",
} = {}) {
  const safeProfile = sceneProfile && typeof sceneProfile === "object" ? sceneProfile : {};
  const allowedByProfile = Array.isArray(safeProfile.allowedEffects)
    ? safeProfile.allowedEffects.filter((e) => KNOWN_EFFECT_IDS.includes(e))
    : ["window", "air", "precipitation"];
  const profileMaxIntensity = clamp(safeProfile.maxIntensity ?? 0.84, 0, 1);
  const profileDefaultAmbience = WORLD_AMBIENCES.includes(safeProfile.defaultAmbience)
    ? safeProfile.defaultAmbience
    : "quiet";

  const locked = Boolean(accessibility.locked);
  const privateThreshold = Boolean(accessibility.privateThreshold) || safeProfile.privacy === "neutral-private-threshold";
  const graphicsFailed = Boolean(accessibility.graphicsFailed);
  const reducedMotion = Boolean(accessibility.reducedMotion);
  const saveData = Boolean(accessibility.saveData);
  const hardMuted = accessibility.muted !== false; // Default muted unless explicitly unmuted

  const modeCandidate = WORLD_MODES.includes(userMode) ? userMode : "explore";

  // Rank 1 hard neutral boundary
  if (locked || privateThreshold || graphicsFailed || modeCandidate === "scene-free") {
    return deepFreeze({
      mode: "scene-free",
      ambience: "off",
      motionAllowed: false,
      tier: "still",
      intensity: 0,
      muted: true,
      effectIds: [],
      capReason: locked
        ? "locked"
        : privateThreshold
          ? "private-threshold"
          : graphicsFailed
            ? "graphics-failed"
            : "scene-free",
    });
  }

  // Rank 5 -> Rank 4 -> Rank 3 baseline ambience & intensity
  let ambience = profileDefaultAmbience;
  let intensity = clamp(globalPrefs.intensity ?? 0.84, 0, profileMaxIntensity);
  let requestedEffects = Array.isArray(globalPrefs.effectIds) ? globalPrefs.effectIds : allowedByProfile;

  if (WORLD_AMBIENCES.includes(globalPrefs.ambience)) {
    ambience = globalPrefs.ambience;
  }

  if (pillarOverride && typeof pillarOverride === "object") {
    const ov = pillarOverride.ambience;
    if (ov && ov !== "inherit" && WORLD_AMBIENCES.includes(ov)) {
      ambience = ov;
      if (ov === "custom") {
        if (Number.isFinite(pillarOverride.intensity)) {
          intensity = clamp(pillarOverride.intensity, 0, profileMaxIntensity);
        }
        if (Array.isArray(pillarOverride.effectIds)) {
          requestedEffects = pillarOverride.effectIds;
        }
      }
    }
  } else if (typeof pillarOverride === "string" && pillarOverride !== "inherit" && WORLD_AMBIENCES.includes(pillarOverride)) {
    ambience = pillarOverride;
  }

  // Rank 2 User Mode caps
  let mode = modeCandidate;
  let modeMotionCap = true;
  if (mode === "work") {
    if (AMBIENCE_RANK[ambience] > AMBIENCE_RANK.quiet) ambience = "quiet";
    intensity = Math.min(intensity, 0.35);
    modeMotionCap = false;
  }

  if (ambience === "off") {
    intensity = 0;
  }

  // Tier = min(user selection, governor, save-data/reduced-motion cap)
  const prefTier = WORLD_TIERS.includes(globalPrefs.tier) ? globalPrefs.tier : "high";
  const govTier = WORLD_TIERS.includes(governorTier) ? governorTier : "high";
  let tierRank = Math.min(TIER_RANK[prefTier], TIER_RANK[govTier]);
  if (saveData) tierRank = Math.min(tierRank, TIER_RANK.low);
  if (reducedMotion || !modeMotionCap || ambience === "off") tierRank = TIER_RANK.still;
  const tier = WORLD_TIERS[tierRank] || "still";

  const motionAllowed = !reducedMotion && modeMotionCap && tier !== "still" && ambience !== "off";

  // Filter effects strictly to scene allowlist & Rank 1/2 constraints
  const motionOnlyEffects = new Set(["particles", "steam", "foliage", "pulse"]);
  const filteredEffects = allowedByProfile.filter((id) => {
    if (!requestedEffects.includes(id)) return false;
    if (ambience === "off") return false;
    if (reducedMotion && motionOnlyEffects.has(id)) return false;
    if (saveData && (id === "particles" || id === "steam")) return false;
    if (mode === "work" && motionOnlyEffects.has(id)) return false;
    return true;
  });

  const muted = hardMuted || ambience === "off" || (mode === "work" && globalPrefs.allowWorkAudio !== true);

  return deepFreeze({
    mode,
    ambience,
    motionAllowed,
    tier,
    intensity: +clamp(intensity, 0, profileMaxIntensity).toFixed(3),
    muted,
    effectIds: filteredEffects,
    capReason: reducedMotion ? "reduced-motion" : saveData ? "save-data" : mode === "work" ? "work-mode" : null,
  });
}

function sanitizePreferences(raw) {
  const base = {
    schemaVersion: 1,
    rev: 0,
    mode: "explore",
    ambience: "quiet",
    intensity: 0.84,
    tier: "high",
    muted: true,
    zone: "UTC",
    timeMode: "real",
    fixedInstantMs: null,
    artisticVariant: null,
    seasonOverride: null,
    hemisphere: "north",
    weatherSourceMode: "auto", // 'auto' | 'artistic' | 'offline'
    effectIds: [...KNOWN_EFFECT_IDS],
    perPillar: {},
    allowWorkAudio: false,
  };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  if (raw.schemaVersion !== undefined && raw.schemaVersion !== 1) {
    // Reject future schema versions without overwriting stored bytes
    return { ...base, __unsupportedVersion: raw.schemaVersion };
  }
  // Preserve unknown fields (V4.1 §4.1 & §6.2)
  const out = { ...raw, ...base };
  out.schemaVersion = 1;
  out.rev = Number.isInteger(raw.rev) && raw.rev >= 0 ? raw.rev : 0;
  if (WORLD_MODES.includes(raw.mode)) out.mode = raw.mode;
  if (WORLD_AMBIENCES.includes(raw.ambience)) out.ambience = raw.ambience;
  if (Number.isFinite(raw.intensity)) out.intensity = +clamp(raw.intensity, 0, 1).toFixed(3);
  if (WORLD_TIERS.includes(raw.tier)) out.tier = raw.tier;
  if (typeof raw.muted === "boolean") out.muted = raw.muted;
  if (typeof raw.zone === "string") out.zone = normalizeZone(raw.zone);
  if (WORLD_TIME_MODES.includes(raw.timeMode) && raw.timeMode !== "fictional") out.timeMode = raw.timeMode;
  if (Number.isFinite(raw.fixedInstantMs)) out.fixedInstantMs = raw.fixedInstantMs;
  if (raw.artisticVariant === null || WORLD_VARIANTS.includes(raw.artisticVariant)) out.artisticVariant = raw.artisticVariant;
  if (raw.seasonOverride === null || WORLD_SEASONS.includes(raw.seasonOverride)) out.seasonOverride = raw.seasonOverride;
  if (raw.hemisphere === "north" || raw.hemisphere === "south") out.hemisphere = raw.hemisphere;
  if (["auto", "artistic", "offline"].includes(raw.weatherSourceMode)) out.weatherSourceMode = raw.weatherSourceMode;
  if (Array.isArray(raw.effectIds)) {
    out.effectIds = raw.effectIds.filter((e) => KNOWN_EFFECT_IDS.includes(e));
  }
  if (typeof raw.allowWorkAudio === "boolean") out.allowWorkAudio = raw.allowWorkAudio;
  if (raw.perPillar && typeof raw.perPillar === "object" && !Array.isArray(raw.perPillar)) {
    const clean = {};
    for (const [k, v] of Object.entries(raw.perPillar)) {
      if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(k)) continue;
      if (typeof v === "string" && PILLAR_OVERRIDES.includes(v)) {
        clean[k] = v;
      } else if (v && typeof v === "object" && PILLAR_OVERRIDES.includes(v.ambience)) {
        clean[k] = {
          ambience: v.ambience,
          ...(Number.isFinite(v.intensity) ? { intensity: +clamp(v.intensity, 0, 1).toFixed(3) } : {}),
          ...(Array.isArray(v.effectIds) ? { effectIds: v.effectIds.filter((e) => KNOWN_EFFECT_IDS.includes(e)) } : {}),
        };
      }
    }
    out.perPillar = clean;
  }
  return out;
}

/**
 * Create the authoritative WorldDirector (shell-owned).
 * Returns `{ reader, controller, createSceneReader, setAccessibility, setWeatherObservation,
 *            setGovernorTier, setPreview, clearPreview, setSceneContext, tick, dispose }`.
 * NEVER pass `controller` or the director object into scenes — pass only `reader` or `createSceneReader()`.
 */
export function createWorldDirector(options = {}) {
  const storage = options.storage !== undefined ? options.storage : typeof localStorage !== "undefined" ? localStorage : null;
  const nowFn = typeof options.now === "function" ? options.now : () => Date.now();
  const weatherFreshMs = Number.isFinite(options.weatherFreshMs) ? options.weatherFreshMs : DEFAULT_WEATHER_FRESH_MS;
  const previewIdleMs = Number.isFinite(options.previewIdleMs) ? options.previewIdleMs : DEFAULT_PREVIEW_IDLE_MS;
  const emitIntervalMs = Number.isFinite(options.emitIntervalMs) ? options.emitIntervalMs : MAX_EMIT_INTERVAL_MS;

  let storageStatus = "persisted";
  let rawStored = null;
  let prefs = sanitizePreferences(options.initialPreferences || null);

  if (!options.initialPreferences && storage) {
    try {
      const txt = storage.getItem(PREFERENCES_STORAGE_KEY);
      if (txt) {
        const parsed = JSON.parse(txt);
        rawStored = txt;
        const loaded = sanitizePreferences(parsed);
        if (loaded.__unsupportedVersion !== undefined) {
          storageStatus = "unsupported-version-preserved";
          prefs = sanitizePreferences(null);
        } else {
          prefs = loaded;
        }
      }
    } catch {
      storageStatus = "corrupt-preserved";
      prefs = sanitizePreferences(null);
    }
  }

  if (options.initialZone) {
    prefs.zone = normalizeZone(options.initialZone);
  } else if (prefs.zone === "UTC" && !rawStored && !options.initialPreferences?.zone) {
    try {
      const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (localTz) prefs.zone = normalizeZone(localTz);
    } catch {
      /* keep UTC */
    }
  }

  let accessibility = {
    locked: Boolean(options.locked),
    privateThreshold: false,
    graphicsFailed: false,
    reducedMotion: Boolean(options.reducedMotion),
    saveData: Boolean(options.saveData),
    muted: prefs.muted,
  };
  let governorTier = WORLD_TIERS.includes(options.governorTier) ? options.governorTier : "high";
  let weatherRaw = options.initialWeather ?? null;
  let sceneContext = {
    pillarId: null,
    profile: null,
    fictionalInstantMs: null,
    fictionalWeather: null,
  };
  let previewState = options.initialPreview
    ? {
        variant: WORLD_VARIANTS.includes(options.initialPreview.variant) ? options.initialPreview.variant : null,
        instantMs: Number.isFinite(options.initialPreview.instantMs) ? options.initialPreview.instantMs : null,
        expiresAtMs: nowFn() + previewIdleMs,
      }
    : null;

  let revision = 0;
  let disposed = false;
  let lastSnapshot = null;
  let lastSemanticKey = "";
  let lastEmitMs = -Infinity;
  let pendingTimer = null;
  const listeners = new Set();

  function computeSnapshot(sceneProfileOverride = null, pillarIdOverride = null) {
    const currentNow = nowFn();
    if (previewState && currentNow >= previewState.expiresAtMs) {
      previewState = null;
    }

    const activeProfile = sceneProfileOverride || sceneContext.profile;
    const activePillarId = pillarIdOverride || sceneContext.pillarId || activeProfile?.id || null;
    const isFictionalScene = Boolean(activeProfile?.fictional && Number.isFinite(sceneContext.fictionalInstantMs));

    let timeMode = prefs.timeMode;
    let instantMs = currentNow;
    if (isFictionalScene) {
      timeMode = "fictional";
      instantMs = sceneContext.fictionalInstantMs;
    } else if (previewState && (previewState.variant || previewState.instantMs !== null)) {
      timeMode = "preview";
      if (previewState.instantMs !== null) instantMs = previewState.instantMs;
    } else if (prefs.timeMode === "fixed" && Number.isFinite(prefs.fixedInstantMs)) {
      timeMode = "fixed";
      instantMs = prefs.fixedInstantMs;
    } else {
      timeMode = "real";
    }

    // A fictional instant is a story clock. Device zone, skyline and
    // observed weather must never reinterpret it, even for a partial cue.
    const civil = isFictionalScene ? resolveCivilClock(instantMs, "UTC") :
      resolveCivilClock(instantMs, prefs.zone, options.solarBands || null);
    const season = resolveSeason(civil.seedDay, isFictionalScene ? {} : {
      hemisphere: prefs.hemisphere,
      override: prefs.seasonOverride,
    });

    // Weather & provenance resolution (orthogonal to mode precedence per V4.1 §4.2)
    let weather = "clear";
    let source = "fallback";
    let observedAtMs = null;
    let variant;
    let atmosphere;
    let phase = civil.phase;

    if (isFictionalScene) {
      weather = WORLD_WEATHERS.includes(sceneContext.fictionalWeather) ? sceneContext.fictionalWeather : "clear";
      source = "fictional";
      observedAtMs = null;
      variant = selectVisualVariant(phase, weather);
      atmosphere = artisticAtmosphereFor(variant, phase, season);
    } else if (previewState?.variant) {
      variant = previewState.variant;
      phase = variant === "rain" ? (previewState.instantMs !== null ? civil.phase : "dusk") : variant === "snow" ? (previewState.instantMs !== null ? civil.phase : "day") : variant;
      weather = variant === "rain" || variant === "snow" ? variant : "clear";
      source = "artistic";
      observedAtMs = null;
      atmosphere = artisticAtmosphereFor(variant, phase, season);
    } else if (prefs.weatherSourceMode === "artistic" || prefs.artisticVariant) {
      variant = selectVisualVariant(phase, "clear", prefs.artisticVariant);
      if (prefs.artisticVariant && WORLD_PHASES.includes(prefs.artisticVariant)) {
        phase = prefs.artisticVariant;
      }
      weather = variant === "rain" || variant === "snow" ? variant : "clear";
      source = "artistic";
      observedAtMs = null;
      atmosphere = artisticAtmosphereFor(variant, phase, season);
    } else if (prefs.weatherSourceMode === "offline") {
      weather = "clear";
      source = "fallback";
      observedAtMs = null;
      variant = selectVisualVariant(phase, weather);
      atmosphere = artisticAtmosphereFor(variant, phase, season);
    } else {
      const adapted = adaptWeatherObservation(weatherRaw, currentNow, weatherFreshMs);
      weather = adapted.weather;
      source = adapted.source;
      observedAtMs = adapted.observedAtMs;
      variant = selectVisualVariant(phase, weather);
      atmosphere = adapted.atmosphere;
    }

    const pillarOverride = activePillarId ? prefs.perPillar[activePillarId] || null : null;
    const prec = resolvePrecedence({
      accessibility: { ...accessibility, muted: prefs.muted || accessibility.muted },
      userMode: prefs.mode,
      pillarOverride,
      globalPrefs: prefs,
      sceneProfile: activeProfile,
      governorTier,
    });

    const semanticPayload = {
      version: 1,
      zone: civil.zone,
      phase,
      season,
      timeMode,
      weather,
      source,
      observedAtMs,
      variant,
      mode: prec.mode,
      motionAllowed: prec.motionAllowed,
      tier: prec.tier,
      ambience: prec.ambience,
      intensity: prec.intensity,
      muted: prec.muted,
      effectIds: prec.effectIds,
      seedDay: civil.seedDay,
      atmosphere: {
        ...atmosphere,
        solarElevationDeg: civil.solarElevationDeg,
      },
    };

    const key = JSON.stringify(semanticPayload);
    if (!lastSnapshot || key !== lastSemanticKey) {
      if (lastSnapshot) revision++;
      lastSemanticKey = key;
      lastSnapshot = deepFreeze({
        version: 1,
        revision,
        instantMs,
        ...semanticPayload,
      });
    }
    return lastSnapshot;
  }

  function flushNotify() {
    if (disposed) return;
    pendingTimer = null;
    const snap = computeSnapshot();
    lastEmitMs = nowFn();
    for (const fn of [...listeners]) {
      try {
        fn(snap);
      } catch {
        /* isolate consumer listener errors per V4.1 §4.1 */
      }
    }
  }

  function scheduleEmit(immediate = false) {
    if (disposed) return;
    const prevRev = revision;
    computeSnapshot();
    if (revision === prevRev && !immediate) return;
    const elapsed = nowFn() - lastEmitMs;
    if (immediate || emitIntervalMs <= 0 || elapsed >= emitIntervalMs) {
      if (pendingTimer !== null) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      flushNotify();
    } else if (pendingTimer === null) {
      pendingTimer = setTimeout(flushNotify, Math.max(0, emitIntervalMs - elapsed));
    }
  }

  // Initialize first snapshot
  computeSnapshot();

  /** Validate and apply shell preference updates with optimistic concurrency (expectedRev). */
  function setPreferences(patch, expectedRev) {
    if (disposed) return Object.freeze({ ok: false, error: "disposed", revision: prefs.rev, storageStatus });
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      return Object.freeze({ ok: false, error: "invalid-patch", revision: prefs.rev, storageStatus });
    }
    if (expectedRev !== undefined && (!Number.isInteger(expectedRev) || expectedRev !== prefs.rev)) {
      return Object.freeze({ ok: false, error: "stale-revision", revision: prefs.rev, storageStatus });
    }

    // Strict input validation — reject invalid enums or out-of-range numbers rather than silently coercing
    if (patch.mode !== undefined && !WORLD_MODES.includes(patch.mode)) {
      return Object.freeze({ ok: false, error: "invalid-mode", revision: prefs.rev, storageStatus });
    }
    if (patch.ambience !== undefined && !WORLD_AMBIENCES.includes(patch.ambience)) {
      return Object.freeze({ ok: false, error: "invalid-ambience", revision: prefs.rev, storageStatus });
    }
    if (patch.tier !== undefined && !WORLD_TIERS.includes(patch.tier)) {
      return Object.freeze({ ok: false, error: "invalid-tier", revision: prefs.rev, storageStatus });
    }
    if (patch.intensity !== undefined && (!Number.isFinite(patch.intensity) || patch.intensity < 0 || patch.intensity > 1)) {
      return Object.freeze({ ok: false, error: "invalid-intensity", revision: prefs.rev, storageStatus });
    }
    if (patch.timeMode !== undefined && (!WORLD_TIME_MODES.includes(patch.timeMode) || patch.timeMode === "fictional")) {
      return Object.freeze({ ok: false, error: "invalid-time-mode", revision: prefs.rev, storageStatus });
    }
    if (patch.artisticVariant !== undefined && patch.artisticVariant !== null && !WORLD_VARIANTS.includes(patch.artisticVariant)) {
      return Object.freeze({ ok: false, error: "invalid-variant", revision: prefs.rev, storageStatus });
    }
    if (patch.seasonOverride !== undefined && patch.seasonOverride !== null && !WORLD_SEASONS.includes(patch.seasonOverride)) {
      return Object.freeze({ ok: false, error: "invalid-season", revision: prefs.rev, storageStatus });
    }
    if (patch.effectIds !== undefined && (!Array.isArray(patch.effectIds) || !patch.effectIds.every((e) => KNOWN_EFFECT_IDS.includes(e)))) {
      return Object.freeze({ ok: false, error: "invalid-effect-ids", revision: prefs.rev, storageStatus });
    }

    const next = sanitizePreferences({
      ...prefs,
      ...patch,
      schemaVersion: 1,
      rev: prefs.rev + 1,
      perPillar: patch.perPillar ? { ...prefs.perPillar, ...patch.perPillar } : prefs.perPillar,
    });

    let persisted = true;
    if (storage && storageStatus !== "unsupported-version-preserved") {
      try {
        const serialized = JSON.stringify(next);
        if (rawStored) {
          try {
            storage.setItem(PREFERENCES_BACKUP_KEY, rawStored);
          } catch {
            /* best effort backup */
          }
        }
        storage.setItem(PREFERENCES_STORAGE_KEY, serialized);
        const readback = storage.getItem(PREFERENCES_STORAGE_KEY);
        if (readback !== serialized) {
          persisted = false;
          storageStatus = "session-only";
        } else {
          rawStored = serialized;
          storageStatus = "persisted";
        }
      } catch {
        persisted = false;
        storageStatus = "session-only";
      }
    } else if (!storage) {
      persisted = false;
      storageStatus = "session-only";
    } else {
      persisted = false;
    }

    prefs = next;
    accessibility = { ...accessibility, muted: prefs.muted };
    scheduleEmit(false);
    return Object.freeze({
      ok: true,
      persisted,
      storageStatus,
      revision: prefs.rev,
      snapshotRevision: revision,
    });
  }

  /** Construct a strictly frozen WorldReader facade containing ONLY bound snapshot() and subscribe(). */
  function createSceneReader(allowedEffectsFilter = null) {
    const allowed = Array.isArray(allowedEffectsFilter)
      ? allowedEffectsFilter.filter((id) => KNOWN_EFFECT_IDS.includes(id))
      : null;

    const projectForScene = (snap) => {
      if (!allowed) return snap;
      const effectIds = snap.effectIds.filter((id) => allowed.includes(id));
      return deepFreeze({
        ...snap,
        effectIds,
      });
    };

    const snapshot = () => projectForScene(computeSnapshot());
    const subscribe = (listener) => {
      if (typeof listener !== "function") throw new TypeError("WorldReader listener must be a function");
      let active = true;
      const wrapped = (snap) => {
        if (!active) return;
        listener(projectForScene(snap));
      };
      listeners.add(wrapped);
      try {
        wrapped(computeSnapshot());
      } catch {
        /* isolate listener error */
      }
      return () => {
        if (!active) return;
        active = false;
        listeners.delete(wrapped);
      };
    };

    return Object.freeze({ snapshot, subscribe });
  }

  const reader = createSceneReader(null);
  const controller = Object.freeze({
    setPreferences,
    getPreferences: () => deepFreeze({ ...prefs }),
    getStorageStatus: () => storageStatus,
    setPreview(preview) {
      if (!preview) {
        previewState = null;
      } else {
        previewState = {
          variant: WORLD_VARIANTS.includes(preview.variant) ? preview.variant : null,
          instantMs: Number.isFinite(preview.instantMs) ? preview.instantMs : null,
          expiresAtMs: nowFn() + previewIdleMs,
        };
      }
      scheduleEmit(false);
      return computeSnapshot();
    },
    clearPreview() {
      previewState = null;
      scheduleEmit(false);
      return computeSnapshot();
    },
    setAccessibility(patch) {
      accessibility = { ...accessibility, ...(patch || {}) };
      scheduleEmit(false);
      return computeSnapshot();
    },
    setWeatherObservation(raw) {
      weatherRaw = raw;
      scheduleEmit(false);
      return computeSnapshot();
    },
    setGovernorTier(tier) {
      if (WORLD_TIERS.includes(tier) && tier !== governorTier) {
        governorTier = tier;
        scheduleEmit(false);
      }
      return computeSnapshot();
    },
    setSceneContext(ctx) {
      sceneContext = { ...sceneContext, ...(ctx || {}) };
      scheduleEmit(false);
      return computeSnapshot();
    },
    tick() {
      scheduleEmit(false);
      return computeSnapshot();
    },
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (pendingTimer !== null) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    listeners.clear();
  }

  return Object.freeze({
    reader,
    controller,
    createSceneReader,
    dispose,
  });
}

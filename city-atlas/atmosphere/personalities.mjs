/* Prometheus Renaissance V4.1 — Distinct District Environmental Personalities (§4)
 * Gives Prometheus's City Overview and all 9 districts unmistakable physical, architectural,
 * atmospheric, water-surface, shadow-geometry, and motion-cadence identities — never just color shifts.
 *
 * Sanctum != Foundry. Hearth != Harbor. Old Town != Theatre. Acropolis != Civic Forum.
 * All personalities remain strictly bounded by V4.1 actor caps, pixel budgets, and reduced-motion rules.
 */

const freeze = Object.freeze;

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export const DISTRICT_PERSONALITIES = deepFreeze({
  city: {
    id: "city",
    label: "Prometheus · Macro Aegean Panorama",
    shadowStyle: "macro-city",
    fogAltitude: "aegean-basin",
    waterWaveStyle: "aegean-bay",
    moteStyle: "none",
    smokeStyle: "distant-plumes",
    bellowsHz: 0,
    cloudSpeed: 0.72,
    fogDriftScale: 1.0,
    starClarityBoost: 1.05,
    glintIntensity: 0.28,
    shadowStrength: 0.22,
    waterFreq: 1.4,
    waterAmp: 0.55,
    hasArchitecturalShelter: false,
    shelterLabel: null,
  },
  sanctum: {
    id: "sanctum",
    label: "Sanctum · High-Altitude Astronomical Clarity",
    shadowStyle: "zenith-crisp",
    fogAltitude: "valley-below",
    waterWaveStyle: "mirror-still",
    moteStyle: "brass-glint",
    smokeStyle: "none",
    bellowsHz: 0,
    cloudSpeed: 0.35, // High-altitude slow cirrus drift
    fogDriftScale: 0.65,
    starClarityBoost: 1.35, // Crisp observatory summit clarity
    glintIntensity: 0.56, // Brass dome & armillary specular glints
    shadowStrength: 0.26,
    waterFreq: 0.75, // Mirror-still lotus basin reflections
    waterAmp: 0.28,
    hasArchitecturalShelter: true,
    shelterLabel: "Observatory Colonnade",
  },
  "foundry-quarter": {
    id: "foundry-quarter",
    label: "Foundry Quarter · Rhythmic Forge Bellows & Canal Steam",
    shadowStyle: "furnace-arch",
    fogAltitude: "canal-surface",
    waterWaveStyle: "canal-eddying",
    moteStyle: "forge-cinders",
    smokeStyle: "furnace-billow",
    bellowsHz: 0.22, // Rhythmic furnace breath under brick arches
    cloudSpeed: 0.62,
    fogDriftScale: 0.9,
    starClarityBoost: 0.78,
    glintIntensity: 0.38,
    shadowStrength: 0.34,
    waterFreq: 2.05, // Heavy industrial lock eddies
    waterAmp: 0.74,
    hasArchitecturalShelter: true,
    shelterLabel: "Drydock Timber Roof",
  },
  "hearth-district": {
    id: "hearth-district",
    label: "Hearth · Domestic Stone, Dappled Canopy & Chimney Warmth",
    shadowStyle: "dappled-canopy",
    fogAltitude: "courtyard-mist",
    waterWaveStyle: "garden-calm",
    moteStyle: "hearth-motes",
    smokeStyle: "woodsmoke-curl",
    bellowsHz: 0,
    cloudSpeed: 0.58,
    fogDriftScale: 0.78,
    starClarityBoost: 1.0,
    glintIntensity: 0.22,
    shadowStrength: 0.32,
    waterFreq: 1.15,
    waterAmp: 0.38,
    hasArchitecturalShelter: true,
    shelterLabel: "Hearth Stone Porch",
  },
  harbor: {
    id: "harbor",
    label: "Harbor · Rolling Swells, Sea-Mist Banks & Fresnel Beam",
    shadowStyle: "sea-horizon",
    fogAltitude: "waterline-bank",
    waterWaveStyle: "harbor-swell",
    moteStyle: "sea-spray",
    smokeStyle: "none",
    bellowsHz: 0,
    cloudSpeed: 1.15, // Brisk maritime winds
    fogDriftScale: 1.38, // Rolling marine fog banks
    starClarityBoost: 0.92,
    glintIntensity: 0.44,
    shadowStrength: 0.24,
    waterFreq: 2.55, // Rolling multi-band harbor swells
    waterAmp: 0.95,
    hasArchitecturalShelter: true,
    shelterLabel: "Harbor Pier Arcade",
  },
  acropolis: {
    id: "acropolis",
    label: "Acropolis · Raking Marble Sunbeams & Waterfall Mist",
    shadowStyle: "colonnade-raking",
    fogAltitude: "waterfall-plume",
    waterWaveStyle: "fountain-spray",
    moteStyle: "waterfall-mist",
    smokeStyle: "none",
    bellowsHz: 0,
    cloudSpeed: 0.54,
    fogDriftScale: 0.86,
    starClarityBoost: 1.12,
    glintIntensity: 0.34,
    shadowStrength: 0.38, // Crisp classical colonnade shadow shafts
    waterFreq: 2.2,
    waterAmp: 0.78,
    hasArchitecturalShelter: true,
    shelterLabel: "Athenaeum Marble Portico",
  },
  "civic-forum": {
    id: "civic-forum",
    label: "Civic Forum · Long Travertine Shadows & Fountain Plaza",
    shadowStyle: "travertine-long",
    fogAltitude: "plaza-haze",
    waterWaveStyle: "fountain-spray",
    moteStyle: "none",
    smokeStyle: "none",
    bellowsHz: 0,
    cloudSpeed: 0.66,
    fogDriftScale: 0.85,
    starClarityBoost: 1.0,
    glintIntensity: 0.26,
    shadowStrength: 0.36,
    waterFreq: 1.8,
    waterAmp: 0.62,
    hasArchitecturalShelter: true,
    shelterLabel: "Council Stoa Colonnade",
  },
  agora: {
    id: "agora",
    label: "Agora · Solar Gnomon Shadows & Saffron Market Warmth",
    shadowStyle: "sundial-gnomon",
    fogAltitude: "plaza-haze",
    waterWaveStyle: "garden-calm",
    moteStyle: "brass-glint",
    smokeStyle: "none",
    bellowsHz: 0,
    cloudSpeed: 0.7,
    fogDriftScale: 0.82,
    starClarityBoost: 0.98,
    glintIntensity: 0.42, // Clock-tower & sundial brass catchlights
    shadowStrength: 0.4,
    waterFreq: 1.2,
    waterAmp: 0.4,
    hasArchitecturalShelter: true,
    shelterLabel: "Market Saffron Awning",
  },
  "old-town": {
    id: "old-town",
    label: "Old Town · Thermal Steam Plumes & Drifting Jacaranda",
    shadowStyle: "courtyard-arches",
    fogAltitude: "thermal-plume",
    waterWaveStyle: "garden-calm",
    moteStyle: "jacaranda-drift",
    smokeStyle: "thermal-rise",
    bellowsHz: 0,
    cloudSpeed: 0.52,
    fogDriftScale: 0.92,
    starClarityBoost: 0.96,
    glintIntensity: 0.24,
    shadowStrength: 0.3,
    waterFreq: 1.05,
    waterAmp: 0.44,
    hasArchitecturalShelter: true,
    shelterLabel: "Terracotta Courtyard Archway",
  },
  theatre: {
    id: "theatre",
    label: "Theatre · Dancing Brazier Stage & Venetian Canal Ribbons",
    shadowStyle: "brazier-stage",
    fogAltitude: "loggia-veil",
    waterWaveStyle: "venetian-ribbon",
    moteStyle: "hearth-motes",
    smokeStyle: "brazier-wisp",
    bellowsHz: 0.14, // Gentle proscenium brazier breath
    cloudSpeed: 0.48,
    fogDriftScale: 0.76,
    starClarityBoost: 1.1,
    glintIntensity: 0.36,
    shadowStrength: 0.35,
    waterFreq: 1.5,
    waterAmp: 0.68,
    hasArchitecturalShelter: true,
    shelterLabel: "Star-Curtain Loggia",
  },
  "neutral-threshold": {
    id: "neutral-threshold",
    label: "Protected Neutral Threshold",
    shadowStyle: "none",
    fogAltitude: "none",
    waterWaveStyle: "none",
    moteStyle: "none",
    smokeStyle: "none",
    bellowsHz: 0,
    cloudSpeed: 0,
    fogDriftScale: 0,
    starClarityBoost: 0,
    glintIntensity: 0,
    shadowStrength: 0,
    waterFreq: 0,
    waterAmp: 0,
    hasArchitecturalShelter: false,
    shelterLabel: null,
  },
});

export function getDistrictPersonality(profileOrId) {
  if (!profileOrId) return DISTRICT_PERSONALITIES.city;
  if (typeof profileOrId === "string") {
    return DISTRICT_PERSONALITIES[profileOrId] || DISTRICT_PERSONALITIES.city;
  }
  if (profileOrId.privacy === "neutral-private-threshold") {
    return DISTRICT_PERSONALITIES["neutral-threshold"];
  }
  if (profileOrId.kind === "city") return DISTRICT_PERSONALITIES.city;
  return DISTRICT_PERSONALITIES[profileOrId.districtId] || DISTRICT_PERSONALITIES[profileOrId.id] || DISTRICT_PERSONALITIES.city;
}

/**
 * Compute deterministic per-frame modulation values driven by the district's physical personality
 * and current solar azimuth/grade. Static when `motionAllowed` is false.
 */
export function evaluatePersonalityModulation(personality, grade, timeSec = 0, motionAllowed = true) {
  const p = personality || DISTRICT_PERSONALITIES.city;
  const t = motionAllowed ? Number(timeSec) || 0 : 0;
  const azDeg = Number.isFinite(grade?.solarAzimuthDeg) ? grade.solarAzimuthDeg : 248;
  // Map solar azimuth (60..300 deg) into raking architectural shadow slant (-0.65..+0.65 rad)
  const normSun = Math.max(-1, Math.min(1, (azDeg - 180) / 110));
  const shadowAngleRad = +(normSun * 0.58).toFixed(3);

  const bellowsPulse =
    p.bellowsHz > 0
      ? +(motionAllowed ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * p.bellowsHz) * (0.78 + 0.22 * Math.sin(t * 1.37)) : 0.45).toFixed(3)
      : 0;

  const glintCycle = motionAllowed ? 0.5 + 0.5 * Math.sin(t * 0.68 + azDeg * 0.04) : 0.55;
  const glintAlpha = +(p.glintIntensity * (0.45 + 0.55 * glintCycle)).toFixed(3);

  const fogAlphaMult =
    p.fogAltitude === "waterline-bank"
      ? 1.24
      : p.fogAltitude === "canal-surface" || p.fogAltitude === "thermal-plume"
        ? 1.15
        : p.fogAltitude === "valley-below"
          ? 0.72
          : 1.0;

  return freeze({
    personalityId: p.id,
    shadowStyle: p.shadowStyle,
    shadowAngleRad,
    shadowStrength: p.shadowStrength,
    bellowsPulse,
    glintAlpha,
    fogAltitude: p.fogAltitude,
    fogAlphaMult,
    fogDriftScale: p.fogDriftScale,
    waterWaveStyle: p.waterWaveStyle,
    waterFreq: p.waterFreq,
    waterAmp: p.waterAmp,
    moteStyle: p.moteStyle,
    starBoost: p.starClarityBoost,
  });
}

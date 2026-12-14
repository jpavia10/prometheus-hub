/* Prometheus Renaissance V4.1 — 94-Environment Scene Profile Catalog (§4.1, §4.2, §8.1)
 * Derives all 94 planned environments directly from the canonical city-atlas roster:
 *   - 1 City Overview (`city`)
 *   - 9 Districts (`sanctum`, `acropolis`, `civic-forum`, `hearth-district`, `agora`,
 *                  `old-town`, `theatre`, `foundry-quarter`, `harbor`)
 *   - 42 Exteriors (all 42 canonical pillar IDs)
 *   - 42 Future Interiors (`interior:<id>`, explicitly marked `status: "planned"` — never fabricated)
 *
 * Enforces privacy boundaries (`titan`, `midas`, `continuity` -> `neutral-private-threshold`)
 * and validates all 94 x 6 = 564 scene-state combinations against V4.1 §4.2.
 */

import { WORLD_VARIANTS } from "../../kit/world-director.mjs";
import { PILOT_IDS } from "./pilot-masks.mjs";
import { resolveSceneGrade } from "./grades.mjs";

const freeze = Object.freeze;

const PRIVATE_THRESHOLD_IDS = new Set(["titan", "midas", "continuity"]);

/** Canonical 9 districts & 42 pillars matching city-atlas/atlas.json and V4.1 §8. */
export const DISTRICT_SIGNATURES = freeze({
  sanctum: freeze({
    paletteId: "sanctum",
    audioProfile: "sanctum-hilltop",
    audioCeiling: 0.55,
    sky: 0.17,
    pillars: freeze(["observatory", "aether", "elysium"]),
  }),
  acropolis: freeze({
    paletteId: "acropolis",
    audioProfile: "acropolis-courtyard",
    audioCeiling: 0.52,
    sky: 0.14,
    pillars: freeze(["athenaeum", "academia", "archimedes", "aesthetica"]),
  }),
  "civic-forum": freeze({
    paletteId: "civic",
    audioProfile: "civic-stone",
    audioCeiling: 0.42,
    sky: 0.16,
    pillars: freeze(["polis", "records", "privacy", "continuity", "aegis"]),
  }),
  "hearth-district": freeze({
    paletteId: "hearth",
    audioProfile: "hearth-home",
    audioCeiling: 0.6,
    sky: 0.16,
    pillars: freeze(["hearth", "garage", "bastion", "demeter", "ambrosia", "artemis"]),
  }),
  agora: freeze({
    paletteId: "agora",
    audioProfile: "agora-plaza",
    audioCeiling: 0.5,
    sky: 0.16,
    pillars: freeze(["kairos", "hermes", "presence", "selling"]),
  }),
  "old-town": freeze({
    paletteId: "oldtown",
    audioProfile: "oldtown-courtyard",
    audioCeiling: 0.5,
    sky: 0.15,
    pillars: freeze(["kin", "chronicle", "apollo", "argus"]),
  }),
  theatre: freeze({
    paletteId: "theatre",
    audioProfile: "theatre-loggia",
    audioCeiling: 0.48,
    sky: 0.16,
    pillars: freeze(["dionysia", "orpheus", "calliope", "games", "mythos", "piano"]),
  }),
  "foundry-quarter": freeze({
    paletteId: "foundry",
    audioProfile: "foundry-workshop",
    audioCeiling: 0.54,
    sky: 0.12,
    pillars: freeze(["foundry", "forge", "daedalus", "atlas", "iris"]),
  }),
  harbor: freeze({
    paletteId: "harbor",
    audioProfile: "harbor-waterfront",
    audioCeiling: 0.62,
    sky: 0.22,
    pillars: freeze(["titan", "midas", "icarus", "odyssey", "quartermaster"]),
  }),
});

/** Measured optical anchors for pilot scenes (logical [x, y, w, h] converted to UV). */
const PILOT_ANCHORS = freeze({
  city: freeze({ logical: [2896, 1448], rect: [387, 588, 14, 50], sky: 0.255, home: true }),
  "hearth-district": freeze({ logical: [1774, 887], rect: [770, 282, 39, 87], sky: 0.16, home: true }),
  hearth: freeze({ logical: [1774, 887], rect: [897, 176, 96, 191], sky: 0.08, home: true }),
  sanctum: freeze({ logical: [1774, 887], rect: [348, 412, 42, 112], sky: 0.17, home: false }),
  observatory: freeze({ logical: [1774, 887], rect: [702, 590, 140, 220], sky: 0.24, home: false }),
  harbor: freeze({ logical: [1774, 887], rect: [1728, 186, 36, 54], sky: 0.22, home: false }),
  odyssey: freeze({ logical: [1774, 887], rect: [1550, 256, 48, 72], sky: 0.3, home: false }),
  "foundry-quarter": freeze({ logical: [1774, 887], rect: [542, 505, 86, 68], sky: 0.12, home: false }),
  foundry: freeze({ logical: [1774, 887], rect: [184, 216, 44, 78], sky: 0.04, home: false }),
  acropolis: freeze({ logical: [1774, 887], rect: [1046, 265, 90, 145], sky: 0.14, home: false }),
  athenaeum: freeze({ logical: [1774, 887], rect: [1032, 465, 74, 215], sky: 0.18, home: false }),
});

function toUV([w, h], [x, y, rw, rh]) {
  return freeze([x / w, y / h, rw / w, rh / h]);
}

function defaultEffectsFor(sceneId, kind, privacy) {
  if (privacy === "neutral-private-threshold") return freeze([]);
  if (kind === "interior") return freeze(["window", "air"]);
  const base = ["window", "air", "precipitation"];
  if (sceneId === "hearth" || sceneId === "hearth-district" || sceneId === "city") {
    base.push("water", "fog", "foliage", "steam", "pulse");
    if (sceneId === "city") base.push("stars");
  } else if (sceneId === "sanctum" || sceneId === "observatory") {
    base.push("stars", "fog", "foliage");
    if (sceneId === "sanctum") base.push("water");
  } else if (sceneId === "harbor" || sceneId === "odyssey") {
    base.push("water", "fog", "stars");
  } else if (sceneId === "foundry-quarter" || sceneId === "foundry") {
    base.push("water", "fog", "steam");
  } else if (sceneId === "acropolis" || sceneId === "athenaeum") {
    base.push("water", "fog", "foliage");
  }
  return freeze(base);
}

function buildSceneProfile({
  id,
  kind,
  districtId,
  paletteId,
  assetRef,
  logicalSize,
  audioProfile,
  audioCeiling,
  sky,
  status,
  privacy = "decor-public",
  actionRefs,
  staticFallback,
}) {
  const isPilot = PILOT_IDS.includes(id);
  const anchor = PILOT_ANCHORS[id];
  const homeUV = anchor ? toUV(logicalSize, anchor.rect) : freeze([0.5, 0.5, 0.08, 0.14]);
  const allowedEffects = defaultEffectsFor(id, kind, privacy);
  return freeze({
    version: 1,
    id,
    kind, // 'city' | 'district' | 'exterior' | 'interior'
    status, // 'active-pilot' | 'active-base' | 'planned'
    districtId,
    paletteId,
    assetRef,
    logicalSize: freeze([...logicalSize]),
    maskRefs: isPilot ? freeze({ lights: `city-atlas/lantern/masks.mjs#${id}`, hybrid: `city-atlas/atmosphere/pilot-masks.mjs#${id}` }) : freeze({}),
    allowedEffects,
    defaultAmbience: privacy === "neutral-private-threshold" ? "off" : "quiet",
    maxIntensity: privacy === "neutral-private-threshold" ? 0 : 0.84,
    audioProfile: privacy === "neutral-private-threshold" ? "silent" : audioProfile,
    audioCeiling: privacy === "neutral-private-threshold" ? 0 : audioCeiling,
    staticFallback,
    actionRefs: freeze([...actionRefs]),
    privacy,
    fictional: id === "mythos" || id === "interior:mythos",
    homeUV,
    isHomeLandmark: Boolean(anchor?.home),
    sky: anchor ? anchor.sky : sky,
  });
}

function buildCatalog() {
  const list = [];

  // 1. City overview
  list.push(
    buildSceneProfile({
      id: "city",
      kind: "city",
      districtId: "hearth-district", // Preserves Hearth home anchor correspondence in lantern.test.mjs
      paletteId: "aegean",
      assetRef: "city-atlas/scenes/city.jpg",
      logicalSize: [2896, 1448],
      audioProfile: "city-overview",
      audioCeiling: 0.58,
      sky: 0.255,
      status: "active-pilot",
      actionRefs: ["hearth"],
      staticFallback: "hearth",
    })
  );

  // 2. Nine districts + 42 exteriors + 42 future planned interiors
  for (const [districtId, sig] of Object.entries(DISTRICT_SIGNATURES)) {
    const isDistrictPilot = PILOT_IDS.includes(districtId);
    list.push(
      buildSceneProfile({
        id: districtId,
        kind: "district",
        districtId,
        paletteId: sig.paletteId,
        assetRef: `city-atlas/scenes/${districtId}.jpg`,
        logicalSize: [1774, 887],
        audioProfile: sig.audioProfile,
        audioCeiling: sig.audioCeiling,
        sky: sig.sky,
        status: isDistrictPilot ? "active-pilot" : "active-base",
        actionRefs: sig.pillars,
        staticFallback: districtId === "hearth-district" ? "hearth" : sig.pillars[0],
      })
    );

    for (const pillarId of sig.pillars) {
      const privacy = PRIVATE_THRESHOLD_IDS.has(pillarId) ? "neutral-private-threshold" : "decor-public";
      const isExtPilot = PILOT_IDS.includes(pillarId);
      list.push(
        buildSceneProfile({
          id: pillarId,
          kind: "exterior",
          districtId,
          paletteId: sig.paletteId,
          assetRef: `city-atlas/exteriors/${pillarId}.webp`,
          logicalSize: [1774, 887],
          audioProfile: pillarId === "hearth" ? "hearth-home" : sig.audioProfile,
          audioCeiling: sig.audioCeiling,
          sky: sig.sky,
          status: isExtPilot ? "active-pilot" : "active-base",
          privacy,
          actionRefs: [pillarId],
          staticFallback: pillarId,
        })
      );

      // 42 future interiors — explicitly marked status: "planned" (Athenaeum is initial G4 interior pilot only after G3)
      list.push(
        buildSceneProfile({
          id: `interior:${pillarId}`,
          kind: "interior",
          districtId,
          paletteId: sig.paletteId,
          assetRef: `city-atlas/exteriors/${pillarId}.webp`, // Static fallback until G4 interior artwork is approved
          logicalSize: [1774, 887],
          audioProfile: privacy === "neutral-private-threshold" ? "silent" : `${sig.paletteId}-interior`,
          audioCeiling: 0.4,
          sky: 0.1,
          status: "planned",
          privacy,
          actionRefs: [pillarId],
          staticFallback: pillarId,
        })
      );
    }
  }

  const byId = Object.create(null);
  for (const p of list) byId[p.id] = p;
  return freeze({
    version: 1,
    totalCount: list.length,
    list: freeze(list),
    byId: freeze(byId),
  });
}

export const SCENE_CATALOG = buildCatalog();

/** Look up any of the 94 SceneProfileV1 entries by stable ID. */
export function getSceneProfile(id) {
  return SCENE_CATALOG.byId[id] || null;
}

/** Validate all 94 x 6 = 564 scene-state combinations offline (V4.1 §4.2). */
export function validateSceneStateMatrix() {
  const errors = [];
  let checkedStates = 0;

  if (SCENE_CATALOG.totalCount !== 94) {
    errors.push(`Expected 94 planned environments, found ${SCENE_CATALOG.totalCount}`);
  }

  for (const profile of SCENE_CATALOG.list) {
    if (profile.version !== 1) errors.push(`${profile.id}: version must be 1`);
    if (!Array.isArray(profile.logicalSize) || profile.logicalSize[0] <= 0 || profile.logicalSize[1] <= 0) {
      errors.push(`${profile.id}: invalid logicalSize`);
    }
    if (!profile.staticFallback) errors.push(`${profile.id}: missing staticFallback`);
    if (PRIVATE_THRESHOLD_IDS.has(profile.id.replace(/^interior:/, "")) && profile.privacy !== "neutral-private-threshold") {
      errors.push(`${profile.id}: protected threshold must be neutral-private-threshold`);
    }
    if (profile.kind === "interior" && profile.status !== "planned") {
      errors.push(`${profile.id}: unbuilt interior must stay status planned`);
    }
    for (const variant of WORLD_VARIANTS) {
      const grade = resolveSceneGrade(profile.paletteId, variant, variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant, "neutral");
      if (!grade || grade.variant !== variant) {
        errors.push(`${profile.id}/${variant}: invalid resolved grade`);
      }
      checkedStates++;
    }
  }

  return freeze({
    ok: errors.length === 0,
    scenes: SCENE_CATALOG.totalCount,
    checkedStates,
    errors: freeze(errors),
  });
}

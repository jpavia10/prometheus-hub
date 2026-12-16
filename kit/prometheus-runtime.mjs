/* Prometheus Renaissance V4.1 — Shared Host Runtime & Cross-Engine Adapter Coordinator
 * Publishes ONE authoritative living-world runtime and ONE shared AudioFocus coordinator
 * for the entire Prometheus ecosystem without duplicating directors or AudioContexts:
 *
 *   1. Grok PR #83 Host Contract (`window.PrometheusRuntime`):
 *      - `world`: frozen read-only `WorldReader` (`{ snapshot(), subscribe() }`, NEVER exposes writable `controller`)
 *      - `audioFocus`: shared `kit/audio-focus.mjs` coordinator (`acquire({ ownerId, focusClass: "cinematic" })`)
 *      - `transitionBridge`: `planWorldTransition`, `transitionContextFromWorld`, `interpolateTransitionGrade`,
 *        `renderProceduralPortal`, `acquireTransitionAudioLease`
 *      - `capabilities`: frozen `CAPABILITIES_REGISTRY` (`prometheus.atmosphere.capabilities.v1`)
 *
 *   2. Duet PR #85 Mythos Adapter Contract (`window.PK_ATMOSPHERE`):
 *      - `setScene({ preset, intensity })` -> Mythos-scoped fictional atmospheric scene state
 *      - `release({ owner: "mythos" })` -> release only the fictional visual scene; sound is independently owned
 *        (honors Rank 1 reducedMotion & Rank 2 Work intensity <= 0.35; NEVER mutates global preferences/records)
 *      - `setAmbience({ bed, level, owner: "mythos" })` -> maps Mythos canonical beds
 *        (`sea`, `wind`, `fire`, `rain`, `cave`, `city`, `silence`) onto Carbon's single ambience & audio-focus engine
 *        (strictly gesture-gated, zero autoplay, zero competing AudioContext, immediate silence on `bed: "silence"`).
 */

import { getSharedAudioFocus } from "./audio-focus.mjs";
import {
  CAPABILITIES_REGISTRY,
  composeDynamicScene,
  translateMythosTurnCues,
} from "./atmosphere-capabilities.mjs";
import {
  DISTRICT_MOTIFS,
  JOURNEY_STAGES,
  atmosphereOfSnapshot,
  recordJourneyHop,
  readJourneyContinuity,
  clearJourneyContinuity,
  prewarmDestinationAtmosphere,
  transitionContextFromWorld,
  planWorldTransition,
  interpolateTransitionGrade,
  renderProceduralPortal,
  acquireTransitionAudioLease,
} from "./world-transition-bridge.mjs";
import {
  INTERACTION_KINDS,
  discoverSceneInteractables,
  createEnvironmentalInteractionEngine,
} from "../city-atlas/atmosphere/interactions.mjs";

const freeze = Object.freeze;

/** Maps Duet's Mythos PR #85 `atmosphere.scene` presets to V4.1 living-world presentation hints. */
export const MYTHOS_SCENE_PRESETS = freeze({
  "": freeze({ variant: "dusk", phase: "dusk", paletteId: "theatre", weather: "clear" }),
  clear: freeze({ variant: "day", phase: "day", paletteId: "theatre", weather: "clear" }),
  dawn: freeze({ variant: "dawn", phase: "dawn", paletteId: "sanctum", weather: "clear" }),
  day: freeze({ variant: "day", phase: "day", paletteId: "agora", weather: "clear" }),
  dusk: freeze({ variant: "dusk", phase: "dusk", paletteId: "theatre", weather: "clear" }),
  night: freeze({ variant: "night", phase: "night", paletteId: "sanctum", weather: "clear" }),
  "night-sea": freeze({ variant: "night", phase: "night", paletteId: "harbor", weather: "clear" }),
  sea: freeze({ variant: "dusk", phase: "dusk", paletteId: "harbor", weather: "clear" }),
  rain: freeze({ variant: "rain", phase: "dusk", paletteId: "harbor", weather: "rain" }),
  storm: freeze({ variant: "rain", phase: "night", paletteId: "harbor", weather: "rain" }),
  snow: freeze({ variant: "snow", phase: "day", paletteId: "sanctum", weather: "snow" }),
  mist: freeze({ variant: "dawn", phase: "dawn", paletteId: "oldtown", weather: "fog" }),
  embers: freeze({ variant: "night", phase: "night", paletteId: "foundry", weather: "clear" }),
  ash: freeze({ variant: "dusk", phase: "dusk", paletteId: "foundry", weather: "fog" }),
  stars: freeze({ variant: "night", phase: "night", paletteId: "sanctum", weather: "clear" }),
  hearth: freeze({ variant: "dusk", phase: "dusk", paletteId: "hearth", weather: "clear" }),
});

/** Maps Duet's Mythos PR #85 `sound.ambience` canonical beds onto Carbon's district audio profiles. */
export const MYTHOS_AUDIO_BEDS = freeze({
  sea: freeze({ audioProfile: "harbor-waterfront", variantOverride: null }),
  wind: freeze({ audioProfile: "sanctum-hilltop", variantOverride: null }),
  fire: freeze({ audioProfile: "hearth-home", variantOverride: null }),
  rain: freeze({ audioProfile: "harbor-waterfront", variantOverride: "rain" }),
  cave: freeze({ audioProfile: "mythos-cave", variantOverride: null }),
  city: freeze({ audioProfile: "city-overview", variantOverride: null }),
  silence: freeze({ audioProfile: "silent", variantOverride: null }),
});

function clamp01(n, fallback = 0) {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

function freezeReadOnlyReader(reader) {
  if (!reader || typeof reader.snapshot !== "function" || typeof reader.subscribe !== "function") {
    throw new TypeError("installPrometheusRuntime requires a WorldReader with snapshot() and subscribe()");
  }
  return freeze({
    snapshot: () => reader.snapshot(),
    subscribe: (fn) => reader.subscribe(fn),
  });
}

/**
 * Create the `PK_ATMOSPHERE` adapter consumed by Duet's Mythos `table-stage.js` (PR #85).
 * Scoped strictly to fictional scene presentation and optional gesture-gated ambience;
 * never mutates global WorldDirector preferences, Kairos/Aether records, or protected thresholds.
 */
export function createMythosAtmosphereAdapter({ reader, ambience = null, onSceneChange = null, onAmbienceChange = null } = {}) {
  const safeReader = reader ? freezeReadOnlyReader(reader) : null;
  let fictionalScene = freeze({
    active: false,
    preset: "",
    variant: "dusk",
    phase: "dusk",
    paletteId: "theatre",
    weather: "clear",
    intensity: 0,
    source: "fictional",
    timeMode: "fictional",
  });
  let fictionalBed = freeze({
    active: false,
    bed: "silence",
    audioProfile: "silent",
    level: 0,
    owner: "mythos",
  });

  function currentBounds() {
    const snap = safeReader?.snapshot?.() || null;
    const reduced = Boolean(snap && (!snap.motionAllowed || snap.tier === "still"));
    const isOff = Boolean(snap && (snap.mode === "scene-free" || snap.ambience === "off"));
    const isWork = Boolean(snap && snap.mode === "work");
    const maxIntensity = isOff ? 0 : isWork ? 0.35 : 0.84;
    return { snap, reduced, isOff, isWork, maxIntensity };
  }

  function setScene({ preset = "", intensity = 0.65 } = {}) {
    const cleanPreset = typeof preset === "string" ? preset.trim().toLowerCase().slice(0, 40) : "";
    if (!Object.hasOwn(MYTHOS_SCENE_PRESETS, cleanPreset)) return fictionalScene;
    const mapped = MYTHOS_SCENE_PRESETS[cleanPreset];
    const { isOff, maxIntensity } = currentBounds();
    const clampedIntensity = isOff ? 0 : +Math.min(maxIntensity, clamp01(intensity, 0.65)).toFixed(3);

    fictionalScene = freeze({
      active: clampedIntensity > 0 && cleanPreset !== "",
      preset: cleanPreset,
      variant: mapped.variant,
      phase: mapped.phase,
      paletteId: mapped.paletteId,
      weather: mapped.weather,
      intensity: clampedIntensity,
      source: "fictional",
      timeMode: "fictional",
    });

    try {
      onSceneChange?.(fictionalScene);
    } catch {
      /* isolate listener errors */
    }
    return fictionalScene;
  }

  function setAmbience({ bed = "silence", level = 0, owner = "mythos" } = {}) {
    const cleanBed = typeof bed === "string" ? bed.trim().toLowerCase() : "silence";
    const safeOwner = typeof owner === "string" && /^[a-z0-9_-]{1,32}$/i.test(owner) ? owner : "mythos";
    const mapped = MYTHOS_AUDIO_BEDS[cleanBed] || MYTHOS_AUDIO_BEDS.silence;
    const { snap, isOff, isWork } = currentBounds();
    const cleanLevel = cleanBed === "silence" || isOff ? 0 : +(clamp01(level, 0.4) * (isWork ? 0.35 : 1.0)).toFixed(3);

    fictionalBed = freeze({
      active: cleanLevel > 0 && mapped.audioProfile !== "silent",
      bed: MYTHOS_AUDIO_BEDS[cleanBed] ? cleanBed : "silence",
      audioProfile: cleanLevel > 0 ? mapped.audioProfile : "silent",
      level: cleanLevel,
      owner: safeOwner,
    });

    // Forward cleanly to Carbon's single ambience engine ONLY if it exists; never auto-creates AudioContext before gesture.
    if (ambience && typeof ambience.setFictionalAmbience === "function") {
      ambience.setFictionalAmbience(fictionalBed, snap);
    } else if (ambience && typeof ambience.update === "function" && ambience.isEnabled?.()) {
      const fictionalSnap = {
        ...(snap || { mode: "explore", ambience: "immersive", intensity: 0.84, muted: false }),
        variant: mapped.variantOverride || snap?.variant || "dusk",
        phase: snap?.phase || "dusk",
        muted: !fictionalBed.active || Boolean(snap?.muted),
      };
      ambience.update(fictionalSnap, fictionalBed.audioProfile);
    }

    try {
      onAmbienceChange?.(fictionalBed);
    } catch {
      /* isolate listener errors */
    }
    return fictionalBed;
  }

  function applyTurnCues(cues) {
    const snap = safeReader?.snapshot?.() || null;
    const translated = translateMythosTurnCues(cues, snap);
    if (!translated.ok) return translated;

    const comp = translated.composition;
    const { isOff, maxIntensity } = currentBounds();
    const clampedIntensity = isOff ? 0 : +Math.min(maxIntensity, comp.worldOverride?.intensity ?? 0.65).toFixed(3);

    fictionalScene = freeze({
      active: clampedIntensity > 0,
      preset: translated.scenePreset,
      variant: comp.variant,
      phase: comp.phase,
      paletteId: comp.paletteId,
      weather: translated.fictionalWeather === "none" ? "clear" : translated.fictionalWeather,
      intensity: clampedIntensity,
      source: "fictional",
      timeMode: "fictional",
      backdrop: translated.backdrop,
      lightMood: translated.lightMood,
    });

    try {
      onSceneChange?.(fictionalScene);
    } catch {
      /* isolate listener errors */
    }

    setAmbience({
      bed: translated.ambience.bed,
      level: translated.ambience.level,
      owner: translated.ambience.owner,
    });

    return freeze({
      ...translated,
      scene: fictionalScene,
      ambience: fictionalBed,
    });
  }

  // Mythos releases the visual cue separately from its sound bed. An absent
  // scene on the next turn must not silence an independently retained bed.
  function release({ owner = "mythos" } = {}) {
    if (owner !== "mythos") return fictionalScene;
    if (!fictionalScene.active && !fictionalScene.preset) return fictionalScene;
    return setScene({ preset: "", intensity: 0 });
  }

  function clearFictional() {
    setScene({ preset: "", intensity: 0 });
    setAmbience({ bed: "silence", level: 0, owner: "mythos" });
    return freeze({ scene: fictionalScene, ambience: fictionalBed });
  }

  return freeze({
    version: 2,
    provider: "carbon",
    setScene,
    setAmbience,
    applyTurnCues,
    release,
    clearFictional,
    composeDynamicScene,
    translateMythosTurnCues,
    getCapabilities: () => CAPABILITIES_REGISTRY,
    registry: CAPABILITIES_REGISTRY,
    getState: () => freeze({ scene: fictionalScene, ambience: fictionalBed }),
  });
}

/**
 * Install the unified host runtime globals (`window.PrometheusRuntime` for Grok PR #83 and
 * `window.PK_ATMOSPHERE` for Duet PR #85) and return a cleanup handle.
 */
export function installPrometheusRuntime({
  reader,
  audioFocus = getSharedAudioFocus(),
  ambience = null,
  interactions = null,
  scopeMythos = null,
  onMythosScene = null,
  onMythosAmbience = null,
  target = typeof globalThis !== "undefined" ? globalThis : null,
} = {}) {
  const safeWorld = freezeReadOnlyReader(reader);
  const ownsInteractions = !interactions;
  const interactionEngine = interactions || createEnvironmentalInteractionEngine({ world: safeWorld, ambience });
  const continuity = freeze({
    stages: JOURNEY_STAGES,
    recordHop: (hop, storage) => recordJourneyHop({ ...hop, snapshot: hop?.snapshot || safeWorld.snapshot() }, storage),
    read: readJourneyContinuity,
    clear: clearJourneyContinuity,
  });
  const transitionBridge = freeze({
    DISTRICT_MOTIFS,
    JOURNEY_STAGES,
    atmosphereOfSnapshot,
    recordJourneyHop,
    readJourneyContinuity,
    clearJourneyContinuity,
    prewarmDestinationAtmosphere,
    transitionContextFromWorld,
    planWorldTransition,
    interpolateTransitionGrade,
    renderProceduralPortal,
    acquireTransitionAudioLease,
  });

  const runtime = freeze({
    version: 1,
    source: "host",
    world: safeWorld,
    audioFocus,
    atmosphereOf: (sceneId = null, opts = {}) => atmosphereOfSnapshot(safeWorld.snapshot(), sceneId, opts),
    prewarm: prewarmDestinationAtmosphere,
    continuity,
    interactions: freeze({
      engine: interactionEngine,
      kinds: INTERACTION_KINDS,
      discover: discoverSceneInteractables,
      createEngine: createEnvironmentalInteractionEngine,
    }),
    transitionBridge,
    capabilities: CAPABILITIES_REGISTRY,
  });

  const adapter = createMythosAtmosphereAdapter({
    reader: safeWorld,
    ambience,
    onSceneChange: onMythosScene,
    onAmbienceChange: onMythosAmbience,
  });

  const pkAtmosphere = scopeMythos ? scopeMythos(adapter) : adapter;
  const prevRuntime = target ? target.PrometheusRuntime : undefined;
  const prevPk = target ? target.PK_ATMOSPHERE : undefined;

  if (target) {
    target.PrometheusRuntime = runtime;
    target.PK_ATMOSPHERE = pkAtmosphere;
  }

  let disposed = false;
  function uninstall() {
    if (disposed || !target) return;
    disposed = true;
    if (ownsInteractions) interactionEngine.dispose();
    if (target.PrometheusRuntime === runtime) {
      if (prevRuntime === undefined) delete target.PrometheusRuntime;
      else target.PrometheusRuntime = prevRuntime;
    }
    if (target.PK_ATMOSPHERE === pkAtmosphere) {
      if (prevPk === undefined) delete target.PK_ATMOSPHERE;
      else target.PK_ATMOSPHERE = prevPk;
    }
  }

  return freeze({
    runtime,
    pkAtmosphere,
    uninstall,
  });
}

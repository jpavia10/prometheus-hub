/* Prometheus Renaissance V4.1 — Shared Composable Environmental Interaction Engine (§5)
 * Reusable controller for destination experiences to mount interactive environmental objects
 * without duplicating code:
 *   - fireplace / brazier (stoke embers + subtle crackle when audio enabled)
 *   - lantern / candle (kindle / brighten / dim porch & courtyard lanterns)
 *   - window / shutter (owner-chosen interior study/home lamp warmth; ZERO occupancy/schedule inference)
 *   - water (concentric specular ripple rings + subtle droplet shimmer)
 *   - shelter (step under portico/porch/arcade -> rain visual hush & 1750 Hz acoustic roof muffle)
 *   - beacon / gnomon (Observatory dome glint, Harbor Fresnel sweep, Agora sundial alignment)
 *
 * Guarantees:
 *   - Temporary session aesthetic changes by default; explicit `saveScenePreference()` & `restoreDefaults()`.
 *   - Strictly non-identifying public schema (`prometheus.world.interactions.v1`, max 32 public scenes).
 *   - Protected private thresholds (`titan`, `midas`, `continuity`, paused `fleet`) reject all interactions
 *     and NEVER write storage.
 *   - Reduced-motion accessible alternative: zero animated particles/RAF, instant calm static lighting/shelter
 *     shift + descriptive announcement string for `aria-live="polite"`.
 *   - Complete `dispose()` lifecycle cleanup (zero leaked listeners, timers, or residual shelter muffle).
 */

import { getSceneProfile } from "./catalog.mjs";
import { getSceneMask } from "./pilot-masks.mjs";
import { getDistrictPersonality } from "./personalities.mjs";

const freeze = Object.freeze;

export const INTERACTION_KINDS = freeze(["lantern", "fireplace", "window", "water", "shelter", "beacon"]);
export const INTERACTION_PREFS_KEY = "prometheus.world.interactions.v1";

const LANTERN_STATES = freeze(["warm", "bright", "dim"]);
const LANTERN_GAINS = freeze({ warm: 1.0, bright: 1.28, dim: 0.55 });
const WINDOW_STATES = freeze(["cozy", "radiant", "quiet"]);
const WINDOW_GAINS = freeze({ cozy: 1.0, radiant: 1.22, quiet: 0.5 });

const PROTECTED_IDS = new Set(["titan", "midas", "continuity", "fleet"]);
const MAX_SAVED_SCENES = 32;
const MAX_IMPULSES = 3;

function resolveProfile(sceneIdOrProfile) {
  if (!sceneIdOrProfile) return null;
  if (typeof sceneIdOrProfile === "string") return getSceneProfile(sceneIdOrProfile);
  return sceneIdOrProfile;
}

function isProtected(profile) {
  if (!profile) return true;
  return (
    PROTECTED_IDS.has(profile.id) ||
    profile.privacy === "neutral-private-threshold" ||
    profile.status === "paused"
  );
}

/**
 * Auto-discover composable interactive objects for any scene from its verified mask and district personality.
 * Returns `[]` unconditionally for protected private thresholds (`titan`, `midas`, `continuity`, `fleet`).
 */
export function discoverSceneInteractables(sceneIdOrProfile, explicitMask = null) {
  const profile = resolveProfile(sceneIdOrProfile);
  if (!profile || isProtected(profile)) return freeze([]);
  const mask = explicitMask || getSceneMask(profile);
  const personality = getDistrictPersonality(profile);
  const [W, H] = profile.logicalSize || [1600, 900];
  const items = [];

  // 1. Fireplace / Forge / Stage Brazier
  const fireActor = (mask?.signsOfLife || []).find((a) => a.kind === "fire-flicker");
  if (fireActor) {
    const label =
      profile.districtId === "foundry-quarter"
        ? "Stoke Forge Furnace"
        : profile.districtId === "theatre"
          ? "Kindle Stage Braziers"
          : profile.districtId === "acropolis"
            ? "Warm Reading Brazier"
            : profile.districtId === "sanctum"
              ? "Kindle Observatory Brazier"
              : profile.districtId === "harbor"
                ? "Kindle Quay Lanterns"
                : profile.districtId === "civic-forum" || profile.districtId === "agora"
                  ? "Kindle Courtyard Sconces"
                  : "Stoke Hearth Fire";
    items.push(
      freeze({
        id: `${profile.id}:fireplace`,
        kind: "fireplace",
        label,
        anchor: freeze([fireActor.x, fireActor.y]),
        hitRadius: 190,
      })
    );
  }

  // 2. Courtyard / Porch / Pier Lanterns
  const candles = mask?.candles || [];
  if (candles.length > 0) {
    const [cx, cy] = candles[0];
    items.push(
      freeze({
        id: `${profile.id}:lantern`,
        kind: "lantern",
        label: "Cycle Lantern Warmth",
        anchor: freeze([cx, cy]),
        hitRadius: 145,
      })
    );
  }

  // 3. Architectural Interior Windows (strictly aesthetic owner choice, never occupancy)
  if ((mask?.windows?.length || 0) > 0 || (mask?.panes?.length || 0) > 0) {
    const homeCenter = profile.homeUV
      ? [Math.round(profile.homeUV[0] * W), Math.round(profile.homeUV[1] * H)]
      : [Math.round(W * 0.5), Math.round(H * 0.54)];
    items.push(
      freeze({
        id: `${profile.id}:window`,
        kind: "window",
        label: "Adjust Interior Lamps",
        anchor: freeze(homeCenter),
        hitRadius: 165,
      })
    );
  }

  // 4. Water Features (Harbor basin, pools, canals, fountains)
  const ripples = mask?.ripples || [];
  if (ripples.length > 0) {
    const [rx, ry, rw, rh] = ripples[0];
    items.push(
      freeze({
        id: `${profile.id}:water`,
        kind: "water",
        label: "Ripple Water Surface",
        anchor: freeze([rx, ry]),
        hitRadius: Math.max(120, Math.round(Math.max(rw || 120, rh || 90) * 0.65)),
      })
    );
  }

  // 5. Weather Shelter (Portico / Porch / Arcade / Roof)
  if (personality.hasArchitecturalShelter) {
    items.push(
      freeze({
        id: `${profile.id}:shelter`,
        kind: "shelter",
        label: `Shelter · ${personality.shelterLabel || "Portico"}`,
        anchor: freeze([Math.round(W * 0.24), Math.round(H * 0.68)]),
        hitRadius: 140,
      })
    );
  }

  // 6. Astronomical / Maritime / Solar Beacon or Gnomon
  const lighthouse = (mask?.signsOfLife || []).find((a) => a.kind === "lighthouse-sweep");
  if (
    lighthouse ||
    profile.id === "observatory" ||
    profile.id === "sanctum" ||
    profile.id === "kairos" ||
    profile.id === "agora"
  ) {
    const anchor = lighthouse ? [lighthouse.x, lighthouse.y] : [Math.round(W * 0.52), Math.round(H * 0.34)];
    const label = lighthouse
      ? "Pulse Harbor Beacon"
      : profile.id === "observatory" || profile.id === "sanctum"
        ? "Align Observatory Dome"
        : "Sweep Sundial Gnomon";
    items.push(
      freeze({
        id: `${profile.id}:beacon`,
        kind: "beacon",
        label,
        anchor: freeze(anchor),
        hitRadius: 150,
      })
    );
  }

  return freeze(items);
}

function defaultSceneState(sceneId) {
  return {
    sceneId,
    lanternLevel: "warm",
    windowLevel: "cozy",
    sheltered: false,
    beaconAligned: false,
    fireplaceBoostUntilMs: 0,
    fireplaceStaticBoost: false,
    impulses: [],
    persisted: false,
    lastAnnouncement: "",
  };
}

function sanitizeSavedMap(raw) {
  const clean = Object.create(null);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return clean;
  let count = 0;
  for (const [sceneId, entry] of Object.entries(raw)) {
    if (count >= MAX_SAVED_SCENES) break;
    if (typeof sceneId !== "string" || !/^[a-z0-9-]{1,40}$/.test(sceneId)) continue;
    const prof = getSceneProfile(sceneId);
    if (!prof || isProtected(prof)) continue;
    if (!entry || typeof entry !== "object") continue;
    const lanternLevel = LANTERN_STATES.includes(entry.lanternLevel) ? entry.lanternLevel : "warm";
    const windowLevel = WINDOW_STATES.includes(entry.windowLevel) ? entry.windowLevel : "cozy";
    const sheltered = Boolean(entry.sheltered);
    clean[sceneId] = { lanternLevel, windowLevel, sheltered };
    count++;
  }
  return clean;
}

/**
 * Create a shared composable environmental interaction engine.
 * Destinations can mount it directly or via `window.PrometheusRuntime.interactions`.
 */
export function createEnvironmentalInteractionEngine({
  world = null,
  ambience = null,
  preferencesController = null,
  storage = typeof globalThis !== "undefined" ? globalThis.localStorage : null,
  now = () => Date.now(),
} = {}) {
  let disposed = false;
  let storageStatus = "ok";
  let activeSceneId = null;
  const states = new Map();
  const subscribers = new Set();
  let savedPrefs = loadSavedPreferences();

  function loadSavedPreferences() {
    if (!storage || typeof storage.getItem !== "function") return Object.create(null);
    try {
      const raw = storage.getItem(INTERACTION_PREFS_KEY);
      if (!raw) return Object.create(null);
      return sanitizeSavedMap(JSON.parse(raw));
    } catch {
      return Object.create(null);
    }
  }

  function writeSavedPreferences() {
    if (!storage || typeof storage.setItem !== "function") {
      storageStatus = "session-only";
      return false;
    }
    try {
      const keys = Object.keys(savedPrefs);
      if (keys.length === 0 && typeof storage.removeItem === "function") {
        storage.removeItem(INTERACTION_PREFS_KEY);
      } else {
        storage.setItem(INTERACTION_PREFS_KEY, JSON.stringify(savedPrefs));
      }
      storageStatus = "ok";
      return true;
    } catch {
      storageStatus = "session-only";
      return false;
    }
  }

  function ensureState(sceneId) {
    let st = states.get(sceneId);
    if (!st) {
      st = defaultSceneState(sceneId);
      const saved = savedPrefs[sceneId];
      if (saved) {
        st.lanternLevel = saved.lanternLevel;
        st.windowLevel = saved.windowLevel;
        st.sheltered = saved.sheltered;
        st.persisted = true;
      }
      states.set(sceneId, st);
    }
    return st;
  }

  function emit(sceneId) {
    const snap = getSceneState(sceneId);
    for (const fn of subscribers) {
      try {
        fn(snap);
      } catch {
        /* isolate subscriber errors */
      }
    }
  }

  function readWorldBounds() {
    const snap = world?.snapshot?.() || null;
    const osReduced =
      typeof globalThis !== "undefined" &&
      typeof globalThis.matchMedia === "function" &&
      Boolean(globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const sceneFree = Boolean(snap && (snap.mode === "scene-free" || snap.ambience === "off"));
    const reduced = Boolean(osReduced || (snap && (snap.reducedMotion || !snap.motionAllowed || snap.tier === "still")));
    const isWork = Boolean(snap && snap.mode === "work");
    return { snap, sceneFree, reduced, isWork };
  }

  function getSceneState(sceneIdOrProfile) {
    const profile = resolveProfile(sceneIdOrProfile);
    const id = profile?.id || (typeof sceneIdOrProfile === "string" ? sceneIdOrProfile : "hearth");
    if (!profile || isProtected(profile)) {
      return freeze({
        sceneId: id,
        protected: true,
        lanternLevel: "warm",
        lanternGain: 1.0,
        windowLevel: "cozy",
        windowGain: 1.0,
        sheltered: false,
        beaconAligned: false,
        fireplaceBoost: 0,
        persisted: false,
        impulses: freeze([]),
        lastAnnouncement: "",
      });
    }
    const st = ensureState(id);
    const tNow = now();
    st.impulses = st.impulses.filter((it) => tNow - it.atMs < it.durMs);
    const { reduced } = readWorldBounds();
    const boostRemain = Math.max(0, st.fireplaceBoostUntilMs - tNow);
    const fireplaceBoost = reduced
      ? st.fireplaceStaticBoost
        ? 0.22
        : 0
      : boostRemain > 0
        ? +(0.28 * Math.min(1, boostRemain / 6000)).toFixed(3)
        : 0;

    return freeze({
      sceneId: id,
      protected: false,
      lanternLevel: st.lanternLevel,
      lanternGain: LANTERN_GAINS[st.lanternLevel] ?? 1.0,
      windowLevel: st.windowLevel,
      windowGain: WINDOW_GAINS[st.windowLevel] ?? 1.0,
      sheltered: st.sheltered,
      beaconAligned: st.beaconAligned,
      fireplaceBoost,
      persisted: st.persisted,
      impulses: freeze(reduced ? [] : st.impulses.map((it) => freeze({ ...it }))),
      lastAnnouncement: st.lastAnnouncement,
    });
  }

  /** Sync active scene shelter acoustic state when navigating between scenes. */
  function activateScene(sceneIdOrProfile) {
    if (disposed) return null;
    const profile = resolveProfile(sceneIdOrProfile);
    if (!profile || isProtected(profile)) {
      activeSceneId = null;
      ambience?.setShelterMuffle?.(false);
      return getSceneState(sceneIdOrProfile);
    }
    activeSceneId = profile.id;
    const st = ensureState(profile.id);
    ambience?.setShelterMuffle?.(st.sheltered);
    return getSceneState(profile.id);
  }

  /**
   * Trigger a typed environmental interaction on a scene (`fireplace`, `lantern`, `window`, `water`, `shelter`, `beacon`).
   * Honors V4.1 precedence (reduced motion -> instant calm static shift with 0 animated particles;
   * scene-free & protected thresholds -> safe no-op).
   */
  function trigger(sceneIdOrProfile, kind, { u = null, v = null } = {}) {
    if (disposed) {
      return freeze({ ok: false, reason: "disposed", animated: false, announcement: "" });
    }
    const profile = resolveProfile(sceneIdOrProfile);
    if (!profile || isProtected(profile)) {
      return freeze({
        ok: false,
        reason: "scene-free-or-protected",
        animated: false,
        announcement: "Protected threshold remains calm and neutral.",
      });
    }
    if (!INTERACTION_KINDS.includes(kind)) {
      return freeze({
        ok: false,
        reason: "unknown-interaction",
        animated: false,
        announcement: "",
      });
    }
    const { sceneFree, reduced, isWork } = readWorldBounds();
    if (sceneFree) {
      return freeze({
        ok: false,
        reason: "scene-free-or-protected",
        animated: false,
        announcement: "Scene-free mode active; environmental interaction skipped.",
      });
    }

    const mask = getSceneMask(profile);
    const interactables = discoverSceneInteractables(profile, mask);
    const matched = interactables.find((it) => it.kind === kind);
    const st = ensureState(profile.id);
    activeSceneId = profile.id;
    const tNow = now();
    const canSpawnImpulse = !reduced && !isWork;
    const anchorX = Number.isFinite(u) ? u : matched?.anchor?.[0] ?? (profile.logicalSize?.[0] || 1600) * 0.5;
    const anchorY = Number.isFinite(v) ? v : matched?.anchor?.[1] ?? (profile.logicalSize?.[1] || 900) * 0.55;

    let announcement = "";
    if (kind === "fireplace") {
      if (reduced) {
        st.fireplaceStaticBoost = !st.fireplaceStaticBoost;
        st.fireplaceBoostUntilMs = 0;
        announcement = st.fireplaceStaticBoost
          ? `${profile.id} hearth warmth lifted (static reduced-motion glow).`
          : `${profile.id} hearth warmth returned to calm baseline.`;
      } else {
        st.fireplaceBoostUntilMs = tNow + 6000;
        if (canSpawnImpulse) {
          st.impulses.push({ type: "ember", x: anchorX, y: anchorY, atMs: tNow, durMs: 1850 });
          if (st.impulses.length > MAX_IMPULSES) st.impulses.shift();
        }
        announcement = `${matched?.label || "Hearth stoked"}: warm ember glow lifted.`;
      }
      ambience?.triggerInteractionCue?.("fireplace", 0.62);
    } else if (kind === "lantern") {
      const idx = LANTERN_STATES.indexOf(st.lanternLevel);
      st.lanternLevel = LANTERN_STATES[(idx + 1) % LANTERN_STATES.length];
      st.persisted = false;
      announcement = reduced
        ? `Lanterns set to ${st.lanternLevel} (static reduced-motion presentation).`
        : `Lanterns set to ${st.lanternLevel} warmth.`;
      ambience?.triggerInteractionCue?.("lantern", st.lanternLevel === "bright" ? 0.65 : 0.42);
    } else if (kind === "window") {
      const idx = WINDOW_STATES.indexOf(st.windowLevel);
      st.windowLevel = WINDOW_STATES[(idx + 1) % WINDOW_STATES.length];
      st.persisted = false;
      announcement = `Interior window lamps set to ${st.windowLevel} aesthetic glow.`;
      ambience?.triggerInteractionCue?.("window", 0.45);
    } else if (kind === "water") {
      if (canSpawnImpulse) {
        st.impulses.push({ type: "ripple", x: anchorX, y: anchorY, atMs: tNow, durMs: 1650 });
        if (st.impulses.length > MAX_IMPULSES) st.impulses.shift();
        announcement = "Concentric ripples across water surface.";
      } else {
        announcement = "Water reflection highlighted calmly (reduced-motion static presentation).";
      }
      ambience?.triggerInteractionCue?.("water", 0.55);
    } else if (kind === "shelter") {
      st.sheltered = !st.sheltered;
      st.persisted = false;
      const personality = getDistrictPersonality(profile);
      const shelterName = personality.shelterLabel || "architectural shelter";
      ambience?.setShelterMuffle?.(st.sheltered);
      ambience?.triggerInteractionCue?.("shelter", 0.45);
      announcement = st.sheltered
        ? `${shelterName} active: rain hushed and acoustics sheltered${reduced ? " (static reduced-motion presentation)" : ""}.`
        : `Stepped back into open air from ${shelterName}.`;
    } else if (kind === "beacon") {
      st.beaconAligned = !st.beaconAligned;
      if (canSpawnImpulse) {
        st.impulses.push({ type: "beacon", x: anchorX, y: anchorY, atMs: tNow, durMs: 2100 });
        if (st.impulses.length > MAX_IMPULSES) st.impulses.shift();
      }
      ambience?.triggerInteractionCue?.("beacon", 0.52);
      announcement = st.beaconAligned
        ? `${matched?.label || "Beacon"} aligned${reduced ? " (static reduced-motion presentation)" : ""}.`
        : `${matched?.label || "Beacon"} returned to ambient cadence.`;
    }

    st.lastAnnouncement = announcement;
    emit(profile.id);

    return freeze({
      ok: true,
      sceneId: profile.id,
      kind,
      animated: canSpawnImpulse && (kind === "fireplace" || kind === "water" || kind === "beacon"),
      announcement,
      state: getSceneState(profile.id),
    });
  }

  /** Hit-test logical scene coordinates `(u, v)` against discovered interactive anchors. */
  function triggerAtPoint(sceneIdOrProfile, { u, v } = {}) {
    if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
    const profile = resolveProfile(sceneIdOrProfile);
    if (!profile || isProtected(profile)) return null;
    const items = discoverSceneInteractables(profile);
    let best = null;
    let bestDist = Infinity;
    for (const item of items) {
      if (item.kind === "shelter") continue; // Shelter is explicit button/portico control rather than stray canvas click
      const d = Math.hypot(u - item.anchor[0], v - item.anchor[1]);
      if (d <= item.hitRadius && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    if (!best) return null;
    return trigger(profile, best.kind, { u, v });
  }

  /** Explicitly save non-identifying per-scene aesthetic interaction preferences. */
  function saveScenePreference(sceneIdOrProfile, { syncGlobalIntensity = false } = {}) {
    const profile = resolveProfile(sceneIdOrProfile);
    if (!profile || isProtected(profile)) {
      return freeze({ ok: false, reason: "protected", storageStatus });
    }
    const st = ensureState(profile.id);
    savedPrefs[profile.id] = {
      lanternLevel: st.lanternLevel,
      windowLevel: st.windowLevel,
      sheltered: st.sheltered,
    };
    const saved = writeSavedPreferences();
    st.persisted = saved;
    if (syncGlobalIntensity && preferencesController && typeof preferencesController.setPreferences === "function") {
      try {
        const rev = preferencesController.getPreferences().rev;
        const targetInt = st.lanternLevel === "bright" ? 0.84 : st.lanternLevel === "dim" ? 0.56 : 0.72;
        preferencesController.setPreferences({ intensity: targetInt }, rev);
      } catch {
        /* ignore unauthorized controller */
      }
    }
    st.lastAnnouncement = saved
      ? `Saved ${profile.id} aesthetic preferences (${st.lanternLevel} lanterns, ${st.windowLevel} windows${st.sheltered ? ", sheltered" : ""}).`
      : `Stored ${profile.id} preferences for this session only (storage unavailable).`;
    emit(profile.id);
    return freeze({ ok: true, persisted: saved, storageStatus, state: getSceneState(profile.id) });
  }

  /** Restore a single scene (or all scenes when omitted) to canonical default presentation & clear saved overrides. */
  function restoreDefaults(sceneIdOrProfile = null) {
    if (sceneIdOrProfile) {
      const profile = resolveProfile(sceneIdOrProfile);
      const id = profile?.id || String(sceneIdOrProfile);
      delete savedPrefs[id];
      writeSavedPreferences();
      const fresh = defaultSceneState(id);
      fresh.lastAnnouncement = `Restored ${id} environmental defaults.`;
      states.set(id, fresh);
      if (activeSceneId === id) ambience?.setShelterMuffle?.(false);
      emit(id);
      return getSceneState(id);
    }

    savedPrefs = Object.create(null);
    writeSavedPreferences();
    const ids = [...states.keys()];
    states.clear();
    ambience?.setShelterMuffle?.(false);
    for (const id of ids) emit(id);
    return freeze({ restoredAll: true, count: ids.length });
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return () => {};
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    subscribers.clear();
    states.clear();
    activeSceneId = null;
    ambience?.setShelterMuffle?.(false);
  }

  return freeze({
    listInteractables: (sceneIdOrProfile) => discoverSceneInteractables(sceneIdOrProfile),
    activateScene,
    getSceneState,
    trigger,
    triggerAtPoint,
    saveScenePreference,
    restoreDefaults,
    subscribe,
    dispose,
    getStorageStatus: () => storageStatus,
    isDisposed: () => disposed,
  });
}

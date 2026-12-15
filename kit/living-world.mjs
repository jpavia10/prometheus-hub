/* Prometheus Renaissance V4.1 — Authoritative Production Living World Runtime (kit/living-world.mjs)
 * Single per-page runtime coordinator shared across all non-protected Prometheus pillar destinations,
 * thresholds, and interiors (loaded non-blockingly via kit/audio.js, modulating kit/world.js,
 * Athenaeum sky continuity, Grok PR #83 window.PrometheusRuntime, and Duet Mythos window.PK_ATMOSPHERE).
 *
 * Guarantees:
 *   - Protected private boundaries (`continuity`, `money`, `midas`, `titan`) return immediately with
 *     ZERO DOM mutations, ZERO storage writes, ZERO globals, and ZERO audio.
 *   - Calm stillness pillar (`sylade` / `presence`, Charter §16) never injects floating UI chrome.
 *   - ONE WorldDirector (with BroadcastChannel cross-tab sync), ONE canonical Aether PR #107 bridge
 *     (explicit artistic fallback when absent — zero parallel weather qualifier), ONE AudioFocus,
 *     ONE gesture-gated AmbienceEngine, and ONE EnvironmentalInteractionEngine.
 *   - Zero autoplay, zero network calls, zero PII/location/occupancy leakage, zero header.bar overflow.
 *   - Full lifecycle cleanup on hidden tabs, prefers-reduced-motion changes, and pagehide.
 */

import { createWorldDirector, WORLD_VARIANTS } from "./world-director.mjs";
import { getSharedAudioFocus } from "./audio-focus.mjs";
import { installPrometheusRuntime } from "./prometheus-runtime.mjs";
import { getSceneProfile } from "../city-atlas/atmosphere/catalog.mjs";
import { resolveContinuousSceneGrade } from "../city-atlas/atmosphere/grades.mjs";
import { getDistrictPersonality } from "../city-atlas/atmosphere/personalities.mjs";
import { createAmbienceEngine } from "../city-atlas/atmosphere/ambience.mjs";
import { connectAetherWeatherBridge } from "../city-atlas/atmosphere/aether-bridge.mjs";
import { createEnvironmentalInteractionEngine } from "../city-atlas/atmosphere/interactions.mjs";
import { readJourneyContinuity, recordJourneyHop } from "../city-atlas/atmosphere/continuity.mjs";

const freeze = Object.freeze;

export const PROTECTED_PILLARS = freeze(new Set(["continuity", "money", "midas", "titan"]));
const QUIET_NO_CHROME_PILLARS = new Set(["sylade", "presence"]);

let activeSingleton = null;

function normalizeSceneId(pillarId) {
  const raw = String(pillarId || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "sylade") return "presence";
  return raw;
}

function parseHexRgb01(hex) {
  const clean = String(hex || "#c8ced8").replace(/^#/, "");
  const full = clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [0.78, 0.81, 0.85];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function mixRgb01(a, b, t) {
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  return [
    +(a[0] + (b[0] - a[0]) * k).toFixed(4),
    +(a[1] + (b[1] - a[1]) * k).toFixed(4),
    +(a[2] + (b[2] - a[2]) * k).toFixed(4),
  ];
}

function provenanceLabel(snap, qual = null) {
  if (!snap) return "Artistic fallback";
  if (snap.source === "actual" && snap.observedAtMs) {
    const t = new Date(snap.observedAtMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return `Live · ${t}`;
  }
  if (snap.source === "stale" && snap.observedAtMs) {
    const t = new Date(snap.observedAtMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return `Stale · ${t}`;
  }
  if (snap.source === "fallback") return "Offline fallback";
  if (snap.source === "fictional") return "Fictional scene";
  if (snap.previewReason === "canonical-aether-adapter-unavailable" || qual?.adapterAvailable === false) {
    return "Artistic fallback";
  }
  if (qual?.observation) return "Artistic override";
  return "Artistic preview";
}

function variantGlyph(variant) {
  switch (variant) {
    case "dawn": return "🌅";
    case "day": return "☀";
    case "dusk": return "🌇";
    case "night": return "☾";
    case "rain": return "☂";
    case "snow": return "❄";
    default: return "✦";
  }
}

function isPaletteShortcut(e) {
  return e.key === "/" || ((e.ctrlKey || e.metaKey) && String(e.key || "").toLowerCase() === "k");
}

/**
 * Derive normalized shader + CSS atmospheric modulation from WorldSnapshotV1, SceneProfileV1,
 * and active EnvironmentalInteractionEngine state.
 */
export function computePillarAtmosphere(snapshot, profile, interactionState = null) {
  const snap = snapshot || {};
  const mode = snap.mode || "explore";
  const variant = snap.variant || "dusk";
  const phase = snap.phase || (variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant);
  const season = snap.season || "neutral";
  const intensity = Number.isFinite(snap.intensity) ? snap.intensity : 0.78;
  const off = mode === "scene-free" || snap.ambience === "off" || intensity <= 0;

  if (off) {
    return freeze({
      variant,
      phase,
      mode,
      tintRgb: freeze([0.92, 0.94, 0.98]),
      skyTop: "#0a0e16",
      skyHorizon: "#141c28",
      rimColor: "#c8d0dc",
      lightGain: 0.45,
      mistGain: 0.15,
      dimGain: 0.78,
      motionScale: 0,
      washCss: "none",
      washOpacity: 0,
      warmth: 0.25,
    });
  }

  const paletteId = profile?.paletteId || "aegean";
  const grade = resolveContinuousSceneGrade(paletteId, variant, phase, season, null);
  const skyHorizon = parseHexRgb01(grade.skyHorizon);
  const rim = parseHexRgb01(grade.rimColor);
  const rawTint = mixRgb01(skyHorizon, rim, phase === "night" ? 0.35 : 0.5);
  // Keep readable brightness on dark-theme pillar pages while preserving real time/weather shift
  const lift = phase === "night" ? 0.52 : variant === "rain" ? 0.62 : variant === "snow" ? 0.86 : variant === "day" ? 0.94 : 0.76;
  const tintRgb = freeze([
    +(0.22 + rawTint[0] * lift).toFixed(4),
    +(0.22 + rawTint[1] * lift).toFixed(4),
    +(0.24 + rawTint[2] * lift).toFixed(4),
  ]);

  const winGain = Number.isFinite(interactionState?.windowGain) ? interactionState.windowGain : 1.0;
  const lanternGain = Number.isFinite(interactionState?.lanternGain) ? interactionState.lanternGain : 1.0;
  const fireBoost = Number.isFinite(interactionState?.fireplaceBoost) ? interactionState.fireplaceBoost : 0;
  const beaconBoost = interactionState?.beaconAligned ? 0.22 : 0;
  const shelterFactor = interactionState?.sheltered ? 0.55 : 1.0;

  const baseWarmth = Number.isFinite(grade.warmth) ? grade.warmth : 0.65;
  const lightGain = +Math.max(
    0.35,
    Math.min(1.65, (0.55 + baseWarmth * 0.7) * Math.max(winGain, lanternGain) + fireBoost * 0.65 + beaconBoost)
  ).toFixed(3);
  const mistGain = +Math.max(
    0.15,
    Math.min(1.8, (0.45 + (grade.hazeAlpha || 0.2) * 2.2) * shelterFactor)
  ).toFixed(3);
  const dimGain = +(mode === "work" ? 0.88 : phase === "night" ? 0.9 : 1.0).toFixed(3);
  const reduced = snap.motionAllowed === false || snap.tier === "still";
  const motionScale = reduced ? 0 : mode === "work" ? 0.35 : mode === "rest" ? 0.65 : 1.0;

  const washAlpha = +(Math.min(0.22, (phase === "night" ? 0.16 : variant === "rain" ? 0.15 : variant === "day" ? 0.08 : 0.14) * intensity)).toFixed(3);
  const washCss = `radial-gradient(110% 80% at 50% 0%, ${grade.skyHorizon}55 0%, ${grade.skyTop}26 52%, transparent 100%)`;

  return freeze({
    variant,
    phase,
    mode,
    tintRgb,
    skyTop: grade.skyTop,
    skyHorizon: grade.skyHorizon,
    rimColor: grade.rimColor,
    lightGain,
    mistGain,
    dimGain,
    motionScale,
    washCss,
    washOpacity: washAlpha,
    warmth: +Math.min(1, baseWarmth + fireBoost * 0.3).toFixed(3),
  });
}

function mountThresholdChrome({
  sceneId,
  profile,
  personality,
  director,
  world,
  aetherBridge,
  ambience,
  interactions,
}) {
  if (typeof document === "undefined" || !document.body || !document.head) return null;

  const style = document.createElement("style");
  style.id = "pk-lw-style";
  style.textContent =
    "#pk-lw-wash{position:fixed;inset:0;pointer-events:none;z-index:0;transition:opacity .65s ease}" +
    ".pk-lw-fab{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:45;" +
    "display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:44px;min-height:44px;padding:0 12px;" +
    "border-radius:999px;border:1px solid rgba(222,185,117,.45);background:rgba(11,17,27,.92);color:#ffe6ae;" +
    "font:500 14px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 18px rgba(4,7,14,.48);backdrop-filter:blur(8px)}" +
    ".pk-lw-fab:focus-visible,.pk-lw-pop :focus-visible{outline:2px solid #ffde95;outline-offset:2px}" +
    "body:has(.pk-dock) .pk-lw-fab{bottom:calc(74px + env(safe-area-inset-bottom))}" +
    "body.ath .pk-lw-fab{bottom:calc(96px + env(safe-area-inset-bottom))}" +
    "body:has(.pk-palette-back:not([hidden])) .pk-lw-fab,body:has(.pk-palette-back:not([hidden])) .pk-lw-pop{display:none}" +
    "@media(max-width:639px){.pk-lw-fab{padding:0;width:44px}.pk-lw-fab-txt{display:none}}" +
    ".pk-lw-pop{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:calc(66px + env(safe-area-inset-bottom));z-index:46;" +
    "width:min(324px,calc(100vw - 24px));max-height:min(72vh,460px);overflow:auto;padding:14px 16px;border-radius:16px;" +
    "border:1px solid rgba(222,185,117,.42);background:rgba(14,20,28,.96);color:#eae5d9;" +
    "box-shadow:0 14px 36px rgba(4,7,14,.72);font:14px/1.45 system-ui,-apple-system,sans-serif;backdrop-filter:blur(12px)}" +
    "body:has(.pk-dock) .pk-lw-pop{bottom:calc(126px + env(safe-area-inset-bottom))}" +
    "body.ath .pk-lw-pop{bottom:calc(148px + env(safe-area-inset-bottom))}" +
    ".pk-lw-pop[hidden]{display:none}" +
    ".pk-lw-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}" +
    ".pk-lw-head h3{margin:0;font-size:15px;font-weight:600;color:#ffe6ae}" +
    ".pk-lw-sub{font-size:12px;color:#b4c0c6;margin:0 0 10px}" +
    ".pk-lw-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0}" +
    ".pk-lw-row label{font-size:14px;color:#c7d0d6}" +
    ".pk-lw-pop select{background:#18222b;color:#eae5d9;border:1px solid rgba(222,185,117,.35);border-radius:10px;padding:6px 10px;min-height:44px;font:14px system-ui}" +
    ".pk-lw-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:1px solid rgba(222,185,117,.45);background:#18222b;color:#ffe6ae;font:500 14px system-ui;cursor:pointer}" +
    ".pk-lw-btn[aria-pressed=true]{background:rgba(191,153,100,.28);border-color:#ffde95}" +
    ".pk-lw-actions{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 6px}" +
    ".pk-lw-status{font-size:12px;color:#b4c0c6;padding-top:8px;border-top:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}" +
    "@media(prefers-reduced-motion:reduce){#pk-lw-wash{transition:none}}" +
    "@media print{.pk-lw-fab,.pk-lw-pop,#pk-lw-wash{display:none!important}}";
  document.head.appendChild(style);

  const wash = document.createElement("div");
  wash.id = "pk-lw-wash";
  wash.setAttribute("aria-hidden", "true");
  document.body.insertBefore(wash, document.body.firstChild);

  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "pk-lw-fab";
  fab.setAttribute("aria-label", "Living World atmosphere controls");
  fab.setAttribute("aria-expanded", "false");
  fab.title = "Living World atmosphere, ambience & scene interactions";
  fab.innerHTML = '<span class="pk-lw-fab-ic" aria-hidden="true">✦</span><span class="pk-lw-fab-txt">Dusk</span>';

  const pop = document.createElement("div");
  pop.className = "pk-lw-pop";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Living World atmosphere");
  pop.hidden = true;

  const districtTitle = personality?.label || profile?.districtId || "Prometheus";
  pop.innerHTML = `
    <div class="pk-lw-head">
      <h3>Living World</h3>
      <button type="button" class="pk-lw-btn pk-lw-close" aria-label="Close Living World controls">Done</button>
    </div>
    <p class="pk-lw-sub">${districtTitle}</p>
    <div class="pk-lw-row">
      <label for="pk-lw-var">Sky &amp; Weather</label>
      <select id="pk-lw-var">
        <option value="live">Live / Auto</option>
        <option value="dawn">Dawn</option>
        <option value="day">Day</option>
        <option value="dusk">Dusk</option>
        <option value="night">Night</option>
        <option value="rain">Rain</option>
        <option value="snow">Snow</option>
      </select>
    </div>
    <div class="pk-lw-row">
      <label for="pk-lw-mode">Mode</label>
      <select id="pk-lw-mode">
        <option value="explore">Explore</option>
        <option value="work">Work (calm)</option>
        <option value="rest">Rest</option>
        <option value="scene-free">Scene-free</option>
      </select>
    </div>
    <div class="pk-lw-row">
      <label>Ambience</label>
      <button type="button" class="pk-lw-btn pk-lw-audio" aria-pressed="false">Muted · Off</button>
    </div>
    <div class="pk-lw-actions" aria-label="Environmental interactions"></div>
    <div class="pk-lw-status">
      <span class="pk-lw-prov" aria-live="polite">Artistic fallback</span>
      <span class="pk-lw-note"></span>
    </div>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(pop);

  const fabIc = fab.querySelector(".pk-lw-fab-ic");
  const fabTxt = fab.querySelector(".pk-lw-fab-txt");
  const closeBtn = pop.querySelector(".pk-lw-close");
  const varSel = pop.querySelector("#pk-lw-var");
  const modeSel = pop.querySelector("#pk-lw-mode");
  const audioBtn = pop.querySelector(".pk-lw-audio");
  const actionsWrap = pop.querySelector(".pk-lw-actions");
  const provEl = pop.querySelector(".pk-lw-prov");
  const noteEl = pop.querySelector(".pk-lw-note");

  function renderInteractions() {
    actionsWrap.innerHTML = "";
    const items = interactions.listInteractables(sceneId);
    if (!items.length) return;
    const st = interactions.getSceneState(sceneId);
    for (const item of items.slice(0, 3)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pk-lw-btn";
      btn.textContent = item.label;
      if (item.kind === "shelter") btn.setAttribute("aria-pressed", String(Boolean(st?.sheltered)));
      if (item.kind === "beacon") btn.setAttribute("aria-pressed", String(Boolean(st?.beaconAligned)));
      btn.addEventListener("click", () => {
        const res = interactions.trigger(sceneId, item.kind);
        if (res?.announcement) noteEl.textContent = res.announcement;
        renderInteractions();
      });
      actionsWrap.appendChild(btn);
    }
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "pk-lw-btn";
    resetBtn.textContent = "Reset";
    resetBtn.addEventListener("click", () => {
      interactions.restoreDefaults(sceneId);
      noteEl.textContent = "Restored scene defaults.";
      renderInteractions();
    });
    actionsWrap.appendChild(resetBtn);
  }
  renderInteractions();

  function setOpen(next) {
    pop.hidden = !next;
    fab.setAttribute("aria-expanded", String(next));
    if (next) closeBtn.focus();
    else fab.focus();
  }

  fab.addEventListener("click", () => setOpen(pop.hidden));
  closeBtn.addEventListener("click", () => setOpen(false));

  const onPopKeydown = (e) => {
    if (isPaletteShortcut(e)) {
      pop.hidden = true;
      fab.setAttribute("aria-expanded", "false");
      return; // Bubble cleanly to kit.js Command Palette
    }
    if (e.key === "Escape" && !pop.hidden) {
      e.stopPropagation();
      setOpen(false);
    }
  };
  pop.addEventListener("keydown", onPopKeydown);

  varSel.addEventListener("change", () => {
    if (varSel.value === "live") {
      aetherBridge?.refresh(Date.now(), { activateArtisticFallback: true, clearPreviewOnLive: true });
      noteEl.textContent = "Requested live weather check.";
    } else if (WORLD_VARIANTS.includes(varSel.value)) {
      director.controller.setPreview({ variant: varSel.value, reason: "user-preview" });
      noteEl.textContent = `Previewing ${varSel.value}.`;
    }
  });

  modeSel.addEventListener("change", () => {
    const rev = director.controller.getPreferences().rev;
    director.controller.setPreferences({ mode: modeSel.value }, rev);
  });

  audioBtn.addEventListener("click", () => {
    const nextOn = !ambience.isEnabled();
    const rev = director.controller.getPreferences().rev;
    director.controller.setPreferences({ muted: !nextOn }, rev);
    const snap = world.snapshot();
    if (nextOn) {
      const ok = ambience.enableFromGesture(snap, profile?.audioProfile || "hearth-home");
      audioBtn.setAttribute("aria-pressed", String(ok));
      audioBtn.textContent = ok ? "Ambience · On" : "Audio unavailable";
    } else {
      ambience.disable();
      audioBtn.setAttribute("aria-pressed", "false");
      audioBtn.textContent = "Muted · Off";
    }
  });

  function syncUi(snap, atmo) {
    if (!snap) return;
    const qual = aetherBridge?.getLastQualification?.() || null;
    fabIc.textContent = variantGlyph(snap.variant);
    fabTxt.textContent = snap.mode === "scene-free" ? "Off" : snap.variant[0].toUpperCase() + snap.variant.slice(1);
    provEl.textContent = provenanceLabel(snap, qual);
    if (modeSel.value !== snap.mode) modeSel.value = snap.mode;
    const wantVar = snap.source === "artistic" && WORLD_VARIANTS.includes(snap.variant) ? snap.variant : "live";
    if (varSel.value !== wantVar) varSel.value = wantVar;
    const audOn = ambience.isEnabled() && !snap.muted;
    audioBtn.setAttribute("aria-pressed", String(audOn));
    audioBtn.textContent = audOn ? "Ambience · On" : "Muted · Off";
    wash.style.background = atmo.washCss;
    wash.style.opacity = String(atmo.washOpacity);
  }

  function destroy() {
    pop.removeEventListener("keydown", onPopKeydown);
    for (const node of [style, wash, fab, pop]) node.remove();
  }

  return freeze({ syncUi, destroy, fab, pop, wash });
}

/**
 * Boot (or return existing) single authoritative Living World runtime for a production pillar page.
 */
export function getOrBootLivingWorld({
  pillarId = null,
  storage = undefined,
  sessionStore = undefined,
  mountUi = true,
  initialPreview = null,
} = {}) {
  const rawPillar =
    pillarId ??
    (typeof document !== "undefined" && document.body?.dataset?.pillar ? document.body.dataset.pillar : "");
  const cleanRaw = String(rawPillar || "").trim().toLowerCase();
  if (PROTECTED_PILLARS.has(cleanRaw)) {
    return freeze({ skipped: true, reason: "protected-boundary", pillarId: cleanRaw });
  }

  if (activeSingleton && !activeSingleton.isDisposed() && activeSingleton.pillarId === cleanRaw) {
    return activeSingleton;
  }
  if (activeSingleton && !activeSingleton.isDisposed()) {
    activeSingleton.dispose();
  }

  const sceneId = normalizeSceneId(cleanRaw) || "hearth";
  const profile = getSceneProfile(sceneId) || getSceneProfile("hearth");
  const personality = getDistrictPersonality(profile);
  const rmMedia = typeof globalThis.matchMedia === "function" ? globalThis.matchMedia("(prefers-reduced-motion: reduce)") : null;

  // Read optional continuity hop from City Shell / previous destination (non-identifying, 15m TTL)
  const continuity = readJourneyContinuity(sessionStore);
  const startPreview =
    initialPreview ||
    (continuity && WORLD_VARIANTS.includes(continuity.variant)
      ? { variant: continuity.variant, reason: "journey-continuity" }
      : null);

  const director = createWorldDirector({
    storage,
    initialPreview: startPreview,
    reducedMotion: Boolean(rmMedia?.matches),
    saveData: Boolean(globalThis.navigator?.connection?.saveData),
    emitIntervalMs: 80,
  });
  director.controller.setSceneContext({ pillarId: sceneId, profile });

  const aetherBridge = connectAetherWeatherBridge({
    controller: director.controller,
    storage,
  });
  // Activate explicit artistic fallback cleanly when canonical PR #107 adapter is absent (zero speculative 404s)
  aetherBridge.ready
    .then(() => {
      if (!disposed && !aetherBridge.usingCanonicalAdapter() && !startPreview) {
        director.controller.setPreview({
          variant: director.reader.snapshot().variant,
          reason: "canonical-aether-adapter-unavailable",
        });
      }
    })
    .catch(() => {});

  const reader = director.createSceneReader();
  const audioFocus = getSharedAudioFocus();
  const ambience = createAmbienceEngine({ focus: audioFocus });
  const interactions = createEnvironmentalInteractionEngine({
    world: reader,
    ambience,
    preferencesController: director.controller,
    storage,
  });
  interactions.activateScene(sceneId);

  const hostRuntime = installPrometheusRuntime({
    reader,
    audioFocus,
    ambience,
    interactions,
  });

  const allowChrome = mountUi && !QUIET_NO_CHROME_PILLARS.has(cleanRaw) && typeof document !== "undefined";
  const chrome = allowChrome
    ? mountThresholdChrome({
        sceneId,
        profile,
        personality,
        director,
        world: reader,
        aetherBridge,
        ambience,
        interactions,
      })
    : null;

  let lastAtmo = null;
  let disposed = false;

  function applyAtmosphere(snap) {
    if (disposed || !snap) return;
    const iState = interactions.getSceneState(sceneId);
    const atmo = computePillarAtmosphere(snap, profile, iState);
    lastAtmo = atmo;

    if (typeof document !== "undefined" && document.documentElement) {
      const s = document.documentElement.style;
      s.setProperty("--lw-phase", atmo.phase);
      s.setProperty("--lw-variant", atmo.variant);
      s.setProperty("--lw-mode", atmo.mode);
      s.setProperty("--lw-sky-top", atmo.skyTop);
      s.setProperty("--lw-sky-horizon", atmo.skyHorizon);
      s.setProperty("--lw-rim", atmo.rimColor);
      s.setProperty("--lw-warmth", String(atmo.warmth));
      s.setProperty("--lw-light-gain", String(atmo.lightGain));
      document.documentElement.dataset.lwPhase = atmo.phase;
      document.documentElement.dataset.lwVariant = atmo.variant;
      document.documentElement.dataset.lwMode = atmo.mode;
    }

    if (typeof globalThis.PKWorld?.setAtmosphere === "function") {
      try {
        globalThis.PKWorld.setAtmosphere(atmo);
      } catch {
        /* ignore WebGL not ready */
      }
    }

    ambience.update(snap, profile?.audioProfile || "hearth-home");
    chrome?.syncUi(snap, atmo);
  }

  const unsubWorld = reader.subscribe(applyAtmosphere);
  const unsubInter = interactions.subscribe(() => applyAtmosphere(reader.snapshot()));
  applyAtmosphere(reader.snapshot());

  // Re-apply once PKWorld finishes mounting its living canvas (world.js loads deferred)
  let pkWorldCheckTimer = null;
  if (typeof globalThis.setTimeout === "function" && typeof document !== "undefined") {
    pkWorldCheckTimer = setTimeout(() => {
      if (!disposed && lastAtmo && typeof globalThis.PKWorld?.setAtmosphere === "function") {
        globalThis.PKWorld.setAtmosphere(lastAtmo);
      }
    }, 350);
    pkWorldCheckTimer.unref?.();
  }

  const onReducedMotion = (ev) => {
    if (!disposed) director.controller.setAccessibility({ reducedMotion: Boolean(ev.matches) });
  };
  rmMedia?.addEventListener?.("change", onReducedMotion);

  const onVisibility = () => {
    if (disposed || typeof document === "undefined") return;
    if (document.hidden) {
      ambience.suspend?.();
    } else {
      applyAtmosphere(reader.snapshot());
    }
  };
  const onBackClick = (ev) => {
    const link = ev.target?.closest?.('a.back, a.ath-home, a[href="../../"]');
    if (!link) return;
    recordJourneyHop(
      {
        from: sceneId,
        to: profile?.districtId || "city",
        stage: "district",
        direction: "return",
        snapshot: reader.snapshot(),
      },
      sessionStore
    );
  };
  const onPageHide = () => dispose();

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("click", onBackClick, { capture: true, passive: true });
  }
  if (typeof globalThis.addEventListener === "function") {
    globalThis.addEventListener("pagehide", onPageHide);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (pkWorldCheckTimer !== null) clearTimeout(pkWorldCheckTimer);
    unsubWorld?.();
    unsubInter?.();
    rmMedia?.removeEventListener?.("change", onReducedMotion);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("click", onBackClick, { capture: true });
    }
    if (typeof globalThis.removeEventListener === "function") {
      globalThis.removeEventListener("pagehide", onPageHide);
    }
    chrome?.destroy();
    interactions.dispose();
    aetherBridge.dispose();
    hostRuntime.uninstall();
    ambience.dispose();
    director.dispose();
    if (activeSingleton && activeSingleton.pillarId === cleanRaw) {
      activeSingleton = null;
    }
  }

  const handle = freeze({
    skipped: false,
    pillarId: cleanRaw,
    sceneId,
    profile,
    reader,
    director,
    aetherBridge,
    audioFocus,
    ambience,
    interactions,
    continuity,
    getLastAtmosphere: () => lastAtmo,
    isDisposed: () => disposed,
    dispose,
  });

  activeSingleton = handle;
  return handle;
}

export function bootPillarLivingWorld(opts = {}) {
  return getOrBootLivingWorld(opts);
}

export function resetLivingWorldSingleton() {
  if (activeSingleton && !activeSingleton.isDisposed()) {
    activeSingleton.dispose();
  }
  activeSingleton = null;
}

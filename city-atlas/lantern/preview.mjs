/* Prometheus Renaissance V4.1 — Integrated Living-World Shell Adapter (city-atlas/lantern/preview.mjs)
 * Preserves 100% compatibility with city-atlas/viewer.js (?hearth-light=...), proofs/unit/hearth-light.test.mjs,
 * and tools/review/lantern.py (36-frame matrix), while connecting the city to:
 *   - kit/world-director.mjs (authoritative WorldSnapshotV1, 5-rank precedence, honest weather provenance)
 *   - kit/city-signals.mjs (non-identifying prometheus.city.signals.v1 Home landmark warmth)
 *   - city-atlas/atmosphere/compositor.mjs (all 11 representative pilot scenes + base fallback for all 94)
 *   - city-atlas/atmosphere/ambience.mjs + kit/audio-focus.mjs (optional gesture-gated district audio)
 */

import { mount, profiles, allProfiles, variants } from "./light.mjs";
import { createWorldDirector, KNOWN_EFFECT_IDS } from "../../kit/world-director.mjs";
import { getSharedAudioFocus } from "../../kit/audio-focus.mjs";
import { installPrometheusRuntime } from "../../kit/prometheus-runtime.mjs";
import { createAmbienceEngine } from "../atmosphere/ambience.mjs";
import { getSceneMask } from "../atmosphere/pilot-masks.mjs";
import { connectAetherWeatherBridge } from "../atmosphere/aether-bridge.mjs";
import { createEnvironmentalInteractionEngine } from "../atmosphere/interactions.mjs";
import { recordJourneyHop } from "../atmosphere/continuity.mjs";

const FREEZE = Object.freeze;

// Immutable public fixture compatible with Astra's hearth-light unit tests
export function fixture(variant, revision) {
  const phase = variant === "rain" ? "dusk" : variant === "snow" ? "day" : variant;
  return FREEZE({
    version: 1,
    revision,
    instantMs: 0,
    zone: "UTC",
    phase,
    season: "neutral",
    timeMode: "preview",
    weather: variant === "rain" || variant === "snow" ? variant : "clear",
    source: "artistic",
    observedAtMs: null,
    variant,
    mode: "explore",
    motionAllowed: true,
    tier: "high",
    ambience: "quiet",
    intensity: 0.84,
    muted: true,
    effectIds: FREEZE(["window", "air", "precipitation"]),
    seedDay: "1970-01-01",
  });
}

// Strict WorldReader boundary facade: NEVER reads private/unknown fields on snapshot, exposes ONLY snapshot & subscribe.
export function readerFacade(reader) {
  if (typeof reader?.snapshot !== "function" || typeof reader?.subscribe !== "function") {
    throw new TypeError("WorldReader required");
  }
  const allowSet = new Set(KNOWN_EFFECT_IDS);
  const copy = (s) => {
    const allowedEffects = Array.isArray(s?.effectIds)
      ? s.effectIds.filter((id) => allowSet.has(id))
      : [];
    const base = {
      version: s?.version ?? 1,
      variant: s?.variant,
      phase: s?.phase,
      mode: s?.mode,
      tier: s?.tier,
      ambience: s?.ambience,
      motionAllowed: s?.motionAllowed,
      intensity: s?.intensity,
      muted: Boolean(s?.muted),
      effectIds: FREEZE(allowedEffects),
    };
    if (s?.season !== undefined) base.season = s.season;
    if (s?.source !== undefined) base.source = s.source;
    if (s?.observedAtMs !== undefined) base.observedAtMs = s.observedAtMs;
    if (s?.seedDay !== undefined) base.seedDay = s.seedDay;
    if (s?.previewReason !== undefined) base.previewReason = s.previewReason;
    if (s?.atmosphere && typeof s.atmosphere === "object") {
      base.atmosphere = FREEZE({
        cloudCover: s.atmosphere.cloudCover,
        fogDensity: s.atmosphere.fogDensity,
        windSpeedKph: s.atmosphere.windSpeedKph,
        windDirectionDeg: s.atmosphere.windDirectionDeg,
        visibilityKm: s.atmosphere.visibilityKm,
        precipitationIntensity: s.atmosphere.precipitationIntensity,
        wetness: s.atmosphere.wetness,
        snowAccumulation: s.atmosphere.snowAccumulation,
      });
    }
    return FREEZE(base);
  };
  return FREEZE({
    snapshot: () => copy(reader.snapshot()),
    subscribe: (fn) => reader.subscribe((s) => fn(copy(s))),
  });
}

function provenanceText(snap, qual = null) {
  if (!snap) return "Artistic preview";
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
    return "Artistic fallback (Aether pending)";
  }
  if (qual && qual.observation) return "Artistic override (reversible)";
  return "Artistic preview";
}

export function preview({ root, readView, home, openApp, initial, emblem, reader }) {
  const el = (tag, cls, parent) => {
    const node = document.createElement(tag);
    node.className = cls;
    parent.append(node);
    return node;
  };

  const css = el("style", "hl-style", document.head);
  css.textContent =
    "#hl-field,#hl-field *{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
    "#hl-field .hl-multiply{mix-blend-mode:multiply}#hl-field canvas{mix-blend-mode:screen}" +
    "#hl-field .hl-wind{height:200%;bottom:auto}" +
    ".hl-strip{position:fixed;display:flex;align-items:center;gap:6px;z-index:3;right:max(14px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));font:14px system-ui}" +
    ".hl-strip[hidden],.hl-home[hidden],.hl-panel[hidden],body:has(.depart) .hl-home,body:has(.depart) .hl-strip,body:has(.depart) .hl-panel{display:none}" +
    ".hl-home,.hl-strip button,.hl-strip select{display:inline-flex;align-items:center;justify-content:center;min-height:48px;min-width:48px;gap:8px;border:1px solid #deb97580;border-radius:24px;background:#0b111bf2;color:#ffe6ae;padding:1px 14px;box-shadow:0 3px 15px #10070b44;font:14px system-ui;cursor:pointer}" +
    ".hl-strip select{padding-right:9px}.hl-home svg,.hl-strip svg{width:18px;height:18px;flex:none}" +
    ".hl-atmo-btn{padding:0 12px!important}" +
    ".hl-home{position:fixed;z-index:3;transform:translate(-50%,0);white-space:nowrap;letter-spacing:.04em}" +
    ".hl-home:after{content:\"\";background:linear-gradient(#ffda89,transparent);height:22px;width:1px;position:absolute;left:50%;top:100%}" +
    ".hl-home:is(:hover,:focus-visible),.hl-strip :focus-visible,.hl-panel :focus-visible{outline:2px solid #ffde95;outline-offset:2px}" +
    ".hl-panel{position:fixed;z-index:4;right:max(14px,env(safe-area-inset-right));bottom:calc(78px + env(safe-area-inset-bottom));width:min(320px,calc(100vw - 24px));max-height:min(72vh,460px);overflow:auto;padding:14px 16px;border-radius:16px;border:1px solid #deb97566;background:#10161cf5;color:#eae5d9;box-shadow:0 14px 36px #06090fd9;font:14px/1.45 system-ui;backdrop-filter:blur(10px)}" +
    ".hl-panel h3{margin:0 0 8px;font-size:15px;font-weight:600;color:#ffe6ae;display:flex;justify-content:space-between;align-items:center}" +
    ".hl-panel .hl-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:9px 0}" +
    ".hl-panel label{font-size:14px;color:#b4c0c6}" +
    ".hl-panel select,.hl-panel input[type=range]{background:#19232a;color:#eae5d9;border:1px solid #deb97544;border-radius:10px;padding:6px 10px;min-height:44px;font:14px system-ui}" +
    ".hl-panel .hl-btn{min-height:48px;padding:6px 12px;border-radius:10px;border:1px solid #deb97566;background:#19232a;color:#ffe6ae;font:14px system-ui;cursor:pointer}" +
    ".hl-panel .hl-btn[aria-pressed=true]{background:#bf996433;border-color:#ffde95}" +
    ".hl-panel .hl-meta{font-size:12px;color:#b4c0c6;padding-top:8px;border-top:1px solid #ffffff1a;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}" +
    "body.inside .hl-strip{bottom:max(88px,calc(env(safe-area-inset-bottom) + 76px))}" +
    "body.inside .hl-panel{bottom:max(146px,calc(env(safe-area-inset-bottom) + 134px))}" +
    "@media(max-width:720px){.hl-strip{bottom:max(68px,calc(66px + env(safe-area-inset-bottom)));right:10px}.hl-strip button,.hl-strip select{font-size:14px;padding:2px 11px}}" +
    "body:has(.hl-strip:not([hidden])) #hint{bottom:calc(130px + env(safe-area-inset-bottom));width:max-content;max-width:calc(100vw - 34px);text-align:center;white-space:normal}" +
    "body.inside:has(.hl-strip:not([hidden])) #hint{bottom:calc(154px + env(safe-area-inset-bottom))}" +
    "@media(max-height:520px){body:has(.hl-strip:not([hidden])) #hint,body.inside:has(.hl-strip:not([hidden])) #hint{bottom:calc(90px + env(safe-area-inset-bottom))}}" +
    "@media(max-height:520px){.hl-strip,body.inside .hl-strip{top:64px;bottom:auto;right:8px}.hl-panel,body.inside .hl-panel{top:120px;bottom:auto;right:8px;max-height:calc(100vh - 134px)}}" +
    "body:has(#first-fire) .hl-strip,body:has(#first-fire) .hl-home,body:has(#first-fire) .hl-panel{display:none}" +
    ".depart #hl-field .hl-windows{visibility:hidden}" +
    "body:has(#first-fire) #hl-field>*{opacity:0!important;transition:none}" +
    "@media(prefers-reduced-motion:no-preference){body:not(:has(#first-fire)) #hl-field[data-motion=on]>*{transition:opacity .72s ease-in-out}}";

  const shell = root.parentElement;
  const field = document.createElement("div");
  field.id = "hl-field";
  field.setAttribute("aria-hidden", "true");
  root.insertBefore(field, document.getElementById("glass"));
  const grade = el("div", "hl-multiply", field);
  el("div", "hl-old", grade);
  el("div", "hl-now", grade);
  const light = el("canvas", "hl-windows", field);
  const wet = el("canvas", "hl-wind", field);

  const strip = el("div", "hl-strip", shell);
  const marker = el("button", "hl-home", shell);
  const shortcut = el("button", "hl-shortcut", strip);
  const select = el("select", "hl-grading", strip);
  const atmoBtn = el("button", "hl-atmo-btn", strip);
  const panel = el("div", "hl-panel", shell);

  marker.type = shortcut.type = atmoBtn.type = "button";
  marker.hidden = strip.hidden = panel.hidden = true;
  select.hidden = !!reader;
  select.setAttribute("aria-label", "Artistic lighting preview");
  for (const id of variants) select.add(new Option("Art · " + id, id));
  const initialVariant = variants.includes(initial) ? initial : initial === "live" ? null : "dusk";
  select.value = initialVariant || "dusk";

  atmoBtn.setAttribute("aria-label", "Atmosphere controls");
  atmoBtn.setAttribute("aria-expanded", "false");
  atmoBtn.title = "Atmosphere, mode & ambient sound";
  atmoBtn.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/></svg>';

  const markup = emblem + "<span>Home · Hearth</span>";
  marker.innerHTML = markup;
  function navigate() {
    if (readView().id === "hearth") {
      recordJourneyHop({
        from: "hearth",
        to: "hearth",
        stage: "application",
        direction: "forward",
        snapshot: world.snapshot(),
      });
      openApp();
    } else {
      home();
    }
  }
  function isFinderShortcut(e) {
    return e.key === "/" || ((e.ctrlKey || e.metaKey) && String(e.key || "").toLowerCase() === "k");
  }
  shortcut.onclick = marker.onclick = navigate;
  select.onkeydown = (e) => {
    // Never steal City Finder shortcuts (/, Ctrl+K, Meta+K) or Escape from viewer.js
    if (e.key === "Escape" || isFinderShortcut(e)) return;
    e.stopPropagation();
  };

  // Shell-owned WorldDirector (only created when shell did not inject an external reader)
  const ownsDirector = !reader;
  const director = ownsDirector
    ? createWorldDirector({
        initialPreview: initialVariant ? { variant: initialVariant } : null,
        reducedMotion: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
        saveData: Boolean(navigator?.connection?.saveData),
        emitIntervalMs: 80,
      })
    : null;
  const aetherBridge = ownsDirector && director
    ? connectAetherWeatherBridge({ controller: director.controller })
    : null;

  const world = readerFacade(reader ?? director.createSceneReader());
  const audioFocus = getSharedAudioFocus();
  const ambience = createAmbienceEngine({ focus: audioFocus });
  const interactions = createEnvironmentalInteractionEngine({
    world,
    ambience,
    preferencesController: ownsDirector ? director.controller : null,
  });
  const hostRuntime = installPrometheusRuntime({ reader: world, audioFocus, ambience, interactions });

  // Build accessible Atmosphere control dialog
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Living-world atmosphere controls");
  panel.innerHTML = `
    <h3><span>Living Atmosphere</span><button type="button" class="hl-btn hl-close" aria-label="Close atmosphere controls">Done</button></h3>
    <div class="hl-row">
      <label for="hl-clock">Clock</label>
      <select id="hl-clock">
        <option value="preview">Artistic preview</option>
        <option value="real">Live local clock</option>
      </select>
    </div>
    <div class="hl-row">
      <label for="hl-mode">Mode</label>
      <select id="hl-mode">
        <option value="explore">Explore</option>
        <option value="work">Work (calm)</option>
        <option value="rest">Rest</option>
        <option value="scene-free">Scene-free</option>
      </select>
    </div>
    <div class="hl-row">
      <label for="hl-season">Season</label>
      <select id="hl-season">
        <option value="">Auto</option>
        <option value="spring">Spring</option>
        <option value="summer">Summer</option>
        <option value="autumn">Autumn</option>
        <option value="winter">Winter</option>
      </select>
    </div>
    <div class="hl-row">
      <label for="hl-intensity">Intensity <strong class="hl-int-val">84%</strong></label>
      <input id="hl-intensity" type="range" min="0" max="84" value="84" />
    </div>
    <div class="hl-row hl-restore-row" hidden>
      <label>Override</label>
      <button type="button" class="hl-btn hl-restore-wx">Restore Live Weather</button>
    </div>
    <div class="hl-row">
      <label>Ambient Audio</label>
      <button type="button" class="hl-btn hl-audio-toggle" aria-pressed="false">Muted · Off</button>
    </div>
    <div class="hl-row hl-interact-row" style="flex-wrap:wrap;justify-content:flex-start;gap:6px" hidden></div>
    <div class="hl-meta">
      <span class="hl-prov">Artistic preview</span>
      <span class="hl-tier">Tier: high</span>
    </div>
  `;

  const closeBtn = panel.querySelector(".hl-close");
  const clockSel = panel.querySelector("#hl-clock");
  const modeSel = panel.querySelector("#hl-mode");
  const seasonSel = panel.querySelector("#hl-season");
  const intSlider = panel.querySelector("#hl-intensity");
  const intVal = panel.querySelector(".hl-int-val");
  const restoreRow = panel.querySelector(".hl-restore-row");
  const restoreWxBtn = panel.querySelector(".hl-restore-wx");
  const audioBtn = panel.querySelector(".hl-audio-toggle");
  const interactRow = panel.querySelector(".hl-interact-row");
  const provEl = panel.querySelector(".hl-prov");
  const tierEl = panel.querySelector(".hl-tier");

  function renderPanelInteractions(sceneId) {
    if (!interactRow) return;
    interactRow.innerHTML = "";
    const items = sceneId ? interactions.listInteractables(sceneId) : [];
    if (!items.length) {
      interactRow.hidden = true;
      return;
    }
    interactRow.hidden = false;
    const st = interactions.getSceneState(sceneId);
    for (const item of items.slice(0, 3)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hl-btn";
      btn.textContent = item.label;
      if (item.kind === "shelter") btn.setAttribute("aria-pressed", String(Boolean(st?.sheltered)));
      if (item.kind === "beacon") btn.setAttribute("aria-pressed", String(Boolean(st?.beaconAligned)));
      btn.onclick = () => {
        interactions.trigger(sceneId, item.kind);
        renderPanelInteractions(sceneId);
        active?.project?.();
      };
      interactRow.append(btn);
    }
  }

  function syncPanelFromSnapshot(snap) {
    if (!snap) return;
    const qual = aetherBridge?.getLastQualification?.() || null;
    provEl.textContent = provenanceText(snap, qual);
    if (restoreRow) restoreRow.hidden = !(ownsDirector && snap.source === "artistic");
    if (clockSel) clockSel.value = snap.source === "artistic" ? "preview" : "real";
    tierEl.textContent = `Tier: ${snap.tier}${director?.controller.getStorageStatus() === "session-only" ? " · session-only" : ""}`;
    intVal.textContent = `${Math.round((snap.intensity || 0) * 100)}%`;
    if (variants.includes(snap.variant) && select.value !== snap.variant) {
      select.value = snap.variant;
    }
    if (current) ambience.update(snap, current.audioProfile);
  }

  const unsubPanel = world.subscribe(syncPanelFromSnapshot);

  function togglePanel(open) {
    const next = typeof open === "boolean" ? open : panel.hidden;
    panel.hidden = !next;
    atmoBtn.setAttribute("aria-expanded", String(next));
    if (next) closeBtn.focus();
    else atmoBtn.focus();
  }
  atmoBtn.onclick = () => togglePanel();
  closeBtn.onclick = () => togglePanel(false);
  panel.addEventListener("keydown", (e) => {
    if (isFinderShortcut(e)) {
      panel.hidden = true;
      atmoBtn.setAttribute("aria-expanded", "false");
      return; // Bubble straight to viewer.js City Finder
    }
    if (e.key === "Escape") {
      if (!panel.hidden) {
        e.stopPropagation();
        togglePanel(false);
      }
      return;
    }
    e.stopPropagation();
  });

  if (ownsDirector) {
    let pending;
    select.onchange = () => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        clockSel.value = "preview";
        director.controller.setPreview({ variant: select.value });
      }, 120);
    };
    clockSel.onchange = () => {
      if (clockSel.value === "real") {
        aetherBridge?.refresh(Date.now(), { activateArtisticFallback: true, clearPreviewOnLive: true });
      } else {
        director.controller.setPreview({ variant: select.value, reason: "user-preview" });
      }
    };
    if (restoreWxBtn) {
      restoreWxBtn.onclick = () => {
        clockSel.value = "real";
        aetherBridge?.refresh(Date.now(), { activateArtisticFallback: true, clearPreviewOnLive: true });
      };
    }
    modeSel.onchange = () => {
      const rev = director.controller.getPreferences().rev;
      director.controller.setPreferences({ mode: modeSel.value }, rev);
    };
    seasonSel.onchange = () => {
      const rev = director.controller.getPreferences().rev;
      director.controller.setPreferences({ seasonOverride: seasonSel.value || null }, rev);
    };
    intSlider.oninput = () => {
      const val = Number(intSlider.value) / 100;
      const rev = director.controller.getPreferences().rev;
      director.controller.setPreferences({ intensity: val }, rev);
    };
    audioBtn.onclick = () => {
      const nextOn = !ambience.isEnabled();
      const rev = director.controller.getPreferences().rev;
      director.controller.setPreferences({ muted: !nextOn }, rev);
      const snap = director.reader.snapshot();
      if (nextOn) {
        const ok = ambience.enableFromGesture(snap, current?.audioProfile || "hearth-home");
        audioBtn.setAttribute("aria-pressed", String(ok));
        audioBtn.textContent = ok ? "Audio · On" : "Audio unavailable";
      } else {
        ambience.disable();
        audioBtn.setAttribute("aria-pressed", "false");
        audioBtn.textContent = "Muted · Off";
      }
    };
  }

  let active = null;
  let life = null;
  let current = null;

  function locateHome(pos) {
    const { id, w, h, show } = readView();
    const isHomeScene = Boolean(profiles[id]?.isHomeLandmark);
    const [x, y, , height] = pos || [];
    const top = y - 73 - Math.min(67, height * 0.37);
    const on =
      isHomeScene &&
      pos &&
      x > 92 &&
      x < w - 92 &&
      top > 80 &&
      top < h - 222 &&
      show &&
      !(id === "city" && w / h < 1.5) &&
      !(id === "city" && readView().view.s < 0.86);
    marker.hidden = !on;
    if (on) {
      marker.style.left = x + "px";
      marker.style.top = top + "px";
    }
    shortcut.hidden = !!on && id !== "hearth";
    shortcut.style.display = shortcut.hidden ? "none" : "inline-flex";
    if (shortcut.dataset.scene !== id) {
      shortcut.dataset.scene = id;
      shortcut.innerHTML = id === "hearth" ? emblem + "<span>Open Hearth ↗</span>" : markup;
    }
    if (pos) {
      light.dataset.x = x;
      light.dataset.y = y;
    }
  }

  function project() {
    const viewInfo = readView();
    const { id, show, reduced, view } = viewInfo;
    const profile = profiles[id] || allProfiles[id] || null;
    if (ownsDirector && director) {
      director.controller.setAccessibility({ reducedMotion: Boolean(reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) });
      director.controller.setSceneContext({ pillarId: id, profile });
    }
    if (profile && view) {
      ambience.setSpatialView(view, profile.logicalSize, getSceneMask(profile));
    }
    strip.hidden = !profile || !show;
    if (!show) {
      marker.hidden = true;
      panel.hidden = true;
      atmoBtn.setAttribute("aria-expanded", "false");
    }
    if (!profile) {
      marker.hidden = true;
      field.hidden = true;
      current = null;
      life?.abort();
      active = null;
      return;
    }
    if (profile !== current) {
      life?.abort();
      active = null;
      current = profile;
      const controller = (life = new AbortController());
      interactions.activateScene(profile.id);
      renderPanelInteractions(profile.id);
      ambience.update(world.snapshot(), profile.audioProfile);
      mount(field, {
        profile,
        world,
        signal: controller.signal,
        audioFocus,
        assets: {
          glass: grade,
          layer: light,
          weather: wet,
          readView,
          locateHome,
          interactionEngine: interactions,
          onGovernorTier: (tier) => director?.controller.setGovernorTier(tier),
        },
      })
        .then((scene) => {
          if (!controller.signal.aborted) {
            active = scene;
            visibility();
          }
        })
        .catch(() => {
          field.hidden = true;
          locateHome(null);
        });
    } else {
      active?.project();
    }
  }

  function visibility() {
    if (document.hidden || document.getElementById("first-fire")) {
      active?.pause();
    } else {
      active?.resume();
    }
  }

  document.addEventListener("visibilitychange", visibility);
  const observer = new MutationObserver(visibility);
  observer.observe(document.body, { childList: true });

  function dispose() {
    unsubPanel?.();
    observer.disconnect();
    life?.abort();
    document.removeEventListener("visibilitychange", visibility);
    aetherBridge?.dispose?.();
    interactions?.dispose?.();
    hostRuntime?.uninstall?.();
    ambience.dispose();
    director?.dispose();
    for (const e of [field, css, strip, marker, panel]) e.remove();
  }

  project();
  return FREEZE({
    project,
    dispose,
    getMetrics: () => active?.getMetrics?.() || null,
  });
}

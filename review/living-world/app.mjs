import { createWorldDirector, WORLD_VARIANTS } from "../../kit/world-director.mjs";
import { deriveHomeSignal } from "../../kit/city-signals.mjs";
import { getSharedAudioFocus } from "../../kit/audio-focus.mjs";
import { installPrometheusRuntime } from "../../kit/prometheus-runtime.mjs";
import { CAPABILITIES_REGISTRY, composeDynamicScene } from "../../kit/atmosphere-capabilities.mjs";
import { planWorldTransition, renderProceduralPortal, acquireTransitionAudioLease } from "../../kit/world-transition-bridge.mjs";
import { SCENE_CATALOG, getSceneProfile, validateSceneStateMatrix } from "../../city-atlas/atmosphere/catalog.mjs";
import { PILOT_IDS, getSceneMask } from "../../city-atlas/atmosphere/pilot-masks.mjs";
import { mountScene } from "../../city-atlas/atmosphere/compositor.mjs";
import { createAmbienceEngine } from "../../city-atlas/atmosphere/ambience.mjs";
import { connectAetherWeatherBridge } from "../../city-atlas/atmosphere/aether-bridge.mjs";
import { getDistrictPersonality } from "../../city-atlas/atmosphere/personalities.mjs";
import { createEnvironmentalInteractionEngine } from "../../city-atlas/atmosphere/interactions.mjs";

const BESPOKE_LABELS = {
  hearth: "Hearth Exterior (Flagship Home)",
  "hearth-district": "Hearth District",
  city: "Prometheus · City Overview",
  observatory: "Observatory Exterior (Sanctum)",
  sanctum: "Sanctum District",
  elysium: "Elysium Exterior (Lotus Pool)",
  harbor: "Harbor District (Lighthouse & Fog)",
  odyssey: "Odyssey Flagship (Harbor)",
  "foundry-quarter": "Foundry Quarter (Furnace & Embers)",
  foundry: "Foundry Drydock Exterior",
  acropolis: "Acropolis District (Waterfall)",
  athenaeum: "Athenaeum Exterior (Scholarly)",
  "civic-forum": "Civic Forum District (Sunset & Fountain)",
  agora: "Agora District (Clock & Market)",
  kairos: "Kairos Exterior (Sundial Tower)",
  "old-town": "Old Town District (Thermal Pool)",
  kin: "Kin Exterior (Jacaranda Courtyard)",
  theatre: "Theatre District (Braziers & Canal)",
  mythos: "Mythos Exterior (Shadow Loggia)",
  bastion: "Bastion Exterior (Mountain Gate)",
};

const MYTHOS_PRESETS = {
  "lantern-loggia": {
    sceneId: "mythos",
    variant: "night",
    season: "autumn",
    fictional: true,
    effects: [
      "color-grading",
      "aerial-depth",
      "emissive-windows",
      "fire-flicker",
      "astronomical-sky",
      "smoke-steam",
    ],
  },
  "harbor-tempest": {
    sceneId: "harbor",
    variant: "rain",
    season: "winter",
    fictional: true,
    effects: [
      "color-grading",
      "depth-fog",
      "precipitation-rain",
      "water-shimmer",
      "landmark-life",
    ],
  },
  "unsupported-dragon": {
    sceneId: "mythos",
    variant: "dusk",
    season: "summer",
    fictional: true,
    effects: [
      "color-grading",
      "emissive-windows",
      "fire-flicker",
      "volcanic-eruption",
      "dragon-wing-gust",
    ],
  },
  "private-shield": {
    sceneId: "titan",
    variant: "night",
    season: "winter",
    fictional: true,
    effects: ["color-grading", "fire-flicker", "precipitation-rain"],
  },
};

const params = new URLSearchParams(location.search);
const requestedScene = params.get("scene");
const initialScene = getSceneProfile(requestedScene)?.kind !== "interior" && getSceneProfile(requestedScene) ? requestedScene : "hearth";
const initialVariant = WORLD_VARIANTS.includes(params.get("variant")) ? params.get("variant") : "dusk";

const stage = document.getElementById("lw-stage");
const plate = document.getElementById("lw-plate");
const field = document.getElementById("lw-field");
const glass = field.querySelector(".hl-multiply");
const layer = field.querySelector(".hl-windows");
const weather = field.querySelector(".hl-wind");
const portalCanvas = document.getElementById("lw-portal");
const portalCtx = portalCanvas.getContext("2d");
const homeBadge = document.getElementById("lw-home-badge");
const sceneBadge = document.getElementById("lw-scene-badge");
const fallbackBox = document.getElementById("lw-fallback");
const fallbackMsg = document.getElementById("lw-fallback-msg");

const sceneSel = document.getElementById("lw-scene");
const clockSel = document.getElementById("lw-clock");
const restoreWxBtn = document.getElementById("lw-restore-wx");
const seasonSel = document.getElementById("lw-season");
const solarSlider = document.getElementById("lw-solar");
const solarOut = document.getElementById("lw-solar-out");
const panSlider = document.getElementById("lw-pan");
const panOut = document.getElementById("lw-pan-out");
const modeSel = document.getElementById("lw-mode");
const intSlider = document.getElementById("lw-intensity");
const intOut = document.getElementById("lw-int-out");
const audioBtn = document.getElementById("lw-audio-btn");
const duckBtn = document.getElementById("lw-duck-btn");
const interactBtns = document.getElementById("lw-interact-btns");
const interactSaveBtn = document.getElementById("lw-interact-save");
const interactResetBtn = document.getElementById("lw-interact-reset");
const interactOut = document.getElementById("lw-interact-out");
const transToSel = document.getElementById("lw-trans-to");
const transPlayBtn = document.getElementById("lw-trans-play");
const transSkipBtn = document.getElementById("lw-trans-skip");
const transOut = document.getElementById("lw-trans-out");
const mythosPresetSel = document.getElementById("lw-mythos-preset");
const mythosApplyBtn = document.getElementById("lw-mythos-apply");
const mythosOut = document.getElementById("lw-mythos-out");
const cycleBtn = document.getElementById("lw-cycle-btn");
const lossBtn = document.getElementById("lw-loss-btn");
const stressOut = document.getElementById("lw-stress-out");

const tProv = document.getElementById("t-prov");
const tSignal = document.getElementById("t-signal");
const tTier = document.getElementById("t-tier");
const tFrame = document.getElementById("t-frame");
const tAudio = document.getElementById("t-audio");
const tCat = document.getElementById("t-cat");

// Populate optgroups: 20 Bespoke Pixel-Verified Pilots + Remaining 32 Exteriors (all 42 destinations)
const bespokeGroup = document.createElement("optgroup");
bespokeGroup.label = "20 Bespoke Pixel-Verified Scenes (City + 9 Districts + 10 Exteriors)";
for (const id of Object.keys(BESPOKE_LABELS)) {
  if (PILOT_IDS.includes(id)) bespokeGroup.append(new Option(BESPOKE_LABELS[id], id));
}
sceneSel.append(bespokeGroup);

const baseGroup = document.createElement("optgroup");
baseGroup.label = "29 Visually Reconciled Exteriors + 3 Protected Neutral Thresholds (51 Remasters Complete)";
for (const prof of SCENE_CATALOG.list) {
  if (prof.kind === "exterior" && !PILOT_IDS.includes(prof.id)) {
    const tag = prof.privacy === "neutral-private-threshold" ? " (Protected Neutral)" : ` (${prof.districtId} · Reconciled)`;
    baseGroup.append(new Option(`${prof.id}${tag}`, prof.id));
  }
}
sceneSel.append(baseGroup);
sceneSel.value = initialScene;

const matrixCheck = validateSceneStateMatrix();
tCat.textContent = `${matrixCheck.scenes} scenes · ${matrixCheck.checkedStates} states · ${CAPABILITIES_REGISTRY.capabilities.length} caps (${matrixCheck.ok ? "PASS" : "ERR"})`;

const rmMedia = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
const director = createWorldDirector({
  initialPreview: { variant: initialVariant },
  reducedMotion: Boolean(rmMedia?.matches),
  saveData: Boolean(navigator?.connection?.saveData),
  emitIntervalMs: 40,
});
rmMedia?.addEventListener?.("change", (ev) => {
  director.controller.setAccessibility({ reducedMotion: Boolean(ev.matches) });
});
const aetherBridge = connectAetherWeatherBridge({ controller: director.controller });
const world = director.createSceneReader();
const focus = getSharedAudioFocus();
const ambience = createAmbienceEngine({ focus });
const interactionEngine = createEnvironmentalInteractionEngine({
  world,
  ambience,
  preferencesController: director.controller,
});
const hostRuntime = installPrometheusRuntime({ reader: world, audioFocus: focus, ambience, interactions: interactionEngine });

let currentProfile = getSceneProfile(initialScene);
let activeMount = null;
let mountAbort = null;
let mockPianoLease = null;
let panOffsetNorm = 0;
let activePortalCancel = null;

function readView() {
  const rect = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const [lw, lh] = currentProfile.logicalSize;
  const s = Math.max(w / lw, h / lh);
  const maxPanX = lw * 0.28;
  return {
    id: currentProfile.id,
    plate,
    view: { x: lw / 2 + panOffsetNorm * maxPanX, y: lh / 2, s },
    w,
    h,
    show: true,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

function renderInteractionControls() {
  if (!interactBtns) return;
  const personality = getDistrictPersonality(currentProfile);
  const items = interactionEngine.listInteractables(currentProfile);
  const iState = interactionEngine.getSceneState(currentProfile.id);
  interactBtns.innerHTML = "";
  if (!items.length) {
    if (interactOut) interactOut.textContent = `${personality.label} · Neutral threshold (0 interactive overrides).`;
    return;
  }
  for (const item of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lw-action";
    btn.dataset.interactKind = item.kind;
    btn.textContent = item.label;
    if (item.kind === "shelter") btn.setAttribute("aria-pressed", String(Boolean(iState.sheltered)));
    if (item.kind === "beacon") btn.setAttribute("aria-pressed", String(Boolean(iState.beaconAligned)));
    btn.onclick = () => {
      const res = interactionEngine.trigger(currentProfile, item.kind);
      if (interactOut && res?.announcement) interactOut.textContent = res.announcement;
      renderInteractionControls();
      refreshTelemetry(world.snapshot());
    };
    interactBtns.append(btn);
  }
  if (interactOut && !iState.lastAnnouncement) {
    interactOut.textContent = `${personality.label} · lanterns: ${iState.lanternLevel}, windows: ${iState.windowLevel}${iState.sheltered ? ", sheltered" : ""}`;
  }
}

async function loadScene(sceneId) {
  currentProfile = getSceneProfile(sceneId) || getSceneProfile("hearth");
  if (sceneSel.value !== currentProfile.id) sceneSel.value = currentProfile.id;
  director.controller.setSceneContext({ pillarId: currentProfile.id, profile: currentProfile });
  interactionEngine.activateScene(currentProfile);
  renderInteractionControls();
  homeBadge.hidden = !currentProfile.isHomeLandmark;
  const isPrivate = currentProfile.privacy === "neutral-private-threshold";
  sceneBadge.textContent = isPrivate
    ? "Neutral Private Threshold"
    : PILOT_IDS.includes(currentProfile.id)
      ? "Bespoke Pixel-Verified Pilot"
      : "51-Scene Reconciled · Visually Verified";
  plate.src = "../../" + currentProfile.assetRef;
  try {
    await plate.decode();
    fallbackBox.hidden = !isPrivate;
    if (isPrivate) {
      fallbackMsg.textContent = `${currentProfile.id} enforces V4.1 neutral-private-threshold: zero atmospheric wash, zero audio.`;
    }
  } catch {
    fallbackBox.hidden = false;
    fallbackMsg.textContent = "Plate unavailable offline; direct navigation remains active.";
  }
  await remount();
}

async function remount() {
  mountAbort?.abort();
  activeMount = null;
  const ctrl = (mountAbort = new AbortController());
  activeMount = await mountScene(field, {
    profile: currentProfile,
    world,
    signal: ctrl.signal,
    audioFocus: null,
    interactions: interactionEngine,
    assets: {
      glass,
      layer,
      weather,
      readView,
      locateHome() {},
      onGovernorTier(tier) {
        director.controller.setGovernorTier(tier);
      },
    },
  });
  const vInfo = readView();
  ambience.setSpatialView(vInfo.view, currentProfile.logicalSize, getSceneMask(currentProfile));
  ambience.update(world.snapshot(), currentProfile.audioProfile);
  refreshTelemetry(world.snapshot());
}

function refreshTelemetry(snap) {
  if (!snap) return;
  const sig = deriveHomeSignal(snap);
  const qual = aetherBridge.getLastQualification();
  tProv.textContent =
    snap.source === "stale" && snap.observedAtMs
      ? `Stale (${Math.round((Date.now() - snap.observedAtMs) / 60000)}m old)`
      : snap.source === "actual"
        ? "Live observed (Aether qualified)"
        : snap.source === "fallback"
          ? "Offline fallback"
          : snap.previewReason === "canonical-aether-adapter-unavailable"
            ? "Artistic fallback (Aether pending)"
            : qual?.observation
              ? "Artistic override (reversible)"
              : "Artistic preview";
  tSignal.textContent = `pulse: ${sig.pulse} · mood: ${sig.mood}`;
  const m = activeMount?.getMetrics?.();
  tTier.textContent = `${snap.tier} · ${snap.motionAllowed ? "motion on" : "static"} · actors:${m?.activeActors ?? 0}`;
  const isPrivate = currentProfile.privacy === "neutral-private-threshold";
  fallbackBox.hidden = !isPrivate && snap.mode !== "scene-free" && !m?.contextLost;
  intOut.textContent = `${Math.round((snap.intensity || 0) * 100)}%`;

  for (const btn of document.querySelectorAll(".lw-pillbar button[data-variant]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.variant === snap.variant));
  }
  if (m) {
    tFrame.textContent = m.totalFrames ? `p50 ${m.lastMedianMs}ms · p95 ${m.lastP95Ms}ms (dpr×${m.dprScale})` : "static (0 RAF)";
  }
  const dir = ambience.getFocusDirective();
  const sp = ambience.getSpatialState();
  tAudio.textContent = ambience.isEnabled()
    ? `${dir.status} (pan ${sp.pan >= 0 ? "+" : ""}${sp.pan.toFixed(2)}, ${sp.distanceCutoffHz}Hz)`
    : `muted (${ambience.hasAudioContext() ? "1 suspended" : "0 ctx"} · pan ${sp.pan >= 0 ? "+" : ""}${sp.pan.toFixed(2)})`;
}

function playPortalTransition(toSceneId, { holdMidpoint = false } = {}) {
  if (activePortalCancel) activePortalCancel();
  const snap = world.snapshot();
  const plan = planWorldTransition({
    from: currentProfile.id,
    to: toSceneId,
    worldSnapshot: snap,
    tier: "journey",
  });
  transOut.textContent = `mode: ${plan.mode} · motif: ${plan.toMotif.id} · ${plan.durationMs}ms · maxBlockMs: ${plan.maxBlockMs}`;

  if (plan.mode === "instant") {
    portalCanvas.hidden = true;
    loadScene(toSceneId);
    return plan;
  }

  const rect = stage.getBoundingClientRect();
  portalCanvas.width = Math.max(1, Math.round(rect.width));
  portalCanvas.height = Math.max(1, Math.round(rect.height));
  portalCanvas.hidden = false;

  const lease = acquireTransitionAudioLease(focus, { ownerId: "workbench-portal", durationMs: plan.durationMs });
  refreshTelemetry(world.snapshot());

  if (holdMidpoint) {
    renderProceduralPortal(portalCtx, portalCanvas.width, portalCanvas.height, plan, 0.48);
    activePortalCancel = () => {
      lease.release();
      portalCtx.clearRect(0, 0, portalCanvas.width, portalCanvas.height);
      portalCanvas.hidden = true;
      activePortalCancel = null;
      refreshTelemetry(world.snapshot());
    };
    return plan;
  }

  let raf = 0;
  let swapped = false;
  const start = performance.now();
  const dur = Math.max(220, plan.durationMs || 900);

  const finish = () => {
    cancelAnimationFrame(raf);
    lease.release();
    portalCtx.clearRect(0, 0, portalCanvas.width, portalCanvas.height);
    portalCanvas.hidden = true;
    activePortalCancel = null;
    if (!swapped) {
      swapped = true;
      loadScene(toSceneId);
    }
    refreshTelemetry(world.snapshot());
  };
  activePortalCancel = finish;

  const step = (now) => {
    const p = Math.min(1, (now - start) / dur);
    renderProceduralPortal(portalCtx, portalCanvas.width, portalCanvas.height, plan, p);
    if (p >= 0.48 && !swapped) {
      swapped = true;
      loadScene(toSceneId);
    }
    if (p < 1) raf = requestAnimationFrame(step);
    else finish();
  };
  raf = requestAnimationFrame(step);
  return plan;
}

async function applyMythosPreset(presetId) {
  const req = MYTHOS_PRESETS[presetId] || MYTHOS_PRESETS["lantern-loggia"];
  const snap = world.snapshot();
  const composed = composeDynamicScene(req, snap);
  if (composed.ok && composed.worldOverride) {
    director.controller.setPreview({ variant: composed.variant });
    const rev = director.controller.getPreferences().rev;
    director.controller.setPreferences({ seasonOverride: composed.season === "neutral" ? null : composed.season }, rev);
  }
  await loadScene(composed.sceneId);
  mythosOut.textContent = composed.textFallback
    ? `Budget ${composed.budgetUsed}/${composed.budgetLimit} · Fallback: ${composed.textFallback}`
    : `Composed ${composed.sceneId} (${composed.variant}/${composed.season}) · ${composed.effects.length} effects · budget ${composed.budgetUsed}/${composed.budgetLimit} · actors<=${composed.maxActors}`;
  refreshTelemetry(world.snapshot());
  return composed;
}

world.subscribe((snap) => {
  ambience.update(snap, currentProfile.audioProfile);
  refreshTelemetry(snap);
});

setInterval(() => refreshTelemetry(world.snapshot()), 1000);

document.querySelectorAll(".lw-pillbar button[data-variant]").forEach((btn) => {
  btn.onclick = () => {
    clockSel.value = "preview";
    if (solarSlider) {
      solarSlider.value = "-1";
      solarOut.textContent = "Discrete";
      activeMount?.setSolarHourOverride?.(null);
    }
    director.controller.setPreview({ variant: btn.dataset.variant });
  };
});

if (solarSlider) {
  solarSlider.oninput = () => {
    const val = Number(solarSlider.value);
    if (val < 0) {
      solarOut.textContent = "Discrete";
      activeMount?.setSolarHourOverride?.(null);
    } else {
      const hh = Math.floor(val) % 24;
      const mm = Math.round((val - Math.floor(val)) * 60) % 60;
      solarOut.textContent = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      activeMount?.setSolarHourOverride?.(val);
    }
    refreshTelemetry(world.snapshot());
  };
}

function forwardStageInteraction(ev, kind) {
  if (!activeMount?.notifyInteraction) return;
  const rect = stage.getBoundingClientRect();
  const { view, w, h } = readView();
  const sx = ev.clientX - rect.left;
  const sy = ev.clientY - rect.top;
  const u = (sx - w / 2) / view.s + view.x;
  const v = (sy - h / 2) / view.s + view.y;
  activeMount.notifyInteraction({ u, v, kind });
}
stage.addEventListener("pointermove", (ev) => forwardStageInteraction(ev, "pointer"), { passive: true });
stage.addEventListener("click", (ev) => forwardStageInteraction(ev, "click"));

sceneSel.onchange = () => loadScene(sceneSel.value);

panSlider.oninput = () => {
  panOffsetNorm = Number(panSlider.value) / 100;
  panOut.textContent = `${Math.round(panOffsetNorm * 100)}%`;
  const vInfo = readView();
  ambience.setSpatialView(vInfo.view, currentProfile.logicalSize, getSceneMask(currentProfile));
  activeMount?.project?.();
  refreshTelemetry(world.snapshot());
};

clockSel.onchange = () => {
  if (clockSel.value === "real") {
    aetherBridge.refresh(Date.now(), { activateArtisticFallback: true, clearPreviewOnLive: true });
  } else if (clockSel.value === "stale-sim") {
    director.controller.clearPreview();
    director.controller.setWeatherObservation({
      observedAtMs: Date.now() - 120 * 60 * 1000,
      weather: "rain",
      stale: true,
      cloudCover: 0.9,
      windSpeedKph: 22,
    });
  } else {
    director.controller.setPreview({ variant: world.snapshot().variant, reason: "user-preview" });
  }
};

if (restoreWxBtn) {
  restoreWxBtn.onclick = async () => {
    clockSel.value = "real";
    await aetherBridge.refresh(Date.now(), { activateArtisticFallback: true, clearPreviewOnLive: true });
    refreshTelemetry(world.snapshot());
  };
}

seasonSel.onchange = () => {
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ seasonOverride: seasonSel.value || null }, rev);
};

modeSel.onchange = () => {
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ mode: modeSel.value }, rev);
};

intSlider.oninput = () => {
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ intensity: Number(intSlider.value) / 100 }, rev);
};

audioBtn.onclick = () => {
  const next = !ambience.isEnabled();
  const rev = director.controller.getPreferences().rev;
  director.controller.setPreferences({ muted: !next }, rev);
  if (next) {
    const ok = ambience.enableFromGesture(director.reader.snapshot(), currentProfile.audioProfile);
    audioBtn.setAttribute("aria-pressed", String(ok));
    audioBtn.textContent = ok ? "Audio · Active" : "Audio unavailable";
  } else {
    ambience.disable();
    audioBtn.setAttribute("aria-pressed", "false");
    audioBtn.textContent = "Audio · Muted";
  }
  refreshTelemetry(world.snapshot());
};

duckBtn.onclick = () => {
  if (mockPianoLease) {
    mockPianoLease.release();
    mockPianoLease = null;
    duckBtn.setAttribute("aria-pressed", "false");
    duckBtn.textContent = "Test Piano -18dB Duck";
  } else {
    mockPianoLease = focus.acquire({ ownerId: "piano-practice-demo", focusClass: "practice" });
    duckBtn.setAttribute("aria-pressed", "true");
    duckBtn.textContent = "Release Piano Duck";
  }
  refreshTelemetry(world.snapshot());
};

if (interactSaveBtn) {
  interactSaveBtn.onclick = () => {
    const res = interactionEngine.saveScenePreference(currentProfile);
    if (interactOut) interactOut.textContent = res.state?.lastAnnouncement || "Protected threshold cannot save overrides.";
    renderInteractionControls();
  };
}
if (interactResetBtn) {
  interactResetBtn.onclick = () => {
    const st = interactionEngine.restoreDefaults(currentProfile);
    if (interactOut) interactOut.textContent = st.lastAnnouncement || "Restored defaults.";
    renderInteractionControls();
    refreshTelemetry(world.snapshot());
  };
}

transPlayBtn.onclick = () => playPortalTransition(transToSel.value);
transSkipBtn.onclick = () => {
  if (activePortalCancel) activePortalCancel();
  else loadScene(transToSel.value);
  transOut.textContent = `Skipped cleanly (maxBlockMs: 0) -> ${transToSel.value}`;
};

mythosApplyBtn.onclick = () => applyMythosPreset(mythosPresetSel.value);

cycleBtn.onclick = async () => {
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) {
    await remount();
  }
  const dt = (performance.now() - t0).toFixed(1);
  stressOut.textContent = `20× mount/dispose completed in ${dt} ms · 0 errors · active RAF=${activeMount?.getMetrics?.().rafActive}`;
};

lossBtn.onclick = () => {
  if (!activeMount) return;
  const lost = !activeMount.getMetrics().contextLost;
  if (lost) {
    activeMount.simulateContextLoss();
    lossBtn.textContent = "Restore Context";
    stressOut.textContent = "Simulated context loss: fell back cleanly to base painting.";
  } else {
    activeMount.simulateContextRestore();
    lossBtn.textContent = "Test Context Loss";
    stressOut.textContent = "Context restored cleanly.";
  }
  refreshTelemetry(world.snapshot());
};

window.__livingWorldDebug = {
  director,
  aetherBridge,
  interactionEngine,
  world,
  ambience,
  hostRuntime,
  loadScene,
  remount,
  playPortalTransition,
  applyMythosPreset,
  setPan(norm) {
    panOffsetNorm = Math.max(-1, Math.min(1, Number(norm) || 0));
    panSlider.value = String(Math.round(panOffsetNorm * 100));
    panOut.textContent = `${Math.round(panOffsetNorm * 100)}%`;
    const vInfo = readView();
    ambience.setSpatialView(vInfo.view, currentProfile.logicalSize, getSceneMask(currentProfile));
    activeMount?.project?.();
    refreshTelemetry(world.snapshot());
  },
  getMount: () => activeMount,
};

loadScene(initialScene);

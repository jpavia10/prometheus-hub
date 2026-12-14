import { createWorldDirector, WORLD_VARIANTS } from "../../kit/world-director.mjs";
import { deriveHomeSignal } from "../../kit/city-signals.mjs";
import { getSharedAudioFocus } from "../../kit/audio-focus.mjs";
import { getSceneProfile, validateSceneStateMatrix } from "../../city-atlas/atmosphere/catalog.mjs";
import { PILOT_IDS } from "../../city-atlas/atmosphere/pilot-masks.mjs";
import { mountScene } from "../../city-atlas/atmosphere/compositor.mjs";
import { createAmbienceEngine } from "../../city-atlas/atmosphere/ambience.mjs";

const LABELS = {
  hearth: "Hearth Exterior (Flagship Home)",
  "hearth-district": "Hearth District",
  city: "Prometheus · City Overview",
  observatory: "Observatory Exterior (Sanctum)",
  sanctum: "Sanctum District",
  harbor: "Harbor District (Water & Fog)",
  odyssey: "Odyssey Flagship (Harbor)",
  "foundry-quarter": "Foundry Quarter (Furnace & Smoke)",
  foundry: "Foundry Drydock Exterior",
  athenaeum: "Athenaeum Exterior (Scholarly)",
  acropolis: "Acropolis District",
};

const params = new URLSearchParams(location.search);
const initialScene = PILOT_IDS.includes(params.get("scene")) ? params.get("scene") : "hearth";
const initialVariant = WORLD_VARIANTS.includes(params.get("variant")) ? params.get("variant") : "dusk";

const stage = document.getElementById("lw-stage");
const plate = document.getElementById("lw-plate");
const field = document.getElementById("lw-field");
const glass = field.querySelector(".hl-multiply");
const layer = field.querySelector(".hl-windows");
const weather = field.querySelector(".hl-wind");
const homeBadge = document.getElementById("lw-home-badge");
const fallbackBox = document.getElementById("lw-fallback");

const sceneSel = document.getElementById("lw-scene");
const clockSel = document.getElementById("lw-clock");
const seasonSel = document.getElementById("lw-season");
const modeSel = document.getElementById("lw-mode");
const intSlider = document.getElementById("lw-intensity");
const intOut = document.getElementById("lw-int-out");
const audioBtn = document.getElementById("lw-audio-btn");
const duckBtn = document.getElementById("lw-duck-btn");
const cycleBtn = document.getElementById("lw-cycle-btn");
const lossBtn = document.getElementById("lw-loss-btn");
const stressOut = document.getElementById("lw-stress-out");

const tProv = document.getElementById("t-prov");
const tSignal = document.getElementById("t-signal");
const tTier = document.getElementById("t-tier");
const tFrame = document.getElementById("t-frame");
const tAudio = document.getElementById("t-audio");
const tCat = document.getElementById("t-cat");

for (const id of Object.keys(LABELS)) {
  if (PILOT_IDS.includes(id)) sceneSel.add(new Option(LABELS[id], id));
}
sceneSel.value = initialScene;

const matrixCheck = validateSceneStateMatrix();
tCat.textContent = `${matrixCheck.scenes} scenes · ${matrixCheck.checkedStates} states (${matrixCheck.ok ? "PASS" : "ERR"})`;

const director = createWorldDirector({
  initialPreview: { variant: initialVariant },
  reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  saveData: Boolean(navigator?.connection?.saveData),
  emitIntervalMs: 40,
});
const world = director.createSceneReader();
const focus = getSharedAudioFocus();
const ambience = createAmbienceEngine({ focus });

let currentProfile = getSceneProfile(initialScene);
let activeMount = null;
let mountAbort = null;
let mockPianoLease = null;

function readView() {
  const rect = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const [lw, lh] = currentProfile.logicalSize;
  const s = Math.max(w / lw, h / lh);
  return {
    id: currentProfile.id,
    plate,
    view: { x: lw / 2, y: lh / 2, s },
    w,
    h,
    show: true,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

async function loadScene(sceneId) {
  currentProfile = getSceneProfile(sceneId) || getSceneProfile("hearth");
  if (sceneSel.value !== currentProfile.id) sceneSel.value = currentProfile.id;
  director.controller.setSceneContext({ pillarId: currentProfile.id, profile: currentProfile });
  homeBadge.hidden = !currentProfile.isHomeLandmark;
  plate.src = "../../" + currentProfile.assetRef;
  try {
    await plate.decode();
    fallbackBox.hidden = true;
  } catch {
    fallbackBox.hidden = false;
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
  ambience.update(world.snapshot(), currentProfile.audioProfile);
  refreshTelemetry(world.snapshot());
}

function refreshTelemetry(snap) {
  if (!snap) return;
  const sig = deriveHomeSignal(snap);
  tProv.textContent =
    snap.source === "stale" && snap.observedAtMs
      ? `Stale (${Math.round((Date.now() - snap.observedAtMs) / 60000)}m old)`
      : snap.source === "actual"
        ? "Live observed"
        : snap.source === "fallback"
          ? "Offline fallback"
          : "Artistic preview";
  tSignal.textContent = `pulse: ${sig.pulse} · mood: ${sig.mood}`;
  tTier.textContent = `${snap.tier} · ${snap.motionAllowed ? "motion on" : "static"} (${snap.mode})`;
  fallbackBox.hidden = snap.mode !== "scene-free" && !activeMount?.getMetrics?.().contextLost;
  intOut.textContent = `${Math.round((snap.intensity || 0) * 100)}%`;

  for (const btn of document.querySelectorAll(".lw-pillbar button[data-variant]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.variant === snap.variant));
  }
  const m = activeMount?.getMetrics?.();
  if (m) {
    tFrame.textContent = m.totalFrames ? `p50 ${m.lastMedianMs}ms · p95 ${m.lastP95Ms}ms (dpr×${m.dprScale})` : "static (0 RAF)";
  }
  const dir = ambience.getFocusDirective();
  tAudio.textContent = ambience.isEnabled()
    ? `${dir.status} (gain ×${dir.gainMultiplier.toFixed(2)})`
    : `muted (${ambience.hasAudioContext() ? "1 suspended" : "0 AudioContexts"})`;
}

world.subscribe((snap) => {
  ambience.update(snap, currentProfile.audioProfile);
  refreshTelemetry(snap);
});

setInterval(() => refreshTelemetry(world.snapshot()), 1000);

document.querySelectorAll(".lw-pillbar button[data-variant]").forEach((btn) => {
  btn.onclick = () => {
    clockSel.value = "preview";
    director.controller.setPreview({ variant: btn.dataset.variant });
  };
});

sceneSel.onchange = () => loadScene(sceneSel.value);

clockSel.onchange = () => {
  if (clockSel.value === "real") {
    director.controller.setWeatherObservation(null);
    director.controller.clearPreview();
  } else if (clockSel.value === "stale-sim") {
    director.controller.clearPreview();
    director.controller.setWeatherObservation({
      observedAtMs: Date.now() - 120 * 60 * 1000,
      weather: "rain",
      cloudCover: 0.9,
      windSpeedKph: 22,
    });
  } else {
    director.controller.setPreview({ variant: world.snapshot().variant });
  }
};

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
  world,
  ambience,
  loadScene,
  remount,
  getMount: () => activeMount,
};

loadScene(initialScene);

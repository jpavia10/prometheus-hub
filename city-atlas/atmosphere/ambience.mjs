/* Prometheus Renaissance V4.1 — Shared Spatial Environmental Ambience Engine (§4.E & §4.3)
 * - Strictly optional, muted by default, zero autoplay before an explicit user gesture.
 * - Single lazy WebAudio AudioContext per document (zero competing AudioContexts).
 * - Coordinated via kit/audio-focus.mjs: automatically ducks -18 dB (150ms attack / 400ms release)
 *   whenever Piano, Media, or Grok Cinematic Transitions hold foreground focus, and suspends immediately on hidden tab.
 * - Camera-coupled spatial stereo panning (-0.85..+0.85) & distance low-pass filtering (750..14000 Hz)
 *   anchored to each scene's verified `audioAnchor` landmark coordinate.
 * - Combines zero-byte procedural synthesis (Hearth warm fire crackle, filtered breeze, rain texture,
 *   Harbor surf shimmer, Foundry mechanical warmth, quiet room tone) with optional lazy loading of
 *   existing repository CC0/OpenAIR field recordings in audio/town/*.{webm,m4a} when online and
 *   Save-Data is off (bounded 4-stem LRU buffer cache). Zero paid services, zero external accounts.
 */

import { getSharedAudioFocus, DUCK_ATTACK_MS, DUCK_RELEASE_MS } from "../../kit/audio-focus.mjs";

const freeze = Object.freeze;
const MAX_CACHED_STEMS = 4;

/** District & weather soundscape recipes across all 9 districts + city overview + silent threshold. */
export const AUDIO_PROFILES = freeze({
  "hearth-home": freeze({
    label: "Hearth · Warm Fire & Courtyard",
    stems: freeze(["windTrees", "birds", "crickets", "chimes"]),
    primaryStem: "windTrees",
    nightStem: "crickets",
    rainStem: "rainLight",
    ir: "forest",
    fireCrackle: 0.42,
    waterLevel: 0.14,
    roomToneHz: 118,
    windFilterHz: 520,
    ceiling: 0.58,
  }),
  "sanctum-hilltop": freeze({
    label: "Sanctum · High Hilltop Air",
    stems: freeze(["wind", "owl"]),
    primaryStem: "wind",
    nightStem: "wind",
    rainStem: "rainLight",
    ir: "forest",
    fireCrackle: 0,
    waterLevel: 0.08,
    roomToneHz: 164,
    windFilterHz: 740,
    ceiling: 0.5,
  }),
  "harbor-waterfront": freeze({
    label: "Harbor · Lapping Water & Moorings",
    stems: freeze(["lapping", "creak", "wind"]),
    primaryStem: "lapping",
    nightStem: "lapping",
    rainStem: "rainHeavy",
    ir: "street",
    fireCrackle: 0,
    waterLevel: 0.56,
    roomToneHz: 96,
    windFilterHz: 480,
    ceiling: 0.6,
  }),
  "foundry-workshop": freeze({
    label: "Foundry · Distant Forge & Canal",
    stems: freeze(["river", "wind"]),
    primaryStem: "river",
    nightStem: "river",
    rainStem: "rainHeavy",
    ir: "hall",
    fireCrackle: 0.34,
    waterLevel: 0.24,
    roomToneHz: 84,
    windFilterHz: 380,
    ceiling: 0.5,
  }),
  "acropolis-courtyard": freeze({
    label: "Acropolis · Waterfall, Fountain & Stone",
    stems: freeze(["waterfall", "fountain", "birds", "windTrees"]),
    primaryStem: "waterfall",
    nightStem: "fountain",
    rainStem: "rainLight",
    ir: "street",
    fireCrackle: 0,
    waterLevel: 0.46,
    roomToneHz: 132,
    windFilterHz: 580,
    ceiling: 0.5,
  }),
  "civic-stone": freeze({
    label: "Civic Forum · Fountain Plaza & Breeze",
    stems: freeze(["fountain", "birds", "wind"]),
    primaryStem: "fountain",
    nightStem: "fountain",
    rainStem: "rainLight",
    ir: "street",
    fireCrackle: 0,
    waterLevel: 0.32,
    roomToneHz: 126,
    windFilterHz: 540,
    ceiling: 0.42,
  }),
  "agora-plaza": freeze({
    label: "Agora · Clock Tower & Courtyard Air",
    stems: freeze(["birds", "wind", "chimes"]),
    primaryStem: "birds",
    nightStem: "crickets",
    rainStem: "rainLight",
    ir: "street",
    fireCrackle: 0.08,
    waterLevel: 0.16,
    roomToneHz: 122,
    windFilterHz: 560,
    ceiling: 0.48,
  }),
  "oldtown-courtyard": freeze({
    label: "Old Town · Bathhouse Pool & Jacaranda Breeze",
    stems: freeze(["fountain", "crickets", "windTrees"]),
    primaryStem: "fountain",
    nightStem: "crickets",
    rainStem: "rainLight",
    ir: "forest",
    fireCrackle: 0.14,
    waterLevel: 0.36,
    roomToneHz: 114,
    windFilterHz: 490,
    ceiling: 0.48,
  }),
  "theatre-loggia": freeze({
    label: "Theatre · Emerald Canal & Stage Braziers",
    stems: freeze(["river", "crickets", "wind"]),
    primaryStem: "river",
    nightStem: "crickets",
    rainStem: "rainLight",
    ir: "hall",
    fireCrackle: 0.28,
    waterLevel: 0.34,
    roomToneHz: 108,
    windFilterHz: 470,
    ceiling: 0.48,
  }),
  "city-overview": freeze({
    label: "Prometheus · Distant City & Harbor",
    stems: freeze(["wind", "lapping", "birds", "crickets"]),
    primaryStem: "wind",
    nightStem: "crickets",
    rainStem: "rainLight",
    ir: "forest",
    fireCrackle: 0.12,
    waterLevel: 0.26,
    roomToneHz: 110,
    windFilterHz: 500,
    ceiling: 0.52,
  }),
  "mythos-cave": freeze({
    label: "Mythos · Subterranean Cavern & Drips",
    stems: freeze(["river", "wind"]),
    primaryStem: "river",
    nightStem: "river",
    rainStem: "river",
    ir: "hall",
    fireCrackle: 0,
    waterLevel: 0.3,
    caveDrip: 0.36,
    roomToneHz: 68,
    windFilterHz: 290,
    ceiling: 0.46,
  }),
  silent: freeze({
    label: "Silent",
    stems: freeze([]),
    primaryStem: null,
    nightStem: null,
    rainStem: null,
    ir: null,
    fireCrackle: 0,
    waterLevel: 0,
    roomToneHz: 0,
    windFilterHz: 400,
    ceiling: 0,
  }),
});

/**
 * Pure camera-coupled spatial audio calculator (exported for unit tests).
 * Maps scene `audioAnchor` relative to camera pan/zoom into stereo pan (-0.85..+0.85),
 * distance low-pass cutoff (750..14000 Hz), and proximity gain (0.72..1.05).
 */
export function computeSpatialAudioParams(view, logicalSize, mask) {
  if (!view || !logicalSize || !mask?.audioAnchor) {
    return freeze({ pan: 0, distanceCutoffHz: 9500, proximityGain: 1.0 });
  }
  const [W, H] = logicalSize;
  const [ax, ay] = mask.audioAnchor;
  const vx = Number.isFinite(view.x) ? view.x : W / 2;
  const vy = Number.isFinite(view.y) ? view.y : H / 2;
  const scale = Number.isFinite(view.s) && view.s > 0 ? view.s : 1;

  const dx = ax - vx;
  const dy = ay - vy;
  const rawPan = (dx / Math.max(1, W * 0.42)) * Math.min(1.5, Math.max(0.5, scale));
  const pan = +Math.max(-0.85, Math.min(0.85, rawPan)).toFixed(3);

  const diag = Math.hypot(W, H) || 1;
  const normDist = Math.min(1, Math.hypot(dx, dy) / (diag * 0.65));
  const zoomPresence = Math.max(0, Math.min(1, (scale - 0.55) / 1.45));
  const closeness = Math.max(0, Math.min(1, (1 - normDist * 0.65) * 0.65 + zoomPresence * 0.35));

  const distanceCutoffHz = Math.round(750 + closeness * (14000 - 750));
  const proximityGain = +(0.72 + closeness * 0.33).toFixed(3);
  return freeze({ pan, distanceCutoffHz, proximityGain });
}

/** Pure mix calculator for deterministic unit testing across scenes, weather, time, and modes. */
export function computeAmbienceMix(audioProfileId, snapshot, userVolume = 0.55) {
  const prof = AUDIO_PROFILES[audioProfileId] || AUDIO_PROFILES["city-overview"];
  if (!snapshot || snapshot.muted || snapshot.mode === "scene-free" || snapshot.ambience === "off" || prof.ceiling <= 0) {
    return freeze({ active: false, master: 0, wind: 0, rain: 0, fire: 0, water: 0, roomTone: 0, nightCrickets: 0, stemId: null });
  }
  const modeCap = snapshot.mode === "work" ? 0.3 : 1.0;
  const vol = Math.max(0, Math.min(1, Number(userVolume) || 0)) * prof.ceiling * modeCap * Math.min(1, (snapshot.intensity || 0) / 0.84);
  const snowHush = snapshot.variant === "snow" ? 0.42 : 1.0;
  const rainLevel = snapshot.variant === "rain" ? Math.max(0.45, snapshot.atmosphere?.precipitationIntensity ?? 0.65) : 0;
  const windNorm = Math.min(1, (snapshot.atmosphere?.windSpeedKph ?? 10) / 38);
  const isNight = snapshot.phase === "night" || snapshot.variant === "night";

  const stemId = rainLevel >= 0.4 ? prof.rainStem : isNight ? prof.nightStem : prof.primaryStem;

  return freeze({
    active: vol > 0.005,
    master: +vol.toFixed(3),
    wind: +((0.18 + windNorm * 0.62) * snowHush).toFixed(3),
    rain: +rainLevel.toFixed(3),
    fire: +(prof.fireCrackle * (snapshot.mode === "work" ? 0.4 : 1.0)).toFixed(3),
    water: +(prof.waterLevel * (snapshot.variant === "snow" ? 0.55 : 1.0)).toFixed(3),
    roomTone: +(prof.roomToneHz > 0 ? 0.14 : 0).toFixed(3),
    nightCrickets: +(isNight && rainLevel < 0.2 && snapshot.variant !== "snow" ? 0.28 : 0).toFixed(3),
    stemId: stemId || null,
  });
}

function createNoiseBuffer(ac, seconds = 3) {
  const len = Math.max(1, Math.round(ac.sampleRate * seconds));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.06 * white) / 1.06;
    data[i] = Math.max(-1, Math.min(1, last * 2.8));
  }
  return buf;
}

function detectAudioExtension() {
  try {
    if (typeof document === "undefined") return "webm";
    const probe = document.createElement("audio");
    if (probe?.canPlayType?.('audio/webm; codecs="opus"')) return "webm";
    return "m4a";
  } catch {
    return "webm";
  }
}

/**
 * Create a single shared spatial environmental audio engine (one lazy AudioContext).
 * Never instantiates AudioContext until `enableFromGesture()` is explicitly called.
 */
export function createAmbienceEngine({ focus = getSharedAudioFocus(), audioContextFactory = null, assetBaseUrl = null } = {}) {
  let ac = null;
  let spatialFilter = null;
  let stereoPanner = null;
  let masterGain = null;
  let duckGain = null;
  let windGain = null;
  let windFilter = null;
  let rainGain = null;
  let waterGain = null;
  let roomOsc = null;
  let roomGain = null;
  let stemGain = null;
  let activeStemSrc = null;
  let activeStemGain = null;
  let activeStemId = null;
  let outgoingStemTimer = null;
  let irConvolver = null;
  let irWetGain = null;
  let activeIrId = null;
  let irReqSeq = 0;
  let crackleTimer = null;
  let caveDripTimer = null;
  let noiseSrc = null;
  let rainSrc = null;
  let lease = null;

  let enabled = false;
  let disposed = false;
  let sheltered = false;
  let userVolume = 0.52;
  let currentProfileId = "hearth-home";
  let lastSnapshot = null;
  let fictionalOverride = null; // Scoped Mythos PK_ATMOSPHERE.setAmbience override
  let spatialState = freeze({ pan: 0, distanceCutoffHz: 9500, proximityGain: 1.0 });
  let focusDirective = { status: "muted", gainMultiplier: 0, rampMs: DUCK_ATTACK_MS };
  let stemReqSeq = 0;
  const stemBufferCache = new Map(); // stemId -> AudioBuffer (LRU bounded <= MAX_CACHED_STEMS)
  const irBufferCache = new Map(); // irId -> AudioBuffer (LRU bounded <= 2)
  const audioExt = detectAudioExtension();

  function resolveStemUrl(stemId) {
    if (assetBaseUrl) return `${assetBaseUrl.replace(/\/$/, "")}/${stemId}.${audioExt}`;
    try {
      return new URL(`../../audio/town/${stemId}.${audioExt}`, import.meta.url).href;
    } catch {
      return null;
    }
  }

  function resolveIrUrl(irId) {
    try {
      return new URL(`../../audio/ir/${irId}.${audioExt}`, import.meta.url).href;
    } catch {
      return null;
    }
  }

  function ensureGraph() {
    if (ac || disposed) return ac;
    const AC = audioContextFactory || (typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null);
    if (!AC) return null;
    try {
      ac = typeof audioContextFactory === "function" ? audioContextFactory() : new AC({ latencyHint: "playback" });
    } catch {
      return null;
    }

    // Spatial distance filter -> stereo panner -> masterGain -> duckGain -> destination
    spatialFilter = ac.createBiquadFilter();
    spatialFilter.type = "lowpass";
    spatialFilter.frequency.value = spatialState.distanceCutoffHz;
    spatialFilter.Q.value = 0.5;

    masterGain = ac.createGain();
    duckGain = ac.createGain();
    masterGain.gain.value = 0;
    duckGain.gain.value = 1;

    if (typeof ac.createStereoPanner === "function") {
      stereoPanner = ac.createStereoPanner();
      stereoPanner.pan.value = spatialState.pan;
      spatialFilter.connect(stereoPanner);
      stereoPanner.connect(masterGain);
    } else {
      spatialFilter.connect(masterGain);
    }
    masterGain.connect(duckGain);
    duckGain.connect(ac.destination);

    const buf = createNoiseBuffer(ac, 3);

    // Filtered breeze/air bed
    noiseSrc = ac.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;
    windFilter = ac.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 480;
    windFilter.Q.value = 0.7;
    windGain = ac.createGain();
    windGain.gain.value = 0;
    noiseSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(spatialFilter);
    noiseSrc.start();

    // Soft rain / water bed
    rainSrc = ac.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainHp = ac.createBiquadFilter();
    rainHp.type = "highpass";
    rainHp.frequency.value = 1200;
    rainGain = ac.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainHp);
    rainHp.connect(rainGain);
    rainGain.connect(spatialFilter);

    const waterLp = ac.createBiquadFilter();
    waterLp.type = "lowpass";
    waterLp.frequency.value = 620;
    waterGain = ac.createGain();
    waterGain.gain.value = 0;
    rainSrc.connect(waterLp);
    waterLp.connect(waterGain);
    waterGain.connect(spatialFilter);
    rainSrc.start();

    // Warm architectural room tone (very subtle low sine harmonic)
    roomOsc = ac.createOscillator();
    roomOsc.type = "sine";
    roomOsc.frequency.value = 118;
    roomGain = ac.createGain();
    roomGain.gain.value = 0;
    roomOsc.connect(roomGain);
    roomGain.connect(spatialFilter);
    roomOsc.start();

    // Optional lazy-loaded CC0/OpenAIR stem bus layered over procedural synthesis
    stemGain = ac.createGain();
    stemGain.gain.value = 1;
    stemGain.connect(spatialFilter);

    // Optional lazy-loaded OpenAIR Impulse Response subtle spatial send (forest / hall / snow / street)
    if (typeof ac.createConvolver === "function") {
      try {
        irConvolver = ac.createConvolver();
        irWetGain = ac.createGain();
        irWetGain.gain.value = 0;
        spatialFilter.connect(irConvolver);
        irConvolver.connect(irWetGain);
        irWetGain.connect(masterGain);
      } catch {
        irConvolver = null;
        irWetGain = null;
      }
    }

    return ac;
  }

  function stopStem() {
    if (outgoingStemTimer) {
      clearTimeout(outgoingStemTimer);
      outgoingStemTimer = null;
    }
    try {
      activeStemSrc?.stop?.();
      activeStemSrc?.disconnect?.();
      activeStemGain?.disconnect?.();
    } catch {
      /* ignore already stopped */
    }
    activeStemSrc = null;
    activeStemGain = null;
    activeStemId = null;
  }

  async function ensureIrLoaded(irId) {
    if (!enabled || disposed || !ac || !irConvolver || !irWetGain || !irId) return;
    if (typeof fetch !== "function" || typeof ac.decodeAudioData !== "function") return;
    if (typeof navigator !== "undefined" && (navigator.onLine === false || navigator.connection?.saveData)) return;
    if (activeIrId === irId) return;

    const seq = ++irReqSeq;
    let decoded = irBufferCache.get(irId) || null;
    if (!decoded) {
      const url = resolveIrUrl(irId);
      if (!url || !/^https?:\/\//.test(url)) return;
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        if (disposed || seq !== irReqSeq || !ac) return;
        decoded = await ac.decodeAudioData(arr);
        if (irBufferCache.size >= 2) {
          const oldest = irBufferCache.keys().next().value;
          irBufferCache.delete(oldest);
        }
        irBufferCache.set(irId, decoded);
      } catch {
        return; // Silently remain dry
      }
    }

    if (disposed || !enabled || seq !== irReqSeq || !ac || !decoded || !irConvolver) return;
    try {
      irConvolver.buffer = decoded;
      activeIrId = irId;
      irWetGain.gain.setTargetAtTime(irId === "snow" ? 0.1 : 0.16, ac.currentTime, 0.35);
    } catch {
      /* ignore convolver mismatch */
    }
  }

  async function ensureStemLoaded(stemId) {
    if (!enabled || disposed || !ac || !stemGain || !stemId) return;
    if (typeof fetch !== "function" || typeof ac.decodeAudioData !== "function") return;
    if (typeof navigator !== "undefined" && (navigator.onLine === false || navigator.connection?.saveData)) return;
    if (activeStemId === stemId && activeStemSrc) return;

    const seq = ++stemReqSeq;
    let decoded = stemBufferCache.get(stemId) || null;
    if (!decoded) {
      const url = resolveStemUrl(stemId);
      if (!url || !/^https?:\/\//.test(url)) return;
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        if (disposed || seq !== stemReqSeq || !ac) return;
        decoded = await ac.decodeAudioData(arr);
        if (stemBufferCache.size >= MAX_CACHED_STEMS) {
          const oldest = stemBufferCache.keys().next().value;
          stemBufferCache.delete(oldest);
        }
        stemBufferCache.set(stemId, decoded);
      } catch {
        return; // Gracefully remain on zero-byte procedural bed
      }
    }

    if (disposed || !enabled || seq !== stemReqSeq || !ac || !decoded) return;
    const prevSrc = activeStemSrc;
    const prevGain = activeStemGain;
    try {
      const now = ac.currentTime;
      const inGain = ac.createGain();
      inGain.gain.value = 0;
      const src = ac.createBufferSource();
      src.buffer = decoded;
      src.loop = true;
      src.connect(inGain);
      inGain.connect(stemGain);
      src.start(now);

      // Smooth 1.2s equal-power crossfade between environments/weather states
      inGain.gain.setTargetAtTime(0.42, now, 0.4);
      activeStemSrc = src;
      activeStemGain = inGain;
      activeStemId = stemId;

      if (prevSrc && prevGain) {
        prevGain.gain.setTargetAtTime(0, now, 0.35);
        const cleanupOld = () => {
          try {
            prevSrc.stop?.();
            prevSrc.disconnect?.();
            prevGain.disconnect?.();
          } catch {
            /* ignore */
          }
        };
        if (typeof setTimeout === "function") {
          const t = setTimeout(cleanupOld, 1300);
          t.unref?.();
          outgoingStemTimer = t;
        } else {
          cleanupOld();
        }
      }
    } catch {
      stopStem();
    }
  }

  function triggerCrackle(level) {
    if (!ac || !spatialFilter || ac.state !== "running" || level <= 0.05 || focusDirective.gainMultiplier <= 0.01) return;
    try {
      const now = ac.currentTime;
      const len = Math.max(8, Math.round(ac.sampleRate * 0.014));
      const b = ac.createBuffer(1, len, ac.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      const src = ac.createBufferSource();
      src.buffer = b;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1900 + Math.random() * 2400;
      bp.Q.value = 1.6;
      const g = ac.createGain();
      g.gain.value = level * (0.04 + Math.random() * 0.07);
      src.connect(bp);
      bp.connect(g);
      g.connect(spatialFilter);
      src.start(now);
    } catch {
      /* ignore transient audio error */
    }
  }

  function triggerCaveDrip(level) {
    if (!ac || !spatialFilter || ac.state !== "running" || level <= 0.05 || focusDirective.gainMultiplier <= 0.01) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      osc.type = "sine";
      const baseHz = 780 + Math.random() * 520;
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.48, now + 0.065);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(level * 0.055, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(spatialFilter);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      /* ignore transient drip error */
    }
  }

  function effectiveSpatialCutoffHz() {
    return sheltered ? Math.min(spatialState.distanceCutoffHz, 1750) : spatialState.distanceCutoffHz;
  }

  function applySpatialNodes() {
    if (!ac) return;
    const now = ac.currentTime;
    if (stereoPanner?.pan?.setTargetAtTime) {
      stereoPanner.pan.setTargetAtTime(spatialState.pan, now, 0.14);
    }
    if (spatialFilter?.frequency?.setTargetAtTime) {
      spatialFilter.frequency.setTargetAtTime(effectiveSpatialCutoffHz(), now, 0.18);
    }
  }

  function applyMix() {
    const effectiveProfile = fictionalOverride?.active ? fictionalOverride.audioProfile : currentProfileId;
    const effectiveSnap = fictionalOverride?.active
      ? {
          ...(lastSnapshot || { mode: "explore", ambience: "immersive", intensity: 0.84, variant: "dusk", phase: "dusk" }),
          variant: fictionalOverride.bed === "rain" ? "rain" : (lastSnapshot?.variant || "dusk"),
          muted: Boolean(lastSnapshot?.muted),
        }
      : lastSnapshot;
    const effectiveVol = fictionalOverride?.active ? Math.min(userVolume, fictionalOverride.level) : userVolume;
    const mix = computeAmbienceMix(effectiveProfile, effectiveSnap, effectiveVol);
    if (!ac || !masterGain) return mix;
    const now = ac.currentTime;
    const prof = AUDIO_PROFILES[effectiveProfile] || AUDIO_PROFILES["city-overview"];

    const shelterRainFactor = sheltered ? 0.446 : 1.0; // -7 dB overhead roof rain attenuation
    const activeMaster = enabled && mix.active ? Math.min(1, mix.master * spatialState.proximityGain) : 0;
    masterGain.gain.setTargetAtTime(activeMaster, now, 0.22);
    windGain.gain.setTargetAtTime(mix.wind * 0.34 * (sheltered ? 0.72 : 1.0), now, 0.35);
    windFilter.frequency.setTargetAtTime(prof.windFilterHz, now, 0.35);
    rainGain.gain.setTargetAtTime(mix.rain * 0.28 * shelterRainFactor, now, 0.3);
    waterGain.gain.setTargetAtTime(mix.water * 0.24, now, 0.35);
    roomOsc.frequency.setTargetAtTime(prof.roomToneHz || 110, now, 0.4);
    roomGain.gain.setTargetAtTime(mix.roomTone * (sheltered ? 0.058 : 0.045), now, 0.4);
    applySpatialNodes();

    const targetDuck = enabled ? focusDirective.gainMultiplier : 0;
    const tc = (focusDirective.rampMs || DUCK_RELEASE_MS) / 3000;
    duckGain.gain.setTargetAtTime(targetDuck, now, Math.max(0.03, tc));

    if (enabled && mix.active && mix.stemId) {
      ensureStemLoaded(mix.stemId);
      const irChoice = effectiveSnap?.variant === "snow" ? "snow" : prof.ir;
      if (irChoice) ensureIrLoaded(irChoice);
    } else if (activeStemSrc) {
      stopStem();
    }

    if (crackleTimer) {
      clearInterval(crackleTimer);
      crackleTimer = null;
    }
    if (enabled && mix.active && mix.fire > 0.05) {
      crackleTimer = setInterval(() => {
        if (Math.random() < 0.55) triggerCrackle(mix.fire);
      }, 420);
      crackleTimer.unref?.();
    }

    if (caveDripTimer) {
      clearInterval(caveDripTimer);
      caveDripTimer = null;
    }
    if (enabled && mix.active && (prof.caveDrip || 0) > 0.05) {
      caveDripTimer = setInterval(() => {
        if (Math.random() < 0.38) triggerCaveDrip(prof.caveDrip);
      }, 1450);
      caveDripTimer.unref?.();
    }
    return mix;
  }

  /** Toggle acoustic roof/portico shelter hush (1750 Hz warm low-pass + -7 dB direct rain attenuation). */
  function setShelterMuffle(nextSheltered = false) {
    sheltered = Boolean(nextSheltered);
    applySpatialNodes();
    if (ac && enabled) applyMix();
    return freeze({
      sheltered,
      effectiveCutoffHz: effectiveSpatialCutoffHz(),
      rainAttenuationDb: sheltered ? -7 : 0,
    });
  }

  /**
   * Play a brief, zero-byte organic acoustic cue for an environmental interaction (lantern, fireplace,
   * water, shelter, window, beacon). Strictly no-op if audio is disabled or AudioContext is not running
   * from an explicit user gesture (zero autoplay).
   */
  function triggerInteractionCue(kind, intensity = 0.5) {
    if (!enabled || disposed || !ac || !spatialFilter || ac.state !== "running" || focusDirective.gainMultiplier <= 0.01) {
      return false;
    }
    const level = Math.max(0.1, Math.min(1, Number(intensity) || 0.5)) * Math.max(0.25, userVolume);
    try {
      const now = ac.currentTime;
      if (kind === "fireplace") {
        triggerCrackle(Math.min(1, level * 1.15));
        setTimeout(() => triggerCrackle(Math.min(1, level * 0.85)), 95)?.unref?.();
        return true;
      }
      if (kind === "water") {
        triggerCaveDrip(level * 0.9);
        return true;
      }
      const osc = ac.createOscillator();
      const g = ac.createGain();
      if (kind === "lantern" || kind === "beacon") {
        osc.type = "triangle";
        const hz = kind === "beacon" ? 528 : 660;
        osc.frequency.setValueAtTime(hz, now);
        osc.frequency.exponentialRampToValueAtTime(hz * 1.12, now + 0.14);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(level * 0.032, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(g);
        g.connect(spatialFilter);
        osc.start(now);
        osc.stop(now + 0.3);
        return true;
      }
      if (kind === "shelter" || kind === "window") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(kind === "shelter" ? 196 : 320, now);
        osc.frequency.exponentialRampToValueAtTime(kind === "shelter" ? 148 : 260, now + 0.16);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(level * 0.025, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        osc.connect(g);
        g.connect(spatialFilter);
        osc.start(now);
        osc.stop(now + 0.22);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /** Update stereo pan and distance filter smoothly from the live camera view & scene audioAnchor. */
  function setSpatialView(view, logicalSize, mask) {
    spatialState = computeSpatialAudioParams(view, logicalSize, mask);
    applySpatialNodes();
    return spatialState;
  }

  /** Must be called inside a direct user click/keydown gesture to satisfy browser autoplay rules. */
  function enableFromGesture(snapshot, profileId = currentProfileId) {
    if (disposed) return false;
    currentProfileId = profileId;
    if (snapshot) lastSnapshot = snapshot;
    enabled = true;
    focus.setMuted(false);

    if (!lease) {
      lease = focus.acquire({
        ownerId: "world-ambience",
        focusClass: "ambience",
        onUpdate(dir) {
          focusDirective = dir;
          if (ac) {
            if (dir.status === "suspended" || dir.status === "muted") {
              duckGain?.gain.setTargetAtTime(0, ac.currentTime, DUCK_ATTACK_MS / 3000);
            } else {
              if (ac.state === "suspended") ac.resume?.().catch(() => {});
              applyMix();
            }
          }
        },
      });
    } else {
      lease.touchGesture();
    }

    const ctx = ensureGraph();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      ctx.resume?.().catch(() => {});
    }
    applyMix();
    return true;
  }

  function disable() {
    enabled = false;
    stemReqSeq++;
    stopStem();
    if (crackleTimer) {
      clearInterval(crackleTimer);
      crackleTimer = null;
    }
    if (caveDripTimer) {
      clearInterval(caveDripTimer);
      caveDripTimer = null;
    }
    lease?.release();
    lease = null;
    focus.setMuted(true);
    if (ac && masterGain) {
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      ac.suspend?.().catch(() => {});
    }
  }

  function update(snapshot, profileId = currentProfileId) {
    currentProfileId = profileId || "city-overview";
    lastSnapshot = snapshot;
    if (snapshot?.muted && enabled) {
      disable();
      return computeAmbienceMix(currentProfileId, snapshot, userVolume);
    }
    return applyMix();
  }

  function setVolume(v) {
    userVolume = Math.max(0, Math.min(1, Number(v) || 0));
    applyMix();
    return userVolume;
  }

  /** Apply a scoped fictional ambience bed (e.g. from Duet PR #85 PK_ATMOSPHERE.setAmbience) without creating a competing AudioContext. */
  function setFictionalAmbience(bedSpec, worldSnap = null) {
    if (!bedSpec || !bedSpec.active || bedSpec.bed === "silence" || bedSpec.level <= 0) {
      fictionalOverride = null;
    } else {
      fictionalOverride = freeze({
        active: true,
        bed: bedSpec.bed,
        audioProfile: AUDIO_PROFILES[bedSpec.audioProfile] ? bedSpec.audioProfile : "city-overview",
        level: Math.max(0, Math.min(1, Number(bedSpec.level) || 0)),
        owner: bedSpec.owner || "mythos",
      });
    }
    if (worldSnap) lastSnapshot = worldSnap;
    return applyMix();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    disable();
    stemBufferCache.clear();
    irBufferCache.clear();
    fictionalOverride = null;
    try {
      noiseSrc?.stop?.();
      rainSrc?.stop?.();
      roomOsc?.stop?.();
      ac?.close?.().catch?.(() => {});
    } catch {
      /* ignore close errors */
    }
    ac = null;
  }

  return freeze({
    enableFromGesture,
    disable,
    update,
    setVolume,
    setSpatialView,
    setFictionalAmbience,
    setShelterMuffle,
    triggerInteractionCue,
    dispose,
    isEnabled: () => enabled,
    isSheltered: () => sheltered,
    getEffectiveCutoffHz: () => effectiveSpatialCutoffHz(),
    hasAudioContext: () => ac !== null,
    getVolume: () => userVolume,
    getFocusDirective: () => focusDirective,
    getSpatialState: () => spatialState,
    getActiveStemId: () => activeStemId,
    getActiveIrId: () => activeIrId,
    getFictionalAmbience: () => fictionalOverride,
  });
}

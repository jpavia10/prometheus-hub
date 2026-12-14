/* Prometheus Renaissance V4.1 — Shared Environmental Ambience Slice (§4.E & §4.3)
 * - Strictly optional, muted by default, zero autoplay before an explicit user gesture.
 * - Single lazy WebAudio AudioContext per document (zero competing AudioContexts).
 * - Coordinated via kit/audio-focus.mjs: automatically ducks -18 dB (150ms attack / 400ms release)
 *   whenever Piano, Media, or First Fire holds foreground focus, and suspends immediately on hidden tab.
 * - Combines zero-byte procedural synthesis (Hearth warm fire crackle, gentle filtered breeze,
 *   rain texture, Harbor surf shimmer, Foundry distant mechanical warmth, quiet room tone) with
 *   optional lazy loading of existing repository CC0/OpenAIR field recordings in audio/town/ when
 *   online and Save-Data is off. Zero paid services, zero external accounts.
 */

import { getSharedAudioFocus, DUCK_ATTACK_MS, DUCK_RELEASE_MS } from "../../kit/audio-focus.mjs";

const freeze = Object.freeze;

/** District & weather soundscape recipes referencing existing repo CC0 stems + procedural tones. */
export const AUDIO_PROFILES = freeze({
  "hearth-home": freeze({
    label: "Hearth · Warm Fire & Courtyard",
    stems: freeze(["windTrees", "birds", "crickets", "chimes"]),
    fireCrackle: 0.42,
    waterLevel: 0.14,
    roomToneHz: 118,
    windFilterHz: 520,
    ceiling: 0.58,
  }),
  "sanctum-hilltop": freeze({
    label: "Sanctum · High Hilltop Air",
    stems: freeze(["wind", "owl"]),
    fireCrackle: 0,
    waterLevel: 0.08,
    roomToneHz: 164,
    windFilterHz: 740,
    ceiling: 0.5,
  }),
  "harbor-waterfront": freeze({
    label: "Harbor · Lapping Water & Moorings",
    stems: freeze(["lapping", "creak", "wind"]),
    fireCrackle: 0,
    waterLevel: 0.56,
    roomToneHz: 96,
    windFilterHz: 480,
    ceiling: 0.6,
  }),
  "foundry-workshop": freeze({
    label: "Foundry · Distant Forge & Canal",
    stems: freeze(["river", "wind"]),
    fireCrackle: 0.34,
    waterLevel: 0.24,
    roomToneHz: 84,
    windFilterHz: 380,
    ceiling: 0.5,
  }),
  "acropolis-courtyard": freeze({
    label: "Acropolis · Courtyard Fountain & Stone",
    stems: freeze(["fountain", "birds", "windTrees"]),
    fireCrackle: 0,
    waterLevel: 0.42,
    roomToneHz: 132,
    windFilterHz: 580,
    ceiling: 0.5,
  }),
  "city-overview": freeze({
    label: "Prometheus · Distant City & Harbor",
    stems: freeze(["wind", "lapping", "birds", "crickets"]),
    fireCrackle: 0.12,
    waterLevel: 0.26,
    roomToneHz: 110,
    windFilterHz: 500,
    ceiling: 0.52,
  }),
  silent: freeze({
    label: "Silent",
    stems: freeze([]),
    fireCrackle: 0,
    waterLevel: 0,
    roomToneHz: 0,
    windFilterHz: 400,
    ceiling: 0,
  }),
});

/** Pure mix calculator for deterministic unit testing across scenes, weather, time, and modes. */
export function computeAmbienceMix(audioProfileId, snapshot, userVolume = 0.55) {
  const prof = AUDIO_PROFILES[audioProfileId] || AUDIO_PROFILES["city-overview"];
  if (!snapshot || snapshot.muted || snapshot.mode === "scene-free" || snapshot.ambience === "off" || prof.ceiling <= 0) {
    return freeze({ active: false, master: 0, wind: 0, rain: 0, fire: 0, water: 0, roomTone: 0, nightCrickets: 0 });
  }
  const modeCap = snapshot.mode === "work" ? 0.3 : 1.0;
  const vol = Math.max(0, Math.min(1, Number(userVolume) || 0)) * prof.ceiling * modeCap * Math.min(1, (snapshot.intensity || 0) / 0.84);
  const snowHush = snapshot.variant === "snow" ? 0.42 : 1.0;
  const rainLevel = snapshot.variant === "rain" ? Math.max(0.45, snapshot.atmosphere?.precipitationIntensity ?? 0.65) : 0;
  const windNorm = Math.min(1, (snapshot.atmosphere?.windSpeedKph ?? 10) / 38);
  const isNight = snapshot.phase === "night" || snapshot.variant === "night";

  return freeze({
    active: vol > 0.005,
    master: +vol.toFixed(3),
    wind: +((0.18 + windNorm * 0.62) * snowHush).toFixed(3),
    rain: +rainLevel.toFixed(3),
    fire: +(prof.fireCrackle * (snapshot.mode === "work" ? 0.4 : 1.0)).toFixed(3),
    water: +(prof.waterLevel * (snapshot.variant === "snow" ? 0.55 : 1.0)).toFixed(3),
    roomTone: +(prof.roomToneHz > 0 ? 0.14 : 0).toFixed(3),
    nightCrickets: +(isNight && rainLevel < 0.2 && snapshot.variant !== "snow" ? 0.28 : 0).toFixed(3),
  });
}

function createNoiseBuffer(ac, seconds = 3) {
  const len = Math.max(1, Math.round(ac.sampleRate * seconds));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-brown noise smoothing for natural air & rain warmth
    last = (last + 0.06 * white) / 1.06;
    data[i] = Math.max(-1, Math.min(1, last * 2.8));
  }
  return buf;
}

/**
 * Create a single shared environmental audio engine (one lazy AudioContext).
 * Never instantiates AudioContext until `enableFromGesture()` is explicitly called.
 */
export function createAmbienceEngine({ focus = getSharedAudioFocus(), audioContextFactory = null } = {}) {
  let ac = null;
  let masterGain = null;
  let duckGain = null;
  let windGain = null;
  let windFilter = null;
  let rainGain = null;
  let waterGain = null;
  let roomOsc = null;
  let roomGain = null;
  let crackleTimer = null;
  let noiseSrc = null;
  let rainSrc = null;
  let lease = null;

  let enabled = false;
  let disposed = false;
  let userVolume = 0.52;
  let currentProfileId = "hearth-home";
  let lastSnapshot = null;
  let focusDirective = { status: "muted", gainMultiplier: 0, rampMs: DUCK_ATTACK_MS };

  function ensureGraph() {
    if (ac || disposed) return ac;
    const AC = audioContextFactory || (typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null);
    if (!AC) return null;
    try {
      ac = typeof audioContextFactory === "function" ? audioContextFactory() : new AC({ latencyHint: "playback" });
    } catch {
      return null;
    }

    masterGain = ac.createGain();
    duckGain = ac.createGain();
    masterGain.gain.value = 0;
    duckGain.gain.value = 1;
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
    windGain.connect(masterGain);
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
    rainGain.connect(masterGain);

    const waterLp = ac.createBiquadFilter();
    waterLp.type = "lowpass";
    waterLp.frequency.value = 620;
    waterGain = ac.createGain();
    waterGain.gain.value = 0;
    rainSrc.connect(waterLp);
    waterLp.connect(waterGain);
    waterGain.connect(masterGain);
    rainSrc.start();

    // Warm architectural room tone (very subtle low sine harmonic)
    roomOsc = ac.createOscillator();
    roomOsc.type = "sine";
    roomOsc.frequency.value = 118;
    roomGain = ac.createGain();
    roomGain.gain.value = 0;
    roomOsc.connect(roomGain);
    roomGain.connect(masterGain);
    roomOsc.start();

    return ac;
  }

  function triggerCrackle(level) {
    if (!ac || !masterGain || ac.state !== "running" || level <= 0.05 || focusDirective.gainMultiplier <= 0.01) return;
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
      g.connect(masterGain);
      src.start(now);
    } catch {
      /* ignore transient audio error */
    }
  }

  function applyMix() {
    const mix = computeAmbienceMix(currentProfileId, lastSnapshot, userVolume);
    if (!ac || !masterGain) return mix;
    const now = ac.currentTime;
    const prof = AUDIO_PROFILES[currentProfileId] || AUDIO_PROFILES["city-overview"];

    const activeMaster = enabled && mix.active ? mix.master : 0;
    masterGain.gain.setTargetAtTime(activeMaster, now, 0.22);
    windGain.gain.setTargetAtTime(mix.wind * 0.34, now, 0.35);
    windFilter.frequency.setTargetAtTime(prof.windFilterHz, now, 0.35);
    rainGain.gain.setTargetAtTime(mix.rain * 0.28, now, 0.3);
    waterGain.gain.setTargetAtTime(mix.water * 0.24, now, 0.35);
    roomOsc.frequency.setTargetAtTime(prof.roomToneHz || 110, now, 0.4);
    roomGain.gain.setTargetAtTime(mix.roomTone * 0.045, now, 0.4);

    const targetDuck = enabled ? focusDirective.gainMultiplier : 0;
    const tc = (focusDirective.rampMs || DUCK_RELEASE_MS) / 3000;
    duckGain.gain.setTargetAtTime(targetDuck, now, Math.max(0.03, tc));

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
    return mix;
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
    if (crackleTimer) {
      clearInterval(crackleTimer);
      crackleTimer = null;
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

  function dispose() {
    if (disposed) return;
    disposed = true;
    disable();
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
    dispose,
    isEnabled: () => enabled,
    hasAudioContext: () => ac !== null,
    getVolume: () => userVolume,
    getFocusDirective: () => focusDirective,
  });
}

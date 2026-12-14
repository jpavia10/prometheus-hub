/* Synthesized transition sound (Grok, 14 Dec 2026). Original: generated live from oscillators and noise, no recordings,
   no samples, no licences to track. Only ever started from a transition the person triggered with sound turned on. */
/* One AudioContext per transition, closed when it ends (no context, oscillator or buffer outlives the transition). */
export const audioStats = { created: 0, closed: 0, get open() { return this.created - this.closed; } };
if (typeof window !== "undefined") window.__ptxAudio = audioStats;
function noise(c, secs) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * secs), c.sampleRate); const d = b.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } const n = c.createBufferSource(); n.buffer = b; return n; }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
const VOICES = {
  // Titan: a struck bronze disc (inharmonic partials) over a low stone breath.
  "titan.bronze"(c, out, T) { const t = c.currentTime + 0.02; [[220, 1], [220 * 2.76, 0.5], [220 * 5.4, 0.25], [220 * 8.93, 0.12]].forEach(([f, a], i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; env(g, t + 0.05 * i, 0.004, 0.18 * a, 2.6 - i * 0.4); o.connect(g).connect(out); o.start(t); o.stop(t + 3.2); }); const n = noise(c, T / 1000 + 0.5), lp = c.createBiquadFilter(), g = c.createGain(); lp.type = "lowpass"; lp.frequency.value = 180; env(g, t, T / 2000, 0.12, T / 2000); n.connect(lp).connect(g).connect(out); n.start(t); },
  // Athenaeum: a slow just-intonation choir-like pad, no attack transient.
  "athenaeum.pad"(c, out, T) { const t = c.currentTime + 0.02, d = T / 1000; [196, 245, 294, 392, 490].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = (i - 2) * 3; env(g, t, d * 0.45, 0.05, d * 0.6); o.connect(g).connect(out); o.start(t); o.stop(t + d * 1.1); }); },
  // Foundry: anvil ping, furnace rumble and ratchet ticks.
  "foundry.anvil"(c, out, T) { const t = c.currentTime + 0.02, d = T / 1000; [[1180, 0.3], [2950, 0.15], [4310, 0.08]].forEach(([f, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; env(g, t + d * 0.18, 0.002, a, 0.9); o.connect(g).connect(out); o.start(t); o.stop(t + d); }); const n = noise(c, d + 0.3), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = "lowpass"; bp.frequency.value = 120; env(g, t, d * 0.3, 0.16, d * 0.7); n.connect(bp).connect(g).connect(out); n.start(t); for (let k = 0; k < 6; k++) { const o = c.createOscillator(), gg = c.createGain(); o.type = "square"; o.frequency.value = 90; env(gg, t + d * (0.3 + k * 0.08), 0.001, 0.03, 0.04); o.connect(gg).connect(out); o.start(t); o.stop(t + d); } },
};
export function play(voice, durationMs, { gain = 0.7 } = {}) {
  const f = VOICES[voice]; if (!f) return { stop() {}, setGain() {} };
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return { stop() {}, setGain() {} };
  const c = new C(); audioStats.created++;
  if (c.state === "suspended") c.resume().catch(() => {});
  const out = c.createGain(); out.gain.value = gain; out.connect(c.destination);
  f(c, out, Math.max(600, durationMs));
  let closed = false;
  const close = () => { if (closed) return; closed = true; try { out.disconnect(); } catch {} c.close().catch(() => {}).finally(() => { audioStats.closed++; }); };
  const auto = setTimeout(close, Math.max(600, durationMs) + 3500); // voices are at most ~3.2 s past their start
  return {
    setGain(g) { try { out.gain.setTargetAtTime(gain * g, c.currentTime, 0.05); } catch {} },
    stop() { clearTimeout(auto); try { out.gain.setTargetAtTime(0, c.currentTime, 0.03); } catch {} setTimeout(close, 150); },
  };
}

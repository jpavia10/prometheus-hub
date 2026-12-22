/* Orpheus · the harp's voice (21 Dec 2026). A plucked string worked out from its partials: each is a decaying sine whose strength comes
   from where the finger plucks and whose life shortens the higher it is, doubled by a slower, slightly detuned twin (a string swings two
   ways at once), with a soft touch of the finger at the start. Each pitch is worked out once and kept. A hall recorded for the town
   (audio/ir/) gives it a room. window.ORPHEUS_HARP: string(midi, rate) is pure and tested; the rest needs a browser. */
(function (root, factory) { const a = factory(); if (typeof module === "object" && module.exports) module.exports = a; else root.ORPHEUS_HARP = a; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function string(midi, rate) {
    const f0 = 440 * Math.pow(2, (midi - 69) / 12), life = Math.max(0.42, 2.7 * Math.pow(196 / f0, 0.5)), secs = Math.min(6.5, Math.max(1.5, life * 3.4)), N = Math.floor(secs * rate), out = new Float32Array(N), pluck = 0.36, top = Math.min(rate * 0.42, 9500);
    for (let n = 1; n <= 30; n++) {
      const f = f0 * n * Math.sqrt(1 + 0.00006 * n * n); if (f > top) break;
      const amp = Math.abs(Math.sin(n * Math.PI * pluck)) / Math.pow(n, 1.12) / Math.sqrt(1 + Math.pow(f / 4200, 2)), tau = life / (1 + 0.42 * (n - 1) + 0.012 * (n - 1) * (n - 1));
      for (const [k, det, lf] of [[0.74, 1, 1], [0.26, 1 + 0.0009 / Math.sqrt(n), 1.7]]) {
        const w = 2 * Math.PI * f * det / rate, r = Math.exp(-1 / (tau * lf * rate)), c = 2 * r * Math.cos(w), d = r * r, end = Math.min(N, Math.floor(tau * lf * rate * 7.5)); let y1 = -amp * k * Math.sin(w) / r, y2 = -amp * k * Math.sin(2 * w) / d;   // starts at zero, rising
        for (let i = 0; i < end; i++) { const y = c * y1 - d * y2; y2 = y1; y1 = y; out[i] += y; }
      }
    }
    /* the finger: a few milliseconds of soft noise, the same every time */
    let s = midi * 2654435761 >>> 0, lp = 0, hp = 0; const nz = Math.floor(rate * 0.018), g = 0.05 / Math.sqrt(1 + f0 / 500); for (let i = 0; i < nz; i++) { s = (s * 1664525 + 1013904223) >>> 0; const x = s / 2147483648 - 1; lp += (x - lp) * 0.22; hp += (lp - hp) * 0.03; out[i] += (lp - hp) * g * Math.sin(Math.PI * i / nz); }
    const rise = Math.floor(rate * 0.0028), fall = Math.floor(rate * 0.12); for (let i = 0; i < rise; i++) out[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / rise); for (let i = 0; i < fall; i++) out[N - 1 - i] *= i / fall;
    let pk = 0; for (let i = 0; i < N; i++) { const a = Math.abs(out[i]); if (a > pk) pk = a; } const q = 0.62 / (pk || 1); for (let i = 0; i < N; i++) out[i] *= q;
    return out;
  }

  let ctx = null, bus = null, wet = null, ready = null; const made = new Map(), ringing = new Map(), live = new Set();
  const can = () => typeof window !== "undefined" && !!(window.AudioContext || window.webkitAudioContext);
  function start() {
    if (ctx || !can()) return ctx; ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    bus = ctx.createGain(); bus.gain.value = 0.9; const warm = ctx.createBiquadFilter(); warm.type = "peaking"; warm.frequency.value = 230; warm.Q.value = 0.7; warm.gain.value = 2.5; const air = ctx.createBiquadFilter(); air.type = "highshelf"; air.frequency.value = 5200; air.gain.value = -3;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.22; bus.connect(warm); warm.connect(air); air.connect(lim); lim.connect(ctx.destination);
    wet = ctx.createConvolver(); const send = ctx.createGain(); send.gain.value = 0.3; const cut = ctx.createBiquadFilter(); cut.type = "highpass"; cut.frequency.value = 160; air.connect(cut); cut.connect(wet); wet.connect(send); send.connect(lim);
    ready = (async () => { for (const file of ["hall.webm", "hall.m4a"]) try { const r = await fetch(new URL("../../audio/ir/" + file, document.baseURI)); if (!r.ok) continue; wet.buffer = await ctx.decodeAudioData(await r.arrayBuffer()); return; } catch (_) { /* the other kind, or no room at all */ } })();
    return ctx;
  }
  const buffer = (midi) => { let b = made.get(midi); if (!b) { const d = string(midi, ctx.sampleRate); b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); made.set(midi, b); } return b; };
  /* pluck(string number, midi, strength 0..1, when) : the same string plucked again stops its last note, as a finger does */
  function pluck(i, midi, v, when) {
    if (!start()) return; const t = Math.max(ctx.currentTime, when || 0), old = ringing.get(i); if (old) { try { old.g.gain.setTargetAtTime(0, t, 0.018); old.s.stop(t + 0.15); } catch (_) { /* already over */ } }
    const s = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = buffer(midi); lp.type = "lowpass"; lp.frequency.value = 900 + 9000 * v * v + 1.5 * 440 * Math.pow(2, (midi - 69) / 12); g.gain.value = 0.12 + 0.55 * v;
    s.connect(lp); lp.connect(g); if (p) { p.pan.value = (i - 14.5) / 14.5 * 0.42; g.connect(p); p.connect(bus); } else g.connect(bus);
    s.start(t); const o = { s, g, at: t }; ringing.set(i, o); live.add(o); s.onended = () => { live.delete(o); if (ringing.get(i) === o) ringing.delete(i); g.disconnect(); };
    if (live.size > 40) { const first = live.values().next().value; try { first.s.stop(); } catch (_) { /* over */ } }
  }
  function hush(secs) { if (!ctx) return; const t = ctx.currentTime; for (const o of live) { if (o.at > t + 0.02) { try { o.s.stop(t); } catch (_) { /* not begun */ } } else o.g.gain.setTargetAtTime(0, t, (secs || 0.35) / 3); } }
  function level(v, secs) { if (ctx) { const g = bus.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(Math.max(0.0001, v), t + (secs || 0.05)); } }
  async function wake() { if (!start()) return false; if (ctx.state !== "running") { try { await ctx.resume(); } catch (_) { return false; } } return ctx.state === "running"; }
  /* warm(list of midi): works strings out ahead of time, a few at a time, so the first bars never wait */
  function warm(list) { const l = [...new Set(list)].filter((m) => !made.has(m)); let k = 0; const step = () => { const t0 = performance.now(); while (k < l.length && performance.now() - t0 < 12) buffer(l[k++]); if (k < l.length) setTimeout(step, 24); }; if (start()) step(); }
  return { string, start, pluck, hush, level, wake, warm, can, get ctx() { return ctx; }, get ready() { return ready; } };
});

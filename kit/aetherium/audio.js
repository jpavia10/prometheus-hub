/* Aetherium sound (Claude, 12 Dec 2026). Everything is synthesized on the device: no audio files, no network.
   Starts only from a tap (browsers require it) and stays off until asked. Layers follow the composition: wind, rain,
   a slow chord pad, shimmering bells, thunder after lightning, firework pops and crackle, a low boom. A person may also play
   their own music file; it is decoded locally and never leaves the device. The analyser feeds the picture (audio-reactive). */

const MOODS = {
  night: { root: 57, chord: [0, 7, 12, 15, 19], bright: 900 }, hearth: { root: 50, chord: [0, 7, 12, 16], bright: 700 },
  warm: { root: 53, chord: [0, 4, 7, 11, 14], bright: 800 }, cosmic: { root: 52, chord: [0, 7, 14, 19, 23], bright: 1400 },
  storm: { root: 45, chord: [0, 7, 10, 15], bright: 500 }, aurora: { root: 54, chord: [0, 7, 11, 14, 18], bright: 1600 },
  portal: { root: 48, chord: [0, 6, 13, 18], bright: 1100 }, rain: { root: 50, chord: [0, 7, 10, 14], bright: 650 },
  dream: { root: 55, chord: [0, 4, 9, 14, 16], bright: 1800 }, dawn: { root: 60, chord: [0, 4, 7, 14], bright: 1300 },
  festival: { root: 57, chord: [0, 4, 7, 12, 16], bright: 1500 },
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function createSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  const analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = .8;
  master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
  const verb = ctx.createConvolver(); {
    const len = ctx.sampleRate * 3.2, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = b;
  }
  const verbGain = ctx.createGain(); verbGain.gain.value = .5; verb.connect(verbGain); verbGain.connect(master);
  const noiseBuf = (() => { const len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = w * .5 + last * 3; } return b; })();
  const loopNoise = () => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(); return s; };

  // wind
  const wind = loopNoise(), windF = ctx.createBiquadFilter(), windG = ctx.createGain();
  windF.type = "bandpass"; windF.frequency.value = 500; windF.Q.value = .9; windG.gain.value = 0;
  wind.connect(windF); windF.connect(windG); windG.connect(master);
  // rain
  const rain = loopNoise(), rainHi = ctx.createBiquadFilter(), rainLo = ctx.createBiquadFilter(), rainG = ctx.createGain();
  rainHi.type = "highpass"; rainHi.frequency.value = 900; rainLo.type = "lowpass"; rainLo.frequency.value = 7000; rainG.gain.value = 0;
  rain.connect(rainHi); rainHi.connect(rainLo); rainLo.connect(rainG); rainG.connect(master);
  // pad
  const padF = ctx.createBiquadFilter(), padG = ctx.createGain(); padF.type = "lowpass"; padF.frequency.value = 900; padF.Q.value = .7; padG.gain.value = 0;
  padF.connect(padG); padG.connect(master); padG.connect(verb);
  let voices = [];
  function chord(mood) {
    const m = MOODS[mood] || MOODS.night, now = ctx.currentTime;
    voices.forEach((v) => { v.g.gain.setTargetAtTime(0, now, 1.5); v.o.forEach((o) => o.stop(now + 6)); });
    voices = m.chord.map((iv, i) => {
      const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.05 / Math.sqrt(m.chord.length), now, 2);
      const o = [-7, 0, 6].map((det) => { const x = ctx.createOscillator(); x.type = i === 0 ? "triangle" : "sawtooth"; x.frequency.value = hz(m.root + iv - (i === 0 ? 12 : 0)); x.detune.value = det; x.connect(g); x.start(); return x; });
      g.connect(padF); return { g, o };
    });
    padF.frequency.setTargetAtTime(m.bright, now, 3);
  }
  // events
  function burst({ dur = .3, freq = 800, q = 1, gain = .4, delay = 0, type = "bandpass", wet = .4 }) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(), g = ctx.createGain(), t0 = ctx.currentTime + delay;
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + .005); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb);
    s.start(t0, Math.random() * 3, dur + .1);
  }
  function bell(mood) {
    const m = MOODS[mood] || MOODS.night, iv = m.chord[Math.floor(Math.random() * m.chord.length)] + 24, t0 = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = hz(m.root + iv);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.035, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + 3);
    o.connect(g); g.connect(verb); g.connect(master); o.start(t0); o.stop(t0 + 3.2);
  }
  function thunder() { const d = .3 + Math.random() * 1.6; burst({ dur: 4, freq: 140, q: .5, gain: .9, delay: d, type: "lowpass", wet: .7 }); burst({ dur: .5, freq: 2200, q: .6, gain: .25, delay: d - .05, wet: .3 }); }
  function pop() { const d = .2 + Math.random() * .6; burst({ dur: .5, freq: 300, q: .7, gain: .7, delay: d, type: "lowpass", wet: .8 });
    for (let i = 0; i < 18; i++) burst({ dur: .04, freq: 3000 + Math.random() * 3000, q: 4, gain: .12, delay: d + .25 + Math.random() * 1.2, wet: .2 }); }
  function boom() { const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(28, t0 + 1.6);
    g.gain.setValueAtTime(.9, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + 2.4); o.connect(g); g.connect(master); g.connect(verb); o.start(t0); o.stop(t0 + 2.5);
    burst({ dur: 2.5, freq: 400, q: .4, gain: .6, type: "lowpass", wet: .8 }); }

  // the person's own music, decoded locally
  let track = null;
  async function playFile(file) {
    const buf = await ctx.decodeAudioData(await file.arrayBuffer());
    if (track) try { track.stop(); } catch {}
    track = ctx.createBufferSource(); track.buffer = buf; track.loop = true; const g = ctx.createGain(); g.gain.value = .8; track.connect(g); g.connect(master); track.start();
  }

  let mood = null, bellClock = 0, on = false, volume = .7;
  const fft = new Uint8Array(analyser.frequencyBinCount);
  return {
    async start() { await ctx.resume(); on = true; master.gain.setTargetAtTime(volume, ctx.currentTime, .8); },
    stop() { on = false; master.gain.setTargetAtTime(0, ctx.currentTime, .3); },
    get on() { return on; },
    volume(v) { volume = v; if (on) master.gain.setTargetAtTime(v, ctx.currentTime, .2); },
    /** Follow the composition: called every frame with its layers and mood, and events from the picture. */
    update(c, dt, ev = {}) {
      if (!on) return [0, 0, 0, 0];
      const L = c.layers, now = ctx.currentTime;
      if (c.sound !== mood) { mood = c.sound; chord(mood); }
      windG.gain.setTargetAtTime(.25 * Math.min(1.2, L.fog * .6 + L.clouds * .4 + L.snow * .5 + c.motion.wind * .5), now, .8);
      windF.frequency.setTargetAtTime(350 + 500 * (.5 + .5 * Math.sin(now * .23)) * (1 + c.motion.wind), now, .5);
      rainG.gain.setTargetAtTime(.22 * L.rain, now, .6);
      padG.gain.setTargetAtTime(Math.min(1, .55 + L.nebula * .4 + L.aurora * .3 + L.fractal * .4 + L.portal * .3), now, 1.2);
      bellClock += dt * (L.stars * .3 + L.aurora * .5 + L.meteors * .3 + L.fractal * .4);
      if (bellClock > 1) { bellClock = -Math.random(); bell(mood); }
      if (ev.flash) thunder(); if (ev.burst) pop(); if (ev.boom) boom();
      analyser.getByteFrequencyData(fft);
      const band = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += fft[i]; return s / (b - a) / 255; };
      return [band(0, 128), band(1, 6), band(6, 40), band(40, 128)];
    },
    playFile,
    close() { try { ctx.close(); } catch {} },
  };
}

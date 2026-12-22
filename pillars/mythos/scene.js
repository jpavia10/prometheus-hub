/* Mythos's scene (22 Dec 2026): the desk at the arched window. Everything on it answers a finger. The rocks outside really float: push one
   and it drifts back, its crystals chiming. The six candles lean from a finger and pinch out at a tap; the room darkens with them. The
   guitar's strings can be plucked or strummed. Two pictures stand on the desk, one for each game: touch the map or a picture and they
   rise to you; touch a risen one to go in. desk.webp holds the painting's own rocks cut free, the sky behind them, and the candles with
   their flames out, all from the same painting. */
(function () {
  "use strict";
  const PK = window.PK; if (!PK || !PK.leaf) return;
  const U = (x, y) => [x / 1080, y / 1935], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const n1 = (t, k) => Math.sin(t * 1.7 + k) * 0.5 + Math.sin(t * 3.1 + k * 2.3) * 0.3 + Math.sin(t * 7.3 + k * 1.1) * 0.2;
  /* where each piece is in desk.webp (x, y, w, h) and in the painting (X, Y) */
  const AT = { plate_l: [0, 0, 172, 363, 333, 376], rock_l: [174, 0, 172, 363, 333, 376], plate_c: [348, 0, 143, 267, 529, 500], rock_c: [493, 0, 143, 267, 529, 500], plate_r: [0, 365, 117, 185, 875, 307], rock_r: [119, 365, 117, 185, 875, 307], out_5: [238, 365, 52, 73, 951, 676], out_0: [292, 365, 52, 72, 374, 701], out_4: [346, 365, 52, 70, 917, 745], out_1: [400, 365, 52, 68, 408, 735], out_2: [454, 365, 52, 68, 442, 689], out_3: [508, 365, 52, 68, 898, 717] };
  const q = (a) => a.map(([x, y]) => [x / 2.1 + 340, y / 2.1 + 260]);
  const ROCKS = [
    { k: "l", c: [419, 540], r: [58, 140], n: 57, pane: q([[34, 337], [100, 268], [180, 206], [260, 158], [317, 131], [318, 1076], [38, 1076]]), gem: [[392, 452], [408, 470], [444, 452], [462, 455], [414, 480], [440, 590], [446, 578], [436, 598]] },
    { k: "c", c: [599, 640], r: [44, 105], n: 62, pane: q([[432, 86], [560, 54], [700, 42], [850, 49], [998, 74], [998, 1080], [434, 1080]]), gem: [[581, 536], [598, 540], [617, 552], [588, 548], [630, 600], [572, 628], [566, 622]] },
    { k: "r", c: [931, 395], r: [30, 68], n: 69, pane: q([[1113, 112], [1180, 149], [1250, 190], [1330, 240], [1398, 279], [1431, 307], [1424, 1086], [1113, 1082]]), gem: [[912, 345], [916, 362], [914, 374], [926, 340]] },
  ].map((o, i) => ({ ...o, i, x: 0, y: 0, vx: 0, vy: 0, lit: 0 }));
  const SPARK = [[800, 690], [780, 684], [812, 680], [888, 660], [902, 650], [930, 644], [952, 640], [900, 690], [930, 690], [960, 684], [975, 678], [990, 505], [1008, 496], [972, 520], [1012, 670]];
  /* wick, and how tall the painted flame stood */
  const CANDLES = [[400, 757, 31], [434.7, 787, 27], [468, 741, 27], [924, 769, 27], [943, 799.5, 28], [977, 733, 32]].map(([x, y, h], i) => ({ i, x, y, h, on: true, lit: 1, lean: 0, v: 0, smoke: [] }));
  const NUT = [[90, 762], [108.8, 761]], SADDLE = [[138.5, 1094.6], [170, 1087.5]], OPEN = [40, 45, 50, 55, 59, 64];
  const CHORDS = [["Em9", [0, 2, 0, 0, 3, 2]], ["Cmaj7", [-1, 3, 2, 0, 0, 0]], ["Am(add9)", [-1, 0, 2, 4, 1, 0]], ["Fmaj7#11", [1, 3, 3, 2, 0, 0]], ["Dsus2", [-1, -1, 0, 2, 3, 0]]];
  const STR = Array.from({ length: 6 }, (_, i) => ({ i, amp: 0, ph: 0, s: 0.8 }));
  const DOORS = [{ id: "highwater", name: "Highwater", q: [[506, 723], [661, 719], [665, 809], [503, 813]], src: "highwater/door.webp" }, { id: "fort", name: "The Fort", q: [[681, 719], [837, 723], [841, 813], [678, 809]], src: "fort/door.webp" }].map((d) => ({ ...d, up: 0, go: 0, hot: 0, pic: null, eve: null }));
  const MAP = [[514, 813], [853, 816], [876, 930], [438, 912]];

  let sheet = null, raised = false, chord = 0, said = "", saidAt = -9, last = null, hold = null, moved = false, leaving = false, night = 0;
  const im = new Image(); im.onload = () => { sheet = im; }; im.src = "desk.webp";
  for (const d of DOORS) { const i = new Image(); i.onload = () => { card(d, i); }; i.src = d.src; }
  /* the game's picture as a card: once in the room's evening light, once in its own */
  function card(d, i) {
    const make = (eve) => { const c = document.createElement("canvas"), w = 520, h = 300; c.width = w; c.height = h; const g = c.getContext("2d"); g.fillStyle = "#efe2c6"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high"; const s = Math.max((w - 26) / i.width, (h - 26) / i.height), sw = (w - 26) / s, sh = (h - 26) / s; g.drawImage(i, (i.width - sw) / 2, (i.height - sh) / 2, sw, sh, 13, 13, w - 26, h - 26); g.strokeStyle = "rgba(60,40,20,.5)"; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24);
      if (eve) { g.globalCompositeOperation = "multiply"; const v = g.createLinearGradient(d.id === "fort" ? w : 0, h, d.id === "fort" ? 0 : w, 0); v.addColorStop(0, "#f0c79c"); v.addColorStop(0.45, "#b3a0b8"); v.addColorStop(1, "#7f7cb0"); g.fillStyle = v; g.fillRect(0, 0, w, h); } return c; };
    d.pic = make(false); d.eve = make(true);
  }

  /* ---------- sound: a plucked string and a small glass chime, made here ---------- */
  let ac = null, out = null; const made = new Map();
  function ear() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return ac; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A({ latencyHint: "interactive" }); out = ac.createGain(); out.gain.value = 0.7; const body = ac.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 196; body.Q.value = 0.8; body.gain.value = 4; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12;
    const n = Math.round(ac.sampleRate * 1.6), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.4 * k); d[i] = lp * Math.pow(1 - k, 2.8); } } const room = ac.createConvolver(); room.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.22;
    out.connect(body); body.connect(lim); body.connect(room); room.connect(wet); wet.connect(lim); lim.connect(ac.destination); return ac;
  }
  function string(midi) {      // a burst of noise going round a loop one wave long, losing its brightness each time: a steel string
    let b = made.get(midi); if (b) return b; const sr = ac.sampleRate, f = 440 * Math.pow(2, (midi - 69) / 12), N = sr / f - 0.38, L = Math.floor(N) + 1, fr = L - N, len = Math.round(sr * 3.2); b = ac.createBuffer(1, len, sr); const d = b.getChannelData(0), z = new Float32Array(L + 2); let lp = 0; for (let i = 0; i < L; i++) { const r = Math.random() * 2 - 1; lp += (r - lp) * 0.55; z[i] = lp; } const pick = Math.round(L * 0.18), w = z.slice(); for (let i = 0; i < L; i++) z[i] = w[i] - 0.8 * w[(i + L - pick) % L];
    let p = 0, prev = 0; const loss = 0.9965 - Math.max(0, midi - 52) * 0.00006; for (let i = 0; i < len; i++) { const a = z[p], c = z[(p + 1) % L], v = a * (1 - fr) + c * fr;      // the wave's exact length, so the string is in tune
      const y = loss * (v * 0.62 + prev * 0.38); prev = v; d[i] = a; z[p] = y; p = (p + 1) % L; } let mx = 0; for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] *= Math.min(1, i / 40) * Math.min(1, (len - i) / 4000) * 0.8 / mx; made.set(midi, b); return b;
  }
  function pluck(i, v, when) {
    const s = STR[i], fr = CHORDS[chord][1][i]; if (fr < 0) return; s.amp = 2.2 + v * 2.6; s.ph = Math.PI / 2; if (!ear()) return; const t = ac.currentTime + 0.003 + (when || 0), o = ac.createBufferSource(), g = ac.createGain(), lp = ac.createBiquadFilter(); if (s.g) try { s.g.gain.setTargetAtTime(0, t, 0.02); } catch (_) { /* already over */ } o.buffer = string(OPEN[i] + fr); lp.type = "lowpass"; lp.frequency.value = 1400 + 5200 * v; g.gain.value = 0.16 + 0.34 * v; o.connect(lp); lp.connect(g); g.connect(out); o.start(t); s.g = g;
  }
  function chime(midi, v, when) { if (!ear()) return; const t = ac.currentTime + 0.003 + (when || 0), f = 440 * Math.pow(2, (midi + 24 - 69) / 12); for (const [r, a, d] of [[1, 0.13, 1.9], [2.76, 0.05, 0.9], [5.4, 0.02, 0.4]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0002, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05); } }
  function strum(S, down) { for (let i = 0; i < 6; i++) { const k = down === false ? 5 - i : i; pluck(k, 0.62 - i * 0.03, i * 0.026); } said = CHORDS[chord][0]; saidAt = S.t; }

  /* ---------- what is under a finger ---------- */
  const scr = (S, x, y) => S.at(...U(x, y));
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < ((Q[j][0] - Q[i][0]) * (y - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
  const rockAt = (x, y, S) => { const w = S.per(1 / 1080); for (const r of ROCKS) { const c = scr(S, ...r.c), dx = (x - c[0]) / w - r.x, dy = (y - c[1]) / w - r.y; if ((dx / Math.max(r.r[0], 22 / w)) ** 2 + (dy / r.r[1]) ** 2 < 1.05) return r; } return null; };
  const flameAt = (x, y, S) => { const w = S.per(1 / 1080); let b = null, bd = Math.max(20, 34 * w); for (const c of CANDLES) { const p = scr(S, c.x, c.y - c.h * 0.6), d = Math.hypot(p[0] - x, (p[1] - y) * 0.7); if (d < bd) { bd = d; b = c; } } return b; };
  function doorAt(x, y, S) { for (const d of DOORS) if (d.now && inside(x, y, d.now)) return d; return null; }
  const mapAt = (x, y, S) => inside(x, y, MAP.map((p) => scr(S, ...p)));
  /* the guitar: neck or body, and which string a finger is over (the lanes are wider than the strings, so a thumb can find them) */
  function guitarAt(x, y, S) { const w = S.per(1 / 1080), a = scr(S, 99, 762), b = scr(S, 154, 1091), v = (y - a[1]) / (b[1] - a[1]); if (v < -0.2 || v > 1.42) return null; const mid = a[0] + (b[0] - a[0]) * clamp(v, 0, 1.2), half = v < 0.66 ? Math.max(26, 26 * w) : Math.max(36, 92 * w); if (Math.abs(x - mid) > half) return null; const lane = Math.max(8, (v < 0.66 ? 4.4 : 13) * w); return { neck: v < 0.66, v, i: clamp(Math.round((x - mid) / lane + 2.5), 0, 5) }; }

  function raise(on) { if (raised === on) return; raised = on; if (on) { chime(62, 0.5); chime(69, 0.4, 0.07); } }
  function enter(d) { if (leaving) return; leaving = true; d.go = 0.001; const a = document.querySelector(`a[href="${d.id}/"]`); setTimeout(() => { if (a) a.click(); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 330); }
  addEventListener("pageshow", (e) => { if (e.persisted) { leaving = false; raised = false; for (const d of DOORS) { d.go = 0; d.up = 0; } } });

  function flame(g, w, b, col) { g.beginPath(); g.moveTo(-w * 0.42, 0); g.bezierCurveTo(-w * 1.15, -0.2, -w * 0.72 + b * 0.35, -0.52, b, -1); g.bezierCurveTo(w * 0.72 + b * 0.35, -0.52, w * 1.15, -0.2, w * 0.42, 0); g.quadraticCurveTo(0, 0.06, -w * 0.42, 0); g.closePath(); g.fillStyle = col; g.fill(); }
  const piece = (g, S, k, dx, dy) => { const [x, y, w, h, X, Y] = AT[k], a = scr(S, X, Y), b = scr(S, X + w, Y + h), s = S.per(1 / 1080); g.drawImage(sheet, x, y, w, h, a[0] + (dx || 0) * s, a[1] + (dy || 0) * s, b[0] - a[0], b[1] - a[1]); };

  window.MYTHOS_SCENE = {
    label: "A desk at an arched window. Two pictures stand on it, one for each game: tap the map or a picture and they rise, tap again to go in. Push the floating rocks, tap a candle to pinch it out or light it, strum the guitar.",
    rocks: ROCKS, candles: CANDLES, strings: STR, doors: DOORS, get raised() { return raised; }, raise, get chord() { return CHORDS[chord][0]; },
    init(S) { S.canvas.style.touchAction = "pan-y"; },
    grab(x, y, S) { moved = false; if (raised) return !!doorAt(x, y, S); const r = !doorAt(x, y, S) && !flameAt(x, y, S) && rockAt(x, y, S); if (r) { hold = { r, x, y, ox: r.x, oy: r.y }; r.lit = 1; chime(r.n, 0.5); return true; } return false; },
    drag(x, y, dx, dy, S) {
      const w = S.per(1 / 1080); if (hold) { const mx = (x - hold.x) / w + hold.ox, my = (y - hold.y) / w + hold.oy, d = Math.hypot(mx, my), k = d > 1 ? 70 * (1 - Math.exp(-d / 70)) / d : 1; hold.r.vx = (mx * k - hold.r.x) * 8; hold.r.vy = (my * k - hold.r.y) * 8; hold.r.x = mx * k; hold.r.y = my * k; if (Math.hypot(x - hold.x, y - hold.y) > 6) moved = true; return; }
      const f = guitarAt(x, y, S); if (f && !raised) { if (f.neck) { const c = clamp(Math.floor(clamp(f.v, 0, 0.65) / 0.13), 0, 4); if (c !== chord) chord = c; } if (last && last.i !== f.i && last.g) { const step = f.i > last.i ? 1 : -1; for (let i = last.i + step; ; i += step) { pluck(i, clamp(0.35 + Math.abs(dx) / 26, 0.35, 0.9)); if (i === f.i) break; } moved = true; said = CHORDS[chord][0]; saidAt = S.t; } last = { g: 1, i: f.i }; } else last = null;
      for (const c of CANDLES) { const p = scr(S, c.x, c.y - c.h * 0.6), d = Math.hypot(p[0] - x, p[1] - y), R = Math.max(46, 80 * w); if (d < R) c.v += (dx * 0.5 + Math.sign(p[0] - x) * 0.5) * (1 - d / R); }
    },
    release() { if (hold) hold.r.lit = Math.max(hold.r.lit, 0.8); hold = null; last = null; },
    hover(x, y, S) { S.canvas.style.cursor = doorAt(x, y, S) || flameAt(x, y, S) || rockAt(x, y, S) || guitarAt(x, y, S) || mapAt(x, y, S) ? "pointer" : ""; for (const d of DOORS) d.want = doorAt(x, y, S) === d ? 1 : 0; for (const c of CANDLES) { const p = scr(S, c.x, c.y - c.h * 0.6), d = Math.hypot(p[0] - x, p[1] - y); if (d < 60) c.v += Math.sign(p[0] - x) * 0.05; } },
    tap(x, y, S) {
      const d = doorAt(x, y, S); if (raised) { if (d) enter(d); else raise(false); return; } if (d || mapAt(x, y, S)) { const f = !d && flameAt(x, y, S); if (!f) { raise(true); return; } }
      const c = flameAt(x, y, S); if (c) { c.on = !c.on; if (!c.on) for (let i = 0; i < 11; i++) c.smoke.push({ t: -i * 0.12, k: i }); return; }
      const r = rockAt(x, y, S); if (r && !moved) { r.vy += 90; r.vx += (Math.random() - 0.5) * 40; chime(r.n + 4, 0.6, 0.05); chime(r.n + 7, 0.5, 0.16); return; }
      const f = guitarAt(x, y, S); if (f && !moved) { if (f.neck) chord = clamp(Math.floor(clamp(f.v, 0, 0.65) / 0.13), 0, 4); strum(S); if (!f.neck) setTimeout(() => { chord = (chord + 1) % CHORDS.length; }, 420); }
    },
    draw(g, S) {
      const t = S.t, dt = S.still ? 0.016 : S.dt || 0.016, w = S.per(1 / 1080); if (!sheet) return; if (raised && scrollY > innerHeight * 0.3) raise(false);
      /* ---- the rocks outside: each over the sky that was behind it, kept inside its own pane ---- */
      for (const r of ROCKS) {
        const hx = Math.sin(t * 0.21 + r.i * 2.1) * 2.6, hy = 3 + Math.sin(t * 0.37 + r.i * 1.7) * 6; if (!hold || hold.r !== r) { r.vx += ((hx - r.x) * 3.2 - r.vx * 1.5) * dt; r.vy += ((hy - r.y) * 3.2 - r.vy * 1.5) * dt; r.x += r.vx * dt; r.y += r.vy * dt; } if (S.still && !hold) { r.x = 0; r.y = 0; } r.lit = Math.max(0, r.lit - dt * 0.5);
        g.save(); g.beginPath(); r.pane.forEach((p, i) => { const s = scr(S, ...p); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.closePath(); g.clip(); piece(g, S, "plate_" + r.k); piece(g, S, "rock_" + r.k, r.x, r.y);
        g.globalCompositeOperation = "screen"; r.gem.forEach(([x, y], i) => { const a = clamp(Math.sin(t * (0.9 + (i % 3) * 0.35) + i * 2.4 + r.i) * 1.6 - 0.75, 0, 1) * 0.6 + r.lit * (0.5 + 0.5 * Math.sin(t * 9 + i * 2)); if (a > 0.03) { const s = scr(S, x, y); PK.ink.halo(g, s[0] + r.x * w, s[1] + r.y * w, (7 + 9 * r.lit) * w + 2.5, [206, 170, 255], a); } }); g.restore();
      }
      g.save(); g.globalCompositeOperation = "screen"; SPARK.forEach(([x, y], i) => { const a = clamp(Math.sin(t * (0.7 + (i % 4) * 0.23) + i * 1.9) * 1.7 - 0.95, 0, 1); if (a > 0.03) { const s = scr(S, x, y); PK.ink.halo(g, s[0], s[1], 7 * w + 2.5, [214, 182, 255], a * 0.75); } }); g.restore();

      for (let i = 0; i < 6; i++) piece(g, S, "out_" + i);      // the candles as they are with no flame; the living flames go on top, below
      /* ---- the light: as each candle goes out its side of the desk goes blue and dark ---- */
      const L = CANDLES.slice(0, 3).reduce((a, c) => a + c.lit, 0) / 3, R = CANDLES.slice(3).reduce((a, c) => a + c.lit, 0) / 3; night += ((1 - (L + R) / 2) - night) * Math.min(1, dt * 4); if (S.still) night = 1 - (L + R) / 2;
      for (const [x, y, rx, ry, v] of [[430, 790, 250, 170, L], [950, 796, 230, 170, R], [664, 868, 330, 120, (L + R) / 2]]) if (v < 0.99) { const c = scr(S, x, y); g.save(); g.translate(c[0], c[1]); g.scale(rx * w, ry * w); const k = 1 - v, gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(17,14,40,${0.6 * k})`); gr.addColorStop(0.5, `rgba(17,14,40,${0.44 * k})`); gr.addColorStop(0.8, `rgba(17,14,40,${0.16 * k})`); gr.addColorStop(1, "rgba(17,14,40,0)"); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); }      // a dark glaze, the same over the painting below and the pieces drawn here

      /* ---- the two pictures, standing at the back of the desk ---- */
      drawDoors(g, S, w, dt, false);

      /* ---- the candles ---- */
      for (const c of CANDLES) {
        c.lit += ((c.on ? 1 : 0) - c.lit) * Math.min(1, dt * (c.on ? 4 : 11)); c.v += (n1(t * 0.7, c.i * 3) * 0.05 - c.lean) * 40 * dt - c.v * 5 * dt; c.lean = clamp(c.lean + c.v * dt, -0.9, 0.9); if (S.still) { c.lit = c.on ? 1 : 0; c.lean = 0; }
        const p = scr(S, c.x, c.y), tall = (1 + n1(t, c.i * 5 + 1) * 0.07) * (0.15 + 0.85 * c.lit), fh = c.h * 1.12 * w * tall, fw = 7.6 * w, b = c.lean * 0.6, cx = p[0] + b * fh * 0.45, cy = p[1] - fh * 0.5;
        if (c.lit > 0.03) {
          const fl = 1 + n1(t * 1.4, c.i * 7) * 0.07; g.save(); g.globalCompositeOperation = "screen"; PK.ink.halo(g, cx, cy, 92 * w * fl, [255, 164, 84], 0.3 * c.lit); PK.ink.halo(g, cx, cy, 34 * w * fl, [255, 206, 128], 0.62 * c.lit); PK.ink.halo(g, p[0], p[1] + 9 * w, 20 * w, [255, 196, 110], 0.32 * c.lit); g.restore();
          g.save(); g.translate(p[0], p[1] - 1.5 * w); g.globalAlpha *= c.lit; const sw = fw / fh, lay = (k, wk, c0, c1, c2) => { g.save(); g.scale(fh * k, fh * k); const gr = g.createLinearGradient(0, 0, b * k, -1); gr.addColorStop(0, c0); gr.addColorStop(0.45, c1); gr.addColorStop(1, c2); flame(g, sw * wk, b + n1(t * 2.1, k * 5 + c.i) * 0.03, gr); g.restore(); };
          lay(1.12, 1.25, "rgba(255,130,40,.28)", "rgba(255,150,60,.42)", "rgba(255,130,40,0)"); lay(1, 1, "rgba(255,180,90,.8)", "rgba(255,216,130,.97)", "rgba(255,160,60,.25)"); lay(0.82, 0.68, "rgba(255,226,160,.9)", "rgba(255,250,226,1)", "rgba(255,226,150,.6)"); g.fillStyle = "rgba(90,50,30,.8)"; g.fillRect(-0.7 * w, -5 * w, 1.4 * w, 5 * w); g.restore();
        } else { g.save(); g.fillStyle = "#2a1c18"; g.fillRect(p[0] - 0.8 * w, p[1] - 6 * w, 1.6 * w, 6 * w); if (c.smoke.length) { g.fillStyle = `rgba(255,120,60,${clamp(1 - c.smoke[0].t * 0.6, 0, 0.9)})`; g.beginPath(); g.arc(p[0], p[1] - 6.5 * w, 1.6 * w, 0, 7); g.fill(); } g.restore(); }
        if (c.smoke.length) { for (const s of c.smoke) s.t += dt; c.smoke = c.smoke.filter((s) => s.t < 2.8); g.save(); for (const s of c.smoke) if (s.t > 0) { const k = s.t / 2.8; PK.ink.halo(g, p[0] + Math.sin(s.t * 2.4 + s.k * 0.35) * (2 + 12 * k) * (w / 0.43) * 0.8 + c.lean * 20 * k, p[1] - 5 - k * 116 * w / 0.43 * 0.8, 3 + k * 12, [200, 196, 216], 0.19 * (1 - k)); } g.restore(); }
      }

      /* ---- the strings ---- */
      const near = clamp(1 - (t - saidAt) / 2.2, 0, 1); let any = false; for (const s of STR) { s.ph += dt * (46 + s.i * 7); s.amp *= Math.exp(-dt * 2.4); if (S.still) s.amp = 0; if (s.amp > 0.08) any = true; }
      if (any) { g.save(); g.globalCompositeOperation = "screen"; g.lineCap = "round"; for (const s of STR) { if (s.amp < 0.08) continue; const k = s.i / 5, a = scr(S, mix(NUT[0][0], NUT[1][0], k), mix(NUT[0][1], NUT[1][1], k)), b = scr(S, mix(SADDLE[0][0], SADDLE[1][0], k), mix(SADDLE[0][1], SADDLE[1][1], k)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, A = s.amp * Math.max(0.62, w) * 0.42; for (const [m, al, lw] of [[Math.sin(s.ph), 0.9, 1], [1, 0.3, 0.7], [-1, 0.3, 0.7]]) { g.strokeStyle = `rgba(255,232,196,${clamp(al * s.amp / 2.4, 0, al)})`; g.lineWidth = Math.max(0.55, lw * w * 1.1); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[0] + dx * 0.62 + nx * A * m * 2, a[1] + dy * 0.62 + ny * A * m * 2, b[0], b[1]); g.stroke(); } } g.restore(); }
      if (near > 0.02 && !raised) { const p = scr(S, 196, 900); g.save(); g.globalAlpha *= ease(near); g.font = `italic 400 ${Math.max(17, 22 * w)}px Georgia, "Noto Serif", serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.shadowColor = "rgba(8,6,20,.95)"; g.shadowBlur = 10; g.fillStyle = "#fbe9c8"; g.fillText(said, Math.max(12, p[0]), p[1]); g.restore(); }

      drawDoors(g, S, w, dt, true);
    },
  };

  function drawDoors(g, S, w, dt, front) {
    let most = 0; DOORS.forEach((d, i) => {
      if (!front) { const to = raised ? 1 : 0; d.v = ((d.v || 0) + (to - d.up) * 90 * dt) * Math.exp(-dt * 13); d.up = S.still ? to : clamp(d.up + d.v * dt * (1 - i * 0.12), -0.04, 1.06); if (Math.abs(to - d.up) < 0.002 && Math.abs(d.v) < 0.01) d.up = to; d.hot += ((d.want || 0) - d.hot) * Math.min(1, dt * 9); if (d.go) d.go = Math.min(1, d.go + dt * 3.2); }
      most = Math.max(most, d.up);
    });
    if (front !== most > 0.02) return; if (!DOORS[0].pic && !DOORS[1].pic) return;
    if (front) { g.save(); g.fillStyle = `rgba(8,7,22,${0.5 * clamp(most, 0, 1) * S.fade})`; g.fillRect(0, 0, S.w, S.h); g.restore(); }
    const cw = Math.min(S.w * 0.455, 430, S.w / 2 - 20), ch = cw * 300 / 520, mid = scr(S, 660, 560), top = clamp(mid[1] - ch * 0.62, 70, S.h);
    DOORS.slice().sort((a, b) => a.go - b.go).forEach((d) => {
      if (!d.pic) return; const i = DOORS.indexOf(d), k = clamp(d.up, -0.04, 1.06), rest = d.q.map((p) => scr(S, ...p)), gap = Math.max(10, S.w * 0.012), x0 = i ? S.w / 2 + gap / 2 : S.w / 2 - gap / 2 - cw, rise = [[x0, top], [x0 + cw, top], [x0 + cw, top + ch], [x0, top + ch]], e = ease(d.go), full = [[-20, -20], [S.w + 20, -20], [S.w + 20, S.h * 0.9], [-20, S.h * 0.9]];
      const swing = S.still ? 0 : Math.sin(S.t * 1.1 + i * 2) * 2.2 * k, Q = rest.map((p, j) => { const x = mix(p[0], rise[j][0], k), y = mix(p[1], rise[j][1], k) + swing - (d.hot * 4) - Math.sin(clamp(k, 0, 1) * Math.PI) * 18; return [mix(x, full[j][0], e), mix(y, full[j][1], e)]; }); d.now = Q;
      g.save(); if (k < 0.6) { const f = 1 - k / 0.6; g.fillStyle = `rgba(20,10,14,${0.55 * f})`; g.beginPath(); g.moveTo(rest[3][0] - 2 * w, rest[3][1] - 1 * w); g.lineTo(rest[2][0] + 3 * w, rest[2][1] - 1 * w); g.lineTo(rest[2][0] + 12 * w, rest[2][1] + 8 * w); g.lineTo(rest[3][0] + 2 * w, rest[3][1] + 8 * w); g.closePath(); g.fill(); }
      if (k > 0.05) { g.shadowColor = `rgba(0,0,0,${0.6 * clamp(k, 0, 1)})`; g.shadowBlur = 26 * k; g.shadowOffsetY = 14 * k; g.fillStyle = "#1a1210"; g.beginPath(); Q.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.shadowColor = "transparent"; }
      if (k < 1) PK.onQuad(g, d.eve, Q, 10); if (k > 0) { g.globalAlpha *= clamp(k, 0, 1); if (k === 1) { g.imageSmoothingQuality = "high"; g.drawImage(d.pic, Q[0][0], Q[0][1], Q[1][0] - Q[0][0], Q[3][1] - Q[0][1]); } else PK.onQuad(g, d.pic, Q, 10); } g.restore();
      if (night > 0.02 && k < 0.98) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = `rgba(96,88,146,${0.62 * night * (1 - clamp(k, 0, 1)) * S.fade})`; g.beginPath(); Q.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.restore(); }
      if (k > 0.4 && !d.go) { g.save(); g.globalAlpha *= ease((k - 0.4) / 0.6); g.textAlign = "center"; g.textBaseline = "top"; g.shadowColor = "rgba(6,4,16,.95)"; g.shadowBlur = 12; g.fillStyle = "#fbf1dd"; g.font = `400 ${clamp(cw * 0.13, 21, 34)}px Georgia, "Noto Serif", serif`; g.fillText(d.name, (Q[3][0] + Q[2][0]) / 2, Q[3][1] + 10); g.restore(); }
    });
  }
})();

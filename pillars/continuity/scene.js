/* Continuity's scene (22 Dec 2026): the thin yellow beams round the painted canister are its lock. While the vault is sealed they are
   lit; touch one and it rings and dims, pull one and let go and it sings. When the vault is unlocked they swing apart, a wheel on
   the door behind turns and the lid rises; when it locks they close again. With nothing sealed yet they are only threads. unlit.webp is the
   painting's own canister with the beams painted out, so each beam can move; the lid and the wheel are the painting's own too.
   The scene knows three things and no more: nothing sealed, sealed, or open in this page. It never reads what is inside the vault, how
   long it is, or when it was written, and nothing it draws depends on any of that. */
(function () {
  "use strict";
  const PK = window.PK, C = window.CONTINUITY; if (!PK || !PK.leaf || !C) return;
  const U = (x, y) => [x / 1080, y / 1935], RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const loud = () => { try { return localStorage.getItem("prom.deck.sound") === "1"; } catch (_) { return false; } };

  /* ---------- the beams, in the painting's own pixels: floor end, canister end, note, where it leans when parted (degrees, up is -90) ---------- */
  const BEAMS = [
    [278, 1137, 546.6, 874.3, 57, -128], [278, 1137, 663, 876, 50, -112], [278, 1137, 650, 977.5, 55, -143], [278, 1137, 435, 986, 69, -156],
    [340, 1105, 425, 911, 66, -118], [340, 1105, 437, 1034, 74, -101], [340, 1105, 425, 1065, 78, -137],
    [799.6, 1136, 422.6, 878.8, 50, -68], [799.6, 1136, 546.6, 874.3, 57, -52], [799.6, 1136, 657, 910, 64, -30],
    [740, 1105, 651, 878, 66, -62], [740, 1105, 659, 1068, 81, -40], [740, 1105, 648, 990, 71, -80],
  ].map(([ax, ay, bx, by, midi, lean], i) => {
    const th = Math.atan2(by - ay, bx - ax) / RAD;
    return { i, a: [ax, ay], b: [bx, by], len: Math.hypot(bx - ax, by - ay), th, lean, midi, gap: ((i * 5) % 13) / 13, lit: 0, part: 0, amp: 0, ph: 0, s: 0.5, dim: 0, way: 1 };
  });
  const LID = [[420, 866], [421, 861], [427, 857], [427, 845], [432, 833], [440, 826], [450, 824], [459, 818], [472, 813], [500, 810.5], [540, 810], [580, 811], [605, 813], [618, 818], [632, 822], [645, 828], [653, 837], [658, 850], [662, 861], [663, 868]];
  const PATCH = { x: 262, y: 856, w: 554, h: 290 };

  let paint = null, bare = null, mode = "", since = 0, look = -9, lift = 0, glow = 0, turn = 0, spun = 0, hold = null, rang = false, nudge = 0, trying = false, last = null;
  const im = new Image(); im.onload = () => { paint = im; }; im.src = "../../art/worlds/world_continuity.webp";
  const un = new Image(); un.onload = () => { bare = un; }; un.src = "unlit.webp";
  function state() { let d = null; try { d = C.data(); } catch (_) { d = null; } return d && d.unlocked ? "open" : d && d.vault ? "sealed" : "empty"; }

  /* ---------- the ring of a beam: struck glass, made here ---------- */
  let ac = null, out = null;
  function ear() {
    if (ac) return ac; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A({ latencyHint: "interactive" }); out = ac.createGain(); out.gain.value = 0.5;
    const n = Math.round(ac.sampleRate * 1.9), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.45 * k); d[i] = lp * Math.pow(1 - k, 2.6); } }
    const room = ac.createConvolver(); room.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.34; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; out.connect(lim); out.connect(room); room.connect(wet); wet.connect(lim); lim.connect(ac.destination); return ac;
  }
  function ring(midi, v, pan, when) {
    if (!ear()) return; if (ac.state === "suspended") ac.resume(); const t = ac.currentTime + 0.004 + (when || 0), f = 440 * Math.pow(2, (midi - 69) / 12), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = clamp(pan || 0, -0.6, 0.6); p.connect(out);
    for (const [r, a, d] of [[1, 0.5, 2.6], [2.003, 0.2, 1.7], [3.01, 0.11, 0.9], [5.43, 0.05, 0.36], [8.2, 0.025, 0.16]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0002, t + d); o.connect(g); g.connect(p); o.start(t); o.stop(t + d + 0.05); }
  }

  /* ---------- where each beam is on the screen now ---------- */
  function lay(S) {
    for (const b of BEAMS) {
      const k = ease(b.part), th = (b.th + (b.lean - b.th) * k) * RAD, L = b.len * (1 - 0.3 * k), A = S.at(...U(...b.a)), B = k > 0.001 ? null : S.at(...U(...b.b));
      b.A = A; b.B = B || (() => { const w = S.per(1 / 1080), q = S.at(...U(...b.b)), e = [A[0] + Math.cos(th) * L * w, A[1] + Math.sin(th) * L * w]; return k < 0.08 ? [q[0] + (e[0] - q[0]) * k / 0.08, q[1] + (e[1] - q[1]) * k / 0.08] : e; })();
    }
  }
  const near = (x, y, b) => { const [ax, ay] = b.A, [bx, by] = b.B, dx = bx - ax, dy = by - ay, s = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0.06, 0.94); return [Math.hypot(ax + dx * s - x, ay + dy * s - y), s]; };
  function under(x, y, S) { let best = null, bd = Math.max(15, S.per(0.018)); for (const b of BEAMS) { if (!b.A) continue; const [d, s] = near(x, y, b); if (d < bd) { bd = d; best = { b, s }; } } return best; }
  function pluck(b, s, pull, S) {
    const w = S ? S.per(1 / 1080) : 0.43; b.s = s; b.amp = clamp(pull, 3.5, 20) * Math.max(0.8, w / 0.43 * 0.7); b.ph = Math.PI / 2; b.dim = 1; rang = true;
    for (const o of BEAMS) if (o !== b && o.a[0] === b.a[0]) { o.amp = Math.max(o.amp, b.amp * 0.16); o.s = 0.5; }
    ring(b.midi, clamp(0.3 + pull / 34, 0.3, 0.85), (s * (b.b[0] - b.a[0]) + b.a[0] - 540) / 460);
  }
  const box = (S, x0, y0, x1, y1) => { const a = S.at(...U(x0, y0)), b = S.at(...U(x1, y1)); return (x, y) => x > a[0] && x < b[0] && y > a[1] && y < b[1]; };

  /* a beam of light in smoke: brighter where the smoke is thicker, a pale core in a yellow haze */
  function beam(g, S, b, t) {
    const lit = b.lit * (1 - 0.66 * b.dim) * (1 - 0.5 * ease(b.part)); if (lit < 0.01) return;
    const w = S.per(1 / 1080), [ax, ay] = b.A, [bx, by] = b.B, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, far = ease(b.part);
    const held = hold && hold.b === b ? hold : null, wave = Math.sin(b.ph) * b.amp, shape = (s) => { const q = s < b.s ? s / b.s : (1 - s) / (1 - b.s); return q * (0.55 + 0.45 * Math.sin(Math.PI * s)); };
    const line = (m) => { g.beginPath(); g.moveTo(ax, ay); if (held) g.lineTo(held.x, held.y); else if (b.amp > 0.25) for (let k = 1; k < 14; k++) { const s = k / 14, o = m * shape(s); g.lineTo(ax + dx * s + nx * o, ay + dy * s + ny * o); } g.lineTo(bx, by); };
    const haze = (c, a) => { const gr = g.createLinearGradient(ax, ay, bx, by); for (let k = 0; k <= 6; k++) { const s = k / 6, n = 0.74 + 0.26 * Math.sin(s * 9 + b.i * 2.1 - t * 0.7) * Math.cos(s * 4.3 - b.i + t * 0.43); gr.addColorStop(s, `rgba(${c},${clamp(a * lit * n * (1 - far * Math.pow(s, 0.7)), 0, 1).toFixed(3)})`); } return gr; };
    g.lineCap = "round"; g.lineJoin = "round";
    line(wave); g.strokeStyle = haze("228,206,66", 0.13); g.lineWidth = Math.max(5, 9 * w); g.stroke(); g.strokeStyle = haze("246,232,120", 0.42); g.lineWidth = Math.max(2, 3.1 * w); g.stroke(); g.strokeStyle = haze("255,253,214", 1); g.lineWidth = Math.max(0.95, 1.55 * w); g.stroke();
    if (b.amp > 0.6 && !held) { for (const m of [b.amp, -b.amp]) { line(m); g.strokeStyle = haze("250,236,140", 0.3); g.lineWidth = Math.max(0.8, w); g.stroke(); } }
    PK.ink.halo(g, ax, ay, (9 + 5 * Math.sin(t * 1.3 + b.i)) * w + 4, [255, 246, 170], 0.42 * lit); if (far < 0.5) PK.ink.halo(g, bx, by, 9 * w + 3, [255, 246, 170], 0.5 * lit * (1 - far * 2));
  }

  window.CONTINUITY_SCENE = {
    label: "A sealed canister held by thin beams of light. Touch a beam and it rings; the beams part when the vault is unlocked and close when it locks. Tap the canister to go to the vault.",
    /* what the page around it tells it: a passphrase is being tried, or was wrong */
    trying(v) { trying = v; }, wrong() { trying = false; for (const b of BEAMS) { b.amp = Math.max(b.amp, 7); b.s = 0.5; b.lit = Math.min(1.6, b.lit + 0.7); } if (loud()) { ring(45, 0.5, 0); ring(46, 0.35, 0); } },
    mode: () => mode, beams: BEAMS,
    grab(x, y, S) { rang = false; last = [x, y]; const u = under(x, y, S); if (!u) return false; hold = { b: u.b, s: u.s, x, y }; return true; },
    drag(x, y, dx, dy, S, held) {
      if (!held) return; if (hold) { hold.x = x; hold.y = y; const [d, s] = near(x, y, hold.b); hold.s = s; if (d > 30) { const b = hold.b; hold = null; pluck(b, s, 20, S); } }
      if (last) for (const b of BEAMS) { if (hold && hold.b === b) continue; const [ax, ay] = b.A, [bx, by] = b.B, side = (px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax), across = (px, py) => (x - last[0]) * (py - last[1]) - (y - last[1]) * (px - last[0]); if (side(...last) * side(x, y) < 0 && across(ax, ay) * across(bx, by) < 0 && b.amp < 9) pluck(b, near(x, y, b)[1], 8 + Math.min(10, Math.hypot(dx, dy)), S); }
      last = [x, y];
    },
    release(x, y, S) { if (hold) { const b = hold.b, d = near(hold.x, hold.y, b)[0]; hold = null; pluck(b, near(x, y, b)[1], 5 + d * 0.9, S); } last = null; },
    hover(x, y, S) { S.canvas.style.cursor = under(x, y, S) || box(S, 420, 808, 664, 1125)(x, y) || box(S, 676, 772, 760, 856)(x, y) ? "pointer" : ""; },
    tap(x, y, S) {
      if (rang) return; const D = window.CONTINUITY_ROOM || {};
      if (box(S, 660, 755, 775, 875)(x, y)) { if (mode === "open" && D.lock) D.lock(); else { nudge = 1; if (loud()) ring(38, 0.6, 0.2); } return; }
      if (box(S, 420, 800, 664, 1125)(x, y) && D.enter) D.enter();
    },
    draw(g, S) {
      const t = S.t, dt = S.still ? 1 : S.dt || 0.016, w = S.per(1 / 1080);
      if (t - look > 0.4 || t < look) { look = t; const m = state(); if (m !== mode) { const was = mode; mode = m; since = t; trying = false; if (was && !S.still) { turn = m === "open" ? 1 : was === "open" ? -1 : 0; if (loud() && was) (m === "sealed" ? [50, 57, 62, 66, 69] : m === "open" ? [69, 66, 62, 57, 50] : []).forEach((n, i) => ring(n, 0.34, (i - 2) * 0.2, i * 0.11)); } } }
      const age = t - since, open = mode === "open", sealed = mode === "sealed";
      for (const b of BEAMS) {
        const wantLit = (sealed ? 1 : open ? 0.62 : 0.2) + (trying ? 0.35 * Math.sin(t * 16 - b.i) : 0), go = sealed ? age > 0.12 + b.gap * 0.85 : true, wantPart = open ? 1 : 0;
        b.lit += ((go ? wantLit : Math.min(b.lit, 0.14)) - b.lit) * (S.still ? 1 : Math.min(1, dt * (sealed ? 9 : 3))); if (sealed && go && b.lit < 0.5 && !S.still) b.lit = 1.35;
        const q = open ? clamp((age - b.gap * 0.28) / 1.15, 0, 1) : clamp(b.part - dt / 0.7, 0, 1); b.part = S.still ? wantPart : open ? Math.max(b.part, q) : q;
        b.ph += dt * (30 + b.i * 0.7); b.amp *= Math.exp(-dt * 2.1); b.dim = Math.max(0, b.dim - dt * 0.55); if (S.still) { b.amp = 0; }
      }
      lift += ((open ? 17 : mode === "empty" ? 8 : 0) - lift) * (S.still ? 1 : Math.min(1, dt * (sealed ? 6 : 2.6))); glow += ((open ? 1 : 0) - glow) * (S.still ? 1 : Math.min(1, dt * 2.2)); if (lift < 0.05) lift = 0;
      if (turn && !S.still) { spun += dt / 1.7; if (spun >= 1) { spun = 0; turn = 0; } } if (nudge) nudge = Math.max(0, nudge - dt * 1.8);
      lay(S); if (!bare || !paint) return;

      /* the canister as painted, without its beams */
      { const n = 14, sw = PATCH.w / n; for (let i = 0; i < n; i++) { const x0 = PATCH.x + i * sw, a = S.at(...U(x0, PATCH.y)), b = S.at(...U(x0 + sw, PATCH.y)), c = S.at(...U(x0, PATCH.y + PATCH.h)); g.save(); g.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw, (c[0] - a[0]) / PATCH.h, (c[1] - a[1]) / PATCH.h, a[0], a[1]); const ww = Math.min(sw + 0.8, PATCH.w - i * sw); g.drawImage(bare, i * sw, 0, ww, PATCH.h, 0, 0, ww, PATCH.h); g.restore(); } }
      const O = S.at(...U(541, 866)), X = (x) => O[0] + (x - 541) * w, Y = (y) => O[1] + (y - 866) * w;

      /* the small wheel on the door behind: a whole turn, so it always comes to rest as painted */
      const ang = turn ? turn * ease(spun) * 2 * Math.PI : nudge ? Math.sin(nudge * 18) * nudge * 0.09 : 0;
      if (ang) { const q = S.at(...U(716.7, 815)), r = 37 * w; g.save(); g.translate(q[0], q[1]); g.rotate(ang); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.drawImage(paint, 716.7 - 37, 815 - 37, 74, 74, -r, -r, r * 2, r * 2); g.globalCompositeOperation = "screen"; g.fillStyle = "rgba(120,140,170,.07)"; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }

      /* the ring under it goes with the lock */
      const low = sealed ? 0 : open ? 0.45 : 0.78; if (low) { const c = S.at(...U(540, 1106)); g.save(); g.globalCompositeOperation = "multiply"; g.translate(c[0], c[1]); g.scale(168 * w, 62 * w); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(46,48,58,${low * S.fade})`); r.addColorStop(0.72, `rgba(58,60,70,${low * S.fade})`); r.addColorStop(1, "rgba(90,92,100,0)"); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }

      /* the lid, risen: light standing up behind it, the lid itself, then the bright line where the two part. None of it falls on the canister's
         face, which looks away from it. */
      if (lift) {
        const up = lift * w, beat = 0.94 + 0.06 * Math.sin(t * 1.4), over = (y) => { g.beginPath(); g.rect(0, 0, S.w, Y(y)); g.clip(); };
        if (glow > 0.01) {
          g.save(); over(868); g.globalCompositeOperation = "screen"; g.save(); g.translate(X(541), Y(866)); g.scale(1.35, 1); PK.ink.halo(g, 0, 0, 128 * w * beat, [255, 236, 196], 0.55 * glow); g.restore();
          for (let i = 0; i < 18; i++) { const k = i / 17, top = 640 - k * 60, f = g.createLinearGradient(0, Y(866), 0, Y(top)); f.addColorStop(0, `rgba(255,240,206,${0.043 * glow * beat})`); f.addColorStop(0.35, `rgba(240,226,206,${0.018 * glow})`); f.addColorStop(1, "rgba(220,220,230,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(X(541 - 92 - k * 20), Y(866)); g.lineTo(X(541 - 104 - k * 84), Y(top)); g.lineTo(X(541 + 104 + k * 84), Y(top)); g.lineTo(X(541 + 92 + k * 20), Y(866)); g.closePath(); g.fill(); }
          g.restore();
        }
        /* beside the neck, where the lid used to be, the wall and the smoke from just outside it */
        for (const [sx, dx, dw] of [[404, 418, 18], [668, 648, 18]]) g.drawImage(paint, sx, 846, 12, 23, X(dx), Y(846), dw * w, 23 * w);
        g.save(); g.beginPath(); g.moveTo(X(434), Y(862) - up); g.lineTo(X(650), Y(862) - up); g.lineTo(X(651), Y(870)); g.quadraticCurveTo(X(541), Y(873.5), X(433), Y(870)); g.closePath(); g.clip();
        g.fillStyle = "#07090c"; g.fillRect(X(430), Y(862) - up, 224 * w, up + 13 * w);
        if (glow > 0.01) { g.globalAlpha *= glow; const v = g.createLinearGradient(0, Y(865) - up, 0, Y(871)); v.addColorStop(0, "#6b5230"); v.addColorStop(0.22, "#f2cf90"); v.addColorStop(0.55, "#fffcef"); v.addColorStop(1, "#ffeec6"); g.fillStyle = v; g.fillRect(X(430), Y(862) - up, 224 * w, up + 13 * w); const e = g.createLinearGradient(X(433), 0, X(651), 0); e.addColorStop(0, "rgba(16,13,11,.97)"); e.addColorStop(0.07, "rgba(46,33,20,.7)"); e.addColorStop(0.26, "rgba(70,50,28,0)"); e.addColorStop(0.74, "rgba(70,50,28,0)"); e.addColorStop(0.93, "rgba(46,33,20,.75)"); e.addColorStop(1, "rgba(14,12,10,.97)"); g.fillStyle = e; g.fillRect(X(430), Y(862) - up, 224 * w, up + 13 * w); }
        g.restore();
        g.save(); g.beginPath(); LID.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y) - up) : g.moveTo(X(x), Y(y) - up))); g.quadraticCurveTo(X(541), Y(868.5) - up, X(420), Y(866) - up); g.closePath(); g.clip(); g.drawImage(paint, 414, 804, 256, 68, X(414), Y(804) - up, 256 * w, 68 * w); if (glow > 0.01) { const u = g.createLinearGradient(0, Y(868) - up, 0, Y(846) - up); u.addColorStop(0, `rgba(255,224,166,${0.42 * glow})`); u.addColorStop(1, "rgba(255,224,166,0)"); g.globalCompositeOperation = "screen"; g.fillStyle = u; g.fillRect(X(414), Y(844) - up, 256 * w, 26 * w); } g.restore();
        if (glow > 0.01) { g.save(); g.globalCompositeOperation = "screen"; g.save(); g.translate(X(541), Y(862)); g.scale(2.5, 1); PK.ink.halo(g, 0, 0, 46 * w * beat, [255, 238, 200], 0.6 * glow); g.restore(); g.lineCap = "round"; for (const [lw, a, dy] of [[9, 0.16, 1], [3, 0.4, 1.5], [1.3, 0.8, 1.8]]) { const l = g.createLinearGradient(X(430), 0, X(655), 0); l.addColorStop(0, "rgba(255,236,190,0)"); l.addColorStop(0.3, `rgba(255,240,204,${a * glow})`); l.addColorStop(0.7, `rgba(255,240,204,${a * glow})`); l.addColorStop(1, "rgba(255,236,190,0)"); g.strokeStyle = l; g.lineWidth = Math.max(0.6, lw * w); g.beginPath(); g.moveTo(X(430), Y(868 + dy)); g.quadraticCurveTo(X(541), Y(871.5 + dy), X(655), Y(868 + dy)); g.stroke(); } g.restore(); }
      }

      g.save(); g.globalCompositeOperation = "lighter"; for (const b of BEAMS) beam(g, S, b, t); g.restore();
    },
  };
})();

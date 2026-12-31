/* Orpheus's scene (21 Dec 2026): the painted harp is a real one. Each of its thirty painted strings can be plucked, or a finger drawn
   across them all; a plucked string swings where the painter put it and settles. When the harp plays by itself the same strings move.
   To play a tune yourself, the string to touch is lit. Drawn on the painting itself (kit/place.js: S.at). */
(function () {
  "use strict";
  const O = window.ORPHEUS_ROOM; if (!O || !PK.leaf) return;
  /* the strings as painted (1080 x 1935): where each crosses y = 760, and how far it leans for each pixel down */
  const X = [356, 375, 393, 411, 428, 444, 463, 480, 497, 512.5, 530.5, 546.5, 563, 577.5, 593, 608, 622, 635, 648, 662, 676, 689.5, 703, 715, 728, 740, 751, 763.5, 777, 788.5], N = X.length;
  const lean = (i) => (i < 13 ? 0.0195 * Math.pow(1 - i / 13, 0.85) : 0), xAt = (i, y) => X[i] + lean(i) * (y - 760);
  const NECK = [[340, 378], [356, 378], [408, 398], [462, 452], [504, 554], [540, 614], [576, 668], [624, 704], [696, 723], [756, 719], [816, 698]];
  const neck = (x) => { for (let k = 1; k < NECK.length; k++) if (x <= NECK[k][0]) { const [a, b] = [NECK[k - 1], NECK[k]]; return b[1] + (a[1] - b[1]) * (b[0] - x) / (b[0] - a[0]); } return 698; };
  const top = X.map((x) => neck(x)), foot = X.map((x, i) => (i === 0 ? 1366 : 1500 - 1.73 * (x - 384)));
  const st = X.map(() => ({ a: 0, t: 0, v: 0, at: 0.5, lit: 0 })), RED = [0, 7, 14, 21, 28], BLUE = [3, 10, 17, 24];
  const tone = (i) => (RED.includes(i) ? [255, 120, 84] : BLUE.includes(i) ? [186, 200, 226] : [255, 232, 188]);
  let paint = null, bare = null, last = null, want = [], idle = 0, touched = false, swept = 0;
  /* subtle sunlit golden dust motes drifting across the crimson curtain & harp strings (skipped under reduced motion) */
  const HARP_MOTES = Array.from({ length: 16 }, (_, i) => ({ u: 0.24 + ((i * 0.193) % 0.56), v: 0.18 + ((i * 0.147) % 0.36), r: 1.0 + (i % 3) * 0.6, vu: 0.0025 + (i % 4) * 0.0012, vv: -0.0022 - (i % 3) * 0.001, ph: i * 1.29 }));
  const harpMoteSpr = document.createElement("canvas"); harpMoteSpr.width = harpMoteSpr.height = 24;
  { const mg = harpMoteSpr.getContext("2d"), gr = mg.createRadialGradient(12, 12, 0, 12, 12, 12); gr.addColorStop(0, "rgba(255,244,214,.94)"); gr.addColorStop(0.45, "rgba(244,204,126,.38)"); gr.addColorStop(1, "rgba(244,204,126,0)"); mg.fillStyle = gr; mg.fillRect(0, 0, 24, 24); }

  /* the picture behind each string: a sliver of the painting from the gap beside it, so a swinging string leaves its painted place */
  function behind(im) {
    return X.map((x, i) => { const h = Math.round(foot[i] - top[i]), c = document.createElement("canvas"); c.width = 7; c.height = h; const g = c.getContext("2d"), gap = ((X[i + 1] || x + 11) - x) / 2; for (let y = 0; y < h; y += 12) g.drawImage(im, xAt(i, top[i] + y + 6) + gap - 2.5, top[i] + y, 5, 12, 0, y, 7, 12); return c; });
  }
  const im = new Image(); im.onload = () => { try { bare = behind(im); paint = im; } catch (_) { bare = null; } }; im.src = "../../art/worlds/world_orpheus.webp";

  const swing = (i, v, at) => { const s = st[i]; if (!s) return; s.a = Math.max(s.a * 0.5, 0.25 + 0.75 * v); s.t = 0; s.v = v; s.at = at === undefined ? 0.42 : at; };
  O.onpluck = swing; O.want = (l) => { want = l || []; };
  /* the string nearest a point of the screen, and where along it */
  function near(x, y, S, slack) {
    let best = -1, bd = 1e9, at = 0; for (let i = 0; i < N; i++) { const p = S.at(xAt(i, top[i]) / 1080, top[i] / 1935), q = S.at(xAt(i, foot[i]) / 1080, foot[i] / 1935), f = (y - p[1]) / (q[1] - p[1]); if (f < -0.12 || f > 1.06) continue; const d = Math.abs(x - (p[0] + (q[0] - p[0]) * f)); if (d < bd) { bd = d; best = i; at = f; } }
    return best >= 0 && bd < (slack || 15) ? { i: best, at: Math.max(0.1, Math.min(0.9, at)), d: bd } : null;
  }
  const PL = O.place({
    label: "The harp: touch a string to play it, or draw a finger across them",
    grab(x, y, S) { return !!near(x, y, S, 12); },
    press(x, y, S) {
      const n = near(x, y, S); last = n; if (!n) return; touched = true;
      if (want.length) { const w = want.find((k) => { const m = near(x, y, S, 40); if (!m) return false; const p = S.at(xAt(k, 900) / 1080, 900 / 1935)[0], q = S.at(xAt(m.i, 900) / 1080, 900 / 1935)[0]; return Math.abs(p - q) < 17; }); if (w !== undefined) { O.touch(w, 0.8); return; } }
      O.touch(n.i, 0.62, n.at);
    },
    drag(x, y, dx, dy, S) {
      const n = near(x, y, S); if (!n) { last = null; return; } if (want.length) return;
      if (last && n.i !== last.i) { const d = Math.sign(n.i - last.i), v = Math.min(0.85, 0.3 + Math.abs(dx) / 40); for (let k = last.i + d, c = 0; c < 30; k += d, c++) { O.touch(k, v, n.at); if (k === n.i) break; } swept++; } last = n;
    },
    release() { last = null; O.woke(); },
    draw(g, S) {
      const w = S.per(1 / 1080); if (!touched && !O.sounding && !S.still) { idle += S.dt; if (idle > 7.5) { const k = Math.floor((idle - 7.5) * 26); if (k < N) { if (st[k].a < 0.02) { st[k].a = 0.16; st[k].t = 0; st[k].at = 0.5; } } else idle = 0; } }
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (const m of HARP_MOTES) {
          const mu = 0.24 + ((((m.u - 0.24) + S.t * m.vu) % 0.56) + 0.56) % 0.56, mv = 0.18 + ((((m.v - 0.18) + S.t * m.vv) % 0.36) + 0.36) % 0.36;
          const p = S.at(mu, mv), sz = m.r * 5.2, tw = (0.18 + 0.3 * (0.5 + 0.5 * Math.sin(S.t * 0.8 + m.ph))) * (S.fade || 1);
          g.globalAlpha = tw; g.drawImage(harpMoteSpr, p[0] - sz * 0.5, p[1] - sz * 0.5, sz, sz);
        }
        g.restore(); g.globalAlpha = 1;
      }
      g.lineCap = "round";
      for (let i = 0; i < N; i++) {
        const s = st[i], lit = want.includes(i); s.lit += ((lit ? 1 : 0) - s.lit) * Math.min(1, S.dt * 9); if (s.a < 0.012 && s.lit < 0.02) { s.a = 0; continue; }
        s.t += S.dt; s.a *= Math.exp(-S.dt * (0.75 + i * 0.055)); if (S.still) s.a = Math.min(s.a, 0.001);
        const p = S.at(xAt(i, top[i]) / 1080, top[i] / 1935), q = S.at(xAt(i, foot[i]) / 1080, foot[i] / 1935), c = tone(i), rgb = `${c[0]},${c[1]},${c[2]}`;
        if (bare && s.a > 0.05) { const hw = 3.4 * w; PK.leaf(g, bare[i], 1, (t) => [p[0] - hw + 2 * hw * t, p[1], q[0] - hw + 2 * hw * t, q[1]]); }
        const A = s.a * (5.2 - i * 0.1) * Math.max(1, w / 0.43 * 0.8), f = 11 + i * 0.35, one = Math.cos(s.t * f * 6.283), two = Math.cos(s.t * f * 12.566) * 0.3 * Math.exp(-s.t * 2.2), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        const line = (k, alpha, width) => { const d = A * k; g.strokeStyle = `rgba(${rgb},${alpha * (S.fade || 1)})`; g.lineWidth = width; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[0] + (q[0] - p[0]) * 0.3 + d * (1.25 + two), p[1] + (q[1] - p[1]) * 0.3, p[0] + (q[0] - p[0]) * 0.7 + d * (1.25 - two), p[1] + (q[1] - p[1]) * 0.7, q[0], q[1]); g.stroke(); };
        if (s.a > 0.05) { for (const k of [-1, -0.62, 0.62, 1]) line(k, 0.13 * Math.min(1, s.a * 2), 1.1); line(one, 0.95, 1.25); }
        /* the touch: a warm glint that runs out to both ends */
        if (s.t < 0.5 && s.a > 0.1) { const e = s.t / 0.5; for (const d of [-1, 1]) { const y = s.at + d * e * 0.9; if (y > 0 && y < 1) { const x0 = p[0] + (q[0] - p[0]) * y, y0 = p[1] + (q[1] - p[1]) * y; PK.ink.halo(g, x0, y0, 13 * (1 - e) + 3, [255, 226, 160], 0.55 * (1 - e) * s.v); } } }
        if (s.lit > 0.02) { const b = 0.7 + 0.3 * Math.sin(S.t * 4.2), y0 = S.at(xAt(i, 1010) / 1080, Math.min(1010, foot[i] - 60) / 1935), ring = (S.t * 0.9) % 1; for (const [wd, al] of [[13, 0.13], [7, 0.24], [3.4, 0.5]]) { g.strokeStyle = `rgba(255,206,104,${al * s.lit * b})`; g.lineWidth = wd; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } g.strokeStyle = `rgba(255,244,214,${s.lit})`; g.lineWidth = 1.8; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); PK.ink.halo(g, y0[0], y0[1], 34, [255, 206, 104], 0.9 * s.lit); g.strokeStyle = `rgba(255,224,150,${(1 - ring) * s.lit * 0.9})`; g.lineWidth = 2; g.beginPath(); g.arc(y0[0], y0[1], 8 + ring * 18, 0, 7); g.stroke(); g.fillStyle = `rgba(255,246,222,${s.lit})`; g.beginPath(); g.arc(y0[0], y0[1], 6.5, 0, 7); g.fill(); }
      }
    }
  });
  if (PL.scene) { const cv = PL.scene.S.canvas; cv.tabIndex = 0; cv.addEventListener("keydown", (e) => { const k = "asdfghjkl;'".indexOf(e.key); if (k >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); O.touch(14 + k, 0.7); O.woke(); } }); }
  window.ORPHEUS_SCENE = { st, near, get swept() { return swept; } };
})();

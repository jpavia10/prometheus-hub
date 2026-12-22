/* Elysium's scene (21 Dec 2026): the painted oil lamp is lit. Its flame leans away from a finger and answers the air; a tap puts it out
   or lights it again, and the light on the brass and the marble goes with it. The basin behind answers a touch with rings that bend the
   water's own picture. During a rest (rest.js) the flame leads the breathing. Drawn on the painting itself (kit/place.js: S.at). */
(function () {
  "use strict";
  const E = window.ELYSIUM_REST; if (!E || !PK.leaf) return;
  const U = (x, y) => [x / 1080, y / 1935], WICK = [547, 1241], POOL = [[742, 1046], [1080, 1046], [1080, 1228], [950, 1158], [802, 1078], [758, 1052]];
  let paint = null, bare = null, lit = 1, on = true, lean = 0, vLean = 0, tall = 1, smoke = [], rings = [], wind = 0, seed = 0;
  /* the marble behind the flame, so the painted flame can go out: marble.webp, the slab's own colours carried across from either side */
  const cover = new Image(); cover.onload = () => { bare = { c: cover, x0: 482, y0: 1052, w: 130, h: 192 }; }; cover.src = "marble.webp";
  const im = new Image(); im.onload = () => { paint = im; }; im.src = "../../art/worlds/world_elysium.webp";
  const n1 = (t, k) => Math.sin(t * 1.7 + k) * 0.5 + Math.sin(t * 3.1 + k * 2.3) * 0.3 + Math.sin(t * 7.3 + k * 1.1) * 0.2;
  const nearFlame = (x, y, S) => { const a = S.at(...U(547, 1150)), b = S.at(...U(547, 1270)); return Math.abs(x - a[0]) < Math.max(34, S.per(0.075)) && y > a[1] - S.per(0.06) && y < b[1] + S.per(0.03); };
  function inPool(x, y, S) { const p = POOL.map((q) => S.at(...U(...q))); let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  const drop = (x, y, a) => { rings.push({ x, y, t: 0, a }); if (rings.length > 9) rings.shift(); };
  E.light = (v) => { if (on !== v && !v) for (let i = 0; i < 14; i++) smoke.push({ t: -i * 0.13, k: i }); on = v; }; Object.defineProperty(E, "lit", { get: () => on });

  /* one flame, foot at (0,0), one unit tall, leaning by b */
  function flame(g, w, b, col) { g.beginPath(); g.moveTo(-w * 0.42, 0); g.bezierCurveTo(-w * 1.15, -0.2, -w * 0.72 + b * 0.35, -0.52, b, -1); g.bezierCurveTo(w * 0.72 + b * 0.35, -0.52, w * 1.15, -0.2, w * 0.42, 0); g.quadraticCurveTo(0, 0.06, -w * 0.42, 0); g.closePath(); g.fillStyle = col; g.fill(); }

  const PL = E.place({
    label: "An oil lamp by the water: tap the flame to put it out or light it, touch the water to send rings across it",
    grab(x, y, S) { return !E.resting && (nearFlame(x, y, S) || inPool(x, y, S)); },
    press(x, y, S) { if (!E.resting && inPool(x, y, S)) drop(x, y, 1); },
    tap(x, y, S) { if (E.resting) return; if (nearFlame(x, y, S)) { E.light(!on); E.touched(); } },
    hover(x, y, S) { const f = S.at(...U(547, 1180)); if (Math.hypot(x - f[0], y - f[1]) < 90) wind += Math.sign(f[0] - x) * 0.02; },
    drag(x, y, dx, dy, S) { if (inPool(x, y, S)) { if (Math.hypot(dx, dy) > 3 && (!rings.length || rings[rings.length - 1].t > 0.12)) drop(x, y, 0.5); return; } const f = S.at(...U(547, 1180)), d = Math.hypot(x - f[0], y - f[1]); if (d < 130) wind += dx * 0.012 * (1 - d / 130) + Math.sign(f[0] - x) * 0.03 * (1 - d / 130); },
    draw(g, S) {
      const w = S.per(1 / 1080), t = S.t, dt = S.dt || 0.016, br = E.breath;                 // breath: 0 empty .. 1 full while resting, else null
      lit += ((on ? 1 : 0) - lit) * Math.min(1, dt * (on ? 2.4 : 7)); wind *= Math.exp(-dt * 3); vLean += ((wind + n1(t * 0.6, 1) * 0.05) - lean) * 34 * dt - vLean * 5.5 * dt; lean = Math.max(-0.75, Math.min(0.75, lean + vLean * dt));
      const goal = br == null ? 1 + n1(t, 4) * 0.045 : 0.62 + br * 0.86; tall += (goal - tall) * Math.min(1, dt * (br == null ? 6 : 3.2));
      if (S.still) { lit = on ? 1 : 0; tall = 1; lean = 0; } const W = window.PKWorld && PKWorld.state; if (W) W.lamps = lit * (0.55 + 0.45 * tall);
      const f = S.at(...U(...WICK)), fw = w * 24, fh = w * 118 * tall * (0.12 + 0.88 * lit);
      /* the water, bent by its rings */
      if (paint && rings.length) {
        const P = POOL.map((q) => S.at(...U(...q))), y0 = Math.min(...P.map((q) => q[1])), y1 = Math.max(...P.map((q) => q[1])), o = S.at(0, 0), k = o[2]; g.save(); g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
        for (const r of rings) r.t += dt; rings = rings.filter((r) => r.t < 3.4); const st = 2.2, sc = 1080 / k;
        for (let y = y0; y < y1; y += st) { let dx = 0; for (const r of rings) { const R = r.t * 62 * w / 0.43, dy = (y - r.y) * 3.1, q = Math.abs(dy); if (q < R + 26) dx += Math.sin((R - q) * 0.42) * Math.exp(-Math.pow((R - q) / 24, 2)) * 5.5 * r.a * Math.exp(-r.t * 1.1); } if (Math.abs(dx) > 0.15) { const v = (y - o[1]) * sc, x0 = P[0][0] - 14; g.drawImage(paint, (x0 - o[0]) * sc, v, (S.w + 20 - x0) * sc, st * sc + 0.6, x0 + dx, y, S.w + 20 - x0, st + 0.6); } }
        g.globalCompositeOperation = "screen"; for (const r of rings) for (let j = 0; j < 3; j++) { const R = r.t * 62 * w / 0.43 - j * 11; if (R < 2) continue; const a = r.a * Math.exp(-r.t * 1.25) * (0.5 - j * 0.13); g.strokeStyle = `rgba(214,232,240,${a})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(r.x, r.y, R, R / 3.1, 0, 0, 7); g.stroke(); g.strokeStyle = `rgba(8,22,34,${a * 0.6})`; } g.restore();
      }
      /* the room without the painted flame */
      if (bare) { const a = S.at(bare.x0 / 1080, bare.y0 / 1935), b = S.at((bare.x0 + bare.w) / 1080, (bare.y0 + bare.h) / 1935); g.drawImage(bare.c, a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      if (lit < 0.995 || (br != null && tall < 1)) { const dim = 1 - lit * Math.min(1, 0.7 + tall * 0.3); g.save(); g.globalCompositeOperation = "multiply"; for (const [x, y, rx, ry, al] of [[547, 1249, 46, 13, 0.95], [547, 1252, 78, 19, 0.85], [547, 1290, 120, 42, 0.62], [547, 1230, 330, 190, 0.3]]) { const c = S.at(...U(x, y)); g.save(); g.translate(c[0], c[1]); g.scale(rx * w, ry * w); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(${rx > 200 ? "70,74,104" : "58,40,30"},${al * dim})`); r.addColorStop(0.6, `rgba(${rx > 200 ? "90,94,124" : "78,56,42"},${al * 0.75 * dim})`); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); } g.restore(); }
      /* the flame */
      if (lit > 0.03) {
        const fl = 1 + n1(t * 1.3, 9) * 0.05, L = lean * 0.55, cx = f[0] + L * fh * 0.45, cy = f[1] - fh * 0.5; g.save(); g.globalCompositeOperation = "screen"; PK.ink.halo(g, cx, cy, w * 210 * (0.8 + 0.25 * tall) * fl, [255, 176, 84], 0.34 * lit); PK.ink.halo(g, cx, cy + fh * 0.1, w * 74 * tall * fl, [255, 206, 120], 0.62 * lit); PK.ink.halo(g, f[0], f[1] + 14 * w, w * 88, [255, 186, 92], 0.3 * lit * tall); g.restore();
        g.save(); g.translate(f[0], f[1]); const sw = fw / fh, lay = (k, wk, a, b, c1) => { g.save(); g.scale(fh * k, fh * k); const gr = g.createLinearGradient(0, 0, L * k, -1); gr.addColorStop(0, a); gr.addColorStop(0.45, b); gr.addColorStop(1, c1); flame(g, sw * wk, L + n1(t * 1.9, k * 5) * 0.03, gr); g.restore(); };
        g.globalAlpha *= lit; lay(1.1, 1.22, "rgba(255,140,40,.30)", "rgba(255,150,52,.42)", "rgba(255,130,40,0)"); lay(1, 1, "rgba(255,170,70,.75)", "rgba(255,206,110,.95)", "rgba(255,150,50,.1)"); lay(0.84, 0.74, "rgba(255,214,140,.9)", "rgba(255,246,214,1)", "rgba(255,214,130,.45)"); lay(0.6, 0.5, "rgba(255,236,190,.8)", "rgba(255,255,248,1)", "rgba(255,252,232,.9)");
        g.fillStyle = "rgba(120,70,34,.75)"; g.beginPath(); g.ellipse(0, -fh * 0.075, fw * 0.17, fh * 0.095, 0, 0, 7); g.fill(); g.restore();
      }
      if (lit < 0.6) { g.save(); g.globalAlpha *= 1 - lit; g.translate(f[0], f[1]); g.fillStyle = "#241a14"; g.beginPath(); g.ellipse(0, -w * 6, w * 3.4, w * 9, 0.12, 0, 7); g.fill(); g.fillStyle = `rgba(255,120,50,${Math.max(0, 0.9 - (smoke.length ? smoke[0].t * 0.5 : 1))})`; g.beginPath(); g.arc(w * 0.8, -w * 13, w * 2, 0, 7); g.fill(); g.restore(); }
      /* a thread of smoke when it goes out */
      if (smoke.length) { for (const s of smoke) s.t += dt; smoke = smoke.filter((s) => s.t < 2.6); g.save(); for (const s of smoke) if (s.t > 0) { const q = s.t / 2.6; PK.ink.halo(g, f[0] + Math.sin(s.t * 2.6 + s.k * 0.35) * (3 + 13 * q) + lean * 20 * q, f[1] - 6 - q * 118 * w / 0.43, 4 + q * 13, [206, 206, 214], 0.2 * (1 - q)); } g.restore(); }
      if (!S.still && br == null && t - seed > 9 && !rings.length) { seed = t; const c = S.at(...U(860, 1072)); drop(c[0], c[1], 0.45); }
    }
  });
})();

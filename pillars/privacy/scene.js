/* Privacy's scene (22 Dec 2026): eight panes of glass hang in the painted hall, and each is one thing the world can see about you. A pane
   fogs over only as far as your own record says it is done (panes.js), and it is clear where it isn't. Draw a finger across: fogged glass
   wipes clear and slowly fogs again; on clear glass your breath won't hold. The specks are what gets out: they drift from you, down the
   middle, through every clear pane, and stop at a fogged one. The fog is the painting itself seen through frosted glass. */
(function () {
  "use strict";
  const PK = window.PK, A = window.PRIVACY, R = window.PRIVACY_PANES; if (!PK || !PK.leaf || !A || !R) return;
  const U = (x, y) => [x / 1080, y / 1935], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, CELL = 4;
  /* the glass, in the painting's own pixels, clockwise from the top left; the far ones first, so near glass is drawn over far */
  const G = [["people", [333, 468, 472, 468, 470, 900, 330, 900]], ["sellers", [609, 468, 747, 468, 749, 900, 610, 900]], ["credit", [255, 717, 367, 717, 362, 1344, 245, 1344]], ["google", [713, 717, 826, 717, 834, 1344, 717, 1344]],
    ["phone", [174, 587, 321, 587, 313, 1380, 162, 1380]], ["accounts", [761, 587, 906, 587, 920, 1380, 768, 1380]], ["drop", [18, 332, 227, 332, 210, 1460, 0, 1460]], ["junk", [855, 332, 1062, 332, 1084, 1460, 871, 1460]]];
  const glass = G.map(([id, q], k) => {
    const c = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], x0 = Math.min(c[0][0], c[3][0]), x1 = Math.max(c[1][0], c[2][0]), y0 = c[0][1], y1 = c[2][1], w = x1 - x0, h = y1 - y0, gw = Math.round(w / CELL), gh = Math.round(h / CELL);
    return { id, k, c, x0, y0, w, h, gw, gh, d: new Float32Array(gw * gh), t: new Float32Array(gw * gh), f: 0, asked: 0, sig: "", lit: 0, busy: true, mask: null, out: null, frost: null, drips: [] };
  });
  let paint = null, look = -9, picked = null, beam = 0, last = null, specks = [], dot = null, sayN = 0;
  const im = new Image(); im.onload = () => { paint = im; for (const p of glass) frost(p); }; im.src = "../../art/worlds/world_privacy.webp";

  /* frosted glass: that part of the painting, blurred and a little brighter, with the grain of breath on it */
  function frost(p) {
    const w = Math.round(p.w * 0.6), h = Math.round(p.h * 0.6), s = document.createElement("canvas"), n = 11; s.width = Math.max(2, Math.round(p.w / n)); s.height = Math.max(2, Math.round(p.h / n)); const sg = s.getContext("2d"); sg.imageSmoothingQuality = "high"; sg.drawImage(paint, p.x0, p.y0, p.w, p.h, 0, 0, s.width, s.height);
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), r = PK.ink.rand(p.k * 77 + 5); g.imageSmoothingQuality = "high"; g.filter = "blur(7px)"; g.drawImage(s, -8, -8, w + 16, h + 16); g.filter = "none"; g.globalCompositeOperation = "screen"; g.globalAlpha = 0.35; g.drawImage(c, 0, 0); g.globalAlpha = 1;
    /* breath on the glass: milky, brighter where the lamps are behind it, and dimmer on the panes nearest us, which hang in the dark */
    const near = p.k >= 6 ? 0.62 : p.k >= 4 ? 0.84 : 1, v = g.createLinearGradient(0, 0, 0, h), m = (a) => `rgba(126,146,174,${(a * near).toFixed(3)})`; v.addColorStop(0, m(0.5)); v.addColorStop(0.35, m(0.62)); v.addColorStop(0.75, m(0.56)); v.addColorStop(1, m(0.46)); g.fillStyle = v; g.fillRect(0, 0, w, h);
    if (near < 1) { const l = g.createLinearGradient(p.x0 < 540 ? w : 0, 0, p.x0 < 540 ? 0 : w, 0); l.addColorStop(0, `rgba(150,170,204,${0.26 * near})`); l.addColorStop(1, "rgba(120,140,180,0)"); g.fillStyle = l; g.fillRect(0, 0, w, h); }      // the hall's light comes from the middle
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, q = 10 + r() * 46, b = g.createRadialGradient(x, y, 0, x, y, q); b.addColorStop(0, `rgba(196,212,234,${(0.04 + r() * 0.07) * near})`); b.addColorStop(1, "rgba(196,212,234,0)"); g.fillStyle = b; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.globalCompositeOperation = "source-over"; for (let i = 0; i < w * h / 26; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "214,228,244" : "20,30,44"},${0.03 + r() * 0.07})`; g.fillRect(r() * w, r() * h, 0.8 + r() * 0.9, 0.8 + r() * 0.9); }
    p.frost = c; p.out = document.createElement("canvas"); p.out.width = w; p.out.height = h; p.mask = document.createElement("canvas"); p.mask.width = p.gw; p.mask.height = p.gh; p.img = p.mask.getContext("2d").createImageData(p.gw, p.gh); for (let i = 0; i < p.img.data.length; i += 4) p.img.data[i] = p.img.data[i + 1] = p.img.data[i + 2] = 255; p.busy = true;
  }
  /* where the fog should lie: from the foot of the pane up to what is recorded as done, with a soft uneven edge; what is only asked for is a thin haze */
  function aim(p) { const r = PK.ink.rand(p.k * 31 + 9), a = r() * 6, b = r() * 6; for (let y = 0; y < p.gh; y++) for (let x = 0; x < p.gw; x++) { const u = x / p.gw, v = y / p.gh, wob = 0.02 * Math.sin(u * 5 + a) + 0.008 * Math.sin(u * 11 + b), line = 1 - p.f, full = p.f >= 1 ? 1 : p.f <= 0 ? 0 : sm(line - 0.045, line + 0.075, v + wob), n = 0.86 + 0.14 * Math.sin(u * 9 + v * 13 + a) * Math.sin(v * 21 - u * 5 + b); p.t[y * p.gw + x] = Math.max(full * n, p.asked * 0.26 * n * sm(0.02, 0.3, v)); } p.busy = true; }
  function read(S) { let P = null; try { P = R.read(A.data()); } catch (_) { return; } sayN++; for (const p of glass) { const q = P.find((x) => x.id === p.id), sig = `${q.f.toFixed(3)}|${q.total ? (q.asked / q.total).toFixed(3) : 0}`; if (sig !== p.sig) { p.sig = sig; if (q.f > p.f) p.born = false; p.f = q.f; p.asked = q.total ? Math.min(1, q.asked / q.total) : 0; aim(p); if (S && S.still) p.d.set(p.t); } } }

  const where = (p, u, v, S) => { const L = (a, b, t) => a + (b - a) * t, x = L(L(p.c[0][0], p.c[1][0], u), L(p.c[3][0], p.c[2][0], u), v), y = L(p.c[0][1], p.c[3][1], v); return S.at(...U(x, y)); };
  /* where on a pane a touch falls, or null */
  function on(p, x, y, S) { const a = where(p, 0, 0, S), b = where(p, 1, 0, S), c = where(p, 1, 1, S), d = where(p, 0, 1, S), v = (y - a[1]) / (d[1] - a[1]); if (v < 0 || v > 1) return null; const l = a[0] + (d[0] - a[0]) * v, r = b[0] + (c[0] - b[0]) * v, u = (x - l) / (r - l); return u < 0 || u > 1 ? null : [u, v]; }
  const hit = (x, y, S) => { for (let i = glass.length - 1; i >= 0; i--) { const q = on(glass[i], x, y, S); if (q) return { p: glass[i], u: q[0], v: q[1] }; } return null; };
  /* a finger on the glass: it wipes fog that is there; where there is none it leaves a breath that won't hold */
  function rub(p, u, v, S, k) {
    const rad = clamp(Math.max(12 / Math.max(0.2, S.per(1 / 1080)), 20) / CELL, 3, 10) * (k || 1), cx = u * p.gw, cy = v * p.gh; let wiped = 0;
    for (let y = Math.max(0, Math.floor(cy - rad - 1)); y < Math.min(p.gh, cy + rad + 2); y++) for (let x = Math.max(0, Math.floor(cx - rad - 1)); x < Math.min(p.gw, cx + rad + 2); x++) { const i = y * p.gw + x, q = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rad; if (q <= 0) continue; const s = Math.min(1, q * 2.2); if (p.t[i] > 0.4) { wiped += p.d[i] * s; p.d[i] *= 1 - s * 0.94; } else p.d[i] = Math.min(0.8, Math.max(p.d[i], s * 0.74)); }
    p.busy = true; if (wiped > 6 && p.drips.length < 5 && Math.random() < 0.2) p.drips.push({ x: cx + (Math.random() - 0.5) * rad, y: cy + rad * 0.7, v: 7 + Math.random() * 10, left: 10 + Math.random() * 26, w: 1.1 + Math.random() * 0.9 });
  }
  function stroke(x, y, S) { const h = hit(x, y, S); if (h) { if (last && last.p === h.p) { const n = Math.ceil(Math.max(Math.abs(h.u - last.u) * h.p.gw, Math.abs(h.v - last.v) * h.p.gh) / 1.6); for (let i = 1; i <= n; i++) rub(h.p, last.u + (h.u - last.u) * i / n, last.v + (h.v - last.v) * i / n, S); } else rub(h.p, h.u, h.v, S); h.p.lit = Math.max(h.p.lit, 0.8); } last = h; for (const s of specks) { const d = Math.hypot(s.sx - x, s.sy - y); if (d < 42) { s.vx += (s.sx - x) / (d + 6) * 60; s.vy += (s.sy - y) / (d + 6) * 40; } } }

  function sprite() { if (dot) return dot; const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "rgba(238,250,255,1)"); r.addColorStop(0.16, "rgba(178,226,250,.95)"); r.addColorStop(0.4, "rgba(92,164,214,.32)"); r.addColorStop(1, "rgba(60,120,190,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return (dot = c); }
  /* a speck leaves you, goes through a clear pane and out into the dark; more of them for a pane with more left to do */
  function loose(any) {
    let sum = 0; const w = glass.map((p) => (sum += 0.05 + (1 - p.f) * (p.id === "people" || p.id === "sellers" ? 1.3 : 1))), pick = Math.random() * sum, p = glass[w.findIndex((x) => x >= pick)], side = p.x0 + p.w / 2 < 540 ? -1 : 1, v = 0.2 + Math.random() * 0.62;
    const tx = p.x0 + p.w / 2, ty = p.y0 + p.h * v; return { p, side, x: 540 + (Math.random() - 0.5) * 60, y: ty + (Math.random() - 0.5) * 120, tx: tx + side * (120 + Math.random() * 120), ty: ty + (Math.random() - 0.4) * 130, t: any ? Math.random() : 0, life: 7 + Math.random() * 7, z: 0.5 + Math.random() * 1.1, vx: 0, vy: 0, ox: 0, oy: 0, ph: Math.random() * 6, sx: 0, sy: 0, held: 0 };
  }

  window.PRIVACY_SCENE = {
    label: "A dark hall of hanging glass. Each pane is one thing the world can see about you: clear while it can, fogged once your record says it is done. Draw a finger across the glass, or tap a pane to see what to do about it.",
    glass, picked: () => picked, pick(id) { picked = id; const p = glass.find((x) => x.id === id); if (p) p.lit = 1.6; },
    press(x, y, S) { last = null; stroke(x, y, S); }, drag(x, y, dx, dy, S) { stroke(x, y, S); }, release() { last = null; },
    tap(x, y, S) { const h = hit(x, y, S), room = window.PRIVACY_ROOM; if (h) { if (room) room.choose(h.p.id); } else { beam = 1; if (room) room.choose(null); } },
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : ""; },
    init(S) { S.canvas.style.touchAction = "pan-y"; read(S); specks = Array.from({ length: 46 }, () => loose(true)); },      /* across is the glass's, up and down is still the page's */
    draw(g, S) {
      const t = S.t, dt = S.still ? 0 : S.dt || 0.016, w = S.per(1 / 1080); if (t - look > 0.5 || t < look) { look = t; read(S); } if (!paint) return;
      /* you: the light down the middle, a little brighter when it is touched */
      beam = Math.max(0, beam - dt * 0.9); { const a = S.at(...U(540, 180)), b = S.at(...U(540, 1424)), gl = 0.05 + 0.02 * Math.sin(t * 0.8) + beam * 0.3, n = 5; g.save(); g.globalCompositeOperation = "screen"; for (let i = 0; i < n; i++) { const k = (i + 1) / n, l = g.createLinearGradient(0, a[1], 0, b[1]); l.addColorStop(0, "rgba(126,120,222,0)"); l.addColorStop(0.3, `rgba(140,132,236,${gl / 2})`); l.addColorStop(0.75, `rgba(122,116,220,${gl / 3})`); l.addColorStop(1, "rgba(110,104,210,0)"); g.fillStyle = l; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 84 * k * w, b[1]); g.lineTo(b[0] - 84 * k * w, b[1]); g.closePath(); g.fill(); } const fp = g.createRadialGradient(b[0], b[1] - 40 * w, 0, b[0], b[1] - 40 * w, 210 * w); fp.addColorStop(0, `rgba(156,148,248,${(0.14 + beam * 0.22) * S.fade})`); fp.addColorStop(1, "rgba(120,114,220,0)"); g.fillStyle = fp; g.fillRect(b[0] - 210 * w, b[1] - 250 * w, 420 * w, 420 * w); g.restore(); }

      for (const p of glass) {
        if (!p.out) continue;
        if (p.busy) {
          let moving = 0; const d = p.d, T = p.t, up = S.still ? 1 : dt / (p.born ? 13 : 2.6), dn = S.still ? 1 : dt / 2.1, px = p.img.data;
          for (const q of p.drips) { q.y += q.v * dt; q.left -= q.v * dt; const cx = q.x + Math.sin(q.y * 0.21) * 1.1, cy = Math.round(q.y), wd = q.w * (0.6 + 0.4 * Math.min(1, q.left / 6)); for (let oy = -1; oy <= 1; oy++) for (let ox = -3; ox <= 3; ox++) { const x = Math.round(cx) + ox, y = cy + oy; if (x >= 0 && x < p.gw && y >= 0 && y < p.gh) d[y * p.gw + x] *= 1 - 0.5 * Math.exp(-Math.pow((x - cx) / wd, 2)) * (oy ? 0.5 : 1); } } p.drips = p.drips.filter((q) => q.left > 0 && q.y < p.gh);
          for (let i = 0; i < d.length; i++) { const e = T[i] - d[i]; if (e > 0.004) { d[i] = Math.min(T[i], d[i] + up * (0.3 + d[i] + T[i] * 0.4)); moving = 1; } else if (e < -0.004) { d[i] = Math.max(T[i], d[i] - dn * (0.25 + d[i])); moving = 1; } px[i * 4 + 3] = clamp(d[i], 0, 1) * 246; }
          p.any = d.some((x) => x > 0.01); p.mask.getContext("2d").putImageData(p.img, 0, 0); const o = p.out.getContext("2d"); o.globalCompositeOperation = "source-over"; o.clearRect(0, 0, p.out.width, p.out.height); if (p.any) { o.imageSmoothingEnabled = true; o.imageSmoothingQuality = "high"; o.drawImage(p.mask, 0, 0, p.out.width, p.out.height); o.globalCompositeOperation = "source-in"; o.drawImage(p.frost, 0, 0); } p.busy = !!(moving || p.drips.length); if (!moving) p.born = true;
        }
        const c = [where(p, 0, 0, S), where(p, 1, 0, S), where(p, 1, 1, S), where(p, 0, 1, S)];
        if (p.any) { const W = p.out.width, H = p.out.height, wx = (c[1][0] - c[0][0] + c[2][0] - c[3][0]) / 2, wy = (c[1][1] - c[0][1] + c[2][1] - c[3][1]) / 2, x0 = (c[0][0] + c[1][0] - wx) / 2, y0 = (c[0][1] + c[1][1] - wy) / 2, x1 = (c[3][0] + c[2][0] - wx) / 2, y1 = (c[3][1] + c[2][1] - wy) / 2; g.save(); g.beginPath(); c.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip(); g.imageSmoothingQuality = "high"; g.transform(wx / W, wy / W, (x1 - x0) / H, (y1 - y0) / H, x0, y0); g.drawImage(p.out, 0, 0); g.restore(); }
        /* clear glass shows by its edges: a slow glint crosses the hall, and the chosen pane, or the one just touched, holds the light */
        p.lit = Math.max(picked === p.id ? 0.75 : 0, p.lit - dt * 0.9); const px0 = (p.x0 + p.w / 2) / 1080, glint = S.still ? 0.4 : 0.27 + 0.3 * Math.exp(-Math.pow((((t * 0.13) % 1.6) - 0.3 - px0) * 7, 2)), e = Math.min(1, Math.max(p.lit, glint)); { g.save(); g.globalCompositeOperation = "screen"; const sh = g.createLinearGradient(c[0][0], c[0][1], c[2][0], c[2][1]); sh.addColorStop(0.1, "rgba(180,205,235,0)"); sh.addColorStop(0.36, `rgba(190,212,238,${0.15 * e})`); sh.addColorStop(0.44, `rgba(190,212,238,${0.03 * e})`); sh.addColorStop(0.5, `rgba(190,212,238,${0.1 * e})`); sh.addColorStop(0.66, "rgba(180,205,235,0)"); g.beginPath(); c.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fillStyle = sh; g.fill(); for (const [lw, al] of [[6, 0.12], [2.6, 0.26], [1, 0.8]]) { g.strokeStyle = `rgba(196,220,244,${al * e})`; g.lineWidth = lw * Math.max(0.8, w * 1.4); g.stroke(); } g.beginPath(); g.moveTo(c[0][0], c[0][1]); g.lineTo(c[1][0], c[1][1]); g.strokeStyle = `rgba(232,244,255,${Math.min(1, 0.45 + 0.5 * e) * S.fade})`; g.lineWidth = Math.max(1.2, w * 1.6); g.stroke(); g.restore(); }
      }

      /* what gets out */
      g.save(); g.globalCompositeOperation = "screen"; const sp = sprite();
      for (let i = 0; i < specks.length; i++) {
        const s = specks[i], k = s.t, x = s.x + (s.tx - s.x) * k, y = s.y + (s.ty - s.y) * k + Math.sin(t * 0.6 + s.ph) * 8, q = S.at(...U(x, y)); s.vx *= Math.exp(-dt * 1.6); s.vy *= Math.exp(-dt * 1.6); s.ox += s.vx * dt; s.oy += s.vy * dt; s.ox *= Math.exp(-dt * 0.35); s.oy *= Math.exp(-dt * 0.35); s.sx = q[0] + s.ox; s.sy = q[1] + s.oy;
        if (!s.held) { s.t += dt / s.life; const h = Math.abs(x - (s.p.x0 + s.p.w / 2)) < s.p.w * 0.42 ? on(s.p, s.sx, s.sy, S) : null; if (h && s.p.d[Math.min(s.p.gh - 1, Math.floor(h[1] * s.p.gh)) * s.p.gw + Math.min(s.p.gw - 1, Math.floor(h[0] * s.p.gw))] > 0.5) s.held = 0.001; } else s.held += dt;
        const a = (s.held ? Math.max(0, 1 - s.held / 1.4) : sm(0, 0.16, k) * (1 - sm(0.78, 1, k))) * (0.6 + 0.4 * Math.sin(t * 2.3 + s.ph * 3)), r = (3.2 + 5.4 * s.z * (0.5 + k)) * Math.max(0.75, w * 1.7); if (a > 0.02) { g.globalAlpha = S.fade * a * 0.9; g.drawImage(sp, s.sx - r, s.sy - r, r * 2, r * 2); }
        if (s.t >= 1 || s.held > 1.4) specks[i] = loose(false);
      }
      g.restore();
    },
  };
})();

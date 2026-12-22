/* Iris · wet paint (21 Dec 2026). Pure: no DOM. window.IRIS_PAINT in the page; require() in Node.
   A sheet holds, for every point, how much each of red, green and blue its paint soaks up (the square root of absorption over scatter,
   after Kubelka and Munk, so blue and yellow make green and white only lightens) and how thick it lies. A brush is a bundle of bristles:
   each carries its own paint, lays it down in its own furrow, picks up what it crosses, and runs dry. render() lights the thickness. */
(function (root, factory) { const a = factory(); if (typeof module === "object" && module.exports) module.exports = a; else root.IRIS_PAINT = a; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), QMAX = 5, N = 2048, TONE = new Uint8ClampedArray(N + 1), INK = new Float32Array(256);
  for (let i = 0; i <= N; i++) { const k = Math.pow(i / N * QMAX, 2); TONE[i] = Math.round(255 * (1 + k - Math.sqrt(k * k + 2 * k))); }
  for (let i = 0; i < 256; i++) { const r = clamp(i / 255, 0.018, 0.985); INK[i] = Math.sqrt((1 - r) * (1 - r) / (2 * r)); }
  const rgb = (c) => { const n = parseInt(String(c).replace("#", ""), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const ink = (c) => (Array.isArray(c) ? c : rgb(c)).map((v) => INK[clamp(Math.round(v), 0, 255)]), tone = (q) => TONE[clamp(Math.round(q / QMAX * N), 0, N)];
  const mix = (a, b, t = 0.5) => { const p = ink(a), q = ink(b); return p.map((v, i) => tone(v + (q[i] - v) * t)); };
  const rand = (s) => { s = s >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const weave = (x, y) => 0.055 * (Math.sin(x * 1.45) * Math.cos(y * 0.72) + Math.sin(y * 1.45) * Math.cos(x * 0.72));

  /* what one bristle touches, by its width: offsets, how strongly, how thick */
  const TIP = Array.from({ length: 9 }, (_, i) => { const rad = 0.9 + i * 0.35, R = Math.ceil(rad), l = []; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const e = Math.hypot(x, y) / rad; if (e < 1) l.push(x, y, 1 - e * e, 1 - e * 0.55); } return Float32Array.from(l); });
  function sheet(W, H, ground = "#e9dcc3") {
    const d = new Float32Array(W * H * 4), g = ink(ground), r = rand(5); for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) { const v = 1 + (r() - 0.5) * 0.07; d[k] = g[0] * v; d[k + 1] = g[1] * v; d[k + 2] = g[2] * v; d[k + 3] = weave(x, y); }
    return { W, H, d, ground, when: new Uint32Array(W * H), seg: 3 };
  }
  /* brush({ size, color | picture | smear, before? }): size is its width on the sheet; picture(x, y) -> ink lets the paint follow a picture */
  function brush(o, seed = 1) {
    const r = rand(seed), n = Math.round(clamp(o.size * (o.smear ? 1.1 : 1.45), 14, 230)), b = new Float32Array(n * 9), c = o.color ? ink(o.color) : [0.4, 0.4, 0.4], was = o.before ? ink(o.before) : null;
    for (let i = 0; i < n; i++) { const u = (i + r()) / n * 2 - 1, k = i * 9, dirt = was && r() < 0.16 ? 0.35 * r() : 0, v = 1 + (r() - 0.5) * 0.16; b[k] = u; b[k + 1] = (r() - 0.5) * 0.5 * Math.sqrt(1 - u * u * 0.8); b[k + 2] = 0.3 + r() * 0.7; b[k + 3] = r(); for (let j = 0; j < 3; j++) b[k + 4 + j] = (c[j] + (was ? (was[j] - c[j]) * dirt : 0)) * v; b[k + 7] = -1; b[k + 8] = -1; }
    return { ...o, n, b, x: 0, y: 0, ax: 1, ay: 0, load: o.smear ? 0 : 1, run: 1100 + o.size * 22, fresh: true, gone: 0, lap: 0, r };
  }
  const box = (S, B, x, y, q) => { const m = B.size * 0.62 + 4; q[0] = Math.min(q[0], Math.floor(x - m)); q[1] = Math.min(q[1], Math.floor(y - m)); q[2] = Math.max(q[2], Math.ceil(x + m)); q[3] = Math.max(q[3], Math.ceil(y + m)); };
  /* put the brush down, or draw it to a point; returns the part of the sheet that changed [x0, y0, x1, y1] */
  function stroke(S, B, x, y, press = 1) {
    const q = [S.W, S.H, 0, 0], b = B.b, half = B.size / 2, wide = clamp(B.size / B.n * 1.15, 1.05, 2.6);
    if (B.fresh) { B.x = x; B.y = y; B.fresh = false; S.seg += 3; B.ax = 0.94; B.ay = -0.34; if (B.smear) for (let i = 0; i < B.n; i++) { const k = i * 9, p = under(S, x + b[k] * half, y + b[k + 1] * half); for (let j = 0; j < 3; j++) b[k + 4 + j] = p[j]; } if (B.picture) for (let i = 0; i < B.n; i++) { const k = i * 9, p = B.picture(x + b[k] * half, y + b[k + 1] * half); for (let j = 0; j < 3; j++) b[k + 4 + j] = p[j]; } }
    if (!B.gone && !B.dab && Math.hypot(x - B.x, y - B.y) < 3) return [0, 0, 0, 0];                 /* it waits to know which way it is going */
    const dx = x - B.x, dy = y - B.y, L = Math.hypot(dx, dy); if (L > 0.01) { const first = B.gone < 3, t = first ? 1 : Math.min(1, L / (B.size * 0.4 + 4)), ux = -dy / L, uy = dx / L, s = ux * B.ax + uy * B.ay < 0 ? -1 : 1; B.ax += (ux * s - B.ax) * t; B.ay += (uy * s - B.ay) * t; const m = Math.hypot(B.ax, B.ay) || 1; B.ax /= m; B.ay /= m; if (first) for (let i = 0; i < B.n; i++) b[i * 9 + 7] = -1; B.gone += L; B.lap += L; if (B.lap > B.size * 0.9) { B.lap = 0; S.seg++; } }
    const spread = half * (0.72 + 0.28 * press) * (press < 1 ? 0.35 + 0.65 * press : 1), W = S.W, H = S.H, d = S.d;
    for (let i = 0; i < B.n; i++) {
      const k = i * 9, ox = B.ax * b[k] * spread - B.ay * b[k + 1] * spread, oy = B.ay * b[k] * spread + B.ax * b[k + 1] * spread, tx = x + ox, ty = y + oy, px = b[k + 7] < 0 ? B.x + ox : b[k + 7], py = b[k + 7] < 0 ? B.y + oy : b[k + 8], thick = b[k + 2], thirst = b[k + 3];
      if (B.picture && L > 0) { const p = B.picture(tx, ty), t = Math.min(1, L / 16); for (let j = 0; j < 3; j++) b[k + 4 + j] += (p[j] * (0.94 + thirst * 0.12) - b[k + 4 + j]) * t; }
      const dry = B.smear ? 0 : clamp((B.load - thirst * 0.42) * 6, 0, 1), rad = wide * (0.75 + thick * 0.5), tip = TIP[clamp(Math.round((rad - 0.9) / 0.35), 0, 8)], every = rad > 1.5 ? 2 : 1, now = S.seg, way = Math.hypot(tx - px, ty - py), cnt = Math.max(1, Math.ceil(way / every)), hh = B.smear ? 0.16 + thick * 0.26 : 0.05 + (0.11 + thick * (0.34 + 0.4 * B.load)) * (0.12 + 0.88 * dry), body = B.smear ? 0.5 : 0.10 + 0.72 * dry, e = (B.smear ? 0.13 : 0.012 + 0.03 * (1 - B.load)) * every;
      for (let s = way < 0.01 ? 1 : 0; s <= cnt; s++) {
        const f = s / cnt, ix = Math.round(px + (tx - px) * f), iy = Math.round(py + (ty - py) * f); if (ix < 3 || iy < 3 || ix >= W - 3 || iy >= H - 3) continue; const at = iy * W + ix, m = at * 4;
        if (d[m + 3] > 0.13 && (B.smear || now - S.when[at] > 1)) { b[k + 4] += (d[m] - b[k + 4]) * e; b[k + 5] += (d[m + 1] - b[k + 5]) * e; b[k + 6] += (d[m + 2] - b[k + 6]) * e; }
        const a0 = dry < 1 && !B.smear ? body * clamp((d[m + 3] - 0.015) * 14 + dry * 1.2, 0, 1) : body; if (a0 < 0.02) continue; const q0 = b[k + 4], q1 = b[k + 5], q2 = b[k + 6];
        for (let j = 0; j < tip.length; j += 4) { const p = at + tip[j + 1] * W + tip[j], z = p * 4, a = a0 * tip[j + 2]; d[z] += (q0 - d[z]) * a; d[z + 1] += (q1 - d[z + 1]) * a; d[z + 2] += (q2 - d[z + 2]) * a; d[z + 3] += (hh * tip[j + 3] - d[z + 3]) * a * 0.8; S.when[p] = now; }
      }
      b[k + 7] = tx; b[k + 8] = ty;
    }
    box(S, B, B.x, B.y, q); box(S, B, x, y, q); B.x = x; B.y = y; if (!B.smear) B.load = Math.max(B.picture ? 0.45 : 0, B.load - L / B.run);
    return [clamp(q[0], 0, W), clamp(q[1], 0, H), clamp(q[2], 0, W), clamp(q[3], 0, H)];
  }
  /* a touch with no travel leaves the brush's own print */
  function dab(S, B) { if (B.fresh || B.gone) return [0, 0, 0, 0]; B.dab = true; const x = B.x, y = B.y; let r; for (let i = 0; i <= 9; i++) r = stroke(S, B, x + Math.cos(i * 0.75) * B.size * 0.17, y + Math.sin(i * 0.75) * B.size * 0.17); return r; }
  function under(S, x, y) { const k = (clamp(Math.round(y), 0, S.H - 1) * S.W + clamp(Math.round(x), 0, S.W - 1)) * 4; return [S.d[k], S.d[k + 1], S.d[k + 2], S.d[k + 3]]; }
  /* the sheet's part as lit pixels, light from the upper left */
  function render(S, x0, y0, x1, y1, out) {
    const { W, H, d } = S, w = x1 - x0, k5 = N / QMAX; for (let y = y0; y < y1; y++) { const up = y > 0 ? -W * 4 : 0, dn = y < H - 1 ? W * 4 : 0; let o = (y - y0) * w * 4, z = (y * W + x0) * 4; for (let x = x0; x < x1; x++, o += 4, z += 4) {
      const h = d[z + 3], gx = d[z + (x < W - 1 ? 7 : 3)] - d[z - (x > 0 ? 1 : -3)], gy = d[z + dn + 3] - d[z + up + 3]; let l = 1 + (gx * 0.72 + gy * 0.9) * (h > 0.13 ? 0.95 : 0.8); l = l < 0.5 ? 0.5 : l > 1.5 ? 1.5 : l; let s = l - 1.16; s = s > 0 && h > 0.13 ? s * s * 520 : 0; if (s > 46) s = 46;
      for (let j = 0; j < 3; j++) { let i = (d[z + j] * k5 + 0.5) | 0; if (i > N) i = N; out[o + j] = TONE[i] * l + s; } out[o + 3] = 255; } }
    return out;
  }
  /* four bytes a point: its colour and its thickness; and back */
  function pack(S, x0 = 0, y0 = 0, x1 = S.W, y1 = S.H) { const o = new Uint8Array((x1 - x0) * (y1 - y0) * 4); let k = 0; for (let y = y0; y < y1; y++) for (let x = x0, z = (y * S.W + x0) * 4; x < x1; x++, z += 4) { o[k++] = tone(S.d[z]); o[k++] = tone(S.d[z + 1]); o[k++] = tone(S.d[z + 2]); o[k++] = clamp(Math.round((S.d[z + 3] + 0.2) * 200), 0, 255); } return o; }
  function unpack(S, b, x0 = 0, y0 = 0, x1 = S.W, y1 = S.H) { let k = 0; for (let y = y0; y < y1; y++) for (let x = x0, z = (y * S.W + x0) * 4; x < x1; x++, z += 4) { S.d[z] = INK[b[k++]]; S.d[z + 1] = INK[b[k++]]; S.d[z + 2] = INK[b[k++]]; S.d[z + 3] = b[k++] / 200 - 0.2; } return S; }
  /* n useful colours out of a picture's pixels: spread out first, then settled; light to dark */
  function colours(px, n = 10) {
    const P = []; for (let i = 0; i < px.length; i += 4 * Math.max(1, Math.floor(px.length / 4 / 5000))) P.push([px[i], px[i + 1], px[i + 2]]); const far = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2, viv = (a) => Math.max(...a) - Math.min(...a); let C = [P.reduce((m, p) => (viv(p) > viv(m) ? p : m), P[0])];
    const D = P.map(() => 1e12); while (C.length < n) { const c = C[C.length - 1]; let b = 0, bd = -1; P.forEach((p, i) => { D[i] = Math.min(D[i], far(c, p)); const q = D[i] * (1 + viv(p) / 45); if (q > bd) { bd = q; b = i; } }); C.push(P[b]); }
    const seeds = C.map((c) => c.slice()); for (let k = 0; k < 5; k++) { const s = C.map(() => [0, 0, 0, 0]); for (const p of P) { let b = 0, bd = 1e12; C.forEach((c, i) => { const q = far(c, p); if (q < bd) { bd = q; b = i; } }); s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++; } C = C.map((c, i) => (s[i][3] ? [0, 1, 2].map((j) => s[i][j] / s[i][3]) : c)); }
    C = C.map((c, i) => { const m = c.map((v, j) => v * 0.35 + seeds[i][j] * 0.65), a = (m[0] + m[1] + m[2]) / 3; return m.map((v) => a + (v - a) * 1.18); }); const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return C.sort((a, b) => lum(b) - lum(a)).map((c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join(""));
  }
  return Object.freeze({ sheet, brush, stroke, dab, render, pack, unpack, ink, tone, mix, colours, rgb });
});

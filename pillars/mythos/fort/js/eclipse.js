/* The sun and moon switch: how it looks and how it moves (Joseph, 31 Dec 2026: "pretty much exact" to the reel he sent, "not a cheesy generic toggle").
   The Moon is the thumb in a sunken track, the Sun stands still at the other end. The Moon rolls over and covers it: a black disc, a last bright point on its rim, and sparks that burst from behind it, whirl out over the whole page
   and come to rest as the stars of the night. Back again the same way: a red crescent, an orange evening, the stars fall into the Sun as streaks, and it is day.
   Everything here is worked out from two numbers, where the Moon is (p, 0 day to 1 night) and how dark it is (m), and from the age of the sparks (s, seconds since the Sun was covered); so it runs backwards as well as forwards. All
   sizes and colors were read off the reel. Nothing in this file knows the game: daynight.js puts it there. */
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => (k = clamp(k), k * k * (3 - 2 * k)), hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
/* the switch is this large in its own measure; the Moon, the Sun and where they stand */
export const SIZE = { w: 320, h: 150, moon: 66.5, sun: 62.5, from: 75, to: 245, mid: 75 };
/* the colors of an hour between day (0) and night (1): left and right of the page, near the Sun, the Sun's middle and its rim, the track, and what the Moon shows of itself in the shade */
const HOURS = [
  [0, "#e2e2e2", "#f5eee6", "#fdf6ec", "#fffef5", "#fdf6bb", "#e6e3df", "#adadaf", 1],
  [.18, "#dfdde0", "#efe5dd", "#fbeadb", "#fffeef", "#fdf3b6", "#dcd8d5", "#a9aaae", .96],
  [.35, "#bbbfcb", "#d9cfcf", "#ecdcd5", "#fffeea", "#fdf0b4", "#c3c1ca", "#979ba8", .9],
  [.50, "#7e86a3", "#b99fa6", "#d8bab3", "#fbecbb", "#f7d593", "#6f7390", "#5c6378", .82],
  [.64, "#3b3d55", "#8d6b6f", "#a07468", "#f9db84", "#fabf67", "#35384c", "#2a3040", .7],
  [.76, "#1f212b", "#563b32", "#845a46", "#f2b866", "#e39651", "#1d1e27", "#0f1118", .4],
  [.86, "#171419", "#3b2924", "#553a2d", "#c9783f", "#b26431", "#100f13", "#060609", .2],
  [.93, "#111216", "#151418", "#1d1817", "#a84f2c", "#9d4728", "#0d0d11", "#030304", .1],
  [1, "#111317", "#101215", "#121418", "#8a3c22", "#7a3320", "#0d0d11", "#16181e", .55],
].map(([m, ...c]) => [m, ...c.slice(0, 7).map(hex), c[7]]);
export function hourOf(m) { m = clamp(m); let i = 1; while (i < HOURS.length - 1 && HOURS[i][0] < m) i++; const a = HOURS[i - 1], b = HOURS[i], k = clamp((m - a[0]) / (b[0] - a[0])), c = (n) => a[n].map((v, j) => mix(v, b[n][j], k)); return { left: c(1), right: c(2), near: c(3), sun: c(4), rim: c(5), track: c(6), moon: c(7), face: mix(a[8], b[8], k) }; }

/* ---------- the Moon: a real ball, with seas, craters and the light that falls on it ---------- */
/* art/moon.webp: how light the ground is, and which way it leans, all round it (tools/fort/moon.mjs). Until it has come the ball is plain */
let MAP = { w: 1, h: 1, A: new Float32Array([.8]), N: new Float32Array(2) };
export function moonFrom(image, make) { const w = image.width, h = image.height, c = make(w, h), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0); const D = g.getImageData(0, 0, w, h).data, A = new Float32Array(w * h), N = new Float32Array(w * h * 2); for (let i = 0; i < w * h; i++) { A[i] = D[i * 4] / 255; N[i * 2] = (D[i * 4 + 1] - 128) / 220; N[i * 2 + 1] = (D[i * 4 + 2] - 128) / 220; } MAP = { w, h, A, N }; }
/* draws balls of one size. make(w, h) gives a canvas */
export class Ball {
  constructor(make, r) { this.r = Math.max(4, Math.round(r)); const n = this.n = this.r * 2 + 2, c = this.canvas = make(n, n); this.g = c.getContext("2d"); this.im = this.g.createImageData(n, n); this.key = ""; const P = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) / this.r, y = (n / 2 - j - .5) / this.r, d = Math.hypot(x, y); if (d >= 1 + 1 / this.r) continue; const q = Math.min(d, .9995) / (d || 1), X = x * q, Y = y * q, Z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y)); P.push((j * n + i) * 4, X, Y, Z, (.5 - Math.asin(Y) / Math.PI), Math.atan2(X, Z) / TAU + .5, clamp((1 - d) * this.r + .5), X / Math.hypot(X, Z), Z / Math.hypot(X, Z), 1 - .22 * (1 - Z) ** 3); } this.P = new Float32Array(P); }
  /* roll: how far it has turned; sun: where the light comes from, seen from the Moon, [x, y, z]; lit: the color of that light; shade: what it shows in the shade; face: how clearly its seas show there */
  paint(roll, sun, lit, shade, face) {
    const key = [roll.toFixed(3), ...sun.map((v) => v.toFixed(3)), ...lit.map((v) => v | 0), ...shade.map((v) => v | 0), face.toFixed(2)].join(); if (key === this.key && this.map === MAP) return this.canvas; this.key = key; this.map = MAP; const { w: MW, h: MH, A, N } = MAP, D = this.im.data, [sx, sy, sz] = sun;
    const P = this.P, turn = roll / TAU, up = MH > 1 ? MW : 0, last = Math.max(0, MH - 2), B = mix(1, 0, .30), F = 1 - face, r0 = shade[0] * 1.12, g0 = shade[1] * 1.12, b0 = shade[2] * 1.12, r1 = lit[0] * 1.06, g1 = lit[1] * 1.06, b1 = lit[2] * 1.06;
    for (let k = 0; k < P.length; k += 10) {
      const o = P[k], X = P[k + 1], Y = P[k + 2], Z = P[k + 3]; let u = P[k + 5] - turn; u -= Math.floor(u); const fx = u * MW - .5, fy = P[k + 4] * MH - .5, i0 = Math.floor(fx), j0 = clamp(Math.floor(fy), 0, last), a = fx - i0, b = clamp(fy - j0), i = (i0 + MW) % MW, i1 = (i + 1) % MW, q0 = j0 * MW, q1 = q0 + up, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, n0 = q0 + i, n1 = q0 + i1, n2 = q1 + i, n3 = q1 + i1;
      const al0 = A[n0] * w0 + A[n1] * w1 + A[n2] * w2 + A[n3] * w3, nx = (N[n0 * 2] * w0 + N[n1 * 2] * w1 + N[n2 * 2] * w2 + N[n3 * 2] * w3) * 1.15, ny = (N[n0 * 2 + 1] * w0 + N[n1 * 2 + 1] * w1 + N[n2 * 2 + 1] * w2 + N[n3 * 2 + 1] * w3) * 1.15;
      /* the ground leans where a crater's wall is */ const px = X - nx * P[k + 8], py = Y - ny, pz = Z + nx * P[k + 7], pl = 1 / Math.sqrt(px * px + py * py + pz * pz);
      let L = ((px * sx + py * sy + pz * sz) * pl + .16) * 1.75; L = L < 0 ? 0 : L > 1 ? 1 : L * L * (3 - 2 * L); const own = (.80 * F + al0 * face) * (.80 + .20 * (px * -.45 + py * .62 + pz * .64) * pl) * P[k + 9] * (1 - L * .9), sun1 = (B + al0 * .30) * L;
      D[o] = r0 * own + r1 * sun1; D[o + 1] = g0 * own + g1 * sun1; D[o + 2] = b0 * own + b1 * sun1; D[o + 3] = 255 * P[k + 6];
    }
    this.g.putImageData(this.im, 0, 0); return this.canvas;
  }
}

/* ---------- the sparks ---------- */
export const BURST = 2.1; /* seconds until the last of them stands still */
/* w, h: the page; cx, cy: the Sun; u: how large one of the switch's own measures is there */
const TURNED = -.98; /* how the three tongues stand when they come out */
export function sparks(w, h, cx, cy, u, n = Math.round(clamp(w * h / 105, 700, 2600))) {
  let sd = 5; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const L = [], far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy)) + 20;
  /* they come out from behind the Moon in a few thick tongues, and where each of them comes to rest is spread over the whole page */
  for (let i = 0; i < n; i++) { const r1 = Math.sqrt(mix((SIZE.moon * u * 1.15 / far) ** 2, 1, rnd())) * far, tongue = Math.floor(rnd() * 3), lean = rnd() ** .85, a0 = (tongue + .5 + (lean - .5) * .98 + (rnd() - .5) * .10) / 3 * TAU + TURNED, turn = .88 + .24 * rnd(); L.push({ r0: SIZE.moon * u * (.93 + .10 * rnd()), r1, a0, turn, v: mix(.34, 1.42, (1 - lean) ** 1.7) * (.72 + .46 * rnd()), late: .09 * rnd() ** 2, hue: rnd(), star: i < n * .085, big: i < n * .007, dim: .55 + .45 * rnd(), life: .95 + 1.05 * rnd(), wide: .7 + .7 * rnd(), odd: rnd() }); } return L;
}
const GOLD = [hex("#fff6d2"), hex("#ffe09a"), hex("#ffc974"), hex("#fff1c0")], LATE = [hex("#ff7f9c"), hex("#ffb3c4"), hex("#a594ff"), hex("#cfd2ff"), hex("#8fa2ff"), hex("#ffffff")], DAYS = [hex("#e0455f"), hex("#d9772e"), hex("#c9973e"), hex("#a85b4a")];
/* where one of them is at age s: out from the rim, fast at first, turning as it goes */
const place = (q, s) => { const t = Math.max(0, s - q.late); return [q.r0 + (q.r1 - q.r0) * (1 - Math.exp(-t * q.v * 3.3)), q.a0 - q.turn * (1.02 * (1 - Math.exp(-t * 6.5)) + 1.25 * (1 - Math.exp(-t * .78)))]; };
/* light: how bright the page behind them is (0 night, 1 day): over a light page they are red and brown, not white */
export function drawSparks(g, L, cx, cy, s, { light = 0, alpha = 1, u = 1, share = 1 } = {}) {
  if (!(s > 0) || alpha <= 0) return; g.save(); g.lineCap = "round"; const back = mix(.024, .066, ease(s / .7)), early = Math.exp(-s * 4.2), B = new Map();
  for (const q of L) {
    const age = s - q.late; if (age <= 0 || q.odd > share) continue; const [r, a] = place(q, s), [r2, a2] = place(q, Math.max(q.late, s - back)), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, x2 = cx + Math.cos(a2) * r2, y2 = cy + Math.sin(a2) * r2, len = Math.hypot(x - x2, y - y2); let o = alpha * q.dim * mix(1, .80, ease((s - .25) * 3)) * clamp(age * 14) * (q.star ? 1 : 1 - ease((s - q.life) / .5)); if (o < .02) continue;
    const i = Math.floor(q.hue * 24), c0 = GOLD[i % GOLD.length], c1 = LATE[i % LATE.length], k = ease((s - .22 - q.hue * .15) * 4), white = ease((s - 1.0) * 1.6), dark = DAYS[i % DAYS.length], c = [0, 1, 2].map((n) => mix(mix(mix(c0[n], c1[n], k), 236, white), mix(dark[n], DAYS[(i + 1) % DAYS.length][n], early), light)), key = c.map((v) => (v / 20) | 0).join() + "|" + ((o * 6) | 0) + "|" + (q.wide > 1.05 ? 1 : 0);
    if (len < .8) { if (!q.star) continue; continue; } let b = B.get(key); if (!b) B.set(key, b = { c, o, w: (q.wide > 1.05 ? 1.05 : .72) * clamp(.8 + u * .25, .9, 1.25), p: [] }); b.p.push(x, y, x2, y2);
  }
  /* close to the Sun they are so bright that they run into each other */ if (light < .3) g.globalCompositeOperation = "lighter"; for (const b of B.values()) { g.strokeStyle = css(b.c, Math.min(1, b.o)); g.lineWidth = b.w; g.beginPath(); for (let i = 0; i < b.p.length; i += 4) { g.moveTo(b.p[i], b.p[i + 1]); g.lineTo(b.p[i + 2], b.p[i + 3]); } g.stroke(); } g.restore();
}
/* the ones that stay, as stars. k: how far they are there */
export function drawStars(g, L, cx, cy, k, t = 0) { if (k <= .01) return; g.save(); for (const q of L) { if (!q.star) continue; const [r, a] = place(q, 9), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, o = k * q.dim * (.72 + .28 * Math.sin(t * (1 + q.hue * 2) + q.hue * 40)); if (q.big) { const G = g.createRadialGradient(x, y, 0, x, y, 7); G.addColorStop(0, css([214, 224, 255], .55 * o)); G.addColorStop(1, css([170, 190, 255], 0)); g.fillStyle = G; g.fillRect(x - 7, y - 7, 14, 14); } g.fillStyle = css([236, 240, 255], o); g.beginPath(); g.arc(x, y, q.big ? 1.5 : .55 + .5 * q.hue, 0, TAU); g.fill(); } g.restore(); }

/* ---------- the switch itself ---------- */
const pill = (g, x, y, w, h) => { const r = h / 2; g.beginPath(); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.closePath(); };
/* the page it lies on, in the colors of the hour. box: what to fill; (x, y): the switch's top left corner; u: its scale */
export function drawPage(g, [bx, by, bw, bh], x, y, u, m, alpha = 1) { if (alpha <= 0) return; const C = hourOf(m), sx = x + SIZE.to * u, sy = y + SIZE.mid * u; g.save(); g.globalAlpha *= alpha; const l = g.createLinearGradient(x - 110 * u, 0, x + 430 * u, 0); l.addColorStop(0, css(C.left)); l.addColorStop(1, css(C.right)); g.fillStyle = l; g.fillRect(bx, by, bw, bh); /* it is lighter round the Sun */ const R = 250 * u, n = g.createRadialGradient(sx, sy, 40 * u, sx, sy, R); n.addColorStop(0, css(C.near, .95)); n.addColorStop(.42, css(C.near, .62)); n.addColorStop(1, css(C.near, 0)); g.fillStyle = n; g.fillRect(bx, by, bw, bh); g.restore(); }
/* o: { x, y, u: where it lies and how large; p, m; ball: a Ball of its size; total: how much of the covered Sun still shines round the rim (1 at that moment, .3 by night); ring: how far the bright ring has closed; flare: the last bright point; part: "bed", the track and the Sun, or "moon", what lies above the sparks } */
export function drawSwitch(g, { x, y, u, p, m, ball, total = .3, ring = 1, flare = 0, part = "" }) {
  const C = hourOf(m), day = 1 - ease(m / .55), W = SIZE.w * u, H = SIZE.h * u, sx = x + SIZE.to * u, sy = y + SIZE.mid * u, mx = x + mix(SIZE.from, SIZE.to, p) * u, my = sy, R = SIZE.moon * u, S = SIZE.sun * u, gone = ease((p - .90) / .08); /* the Sun is wholly behind it */
  g.save(); if (part !== "moon") {
  /* the lower edge of the track catches the light */ g.save(); g.shadowColor = css(mix(0, 1, day) > .02 ? [255, 255, 255] : [60, 62, 74], mix(.16, .95, day)); g.shadowBlur = 5 * u; g.shadowOffsetY = 3.4 * u; pill(g, x, y, W, H); g.fillStyle = css(C.track); g.fill(); g.restore();
  /* sunken: dark along the upper left, warm above the Sun */ g.save(); pill(g, x, y, W, H); g.clip(); const t = g.createLinearGradient(x, 0, x + W, 0); t.addColorStop(0, css(C.track.map((v) => v * mix(.92, .93, day)))); t.addColorStop(.55, css(C.track)); t.addColorStop(1, css(C.near)); g.fillStyle = t; g.fillRect(x, y, W, H);
  const edge = (c, a, blur, dx, dy) => { g.save(); g.shadowColor = css(c, a); g.shadowBlur = blur * u; g.shadowOffsetX = dx * u; g.shadowOffsetY = dy * u; g.beginPath(); g.rect(x - 80 * u, y - 80 * u, W + 160 * u, H + 160 * u); const r = H / 2 + .6 * u; g.moveTo(x + H / 2, y - .6 * u); g.arc(x + H / 2, y + H / 2, r, Math.PI * 1.5, Math.PI / 2, true); g.arc(x + W - H / 2, y + H / 2, r, Math.PI / 2, -Math.PI / 2, true); g.closePath(); g.fillStyle = css(c); g.fill("evenodd"); g.restore(); };
  edge([0, 0, 0].map((_, i) => mix(4, [120, 118, 118][i], day)), mix(.62, .80, day), mix(20, 15, day), 7, 7); if (day > .05) edge([222, 190, 130], .55 * day, 12, -4, 5); g.restore();
  /* the track lies in the Sun's light: its rim glows on that side while the Sun is low */ const low = clamp(Math.sin(clamp((m - .30) / .66) * Math.PI)) * (1 - gone); if (low > .02) { g.save(); pill(g, x - 3 * u, y - 3 * u, W + 6 * u, H + 6 * u); const q = g.createRadialGradient(sx, sy, 50 * u, sx, sy, 190 * u); q.addColorStop(0, css([240, 178, 118], .62 * low)); q.addColorStop(1, css([240, 170, 120], 0)); g.strokeStyle = q; g.lineWidth = 7 * u; g.stroke(); g.restore(); }
  /* the Sun, and its glow over everything round it */ if (gone < 1) { const a = 1 - gone, glow = mix(.95, .42, ease(m / .8)) * a, hot = ease(1 - m / .5), q = g.createRadialGradient(sx, sy, S * .9, sx, sy, S * mix(3.3, 2.1, hot > 0 ? 1 - hot : 1)), halo = C.near.map((v, i) => mix(v, [255, 253, 243][i], hot)); q.addColorStop(0, css(C.rim.map((v, i) => mix(v, [255, 246, 196][i], hot * .6)), glow)); q.addColorStop(.14, css(halo.map((v, i) => mix(v, C.rim[i], .30)), glow * .86)); q.addColorStop(.30, css(halo, glow * mix(.66, .84, hot))); q.addColorStop(.62, css(halo, glow * mix(.26, .40, hot))); q.addColorStop(1, css(halo, 0)); g.fillStyle = q; g.beginPath(); g.arc(sx, sy, S * 3.4, 0, TAU); g.fill();
    g.globalAlpha = 1; const d = g.createRadialGradient(sx - S * .1, sy - S * .05, 0, sx, sy, S); d.addColorStop(0, css(C.sun)); d.addColorStop(.62, css(C.sun.map((v, i) => mix(v, C.rim[i], .35)))); d.addColorStop(.93, css(C.rim)); d.addColorStop(1, css(C.rim.map((v, i) => v * [.985, .93, .80][i]))); g.fillStyle = d; g.beginPath(); g.arc(sx, sy, S, 0, TAU); g.fill(); }
  } if (part === "bed") { g.restore(); return; }
  /* covered: the light that reaches round the Moon */ if (gone * ring > 0) { const k = gone * ring * total, q = g.createRadialGradient(mx, my, R * .97, mx, my, R * (1.28 + .42 * total)); q.addColorStop(0, css([236, 236, 228], .92 * k)); q.addColorStop(.10, css([206, 206, 200], .50 * k)); q.addColorStop(.42, css([150, 150, 150], .17 * k)); q.addColorStop(1, css([120, 122, 130], 0)); g.fillStyle = q; g.beginPath(); g.arc(mx, my, R * 1.8, 0, TAU); g.fill(); }
  /* the Moon throws its shadow down to the left, away from the Sun */ if (day > .03) { g.save(); g.shadowColor = css([70, 66, 66], .62 * day); g.shadowBlur = 20 * u; g.shadowOffsetX = -5 * u; g.shadowOffsetY = 9 * u; pill(g, x, y, W, H); g.clip(); g.fillStyle = css([120, 118, 118]); g.beginPath(); g.arc(mx, my, R * .97, 0, TAU); g.fill(); g.restore(); }
  { /* the nearer it comes, the more the Sun stands behind it and the thinner the lit edge */ const near = ease((p - .02) / .70), sz = mix(-.36, -.985, near), sunny = [Math.sqrt(1 - sz * sz), .02, sz], lit = hourOf(m * .92).sun.map((v, i) => mix([240, 234, 224][i], v, ease(m / .5)) * mix(1, [1, .93, .82][i], ease(m / .6))), strength = (1 - gone) * mix(1, .88, near), face = ball.paint(p * (SIZE.to - SIZE.from) / SIZE.moon * .92, sunny, lit.map((v, i) => mix(C.moon[i] * .8, v, strength)), C.moon, C.face), n = ball.n * R / ball.r; g.drawImage(face, mx - n / 2, my - n / 2, n, n); }
  if (gone * ring > 0) { /* a thin bright ring */ g.save(); g.lineWidth = mix(1.7, 2.6, total) * u; g.strokeStyle = css([226, 226, 218], gone * ring * mix(.50, 1, total)); g.beginPath(); g.arc(mx, my, R - .4 * u, 0, TAU); g.stroke(); g.restore(); }
  if (flare > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.lineWidth = 3.6 * u; const q = g.createLinearGradient(mx, 0, mx + R, 0); q.addColorStop(0, css([255, 214, 130], 0)); q.addColorStop(1, css([255, 222, 140], flare)); g.strokeStyle = q; g.beginPath(); g.arc(mx, my, R - .2 * u, -1.25, 1.25); g.stroke(); const fx = mx + R * .97, r = R * (1.0 + .5 * flare), f = g.createRadialGradient(fx, my, 0, fx, my, r); f.addColorStop(0, css([255, 255, 250], flare)); f.addColorStop(.06, css([255, 250, 226], .92 * flare)); f.addColorStop(.16, css([255, 220, 160], .44 * flare)); f.addColorStop(.34, css([250, 190, 120], .17 * flare)); f.addColorStop(.62, css([240, 160, 90], .05 * flare)); f.addColorStop(1, css([230, 140, 80], 0)); g.fillStyle = f; g.beginPath(); g.arc(fx, my, r, 0, TAU); g.fill(); g.restore(); }
  g.restore();
}

/* ---------- the whole move, as times ---------- */
/* When he taps: what p, m, s and the rest are after t seconds on the way to the night (and, by the same rules, to the day). cover: how much of the page hides the town; turn: from when on the town behind it may change */
export const NIGHT = { len: 3.3, turn: 1.50 }, DAYBREAK = { len: 2.9, turn: .95 };
const glide = (k) => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; }, along = (t, L) => { let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const [a, v] = L[i - 1], [b, w] = L[i]; return mix(v, w, clamp((t - a) / (b - a))); };
export function atNight(t) { const slide = clamp((t - .10) / 1.26), p = mix(glide(slide), ease(slide), .55), s = t - 1.30, m = s < 0 ? .69 * clamp((p - .22) / .78) ** 1.1 : mix(.69, 1, ease(s / .42)); return { p, m, s: Math.max(0, s), total: mix(1, .34, ease((s - .25) / 1.3)), ring: ease((s - .02) / .30), flare: clamp((s + .12) / .12) * (1 - ease((s - .10) / .40)), cover: ease(t / .9) * (1 - ease((s - .72) / 1.05)), stars: ease((s - .7) / .8) }; }
/* back again: the sparks' age runs down to nothing while they fall into the Sun */
const AGE = [[.26, 1.9], [.50, 1.30], [.80, .86], [1.15, .60], [1.55, .42], [1.95, .26], [2.25, .12], [2.45, 0]];
export function atDay(t) { const slide = clamp((t - .12) / 1.30), p = 1 - mix(glide(slide), ease(slide), .55); let m = p > .5 ? mix(.66, 1, ((p - .5) / .5) ** 1.5) : mix(.42, .66, p / .5); if (t > 1.20) m = Math.min(m, .46 * (1 - ease((t - 1.20) / .85))); return { p, m, s: t < .26 ? 0 : along(t, AGE), share: clamp((2.5 - t) / 1.25) ** 1.3, total: .34, ring: 1, flare: 0, cover: ease(t / .55) * (1 - ease((t - 1.70) / 1.05)), stars: 1 - ease((t - .25) / .40) }; }
/* everything in its order on one picture. box: what of the page it may cover */
export function paint(g, L, ball, { x, y, u }, q, box, t = 0) { const cx = x + SIZE.to * u, cy = y + SIZE.mid * u, light = ease((.58 - q.m) / .24); drawPage(g, box, x, y, u, q.m, q.cover ?? 1); drawStars(g, L, cx, cy, q.stars, t); drawSwitch(g, { x, y, u, ...q, ball, part: "bed" }); drawSparks(g, L, cx, cy, q.s, { light, u, share: q.share ?? 1 }); drawSwitch(g, { x, y, u, ...q, ball, part: "moon" }); }

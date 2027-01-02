/* What the camp is made of, each part at any moment of its making (camp-raising.js says when). A tent is two beams, two poles, a sheet and its pegs: what moves is the beam, the pole and the sheet, at their own size, where the hands of
   the people are. Nothing is made smaller and let grow (Joseph, 31 Dec 2026: "the tents grew"). camp-gl.js puts this on the screen; the finished camp is the same drawing with everything done.
   B: a Mesh (build.js). g(x, y): how much higher or lower the ground is there than in the middle of the camp. S(stage): how far that stage is, 0 to 1 */
import { MAT as M, tone } from "./build.js";
import { TENTS, PARK, KERBING, SHED, SKID, HITCH, BANNER, TORCHES, RING } from "./camp-raising.js";
import { PIECES } from "./camp-breaking.js"; import { YARD_KITS } from "./yardkit.js";
const PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), soft = (v) => ((v = clamp(v)), v * v * (3 - 2 * v)), mix = (a, b, k) => a + (b - a) * k, h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const OAK = { m: M.PLANK, c: "#7a5638", ao: 1 }, DARK = { m: M.PLANK, c: "#5b412b", ao: 1 }, ASH = { m: M.PLANK, c: "#a07a50", ao: 1 }, FRESH = { m: M.BARE, c: "#c79a5e", ao: 1 }, ROPE = { m: M.BARE, c: "#cdb483", ao: 1 }, IRON = { m: M.METAL, c: "#4a4642", ao: 1 }, BARK = "#8a6a4c", UP = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]];
/* ---------- cloth ---------- */
/* a sheet between rows of points, seen from both sides. rows[i][j]: a point; u runs along a row, v across them */
function sheet(B, rows, c, o = {}) {
  const n = rows.length - 1, m = rows[0].length - 1, N = (i, j) => { const a = rows[Math.min(n, i + 1)][j], b = rows[Math.max(0, i - 1)][j], p = rows[i][Math.min(m, j + 1)], q = rows[i][Math.max(0, j - 1)], x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], k = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...k); return l > 1e-9 ? k.map((v) => v / l) : [0, 1, 0]; };
  const Ns = rows.map((r, i) => r.map((_, j) => N(i, j))), uv = (i, j) => [2 + i * .11, 2 + j / m], th = .0022, sway = o.sway || 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], col = o.tones ? tone(c, o.tones[j % o.tones.length]) : c; for (const s of [1, -1]) { const L = s > 0 ? q : q.slice().reverse(); B.poly(L.map(([a, b]) => rows[a][b].map((v, k) => v + Ns[a][b][k] * th * s)), { m: M.CLOTH, c: s * (o.out || 1) > 0 ? col : tone(col, .74), n: L.map(([a, b]) => Ns[a][b].map((v) => v * s)), uv: L.map(([a, b]) => uv(a, b)), ao: 1, cloth: sway ? L.map(([a, b]) => sway * (o.free ? o.free(a / n, b / m) : 1)) : null }); } }
}
const tri = (B, P, c, both = .74) => { const uv = P.map((p) => [2 + p[0] * 2, 2 + p[1] * 2]); B.poly(P, { m: M.CLOTH, c, uv, ao: 1 }); B.poly(P.slice().reverse(), { m: M.CLOTH, c: tone(c, both), uv: uv.slice().reverse(), ao: 1 }); };
/* a roll of it, along x */
const bolt = (B, x0, x1, y, z, r, c) => { B.log([x0, y, z], [x1, y, z], r, { m: M.CLOTH, c, end: tone(c, .82) }); };
export const FOLDS = 4; const POLE = .45; /* as long as every pole and beam they brought */
/* Joseph's colours are green and gold, with a flame and a sword */
const CANVAS = ["#ddd0ae", "#ece2c6", "#cdb58c"], GREEN = "#2f6a3c", GOLD = "#e8c25a", GILT = { m: M.METAL, c: "#c79a3c", ao: 1 }, COVER = "#d6c8a6", SEAMS = [1, .965, 1.02, .955];

/* ---------- a tent ---------- */
export function drawTent(B, g, S, k) {
  const q = TENTS[k], s = q.side, w = q.w / 2, l = q.l / 2, h = q.h, c = CANVAS[k], cs = Math.cos(q.yaw), sn = Math.sin(q.yaw), mid = g(q.x, q.y);
  B.at(q.x, mid, q.y, q.yaw, () => {
    const G = (u, v) => g(q.x + cs * u + sn * v, q.y - sn * u + cs * v) - mid;
    /* the two posts and the ridge, lashed together on the ground, and stood up in one */
    const up = soft(S("raise")), a = mix(.02, PI / 2, up), top = (r = h) => [-s * Math.cos(a) * r, Math.sin(a) * r + .010 * (1 - up)], lie = G(-s * .22, 0) * (1 - up);
    if (S("beams")) for (const z of [-l + .02, l - .02]) { const [x, y] = top(h + .018); const [fx, fy] = top(h + .018 - POLE); B.bar([fx, fy + lie, z], [x, y + lie, z], .0205, FRESH); }
    /* the holes their feet stand in, and the earth out of them, which is trodden in again when they stand */
    for (const [n, z] of [["hole0", -l + .02], ["hole1", l - .02]]) { const k2 = S(n); if (!k2) continue; B.disc(0, G(0, z) + .004, z, .026 * Math.min(1, k2 * 2), 7, { m: M.SOIL, c: "#4b3826", ao: 1 }); B.at(s * .045, G(0, z), z, k2, () => B.blob(0, 0, 0, .012 + .018 * k2 * (1 - .55 * up), { m: M.SOIL, c: "#7a5f40", sq: .5, half: 1, seed: 3 })); }
    if (S("logs")) { const [x, y] = top(h - .006); for (const [z, e, d] of [[-l - .02, -l - .02 + POLE, 0], [l + .02 - POLE, l + .02, .012]]) B.log([x, y + lie + .010 + d * .3, z], [x, y + lie + .010 - d * .3, e], .0102, { c: BARK, end: "#d2a266" }); if (S("lash")) for (const z of [-l + .02, 0, l - .02]) for (const d of [-.008, .004]) B.bar([x - .016, y + lie - .004, z + d], [x + .016, y + lie + .024, z + d + .005], .006, ROPE); }
    /* the sheet: from its near hem along the ground and back, and once more so, in four folds, no wider than the room between two tents; and from there up over the ridge as far as it has been drawn */
    const W = w + .022, sl = Math.hypot(W, h + .012), all = 2 * sl, un = S("unroll"), pull = soft(S("pull")), d = pull * all, rem = all - d, tight = S("pull") >= 1, one = rem / FOLDS;
    if (S("roll") && !(un >= 1)) { const r = mix(mix(.056, .046, soft(un * 5)), .013, Math.sqrt(un)), z = -l + 2 * l * un, m0 = W + mix(sl / 2, all / FOLDS / 2, soft(un * 5)), x0 = m0 - sl / 4, x1 = m0 + sl / 4; bolt(B, s * x0, s * x1, G(s * .6, z) + r + .004, z, r, c); B.fine(() => { for (const e of [.25, .75]) if (!un) B.ring(s * mix(x0, x1, e), r + .004, z, r + .002, .004, 8, { ...ROPE, up: 1 }); }); }
    const at = (e) => { /* e: along the sheet from the near hem */ if (e < rem) { const i = Math.min(FOLDS - 1, Math.floor(e / one + 1e-9)), x = e - i * one; return [W + (i % 2 ? one - x : x), .006 + .005 * i, 0]; } const p = e - rem; if (p <= sl) { const t = p / sl, b = Math.sin(t * PI) * (.024 * (1 - pull) - .010); return [W * (1 - t) + b * .78, (h + .012) * t + b * .6, 1]; } const t = (p - sl) / sl, b = Math.sin(t * PI) * (.030 * (1 - pull) - .010); return [-W * t - b * .78, (h + .012) * (1 - t) + b * .6, 1]; };
    if (un > 0) {
      const n = B.lod ? 8 : 16, zs = B.lod ? 2 : 4, z1 = -l - .012 + (2 * l + .024) * un, cuts = new Set(); for (let i = 0; i <= n; i++) cuts.add(all * i / n); for (let i = 1; i <= FOLDS; i++) cuts.add(one * i); if (d > sl) cuts.add(rem + sl); const E = [...cuts].filter((v) => v >= 0 && v <= all + 1e-9).sort((x, y) => x - y).filter((v, i, L) => !i || v - L[i - 1] > 1e-5), rows = [];
      for (const e of E) { const [x, y, up2] = at(e), r = []; for (let j = 0; j <= zs; j++) { const v = mix(-l - .012, z1, j / zs), dip = up2 && Math.abs(x) < W - .01 ? Math.sin(j / zs * PI) * -.006 : 0; r.push([s * x, y + (up2 ? G(s * W, v) * clamp(Math.abs(x) / W) : G(s * x, v)) + dip, v]); } rows.push(r); }
      sheet(B, rows, c, { tones: SEAMS, out: s });
      /* the founder's has a broad green border sewn round it, and a strip of it along the ridge */
      if (q.own) { const edge = (j, v) => rows.map((r) => r[j].map((x, i) => x + (i === 2 ? v : 0))); for (const [j, v] of [[0, 0], [zs, -.075]]) { const a = edge(j, v), b = edge(j, v + .075), up = rows.map((r, i) => { const p = r[j], o = rows[Math.min(rows.length - 1, i + 1)][j], m = rows[Math.max(0, i - 1)][j], L = Math.hypot(o[0] - m[0], o[1] - m[1]) || 1; return [-(o[1] - m[1]) / L * .0042 * s, (o[0] - m[0]) / L * .0042 * s]; }), off = (A) => A.map((p, i) => [p[0] - up[i][0] * s * s, p[1] + Math.abs(up[i][1]) + .0012, p[2]]); sheet(B, off(a).map((p, i) => [p, off(b)[i]]), GREEN, { out: s }); } }
      /* the two ends hang from it as it goes over: half a gable each side */
      for (const z of [l + .006, -l - .006]) for (const side of [1, -1]) {
        const near = side === s, tie = z > 0 ? soft(S(side > 0 ? "door1" : "door0")) : 0, e = near ? Math.min(d, sl) : d - sl; if (e < .01) continue; const [px, py] = at(rem + (near ? e : sl + e)), P = near ? [[side * W, G(side * W, z), z], [px * s, py, z], [px * s, 0, z]] : [[0, h + .006, z], [px * s, py, z], [0, py, z]];
        if (e < sl - 1e-6) { tri(B, side * (z > 0 ? 1 : -1) * (near ? 1 : -1) > 0 ? P : P.slice().reverse(), tone(c, .93)); continue; }
        /* tied back: the free edge is gathered to the side */
        const fold = .020 * tie, T = [0, h + .004, z], O = [side * W, G(side * W, z), z], I = [side * .70 * W * tie, .012 * tie, z + fold], Mid = [side * .53 * W * tie, h * mix(.5, .43, tie), z + fold * 1.6], f = side * (z > 0 ? 1 : -1) > 0;
        for (const L of [[O, Mid, I], [O, T, Mid]]) tri(B, f ? L.slice().reverse() : L, q.own && L[1] !== T ? GREEN : tone(c, L[1] === T ? .95 : .90)); if (tie > .5) B.fine(() => B.bar([side * .51 * W, h * .43, z + .03], [side * .70 * W, h * .40, z + .006], .008, ROPE));
      }
      /* the lines they haul it by */
      if (S("lines") > 0 && S("lines") < 1) for (const z of [-l * .62, l * .62]) { const [px, py] = at(all), H = [-s * (w + .26), .17, z], lead = [s * px, py, z]; if (d < sl) { B.bar(lead, [0, h + .02, z], .006, ROPE); B.bar([0, h + .02, z], H, .006, ROPE); } else B.bar(lead, H, .006, ROPE); B.bar(H, [-s * (w + .33), .012, z + .03], .006, ROPE); }
    }
    if (q.own && S("beams")) for (const z of [-l + .02, l - .02]) { const [x, y] = top(h + .034); B.fine(() => B.blob(x, y + lie, z, .017, { ...GILT, tiny: 1, sq: 1, bump: 0 })); }
    /* pegs, and the loops they hold the hem by */
    const peg = (x, z, k2, dx, dz) => { const y = G(x, z), out = .052 * (1 - .62 * k2); B.bar([x + dx * .012, y + out, z + dz * .012], [x - dx * .012, y - .012, z - dz * .012], .0125, ASH); };
    for (let i = 0; i < 6; i++) { const k2 = S("peg" + i); if (!k2) continue; const e = i < 3 ? -s : s, z = (i % 3 - 1) * (l - .05) * (i < 3 ? 1 : -1), x = e * (w + .05); peg(x, z, k2, e, 0); B.fine(() => B.bar([e * W, G(e * W, z) + .016, z], [x + e * .006, G(x, z) + .020, z], .0055, ROPE)); }
    for (const [n, e] of [["guy1", 1], ["guy0", -1]]) { const k2 = S(n); if (!k2) continue; const z = e * (l + .30); peg(0, z, k2, 0, e); B.bar([0, h + .008, e * (l + .02)], [0, G(0, z) + .030 - .014 * k2, z], .0058, ROPE); }
  });
}

/* ---------- the stockpile's ground, its boards, and the sheet over the food and the tools ---------- */
/* Where they walk all day the grass is trodden down to the earth: under the stacks, along the front of them, to the tails of the wagons, in to the fire and round by the tents. Each is a band, [half its width, how bare it gets, its corners...] */
export const WORN = [
  [.33, 1, [-1.80, 1.31], [-1.4, 1.30], [-1.0, 1.31]], [.33, 1, [-.80, 1.30], [-.1, 1.31], [.74, 1.30]], [.30, 1, [1.17, .52], [1.18, 1.35], [1.17, 2.24]], [.17, .9, [1.55, .42], [1.56, 1.1], [1.55, 1.9]],
  [.17, .85, [-1.66, 1.74], [-.7, 1.72], [.1, 1.73], [.66, 1.74]], [.16, .8, [-.28, 2.30], [-.34, 2.05], [-.30, 1.72]], [.16, .8, [-1.38, 2.30], [-1.42, 2.05], [-1.38, 1.72]], [.15, .7, [-1.1, 2.12], [-.4, 2.10], [.5, 2.12], [1.0, 2.36], [1.75, 2.30]],
  [.10, .6, [-.88, 1.75], [-.88, 1.0], [-.62, .66], [-.42, .44]], [.10, .6, [.80, 1.78], [.81, .95], [.66, .62], [.44, .40]], [.11, .35, [-.44, -.30], [-.66, -.34]], [.11, .35, [.10, -.44], [.04, -.72]], [.11, .35, [.42, -.30], [.74, -.42]], [.30, .45, [-.36, .0], [0, .02], [.36, .0]],
];
/* the bands as strips that the shader of the ruts draws (below). worn: how far it has come */
export function wornOf(g, worn) {
  const P = [], R = [], I = []; for (const [w, deep, ...C] of WORN) {
    const Q = []; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12)); for (let k = i > 1 ? 1 : 0; k <= n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } for (let k = 0; k < 3; k++) for (let i = 1; i < Q.length - 1; i++) Q[i] = [(Q[i - 1][0] + 2 * Q[i][0] + Q[i + 1][0]) / 4, (Q[i - 1][1] + 2 * Q[i][1] + Q[i + 1][1]) / 4];
    const at = P.length / 3; Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d, end = Math.min(1, Math.min(i, Q.length - 1 - i) / 2 + .15); for (const e of [-1, 0, 1]) { const x = q[0] + nx * e * w * (1 + .18 * (h1(i * 3 + e) - .5)), y = q[1] + ny * e * w; P.push(x, g(x, y) + .0035, y); R.push(e, i * .12, deep * worn * end); } if (i) for (const o of [0, 1]) { const k = at + i * 3 + o; I.push(k - 3, k - 2, k + 1, k - 3, k + 1, k); } });
  } return { P, R, I };
}
export function drawKerbs(B, g, S) {
  KERBING.forEach(([x, v], i) => { const k = S("s" + i); if (!S(i)) return; const y = g(x, v), e0 = x > .9 ? -1 : 1; for (const e of [0, 1]) B.box(x, y - .006 + e * .0300, v + (e ? .004 : -.003), .0128, .0302, .448, { m: M.BARE, c: e ? "#e0bd86" : "#d2ab70", ao: 1 }); for (const z of [-.205, .205]) B.box(x + .0135 * e0, y - .02, v + z, .0135, .02 + mix(.122, .084, k), .0135, { ...OAK, taper: .002 }); });
}
export function drawShed(B, g, S) {
  const { x0, x1, y0, y1, back, front } = SHED, H = [back, back, front, front], at = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]], top = (i) => g(...at[i]) + H[i];
  at.forEach(([x, y], i) => {
    const k = S("post" + i), go = S("drag" + i); if (!S("lay") || S.away?.(i)) return; const [lx, ly] = SHED.lay[i], side = i % 2 ? 1 : -1;
    if (k <= 0) { /* it lies, or is drawn along by its end by him who walks before it */ const q = S.trail?.(i), e = soft(go), hx = q ? q[0] : mix(lx + side * POLE / 2, x, e), hy = q ? q[1] : mix(ly, y, e), ux = q ? q[2] : -side, uy = q ? q[3] : 0, up = .11 * Math.min(1, go * 6), L = POLE * .97; B.log([hx, g(hx, hy) + .012 + up, hy], [hx + ux * L, g(hx + ux * L, hy + uy * L) + .012, hy + uy * L], .0108, { c: BARK, end: "#d2a266" }); return; }
    const up = soft(clamp(k / .42)), deep = soft(clamp((k - .42) / .58)), a = up * PI / 2, L = POLE, out = (L - H[i]) * deep, ux = i % 2 ? -1 : 1; /* up from the side on which it lay, and down again to it */ B.log([x, g(x, y) + .012 - out, y], [x + Math.cos(a) * L * ux, g(x, y) + .012 + Math.sin(a) * L - out, y], .0108, { c: BARK, end: "#d2a266" }); if (k < .42) return; B.fine(() => B.box(x, g(x, y) - .004, y, .05, .010, .05, { m: M.SOIL, c: "#6b5238", ao: 1, taper: .014 })); });
  if (S("roll") && S("pull") <= 0) bolt(B, (x0 + x1) / 2 - .36, (x0 + x1) / 2 + .36, g(0, y0 - .06) + .034, y0 - .06, .030, COVER);
  const d = soft(S("pull")), X0 = x0 - .055, X1 = x1 + .055, L = y1 - y0 + .11;
  if (d > 0) { /* it lies behind the back posts and is drawn up over them to the front */
    const rows = [], n = B.lod ? 5 : 9, m = B.lod ? 4 : 8, len = L + .15, tie = S("tie0"), tie1 = S("tie1"); for (let i = 0; i <= n; i++) { const e = len * i / n, p = e - (1 - d) * len, r = []; for (let j = 0; j <= m; j++) { const u = j / m, x = mix(X0, X1, u), gy = g(x, y0 - .07); let y, z; if (p < 0) { z = y0 - .075 - .05 * Math.abs(Math.sin(p * 30)); y = gy + .012 + .018 * Math.abs(Math.cos(p * 30)); } else if (p < .15) { z = y0 - .06; y = gy + mix(back - .135, back + .012, p / .15) * clamp(p / .02); } else { const t = (p - .15) / L; z = mix(y0 - .05, y1 + .06, t); y = mix(top(0), top(2), t) * (1 - u) + mix(top(1), top(3), t) * u + .013 - .034 * Math.sin(PI * t) * (.35 + .65 * Math.sin(PI * u)) - (t > .96 ? .012 * (1 - mix(tie, tie1, u)) : 0); } r.push([x, y, z]); } rows.push(r); } sheet(B, rows, COVER, { tones: [1, .97, 1.02, .96], sway: .05, free: (a) => a * a });
    if (S("lines") > 0 && S("lines") < 1) for (const x of [x0 + .10, x1 - .10]) { const e = rows[n][x < 0 ? 1 : m - 1]; B.bar(e, [x, g(x, y1 + .22) + .19, y1 + .20], .006, ROPE); B.bar([x, g(x, y1 + .22) + .19, y1 + .20], [x + .03, g(x, y1 + .3) + .01, y1 + .26], .006, ROPE); } }
  for (const [n, i, e] of [["tie0", 2, -1], ["tie1", 3, 1]]) { const k = S(n); if (!k) continue; const [x, y] = at[i], X = x + e * .20, Y = y + .16; B.bar([x, top(i) - .01, y], [mix(x, X, k), mix(top(i) - .06, g(X, Y) + .012, k), mix(y, Y, k)], .006, ROPE); if (k > .7) B.bar([X, g(X, Y) + .030, Y], [X - e * .01, g(X, Y) - .01, Y - .008], .012, ASH); for (const d2 of [0, .008]) B.fine(() => B.ring(x, top(i) - .02 - d2, y, .0125, .003, 7, ROPE)); }
}

/* ---------- the fire ---------- */
export function drawFire(B, g, S) {
  const y = g(0, 0); let any = 0;
  for (let i = 0; i < 8; i++) { if (!S("stone" + i)) continue; any++; const a = PI + i * PI / 4, x = Math.sin(a) * RING, z = Math.cos(a) * RING, k = .88 + .22 * h1(i + 3); B.at(x, g(x, z) - .006, z, a + .3 * (h1(i) - .5), () => B.box(0, 0, 0, .078 * k, .046 * k, .064 * k, { m: M.RUBBLE, c: tone("#b9ae99", .86 + .22 * h1(i * 5)), ao: 1, taper: .010 })); }
  const ash = S("ash"); if (any > 5 || S("wood0") || ash > 0) B.disc(0, y + .006, 0, .115 * (ash || 1), 9, { m: M.SOIL, c: S("smoke") || ash ? "#4a4038" : "#8a7350", ao: 1 });
  for (let j = 0; j < 3; j++) if (S("wood" + j)) for (let i = 0; i < 3; i++) { const a = (j * 3 + i) * 2.4, r = .085 - .010 * j, t = .030 - .006 * j; B.log([Math.sin(a) * r, y + .006, Math.cos(a) * r], [-Math.sin(a) * t, y + .078 + .018 * j, -Math.cos(a) * t], .0105 + .003 * h1(j * 3 + i), { c: ["#6d5238", "#7d5f41", "#5e4732"][i], end: "#b98d58" }); }
  const lit = S("lit"); if (S("smoke") > .6) B.blob(0, y + .034, 0, .040 + .016 * lit, { m: M.GLOW, c: lit ? "#ff7a2a" : "#a8481c", sq: .6 });
  if (S("smoke") >= 1) B.smoke(0, y + .22, 0, lit ? .9 : .6); if (lit > .25) { B.flame(0, y + .066, 0, .50); B.light(0, y + .15, 0, 4.4, 1.1); }
}
/* ---------- the banner and the torches ---------- */
export const BANNER_H = .62; /* not two and a half times as high as he who carries it */
/* the pole from its foot, leaning by so much from upright along +x, and its cloth, which hangs when it leans and flies when it stands */
export function drawStandard(B, lean, foot = 0) {
  const X = Math.sin(lean), Y = Math.cos(lean), at = (r, o = 0) => [X * r + Y * o, foot + Y * r - X * o, 0], H = BANNER_H, n = B.lod ? 3 : 6, fly = clamp(1 - Math.abs(lean) * 1.3); B.bar(at(0), at(H), .0125, { m: M.PLANK, c: "#6b4a30", ao: 1 }); B.bar(at(H), at(H + .030), .015, { m: M.METAL, c: "#c79a3c", ao: 1 });
  const rows = []; for (let i = 0; i <= n; i++) { const e = i / n, w = .225 * e, drop = mix(.13 * e, .008 * Math.sin(e * 5), fly), r = []; for (const v of [0, .5, 1]) { const p = at(H - .018 - v * .142 * (1 - .25 * e)); r.push([p[0] + mix(w * .28, w, fly), p[1] - drop, .011 * Math.sin(e * 6 + v)]); } rows.push(r); } sheet(B, rows, GREEN, { sway: .55, free: (a) => a });
  /* on it a flame, and the sword that stands in it */
  const on = (e, v) => { const i = Math.min(n - 1, Math.floor(e * n)), k = e * n - i, A = rows[i], C = rows[i + 1], p = v * 2, j = Math.min(1, Math.floor(p)), q = p - j, f = (R) => R[j].map((x, d) => mix(x, R[j + 1][d], q)); const a = f(A), b = f(C); return a.map((x, d) => mix(x, b[d], k)); };
  const shape = (P, c, lift) => { for (const s of [1, -1]) { const q = P.map(([e, v]) => { const p = on(e, v); return [p[0], p[1], p[2] + s * lift]; }); B.poly(s > 0 ? q.slice().reverse() : q, { m: M.CLOTH, c, ao: 1, uv: q.map((p) => [2 + p[0], 2 + p[1]]), cloth: P.map(([e]) => .55 * e) }); } };
  for (const P of [[[.30, .80], [.44, .97], [.60, .80], [.585, .55]], [[.30, .80], [.585, .55], [.50, .34], [.37, .55]], [[.33, .72], [.37, .55], [.335, .38], [.29, .60]], [[.585, .55], [.60, .80], [.655, .62], [.60, .42]]]) shape(P, GOLD, .0045); shape([[.435, .90], [.465, .90], [.462, .22], [.438, .22]], "#f4ecd8", .007); shape([[.438, .22], [.462, .22], [.45, .10], [.45, .10]], "#f4ecd8", .007); shape([[.385, .715], [.515, .715], [.515, .755], [.385, .755]], "#8a5a1e", .008);
}
export const CARRIED = .42; /* how far he leans it on the way */
export function drawBanner(B, g, S) {
  const [x, z] = BANNER, y = g(x, z), hole = S("hole"), up = soft(S("up")), fast = S("fast");
  if (hole > 0) { B.disc(x, y + .004, z, .030 * Math.min(1, hole * 3), 8, { m: M.SOIL, c: "#4b3826", ao: 1 }); if (fast < 1 || !B.lod) B.at(x + .075, y, z - .05, .4, () => B.blob(0, 0, 0, .014 + .030 * hole * (1 - .6 * fast), { m: M.SOIL, c: "#7a5f40", sq: .55, half: 1, seed: 2 })); }
  if (S("set") > 0) B.at(x, y - .05 * soft(S("set")), z, 0, () => drawStandard(B, -CARRIED * (1 - up) - .5 * Math.sin(soft(S("set")) * PI) * 0)); if (fast > 0) for (let i = 0; i < 4; i++) if (fast > i / 4) B.at(x + Math.sin(i * 1.6) * .032, y - .004, z + Math.cos(i * 1.6) * .032, i, () => B.box(0, 0, 0, .034, .028, .030, { m: M.RUBBLE, c: "#a89d88", ao: 1, taper: .006 }));
}
export function drawTorches(B, g, S) {
  TORCHES.forEach(([x, z], k) => { const d = S("in" + k); if (!d) return; const y = g(x, z), h = mix(.29, .245, soft(d)); B.at(x, y, z, 0, () => { B.bar([0, -.03, 0], [.006 * (1 - d), h, 0], .013, { m: M.PLANK, c: "#5b412b", ao: 1 }); B.lathe(.0, 0, [[.008, h - .008], [.016, h + .008], [.015, h + .030], [.007, h + .038]], 7, { m: M.CLOTH, c: "#4d4032", ao: 1 }); if (S("lit" + k) > .2) { B.blob(0, h + .024, 0, .016, { m: M.GLOW, c: "#ff8a32", sq: 1.2 }); B.flame(0, h + .034, 0, .20); B.light(0, h, 0, 3.4, 1); } }); });
}

/* ---------- the wagons ---------- */
const plank = (B, x, y, z, w, h, d, c, o = {}) => B.box(x, y, z, w, h, d, { m: M.PLANK, c, ao: 1, ...o });
/* the pole between the two horses, and the bar their traces are made fast to */
const shaft = (B, len) => { B.bar([0, .080, len - .03], [0, .150, len + HITCH.v + .22], .016, DARK); B.bar([-.17, .118, len + .10], [.17, .118, len + .10], .013, DARK); };
const axle = (B, v, w, r) => { B.bar([-w, r, v], [w, r, v], .020, DARK); B.fine(() => B.box(0, r, v, w * 1.5, .026, .034, OAK)); };
const HOOPS = [-.30, -.10, .10], CL = .35, CW = .135, hoop = (i, n, z, k = 1) => { const a = PI * i / n; return [Math.cos(a) * (CW - .006) * k, .182 + Math.sin(a) * .150 * k, z]; };
/* the cover of the second wagon. back: how far it has been thrown forward */
export function drawHood(B, back = 0) {
  if (back >= 1) { B.at(0, .190, .165, 0, () => { for (const i of [0, 1, 2]) B.box(0, i * .019, 0, .235 - i * .012, .021, .105 - i * .01, { m: M.CLOTH, c: tone(COVER, 1 - i * .03), ao: 1 }); }); return; }
  const z0 = mix(-CL - .015, .10, soft(back)), z1 = .135, n = B.lod ? 6 : 10, m = B.lod ? 3 : 7, rows = []; for (let i = 0; i <= n; i++) { const r = []; for (let j = 0; j <= m; j++) { const t = j / m, z = mix(z0, z1, t), p = hoop(i, n, z, 1.02 + .05 * back * Math.abs(Math.sin(j * 2.2)) - .035 * (1 - back) * Math.abs(Math.sin((z + .30) / .20 * PI))); r.push(p); } rows.push(r); } sheet(B, rows, COVER, { tones: [1, .97, 1.02], out: 1 });
}
const half = (k) => Math.hypot(TENTS[k].w / 2 + .022, TENTS[k].h + .012) / 2;
const roll = (B, k) => { const c = CANVAS[k], e = half(k) / 2; bolt(B, -e, e, 0, 0, .054, c); B.fine(() => { for (const x of [-.07, .07]) B.ring(x, 0, 0, .056, .0045, 9, { ...ROPE, up: 1 }); for (const s of [-1, 1]) B.ring(s * (e + .0005), 0, 0, .030, .003, 8, { m: M.CLOTH, c: tone(c, .7), up: 1 }); }); };
/* a ring that stands across x */
const across = (fn) => (B) => B.at(0, 0, 0, PI / 2, () => fn(B));
/* The two smaller wagons are put together from the very pieces they are taken apart into (camp-breaking.js, PIECES) */
const BITS = {
  cb_floor: (B) => plank(B, 0, 0, 0, .0288, .016, CL * 2, "#8a6442", { bottom: 1 }), cb_side: (B) => plank(B, 0, 0, 0, .0125, .037, CL * 2, "#7f5b3a", { bottom: 1 }),
  cb_front: (B) => plank(B, 0, 0, 0, CW * 2, .070, .012, "#7a5636", { bottom: 1 }), cb_tail: (B) => plank(B, 0, 0, 0, CW * 2, .030, .012, "#7a5636", { bottom: 1 }), cb_seat: (B) => plank(B, 0, 0, 0, CW * 2 + .02, .014, .085, "#9a7650", { bottom: 1 }),
  cb_stake: (B) => B.box(0, 0, 0, .010, .112, .016, { ...DARK, bottom: 1 }), cb_iron: (B) => B.box(0, 0, 0, .007, .078, .030, { ...IRON, bottom: 1 }), cb_hoop(B) { let a = null; const n = B.lod ? 6 : 8; for (let i = 0; i <= n; i++) { const p = hoop(i, n, 0, .97); if (a) B.bar(a, p, .008, ASH); a = p; } },
  cb_axle: (B) => { B.bar([-.158, 0, 0], [.158, 0, 0], .020, DARK); B.fine(() => B.box(0, 0, 0, .237, .026, .034, OAK)); }, cb_pole: (B) => shaft(B, CL),
  cb_bed: (B) => plank(B, 0, 0, 0, .264, .016, .70, "#856345", { bottom: 1 }), cb_end: (B) => plank(B, 0, 0, 0, .264, .060, .014, "#614734", { bottom: 1 }), cb_straps(B) { for (const s of [-1, 1]) for (const v of [-.30, 0, .30]) B.box(s * .143, 0, v, .010, .100, .020, { ...IRON, bottom: 1 }); },
  /* a wheel that leans against something: its foot on the ground, its head to +z */
  cb_lean(B) { const R = .074, n = B.lod ? 8 : 14, t = .32, P = (a, r) => [Math.cos(a) * r, R * Math.cos(t) + Math.sin(a) * r * Math.cos(t) + .006, Math.sin(a) * r * Math.sin(t) * 1 + R * Math.sin(t)], W = { m: M.PLANK, c: "#5b412b", ao: 1 }; for (let i = 0; i < n; i++) B.bar(P(i / n * 2 * PI, R - .004), P((i + 1) / n * 2 * PI, R - .004), .0135, W); for (let i = 0; i < 4; i++) { const a = i * PI / 4; B.bar(P(a, R - .012), P(a + PI, R - .012), .0095, { ...W, c: i ? "#6a4c33" : "#94704a" }); } B.fine(() => { const q = P(0, 0); B.box(q[0], q[1] - .013, q[2], .026, .026, .030, IRON); }); },
};
const whole = (B, w) => { for (const [kit, , u, v, h] of PIECES[w]) B.at(u, h, v, 0, () => BITS[kit](B)); };
export const CAMP_KITS = {
  camp_wain(B) { const L = PARK[0].len, W = .150; for (const s of [-1, 1]) B.bar([s * .085, .100, -L], [s * .085, .100, L], .026, OAK); plank(B, 0, .112, 0, .26, .014, L * 2 - .03, "#8f6a47", { bottom: 1 }); for (const v of [-.735, -.268, .262, .735]) { plank(B, 0, .124, v, W * 2 + .012, .014, .026, "#92623b"); for (const s of [-1, 1]) { B.box(s * (W + .008), .095, v, .014, .255, .018, { ...OAK, c: "#805434", taper: .001 }); B.fine(() => B.box(s * (W + .008), .318, v, .018, .014, .022, IRON)); } } axle(B, -.50, .175, .080); axle(B, .50, .175, .080); shaft(B, L); B.fine(() => { for (const s of [-1, 1]) for (const v of [-.735, .735]) B.box(s * .085, .088, v, .034, .030, .020, IRON); }); },
  camp_cover: (B) => whole(B, 1), camp_tumbril: (B) => whole(B, 2), ...BITS,
  /* turned by the ground it has covered (the third number of its instance is the angle) */
  millSpinCampWheel(B) { const R = .074, n = B.lod ? 8 : 14, k = { m: M.PLANK, c: "#5b412b" }; B.ring(0, 0, 0, R - .008, .0090, n, { ...k, up: 1 }); for (let i = 0; i < 4; i++) { const a = i * PI / 4; B.bar([Math.cos(a) * (R - .012), Math.sin(a) * (R - .012), 0], [-Math.cos(a) * (R - .012), -Math.sin(a) * (R - .012), 0], .0095, { m: M.PLANK, c: i ? "#6a4c33" : "#94704a" }); } B.box(0, -.013, 0, .026, .026, .036, IRON); },
  /* a board that can be stood on end, about its middle: the same third number is how far */
  millSpinBoard: (B) => B.at(0, -.0063, 0, PI / 2, () => YARD_KITS.ys_plank(B)),
  camp_hood: (B) => drawHood(B, 0), camp_fold: (B) => drawHood(B, 1),
  camp_roll0: across((B) => roll(B, 0)), camp_roll1: across((B) => roll(B, 1)), camp_roll2: across((B) => roll(B, 2)), camp_rollhood: across((B) => bolt(B, -.30, .30, 0, 0, .032, COVER)),
  /* ten measures of corn, tied at the neck */
  camp_sack(B) { const C = "#c9b081"; B.blob(0, .036, 0, .054, { m: M.CLOTH, c: C, sq: .70, bump: .10, seed: 3 }); B.cone(.030, .052, .006, .020, .040, 6, { m: M.CLOTH, c: tone(C, .93) }); B.fine(() => B.ring(.030, .070, .006, .011, .0035, 7, ROPE)); },
  camp_torch(B) { B.bar([0, -.13, 0], [0, .13, 0], .013, DARK); B.lathe(0, 0, [[.008, .122], [.016, .138], [.015, .160], [.007, .168]], 7, { m: M.CLOTH, c: "#4d4032", ao: 1 }); },
  camp_standard: (B) => drawStandard(B, 0),
  /* what a horse wears to draw: the padded collar, a strap over its back, and the two traces to the bar behind it. Measured for a horse as large as these (HITCH) */
  camp_collar(B) { const C = { m: M.CLOTH, c: "#5a3a22", ao: 1 }, n = 9; for (let i = 0; i < n; i++) { const a = -2.6 + i * 5.2 / (n - 1), b = -2.6 + (i + 1) * 5.2 / (n - 1); if (i < n - 1) B.bar([Math.sin(a) * .050, .200 + Math.cos(a) * .066, .118 - Math.cos(a) * .018], [Math.sin(b) * .050, .200 + Math.cos(b) * .066, .118 - Math.cos(b) * .018], .022, C); } for (const s of [-1, 1]) B.bar([s * .050, .190, .110], [s * .046, .118, -HITCH.v + .10], .0065, { m: M.BARE, c: "#3f2c1c", ao: 1 }); for (const s of [-1, 1]) B.bar([0, .262, -.02], [s * .056, .175, -.02], .008, { m: M.BARE, c: "#3f2c1c", ao: 1 }); },
  camp_skid(B) { B.log([0, 0, -.27], [0, 0, .27], .0125, { c: "#8a6a4c", end: "#d2a266" }); },
  camp_stick(B) { B.log([0, 0, -.11], [.012, .006, .10], .0105, { c: "#6d5238", end: "#b98d58" }); },
};
export const WHEELS = [[[-.50, .176], [.50, .176]], [[-.22, .160], [.22, .160]], [[-.22, .160], [.22, .160]]], WHEEL_R = [.080, .074, .074];
/* where the rolls ride, on the load of the second wagon: across, along, up */
export const ROLLS = [[-.062, -.02, .262], [.062, -.02, .262], [0, -.02, .340]], TORCH_AT = [[-.105, .02, .205], [.105, .02, .205]];

/* ---------- the poles the timber rolls down on ---------- */
/* Four of them hang along the side of the long wagon. They are laid against it, two before each stack, its foot at the stack or at the handcart; and when it is empty they are hung up again. top, foot: [how high, how far out] of each pair; k: how far
   it is laid on, 0 to 1 */
export function drawSkids(B, g, pairs) {
  const X = PARK[0].x - .178; let n = 0; for (const { at, k, top, foot } of pairs) for (const y of at) {
    const i = n++, mid = (at[0] + at[1]) / 2, e = soft(k), L = .54, hang = [[X, .150 + (i % 2) * .030, mid - L / 2], [X, .150 + (i % 2) * .030, mid + L / 2]], run = Math.hypot(SKID.from - foot[1], top - foot[0]) || 1, ux = (SKID.from - foot[1]) / run, uy = (top - foot[0]) / run, on = [[foot[1], foot[0], y], [foot[1] + ux * L, foot[0] + uy * L, y]];
    const P = hang.map((p, j) => [mix(p[0], on[j][0], e) - .10 * Math.sin(e * PI), mix(p[1], on[j][1], e) + .05 * Math.sin(e * PI), mix(p[2], on[j][2], e)]); B.log(P[0].map((v, j) => (j === 1 ? v + g(P[0][0], P[0][2]) : v)), P[1].map((v, j) => (j === 1 ? v + g(P[0][0], P[0][2]) : v)), .0125, { c: "#9a7650", end: "#d2a266" });
  }
}

/* ---------- two shallow tracks of pressed earth behind every wagon ---------- */
/* way: [[x, y], ...] in the camp's measure; half: half its track; deep(s): how deep it has gone in after s tiles, 0 to 1. Two corners on either side of each wheel's line: [x, height, y] and [across -1 to 1, along, depth], and how far along each row is */
export function rutsOf(g, way, half, deep) {
  const P = [], R = [], I = [], at = []; let s = 0; const W = .042;
  for (let i = 0; i < way.length; i++) { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d; if (i) s += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); at.push(s);
    for (const q of [-1, 1]) for (const e of [-1, 1]) { const o = q * half + e * W, x = way[i][0] + nx * o, y = way[i][1] + ny * o; P.push(x, g(x, y) + .004, y); R.push(e, s, deep(s)); }
    if (i) { const k = i * 4; for (const q of [0, 2]) I.push(k - 4 + q, k - 3 + q, k + 1 + q, k - 4 + q, k + 1 + q, k + q); } }
  return { P, R, I, at };
}
/* drawn on the grass and not over it: broken where the ground is hard, soft at the edges, the grass still lying in it */
export const RUT_VERT = /* glsl */`uniform mat4 projectionMatrix, viewMatrix; in vec3 position; in vec3 aR; uniform vec3 uAt; out vec3 vW, vR; void main(){ vW=position+uAt; vR=aR; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
export const RUT_FRAG = /* glsl */`in vec3 vW, vR; out vec4 o; void main(){ float n=texture(tNoise,vW.xz*.55).g, m=texture(tNoise,vW.xz*2.3).r, f=texture(tNoise,vW.xz*7.).g; float e=1.-smoothstep(.10,1.,abs(vR.x)+(m-.5)*.55); float k=e*smoothstep(.34,.70,n*.6+m*.25+vR.z*.55)*(.30+.42*vR.z); if(k<.01) discard;
  vec3 c=mix(vec3(.215,.175,.085),vec3(.150,.105,.062),clamp(vR.z*.8+(f-.5)*.5,0.,1.))*(.82+.36*f); vec3 r=lit(c,vec3(0.,1.,0.),vW+vec3(0.,.01,0.),1.-.22*e*vR.z,0.,.25); o=vec4(finish(r,vW,0.),k); }`;

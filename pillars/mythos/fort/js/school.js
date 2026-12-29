/* The school (CF-CIVIC-02, after Neon sheets school-lv1, school-lv3, school-lv5):
   3 by 2 footprint (|x| <= 1.47, |z| <= 0.97), front facing +z.
   Five distinct, strictly monotonic architectural grades:
     1. Parish Grammar Schoolhouse (half-timbered, wood shingles, bell-cote, porch, chalkboard, firewood lean-to, blossoming tree)
     2. Half-Timbered Schoolhouse with Cross-Wing (jettied loft, slate roof, dormers, enclosed belfry, chimney, easel, stone curbs)
     3. Red-Brick Tudor Collegiate Grammar School (U-court, red brick, limestone quoins, mullioned bays, terracotta roofs, copper bell cupola)
     4. Brick & Stone Academy with Cloister Porch (arched stone cloister, crenellated bays, stepped gable coping, slate roofs, sundial)
     5. Gothic Limestone & Slate Collegiate Academy (west gatehouse tower, east chapel w/ jewel rose window & buttresses, central cloister,
        rear observatory turret, slender clock tower with live B.clocks dials, bronze armillary fountain)
   Front courtyard keeps WORK.school ([-0.5, 0.5], [-0.15, 0.42], [-0.05, 0.62], [0.1, 0.48]) unobstructed at y in [0.06, 0.23]. */

import { MAT as M, tone } from "./build.js";
import { BIG } from "./big.js";
import { lamp as wallLamp } from "./lamps.js";
import { prism, rim, buttress } from "./wonderkit.js";
import { beam, framed, quoins, TIM, TIM2 } from "./gaming.js";

const PI = Math.PI, HP = PI / 2, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const ST = 0.34;
const h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- material helpers (always explicit m) ---------- */
const PLK = (c, ao = 1) => ({ m: M.PLANK, c, ao });
const LOG = (c, ao = 1) => ({ m: M.LOG, c, ao });
const ASH = (c = "#cfc3aa", ao = 1) => ({ m: M.ASHLAR, c, ao });
const RUB = (c = "#9d9382", ao = 1) => ({ m: M.RUBBLE, c, ao });
const BRK = (c = "#9f5039", ao = 1) => ({ m: M.BRICK, c, ao });
const PLS = (c = "#e7dcc0", ao = 1) => ({ m: M.PLASTER, c, ao });
const TIL = (c = "#a65033", ao = 1) => ({ m: M.TILE, c, ao });
const SLT = (c = "#4e5c6e", ao = 1) => ({ m: M.SLATE, c, ao });
const MET = (c = "#3d3a37", ao = 1) => ({ m: M.METAL, c, ao });
const CLO = (c = "#8f2f2a", ao = 1) => ({ m: M.CLOTH, c, ao });
const FLG = (c = "#a89f8d", ao = 1) => ({ m: M.FLAG, c, ao });
const LEF = (c = "#4f7438", ao = 1) => ({ m: M.LEAF, c, ao });
const SOL = (c = "#6c6348", ao = 1) => ({ m: M.SOIL, c, ao });

const GOLD = MET("#d8aa3f"), BRONZE = MET("#b98a4a"), IRON = MET("#3c3b40"), COPPER = MET("#4d8d7c");
const DARK_CAV = CLO("#1a1512", 0.7);
const GLASS_WARM = ["#e3a84a", "#d69238", "#ecc064", "#c88635"];
const GLASS_JEWEL = ["#2a55b8", "#b9303c", "#d89f38", "#2d8a5a", "#6e42a4", "#3d82b0"];

/* ---------- clean primitives (no B.blob, no wonderkit.pinnacle) ---------- */
function knob(B, x, y, z, r, h, o, n = 6) {
  const s = B.lod === 2 ? 5 : B.lod ? Math.max(5, Math.round(n * 0.8)) : n;
  B.lathe(x, z, [[Math.max(0.003, r * 0.5), y], [r, y + h * 0.45], [0, y + h]], s, o);
}

/* glowing M.GLASS window pane with explicit win id & optional flat mullions */
function glassPane(B, x, y, z, w, h, c = "#d99e46", o = {}) {
  const id = 1 + (B.win++ % 250);
  const g = { m: M.GLASS, c, ao: 1, win: id, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] };
  B.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], g);
  if (o.mullions && B.lod === 0) {
    const fm = o.frame || PLK("#4a3626"), t = o.mt || 0.006, mx = o.mx || 2, my = o.my || 2, zm = z + 0.004;
    for (let i = 1; i < mx; i++) {
      const u = x - w / 2 + w * i / mx;
      B.poly([[u - t / 2, y, zm], [u + t / 2, y, zm], [u + t / 2, y + h, zm], [u - t / 2, y + h, zm]], fm);
    }
    for (let j = 1; j < my; j++) {
      const v = y + h * j / my;
      B.poly([[x - w / 2, v - t / 2, zm], [x + w / 2, v - t / 2, zm], [x + w / 2, v + t / 2, zm], [x - w / 2, v + t / 2, zm]], fm);
    }
  }
}

/* casement window with timber/stone frame, sill, optional open shutters, hood & flowerbox */
function casement(B, w, h, o = {}) {
  const fm = o.frame || PLK("#523a25"), c = o.glass || GLASS_WARM[Math.abs(o.seed || 0) % GLASS_WARM.length];
  if (B.lod === 2) { glassPane(B, 0, 0, 0.010, w, h, c); return; }
  glassPane(B, 0, 0, 0.010, w, h, c, { mullions: !o.plain, frame: fm, mx: o.mx || 2, my: o.my || 3, mt: 0.006 });
  B.mid(() => {
    const e = o.trim || 0.016, z = 0.011;
    B.box(0, h, z, w + e * 2.2, e, 0.024, { ...fm, skip: "nb" });
    for (const s of [-1, 1]) B.box(s * (w / 2 + e / 2), -0.004, z, e, h + 0.006, 0.022, { ...fm, skip: "nb" });
    B.box(0, -0.018, z + 0.006, w + e * 2.6, 0.018, 0.036, { ...(o.sill || ASH("#b8ae99")), skip: "nb" });
    if (o.hood) B.box(0, h + e + 0.002, z + 0.012, w + e * 3.0, 0.018, 0.044, { ...(o.sill || fm), c: tone((o.sill || fm).c, 1.06), skip: "nb" });
  });
  if (o.transom) B.fine(() => {
    for (const s of [-1, 1]) B.box(s * (w * 0.42), -0.034, 0.018, 0.020, 0.020, 0.026, o.sill || fm);
    B.box(0, h + 0.020, 0.020, w * 0.45, 0.022, 0.026, ASH(tone((o.sill || fm).c, 1.10)));
  });
  if (o.shut) B.fine(() => {
    const sw = w * 0.44, sh = h * 0.96, sc = PLK(o.shut);
    for (const s of [-1, 1]) {
      B.at(s * (w / 2 + 0.018), 0.004, 0.018, s * 0.36, () => {
        B.box(s * sw / 2, 0, 0, sw, sh, 0.012, sc);
        for (const v of [sh * 0.22, sh * 0.78]) B.box(s * sw / 2, v, 0.007, sw * 0.86, 0.012, 0.005, { ...PLK(tone(o.shut, 0.78)), skip: "nb" });
      });
    }
  });
  if (o.flowerbox) B.fine(() => {
    const bx = w + 0.05;
    B.box(0, -0.048, 0.036, bx, 0.032, 0.046, PLK("#664830"));
    B.box(0, -0.018, 0.036, bx - 0.012, 0.008, 0.034, SOL("#4b3928"));
    const n = Math.max(3, Math.round(bx / 0.052));
    for (let i = 0; i < n; i++) {
      const u = -bx * 0.36 + i * (bx * 0.72) / Math.max(1, n - 1);
      B.at(u, 0, 0.036, i * 0.8, () => {
        prism(B, 5, [[0.014, -0.012], [0.020, 0.008], [0, 0.026]], LEF(i % 2 ? "#4a7335" : "#5e8942"));
        if (i % 2 === 0) prism(B, 4, [[0.007, 0.016], [0.011, 0.024], [0, 0.032]], CLO(i % 4 ? "#d46a64" : "#e3bd56"));
      });
    }
  });
}

/* clean pointed arch polygon without redundant collinear jamb midpoint */
function cleanOgive(w, h, n = 3, k = 0.92) {
  const r = w * k, cx = r - w / 2, pk = Math.sqrt(Math.max(1e-4, r * r - cx * cx));
  const s = Math.max(0.04, h - pk), top = Math.acos(cx / r), pts = [[-w / 2, 0]];
  for (let i = 0; i <= n; i++) {
    const a = PI - top * i / n;
    pts.push([cx + cos(a) * r, s + sin(a) * r]);
  }
  for (let i = n - 1; i >= 0; i--) pts.push([-pts[i + 1][0], pts[i + 1][1]]);
  pts.push([w / 2, 0]);
  return { pts, s, pk };
}

/* arched Tudor/Gothic doorway with cut-stone surround and oak studded door */
function archDoor(B, w, h, stone, woodC = "#523520", o = {}) {
  const arch = o.pointed ? cleanOgive(w, h, B.lod ? 2 : 3, 0.92) : (() => {
    const n = B.lod ? 4 : 6, r = Math.min(w * 0.48, h * 0.36), ys = h - r, pts = [[-w / 2, 0]];
    for (let i = 0; i <= n; i++) { const a = PI - PI * i / n; pts.push([cos(a) * (w / 2), ys + sin(a) * r]); }
    pts.push([w / 2, 0]); return { pts, s: ys, pk: r };
  })();
  const P = arch.pts, filled = P.slice().reverse().map(([a, b]) => [a, b, 0.008]);
  B.poly(filled, { ...PLK(woodC), uv: filled.map((q) => [q[0] * 1.4, q[1] * 1.4]) });
  if (B.lod === 2) return;
  B.mid(() => {
    rim(B, P, o.rim || 0.022, o.deep || 0.020, 0.002, stone);
    if (o.hood) B.fine(() => rim(B, P.map(([a, b]) => [a * 1.14, b * 1.06]), 0.015, 0.028, 0.002, { ...stone, c: tone(stone.c, 1.06) }));
  });
  B.fine(() => {
    B.poly([[-0.004, 0.006, 0.012], [0.004, 0.006, 0.012], [0.004, arch.s + 0.02, 0.012], [-0.004, arch.s + 0.02, 0.012]], PLK("#2c1c12"));
    for (const v of [h * 0.22, h * 0.56]) {
      B.poly([[-w * 0.44, v, 0.012], [w * 0.44, v, 0.012], [w * 0.44, v + 0.012, 0.012], [-w * 0.44, v + 0.012, 0.012]], IRON);
    }
    for (const q of [-1, 1]) {
      B.poly([[q * 0.020 - 0.009, h * 0.36, 0.014], [q * 0.020 + 0.009, h * 0.36, 0.014], [q * 0.020 + 0.009, h * 0.39, 0.014], [q * 0.020 - 0.009, h * 0.39, 0.014]], GOLD);
      /* gothic hinge bolts */
      for (const v of [h * 0.226, h * 0.566]) B.box(q * w * 0.34, v - 0.006, 0.014, 0.012, 0.012, 0.006, IRON);
    }
    if (o.step !== 0) B.box(0, -0.02, 0.045, w + 0.12, 0.024, 0.09, { ...stone, skip: "b" });
  });
}

/* compact Gothic pointed lancet window with true M.GLASS panes, win ids & zero degenerate tris */
function lancetGlass(B, w, h, stone, colors = GLASS_WARM, seed = 1, o = {}) {
  const { pts, s, pk } = cleanOgive(w, h, B.lod ? 2 : 3, 1.0);
  const z = 0.010, id = 1 + (B.win++ % 250);
  if (B.lod === 2) {
    B.poly([[-w / 2, 0, z], [w / 2, 0, z], [w / 2, s, z], [0, h, z], [-w / 2, s, z]], { m: M.GLASS, c: colors[seed % colors.length], ao: 1, win: id });
    return;
  }
  const bands = B.lod ? 2 : (o.bands || 3), two = o.lights !== undefined ? o.lights > 1 : w >= 0.15;
  for (let i = 0; i < bands; i++) {
    const y0 = s * i / bands, y1 = s * (i + 1) / bands;
    for (const q of two ? [-1, 1] : [0]) {
      const a = q < 0 ? -w / 2 : q > 0 ? 0 : -w / 2, b = q < 0 ? 0 : w / 2;
      B.poly([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], {
        m: M.GLASS, c: colors[(i + (q > 0 ? 1 : 0) + seed) % colors.length], ao: 1, win: 1 + (B.win++ % 250), uv: [[0, 0], [1, 0], [1, 1], [0, 1]],
      });
    }
  }
  const headPts = [[-w / 2, s, z], [w / 2, s, z], [w * 0.28, s + pk * 0.62, z], [0, h, z], [-w * 0.28, s + pk * 0.62, z]];
  B.poly(headPts, { m: M.GLASS, c: colors[(seed + 2) % colors.length], ao: 1, win: id, uv: headPts.map(([px, py]) => [px / w + 0.5, (py - s) / pk]) });
  B.mid(() => {
    const e = 0.018;
    B.box(-w / 2 - e / 2, 0, 0.011, e, s, 0.022, { ...stone, skip: "nb" });
    B.box(w / 2 + e / 2, 0, 0.011, e, s, 0.022, { ...stone, skip: "nb" });
    B.bar([-w / 2 - e * 0.6, s, 0.012], [0, h + e * 0.8, 0.012], e * 1.15, stone);
    B.bar([w / 2 + e * 0.6, s, 0.012], [0, h + e * 0.8, 0.012], e * 1.15, stone);
    if (two) B.box(0, 0, 0.014, 0.012, s + 0.006, 0.020, { ...stone, skip: "nb" });
    B.box(0, -0.016, 0.019, w + 0.056, 0.018, 0.040, { ...stone, c: tone(stone.c, 1.06), skip: "nb" });
  });
  B.fine(() => {
    /* drip-mold hood arch + carved finial + iron cames */
    B.bar([-w / 2 - 0.032, s + 0.004, 0.020], [0, h + 0.036, 0.020], 0.016, ASH(tone(stone.c, 1.08)));
    B.bar([w / 2 + 0.032, s + 0.004, 0.020], [0, h + 0.036, 0.020], 0.016, ASH(tone(stone.c, 1.08)));
    for (let i = 1; i <= bands; i++) {
      const vy = s * i / bands;
      B.poly([[-w / 2, vy - 0.003, z + 0.005], [w / 2, vy - 0.003, z + 0.005], [w / 2, vy + 0.003, z + 0.005], [-w / 2, vy + 0.003, z + 0.005]], IRON);
    }
    if (two) B.box(0, s * 0.50, z + 0.008, w, 0.010, 0.012, stone);
    if (o.rosette) {
      const r = w * 0.17, cy = s + pk * 0.34, q = [];
      for (let i = 0; i < 8; i++) { const a = -i / 8 * TAU; q.push([sin(a) * r, cy + cos(a) * r, z + 0.006]); }
      B.poly(q, { m: M.GLASS, c: "#f2c155", ao: 1, win: 1 + (B.win++ % 250), uv: q.map((p) => [p[0], p[1]]) });
      B.ring(0, cy, z + 0.009, r * 1.08, 0.006, 10, { ...stone, up: 1 });
    }
  });
  void pts;
}

/* glowing Gothic rose window — FIXED CCW winding so all 12 jewel petals shine toward +z! */
function roseWindow(B, R, stone) {
  const n = B.lod === 2 ? 8 : 12, st = TAU / n, idBase = 1 + (B.win++ % 250);
  if (B.lod === 2) {
    const p = [];
    for (let i = 0; i < 8; i++) { const a = -i / 8 * TAU; p.push([sin(a) * R, cos(a) * R, 0.012]); }
    B.poly(p, { m: M.GLASS, c: "#c9854a", ao: 1, win: idBase, uv: p.map((q) => [q[0] / R * 0.5 + 0.5, q[1] / R * 0.5 + 0.5]) });
    return;
  }
  const back = [];
  for (let i = 0; i < 16; i++) { const a = -i / 16 * TAU; back.push([sin(a) * R * 1.04, cos(a) * R * 1.04, 0.004]); }
  B.poly(back, { ...ASH(tone(stone.c, 0.52), 0.8), uv: back.map((q) => [q[0], q[1]]) });
  /* p is already CCW around +z (a0 < a1 => inner-left -> inner-right -> outer-right -> outer-tip -> outer-left) */
  for (let i = 0; i < n; i++) {
    const a0 = i * st - st * 0.36, a1 = i * st + st * 0.36, am = i * st;
    const p = [
      [sin(a0) * R * 0.24, cos(a0) * R * 0.24, 0.011],
      [sin(a1) * R * 0.24, cos(a1) * R * 0.24, 0.011],
      [sin(a1) * R * 0.80, cos(a1) * R * 0.80, 0.011],
      [sin(am) * R * 0.90, cos(am) * R * 0.90, 0.011],
      [sin(a0) * R * 0.80, cos(a0) * R * 0.80, 0.011],
    ];
    B.poly(p, { m: M.GLASS, c: GLASS_JEWEL[i % GLASS_JEWEL.length], ao: 1, win: 1 + (B.win++ % 250), uv: p.map((q) => [q[0] / R * 0.5 + 0.5, q[1] / R * 0.5 + 0.5]) });
    /* outer jewel trefoil medallion */
    B.fine(() => {
      const m = [];
      for (let k = 0; k < 6; k++) { const b = -k / 6 * TAU; m.push([sin(am) * R * 0.78 + sin(b) * R * 0.075, cos(am) * R * 0.78 + cos(b) * R * 0.075, 0.0135]); }
      B.poly(m, { m: M.GLASS, c: GLASS_JEWEL[(i + 2) % GLASS_JEWEL.length], ao: 1, win: 1 + (B.win++ % 250), uv: m.map((q) => [q[0] / R + 0.5, q[1] / R + 0.5]) });
    });
  }
  const eye = [];
  for (let i = 0; i < 8; i++) { const a = -i / 8 * TAU; eye.push([sin(a) * R * 0.20, cos(a) * R * 0.20, 0.014]); }
  B.poly(eye, { m: M.GLASS, c: "#f0b94a", ao: 1, win: idBase, uv: eye.map((q) => [q[0] / R + 0.5, q[1] / R + 0.5]) });
  const flatRing = (r0, r1, z, seg, mat) => {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, b = (i + 1) / seg * TAU;
      B.poly([[sin(a) * r0, cos(a) * r0, z], [sin(b) * r0, cos(b) * r0, z], [sin(b) * r1, cos(b) * r1, z], [sin(a) * r1, cos(a) * r1, z]], mat);
    }
  };
  B.mid(() => {
    B.ring(0, 0, 0.017, R * 1.04, 0.020, 18, { ...stone, up: 1 });
    flatRing(R * 0.19, R * 0.25, 0.016, 12, stone);
    flatRing(R * 0.90, R * 1.02, 0.016, 18, ASH(tone(stone.c, 0.94)));
  });
  B.fine(() => {
    B.ring(0, 0, 0.019, R * 1.12, 0.014, 20, { ...ASH(tone(stone.c, 1.07)), up: 1 });
    flatRing(R * 0.56, R * 0.62, 0.016, 16, stone);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * st, w = 0.0085, px = cos(a) * w, py = -sin(a) * w;
      B.poly([
        [sin(a) * R * 0.22 - px, cos(a) * R * 0.22 - py, 0.016],
        [sin(a) * R * 0.94 - px, cos(a) * R * 0.94 - py, 0.016],
        [sin(a) * R * 0.94 + px, cos(a) * R * 0.94 + py, 0.016],
        [sin(a) * R * 0.22 + px, cos(a) * R * 0.22 + py, 0.016],
      ], stone);
    }
  });
}

/* custom gable roof with explicit materials on every bargeboard, soffit, fascia & ridge */
function gableRoof(B, x, y, z, w, h, d, R, gableMat, o = {}) {
  const e = o.e === undefined ? 0.055 : o.e;
  const a = w / 2 + e, b = d / 2 + e, dy = h * e / (d / 2), L = Math.hypot(h + dy, b);
  const y0 = y - dy, y1 = y + h, trim = o.trim || PLK("#5a422d");
  for (const s of [1, -1]) {
    const p = s > 0
      ? [[x - a, y0, z + b], [x + a, y0, z + b], [x + a, y1, z], [x - a, y1, z]]
      : [[x + a, y0, z - b], [x - a, y0, z - b], [x - a, y1, z], [x + a, y1, z]];
    B.poly(p, { m: R.m, c: R.c, uv: [[0, 0], [2 * a, 0], [2 * a, L], [0, L]], ao: [0.85, 0.85, 1, 1] });
  }
  if (gableMat) {
    for (const s of [1, -1]) {
      const X = x + s * w / 2;
      const p = s > 0
        ? [[X, y - 0.004, z + d / 2], [X, y - 0.004, z - d / 2], [X, y + h, z]]
        : [[X, y - 0.004, z - d / 2], [X, y - 0.004, z + d / 2], [X, y + h, z]];
      B.poly(p, { m: gableMat.m, c: gableMat.c, uv: [[0, 0], [d, 0], [d / 2, h]], ao: [0.92, 0.92, 0.80] });
    }
  }
  if (o.shingles) B.fine(() => {
    const rows = Math.max(4, Math.round(L / 0.075));
    for (const s of [1, -1]) for (let r = 0; r < rows; r++) {
      const t = (r + 0.1) / rows, py = y0 + (y1 - y0) * t + 0.006, pz = z + s * (b * (1 - t) + 0.006);
      const col = tone(R.c, r % 2 ? 0.88 : 1.07);
      const p = s > 0
        ? [[x - a, py - 0.012, pz + 0.007], [x + a, py - 0.012, pz + 0.007], [x + a, py + 0.005, pz], [x - a, py + 0.005, pz]]
        : [[x + a, py - 0.012, pz - 0.007], [x - a, py - 0.012, pz - 0.007], [x - a, py + 0.005, pz], [x + a, py + 0.005, pz]];
      B.poly(p, { m: R.m, c: col, ao: r % 3 === 0 ? 0.78 : 0.94, uv: [[0, 0], [2 * a, 0], [2 * a, 0.02], [0, 0.02]] });
    }
  });
  B.mid(() => {
    const T = 0.028;
    for (const s of [1, -1]) for (const t of [1, -1]) {
      const X = x + s * a;
      const p = [[X, y0 - T, z + t * b], [X, y0 + 0.012, z + t * b], [X, y1 + 0.012, z], [X, y1 - T * 1.4, z]];
      B.poly(s * t > 0 ? [p[0], p[3], p[2], p[1]] : p, { ...trim, ao: 0.95 });
    }
    for (const t of [1, -1]) {
      const p = [[x - a, y0 - T, z + t * b], [x + a, y0 - T, z + t * b], [x + a, y0, z + t * b], [x - a, y0, z + t * b]];
      B.poly(t > 0 ? p : [p[1], p[0], p[3], p[2]], { ...trim, ao: 0.80 });
      const u = [[x - a, y0 - 0.008, z + t * (d / 2)], [x + a, y0 - 0.008, z + t * (d / 2)], [x + a, y0 - 0.008, z + t * b], [x - a, y0 - 0.008, z + t * b]];
      B.poly(t > 0 ? u.slice().reverse() : u, { ...PLK("#4a3726"), ao: 0.55 });
    }
    const rMat = o.ridge || { m: R.m, c: tone(R.c, 0.86) };
    B.box(x, y1 - 0.010, z, 2 * a, 0.028, 0.042, { ...rMat, ao: 1 });
  });
  if (o.coping) B.mid(() => {
    const cMat = o.coping;
    for (const s of [1, -1]) {
      const X = x + s * (w / 2 + 0.004);
      for (const t of [1, -1]) {
        if (o.stepped) {
          for (let i = 0; i < 4; i++) {
            const py = y + h * i / 4, pz = z + t * (d / 2) * (1 - (i + 0.5) / 4);
            B.box(X, py - 0.006, pz, 0.048, h / 4 + 0.036, (d / 2) / 4 + 0.022, cMat);
          }
        } else {
          B.bar([X, y0 + 0.005, z + t * b], [X, y1 + 0.024, z], 0.040, cMat);
        }
      }
      if (o.apexFinial !== 0) knob(B, X, y1 + 0.012, z, 0.022, 0.082, o.apexFinial || cMat, 5);
    }
  });
}

/* economical cresting aligned along x (or z when rot=1) */
function ridgeCrest(B, x, y, z, len, mat, rot = 0) {
  B.fine(() => {
    B.at(x, y, z, rot ? HP : 0, () => {
      const n = Math.max(4, Math.round(len / 0.090));
      B.box(0, 0, 0, len, 0.014, 0.014, mat);
      for (let i = 0; i < n; i++) {
        const u = -len / 2 + (i + 0.5) * len / n;
        B.poly([[u - 0.014, 0.010, 0.002], [u + 0.014, 0.010, 0.002], [u, 0.064, 0]], mat);
        B.poly([[u + 0.014, 0.010, -0.002], [u - 0.014, 0.010, -0.002], [u, 0.064, 0]], mat);
      }
    });
  });
}

/* custom hip roof with explicit materials */
function hipRoof(B, x, y, z, w, h, d, R, o = {}) {
  const e = o.e === undefined ? 0.05 : o.e;
  const a = w / 2 + e, b = d / 2 + e, r = (o.ridge0 || 0) * w / 2, y0 = y - 0.012, y1 = y + h;
  const Lz = Math.hypot(h, b), Lx = Math.hypot(h, a - r);
  const f = (p, uv) => B.poly(p, { m: R.m, c: R.c, uv, ao: p.map((v) => v[1] > y0 + 0.01 ? 1 : 0.84) });
  if (r > 0.002) {
    f([[x - a, y0, z + b], [x + a, y0, z + b], [x + r, y1, z], [x - r, y1, z]], [[0, 0], [2 * a, 0], [a + r, Lz], [a - r, Lz]]);
    f([[x + a, y0, z - b], [x - a, y0, z - b], [x - r, y1, z], [x + r, y1, z]], [[0, 0], [2 * a, 0], [a + r, Lz], [a - r, Lz]]);
  } else {
    f([[x - a, y0, z + b], [x + a, y0, z + b], [x, y1, z]], [[0, 0], [2 * a, 0], [a, Lz]]);
    f([[x + a, y0, z - b], [x - a, y0, z - b], [x, y1, z]], [[0, 0], [2 * a, 0], [a, Lz]]);
  }
  f([[x + a, y0, z + b], [x + a, y0, z - b], [x + r, y1, z]], [[0, 0], [2 * b, 0], [b, Lx]]);
  f([[x - a, y0, z - b], [x - a, y0, z + b], [x - r, y1, z]], [[0, 0], [2 * b, 0], [b, Lx]]);
  B.mid(() => {
    const t = o.trim || PLK("#4a3a2c");
    B.box(x, y0 - 0.022, z, 2 * a, 0.024, 2 * b, { ...t, skip: "t", ao: 0.78 });
    if (r > 0.002) B.box(x, y1 - 0.008, z, r * 2 + 0.02, 0.026, 0.036, o.ridge || { m: R.m, c: tone(R.c, 0.85) });
  });
}

/* dormer seated solidly into a pitched roof slope */
function dormer(B, G, s, u, w, h, wall, R, o = {}) {
  B.mid(() => {
    const f = o.f || 0.24, dy = G.h * (G.e || 0.055) / (G.d / 2), b = G.d / 2 + (G.e || 0.055);
    const py = G.y - dy + (G.h + dy) * f - 0.03, pz = G.z + s * b * (1 - f);
    B.at(G.x + u, py, pz, s > 0 ? 0 : PI, () => {
      B.box(0, 0, -0.10, w, h, 0.24, { ...wall, skip: "b" });
      B.at(0, 0, 0.02, 0, () => casement(B, w * 0.62, h * 0.62, { frame: o.frame || PLK("#4a3626"), sill: ASH("#c6bba6"), seed: Math.round(u * 17), plain: 1 }));
      B.at(0, h, -0.10, HP, () => gableRoof(B, 0, 0, 0, 0.28, w * 0.56, w, R, wall, { e: 0.028, trim: o.trim || PLK("#4a3626") }));
    });
  });
}

/* projecting 2-storey mullioned bay window for Tudor wings */
function tudorBay(B, w, h, d, stone, R, o = {}) {
  B.box(0, 0.02, d / 2, w, h, d, { ...stone, skip: "n" });
  B.mid(() => {
    B.box(0, h * 0.48, d / 2 + 0.008, w + 0.028, 0.026, d + 0.018, { ...stone, c: tone(stone.c, 1.05), skip: "n" });
    if (o.cren) {
      B.box(0, h + 0.02, d / 2, w + 0.03, 0.034, d + 0.03, { ...stone, skip: "n" });
      const nm = 3, mw = (w - 0.02) / (nm * 2 - 1);
      for (let i = 0; i < nm; i++) B.box(-w / 2 + 0.01 + mw / 2 + i * mw * 2, h + 0.054, d - 0.012, mw, 0.044, 0.036, stone);
      for (const s of [-1, 1]) B.box(s * (w / 2 - 0.012), h + 0.054, d / 2, 0.032, 0.044, d * 0.7, stone);
    } else {
      const e = 0.022;
      B.poly([[-w / 2 - e, h + 0.016, d + e], [w / 2 + e, h + 0.016, d + e], [w / 2 + e, h + 0.088, -0.01], [-w / 2 - e, h + 0.088, -0.01]], { ...R, ao: 1 });
      B.poly([[w / 2 + e, h + 0.016, d + e], [w / 2 + e, h + 0.016, -0.01], [w / 2 + e, h + 0.088, -0.01]], { ...R, ao: 0.9 });
      B.poly([[-w / 2 - e, h + 0.016, -0.01], [-w / 2 - e, h + 0.016, d + e], [-w / 2 - e, h + 0.088, -0.01]], { ...R, ao: 0.9 });
    }
  });
  for (const vy of [0.10, h * 0.56]) {
    B.at(0, vy, d, 0, () => casement(B, w * 0.72, h * 0.28, { frame: stone, mx: 3, my: 2, sill: stone, transom: o.cren, flowerbox: vy < 0.2 && o.flowers, seed: Math.round(vy * 30) }));
    for (const s of [-1, 1]) {
      B.at(s * w / 2, vy, d * 0.52, s * HP, () => casement(B, d * 0.62, h * 0.28, { frame: stone, mx: 1, my: 2, sill: stone, plain: 1 }));
    }
  }
}

/* brick/stone chimney stack with stepped shoulders, cap, clay pots & smoke */
function chimneyStack(B, x, y, z, h, w, mat, cap, smokeK = 0.8) {
  B.box(x, y, z, w, h, w, { ...mat, skip: "b" });
  B.mid(() => {
    B.box(x, y + h - 0.08, z, w + 0.018, 0.018, w + 0.018, mat);
    B.box(x, y + h - 0.04, z, w + 0.028, 0.022, w + 0.028, cap);
    B.box(x, y + h - 0.018, z, w + 0.048, 0.026, w + 0.048, { ...cap, c: tone(cap.c, 1.06) });
    const pots = B.lod === 0 ? [-w * 0.22, w * 0.22] : [0];
    for (const q of pots) {
      B.lathe(x + q, z, [[0.022, y + h + 0.004], [0.018, y + h + 0.056], [0.023, y + h + 0.068], [0.015, y + h + 0.068]], 7, BRK("#a4593d"));
      B.disc(x + q, y + h + 0.060, z, 0.015, 7, DARK_CAV);
    }
  });
  if (smokeK > 0) B.smoke(x, y + h + 0.09, z, smokeK);
}

/* corbel row beneath Gothic tower parapets */
function corbels(B, x, y, z, w, d, stone) {
  B.fine(() => {
    for (const s of "snew") {
      const len = s === "s" || s === "n" ? w : d, n = Math.max(4, Math.round(len / 0.075));
      B.on(x, z, w, d, s, 0, y, () => {
        for (let i = 0; i < n; i++) B.box(-len / 2 + (i + 0.5) * len / n, 0, 0.016, 0.022, 0.036, 0.034, stone);
      });
    }
  });
}

/* bronze bell with crown & clapper */
function bell(B, x, y, z, r) {
  if (B.lod === 2) return;
  B.lathe(x, z, [
    [r * 0.88, y + 0.002], [r, y], [r * 0.80, y + r * 0.36],
    [r * 0.62, y + r * 0.90], [r * 0.50, y + r * 1.24], [r * 0.22, y + r * 1.44], [0, y + r * 1.48],
  ], B.lod ? 7 : 12, BRONZE);
  B.fine(() => {
    B.box(x, y + r * 1.42, z, r * 0.45, r * 0.24, r * 0.16, MET("#99702d"));
    B.bar([x, y + r * 1.46, z], [x, y - r * 0.12, z], r * 0.10, IRON);
    knob(B, x, y - r * 0.20, z, r * 0.16, r * 0.20, IRON, 5);
  });
}

/* gilt or stone cross finial */
function crossFinial(B, x, y, z, h, mat) {
  if (B.lod === 2) return;
  B.box(x, y, z, 0.016, h, 0.016, mat);
  B.box(x, y + h * 0.62, z, h * 0.56, 0.015, 0.015, mat);
}

/* clean mini Gothic spire turret (replaces wonderkit.pinnacle) */
function miniSpire(B, x, y, z, w, h, stone, roof, gilt = 0) {
  B.at(x, y, z, 0, () => {
    const a = h * 0.36;
    B.box(0, 0, 0, w, a, w, { ...stone, skip: "b" });
    B.mid(() => B.box(0, a - 0.012, 0, w * 1.24, 0.018, w * 1.24, { ...stone, c: tone(stone.c, 1.07) }));
    B.fine(() => {
      for (let i = 0; i < 4; i++) {
        B.at(0, 0, 0, i * HP, () => {
          B.poly([[-w * 0.52, a + 0.006, w * 0.52], [w * 0.52, a + 0.006, w * 0.52], [0, a + w * 0.66, w * 0.42]], stone);
          B.box(0, a * 0.24, w * 0.52, w * 0.24, a * 0.48, 0.008, ASH(tone(stone.c, 0.72)));
        });
      }
      /* subtle crockets up spire edges */
      for (let k = 1; k <= 3; k++) {
        const t = k / 4.2, r = w * 0.56 * (1 - t) * 1.38;
        for (let i = 0; i < 4; i++) {
          const ang = (i + 0.5) * HP;
          B.box(sin(ang) * r, a + (h - a) * t, cos(ang) * r, w * 0.14, w * 0.14, w * 0.14, stone);
        }
      }
    });
    prism(B, 4, [[w * 0.56, a + 0.004], [0, h]], roof);
    if (gilt) B.mid(() => {
      B.box(0, h - 0.012, 0, 0.012, 0.048, 0.012, GOLD);
      B.fine(() => knob(B, 0, h + 0.030, 0, 0.014, 0.022, GOLD, 5));
    });
  });
}

/* fluttering small pennant banner */
function pennant(B, x, y, z, h, c, w = 0.12, t = 0.055) {
  B.mid(() => {
    B.box(x, y, z, 0.012, h, 0.012, IRON);
    const p = [[x + 0.006, y + h - t, z], [x + w, y + h - t * 0.5, z], [x + 0.006, y + h, z]];
    const q = { ...CLO(c), uv: [[0, 0], [1, 0.5], [0, 1]], cloth: [0, 0.9, 0] };
    B.poly(p, q);
    B.poly([p[1], p[0], p[2]], { ...q, cloth: [0.9, 0, 0] });
  });
}

/* weathervane on octagonal bell cupola */
function weathervane(B, x, y, z, h = 0.16) {
  B.box(x, y, z, 0.014, h, 0.014, GOLD);
  B.fine(() => {
    knob(B, x, y + h * 0.14, z, 0.018, 0.030, GOLD, 6);
    B.bar([x - 0.068, y + h * 0.58, z], [x + 0.068, y + h * 0.58, z], 0.008, GOLD);
    B.bar([x, y + h * 0.58, z - 0.068], [x, y + h * 0.58, z + 0.068], 0.008, GOLD);
    B.bar([x - 0.055, y + h * 0.88, z], [x + 0.075, y + h * 0.88, z], 0.009, GOLD);
    B.poly([[x + 0.070, y + h * 0.85, z], [x + 0.105, y + h * 0.88, z], [x + 0.070, y + h * 0.91, z]], GOLD);
    B.poly([[x - 0.055, y + h * 0.83, z], [x - 0.055, y + h * 0.93, z], [x - 0.095, y + h * 0.88, z]], GOLD);
  });
}

/* clipped boxwood hedge with zero B.blob */
function hedge(B, x, z, w, h, d, curb = null) {
  if (B.lod === 2) return;
  const y0 = 0.024;
  if (curb) {
    B.box(x, y0, z, w + 0.036, 0.034, d + 0.036, { ...curb, skip: "b" });
    B.box(x, y0 + 0.030, z, w + 0.008, 0.008, d + 0.008, SOL("#4d3a2a"));
  }
  const by = curb ? y0 + 0.034 : y0;
  B.box(x, by, z, w, h, d, { ...LEF("#416931"), taper: 0.008 });
  B.fine(() => {
    const nx = Math.max(2, Math.round(w / 0.11));
    for (let i = 0; i < nx; i++) {
      const u = x - w / 2 + (i + 0.5) * w / nx;
      B.at(u, by + h * 0.72, z, i * 0.9, () => {
        prism(B, 5, [[Math.min(0.050, d * 0.46), 0], [Math.min(0.036, d * 0.34), 0.034], [0, 0.044]], LEF(i % 2 ? "#4d7839" : "#5b8642"));
      });
    }
  });
}

/* stone urn planter with clipped topiary cone (zero B.blob) */
function urnPlanter(B, x, z, stone) {
  if (B.lod === 2) return;
  B.at(x, 0.024, z, 0, () => {
    B.box(0, 0, 0, 0.10, 0.075, 0.10, stone);
    B.lathe(0, 0, [[0.034, 0.072], [0.052, 0.115], [0.044, 0.130]], 8, ASH(tone(stone.c, 1.06)));
    prism(B, 6, [[0.040, 0.125], [0.048, 0.175], [0.026, 0.235], [0, 0.268]], LEF("#4a7436"));
  });
}

/* blossoming apple/cherry tree (faceted clusters on curved branches, zero B.blob!) */
function blossomTreeClean(B, x, z, k = 1, rich = 1) {
  const y0 = 0.024;
  B.at(x, y0, z, 0, () => {
    B.disc(0, 0.004, 0, 0.13 * k, 8, SOL("#5e4d37"));
    B.fine(() => {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        B.box(sin(a) * 0.115 * k, 0.002, cos(a) * 0.115 * k, 0.038, 0.024, 0.030, RUB("#8f8678"));
      }
    });
    const bk = LOG("#5e4631"), bk2 = LOG("#6b5139");
    B.log([0, -0.01, 0], [0.020 * k, 0.24 * k, -0.01 * k], 0.038 * k, bk);
    B.log([0.020 * k, 0.22 * k, -0.01 * k], [0.008 * k, 0.42 * k, 0.01 * k], 0.028 * k, bk2);
    B.mid(() => {
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + 0.4;
        B.log([sin(a) * 0.064 * k, -0.002, cos(a) * 0.064 * k], [sin(a) * 0.016 * k, 0.095 * k, cos(a) * 0.016 * k], 0.018 * k, bk);
      }
    });
    const limbs = [
      [[0.01, 0.36, 0.0], [0.13, 0.56, 0.08], 0.150, "#f0c9cf"],
      [[0.01, 0.38, 0.0], [-0.12, 0.58, 0.07], 0.145, "#f7dfe2"],
      [[0.01, 0.38, 0.0], [0.01, 0.68, -0.04], 0.170, "#ecc0c9"],
      [[0.02, 0.34, 0.0], [0.08, 0.52, -0.10], 0.136, "#5d8440"],
      [[0.02, 0.35, 0.0], [-0.09, 0.53, -0.09], 0.134, "#688c48"],
    ];
    for (let i = 0; i < (B.lod === 2 ? 3 : limbs.length); i++) {
      const [a, b, r, col] = limbs[i];
      const pa = a.map((v) => v * k), pb = b.map((v) => v * k);
      if (B.lod < 2) B.log(pa, pb, 0.017 * k, bk2);
      const ns = B.lod === 2 ? 5 : 6, rr = r * k;
      B.at(pb[0], pb[1], pb[2], i * 0.7, () => {
        prism(B, ns, [[rr * 0.44, -rr * 0.52], [rr * 0.96, -rr * 0.06], [rr * 0.84, rr * 0.40], [0, rr * 0.70]], LEF(col));
        const cap = [];
        for (let j = ns - 1; j >= 0; j--) {
          const ang = (j + 0.5) / ns * TAU, rk = rr * 0.44 / cos(PI / ns);
          cap.push([sin(ang) * rk, -rr * 0.52, cos(ang) * rk]);
        }
        B.poly(cap, LEF(tone(col, 0.74)));
      });
    }
    if (rich) B.fine(() => {
      const tufts = [
        [0.05, 0.75, 0.03, 0.078, "#faeaec"], [-0.07, 0.68, 0.05, 0.074, "#ecc0c9"],
        [0.11, 0.61, -0.04, 0.068, "#f5dce0"], [-0.02, 0.57, 0.13, 0.066, "#587e3c"],
        [0.07, 0.53, 0.12, 0.062, "#f0c9cf"],
      ];
      for (const [px, py, pz, r, col] of tufts) {
        const rr = r * k;
        B.at(px * k, py * k, pz * k, px * 9, () => {
          prism(B, 5, [[rr * 0.45, -rr * 0.44], [rr, 0], [rr * 0.68, rr * 0.48], [0, rr * 0.66]], LEF(col));
        });
      }
      for (let i = 0; i < 6; i++) {
        const a = h1(i * 4.3) * TAU, d = 0.08 + h1(i * 7.1) * 0.14;
        B.box(sin(a) * d * k, 0.002, cos(a) * d * k, 0.020, 0.005, 0.016, LEF(i % 2 ? "#f4dce0" : "#e9bcc6"));
      }
    });
  }, 1);
}

/* grounded lantern head wrapper so wallLamp always connects solidly at LOD 2 */
function mountedLamp(B, x, y, z, o = {}) {
  if (o.skipFar) {
    B.mid(() => wallLamp(B, x, y, z, o));
    return;
  }
  if (B.lod === 2) B.box(x, y - 0.006, z - 0.026, 0.022, 0.016, 0.056, IRON);
  wallLamp(B, x, y, z, o);
}

/* lamp post with stone base, iron shaft & wallLamp head */
function lampPost(B, x, z, h = 0.34, gilt = 0) {
  const y0 = 0.024;
  B.box(x, y0, z, 0.064, 0.036, 0.064, ASH("#b7ad97"));
  B.box(x, y0 + 0.036, z, 0.020, h - 0.036, 0.020, gilt ? MET("#3a3c42") : IRON);
  if (gilt) B.mid(() => B.box(x, y0 + h * 0.55, z, 0.030, 0.014, 0.030, GOLD));
  wallLamp(B, x, y0 + h, z, { stand: 1, s: 1.45, r: 1.8, k: 0.72 });
}

/* compact courtyard timber bench */
function yardBench(B, x, z, yaw = 0, w = 0.28) {
  if (B.lod === 2) return;
  B.at(x, 0.024, z, yaw, () => {
    B.box(0, 0.062, 0, w, 0.016, 0.072, PLK("#8c643e"));
    for (const s of [-1, 1]) B.box(s * (w / 2 - 0.034), 0, 0, 0.022, 0.064, 0.062, PLK(TIM));
    B.fine(() => B.bar([-w / 2 + 0.034, 0.030, 0], [w / 2 - 0.034, 0.030, 0], 0.012, PLK(TIM2)));
  });
}

/* wooden barrel */
function barrel(B, x, z, y = 0.024, r = 0.052, h = 0.125) {
  if (B.lod === 2) return;
  B.lathe(x, z, [[r * 0.80, y], [r, y + h * 0.30], [r, y + h * 0.70], [r * 0.80, y + h]], 9, PLK("#8a613c"));
  B.disc(x, y + h - 0.004, z, r * 0.79, 8, PLK("#714f31"));
  B.fine(() => { for (const f of [0.22, 0.78]) B.ring(x, y + h * f, z, r * 0.99, 0.0045, 10, IRON); });
}

/* compact stone courtyard well */
function courtyardWell(B, x, z, r = 0.088) {
  const y0 = 0.024;
  B.lathe(x, z, [[r + 0.014, y0], [r + 0.006, y0 + 0.092], [r - 0.020, y0 + 0.092], [r - 0.020, y0 + 0.030]], B.lod ? 8 : 12, RUB("#9f9584"));
  B.disc(x, y0 + 0.052, z, r - 0.020, 8, { m: M.WATER, c: "#43758d" });
  B.mid(() => {
    for (const s of [-1, 1]) B.box(x + s * (r - 0.004), y0 + 0.082, z, 0.020, 0.18, 0.020, PLK(TIM));
    B.bar([x - r, y0 + 0.21, z], [x + r, y0 + 0.21, z], 0.012, IRON);
    gableRoof(B, x, y0 + 0.26, z, r * 2.5, 0.075, r * 2.1, TIL("#9c4d34"), PLK("#664830"), { e: 0.02 });
  });
}

/* framed outdoor chalkboard (mounted on wall or on wooden easel) */
function chalkboard(B, x, y, z, w, h, yaw = 0, easel = 0) {
  B.at(x, y, z, yaw, () => {
    const f = PLK("#634529");
    if (easel) {
      for (const s of [-1, 1]) B.bar([s * w * 0.42, -y + 0.024, 0.028], [s * w * 0.34, h + 0.03, -0.006], 0.016, f);
      B.bar([0, -y + 0.024, -0.072], [0, h * 0.72, -0.008], 0.015, f);
      B.box(0, -0.01, 0.018, w + 0.03, 0.014, 0.032, f);
    }
    B.box(0, 0, 0, w, h, 0.016, f);
    B.box(0, 0.016, 0.006, w - 0.032, h - 0.032, 0.010, SLT("#2a3236"));
    B.fine(() => {
      for (const [u, v, len] of [[-0.035, h * 0.68, 0.048], [-0.022, h * 0.50, 0.068], [-0.030, h * 0.34, 0.042]]) {
        B.box(u, v, 0.012, len, 0.006, 0.004, PLS("#dfd9c8"));
      }
    });
  });
}

/* arched stone cloister bay series with recessed dark backing shadow for crisp depth */
function cloisterArcade(B, len, h, n, stone, o = {}) {
  const s = len / n, t = o.t || 0.068, pw = o.pw || 0.046;
  B.box(0, 0, -t / 2, len, 0.036, t + 0.012, { ...stone, skip: "b" });
  for (let i = 0; i <= n; i++) B.box(-len / 2 + i * s, 0.032, -t / 2, pw, h - 0.032, t, { ...stone, skip: "b" });
  B.box(0, h, -t / 2, len + 0.03, 0.034, t + 0.024, { ...stone, c: tone(stone.c, 1.05) });
  if (B.lod === 2) { B.box(0, h * 0.62, -t / 2, len, h * 0.38, t, stone); return; }
  /* dark recessed interior ceiling soffit behind arches */
  B.poly([[-len / 2, h - 0.008, -t], [len / 2, h - 0.008, -t], [len / 2, h - 0.008, -t - 0.14], [-len / 2, h - 0.008, -t - 0.14]], { ...ASH("#5b5449", 0.5) });
  const seg = B.lod ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const cx = -len / 2 + (i + 0.5) * s, aw = (s - pw) / 2, ys = h * (o.pointed ? 0.48 : 0.56), pk = h - ys - 0.028;
    const pts = [];
    for (let k = 0; k <= seg; k++) {
      const f = k / seg, q = o.pointed ? 1 - Math.abs(f * 2 - 1) : sin(f * PI);
      pts.push([cx - aw + aw * 2 * f, ys + pk * (o.pointed ? Math.pow(q, 0.72) : q)]);
    }
    for (let k = 0; k < seg; k++) {
      const p = pts[k], q = pts[k + 1];
      B.poly([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], h, 0], [p[0], h, 0]], stone);
      B.poly([[q[0], q[1], -t], [p[0], p[1], -t], [p[0], h, -t], [q[0], h, -t]], { ...stone, ao: 0.72 });
      B.poly([[p[0], p[1], 0], [p[0], p[1], -t], [q[0], q[1], -t], [q[0], q[1], 0]], { ...ASH("#7d7568", 0.6) });
    }
    /* recessed dark shadow pier plinths + subtle arch keystones */
    B.fine(() => {
      B.box(cx - s / 2, 0.032, -t / 2 + 0.004, pw + 0.020, 0.026, t + 0.012, ASH(tone(stone.c, 0.88)));
      B.box(cx - s / 2, ys - 0.014, -t / 2 + 0.004, pw + 0.022, 0.020, t + 0.014, ASH(tone(stone.c, 1.07)));
      if (o.keystone) B.box(cx, h - 0.036, 0.008, 0.034, 0.046, 0.022, ASH(tone(stone.c, 1.09)));
      /* spandrel recessed quatrefoil accent between arches */
      if (i < n - 1 && o.pointed) {
        B.box(cx + s / 2, h - 0.095, 0.004, 0.032, 0.032, 0.008, ASH("#8c8374"));
      }
    });
  }
}

/* compact bronze armillary-sphere fountain (L5 east courtyard, r <= 0.142) */
function armillaryFountain(B, x, z) {
  const y0 = 0.024, r = 0.142;
  B.at(x, y0, z, 0, () => {
    B.lathe(0, 0, [[r, 0], [r, 0.068], [r - 0.022, 0.068], [r - 0.022, 0.026]], B.lod ? 8 : 12, ASH("#cfc5b0"));
    B.disc(0, 0.056, 0, r - 0.020, 10, { m: M.WATER, c: "#49879e" });
    B.lathe(0, 0, [[0.048, 0.020], [0.036, 0.072], [0.024, 0.125], [0.040, 0.148], [0.022, 0.165]], B.lod ? 7 : 10, ASH("#dad0bc"));
    B.lathe(0, 0, [[0.032, 0.160], [0.016, 0.195], [0.026, 0.215], [0.014, 0.225]], 8, BRONZE);
    const cy = 0.305, ar = 0.092;
    B.mid(() => {
      B.ring(0, cy, 0, ar, 0.008, 14, { ...GOLD, up: 1 });
      B.at(0, cy, 0, HP, () => B.ring(0, 0, 0, ar * 0.94, 0.007, 12, { ...BRONZE, up: 1 }));
      B.at(0, cy, 0, 0.45, () => B.ring(0, 0, 0, ar * 0.90, 0.007, 12, BRONZE));
    });
    B.fine(() => {
      B.ring(0, cy, 0, ar * 0.72, 0.0055, 12, GOLD);
      B.bar([-0.01, cy - ar * 1.15, -0.02], [0.01, cy + ar * 1.25, 0.02], 0.007, GOLD);
      knob(B, 0, cy - 0.020, 0, 0.020, 0.036, GOLD, 6);
      for (let i = 0; i < 4; i++) {
        const a = i * HP + 0.4;
        B.bar([sin(a) * 0.022, 0.168, cos(a) * 0.022], [sin(a) * 0.068, 0.056, cos(a) * 0.068], 0.006, { m: M.FALLS, c: "#88b6c7" });
      }
    });
  });
}

/* octagonal Tudor/Academy bell cupola with copper dome, bell & weathervane */
function bellCupola(B, x, y, z, w, h, stone, domeCol = "#4d8f7d", o = {}) {
  B.at(x, y, z, 0, () => {
    B.box(0, -0.14, 0, w, 0.24, w, { ...stone, skip: "b" });
    B.box(0, 0.10, 0, w + 0.052, 0.026, w + 0.052, { ...ASH(tone(stone.c, 1.06)), skip: "b" });
    const r = w * 0.44, by = 0.124, bh = h;
    B.disc(0, by + 0.002, 0, r * 1.02, 8, ASH("#a99f8c"));
    bell(B, 0, by + 0.028, 0, r * 0.42);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * TAU, px = sin(a) * r, pz = cos(a) * r;
      if (B.lod === 2 && i % 2) continue;
      B.box(px, by, pz, 0.024, bh + 0.032, 0.024, { ...ASH("#d2c6b0"), skip: "b" });
    }
    B.mid(() => {
      prism(B, 8, [[r * 1.05, by + bh - 0.012], [r * 1.18, by + bh + 0.012], [r * 1.10, by + bh + 0.030]], ASH("#d2c6b0"));
      if (B.lod === 0) for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU, b = (i + 1) / 8 * TAU;
        B.bar([sin(a) * r, by + bh - 0.028, cos(a) * r], [sin(b) * r, by + bh - 0.028, cos(b) * r], 0.016, ASH("#c8bca6"));
        if (o.ribs) B.bar([sin(a) * r * 1.10, by + bh + 0.026, cos(a) * r * 1.10], [0, by + bh + 0.022 + (o.domeH || 0.22), 0], 0.008, GOLD);
      }
    });
    const dy = by + bh + 0.022, dh = o.domeH || 0.22;
    B.lathe(0, 0, [
      [r * 1.14, dy], [r * 1.04, dy + dh * 0.28], [r * 0.72, dy + dh * 0.62],
      [r * 0.34, dy + dh * 0.85], [r * 0.10, dy + dh * 0.96], [0, dy + dh],
    ], B.lod ? 8 : 14, MET(domeCol));
    weathervane(B, 0, dy + dh - 0.01, 0, o.vaneH || 0.15);
  });
}

/* ground paving / slab keeping y <= 0.024..0.026 so WORK.school stands cleanly */
function groundSlab(B, c, m = M.FLAG) {
  B.box(0, -0.18, 0, 2.88, 0.204, 1.88, { m, c, ao: 0.92, skip: "b" });
  B.mid(() => {
    const curb = ASH("#b4aa96");
    for (const s of [-1, 1]) {
      B.box(0, -0.02, s * 0.93, 2.88, 0.045, 0.04, { ...curb, skip: "b" });
      B.box(s * 1.43, -0.02, 0, 0.04, 0.045, 1.88, { ...curb, skip: "b" });
    }
  });
}

/* split-rail wooden fence segment */
function fenceRun(B, x0, z0, x1, z1) {
  if (B.lod === 2) return;
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - HP;
  B.at((x0 + x1) / 2, 0.024, (z0 + z1) / 2, a, () => {
    const n = Math.max(2, Math.round(L / 0.18));
    for (let i = 0; i <= n; i++) B.box(-L / 2 + i * L / n, 0, 0, 0.024, 0.145 + (i % 2) * 0.014, 0.024, LOG("#6e5236"));
    for (const ry of [0.042, 0.088, 0.128]) B.box(0, ry, 0, L + 0.02, 0.015, 0.014, PLK("#8d6c48"));
  });
}

/* low stone curb wall segment with coping & optional balustrade/railings */
function lowWall(B, x0, z0, x1, z1, h, mat, coping, o = {}) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
  if (L < 0.04) return;
  const a = Math.atan2(dx, dz) - HP, t = o.t || 0.056;
  B.at((x0 + x1) / 2, 0.024, (z0 + z1) / 2, a, () => {
    B.box(0, 0, 0, L, h, t, { ...mat, skip: "b" });
    B.mid(() => B.box(0, h, 0, L + 0.02, 0.020, t + 0.022, coping));
    if (o.baluster && B.lod === 0) {
      const n = Math.max(2, Math.round(L / 0.092));
      for (let i = 0; i < n; i++) B.box(-L / 2 + (i + 0.5) * L / n, h + 0.018, 0, 0.018, 0.042, 0.026, coping);
      B.box(0, h + 0.060, 0, L + 0.02, 0.018, t + 0.020, { ...coping, c: tone(coping.c, 1.05) });
    }
    if (o.iron && B.lod === 0) {
      const n = Math.max(2, Math.round(L / 0.075));
      for (let i = 0; i < n; i++) B.box(-L / 2 + (i + 0.5) * L / n, h + 0.020, 0, 0.008, 0.072, 0.008, IRON);
      B.box(0, h + 0.086, 0, L, 0.010, 0.012, IRON);
    }
  });
}

/* corner stone gate pier with unconditional cap connection */
function gatePier(B, x, z, h, mat, coping, o = {}) {
  const y0 = 0.024, w = o.w || 0.11;
  B.box(x, y0, z, w, h, w, { ...mat, skip: "b" });
  B.mid(() => B.box(x, y0 + h - 0.002, z, w + 0.032, 0.026, w + 0.032, coping));
  if (o.lamp) {
    B.box(x, y0 + h - 0.004, z, 0.022, 0.124, 0.022, IRON);
    wallLamp(B, x, y0 + h + 0.120, z, { stand: 1, s: 1.38, r: 1.8, k: 0.72 });
  } else if (o.finial) {
    knob(B, x, y0 + h - 0.004, z, 0.034, 0.086, o.finial, 6);
  }
  if (o.banner) B.fine(() => {
    B.at(x, y0 + h * 0.78, z + w / 2 + 0.008, 0, () => {
      B.box(0, 0, 0, 0.088, 0.010, 0.010, IRON);
      B.poly([[-0.036, -0.10, 0.004], [0.036, -0.10, 0.004], [0.036, -0.004, 0.004], [-0.036, -0.004, 0.004]], { ...CLO(o.banner), cloth: [0.3, 0.3, 0, 0] });
    });
  });
}

/* ---------- LEVEL 1: Parish Grammar Schoolhouse ---------- */
function schoolL1(B) {
  const hx = -0.15, hz = -0.34, w = 1.84, d = 0.78, base = 0.08, h = 0.38, y1 = base + h;
  const W = PLS("#e8dec2"), R = PLK("#6e5a44"), plinth = RUB("#9b9180"), timber = PLK(TIM);
  B.room({ x: hx, z: hz, w: 1.82, d: 0.76, n: 1, base: 0.06, st: ST, doors: [[0, 0, 0.20]] });

  groundSlab(B, "#707249", M.SOIL);
  B.mid(() => {
    for (const [sx, sz, sw, sd] of [
      [-0.15, 0.34, 0.34, 0.14], [-0.18, 0.52, 0.26, 0.14], [-0.12, 0.70, 0.30, 0.14],
      [-0.20, 0.86, 0.28, 0.12], [0.22, 0.30, 0.20, 0.12], [0.46, 0.24, 0.22, 0.12],
      [-0.58, 0.24, 0.24, 0.14], [-0.92, 0.24, 0.24, 0.14],
    ]) B.box(sx, 0.016, sz, sw, 0.011, sd, FLG("#a89f8e"));
  });

  B.box(hx, -0.04, hz, w + 0.06, base + 0.04, d + 0.06, { ...plinth, skip: "b" });
  B.box(hx, base, hz, w, h, d, { ...W, skip: "tb" });
  B.on(hx, hz, w, d, "s", 0, base, () => framed(B, w, h, { n: 6, win: [], brace: { 0: 1 }, bare: [1, 2, 3, 4, 5] }));
  B.on(hx, hz, w, d, "n", 0, base, () => framed(B, w, h, { n: 6, win: [1, 3, 4], ww: 0.12, wh: 0.16, wy: 0.12, brace: { 0: 1, 5: -1 } }));
  B.on(hx, hz, w, d, "e", 0, base, () => framed(B, d, h, { n: 3, win: [1], ww: 0.13, wh: 0.17, wy: 0.12, brace: { 0: 1, 2: -1 } }));
  B.on(hx, hz, w, d, "w", 0, base, () => framed(B, d, h, { n: 3, brace: { 0: 1, 2: -1 } }));

  gableRoof(B, hx, y1, hz, w, 0.44, d, R, W, { e: 0.065, shingles: 1, trim: timber, ridge: PLK("#5a4430") });
  B.fine(() => {
    for (const s of [-1, 1]) B.at(hx + s * (w / 2 + 0.004), y1, hz, s * HP, () => {
      beam(B, -d * 0.44, 0.01, d * 0.44, 0.01, 0.022, 0.010, TIM);
      beam(B, 0, 0.01, 0, 0.40, 0.022, 0.010, TIM);
      beam(B, -d * 0.22, 0.18, d * 0.22, 0.18, 0.018, 0.009, TIM2);
    });
  });

  for (const ux of [-0.46, 0.70]) B.on(hx, hz, w, d, "s", ux, base + 0.10, () => casement(B, 0.16, 0.20, { shut: "#5b4431", seed: ux > 0 ? 1 : 2 }));

  const pz0 = hz + d / 2;
  B.at(hx, 0, pz0, 0, () => {
    B.box(0, 0.016, 0.095, 0.44, 0.064, 0.19, { ...PLK("#8b6641"), skip: "b" });
    B.box(0, 0.016, 0.215, 0.36, 0.040, 0.055, { ...PLK("#7f5c39"), skip: "b" });
    B.box(0, 0.016, 0.258, 0.36, 0.022, 0.040, { ...PLK("#755434"), skip: "b" });
    for (const s of [-1, 1]) {
      B.box(s * 0.195, 0.078, 0.17, 0.030, 0.25, 0.030, timber);
      B.box(s * 0.195, 0.168, 0.09, 0.022, 0.016, 0.18, timber);
      B.fine(() => { for (let i = 0; i < 4; i++) B.box(s * 0.195, 0.080, 0.025 + i * 0.042, 0.012, 0.090, 0.012, PLK(TIM2)); });
    }
    B.poly([[-0.25, 0.312, 0.22], [0.25, 0.312, 0.22], [0.25, 0.422, -0.01], [-0.25, 0.422, -0.01]], { ...R, uv: [[0, 0], [0.5, 0], [0.5, 0.26], [0, 0.26]] });
    B.poly([[0.25, 0.312, 0.22], [0.25, 0.312, -0.01], [0.25, 0.422, -0.01]], PLK("#56412c"));
    B.poly([[-0.25, 0.312, -0.01], [-0.25, 0.312, 0.22], [-0.25, 0.422, -0.01]], PLK("#56412c"));
    B.poly([[-0.25, 0.302, 0.22], [0.25, 0.302, 0.22], [0.25, 0.314, 0.22], [-0.25, 0.314, 0.22]], timber);
    archDoor(B, 0.19, 0.28, PLK("#66472b"), "#573922", { step: 0 });
  });

  chalkboard(B, hx + 0.37, base + 0.15, pz0 + 0.016, 0.22, 0.145, 0, 0);

  /* timber bell-cote with vertical pull-rope descending straight into ridge housing */
  B.at(hx, y1 + 0.28, hz, 0, () => {
    B.box(0, -0.04, 0, 0.24, 0.18, 0.22, { ...PLK("#6f5236"), skip: "b" });
    for (const s of [-1, 1]) for (const t of [-1, 1]) B.box(s * 0.095, 0.14, t * 0.082, 0.028, 0.24, 0.028, timber);
    B.bar([-0.10, 0.34, 0], [0.10, 0.34, 0], 0.020, timber);
    bell(B, 0, 0.232, 0, 0.064);
    B.fine(() => B.bar([0.045, 0.24, 0.045], [0.045, 0.13, 0.045], 0.007, CLO("#b59c6b")));
    gableRoof(B, 0, 0.38, 0, 0.26, 0.15, 0.24, R, PLK("#5e452d"), { e: 0.03, trim: timber });
  });

  B.at(hx - w / 2, 0, hz, -HP, () => {
    B.poly([[-0.30, 0.25, 0.34], [0.30, 0.25, 0.34], [0.30, 0.39, 0], [-0.30, 0.39, 0]], { ...R, uv: [[0, 0], [0.6, 0], [0.6, 0.36], [0, 0.36]] });
    B.poly([[-0.30, 0.238, 0.34], [0.30, 0.238, 0.34], [0.30, 0.250, 0.34], [-0.30, 0.250, 0.34]], timber);
    for (const s of [-1, 1]) B.box(s * 0.25, 0.020, 0.30, 0.032, 0.24, 0.032, timber);
    B.mid(() => {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) {
        const lx = -0.18 + i * 0.082 + r * 0.038;
        B.log([lx, 0.046 + r * 0.048, 0.06], [lx, 0.046 + r * 0.048, 0.26], 0.026, LOG(i % 2 ? "#7e5d3e" : "#6b4d33"));
      }
    });
  });
  barrel(B, -1.26, 0.08);
  B.fine(() => {
    B.bar([-1.18, 0.024, 0.14], [-1.14, 0.27, 0.04], 0.009, PLK("#866541"));
    B.at(-1.18, 0, 0.14, 0, () => prism(B, 5, [[0.032, 0.024], [0.016, 0.095]], { m: M.THATCH, c: "#b39558" }));
  });

  fenceRun(B, 1.38, -0.82, 1.38, 0.78);
  fenceRun(B, 0.78, -0.82, 1.38, -0.82);
  fenceRun(B, 0.90, 0.78, 1.38, 0.78);
  blossomTreeClean(B, 1.06, -0.14, 0.98, 1);
  yardBench(B, 0.84, 0.22, -0.15);

  mountedLamp(B, hx - 0.30, base + 0.24, pz0 + 0.06, { r: 1.8, k: 0.72 });
  mountedLamp(B, hx + 0.30, base + 0.24, pz0 + 0.06, { r: 1.8, k: 0.72 });
  lampPost(B, 0.62, 0.20, 0.30);
}

/* ---------- LEVEL 2: Half-Timbered Schoolhouse with Cross-Wing ---------- */
function schoolL2(B) {
  const hx = -0.14, hz = -0.38, w = 1.86, d = 0.78, base = 0.09, h1 = 0.35, h2 = 0.20, y1 = base + h1, y2 = y1 + h2;
  const W = PLS("#ece1c4"), R = SLT("#586371"), plinth = RUB("#958c7d"), timber = PLK(TIM), stone = ASH("#bcb29e");
  B.room({ x: hx, z: hz, w: 1.84, d: 0.76, n: 1, base: 0.06, st: ST, doors: [[0, 0, 0.20]] });
  B.room({ x: 0.86, z: -0.26, w: 0.54, d: 0.92, n: 1, base: 0.06, st: ST, doors: [[0, 0, 0.18]] });

  groundSlab(B, "#9d9483", M.FLAG);
  B.mid(() => B.box(0.0, 0.016, 0.42, 2.20, 0.010, 0.78, FLG("#a79e8d")));

  lowWall(B, -1.40, -0.88, -1.40, 0.82, 0.10, plinth, stone);
  lowWall(B, 1.40, -0.88, 1.40, 0.82, 0.10, plinth, stone);
  lowWall(B, -1.40, -0.88, 1.40, -0.88, 0.10, plinth, stone);
  lowWall(B, -1.40, 0.82, -0.84, 0.82, 0.10, plinth, stone);
  lowWall(B, 0.84, 0.82, 1.40, 0.82, 0.10, plinth, stone);
  gatePier(B, -0.84, 0.82, 0.22, plinth, stone, { finial: stone });
  gatePier(B, 0.84, 0.82, 0.22, plinth, stone, { finial: stone });

  B.box(hx, -0.04, hz, w + 0.06, base + 0.04, d + 0.06, { ...plinth, skip: "b" });
  B.box(hx, base, hz, w, h1, d, { ...W, skip: "tb" });
  B.on(hx, hz, w, d, "s", 0, base, () => framed(B, w, h1, { n: 6, win: [], brace: { 0: 1 }, bare: [1, 2, 3, 4, 5] }));
  B.on(hx, hz, w, d, "n", 0, base, () => framed(B, w, h1, { n: 6, win: [1, 3, 4], ww: 0.12, wh: 0.16, wy: 0.11, brace: { 0: 1, 5: -1 } }));
  B.on(hx, hz, w, d, "w", 0, base, () => framed(B, d, h1, { n: 3, win: [1], ww: 0.12, wh: 0.15, wy: 0.11 }));
  const jw = w + 0.06, jd = d + 0.08;
  B.box(hx, y1 - 0.02, hz, jw + 0.02, 0.032, jd + 0.02, timber);
  B.box(hx, y1 + 0.01, hz, jw, h2 - 0.01, jd, { ...W, skip: "tb" });
  B.on(hx, hz, jw, jd, "s", 0, y1 + 0.01, () => framed(B, jw, h2 - 0.01, { n: 6, win: [], bare: [0, 1, 2, 3, 4, 5], rail: 0 }));
  for (const ux of [-0.47, 0.47]) B.on(hx, hz, jw, jd, "s", ux, y1 + 0.04, () => casement(B, 0.15, 0.12, { plain: 1, seed: ux > 0 ? 2 : 0 }));
  B.fine(() => {
    for (let i = 0; i < 11; i++) {
      const u = hx - w / 2 + 0.08 + i * (w - 0.16) / 10;
      B.box(u, y1 - 0.056, hz + d / 2 + 0.022, 0.024, 0.042, 0.042, PLK(TIM2));
    }
    for (const s of [-1, 1]) B.at(hx + s * (jw / 2 + 0.004), y2, hz, s * HP, () => {
      beam(B, -jd * 0.42, 0.01, jd * 0.42, 0.01, 0.020, 0.009, TIM);
      beam(B, 0, 0.01, 0, 0.39, 0.020, 0.009, TIM);
      beam(B, -jd * 0.22, 0.16, jd * 0.22, 0.16, 0.018, 0.009, TIM2);
    });
  });
  for (const ux of [-0.47, 0.47]) B.on(hx, hz, w, d, "s", ux, base + 0.09, () => casement(B, 0.16, 0.20, { shut: "#4f5f6b", flowerbox: 1, seed: ux > 0 ? 1 : 3 }));

  const G = { x: hx, y: y2, z: hz, w: jw, h: 0.42, d: jd, e: 0.06 };
  gableRoof(B, G.x, G.y, G.z, G.w, G.h, G.d, R, W, { e: G.e, trim: timber, ridge: MET("#424a56") });
  dormer(B, G, 1, -0.54, 0.22, 0.17, W, R);
  dormer(B, G, 1, 0.36, 0.22, 0.17, W, R);
  dormer(B, G, -1, -0.52, 0.22, 0.17, W, R);
  dormer(B, G, -1, 0.28, 0.22, 0.17, W, R);

  const ex = 0.86, ez = -0.26, ew = 0.56, ed = 0.96;
  B.box(ex, -0.04, ez, ew + 0.05, base + 0.04, ed + 0.05, { ...plinth, skip: "b" });
  B.box(ex, base, ez, ew, y2 - base, ed, { ...W, skip: "tb" });
  B.on(ex, ez, ew, ed, "s", 0, base, () => framed(B, ew, h1, { n: 2, brace: { 0: 1, 1: -1 } }));
  B.on(ex, ez, ew, ed, "e", 0, base, () => framed(B, ed, h1, { n: 4, win: [1, 2], ww: 0.12, wh: 0.16, wy: 0.10 }));
  B.on(ex, ez, ew, ed, "s", 0, base + 0.02, () => archDoor(B, 0.17, 0.26, stone, "#493729"));
  B.on(ex, ez, ew, ed, "s", 0, y1 + 0.03, () => casement(B, 0.15, 0.13, { flowerbox: 1, plain: 1, seed: 4 }));
  B.at(ex, y2, ez, HP, () => gableRoof(B, 0, 0, 0, ed, 0.36, ew, R, W, { e: 0.055, trim: timber }));
  B.fine(() => {
    B.at(ex, y2, ez + ed / 2 + 0.004, 0, () => {
      beam(B, -ew * 0.44, 0.01, ew * 0.44, 0.01, 0.020, 0.009, TIM);
      beam(B, 0, 0.01, 0, 0.33, 0.020, 0.009, TIM);
      beam(B, -ew * 0.24, 0.15, ew * 0.24, 0.15, 0.016, 0.008, TIM2);
    });
  });

  B.at(hx, y2 + 0.24, hz, 0, () => {
    B.box(0, -0.06, 0, 0.26, 0.22, 0.26, { ...PLK("#634d39"), skip: "b" });
    B.box(0, 0.16, 0, 0.30, 0.024, 0.30, stone);
    B.box(0, 0.18, 0, 0.22, 0.18, 0.22, { ...PLK("#73573d"), skip: "b" });
    B.mid(() => { for (const s of "snew") B.on(0, 0, 0.22, 0.22, s, 0, 0.20, () => B.box(0, 0, 0.008, 0.11, 0.13, 0.012, DARK_CAV)); });
    bell(B, 0, 0.22, 0, 0.054);
    hipRoof(B, 0, 0.36, 0, 0.26, 0.26, 0.26, R, { ridge0: 0, e: 0.04 });
    weathervane(B, 0, 0.61, 0, 0.14);
  });

  chimneyStack(B, -0.78, y1 + 0.04, -0.58, 0.68, 0.14, plinth, stone, 0.9);

  const pz0 = hz + d / 2;
  B.at(hx, 0, pz0, 0, () => {
    B.box(0, 0.016, 0.095, 0.44, 0.074, 0.19, { ...PLK("#85603d"), skip: "b" });
    B.box(0, 0.016, 0.215, 0.36, 0.048, 0.055, { ...stone, skip: "b" });
    B.box(0, 0.016, 0.256, 0.36, 0.026, 0.040, { ...stone, skip: "b" });
    for (const s of [-1, 1]) {
      B.box(s * 0.195, 0.088, 0.17, 0.032, 0.25, 0.032, timber);
      B.box(s * 0.195, 0.18, 0.09, 0.022, 0.016, 0.18, timber);
      B.fine(() => { for (let i = 0; i < 4; i++) B.box(s * 0.195, 0.088, 0.025 + i * 0.042, 0.012, 0.092, 0.012, PLK(TIM2)); });
    }
    B.poly([[-0.25, 0.322, 0.22], [0.25, 0.322, 0.22], [0.25, 0.422, -0.01], [-0.25, 0.422, -0.01]], { ...R, uv: [[0, 0], [0.5, 0], [0.5, 0.26], [0, 0.26]] });
    B.poly([[-0.25, 0.312, 0.22], [0.25, 0.312, 0.22], [0.25, 0.324, 0.22], [-0.25, 0.324, 0.22]], timber);
    archDoor(B, 0.19, 0.28, stone, "#493729", { step: 0 });
  });

  B.at(-1.24, 0.024, -0.36, -HP, () => {
    for (const s of [-1, 1]) B.box(s * 0.22, 0, 0.08, 0.026, 0.18, 0.026, timber);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) {
      const lx = -0.18 + i * 0.085 + r * 0.04;
      B.log([lx, 0.028 + r * 0.046, -0.02], [lx, 0.028 + r * 0.046, 0.18], 0.024, LOG(i % 2 ? "#775639" : "#6a4c32"));
    }
  });
  barrel(B, -1.24, 0.08);
  barrel(B, -1.10, -0.78);
  chalkboard(B, 0.68, 0.14, 0.45, 0.20, 0.14, -0.35, 1);
  hedge(B, 1.06, 0.56, 0.44, 0.12, 0.12, stone);
  hedge(B, -1.10, 0.42, 0.42, 0.12, 0.12, stone);
  blossomTreeClean(B, 1.19, 0.30, 0.68, 1);
  yardBench(B, -1.04, 0.12, 0.1);
  yardBench(B, 0.94, 0.28, 0.0, 0.24);

  mountedLamp(B, hx - 0.30, base + 0.25, pz0 + 0.05, { r: 1.9, k: 0.72 });
  mountedLamp(B, hx + 0.30, base + 0.25, pz0 + 0.05, { r: 1.9, k: 0.72 });
  lampPost(B, 0.56, 0.22, 0.32);
}

/* ---------- LEVEL 3: Red-Brick Tudor Collegiate Grammar School ---------- */
function schoolL3(B) {
  const base = 0.08, h1 = 0.36, h2 = 0.32, y1 = base + h1, y2 = y1 + h2;
  const brick = BRK("#9f5039"), stone = ASH("#cfc5b0"), timber = PLK("#4e3826"), plas = PLS("#e6dab8"), tile = TIL("#a85134");
  B.room({ x: 0, z: -0.50, w: 1.88, d: 0.76, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.22]] });
  B.room({ x: -1.02, z: -0.22, w: 0.60, d: 1.14, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.18]] });
  B.room({ x: 1.02, z: -0.22, w: 0.60, d: 1.14, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.18]] });

  groundSlab(B, "#a59b89", M.FLAG);
  B.mid(() => {
    B.box(0, 0.016, 0.34, 1.38, 0.010, 1.06, FLG("#b1a794"));
    B.box(0, 0.018, 0.58, 0.56, 0.009, 0.58, BRK("#9a5a42"));
    B.box(0, 0.019, 0.58, 0.48, 0.009, 0.50, FLG("#b8ae9b"));
  });

  B.box(0, -0.04, -0.52, 1.88, base + 0.04, 0.74, { ...stone, skip: "b" });
  B.box(0, base, -0.52, 1.84, h1, 0.68, { ...brick, skip: "tb" });
  B.box(0, y1 - 0.018, -0.50, 1.88, 0.032, 0.74, timber);
  B.box(0, y1 + 0.012, -0.50, 1.86, h2 - 0.012, 0.72, { ...plas, skip: "tb" });
  B.on(0, -0.50, 1.86, 0.72, "s", 0, y1 + 0.012, () => framed(B, 1.86, h2 - 0.012, { n: 6, win: [], cross: 1, brace: { 0: 1, 5: -1 }, bare: [1, 2, 3, 4] }));
  for (const ux of [-0.46, 0.46]) B.on(0, -0.50, 1.86, 0.72, "s", ux, y1 + 0.09, () => casement(B, 0.16, 0.17, { frame: timber, mx: 2, my: 2, seed: ux > 0 ? 0 : 2 }));
  B.on(0, -0.50, 1.86, 0.72, "n", 0, y1 + 0.012, () => framed(B, 1.86, h2 - 0.012, { n: 6, win: [1, 2, 3, 4], ww: 0.12, wh: 0.15, wy: 0.09 }));
  for (const ux of [-0.52, 0, 0.52]) B.on(0, -0.52, 1.84, 0.68, "n", ux, base + 0.10, () => casement(B, 0.14, 0.18, { frame: stone, sill: stone, hood: 1, transom: 1, seed: 2 }));
  B.on(0, -0.52, 1.84, 0.68, "s", 0, base, () => archDoor(B, 0.22, 0.30, stone, "#4c3120", { hood: 1 }));
  for (const ux of [-0.46, 0.46]) B.on(0, -0.52, 1.84, 0.68, "s", ux, base + 0.09, () => casement(B, 0.18, 0.20, { frame: stone, mx: 3, sill: stone, hood: 1, transom: 1, seed: 1 }));

  const Gm = { x: 0, y: y2, z: -0.50, w: 1.86, h: 0.44, d: 0.72, e: 0.055 };
  gableRoof(B, Gm.x, Gm.y, Gm.z, Gm.w, Gm.h, Gm.d, tile, brick, { e: Gm.e, trim: timber, ridge: TIL("#883e26") });
  ridgeCrest(B, 0, y2 + Gm.h + 0.012, -0.50, 1.72, TIL("#7c3923"));
  dormer(B, Gm, 1, -0.48, 0.22, 0.17, plas, tile);
  dormer(B, Gm, 1, 0.48, 0.22, 0.17, plas, tile);
  dormer(B, Gm, -1, -0.34, 0.22, 0.17, plas, tile);
  dormer(B, Gm, -1, 0.34, 0.22, 0.17, plas, tile);

  /* central projecting half-timbered front gable with X-bracing & king-post truss */
  B.box(0, y1 + 0.01, -0.14, 0.48, h2 - 0.01, 0.16, { ...plas, skip: "bn" });
  B.on(0, -0.14, 0.48, 0.16, "s", 0, y1 + 0.01, () => framed(B, 0.48, h2 - 0.01, { n: 1, win: [], bare: [0], cross: 1 }));
  B.on(0, -0.14, 0.48, 0.16, "s", 0, y1 + 0.10, () => casement(B, 0.28, 0.16, { frame: timber, mx: 3, my: 2, seed: 3 }));
  B.fine(() => {
    B.at(0, y1 + 0.01, -0.055, 0, () => {
      beam(B, -0.19, 0.02, -0.05, 0.09, 0.014, 0.008, TIM2);
      beam(B, -0.19, 0.09, -0.05, 0.02, 0.014, 0.008, TIM2);
      beam(B, 0.05, 0.02, 0.19, 0.09, 0.014, 0.008, TIM2);
      beam(B, 0.05, 0.09, 0.19, 0.02, 0.014, 0.008, TIM2);
    });
    B.at(0, y2, -0.055, 0, () => {
      beam(B, -0.22, 0.01, 0.22, 0.01, 0.020, 0.010, TIM);
      beam(B, 0, 0.01, 0, 0.31, 0.020, 0.010, TIM);
      beam(B, -0.14, 0.14, 0.14, 0.14, 0.016, 0.008, TIM2);
      beam(B, -0.18, 0.02, -0.03, 0.14, 0.016, 0.008, TIM2);
      beam(B, 0.18, 0.02, 0.03, 0.14, 0.016, 0.008, TIM2);
    });
  });
  B.at(0, y2, -0.22, HP, () => gableRoof(B, 0, 0, 0, 0.32, 0.34, 0.50, tile, plas, { e: 0.04, trim: timber }));

  for (const s of [-1, 1]) {
    const wx = s * 1.02, wz = -0.22, ww = 0.64, wd = 1.18;
    B.box(wx, -0.04, wz, ww + 0.06, base + 0.04, wd + 0.06, { ...stone, skip: "b" });
    B.box(wx, base, wz, ww, y2 - base, wd, { ...brick, skip: "tb" });
    quoins(B, wx, wz, ww, wd, base, y2 - base - 0.02, stone.c);
    B.mid(() => {
      B.box(wx, y1 - 0.016, wz, ww + 0.036, 0.030, wd + 0.036, stone);
      B.box(wx, y2 - 0.020, wz, ww + 0.044, 0.032, wd + 0.044, stone);
    });
    const face = s > 0 ? "e" : "w";
    for (const uz of [-0.34, 0.04, 0.36]) {
      B.on(wx, wz, ww, wd, face, uz, base + 0.09, () => casement(B, 0.16, 0.20, { frame: stone, sill: stone, hood: 1, transom: 1, seed: Math.round(uz * 9) }));
      B.on(wx, wz, ww, wd, face, uz, y1 + 0.06, () => casement(B, 0.16, 0.19, { frame: stone, sill: stone, hood: 1, seed: Math.round(uz * 9) + 1 }));
    }
    B.on(wx, wz, ww, wd, s > 0 ? "w" : "e", 0.18, base + 0.09, () => casement(B, 0.14, 0.18, { frame: stone, sill: stone, seed: 3 }));
    B.on(wx, wz, ww, wd, s > 0 ? "w" : "e", 0.18, y1 + 0.06, () => casement(B, 0.14, 0.18, { frame: stone, sill: stone, seed: 4 }));
    B.at(wx, base, wz + wd / 2, 0, () => tudorBay(B, 0.38, y2 - base - 0.06, 0.11, stone, tile, { flowers: 1 }));
    B.at(wx, y2, wz, HP, () => {
      gableRoof(B, 0, 0, 0, wd, 0.42, ww, tile, brick, { e: 0.055, trim: timber, coping: stone, apexFinial: stone });
      dormer(B, { x: 0, y: 0, z: 0, w: wd, h: 0.42, d: ww, e: 0.055 }, s > 0 ? -1 : 1, -0.22, 0.20, 0.15, brick, tile, { frame: stone });
      dormer(B, { x: 0, y: 0, z: 0, w: wd, h: 0.42, d: ww, e: 0.055 }, s > 0 ? -1 : 1, 0.24, 0.20, 0.15, brick, tile, { frame: stone });
    });
    B.on(wx, wz, ww, wd, "s", 0, y2 + 0.08, () => casement(B, 0.13, 0.12, { frame: stone, sill: stone, hood: 1, plain: 1, seed: s > 0 ? 1 : 2 }));
    chimneyStack(B, wx + s * 0.22, y2 + 0.04, wz - 0.34, 0.56, 0.13, brick, stone, s > 0 ? 0.9 : 0.7);
  }
  chimneyStack(B, -0.56, y2 + 0.08, -0.68, 0.58, 0.13, brick, stone, 0.8);
  chimneyStack(B, 0.56, y2 + 0.08, -0.68, 0.58, 0.13, brick, stone, 0.6);

  bellCupola(B, 0, y2 + 0.36, -0.50, 0.26, 0.21, PLK("#664c34"), "#4e9280", { domeH: 0.24, vaneH: 0.16 });

  for (const s of [-1, 1]) {
    hedge(B, s * 1.02, 0.68, 0.56, 0.12, 0.13, stone);
    lowWall(B, s * 1.38, 0.86, s * 0.74, 0.86, 0.17, brick, stone);
    lowWall(B, s * 1.38, -0.84, s * 1.38, 0.86, 0.15, brick, stone);
    gatePier(B, s * 0.74, 0.86, 0.28, brick, stone, { lamp: 1, banner: s > 0 ? "#2e5478" : "#9c382f" });
    urnPlanter(B, s * 0.34, -0.10, stone);
    urnPlanter(B, s * 1.24, 0.74, stone);
  }
  courtyardWell(B, 0.52, 0.14, 0.086);
  yardBench(B, -0.52, 0.08, 0, 0.26);
  yardBench(B, 0.52, -0.06, 0, 0.24);

  mountedLamp(B, -0.22, base + 0.26, -0.15, { r: 2.0, k: 0.75 });
  mountedLamp(B, 0.22, base + 0.26, -0.15, { r: 2.0, k: 0.75 });
}

/* ---------- LEVEL 4: Brick & Stone Academy with Cloister Porch ---------- */
function schoolL4(B) {
  const base = 0.08, h1 = 0.38, h2 = 0.36, y1 = base + h1, y2 = y1 + h2;
  const brick = BRK("#9a503a"), stone = ASH("#d4cab6"), trim = ASH("#dfd5c2"), slate = SLT("#495869");
  B.room({ x: 0, z: -0.50, w: 1.92, d: 0.76, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.22]] });
  B.room({ x: -1.04, z: -0.20, w: 0.64, d: 1.22, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.18]] });
  B.room({ x: 1.04, z: -0.20, w: 0.64, d: 1.22, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.18]] });

  groundSlab(B, "#b2a896", M.FLAG);
  B.mid(() => {
    B.box(0, 0.016, 0.36, 1.42, 0.010, 1.10, FLG("#bab09e"));
    B.box(0, 0.018, 0.56, 0.58, 0.009, 0.58, stone);
    B.box(0, 0.019, 0.56, 0.48, 0.009, 0.48, FLG("#c3baa8"));
  });

  B.box(0, -0.04, -0.52, 1.90, base + 0.04, 0.76, { ...stone, skip: "b" });
  B.box(0, base, -0.52, 1.88, y2 - base, 0.72, { ...brick, skip: "tb" });
  B.mid(() => {
    B.box(0, y1 - 0.018, -0.52, 1.92, 0.034, 0.76, stone);
    B.box(0, y2 - 0.022, -0.52, 1.94, 0.038, 0.78, stone);
  });
  B.at(0, base, -0.04, 0, () => {
    cloisterArcade(B, 1.38, h1 - 0.03, 4, stone, { t: 0.072, pw: 0.052, keystone: 1 });
    B.box(0, h1 - 0.012, -0.09, 1.40, 0.036, 0.16, { ...stone, skip: "n" });
    B.fine(() => {
      for (let i = 0; i < 12; i++) B.box(-0.62 + i * 0.112, h1 + 0.024, -0.018, 0.022, 0.068, 0.026, trim);
      B.box(0, h1 + 0.092, -0.018, 1.42, 0.022, 0.046, trim);
    });
  });
  B.on(0, -0.52, 1.88, 0.72, "s", 0, base, () => archDoor(B, 0.22, 0.31, stone, "#452d1d", { hood: 1 }));
  for (const ux of [-0.52, -0.22, 0.22, 0.52]) {
    B.on(0, -0.52, 1.88, 0.72, "s", ux, y1 + 0.06, () => casement(B, 0.17, 0.21, { frame: stone, sill: stone, hood: 1, transom: 1, mx: 2, seed: Math.round(ux * 10) }));
    B.on(0, -0.52, 1.88, 0.72, "n", ux, base + 0.09, () => casement(B, 0.16, 0.20, { frame: stone, sill: stone, hood: 1, transom: 1, seed: 2 }));
    B.on(0, -0.52, 1.88, 0.72, "n", ux, y1 + 0.06, () => casement(B, 0.16, 0.20, { frame: stone, sill: stone, hood: 1, seed: 3 }));
  }

  const Gm = { x: 0, y: y2, z: -0.52, w: 1.88, h: 0.46, d: 0.72, e: 0.055 };
  gableRoof(B, Gm.x, Gm.y, Gm.z, Gm.w, Gm.h, Gm.d, slate, brick, { e: Gm.e, trim: ASH("#b9b09d"), ridge: IRON });
  ridgeCrest(B, 0, y2 + Gm.h + 0.016, -0.52, 1.66, IRON);
  for (const dx of [-0.52, 0, 0.52]) {
    dormer(B, Gm, 1, dx, 0.22, 0.18, stone, slate, { frame: stone, trim: stone });
    if (dx !== 0) dormer(B, Gm, -1, dx, 0.22, 0.18, stone, slate, { frame: stone, trim: stone });
  }

  for (const s of [-1, 1]) {
    const wx = s * 1.04, wz = -0.20, ww = 0.66, wd = 1.24;
    B.box(wx, -0.04, wz, ww + 0.06, base + 0.04, wd + 0.06, { ...stone, skip: "b" });
    B.box(wx, base, wz, ww, y2 - base, wd, { ...brick, skip: "tb" });
    quoins(B, wx, wz, ww, wd, base, y2 - base - 0.02, stone.c);
    B.mid(() => {
      B.box(wx, y1 - 0.018, wz, ww + 0.040, 0.032, wd + 0.040, stone);
      B.box(wx, y2 - 0.022, wz, ww + 0.048, 0.036, wd + 0.048, stone);
    });
    const face = s > 0 ? "e" : "w";
    for (const uz of [-0.36, 0.04, 0.38]) {
      B.on(wx, wz, ww, wd, face, uz, base + 0.09, () => casement(B, 0.16, 0.22, { frame: stone, sill: stone, hood: 1, transom: 1, seed: 1 }));
      B.on(wx, wz, ww, wd, face, uz, y1 + 0.06, () => casement(B, 0.16, 0.22, { frame: stone, sill: stone, hood: 1, transom: 1, seed: 2 }));
    }
    B.on(wx, wz, ww, wd, s > 0 ? "w" : "e", 0.22, base + 0.09, () => casement(B, 0.15, 0.20, { frame: stone, sill: stone, transom: 1, seed: 3 }));
    B.on(wx, wz, ww, wd, s > 0 ? "w" : "e", 0.22, y1 + 0.06, () => casement(B, 0.15, 0.20, { frame: stone, sill: stone, seed: 4 }));
    B.at(wx, base, wz + wd / 2, 0, () => tudorBay(B, 0.40, y2 - base - 0.04, 0.12, stone, slate, { cren: 1, flowers: 1 }));
    B.at(wx, y2, wz, HP, () => {
      gableRoof(B, 0, 0, 0, wd, 0.44, ww, slate, brick, { e: 0.055, trim: stone, coping: stone, stepped: 1, apexFinial: GOLD });
      dormer(B, { x: 0, y: 0, z: 0, w: wd, h: 0.44, d: ww, e: 0.055 }, s > 0 ? -1 : 1, -0.24, 0.20, 0.16, stone, slate, { frame: stone });
      dormer(B, { x: 0, y: 0, z: 0, w: wd, h: 0.44, d: ww, e: 0.055 }, s > 0 ? -1 : 1, 0.24, 0.20, 0.16, stone, slate, { frame: stone });
    });
    B.on(wx, wz, ww, wd, "s", 0, y2 + 0.10, () => casement(B, 0.14, 0.14, { frame: stone, sill: stone, hood: 1, plain: 1, seed: s > 0 ? 1 : 2 }));
    chimneyStack(B, wx + s * 0.22, y2 + 0.06, wz - 0.36, 0.60, 0.14, stone, trim, s > 0 ? 0.9 : 0.7);
  }
  chimneyStack(B, -0.58, y2 + 0.10, -0.68, 0.60, 0.14, stone, trim, 0.8);
  chimneyStack(B, 0.58, y2 + 0.10, -0.68, 0.60, 0.14, stone, trim, 0.6);

  bellCupola(B, 0, y2 + 0.40, -0.52, 0.30, 0.28, stone, "#498f7c", { domeH: 0.28, vaneH: 0.18, ribs: 1 });

  for (const s of [-1, 1]) {
    hedge(B, s * 1.04, 0.72, 0.56, 0.12, 0.12, stone);
    lowWall(B, s * 1.38, 0.86, s * 0.72, 0.86, 0.15, stone, trim, { baluster: 1, iron: 1 });
    lowWall(B, s * 1.38, -0.86, s * 1.38, 0.86, 0.15, stone, trim, { baluster: 1 });
    gatePier(B, s * 0.72, 0.86, 0.32, stone, trim, { lamp: 1, banner: s > 0 ? "#284c72" : "#8f322a" });
    urnPlanter(B, s * 0.60, 0.04, stone);
    urnPlanter(B, s * 1.24, 0.72, stone);
  }
  lowWall(B, -1.38, -0.86, 1.38, -0.86, 0.14, stone, trim, { baluster: 1 });
  courtyardWell(B, 0.49, 0.24, 0.082);
  yardBench(B, -0.50, 0.18, 0, 0.26);

  B.at(0.58, 0.024, 0.56, 0, () => {
    B.box(0, 0, 0, 0.14, 0.032, 0.14, stone);
    B.box(0, 0.032, 0, 0.068, 0.16, 0.068, trim);
    B.box(0, 0.192, 0, 0.115, 0.022, 0.115, { ...stone, bottom: 1 });
    B.disc(0, 0.215, 0, 0.044, 10, BRONZE);
    B.fine(() => B.poly([[0, 0.215, 0.02], [0, 0.262, -0.022], [0, 0.215, -0.022]], GOLD));
  });

  lampPost(B, -0.24, -0.01, 0.32);
  lampPost(B, 0.24, -0.01, 0.32);
}

/* ---------- LEVEL 5: Gothic Limestone & Slate Collegiate Academy ---------- */
function schoolL5(B) {
  const base = 0.08;
  const lime = ASH("#dad0bc"), lime2 = ASH("#cfc3aa"), darkSt = ASH("#b8ae99");
  const slate = SLT("#3f5066"), slateDark = SLT("#344356");

  B.room({ x: -0.04, z: -0.48, w: 1.88, d: 0.76, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.22]] });
  B.room({ x: -1.03, z: -0.18, w: 0.58, d: 0.84, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.20]] });
  B.room({ x: 0.96, z: -0.26, w: 0.62, d: 1.14, n: 2, base: 0.06, st: ST, doors: [[0, 0, 0.20]] });

  groundSlab(B, "#b8ae9b", M.FLAG);
  B.mid(() => {
    B.box(-0.08, 0.015, 0.42, 1.32, 0.010, 0.88, FLG("#c1b7a5"));
    for (const qx of [-0.36, 0.20]) for (const qz of [0.28, 0.60]) B.box(qx, 0.017, qz, 0.38, 0.009, 0.20, SOL("#617c42"));
    B.box(-0.08, 0.018, 0.44, 0.16, 0.009, 0.92, FLG("#c9c0ae"));
  });

  /* Central Connecting Range + Gothic Cloister */
  const cx = -0.04, cz = -0.52, cw = 1.44, cd = 0.64, ch = 0.72, cy = base + ch;
  B.box(cx, -0.04, cz, cw + 0.05, base + 0.04, cd + 0.05, { ...darkSt, skip: "b" });
  B.box(cx, base, cz, cw, ch, cd, { ...lime, skip: "tb" });
  B.mid(() => {
    B.box(cx, base + 0.38, cz, cw + 0.036, 0.028, cd + 0.036, lime2);
    B.box(cx, cy - 0.024, cz, cw + 0.048, 0.036, cd + 0.048, lime2);
    /* recessed shadowed rear wall behind cloister arches for dramatic contrast */
    B.poly([[cx - 0.65, base + 0.01, -0.194], [cx + 0.65, base + 0.01, -0.194], [cx + 0.65, base + 0.35, -0.194], [cx - 0.65, base + 0.35, -0.194]], ASH("#766f62", 0.65));
  });
  B.at(cx, base, -0.06, 0, () => {
    cloisterArcade(B, 1.30, 0.36, 4, lime, { pointed: 1, t: 0.072, pw: 0.050, keystone: 1 });
    B.box(0, 0.35, -0.08, 1.34, 0.034, 0.16, { ...lime2, skip: "n" });
    B.fine(() => {
      for (let i = 0; i < 10; i++) B.box(-0.56 + i * 0.124, 0.384, -0.016, 0.018, 0.058, 0.024, lime);
      B.box(0, 0.442, -0.016, 1.36, 0.020, 0.042, lime2);
    });
  });
  B.on(cx, cz, cw, cd, "s", 0, base, () => archDoor(B, 0.22, 0.31, darkSt, "#432c1d", { pointed: 1, hood: 1 }));
  for (const ux of [-0.46, -0.15, 0.15, 0.46]) {
    B.on(cx, cz, cw, cd, "s", ux, base + 0.44, () => lancetGlass(B, 0.16, 0.22, lime2, GLASS_WARM, Math.round(ux * 7) + 3, { bands: 2 }));
    B.on(cx, cz, cw, cd, "n", ux, base + 0.44, () => lancetGlass(B, 0.15, 0.22, lime2, GLASS_WARM, 1, { bands: 2, lights: 1 }));
  }
  const Gc = { x: cx, y: cy, z: cz, w: cw, h: 0.40, d: cd, e: 0.05 };
  gableRoof(B, Gc.x, Gc.y, Gc.z, Gc.w, Gc.h, Gc.d, slate, lime, { e: Gc.e, trim: darkSt, ridge: GOLD });
  ridgeCrest(B, cx, cy + Gc.h + 0.014, cz, 1.18, GOLD);
  for (const dx of [-0.42, -0.04, 0.30]) dormer(B, Gc, 1, dx, 0.18, 0.15, lime, slate, { frame: lime2, trim: lime2 });

  /* West Gatehouse Tower */
  const tx = -1.03, tz = -0.18, tw = 0.62, td = 0.88, th = 0.96, ty = base + th;
  B.box(tx, -0.04, tz, tw + 0.07, base + 0.04, td + 0.07, { ...darkSt, skip: "b" });
  B.box(tx, base, tz, tw, th, td, { ...lime, skip: "tb" });
  B.mid(() => {
    for (const fy of [base + 0.38, base + 0.72, ty - 0.04]) B.box(tx, fy, tz, tw + 0.044, 0.028, td + 0.044, lime2);
    B.box(tx, ty, tz, tw + 0.088, 0.046, td + 0.088, lime2);
    for (const s of "snew") {
      const len = s === "s" || s === "n" ? tw + 0.07 : td + 0.07, n = Math.round(len / 0.14);
      B.on(tx, tz, tw + 0.07, td + 0.07, s, 0, ty + 0.046, () => {
        for (let i = 0; i < n; i++) if (i % 2 === 0) B.box(-len / 2 + (i + 0.5) * len / n, 0, -0.020, len / n * 0.82, 0.056, 0.044, lime);
      });
    }
  });
  corbels(B, tx, ty - 0.076, tz, tw, td, lime2);
  for (const bz of [-0.30, 0.08, 0.32]) B.mid(() => {
    B.on(tx, tz, tw, td, "w", bz, base, () => buttress(B, 0.068, 0.095, th * 0.76, lime2, B.lod ? [1] : [1, 0.72, 0.48], B.lod ? [0.9] : [0.42, 0.76, 1]));
  });
  B.on(tx, tz, tw, td, "s", 0, base, () => archDoor(B, 0.25, 0.34, darkSt, "#3b2618", { pointed: 1, hood: 1 }));
  B.at(tx, base + 0.42, tz + td / 2, 0, () => {
    B.box(0, 0, 0.046, 0.24, 0.26, 0.092, { ...lime2, skip: "n" });
    B.mid(() => {
      B.box(0, -0.022, 0.036, 0.22, 0.024, 0.072, darkSt);
      hipRoof(B, 0, 0.26, 0.042, 0.25, 0.09, 0.11, slateDark, { ridge0: 0.4, e: 0.02 });
    });
    B.at(0, 0.055, 0.092, 0, () => lancetGlass(B, 0.14, 0.17, lime, GLASS_WARM, 4, { bands: 2, lights: 1 }));
  });
  for (const s of "snew") B.on(tx, tz, tw, td, s, 0, base + 0.74, () => {
    for (const q of [-0.11, 0.11]) B.at(q, 0, 0, 0, () => lancetGlass(B, 0.11, 0.19, lime2, GLASS_WARM, q > 0 ? 1 : 2, { bands: 2, lights: 1 }));
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) miniSpire(B, tx + sx * (tw / 2 + 0.01), ty + 0.03, tz + sz * (td / 2 + 0.01), 0.115, 0.44, lime2, slateDark, 1);
  hipRoof(B, tx, ty + 0.03, tz, tw * 0.88, 0.44, td * 0.88, slate, { ridge0: 0.18, e: 0.035, ridge: GOLD, trim: darkSt });
  ridgeCrest(B, tx, ty + 0.47, tz, 0.20, GOLD);
  pennant(B, tx - 0.09, ty + 0.46, tz, 0.18, "#d9ad42", 0.13, 0.06);
  pennant(B, tx + 0.09, ty + 0.46, tz, 0.18, "#d9ad42", 0.13, 0.06);
  B.fine(() => {
    pennant(B, tx - tw / 2 - 0.01, ty + 0.48, tz + td / 2 + 0.01, 0.11, "#e8c45a", 0.08, 0.042);
    pennant(B, tx + tw / 2 + 0.01, ty + 0.48, tz + td / 2 + 0.01, 0.11, "#e8c45a", 0.08, 0.042);
  });

  /* East Great-Hall / Chapel Wing */
  const ex = 0.96, ez = -0.26, ew = 0.66, ed = 1.18, eh = 0.80, ey = base + eh;
  B.box(ex, -0.04, ez, ew + 0.07, base + 0.04, ed + 0.07, { ...darkSt, skip: "b" });
  B.box(ex, base, ez, ew, eh, ed, { ...lime, skip: "tb" });
  B.mid(() => {
    B.box(ex, base + 0.38, ez, ew + 0.040, 0.028, ed + 0.040, lime2);
    B.box(ex, ey - 0.026, ez, ew + 0.050, 0.038, ed + 0.050, lime2);
  });
  for (const bz of [-0.46, -0.14, 0.18, 0.46]) B.mid(() => {
    B.on(ex, ez, ew, ed, "e", bz, base, () => {
      buttress(B, 0.068, 0.12, eh * 0.90, lime2, B.lod ? [1] : [1, 0.72, 0.48], B.lod ? [0.92] : [0.44, 0.78, 1]);
      miniSpire(B, 0, eh * 0.88, 0.045, 0.062, 0.22, lime2, slateDark, 1);
    });
  });
  for (const [i, uz] of [-0.30, 0.02, 0.32].entries()) {
    B.on(ex, ez, ew, ed, "e", uz, base + 0.14, () => lancetGlass(B, 0.16, 0.50, lime2, GLASS_JEWEL, i + 1, { bands: 4, rosette: 1 }));
    if (uz > -0.1) B.on(ex, ez, ew, ed, "w", uz, base + 0.14, () => lancetGlass(B, 0.16, 0.46, lime2, GLASS_JEWEL, i + 3, { bands: 3, rosette: 1 }));
  }
  B.on(ex, ez, ew, ed, "s", 0, base, () => archDoor(B, 0.24, 0.31, darkSt, "#3f2a1d", { pointed: 1, hood: 1 }));
  B.on(ex, ez, ew, ed, "s", 0, base + 0.58, () => roseWindow(B, 0.185, lime2));
  /* blind Gothic lancet gable arcade above rose window */
  B.fine(() => B.on(ex, ez, ew, ed, "s", 0, ey + 0.06, () => {
    for (const u of [-0.11, 0, 0.11]) {
      const h = u === 0 ? 0.20 : 0.13;
      B.box(u, 0, 0.008, 0.064, h, 0.012, ASH(tone(lime.c, 0.78)));
      B.box(u, h - 0.004, 0.012, 0.076, 0.016, 0.016, lime2);
    }
  }));
  B.at(ex, ey, ez, HP, () => gableRoof(B, 0, 0, 0, ed, 0.46, ew, slate, lime, { e: 0.048, trim: darkSt, ridge: GOLD, coping: lime2, apexFinial: 0 }));
  ridgeCrest(B, ex, ey + 0.462, ez, ed - 0.12, GOLD, 1);
  for (const sx of [-1, 1]) miniSpire(B, ex + sx * (ew / 2), ey, ez + ed / 2, 0.092, 0.34, lime2, slateDark, 1);
  crossFinial(B, ex, ey + 0.45, ez + ed / 2 - 0.02, 0.17, GOLD);
  crossFinial(B, ex, ey + 0.45, ez - ed / 2 + 0.02, 0.14, GOLD);

  /* Slender Square Clock Tower — raised tall so live B.clocks dials sit proud above all roofs! */
  const kx = 0.45, kz = -0.58, kw = 0.34, kh = 1.54, ky = base + kh;
  B.box(kx, -0.04, kz, kw + 0.04, base + 0.04, kw + 0.04, { ...darkSt, skip: "b" });
  B.box(kx, base, kz, kw, kh, kw, { ...lime, skip: "tb" });
  B.mid(() => {
    for (const fy of [0.64, 1.06, 1.40, ky - 0.02]) B.box(kx, fy, kz, kw + 0.042, 0.028, kw + 0.042, lime2);
    for (const s of [-1, 1]) for (const t of [-1, 1]) miniSpire(B, kx + s * (kw / 2), ky, kz + t * (kw / 2), 0.068, 0.22, lime2, slateDark, 1);
  });
  corbels(B, kx, ky - 0.072, kz, kw, kw, lime2);
  const dialR = 0.112;
  for (const s of ["s", "e", "n", "w"]) {
    B.on(kx, kz, kw, kw, s, 0, base + 1.15, () => {
      const n = B.lod ? 10 : 14, p = [];
      for (let i = 0; i < n; i++) { const a = TAU * i / n; p.push([sin(a) * dialR, dialR + cos(a) * dialR, 0.012]); }
      p.reverse();
      B.poly(p, { m: M.GLOW, c: "#f4ead0", ao: 1, uv: p.map((q) => [q[0], q[1]]) });
      B.mid(() => {
        for (let i = 0; i < 12; i++) {
          const a = TAU * i / 12, b = TAU * (i + 1) / 12;
          B.poly([
            [sin(a) * dialR * 0.92, dialR + cos(a) * dialR * 0.92, 0.015],
            [sin(b) * dialR * 0.92, dialR + cos(b) * dialR * 0.92, 0.015],
            [sin(b) * dialR * 1.10, dialR + cos(b) * dialR * 1.10, 0.015],
            [sin(a) * dialR * 1.10, dialR + cos(a) * dialR * 1.10, 0.015],
          ], GOLD);
        }
      });
      B.fine(() => {
        for (let i = 0; i < 12; i++) {
          const a = TAU * i / 12;
          B.bar([sin(a) * dialR * 0.72, dialR + cos(a) * dialR * 0.72, 0.016], [sin(a) * dialR * 0.88, dialR + cos(a) * dialR * 0.88, 0.016], 0.008, IRON);
        }
      });
      if (s === "s" || s === "e") {
        (B.clocks = B.clocks || []).push([...B.pt([0, dialR, 0.02]), Math.atan2(B.T.s, B.T.c), dialR]);
      }
    });
  }
  for (const s of "snew") {
    B.on(kx, kz, kw, kw, s, 0, base + 1.40, () => B.box(0, 0, 0.008, 0.16, 0.12, 0.014, DARK_CAV));
    B.fine(() => B.on(kx, kz, kw, kw, s, 0, base + 1.40, () => {
      for (let i = 0; i < 4; i++) B.box(0, 0.018 + i * 0.026, 0.015, 0.15, 0.010, 0.008, PLK("#6d5238"));
    }));
  }
  B.at(kx, 0, kz, 0, () => prism(B, 4, [[kw * 0.56, ky], [kw * 0.24, ky + 0.30], [0, ky + 0.56]], slateDark));
  B.mid(() => {
    knob(B, kx, ky + 0.54, kz, 0.024, 0.044, GOLD, 6);
    crossFinial(B, kx, ky + 0.57, kz, 0.12, GOLD);
  });

  /* Rear Slender Observatory Turret — raised slightly to stand proud behind gilded cresting */
  const ox = 0.08, oz = -0.72, or = 0.145, oh = 1.18;
  B.lathe(ox, oz, [[or + 0.02, -0.02], [or, base], [or, oh]], B.lod ? 10 : 14, lime);
  B.mid(() => {
    B.lathe(ox, oz, [[or + 0.024, oh - 0.02], [or + 0.042, oh + 0.018], [or + 0.032, oh + 0.042], [or - 0.01, oh + 0.042]], 10, lime2);
    B.ring(ox, oh + 0.056, oz, or + 0.024, 0.007, 12, IRON);
  });
  B.lathe(ox, oz, [[or + 0.012, oh - 0.005], [or + 0.010, oh + 0.042], [or * 0.94, oh + 0.11], [or * 0.65, oh + 0.19], [or * 0.22, oh + 0.24], [0, oh + 0.25]], B.lod ? 10 : 14, COPPER);
  B.fine(() => {
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      B.bar([ox + sin(a) * or * 0.98, oh + 0.044, oz + cos(a) * or * 0.98], [ox, oh + 0.248, oz], 0.007, GOLD);
    }
    B.bar([ox, oh + 0.16, oz + 0.04], [ox + 0.06, oh + 0.28, oz + 0.16], 0.018, GOLD);
    B.ring(ox, oh + 0.30, oz, 0.042, 0.006, 10, { ...GOLD, up: 1 });
    B.at(ox, oh + 0.30, oz, HP, () => B.ring(0, 0, 0, 0.040, 0.006, 10, { ...GOLD, up: 1 }));
  });

  /* Open Front Courtyard, Gothic Curb, Armillary Fountain & Lamps */
  for (const s of [-1, 1]) {
    lowWall(B, s * 1.38, 0.86, s * 0.72, 0.86, 0.13, lime2, lime, { baluster: 1 });
    lowWall(B, s * 1.38, -0.88, s * 1.38, 0.86, 0.13, lime2, lime, { baluster: 1 });
    gatePier(B, s * 0.72, 0.86, 0.29, lime2, lime, { lamp: 1, banner: s > 0 ? "#24486e" : "#8d3129" });
  }
  lowWall(B, -1.38, -0.88, 1.38, -0.88, 0.13, lime2, lime);
  hedge(B, -1.06, 0.60, 0.44, 0.10, 0.12, lime2);
  hedge(B, 1.14, 0.60, 0.36, 0.10, 0.12, lime2);
  armillaryFountain(B, 0.65, 0.55);

  lampPost(B, -0.32, 0.00, 0.33, 1);
  lampPost(B, 0.24, 0.00, 0.33, 1);
  mountedLamp(B, tx - 0.18, base + 0.26, tz + td / 2 + 0.04, { r: 1.9, k: 0.72, skipFar: 1 });
  mountedLamp(B, ex + 0.18, base + 0.26, ez + ed / 2 + 0.04, { r: 1.9, k: 0.72, skipFar: 1 });
}

/* ---------- Dispatcher ---------- */
export function school(B, l) {
  const lv = Math.max(1, Math.min(5, l | 0));
  if (lv === 1) schoolL1(B);
  else if (lv === 2) schoolL2(B);
  else if (lv === 3) schoolL3(B);
  else if (lv === 4) schoolL4(B);
  else schoolL5(B);
}

export const SCHOOL = { school };
BIG.school = school;

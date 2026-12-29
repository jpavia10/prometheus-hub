/* The healer (CF-CIVIC-03, after Neon sheets healer-lv1, healer-lv3, healer-lv5):
   2 by 2 footprint (|x| <= 0.97, |z| <= 0.97), front facing +z.
   Five distinct, strictly monotonic architectural grades:
     1. Village Herb-Healer's Cottage (half-timbered plaster, thick layered golden thatch w/ crossed ridge poles & moss,
        stone chimney w/ quoins, sheltered timber porch & hanging herbs, mortar workbench, west linen rack,
        rainwater gutter/barrel/trough/stone basin, flowerpots & rustic split-rail fence)
     2. Timber & Plaster Infirmary with Drying Porch (cobble yard, terracotta shingled roof w/ 2 dormers, ridge bell-cote,
        west L-projection w/ gable truss, east herb-drying lean-to w/ jar shelf, raised physic beds clear of WORK.healer,
        linen rack & stone cistern)
     3. L-Plan Limestone & Half-Timbered Infirmary (dressed limestone ground, jettied half-timbered upper east wing,
        terracotta barrel-tiled roofs, 3 chimneys, central bell-cote, arched stone entrance porch w/ voussoirs, benches & ivy,
        inner L herb-drying gallery, walled physic garden w/ tiered fountain, arched gate, raised beds, east drying rack & herb cart)
     4. Two-Storey Vaulted Stone & Slate Hospice (5-bay arched healing loggia w/ stone columns & balustrade, blue-slate roofs,
        dormers, stepped buttresses, flanking wings, octagonal verdigris-copper lantern turret, formal courtyard basin,
        parterre herb beds, vine arches, gate piers w/ urns & heraldic banners)
     5. Grand Gothic Hospital Sanctuary (tall central Gothic nave w/ triple glowing lancets, 12-petal golden sunburst rose,
        stepped buttresses & flying arches, gilded octagonal lantern dome w/ 12-ray sunburst finial, flanking 2-tier arcaded
        cloister wings w/ colonnettes & balusters, west glass conservatory herbarium, east drying porch, rear-west bell-turret,
        formal parterre courtyard w/ vine arches, gilded lamps, south balustrade & tiered marble fountain at [0.38, 0.22])
   Front courtyard keeps WORK.healer ([-0.3, 0.6], [0.0, 0.6]) unobstructed at y in [0.06, 0.23]. */

import { MAT as M, tone } from "./build.js";
import { BIG } from "./big.js";
import { lamp as wallLamp } from "./lamps.js";
import { prism, rim, buttress } from "./wonderkit.js";
import { beam, framed, quoins, TIM, TIM2 } from "./gaming.js";

const PI = Math.PI, HP = PI / 2, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const ST = 0.34;
const h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- material helpers (always explicit m) ---------- */
const PLK = (c = "#6f4e32", ao = 1) => ({ m: M.PLANK, c, ao });
const LOG = (c = "#7b5a3c", ao = 1) => ({ m: M.LOG, c, ao });
const ASH = (c = "#d4c8b0", ao = 1) => ({ m: M.ASHLAR, c, ao });
const MRB = (c = "#ece5d5", ao = 1) => ({ m: M.MARBLE, c, ao });
const RUB = (c = "#9c9281", ao = 1) => ({ m: M.RUBBLE, c, ao });
const BRK = (c = "#a05a42", ao = 1) => ({ m: M.BRICK, c, ao });
const PLS = (c = "#e4d8bd", ao = 1) => ({ m: M.PLASTER, c, ao });
const THT = (c = "#b79b55", ao = 1) => ({ m: M.THATCH, c, ao });
const TIL = (c = "#b35834", ao = 1) => ({ m: M.TILE, c, ao });
const SLT = (c = "#4b5a6c", ao = 1) => ({ m: M.SLATE, c, ao });
const MET = (c = "#3d3a37", ao = 1) => ({ m: M.METAL, c, ao });
const CLO = (c = "#ece3cf", ao = 1) => ({ m: M.CLOTH, c, ao });
const FLG = (c = "#aba18f", ao = 1) => ({ m: M.FLAG, c, ao });
const LEF = (c = "#4f7738", ao = 1) => ({ m: M.LEAF, c, ao });
const SOL = (c = "#6a593f", ao = 1) => ({ m: M.SOIL, c, ao });
const WAT = (c = "#5a90a4", ao = 1) => ({ m: M.WATER, c, ao });

const GOLD = MET("#d8aa3d"), GOLD_HI = MET("#f2cb5c"), BRONZE = MET("#b98a4a"), IRON = MET("#3b3a3f"), COPPER = MET("#4c8d7b");
const DARK_CAV = CLO("#1a1512", 0.68);
const GLASS_WARM = ["#e6ae4e", "#d8963a", "#f0c468", "#cc8838"];
const GLASS_HERB = ["#7ea89a", "#8cb6a8", "#6d988c"];

/* ---------- clean primitives (no B.blob, no wonderkit.pinnacle, no wonderkit.doorway) ---------- */
function prismAt(B, x, y, z, n, prof, o, yaw = 0) {
  B.at(x, y, z, yaw, () => prism(B, n, prof, o));
}

function knob(B, x, y, z, r, h, o, n = 6) {
  const s = B.lod === 2 ? 5 : B.lod ? Math.max(5, Math.round(n * 0.8)) : n;
  B.lathe(x, z, [[Math.max(0.004, r * 0.55), y], [r, y + h * 0.44], [0, y + h]], s, o);
}

/* clean non-degenerate pointed arch outline (no duplicate vertices) */
function cleanOgive(w, h, n = 3, k = 1.0) {
  const r = w * k, cx = r - w / 2;
  const pk = Math.sqrt(Math.max(0.0001, r * r - cx * cx));
  const s = Math.max(0.02, h - pk);
  const top = Math.acos(Math.max(-0.999, Math.min(0.999, cx / r)));
  const pts = [[-w / 2, 0]];
  for (let i = 1; i <= n; i++) {
    const a = PI - top * (i / n);
    pts.push([cx + cos(a) * r, s + sin(a) * r]);
  }
  for (let i = n - 1; i >= 1; i--) {
    const a = PI - top * (i / n);
    pts.push([-(cx + cos(a) * r), s + sin(a) * r]);
  }
  pts.push([w / 2, 0]);
  return { pts, s, pk };
}

/* glowing M.GLASS pane with explicit win id & optional flat mullions */
function glassPane(B, x, y, z, w, h, c = "#e2a648", o = {}) {
  const id = 1 + (B.win++ % 250);
  const g = { m: M.GLASS, c, ao: 1, win: id, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] };
  B.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], g);
  if (o.mullions && B.lod === 0) {
    const fm = o.frame || PLK("#4c3523"), t = o.mt || 0.006, mx = o.mx || 2, my = o.my || 2, zm = z + 0.004;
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

/* shuttered casement window with explicit materials & optional flowerbox */
function casement(B, w, h, o = {}) {
  const fm = o.frame || PLK("#503824"), c = o.glass || GLASS_WARM[Math.abs(o.seed || 0) % GLASS_WARM.length];
  if (B.lod === 2) { glassPane(B, 0, 0, 0.010, w, h, c); return; }
  glassPane(B, 0, 0, 0.010, w, h, c, { mullions: !o.plain, frame: fm, mx: o.mx || 2, my: o.my || 2, mt: 0.0055 });
  B.mid(() => {
    const e = o.trim || 0.015, z = 0.010;
    B.box(0, h, z, w + e * 2.2, e, 0.022, { ...fm, skip: "nb", bottom: 1 });
    for (const s of [-1, 1]) B.box(s * (w / 2 + e / 2), -0.004, z, e, h + 0.006, 0.020, { ...fm, skip: "nb" });
    B.box(0, -0.017, z + 0.006, w + e * 2.6, 0.017, 0.034, { ...(o.sill || ASH("#b8ae99")), skip: "nb", bottom: 1 });
  });
  if (o.shut) B.fine(() => {
    const sw = w * 0.44, sh = h * 0.96, sc = PLK(o.shut);
    for (const s of [-1, 1]) {
      B.at(s * (w / 2 + 0.012), 0.004, 0.015, s * 0.34, () => {
        B.box(s * sw / 2, 0, 0, sw, sh, 0.011, { ...sc, bottom: 1 });
        for (const v of [sh * 0.22, sh * 0.78]) B.box(s * sw / 2, v, 0.007, sw * 0.86, 0.011, 0.005, { ...PLK(tone(o.shut, 0.76)), skip: "nb" });
      });
    }
  });
  if (o.flower) B.fine(() => {
    B.box(0, -0.032, 0.022, w + 0.024, 0.020, 0.028, { ...PLK("#6b4a2f"), bottom: 1 });
    for (let i = 0; i < 3; i++) {
      const fx = -w * 0.30 + i * w * 0.30;
      prismAt(B, fx, 0, 0.024, 5, [[0.010, -0.014], [0.015, 0.004], [0.006, 0.014]], LEF(i === 1 ? o.flower : "#56803e"));
    }
  });
}

/* round-arched glowing window with clean stone surround & mullions */
function roundArchWin(B, w, h, stone, seed = 1, o = {}) {
  const r = w / 2, ys = Math.max(0.02, h - r), n = B.lod === 2 ? 4 : B.lod ? 5 : 7, z = 0.010;
  const col = o.glass || GLASS_WARM[Math.abs(seed) % GLASS_WARM.length];
  const P = [[-r, 0]];
  for (let i = 0; i <= n; i++) { const a = PI - PI * i / n; P.push([cos(a) * r, ys + sin(a) * r]); }
  P.push([r, 0]);
  const V = P.slice().reverse().map(([a, b]) => [a, b, z]);
  B.poly(V, { m: M.GLASS, c: col, ao: 1, win: 1 + (B.win++ % 250), uv: V.map(([a, b]) => [a / w + 0.5, b / h]) });
  if (B.lod < 2) {
    B.mid(() => {
      rim(B, P, o.rim || 0.016, o.deep || 0.018, 0.002, stone);
      B.box(0, -0.016, 0.018, w + 0.052, 0.017, 0.036, { ...stone, c: tone(stone.c, 1.06), bottom: 1, skip: "n" });
    });
    B.fine(() => {
      const m = o.frame || PLK("#463322");
      B.poly([[-0.004, 0, z + 0.004], [0.004, 0, z + 0.004], [0.004, h - 0.004, z + 0.004], [-0.004, h - 0.004, z + 0.004]], m);
      B.poly([[-r + 0.002, ys * 0.52, z + 0.004], [r - 0.002, ys * 0.52, z + 0.004], [r - 0.002, ys * 0.52 + 0.007, z + 0.004], [-r + 0.002, ys * 0.52 + 0.007, z + 0.004]], m);
      if (o.keystone) B.box(0, h + 0.002, 0.016, 0.028, 0.034, 0.026, { ...MRB("#ebe3d2"), bottom: 1 });
    });
  }
}

/* Gothic pointed lancet window with true M.GLASS panes & win ids */
function lancetGlass(B, w, h, stone, seed = 1, o = {}) {
  const { s, pk } = cleanOgive(w, h, B.lod ? 2 : 3, 1.0);
  const z = 0.010, cols = o.colors || GLASS_WARM, id = 1 + (B.win++ % 250);
  if (B.lod === 2) {
    B.poly([[-w / 2, 0, z], [w / 2, 0, z], [w / 2, s, z], [0, h, z], [-w / 2, s, z]], { m: M.GLASS, c: cols[seed % cols.length], ao: 1, win: id });
    return;
  }
  const bands = B.lod ? 2 : (o.bands || 3), two = o.lights !== undefined ? o.lights > 1 : w >= 0.13;
  for (let i = 0; i < bands; i++) {
    const y0 = s * i / bands, y1 = s * (i + 1) / bands;
    for (const q of two ? [-1, 1] : [0]) {
      const a = q < 0 ? -w / 2 : q > 0 ? 0 : -w / 2, b = q < 0 ? 0 : w / 2;
      B.poly([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], {
        m: M.GLASS, c: cols[(i + (q > 0 ? 1 : 0) + seed) % cols.length], ao: 1, win: 1 + (B.win++ % 250), uv: [[0, 0], [1, 0], [1, 1], [0, 1]],
      });
    }
  }
  const head = [[-w / 2, s, z], [w / 2, s, z], [w * 0.28, s + pk * 0.62, z], [0, h, z], [-w * 0.28, s + pk * 0.62, z]];
  B.poly(head, { m: M.GLASS, c: cols[(seed + 2) % cols.length], ao: 1, win: id, uv: head.map(([px, py]) => [px / w + 0.5, (py - s) / pk]) });
  B.mid(() => {
    const e = 0.015;
    B.box(-w / 2 - e / 2, 0, 0.010, e, s, 0.020, { ...stone, skip: "nb" });
    B.box(w / 2 + e / 2, 0, 0.010, e, s, 0.020, { ...stone, skip: "nb" });
    B.bar([-w / 2 - e * 0.5, s, 0.011], [0, h + e * 0.6, 0.011], e * 1.05, stone);
    B.bar([w / 2 + e * 0.5, s, 0.011], [0, h + e * 0.6, 0.011], e * 1.05, stone);
    if (two) B.box(0, 0, 0.013, 0.010, s + 0.004, 0.018, { ...stone, skip: "nb" });
    B.box(0, -0.015, 0.017, w + 0.048, 0.016, 0.036, { ...stone, c: tone(stone.c, 1.06), bottom: 1, skip: "n" });
  });
  B.fine(() => {
    B.bar([-w / 2 - 0.026, s + 0.003, 0.018], [0, h + 0.030, 0.018], 0.014, ASH(tone(stone.c, 1.08)));
    B.bar([w / 2 + 0.026, s + 0.003, 0.018], [0, h + 0.030, 0.018], 0.014, ASH(tone(stone.c, 1.08)));
    for (let i = 1; i < bands; i++) {
      const vy = s * i / bands;
      B.poly([[-w / 2, vy - 0.003, z + 0.004], [w / 2, vy - 0.003, z + 0.004], [w / 2, vy + 0.003, z + 0.004], [-w / 2, vy + 0.003, z + 0.004]], IRON);
    }
    if (o.sun) {
      const r = w * 0.16, cy = s + pk * 0.34, q = [];
      for (let i = 0; i < 8; i++) { const a = -i / 8 * TAU; q.push([sin(a) * r, cy + cos(a) * r, z + 0.005]); }
      B.poly(q, { m: M.GLASS, c: "#f4cb5a", ao: 1, win: 1 + (B.win++ % 250), uv: q.map((p) => [p[0], p[1]]) });
      B.ring(0, cy, z + 0.008, r * 1.06, 0.005, 10, { ...GOLD, up: 1 });
    }
  });
}

/* golden sunburst / rose medallion window for L5 Gothic hall gable */
function sunRose(B, R, stone) {
  const n = B.lod === 2 ? 6 : 12, st = TAU / n, id = 1 + (B.win++ % 250);
  if (B.lod === 2) {
    const p = [];
    for (let i = 0; i < 6; i++) { const a = -i / 6 * TAU; p.push([sin(a) * R, cos(a) * R, 0.012]); }
    B.poly(p, { m: M.GLASS, c: "#f0c254", ao: 1, win: id });
    return;
  }
  const back = [];
  for (let i = 0; i < 12; i++) { const a = -i / 12 * TAU; back.push([sin(a) * R * 1.06, cos(a) * R * 1.06, 0.004]); }
  B.poly(back, ASH(tone(stone.c, 0.60), 0.8));
  for (let i = 0; i < n; i++) {
    const a0 = i * st - st * 0.38, a1 = i * st + st * 0.38, am = i * st;
    const p = [
      [sin(a0) * R * 0.24, cos(a0) * R * 0.24, 0.011],
      [sin(a1) * R * 0.24, cos(a1) * R * 0.24, 0.011],
      [sin(a1) * R * 0.78, cos(a1) * R * 0.78, 0.011],
      [sin(am) * R * 0.94, cos(am) * R * 0.94, 0.011],
      [sin(a0) * R * 0.78, cos(a0) * R * 0.78, 0.011],
    ];
    B.poly(p, { m: M.GLASS, c: i % 2 ? "#f2c85c" : "#dfa242", ao: 1, win: 1 + (B.win++ % 250), uv: p.map((q) => [q[0] / R * 0.5 + 0.5, q[1] / R * 0.5 + 0.5]) });
  }
  const eye = [];
  for (let i = 0; i < 8; i++) { const a = -i / 8 * TAU; eye.push([sin(a) * R * 0.22, cos(a) * R * 0.22, 0.014]); }
  B.poly(eye, { m: M.GLASS, c: "#ffdf78", ao: 1, win: id });
  B.mid(() => {
    B.ring(0, 0, 0.016, R * 1.04, 0.014, 16, { ...stone, up: 1 });
    B.ring(0, 0, 0.017, R * 0.22, 0.006, 10, { ...GOLD, up: 1 });
  });
  B.fine(() => {
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * st, w = 0.0055, px = cos(a) * w, py = -sin(a) * w;
      B.poly([
        [sin(a) * R * 0.22 - px, cos(a) * R * 0.22 - py, 0.015],
        [sin(a) * R * 0.96 - px, cos(a) * R * 0.96 - py, 0.015],
        [sin(a) * R * 0.96 + px, cos(a) * R * 0.96 + py, 0.015],
        [sin(a) * R * 0.22 + px, cos(a) * R * 0.22 + py, 0.015],
      ], GOLD);
    }
  });
}

/* arched oak door with cut-stone or timber surround (non-degenerate!) */
function archDoor(B, w, h, frame, woodC = "#5c3d22", o = {}) {
  const arch = o.pointed ? cleanOgive(w, h, B.lod ? 2 : 3, 0.92) : (() => {
    const n = B.lod ? 4 : 6, r = Math.min(w * 0.48, h * 0.34), ys = h - r, pts = [[-w / 2, 0]];
    for (let i = 0; i <= n; i++) { const a = PI - PI * i / n; pts.push([cos(a) * (w / 2), ys + sin(a) * r]); }
    pts.push([w / 2, 0]); return { pts, s: ys, pk: r };
  })();
  const P = arch.pts, fill = P.slice().reverse().map(([a, b]) => [a, b, 0.009]);
  if (o.glow) {
    B.poly([[w * 0.14, 0.005, 0.008], [-w * 0.44, 0.005, 0.008], [-w * 0.44, arch.s, 0.008], [w * 0.14, arch.s, 0.008]], { m: M.GLOW, c: "#e6a84c", ao: 1 });
    B.poly([[w * 0.02, 0.006, 0.014], [w * 0.48, 0.006, 0.014], [w * 0.48, arch.s + 0.01, 0.014], [w * 0.02, arch.s + 0.01, 0.014]], PLK(woodC));
    B.poly([[-w * 0.48, arch.s, 0.009], [w * 0.48, arch.s, 0.009], [w * 0.34, h - 0.01, 0.009], [-w * 0.34, h - 0.01, 0.009]], PLK(tone(woodC, 0.85)));
  } else {
    B.poly(fill, { ...PLK(woodC), uv: fill.map((q) => [q[0] * 1.4, q[1] * 1.4]) });
  }
  if (B.lod === 2) return;
  B.mid(() => {
    rim(B, P, o.rim || 0.020, o.deep || 0.020, 0.002, frame);
    if (o.step !== 0) B.box(0, -0.020, 0.042, w + 0.10, 0.024, 0.084, { ...ASH("#b9af9b"), skip: "b" });
  });
  B.fine(() => {
    if (!o.glow) {
      B.poly([[-0.004, 0.006, 0.013], [0.004, 0.006, 0.013], [0.004, arch.s + 0.02, 0.013], [-0.004, arch.s + 0.02, 0.013]], PLK("#2e1e12"));
      for (const v of [h * 0.24, h * 0.56]) B.poly([[-w * 0.44, v, 0.013], [w * 0.44, v, 0.013], [w * 0.44, v + 0.011, 0.013], [-w * 0.44, v + 0.011, 0.013]], IRON);
      for (const q of [-1, 1]) B.poly([[q * 0.018 - 0.007, h * 0.38, 0.015], [q * 0.018 + 0.007, h * 0.38, 0.015], [q * 0.018 + 0.007, h * 0.41, 0.015], [q * 0.018 - 0.007, h * 0.41, 0.015]], o.gold ? GOLD : IRON);
      for (let i = 1; i < 4; i++) {
        const vx = -w * 0.42 + w * 0.84 * (i / 4);
        B.poly([[vx - 0.002, 0.006, 0.012], [vx + 0.002, 0.006, 0.012], [vx + 0.002, arch.s, 0.012], [vx - 0.002, arch.s, 0.012]], PLK("#342214"));
      }
    } else {
      for (const v of [h * 0.24, h * 0.56]) B.poly([[0.04, v, 0.017], [w * 0.46, v, 0.017], [w * 0.46, v + 0.010, 0.017], [0.04, v + 0.010, 0.017]], IRON);
    }
  });
}

/* custom gable roof with explicit materials, shingle/slate courses, thatch spars, moss & coping */
function gableRoof(B, x, y, z, w, h, d, R, gableMat, o = {}) {
  const e = o.e === undefined ? 0.055 : o.e;
  const a = w / 2 + e, b = d / 2 + e, dy = h * e / (d / 2), L = Math.hypot(h + dy, b);
  const y0 = y - dy, y1 = y + h, trim = o.trim || PLK("#5a412a");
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
  /* overlapping roof tile/slate/thatch courses seated flush on the slope */
  if (o.courses) B.fine(() => {
    const rows = Math.max(4, Math.round(L / (R.m === M.THATCH ? 0.085 : 0.072)));
    for (const s of [1, -1]) for (let r = 0; r < rows; r++) {
      const t = (r + 0.08) / rows, py = y0 + (y1 - y0) * t + 0.004, pz = z + s * (b * (1 - t) + 0.004);
      const col = tone(R.c, r % 2 ? 0.89 : 1.07);
      const p = s > 0
        ? [[x - a, py - 0.011, pz + 0.006], [x + a, py - 0.011, pz + 0.006], [x + a, py + 0.005, pz], [x - a, py + 0.005, pz]]
        : [[x + a, py - 0.011, pz - 0.006], [x - a, py - 0.011, pz - 0.006], [x - a, py + 0.005, pz], [x + a, py + 0.005, pz]];
      B.poly(p, { m: R.m, c: col, ao: r % 3 === 0 ? 0.80 : 0.95, uv: [[0, 0], [2 * a, 0], [2 * a, 0.02], [0, 0.02]] });
    }
  });
  B.mid(() => {
    const T = R.m === M.THATCH ? 0.046 : 0.025;
    const fMat = R.m === M.THATCH ? THT(tone(R.c, 0.78)) : trim;
    for (const s of [1, -1]) for (const t of [1, -1]) {
      const X = x + s * a;
      const p = [[X, y0 - T, z + t * b], [X, y0 + 0.012, z + t * b], [X, y1 + 0.012, z], [X, y1 - T * 1.4, z]];
      B.poly(s * t > 0 ? [p[0], p[3], p[2], p[1]] : p, { ...fMat, ao: 0.94 });
    }
    for (const t of [1, -1]) {
      const p = [[x - a, y0 - T, z + t * b], [x + a, y0 - T, z + t * b], [x + a, y0, z + t * b], [x - a, y0, z + t * b]];
      B.poly(t > 0 ? p : [p[1], p[0], p[3], p[2]], { ...fMat, ao: 0.82 });
      const u = [[x - a, y0 - 0.008, z + t * (d / 2)], [x + a, y0 - 0.008, z + t * (d / 2)], [x + a, y0 - 0.008, z + t * b], [x - a, y0 - 0.008, z + t * b]];
      B.poly(t > 0 ? u.slice().reverse() : u, { ...PLK("#4a3625"), ao: 0.54 });
    }
    if (R.m === M.THATCH) {
      B.box(x, y1 - 0.018, z, 2 * a, 0.042, 0.090, { ...THT(tone(R.c, 1.04)), bottom: 1 });
      const n = Math.max(5, Math.round((2 * a - 0.08) / 0.13));
      for (let i = 0; i < n; i++) {
        const u = x - a + 0.05 + i * (2 * a - 0.10) / (n - 1);
        B.bar([u, y1 - 0.030, z + 0.068], [u, y1 + 0.056, z - 0.048], 0.012, LOG("#6f5236"));
        B.bar([u + 0.008, y1 - 0.030, z - 0.068], [u + 0.008, y1 + 0.056, z + 0.048], 0.012, LOG("#7d5d3f"));
      }
      B.fine(() => {
        for (const s of [-1, 1]) B.bar([x - a + 0.02, y1 - 0.004, z + s * 0.050], [x + a - 0.02, y1 - 0.004, z + s * 0.050], 0.009, LOG("#856644"));
      });
    } else {
      const rMat = o.ridge || { m: R.m, c: tone(R.c, 0.84) };
      B.box(x, y1 - 0.010, z, 2 * a, 0.030, 0.044, { ...rMat, bottom: 1 });
    }
  });
  if (o.coping) B.mid(() => {
    const cMat = o.coping;
    for (const s of [1, -1]) {
      const X = x + s * (w / 2 + 0.004);
      for (const t of [1, -1]) B.bar([X, y0 + 0.006, z + t * b], [X, y1 + 0.020, z], 0.032, cMat);
      if (o.cross) crossFinial(B, X, y1 + 0.018, z, 0.088, o.cross);
      else if (o.apex) knob(B, X, y1 + 0.012, z, 0.020, 0.070, o.apex, 5);
    }
  });
  if (o.moss) B.fine(() => {
    const cols = ["#5c7636", "#6d8840", "#4f682e"];
    for (let i = 0; i < o.moss; i++) {
      const s = i % 3 === 0 ? -1 : 1;
      const t = 0.14 + 0.70 * h1(i * 7.3 + x * 11);
      const u = (h1(i * 5.1 + z * 13) - 0.5) * (w - 0.12);
      const py = y0 + (y1 - y0) * t + 0.005, pz = z + s * (b * (1 - t) + 0.005);
      const pw = 0.050 + 0.038 * h1(i + 2), pd = 0.044 + 0.028 * h1(i + 9);
      const slopeDy = (y1 - y0) / L * pd, slopeDz = -s * b / L * pd;
      const p = s > 0
        ? [[x + u - pw, py, pz], [x + u + pw, py, pz], [x + u + pw * 0.7, py + slopeDy, pz + slopeDz], [x + u - pw * 0.6, py + slopeDy, pz + slopeDz]]
        : [[x + u + pw, py, pz], [x + u - pw, py, pz], [x + u - pw * 0.6, py + slopeDy, pz + slopeDz], [x + u + pw * 0.7, py + slopeDy, pz + slopeDz]];
      B.poly(p, LEF(cols[i % cols.length]));
    }
  });
}

/* custom hip roof with explicit materials */
function hipRoof(B, x, y, z, w, h, d, R, o = {}) {
  const e = o.e === undefined ? 0.040 : o.e;
  const a = w / 2 + e, b = d / 2 + e, r = (o.ridge0 || 0) * w / 2, y0 = y - 0.010, y1 = y + h;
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
    const fMat = o.trim || PLK("#523b26"), th = 0.020;
    for (const s of [1, -1]) {
      B.poly(s > 0 ? [[x - a, y0 - th, z + b], [x + a, y0 - th, z + b], [x + a, y0, z + b], [x - a, y0, z + b]]
        : [[x + a, y0 - th, z - b], [x - a, y0 - th, z - b], [x - a, y0, z - b], [x + a, y0, z - b]], { ...fMat, ao: 0.80 });
      B.poly(s > 0 ? [[x + a, y0 - th, z + b], [x + a, y0 - th, z - b], [x + a, y0, z - b], [x + a, y0, z + b]]
        : [[x - a, y0 - th, z - b], [x - a, y0 - th, z + b], [x - a, y0, z + b], [x - a, y0, z - b]], { ...fMat, ao: 0.80 });
    }
    if (r > 0.002) B.box(x, y1 - 0.008, z, 2 * r + 0.02, 0.022, 0.036, o.ridge || { m: R.m, c: tone(R.c, 0.85) });
  });
}

/* roof dormer (skipped at LOD 2 to keep LOD 2 lean) */
function roofDormer(B, x, y, z, yaw, w, h, d, wallMat, roofMat, o = {}) {
  B.mid(() => B.at(x, y, z, yaw, () => {
    B.box(0, -0.05, -d / 2, w, h + 0.05, d, { ...wallMat, skip: "b" });
    B.at(0, h, -d / 2, HP, () => gableRoof(B, 0, 0, 0, d + 0.02, o.rise || w * 0.52, w, roofMat, wallMat, { e: 0.022 }));
    B.at(0, 0.025, 0.002, 0, () => casement(B, w * 0.56, h * 0.62, { frame: PLK("#4c3422"), sill: ASH("#bcb29e"), seed: o.seed || 2, mx: 2, my: 2, flower: o.flower }));
  }));
}

/* gilded ridge cresting along x (or z when rot=1) */
function ridgeCrest(B, x, y, z, len, mat, rot = 0) {
  B.fine(() => B.at(x, y, z, rot ? HP : 0, () => {
    const n = Math.max(4, Math.round(len / 0.080));
    B.box(0, -0.008, 0, len, 0.018, 0.014, { ...mat, bottom: 1 });
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * len / n;
      B.poly([[u - 0.012, 0.008, 0.002], [u + 0.012, 0.008, 0.002], [u, 0.050, 0]], mat);
      B.poly([[u + 0.012, 0.008, -0.002], [u - 0.012, 0.008, -0.002], [u, 0.050, 0]], mat);
    }
  }));
}

/* Gothic cross finial (grounded downward into support, skipped at LOD 2) */
function crossFinial(B, x, y, z, h = 0.095, mat = GOLD) {
  B.mid(() => {
    B.box(x, y - 0.022, z, 0.012, h + 0.022, 0.012, mat);
    B.box(x, y + h * 0.56, z, h * 0.62, 0.011, 0.012, { ...mat, bottom: 1 });
  });
}

/* custom mini-spire pinnacle (NO B.blob, NO wonderkit.pinnacle) */
function spirePin(B, x, y, z, w, h, stone, mat = GOLD) {
  B.mid(() => {
    B.box(x, y - 0.024, z, w, h * 0.36 + 0.024, w, stone);
    prismAt(B, x, y + h * 0.34, z, 4, [[w * 0.44, 0], [0, h * 0.66]], stone);
    B.fine(() => {
      B.box(x, y + h * 0.32, z, w + 0.018, 0.018, w + 0.018, { ...ASH(tone(stone.c, 1.08)), bottom: 1 });
      B.box(x, y + h - 0.014, z, 0.010, 0.048, 0.010, mat);
      knob(B, x, y + h + 0.024, z, 0.012, 0.022, mat, 5);
    });
  });
}

/* clean flying buttress arc connecting outer pier toward upper nave wall */
function flyArch(B, x0, y0, x1, y1, z, stone) {
  B.mid(() => {
    const n = B.lod ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const ax = x0 + (x1 - x0) * t0, bx = x0 + (x1 - x0) * t1;
      const ay = y0 + (y1 - y0) * t0 + sin(t0 * PI) * 0.036;
      const by = y0 + (y1 - y0) * t1 + sin(t1 * PI) * 0.036;
      B.bar([ax, ay, z], [bx, by, z], 0.028, stone);
    }
  });
}

/* stone chimney stack with corbelled neck, flue pots, optional quoins & smoke */
function chimneyStack(B, x, y, z, w, h, mat = RUB("#9b9180"), smokeK = 0.9) {
  B.box(x, y, z, w, h, w, { ...mat, taper: w * 0.05, skip: "b" });
  B.mid(() => {
    B.box(x, y + h - 0.026, z, w + 0.024, 0.020, w + 0.024, { ...ASH("#b9af9b"), bottom: 1 });
    B.box(x, y + h - 0.008, z, w + 0.042, 0.020, w + 0.042, { ...ASH("#c8beaa"), bottom: 1 });
    const py = y + h + 0.010;
    const offsets = w >= 0.12 && B.lod === 0 ? [-w * 0.22, w * 0.22] : [0];
    for (const dx of offsets) {
      B.lathe(x + dx, z, [[0.022, py], [0.017, py + 0.038], [0.022, py + 0.044]], 7, BRK("#9c583c"));
      B.disc(x + dx, py + 0.040, z, 0.015, 6, CLO("#17110d", 0.5));
    }
  });
  B.fine(() => {
    const rows = Math.max(3, Math.floor(h / 0.14));
    for (let i = 0; i < rows; i++) {
      const qy = y + 0.08 + i * 0.13;
      if (qy > y + h - 0.08) continue;
      for (const sx of [-1, 1]) B.box(x + sx * (w * 0.45), qy, z + w * 0.44, 0.032, 0.042, 0.026, ASH(tone("#bdb29c", i % 2 ? 0.94 : 1.05)));
    }
  });
  if (smokeK > 0) B.smoke(x, y + h + 0.07, z, smokeK);
}

/* bronze bell with crown touching crossbar beam & clapper connected to crown! */
function bell(B, x, beamY, z, r = 0.038) {
  const crownY = beamY - 0.006;
  const mouthY = crownY - r * 1.46;
  B.box(x, crownY - 0.008, z, 0.014, 0.020, 0.014, IRON);
  B.lathe(x, z, [[r, mouthY], [r * 0.72, mouthY + r * 0.36], [r * 0.56, mouthY + r * 1.05], [r * 0.26, crownY - 0.004], [0, crownY]], B.lod ? 6 : 9, BRONZE);
  B.fine(() => {
    B.bar([x, crownY - 0.002, z], [x, mouthY - r * 0.16, z], 0.006, IRON);
    knob(B, x, mouthY - r * 0.22, z, r * 0.16, r * 0.24, IRON, 5);
  });
}

/* timber or stone bell-cote sitting astride a roof ridge */
function bellCote(B, x, y, z, w, h, roofMat, o = {}) {
  const postMat = o.stone ? ASH("#cfc3aa") : PLK("#5e4229");
  B.box(x, y - 0.12, z, w, 0.22, w, { ...(o.base || postMat), skip: "b" });
  const topY = y + h;
  B.mid(() => {
    const pw = o.stone ? 0.034 : 0.024, pOff = w / 2 - pw / 2 - 0.006;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(x + sx * pOff, y + 0.08, z + sz * pOff, pw, h - 0.08, pw, postMat);
    }
    if (B.lod === 0 && !o.stone) {
      for (const sx of [-1, 1]) {
        B.bar([x + sx * pOff, y + 0.10, z - pOff], [x + sx * pOff, topY - 0.04, z + pOff], 0.011, PLK("#6e4f34"));
      }
      for (const ly of [y + 0.00, y + 0.04]) B.box(x, ly, z + w / 2 + 0.004, w * 0.84, 0.012, 0.010, PLK("#4a3420"));
    }
    B.box(x, topY - 0.024, z, w + 0.018, 0.026, 0.034, { ...postMat, bottom: 1 });
  });
  B.box(x, topY - 0.006, z, w + 0.024, 0.022, w + 0.024, { ...postMat, bottom: 1 });
  bell(B, x, topY - 0.018, z, o.bellR || 0.036);
  hipRoof(B, x, topY + 0.012, z, w + 0.01, o.capH || w * 0.85, w + 0.01, roofMat, { e: 0.032, ridge0: 0 });
  if (o.cross) crossFinial(B, x, topY + (o.capH || w * 0.85) + 0.004, z, 0.08, o.cross);
  else B.mid(() => knob(B, x, topY + (o.capH || w * 0.85), z, 0.016, 0.064, GOLD, 5));
}

/* wall-mounted warm lantern connected safely into wall */
function mountedLamp(B, x, y, z, yaw = 0, s = 0.90) {
  if (B.lod === 2) { B.light(x, y + 0.02, z, 1.8, 0.6); return; }
  B.at(x, y, z, yaw, () => wallLamp(B, 0, 0, 0, { r: 2.0, k: 0.68, s }));
}

/* hanging porch lantern with visible iron chain connected directly to beam */
function hangLantern(B, x, beamY, z, drop = 0.048, s = 0.82) {
  if (B.lod === 2) { B.light(x, beamY - drop, z, 1.7, 0.55); return; }
  const ly = beamY - drop - 0.044 * s;
  B.bar([x, beamY + 0.008, z], [x, ly + 0.042 * s, z], 0.006, IRON);
  B.box(x, ly, z, 0.030 * s, 0.040 * s, 0.030 * s, { m: M.GLOW, c: "#ffd078", ao: 1 });
  B.mid(() => {
    B.box(x, ly + 0.040 * s, z, 0.044 * s, 0.013 * s, 0.044 * s, { ...IRON, taper: 0.012 * s, bottom: 1 });
    B.box(x, ly - 0.009 * s, z, 0.038 * s, 0.009 * s, 0.038 * s, { ...IRON, bottom: 1 });
  });
  B.fine(() => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(x + sx * 0.016 * s, ly, z + sz * 0.016 * s, 0.005, 0.040 * s, 0.005, IRON);
    }
  });
  B.light(x, ly + 0.02, z, 1.85 * s, 0.64);
}

/* free-standing gilded/iron courtyard lamp post */
function lampPost(B, x, y, z, gold = 0, h = 0.30) {
  B.box(x, y - 0.01, z, 0.062, 0.056, 0.062, { ...ASH("#c8beaa"), skip: "b" });
  B.box(x, y + 0.042, z, 0.018, h, 0.018, gold ? GOLD : IRON);
  const ly = y + 0.042 + h - 0.004;
  B.box(x, ly, z, 0.036, 0.046, 0.036, { m: M.GLOW, c: "#ffd27a", ao: 1 });
  B.mid(() => {
    B.box(x, ly - 0.010, z, 0.048, 0.010, 0.048, { ...(gold ? GOLD : IRON), bottom: 1 });
    prismAt(B, x, ly + 0.044, z, 4, [[0.034, 0], [0, 0.038]], gold ? GOLD : IRON);
  });
  B.fine(() => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(x + sx * 0.018, ly, z + sz * 0.018, 0.005, 0.046, 0.005, gold ? GOLD : IRON);
    }
  });
  B.light(x, ly + 0.024, z, 2.2, 0.72);
}

/* hanging dried herb bundle with twine cord connecting up into eave/beam */
function herbBundle(B, x, beamY, z, color = "#6f8d4e", len = 0.095) {
  B.fine(() => {
    B.bar([x, beamY + 0.008, z], [x, beamY - 0.030, z], 0.005, CLO("#b59a6c"));
    B.at(x, beamY - 0.030 - len, z, h1(x * 31 + z * 17) * PI, () => {
      prism(B, 5, [[0.022, 0.0], [0.018, len * 0.45], [0.006, len + 0.008]], LEF(color));
      prism(B, 4, [[0.012, len * 0.78], [0.012, len * 0.90]], CLO("#c8b182"));
    });
  });
}

/* wooden drying rack with hanging linen cloth sheets (M.CLOTH) */
function dryingRack(B, x, z, yaw, len = 0.34, h = 0.24, sheets = 3) {
  B.at(x, 0.02, z, yaw, () => {
    for (const sx of [-len / 2, len / 2]) {
      B.bar([sx, -0.01, -0.056], [sx, h, 0], 0.014, LOG("#6d4e31"));
      B.bar([sx, -0.01, 0.056], [sx, h, 0], 0.014, LOG("#6d4e31"));
    }
    B.bar([-len / 2 - 0.022, h, 0], [len / 2 + 0.022, h, 0], 0.014, LOG("#7d5b3a"));
    if (B.lod < 2) {
      const clothCols = ["#eee7d6", "#e4dac5", "#f4eee0"];
      const sw = (len - 0.06) / sheets;
      for (let i = 0; i < sheets; i++) {
        const cx = -len / 2 + 0.03 + (i + 0.5) * sw;
        const sh = 0.11 + 0.022 * (i % 2), w = sw * 0.78;
        const c = clothCols[i % clothCols.length];
        B.poly([[cx - w / 2, h - sh, 0.009], [cx + w / 2, h - sh, 0.009], [cx + w / 2, h + 0.007, 0.001], [cx - w / 2, h + 0.007, 0.001]], { ...CLO(c), cloth: [0.35, 0.35, 0, 0] });
        B.poly([[cx + w / 2, h - sh, -0.009], [cx - w / 2, h - sh, -0.009], [cx - w / 2, h + 0.007, -0.001], [cx + w / 2, h + 0.007, -0.001]], { ...CLO(tone(c, 0.90)), cloth: [0.35, 0.35, 0, 0] });
      }
    }
  });
}

/* herb drying rail rack with hanging dried herb bundles */
function herbRack(B, x, z, yaw, len = 0.36, h = 0.25) {
  B.at(x, 0.02, z, yaw, () => {
    for (const sx of [-len / 2, len / 2]) B.box(sx, -0.01, 0, 0.016, h + 0.01, 0.016, LOG("#684b30"));
    B.bar([-len / 2 - 0.02, h - 0.012, 0], [len / 2 + 0.02, h - 0.012, 0], 0.013, LOG("#7d5b3a"));
    B.fine(() => B.bar([-len / 2, h * 0.56, 0], [len / 2, h * 0.56, 0], 0.009, LOG("#6e4f32")));
    const cols = ["#7c69a8", "#6f8d4e", "#c9a84c", "#5d8645", "#8a7098"];
    const n = Math.max(3, Math.round(len / 0.068));
    for (let i = 0; i < n; i++) herbBundle(B, -len / 2 + 0.04 + i * (len - 0.08) / (n - 1), h - 0.012, 0.004, cols[i % cols.length], 0.092);
  });
}

/* oak barrel with iron hoops */
function barrel(B, x, y, z, r = 0.044, h = 0.11, water = 0) {
  B.lathe(x, z, [[r * 0.84, y], [r, y + h * 0.32], [r, y + h * 0.68], [r * 0.84, y + h]], B.lod ? 6 : 8, PLK("#805936"));
  B.disc(x, y + (water ? h - 0.014 : h), z, r * 0.82, 7, water ? WAT("#508498") : PLK("#664428"));
  B.fine(() => {
    for (const f of [0.22, 0.78]) B.lathe(x, z, [[r * 0.99, y + h * f], [r * 0.99, y + h * f + 0.009]], 8, IRON);
  });
}

/* oak workbench with apothecary mortar, jars, folded linen & optional stool */
function herbBench(B, x, y, z, yaw = 0, w = 0.28, d = 0.11, stool = 0) {
  B.at(x, y, z, yaw, () => {
    const th = 0.11;
    B.box(0, th - 0.014, 0, w, 0.016, d, { ...PLK("#8b633d"), bottom: 1 });
    for (const sx of [-w / 2 + 0.025, w / 2 - 0.025]) for (const sz of [-d / 2 + 0.020, d / 2 - 0.020]) {
      B.box(sx, 0, sz, 0.016, th - 0.012, 0.016, PLK("#5a3e26"));
    }
    B.fine(() => {
      B.box(0, 0.036, 0, w - 0.05, 0.010, d * 0.62, { ...PLK("#6e4c2e"), bottom: 1 });
    });
    B.mid(() => {
      B.lathe(-w * 0.22, 0.01, [[0.016, th], [0.024, th + 0.015], [0.020, th + 0.026]], 7, ASH("#b8ae99"));
      B.bar([-w * 0.22, th + 0.016, 0.01], [-w * 0.18, th + 0.042, -0.004], 0.007, ASH("#d0c6b2"));
      B.lathe(w * 0.10, -0.015, [[0.012, th], [0.017, th + 0.017], [0.011, th + 0.034]], 7, BRK("#b67a4e"));
      B.lathe(w * 0.26, 0.008, [[0.010, th], [0.014, th + 0.015], [0.009, th + 0.028]], 7, MRB("#ded5c0"));
    });
    B.fine(() => {
      B.box(-w * 0.02, th, 0.018, 0.046, 0.012, 0.030, CLO("#e6dac0"));
      if (stool) {
        B.cyl(0, 0.056, d * 0.92, 0.032, 0.012, 7, PLK("#865e3a"));
        for (let i = 0; i < 3; i++) {
          const a = i / 3 * TAU + 0.4;
          B.bar([sin(a) * 0.016, 0.058, d * 0.92 + cos(a) * 0.016], [sin(a) * 0.026, 0, d * 0.92 + cos(a) * 0.026], 0.009, PLK("#5a3e26"));
        }
      }
    });
  });
}

/* apothecary wall shelf loaded with ceramic jars (mounted flush on wall) */
function jarShelf(B, x, y, z, w = 0.24) {
  B.fine(() => {
    B.box(x, y, z + 0.022, w, 0.010, 0.044, { ...PLK("#6d4d2e"), bottom: 1 });
    for (const sx of [-w * 0.38, w * 0.38]) B.bar([x + sx, y - 0.032, z + 0.002], [x + sx, y, z + 0.038], 0.008, PLK("#563b22"));
    for (let i = 0; i < 4; i++) {
      const jx = x - w * 0.36 + i * w * 0.24;
      B.lathe(jx, z + 0.022, [[0.009, y + 0.008], [0.014, y + 0.022], [0.009, y + 0.038]], 6, i % 2 ? BRK("#b6764c") : MRB("#e6dcc6"));
    }
  });
}

/* terracotta flowerpot with faceted prism foliage & blossoms (NO B.blob!) */
function flowerPot(B, x, y, z, blossomC = "#ecc448", r = 0.036) {
  if (B.lod === 2) return;
  B.lathe(x, z, [[r * 0.68, y], [r, y + r * 1.15], [r * 1.06, y + r * 1.32]], 7, BRK("#a45c3c"));
  B.disc(x, y + r * 1.24, z, r * 0.90, 6, SOL("#59422e"));
  prismAt(B, x, y + r * 1.15, z, 5, [[r * 0.72, 0], [r * 0.98, r * 0.56], [r * 0.44, r * 0.88]], LEF("#4e7c38"));
  B.fine(() => {
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + 0.3;
      prismAt(B, x + sin(a) * r * 0.38, y + r * 1.80, z + cos(a) * r * 0.38, 5, [[r * 0.24, -0.004], [r * 0.40, 0.010], [0, 0.018]], LEF(blossomC), a);
    }
  });
}

/* climbing ivy vine cluster anchored flush to wall */
function wallIvy(B, x, y, z, h = 0.36, w = 0.20, bloomC = "#e4c252") {
  B.fine(() => {
    B.bar([x - w * 0.16, y, z + 0.006], [x + w * 0.12, y + h, z + 0.006], 0.007, LOG("#4c6430"));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const vx = x - w * 0.14 + w * 0.28 * t + sin(i * 2.1) * w * 0.22;
      const vy = y + 0.03 + h * 0.90 * t;
      prismAt(B, vx, vy, z + 0.010, 5, [[0.018, -0.008], [0.026, 0.008], [0.010, 0.022]], LEF(i % 3 === 1 ? bloomC : i % 2 ? "#466e32" : "#5a823c"));
    }
  });
}

/* raised physic herb bed with stone or timber curb, boxwood trim & faceted prism herb tufts */
function herbBed(B, x, z, w, d, herbCols, stoneCurb = 1) {
  const ch = 0.056, t = 0.022;
  const cm = stoneCurb ? ASH("#c6bba4") : PLK("#6d4e31");
  B.box(x, 0.008, z, w, ch - 0.008, d, { ...SOL("#5a442e"), skip: "b" });
  B.mid(() => {
    for (const s of [-1, 1]) {
      B.box(x, 0.008, z + s * (d / 2 - t / 2), w + 0.012, ch + 0.014, t, { ...cm, bottom: 1 });
      B.box(x + s * (w / 2 - t / 2), 0.008, z, t, ch + 0.014, d - t, { ...cm, bottom: 1 });
    }
  });
  if (B.lod < 2) {
    const nx = Math.max(2, Math.round(w / 0.076)), nz = Math.max(2, Math.round(d / 0.076));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const px = x - w / 2 + t + (i + 0.5) * (w - t * 2) / nx;
      const pz = z - d / 2 + t + (j + 0.5) * (d - t * 2) / nz;
      const col = herbCols[(i * 2 + j) % herbCols.length];
      prismAt(B, px, ch - 0.006, pz, 5, [[0.018, 0], [0.032, 0.026], [0.012, 0.048]], LEF(tone(col, 0.90 + 0.16 * h1(i * 5 + j))), h1(i * 9 + j * 3) * PI);
    }
  }
}

/* wooden bench seated cleanly at y */
function woodBench(B, x, y, z, yaw = 0, w = 0.22, d = 0.068) {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    B.box(0, 0.052, 0, w, 0.014, d, { ...PLK("#8a623c"), bottom: 1 });
    for (const sx of [-w / 2 + 0.032, w / 2 - 0.032]) B.box(sx, 0, 0, 0.016, 0.054, d * 0.85, PLK("#5a3e26"));
    B.fine(() => B.box(0, 0.056, -d * 0.42, w, 0.052, 0.012, { ...PLK("#734f30"), bottom: 1 }));
  });
}

/* tiered stone or marble fountain with basin, water, pedestal, arcs & spout finial */
function fountain(B, x, z, r = 0.14, tiers = 2, stone = ASH("#cfc3aa")) {
  const n = B.lod === 2 ? 6 : B.lod ? 8 : 14;
  B.lathe(x, z, [[r * 1.06, 0.008], [r * 1.04, 0.064], [r * 0.84, 0.064], [r * 0.80, 0.028]], n, stone);
  B.disc(x, 0.056, z, r * 0.86, n, WAT("#5896aa"));
  B.lathe(x, z, [[r * 0.28, 0.020], [r * 0.18, 0.092], [r * 0.48, 0.128], [r * 0.50, 0.148], [r * 0.18, 0.132]], n, stone);
  B.disc(x, 0.142, z, r * 0.42, n, WAT("#6aa7ba"));
  if (tiers > 1 && B.lod < 2) {
    B.lathe(x, z, [[r * 0.14, 0.126], [r * 0.10, 0.194], [r * 0.28, 0.214], [r * 0.26, 0.228], [r * 0.08, 0.218]], Math.max(6, n - 2), stone);
    B.disc(x, 0.224, z, r * 0.22, 8, WAT("#7cb8ca"));
    B.lathe(x, z, [[r * 0.07, 0.216], [r * 0.04, 0.266], [0, 0.292]], 6, tiers > 2 ? GOLD : WAT("#9ad2e2"));
    B.fine(() => {
      for (let i = 0; i < 4; i++) {
        const a = i * HP + PI / 4;
        B.bar([x + sin(a) * r * 0.36, 0.142, z + cos(a) * r * 0.36], [x + sin(a) * r * 0.62, 0.054, z + cos(a) * r * 0.62], 0.006, WAT("#9ad2e4"));
        B.bar([x + sin(a) * r * 0.18, 0.222, z + cos(a) * r * 0.18], [x + sin(a) * r * 0.34, 0.140, z + cos(a) * r * 0.34], 0.005, WAT("#b4e2ee"));
      }
    });
  } else {
    knob(B, x, 0.138, z, r * 0.12, 0.06, WAT("#8ac6d8"), 6);
  }
}

/* small wooden herb hand-cart with spoked wheels & canvas canopy */
function herbCart(B, x, z, yaw = 0) {
  if (B.lod === 2) return;
  B.at(x, 0.02, z, yaw, () => {
    B.box(0, 0.056, 0, 0.16, 0.016, 0.10, { ...PLK("#825a36"), bottom: 1 });
    for (const sz of [-0.046, 0.046]) B.box(0, 0.070, sz, 0.16, 0.036, 0.010, PLK("#704c2c"));
    for (const sx of [-0.04, 0.04]) prismAt(B, sx, 0.068, 0, 5, [[0.030, 0], [0.036, 0.030], [0.014, 0.046]], LEF(sx < 0 ? "#668b44" : "#8d74a8"));
    for (const sz of [-0.058, 0.058]) {
      B.at(0, 0.048, sz, 0, () => B.ring(0, 0, 0, 0.044, 0.008, 10, { ...PLK("#543820"), up: 1 }));
      B.box(0, 0.044, sz * 0.88, 0.014, 0.014, 0.022, PLK("#4a321e"));
      B.fine(() => {
        for (let i = 0; i < 4; i++) {
          const a = i * HP / 2;
          B.bar([-sin(a) * 0.044, 0.048 - cos(a) * 0.044, sz], [sin(a) * 0.044, 0.048 + cos(a) * 0.044, sz], 0.005, PLK("#664428"));
        }
      });
    }
    B.bar([0.075, 0.062, -0.028], [0.142, 0.014, -0.028], 0.010, PLK("#664428"));
    B.bar([0.075, 0.062, 0.028], [0.142, 0.014, 0.028], 0.010, PLK("#664428"));
    B.mid(() => {
      for (const sx of [-0.072, 0.072]) for (const sz of [-0.045, 0.045]) {
        B.box(sx, 0.070, sz, 0.009, 0.105, 0.009, PLK("#5a3e26"));
      }
      B.poly([[-0.088, 0.165, 0.060], [0.088, 0.165, 0.060], [0.088, 0.205, 0], [-0.088, 0.205, 0]], CLO("#e7dcc2"));
      B.poly([[0.088, 0.165, -0.060], [-0.088, 0.165, -0.060], [-0.088, 0.205, 0], [0.088, 0.205, 0]], CLO("#dfd3b8"));
    });
  });
}

/* wrought-iron courtyard trellis arch draped in herb vines */
function gardenArch(B, x, z, yaw = 0, w = 0.20, h = 0.26) {
  if (B.lod === 2) return;
  B.at(x, 0.02, z, yaw, () => {
    const r = w / 2, ys = h - r;
    for (const sx of [-r, r]) B.box(sx, -0.008, 0, 0.014, ys + 0.008, 0.014, IRON);
    const n = B.lod ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const a0 = PI - PI * i / n, a1 = PI - PI * (i + 1) / n;
      B.bar([cos(a0) * r, ys + sin(a0) * r, 0], [cos(a1) * r, ys + sin(a1) * r, 0], 0.013, IRON);
      if (i % 2 === 0) prismAt(B, cos(a0) * r, ys + sin(a0) * r - 0.010, 0, 4, [[0.018, 0], [0.024, 0.020], [0, 0.032]], LEF(i === 2 ? "#8c74aa" : "#4b7938"));
    }
  });
}

/* carved stone balustrade rail along x */
function balustrade(B, x, y, z, len, h = 0.11, mat = MRB("#e8e0cf")) {
  B.box(x, y, z, len, 0.022, 0.036, mat);
  B.box(x, y + h - 0.022, z, len, 0.024, 0.044, { ...mat, bottom: 1 });
  B.fine(() => {
    const n = Math.max(2, Math.round(len / 0.056));
    for (let i = 0; i < n; i++) {
      const bx = x - len / 2 + (i + 0.5) * len / n;
      B.lathe(bx, z, [[0.012, y + 0.018], [0.015, y + h * 0.50], [0.011, y + h - 0.016]], 6, mat);
    }
  });
}

/* heraldic healing banner on a gilded mast */
function healBanner(B, x, y, z, h = 0.34, col = "#3b6e52") {
  B.box(x, y - 0.01, z, 0.014, h + 0.01, 0.014, GOLD);
  B.box(x, y + h - 0.012, z, 0.13, 0.011, 0.012, { ...GOLD, bottom: 1 });
  const top = y + h - 0.012, bot = top - 0.20, w = 0.106;
  B.poly([[x - w / 2, bot, z + 0.008], [x + w / 2, bot, z + 0.008], [x + w / 2, top, z + 0.008], [x - w / 2, top, z + 0.008]], { ...CLO(col), cloth: [0.22, 0.22, 0, 0] });
  B.poly([[x + w / 2, bot, z - 0.008], [x - w / 2, bot, z - 0.008], [x - w / 2, top, z - 0.008], [x + w / 2, top, z - 0.008]], { ...CLO(tone(col, 0.90)), cloth: [0.22, 0.22, 0, 0] });
  B.fine(() => {
    for (const s of [-1, 1]) {
      const zz = z + s * 0.011;
      const p1 = [[x - 0.008, top - 0.15, zz], [x + 0.008, top - 0.15, zz], [x + 0.008, top - 0.05, zz], [x - 0.008, top - 0.05, zz]];
      const p2 = [[x - 0.034, top - 0.108, zz], [x + 0.034, top - 0.108, zz], [x + 0.034, top - 0.092, zz], [x - 0.034, top - 0.092, zz]];
      B.poly(s > 0 ? p1 : p1.slice().reverse(), GOLD);
      B.poly(s > 0 ? p2 : p2.slice().reverse(), GOLD);
    }
  });
}

/* ground pad */
function groundPad(B, w, d, topMat, skirtMat = RUB("#8c8270")) {
  B.box(0, -0.06, 0, w, 0.084, d, { ...skirtMat, top: topMat, skip: "b" });
}

/* ---------- Grade 1: Village Herb-Healer's Cottage (healer-lv1.webp, target ~3,400 LOD0 tris) ---------- */
function healerL1(B) {
  const cx = 0.04, cz = -0.38, w = 1.46, d = 0.60, base = 0.06, h = 0.31, y1 = base + h;
  const pls = PLS("#e0d3b6"), tht = THT("#ba9e56"), rub = RUB("#9b9180"), timber = PLK("#583d27");
  B.room({ x: cx, z: cz, w, d, n: 1, base, st: ST, doors: [[0, 0.0, 0.18]] });

  groundPad(B, 1.90, 1.90, SOL("#6e7a48"), SOL("#5e503c"));
  B.poly([[-0.38, 0.025, 0.92], [0.36, 0.025, 0.92], [0.24, 0.025, 0.24], [-0.26, 0.025, 0.24]], SOL("#8d7856"));
  B.mid(() => {
    const stones = [[-0.08, 0.36, 0.14], [0.10, 0.40, 0.13], [-0.14, 0.54, 0.11], [0.06, 0.58, 0.12], [-0.02, 0.72, 0.13], [0.14, 0.80, 0.10], [-0.26, 0.76, 0.10], [0.24, 0.50, 0.09], [-0.36, 0.42, 0.09]];
    for (let i = 0; i < stones.length; i++) {
      const [sx, sz, sr] = stones[i];
      B.cyl(sx, 0.020, sz, sr * 0.55, 0.008, 6, FLG(tone("#a99f8c", 0.92 + 0.14 * h1(i * 7))));
    }
  });

  B.box(cx, -0.04, cz, w + 0.06, 0.10, d + 0.06, { ...rub, skip: "b" });
  B.box(cx, base, cz, w, h, d, { ...pls, skip: "tb" });
  B.on(cx, cz, w, d, "s", 0, base, () => framed(B, w, h, { n: 5, win: [0, 4], ww: 0.10, wh: 0.13, wy: 0.11, bare: [2], shut: "#6a4c32", brace: { 1: 1, 3: -1 } }));
  B.on(cx, cz, w, d, "n", 0, base, () => framed(B, w, h, { n: 5, win: [1, 3], ww: 0.10, wh: 0.13, wy: 0.11, brace: { 0: 1, 4: -1 } }));
  B.on(cx, cz, w, d, "w", 0, base, () => framed(B, d, h, { n: 2, win: [0], ww: 0.11, wh: 0.14, wy: 0.10, shut: "#785538", brace: { 1: -1 } }));
  B.on(cx, cz, w, d, "e", 0, base, () => framed(B, d, h, { n: 2, win: [1], ww: 0.10, wh: 0.13, wy: 0.10, shut: "#785538", brace: { 0: 1 } }));
  B.on(cx, cz, w, d, "s", 0, base, () => archDoor(B, 0.17, 0.25, timber, "#7c5432", { glow: 1, step: 0 }));

  gableRoof(B, cx, y1, cz, w, 0.42, d, tht, pls, { e: 0.070, moss: 7, courses: 1 });
  if (B.lod < 2) for (const side of [-1, 1]) {
    B.at(cx + side * (w / 2 + 0.002), y1, cz, side > 0 ? HP : -HP, () => {
      beam(B, -0.26, 0.015, 0.26, 0.015, 0.022, 0.010, TIM);
      beam(B, 0, 0.015, 0, 0.37, 0.022, 0.010, TIM);
      beam(B, -0.18, 0.015, 0, 0.22, 0.016, 0.009, TIM2);
      beam(B, 0.18, 0.015, 0, 0.22, 0.016, 0.009, TIM2);
    });
  }
  chimneyStack(B, -0.44, 0.02, -0.48, 0.145, 0.88, rub, 1.0);

  /* sheltered timber front porch + gabled thatch hood over entrance */
  const pw = 1.24, pd = 0.29, pz = cz + d / 2 + pd / 2;
  B.box(cx, -0.02, pz, pw, 0.080, pd, { ...rub, top: FLG("#a59c89"), skip: "b" });
  B.box(cx, 0.016, pz + pd / 2 + 0.045, 0.30, 0.026, 0.09, { ...FLG("#a39986"), skip: "b" });
  B.box(cx, 0.030, pz + pd / 2 + 0.024, 0.28, 0.022, 0.06, { ...FLG("#b0a692"), skip: "b" });
  B.box(cx, 0.060, cz + d / 2 + 0.07, 0.18, 0.006, 0.09, THT("#c09e60"));

  const postX = [cx - 0.57, cx - 0.19, cx + 0.19, cx + 0.57];
  const postZ = cz + d / 2 + pd - 0.028;
  for (const px of postX) {
    B.box(px, 0.056, postZ, 0.034, 0.220, 0.034, timber);
    B.fine(() => B.bar([px, 0.215, postZ], [px, 0.270, postZ - 0.065], 0.015, PLK("#6d4e31")));
  }
  B.box(cx, 0.264, postZ, pw - 0.04, 0.028, 0.038, { ...timber, bottom: 1 });
  B.poly([[cx - pw / 2 - 0.04, 0.245, postZ + 0.048], [cx + pw / 2 + 0.04, 0.245, postZ + 0.048], [cx + pw / 2 + 0.04, 0.382, cz + d / 2 - 0.02], [cx - pw / 2 - 0.04, 0.382, cz + d / 2 - 0.02]], tht);
  B.mid(() => {
    B.poly([[cx + pw / 2 + 0.04, 0.232, postZ + 0.048], [cx - pw / 2 - 0.04, 0.232, postZ + 0.048], [cx - pw / 2 - 0.04, 0.245, postZ + 0.048], [cx + pw / 2 + 0.04, 0.245, postZ + 0.048]], THT(tone(tht.c, 0.78)));
    B.poly([[cx - pw / 2 - 0.04, 0.368, cz + d / 2 - 0.02], [cx + pw / 2 + 0.04, 0.368, cz + d / 2 - 0.02], [cx + pw / 2 + 0.04, 0.232, postZ + 0.048], [cx - pw / 2 - 0.04, 0.232, postZ + 0.048]], PLK("#4a3625"));
    B.at(cx, 0.278, cz + d / 2 + 0.145, HP, () => gableRoof(B, 0, 0, 0, 0.32, 0.165, 0.38, tht, PLK("#6b4b2e"), { e: 0.036 }));
  });
  B.fine(() => {
    beam(B, cx - 0.17, 0.278, cx + 0.17, 0.278, 0.020, 0.012, TIM);
    const hCols = ["#6e8d4c", "#7e68a2", "#9aa854", "#5c803e"];
    for (let i = 0; i < 6; i++) {
      const hx = i < 3 ? cx - 0.50 + i * 0.11 : cx + 0.27 + (i - 3) * 0.11;
      herbBundle(B, hx, 0.264, postZ - 0.02, hCols[i % hCols.length], 0.088);
    }
  });

  herbBench(B, cx + 0.38, 0.06, cz + d / 2 + 0.11, 0, 0.28, 0.11, 1);
  flowerPot(B, cx - 0.54, 0.06, postZ + 0.055, "#ecc64a", 0.034);
  flowerPot(B, cx - 0.44, 0.022, postZ + 0.115, "#f2eee0", 0.042);
  flowerPot(B, cx - 0.33, 0.022, postZ + 0.105, "#e6a838", 0.034);
  flowerPot(B, cx + 0.56, 0.022, postZ + 0.10, "#e6b848", 0.034);
  if (B.lod < 2) {
    B.lathe(cx - 0.34, cz + d / 2 + 0.09, [[0.034, 0.060], [0.048, 0.096], [0.044, 0.116]], 7, THT("#9d7b46"));
    B.disc(cx - 0.34, 0.106, cz + d / 2 + 0.09, 0.042, 6, LEF("#668b44"));
  }

  /* west rainwater gutter, oak barrel, pouring trough & carved stone basin */
  barrel(B, -0.74, 0.022, -0.02, 0.046, 0.125, 1);
  if (B.lod < 2) {
    B.bar([-0.71, 0.34, -0.06], [-0.73, 0.14, -0.02], 0.015, PLK("#66564a"));
    B.bar([-0.74, 0.115, 0.01], [-0.71, 0.088, 0.16], 0.020, PLK("#7e5a38"));
    B.poly([[-0.714, 0.090, 0.14], [-0.706, 0.090, 0.14], [-0.706, 0.048, 0.16], [-0.714, 0.048, 0.16]], WAT("#8ac8dc"));
  }
  B.box(-0.70, 0.018, 0.20, 0.15, 0.064, 0.12, { ...RUB("#9b9384"), skip: "b" });
  B.disc(-0.70, 0.084, 0.20, 0.052, 6, WAT("#5b9bb0"));
  dryingRack(B, -0.84, -0.34, HP, 0.36, 0.24, 3);
  barrel(B, -0.83, 0.022, -0.66, 0.048, 0.12);

  /* low rustic east split-rail fence & water bucket */
  if (B.lod < 2) {
    for (const fz of [-0.52, -0.26, 0.0, 0.24]) B.box(0.89, 0.018, fz, 0.022, 0.13, 0.022, LOG("#684b30"));
    B.bar([0.89, 0.115, -0.54], [0.89, 0.115, 0.26], 0.014, LOG("#7d5b3a"));
    B.bar([0.89, 0.065, -0.54], [0.89, 0.065, 0.26], 0.014, LOG("#7d5b3a"));
  }
  barrel(B, 0.72, 0.022, 0.16, 0.036, 0.082, 1);

  hangLantern(B, cx - 0.18, 0.264, postZ - 0.01, 0.038, 0.78);
  mountedLamp(B, cx + 0.18, 0.19, cz + d / 2 + 0.042, 0, 0.85);
  B.light(cx, 0.16, cz + d / 2 + 0.18, 2.2, 0.70);
}

/* ---------- Grade 2: Timber & Plaster Infirmary with Drying Porch (target ~5,000 LOD0 tris) ---------- */
function healerL2(B) {
  const cx = -0.02, cz = -0.40, w = 1.48, d = 0.62, base = 0.06, h = 0.34, y1 = base + h;
  const pls = PLS("#e6dac0"), til = TIL("#aa5838"), ash = ASH("#c8beaa"), timber = PLK("#583d27");
  B.room({ x: cx, z: cz, w, d, n: 1, base, st: ST, doors: [[0, -0.06, 0.18]] });

  groundPad(B, 1.90, 1.90, FLG("#9c9281"), RUB("#8a806f"));
  B.mid(() => {
    B.box(0, 0.018, -0.92, 1.88, 0.056, 0.048, ash);
    B.box(-0.92, 0.018, -0.10, 0.048, 0.056, 1.66, ash);
    B.box(0.92, 0.018, -0.02, 0.048, 0.056, 1.82, ash);
  });

  B.box(cx, -0.04, cz, w + 0.06, 0.10, d + 0.06, { ...RUB("#928876"), skip: "b" });
  B.box(cx, base, cz, w, h, d, { ...pls, skip: "tb" });
  quoins(B, cx, cz, w, d, base, h);
  B.on(cx, cz, w, d, "s", 0, base, () => framed(B, w, h, { n: 5, win: [0, 4], ww: 0.10, wh: 0.14, wy: 0.11, bare: [2], shut: "#4e715b", brace: { 1: 1, 3: -1 } }));
  B.on(cx, cz, w, d, "n", 0, base, () => framed(B, w, h, { n: 5, win: [1, 3], ww: 0.10, wh: 0.14, wy: 0.11, brace: { 0: 1, 4: -1 } }));
  B.on(cx, cz, w, d, "w", 0, base, () => framed(B, d, h, { n: 2, win: [0], ww: 0.10, wh: 0.14, wy: 0.11, shut: "#4e715b" }));
  B.on(cx, cz, w, d, "e", 0, base, () => framed(B, d, h, { n: 2, win: [1], ww: 0.10, wh: 0.14, wy: 0.11, shut: "#4e715b" }));
  B.on(cx, cz, w, d, "s", -0.06, base, () => archDoor(B, 0.18, 0.26, ash, "#563b24"));

  /* small west L-projection wing */
  const wx = -0.54, wz = 0.04, ww = 0.44, wd = 0.34;
  B.box(wx, -0.04, wz, ww + 0.04, 0.10, wd + 0.04, { ...RUB("#928876"), skip: "b" });
  B.box(wx, base, wz, ww, h - 0.02, wd, { ...pls, skip: "tb" });
  quoins(B, wx, wz, ww, wd, base, h - 0.02);
  B.on(wx, wz, ww, wd, "s", 0, base + 0.10, () => casement(B, 0.13, 0.14, { shut: "#4e715b", flower: "#e6b848", seed: 1 }));
  B.on(wx, wz, ww, wd, "w", 0, base + 0.10, () => casement(B, 0.10, 0.14, { seed: 2 }));
  B.at(wx, y1 - 0.02, wz - 0.02, HP, () => gableRoof(B, 0, 0, 0, wd + 0.14, 0.22, ww, til, pls, { e: 0.045, courses: 1 }));

  gableRoof(B, cx, y1, cz, w, 0.42, d, til, pls, { e: 0.068, courses: 1, moss: 4 });
  roofDormer(B, -0.34, y1 + 0.12, cz + d / 2 - 0.04, 0, 0.18, 0.14, 0.20, pls, til, { seed: 3, flower: "#ecc24e" });
  roofDormer(B, 0.34, y1 + 0.12, cz + d / 2 - 0.04, 0, 0.18, 0.14, 0.20, pls, til, { seed: 4, flower: "#e88a96" });
  bellCote(B, cx, y1 + 0.36, cz, 0.19, 0.24, til, { bellR: 0.036, capH: 0.16 });
  chimneyStack(B, -0.46, 0.02, -0.52, 0.145, 0.90, RUB("#9b907f"), 1.0);

  /* front entrance porch hood + benches */
  B.box(cx - 0.06, -0.02, 0.06, 0.34, 0.080, 0.30, { ...ash, skip: "b" });
  B.box(cx - 0.06, 0.016, 0.23, 0.34, 0.026, 0.08, { ...FLG("#aca28e"), skip: "b" });
  for (const sx of [-0.15, 0.15]) B.box(cx - 0.06 + sx, 0.056, 0.18, 0.032, 0.24, 0.032, timber);
  B.at(cx - 0.06, 0.292, 0.06, HP, () => gableRoof(B, 0, 0, 0, 0.30, 0.14, 0.34, til, pls, { e: 0.036 }));
  woodBench(B, -0.54, 0.024, 0.28, 0, 0.20, 0.064);

  /* east sheltered herb-drying lean-to + workbench + jar shelf */
  const lx = 0.44, lw = 0.56, lz = 0.20;
  B.box(lx, -0.02, 0.05, lw, 0.06, 0.30, { ...FLG("#a69c89"), skip: "b" });
  for (const px of [lx - lw / 2 + 0.04, lx, lx + lw / 2 - 0.04]) {
    B.box(px, 0.03, lz, 0.048, 0.048, 0.048, ash);
    B.box(px, 0.072, lz, 0.030, 0.196, 0.030, timber);
  }
  B.box(lx, 0.258, lz, lw - 0.02, 0.026, 0.036, { ...timber, bottom: 1 });
  B.poly([[lx - lw / 2 - 0.03, 0.242, lz + 0.046], [lx + lw / 2 + 0.03, 0.242, lz + 0.046], [lx + lw / 2 + 0.03, 0.390, cz + d / 2 - 0.01], [lx - lw / 2 - 0.03, 0.390, cz + d / 2 - 0.01]], til);
  B.mid(() => {
    B.poly([[lx + lw / 2 + 0.03, 0.228, lz + 0.046], [lx - lw / 2 - 0.03, 0.228, lz + 0.046], [lx - lw / 2 - 0.03, 0.242, lz + 0.046], [lx + lw / 2 + 0.03, 0.242, lz + 0.046]], PLK("#5a3e26"));
    B.poly([[lx - lw / 2 - 0.03, 0.376, cz + d / 2 - 0.01], [lx + lw / 2 + 0.03, 0.376, cz + d / 2 - 0.01], [lx + lw / 2 + 0.03, 0.228, lz + 0.046], [lx - lw / 2 - 0.03, 0.228, lz + 0.046]], PLK("#4a3625"));
  });
  for (let i = 0; i < 4; i++) herbBundle(B, lx - 0.20 + i * 0.13, 0.258, lz - 0.02, ["#7c69a8", "#6f8d4e", "#cca84a", "#5c803e"][i], 0.09);
  herbBench(B, lx - 0.04, 0.04, 0.04, 0, 0.28, 0.10, 1);
  jarShelf(B, lx, 0.24, cz + d / 2, 0.28);

  /* raised physic beds tucked cleanly at x >= 0.28 (far clear of WORK.healer!) */
  herbBed(B, 0.56, 0.42, 0.46, 0.18, ["#8c74b0", "#649048", "#e0be4e"], 0);
  herbBed(B, 0.56, 0.68, 0.46, 0.18, ["#e6e0cc", "#5d8c46", "#c66e80"], 0);
  herbRack(B, 0.84, -0.34, HP, 0.36, 0.25);

  /* west linen rack, stone cistern & flowerpots */
  dryingRack(B, -0.82, -0.26, HP, 0.34, 0.24, 3);
  B.box(-0.78, 0.016, 0.34, 0.18, 0.10, 0.18, { ...RUB("#9b9384"), skip: "b" });
  B.disc(-0.78, 0.118, 0.34, 0.068, 8, WAT("#5794a8"));
  barrel(B, -0.80, 0.022, -0.66, 0.046, 0.12, 1);
  flowerPot(B, -0.26, 0.022, 0.24, "#ecc64a", 0.036);
  flowerPot(B, 0.12, 0.022, 0.24, "#f0ece0", 0.036);

  hangLantern(B, cx - 0.06, 0.278, 0.16, 0.042, 0.80);
  mountedLamp(B, cx - 0.22, 0.22, cz + d / 2 + 0.042, 0, 0.88);
  mountedLamp(B, lx + 0.18, 0.21, cz + d / 2 + 0.042, 0, 0.82);
}

/* ---------- Grade 3: L-Plan Limestone & Half-Timbered Infirmary (healer-lv3.webp, target ~7,300 LOD0 tris) ---------- */
function healerL3(B) {
  const hx = -0.10, hz = -0.45, hw = 1.54, hd = 0.60, base = 0.06, h = ST * 2, y1 = base + ST, y2 = base + h;
  const ash = ASH("#d4c9b2"), ashDark = ASH("#b8ae99"), pls = PLS("#e9dec4"), til = TIL("#b85a36"), timber = PLK("#563b25");
  B.room({ x: hx, z: hz, w: hw, d: hd, n: 2, base, st: ST, doors: [[0, 0.32, 0.18]] });

  groundPad(B, 1.92, 1.92, FLG("#b3a996"), RUB("#8f8574"));

  /* Main 2-storey dressed limestone hall */
  B.box(hx, -0.04, hz, hw + 0.05, 0.10, hd + 0.05, { ...ashDark, skip: "b" });
  B.box(hx, base, hz, hw, h, hd, { ...ash, skip: "tb" });
  B.mid(() => {
    B.box(hx, y1 - 0.014, hz, hw + 0.032, 0.024, hd + 0.032, { ...ashDark, bottom: 1 });
    B.box(hx, y2 - 0.022, hz, hw + 0.040, 0.028, hd + 0.040, { ...ashDark, bottom: 1 });
  });
  quoins(B, hx, hz, hw, hd, base, h, "#c6bba4");

  /* Palladian central window + upper/lower arched windows */
  B.on(hx, hz, hw, hd, "s", -0.32, y1 + 0.05, () => roundArchWin(B, 0.15, 0.24, ashDark, 1, { keystone: 1 }));
  B.on(hx, hz, hw, hd, "s", -0.56, y1 + 0.08, () => roundArchWin(B, 0.09, 0.17, ashDark, 2));
  B.on(hx, hz, hw, hd, "s", -0.08, y1 + 0.08, () => roundArchWin(B, 0.09, 0.17, ashDark, 3));
  B.on(hx, hz, hw, hd, "s", 0.22, y1 + 0.09, () => roundArchWin(B, 0.085, 0.16, ashDark, 4));
  B.on(hx, hz, hw, hd, "s", 0.20, base + 0.11, () => roundArchWin(B, 0.08, 0.14, ashDark, 5));
  if (B.lod < 2) {
    for (const u of [-0.45, 0.0, 0.45]) {
      B.on(hx, hz, hw, hd, "n", u, base + 0.10, () => roundArchWin(B, 0.09, 0.16, ashDark, 6));
      B.on(hx, hz, hw, hd, "n", u, y1 + 0.09, () => roundArchWin(B, 0.09, 0.16, ashDark, 7));
    }
    B.on(hx, hz, hw, hd, "w", 0, base + 0.10, () => roundArchWin(B, 0.09, 0.15, ashDark, 8));
    B.on(hx, hz, hw, hd, "w", 0, y1 + 0.09, () => roundArchWin(B, 0.09, 0.16, ashDark, 9));
  }

  /* Projecting East L-Wing: limestone ground + jettied half-timbered upper storey */
  const ex = 0.48, ez = -0.05, ew = 0.56, ed = 0.50;
  B.box(ex, -0.04, ez, ew + 0.04, 0.10, ed + 0.04, { ...ashDark, skip: "b" });
  B.box(ex, base, ez, ew, ST, ed, { ...ash, skip: "tb" });
  quoins(B, ex, ez, ew, ed, base, ST, "#c6bba4");
  B.on(ex, ez, ew, ed, "s", -0.06, base, () => archDoor(B, 0.14, 0.24, ashDark, "#5c3d24"));
  B.box(ex, y1 - 0.022, ez, ew + 0.064, 0.026, ed + 0.064, { ...timber, bottom: 1 });
  B.box(ex, y1, ez, ew + 0.05, ST - 0.02, ed + 0.05, { ...pls, skip: "tb" });
  B.fine(() => {
    for (let i = 0; i < 4; i++) {
      B.box(ex - ew / 2 + 0.08 + i * 0.13, y1 - 0.046, ez + ed / 2 + 0.012, 0.022, 0.028, 0.036, { ...timber, bottom: 1 });
    }
  });
  B.on(ex, ez, ew + 0.05, ed + 0.05, "s", 0, y1, () => framed(B, ew + 0.05, ST - 0.02, { n: 2, win: [0], ww: 0.10, wh: 0.14, wy: 0.09, brace: { 1: -1 } }));
  B.on(ex, ez, ew + 0.05, ed + 0.05, "e", 0, y1, () => framed(B, ed + 0.05, ST - 0.02, { n: 2, win: [1], ww: 0.095, wh: 0.14, wy: 0.09, brace: { 0: 1 } }));
  B.on(ex, ez, ew + 0.05, ed + 0.05, "w", 0, y1, () => framed(B, ed + 0.05, ST - 0.02, { n: 2, win: [0], ww: 0.095, wh: 0.14, wy: 0.09, brace: { 1: -1 } }));

  gableRoof(B, hx, y2, hz, hw, 0.36, hd, til, ash, { e: 0.060, coping: ashDark, moss: 5, courses: 1 });
  B.at(ex, y2 - 0.02, ez - 0.08, HP, () => gableRoof(B, 0, 0, 0, ed + 0.24, 0.28, ew + 0.05, til, pls, { e: 0.048, courses: 1 }));

  bellCote(B, hx, y2 + 0.30, hz, 0.21, 0.24, til, { bellR: 0.040, capH: 0.17 });
  chimneyStack(B, -0.68, 0.04, -0.60, 0.14, 1.06, ash, 0.9);
  chimneyStack(B, -0.32, 0.06, -0.24, 0.13, 1.00, ash, 0.8);
  chimneyStack(B, 0.56, 0.06, -0.58, 0.13, 1.00, ash, 0.9);

  /* Projecting arched stone entrance porch at west-front (x = -0.42) + climbing ivy! */
  const px = -0.42, pw = 0.44, pd = 0.34, pz = hz + hd / 2 + pd / 2;
  B.box(px, -0.02, pz, pw, 0.080, pd, { ...ashDark, top: FLG("#b9af9b"), skip: "b" });
  B.box(px, 0.014, pz + pd / 2 + 0.04, pw - 0.08, 0.026, 0.08, { ...FLG("#b5ab98"), skip: "b" });
  B.box(px, 0.032, pz + pd / 2 + 0.02, pw - 0.10, 0.024, 0.05, { ...FLG("#c2b8a4"), skip: "b" });
  B.on(hx, hz, hw, hd, "s", -0.32, base, () => archDoor(B, 0.17, 0.26, ashDark, "#543822"));
  const colZ = hz + hd / 2 + pd - 0.042;
  for (const sx of [-1, 1]) {
    const cxp = px + sx * (pw / 2 - 0.046);
    B.box(cxp, 0.058, colZ, 0.076, 0.036, 0.076, ashDark);
    B.cyl(cxp, 0.090, colZ, 0.028, 0.205, 8, MRB("#ded6c4"));
    B.box(cxp, 0.292, colZ, 0.078, 0.032, 0.078, { ...ashDark, bottom: 1 });
    B.box(cxp, 0.058, hz + hd / 2 + 0.04, 0.064, 0.266, 0.09, ash);
  }
  B.box(px, 0.318, pz, pw + 0.02, 0.052, pd + 0.02, { ...ash, bottom: 1 });
  B.at(px, 0.368, pz, HP, () => gableRoof(B, 0, 0, 0, pd + 0.04, 0.17, pw + 0.02, til, ash, { e: 0.036, coping: ashDark, courses: 1 }));
  wallIvy(B, px + 0.26, 0.06, hz + hd / 2, 0.42, 0.18, "#e6c456");
  wallIvy(B, px - 0.26, 0.06, hz + hd / 2, 0.34, 0.14, "#df8ea0");
  woodBench(B, px - 0.30, 0.022, hz + hd / 2 + 0.14, 0, 0.18, 0.064);
  woodBench(B, px + 0.29, 0.022, hz + hd / 2 + 0.14, 0, 0.18, 0.064);
  flowerPot(B, px - 0.24, 0.022, colZ + 0.08, "#e8b842", 0.036);
  flowerPot(B, px + 0.24, 0.022, colZ + 0.08, "#d46a88", 0.036);

  /* Inner L-corner herb-drying gallery lean-to + workbench + jar shelf */
  const gx = 0.04, gw = 0.38, gz = hz + hd / 2 + 0.12;
  B.box(gx, -0.02, gz, gw, 0.064, 0.24, { ...FLG("#aba18f"), skip: "b" });
  for (const sx of [-0.15, 0.15]) B.box(gx + sx, 0.040, gz + 0.09, 0.028, 0.220, 0.028, timber);
  B.box(gx, 0.252, gz + 0.09, gw - 0.02, 0.026, 0.034, { ...timber, bottom: 1 });
  B.poly([[gx - gw / 2 - 0.02, 0.240, gz + 0.13], [gx + gw / 2 + 0.02, 0.240, gz + 0.13], [gx + gw / 2 + 0.02, 0.362, hz + hd / 2 - 0.01], [gx - gw / 2 - 0.02, 0.362, hz + hd / 2 - 0.01]], til);
  herbBench(B, gx, 0.044, gz - 0.01, 0, 0.24, 0.095, 1);
  jarShelf(B, gx, 0.22, hz + hd / 2, 0.26);
  for (let i = 0; i < 4; i++) herbBundle(B, gx - 0.13 + i * 0.086, 0.252, gz + 0.07, ["#826ca8", "#658c44", "#c9a848", "#5a803e"][i], 0.085);

  /* Walled Physic Garden (strictly x >= 0.22, open south approach for WORK.healer!) */
  B.mid(() => {
    B.box(0.89, 0.014, 0.45, 0.052, 0.155, 0.62, { ...ash, skip: "b" });
    B.box(0.89, 0.168, 0.45, 0.072, 0.022, 0.64, { ...ashDark, bottom: 1 });
    B.box(0.56, 0.014, 0.74, 0.68, 0.155, 0.052, { ...ash, skip: "b" });
    B.box(0.56, 0.168, 0.74, 0.70, 0.022, 0.072, { ...ashDark, bottom: 1 });
    B.box(0.24, 0.014, 0.32, 0.048, 0.155, 0.28, { ...ash, skip: "b" });
    B.box(0.24, 0.168, 0.32, 0.066, 0.022, 0.30, { ...ashDark, bottom: 1 });
    B.box(0.24, 0.014, 0.71, 0.048, 0.155, 0.09, { ...ash, skip: "b" });
    for (const gzP of [0.46, 0.66]) B.box(0.24, 0.014, gzP, 0.064, 0.22, 0.064, { ...ashDark, skip: "b" });
    B.box(0.24, 0.226, 0.56, 0.072, 0.036, 0.26, { ...ashDark, bottom: 1 });
    for (const [pxp, pzp] of [[0.89, 0.74], [0.24, 0.74]]) {
      B.box(pxp, 0.014, pzp, 0.088, 0.20, 0.088, { ...ashDark, skip: "b" });
      B.box(pxp, 0.212, pzp, 0.106, 0.024, 0.106, { ...ash, bottom: 1 });
    }
  });
  fountain(B, 0.56, 0.40, 0.13, 2, ash);
  herbBed(B, 0.39, 0.27, 0.22, 0.13, ["#8870b2", "#628e46"], 1);
  herbBed(B, 0.73, 0.27, 0.22, 0.13, ["#ece6d4", "#5c8844", "#cf6e84"], 1);
  herbBed(B, 0.39, 0.60, 0.22, 0.14, ["#e6c048", "#d46e86"], 1);
  herbBed(B, 0.73, 0.60, 0.22, 0.14, ["#8870b2", "#ece6d4", "#649048"], 1);

  herbRack(B, 0.82, -0.02, HP, 0.30, 0.25);
  herbCart(B, 0.60, 0.86, 0);
  barrel(B, 0.76, 0.022, 0.18, 0.042, 0.11, 1);

  hangLantern(B, px, 0.318, pz + 0.04, 0.046, 0.84);
  mountedLamp(B, px - 0.18, 0.22, colZ + 0.024, 0, 0.86);
  mountedLamp(B, px + 0.18, 0.22, colZ + 0.024, 0, 0.86);
}

/* ---------- Grade 4: Two-Storey Vaulted Stone & Slate Hospice (target ~9,200 LOD0 tris) ---------- */
function healerL4(B) {
  const hx = 0.0, hz = -0.46, hw = 1.66, hd = 0.60, base = 0.06, h = ST * 2, y1 = base + ST, y2 = base + h;
  const ash = ASH("#d8ceb8"), ashDark = ASH("#b8ae99"), slt = SLT("#4d5c6d"), mrb = MRB("#e8e0cf");
  B.room({ x: hx, z: hz, w: hw, d: hd, n: 2, base, st: ST, doors: [[0, 0.0, 0.20]] });

  groundPad(B, 1.92, 1.92, FLG("#b7ae9c"), RUB("#8f8574"));
  B.mid(() => {
    B.box(0, 0.018, 0.44, 0.28, 0.008, 0.96, { ...mrb, skip: "b" });
  });

  B.box(hx, -0.04, hz, hw + 0.05, 0.10, hd + 0.05, { ...ashDark, skip: "b" });
  B.box(hx, base, hz, hw, h, hd, { ...ash, skip: "tb" });
  B.mid(() => {
    B.box(hx, y1 - 0.014, hz, hw + 0.036, 0.026, hd + 0.036, { ...ashDark, bottom: 1 });
    B.box(hx, y2 - 0.024, hz, hw + 0.044, 0.030, hd + 0.044, { ...ashDark, bottom: 1 });
  });
  quoins(B, hx, hz, hw, hd, base, h, "#c6bba4");

  for (const sx of [-0.76, -0.42, 0.42, 0.76]) {
    B.mid(() => B.at(sx, base, hz - hd / 2, PI, () => buttress(B, 0.075, 0.085, h * 0.90, ashDark, [1, 0.72, 0.48], [0.45, 0.78, 1])));
  }
  for (const sx of [-1, 1]) {
    B.mid(() => B.at(sx * (hw / 2), base, hz, sx > 0 ? HP : -HP, () => buttress(B, 0.080, 0.080, h * 0.90, ashDark, [1, 0.72, 0.48], [0.45, 0.78, 1])));
  }

  /* ground-floor 5-bay arched healing loggia w/ stone columns, recessed cavities & balustrade */
  const logZ = hz + hd / 2 + 0.12, logN = 5, logW = 1.24, sp = logW / logN;
  B.box(hx, -0.02, hz + hd / 2 + 0.06, logW + 0.10, 0.080, 0.18, { ...ashDark, top: FLG("#bcb29e"), skip: "b" });
  B.on(hx, hz, hw, hd, "s", 0, base, () => archDoor(B, 0.20, 0.27, ashDark, "#4e3420", { pointed: 1, gold: 1 }));
  for (let i = 0; i <= logN; i++) {
    const px = -logW / 2 + i * sp;
    B.box(px, 0.056, logZ, 0.050, 0.268, 0.050, ash);
    B.mid(() => {
      B.box(px, 0.056, logZ, 0.068, 0.026, 0.068, ashDark);
      B.box(px, 0.300, logZ, 0.072, 0.026, 0.072, { ...ashDark, bottom: 1 });
    });
  }
  B.box(hx, 0.322, hz + hd / 2 + 0.06, logW + 0.10, 0.048, 0.17, { ...ash, bottom: 1 });
  B.mid(() => {
    for (let i = 0; i < logN; i++) {
      const cxA = -logW / 2 + (i + 0.5) * sp;
      if (i !== 2) B.box(cxA, 0.060, hz + hd / 2 + 0.008, sp - 0.06, 0.22, 0.014, DARK_CAV);
      for (const s of [-1, 1]) B.poly([[cxA + s * (sp * 0.48), 0.26, logZ + 0.024], [cxA + s * (sp * 0.16), 0.324, logZ + 0.024], [cxA + s * (sp * 0.48), 0.324, logZ + 0.024]], ashDark);
    }
    balustrade(B, hx, 0.368, logZ + 0.012, logW + 0.08, 0.095, mrb);
  });

  for (const ux of [-0.60, -0.30, 0.0, 0.30, 0.60]) {
    B.on(hx, hz, hw, hd, "s", ux, y1 + 0.08, () => lancetGlass(B, 0.11, 0.21, ashDark, Math.abs(Math.round(ux * 10)), { lights: 1 }));
  }
  if (B.lod < 2) {
    for (const ux of [-0.56, -0.18, 0.18, 0.56]) {
      B.on(hx, hz, hw, hd, "n", ux, base + 0.10, () => roundArchWin(B, 0.095, 0.17, ashDark, 2));
      B.on(hx, hz, hw, hd, "n", ux, y1 + 0.08, () => roundArchWin(B, 0.095, 0.18, ashDark, 3));
    }
  }

  gableRoof(B, hx, y2, hz, hw, 0.42, hd, slt, ash, { e: 0.058, ridge: BRONZE, coping: ashDark, apex: GOLD, courses: 1 });
  for (const dx of [-0.52, 0.0, 0.52]) roofDormer(B, dx, y2 + 0.11, hz + hd / 2 - 0.03, 0, 0.18, 0.15, 0.20, ash, slt, { seed: Math.round(dx * 5) + 4 });
  for (const dx of [-0.42, 0.42]) roofDormer(B, dx, y2 + 0.11, hz - hd / 2 + 0.03, PI, 0.17, 0.14, 0.19, ash, slt, { seed: 7 });
  chimneyStack(B, -0.62, 0.04, -0.56, 0.145, 1.12, ash, 0.9);
  chimneyStack(B, 0.62, 0.04, -0.56, 0.145, 1.12, ash, 0.9);

  /* Octagonal herb-still / lantern turret with verdigris copper cap (centered cleanly at hx, hz!) */
  const ty = y2 + 0.34;
  B.box(hx, ty - 0.12, hz, 0.28, 0.22, 0.28, { ...ash, skip: "b" });
  B.box(hx, ty + 0.095, hz, 0.31, 0.026, 0.31, { ...ashDark, bottom: 1 });
  prismAt(B, hx, ty + 0.115, hz, 8, [[0.132, 0], [0.132, 0.195]], ash);
  if (B.lod < 2) for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    B.at(hx + sin(a) * 0.128, ty + 0.145, hz + cos(a) * 0.128, a, () => {
      B.poly([[-0.028, 0, 0.008], [0.028, 0, 0.008], [0.028, 0.12, 0.008], [-0.028, 0.12, 0.008]], { m: M.GLASS, c: "#efc462", ao: 1, win: 1 + (B.win++ % 250) });
    });
  }
  B.lathe(hx, hz, [[0.155, ty + 0.302], [0.115, ty + 0.370], [0.050, ty + 0.480], [0, ty + 0.560]], 8, COPPER);
  B.fine(() => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      B.bar([hx + sin(a) * 0.152, ty + 0.306, hz + cos(a) * 0.152], [hx + sin(a) * 0.048, ty + 0.480, hz + cos(a) * 0.048], 0.008, GOLD);
    }
  });
  crossFinial(B, hx, ty + 0.548, hz, 0.10, GOLD);

  /* Flanking short stone wings framing the courtyard */
  for (const s of [-1, 1]) {
    const wx = s * 0.72, wz = 0.09, ww = 0.38, wd = 0.52, wh = 0.42;
    B.box(wx, -0.04, wz, ww + 0.04, 0.08, wd + 0.04, { ...ashDark, skip: "b" });
    B.box(wx, 0.04, wz, ww, wh, wd, { ...ash, skip: "tb" });
    quoins(B, wx, wz, ww, wd, 0.04, wh, "#c6bba4");
    B.on(wx, wz, ww, wd, s > 0 ? "w" : "e", 0, 0.04, () => archDoor(B, 0.14, 0.24, ashDark, "#543822"));
    B.on(wx, wz, ww, wd, "s", 0, 0.14, () => roundArchWin(B, 0.11, 0.19, ashDark, s > 0 ? 3 : 4, { keystone: 1 }));
    hipRoof(B, wx, 0.04 + wh, wz, ww, 0.24, wd, slt, { e: 0.040, ridge0: 0.25, ridge: BRONZE });
    if (s > 0) herbRack(B, 0.72, 0.54, 0, 0.30, 0.24);
  }

  /* Formal courtyard fountain, raised physic beds & vine arches (clear of WORK.healer!) */
  woodBench(B, -0.37, 0.06, hz + hd / 2 + 0.05, 0, 0.20, 0.065);
  woodBench(B, 0.37, 0.06, hz + hd / 2 + 0.05, 0, 0.20, 0.065);
  wallIvy(B, -0.72, base, hz + hd / 2 + 0.002, 0.42, 0.18, "#e4c252");
  wallIvy(B, 0.72, base, hz + hd / 2 + 0.002, 0.42, 0.18, "#cf6e84");
  fountain(B, 0.34, 0.26, 0.14, 2, mrb);
  herbBed(B, 0.44, 0.62, 0.34, 0.22, ["#8a72b2", "#608c44", "#ebd25c"], 1);
  herbBed(B, -0.64, 0.56, 0.30, 0.22, ["#f0e8d4", "#5c8644", "#cf6e84"], 1);
  gardenArch(B, 0.34, 0.45, 0, 0.18, 0.23);
  dryingRack(B, -0.78, 0.80, 0, 0.26, 0.22, 2);
  herbCart(B, 0.72, 0.73, -0.35);

  balustrade(B, 0.54, 0.02, 0.86, 0.64, 0.12, mrb);
  B.at(0.86, 0.02, 0.60, HP, () => balustrade(B, 0, 0, 0, 0.52, 0.12, mrb));
  B.at(-0.86, 0.02, 0.60, HP, () => balustrade(B, 0, 0, 0, 0.52, 0.12, mrb));

  for (const [gx, gz] of [[-0.44, 0.86], [0.22, 0.86]]) {
    B.box(gx, 0.01, gz, 0.11, 0.22, 0.11, { ...ashDark, skip: "b" });
    B.box(gx, 0.228, gz, 0.13, 0.028, 0.13, { ...mrb, bottom: 1 });
    knob(B, gx, 0.254, gz, 0.036, 0.068, mrb, 6);
  }
  healBanner(B, -0.34, 0.02, -0.02, 0.34, "#3b6e52");
  healBanner(B, 0.34, 0.02, -0.02, 0.34, "#3b6e52");

  lampPost(B, -0.44, 0.01, 0.72, 0, 0.29);
  lampPost(B, 0.22, 0.01, 0.72, 0, 0.29);
  mountedLamp(B, -0.18, 0.25, logZ + 0.044, 0, 0.88);
  mountedLamp(B, 0.18, 0.25, logZ + 0.044, 0, 0.88);
}

/* ---------- Grade 5: Grand Gothic Hospital Sanctuary (healer-lv5.webp, target ~11,800 LOD0 tris) ---------- */
function healerL5(B) {
  const base = 0.06;
  const ash = ASH("#dfd7c4"), ashD = ASH("#bfb59f"), mrb = MRB("#eee8d8"), slt = SLT("#49586b");
  B.room({ x: 0.0, z: -0.46, w: 1.56, d: 0.58, n: 2, base, st: ST, doors: [[0, 0.0, 0.22]] });

  groundPad(B, 1.92, 1.92, FLG("#c4bca9"), ashD);
  B.mid(() => {
    B.box(0, 0.018, 0.36, 0.30, 0.008, 1.12, { ...mrb, skip: "b" });
    B.box(0, 0.018, 0.22, 1.06, 0.008, 0.14, { ...mrb, skip: "b" });
  });

  /* === 1. CENTRAL TALL GOTHIC WARD HALL === */
  const nh = 0.80, nw = 1.12, nd = 0.58, nz = -0.46, ny = base + nh;
  B.box(0, -0.04, nz, nw + 0.06, 0.10, nd + 0.06, { ...ashD, skip: "b" });
  B.box(0, base, nz, nw, nh, nd, { ...ash, skip: "tb" });
  B.mid(() => {
    B.box(0, base + 0.34, nz, nw + 0.036, 0.024, nd + 0.036, { ...mrb, bottom: 1 });
    B.box(0, ny - 0.028, nz, nw + 0.046, 0.032, nd + 0.046, { ...mrb, bottom: 1 });
  });

  /* Grand front crossing gable projection */
  const gw = 0.52, gd = 0.08, gz = nz + nd / 2 + gd / 2;
  B.box(0, base, gz, gw, nh + 0.02, gd, { ...mrb, skip: "tb" });
  B.on(0, gz, gw, gd, "s", 0, base, () => archDoor(B, 0.22, 0.32, mrb, "#4c3220", { pointed: 1, gold: 1, rim: 0.024 }));
  B.on(0, gz, gw, gd, "s", -0.14, base + 0.38, () => lancetGlass(B, 0.10, 0.34, ashD, 1, { lights: 1, bands: 3 }));
  B.on(0, gz, gw, gd, "s", 0.0, base + 0.36, () => lancetGlass(B, 0.14, 0.40, ashD, 2, { lights: 2, bands: 3, sun: 1 }));
  B.on(0, gz, gw, gd, "s", 0.14, base + 0.38, () => lancetGlass(B, 0.10, 0.34, ashD, 3, { lights: 1, bands: 3 }));

  B.at(0, ny, gz, 0, () => {
    B.poly([[-gw / 2 - 0.02, -0.008, gd / 2], [gw / 2 + 0.02, -0.008, gd / 2], [0, 0.36, gd / 2]], mrb);
    B.poly([[gw / 2 + 0.02, -0.008, -gd / 2], [-gw / 2 - 0.02, -0.008, -gd / 2], [0, 0.36, -gd / 2]], ashD);
    B.mid(() => {
      B.bar([-gw / 2 - 0.03, -0.004, gd / 2 + 0.008], [0, 0.37, gd / 2 + 0.008], 0.030, mrb);
      B.bar([gw / 2 + 0.03, -0.004, gd / 2 + 0.008], [0, 0.37, gd / 2 + 0.008], 0.030, mrb);
    });
    B.at(0, 0.145, gd / 2 + 0.004, 0, () => sunRose(B, 0.092, ashD));
  });
  crossFinial(B, 0, ny + 0.36, gz + gd / 2, 0.12, GOLD);

  for (const sx of [-0.40, 0.40]) {
    B.on(0, nz, nw, nd, "s", sx, base + 0.40, () => lancetGlass(B, 0.13, 0.34, ashD, sx > 0 ? 0 : 2, { lights: 1, bands: 3 }));
    B.on(0, nz, nw, nd, "n", sx, base + 0.40, () => lancetGlass(B, 0.13, 0.34, ashD, sx > 0 ? 1 : 3, { lights: 1, bands: 3 }));
  }
  B.on(0, nz, nw, nd, "n", 0, base + 0.38, () => lancetGlass(B, 0.16, 0.38, ashD, 0, { lights: 2, bands: 3, sun: 1 }));

  /* Stepped Gothic buttresses + custom spires + flying arches */
  for (const sx of [-0.52, -0.27, 0.27, 0.52]) {
    B.mid(() => B.at(sx, base, nz + nd / 2, 0, () => buttress(B, 0.064, 0.080, nh, mrb, [1, 0.72, 0.48], [0.45, 0.78, 1])));
    spirePin(B, sx, ny - 0.02, nz + nd / 2 + 0.030, 0.056, 0.22, mrb, GOLD);
    B.mid(() => B.at(sx, base, nz - nd / 2, PI, () => buttress(B, 0.064, 0.080, nh, mrb, [1, 0.72, 0.48], [0.45, 0.78, 1])));
    spirePin(B, sx, ny - 0.02, nz - nd / 2 - 0.030, 0.056, 0.20, mrb, GOLD);
  }
  for (const s of [-1, 1]) {
    flyArch(B, s * 0.72, 0.60, s * 0.54, 0.76, -0.24, mrb);
    flyArch(B, s * 0.72, 0.60, s * 0.54, 0.76, -0.56, mrb);
  }

  gableRoof(B, 0, ny, nz, nw, 0.42, nd, slt, mrb, { e: 0.050, ridge: GOLD, coping: mrb, cross: GOLD, courses: 1 });
  ridgeCrest(B, 0, ny + 0.432, nz, nw + 0.02, GOLD, 0);

  /* Gleaming Gilded Octagonal Lantern Dome with Sunburst Finial! (centered cleanly at 0, nz!) */
  const dy = ny + 0.32;
  B.box(0, dy - 0.10, nz, 0.36, 0.18, 0.36, { ...mrb, skip: "b" });
  prismAt(B, 0, dy + 0.065, nz, 8, [[0.172, 0], [0.172, 0.225]], mrb);
  B.mid(() => {
    B.lathe(0, nz, [[0.196, dy + 0.060], [0.196, dy + 0.082], [0.172, dy + 0.082]], 8, ashD);
    B.lathe(0, nz, [[0.172, dy + 0.278], [0.198, dy + 0.292], [0.198, dy + 0.308]], 8, GOLD);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      B.at(sin(a) * 0.168, dy + 0.105, nz + cos(a) * 0.168, a, () => {
        B.poly([[-0.036, 0, 0.008], [0.036, 0, 0.008], [0.036, 0.155, 0.008], [-0.036, 0.155, 0.008]], { m: M.GLASS, c: "#ffd066", ao: 1, win: 1 + (B.win++ % 250) });
      });
      const ac = (i + 0.5) / 8 * TAU;
      if (B.lod === 0) spirePin(B, sin(ac) * 0.188, dy + 0.295, nz + cos(ac) * 0.188, 0.028, 0.12, GOLD, GOLD);
    }
  });
  B.lathe(0, nz, [[0.190, dy + 0.298], [0.182, dy + 0.365], [0.145, dy + 0.435], [0.080, dy + 0.490], [0.026, dy + 0.520], [0, dy + 0.530]], 12, GOLD);
  B.fine(() => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      B.bar([sin(a) * 0.190, dy + 0.304, nz + cos(a) * 0.190], [sin(a) * 0.090, dy + 0.486, nz + cos(a) * 0.090], 0.009, GOLD_HI);
    }
  });
  const sy = dy + 0.524;
  B.box(0, sy - 0.012, nz, 0.018, 0.175, 0.018, GOLD);
  knob(B, 0, sy + 0.130, nz, 0.026, 0.048, GOLD, 6);
  B.fine(() => {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      B.bar([0, sy + 0.152, nz], [sin(a) * (i % 2 ? 0.064 : 0.090), sy + 0.152 + cos(a) * (i % 2 ? 0.064 : 0.090), nz], 0.006, GOLD_HI);
    }
  });

  /* === 2. FLANKING 2-TIER ARCADED CLOISTER WINGS (kept strictly inside |x| <= 0.95!) === */
  for (const s of [-1, 1]) {
    const wx = s * 0.72, ww = 0.34, wd = 1.24, wz = -0.11; /* outer wall x = ±0.89, roof eave ±0.926! */
    const innerX = wx - s * (ww / 2);
    const ch = 0.58;
    B.box(wx, -0.04, wz, ww + 0.04, 0.08, wd + 0.04, { ...ashD, skip: "b" });
    B.box(wx, 0.04, wz, ww, ch, wd, { ...ash, skip: "tb" });
    B.at(wx, 0.04 + ch, wz, HP, () => gableRoof(B, 0, 0, 0, wd, 0.24, ww, slt, mrb, { e: 0.036, ridge: GOLD, coping: mrb, cross: GOLD, courses: 1 }));
    ridgeCrest(B, wx, 0.04 + ch + 0.252, wz, wd - 0.04, GOLD, 1);
    roofDormer(B, wx - s * 0.08, 0.04 + ch + 0.06, 0.04, s > 0 ? -HP : HP, 0.14, 0.11, 0.14, mrb, slt, { seed: s > 0 ? 1 : 2 });
    roofDormer(B, wx - s * 0.08, 0.04 + ch + 0.06, 0.30, s > 0 ? -HP : HP, 0.14, 0.11, 0.14, mrb, slt, { seed: s > 0 ? 3 : 4 });
    if (B.lod < 2) {
      const nBays = 4, zStart = -0.15, zEnd = 0.49, bLen = (zEnd - zStart) / nBays;
      const outX = innerX - s * 0.016;
      B.mid(() => {
        B.box(outX, 0.310, (zStart + zEnd) / 2, 0.056, 0.028, zEnd - zStart + 0.04, { ...mrb, bottom: 1 });
        B.box(outX, 0.592, (zStart + zEnd) / 2, 0.060, 0.032, zEnd - zStart + 0.04, { ...mrb, bottom: 1 });
        for (let i = 0; i <= nBays; i++) {
          const pz = zStart + i * bLen;
          B.box(outX, 0.04, pz, 0.040, 0.274, 0.034, ashD);
          B.box(outX, 0.336, pz, 0.034, 0.260, 0.030, mrb);
          if (i < nBays) {
            const czB = pz + bLen / 2;
            B.box(innerX - s * 0.002, 0.042, czB, 0.012, 0.240, bLen - 0.040, DARK_CAV);
            B.box(innerX - s * 0.002, 0.338, czB, 0.012, 0.210, bLen - 0.040, DARK_CAV);
            /* carved balustrade along upper gallery bay */
            B.at(outX, 0.336, czB, HP, () => balustrade(B, 0, 0, 0, bLen - 0.026, 0.082, mrb));
            for (const sz of [-1, 1]) {
              const p1 = [[outX, 0.24, czB + sz * (bLen * 0.45)], [outX, 0.312, czB + sz * (bLen * 0.14)], [outX, 0.312, czB + sz * (bLen * 0.45)]];
              const p2 = [[outX, 0.52, czB + sz * (bLen * 0.45)], [outX, 0.592, czB + sz * (bLen * 0.14)], [outX, 0.592, czB + sz * (bLen * 0.45)]];
              B.poly(s > 0 ? p1.slice().reverse() : p1, ashD);
              B.poly(s > 0 ? p2.slice().reverse() : p2, mrb);
            }
          }
        }
      });
      for (const fz of [-0.36, -0.02, 0.28]) {
        B.on(wx, wz, ww, wd, s > 0 ? "e" : "w", s > 0 ? -fz + wz : fz - wz, 0.16, () => roundArchWin(B, 0.09, 0.15, ashD, 2));
        B.on(wx, wz, ww, wd, s > 0 ? "e" : "w", s > 0 ? -fz + wz : fz - wz, 0.38, () => roundArchWin(B, 0.09, 0.15, ashD, 4));
      }
    }
  }

  /* === 3. SLENDER REAR-WEST BELL-TURRET (x = -0.58, z = -0.66) === */
  const tx = -0.58, tz = -0.66, tw = 0.20, th = 0.92;
  B.box(tx, -0.04, tz, tw + 0.04, 0.14, tw + 0.04, { ...ashD, skip: "b" });
  B.box(tx, 0.10, tz, tw, th - 0.10, tw, { ...mrb, skip: "tb" });
  B.mid(() => {
    B.box(tx, 0.62, tz, tw + 0.03, 0.024, tw + 0.03, { ...ashD, bottom: 1 });
    B.box(tx, th - 0.01, tz, tw + 0.04, 0.028, tw + 0.04, { ...mrb, bottom: 1 });
  });
  bellCote(B, tx, th + 0.02, tz, 0.19, 0.24, slt, { stone: 1, base: mrb, bellR: 0.038, capH: 0.34, cross: GOLD });

  /* === 4. WEST GLASS CONSERVATORY HERBARIUM (x = -0.76, z = 0.67) === */
  const cxG = -0.76, czG = 0.67, cwG = 0.28, cdG = 0.30;
  B.box(cxG, -0.02, czG, cwG + 0.02, 0.12, cdG + 0.02, { ...ashD, skip: "b" });
  /* lush herb foliage centered cleanly inside conservatory! */
  prismAt(B, cxG, 0.09, czG, 6, [[0.09, 0], [0.11, 0.08], [0.05, 0.14]], LEF("#4a7a3a"));
  B.box(cxG, 0.10, czG, cwG - 0.01, 0.16, cdG - 0.01, { m: M.GLASS, c: GLASS_HERB[0], ao: 1, win: 1 + (B.win++ % 250) });
  B.at(cxG, 0.26, czG, HP, () => gableRoof(B, 0, 0, 0, cdG, 0.10, cwG, { m: M.GLASS, c: GLASS_HERB[1] }, { m: M.GLASS, c: GLASS_HERB[2] }, { e: 0.012, trim: IRON, ridge: IRON }));
  B.fine(() => {
    for (const sx of [-cwG / 2, 0, cwG / 2]) for (const sz of [-cdG / 2, 0, cdG / 2]) {
      if (sx === 0 && sz === 0) continue;
      B.box(cxG + sx, 0.095, czG + sz, 0.012, 0.168, 0.012, IRON);
    }
    B.box(cxG, 0.256, czG, cwG + 0.014, 0.012, cdG + 0.014, { ...IRON, bottom: 1 });
  });

  /* === 5. EAST DRYING PORCH / LINEN SHELTER (x = 0.72, z = 0.66) === */
  const dxE = 0.72, dzE = 0.66, dwE = 0.34, ddE = 0.28;
  B.box(dxE, -0.02, dzE, dwE, 0.064, ddE, { ...FLG("#aba18f"), skip: "b" });
  for (const sx of [-0.14, 0.14]) B.box(dxE + sx, 0.04, dzE + 0.11, 0.028, 0.220, 0.028, PLK("#5e4128"));
  B.box(dxE, 0.252, dzE + 0.11, dwE - 0.02, 0.024, 0.032, { ...PLK("#5e4128"), bottom: 1 });
  B.poly([[dxE - dwE / 2 - 0.02, 0.240, dzE + ddE / 2 + 0.02], [dxE + dwE / 2 + 0.02, 0.240, dzE + ddE / 2 + 0.02], [dxE + dwE / 2 + 0.02, 0.360, 0.50], [dxE - dwE / 2 - 0.02, 0.360, 0.50]], slt);
  dryingRack(B, dxE, dzE + 0.04, 0, 0.24, 0.20, 3);
  for (let i = 0; i < 3; i++) herbBundle(B, dxE - 0.09 + i * 0.09, 0.252, dzE + 0.09, ["#6e8d4c", "#7c68a2", "#caa84c"][i], 0.08);
  barrel(B, dxE + 0.12, 0.044, dzE - 0.06, 0.036, 0.09, 1);

  /* === 6. FORMAL PHYSIC PARTERRE COURTYARD & TIERED MARBLE FOUNTAIN === */
  fountain(B, 0.38, 0.22, 0.145, 3, mrb);
  herbBed(B, -0.32, 0.22, 0.32, 0.24, ["#4a7838", "#8870b2", "#e8c44c"], 1);
  herbBed(B, 0.00, 0.18, 0.22, 0.20, ["#4a7838", "#f0e8d6", "#d26e84"], 1);
  herbBed(B, 0.38, 0.62, 0.26, 0.22, ["#4a7838", "#8870b2", "#f0e8d6"], 1);
  herbBed(B, -0.50, 0.80, 0.26, 0.14, ["#4a7838", "#e8c44c"], 1);
  gardenArch(B, 0.38, 0.44, 0, 0.19, 0.24);
  gardenArch(B, -0.32, 0.40, 0, 0.18, 0.23);

  B.mid(() => {
    balustrade(B, -0.68, 0.024, 0.88, 0.38, 0.13, mrb);
    balustrade(B, 0.56, 0.024, 0.88, 0.62, 0.13, mrb);
    for (const pxP of [-0.48, 0.24, 0.88]) {
      B.box(pxP, 0.014, 0.88, 0.10, 0.18, 0.10, { ...mrb, skip: "b" });
      B.box(pxP, 0.192, 0.88, 0.12, 0.026, 0.12, { ...mrb, bottom: 1 });
      knob(B, pxP, 0.216, 0.88, 0.032, 0.060, GOLD, 5);
    }
  });
  healBanner(B, -0.34, 0.04, -0.06, 0.34, "#3b6e52");
  healBanner(B, 0.34, 0.04, -0.06, 0.34, "#3b6e52");

  /* === 7. GILDED COURTYARD LAMP POSTS & WALL LANTERNS === */
  lampPost(B, -0.26, 0.014, -0.02, 1, 0.30);
  lampPost(B, 0.26, 0.014, -0.02, 1, 0.30);
  lampPost(B, -0.46, 0.014, 0.72, 1, 0.28);
  lampPost(B, 0.22, 0.014, 0.72, 1, 0.28);
  mountedLamp(B, -0.52, 0.25, 0.16, HP, 0.82);
  mountedLamp(B, 0.52, 0.25, 0.16, -HP, 0.82);
}

/* ---------- Dispatcher ---------- */
export function healer(B, l) {
  const lv = Math.max(1, Math.min(5, l | 0));
  if (lv === 1) healerL1(B);
  else if (lv === 2) healerL2(B);
  else if (lv === 3) healerL3(B);
  else if (lv === 4) healerL4(B);
  else healerL5(B);
}

export const HEALER = { healer };
BIG.healer = healer;

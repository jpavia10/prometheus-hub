/* The Town Hall family (CF-CIVIC-01, 5x4 footprint, front facing +z, Grades 1..5).
   Five distinct historical civic halls grounded in townhall-lv1..lv5.svg:
   1. Timber moot-hall & guildhouse: rubble plinth, half-timbered hall + lower east cross-gable wing, shingle roofs, timber bell-cote w/ bronze bell, twin-bench front porch, stone side chimney, notice board, firewood shelter, ladder & handcart
   2. Half-timbered guildhall over stone undercroft: cobble plaza, 3-bay open stone arcade w/ counters/barrels/scales, jettied half-timbered upper storey & wings, terracotta roofs w/ dormers, external covered timber side stair, central clock-and-bell cupola, heraldic banners
   3. Ashlar civic hall & belfry tower: warm limestone masonry, 5-bay pointed-arch ground loggia w/ stone balustrade & wide steps, flanking crow-stepped gabled wings w/ oriel bays, tall central clock/bell tower w/ open arched belfry, 4 corner mini-spires, slate spire & cresting
   4. High Gothic council palace: balustraded civic plaza framing open forecourt, double-flight grand stone staircase & gabled Gothic porch, 3-storey Gothic ashlar facade w/ lancet tracery windows, slate dormer gables, corner bartizan turrets, ornate gilded rose-clock central lantern belfry & east bell-pavilion turret
   5. Palatial Grand Hôtel de Ville: pale marble/limestone palace, broad paved civic forecourt, sweeping curved 2-tier colonnaded side arcades joining pedimented portico to advancing corner domed pavilions, soaring multi-tiered central clock tower & open bell pavilion w/ gilded cupola, twin crescent fountains & civic obelisks */
import { MAT as M, tone, mix } from "./build.js";
import { BIG } from "./big.js";
import { lamp as wallLamp } from "./lamps.js";
import { prism, doorway, rim, buttress } from "./wonderkit.js";
import { beam, framed, gabled, quoins, TIM, TIM2 } from "./gaming.js";

const PI = Math.PI, HP = PI / 2, TAU = PI * 2, ST = 0.34;
const sin = Math.sin, cos = Math.cos;

/* ---------- Palette & explicit-material helpers (zero bare surfaces!) ---------- */
const GOLD = "#e0b54a", BRONZE = "#a6823a", IRON = "#3a3835", DARKW = "#4c3522", OAK = "#6d4c30", WOOD = "#8c6440";
const CRIMSON = "#9b2a25", ROYAL = "#284b7a";
const PLAS_WARM = "#e1d3b2", PLAS_PALE = "#e9dec4";
const ASH_WARM = "#d5c5a2", ASH_MID = "#bfb090", ASH_TRIM = "#e6dac0";
const MARB_MAIN = "#ebe3d2", MARB_MID = "#d3c9b4", MARB_TRIM = "#f4eee0";
const SHINGLE = "#7f694e", TERRACOTTA = "#a85032", SLATE_BLUE = "#4b5a6e", SLATE_DARK = "#3d495b";

const RBL = (c, ao = 1) => ({ m: M.RUBBLE, c, ao });
const ASH = (c, ao = 1) => ({ m: M.ASHLAR, c, ao });
const MRB = (c, ao = 1) => ({ m: M.MARBLE, c, ao });
const PLS = (c, ao = 1) => ({ m: M.PLASTER, c, ao });
const PLK = (c, ao = 1) => ({ m: M.PLANK, c, ao });
const SLT = (c, ao = 1) => ({ m: M.SLATE, c, ao });
const TIL = (c, ao = 1) => ({ m: M.TILE, c, ao });
const MTL = (c, ao = 1) => ({ m: M.METAL, c, ao });
const CLT = (c, ao = 1) => ({ m: M.CLOTH, c, ao });
const LEF = (c, ao = 1) => ({ m: M.LEAF, c, ao });
const SOL = (c, ao = 1) => ({ m: M.SOIL, c, ao });
const FLG = (c, ao = 1) => ({ m: M.FLAG, c, ao });
const WTR = (c, ao = 1) => ({ m: M.WATER, c, ao });
const TMB = (c, bays = 0.20) => ({ m: M.TIMBER, c, bays, storey: ST });
const h1 = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- Reusable zero-bare-surface architectural primitives (no B.blob!) ---------- */

/* Ground plaza slab kept strictly at y <= 0.028 so WORK.townhall figures stand on pavement cleanly */
const plazaBase = (B, turfC, flagC, w = 4.84, d = 3.84, flagW = 4.66, flagD = 3.66) => {
  B.box(0, -0.35, 0, w, 0.370, d, { m: M.SOIL, c: turfC, skip: "b", ao: 0.94 });
  B.mid(() => B.box(0, -0.02, 0, w + 0.02, 0.040, d + 0.02, { m: M.RUBBLE, c: "#8a8070", skip: "tb", ao: 0.85 }));
  if (flagC) B.box(0, -0.01, 0, flagW, 0.038, flagD, { m: M.FLAG, c: flagC, skip: "b", ao: 0.96 });
};

/* Crisp faceted finial (zero B.blob!) with optional cross arm */
const finial = (B, x, y, z, h = 0.14, c = GOLD, cross = false) => {
  if (B.lod === 2) return;
  const mat = MTL(c);
  B.box(x, y - 0.015, z, 0.016, h + 0.015, 0.016, { ...mat, skip: "b" });
  B.fine(() => {
    B.at(x, 0, z, 0, () => prism(B, 4, [[0.010, y + h * 0.62], [0.024, y + h * 0.78], [0, y + h * 1.10]], mat));
  });
  if (cross) B.box(x, y + h * 0.68, z, h * 0.52, 0.014, 0.014, mat);
};

/* Weathervane rod + cardinal bars + arrow + optional tiny pennant */
const weathervane = (B, x, y, z, h = 0.20, c = GOLD, pennantC = null) => {
  if (B.lod === 2) return;
  const mat = MTL(c);
  B.box(x, y - 0.02, z, 0.016, h + 0.02, 0.016, { ...mat, skip: "b" });
  B.mid(() => {
    B.lathe(x, z, [[0.008, y + h * 0.30], [0.024, y + h * 0.40], [0.008, y + h * 0.50]], 6, mat);
    B.box(x, y + h * 0.82, z, 0.14, 0.012, 0.010, mat);
    B.box(x, y + h * 0.64, z, 0.08, 0.008, 0.008, mat);
    B.box(x, y + h * 0.64, z, 0.008, 0.008, 0.08, mat);
    B.poly([[x + 0.062, y + h * 0.79, z + 0.004], [x + 0.105, y + h * 0.826, z + 0.004], [x + 0.062, y + h * 0.862, z + 0.004]], mat);
    B.poly([[x + 0.062, y + h * 0.862, z - 0.004], [x + 0.105, y + h * 0.826, z - 0.004], [x + 0.062, y + h * 0.79, z - 0.004]], mat);
    if (pennantC) {
      const y1 = y + h * 0.96, y0 = y + h * 0.84;
      B.poly([[x, y0, z + 0.002], [x - 0.14, y0 + 0.02, z + 0.002], [x - 0.10, (y0 + y1) / 2, z + 0.002], [x - 0.14, y1 - 0.02, z + 0.002], [x, y1, z + 0.002]], { ...CLT(pennantC), cloth: [0, 0.8, 0.6, 0.8, 0] });
      B.poly([[x, y1, z - 0.002], [x - 0.14, y1 - 0.02, z - 0.002], [x - 0.10, (y0 + y1) / 2, z - 0.002], [x - 0.14, y0 + 0.02, z - 0.002], [x, y0, z - 0.002]], { ...CLT(pennantC), cloth: [0, 0.8, 0.6, 0.8, 0] });
    }
  });
};

/* Gothic pinnacle without wonderkit's B.blob call */
const townPinnacle = (B, x, y, z, w, h, mat, gold = true, spireMat = null) => {
  if (B.lod === 2) return;
  B.at(x, y - 0.012, z, 0, () => {
    const a = h * 0.42;
    const sMat = spireMat || mat;
    B.box(0, 0, 0, w, a, w, { ...mat, skip: "tb" });
    B.mid(() => {
      for (let i = 0; i < 4; i++) {
        B.at(0, 0, 0, i * HP, () => {
          const g = w * 0.62;
          B.poly([[-w * 0.56, a, w * 0.54], [w * 0.56, a, w * 0.54], [0, a + g, w * 0.54]], mat);
          B.poly([[w * 0.56, a, w * 0.54], [w * 0.18, a + w * 0.36, 0], [0, a + g, w * 0.54]], { ...mat, ao: 0.88 });
          B.poly([[0, a + g, w * 0.54], [-w * 0.18, a + w * 0.36, 0], [-w * 0.56, a, w * 0.54]], { ...mat, ao: 0.88 });
        });
      }
    });
    prism(B, 4, [[w * 0.44, a], [0, h]], sMat);
    B.fine(() => {
      for (const t of [0.30, 0.62]) {
        const r = w * 0.44 * (1 - t) * 1.38 + w * 0.04;
        for (let i = 0; i < 4; i++) {
          const q = (i + 0.5) * HP;
          B.box(sin(q) * r, a + (h - a) * t, cos(q) * r, w * 0.14, w * 0.14, w * 0.14, { ...sMat, c: tone(sMat.c, 1.08), bottom: 1 });
        }
      }
    });
    B.box(0, h - 0.01, 0, 0.014, w * 0.80, 0.014, MTL(gold ? GOLD : IRON));
  });
};

/* Hanging bronze bell anchored upward straight into ceiling beam at yTop */
const hangingBell = (B, x, yTop, z, r, h, beamLen = 0.24, c = BRONZE) => {
  if (B.lod === 2) return;
  const mat = MTL(c), yoke = PLK(DARKW);
  const yDrop = yTop - 0.03;
  // Cross yoke beam touching enclosing posts
  B.box(x, yTop - 0.025, z, beamLen, 0.034, 0.036, { ...yoke, bottom: 1 });
  // Vertical suspension rod down into bell crown
  B.box(x, yDrop - h, z, 0.022, h + 0.03, 0.022, MTL(IRON));
  const yRim = yDrop - h;
  const n = B.lod === 2 ? 6 : B.lod ? 8 : 12;
  B.lathe(x, z, [
    [r, yRim],
    [r * 0.72, yRim + h * 0.20],
    [r * 0.56, yRim + h * 0.65],
    [r * 0.44, yRim + h * 0.90],
    [r * 0.20, yDrop + 0.005]
  ], n, mat);
  B.mid(() => {
    B.lathe(x, z, [[r * 0.96, yRim + 0.006], [r * 0.68, yRim + h * 0.16]], Math.max(6, n - 2), { ...mat, c: tone(c, 0.70) });
    B.lathe(x, z, [[r * 0.14, yRim - 0.018], [r * 0.20, yRim - 0.006], [r * 0.08, yRim + 0.025]], 6, MTL(IRON));
  });
};

/* Properly oriented vertical real-time clock dial on +z wall face */
const civicClock = (B, x, cy, z, yaw, r, ornate = false, stoneC = ASH_TRIM) => {
  B.at(x, cy - r, z, yaw, () => {
    (B.clocks = B.clocks || []).push([...B.pt([0, r, 0.024]), Math.atan2(B.T.s, B.T.c), r]);
    const n = B.lod === 2 ? 6 : B.lod ? 8 : 12;
    const back = [];
    for (let i = 0; i < n; i++) { const a = TAU * i / n; back.push([sin(a) * (r + 0.018), r + cos(a) * (r + 0.018), 0.004]); }
    B.poly(back.reverse(), { m: ornate ? M.METAL : M.ASHLAR, c: ornate ? GOLD : stoneC, ao: 0.92 });
    const p = [];
    for (let i = 0; i < n; i++) { const a = TAU * i / n; p.push([sin(a) * r, r + cos(a) * r, 0.012]); }
    B.poly(p.reverse(), { m: M.GLOW, c: ornate ? "#2b3e58" : "#f5ecd4", ao: 1 });
    if (ornate && B.lod < 2) {
      const p2 = [];
      for (let i = 0; i < n; i++) { const a = TAU * i / n; p2.push([sin(a) * r * 0.68, r + cos(a) * r * 0.68, 0.014]); }
      B.poly(p2.reverse(), { m: M.GLOW, c: "#f4e5bc", ao: 1 });
    }
    B.mid(() => {
      // Faceted bezel ring in lieu of high-poly torus
      const rn = B.lod ? 8 : 12, ri = r - 0.006, ro = r + 0.014, bM = MTL(ornate ? GOLD : BRONZE);
      for (let i = 0; i < rn; i++) {
        const a0 = TAU * i / rn, a1 = TAU * (i + 1) / rn;
        B.poly([[sin(a0) * ri, r + cos(a0) * ri, 0.016], [sin(a1) * ri, r + cos(a1) * ri, 0.016], [sin(a1) * ro, r + cos(a1) * ro, 0.016], [sin(a0) * ro, r + cos(a0) * ro, 0.016]].reverse(), bM);
      }
      if (ornate) {
        for (const s of [-1, 1]) {
          B.box(s * (r + 0.036), -0.025, 0.002, 0.024, r * 2 + 0.050, 0.028, MTL(GOLD));
          B.box(0, r + s * (r + 0.028) - 0.012, 0.002, r * 2 + 0.096, 0.024, 0.028, MTL(GOLD));
        }
      }
      B.fine(() => {
        const tm = MTL(ornate ? GOLD : IRON);
        for (let i = 0; i < 12; i++) {
          const a = i * TAU / 12, rr = r * (i % 3 ? 0.84 : 0.76), w = i % 3 ? 0.006 : 0.011;
          const nx = cos(a) * w, ny = -sin(a) * w, x0 = sin(a) * rr, y0 = r + cos(a) * rr, x1 = sin(a) * (r * 0.94), y1 = r + cos(a) * (r * 0.94);
          B.poly([[x0 - nx, y0 - ny, 0.017], [x0 + nx, y0 + ny, 0.017], [x1 + nx, y1 + ny, 0.017], [x1 - nx, y1 - ny, 0.017]].reverse(), tm);
        }
        B.box(0, r - 0.012, 0.018, 0.022, 0.022, 0.012, tm);
      });
    });
  });
};

/* Wall-mounted civic banner projecting outward on an iron bracket arm */
const wallBanner = (B, x, y, z, yaw, w, h, c = CRIMSON, em = GOLD, arm = 0.14, swallow = true) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    // Iron bracket bar anchored inside wall (-0.04 -> arm)
    B.box(0, 0, arm * 0.5 - 0.02, 0.016, 0.016, arm + 0.04, MTL(IRON));
    B.mid(() => B.bar([0, -0.09, -0.02], [0, 0, arm * 0.65], 0.011, MTL(IRON)));
    B.at(0, 0, arm * 0.62, HP, () => {
      const z0 = 0, pts = swallow
        ? [[-w / 2, -h, z0], [0, -h * 0.78, z0], [w / 2, -h, z0], [w / 2, 0, z0], [-w / 2, 0, z0]]
        : [[-w / 2, -h, z0], [w / 2, -h, z0], [w / 2, 0, z0], [-w / 2, 0, z0]];
      const rev = pts.slice().reverse();
      const cl = pts.map((p) => (p[1] < -0.02 ? 0.18 : 0));
      B.poly(pts, { m: M.CLOTH, c, uv: pts.map((p) => [p[0] / w + 0.5, -p[1] / h]), ao: 1, cloth: cl });
      B.poly(rev, { m: M.CLOTH, c, uv: rev.map((p) => [p[0] / w + 0.5, -p[1] / h]), ao: 1, cloth: cl.slice().reverse() });
      B.mid(() => {
        B.box(0, -0.008, 0, w + 0.032, 0.016, 0.018, PLK(DARKW));
        for (const s of [-1, 1]) {
          B.poly(s > 0
            ? [[0, -h * 0.60, 0.004], [w * 0.24, -h * 0.40, 0.004], [0, -h * 0.20, 0.004], [-w * 0.24, -h * 0.40, 0.004]]
            : [[0, -h * 0.20, -0.004], [w * 0.24, -h * 0.40, -0.004], [0, -h * 0.60, -0.004], [-w * 0.24, -h * 0.40, -0.004]],
          CLT(em));
        }
      });
    });
  });
};

/* Flush facade-hung civic banner facing +z */
const bannerFlat = (B, x, y, z, yaw, w, h, c = CRIMSON, em = GOLD, swallow = true) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const z0 = 0.016;
    B.box(0, -0.006, 0.004, w + 0.030, 0.014, 0.032, PLK(DARKW));
    const pts = swallow
      ? [[-w / 2, -h, z0], [0, -h * 0.78, z0], [w / 2, -h, z0], [w / 2, 0, z0], [-w / 2, 0, z0]]
      : [[-w / 2, -h, z0], [w / 2, -h, z0], [w / 2, 0, z0], [-w / 2, 0, z0]];
    B.poly(pts, { m: M.CLOTH, c, uv: pts.map((p) => [p[0] / w + 0.5, -p[1] / h]), ao: 1, cloth: pts.map((p) => (p[1] < -0.02 ? 0.14 : 0)) });
    B.mid(() => {
      B.box(0, -h * 0.07, z0 + 0.003, w, 0.012, 0.005, CLT(em));
      B.poly([[0, -h * 0.60, z0 + 0.004], [w * 0.24, -h * 0.40, z0 + 0.004], [0, -h * 0.20, z0 + 0.004], [-w * 0.24, -h * 0.40, z0 + 0.004]], CLT(em));
    });
  });
};

/* Swallowtail pennant on iron pole (strictly check yaw so it stays inside footprint!) */
const poleBanner = (B, x, y, z, h, w, t, c, yaw = 0, em = GOLD) => {
  if (B.lod === 2) return;
  B.at(x, y - 0.015, z, yaw, () => {
    B.box(0, 0, 0, 0.016, h + 0.015, 0.016, { ...MTL(IRON), skip: "b" });
    const n = B.lod ? 2 : 4, y1 = h + 0.002;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, e0 = a * t * 0.18, e1 = b * t * 0.18;
      const pts = [[a * w, y1 - t + e0, 0], [b * w, y1 - t + e1, 0], [b * w, y1 - e1, 0], [a * w, y1 - e0, 0]];
      const q = { m: M.CLOTH, c, uv: [[a, 0], [b, 0], [b, 1], [a, 1]], ao: 1, cloth: [a, b, b, a] };
      B.poly(pts, q);
      B.poly([pts[1], pts[0], pts[3], pts[2]], { ...q, cloth: [b, a, a, b], uv: [[b, 0], [a, 0], [a, 1], [b, 1]] });
    }
    B.fine(() => {
      B.poly([[w * 0.16, y1 - t * 0.56, 0.003], [w * 0.44, y1 - t * 0.56, 0.003], [w * 0.44, y1 - t * 0.42, 0.003], [w * 0.16, y1 - t * 0.42, 0.003]], CLT(em));
      B.poly([[w * 0.44, y1 - t * 0.56, -0.003], [w * 0.16, y1 - t * 0.56, -0.003], [w * 0.16, y1 - t * 0.42, -0.003], [w * 0.44, y1 - t * 0.42, -0.003]], CLT(em));
    });
  });
};

/* Masonry chimney with stepped cap, explicit-material clay pots & active smoke */
const chimneyStack = (B, x, y, z, h, w, mat, smokeK = 1, twin = 1) => {
  B.box(x, y, z, w, h, w, { ...mat, skip: "tb", ao: [1, 1, 0.86, 0.86] });
  B.mid(() => {
    const e = w * 0.18;
    B.box(x, y + h - 0.04, z, w + e, 0.025, w + e, { ...mat, c: tone(mat.c, 0.94), bottom: 1 });
    B.box(x, y + h - 0.015, z, w + e * 2.1, 0.024, w + e * 2.1, { ...ASH(ASH_MID), bottom: 1 });
    const Y = y + h + 0.009, off = twin && !B.lod ? [-w * 0.24, w * 0.24] : [0], r = Math.min(0.028, w * 0.26);
    for (const q of off) {
      B.lathe(x + q, z, [[r * 1.14, Y], [r * 0.90, Y + 0.044], [r * 1.06, Y + 0.056], [r * 0.72, Y + 0.056]], 7, PLS("#a65f41"));
      B.disc(x + q, Y + 0.049, z, r * 0.68, 6, CLT("#16110e"));
    }
  });
  if (smokeK > 0) B.smoke(x, y + h + 0.08, z, smokeK);
};

/* Perpendicular-ridge gable dormer embedded into roof slope */
const dormer = (B, x, y, z, yaw, w, h, rise, depth, W, R, arch = 0, stoneTrim = null) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const a = w / 2;
    B.box(0, -0.02, -depth / 2, w, h + 0.02, depth, { ...W, skip: "tbn" });
    B.poly([[-a, h, 0], [a, h, 0], [0, h + rise, 0]], { ...W, ao: 0.95 });
    B.at(0, h, -depth / 2, HP, () => B.gable(0, 0, 0, depth + 0.04, rise, w, { ...R, gable: null, e: 0.028 }));
    B.at(0, 0.022, 0.002, 0, () => B.window(w * 0.54, h * 0.72, { kind: arch, frame: stoneTrim ? stoneTrim.c : DARKW, sill: 0 }));
    if (stoneTrim && B.lod === 0) {
      for (const s of [-1, 1]) B.bar([s * (a + 0.015), h - 0.01, 0.018], [0, h + rise + 0.01, 0.018], 0.016, stoneTrim);
      finial(B, 0, h + rise + 0.01, 0.018, 0.072, stoneTrim.c);
    }
  });
};

/* Cantilevered 3-sided oriel bay window */
const orielBay = (B, x, y, z, yaw, w, h, d, W, R, timber = false, stoneC = ASH_TRIM) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const a = w / 2, c = a * 0.55;
    const corb = timber ? PLK(DARKW) : ASH(tone(stoneC, 0.92));
    const steps = B.lod ? 1 : 3;
    for (let i = 0; i < steps; i++) {
      const k = 1 - i * 0.24;
      B.box(0, -0.026 * (i + 1), d * 0.44 * k, w * k, 0.028, d * 0.88 * k, { ...corb, bottom: 1, skip: "n" });
    }
    const pts = [[-a, 0], [-c, d], [c, d], [a, 0]];
    for (let i = 0; i < 3; i++) {
      const p = pts[i], q = pts[i + 1];
      const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz) - HP;
      B.poly([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], { ...W, uv: [[0, 0], [L, 0], [L, h], [0, h]], ao: 0.96 });
      B.at((p[0] + q[0]) / 2, h * 0.42, (p[1] + q[1]) / 2, ang, () => B.window(L * 0.66, h * 0.48, { kind: 0, frame: timber ? DARKW : stoneC, sill: 0 }));
      if (B.lod === 0 && timber) {
        B.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, ang, () => {
          beam(B, -L / 2, 0.012, L / 2, 0.012, 0.016, 0.008, TIM);
          beam(B, -L / 2, h * 0.36, L / 2, h * 0.36, 0.015, 0.008, TIM);
          beam(B, -L / 2, h - 0.010, L / 2, h - 0.010, 0.016, 0.008, TIM);
          beam(B, -L * 0.42, 0.018, L * 0.42, h * 0.34, 0.011, 0.007, TIM2);
          beam(B, L * 0.42, 0.018, -L * 0.42, h * 0.34, 0.011, 0.007, TIM2);
        });
      }
    }
    const r = 0.072, e = 0.024;
    const roof = [[-a - e, h, 0], [-c - e * 0.6, h, d + e], [c + e * 0.6, h, d + e], [a + e, h, 0]];
    const top = [[-c * 0.55, h + r, 0.008], [c * 0.55, h + r, 0.008]];
    B.poly([roof[0], roof[1], top[0]], { ...R, ao: 0.95 });
    B.poly([roof[1], roof[2], top[1], top[0]], { ...R, ao: 1.0 });
    B.poly([roof[2], roof[3], top[1]], { ...R, ao: 0.95 });
  });
};

/* Clean stone/marble balustrade along local x, bottom embedded at y = -0.005 */
const balustrade = (B, x, y, z, len, yaw, h, mat, endPiers = 1, urns = false, turned = false) => {
  if (B.lod === 2) {
    B.at(x, y, z, yaw, () => B.box(0, -0.004, 0, len, h + 0.004, 0.056, { ...mat, skip: "b" }));
    return;
  }
  B.at(x, y, z, yaw, () => {
    B.box(0, -0.005, 0, len, 0.036, 0.058, { ...mat, skip: "b" });
    B.box(0, h - 0.024, 0, len + 0.012, 0.026, 0.068, { ...mat, c: tone(mat.c, 1.05), bottom: 1 });
    if (B.lod === 0) {
      const step = turned ? 0.095 : 0.165;
      const n = Math.max(2, Math.floor((len - 0.08) / step));
      for (let i = 0; i < n; i++) {
        const u = -len / 2 + 0.060 + i * (len - 0.12) / Math.max(1, n - 1);
        if (turned) B.lathe(u, 0, [[0.015, 0.026], [0.022, h * 0.46], [0.011, h - 0.020]], 5, mat);
        else B.box(u, 0.026, 0, 0.028, h - 0.048, 0.028, { ...mat, skip: "tb" });
      }
    } else {
      B.box(0, 0.028, 0, len - 0.02, h - 0.050, 0.028, { ...mat, c: tone(mat.c, 0.86), skip: "tb" });
    }
    if (endPiers) for (const s of [-1, 1]) {
      const u = s * (len / 2);
      B.box(u, -0.005, 0, 0.082, h + 0.045, 0.082, { ...mat, skip: "b" });
      B.box(u, h + 0.040, 0, 0.098, 0.018, 0.098, { ...mat, c: tone(mat.c, 1.06), bottom: 1 });
      if (urns && B.lod === 0) B.at(u, 0, 0, 0, () => prism(B, 5, [[0.020, h + 0.056], [0.032, h + 0.092], [0.014, h + 0.125]], mat));
    }
  });
};

/* Wrought-iron or gilded ridge cresting along local x */
const ridgeCresting = (B, x, y, z, len, yaw, h = 0.048, mat = MTL(IRON)) => {
  if (B.lod === 2) return;
  B.at(x, y - 0.008, z, yaw, () => {
    B.box(0, 0, 0, len, 0.024, 0.016, mat);
    B.fine(() => {
      const n = Math.max(3, Math.floor(len / 0.14));
      for (let i = 0; i <= n; i++) {
        const u = -len / 2 + i * len / n;
        B.box(u, 0.018, 0, 0.012, h, 0.012, mat);
        if (i < n) B.box(u + len / (n * 2), 0.018, 0, 0.009, h * 0.65, 0.009, mat);
      }
    });
  });
};

/* Tall street lamp post grounded to plaza */
const lampPost = (B, x, y, z, h = 0.42, gold = false) => {
  if (B.lod === 2) return;
  B.box(x, y - 0.02, z, 0.072, 0.075, 0.072, { ...ASH(ASH_MID), skip: "b" });
  B.box(x, y + 0.05, z, 0.026, h - 0.05, 0.026, MTL(IRON));
  if (gold) B.fine(() => B.box(x, y + h * 0.56, z, 0.040, 0.020, 0.040, MTL(GOLD)));
  wallLamp(B, x, y + h - 0.005, z, { stand: 1, r: 2.8, k: 0.80, s: 1.35 });
};

/* Civic oak bench with backrest & grounded end legs */
const bench = (B, x, y, z, w, yaw = 0, c = OAK) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const P = PLK(c), D = PLK(DARKW);
    B.box(0, 0.058, 0, w, 0.018, 0.092, { ...P, bottom: 1 });
    B.box(0, 0.076, -0.040, w, 0.090, 0.016, P);
    for (const s of [-1, 1]) {
      B.box(s * (w / 2 - 0.028), -0.008, 0, 0.026, 0.082, 0.092, D);
      B.box(s * (w / 2 - 0.016), 0.074, 0.005, 0.024, 0.036, 0.088, D);
    }
  });
};

/* Oak hitching rail */
const hitchingRail = (B, x, y, z, len = 0.44, yaw = 0) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    for (const s of [-1, 1]) B.box(s * (len / 2 - 0.03), -0.015, 0, 0.034, 0.21, 0.034, PLK(DARKW));
    B.box(0, 0.145, 0, len + 0.06, 0.026, 0.026, PLK(WOOD));
    B.fine(() => B.box(0, 0.078, 0, len - 0.04, 0.018, 0.018, PLK(OAK)));
  });
};

/* Stave barrel & braced wooden crate */
const barrel = (B, x, y, z, r = 0.052, h = 0.135) => {
  if (B.lod === 2) return;
  const n = B.lod ? 6 : 8;
  B.lathe(x, z, [[r * 0.84, y - 0.005], [r, y + h * 0.35], [r, y + h * 0.65], [r * 0.84, y + h]], n, PLK(WOOD));
  B.disc(x, y + h - 0.004, z, r * 0.82, n, PLK(DARKW));
  B.fine(() => {
    for (const f of [0.22, 0.78]) B.lathe(x, z, [[r * 1.01, y + h * f - 0.006], [r * 1.01, y + h * f + 0.006]], n, MTL(IRON));
  });
};

const crate = (B, x, y, z, w, h, d, yaw = 0) => {
  if (B.lod === 2) return;
  B.at(x, y - 0.004, z, yaw, () => {
    B.box(0, 0, 0, w, h, d, { ...PLK("#8b6642"), skip: "b" });
    B.fine(() => {
      for (const s of [-1, 1]) B.box(0, 0, s * (d / 2 + 0.002), w + 0.004, 0.016, 0.006, PLK(DARKW));
      for (const s of [-1, 1]) B.box(0, h - 0.016, s * (d / 2 + 0.002), w + 0.004, 0.016, 0.006, PLK(DARKW));
    });
  });
};

/* Wooden handcart with spoked wheels resting on ground y */
const handcart = (B, x, y, z, yaw = 0) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const W = PLK(WOOD), D = PLK(DARKW), wr = 0.072;
    for (const s of [-1, 1]) {
      B.at(s * 0.105, wr, -0.02, HP, () => {
        B.ring(0, 0, 0, wr, 0.011, B.lod ? 7 : 10, { ...D, up: 1 });
        B.fine(() => {
          for (let i = 0; i < 4; i++) {
            const a = i * PI / 4;
            B.bar([sin(a) * wr, cos(a) * wr, 0], [-sin(a) * wr, -cos(a) * wr, 0], 0.009, D);
          }
        });
      });
      B.bar([s * 0.075, 0.095, 0.12], [s * 0.068, 0.055, 0.30], 0.015, D);
      // Front resting leg touching ground
      B.box(s * 0.074, -0.005, 0.11, 0.016, 0.095, 0.016, D);
    }
    B.bar([-0.115, wr, -0.02], [0.115, wr, -0.02], 0.014, MTL(IRON));
    B.box(0, 0.088, -0.01, 0.19, 0.018, 0.25, { ...W, bottom: 1 });
    for (const s of [-1, 1]) B.box(s * 0.092, 0.104, -0.01, 0.015, 0.082, 0.25, W);
    B.box(0, 0.104, -0.128, 0.19, 0.082, 0.015, W);
    B.box(0, 0.104, 0.108, 0.19, 0.055, 0.015, W);
  });
};

/* Faceted low-poly shrub (zero B.blob!) */
const shrub = (B, x, y, z, r, h, c = "#476e34") => {
  if (B.lod === 2) return;
  B.at(x, y - 0.006, z, (x * 7 + z * 11) % 3, () => {
    prism(B, B.lod ? 5 : 6, [[r * 0.80, 0], [r, h * 0.42], [r * 0.65, h * 0.85], [0, h]], LEF(c));
  });
};

/* Arcade gallery along local x facing +z at z = 0 (archKind: 0 = round, 1 = pointed Gothic) */
const civicArcade = (B, len, h, d, bays, mat, backing = true, lanternBays = [], archKind = 1, floorMat = FLG("#a59a84")) => {
  if (B.lod === 2) {
    B.box(0, -0.01, -d / 2, len, h + 0.05, d, { ...mat, skip: "b" });
    return;
  }
  const s = len / bays, pierW = Math.min(0.088, s * 0.24), col = tone(mat.c, 0.88);
  if (backing) {
    B.box(0, 0, -d + 0.03, len, h, 0.06, { ...mat, c: tone(mat.c, 0.60), skip: "tbn" });
    B.box(0, -0.005, -d / 2, len, 0.024, d, { ...floorMat, skip: "b" });
  }
  for (let i = 0; i <= bays; i++) {
    const px = -len / 2 + i * s;
    B.box(px, -0.008, -0.048, pierW, h + 0.008, 0.096, { ...mat, skip: "b" });
    B.fine(() => {
      B.box(px, -0.005, -0.048, pierW + 0.024, 0.042, 0.118, { ...mat, c: tone(mat.c, 1.05), skip: "b" });
      B.box(px, h * 0.50, -0.048, pierW + 0.020, 0.024, 0.114, { ...mat, c: tone(mat.c, 1.06), bottom: 1 });
    });
  }
  const nSeg = B.lod ? 2 : 4;
  for (let i = 0; i < bays; i++) {
    const cx = -len / 2 + (i + 0.5) * s, aw = s - pierW, spring = h * 0.52, apex = h * 0.88;
    for (const side of [-1, 1]) {
      for (let k = 0; k < nSeg; k++) {
        const t0 = k / nSeg, t1 = (k + 1) / nSeg;
        const x0 = cx + side * aw / 2 * (1 - t0), x1 = cx + side * aw / 2 * (1 - t1);
        const y0 = archKind === 1
          ? spring + (apex - spring) * sin(t0 * HP)
          : spring + (apex - spring) * Math.sqrt(Math.max(0, 1 - (1 - t0) * (1 - t0)));
        const y1 = archKind === 1
          ? spring + (apex - spring) * sin(t1 * HP)
          : spring + (apex - spring) * Math.sqrt(Math.max(0, 1 - (1 - t1) * (1 - t1)));
        const p = side > 0 ? [[x1, y1, 0], [x0, y0, 0], [x0, h, 0], [x1, h, 0]] : [[x0, y0, 0], [x1, y1, 0], [x1, h, 0], [x0, h, 0]];
        B.poly(p, { ...mat, uv: p.map((q) => [q[0], q[1]]), ao: 1 });
        B.poly(side > 0 ? [[x1, y1, -0.096], [x0, y0, -0.096], [x0, y0, 0], [x1, y1, 0]] : [[x0, y0, -0.096], [x1, y1, -0.096], [x1, y1, 0], [x0, y0, 0]], { ...mat, c: col, ao: 0.65 });
      }
    }
    // Backing spandrel face facing -z inside arcade (prevents back-gap hollow look)
    B.poly([[cx + aw / 2, apex * 0.96, -0.096], [cx - aw / 2, apex * 0.96, -0.096], [cx - aw / 2, h, -0.096], [cx + aw / 2, h, -0.096]], { ...mat, c: col, ao: 0.72 });
    if (lanternBays.includes(i)) {
      const ly = apex - 0.14;
      B.box(cx, ly + 0.042, -0.08, 0.012, h - ly - 0.02, 0.012, MTL(IRON));
      wallLamp(B, cx, ly, -0.08, { r: 2.4, k: 0.72, stand: 1, s: 1.05 });
    }
  }
  B.box(0, h, -d / 2, len + 0.05, 0.044, d + 0.04, { ...mat, c: tone(mat.c, 1.05), bottom: 1 });
};

/* Jettied overhanging half-timbered upper storey */
const timberUpper = (B, x, z, w, d, y0, h, plasC, jetty = 0.042, sides = "snew", winSpec = {}) => {
  const W = w + jetty * 2, D = d + jetty * 2;
  if (B.lod < 2) {
    B.box(x, y0 - 0.024, z, W + 0.016, 0.036, D + 0.016, { ...PLK(DARKW), bottom: 1 });
    B.fine(() => {
      for (const s of sides) {
        const len = s === "s" || s === "n" ? W : D, n = Math.max(3, Math.round(len / 0.22));
        for (let i = 0; i < n; i++) {
          const u = -len / 2 + (i + 0.5) * len / n;
          B.on(x, z, W, D, s, u, y0 - 0.046, () => B.box(0, 0, -jetty * 0.45, 0.024, 0.028, jetty + 0.012, { ...PLK(TIM2), bottom: 1 }));
        }
      }
    });
  }
  B.box(x, y0, z, W, h, D, { ...(B.lod ? TMB(plasC, 0.22) : PLS(plasC)), skip: "tb", v0: y0 });
  if (B.lod === 0) {
    for (const s of sides) {
      const len = s === "s" || s === "n" ? W : D, spec = winSpec[s] || {};
      B.on(x, z, W, D, s, 0, y0, () => framed(B, len, h, { n: spec.n || Math.max(2, Math.round(len / 0.30)), win: spec.win || [], ww: spec.ww || 0.095, wh: spec.wh || 0.145, wy: h * 0.36, cross: 1, brace: spec.brace || {}, shut: spec.shut }));
    }
  } else if (B.lod === 1) {
    for (const s of sides) {
      const len = s === "s" || s === "n" ? W : D, spec = winSpec[s] || {};
      const n = spec.n || Math.max(2, Math.round(len / 0.30));
      for (const idx of spec.win || []) {
        const u = -len / 2 + (idx + 0.5) * len / n;
        B.on(x, z, W, D, s, u, y0 + h * 0.36, () => B.window(spec.ww || 0.095, spec.wh || 0.145, { sill: 0 }));
      }
    }
  }
  return { W, D };
};

/* Tall Gothic lancet tracery window with mullion & glowing glass */
const traceryWindow = (B, w, h, stoneC = ASH_TRIM, glass = "#5e7a90") => {
  if (B.lod === 2) return;
  const id = 1 + (B.win++ % 250);
  const sh = h * 0.72;
  B.poly([[-w / 2, 0, 0.012], [w / 2, 0, 0.012], [w / 2, sh, 0.012], [w * 0.32, h * 0.90, 0.012], [0, h, 0.012], [-w * 0.32, h * 0.90, 0.012], [-w / 2, sh, 0.012]], { m: M.GLASS, c: glass, uv: [[0, 0], [1, 0], [1, 0.72], [0.82, 0.90], [0.5, 1], [0.18, 0.90], [0, 0.72]], ao: 1, win: id });
  B.mid(() => {
    const st = ASH(stoneC);
    B.box(0, 0, 0.016, 0.018, sh, 0.020, { ...st, skip: "nb" });
    for (const s of [-1, 1]) B.box(s * (w / 2 + 0.010), -0.01, 0.016, 0.022, sh + 0.02, 0.026, { ...st, skip: "nb" });
    B.box(0, -0.022, 0.022, w + 0.056, 0.022, 0.042, { ...st, c: tone(stoneC, 0.96), bottom: 1, skip: "n" });
    B.fine(() => {
      B.box(0, sh - 0.01, 0.016, w + 0.01, 0.016, 0.018, { ...st, skip: "nb" });
      B.poly([[-w * 0.14, sh + (h - sh) * 0.36, 0.018], [0, sh + (h - sh) * 0.56, 0.018], [w * 0.14, sh + (h - sh) * 0.36, 0.018], [0, sh + (h - sh) * 0.16, 0.018]].reverse(), st);
    });
  });
};

/* Crow-stepped masonry gable facing +z (ridge running along z) */
const crowGable = (B, x, y, z, w, h, d, wallMat, trimMat, steps = 5, yaw = 0) => {
  B.at(x, y, z, yaw, () => {
    // Solid gable triangle backdrop slightly recessed
    B.poly([[-w / 2, 0, 0], [w / 2, 0, 0], [0, h, 0]], wallMat);
    B.poly([[w / 2, 0, -d], [-w / 2, 0, -d], [0, h, -d]], wallMat);
    // Stepped stone coping merlons ascending left & right edges
    const stepT = 0.075;
    for (let i = 0; i < steps; i++) {
      const f = i / steps, sh = h * ((i + 1) / steps);
      const sw = w * (1 - f);
      B.box(0, h * f - 0.01, -stepT / 2 + 0.02, sw + 0.04, h / steps + 0.012, stepT + 0.02, { ...wallMat, skip: "b" });
      B.mid(() => {
        B.box(0, sh - 0.005, -stepT / 2 + 0.02, sw + 0.068, 0.024, stepT + 0.046, { ...trimMat, bottom: 1 });
      });
    }
    finial(B, 0, h + 0.015, 0.005, 0.11, trimMat.c);
  });
};

/* Tiered marble/stone courtyard fountain with M.WATER & cascading sheets */
const fountainTiered = (B, x, y, z, r, tiers, mat, gold = false) => {
  if (B.lod === 2) {
    B.cyl(x, y - 0.01, z, r, 0.12, 7, { ...mat, top: WTR("#4c94ac") });
    return;
  }
  const n = B.lod ? 9 : 12;
  B.cyl(x, y - 0.012, z, r * 1.12, 0.036, n, { ...mat, c: tone(mat.c, 0.94) });
  B.lathe(x, z, [[r, y + 0.020], [r * 1.03, y + 0.105], [r * 0.88, y + 0.115], [r * 0.82, y + 0.045]], n, mat);
  B.disc(x, y + 0.088, z, r * 0.88, n, WTR("#4d95ad"));
  if (tiers >= 1) {
    B.lathe(x, z, [[r * 0.22, y + 0.04], [r * 0.14, y + 0.18], [r * 0.48, y + 0.25], [r * 0.52, y + 0.29], [r * 0.44, y + 0.28], [r * 0.14, y + 0.22]], n, mat);
    B.disc(x, y + 0.275, z, r * 0.45, Math.max(6, n - 2), WTR("#60a8be"));
    B.mid(() => B.lathe(x, z, [[r * 0.44, y + 0.272], [r * 0.54, y + 0.16], [r * 0.58, y + 0.090]], Math.max(6, n - 2), { m: M.FALLS, c: "#8cc4d6", ao: 0.92 }));
  }
  if (tiers >= 2) {
    B.lathe(x, z, [[r * 0.11, y + 0.26], [r * 0.08, y + 0.39], [r * 0.25, y + 0.44], [r * 0.28, y + 0.47], [r * 0.22, y + 0.46], [r * 0.08, y + 0.41]], 8, mat);
    B.disc(x, y + 0.462, z, r * 0.23, 8, WTR("#75bad0"));
    B.fine(() => {
      B.lathe(x, z, [[0.030, y + 0.458], [0.016, y + 0.55], [0, y + 0.62]], 6, gold ? MTL(GOLD) : mat);
      B.lathe(x, z, [[0.014, y + 0.58], [0.046, y + 0.50], [0.080, y + 0.46]], 6, { m: M.FALLS, c: "#bfe5f2", ao: 0.94 });
    });
  } else {
    B.fine(() => B.lathe(x, z, [[0.028, y + 0.26], [0.014, y + 0.35], [0, y + 0.41]], 6, gold ? MTL(GOLD) : mat));
  }
};

/* Civic stone/marble obelisk monument with gilded cap */
const obelisk = (B, x, y, z, h = 0.72, mat = MRB(MARB_TRIM), gold = true) => {
  if (B.lod === 2) return;
  B.at(x, 0, z, 0, () => {
    B.box(0, y - 0.015, 0, 0.20, 0.075, 0.20, { ...mat, skip: "b" });
    B.box(0, y + 0.055, 0, 0.145, 0.135, 0.145, { ...mat, skip: "b" });
    B.box(0, y + 0.185, 0, 0.17, 0.025, 0.17, { ...mat, c: tone(mat.c, 1.04), bottom: 1 });
    const shH = h - 0.29;
    prism(B, 4, [[0.055, y + 0.20], [0.034, y + 0.20 + shH]], mat);
    prism(B, 4, [[0.034, y + 0.20 + shH], [0, y + h]], gold ? MTL(GOLD) : mat);
    B.fine(() => {
      B.box(0, y + 0.12, 0.076, 0.058, 0.046, 0.012, MTL(BRONZE));
      B.box(0, y + 0.12, -0.076, 0.058, 0.046, 0.012, MTL(BRONZE));
    });
  });
};

/* Classical fluted column anchored top and bottom */
const column = (B, x, y, z, h, r, mat = MRB(MARB_TRIM)) => {
  if (B.lod === 2) {
    B.box(x, y - 0.01, z, r * 2.2, h + 0.01, r * 2.2, { ...mat, skip: "b" });
    return;
  }
  const n = B.lod ? 8 : 10;
  B.box(x, y - 0.01, z, r * 2.8, 0.042, r * 2.8, { ...mat, skip: "b" });
  B.lathe(x, z, [[r * 1.15, y + 0.028], [r, y + 0.06], [r * 0.90, y + h - 0.055], [r * 1.18, y + h - 0.025]], n, mat);
  B.box(x, y + h - 0.030, z, r * 2.9, 0.038, r * 2.9, { ...mat, c: tone(mat.c, 1.04), bottom: 1 });
};

/* Abstracted carved stone/bronze civic pedestal statue (zero B.blob!) */
const civicStatue = (B, x, y, z, yaw, mat = MRB(MARB_TRIM), accent = GOLD) => {
  if (B.lod === 2) return;
  B.at(x, y - 0.01, z, yaw, () => {
    B.box(0, 0, 0, 0.14, 0.17, 0.14, { ...mat, skip: "b" });
    B.box(0, 0.16, 0, 0.165, 0.025, 0.165, { ...mat, c: tone(mat.c, 1.05), bottom: 1 });
    const statM = MTL(accent);
    prism(B, 6, [[0.044, 0.18], [0.032, 0.36], [0.038, 0.44], [0.018, 0.48]], statM);
    prism(B, 5, [[0.024, 0.475], [0.028, 0.51], [0.014, 0.54], [0, 0.55]], statM);
    B.fine(() => {
      B.bar([0.036, 0.40, 0.01], [0.056, 0.30, 0.04], 0.014, statM);
      B.box(0.058, 0.22, 0.04, 0.010, 0.32, 0.010, statM);
    });
  });
};

/* ========================================================================
   LEVEL 1: Timber Moot-Hall & Guildhouse (~4,400 tris target)
   ======================================================================== */
function townhallLv1(B) {
  // Rooms: main council hall (w>=2.6, d>=1.0) + east cross-gable wing
  B.room({ x: -0.44, z: -0.46, w: 2.64, d: 1.06, n: 2, base: 0.08, st: ST, doors: [[0, 0, 0.22]] });
  B.room({ x: 1.38, z: -0.42, w: 1.00, d: 1.16, n: 2, base: 0.08, st: ST, doors: [] });

  const R = PLK(SHINGLE), RB = RBL("#9b9180"), RB2 = RBL("#897f6e"), PL = PLAS_WARM;
  plazaBase(B, "#6c7446", null, 4.82, 3.82);
  // Subtle packed-earth & cobblestone forecourt strictly <= 0.028
  B.box(-0.20, -0.01, 0.85, 3.20, 0.036, 1.65, { ...FLG("#a3947a"), skip: "b" });
  B.box(-0.44, -0.01, 0.82, 1.48, 0.038, 0.92, { ...FLG("#b0a48e"), skip: "b" });

  const y0 = 0.028, h1 = 0.24, h2 = 0.34, top = y0 + h1 + h2; // 0.608
  // Main Hall rubble plinth + half-timbered upper storey
  B.box(-0.44, -0.35, -0.46, 2.74, y0 + h1 + 0.35, 1.16, { ...RB2, skip: "b" });
  B.box(-0.44, y0, -0.46, 2.70, h1, 1.12, { ...RB, skip: "tb" });
  B.box(-0.44, y0 + h1, -0.46, 2.72, h2, 1.14, { ...(B.lod ? TMB(PL, 0.24) : PLS(PL)), skip: "tb", v0: y0 + h1 });

  // East cross-gable wing (slightly lower!)
  const eh1 = 0.22, eh2 = 0.29, etop = y0 + eh1 + eh2; // 0.538
  B.box(1.38, -0.35, -0.42, 1.12, y0 + eh1 + 0.35, 1.28, { ...RB2, skip: "b" });
  B.box(1.38, y0, -0.42, 1.08, eh1, 1.24, { ...RB, skip: "tb" });
  B.box(1.38, y0 + eh1, -0.42, 1.10, eh2, 1.26, { ...(B.lod ? TMB(PL, 0.24) : PLS(PL)), skip: "tb", v0: y0 + eh1 });

  // Detailed oak half-timber framing & shuttered glowing windows
  if (B.lod === 0) {
    B.on(-0.44, -0.46, 2.72, 1.14, "s", 0, y0 + h1, () => framed(B, 2.72, h2, { n: 8, win: [1, 6], ww: 0.12, wh: 0.15, wy: 0.11, cross: 1, shut: "#5b4129", brace: { 0: 1, 2: -1, 5: 1, 7: -1 } }));
    B.on(-0.44, -0.46, 2.72, 1.14, "n", 0, y0 + h1, () => framed(B, 2.72, h2, { n: 8, win: [1, 3, 5, 6], ww: 0.12, wh: 0.15, wy: 0.11, cross: 1, brace: { 0: -1, 7: 1 } }));
    B.on(-0.44, -0.46, 2.72, 1.14, "w", 0, y0 + h1, () => framed(B, 1.14, h2, { n: 3, win: [1], ww: 0.12, wh: 0.15, wy: 0.11, cross: 1, brace: { 0: 1, 2: -1 } }));
    B.on(1.38, -0.42, 1.10, 1.26, "s", 0, y0 + eh1, () => framed(B, 1.10, eh2, { n: 3, win: [1], ww: 0.11, wh: 0.13, wy: 0.09, shut: "#5b4129", brace: { 0: 1, 2: -1 } }));
    B.on(1.38, -0.42, 1.10, 1.26, "e", 0, y0 + eh1, () => framed(B, 1.26, eh2, { n: 4, win: [1, 2], ww: 0.11, wh: 0.13, wy: 0.09, cross: 1, brace: { 0: 1, 3: -1 } }));
    B.on(1.38, -0.42, 1.10, 1.26, "n", 0, y0 + eh1, () => framed(B, 1.10, eh2, { n: 3, win: [1], ww: 0.11, wh: 0.13, wy: 0.09, brace: { 0: -1, 2: 1 } }));
  } else if (B.lod === 1) {
    B.windows(-0.44, -0.46, 2.72, 1.14, "sn", y0 + h1 + 0.10, 4, 0.12, 0.15, { gap: 0.65, gapSide: "s" });
    B.windows(-0.44, -0.46, 2.72, 1.14, "w", y0 + h1 + 0.10, 1, 0.12, 0.15, {});
    B.windows(1.38, -0.42, 1.10, 1.26, "sn", y0 + eh1 + 0.09, 1, 0.11, 0.13, {});
    B.windows(1.38, -0.42, 1.10, 1.26, "e", y0 + eh1 + 0.09, 2, 0.11, 0.13, {});
  }
  // Plinth timber sill bands
  B.mid(() => {
    B.box(-0.44, y0 + h1 - 0.015, -0.46, 2.76, 0.028, 1.18, { ...PLK(DARKW), bottom: 1 });
    B.box(1.38, y0 + eh1 - 0.015, -0.42, 1.14, 0.028, 1.30, { ...PLK(DARKW), bottom: 1 });
  });

  // Main weathered wood-shingle gable roof + gable end timberwork
  const gMat = B.lod ? TMB(PL, 0.20) : PLS(PL);
  B.gable(-0.44, top, -0.46, 2.72, 0.54, 1.14, { ...R, gable: gMat, e: 0.075, ridge: "#5a422b" });
  B.at(1.38, etop, -0.42, HP, () => B.gable(0, 0, 0, 1.26, 0.42, 1.10, { ...R, gable: gMat, e: 0.065, ridge: "#5a422b" }));
  if (B.lod === 0) {
    B.on(-0.44, -0.46, 2.72, 1.14, "w", 0, top, () => gabled(B, 1.14, 0.54, { collar: 0.46 }));
    B.on(1.38, -0.42, 1.10, 1.26, "s", 0, etop, () => gabled(B, 1.10, 0.42, { collar: 0.48 }));
    B.on(1.38, -0.42, 1.10, 1.26, "n", 0, etop, () => gabled(B, 1.10, 0.42, { collar: 0.48 }));
  }
  // East wing front dormer
  dormer(B, 1.72, etop + 0.14, -0.26, HP, 0.24, 0.15, 0.12, 0.26, PLS(PL), R, 0);
  dormer(B, -0.96, top + 0.18, -0.02, 0, 0.24, 0.15, 0.12, 0.26, PLS(PL), R, 0);
  dormer(B, 0.12, top + 0.18, -0.02, 0, 0.24, 0.15, 0.12, 0.26, PLS(PL), R, 0);

  // Sheltered Front Timber Porch with twin carved oak benches & warm hanging lantern
  B.at(-0.44, 0.028, 0.40, 0, () => {
    const pw = 1.28, pd = 0.62, ph = 0.36;
    B.box(0, -0.02, -0.02, pw + 0.08, 0.055, pd + 0.04, { ...FLG("#a89d86"), skip: "b" });
    for (const sx of [-1, 1]) {
      const px = sx * (pw / 2 - 0.06), pz = pd / 2 - 0.05;
      B.box(px, 0.03, pz, 0.105, 0.075, 0.105, { ...ASH("#9c9282"), skip: "b" });
      B.box(px, 0.10, pz, 0.058, ph - 0.10, 0.058, PLK(DARKW));
      B.mid(() => {
        B.bar([px, ph - 0.13, pz], [px - sx * 0.13, ph - 0.01, pz], 0.024, PLK(OAK));
        B.bar([px, ph - 0.13, pz], [px, ph - 0.01, pz - 0.14], 0.024, PLK(OAK));
        B.bar([px, ph - 0.02, pz], [px, ph - 0.02, -0.32], 0.042, PLK(DARKW));
      });
    }
    B.box(0, ph - 0.035, pd / 2 - 0.05, pw - 0.04, 0.042, 0.056, PLK(DARKW));
    // Lean-to shingle porch roof meeting main hall wall at z = -0.30
    B.poly([[-pw / 2 - 0.07, ph - 0.01, pd / 2 + 0.06], [pw / 2 + 0.07, ph - 0.01, pd / 2 + 0.06], [pw / 2 + 0.07, ph + 0.22, -0.30], [-pw / 2 - 0.07, ph + 0.22, -0.30]], { ...R, uv: [[0, 0], [1.4, 0], [1.4, 0.72], [0, 0.72]], ao: 0.96 });
    B.poly([[-pw / 2 - 0.07, ph + 0.19, -0.30], [pw / 2 + 0.07, ph + 0.19, -0.30], [pw / 2 + 0.07, ph - 0.04, pd / 2 + 0.06], [-pw / 2 - 0.07, ph - 0.04, pd / 2 + 0.06]], { ...PLK("#583f2a"), ao: 0.58 });
    B.box(0, ph - 0.04, pd / 2 + 0.05, pw + 0.14, 0.032, 0.020, PLK(DARKW));
    // Side eaves fascia closing thin roof edges
    for (const sx of [-1, 1]) {
      const X = sx * (pw / 2 + 0.065);
      B.poly(sx > 0 ? [[X, ph - 0.04, pd / 2 + 0.06], [X, ph + 0.19, -0.30], [X, ph + 0.22, -0.30], [X, ph - 0.01, pd / 2 + 0.06]] : [[X, ph - 0.01, pd / 2 + 0.06], [X, ph + 0.22, -0.30], [X, ph + 0.19, -0.30], [X, ph - 0.04, pd / 2 + 0.06]], PLK(DARKW));
    }
    // Arched oak double hall entrance door
    B.at(0, 0.03, -0.29, 0, () => B.door(0.24, 0.30, { c: "#543720", frame: "#9d9280" }));
    // Twin carved civic benches flanking door inside porch
    bench(B, -0.40, 0.035, -0.18, 0.36, 0, OAK);
    bench(B, 0.40, 0.035, -0.18, 0.36, 0, OAK);
    // Warm porch hanging lanterns (left post arm + beside door)
    B.at(-pw / 2 + 0.01, ph - 0.04, pd / 2 - 0.05, -HP, () => {
      B.box(0, 0, 0.06, 0.014, 0.014, 0.14, MTL(IRON));
      wallLamp(B, 0, -0.055, 0.10, { r: 2.8, k: 0.85, stand: 1, s: 1.2 });
    });
    wallLamp(B, 0.24, 0.25, -0.22, { r: 2.6, k: 0.80, s: 1.15 });
  });

  // Prominent timber roof-ridge Bell-Cote w/ bronze bell
  B.at(-0.44, top + 0.44, -0.46, 0, () => {
    const bw = 0.28, bh = 0.34;
    B.box(0, -0.10, 0, bw + 0.02, 0.16, bw + 0.02, { ...PLK(DARKW), skip: "b" });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(sx * (bw / 2 - 0.02), 0.05, sz * (bw / 2 - 0.02), 0.036, bh, 0.036, PLK(OAK));
      B.fine(() => B.bar([sx * (bw / 2 - 0.02), bh - 0.04, sz * (bw / 2 - 0.02)], [0, bh + 0.03, sz * (bw / 2 - 0.02)], 0.016, PLK(DARKW)));
    }
    B.box(0, bh + 0.03, 0, bw + 0.02, 0.032, bw + 0.02, PLK(DARKW));
    hangingBell(B, 0, bh + 0.03, 0, 0.058, 0.095, bw, BRONZE);
    B.gable(0, bh + 0.06, 0, bw + 0.04, 0.17, bw + 0.04, { ...R, gable: PLK(WOOD), e: 0.04, ridge: "#5a422b" });
    finial(B, 0, bh + 0.23, 0, 0.09, IRON);
  });

  // Prominent battered rubble-stone side chimney between hall & east wing
  B.box(0.88, -0.35, -0.34, 0.30, 0.72 + 0.35, 0.30, { ...RB, skip: "b" });
  B.box(0.88, 0.72, -0.34, 0.23, 0.28, 0.23, { ...RB, skip: "b" });
  B.mid(() => {
    B.poly([[0.73, 0.72, -0.19], [1.03, 0.72, -0.19], [0.995, 0.80, -0.225], [0.765, 0.80, -0.225]], ASH("#aba08e"));
    B.poly([[0.73, 0.72, -0.49], [0.73, 0.72, -0.19], [0.765, 0.80, -0.225], [0.765, 0.80, -0.455]], ASH("#9e9482"));
    B.poly([[1.03, 0.72, -0.19], [1.03, 0.72, -0.49], [0.995, 0.80, -0.455], [0.995, 0.80, -0.225]], ASH("#9e9482"));
  });
  chimneyStack(B, 0.88, 1.00, -0.34, 0.34, 0.19, RB, 1.25, 0);

  // Forecourt props strictly clear of WORK.townhall [-0.8,1.0], [-0.5,1.05], [0.9,1.2], [1.6,1.45], [-1.6,1.45]
  // 1. Outdoor wooden Notice Board (x=-0.02, z=1.08 -> 0.48 clear of W2!)
  B.at(-0.02, 0.028, 1.08, -0.18, () => {
    for (const s of [-1, 1]) B.box(s * 0.18, -0.015, 0, 0.036, 0.38, 0.036, PLK(DARKW));
    B.box(0, 0.14, 0, 0.36, 0.21, 0.030, PLK(WOOD));
    B.box(0, 0.35, 0, 0.44, 0.032, 0.072, PLK(DARKW));
    B.fine(() => {
      B.poly([[-0.18, 0.38, 0.02], [0.18, 0.38, 0.02], [0, 0.44, 0.02]], PLK(OAK));
      B.poly([[0.18, 0.38, -0.02], [-0.18, 0.38, -0.02], [0, 0.44, -0.02]], PLK(OAK));
      // Pinned civic parchment sheets
      for (const [px, py, pw, ph] of [[-0.09, 0.24, 0.08, 0.10], [0.04, 0.25, 0.10, 0.08], [0.02, 0.17, 0.07, 0.06]]) {
        B.box(px, py, 0.018, pw, ph, 0.005, CLT("#ebe0c2"));
        B.box(px, py, -0.018, pw, ph, 0.005, CLT("#ebe0c2"));
      }
    });
  });

  // 2. Hitching rail & rope bollard posts
  hitchingRail(B, 0.48, 0.028, 0.80, 0.38, 0);
  B.mid(() => {
    for (const bx of [0.56, 1.12]) B.box(bx, 0.01, 1.66, 0.046, 0.18, 0.046, PLK(DARKW));
    for (let i = 0; i < 4; i++) {
      const t0 = i / 4, t1 = (i + 1) / 4;
      B.bar([0.56 + 0.56 * t0, 0.15 - sin(t0 * PI) * 0.04, 1.66], [0.56 + 0.56 * t1, 0.15 - sin(t1 * PI) * 0.04, 1.66], 0.012, CLT("#b69a68"));
    }
  });

  // 3. Firewood lean-to shelter against east wing front + barrel + stacked split logs
  B.at(1.26, 0.028, 0.36, 0, () => {
    for (const sx of [-1, 1]) B.box(sx * 0.20, -0.01, 0.14, 0.032, 0.26, 0.032, PLK(DARKW));
    B.poly([[-0.24, 0.24, 0.18], [0.24, 0.24, 0.18], [0.24, 0.34, -0.17], [-0.24, 0.34, -0.17]], R);
    B.poly([[-0.24, 0.32, -0.17], [0.24, 0.32, -0.17], [0.24, 0.22, 0.18], [-0.24, 0.22, 0.18]], PLK(DARKW));
    B.mid(() => {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5 - row; col++) {
        B.log([-0.14 + col * 0.068 + row * 0.034, 0.032 + row * 0.052, -0.10], [-0.14 + col * 0.068 + row * 0.034, 0.032 + row * 0.052, 0.10], 0.030, { m: M.LOG, c: (row + col) % 2 ? "#7a5838" : "#8d6a44" });
      }
    });
  });
  barrel(B, 1.58, 0.028, 0.32, 0.055, 0.145);

  // 4. Wooden ladder leaning against east wing side wall & handcart in east yard
  B.mid(() => {
    B.at(1.94, 0.028, -0.12, HP, () => {
      for (const s of [-0.058, 0.058]) B.bar([s, 0, 0.18], [s, 0.44, -0.02], 0.015, PLK(OAK));
      for (let k = 1; k <= 5; k++) {
        const f = k / 6, y = f * 0.44, z = 0.18 - f * 0.20;
        B.bar([-0.058, y, z], [0.058, y, z], 0.010, PLK(WOOD));
      }
    });
  });
  handcart(B, 1.62, 0.028, 0.72, -0.62);

  // Ground tufts / perimeter boulders & shrubs away from WORK spots
  B.fine(() => {
    shrub(B, -1.96, 0.028, 0.35, 0.14, 0.14, "#4b7135");
    shrub(B, 2.04, 0.028, 0.48, 0.12, 0.13, "#4e7638");
    shrub(B, -1.98, 0.028, -0.96, 0.16, 0.15, "#466c32");
    shrub(B, 2.04, 0.028, -0.98, 0.15, 0.14, "#466c32");
    // Extra oak shutter slats & stone corner quoins for rich Lv1 LOD 0 detail
    quoins(B, -0.44, -0.46, 2.70, 1.12, y0, h1, "#b4aa94", 4);
    quoins(B, 1.38, -0.42, 1.08, 1.24, y0, eh1, "#b4aa94", 4);
    // Warm yard lantern post beside porch path & west hitching rail + barrel cluster
    lampPost(B, -1.28, 0.028, 0.72, 0.38, false);
    hitchingRail(B, -1.62, 0.028, 0.56, 0.42, 0.12);
    crate(B, -1.84, 0.028, 0.18, 0.16, 0.13, 0.15, 0.15);
    barrel(B, -1.86, 0.028, -0.02, 0.054, 0.14);
    barrel(B, 1.72, 0.028, 0.30, 0.050, 0.135);
    // Low perimeter stone garden curb stones
    B.box(-1.56, 0.01, -1.16, 0.42, 0.06, 0.12, { ...RB2, skip: "b" });
    B.box(1.56, 0.01, -1.16, 0.42, 0.06, 0.12, { ...RB2, skip: "b" });
  });
  // Timber fascia rafters along front eaves of main hall & east wing (LOD 0 richness!)
  B.fine(() => {
    for (let i = 0; i < 9; i++) B.box(-1.66 + i * 0.305, top - 0.032, 0.12, 0.028, 0.026, 0.08, PLK(DARKW));
    for (let i = 0; i < 5; i++) B.box(0.88 + i * 0.25, etop - 0.030, 0.21, 0.026, 0.026, 0.07, PLK(DARKW));
  });
}

/* ========================================================================
   LEVEL 2: Half-Timbered Guildhall over Stone Undercroft (~6,400 tris target)
   ======================================================================== */
function townhallLv2(B) {
  B.room({ x: 0, z: -0.46, w: 2.68, d: 1.06, n: 2, base: 0.08, st: ST, doors: [[0, 0, 0.22]] });
  B.room({ x: -1.52, z: -0.42, w: 0.88, d: 1.14, n: 2, base: 0.08, st: ST, doors: [] });
  B.room({ x: 1.52, z: -0.42, w: 0.88, d: 1.14, n: 2, base: 0.08, st: ST, doors: [] });

  const R = TIL(TERRACOTTA), RB = RBL("#9e9484"), A = ASH("#c0b59e"), PL = PLAS_WARM;
  plazaBase(B, "#667142", "#a89d86", 4.84, 3.84, 4.70, 3.70);

  // Subtle stepped stone terrace apron strictly behind WORK spots (z <= 0.62)
  const ty = 0.095;
  B.box(0, -0.02, -0.32, 4.30, ty + 0.02, 1.92, { ...RB, skip: "b" });
  B.box(0, ty - 0.015, -0.32, 4.34, 0.025, 1.96, { ...FLG("#b0a48e"), skip: "b" });
  // Broad front stone steps descending z = 0.64 -> 0.80 cleanly clear of W1=[-0.8,1.0] & W2=[-0.5,1.05]
  for (let i = 0; i < 3; i++) B.box(0, 0.02, 0.66 + i * 0.048, 1.38 + i * 0.06, ty - i * 0.026, 0.056, { ...A, skip: "b" });

  const y0 = ty, h1 = 0.36, h2 = 0.36, top = y0 + h1 + h2; // 0.815
  // Ground dressed rubble walls (main hall + flanking cross-gable wings)
  B.box(0, -0.35, -0.46, 2.74, y0 + h1 + 0.35, 1.12, { ...RB, skip: "b" });
  B.box(-1.52, -0.35, -0.42, 0.94, y0 + h1 + 0.35, 1.20, { ...RB, skip: "b" });
  B.box(1.52, -0.35, -0.42, 0.94, y0 + h1 + 0.35, 1.20, { ...RB, skip: "b" });

  // Open 3-bay front stone undercroft arcade projecting forward to z = 0.44
  B.at(0, y0, 0.44, 0, () => {
    civicArcade(B, 2.16, h1, 0.38, 3, A, false, [0, 1, 2], 0, FLG("#a39782"));
    // Counters, brass scales, oak benches & trade barrels tucked inside open bays!
    B.mid(() => {
      for (const bx of [-0.66, 0.0, 0.66]) {
        B.box(bx, 0, -0.18, 0.34, 0.14, 0.16, PLK(OAK));
        B.box(bx, 0.14, -0.18, 0.38, 0.018, 0.19, PLK(WOOD));
        bench(B, bx, 0, -0.02, 0.30, 0, WOOD);
      }
      // Brass balance scale on central counter
      B.fine(() => {
        B.box(0, 0.158, -0.18, 0.012, 0.085, 0.012, MTL(BRONZE));
        B.box(0, 0.235, -0.18, 0.095, 0.008, 0.008, MTL(BRONZE));
        for (const s of [-1, 1]) {
          B.box(s * 0.044, 0.205, -0.18, 0.006, 0.036, 0.006, MTL(IRON));
          B.box(s * 0.044, 0.20, -0.18, 0.028, 0.008, 0.028, MTL(GOLD));
        }
      });
      barrel(B, -0.94, 0, -0.12, 0.048, 0.13);
      barrel(B, 0.94, 0, -0.12, 0.048, 0.13);
      barrel(B, -0.44, 0, -0.08, 0.044, 0.12);
    });
  });

  // Back recessed hall entrance door & wing doors / arched windows
  B.at(0, y0, 0.102, 0, () => B.door(0.22, 0.28, { c: "#4f3420", frame: A.c }));
  B.on(-1.52, -0.42, 0.94, 1.20, "s", 0, y0, () => B.door(0.18, 0.26, { c: "#543720", frame: A.c }));
  B.windows(-1.52, -0.42, 0.94, 1.20, "wn", y0 + 0.11, 2, 0.095, 0.14, { kind: 1, frame: A.c });
  B.windows(1.52, -0.42, 0.94, 1.20, "sen", y0 + 0.11, 2, 0.095, 0.14, { kind: 1, frame: A.c });
  B.windows(0, -0.46, 2.74, 1.12, "n", y0 + 0.11, 4, 0.10, 0.15, { kind: 1, frame: A.c });
  // Wing corner quoins
  if (B.lod === 0) {
    quoins(B, -1.52, -0.42, 0.94, 1.20, y0, h1, "#ccc2aa", 5);
    quoins(B, 1.52, -0.42, 0.94, 1.20, y0, h1, "#ccc2aa", 5);
  }

  // Jettied overhanging half-timbered upper storey
  const mUp = timberUpper(B, 0, -0.34, 2.70, 1.44, y0 + h1, h2, PL, 0.045, "sn", {
    s: { n: 7, win: [1, 3, 5], ww: 0.11, wh: 0.16, brace: { 0: 1, 2: -1, 4: 1, 6: -1 } },
    n: { n: 7, win: [1, 3, 5], ww: 0.11, wh: 0.16, brace: { 0: -1, 6: 1 } }
  });
  const wUp = timberUpper(B, -1.52, -0.42, 0.94, 1.20, y0 + h1, h2, PL, 0.042, "swn", {
    s: { n: 3, win: [1], ww: 0.10, wh: 0.15, brace: { 0: 1, 2: -1 } },
    w: { n: 3, win: [1], ww: 0.10, wh: 0.15, brace: { 0: 1, 2: -1 } },
    n: { n: 3, win: [1], ww: 0.10, wh: 0.15 }
  });
  const eUp = timberUpper(B, 1.52, -0.42, 0.94, 1.20, y0 + h1, h2, PL, 0.042, "sen", {
    s: { n: 3, win: [1], ww: 0.10, wh: 0.15, brace: { 0: 1, 2: -1 } },
    e: { n: 3, win: [1], ww: 0.10, wh: 0.15, brace: { 0: 1, 2: -1 } },
    n: { n: 3, win: [1], ww: 0.10, wh: 0.15 }
  });

  // Terracotta-tiled roofs & dormers
  const gM = B.lod ? TMB(PL, 0.20) : PLS(PL);
  B.gable(0, top, -0.34, mUp.W, 0.56, mUp.D, { ...R, gable: gM, e: 0.075 });
  B.at(-1.52, top, -0.42, HP, () => B.gable(0, 0, 0, wUp.D, 0.44, wUp.W, { ...R, gable: gM, e: 0.065 }));
  B.at(1.52, top, -0.42, HP, () => B.gable(0, 0, 0, eUp.D, 0.44, eUp.W, { ...R, gable: gM, e: 0.065 }));
  if (B.lod === 0) {
    for (const sx of [-1, 1]) {
      B.on(sx * 1.52, -0.42, wUp.W, wUp.D, "s", 0, top, () => gabled(B, wUp.W, 0.44, { collar: 0.46, win: [0.09, 0.12] }));
      B.on(sx * 1.52, -0.42, wUp.W, wUp.D, "n", 0, top, () => gabled(B, wUp.W, 0.44, { collar: 0.46 }));
    }
  }
  dormer(B, -0.58, top + 0.16, 0.16, 0, 0.24, 0.15, 0.12, 0.28, PLS(PL), R);
  dormer(B, 0.58, top + 0.16, 0.16, 0, 0.24, 0.15, 0.12, 0.28, PLS(PL), R);
  dormer(B, -0.58, top + 0.16, -0.84, PI, 0.24, 0.15, 0.12, 0.28, PLS(PL), R);
  dormer(B, 0.58, top + 0.16, -0.84, PI, 0.24, 0.15, 0.12, 0.28, PLS(PL), R);

  // Cantilevered oriel bay window on east wing front
  orielBay(B, 1.52, y0 + h1 + 0.04, 0.22, 0, 0.36, 0.26, 0.16, B.lod ? TMB(PL, 0.14) : PLS(PL), R, true);

  // External covered timber side staircase descending west wing front!
  B.at(-1.28, y0, 0.36, 0, () => {
    // Upper chamber landing anchored to main/west hall upper wall
    B.box(0.28, h1 - 0.03, -0.02, 0.36, 0.042, 0.36, { ...PLK(DARKW), bottom: 1 });
    for (const sx of [-1, 1]) B.box(0.28 + sx * 0.15, 0, 0.12, 0.045, h1 + 0.28, 0.045, PLK(DARKW));
    B.poly([[0.06, h1 + 0.25, 0.19], [0.50, h1 + 0.25, 0.19], [0.50, h1 + 0.42, -0.18], [0.06, h1 + 0.42, -0.18]], R);
    // Stair flight running left (-x) down to terrace floor
    const nSteps = B.lod ? 5 : 8;
    for (let i = 0; i < nSteps; i++) {
      const f = i / (nSteps - 1), sx = 0.12 - f * 0.62, sy = (h1 - 0.02) * (1 - f);
      B.box(sx, 0, 0.02, 0.105, Math.max(0.035, sy), 0.24, { ...PLK(OAK), skip: "b" });
    }
    B.mid(() => {
      // Sloped plank handrail & balusters
      B.bar([0.12, h1 + 0.18, 0.14], [-0.50, 0.20, 0.14], 0.030, PLK(DARKW));
      B.box(-0.50, 0, 0.14, 0.048, 0.22, 0.048, PLK(DARKW));
      B.fine(() => {
        for (let i = 0; i < 6; i++) {
          const f = i / 5, sx = 0.12 - f * 0.62, sy = (h1 - 0.02) * (1 - f);
          B.box(sx, sy, 0.14, 0.018, 0.19, 0.018, PLK(WOOD));
        }
      });
    });
  });

  // Central Clock-and-Bell Cupola rising from main ridge (REAL-TIME clock dials!)
  B.at(0, top + 0.42, -0.34, 0, () => {
    const cw = 0.48, cBase = 0.34;
    B.box(0, -0.14, 0, cw, cBase + 0.14, cw, { ...PLK("#694c32"), skip: "tb" });
    B.box(0, cBase, 0, cw + 0.06, 0.036, cw + 0.06, { ...PLK(DARKW), bottom: 1 });
    // Real-time clock dials on front & rear!
    civicClock(B, 0, cBase * 0.56, cw / 2 + 0.004, 0, 0.135, false, ASH_TRIM);
    civicClock(B, 0, cBase * 0.56, -cw / 2 - 0.004, PI, 0.135, false, ASH_TRIM);
    // Open 4-post timber belfry stage w/ balustrade & hanging bronze bell
    const by = cBase + 0.036, bh = 0.34, bw = 0.38;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(sx * (bw / 2 - 0.025), by, sz * (bw / 2 - 0.025), 0.045, bh, 0.045, PLK(DARKW));
      B.fine(() => B.bar([sx * (bw / 2 - 0.025), by + bh - 0.08, sz * (bw / 2 - 0.025)], [0, by + bh, sz * (bw / 2 - 0.025)], 0.018, PLK(OAK)));
    }
    B.mid(() => {
      for (const s of [0, HP, PI, -HP]) B.at(0, by, 0, s, () => B.box(0, 0.06, bw / 2 - 0.025, bw - 0.04, 0.024, 0.024, PLK(OAK)));
    });
    B.box(0, by + bh, 0, bw + 0.06, 0.038, bw + 0.06, { ...PLK(DARKW), bottom: 1 });
    hangingBell(B, 0, by + bh, 0, 0.072, 0.125, bw, BRONZE);
    B.hip(0, by + bh + 0.036, 0, bw + 0.04, 0.34, bw + 0.04, { ...R, ridge0: 0, e: 0.065 });
    weathervane(B, 0, by + bh + 0.37, 0, 0.24, GOLD, "#e8d2a2");
  });

  // Twin smoking stone chimneys
  chimneyStack(B, -1.52, top + 0.24, -0.82, 0.38, 0.15, A, 1.0, 1);
  chimneyStack(B, 1.52, top + 0.24, -0.82, 0.38, 0.15, A, 0.9, 1);

  // Heraldic civic banners (gold lion/shield crimson & royal blue)
  wallBanner(B, -1.52, top + 0.12, 0.22, 0, 0.15, 0.42, ROYAL, GOLD, 0.18, true);
  wallBanner(B, 1.52, top + 0.12, 0.22, 0, 0.15, 0.42, CRIMSON, GOLD, 0.18, true);
  bannerFlat(B, -0.86, y0 + h1 + 0.30, 0.44, 0, 0.13, 0.36, CRIMSON, GOLD, true);
  bannerFlat(B, 0.0, y0 + h1 + 0.30, 0.44, 0, 0.13, 0.36, ROYAL, GOLD, true);
  bannerFlat(B, 0.86, y0 + h1 + 0.30, 0.44, 0, 0.13, 0.36, CRIMSON, GOLD, true);

  // Warm corner wall lanterns & yard barrels/crates/cart/hitching rails
  wallLamp(B, -1.86, y0 + 0.28, 0.24, { r: 2.5, k: 0.78 });
  wallLamp(B, 1.86, y0 + 0.28, 0.24, { r: 2.5, k: 0.78 });
  lampPost(B, -1.96, 0.028, 0.76, 0.40, false);
  lampPost(B, 1.96, 0.028, 0.76, 0.40, false);
  handcart(B, -1.78, y0, 0.44, 0.50);
  crate(B, 1.84, y0, 0.34, 0.16, 0.13, 0.15, 0.2);
  crate(B, 1.66, y0, 0.36, 0.14, 0.11, 0.14, -0.15);
  barrel(B, 1.92, y0, 0.18, 0.052, 0.14);
  hitchingRail(B, -1.12, 0.028, 1.66, 0.42, 0);
  hitchingRail(B, 1.12, 0.028, 1.66, 0.42, 0);
  // Subtle roof edge cresting
  B.fine(() => ridgeCresting(B, 0, top + 0.56, -0.34, 1.88, 0, 0.036, MTL(IRON)));
}

/* ========================================================================
   LEVEL 3: Ashlar Civic Hall & Belfry Tower (~8,600 tris target)
   ======================================================================== */
function townhallLv3(B) {
  B.room({ x: 0, z: -0.52, w: 2.86, d: 1.12, n: 3, base: 0.08, st: ST, doors: [[0, 0, 0.24]] });
  B.room({ x: -1.56, z: -0.40, w: 0.84, d: 1.26, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: 1.56, z: -0.40, w: 0.84, d: 1.26, n: 3, base: 0.08, st: ST, doors: [] });

  const A = ASH(ASH_WARM), A2 = ASH(ASH_MID), T = ASH(ASH_TRIM), R = TIL(TERRACOTTA), SL = SLT(SLATE_BLUE);
  plazaBase(B, "#62713e", "#aea28c", 4.86, 3.86, 4.74, 3.74);

  // Broad raised stone podium under hall & wings (z <= 0.60, keeps WORK spots flat at y = 0.028!)
  const y0 = 0.10, H = 2 * ST + 0.24, top = y0 + H; // 1.02
  B.box(0, -0.02, -0.36, 4.44, y0 + 0.02, 1.92, { ...A2, skip: "b" });
  B.box(0, y0 - 0.015, -0.36, 4.48, 0.026, 1.96, { ...FLG("#b6aa92"), skip: "b" });
  // Broad 4-step ceremonial flight across loggia front (z = 0.60 -> 0.78, safe from W1/W2/W3!)
  for (let i = 0; i < 4; i++) B.box(0, 0.02, 0.60 + i * 0.045, 2.38 + i * 0.06, y0 - i * 0.022, 0.052, { ...T, skip: "b" });

  // Main 2-storey+attic warm ashlar civic hall + symmetrical crow-stepped flanking wings
  B.box(0, -0.35, -0.52, 2.94, y0 + H + 0.35, 1.18, { ...A, skip: "b" });
  for (const sx of [-1, 1]) {
    const wx = sx * 1.56;
    B.box(wx, -0.35, -0.40, 0.90, y0 + H + 0.35, 1.32, { ...A, skip: "b" });
    B.mid(() => {
      for (const cy of [y0 + ST, top - 0.028]) B.box(wx, cy, -0.40, 0.95, 0.032, 1.36, { ...T, bottom: 1 });
    });
    if (B.lod === 0) {
      quoins(B, wx, -0.40, 0.90, 1.32, y0, H, ASH_TRIM, 9);
      for (const bz of [-0.82, -0.02]) B.at(wx + sx * 0.45, y0, bz, sx > 0 ? HP : -HP, () => buttress(B, 0.095, 0.14, H * 0.62, A2, [1, 0.65], [0.55, 1]));
    }
    // Arched ground windows & rear/side windows
    B.windows(wx, -0.40, 0.90, 1.32, "s", y0 + 0.11, 2, 0.095, 0.16, { kind: 1, frame: ASH_TRIM });
    B.windows(wx, -0.40, 0.90, 1.32, sx > 0 ? "e" : "w", y0 + 0.11, 3, 0.095, 0.16, { kind: 1, frame: ASH_TRIM });
    B.windows(wx, -0.40, 0.90, 1.32, sx > 0 ? "e" : "w", y0 + ST + 0.11, 3, 0.10, 0.18, { kind: 0, frame: ASH_TRIM });
    B.windows(wx, -0.40, 0.90, 1.32, "n", y0 + ST + 0.11, 2, 0.10, 0.18, { kind: 0, frame: ASH_TRIM });
    // Cantilevered stone oriel bay window on upper front gable!
    orielBay(B, wx, y0 + ST + 0.02, 0.26, 0, 0.42, 0.30, 0.16, A, R, false, ASH_TRIM);
    // Steep terracotta wing roof + authentic CROW-STEPPED gables front & back!
    B.at(wx, top, -0.40, HP, () => B.gable(0, 0, 0, 1.32, 0.50, 0.90, { ...R, gable: A, e: 0.055 }));
    crowGable(B, wx, top - 0.01, 0.26, 0.92, 0.54, 0.08, A, T, 5, 0);
    crowGable(B, wx, top - 0.01, -1.06, 0.92, 0.54, 0.08, A, T, 5, PI);
    // Wing chimney stacks
    chimneyStack(B, wx, top + 0.24, -0.78, 0.44, 0.145, A, sx < 0 ? 1.0 : 0.85, 1);
    // Wall banners flanking crow-stepped wing
    wallBanner(B, wx + sx * 0.46, y0 + ST + 0.34, 0.10, sx > 0 ? HP : -HP, 0.13, 0.38, CRIMSON, GOLD, 0.16, true);
    wallBanner(B, wx - sx * 0.32, y0 + ST + 0.34, 0.28, 0, 0.12, 0.36, CRIMSON, GOLD, 0.15, true);
  }

  // String courses along main hall
  B.mid(() => {
    for (const cy of [y0 + ST + 0.04, top - 0.028]) B.box(0, cy, -0.52, 2.98, 0.034, 1.22, { ...T, bottom: 1 });
  });

  // 5-Bay Pointed-Arch Gothic Ground Loggia + Stone Balustraded Balcony!
  B.at(0, y0, 0.38, 0, () => {
    civicArcade(B, 2.38, ST + 0.04, 0.36, 5, T, false, [0, 1, 3, 4], 1, FLG("#b2a690"));
    balustrade(B, 0, ST + 0.084, -0.02, 2.38, 0, 0.135, T, 1, true, true);
    // Central carved shield plaque over middle arch
    B.mid(() => B.box(0, ST + 0.11, 0.025, 0.12, 0.11, 0.024, MTL(GOLD)));
    // Grand recessed double oak hall door
    B.at(0, 0, -0.30, 0, () => B.door(0.24, 0.31, { c: "#4a301e", frame: ASH_TRIM }));
  });
  // Stone window hood moldings, civic courtyard benches & carved wing gargoyles (LOD 0 richness!)
  B.fine(() => {
    for (const wx of [-1.22, -0.74, -0.26, 0.26, 0.74, 1.22]) {
      B.box(wx, y0 + ST + 0.36, 0.09, 0.17, 0.026, 0.045, { ...T, bottom: 1 });
      B.box(wx, y0 + ST + 0.14, 0.09, 0.16, 0.022, 0.042, { ...T, bottom: 1 });
    }
    for (const sx of [-1, 1]) {
      // Corner carved stone eaves brackets/gargoyles on wings
      B.box(sx * 2.02, top - 0.08, 0.24, 0.085, 0.055, 0.14, T);
      B.box(sx * 2.02, top - 0.08, -1.04, 0.085, 0.055, 0.14, T);
      // Courtyard oak benches flanking grand steps (clear of WORK spots!)
      bench(B, sx * 1.48, 0.028, 0.72, 0.36, 0, OAK);
      // Carved stone cornice corbel blocks along main hall
      for (let i = 0; i < 6; i++) B.box(sx * (0.28 + i * 0.22), top - 0.055, 0.08, 0.036, 0.036, 0.045, T);
    }
    // Wrought-iron ridge cresting spikes along wing ridges
    for (const sx of [-1, 1]) ridgeCresting(B, sx * 1.56, top + 0.50, -0.40, 0.92, HP, 0.046, MTL(IRON));
  });
  // Upper-storey mullioned civic windows across main facade & rear
  B.windows(0, -0.52, 2.94, 1.18, "sn", y0 + ST + 0.16, 6, 0.115, 0.19, { kind: 0, frame: ASH_TRIM, gap: 0.42, gapSide: "s" });
  B.windows(0, -0.52, 2.94, 1.18, "n", y0 + 0.11, 6, 0.105, 0.17, { kind: 1, frame: ASH_TRIM });
  bannerFlat(B, -0.66, y0 + ST + 0.38, 0.08, 0, 0.12, 0.34, CRIMSON, GOLD, true);
  bannerFlat(B, 0.66, y0 + ST + 0.38, 0.08, 0, 0.12, 0.34, CRIMSON, GOLD, true);

  // Wing crow-stepped urn/orb detail & facade colonnettes at LOD 0
  B.fine(() => {
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const u = -0.38 + i * 0.255;
        B.box(sx * 1.56 + u, y0 + ST + 0.05, 0.27, 0.042, 0.055, 0.036, T);
      }
      // Low carved stone bollard posts flanking plaza edge
      for (const bz of [1.22, 1.56]) B.box(sx * 2.18, 0.01, bz, 0.075, 0.19, 0.075, { ...T, skip: "b" });
    }
    // Arched stone pier capitals across rear loggia facade
    for (let i = 0; i <= 5; i++) B.box(-1.19 + i * (2.38 / 5), y0 + ST + 0.05, -1.12, 0.075, 0.28, 0.045, T);
  });
  // Main steep terracotta roof + dormers + wrought-iron ridge cresting + chimneys
  B.gable(0, top, -0.52, 2.94, 0.56, 1.18, { ...R, gable: A, e: 0.06 });
  dormer(B, -0.78, top + 0.16, 0.02, 0, 0.22, 0.15, 0.13, 0.26, A, R, 1, T);
  dormer(B, 0.78, top + 0.16, 0.02, 0, 0.22, 0.15, 0.13, 0.26, A, R, 1, T);
  dormer(B, -0.78, top + 0.16, -1.06, PI, 0.22, 0.15, 0.13, 0.26, A, R, 1, T);
  dormer(B, 0.78, top + 0.16, -1.06, PI, 0.22, 0.15, 0.13, 0.26, A, R, 1, T);
  chimneyStack(B, -0.82, top + 0.28, -0.94, 0.44, 0.14, A, 0, 1);
  chimneyStack(B, 0.82, top + 0.28, -0.94, 0.44, 0.14, A, 0, 1);
  B.fine(() => {
    ridgeCresting(B, -0.86, top + 0.56, -0.52, 1.04, 0, 0.048, MTL(IRON));
    ridgeCresting(B, 0.86, top + 0.56, -0.52, 1.04, 0, 0.048, MTL(IRON));
  });

  // TALL SQUARE CENTRAL BELFRY & CLOCK TOWER rising between the wings!
  B.at(0, 0, -0.44, 0, () => {
    const tw = 0.68, tClk = 1.88, tBel = 2.24;
    B.box(0, -0.35, 0, tw + 0.06, tClk + 0.35, tw + 0.06, { ...A, skip: "b" });
    B.mid(() => {
      for (const cy of [y0 + ST + 0.04, top - 0.02, 1.24, 1.48, tClk - 0.02]) B.box(0, cy, 0, tw + 0.06, 0.036, tw + 0.06, { ...T, bottom: 1 });
      if (B.lod === 0) quoins(B, 0, 0, tw + 0.04, tw + 0.04, top, tClk - top, ASH_TRIM, 8);
    });
    // Arched twin gallery door & twin lancet windows beneath clock face
    B.at(0, y0 + ST + 0.08, tw / 2 + 0.032, 0, () => B.door(0.24, 0.30, { c: "#4a301e", frame: ASH_TRIM }));
    for (const s of [-1, 1]) B.at(s * 0.12, 1.02, tw / 2 + 0.032, 0, () => B.window(0.085, 0.15, { kind: 1, frame: ASH_TRIM }));
    // REAL-TIME CLOCK DIALS on all 4 faces, elevated cleanly above 1.58 roof ridge!
    civicClock(B, 0, 1.68, tw / 2 + 0.034, 0, 0.145, false, ASH_TRIM);
    civicClock(B, 0, 1.68, -tw / 2 - 0.034, PI, 0.145, false, ASH_TRIM);
    civicClock(B, tw / 2 + 0.034, 1.68, 0, HP, 0.145, false, ASH_TRIM);
    civicClock(B, -tw / 2 - 0.034, 1.68, 0, -HP, 0.145, false, ASH_TRIM);
    // Cornice collar & open 4-corner-pier Gothic belfry stage with hanging bronze bell
    B.box(0, tClk, 0, tw + 0.14, 0.055, tw + 0.14, { ...T, bottom: 1 });
    const bh = tBel - (tClk + 0.05);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(sx * (tw / 2 - 0.06), tClk + 0.05, sz * (tw / 2 - 0.06), 0.14, bh, 0.14, { ...T, skip: "tb" });
    }
    B.mid(() => {
      for (const s of [0, HP, PI, -HP]) B.at(0, tClk + 0.05, 0, s, () => {
        B.box(0, 0, tw / 2 - 0.03, tw - 0.12, 0.055, 0.055, T);
        B.poly([[-0.20, bh - 0.02, tw / 2 - 0.02], [0.20, bh - 0.02, tw / 2 - 0.02], [0, bh + 0.14, tw / 2 - 0.02]], T);
      });
    });
    B.box(0, tBel, 0, tw + 0.08, 0.045, tw + 0.08, { ...T, bottom: 1 });
    hangingBell(B, 0, tBel, 0, 0.115, 0.185, tw - 0.10, BRONZE);
    // 4 Corner mini-spires / pinnacles + streaming crimson pennants
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      townPinnacle(B, sx * (tw / 2 - 0.02), tBel + 0.04, sz * (tw / 2 - 0.02), 0.115, 0.42, T, false, SL);
    }
    // Steep slate pyramidal belfry spire + iron crest + gilded weathervane
    prism(B, 4, [[tw * 0.42, tBel + 0.04], [tw * 0.14, tBel + 0.48], [0, tBel + 0.72]], SL);
    B.fine(() => {
      B.ring(0, tBel + 0.56, 0, 0.10, 0.010, 8, MTL(IRON));
    });
    weathervane(B, 0, tBel + 0.70, 0, 0.24, GOLD, CRIMSON);
    poleBanner(B, 0.28, tBel + 0.30, 0.18, 0.22, 0.32, 0.11, CRIMSON, 0.25, GOLD);
    poleBanner(B, -0.28, tBel + 0.30, 0.18, 0.22, 0.32, 0.11, CRIMSON, PI - 0.25, GOLD);
  });

  // Civic street lamps, barrels & hitching rails strictly clear of WORK.townhall
  lampPost(B, -1.92, 0.028, 0.88, 0.44, false);
  lampPost(B, 1.92, 0.028, 0.88, 0.44, false);
  hitchingRail(B, -1.12, 0.028, 1.66, 0.46, 0);
  hitchingRail(B, 1.12, 0.028, 1.66, 0.46, 0);
  barrel(B, -1.36, y0, 0.42, 0.052, 0.14);
  barrel(B, -1.48, y0, 0.46, 0.048, 0.13);
  barrel(B, 1.36, y0, 0.42, 0.052, 0.14);
  barrel(B, 1.48, y0, 0.46, 0.048, 0.13);
  wallLamp(B, -0.24, y0 + ST + 0.30, 0.12, { r: 2.8, k: 0.80 });
  wallLamp(B, 0.24, y0 + ST + 0.30, 0.12, { r: 2.8, k: 0.80 });
}

/* ========================================================================
   LEVEL 4: High Gothic Council Palace (~11,000 tris target)
   ======================================================================== */
function townhallLv4(B) {
  B.room({ x: 0, z: -0.56, w: 3.16, d: 1.18, n: 3, base: 0.08, st: ST, doors: [[0, 0, 0.26]] });
  B.room({ x: -1.66, z: -0.46, w: 0.84, d: 1.28, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: 1.66, z: -0.46, w: 0.84, d: 1.28, n: 3, base: 0.08, st: ST, doors: [] });

  const A = ASH("#dccca9"), A2 = ASH("#c2b390"), T = ASH("#ede2c8"), SL = SLT(SLATE_BLUE), G = MTL(GOLD);
  plazaBase(B, "#5e703c", "#b6aa92", 4.86, 3.86, 4.74, 3.74);

  // Open Gothic balustraded outer plaza wall (keeps ALL 5 WORK spots clear on y = 0.028!)
  const pH = 0.19;
  balustrade(B, -1.44, 0.028, 1.80, 1.64, 0, pH, T, 1, true, true);
  balustrade(B, 1.44, 0.028, 1.80, 1.64, 0, pH, T, 1, true, true);
  balustrade(B, -2.26, 0.028, 0.10, 3.40, HP, pH, T, 1, false, false);
  balustrade(B, 2.26, 0.028, 0.10, 3.40, HP, pH, T, 1, false, false);
  balustrade(B, 0, 0.028, -1.60, 4.52, 0, pH, T, 0, false, false);
  // Wide central gateway piers with heraldic finials & warm lamps
  for (const sx of [-1, 1]) {
    B.box(sx * 0.62, -0.01, 1.80, 0.16, pH + 0.12, 0.16, { ...T, skip: "b" });
    B.box(sx * 0.62, pH + 0.11, 1.80, 0.19, 0.032, 0.19, T);
    lampPost(B, sx * 0.62, pH + 0.14, 1.80, 0.24, true);
  }

  // Main 3-storey High Gothic ashlar palace body
  const y0 = 0.08, H = 3 * ST, top = y0 + H; // 1.10
  B.box(0, -0.35, -0.56, 3.22, y0 + H + 0.35, 1.24, { ...A, skip: "b" });
  B.mid(() => {
    for (const cy of [y0 + ST, y0 + ST * 2.15, top - 0.025]) B.box(0, cy, -0.56, 3.26, 0.032, 1.28, { ...T, bottom: 1 });
  });

  // 7-Bay Gothic pointed-arch ground arcade + open-tracery parapet lined w/ pinnacles
  B.at(0, y0, 0.32, 0, () => {
    civicArcade(B, 3.16, ST, 0.30, 7, T, false, [0, 1, 5, 6], 1, FLG("#b8ac94"));
    balustrade(B, 0, ST + 0.04, -0.02, 3.16, 0, 0.13, T, 0, false, true);
    // Slender Gothic pinnacles rising above each arcade pier
    if (B.lod < 2) for (let i = 0; i <= 7; i++) {
      const px = -1.58 + i * (3.16 / 7);
      if (i === 3 || i === 4) continue; // clear of central porch
      townPinnacle(B, px, ST + 0.16, -0.02, 0.056, 0.26, T, true);
    }
  });

  // Piano-nobile tall paired Gothic lancet tracery windows framed by stepped buttresses
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue; // central porch occupies bay 0
    const wx = i * 0.44;
    B.at(wx, y0 + ST + 0.12, 0.062, 0, () => traceryWindow(B, 0.20, 0.42, ASH_TRIM));
    B.at(wx, y0 + ST + 0.12, -1.182, PI, () => traceryWindow(B, 0.20, 0.42, ASH_TRIM));
  }
  if (B.lod === 0) {
    for (const bx of [-1.34, -0.66, 0.66, 1.34]) {
      B.at(bx, y0 + ST + 0.04, 0.06, 0, () => buttress(B, 0.075, 0.095, H - ST - 0.08, T, [1, 0.68], [0.55, 1]));
      townPinnacle(B, bx, top - 0.02, 0.08, 0.062, 0.30, T, true);
    }
  }

  // Symmetrical flanking Gothic wings
  for (const sx of [-1, 1]) {
    const wx = sx * 1.66, wz = -0.46;
    B.box(wx, -0.35, wz, 0.90, y0 + H + 0.35, 1.34, { ...A, skip: "b" });
    B.mid(() => {
      for (const cy of [y0 + ST, top - 0.025]) B.box(wx, cy, wz, 0.94, 0.032, 1.38, { ...T, bottom: 1 });
    });
    B.at(wx, y0 + ST + 0.12, wz + 0.672, 0, () => traceryWindow(B, 0.22, 0.40, ASH_TRIM));
    B.windows(wx, wz, 0.90, 1.34, "s", y0 + 0.10, 2, 0.095, 0.16, { kind: 1, frame: ASH_TRIM });
    B.windows(wx, wz, 0.90, 1.34, sx > 0 ? "e" : "w", y0 + ST + 0.12, 3, 0.10, 0.22, { kind: 1, frame: ASH_TRIM });
    B.at(wx, top, wz, HP, () => B.gable(0, 0, 0, 1.34, 0.50, 0.90, { ...SL, gable: A, e: 0.055 }));
    finial(B, wx, top + 0.49, wz + 0.64, 0.14, GOLD, true);
    // Flanking Gothic crimson-gold civic banners
    wallBanner(B, wx + sx * 0.46, y0 + ST * 2.1, wz + 0.18, sx > 0 ? HP : -HP, 0.13, 0.40, CRIMSON, GOLD, 0.17, true);
  }

  // Steep Blue-Slate Main Roof, 6 carved Gothic stone dormer gables & gilded cresting
  B.hip(0, top, -0.56, 3.20, 0.56, 1.24, { ...SL, ridge0: 0.68, e: 0.06 });
  for (const dx of [-1.18, -0.74, 0.74, 1.18]) {
    dormer(B, dx, top + 0.10, 0.02, 0, 0.22, 0.18, 0.16, 0.28, T, SL, 1, T);
    dormer(B, dx, top + 0.10, -1.14, PI, 0.22, 0.18, 0.16, 0.28, T, SL, 1, T);
  }
  ridgeCresting(B, -0.78, top + 0.56, -0.56, 1.02, 0, 0.055, G);
  ridgeCresting(B, 0.78, top + 0.56, -0.56, 1.02, 0, 0.055, G);

  // DOUBLE-FLIGHT GRAND STONE STAIRCASE converging on gabled Gothic entrance porch!
  const ly = 0.38;
  B.box(0, y0 - 0.02, 0.32, 0.66, ly - y0 + 0.02, 0.46, { ...T, skip: "b" });
  B.box(0, ly - 0.02, 0.32, 0.70, 0.036, 0.50, { ...T, bottom: 1 });
  // Dark pointed-arch grotto portal beneath perron landing
  B.at(0, y0, 0.552, 0, () => {
    B.door(0.22, 0.25, { c: "#1d1815", frame: ASH_TRIM });
    if (B.lod < 2) rim(B, doorway(0.26, 0.28, 3), 0.026, 0.028, 0, T);
  });
  // Gabled Gothic Entrance Porch atop landing (z = 0.04..0.44)
  B.at(0, ly, 0.24, 0, () => {
    for (const sx of [-1, 1]) B.box(sx * 0.26, 0, 0.14, 0.095, 0.42, 0.095, T);
    B.box(0, 0.38, -0.02, 0.66, 0.06, 0.44, { ...T, bottom: 1 });
    B.at(0, 0.44, -0.02, HP, () => B.gable(0, 0, 0, 0.46, 0.26, 0.66, { ...SL, gable: T, e: 0.04 }));
    B.mid(() => {
      rim(B, doorway(0.38, 0.35, 3), 0.036, 0.036, 0.18, T);
      finial(B, 0, 0.70, 0.20, 0.14, GOLD, true);
    });
    B.at(0, 0.0, -0.18, 0, () => B.door(0.24, 0.31, { c: "#48301e", frame: ASH_TRIM }));
    B.box(0, 0.30, 0.12, 0.012, 0.10, 0.012, MTL(IRON));
    wallLamp(B, 0, 0.26, 0.12, { r: 2.8, k: 0.85, stand: 1, s: 1.1 });
  });
  // Twin flights descending outward left (-x) & right (+x) at z = 0.42..0.68 (clear of W1/W2!)
  for (const sx of [-1, 1]) {
    if (B.lod === 2) {
      B.box(sx * 0.66, y0 - 0.02, 0.54, 0.64, (ly - y0) * 0.65 + 0.02, 0.24, { ...T, skip: "b" });
    } else {
      const nSt = B.lod ? 5 : 8;
      for (let i = 0; i < nSt; i++) {
        const f = i / (nSt - 1), fx = sx * (0.36 + f * 0.62), fy = (ly - y0) * (1 - f) + 0.03;
        B.box(fx, y0 - 0.02, 0.54, 0.105, fy + 0.02, 0.24, { ...T, skip: "b" });
      }
    }
    B.mid(() => {
      B.bar([sx * 0.34, ly + 0.13, 0.66], [sx * 1.00, y0 + 0.14, 0.66], 0.036, T);
      B.box(sx * 1.02, y0 - 0.02, 0.62, 0.11, 0.19, 0.11, T);
      finial(B, sx * 1.02, y0 + 0.17, 0.62, 0.085, GOLD);
    });
    B.fine(() => {
      // Gothic cheek shields & stepped stair balusters
      B.box(sx * 0.66, y0 + 0.06, 0.665, 0.11, 0.11, 0.018, MTL(GOLD));
      for (let i = 0; i < 6; i++) {
        const f = i / 5, fx = sx * (0.40 + f * 0.52), fy = y0 + (ly - y0) * (1 - f);
        B.box(fx, fy, 0.655, 0.022, 0.14, 0.022, { ...T, skip: "tb" });
      }
      // Subtle heraldic shield crest beside porch landing
      civicStatue(B, sx * 1.02, y0 + 0.17, 0.62, 0, T, GOLD);
    });
    wallLamp(B, sx * 0.38, y0 + 0.28, 0.56, { r: 2.6, k: 0.78 });
  }

  // Slender Octagonal Corner Bartizan Turrets (front & rear wing corners)
  for (const sx of [-1, 1]) {
    for (const tz of [0.22, -1.12]) {
      const tx = sx * 2.12, r = 0.18, th = top + 0.22, n = B.lod === 2 ? 4 : 8;
      B.at(tx, 0, tz, 0, () => {
        prism(B, n, B.lod === 2 ? [[r, 0.44], [r, th]] : [[0.06, 0.22], [0.13, 0.34], [r, 0.44], [r, th - 0.08], [r + 0.036, th - 0.03], [r + 0.036, th]], T);
        B.mid(() => {
          for (const wy of [0.62, 0.96]) for (const ang of [-0.6, 0.0, 0.6]) {
            const a = sx > 0 ? ang : -ang;
            B.at(sin(a) * (r - 0.004), wy, cos(a) * (r - 0.004), a, () => B.window(0.048, 0.14, { kind: 1, frame: ASH_TRIM, sill: 0 }));
          }
        });
        prism(B, n, [[r + 0.065, th], [0, th + 0.52]], SL);
        finial(B, 0, th + 0.50, 0, 0.14, GOLD, true);
      });
    }
  }

  // LOFTY CENTRAL GOTHIC SPIRE-CROWNED LANTERN BELFRY w/ ornate gilded rose clock!
  B.at(0, 0, -0.44, 0, () => {
    const tw = 0.64, tClk = 1.72, tLan = 2.18;
    B.box(0, -0.35, 0, tw + 0.06, tClk + 0.35, tw + 0.06, { ...A, skip: "b" });
    B.mid(() => {
      for (const cy of [1.14, 1.32, tClk - 0.02]) B.box(0, cy, 0, tw + 0.06, 0.036, tw + 0.06, { ...T, bottom: 1 });
      for (const s of [-1, 1]) B.at(s * 0.12, 1.14, tw / 2 + 0.032, 0, () => B.window(0.085, 0.16, { kind: 1, frame: ASH_TRIM }));
    });
    // ORNATE GILDED ROSE-STYLE CLOCK DIALS (+z and -z, real-time B.clocks!)
    civicClock(B, 0, 1.52, tw / 2 + 0.034, 0, 0.155, true, ASH_TRIM);
    civicClock(B, 0, 1.52, -tw / 2 - 0.034, PI, 0.155, true, ASH_TRIM);
    B.box(0, tClk, 0, tw + 0.12, 0.050, tw + 0.12, { ...T, bottom: 1 });
    // 4 Openwork Corner Gothic Pinnacles
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      townPinnacle(B, sx * (tw / 2 - 0.02), tClk + 0.05, sz * (tw / 2 - 0.02), 0.105, 0.56, T, true);
    }
    // Octagonal Open Lantern Belfry housing gleaming bronze bell
    const bn = B.lod === 2 ? 4 : 8, br = 0.22;
    if (B.lod === 2) {
      prism(B, 4, [[br, tClk + 0.04], [br, tLan]], T);
    } else {
      for (let i = 0; i < bn; i++) {
        const a = (i + 0.5) * TAU / bn;
        B.box(sin(a) * br, tClk + 0.04, cos(a) * br, 0.055, tLan - tClk - 0.02, 0.055, T);
      }
    }
    B.box(0, tLan, 0, 0.48, 0.042, 0.48, { ...T, bottom: 1 });
    hangingBell(B, 0, tLan, 0, 0.10, 0.17, 0.42, BRONZE);
    // Soaring Crocketed Stone-and-Slate Gothic Spire
    prism(B, bn, [[0.23, tLan + 0.04], [0, tLan + 0.80]], SL);
    B.fine(() => {
      for (let k = 1; k <= 5; k++) {
        const f = k / 6, qr = 0.23 * (1 - f) * 1.10, qy = tLan + 0.04 + 0.76 * f;
        for (let i = 0; i < 4; i++) {
          const a = i * HP + PI / 4;
          B.box(sin(a) * qr, qy, cos(a) * qr, 0.020, 0.024, 0.020, G);
        }
      }
    });
    finial(B, 0, tLan + 0.78, 0, 0.22, GOLD, true);
  });

  // Flanking East Bell-Pavilion Turret matching LV4's romantic Gothic asymmetry!
  B.at(1.70, top - 0.04, -0.58, 0, () => {
    const pw = 0.42, ph = 0.48;
    if (B.lod === 2) {
      B.box(0, -0.10, 0, pw, ph + 0.10, pw, { ...A, skip: "b" });
    } else {
      B.box(0, -0.10, 0, pw, 0.26, pw, { ...A, skip: "b" });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        B.box(sx * (pw / 2 - 0.04), 0.14, sz * (pw / 2 - 0.04), 0.082, ph - 0.14, 0.082, T);
      }
    }
    B.box(0, ph, 0, pw + 0.08, 0.036, pw + 0.08, { ...T, bottom: 1 });
    hangingBell(B, 0, ph, 0, 0.072, 0.125, pw - 0.08, BRONZE);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      townPinnacle(B, sx * (pw / 2 - 0.02), ph + 0.035, sz * (pw / 2 - 0.02), 0.068, 0.26, T, true);
    }
    prism(B, 4, [[pw * 0.46, ph + 0.03], [0, ph + 0.44]], SL);
    finial(B, 0, ph + 0.42, 0, 0.14, GOLD, true);
  });

  // Subtle yard lantern posts flanking terrace
  lampPost(B, -1.96, 0.028, 0.88, 0.46, true);
  lampPost(B, 1.96, 0.028, 0.88, 0.46, true);
}

/* ========================================================================
   LEVEL 5: Palatial Grand Hôtel de Ville (~13,200 tris target, <= 13,800 max!)
   ======================================================================== */
function townhallLv5(B) {
  B.room({ x: 0, z: -0.82, w: 2.72, d: 1.12, n: 3, base: 0.08, st: ST, doors: [[0, 0, 0.28]] });
  B.room({ x: -1.62, z: -0.68, w: 1.24, d: 0.92, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: 1.62, z: -0.68, w: 1.24, d: 0.92, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: -1.76, z: 0.12, w: 0.72, d: 0.84, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: 1.76, z: 0.12, w: 0.72, d: 0.84, n: 3, base: 0.08, st: ST, doors: [] });

  const MB = MRB(MARB_MAIN), M2 = MRB(MARB_MID), MP = MRB(MARB_TRIM), R = SLT(SLATE_DARK), G = MTL(GOLD);
  plazaBase(B, "#5e723d", "#c6bca6", 4.86, 3.86, 4.74, 3.74);

  // Outer balustraded grand marble forecourt wall (keeps ALL 5 WORK spots flat & open at y = 0.028!)
  const pH = 0.18;
  balustrade(B, -1.42, 0.028, 1.82, 1.76, 0, pH, MP, 1, true, true);
  balustrade(B, 1.42, 0.028, 1.82, 1.76, 0, pH, MP, 1, true, true);
  balustrade(B, -2.30, 0.028, 0.10, 3.44, HP, pH, MP, 1, false, false);
  balustrade(B, 2.30, 0.028, 0.10, 3.44, HP, pH, MP, 1, false, false);
  balustrade(B, 0, 0.028, -1.62, 4.60, 0, pH, MP, 0, false, false);
  for (const sx of [-1, 1]) {
    B.box(sx * 0.54, -0.01, 1.82, 0.16, pH + 0.14, 0.16, { ...MP, skip: "b" });
    B.box(sx * 0.54, pH + 0.13, 1.82, 0.19, 0.032, 0.19, MP);
    lampPost(B, sx * 0.54, pH + 0.16, 1.82, 0.24, true);
    bannerFlat(B, sx * 0.54, pH + 0.10, 1.90, 0, 0.11, 0.26, CRIMSON, GOLD, true);
  }

  const y0 = 0.14, H = 3 * ST, top = y0 + H; // 1.16
  // Elevated Corps-de-Logis podium behind crescent forecourt
  B.box(0, -0.02, -0.78, 4.30, y0 + 0.02, 1.32, { ...M2, skip: "b" });
  B.box(0, -0.02, 0.12, 0.86, y0 + 0.02, 0.62, { ...M2, skip: "b" });
  // Main Central Corps-de-Logis
  B.box(0, -0.35, -0.82, 2.74, y0 + H + 0.35, 1.14, { ...MB, skip: "b" });
  B.mid(() => {
    for (const cy of [y0 + ST, y0 + ST * 2, top - 0.024]) B.box(0, cy, -0.82, 2.78, 0.034, 1.18, { ...MP, bottom: 1 });
  });
  B.windows(0, -0.82, 2.74, 1.14, "n", y0 + ST + 0.10, 6, 0.11, 0.19, { kind: 1, frame: MARB_TRIM, glass: "#6a88a0" });
  B.windows(0, -0.82, 2.74, 1.14, "n", y0 + ST * 2 + 0.10, 6, 0.10, 0.17, { kind: 0, frame: MARB_TRIM, glass: "#6a88a0" });

  // Grand Central Pedimented Classical Portico & Ceremonial Steps
  B.at(0, y0, -0.02, 0, () => {
    B.box(0, -0.02, -0.06, 0.96, 0.06, 0.56, { ...MP, skip: "b" });
    for (const cx of [-0.38, -0.18, 0.18, 0.38]) column(B, cx, 0.02, 0.14, ST * 1.95, 0.042, MP);
    B.box(0, ST * 1.96, -0.04, 1.02, 0.12, 0.52, { ...MP, bottom: 1 });
    // Portico dentil frieze molding (LOD 0 richness!)
    B.fine(() => {
      for (let i = -4; i <= 4; i++) B.box(i * 0.105, ST * 1.93, 0.225, 0.042, 0.032, 0.026, G);
    });
    // Sculpted triangular classical pediment
    B.poly([[-0.53, ST * 2.08, 0.22], [0.53, ST * 2.08, 0.22], [0, ST * 2.08 + 0.34, 0.22]], MP);
    B.poly([[-0.38, ST * 2.11, 0.228], [0.38, ST * 2.11, 0.228], [0, ST * 2.11 + 0.24, 0.228]], { ...M2, ao: 0.88 });
    B.at(0, ST * 2.08, -0.04, HP, () => B.gable(0, 0, 0, 0.52, 0.34, 1.02, { ...R, gable: null, e: 0.04 }));
    finial(B, 0, ST * 2.08 + 0.34, 0.22, 0.16, GOLD, false);
    // Grand recessed glowing state entrance portal + flanking warm lanterns + twin gilded statues!
    B.at(0, 0.02, -0.24, 0, () => B.door(0.28, 0.42, { c: "#4a301e", frame: GOLD }));
    wallLamp(B, -0.28, 0.32, -0.18, { r: 3.0, k: 0.85 });
    wallLamp(B, 0.28, 0.32, -0.18, { r: 3.0, k: 0.85 });
    civicStatue(B, -0.46, 0.02, 0.30, 0, MP, GOLD);
    civicStatue(B, 0.46, 0.02, 0.30, 0, MP, GOLD);
  });
  // Ceremonial steps descending safely to z = 0.72 (clear of W2 = [-0.5, 1.05]!)
  if (B.lod === 2) {
    B.box(0, 0.02, 0.52, 0.80, y0 - 0.02, 0.22, { ...MP, skip: "b" });
  } else {
    for (let i = 0; i < 4; i++) B.box(0, 0.02, 0.44 + i * 0.056, 0.74 + i * 0.05, y0 - i * 0.028, 0.064, { ...MP, skip: "b" });
  }

  // Sweeping Symmetrical Curved 2-Tier Colonnaded Side Arcades!
  for (const sx of [-1, 1]) {
    const segs = [
      [sx * 0.76, -0.26, sx * 0.16, 0.62],
      [sx * 1.24, -0.06, sx * 0.62, 0.54],
      [sx * 1.60, 0.20, sx * 1.02, 0.38]
    ];
    for (const [cx, cz, yaw, len] of segs) {
      B.at(cx, y0, cz, yaw, () => {
        if (B.lod === 2) {
          B.box(0, -0.01, -0.11, len, ST * 2 + 0.10, 0.22, { ...MP, skip: "b" });
        } else {
          civicArcade(B, len, ST, 0.22, 2, MP, true, [], 0, FLG("#c4baa6"));
          B.at(0, ST + 0.044, 0, 0, () => civicArcade(B, len, ST, 0.22, 2, MP, true, [], 0, FLG("#c4baa6")));
          balustrade(B, 0, ST * 2 + 0.088, -0.01, len, 0, 0.11, MP, 0, false, true);
          B.fine(() => finial(B, 0, ST * 2 + 0.19, -0.01, 0.075, GOLD, false));
        }
      });
    }
  }

  // Rear Flanking Ranges + Advancing Corner Domed Pavilions!
  for (const sx of [-1, 1]) {
    // Rear flanking range
    const rx = sx * 1.62, rz = -0.68, rw = 1.30, rd = 0.96;
    B.box(rx, -0.35, rz, rw, y0 + H + 0.35, rd, { ...MB, skip: "b" });
    B.hip(rx, top, rz, rw + 0.02, 0.42, rd + 0.02, { ...R, ridge0: 0.48, e: 0.045 });
    ridgeCresting(B, rx, top + 0.42, rz, 0.64, 0, 0.045, G);
    B.mid(() => {
      for (const cy of [y0 + ST, y0 + ST * 2, top - 0.02]) B.box(rx, cy, rz, rw + 0.04, 0.030, rd + 0.04, { ...MP, bottom: 1 });
    });
    B.windows(rx, rz, rw, rd, sx > 0 ? "e" : "w", y0 + ST + 0.10, 2, 0.10, 0.18, { kind: 1, frame: MARB_TRIM });
    B.windows(rx, rz, rw, rd, "n", y0 + ST + 0.10, 3, 0.10, 0.18, { kind: 1, frame: MARB_TRIM });
    dormer(B, rx - 0.24, top + 0.08, rz + 0.48, 0, 0.18, 0.14, 0.10, 0.20, MP, R, 1, MP);
    dormer(B, rx + 0.24, top + 0.08, rz + 0.48, 0, 0.18, 0.14, 0.10, 0.20, MP, R, 1, MP);

    // Rear small corner domed pavilion
    const rpx = sx * 1.98, rpz = -0.84;
    B.at(rpx, top, rpz, 0, () => {
      const n = B.lod === 2 ? 5 : 8;
      B.box(0, -0.10, 0, 0.56, 0.20, 0.56, { ...MP, skip: "b" });
      B.dome(0, 0.10, 0, 0.27, 0.30, n, R);
      if (B.lod < 2) {
        prism(B, n, [[0.095, 0.37], [0.095, 0.50]], MP);
        B.dome(0, 0.50, 0, 0.105, 0.11, Math.max(6, n - 2), G);
        finial(B, 0, 0.60, 0, 0.13, GOLD, true);
      }
    });

    // ADVANCING FRONT CORNER DOMED PAVILION (signature L5 Hôtel de Ville silhouette!)
    const px = sx * 1.76, pz = 0.12, pw = 0.80, pd = 0.92;
    B.box(px, -0.35, pz, pw, y0 + H + 0.35, pd, { ...MB, skip: "b" });
    B.box(px, -0.02, pz, pw + 0.06, y0 + 0.02, pd + 0.06, { ...M2, skip: "b" });
    B.mid(() => {
      for (const cy of [y0 + ST, y0 + ST * 2, top - 0.024]) B.box(px, cy, pz, pw + 0.06, 0.034, pd + 0.06, { ...MP, bottom: 1 });
      B.poly([[px - 0.42, top + 0.01, pz + pd / 2 + 0.02], [px + 0.42, top + 0.01, pz + pd / 2 + 0.02], [px, top + 0.24, pz + pd / 2 + 0.02]], MP);
      B.at(px, y0 + ST + 0.08, pz + pd / 2 + 0.008, 0, () => traceryWindow(B, 0.26, 0.38, GOLD, "#e8b44e"));
      B.at(px + sx * (pw / 2 + 0.008), y0 + ST + 0.08, pz, sx > 0 ? HP : -HP, () => traceryWindow(B, 0.26, 0.38, GOLD, "#e8b44e"));
      B.at(px, y0, pz + pd / 2 + 0.008, 0, () => B.door(0.24, 0.30, { c: "#3a2416", frame: MARB_TRIM }));
      wallBanner(B, px + sx * 0.43, top - 0.14, pz + 0.28, sx > 0 ? HP : -HP, 0.15, 0.48, CRIMSON, GOLD, 0.18, true);
      bannerFlat(B, px - sx * 0.24, top - 0.10, pz + pd / 2 + 0.01, 0, 0.12, 0.38, CRIMSON, GOLD, true);
    });
    // Classical ribbed slate dome + octagonal marble lantern + gilded cupola + cross!
    B.at(px, top, pz, 0, () => {
      const n = B.lod === 2 ? 5 : B.lod ? 8 : 10;
      B.box(0, -0.02, 0, pw + 0.04, 0.08, pw + 0.04, { ...MP, skip: "b" });
      B.dome(0, 0.06, 0, 0.36, 0.40, n, R);
      if (B.lod < 2) {
        B.fine(() => {
          for (let i = 0; i < 6; i++) {
            const a = i * TAU / 6;
            B.bar([sin(a) * 0.36, 0.06, cos(a) * 0.36], [sin(a) * 0.22, 0.34, cos(a) * 0.22], 0.014, G);
            B.bar([sin(a) * 0.22, 0.34, cos(a) * 0.22], [sin(a) * 0.11, 0.44, cos(a) * 0.11], 0.012, G);
          }
          // Paired pavilion cornice pilasters
          for (const cs of [-1, 1]) B.box(cs * 0.34, -H, pd / 2 + 0.01, 0.065, H, 0.032, MP);
        });
        prism(B, n > 6 ? 8 : 6, [[0.115, 0.42], [0.115, 0.56]], MP);
        B.dome(0, 0.56, 0, 0.125, 0.13, Math.max(6, n - 2), G);
        finial(B, 0, 0.68, 0, 0.15, GOLD, true);
      }
    });
    // Pavilion ground entrance lantern
    wallLamp(B, px, y0 + 0.32, pz + pd / 2 + 0.06, { r: 2.8, k: 0.80 });
  }

  // Central Corps-de-Logis Mansard Slate Roof + Dormers + Gilded Cresting
  B.hip(0, top, -0.82, 2.74, 0.44, 1.14, { ...R, ridge0: 0.58, e: 0.05 });
  ridgeCresting(B, 0, top + 0.44, -0.82, 1.62, 0, 0.048, G);
  for (const dx of [-0.96, -0.62, 0.62, 0.96]) {
    dormer(B, dx, top + 0.09, -0.26, 0, 0.18, 0.14, 0.11, 0.20, MP, R, 1, MP);
  }

  // SOARING MULTI-TIERED CENTRAL CLOCK TOWER, OPEN BELL PAVILION & GILDED CUPOLA!
  B.at(0, 0, -0.58, 0, () => {
    const tw = 0.74, yClk = 1.94, yBel = 2.42, yCup = 3.08;
    // Stage 1: Clock Drum Stage
    B.box(0, -0.35, 0, tw + 0.04, yClk + 0.35, tw + 0.04, { ...MP, skip: "b" });
    B.mid(() => {
      for (const cy of [1.18, 1.46, yClk - 0.02]) B.box(0, cy, 0, tw + 0.10, 0.040, tw + 0.10, { ...MP, bottom: 1 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(sx * (tw / 2 + 0.01), 1.18, sz * (tw / 2 + 0.01), 0.10, yClk - 1.18, 0.10, MP);
    });
    // Real-time ORNATE GILDED CLOCK DIALS on all 4 sides cleanly above 1.60 mansard ridge!
    civicClock(B, 0, 1.70, tw / 2 + 0.024, 0, 0.165, true, MARB_TRIM);
    civicClock(B, 0, 1.70, -tw / 2 - 0.024, PI, 0.165, true, MARB_TRIM);
    civicClock(B, tw / 2 + 0.024, 1.70, 0, HP, 0.165, true, MARB_TRIM);
    civicClock(B, -tw / 2 - 0.024, 1.70, 0, -HP, 0.165, true, MARB_TRIM);
    // 4 Corner Obelisk Pinnacles crowning Clock Stage
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      townPinnacle(B, sx * (tw / 2 - 0.02), yClk + 0.02, sz * (tw / 2 - 0.02), 0.10, 0.42, MP, true, G);
    }

    // Stage 2: Open Arched Bell Pavilion showcasing huge gleaming bronze bell!
    const bw = 0.52, bh = yBel - yClk;
    if (B.lod === 2) {
      B.box(0, yClk, 0, bw, bh, bw, { ...MP, skip: "b" });
    } else {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        B.box(sx * (bw / 2 - 0.05), yClk, sz * (bw / 2 - 0.05), 0.115, bh, 0.115, MP);
      }
    }
    B.box(0, yBel, 0, bw + 0.10, 0.048, bw + 0.10, { ...MP, bottom: 1 });
    B.mid(() => {
      for (const s of [0, HP, PI, -HP]) B.at(0, yBel - 0.16, 0, s, () => {
        B.box(0, 0.10, bw / 2 - 0.03, bw - 0.12, 0.06, 0.07, MP);
        B.poly([[-0.18, 0.16, bw / 2 - 0.01], [0.18, 0.16, bw / 2 - 0.01], [0, 0.28, bw / 2 - 0.01]], G);
      });
    });
    hangingBell(B, 0, yBel, 0, 0.128, 0.22, bw - 0.10, BRONZE);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      townPinnacle(B, sx * (bw / 2 - 0.01), yBel + 0.04, sz * (bw / 2 - 0.01), 0.072, 0.30, MP, true, G);
    }

    // Stage 3: Octagonal Drum & Gilded Classical Cupola Dome + Cross Finial!
    const n = B.lod === 2 ? 5 : B.lod ? 8 : 10;
    prism(B, B.lod === 2 ? 4 : 8, [[0.20, yBel + 0.03], [0.20, yBel + 0.22]], MP);
    B.dome(0, yBel + 0.22, 0, 0.22, 0.24, n, G);
    B.fine(() => {
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        B.bar([sin(a) * 0.22, yBel + 0.22, cos(a) * 0.22], [sin(a) * 0.12, yBel + 0.41, cos(a) * 0.12], 0.012, MTL("#b88a28"));
      }
    });
    if (B.lod < 2) {
      prism(B, 8, [[0.075, yBel + 0.44], [0.075, yCup - 0.10]], MP);
      B.dome(0, yCup - 0.10, 0, 0.088, 0.11, 6, G);
      finial(B, 0, yCup, 0, 0.26, GOLD, true);
    }
    // Streaming royal crimson pennants flanking central spire
    poleBanner(B, 0.26, yBel + 0.08, 0.16, 0.22, 0.30, 0.10, CRIMSON, 0.28, GOLD);
    poleBanner(B, -0.26, yBel + 0.08, 0.16, 0.22, 0.30, 0.10, CRIMSON, PI - 0.28, GOLD);
  });

  // Twin gilded ceremonial flagpole standards flanking outer forecourt entrance!
  B.fine(() => {
    for (const sx of [-1, 1]) {
      poleBanner(B, sx * 0.92, 0.028, 1.82, 0.62, 0.28, 0.18, CRIMSON, sx > 0 ? 0.25 : PI - 0.25, GOLD);
      B.box(sx * 0.92, 0.01, 1.82, 0.095, 0.10, 0.095, { ...MP, skip: "b" });
    }
  });

  // Forecourt Monuments: Twin Tiered Marble Fountains nestled inside crescent arms + Twin Obelisks!
  fountainTiered(B, -1.16, 0.028, 0.56, 0.22, 2, MP, true);
  fountainTiered(B, 1.16, 0.028, 0.56, 0.22, 2, MP, true);
  obelisk(B, -0.48, 0.028, 1.48, 0.72, MP, true);
  obelisk(B, 0.48, 0.028, 1.48, 0.72, MP, true);

  // Broad warm ceremonial lighting
  B.light(0, 0.55, 0.65, 4.0, 0.90, 0);
}

export const TOWNHALL = {
  townhall(B, l = 1) {
    const lv = Math.max(1, Math.min(5, l | 0));
    if (lv === 1) return townhallLv1(B);
    if (lv === 2) return townhallLv2(B);
    if (lv === 3) return townhallLv3(B);
    if (lv === 4) return townhallLv4(B);
    return townhallLv5(B);
  }
};

export const townhall = TOWNHALL.townhall;
BIG.townhall = TOWNHALL.townhall;

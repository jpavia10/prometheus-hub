/* The Manor family (CF-ARCH-03, 3x3 footprint, front facing +z, Grades 1..5).
   Five distinct historical estates matching the concept sheets:
   1. L-plan rubble-stone & jettied half-timbered country hall house, massive stepped front chimney, cart shelter & kitchen garden
   2. Fortified L-plan courtyard hall, dressed ashlar ground, half-timbered upper w/ oriels, terracotta roofs, bartizan turret, crenellated courtyard wall, twin iron gates & stone well
   3. Turreted Gothic warm ashlar manor, tall octagonal inner-angle stair turret w/ blue-slate spire, projecting crenellated porch, oriel window, heraldic banners, circular fountain & raised rose-pergola garden terrace
   4. Symmetrical French-Gothic dressed ashlar château, 5-bay pointed-arch loggia & balcony, twin round machicolated corner towers, steep slate roof w/ dormers & gilded cresting, parterre courtyard & triple fountains
   5. Palatial pale limestone/marble château, two-tier arcaded corps-de-logis, twin tall Gothic clock/bell spire towers w/ gilded finials, advancing 3-storey pavilions, curved double-flight perron staircase, tiered fountain & gilded iron gates */
import { MAT as M, tone, mix } from "./build.js";
import { BIG } from "./big.js";
import { lamp as wallLamp } from "./lamps.js";
import { beam, framed, gabled, quoins, TIM, TIM2 } from "./gaming.js";
import { prism, doorway, rim, buttress, pinnacle } from "./wonderkit.js";

const PI = Math.PI, HP = PI / 2, TAU = PI * 2, ST = 0.34;
const sin = Math.sin, cos = Math.cos;

/* ---------- Palette & material helpers (always explicit m!) ---------- */
const GOLD = "#e0b54a", IRON = "#3c3936", DARKW = "#4c3522", OAK = "#6b4b30", WOOD = "#86603e";
const CRIMSON = "#9a2a26", ROYAL = "#284c7c", PLAS_WARM = "#e2d3b0", PLAS_PALE = "#e8dcc2";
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
const TMB = (c, bays = 0.19) => ({ m: M.TIMBER, c, bays, storey: ST });
const h1 = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- Reusable zero-bare-surface architectural primitives ---------- */
const groundBase = (B, turfC, flagC = "#a89d8a", w = 2.88, d = 2.88) => {
  B.box(0, -0.35, 0, w, 0.375, d, { m: M.SOIL, c: turfC, skip: "b", ao: 0.94 });
  B.mid(() => B.box(0, -0.02, 0, w + 0.02, 0.042, d + 0.02, { m: M.RUBBLE, c: "#8a8070", skip: "tb", ao: 0.85 }));
  if (flagC) B.poly([[-w * 0.16, 0.027, d * 0.5], [w * 0.16, 0.027, d * 0.5], [w * 0.16, 0.027, 0.0], [-w * 0.16, 0.027, 0.0]], { m: M.FLAG, c: flagC, uv: [[0, 0], [0.9, 0], [0.9, 1.4], [0, 1.4]], ao: 0.98 });
};

/* Faceted low-poly shrub/hedge/rose cluster (no B.blob south-pole slivers) */
const shrub = (B, x, y, z, r, h, c = "#446e34", n = 6) => {
  if (B.lod === 2) return;
  const sides = B.lod ? 5 : n;
  prism(B, sides, [[r * 0.82, y], [r, y + h * 0.42], [r * 0.68, y + h * 0.85], [0, y + h]], { m: M.LEAF, c, ao: 0.95 });
};

const shrubAt = (B, x, y, z, r, h, c = "#446e34", n = 6) => B.at(x, y, z, (x * 7 + z * 11) % 3, () => shrub(B, 0, 0, 0, r, h, c, n));

/* Slender Italian cypress or clipped topiary cone with explicit pot option */
const cypress = (B, x, y, z, r, h, c = "#345b2b", potted = false) => {
  if (B.lod === 2) return;
  B.at(x, y, z, 0, () => {
    let base = 0;
    if (potted) {
      B.lathe(0, 0, [[r * 0.72, 0], [r * 0.92, 0.085], [r * 0.98, 0.095], [r * 0.78, 0.095]], B.lod ? 5 : 8, { m: M.PLASTER, c: "#a86242", ao: [0.75, 0.95, 1, 0.7] });
      base = 0.09;
    }
    const n = B.lod ? 5 : 6;
    prism(B, n, [[r * 0.55, base], [r * 0.95, base + h * 0.22], [r * 0.62, base + h * 0.68], [0, base + h]], { m: M.LEAF, c, ao: 0.92 });
  });
};

/* Crisp finial without B.blob */
const finial = (B, x, y, z, h, c = GOLD) => {
  if (B.lod === 2) return;
  B.box(x, y, z, 0.016, h, 0.016, { ...MTL(c), skip: "b" });
  B.fine(() => B.lathe(x, z, [[0.008, y + h * 0.76], [0.024, y + h * 0.88], [0.008, y + h * 1.02], [0.018, y + h * 1.12], [0, y + h * 1.24]], 6, MTL(c)));
};

/* Weathervane rod + arrow kept compact for strict envelope */
const weathervane = (B, x, y, z, h = 0.16, c = GOLD) => {
  if (B.lod === 2) return;
  B.box(x, y, z, 0.014, h, 0.014, { ...MTL(c), skip: "b" });
  B.mid(() => {
    B.lathe(x, z, [[0.006, y + h * 0.35], [0.022, y + h * 0.45], [0.006, y + h * 0.55]], 6, MTL(c));
    B.box(x, y + h * 0.84, z, 0.11, 0.012, 0.010, MTL(c));
    B.poly([[x + 0.048, y + h * 0.82, z + 0.004], [x + 0.082, y + h * 0.846, z + 0.004], [x + 0.048, y + h * 0.872, z + 0.004]], MTL(c));
    B.poly([[x + 0.048, y + h * 0.872, z - 0.004], [x + 0.082, y + h * 0.846, z - 0.004], [x + 0.048, y + h * 0.82, z - 0.004]], MTL(c));
    B.box(x, y + h * 0.68, z, 0.06, 0.008, 0.008, MTL(c));
    B.box(x, y + h * 0.68, z, 0.008, 0.008, 0.06, MTL(c));
  });
};

/* Heraldic wall-hung banner facing +z in local coords */
const banner = (B, x, y, z, yaw, w, h, c = CRIMSON, em = GOLD, swallow = false) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const z0 = 0.018;
    const pts = swallow
      ? [[-w / 2, -h, z0], [0, -h * 0.78, z0], [w / 2, -h, z0], [w / 2, 0, z0], [-w / 2, 0, z0]]
      : [[-w / 2, -h, z0], [w / 2, -h, z0], [w / 2, 0, z0], [-w / 2, 0, z0]];
    B.poly(pts, { m: M.CLOTH, c, uv: pts.map((p) => [p[0] / w + 0.5, -p[1] / h]), ao: 1, cloth: pts.map((p) => p[1] < -0.02 ? 0.16 : 0) });
    B.mid(() => {
      B.box(0, -0.006, z0, w + 0.032, 0.014, 0.014, PLK(DARKW));
      B.box(0, -h * 0.06, z0 + 0.003, w, 0.012, 0.004, CLT(em));
      // Central heraldic stripe / diamond emblem
      B.poly([[0, -h * 0.62, z0 + 0.004], [w * 0.24, -h * 0.42, z0 + 0.004], [0, -h * 0.22, z0 + 0.004], [-w * 0.24, -h * 0.42, z0 + 0.004]], CLT(em));
    });
  });
};

/* Swallowtail pole banner aimed safely along yaw */
const poleFlag = (B, x, y, z, h, w, t, c, yaw = 0, em = GOLD) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    B.box(0, 0, 0, 0.014, h, 0.014, { ...MTL(IRON), skip: "b" });
    const n = B.lod ? 2 : 4, y1 = h - 0.012;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, e0 = a * t * 0.14, e1 = b * t * 0.14;
      const pts = [[a * w, y1 - t + e0, 0], [b * w, y1 - t + e1, 0], [b * w, y1 - e1, 0], [a * w, y1 - e0, 0]];
      const q = { m: M.CLOTH, c: i === 0 ? c : c, uv: [[a, 0], [b, 0], [b, 1], [a, 1]], ao: 1, cloth: [a, b, b, a] };
      B.poly(pts, q);
      B.poly([pts[1], pts[0], pts[3], pts[2]], { ...q, cloth: [b, a, a, b], uv: [[b, 0], [a, 0], [a, 1], [b, 1]] });
    }
    B.fine(() => {
      B.poly([[w * 0.18, y1 - t * 0.56, 0.003], [w * 0.46, y1 - t * 0.56, 0.003], [w * 0.46, y1 - t * 0.42, 0.003], [w * 0.18, y1 - t * 0.42, 0.003]], CLT(em));
      B.poly([[w * 0.46, y1 - t * 0.56, -0.003], [w * 0.18, y1 - t * 0.56, -0.003], [w * 0.18, y1 - t * 0.42, -0.003], [w * 0.46, y1 - t * 0.42, -0.003]], CLT(em));
    });
  });
};

/* Chimney with stepped shoulder option, stone cap, terracotta pots & active smoke */
const chimneyTall = (B, x, y, z, h, w, mat, smokeK = 1, twin = 1) => {
  B.box(x, y, z, w, h, w, { ...mat, skip: "tb", ao: [1, 1, 0.86, 0.86] });
  B.mid(() => {
    const e = w * 0.18;
    B.box(x, y + h - 0.04, z, w + e, 0.025, w + e, { ...mat, c: tone(mat.c, 0.94), bottom: 1 });
    B.box(x, y + h - 0.015, z, w + e * 2.2, 0.024, w + e * 2.2, { ...ASH("#a99e8a"), bottom: 1 });
    const Y = y + h + 0.009, off = twin && !B.lod ? [-w * 0.24, w * 0.24] : [0], r = Math.min(0.028, w * 0.26);
    for (const q of off) {
      B.lathe(x + q, z, [[r * 1.15, Y], [r * 0.92, Y + 0.045], [r * 1.08, Y + 0.058], [r * 0.72, Y + 0.058]], 7, PLS("#a65f41"));
      B.disc(x + q, Y + 0.050, z, r * 0.70, 6, { m: M.CLOTH, c: "#16110e" });
    }
  });
  if (smokeK > 0) B.smoke(x, y + h + 0.08, z, smokeK);
};

/* Perpendicular-ridge gable dormer (keeps slope normals off main roof plane) */
const dormer = (B, x, y, z, yaw, w, h, rise, depth, W, R, arch = 0, stoneTrim = null) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const a = w / 2;
    // Cheeks + front wall
    B.box(0, 0, -depth / 2, w, h, depth, { ...W, skip: "tbn" });
    B.poly([[-a, h, 0], [a, h, 0], [0, h + rise, 0]], { ...W, ao: 0.95 });
    // Tiny gable roof ridge running along z (rotated PI/2 so B.gable slopes face +-x)
    B.at(0, h, -depth / 2, HP, () => B.gable(0, 0, 0, depth + 0.02, rise, w, { ...R, gable: null, e: 0.026 }));
    // Window
    B.at(0, 0.025, 0.002, 0, () => B.window(w * 0.56, h * 0.72, { kind: arch, frame: stoneTrim ? stoneTrim.c : "#4a3626", sill: 0 }));
    if (stoneTrim && B.lod === 0) {
      for (const s of [-1, 1]) B.bar([s * (a + 0.014), h - 0.01, 0.016], [0, h + rise + 0.01, 0.016], 0.016, stoneTrim);
      finial(B, 0, h + rise + 0.01, 0.016, 0.075, stoneTrim.c);
    }
  });
};

/* Cantilevered 3-sided oriel bay window */
const orielBay = (B, x, y, z, yaw, w, h, d, W, R, timber = false, stoneC = "#cfc2a8") => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const a = w / 2, c = a * 0.55;
    // Corbel stepped support (kept <= 0.07 thick so crafted treats as whole bit)
    const corb = timber ? PLK(DARKW) : ASH(tone(stoneC, 0.92));
    const steps = B.lod ? 1 : 3;
    for (let i = 0; i < steps; i++) {
      const k = 1 - i * 0.24;
      B.box(0, -0.026 * (i + 1), d * 0.44 * k, w * k, 0.027, d * 0.88 * k, { ...corb, bottom: 1, skip: "n" });
    }
    // Faceted 3-sided bay body
    const pts = [[-a, 0], [-c, d], [c, d], [a, 0]];
    for (let i = 0; i < 3; i++) {
      const p = pts[i], q = pts[i + 1];
      const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz) - HP;
      B.poly([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], { ...W, uv: [[0, 0], [L, 0], [L, h], [0, h]], ao: 0.96 });
      // Window on each bay face
      B.at((p[0] + q[0]) / 2, h * 0.42, (p[1] + q[1]) / 2, ang, () => B.window(L * 0.66, h * 0.46, { kind: 0, frame: timber ? DARKW : stoneC, sill: 0 }));
      if (B.lod === 0 && timber) {
        // X-brace oak skirt on apron panel
        B.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, ang, () => {
          beam(B, -L / 2, 0.012, L / 2, 0.012, 0.016, 0.008, TIM);
          beam(B, -L / 2, h * 0.36, L / 2, h * 0.36, 0.015, 0.008, TIM);
          beam(B, -L / 2, h - 0.010, L / 2, h - 0.010, 0.016, 0.008, TIM);
          beam(B, -L * 0.42, 0.018, L * 0.42, h * 0.34, 0.011, 0.007, TIM2);
          beam(B, L * 0.42, 0.018, -L * 0.42, h * 0.34, 0.011, 0.007, TIM2);
        });
      }
    }
    // Roof cap (flat or hipped cap, area tiny <= 0.015)
    const r = 0.068, e = 0.022;
    const roof = [[-a - e, h, 0], [-c - e * 0.6, h, d + e], [c + e * 0.6, h, d + e], [a + e, h, 0]];
    const top = [[-c * 0.55, h + r, 0.01], [c * 0.55, h + r, 0.01]];
    B.poly([roof[0], roof[1], top[0]], { ...R, ao: 0.95 });
    B.poly([roof[1], roof[2], top[1], top[0]], { ...R, ao: 1.0 });
    B.poly([roof[2], roof[3], top[1]], { ...R, ao: 0.95 });
  });
};

/* Clean balustrade segment along local x, bottom at y = 0 */
const balustrade = (B, x, y, z, len, yaw, h, mat, endPiers = 1, urns = false) => {
  if (B.lod === 2) {
    B.at(x, y, z, yaw, () => B.box(0, 0, 0, len, h, 0.055, { ...mat, skip: "b" }));
    return;
  }
  B.at(x, y, z, yaw, () => {
    B.box(0, 0, 0, len, 0.032, 0.056, { ...mat, skip: "b" });
    B.box(0, h - 0.024, 0, len + 0.012, 0.026, 0.066, { ...mat, c: tone(mat.c, 1.05), bottom: 1 });
    if (B.lod === 0) {
      const n = Math.max(2, Math.floor((len - 0.08) / 0.072));
      for (let i = 0; i < n; i++) {
        const u = -len / 2 + 0.055 + i * (len - 0.11) / Math.max(1, n - 1);
        B.lathe(u, 0, [[0.016, 0.030], [0.020, h * 0.45], [0.012, h - 0.022]], 6, mat);
      }
    } else {
      B.box(0, 0.032, 0, len - 0.02, h - 0.056, 0.028, { ...mat, c: tone(mat.c, 0.88), skip: "tb" });
    }
    if (endPiers) for (const s of [-1, 1]) {
      const u = s * (len / 2);
      B.box(u, 0, 0, 0.076, h + 0.04, 0.076, { ...mat, skip: "b" });
      B.box(u, h + 0.04, 0, 0.092, 0.018, 0.092, { ...mat, c: tone(mat.c, 1.06), bottom: 1 });
      if (urns && B.lod === 0) B.lathe(u, 0, [[0.018, h + 0.058], [0.032, h + 0.088], [0.026, h + 0.115], [0.014, h + 0.125]], 6, mat);
    }
  });
};

/* Wrought-iron gate with vertical bars & arched crest */
const ironGate = (B, x, y, z, w, h, yaw = 0, gold = false) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const I = MTL(IRON), G = MTL(GOLD);
    const n = B.lod ? 5 : 9;
    B.box(0, 0.04, 0, w, 0.014, 0.014, I);
    B.box(0, h * 0.56, 0, w, 0.014, 0.014, I);
    B.box(0, h * 0.90, 0, w, 0.016, 0.014, gold ? G : I);
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + 0.02 + i * (w - 0.04) / (n - 1);
      const arch = Math.sin((i / (n - 1)) * PI) * h * 0.24;
      B.box(u, 0, 0, 0.011, h + arch, 0.011, I);
      if (gold && B.lod === 0) B.box(u, h + arch, 0, 0.018, 0.030, 0.012, G);
    }
    if (B.lod === 0) {
      let prev = null;
      for (let i = 0; i <= 8; i++) {
        const a = PI * i / 8, p = [cos(a) * (w / 2), h + sin(a) * h * 0.26, 0];
        if (prev) B.bar(prev, p, 0.014, gold ? G : I);
        prev = p;
      }
    }
  });
};

/* Boxwood parterre knot bed with faceted corner cones / rose buds */
const gardenParterre = (B, x, y, z, w, d, flowerC = "#c85266", cross = true) => {
  if (B.lod === 2) {
    B.box(x, y, z, w, 0.068, d, { ...LEF("#466e34"), skip: "b" });
    return;
  }
  B.box(x, y, z, w, 0.032, d, { ...SOL("#55412f"), skip: "b" });
  const t = 0.042, h = 0.068, H = LEF("#426c32"), H2 = LEF("#4f7b3b");
  for (const s of [-1, 1]) {
    B.box(x, y + 0.03, z + s * (d / 2 - t / 2), w, h, t, { ...H, skip: "b" });
    B.box(x + s * (w / 2 - t / 2), y + 0.03, z, t, h, d - t * 2, { ...H, skip: "b" });
  }
  B.mid(() => {
    if (cross) {
      B.box(x, y + 0.03, z, w - t * 2, h * 0.85, t * 0.8, { ...H2, skip: "b" });
      B.box(x, y + 0.03, z, t * 0.8, h * 0.85, d - t * 2, { ...H2, skip: "b" });
    }
    B.fine(() => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const fx = x + sx * w * 0.24, fz = z + sz * d * 0.24;
        shrubAt(B, fx, y + 0.03, fz, 0.038, 0.062, "#54823e", 5);
        B.box(fx, y + 0.088, fz, 0.030, 0.022, 0.030, CLT(flowerC));
      }
      shrubAt(B, x, y + 0.03, z, 0.046, 0.095, "#3a602c", 6);
    });
  });
};

/* Tiered courtyard stone/marble fountain with M.WATER & cascading sheets */
const fountainTiered = (B, x, y, z, r, tiers, mat, gold = false) => {
  if (B.lod === 2) {
    B.cyl(x, y, z, r, 0.11, 6, { ...mat, top: WTR("#4a90a8") });
    return;
  }
  const n = B.lod ? 10 : 14;
  // Base apron & rimmed curb
  B.cyl(x, y, z, r * 1.12, 0.030, n, { ...mat, c: tone(mat.c, 0.94) });
  B.lathe(x, z, [[r, y + 0.03], [r * 1.03, y + 0.11], [r * 0.88, y + 0.12], [r * 0.82, y + 0.05]], n, mat);
  B.disc(x, y + 0.092, z, r * 0.88, n, WTR("#4a90a8"));
  if (tiers >= 1) {
    B.lathe(x, z, [[r * 0.22, y + 0.05], [r * 0.14, y + 0.18], [r * 0.48, y + 0.25], [r * 0.52, y + 0.29], [r * 0.44, y + 0.28], [r * 0.14, y + 0.23]], n, mat);
    B.disc(x, y + 0.278, z, r * 0.46, Math.max(6, n - 2), WTR("#5ba2ba"));
    B.mid(() => B.lathe(x, z, [[r * 0.45, y + 0.275], [r * 0.54, y + 0.17], [r * 0.58, y + 0.095]], Math.max(6, n - 2), { m: M.FALLS, c: "#8cc2d4", ao: 0.92 }));
  }
  if (tiers >= 2) {
    B.lathe(x, z, [[r * 0.11, y + 0.27], [r * 0.08, y + 0.40], [r * 0.26, y + 0.45], [r * 0.28, y + 0.48], [r * 0.22, y + 0.47], [r * 0.08, y + 0.42]], Math.max(6, n - 4), mat);
    B.disc(x, y + 0.472, z, r * 0.24, 8, WTR("#70b6cc"));
    B.mid(() => B.lathe(x, z, [[r * 0.24, y + 0.468], [r * 0.30, y + 0.36], [r * 0.33, y + 0.28]], 8, { m: M.FALLS, c: "#9cd0e0", ao: 0.94 }));
    B.fine(() => {
      const tip = gold ? MTL(GOLD) : mat;
      B.lathe(x, z, [[0.032, y + 0.47], [0.018, y + 0.56], [0, y + 0.62]], 6, tip);
      B.lathe(x, z, [[0.014, y + 0.58], [0.048, y + 0.50], [0.082, y + 0.47]], 6, { m: M.FALLS, c: "#bfe4f0", ao: 0.95 });
    });
  } else {
    B.fine(() => B.lathe(x, z, [[0.028, y + 0.27], [0.014, y + 0.36], [0, y + 0.41]], 6, gold ? MTL(GOLD) : mat));
  }
};

/* Wooden farm cart (lv1/lv2) or enclosed dark manor carriage (lv3) */
const cartProp = (B, x, y, z, yaw = 0, carriage = false) => {
  if (B.lod === 2) return;
  B.at(x, y, z, yaw, () => {
    const W = PLK(carriage ? "#433126" : WOOD), D = PLK(DARKW);
    for (const s of [-1, 1]) {
      const wr = carriage ? 0.088 : 0.082;
      B.at(s * 0.12, wr, carriage ? -0.09 : -0.02, HP, () => {
        B.ring(0, 0, 0, wr, 0.012, B.lod ? 8 : 12, { ...D, up: 1 });
        B.fine(() => {
          for (let i = 0; i < 4; i++) {
            const a = i * PI / 4;
            B.bar([sin(a) * wr, cos(a) * wr, 0], [-sin(a) * wr, -cos(a) * wr, 0], 0.010, D);
          }
        });
      });
      if (carriage) {
        B.at(s * 0.11, 0.068, 0.12, HP, () => B.ring(0, 0, 0, 0.068, 0.011, B.lod ? 8 : 10, { ...D, up: 1 }));
      }
      B.bar([s * 0.08, 0.10, 0.14], [s * 0.07, 0.05, 0.36], 0.016, D);
    }
    if (!carriage) {
      B.box(0, 0.09, 0, 0.21, 0.02, 0.30, { ...W, bottom: 1 });
      for (const s of [-1, 1]) B.box(s * 0.10, 0.11, 0, 0.016, 0.095, 0.30, W);
      B.box(0, 0.11, -0.14, 0.21, 0.095, 0.016, W);
      B.box(0, 0.11, 0.14, 0.21, 0.06, 0.016, W);
    } else {
      B.box(0, 0.09, 0.0, 0.22, 0.03, 0.30, D);
      B.box(0, 0.12, -0.06, 0.22, 0.20, 0.20, W);
      B.box(0, 0.32, -0.06, 0.25, 0.028, 0.23, SLT("#3d3a3c"));
      B.box(0, 0.12, 0.10, 0.19, 0.08, 0.10, D);
      B.fine(() => {
        for (const s of [-1, 1]) B.box(s * 0.112, 0.20, -0.06, 0.008, 0.08, 0.09, { m: M.GLASS, c: "#607c8e", win: 1 + (B.win++ % 250) });
      });
    }
  });
};

/* Pointed-arch Gothic stone arcade gallery along x, facing +z at z = 0 */
const pointedArcade = (B, len, h, d, bays, mat, backing = true, lanternBays = []) => {
  if (B.lod === 2) {
    B.box(0, 0, -d / 2, len, h + 0.04, d, { ...mat, skip: "b" });
    return;
  }
  const s = len / bays;
  const pierW = 0.082, col = tone(mat.c, 0.94);
  if (backing) {
    B.box(0, 0, -d + 0.03, len, h, 0.06, { ...mat, c: tone(mat.c, 0.62), skip: "tbn" });
    B.box(0, 0, -d / 2, len, 0.022, d, { ...FLG("#9c917e"), skip: "b" });
  }
  for (let i = 0; i <= bays; i++) {
    const px = -len / 2 + i * s;
    B.box(px, 0, -0.045, pierW, h, 0.09, { ...mat, skip: "b" });
    B.fine(() => B.box(px, 0, -0.045, pierW + 0.026, 0.04, 0.112, { ...mat, c: tone(mat.c, 1.06), skip: "b" }));
  }
  // Spandrel wall above pointed arch openings
  {
    for (let i = 0; i < bays; i++) {
      const cx = -len / 2 + (i + 0.5) * s, aw = s - pierW, spring = h * 0.52, apex = h * 0.88;
      const n = B.lod ? 3 : 5;
      for (const side of [-1, 1]) {
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n;
          const x0 = cx + side * aw / 2 * (1 - t0), y0 = spring + (apex - spring) * sin(t0 * HP);
          const x1 = cx + side * aw / 2 * (1 - t1), y1 = spring + (apex - spring) * sin(t1 * HP);
          const p = side > 0 ? [[x1, y1, 0], [x0, y0, 0], [x0, h, 0], [x1, h, 0]] : [[x0, y0, 0], [x1, y1, 0], [x1, h, 0], [x0, h, 0]];
          B.poly(p, { ...mat, uv: p.map((q) => [q[0], q[1]]), ao: 1 });
          // Soffit underside
          B.poly(side > 0 ? [[x1, y1, -0.09], [x0, y0, -0.09], [x0, y0, 0], [x1, y1, 0]] : [[x0, y0, -0.09], [x1, y1, -0.09], [x1, y1, 0], [x0, y0, 0]], { ...mat, c: col, ao: 0.65 });
        }
      }
      if (lanternBays.includes(i) && B.lod < 2) {
        wallLamp(B, cx, apex - 0.14, -0.08, { r: 2.2, k: 0.65, stand: 1, s: 1.1 });
      }
    }
  }
  B.box(0, h, -d / 2, len + 0.06, 0.042, d + 0.04, { ...mat, c: tone(mat.c, 1.05), bottom: 1 });
};

/* Timber-framed upper storey wing helper */
const timberUpper = (B, x, z, w, d, y0, h, plasterC, jetty = 0.038, sides = "snew", winSpec = {}) => {
  const W = w + jetty * 2, D = d + jetty * 2;
  if (B.lod < 2) {
    B.box(x, y0 - 0.022, z, W + 0.016, 0.036, D + 0.016, { ...PLK(DARKW), bottom: 1 });
    B.fine(() => {
      for (const s of sides) {
        const len = s === "s" || s === "n" ? W : D, n = Math.max(3, Math.round(len / 0.18));
        for (let i = 0; i < n; i++) {
          const u = -len / 2 + (i + 0.5) * len / n;
          B.on(x, z, W, D, s, u, y0 - 0.045, () => B.box(0, 0, -jetty * 0.45, 0.024, 0.028, jetty + 0.01, { ...PLK(TIM2), bottom: 1 }));
        }
      }
    });
  }
  B.box(x, y0, z, W, h, D, { ...(B.lod ? TMB(plasterC, 0.20) : PLS(plasterC)), skip: "tb", v0: y0 });
  if (B.lod === 0) {
    for (const s of sides) {
      const len = s === "s" || s === "n" ? W : D;
      const spec = winSpec[s] || {};
      B.on(x, z, W, D, s, 0, y0, () => framed(B, len, h, { n: spec.n || Math.max(2, Math.round(len / 0.28)), win: spec.win || [], ww: spec.ww || 0.095, wh: spec.wh || 0.14, wy: h * 0.36, cross: 1, brace: spec.brace || {} }));
    }
  } else if (B.lod === 1) {
    for (const s of sides) {
      const len = s === "s" || s === "n" ? W : D, spec = winSpec[s] || {};
      const n = spec.n || Math.max(2, Math.round(len / 0.28));
      for (const idx of spec.win || []) {
        const u = -len / 2 + (idx + 0.5) * len / n;
        B.on(x, z, W, D, s, u, y0 + h * 0.36, () => B.window(spec.ww || 0.095, spec.wh || 0.14, { sill: 0 }));
      }
    }
  }
  return { W, D };
};

/* ---------- LEVEL 1: Yeoman's Timber-Framed Country Hall ---------- */
function manorLv1(B) {
  B.room({ x: -0.10, z: -0.58, w: 1.96, d: 0.76, n: 2, base: 0.08, st: ST, doors: [[0, 0, 0.18]] });
  B.room({ x: 0.56, z: -0.14, w: 0.70, d: 1.20, n: 2, base: 0.08, st: ST, doors: [] });

  const R = SLT("#6e6354"), RB = RBL("#9e9484"), RB2 = RBL("#8f8575"), PL = PLAS_WARM;
  groundBase(B, "#6a7444", "#a99e86", 2.90, 2.90);
  // Cobble forecourt path toward cart shelter & door
  B.poly([[-1.08, 0.027, 1.38], [0.22, 0.027, 1.38], [0.22, 0.027, 0.0], [-1.08, 0.027, 0.0]], { ...FLG("#a79c86"), uv: [[0, 0], [1.3, 0], [1.3, 1.4], [0, 1.4]], ao: 0.96 });

  const y0 = 0.04, h1 = 0.35, h2 = 0.34, top = y0 + h1 + h2;
  // Plinths
  B.box(-0.10, -0.35, -0.58, 2.04, 0.43, 0.84, { ...RB2, skip: "b" });
  B.box(0.56, -0.35, -0.14, 0.76, 0.43, 1.26, { ...RB2, skip: "b" });
  B.box(-0.78, -0.35, -0.22, 0.74, 0.43, 0.76, { ...RB2, skip: "b" });

  // Ground rubble stone undercroft
  B.box(-0.10, y0, -0.58, 1.98, h1, 0.78, { ...RB, skip: "tb" });
  B.box(0.56, y0, -0.14, 0.70, h1, 1.20, { ...RB, skip: "tb" });
  B.box(-0.78, y0, -0.22, 0.68, h1, 0.70, { ...RB, skip: "tb" });

  // Heavy battered stone buttresses on west & front flanks
  if (B.lod < 2) {
    for (const [bx, bz, yaw] of [[-1.12, -0.38, -HP], [-1.12, -0.78, -HP], [-1.12, 0.02, -HP]]) {
      B.at(bx, y0, bz, yaw, () => buttress(B, 0.09, 0.14, h1, RB2, [1, 0.62], [0.55, 1]));
    }
  }

  // Jettied half-timbered upper storeys
  const mUp = timberUpper(B, -0.10, -0.58, 1.98, 0.78, y0 + h1, h2, PL, 0.036, "sn", {
    s: { n: 6, win: [1, 4], brace: { 0: 1, 5: -1 } },
    n: { n: 6, win: [1, 4], brace: { 0: -1, 5: 1 } }
  });
  const eUp = timberUpper(B, 0.56, -0.14, 0.70, 1.20, y0 + h1, h2, PL, 0.036, "sew", {
    s: { n: 2, win: [0, 1] },
    e: { n: 4, win: [1, 2], brace: { 0: 1, 3: -1 } },
    w: { n: 4, win: [1], brace: { 0: -1, 3: 1 } }
  });
  const wUp = timberUpper(B, -0.78, -0.22, 0.68, 0.70, y0 + h1, h2, PL, 0.036, "sw", {
    s: { n: 2, win: [0, 1] },
    w: { n: 2, win: [0], brace: { 1: -1 } }
  });

  // Roofs (weathered grey-brown shake/slate)
  const gM = B.lod ? TMB(PL, 0.18) : PLS(PL);
  B.gable(-0.10, top, -0.58, mUp.W, 0.44, mUp.D, { ...R, gable: gM, e: 0.06 });
  B.at(0.56, top, -0.14, HP, () => B.gable(0, 0, 0, eUp.D, 0.36, eUp.W, { ...R, gable: gM, e: 0.055 }));
  B.at(-0.78, top, -0.22, HP, () => B.gable(0, 0, 0, wUp.D, 0.35, wUp.W, { ...R, gable: gM, e: 0.055 }));
  // Gable timberwork & windows
  if (B.lod === 0) {
    B.on(0.56, -0.14, eUp.W, eUp.D, "s", 0, top, () => gabled(B, eUp.W, 0.36, { collar: 0.46 }));
    B.on(-0.78, -0.22, wUp.W, wUp.D, "s", 0, top, () => gabled(B, wUp.W, 0.35, { collar: 0.46 }));
  }

  // Dormers (perpendicular ridge)
  dormer(B, -0.24, top + 0.11, -0.21, 0, 0.22, 0.14, 0.11, 0.22, PLS(PL), R);
  dormer(B, 0.90, top + 0.11, 0.08, HP, 0.20, 0.13, 0.10, 0.20, PLS(PL), R);

  // Cantilevered half-timbered oriel window on +x front gable
  orielBay(B, 0.56, y0 + h1 + 0.04, 0.49, 0, 0.34, 0.25, 0.15, B.lod ? TMB(PL, 0.14) : PLS(PL), R, true);

  // Ground floor stone windows & entrance oak door beside massive chimney breast
  B.windows(-0.10, -0.58, 1.98, 0.78, "sn", y0 + 0.11, 4, 0.09, 0.13, { kind: 1, gap: 0.35, gapSide: "s" });
  B.windows(0.56, -0.14, 0.70, 1.20, "e", y0 + 0.11, 3, 0.085, 0.12, { kind: 0 });
  B.windows(-0.78, -0.22, 0.68, 0.70, "sw", y0 + 0.11, 2, 0.085, 0.12, { kind: 1 });
  B.on(-0.10, -0.58, 1.98, 0.78, "s", -0.06, y0, () => B.door(0.20, 0.27, { c: "#543720", frame: "#9e9484" }));
  B.box(-0.16, 0.02, -0.13, 0.25, 0.036, 0.12, { ...ASH("#a99e8a"), skip: "b" });

  // MASSIVE stepped external rubble chimney breast right beside front door
  B.box(0.16, -0.35, -0.02, 0.28, 0.80, 0.28, { ...RB, skip: "b" });
  B.box(0.16, 0.45, -0.04, 0.22, 0.34, 0.22, { ...RB, skip: "b" });
  B.mid(() => {
    B.poly([[0.02, 0.45, 0.12], [0.30, 0.45, 0.12], [0.27, 0.52, 0.07], [0.05, 0.52, 0.07]], ASH("#a89e8c"));
    B.poly([[0.02, 0.45, 0.12], [0.05, 0.52, 0.07], [0.05, 0.45, 0.07]], ASH("#9b9180"));
    B.poly([[0.30, 0.45, 0.12], [0.27, 0.45, 0.07], [0.27, 0.52, 0.07]], ASH("#9b9180"));
  });
  chimneyTall(B, 0.16, 0.79, -0.05, 0.58, 0.18, RB, 1.15, 0);
  // Warm entrance lantern beside door & chimney
  wallLamp(B, -0.02, 0.28, -0.15, { r: 2.3, k: 0.75, s: 1.25 });

  // Timber-posted covered cart shelter on -x, +z with wooden cart & hitching rail
  B.at(-0.62, 0.025, 0.56, 0, () => {
    const sw = 0.66, sd = 0.72, sh = 0.32;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(sx * (sw / 2 - 0.04), 0, sz * (sd / 2 - 0.04), 0.082, 0.055, 0.082, { ...ASH("#9c9282"), skip: "b" });
      B.box(sx * (sw / 2 - 0.04), 0.055, sz * (sd / 2 - 0.04), 0.046, sh - 0.055, 0.046, PLK(DARKW));
      B.mid(() => {
        B.bar([sx * (sw / 2 - 0.04), sh - 0.13, sz * (sd / 2 - 0.04)], [sx * (sw / 2 - 0.04) - sx * 0.11, sh - 0.015, sz * (sd / 2 - 0.04)], 0.022, PLK(OAK));
        B.bar([sx * (sw / 2 - 0.04), sh - 0.13, sz * (sd / 2 - 0.04)], [sx * (sw / 2 - 0.04), sh - 0.015, sz * (sd / 2 - 0.04) - sz * 0.11], 0.022, PLK(OAK));
      });
    }
    B.box(0, sh - 0.036, 0, sw, 0.038, sd, { ...PLK(OAK), skip: "b" }); // eaves beam frame
    B.at(0, sh, 0, HP, () => B.gable(0, 0, 0, sd + 0.02, 0.22, sw, { ...R, gable: B.lod === 0 ? null : PLS(PL), e: 0.055 }));
    if (B.lod === 0) {
      // Open king-post truss on +z gable
      const zf = sd / 2 - 0.02;
      B.bar([0, sh, zf], [0, sh + 0.20, zf], 0.028, PLK(DARKW));
      B.bar([0, sh + 0.04, zf], [-0.14, sh + 0.12, zf], 0.020, PLK(OAK));
      B.bar([0, sh + 0.04, zf], [0.14, sh + 0.12, zf], 0.020, PLK(OAK));
    }
    cartProp(B, 0.06, 0, 0.04, -0.35, false);
    // Small hitching rail out front
    B.mid(() => {
      for (const hx of [-0.18, 0.18]) B.box(hx, 0, sd / 2 + 0.14, 0.030, 0.18, 0.030, PLK(DARKW));
      B.bar([-0.22, 0.15, sd / 2 + 0.14], [0.22, 0.15, sd / 2 + 0.14], 0.022, PLK(WOOD));
    });
  });

  // Low drystone-walled kitchen garden on +x, +z with 4 raised beds, gate, barrel & firewood
  const gx0 = 0.20, gx1 = 1.32, gz0 = 0.44, gz1 = 1.28, wh = 0.18, wt = 0.075;
  const dryWall = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), q = Math.abs(bx - ax) > Math.abs(bz - az);
    B.box((ax + bx) / 2, -0.05, (az + bz) / 2, q ? L : wt, wh + 0.05, q ? wt : L, { ...RB2, skip: "b" });
    B.mid(() => B.box((ax + bx) / 2, wh, (az + bz) / 2, (q ? L : wt) + 0.022, 0.022, (q ? wt : L) + 0.022, ASH("#aca28e")));
  };
  dryWall(gx0, gz0, gx0, gz1);
  dryWall(gx1, gz0, gx1, gz1);
  dryWall(gx0, gz1, 0.36, gz1);
  dryWall(0.60, gz1, gx1, gz1);
  // Small wooden garden gate
  B.mid(() => {
    B.box(0.48, 0.025, gz1, 0.21, 0.16, 0.026, PLK("#785232"));
    B.box(0.35, 0.025, gz1, 0.04, 0.20, 0.04, PLK(DARKW));
    B.box(0.61, 0.025, gz1, 0.04, 0.20, 0.04, PLK(DARKW));
  });
  // 4 raised vegetable & herb beds
  const bedSpecs = [
    [0.48, 0.72, "#4f8636"], [0.98, 0.72, "#628c3a"],
    [0.48, 1.02, "#7e68a2"], [0.98, 1.02, "#599242"]
  ];
  for (const [bx, bz, fc] of bedSpecs) {
    B.box(bx, 0.025, bz, 0.36, 0.055, 0.22, { ...PLK(WOOD), skip: "b" });
    B.box(bx, 0.068, bz, 0.32, 0.018, 0.18, { ...SOL("#523d2a"), skip: "b" });
    B.mid(() => {
      for (let i = -1; i <= 1; i++) for (const j of [-0.045, 0.045]) {
        shrubAt(B, bx + i * 0.095, 0.082, bz + j, 0.036, 0.048, (i + 1) % 2 ? fc : "#4e8034", 5);
      }
    });
  }
  // Rain barrel & stacked firewood
  B.mid(() => {
    B.lathe(1.16, 0.50, [[0.048, 0.025], [0.058, 0.07], [0.058, 0.13], [0.046, 0.165]], 8, PLK(WOOD));
    B.disc(1.16, 0.155, 0.50, 0.046, 7, WTR("#4a7e94"));
    B.box(0.84, 0.025, 0.51, 0.26, 0.10, 0.10, { m: M.LOG, c: "#7d5c3b", skip: "b" });
  });
  B.fine(() => {
    shrubAt(B, -0.02, 0.025, 0.28, 0.07, 0.08, "#4c7236", 6);
    shrubAt(B, 1.38, 0.025, 1.34, 0.08, 0.09, "#507838", 6);
    shrubAt(B, -1.24, 0.025, 0.32, 0.09, 0.10, "#4a6f35", 6);
  });
}

/* ---------- LEVEL 2: Fortified L-Plan Courtyard Hall ---------- */
function manorLv2(B) {
  B.room({ x: -0.06, z: -0.60, w: 2.04, d: 0.78, n: 2, base: 0.08, st: ST, doors: [[0, 0, 0.18]] });
  B.room({ x: 0.64, z: -0.14, w: 0.70, d: 1.20, n: 2, base: 0.08, st: ST, doors: [] });

  const R = TIL("#a34e30"), A = ASH("#c8bea6"), A2 = ASH("#b5ab94"), PL = "#e6d8b9";
  groundBase(B, "#62733e", null, 2.90, 2.90);
  // Courtyard flagstone paving
  B.box(0, -0.02, 0.50, 2.34, 0.052, 1.56, { ...FLG("#aba08c"), skip: "b" });

  const y0 = 0.04, h1 = 0.36, h2 = 0.35, top = y0 + h1 + h2;
  // Plinths
  B.box(-0.06, -0.35, -0.60, 2.12, 0.43, 0.84, { ...A2, skip: "b" });
  B.box(0.64, -0.35, -0.14, 0.76, 0.43, 1.26, { ...A2, skip: "b" });
  B.box(-0.78, -0.35, -0.22, 0.74, 0.43, 0.76, { ...A2, skip: "b" });

  // Ground dressed stone walls
  B.box(-0.06, y0, -0.60, 2.06, h1, 0.78, { ...A, skip: "tb" });
  B.box(0.64, y0, -0.14, 0.70, h1, 1.20, { ...A, skip: "tb" });
  B.box(-0.78, y0, -0.22, 0.68, h1, 0.70, { ...A, skip: "tb" });

  // Buttresses along -x & courtyard edges
  if (B.lod < 2) {
    for (const [bx, bz] of [[-1.14, -0.44], [-1.14, -0.04]]) B.at(bx, y0, bz, -HP, () => buttress(B, 0.088, 0.13, h1, A2, [1, 0.62], [0.55, 1]));
  }

  // Jettied half-timbered upper storey
  const mUp = timberUpper(B, -0.06, -0.60, 2.06, 0.78, y0 + h1, h2, PL, 0.036, "sn", {
    s: { n: 6, win: [1, 3, 4], brace: { 0: 1, 5: -1 } },
    n: { n: 6, win: [1, 3, 4], brace: { 0: -1, 5: 1 } }
  });
  const eUp = timberUpper(B, 0.64, -0.14, 0.70, 1.20, y0 + h1, h2, PL, 0.036, "sew", {
    s: { n: 2, win: [0, 1] },
    e: { n: 4, win: [1, 2], brace: { 0: 1, 3: -1 } },
    w: { n: 4, win: [1, 2], brace: { 0: -1, 3: 1 } }
  });
  const wUp = timberUpper(B, -0.78, -0.22, 0.68, 0.70, y0 + h1, h2, PL, 0.036, "sw", {
    s: { n: 2, win: [0, 1] },
    w: { n: 2, win: [0, 1] }
  });

  // Warm terracotta tile roofs
  const gM = B.lod ? TMB(PL, 0.18) : PLS(PL);
  B.gable(-0.06, top, -0.60, mUp.W, 0.44, mUp.D, { ...R, gable: gM, e: 0.06 });
  B.at(0.64, top, -0.14, HP, () => B.gable(0, 0, 0, eUp.D, 0.36, eUp.W, { ...R, gable: gM, e: 0.055 }));
  B.at(-0.78, top, -0.22, HP, () => B.gable(0, 0, 0, wUp.D, 0.35, wUp.W, { ...R, gable: gM, e: 0.055 }));
  // 3 terracotta gable dormers
  dormer(B, -0.22, top + 0.10, -0.22, 0, 0.22, 0.14, 0.11, 0.22, PLS(PL), R);
  dormer(B, 0.98, top + 0.10, -0.14, HP, 0.21, 0.13, 0.10, 0.20, PLS(PL), R);
  dormer(B, 0.98, top + 0.10, 0.22, HP, 0.21, 0.13, 0.10, 0.20, PLS(PL), R);

  // 3 cantilevered half-timbered oriel bay windows
  orielBay(B, -0.78, y0 + h1 + 0.03, 0.16, 0, 0.34, 0.26, 0.15, B.lod ? TMB(PL, 0.14) : PLS(PL), R, true);
  orielBay(B, 0.64, y0 + h1 + 0.03, 0.49, 0, 0.34, 0.26, 0.15, B.lod ? TMB(PL, 0.14) : PLS(PL), R, true);
  orielBay(B, -0.14, y0 + h1 + 0.03, -0.18, 0, 0.32, 0.25, 0.14, B.lod ? TMB(PL, 0.14) : PLS(PL), R, true);

  // Twin arched courtyard doors & pointed-arch windows with glowing lanterns
  B.windows(-0.06, -0.60, 2.06, 0.78, "sn", y0 + 0.10, 4, 0.095, 0.15, { kind: 1, gap: 0.45, gapSide: "s" });
  B.windows(0.64, -0.14, 0.70, 1.20, "e", y0 + 0.10, 3, 0.088, 0.14, { kind: 1 });
  B.windows(0.64, -0.14, 0.70, 1.20, "w", y0 + 0.10, 3, 0.088, 0.14, { kind: 1, gap: 0.28, gapSide: "w" });
  B.windows(-0.78, -0.22, 0.68, 0.70, "sw", y0 + 0.10, 2, 0.088, 0.14, { kind: 1, gap: 0.26, gapSide: "s" });
  B.on(-0.78, -0.22, 0.68, 0.70, "s", 0, y0, () => B.door(0.20, 0.27, { c: "#543720", frame: "#a89e8a" }));
  B.on(0.64, -0.14, 0.70, 1.20, "w", 0.26, y0, () => B.door(0.20, 0.27, { c: "#543720", frame: "#a89e8a" }));
  wallLamp(B, -0.92, 0.26, 0.15, { r: 2.0, k: 0.65 });
  wallLamp(B, -0.64, 0.26, 0.15, { r: 2.0, k: 0.65 });
  B.at(0.27, 0.26, 0.12, -HP, () => wallLamp(B, 0, 0, 0, { r: 2.0, k: 0.65 }));

  // Corbelled round corner bartizan turret on -x
  B.at(-1.14, 0, -0.56, 0, () => {
    const n = B.lod === 2 ? 7 : 10;
    B.lathe(0, 0, [[0.06, 0.24], [0.11, 0.32], [0.16, 0.42], [0.16, 0.88], [0.19, 0.91], [0.19, 0.99]], n, A);
    B.mid(() => {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        B.at(sin(a) * 0.165, 0.62, cos(a) * 0.165, a, () => B.window(0.042, 0.11, { kind: 1, sill: 0 }));
      }
    });
    B.cone(0, 0.98, 0, 0.22, 0.36, n, { ...R, flare: 0.10 });
    finial(B, 0, 1.32, 0, 0.11, IRON);
  });

  // Twin smoking ashlar chimneys
  chimneyTall(B, -0.78, top + 0.24, -0.56, 0.36, 0.14, A, 1.0, 1);
  chimneyTall(B, 0.64, top + 0.24, -0.58, 0.34, 0.14, A, 0.9, 1);

  // Crenellated courtyard wall with twin iron gates, lantern piers & central well
  const cwH = 0.28, cwT = 0.085;
  const crenWall = (x, z, len, yaw) => {
    B.at(x, 0.025, z, yaw, () => {
      B.box(0, -0.05, 0, len, cwH + 0.05, cwT, { ...A2, skip: "b" });
      B.mid(() => {
        const n = Math.max(2, Math.round(len / 0.18));
        for (let i = 0; i < n; i++) if (i % 2 === 0) {
          B.box(-len / 2 + (i + 0.5) * len / n, cwH, 0, len / n * 0.85, 0.075, cwT + 0.014, A);
        }
      });
    });
  };
  const pier = (x, z, lit = true) => {
    B.box(x, -0.02, z, 0.15, cwH + 0.18, 0.15, { ...A, skip: "b" });
    B.box(x, cwH + 0.16, z, 0.18, 0.032, 0.18, A);
    if (lit && B.lod < 2) wallLamp(B, x, cwH + 0.02, z + 0.10, { r: 2.2, k: 0.65 });
  };
  // West wall, East wall, Front prow wall flanking twin gates at x=-0.62 and x=+0.62
  crenWall(-1.14, 0.60, 0.96, HP);
  crenWall(1.14, 0.56, 1.38, HP);
  crenWall(-0.98, 1.12, 0.34, 0);
  crenWall(0.98, 1.12, 0.34, 0);
  crenWall(0, 1.24, 0.72, 0);
  crenWall(-0.36, 1.18, 0.14, HP);
  crenWall(0.36, 1.18, 0.14, HP);
  pier(-0.82, 1.12, true);
  pier(-0.38, 1.12, true);
  pier(0.38, 1.12, true);
  pier(0.82, 1.12, true);
  pier(-1.14, 1.12, false);
  pier(1.14, 1.12, false);
  ironGate(B, -0.60, 0.03, 1.12, 0.30, 0.28, 0, false);
  ironGate(B, 0.60, 0.03, 1.12, 0.30, 0.28, 0, false);

  // Boxwood courtyard hedges & central stone courtyard well
  B.mid(() => {
    for (const sx of [-1, 1]) {
      B.box(sx * 0.42, 0.03, 0.58, 0.30, 0.095, 0.09, { ...LEF("#466e34"), skip: "b" });
      B.box(sx * 0.42, 0.03, 0.88, 0.30, 0.095, 0.09, { ...LEF("#466e34"), skip: "b" });
    }
    // Central stone courtyard well
    const wx = 0, wz = 0.78;
    B.lathe(wx, wz, [[0.14, 0.03], [0.14, 0.17], [0.10, 0.17], [0.10, 0.06]], 10, A);
    B.disc(wx, 0.12, wz, 0.10, 8, WTR("#437c94"));
    for (const sx of [-1, 1]) B.box(wx + sx * 0.12, 0.14, wz, 0.026, 0.24, 0.026, PLK(DARKW));
    B.bar([wx - 0.13, 0.33, wz], [wx + 0.13, 0.33, wz], 0.020, PLK(WOOD));
    // Timber shake hood (avoids crafted roof overlap)
    B.gable(wx, 0.37, wz, 0.30, 0.11, 0.24, { m: M.PLANK, c: "#784830", gable: PLK(WOOD), e: 0.02 });
    // Barrels & stacked firewood in inner angle
    B.lathe(0.24, 0.38, [[0.044, 0.03], [0.052, 0.08], [0.042, 0.14]], 8, PLK(WOOD));
    B.lathe(0.35, 0.36, [[0.044, 0.03], [0.052, 0.08], [0.042, 0.14]], 8, PLK(WOOD));
    B.box(0.86, 0.03, 0.72, 0.22, 0.10, 0.10, { m: M.LOG, c: "#7d5c3b", skip: "b" });
  });
  cartProp(B, -0.22, 0.03, 0.16, 0.8, false);
  B.fine(() => {
    shrubAt(B, -1.24, 0.025, 0.44, 0.08, 0.09, "#4d7536", 6);
    shrubAt(B, 1.26, 0.025, 0.84, 0.08, 0.09, "#4d7536", 6);
    shrubAt(B, -0.02, 0.025, 1.32, 0.075, 0.075, "#466e34", 6);
  });
}

/* ---------- LEVEL 3: Turreted Gothic Warm Ashlar Manor ---------- */
function manorLv3(B) {
  B.room({ x: -0.12, z: -0.64, w: 2.02, d: 0.78, n: 3, base: 0.08, st: ST, doors: [[0, 0, 0.18]] });
  B.room({ x: 0.56, z: -0.16, w: 0.70, d: 1.18, n: 3, base: 0.08, st: ST, doors: [] });

  const A = ASH("#d4c39e"), A2 = ASH("#b8a888"), T = ASH("#e4d6b6"), R = SLT("#505c6c");
  groundBase(B, "#5e723d", null, 2.92, 2.92);
  // Courtyard flagstone paving
  B.box(0, -0.02, 0.58, 2.58, 0.052, 1.54, { ...FLG("#b0a48e"), skip: "b" });

  const y0 = 0.06, H = 3 * ST, top = y0 + H; // 1.08
  // Main warm ashlar 3-storey ranges
  B.box(-0.12, -0.35, -0.64, 2.08, 0.45, 0.84, { ...A2, skip: "b" });
  B.box(0.56, -0.35, -0.16, 0.76, 0.45, 1.24, { ...A2, skip: "b" });
  B.box(-0.78, -0.35, -0.32, 0.74, 0.45, 0.80, { ...A2, skip: "b" });

  B.box(-0.12, y0, -0.64, 2.02, H, 0.78, { ...A, skip: "tb" });
  B.box(0.56, y0, -0.16, 0.70, H, 1.18, { ...A, skip: "tb" });
  B.box(-0.78, y0, -0.32, 0.68, H, 0.74, { ...A, skip: "tb" });

  // String courses & corner quoins
  B.mid(() => {
    for (const cy of [y0 + ST, y0 + ST * 2, top - 0.025]) {
      B.box(-0.12, cy, -0.64, 2.06, 0.028, 0.82, { ...T, bottom: 1 });
      B.box(0.56, cy, -0.16, 0.74, 0.028, 1.22, { ...T, bottom: 1 });
      B.box(-0.78, cy, -0.32, 0.72, 0.028, 0.78, { ...T, bottom: 1 });
    }
  });
  if (B.lod === 0) {
    quoins(B, 0.56, -0.16, 0.70, 1.18, y0, H, T.c, 9);
    quoins(B, -0.78, -0.32, 0.68, 0.74, y0, H, T.c, 9);
  }

  // Steep blue-slate roofs
  B.gable(-0.12, top, -0.64, 2.02, 0.46, 0.78, { ...R, gable: A, e: 0.055 });
  B.at(0.56, top, -0.16, HP, () => B.gable(0, 0, 0, 1.18, 0.39, 0.70, { ...R, gable: A, e: 0.05 }));
  B.at(-0.78, top, -0.32, HP, () => B.gable(0, 0, 0, 0.74, 0.38, 0.68, { ...R, gable: A, e: 0.05 }));
  // Stone gable finials & dark iron ridge cresting
  finial(B, -0.78, top + 0.37, 0.05, 0.13, T.c);
  finial(B, 0.56, top + 0.38, 0.43, 0.13, T.c);
  finial(B, -1.12, top + 0.45, -0.64, 0.13, T.c);
  finial(B, 0.89, top + 0.45, -0.64, 0.13, T.c);
  B.fine(() => {
    B.box(-0.12, top + 0.46, -0.64, 1.98, 0.036, 0.012, MTL(IRON));
    for (let i = 0; i < 11; i++) B.box(-0.98 + i * 0.17, top + 0.48, -0.64, 0.012, 0.032, 0.012, MTL(IRON));
  });

  // Carved stone dormers
  dormer(B, -0.26, top + 0.11, -0.27, 0, 0.22, 0.15, 0.11, 0.22, A, R, 1, T);
  dormer(B, 0.90, top + 0.11, -0.10, HP, 0.21, 0.14, 0.10, 0.20, A, R, 1, T);

  // Tall octagonal courtyard stair turret in inner corner angle!
  B.at(0.14, 0, -0.14, 0, () => {
    const n = B.lod === 2 ? 6 : 8, tr = 0.20, th = 1.28;
    prism(B, n, [[tr + 0.025, -0.10], [tr + 0.025, 0.10], [tr, 0.12], [tr, th - 0.10], [tr + 0.032, th - 0.06], [tr + 0.032, th]], A);
    B.mid(() => {
      // Turret door at base & vertical slit window tiers
      B.at(0, 0.06, tr + 0.01, -0.35, () => B.door(0.11, 0.22, { c: "#543720", frame: T.c }));
      for (const wy of [0.42, 0.72, 1.00]) for (const ang of [0, -0.78, 0.78]) {
        B.at(sin(ang) * (tr + 0.008), wy, cos(ang) * (tr + 0.008), ang, () => B.window(0.048, 0.13, { kind: 1, frame: T.c, sill: 0 }));
      }
    });
    prism(B, n, [[tr + 0.055, th], [tr * 0.45, th + 0.34], [0, th + 0.58]], R);
    weathervane(B, 0, th + 0.56, 0, 0.22, GOLD);
  });

  // Projecting crenellated Gothic arched entrance porch (+z) with carved gablet & steps
  B.at(-0.34, 0.04, -0.02, 0, () => {
    B.box(0, -0.06, 0, 0.42, 0.42, 0.34, { ...A, skip: "b" });
    B.box(0, 0.36, 0, 0.46, 0.042, 0.38, { ...T, bottom: 1 });
    // Mini corner pinnacles & crenellations
    B.mid(() => {
      for (const sx of [-1, 1]) {
        B.box(sx * 0.19, 0.40, 0.15, 0.06, 0.10, 0.06, T);
        finial(B, sx * 0.19, 0.50, 0.15, 0.08, T.c);
      }
      // Carved gablet on front face
      B.poly([[-0.18, 0.40, 0.17], [0.18, 0.40, 0.17], [0, 0.56, 0.17]], T);
      B.poly([[-0.11, 0.42, 0.175], [0.11, 0.42, 0.175], [0, 0.51, 0.175]], { ...A, c: tone(A.c, 0.85) });
      finial(B, 0, 0.56, 0.17, 0.08, GOLD);
    });
    // Pointed arch door recess
    B.at(0, 0.06, 0.172, 0, () => {
      B.door(0.20, 0.25, { c: "#4e3420", frame: T.c });
      if (B.lod < 2) rim(B, doorway(0.22, 0.29, 3), 0.026, 0.028, 0, T);
    });
    // 3 entry steps
    for (let i = 0; i < 3; i++) B.box(0, 0, 0.20 + i * 0.055, 0.34 + i * 0.04, 0.065 - i * 0.018, 0.06, { ...T, skip: "b" });
    wallLamp(B, -0.15, 0.24, 0.20, { r: 2.2, k: 0.72 });
    wallLamp(B, 0.15, 0.24, 0.20, { r: 2.2, k: 0.72 });
  });

  // Cantilevered stone oriel window on east wing + balcony on west gable
  orielBay(B, 0.56, y0 + ST + 0.02, 0.45, 0, 0.30, 0.28, 0.14, A, R, false, T.c);
  balustrade(B, -0.78, y0 + ST, 0.09, 0.34, 0, 0.11, T, 1, false);
  B.box(-0.78, y0 + ST - 0.03, 0.05, 0.38, 0.035, 0.11, { ...T, bottom: 1 });

  // Windows across all 3 storeys + crimson-gold heraldic wall banners
  for (let fl = 0; fl < 3; fl++) {
    const wy = y0 + fl * ST + 0.10;
    B.windows(-0.12, -0.64, 2.02, 0.78, "sn", wy, 5, 0.09, 0.15, { kind: fl === 0 ? 1 : 0, frame: T.c, gap: fl === 0 ? 0.5 : 0, gapSide: "s" });
    B.windows(0.56, -0.16, 0.70, 1.18, "ew", wy, 3, 0.088, 0.15, { kind: fl === 0 ? 1 : 0, frame: T.c });
    B.windows(-0.78, -0.32, 0.68, 0.74, "w", wy, 2, 0.088, 0.15, { kind: fl === 0 ? 1 : 0, frame: T.c });
    if (fl !== 1) B.windows(-0.78, -0.32, 0.68, 0.74, "s", wy, 1, 0.10, 0.16, { kind: 1, frame: T.c });
  }
  banner(B, -0.52, y0 + ST * 2.55, -0.24, 0, 0.10, 0.28, CRIMSON, GOLD);
  banner(B, -0.18, y0 + ST * 2.55, -0.24, 0, 0.10, 0.28, CRIMSON, GOLD);
  banner(B, 0.76, y0 + ST * 2.55, 0.44, 0, 0.10, 0.28, CRIMSON, GOLD);
  banner(B, 0.92, y0 + ST * 2.55, 0.02, HP, 0.10, 0.28, CRIMSON, GOLD);

  // Smoking tall ashlar chimneys
  chimneyTall(B, -0.78, top + 0.24, -0.70, 0.40, 0.15, A, 1.1, 1);
  chimneyTall(B, 0.56, top + 0.24, -0.66, 0.40, 0.15, A, 1.0, 1);

  // Circular stone courtyard fountain
  fountainTiered(B, -0.34, 0.032, 0.80, 0.24, 2, T, false);

  // Raised stone-balustraded garden terrace on +x, +z with rose-draped timber pergola & bench
  const tx = 0.78, tz = 0.82, tw = 1.04, td = 0.88, ty = 0.15;
  B.box(tx, -0.05, tz, tw, ty + 0.05, td, { ...A2, skip: "b" });
  B.box(tx, ty - 0.02, tz, tw + 0.04, 0.03, td + 0.04, { ...FLG("#b6aa92"), skip: "b" });
  // Balustrade perimeter around terrace
  balustrade(B, tx, ty, tz + td / 2 - 0.03, tw, 0, 0.11, T, 1, true);
  balustrade(B, tx + tw / 2 - 0.03, ty, tz, td, HP, 0.11, T, 1, true);
  balustrade(B, tx - tw / 2 + 0.03, ty, tz + 0.22, td * 0.48, HP, 0.11, T, 1, true);
  // Steps up to terrace
  for (let i = 0; i < 4; i++) B.box(tx - tw / 2 - 0.03 - i * 0.042, 0.02, tz - 0.18, 0.046, ty - i * 0.034, 0.26, { ...T, skip: "b" });
  // Rose-draped timber pergola + garden bench
  B.at(tx + 0.04, ty, tz - 0.20, 0, () => {
    const pw = 0.76, pd = 0.28, ph = 0.30;
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
      B.box(sx * pw / 2, 0, sz * pd / 2, 0.032, ph, 0.032, PLK(DARKW));
    }
    for (const sz of [-1, 1]) B.box(0, ph, sz * pd / 2, pw + 0.08, 0.028, 0.030, PLK(OAK));
    B.mid(() => {
      for (let i = -3; i <= 3; i++) B.box(i * 0.115, ph + 0.028, 0, 0.022, 0.020, pd + 0.12, PLK(WOOD));
      // Leafy vines & rose clusters draped over pergola
      for (let i = -3; i <= 3; i++) {
        shrubAt(B, i * 0.12, ph + 0.03, (i % 2 ? 0.07 : -0.06), 0.068, 0.055, "#4a7836", 5);
        if (B.lod === 0) B.box(i * 0.12 + 0.03, ph + 0.06, (i % 2 ? 0.09 : -0.07), 0.032, 0.028, 0.032, CLT(i % 2 ? "#c84b62" : "#e88496"));
      }
      // Stone garden bench underneath pergola
      B.box(0, 0.055, -0.02, 0.26, 0.018, 0.075, T);
      for (const sx of [-0.09, 0.09]) B.box(sx, 0, -0.02, 0.028, 0.055, 0.065, T);
    });
  });
  // Clipped boxwood parterres on terrace
  gardenParterre(B, tx - 0.18, ty, tz + 0.16, 0.34, 0.30, "#c85266", true);
  gardenParterre(B, tx + 0.24, ty, tz + 0.16, 0.34, 0.30, "#e6b850", true);

  // Perimeter stone wall + wrought-iron front gate + pier lanterns + carriage
  const pH = 0.26;
  const pWall = (x, z, len, yaw) => B.at(x, 0.025, z, yaw, () => {
    B.box(0, -0.05, 0, len, pH + 0.05, 0.08, { ...A2, skip: "b" });
    B.box(0, pH, 0, len + 0.02, 0.028, 0.10, T);
  });
  pWall(-1.32, 0.56, 1.54, HP);
  pWall(1.32, 0.36, 1.94, HP);
  pWall(-1.02, 1.32, 0.62, 0);
  pWall(0.46, 1.32, 1.66, 0);
  // Gate piers w/ glowing lanterns
  for (const gx of [-0.70, -0.22]) {
    B.box(gx, -0.02, 1.32, 0.15, pH + 0.16, 0.15, { ...A, skip: "b" });
    B.box(gx, pH + 0.14, 1.32, 0.18, 0.032, 0.18, T);
    if (B.lod < 2) wallLamp(B, gx, pH + 0.18, 1.32, { r: 2.2, k: 0.68, stand: 1, s: 1.1 });
  }
  ironGate(B, -0.46, 0.03, 1.32, 0.34, 0.28, 0, false);
  cartProp(B, -1.04, 0.032, 0.34, 0.25, true);
  B.fine(() => {
    cypress(B, -0.84, 0.032, 1.18, 0.055, 0.22, "#355d2b", true);
    cypress(B, -0.06, 0.032, 1.18, 0.055, 0.22, "#355d2b", true);
    cypress(B, 1.18, ty, 1.12, 0.055, 0.24, "#355d2b", true);
  });
}

/* ---------- LEVEL 4: Symmetrical French-Gothic Ashlar Château ---------- */
function manorLv4(B) {
  B.room({ x: 0, z: -0.60, w: 1.96, d: 0.86, n: 3, base: 0.08, st: ST, doors: [[0, 0, 0.20]] });
  B.room({ x: -0.96, z: -0.34, w: 0.66, d: 1.16, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: 0.96, z: -0.34, w: 0.66, d: 1.16, n: 3, base: 0.08, st: ST, doors: [] });

  const A = ASH("#dacba7"), A2 = ASH("#bcb090"), T = ASH("#eadec4"), R = SLT("#465366"), G = MTL(GOLD);
  groundBase(B, "#5f713e", "#aea28c", 2.92, 2.92);

  // Raised balustraded parterre terrace deck
  const ty = 0.13;
  B.box(0, -0.06, 0.64, 2.52, ty + 0.06, 1.24, { ...A2, skip: "b" });
  B.box(0, ty - 0.015, 0.64, 2.54, 0.025, 1.26, { ...FLG("#b8ac94"), skip: "b" });
  // Balustrade perimeter + central arched gateway & side stairs
  balustrade(B, -0.74, ty, 1.24, 1.02, 0, 0.12, T, 1, true);
  balustrade(B, 0.74, ty, 1.24, 1.02, 0, 0.12, T, 1, true);
  balustrade(B, -1.24, ty, 0.28, 0.66, HP, 0.12, T, 1, true);
  balustrade(B, 1.24, ty, 0.28, 0.66, HP, 0.12, T, 1, true);

  // Front arched stone gateway & steps
  B.at(0, 0.02, 1.26, 0, () => {
    for (const sx of [-1, 1]) B.box(sx * 0.19, 0, 0, 0.12, 0.42, 0.16, { ...T, skip: "b" });
    B.box(0, 0.36, 0, 0.50, 0.06, 0.18, { ...T, skip: "b" });
    if (B.lod < 2) {
      B.poly([[-0.22, 0.42, 0.09], [0.22, 0.42, 0.09], [0, 0.54, 0.09]], T);
      B.poly([[0.22, 0.42, -0.09], [-0.22, 0.42, -0.09], [0, 0.54, -0.09]], T);
      for (let i = 0; i < 4; i++) B.box(0, 0, 0.06 + i * 0.042, 0.38 + i * 0.04, ty - 0.01 - i * 0.028, 0.048, { ...T, skip: "b" });
    } else {
      B.box(0, 0, 0.10, 0.44, ty * 0.65, 0.14, { ...T, skip: "b" });
    }
    finial(B, 0, 0.54, 0, 0.09, GOLD);
    wallLamp(B, -0.22, 0.28, 0.11, { r: 2.3, k: 0.7 });
    wallLamp(B, 0.22, 0.28, 0.11, { r: 2.3, k: 0.7 });
  });
  // Flanking side terrace steps
  if (B.lod < 2) for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) B.box(sx * (1.28 + i * 0.042), 0.02, 0.88, 0.046, ty - i * 0.028, 0.30, { ...T, skip: "b" });
  }

  // Main Corps-de-Logis (symmetrical 3 storeys + grand attic)
  const y0 = ty, H = 3 * ST, top = y0 + H; // 1.15
  B.box(0, -0.35, -0.60, 2.04, y0 + 0.35, 0.92, { ...A2, skip: "b" });
  B.box(0, y0, -0.60, 1.98, H, 0.86, { ...A, skip: "tb" });
  // Projecting central 3-bay frontispiece
  B.box(0, y0 + ST, -0.14, 0.54, ST * 2, 0.12, { ...T, skip: "b" });
  B.poly([[-0.27, top, -0.08], [0.27, top, -0.08], [0, top + 0.34, -0.08]], T);
  B.poly([[0.27, top, -0.18], [-0.27, top, -0.18], [0, top + 0.34, -0.18]], A);
  finial(B, 0, top + 0.34, -0.08, 0.14, GOLD);
  // Subtle string courses
  B.mid(() => {
    for (const cy of [y0 + ST, y0 + ST * 2, top - 0.025]) B.box(0, cy, -0.60, 2.04, 0.032, 0.92, { ...T, bottom: 1 });
  });

  // 5-bay ground-floor pointed-arch stone loggia + balcony balustrade
  B.at(0, y0, 0.04, 0, () => {
    pointedArcade(B, 1.66, ST + 0.02, 0.28, 5, T, true, [1, 3]);
    balustrade(B, 0, ST + 0.055, -0.02, 1.72, 0, 0.12, T, 1, false);
    // Entry door deep inside central bay + wide steps to parterre
    B.at(0, 0, -0.19, 0, () => B.door(0.20, 0.28, { c: "#462e20", frame: T.c }));
    if (B.lod < 2) for (let i = 0; i < 3; i++) B.box(0, -0.01, 0.06 + i * 0.055, 0.42 + i * 0.04, 0.055 - i * 0.014, 0.06, { ...T, skip: "b" });
  });

  // Windows on storeys 2 & 3 + rear/sides
  for (let fl = 1; fl < 3; fl++) {
    const wy = y0 + fl * ST + 0.10;
    B.windows(0, -0.60, 1.98, 0.86, "sn", wy, 5, 0.10, 0.17, { kind: fl === 2 ? 1 : 0, frame: T.c });
  }
  B.at(0, y0 + ST + 0.10, -0.075, 0, () => B.window(0.12, 0.19, { kind: 1, frame: T.c }));
  B.at(0, y0 + ST * 2 + 0.10, -0.075, 0, () => B.window(0.12, 0.18, { kind: 1, frame: T.c }));
  B.windows(0, -0.60, 1.98, 0.86, "s", y0 + 0.09, 5, 0.09, 0.14, { kind: 1, frame: T.c });
  banner(B, -0.34, y0 + ST * 2.55, -0.16, 0, 0.10, 0.30, CRIMSON, GOLD, true);
  banner(B, 0.34, y0 + ST * 2.55, -0.16, 0, 0.10, 0.30, CRIMSON, GOLD, true);

  // Steep blue-slate main roof with carved Gothic dormers, gilded cresting & 4 smoking chimneys
  B.hip(0, top, -0.60, 2.02, 0.56, 0.90, { ...R, ridge0: 0.62, e: 0.06 });
  B.mid(() => {
    B.box(0, top + 0.56, -0.60, 1.28, 0.042, 0.024, G);
    if (B.lod === 0) for (let i = -5; i <= 5; i++) B.box(i * 0.12, top + 0.59, -0.60, 0.014, 0.042, 0.014, G);
    finial(B, -0.64, top + 0.58, -0.60, 0.13, GOLD);
    finial(B, 0.64, top + 0.58, -0.60, 0.13, GOLD);
  });
  for (const dx of [-0.62, -0.34, 0.34, 0.62]) {
    dormer(B, dx, top + 0.12, -0.18, 0, 0.18, 0.15, 0.12, 0.22, T, R, 1, T);
  }
  for (const [cx, cz] of [[-0.54, -0.78], [-0.18, -0.82], [0.18, -0.82], [0.54, -0.78]]) {
    chimneyTall(B, cx, top + 0.24, cz, 0.52, 0.13, A, cx < 0 ? 1.0 : 0.85, 0);
  }

  // Twin Round Machicolated Corner Towers (-x and +x)
  for (const sx of [-1, 1]) {
    const tx = sx * 1.02, tz = -0.44, r = 0.29, th = top + 0.08, n = B.lod === 2 ? 8 : 12;
    B.at(tx, 0, tz, 0, () => {
      B.lathe(0, 0, [[r + 0.06, -0.35], [r + 0.05, 0.15], [r, 0.22], [r, th - 0.12], [r + 0.055, th - 0.05], [r + 0.055, th]], n, A);
      B.mid(() => {
        for (const cy of [0.46, 0.80]) B.lathe(0, 0, [[r + 0.015, cy], [r + 0.015, cy + 0.028]], n, T);
        // Machicolation corbel teeth
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * TAU;
          B.at(sin(a) * (r + 0.028), th - 0.12, cos(a) * (r + 0.028), a, () => B.box(0, 0, 0, 0.048, 0.065, 0.042, T));
        }
        // Tower windows
        for (const wy of [0.28, 0.60, 0.92]) for (const ang of [-0.55, 0.15, 0.85]) {
          const a = sx > 0 ? ang : -ang;
          B.at(sin(a) * (r + 0.006), wy, cos(a) * (r + 0.006), a, () => B.window(0.068, 0.14, { kind: 1, frame: T.c, sill: 0 }));
        }
      });
      B.cone(0, th, 0, r + 0.09, 0.66, n, { ...R, flare: 0.12 });
      // Tiny lucarne dormer facing front
      dormer(B, 0, th + 0.08, r * 0.68, 0, 0.13, 0.12, 0.09, 0.16, T, R, 1, null);
      weathervane(B, 0, th + 0.64, 0, 0.18, GOLD);
      // Swallowtail banner angled slightly inward/frontward (stays strictly inside |x| <= 1.46!)
      poleFlag(B, 0, th + 0.14, r + 0.04, 0.24, 0.28, 0.13, CRIMSON, sx > 0 ? PI * 0.72 : PI * 0.28, GOLD);
      banner(B, sx * r * 0.95, th - 0.18, 0.08, sx > 0 ? HP : -HP, 0.10, 0.34, CRIMSON, GOLD, true);
    });
    // Petite rear corner tourelles
    if (B.lod < 2) B.at(sx * 1.00, 0, -0.98, 0, () => {
      B.lathe(0, 0, [[0.14, -0.35], [0.13, top + 0.04], [0.15, top + 0.10]], B.lod ? 6 : 8, A);
      B.cone(0, top + 0.10, 0, 0.17, 0.30, B.lod ? 6 : 8, R);
      finial(B, 0, top + 0.39, 0, 0.09, GOLD);
    });
  }

  // Triple fountains & 4 clipped boxwood parterres in front courtyard
  fountainTiered(B, 0, ty, 0.74, 0.20, 1, T, true);
  if (B.lod < 2) {
    fountainTiered(B, -0.58, ty, 0.74, 0.12, 1, T, false);
    fountainTiered(B, 0.58, ty, 0.74, 0.12, 1, T, false);
    for (const sx of [-1, 1]) {
      gardenParterre(B, sx * 0.58, ty, 0.44, 0.42, 0.24, "#c85266", false);
      gardenParterre(B, sx * 0.58, ty, 1.02, 0.42, 0.24, "#e6b850", false);
      gardenParterre(B, sx * 1.00, ty, 0.74, 0.28, 0.48, "#a868b0", true);
      B.fine(() => {
        cypress(B, sx * 0.26, ty, 0.48, 0.046, 0.20, "#355d2b", false);
        cypress(B, sx * 0.26, ty, 1.00, 0.046, 0.20, "#355d2b", false);
        cypress(B, sx * 1.18, 0.025, 1.24, 0.055, 0.22, "#355d2b", true);
      });
    }
  }
}

/* ---------- LEVEL 5: Palatial Pale Limestone/Marble Château ---------- */
function manorLv5(B) {
  B.room({ x: 0, z: -0.66, w: 1.92, d: 0.82, n: 3, base: 0.08, st: ST, doors: [[0, 0, 0.22]] });
  B.room({ x: -1.00, z: -0.26, w: 0.66, d: 1.16, n: 3, base: 0.08, st: ST, doors: [] });
  B.room({ x: 1.00, z: -0.26, w: 0.66, d: 1.16, n: 3, base: 0.08, st: ST, doors: [] });

  const MB = MRB("#ebe3d2"), M2 = MRB("#d6cbb6"), MP = MRB("#f2ecdf"), R = SLT("#3d4f6a"), G = MTL(GOLD);
  groundBase(B, "#5e723d", "#c0b6a0", 2.90, 2.90);

  const y0 = 0.08, H = 3 * ST, top = y0 + H; // 1.10
  // Central stone paved grand forecourt
  B.box(0, -0.02, 0.72, 2.66, 0.068, 1.16, { ...FLG("#bfb49d"), skip: "b" });

  // Central Corps-de-Logis
  B.box(0, -0.35, -0.66, 1.94, y0 + 0.35, 0.86, { ...M2, skip: "b" });
  B.box(0, y0, -0.66, 1.88, H, 0.82, { ...MB, skip: "tb" });
  // Two-tier arcaded central gallery connecting end pavilions
  B.at(0, y0, -0.10, 0, () => {
    pointedArcade(B, 1.48, ST, 0.22, 5, MP, false, [0, 4]);
    B.at(0, ST + 0.04, 0, 0, () => pointedArcade(B, 1.48, ST, 0.22, 5, MP, false, []));
    balustrade(B, 0, ST * 2 + 0.08, -0.01, 1.48, 0, 0.11, MP, 0, false);
  });
  // Central frontispiece gable & carved cornice
  B.box(0, y0 + ST * 2, -0.22, 0.56, ST + 0.06, 0.10, { ...MP, skip: "b" });
  B.poly([[-0.28, top + 0.04, -0.17], [0.28, top + 0.04, -0.17], [0, top + 0.36, -0.17]], MP);
  finial(B, 0, top + 0.36, -0.17, 0.14, GOLD);
  // Central slate mansard/hip roof + gilded cresting + dormers + 4 marble chimneys
  B.hip(0, top, -0.66, 1.88, 0.48, 0.82, { ...R, ridge0: 0.56, e: 0.05 });
  for (const sx of [-1, 1]) chimneyTall(B, sx * 0.62, top + 0.22, -0.82, 0.46, 0.13, MP, sx < 0 ? 1.0 : 0.85, 0);
  B.mid(() => {
    B.box(0, top + 0.48, -0.66, 1.12, 0.036, 0.024, G);
    if (B.lod === 0) for (let i = -5; i <= 5; i++) B.box(i * 0.10, top + 0.51, -0.66, 0.014, 0.042, 0.014, G);
    for (const sx of [-1, 1]) chimneyTall(B, sx * 0.22, top + 0.22, -0.84, 0.48, 0.12, MP, 0, 0);
  });
  for (const dx of [-0.64, 0.64]) dormer(B, dx, top + 0.10, -0.26, 0, 0.18, 0.14, 0.11, 0.20, MP, R, 1, MP);

  // Twin advancing 3-storey end pavilions
  for (const sx of [-1, 1]) {
    const px = sx * 1.00, pz = -0.26, pw = 0.62, pd = 1.16;
    B.box(px, -0.35, pz, pw + 0.06, y0 + 0.35, pd + 0.06, { ...M2, skip: "b" });
    B.box(px, y0, pz, pw, H, pd, { ...MB, skip: "tb" });
    // String courses
    B.mid(() => {
      for (const cy of [y0 + ST, y0 + ST * 2, top - 0.02]) B.box(px, cy, pz, pw + 0.04, 0.030, pd + 0.04, { ...MP, bottom: 1 });
    });
    // Windows & projecting bay window
    for (let fl = 0; fl < 3; fl++) {
      const wy = y0 + fl * ST + 0.10;
      B.windows(px, pz, pw, pd, "s", wy, 2, 0.095, 0.16, { kind: fl === 0 ? 1 : 0, frame: MP.c });
      B.windows(px, pz, pw, pd, sx > 0 ? "e" : "w", wy, 4, 0.09, 0.16, { kind: fl === 0 ? 1 : 0, frame: MP.c });
    }
    orielBay(B, px + sx * 0.31, y0 + ST + 0.02, pz + 0.08, sx > 0 ? HP : -HP, 0.28, 0.28, 0.095, MP, R, false, MP.c);
    // Steep blue-slate hip/mansard roof + gilded cresting + front lucarne dormer
    B.hip(px, top, pz, pw + 0.02, 0.44, pd + 0.02, { ...R, ridge0: 0.22, e: 0.045 });
    B.mid(() => {
      B.box(px, top + 0.44, pz, 0.26, 0.036, 0.26, { ...R, c: tone(R.c, 0.85) });
      // Gilded crown railing around pavilion deck
      for (const qx of [-0.14, 0.14]) B.box(px + qx, top + 0.47, pz, 0.014, 0.045, 0.28, G);
      for (const qz of [-0.14, 0.14]) B.box(px, top + 0.47, pz + qz, 0.28, 0.045, 0.014, G);
      for (const qx of [-0.14, 0.14]) for (const qz of [-0.14, 0.14]) finial(B, px + qx, top + 0.48, pz + qz, 0.11, GOLD);
    });
    dormer(B, px, top + 0.10, pz + 0.56, 0, 0.19, 0.14, 0.11, 0.20, MP, R, 1, MP);
  }

  // Twin TALL Gothic Clock/Bell Spire Towers flanking the central portal!
  for (const sx of [-1, 1]) {
    const tx = sx * 0.43, tz = -0.34, tw = 0.34, th = 1.38;
    B.at(tx, 0, tz, 0, () => {
      B.box(0, -0.35, 0, tw + 0.06, th + 0.35, tw + 0.06, { ...M2, skip: "b" });
      B.box(0, y0, 0, tw, th - y0, tw, { ...MP, skip: "tb" });
      B.mid(() => {
        for (const cy of [y0 + ST, y0 + ST * 2, th - 0.30, th - 0.02]) B.box(0, cy, 0, tw + 0.05, 0.032, tw + 0.05, { ...MP, bottom: 1 });
        // Clock dials on front & outer flank
        for (const [cyaw, ox, oz] of [[0, 0, tw / 2 + 0.008], [sx > 0 ? HP : -HP, sx * (tw / 2 + 0.008), 0]]) {
          B.at(ox, th - 0.16, oz, cyaw, () => {
            const cr = 0.095, n = B.lod ? 8 : 12;
            const p = []; for (let i = 0; i < n; i++) { const a = TAU * i / n; p.push([sin(a) * cr, cos(a) * cr, 0.010]); }
            B.poly(p.reverse(), { m: M.GLOW, c: "#f4ead0", ao: 1 });
            B.ring(0, 0, 0.011, cr, 0.012, n, { ...G, up: 1 });
            B.fine(() => {
              B.box(0, 0, 0.016, 0.010, cr * 0.65, 0.006, MTL(IRON));
              B.bar([0, 0, 0.016], [cr * 0.48, cr * 0.15, 0.016], 0.009, MTL(IRON));
            });
          });
        }
        // Louvered lancet belfry openings above clock
        for (const side of "snew") B.on(0, 0, tw, tw, side, 0, th - 0.56, () => B.window(0.11, 0.22, { kind: 1, frame: MP.c, glass: "#2d3b4e", sill: 0 }));
      });
      // 4 slender openwork corner pinnacles
      if (B.lod < 2) {
        for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
          pinnacle(B, cx * (tw / 2 - 0.01), th, cz * (tw / 2 - 0.01), 0.068, 0.36, { ...MP, gold: 1 });
        }
      }
      // Soaring 8-sided pale stone spire studded with gilded crockets & tall gilded finial!
      prism(B, B.lod === 2 ? 4 : 8, [[0.145, th], [0.068, th + 0.46], [0, th + 0.84]], MP);
      B.fine(() => {
        for (let k = 1; k < 6; k++) {
          const t = k / 6, qr = 0.145 * (1 - t) * 1.06, qy = th + 0.84 * t;
          for (let i = 0; i < 4; i++) {
            const a = i * HP + PI / 4;
            B.box(sin(a) * qr, qy, cos(a) * qr, 0.020, 0.022, 0.020, G);
          }
        }
      });
      finial(B, 0, th + 0.82, 0, 0.22, GOLD);
      // Royal blue & crimson heraldic banners & upper pennants
      banner(B, 0, y0 + ST * 2.55, tw / 2 + 0.01, 0, 0.13, 0.38, sx < 0 ? ROYAL : CRIMSON, GOLD, true);
      poleFlag(B, sx * 0.02, th + 0.56, 0, 0.22, 0.28, 0.11, sx < 0 ? ROYAL : CRIMSON, sx > 0 ? PI * 0.78 : PI * 0.22, GOLD);
    });
  }

  // Sweeping DOUBLE-FLIGHT CURVED STONE PERRON STAIRCASE embracing arched portal & tiered fountain!
  const ly = 0.42;
  B.box(0, y0, 0.08, 0.56, ly - y0, 0.34, { ...MP, skip: "b" });
  B.box(0, ly - 0.02, 0.08, 0.60, 0.035, 0.38, { ...MP, c: tone(MP.c, 1.03), bottom: 1 });
  // Dark arched grotto entrance portal beneath perron landing
  B.at(0, y0, 0.252, 0, () => {
    B.door(0.20, 0.24, { c: "#1e1a18", frame: MP.c });
    banner(B, -0.20, ly - y0 - 0.04, 0.015, 0, 0.10, 0.25, ROYAL, GOLD, true);
    banner(B, 0.20, ly - y0 - 0.04, 0.015, 0, 0.10, 0.25, CRIMSON, GOLD, true);
  });
  balustrade(B, 0, ly, 0.24, 0.56, 0, 0.10, MP, 1, false);
  // Central main entrance doors atop perron
  B.at(0, ly, -0.10, 0, () => B.door(0.22, 0.28, { c: "#4e3422", frame: MP.c }));
  // Two graceful curved arms descending left (-x) and right (+x) around the central fountain!
  if (B.lod < 2) {
    const nSteps = B.lod ? 6 : 9;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < nSteps; i++) {
        const f = i / (nSteps - 1);
        const ang = f * PI * 0.72;
        const rad = 0.42;
        const cx = sx * (0.14 + sin(ang) * rad);
        const cz = 0.28 + (1 - cos(ang)) * rad * 0.85;
        const sy = y0 + (ly - y0) * (1 - f);
        B.at(cx, y0, cz, sx * (-ang), () => {
          B.box(0, 0, 0, 0.18, sy - y0, 0.11, { ...MP, skip: "b" });
          B.box(sx * 0.085, sy - y0, 0, 0.036, 0.11, 0.11, { ...MP, c: tone(MP.c, 1.04), skip: "b" });
        });
      }
      B.box(sx * 0.44, y0, 0.72, 0.11, 0.18, 0.11, MP);
      finial(B, sx * 0.44, y0 + 0.18, 0.72, 0.08, GOLD);
    }
  } else {
    for (const sx of [-1, 1]) B.box(sx * 0.36, y0, 0.30, 0.20, (ly - y0) * 0.55, 0.36, { ...MP, skip: "b" });
  }

  // Grand tiered central water fountain embraced by perron staircase
  fountainTiered(B, 0, y0 - 0.03, 0.72, 0.24, 2, MP, true);

  // Symmetrical hedged parterre gardens with marble fountains/statues & Italian cypress trees
  for (const sx of [-1, 1]) {
    const gx = sx * 0.92;
    if (B.lod < 2) {
      gardenParterre(B, gx, 0.045, 0.62, 0.56, 0.34, sx < 0 ? "#c85266" : "#4f86b8", true);
      gardenParterre(B, gx, 0.045, 1.02, 0.56, 0.28, "#e6b850", false);
      fountainTiered(B, gx, 0.045, 0.82, 0.11, 1, MP, false);
      cypress(B, sx * 1.24, 0.045, 0.44, 0.052, 0.28, "#315828", false);
      cypress(B, sx * 1.24, 0.045, 1.14, 0.052, 0.28, "#315828", false);
    } else {
      B.box(gx, 0.045, 0.82, 0.58, 0.068, 0.66, { ...LEF("#466e34"), skip: "b" });
    }
  }

  // Enclosed balustraded wall + gilded iron fence + central double gilded gates + grand approach stairs
  const wallY = 0.045, wallH = 0.16;
  const gWall = (x, z, len, yaw) => B.at(x, wallY, z, yaw, () => {
    B.box(0, -0.06, 0, len, wallH + 0.06, 0.085, { ...M2, skip: "b" });
    if (B.lod < 2) {
      B.box(0, wallH, 0, len + 0.02, 0.026, 0.105, MP);
      const n = Math.max(3, Math.round(len / 0.10));
      B.box(0, wallH + 0.11, 0, len, 0.012, 0.012, G);
      for (let i = 0; i < n; i++) {
        const u = -len / 2 + 0.05 + i * (len - 0.10) / (n - 1);
        B.box(u, wallH + 0.026, 0, 0.009, 0.10, 0.009, MTL(IRON));
      }
    }
  });
  gWall(-0.84, 1.30, 0.96, 0);
  gWall(0.84, 1.30, 0.96, 0);
  gWall(-1.32, 0.40, 1.78, HP);
  gWall(1.32, 0.40, 1.78, HP);

  // Grand front gate piers w/ gilded lanterns & double gilded iron gate
  for (const sx of [-1, 1]) {
    const px = sx * 0.36;
    B.box(px, -0.02, 1.30, 0.16, 0.40, 0.16, { ...MP, skip: "b" });
    if (B.lod < 2) {
      B.box(px, 0.38, 1.30, 0.19, 0.036, 0.19, MP);
      wallLamp(B, px, 0.42, 1.30, { r: 2.6, k: 0.78, stand: 1, s: 1.25 });
    }
  }
  ironGate(B, 0, 0.045, 1.30, 0.56, 0.32, 0, true);
  // Wide front approach steps
  if (B.lod < 2) {
    for (let i = 0; i < 3; i++) B.box(0, -0.02, 1.34 + i * 0.036, 0.72 + i * 0.06, 0.085 - i * 0.022, 0.044, { ...MP, skip: "b" });
  } else {
    B.box(0, -0.02, 1.37, 0.80, 0.065, 0.11, { ...MP, skip: "b" });
  }
  B.light(0, 0.52, 0.48, 3.8, 0.85, 0);
}

export const MANOR = {
  manor(B, l = 1) {
    const lv = Math.max(1, Math.min(5, l | 0));
    if (lv === 1) return manorLv1(B);
    if (lv === 2) return manorLv2(B);
    if (lv === 3) return manorLv3(B);
    if (lv === 4) return manorLv4(B);
    return manorLv5(B);
  }
};

BIG.manor = MANOR.manor;

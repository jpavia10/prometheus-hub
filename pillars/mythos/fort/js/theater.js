/* CF-CIVIC-10: Theater (5x5, canonical steps 1, 3, 5) — grounded in Neon detail plates theater-lv1/3/5.svg.
   L1-L2: Open-air trestle players' yard with stone-pier stage, painted castle backdrop roller-winch,
          striped cloth canopy, bunting, prop trunk, backstage pavilion tents, and split-log yard benches.
   L3-L4: Elizabethan polygonal "Wooden O" amphitheater with half-timbered galleries, stepped pit seating,
          exterior covered staircases, 3-storey tiring-house stage, twin hoist cranes with pulley sheaves,
          hemp cables & counterweight, and octagonal bell/pennon turret (L4 adds ashlar lower arcade,
          slate roof, twin flanking turrets, crimson stage drapery swags & braziers).
   L5:    Monumental marble opera rotunda & 3-tier arched colonnaded amphitheater bowl with gilded ribbed dome,
          lantern cupola, winged-victory finial, twin gilded-cupola pavilions, Corinthian portico with glowing
          interior chandeliers, crimson velvet drapery swags, curved interior box tiers, niche statues,
          corner flaming bronze braziers & brass fly-rigging capstans.
   Invariants:
   - Strictly within FOOT.theater (5x5 -> |x|,|z| <= 2.45) across l=1..5 and LOD 0/1/2.
   - WORK.theater actor positions ([-0.4, 0.35], [0.35, 0.3], [0.65, 0.3]) remain clear on floor y <= 0.052.
   - B.room(...) exposes 1-floor (L1-L2) / 2-floor (L3-L5) cutaway interior in the north tiring-house zone.
   - Every architectural sub-part physically connects to its support down to ground (looseCount === 0).
   - No unmatched eave tags so Crafted/site.js staged construction decomposes cleanly. */
import { BIG } from "./big.js";
import { MAT as M, tone } from "./build.js";

const PI = Math.PI, TAU = PI * 2, HP = PI / 2;
const OAK = "#6f4e32", DARKW = "#4a3320", TIM = "#855f3c", PLANK = "#a47c4f";
const PLASTER = "#e7dcc1", ASHLAR = "#cbc0a8", ASHDARK = "#9d927e", RUBBLE = "#a89d87";
const MARBLE = "#e6dfd0", MARBD = "#cdc4b2", FLAG = "#a49a88", SOIL = "#8c7654";
const THATCH = "#ba9856", TILE = "#8d4732", SLATE = "#525e6b", COPPER = "#5c9985";
const CRIMSON = "#8f242c", CRIMDARK = "#6b1920", ROYAL = "#284c6c", GOLD = "#e0b34c", BRASS = "#c49440", IRON = "#424246";
const CANVAS = "#ece2ca", ROPE = "#c7a96d", GLOW_WARM = "#ffcf76";

const W_OAK = { m: M.PLANK, c: OAK };
const W_DARK = { m: M.PLANK, c: DARKW };
const W_PLK = { m: M.PLANK, c: PLANK };
const W_TIM = { m: M.PLANK, c: TIM };
const S_RUB = { m: M.RUBBLE, c: RUBBLE };
const S_ASH = { m: M.ASHLAR, c: ASHLAR };
const S_ASHD = { m: M.ASHLAR, c: ASHDARK };
const S_MARB = { m: M.MARBLE, c: MARBLE };
const S_MARBD = { m: M.MARBLE, c: MARBD };
const S_FLAG = { m: M.FLAG, c: FLAG };
const M_FE = { m: M.METAL, c: IRON };
const M_BR = { m: M.METAL, c: BRASS };
const M_GD = { m: M.METAL, c: GOLD };
const M_CP = { m: M.METAL, c: COPPER };
const C_RED = { m: M.CLOTH, c: CRIMSON };
const C_REDD = { m: M.CLOTH, c: CRIMDARK };
const C_BLU = { m: M.CLOTH, c: ROYAL };
const C_WHT = { m: M.CLOTH, c: CANVAS };
const C_GLD = { m: M.CLOTH, c: "#d9a944" };
const C_ROP = { m: M.CLOTH, c: ROPE };
const GLOW = { m: M.GLOW, c: GLOW_WARM };

/* Helper: double-sided CCW quad so hanging cloths & banners have proper normals both sides */
const clothQuad = (B, a, b, c, d, mat) => {
  B.poly([a, b, c, d], { ...mat, ao: 1 });
  B.poly([d, c, b, a], { ...mat, ao: .92 });
};

/* Helper: solid base ground court (always connected at y <= 0.05) */
const court = (B, w, d, mat, h = 0.048) => {
  B.box(0, -0.02, 0, w, h + 0.02, d, { ...mat, skip: "b" });
};

/* Helper: hanging glowing lantern physically linked to ceiling/beam at (x, yTop, z) */
const hangLantern = (B, x, yTop, z, drop = 0.14, k = 0.72) => {
  const y = yTop - drop;
  B.fine(() => {
    B.bar([x, yTop + 0.01, z], [x, y + 0.052, z], 0.010, M_FE);
    boxB(B, x, y + 0.048, z, 0.062, 0.016, 0.062, { ...M_FE, taper: 0.014 });
    boxB(B, x, y, z, 0.046, 0.050, 0.046, GLOW);
    boxB(B, x, y - 0.012, z, 0.058, 0.014, 0.058, M_FE);
  });
  B.light(x, y + 0.02, z, 2.2, k);
};

/* Helper: iron brazier on stone/marble pedestal with real flame + night light */
const boxB = (B, x, y, z, w, h, d, o) => B.box(x, y, z, w, h, d, { ...o, bottom: 1 });
const brazier = (B, x, y0, z, h = 0.24, marble = 0, flameK = 0.65) => {
  const P = marble ? S_MARB : S_ASH;
  boxB(B, x, y0 - 0.004, z, 0.16, 0.054, 0.16, P);
  boxB(B, x, y0 + 0.048, z, 0.115, h - 0.072, 0.115, { ...P, taper: 0.01 });
  boxB(B, x, y0 + h - 0.030, z, 0.155, 0.034, 0.155, P);
  B.lathe(x, z, [[0.036, y0 + h - 0.004], [0.088, y0 + h + 0.042], [0.098, y0 + h + 0.092], [0.074, y0 + h + 0.096]], B.lod ? 6 : 8, marble ? M_BR : M_FE);
  B.fine(() => {
    B.blob(x, y0 + h + 0.082, z, 0.054, { m: M.GLOW, c: "#ff7e2a", sq: 0.65, seed: x * 7 + z });
  });
  B.flame(x, y0 + h + 0.105, z, flameK);
  B.light(x, y0 + h + 0.18, z, 2.8, 0.55, 1);
};

/* Helper: classical fluted column with square plinth & molded capital */
const column = (B, x, y0, z, h, r, mat = S_MARB, capMat = mat) => {
  const bh = Math.min(0.055, h * 0.10);
  boxB(B, x, y0 - 0.004, z, r * 2.8, bh + 0.004, r * 2.8, capMat);
  B.cyl(x, y0 + bh - 0.002, z, r, h - bh * 2 + 0.004, B.lod ? 6 : 8, { ...mat, r2: r * 0.88 });
  boxB(B, x, y0 + h - bh, z, r * 2.9, bh + 0.006, r * 2.9, capMat);
};

/* Helper: working mechanical roller-winch / geared capstan drum (strictly connected) */
const winchDrum = (B, x, y, z, w, r, matFrame = W_DARK, matDrum = W_OAK, matMetal = M_FE, ropeTopY = 0) => {
  boxB(B, x - w / 2 - 0.02, y - 0.004, z, 0.045, 0.225, 0.065, matFrame);
  boxB(B, x + w / 2 + 0.02, y - 0.004, z, 0.045, 0.225, 0.065, matFrame);
  boxB(B, x, y - 0.004, z, w + 0.09, 0.032, 0.075, matFrame);
  B.bar([x - w / 2 - 0.04, y + 0.17, z], [x + w / 2 + 0.08, y + 0.17, z], 0.024, matMetal);
  B.at(x, y + 0.17, z, HP, () => {
    B.lathe(0, 0, [[r, -w / 2], [r, w / 2]], B.lod ? 6 : 8, matDrum);
  });
  B.fine(() => {
    /* Spoked handwheel touching the axle end */
    const wx = x + w / 2 + 0.072;
    B.at(wx, y + 0.17, z, HP, () => {
      B.ring(0, 0, 0, r * 1.45, 0.012, 8, { ...matMetal, up: 1 });
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 4;
        B.bar([Math.cos(a) * r * 1.45, 0, Math.sin(a) * r * 1.45], [-Math.cos(a) * r * 1.45, 0, -Math.sin(a) * r * 1.45], 0.010, matMetal);
      }
    });
    if (ropeTopY > y + 0.24) {
      for (const s of [-0.30, 0.30]) {
        const rx = x + s * w;
        B.bar([rx, y + 0.17, z], [rx, ropeTopY, z], 0.011, C_ROP);
        B.lathe(rx, z, [[0.032, ropeTopY - 0.018], [0.032, ropeTopY + 0.018]], 6, matMetal);
      }
    }
  });
};

/* Helper: theatrical mask-and-drum prop chest */
const propChest = (B, x, y, z, yaw = 0.2) => B.at(x, y, z, yaw, () => {
  boxB(B, 0, -0.004, 0, 0.38, 0.174, 0.22, W_OAK);
  B.fine(() => {
    for (const s of [-0.14, 0, 0.14]) boxB(B, s, 0, 0.112, 0.020, 0.17, 0.010, M_FE);
    /* Open lid hinged back cleanly onto top rear edge */
    boxB(B, 0, 0.168, -0.098, 0.38, 0.13, 0.026, W_DARK);
    /* Comedy & tragedy masks resting inside top */
    B.blob(-0.08, 0.180, 0.02, 0.044, { m: M.PLASTER, c: "#f2e5c6", sq: 0.78, bump: 0.04, seed: 2 });
    B.blob(0.02, 0.180, 0.02, 0.042, { m: M.PLASTER, c: "#cfc2a8", sq: 0.78, bump: 0.04, seed: 5 });
    /* Lute leaning against chest */
    B.blob(0.11, 0.16, 0.0, 0.050, { m: M.PLANK, c: "#b57e46", sq: 0.72, seed: 9 });
    B.bar([0.11, 0.16, 0.0], [0.16, 0.31, -0.04], 0.018, W_PLK);
    /* Drum seated on ground beside chest */
    B.lathe(0.30, 0.04, [[0.095, -0.004], [0.102, 0.075], [0.095, 0.148]], 8, { m: M.CLOTH, c: "#d9c89f" });
    B.ring(0.30, 0.032, 0.04, 0.100, 0.009, 8, M_FE);
    B.ring(0.30, 0.116, 0.04, 0.100, 0.009, 8, M_FE);
  });
});

/* Helper: backstage peaked canvas pavilion tent (all poles & finial grounded) */
const pavilionTent = (B, x, y, z, w, d, h = 0.88, stripeMat = C_RED) => {
  const hw = w / 2, hd = d / 2, eave = y + h * 0.62, top = y + h;
  boxB(B, x, y - 0.004, z, w, h * 0.62 + 0.008, d, C_WHT);
  const P = [[-hw - 0.04, eave, hd + 0.04], [hw + 0.04, eave, hd + 0.04], [hw + 0.04, eave, -hd - 0.04], [-hw - 0.04, eave, -hd - 0.04]];
  for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[(i + 1) % 4];
    B.poly([[x + a[0], a[1], z + a[2]], [x + b[0], b[1], z + b[2]], [x, top, z]], i % 2 ? C_WHT : stripeMat);
  }
  B.fine(() => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.bar([x + sx * hw, y - 0.004, z + sz * hd], [x + sx * hw, eave + 0.01, z + sz * hd], 0.018, W_DARK);
    }
    /* Tent doorway flap */
    clothQuad(B, [x - 0.16, y, z + hd + 0.012], [x + 0.16, y, z + hd + 0.012], [x + 0.14, y + 0.42, z + hd + 0.012], [x - 0.14, y + 0.42, z + hd + 0.012], stripeMat);
    B.bar([x, top - 0.04, z], [x, top + 0.24, z], 0.015, W_DARK);
    clothQuad(B, [x, top + 0.23, z], [x + 0.24, top + 0.17, z], [x, top + 0.11, z], [x, top + 0.17, z], stripeMat);
  });
};

/* Helper: rustic split-log bench anchored to court floor */
const logBench = (B, x, y, z, len, yaw) => B.at(x, y, z, yaw, () => {
  boxB(B, 0, 0.10, 0, len, 0.056, 0.135, W_PLK);
  for (const s of [-0.36, 0.36]) boxB(B, s * len, -0.004, 0, 0.08, 0.110, 0.125, W_DARK);
});

/* Helper: post-and-rail timber enclosure along segment */
const fenceRun = (B, x0, z0, x1, z1, posts, y = 0.048) => {
  for (let i = 0; i <= posts; i++) {
    const t = i / posts, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    boxB(B, x, y - 0.004, z, 0.075, 0.35, 0.075, W_OAK);
  }
  B.bar([x0, y + 0.13, z0], [x1, y + 0.13, z1], 0.034, W_TIM);
  B.bar([x0, y + 0.27, z0], [x1, y + 0.27, z1], 0.034, W_TIM);
};

/* Helper: polygonal prism wall ring between inner/outer radii */
const ringWall = (B, N, rOut, rIn, y0, y1, matOut, matIn, openIdx = -1) => {
  for (let i = 0; i < N; i++) {
    if (i === openIdx) continue;
    const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
    const ox0 = Math.sin(a0) * rOut, oz0 = Math.cos(a0) * rOut;
    const ox1 = Math.sin(a1) * rOut, oz1 = Math.cos(a1) * rOut;
    const ix0 = Math.sin(a0) * rIn, iz0 = Math.cos(a0) * rIn;
    const ix1 = Math.sin(a1) * rIn, iz1 = Math.cos(a1) * rIn;
    B.poly([[ox0, y0, oz0], [ox1, y0, oz1], [ox1, y1, oz1], [ox0, y1, oz0]], { ...matOut, ao: 1 });
    if (matIn) B.poly([[ix1, y0, iz1], [ix0, y0, iz0], [ix0, y1, iz0], [ix1, y1, iz1]], { ...matIn, ao: 0.85 });
    B.poly([[ox0, y1, oz0], [ox1, y1, oz1], [ix1, y1, iz1], [ix0, y1, iz0]], { ...matOut, ao: 0.9 });
  }
};

/* Helper: sloped polygonal gallery ring roof */
const ringRoof = (B, N, rOut, rIn, yEave, yRidge, mat, skipSet = null) => {
  const rMid = (rOut + rIn) * 0.52;
  for (let i = 0; i < N; i++) {
    if (skipSet && skipSet.has(i)) continue;
    const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
    const ox0 = Math.sin(a0) * rOut, oz0 = Math.cos(a0) * rOut;
    const ox1 = Math.sin(a1) * rOut, oz1 = Math.cos(a1) * rOut;
    const mx0 = Math.sin(a0) * rMid, mz0 = Math.cos(a0) * rMid;
    const mx1 = Math.sin(a1) * rMid, mz1 = Math.cos(a1) * rMid;
    const ix0 = Math.sin(a0) * rIn, iz0 = Math.cos(a0) * rIn;
    const ix1 = Math.sin(a1) * rIn, iz1 = Math.cos(a1) * rIn;
    B.poly([[ox0, yEave, oz0], [ox1, yEave, oz1], [mx1, yRidge, mz1], [mx0, yRidge, mz0]], { ...mat, ao: 1 });
    B.poly([[mx0, yRidge, mz0], [mx1, yRidge, mz1], [ix1, yEave, iz1], [ix0, yEave, iz0]], { ...mat, c: tone(mat.c, 0.88), ao: 0.86 });
  }
};

/* ---------- L1-L2: Rustic Trestle Players' Yard (theater-lv1.svg) ---------- */
function trestleYard(B, l) {
  const L2 = l >= 2, floorY = 0.048;
  court(B, 4.80, 4.80, L2 ? S_FLAG : { m: M.SOIL, c: SOIL }, floorY);
  if (B.lod < 2) {
    boxB(B, 0, floorY - 0.002, 0.55, 2.34, 0.004, 1.48, { m: M.FLAG, c: "#9a907d" });
    boxB(B, 0, floorY - 0.002, 1.72, 1.00, 0.004, 1.12, { m: M.FLAG, c: "#a69c88" });
  }

  /* Post-and-rail timber enclosure with wide south entrance gap */
  if (B.lod < 2) {
    fenceRun(B, -2.28, 2.24, -0.68, 2.24, 3, floorY);
    fenceRun(B, 0.68, 2.24, 2.28, 2.24, 3, floorY);
    fenceRun(B, -2.28, -2.22, -2.28, 2.24, 6, floorY);
    fenceRun(B, 2.28, -2.22, 2.28, 2.24, 6, floorY);
    fenceRun(B, -2.28, -2.22, 2.28, -2.22, 6, floorY);
    for (const s of [-1, 1]) {
      boxB(B, s * 0.66, floorY - 0.004, 2.24, 0.12, 0.94, 0.12, W_DARK);
      B.bar([s * 0.66, floorY + 0.86, 2.24], [s * 0.44, floorY + 0.86, 2.24], 0.028, M_FE);
      hangLantern(B, s * 0.46, floorY + 0.86, 2.24, 0.14, 0.65);
    }
    /* Arch beam linking the gate posts for authentic entry frame */
    boxB(B, 0, floorY + 0.90, 2.24, 1.44, 0.08, 0.12, W_OAK);
    B.fine(() => {
      for (const s of [-1, 1]) B.bar([s * 0.66, floorY + 0.66, 2.24], [s * 0.40, floorY + 0.91, 2.24], 0.026, W_TIM);
    });
  } else {
    boxB(B, -1.5, floorY, 2.24, 1.6, 0.30, 0.08, W_OAK);
    boxB(B, 1.5, floorY, 2.24, 1.6, 0.30, 0.08, W_OAK);
  }

  /* Raised upstage timber trestle stage (z in [-1.14, -0.18]) — strictly NORTH of WORK.theater (z >= 0.30) */
  const sw = 2.90, sd = 0.96, sz = -0.66, sy = floorY + 0.24;
  boxB(B, 0, floorY - 0.004, sz, sw, 0.244, sd, { ...W_DARK, top: W_PLK });
  for (const x of [-1.28, -0.64, 0, 0.64, 1.28]) {
    boxB(B, x, floorY - 0.004, sz + sd / 2 - 0.05, 0.22, 0.244, 0.20, S_RUB);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      boxB(B, s * (sw / 2 + 0.11 + i * 0.11), floorY - 0.004, sz + 0.16, 0.125, 0.244 - i * 0.075, 0.38, W_PLK);
    }
  }
  B.mid(() => {
    for (let i = 0; i < 8; i++) {
      const x = -1.32 + i * 0.377;
      boxB(B, x, floorY + 0.02, sz + sd / 2 + 0.006, 0.36, 0.21, 0.016, i % 2 ? C_RED : C_GLD);
    }
    /* Front stage plank seams & timber skirting */
    boxB(B, 0, sy - 0.025, sz + sd / 2 + 0.010, sw + 0.04, 0.030, 0.022, W_DARK);
  });

  /* Four sturdy corner canopy posts with diagonal knee braces */
  const cyTop = sy + 1.38;
  for (const sx of [-1, 1]) for (const szp of [-1, 1]) {
    const px = sx * 1.34, pz = sz + szp * 0.42;
    boxB(B, px, sy - 0.01, pz, 0.11, cyTop - sy + 0.16, 0.11, W_DARK);
    B.fine(() => {
      B.bar([px, cyTop - 0.28, pz], [px - sx * 0.28, cyTop - 0.02, pz], 0.030, W_TIM);
      B.bar([px, cyTop - 0.26, pz], [px, cyTop - 0.02, pz - szp * 0.26], 0.030, W_TIM);
    });
  }

  /* Striped colorful cloth stage canopy sloping rearwards (resting directly on top beams) */
  boxB(B, 0, cyTop + 0.11, sz + 0.44, 3.08, 0.07, 0.09, W_DARK);
  boxB(B, 0, cyTop - 0.05, sz - 0.44, 3.08, 0.07, 0.09, W_DARK);
  const nStr = B.lod === 2 ? 4 : 9;
  for (let i = 0; i < nStr; i++) {
    const x0 = -1.52 + (3.04 * i) / nStr, x1 = -1.52 + (3.04 * (i + 1)) / nStr;
    const mat = [C_RED, C_WHT, C_BLU, C_GLD][i % 4];
    clothQuad(B, [x0, cyTop + 0.17, sz + 0.58], [x1, cyTop + 0.17, sz + 0.58], [x1, cyTop - 0.02, sz - 0.58], [x0, cyTop - 0.02, sz - 0.58], mat);
    if (B.lod < 2) {
      clothQuad(B, [x0, cyTop + 0.02, sz + 0.58], [x1, cyTop + 0.02, sz + 0.58], [x1, cyTop + 0.17, sz + 0.58], [x0, cyTop + 0.17, sz + 0.58], mat);
    }
  }
  /* Side purlins connecting front and back canopy beams to posts */
  B.mid(() => {
    for (const s of [-1, 1]) {
      B.bar([s * 1.34, cyTop + 0.14, sz + 0.44], [s * 1.34, cyTop - 0.02, sz - 0.44], 0.052, W_OAK);
    }
  });

  /* Painted castle backdrop curtain spanning FULL post-to-post width (-1.34..+1.34) */
  const bz = sz - 0.42;
  boxB(B, 0, sy + 1.15, bz, 2.74, 0.06, 0.06, W_OAK);
  B.poly([[-1.30, sy, bz + 0.02], [1.30, sy, bz + 0.02], [1.30, sy + 1.16, bz + 0.02], [-1.30, sy + 1.16, bz + 0.02]], { m: M.CLOTH, c: "#6c879f", ao: 1 });
  B.poly([[1.30, sy, bz - 0.02], [-1.30, sy, bz - 0.02], [-1.30, sy + 1.16, bz - 0.02], [1.30, sy + 1.16, bz - 0.02]], { m: M.CLOTH, c: "#8f7a58", ao: 0.9 });
  B.mid(() => {
    B.poly([[-0.60, sy + 0.04, bz + 0.024], [0.60, sy + 0.04, bz + 0.024], [0.60, sy + 0.56, bz + 0.024], [-0.60, sy + 0.56, bz + 0.024]], { m: M.CLOTH, c: "#c9beaa" });
    for (const tx of [-0.48, 0, 0.48]) {
      const th = tx === 0 ? 0.90 : 0.74;
      B.poly([[tx - 0.14, sy + 0.54, bz + 0.026], [tx + 0.14, sy + 0.54, bz + 0.026], [tx + 0.14, sy + th, bz + 0.026], [tx - 0.14, sy + th, bz + 0.026]], { m: M.CLOTH, c: "#d5cbb8" });
      B.poly([[tx - 0.17, sy + th, bz + 0.028], [tx + 0.17, sy + th, bz + 0.028], [tx, sy + th + 0.20, bz + 0.028]], C_RED);
    }
    B.poly([[-0.12, sy + 0.04, bz + 0.028], [0.12, sy + 0.04, bz + 0.028], [0.12, sy + 0.34, bz + 0.028], [-0.12, sy + 0.34, bz + 0.028]], W_DARK);
    B.poly([[-0.06, sy + 0.66, bz + 0.030], [0.06, sy + 0.66, bz + 0.030], [0.06, sy + 0.78, bz + 0.030], [-0.06, sy + 0.78, bz + 0.030]], C_GLD);
  });

  /* WORKING backdrop roller-winch anchored beside stage right post, ropes hitting batten */
  winchDrum(B, 1.04, sy, bz + 0.12, 0.36, 0.056, W_DARK, W_OAK, M_FE, sy + 1.18);
  B.fine(() => {
    /* Bracket tying winch ropes to top batten beam */
    B.bar([0.92, sy + 1.18, bz], [0.92, sy + 1.18, bz + 0.12], 0.018, W_DARK);
    B.bar([1.15, sy + 1.18, bz], [1.15, sy + 1.18, bz + 0.12], 0.018, W_DARK);
  });

  /* Stage hanging lanterns physically anchored to front canopy beam */
  hangLantern(B, -1.16, cyTop + 0.14, sz + 0.44, 0.20, 0.90);
  hangLantern(B, 1.16, cyTop + 0.14, sz + 0.44, 0.20, 0.90);
  /* Festive bunting ropes anchored strictly from canopy posts to fence corner posts */
  B.fine(() => {
    for (const s of [-1, 1]) {
      const pA = [s * 1.34, cyTop + 0.08, sz + 0.42];
      const pB = [s * 2.28, floorY + 0.34, 0.72];
      B.bar(pA, pB, 0.010, C_ROP);
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const bx = pA[0] + (pB[0] - pA[0]) * t;
        const by = pA[1] + (pB[1] - pA[1]) * t;
        const bz0 = pA[2] + (pB[2] - pA[2]) * t;
        const mat = [C_RED, C_GLD, C_BLU, C_WHT][i % 4];
        clothQuad(B, [bx - 0.055, by + 0.01, bz0], [bx + 0.055, by + 0.01, bz0], [bx, by - 0.15, bz0], [bx - 0.005, by - 0.14, bz0], mat);
      }
    }
  });

  /* Backstage white pavilion tent(s) */
  if (L2) {
    pavilionTent(B, -0.78, floorY, -1.62, 1.24, 0.86, 0.84, C_BLU);
    pavilionTent(B, 0.78, floorY, -1.62, 1.24, 0.86, 0.84, C_RED);
    /* L2 timber side spectator boxes with pitched tile awnings */
    for (const s of [-1, 1]) {
      boxB(B, s * 1.98, floorY - 0.004, 0.55, 0.48, 0.484, 1.56, W_OAK);
      boxB(B, s * 1.98, floorY + 0.48, 0.55, 0.52, 0.05, 1.62, W_DARK);
      for (const zp of [-0.15, 0.55, 1.25]) {
        boxB(B, s * 1.78, floorY + 0.52, zp, 0.06, 0.64, 0.06, W_DARK);
        boxB(B, s * 2.18, floorY + 0.52, zp, 0.06, 0.78, 0.06, W_DARK);
      }
      const xIn = s * 1.66, xOut = s * 2.28;
      B.poly(s > 0
        ? [[xIn, floorY + 1.12, 1.42], [xOut, floorY + 1.28, 1.42], [xOut, floorY + 1.28, -0.32], [xIn, floorY + 1.12, -0.32]]
        : [[xOut, floorY + 1.28, 1.42], [xIn, floorY + 1.12, 1.42], [xIn, floorY + 1.12, -0.32], [xOut, floorY + 1.28, -0.32]],
        { m: M.TILE, c: TILE, ao: 1 });
      boxB(B, s * 2.18, floorY + 0.52, 0.55, 0.045, 0.74, 1.54, W_PLK);
      brazier(B, s * 1.56, floorY, 1.24, 0.22, 0, 0.62);
    }
    winchDrum(B, -1.04, sy, bz + 0.12, 0.34, 0.052, W_DARK, W_PLK, M_BR, sy + 1.18);
    B.fine(() => {
      B.bar([-0.92, sy + 1.18, bz], [-0.92, sy + 1.18, bz + 0.12], 0.018, W_DARK);
      B.bar([-1.15, sy + 1.18, bz], [-1.15, sy + 1.18, bz + 0.12], 0.018, W_DARK);
    });
  } else {
    pavilionTent(B, 0, floorY, -1.64, 1.72, 0.88, 0.88, C_RED);
    brazier(B, -1.56, floorY, 1.24, 0.22, 0, 0.55);
    brazier(B, 1.56, floorY, 1.24, 0.22, 0, 0.55);
  }

  /* Split-log audience benches well south of WORK.theater (z >= 1.02) */
  if (B.lod < 2) {
    for (const [bx, bz0, yaw] of [
      [-1.08, 1.12, 0.32], [0, 1.24, 0], [1.08, 1.12, -0.32],
      [-1.20, 1.64, 0.26], [1.20, 1.64, -0.26]
    ]) logBench(B, bx, floorY, bz0, 0.90, yaw);
    if (L2) {
      logBench(B, -0.78, floorY, 1.98, 0.74, 0.18);
      logBench(B, 0.78, floorY, 1.98, 0.74, -0.18);
    }
    propChest(B, -1.52, floorY, 0.38, 0.42);
  }
  boxB(B, 1.52, floorY - 0.004, 0.34, 0.22, 0.224, 0.22, W_OAK);
  boxB(B, 1.66, floorY - 0.004, 0.14, 0.16, 0.164, 0.16, W_PLK);
  B.flag(1.34, cyTop + 0.16, sz + 0.42, 0.48, C_RED.c, { w: 0.32, t: 0.18 });
  B.flag(-1.34, cyTop + 0.16, sz + 0.42, 0.48, C_BLU.c, { w: 0.32, t: 0.18 });
  B.light(0, sy + 0.55, sz + 0.45, 3.6, 0.85);
}

/* ---------- L3-L4: Elizabethan Polygonal "Wooden O" Amphitheater (theater-lv3.svg) ---------- */
function woodenO(B, l) {
  const L4 = l >= 4, floorY = 0.048, N = B.lod === 2 ? 8 : 12;
  const rOut = 2.04, rIn = 1.18, h1 = 0.62, h2 = L4 ? 1.32 : 1.18, hRidge = h2 + 0.44;
  court(B, 4.84, 4.84, S_FLAG, floorY);

  /* Polygonal stone plinth & flagged pit floor (clear at y = 0.048 for WORK.theater) */
  B.lathe(0, 0, [[rOut + 0.10, -0.02], [rOut + 0.10, floorY + 0.10], [rOut + 0.04, floorY + 0.12]], N, L4 ? S_ASH : S_RUB);
  B.disc(0, floorY + 0.002, 0, rIn + 0.04, N, L4 ? S_FLAG : { m: M.SOIL, c: "#9a8660" });

  const openS = 0;
  const matLow = L4 ? S_ASH : { m: M.TIMBER, c: PLASTER, bays: 0.34, storey: 0.48 };
  const matUp = { m: M.TIMBER, c: PLASTER, bays: 0.28, storey: 0.46 };
  const matRoof = L4 ? { m: M.SLATE, c: SLATE } : { m: M.THATCH, c: THATCH };

  /* Lower & upper polygonal gallery ring walls */
  ringWall(B, N, rOut, rIn, floorY + 0.10, h1, matLow, { m: M.PLANK, c: "#8a6744" }, openS);
  ringWall(B, N, rOut + 0.06, rIn - 0.04, h1, h2, matUp, { m: M.PLASTER, c: "#dacba9" }, -1);

  /* Steep polygonal gallery roof ring (skip north segment occupied by tiring-house) */
  const northSkip = B.lod === 2 ? new Set([3, 4, 5]) : new Set([5, 6, 7]);
  ringRoof(B, N, rOut + 0.22, rIn - 0.14, h2 - 0.02, hRidge, matRoof, northSkip);

  /* Inner wooden gallery floors, railing balustrades, X-braces, posts & outer windows */
  B.mid(() => {
    for (const fy of [0.38, 0.78]) {
      if (fy >= h2 - 0.12) continue;
      for (let i = 0; i < N; i++) {
        if (i === openS || northSkip.has(i)) continue;
        const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
        const x0 = Math.sin(a0) * (rIn - 0.06), z0 = Math.cos(a0) * (rIn - 0.06);
        const x1 = Math.sin(a1) * (rIn - 0.06), z1 = Math.cos(a1) * (rIn - 0.06);
        B.bar([x0, fy, z0], [x1, fy, z1], 0.036, W_DARK);
        B.bar([x0, fy + 0.14, z0], [x1, fy + 0.14, z1], 0.020, W_OAK);
        boxB(B, x0, floorY - 0.004, z0, 0.06, fy + 0.16 - floorY, 0.06, W_DARK);
        if (B.lod === 0) {
          /* Baluster spindles along gallery rail */
          for (let b = 1; b <= 3; b++) {
            const t = b / 4;
            boxB(B, x0 + (x1 - x0) * t, fy, z0 + (z1 - z0) * t, 0.018, 0.14, 0.018, W_PLK);
          }
        }
      }
    }
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU, am = (a0 + a1) * 0.5;
      const rMid = (rOut + 0.07) * Math.cos(PI / N);
      const wx = Math.sin(am) * rMid, wz = Math.cos(am) * rMid;
      if (i !== openS) {
        B.at(wx, h1 + 0.14, wz, am, () => B.window(0.24, 0.24, { kind: L4 ? 1 : 0 }));
      }
      if (B.lod === 0) {
        const px = Math.sin(a0) * (rOut + 0.06), pz = Math.cos(a0) * (rOut + 0.06);
        boxB(B, px, h1 - 0.02, pz, 0.08, h2 - h1 + 0.04, 0.08, W_DARK);
        boxB(B, px, floorY, pz, 0.08, h1 - floorY, 0.08, { ...(L4 ? S_ASHD : W_DARK) });
        if (i !== openS && !northSkip.has(i)) {
          B.at(wx, floorY + 0.20, wz, am, () => B.window(0.18, 0.22, { kind: L4 ? 1 : 0 }));
          /* Outer horizontal mid-rail beam */
          B.bar([px, h1, pz], [Math.sin(a1) * (rOut + 0.06), h1, Math.cos(a1) * (rOut + 0.06)], 0.042, W_DARK);
          /* Diagonal half-timber X-brace on upper gallery bays */
          if (!L4 || i % 2 === 0) {
            const p0 = [Math.sin(a0) * (rOut + 0.065), h1 + 0.04, Math.cos(a0) * (rOut + 0.065)];
            const p1 = [Math.sin(a1) * (rOut + 0.065), h2 - 0.04, Math.cos(a1) * (rOut + 0.065)];
            B.bar(p0, p1, 0.020, W_DARK);
          }
        }
      }
    }
  });

  /* Arched South Entrance Gate + Timber Ticket Booth + Banners */
  const ez = rOut * Math.cos(PI / N) + 0.08;
  boxB(B, 0, floorY - 0.004, ez, 1.08, h1 + 0.16, 0.26, S_ASH);
  B.at(0, floorY, ez + 0.13, 0, () => B.door(0.46, 0.50, { c: "#5a3222" }));
  B.mid(() => {
    boxB(B, -0.78, floorY - 0.004, 2.04, 0.44, 0.504, 0.36, W_OAK);
    B.poly([[-1.04, floorY + 0.50, 2.26], [-0.52, floorY + 0.50, 2.26], [-0.52, floorY + 0.68, 1.84], [-1.04, floorY + 0.68, 1.84]], C_RED);
  });
  B.bar([-0.34, floorY + 0.64, ez], [-0.34, floorY + 0.64, ez + 0.20], 0.022, M_FE);
  B.bar([0.34, floorY + 0.64, ez], [0.34, floorY + 0.64, ez + 0.20], 0.022, M_FE);
  hangLantern(B, -0.34, floorY + 0.64, ez + 0.18, 0.10, 0.90);
  hangLantern(B, 0.34, floorY + 0.64, ez + 0.18, 0.10, 0.90);
  /* Hanging banner poles anchored directly onto upper wall */
  for (const s of [-1, 1]) {
    B.bar([s * 0.29, h2 - 0.06, ez - 0.12], [s * 0.29, h2 - 0.06, ez + 0.12], 0.018, M_FE);
    clothQuad(B, [s * 0.40, h2 - 0.06, ez + 0.11], [s * 0.18, h2 - 0.06, ez + 0.11], [s * 0.20, h2 - 0.58, ez + 0.11], [s * 0.38, h2 - 0.58, ez + 0.11], C_RED);
  }

  /* Twin exterior covered timber staircases on E/W flanks (anchored to ground) */
  for (const s of [-1, 1]) {
    const sx = s * 2.16;
    boxB(B, sx, floorY - 0.004, -0.35, 0.46, 0.624, 0.46, W_OAK);
    boxB(B, sx, floorY + 0.60, -0.35, 0.48, 0.05, 0.48, W_DARK);
    B.bar([sx, floorY + 0.08, 0.52], [sx, floorY + 0.62, -0.14], 0.044, W_DARK);
    for (let st = 0; st < 5; st++) {
      const sy0 = floorY + st * 0.11, sz0 = 0.52 - st * 0.13;
      boxB(B, sx, floorY - 0.004, sz0, 0.36, sy0 - floorY + 0.084, 0.14, W_PLK);
    }
    B.fine(() => {
      for (const ds of [-0.19, 0.19]) {
        B.bar([sx + ds, floorY + 0.28, 0.52], [sx + ds, floorY + 0.80, -0.14], 0.024, W_OAK);
        B.bar([sx + ds, floorY + 0.58, -0.35], [sx + ds, floorY + 1.12, -0.35], 0.026, W_DARK);
        B.bar([sx + ds, floorY + 0.58, -0.56], [sx + ds, floorY + 1.12, -0.56], 0.026, W_DARK);
      }
      B.poly([[sx - 0.29, floorY + 1.08, -0.06], [sx + 0.29, floorY + 1.08, -0.06], [sx + 0.29, floorY + 1.08, -0.64], [sx - 0.29, floorY + 1.08, -0.64]], matRoof);
      B.poly([[sx - 0.29, floorY + 1.08, -0.64], [sx + 0.29, floorY + 1.08, -0.64], [sx, floorY + 1.28, -0.35]], matRoof);
      B.poly([[sx + 0.29, floorY + 1.08, -0.06], [sx - 0.29, floorY + 1.08, -0.06], [sx, floorY + 1.28, -0.35]], matRoof);
    });
  }

  /* Tall 3-Storey North Tiring-House Stage (z in [-2.05, -0.78]) — clear of WORK.theater at z >= 0.30 */
  const tw = 2.08, td = 1.12, tz = -1.36, th = L4 ? 2.04 : 1.82;
  boxB(B, 0, floorY - 0.004, tz, tw, 0.584, td, { ...(L4 ? S_ASH : S_RUB) });
  boxB(B, 0, floorY + 0.56, tz, tw + 0.08, th - 0.56, td + 0.06, { ...matUp });
  /* Raised stage apron projecting forward (strictly z <= -0.22 so WORK.theater stays unobstructed) */
  boxB(B, 0, floorY - 0.004, -0.58, 1.84, 0.224, 0.72, { ...W_DARK, top: W_PLK });
  const hcY = floorY + 1.38;
  for (const s of [-1, 1]) {
    column(B, s * 0.72, floorY + 0.22, -0.34, hcY - (floorY + 0.22), 0.056, L4 ? S_MARB : W_PLK, M_GD);
    column(B, s * 0.32, floorY + 0.22, -0.74, 0.72, 0.042, L4 ? S_MARB : W_OAK);
  }
  boxB(B, 0, hcY, -0.58, 1.88, 0.06, 0.80, { ...C_BLU, bottom: 1 });
  B.poly([[-0.98, hcY + 0.06, -0.14], [0.98, hcY + 0.06, -0.14], [0.98, hcY + 0.36, -0.96], [-0.98, hcY + 0.36, -0.96]], matRoof);
  B.poly([[0.98, hcY + 0.06, -0.96], [-0.98, hcY + 0.06, -0.96], [-0.98, hcY + 0.36, -0.96], [0.98, hcY + 0.36, -0.96]], { m: M.PLASTER, c: PLASTER });

  const rTop = th + 0.56;
  B.poly([[-tw / 2 - 0.14, th, tz + td / 2 + 0.12], [tw / 2 + 0.14, th, tz + td / 2 + 0.12], [tw / 2 + 0.14, rTop, tz], [-tw / 2 - 0.14, rTop, tz]], matRoof);
  B.poly([[tw / 2 + 0.14, th, tz - td / 2 - 0.12], [-tw / 2 - 0.14, th, tz - td / 2 - 0.12], [-tw / 2 - 0.14, rTop, tz], [tw / 2 + 0.14, rTop, tz]], matRoof);
  for (const s of [-1, 1]) {
    const gx = s * (tw / 2 + 0.04);
    B.poly(s > 0
      ? [[gx, th, tz + td / 2 + 0.03], [gx, th, tz - td / 2 - 0.03], [gx, rTop, tz]]
      : [[gx, th, tz - td / 2 - 0.03], [gx, th, tz + td / 2 + 0.03], [gx, rTop, tz]], { m: M.PLASTER, c: PLASTER });
  }
  B.mid(() => {
    for (const s of [-0.46, 0.46]) B.at(s, floorY + 0.22, tz + td / 2 + 0.04, 0, () => B.door(0.24, 0.40, { c: "#542a1e" }));
    for (const s of [-0.52, 0, 0.52]) B.at(s, floorY + 0.96, tz + td / 2 + 0.05, 0, () => B.window(0.18, 0.28, { kind: 1 }));
    /* Musicians' gallery balcony balustrade */
    boxB(B, 0, floorY + 0.92, tz + td / 2 + 0.10, 1.48, 0.032, 0.14, W_DARK);
    B.bar([-0.74, floorY + 1.06, tz + td / 2 + 0.16], [0.74, floorY + 1.06, tz + td / 2 + 0.16], 0.020, W_OAK);
    if (L4) {
      for (const s of [-0.72, 0.72]) clothQuad(B, [s - 0.10, hcY, -0.22], [s + 0.10, hcY, -0.22], [s + 0.08, floorY + 0.55, -0.22], [s - 0.08, floorY + 0.55, -0.22], C_RED);
    }
  });

  /* WORKING MECHANICAL DETAIL: Cantilevered Stage-Hoist Crane Arms with pulley sheaves, ropes & stone counterweight */
  for (const s of (L4 ? [-1, 1] : [1])) {
    const hx = s * 0.62, hy = th - 0.06, hz = tz + td / 2;
    B.bar([hx, hy, hz - 0.24], [hx, hy, hz + 0.56], 0.044, W_DARK);
    B.bar([hx, hy - 0.34, hz + 0.02], [hx, hy - 0.02, hz + 0.42], 0.030, W_TIM);
    B.fine(() => {
      B.lathe(hx, hz + 0.52, [[0.048, hy - 0.045], [0.048, hy + 0.015]], 8, M_BR);
      B.bar([hx, hy - 0.02, hz + 0.52], [hx, floorY + 0.56, hz + 0.52], 0.012, C_ROP);
      boxB(B, hx, floorY + 0.46, hz + 0.52, 0.13, 0.12, 0.13, S_ASHD);
      B.bar([hx, hy - 0.02, hz + 0.20], [hx, floorY + 0.34, hz + 0.20], 0.012, C_ROP);
    });
  }
  B.fine(() => winchDrum(B, -0.94, floorY + 0.22, -0.64, 0.28, 0.048, W_DARK, W_OAK, M_FE, 0));

  /* Octagonal ridge bell/flag turret with bronze bell */
  const tY0 = rTop - 0.18, tY1 = rTop + 0.56;
  B.lathe(0, tz, [[0.35, tY0], [0.33, tY0 + 0.40]], 8, S_ASH);
  B.lathe(0, tz, [[0.27, tY0 + 0.38], [0.27, tY1]], 8, L4 ? S_MARB : W_OAK);
  B.lathe(0, tz, [[0.39, tY1 - 0.02], [0.24, tY1 + 0.22], [0.02, tY1 + 0.58]], 8, L4 ? M_CP : { m: M.SLATE, c: SLATE });
  B.fine(() => {
    B.bar([0, rTop - 0.22, tz], [0, tY1 + 0.32, tz], 0.026, W_DARK);
    B.lathe(0, tz, [[0.11, tY0 + 0.44], [0.08, tY0 + 0.56], [0.04, tY0 + 0.62], [0.004, tY0 + 0.62]], 8, M_BR);
    boxB(B, 0, tY0 + 0.60, tz, 0.28, 0.04, 0.06, W_DARK);
  });
  B.flag(0, tY1 + 0.52, tz, 0.58, L4 ? GOLD : CRIMSON, { w: 0.40, t: 0.22 });

  if (L4) {
    for (const s of [-1, 1]) {
      B.lathe(s * 1.18, tz, [[0.24, floorY], [0.22, th + 0.26]], B.lod === 2 ? 6 : 8, S_ASH);
      B.lathe(s * 1.18, tz, [[0.30, th + 0.24], [0.01, th + 0.78]], B.lod === 2 ? 6 : 8, { m: M.SLATE, c: SLATE });
      B.mid(() => brazier(B, s * 1.38, floorY, 2.02, 0.24, 0, 0.68));
    }
  }
  brazier(B, -0.58, floorY, 2.26, 0.22, 0, 0.65);
  brazier(B, 0.58, floorY, 2.26, 0.22, 0, 0.65);
  B.light(0, floorY + 0.62, -0.35, 4.2, 1.0);
  B.light(0, floorY + 0.48, 2.22, 3.2, 0.8);
}

/* ---------- L5: Monumental Marble Opera Rotunda & Colonnaded Amphitheater (theater-lv5.svg) ---------- */
function operaRotunda(B) {
  const floorY = 0.048, pY = 0.16, N = B.lod === 2 ? 10 : 14;
  court(B, 4.86, 4.86, S_MARBD, floorY);

  /* Raised marble podium keeping front-central orchestra pit open at y = 0.048 for WORK.theater */
  boxB(B, 0, floorY - 0.004, -1.25, 4.44, pY - floorY + 0.004, 2.12, S_MARB);
  for (const s of [-1, 1]) {
    boxB(B, s * 1.66, floorY - 0.004, 0.90, 1.16, pY - floorY + 0.004, 2.24, S_MARB);
    for (let st = 0; st < 3; st++) {
      boxB(B, s * 1.66, floorY - 0.004, 2.08 + st * 0.085, 0.96, pY - floorY - st * 0.036 + 0.004, 0.095, S_MARBD);
    }
  }
  if (B.lod < 2) {
    B.disc(0, floorY + 0.002, 0.36, 1.06, N, { m: M.MARBLE, c: "#dcd4c3" });
    /* Outer marble podium balustrade posts along south wings */
    for (const s of [-1, 1]) {
      for (const bx of [1.24, 1.50, 1.76, 2.02]) {
        boxB(B, s * bx, pY, -2.24, 0.09, 0.22, 0.09, S_MARBD);
      }
      boxB(B, s * 1.63, pY + 0.21, -2.24, 0.90, 0.045, 0.11, S_MARB);
    }
  }

  /* 3-Tier Arched Stone Colonnaded Amphitheater Bowl curving around east, south flanks & west */
  const rOut = 2.06, rIn = 1.24, tH = 1.38;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU, am = (a0 + a1) * 0.5;
    if (Math.cos(am) < -0.52) continue;
    if (Math.cos(am) > 0.84) continue;
    const ox0 = Math.sin(a0) * rOut, oz0 = Math.cos(a0) * rOut;
    const ox1 = Math.sin(a1) * rOut, oz1 = Math.cos(a1) * rOut;
    const ix0 = Math.sin(a0) * rIn, iz0 = Math.cos(a0) * rIn;
    const ix1 = Math.sin(a1) * rIn, iz1 = Math.cos(a1) * rIn;
    B.poly([[ox0, pY - 0.02, oz0], [ox1, pY - 0.02, oz1], [ox1, tH, oz1], [ox0, tH, oz0]], { ...S_MARB, ao: 1 });
    B.poly([[ix1, pY - 0.02, iz1], [ix0, pY - 0.02, iz0], [ix0, tH, iz0], [ix1, tH, iz1]], { ...S_MARBD, ao: 0.85 });
    B.poly([[ox0, tH, oz0], [ox1, tH, oz1], [ix1, tH, iz1], [ix0, tH, iz0]], { ...S_MARB, ao: 0.96 });
    if (B.lod < 2) {
      for (const cy of [pY + 0.42, pY + 0.86, tH - 0.04]) {
        B.bar([ox0, cy, oz0], [ox1, cy, oz1], 0.048, S_MARBD);
      }
      const rFace = rOut * Math.cos(PI / N) + 0.008;
      const wx = Math.sin(am) * rFace, wz = Math.cos(am) * rFace;
      B.at(wx, pY + 0.46, wz, am, () => B.window(0.24, 0.30, { kind: 1 }));
      B.at(wx, pY + 0.90, wz, am, () => B.window(0.22, 0.28, { kind: 1 }));
      if (B.lod === 0) {
        /* Inner velvet box tier bands */
        B.bar([ix0, pY + 0.44, iz0], [ix1, pY + 0.44, iz1], 0.04, C_RED);
        B.bar([ix0, pY + 0.88, iz0], [ix1, pY + 0.88, iz1], 0.04, C_RED);
        if (i % 2 === 0) {
          const sx = Math.sin(am) * ((rOut + rIn) * 0.5), sz = Math.cos(am) * ((rOut + rIn) * 0.5);
          boxB(B, sx, tH - 0.01, sz, 0.14, 0.13, 0.14, S_MARBD);
          B.cyl(sx, tH + 0.12, sz, 0.046, 0.24, 6, S_MARB);
          B.blob(sx, tH + 0.39, sz, 0.044, { m: M.MARBLE, c: MARBLE, sq: 1, bump: 0.02 });
        }
      }
    }
  }

  /* Monumental North Opera Rotunda & Fly-Tower (z = -1.28) */
  const rz = -1.28, rRot = 1.06, rH = 2.02, pz = -0.34;
  boxB(B, 0, pY - 0.01, rz, 2.52, rH - pY + 0.01, 1.38, S_MARB);
  B.lathe(0, rz, [[rRot + 0.08, pY - 0.01], [rRot, rH]], B.lod === 2 ? 10 : 14, S_MARB);
  B.lathe(0, rz, [[rRot + 0.12, rH - 0.06], [rRot + 0.14, rH + 0.06], [rRot - 0.02, rH + 0.06]], B.lod === 2 ? 10 : 14, M_GD);
  B.fine(() => {
    /* Drum colonnade & illuminated arched clerestory lights around upper rotunda */
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, am = ((i + 0.5) / 12) * TAU;
      column(B, Math.sin(a) * (rRot + 0.02), rH - 0.54, rz + Math.cos(a) * (rRot + 0.02), 0.50, 0.036, S_MARBD, M_GD);
      B.at(Math.sin(am) * (rRot * 0.96), rH - 0.44, rz + Math.cos(am) * (rRot * 0.96), am, () => {
        B.window(0.20, 0.30, { kind: 1 });
      });
    }
    /* Upper marble balustrade crown around fly-tower roof flanks */
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        boxB(B, s * (1.08 + i * 0.08), rH, rz + 0.56 - i * 0.52, 0.08, 0.18, 0.08, S_MARBD);
      }
      boxB(B, s * 1.16, rH + 0.17, rz, 0.11, 0.04, 1.32, M_GD);
    }
    /* Sculpted theater emblem medallion on portico pediment */
    B.lathe(0, pz + 0.17, [[0.14, pY + 1.56], [0.16, pY + 1.62], [0.12, pY + 1.68]], 8, M_BR);
  });

  /* Grand Corinthian Marble Portico facing south (+z) with glowing chandeliers & crimson velvet swags */
  for (const cx of [-0.94, -0.50, 0.50, 0.94]) {
    column(B, cx, pY, pz, 1.24, 0.08, S_MARB, M_GD);
  }
  boxB(B, 0, pY + 1.24, pz - 0.12, 2.24, 0.18, 0.52, S_MARB);
  B.poly([[-1.18, pY + 1.42, pz + 0.15], [1.18, pY + 1.42, pz + 0.15], [0, pY + 1.98, pz + 0.15]], S_MARB);
  B.poly([[-0.94, pY + 1.46, pz + 0.165], [0.94, pY + 1.46, pz + 0.165], [0, pY + 1.88, pz + 0.165]], M_GD);
  B.poly([[1.18, pY + 1.42, pz - 0.36], [-1.18, pY + 1.42, pz - 0.36], [0, pY + 1.98, pz - 0.36]], S_MARBD);
  B.mid(() => {
    clothQuad(B, [-0.46, pY + 1.24, pz + 0.02], [0.46, pY + 1.24, pz + 0.02], [0.46, pY + 0.94, pz + 0.02], [-0.46, pY + 0.94, pz + 0.02], C_RED);
    for (const s of [-1, 1]) {
      clothQuad(B, [s * 0.48, pY + 1.24, pz + 0.02], [s * 0.36, pY + 1.24, pz + 0.02], [s * 0.40, pY + 0.24, pz + 0.02], [s * 0.48, pY + 0.24, pz + 0.02], C_RED);
    }
    for (const cx of [-0.22, 0.22]) {
      B.bar([cx, pY + 1.25, pz - 0.16], [cx, pY + 0.86, pz - 0.16], 0.014, M_GD);
      B.ring(cx, pY + 0.86, pz - 0.16, 0.13, 0.018, 8, { ...M_GD, up: 1 });
      B.blob(cx, pY + 0.88, pz - 0.16, 0.075, { ...GLOW, sq: 0.7, seed: cx * 9 });
    }
  });

  /* Central Ribbed Gilded Rotunda Dome + Lantern Cupola + Golden Winged-Victory Finial */
  const domeProf = [];
  for (let i = 0; i <= (B.lod === 2 ? 4 : 6); i++) {
    const a = (i / (B.lod === 2 ? 4 : 6)) * HP;
    domeProf.push([Math.max(0.08, Math.cos(a) * (rRot * 0.96)), rH + 0.04 + Math.sin(a) * 1.06]);
  }
  B.lathe(0, rz, domeProf, B.lod === 2 ? 10 : 14, M_GD);
  B.fine(() => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      for (let j = 0; j < 4; j++) {
        const p0 = domeProf[Math.min(j, domeProf.length - 1)];
        const p1 = domeProf[Math.min(j + 1, domeProf.length - 1)];
        B.bar([Math.sin(a) * p0[0] * 1.02, p0[1], rz + Math.cos(a) * p0[0] * 1.02], [Math.sin(a) * p1[0] * 1.02, p1[1], rz + Math.cos(a) * p1[0] * 1.02], 0.026, M_BR);
      }
    }
  });
  const topD = rH + 1.08;
  B.lathe(0, rz, [[0.25, topD], [0.22, topD + 0.26]], 8, S_MARB);
  B.lathe(0, rz, [[0.29, topD + 0.25], [0.16, topD + 0.44], [0.02, topD + 0.54]], 8, M_GD);
  B.cyl(0, topD + 0.52, rz, 0.042, 0.22, 6, M_GD);
  B.poly([[0, topD + 0.62, rz], [0.26, topD + 0.80, rz - 0.04], [0.04, topD + 0.72, rz]], M_GD);
  B.poly([[0, topD + 0.62, rz], [-0.26, topD + 0.80, rz - 0.04], [-0.04, topD + 0.72, rz]], M_GD);

  /* Twin Flanking Square Marble Pavilions with Gilded Ribbed Cupolas */
  for (const s of [-1, 1]) {
    const px = s * 1.66, pzz = 0.88;
    boxB(B, px, pY - 0.01, pzz, 0.88, 1.33, 0.88, S_MARB);
    boxB(B, px, pY + 1.32, pzz, 0.98, 0.08, 0.98, M_GD);
    B.lathe(px, pzz, [[0.43, pY + 1.39], [0.34, pY + 1.68], [0.18, pY + 1.88], [0.02, pY + 1.98]], 8, M_GD);
    B.fine(() => {
      for (const ds of [-0.36, 0.36]) {
        column(B, px + ds, pY, pzz + 0.46, 1.30, 0.042, S_MARBD, M_GD);
        column(B, px + s * 0.46, pY, pzz + ds, 1.30, 0.042, S_MARBD, M_GD);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        B.bar([px + Math.sin(a) * 0.43, pY + 1.40, pzz + Math.cos(a) * 0.43], [px + Math.sin(a) * 0.04, pY + 1.97, pzz + Math.cos(a) * 0.04], 0.016, M_BR);
      }
      /* Framed leaded side arches (cool glass by day, warm glow by night) */
      B.at(px + s * 0.445, pY + 0.44, pzz, s * HP, () => B.window(0.28, 0.46, { kind: 1 }));
      /* South terrace balustrade rails */
      for (let i = 0; i < 4; i++) {
        boxB(B, px - 0.42 + i * 0.28, pY, 1.86, 0.07, 0.20, 0.07, S_MARBD);
      }
      boxB(B, px, pY + 0.19, 1.86, 0.92, 0.042, 0.095, S_MARB);
    });
    B.mid(() => {
      B.at(px, pY + 0.44, pzz + 0.445, 0, () => B.window(0.28, 0.46, { kind: 1 }));
      clothQuad(B, [px - 0.14, pY + 1.24, pzz + 0.47], [px + 0.14, pY + 1.24, pzz + 0.47], [px + 0.10, pY + 0.72, pzz + 0.47], [px - 0.10, pY + 0.72, pzz + 0.47], C_RED);
    });
    brazier(B, s * 1.92, pY, 1.88, 0.26, 1, 0.78);
    brazier(B, s * 1.96, pY, -2.02, 0.26, 1, 0.72);
  }

  /* WORKING MECHANICAL DETAIL: Exposed Brass Counterweight Fly-Rigging Capstans at Proscenium Flanks */
  B.fine(() => {
    for (const s of [-1, 1]) {
      winchDrum(B, s * 1.02, pY, -0.58, 0.34, 0.056, M_FE, M_BR, M_GD, pY + 1.24);
    }
  });

  B.light(0, pY + 0.85, -0.10, 5.2, 1.2);
  B.light(0, floorY + 0.55, 2.15, 3.8, 0.9);
}

BIG.theater = (B, l) => {
  const g = Math.max(1, Math.min(5, Math.round(l || 1)));
  B.room({ x: 0, z: -1.42, w: 2.36, d: 0.90, n: g >= 3 ? 2 : 1, base: 0.052, st: 0.42, doors: [[0, 0, 0.28]] });
  if (g < 3) trestleYard(B, g);
  else if (g < 5) woodenO(B, g);
  else operaRotunda(B);
};

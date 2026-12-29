/* Roundhouse building family (levels 1..5):
   - Grade 1 (l=1, enriched l=2): Primitive wattle-and-daub roundhouse, woven dado band,
     multi-tier conical thatch roof with lashed hazel rings & open smoke hole, woven wattle
     perimeter fence, barrel, clay pot, chopping stump with axe, firewood cord stack.
   - Grade 3 (l=3, enriched l=4): Flagstone ring apron, rubble-stone drum with timber posts
     & dried herb bundles, projecting gabled timber porch with crossed bargeboards & twin warm
     wall lanterns, dual-zone thatch-lower / shake-upper conical roof with radial gabled dormers,
     circular masonry chimney collar, lean-to firewood shed, stone water trough & cart wheel.
   - Grade 5 (l=5): Raised ashlar terrace plinth with curved/stepped front stairs & timber X-rail
     balustrade, dressed ashlar 12-bay drum with arched leaded windows & flower boxes, grand
     arched-bargeboard portico with double oak doors, dragon-head crest & twin tripod fire braziers,
     flared slate lower aisle roof with 12 oak ribs & 4 finial dormers, recessed 12-sided glowing
     clerestory drum, upper ribbed slate cone with verdigris-copper trim ribs & miniature dormers,
     open smoke lantern cupola with hearth glow & gilded spire finial.

   Model space: 1x1 tile centered on (0, 0), front entrance faces +z (yaw = 0).
   Envelope strictly within |x|, |z| <= 0.47 at all levels and LODs. */

import { MAT as M, tone } from "./build.js";
import { lamp as smallLamp } from "./lamps.js";

const PI = Math.PI, TAU = PI * 2;
const GOLD = "#d4a946", BRONZE = "#b98a4a", COPPER = "#5e8e7e", IRON = "#3e3c40";
const STONE = "#a69c89", ASH = "#cbc0aa", DARKST = "#80786a", FLAGST = "#a89d88";
const OAK = "#765335", DARKW = "#533923", PALEW = "#c59f6a";
const THATCH1 = "#bf9f5a", THATCH2 = "#aa8c4d", SHAKE = "#88603f", SLATE = "#505a66";
const SOOT = "#1c1714", HEARTH = "#ff7828";

const wallLamp = (B, x, y, z, r = 1.9, k = 0.65, s = 0.85) =>
  smallLamp(B, x, y, z, { r, k, s });

const sides = (B, n0, n1, n2) => (B.lod === 0 ? n0 : B.lod === 1 ? n1 : n2);

/* --- Shared architectural & yard props (every surface carries explicit MAT) --- */

function barrelProp(B, x, y, z, r = 0.036, h = 0.082, c = "#805c38") {
  B.lathe(x, z, [
    [r * 0.82, y],
    [r, y + h * 0.3],
    [r, y + h * 0.7],
    [r * 0.82, y + h],
  ], 8, { m: M.PLANK, c, ao: [0.65, 0.95, 1, 0.9] });
  B.disc(x, y + h, z, r * 0.82, 8, { m: M.PLANK, c: tone(c, 0.82), ao: 0.9 });
  B.fine(() => {
    for (const t of [0.2, 0.78]) {
      const rr = r * 1.015;
      B.lathe(x, z, [[rr, y + h * t], [rr, y + h * (t + 0.09)]], 8, { m: M.METAL, c: IRON, ao: 0.95 });
    }
  });
}

function clayPotProp(B, x, y, z, r = 0.028, h = 0.056, c = "#945435") {
  B.lathe(x, z, [
    [r * 0.62, y],
    [r, y + h * 0.38],
    [r * 0.92, y + h * 0.68],
    [r * 0.64, y + h * 0.86],
    [r * 0.76, y + h],
    [r * 0.6, y + h],
  ], 8, { m: M.PLASTER, c, ao: [0.6, 0.95, 1, 0.88, 0.95, 0.7] });
  B.disc(x, y + h * 0.92, z, r * 0.56, 7, { m: M.ROCK, c: "#2b201a", ao: 0.5 });
}

function bucketProp(B, x, y, z, r = 0.022, h = 0.044) {
  B.lathe(x, z, [[r * 0.82, y], [r, y + h]], 7, { m: M.PLANK, c: "#7a5738", ao: [0.65, 1] });
  B.disc(x, y + h * 0.82, z, r * 0.88, 7, { m: M.WATER, c: "#437587", ao: 0.85 });
  B.lathe(x, z, [[r * 1.03, y + h * 0.78], [r * 1.03, y + h * 0.9]], 7, { m: M.METAL, c: IRON, ao: 1 });
  B.bar([x - r, y + h * 0.95, z], [x, y + h * 1.38, z], 0.004, { m: M.METAL, c: IRON });
  B.bar([x + r, y + h * 0.95, z], [x, y + h * 1.38, z], 0.004, { m: M.METAL, c: IRON });
}

function sackProp(B, x, y, z, r = 0.032, c = "#c4b086") {
  B.lathe(x, z, [
    [r * 0.72, y],
    [r * 0.98, y + r * 0.42],
    [r * 0.86, y + r * 0.95],
    [r * 0.45, y + r * 1.28],
    [r * 0.56, y + r * 1.44],
  ], 7, { m: M.CLOTH, c, ao: [0.68, 0.95, 1, 0.8, 0.92] });
  B.disc(x, y + r * 1.38, z, r * 0.44, 6, { m: M.CLOTH, c: tone(c, 0.72), ao: 0.6 });
}

function logStack(B, x, y, z, yaw, cols, len, r = 0.015, simple = false) {
  B.at(x, y, z, yaw, () => {
    const gap = r * 2.08;
    for (let row = 0; row < cols; row++) {
      const n = cols - row;
      const ly = r * 0.92 + row * r * 1.66;
      for (let i = 0; i < n; i++) {
        const lz = (i - (n - 1) / 2) * gap;
        const c = (i + row) % 2 ? "#7a5534" : "#67462a";
        if (B.lod === 0 && !simple) {
          B.log([-len / 2, ly, lz], [len / 2, ly, lz], r, { m: M.LOG, c, end: PALEW });
        } else {
          B.bar([-len / 2, ly, lz], [len / 2, ly, lz], r * 1.85, { m: M.LOG, c });
        }
      }
    }
  });
}

function herbBundle(B, x, y, z, yaw) {
  B.at(x, y, z, yaw, () => {
    B.bar([0, 0.036, 0.012], [0, -0.02, 0.016], 0.006, { m: M.PLANK, c: DARKW });
    B.box(0, -0.03, 0.018, 0.028, 0.044, 0.022, { m: M.LEAF, c: "#5d7442", taper: 0.006, ao: 0.92 });
  });
}

function leafClump(B, x, y, z, w, h, d, c) {
  B.box(x, y, z, w, h, d, { m: M.LEAF, c, taper: Math.min(w, d) * 0.22, ao: 0.94 });
}

function flowerBox(B, x, y, z, yaw, w = 0.095, h = 0.032, d = 0.034, seed = 1) {
  B.at(x, y, z, yaw, () => {
    B.box(0, 0, 0, w, h, d, { m: M.PLANK, c: DARKW, ao: 0.92, top: { m: M.SOIL, c: "#4e3c2a" } });
    leafClump(B, -w * 0.24, h, 0, w * 0.42, 0.024, d * 0.86, "#4f7738");
    leafClump(B, w * 0.24, h, 0, w * 0.42, 0.026, d * 0.86, "#5c8541");
    const cols = ["#c96678", "#dfb048", "#8f7dc4", "#d9854a"];
    for (let i = 0; i < 3; i++) {
      B.box(-w * 0.28 + i * w * 0.28, h + 0.02, i % 2 ? 0.005 : -0.004, 0.014, 0.012, 0.014, {
        m: M.LEAF, c: cols[(Math.round(seed) + i) % cols.length], taper: 0.003, ao: 1,
      });
    }
  });
}

function shieldProp(B, x, y, z, yaw, r = 0.044, c = "#6d3a30") {
  B.at(x, y, z, yaw, () => {
    const tilt = 0.24;
    const cy = r * 0.96, cz = Math.sin(tilt) * r;
    const p = [], uv = [];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n;
      const sx = Math.sin(a) * r, sy = Math.cos(a) * r;
      p.push([sx, cy + sy * Math.cos(tilt), cz - sy * Math.sin(tilt)]);
      uv.push([0.5 + Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5]);
    }
    B.poly(p, { m: M.PLANK, c, uv, ao: 0.95 });
    B.poly(p.slice().reverse().map(([px, py, pz]) => [px, py, pz - 0.008]), { m: M.PLANK, c: DARKW, uv, ao: 0.65 });
    B.box(0, cy - 0.009, cz + 0.004, 0.02, 0.02, 0.014, { m: M.METAL, c: IRON, ao: 1 });
  });
}

function bannerStand(B, x, y, z, yaw, h = 0.24, c = "#8f6e34") {
  B.at(x, y, z, yaw, () => {
    B.box(0, 0, 0, 0.016, h, 0.016, { m: M.LOG, c: DARKW, ao: 0.9 });
    B.box(0, h - 0.026, 0.008, 0.072, 0.011, 0.012, { m: M.METAL, c: IRON, ao: 1 });
    B.mid(() => {
      B.box(0, h, 0, 0.016, 0.022, 0.016, { m: M.METAL, c: GOLD, taper: 0.006, ao: 1 });
      const bw = 0.056, bh = 0.115;
      const top = h - 0.032, bot = top - bh, zz = 0.012;
      const pts = [
        [-bw / 2, bot, zz], [0, bot - 0.022, zz], [bw / 2, bot, zz],
        [bw / 2, top, zz], [-bw / 2, top, zz],
      ];
      const uv = [[0, 0.15], [0.5, 0], [1, 0.15], [1, 1], [0, 1]];
      B.poly(pts, { m: M.CLOTH, c, uv, ao: 1, cloth: [0.35, 0.45, 0.35, 0, 0] });
      B.poly(pts.slice().reverse().map(([px, py, pz]) => [px, py, pz - 0.002]), {
        m: M.CLOTH, c: tone(c, 0.85), uv: uv.slice().reverse(), ao: 0.92, cloth: [0, 0, 0.35, 0.45, 0.35],
      });
    });
  });
}

function brazier(B, x, y, z, s = 1) {
  B.at(x, y, z, 0, () => {
    const legH = 0.046 * s, r = 0.028 * s;
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + 0.4;
      B.bar([Math.sin(a) * r * 0.95, 0, Math.cos(a) * r * 0.95], [Math.sin(a) * r * 0.65, legH, Math.cos(a) * r * 0.65], 0.007 * s, { m: M.METAL, c: IRON });
    }
    B.lathe(0, 0, [
      [r * 0.45, legH - 0.006 * s],
      [r * 1.12, legH + 0.018 * s],
      [r * 0.95, legH + 0.025 * s],
      [r * 0.6, legH + 0.01 * s],
    ], 8, { m: M.METAL, c: IRON, ao: [0.7, 1, 0.95, 0.5] });
    B.disc(0, legH + 0.015 * s, 0, r * 0.84, 7, { m: M.GLOW, c: HEARTH, ao: 1 });
  });
  B.flame(x, y + 0.072 * s, z, 0.48 * s);
  B.light(x, y + 0.08 * s, z, 2.2, 0.65, 1);
}

/* Open smoke hole collar + soot-lined inner throat + faint ember glow */
function smokeThroat(B, yTop, rOuter, rInner, throatY, rimMat, rimC) {
  B.lathe(0, 0, [
    [rInner, yTop + 0.002],
    [rOuter, yTop + 0.002],
    [rOuter, yTop - 0.016],
  ], sides(B, 14, 9, 6), { m: rimMat, c: rimC, ao: [0.45, 0.95, 0.85] });
  // Descending inner profile so normals point inward into the flue
  B.lathe(0, 0, [
    [rInner, yTop + 0.001],
    [rInner * 0.86, throatY],
  ], sides(B, 12, 8, 5), { m: M.ROCK, c: SOOT, ao: [0.25, 0.15] });
  B.disc(0, throatY, 0, rInner * 0.86, sides(B, 10, 7, 5), { m: M.GLOW, c: "#c9531c", ao: 0.7 });
}

/* Sculpted Norse dragon-prow crest for Grade 5 portico / dormer peaks */
function dragonCrest(B, x, y, z, yaw, s = 1, woodC = OAK, goldC = GOLD) {
  B.at(x, y, z, yaw, () => {
    B.bar([0, -0.01 * s, -0.012 * s], [0, 0.042 * s, 0.018 * s], 0.014 * s, { m: M.PLANK, c: woodC });
    B.box(0, 0.036 * s, 0.03 * s, 0.016 * s, 0.015 * s, 0.032 * s, { m: M.PLANK, c: tone(woodC, 1.08), taper: 0.003 * s });
    B.bar([0, 0.048 * s, 0.014 * s], [0, 0.068 * s, -0.006 * s], 0.007 * s, { m: M.METAL, c: goldC });
    B.fine(() => {
      B.bar([0, 0.035 * s, 0.028 * s], [0, 0.025 * s, 0.046 * s], 0.006 * s, { m: M.PLANK, c: DARKW });
    });
  });
}

/* Radial gabled dormer sunk cleanly into the conical roof slope */
function gableDormer(B, angle, rBase, yBase, w, h, d, roofMat, roofC, trimC, wallC, o = {}) {
  B.mid(() => B.at(Math.sin(angle) * rBase, yBase, Math.cos(angle) * rBase, angle, () => {
    const hw = w / 2, zBack = -d * 0.72, zFront = d * 0.34;
    const zLen = zFront - zBack;
    // Cheek box body sunk well back inside the roof slope
    B.box(0, 0, (zBack + zFront) / 2, w, h, zLen, {
      m: M.PLANK, c: wallC, skip: "tb", ao: [0.78, 0.78, 0.96, 0.96],
    });
    // Gable roof ridge runs along z (B.gable ridge runs along x, so rotate PI/2)
    const rise = o.rise || w * 0.56;
    B.at(0, h, (zBack + zFront) / 2, PI / 2, () => {
      B.gable(0, 0, 0, zLen, rise, w, {
        m: roofMat, c: roofC, trim: trimC, e: o.eave || 0.018,
        gable: { m: M.PLANK, c: tone(wallC, 0.95) },
      });
    });
    // Bargeboard accents / crossed horns on front face
    const bz = zFront + (o.eave || 0.018) * 0.85;
    B.fine(() => {
      B.bar([-hw - 0.016, h - 0.008, bz], [0, h + rise + 0.008, bz], 0.011, { m: M.PLANK, c: trimC });
      B.bar([hw + 0.016, h - 0.008, bz], [0, h + rise + 0.008, bz], 0.011, { m: M.PLANK, c: trimC });
      if (o.crossed) {
        B.bar([-0.018, h + rise - 0.012, bz], [0.016, h + rise + 0.032, bz], 0.009, { m: M.PLANK, c: trimC });
        B.bar([0.018, h + rise - 0.012, bz], [-0.016, h + rise + 0.032, bz], 0.009, { m: M.PLANK, c: trimC });
      }
      if (o.dragon) dragonCrest(B, 0, h + rise + 0.004, bz - 0.002, 0, 0.72, trimC, GOLD);
    });
    // Window facing radially outward
    B.at(0, h * 0.14, zFront, 0, () => {
      B.window(w * 0.56, h * 0.72, { kind: o.winKind || 0, sill: o.sill ?? 1 });
    });
  }));
}

/* Curved woven wattle perimeter fence around Grade 1/2 yard */
function wattleFence(B, r, h, gapHalf, nSeg) {
  const start = gapHalf, span = TAU - gapHalf * 2;
  const stakeC = "#694c31", weave1 = "#856440", weave2 = "#6f5133";
  for (let i = 0; i <= nSeg; i++) {
    const a = start + span * i / nSeg;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const endPost = i === 0 || i === nSeg;
    const ph = endPost ? h * 1.24 : h * 1.06;
    const pw = endPost ? 0.022 : 0.014;
    B.box(x, -0.02, z, pw, ph + 0.02, pw, {
      m: M.LOG, c: endPost ? DARKW : stakeC, skip: "b", ao: [0.65, 0.65, 0.95, 0.95],
    });
    if (i === nSeg) break;
    const a2 = start + span * (i + 1) / nSeg;
    const x2 = Math.sin(a2) * r, z2 = Math.cos(a2) * r;
    // Woven horizontal hurdle course (double-sided quad; 2 courses when detailed)
    const rows = h > 0.091 ? [[0.0, h * 0.48, weave2], [h * 0.48, h * 0.92, weave1]] : [[0.0, h * 0.92, weave1]];
    for (const [y0, y1, col] of rows) {
      const p = [[x, y0, z], [x2, y0, z2], [x2, y1, z2], [x, y1, z]];
      const L = Math.hypot(x2 - x, z2 - z);
      const uv = [[0, y0 * 3], [L * 3, y0 * 3], [L * 3, y1 * 3], [0, y1 * 3]];
      B.poly(p, { m: M.THATCH, c: col, uv, ao: [0.65, 0.65, 0.92, 0.92] });
      B.poly([p[1], p[0], p[3], p[2]], { m: M.THATCH, c: tone(col, 0.88), uv, ao: [0.65, 0.65, 0.92, 0.92] });
    }
    B.fine(() => {
      B.bar([x, h * 0.94, z], [x2, h * 0.94, z2], 0.011, { m: M.LOG, c: "#8f6d46" });
    });
  }
}

/* =========================================================================
   GRADE 1 & 2: Primitive Wattle-and-Daub Roundhouse
   ========================================================================= */
function buildPrimitive(B, l) {
  const is2 = l >= 2;
  const rWall = is2 ? 0.268 : 0.255;
  const hWall = is2 ? 0.22 : 0.205;
  const nDrum = sides(B, 14, 10, 7);
  const daubC = is2 ? "#d6c19b" : "#c7ae87";
  const thatchC = is2 ? "#b99a56" : THATCH1;
  const rEave = rWall + 0.105;
  const yEave = hWall - 0.032;
  const yApex = hWall + (is2 ? 0.368 : 0.345);
  const rSmoke = 0.062;

  // Compact packed-earth yard disc inside fence & front stepping stones
  B.mid(() => {
    B.disc(0, 0.004, 0, is2 ? 0.425 : 0.415, sides(B, 14, 10, 8), { m: M.SOIL, c: "#8a7554", ao: 0.92 });
    const stones = [[0, rWall + 0.056, 0.088, 0.052], [-0.025, rWall + 0.11, 0.072, 0.044], [0.03, rWall + 0.156, 0.058, 0.04]];
    for (const [sx, sz, sw, sd] of stones) {
      B.box(sx, 0.002, sz, sw, 0.011, sd, { m: M.FLAG, c: "#9d9484", ao: 0.92, skip: "b" });
    }
  });

  // Grounded stone/earth foundation collar sunk to y = -0.3
  B.cyl(0, -0.3, 0, rWall + 0.012, 0.32, nDrum, { m: M.RUBBLE, c: "#807563", open: 1 });

  // Woven wattle lower dado band (0..0.068)
  B.cyl(0, 0.015, 0, rWall + 0.005, 0.056, nDrum, { m: M.THATCH, c: "#7d5e3a", open: 1, ao: [0.68, 0.9] });

  // Main plastered wattle-and-daub drum
  B.cyl(0, 0.068, 0, rWall, hWall - 0.068, nDrum, { m: M.PLASTER, c: daubC, open: 1, ao: [0.85, 0.72] });

  // Timber perimeter posts
  B.mid(() => {
    const nPosts = is2 ? 10 : 8;
    for (let i = 0; i < nPosts; i++) {
      const a = i * TAU / nPosts + 0.35;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.36) continue;
      B.box(Math.sin(a) * (rWall + 0.006), 0, Math.cos(a) * (rWall + 0.006), 0.022, hWall + 0.006, 0.022, {
        m: M.LOG, c: "#6b4b30", skip: "b", ao: [0.7, 0.7, 0.95, 0.95],
      });
    }
  });

  // Front entrance (+z): recessed heavy timber frame, door, eyebrow thatch hood
  B.at(0, 0, rWall - 0.006, 0, () => {
    B.door(0.125, 0.168, { c: is2 ? "#6e3e2a" : "#6b4a2f" });
    B.mid(() => {
      for (const s of [-1, 1]) {
        B.box(s * 0.084, 0, 0.018, 0.026, hWall - 0.01, 0.032, { m: M.LOG, c: DARKW, skip: "nb" });
      }
      B.box(0, 0.172, 0.022, 0.21, 0.028, 0.04, { m: M.LOG, c: DARKW, ao: 0.92 });
      // Thatch eyebrow arch over lintel
      B.box(0, 0.194, 0.034, 0.22, 0.022, 0.068, { m: M.THATCH, c: tone(thatchC, 0.9), taper: 0.012, ao: 0.9 });
    });
  });

  // Windows: woven shuttered vent patch at l=1, glowing shuttered windows at l=2
  if (is2) {
    B.mid(() => {
      for (const a of [0.88, -0.88, 2.32, -2.32]) {
        B.at(Math.sin(a) * (rWall + 0.002), 0.095, Math.cos(a) * (rWall + 0.002), a, () => {
          B.window(0.068, 0.068, { kind: 0, shut: "#5f6b3e" });
        });
      }
    });
  } else {
    // Exposed woven wattle patch on right-front wall (matching reference artwork)
    B.mid(() => {
      const a = 0.78;
      B.at(Math.sin(a) * (rWall + 0.004), 0.086, Math.cos(a) * (rWall + 0.004), a, () => {
        B.box(0, 0, 0.006, 0.095, 0.072, 0.014, { m: M.LOG, c: "#493422", skip: "n" });
        B.fine(() => {
          for (let i = 0; i < 4; i++) {
            B.bar([-0.042, 0.01 + i * 0.016, 0.016], [0.042, 0.01 + i * 0.016, 0.016], 0.006, { m: M.PLANK, c: "#8a6842" });
          }
          for (const sx of [-0.03, 0, 0.03]) {
            B.bar([sx, 0.004, 0.014], [sx, 0.068, 0.014], 0.006, { m: M.LOG, c: DARKW });
          }
        });
      });
    });
  }

  // Multi-tiered flared conical thatch roof with open smoke apex
  const roofProf = [
    [rEave, yEave],
    [rEave * 0.94, yEave + 0.028],
    [rWall * 0.88, yEave + 0.14],
    [rWall * 0.56, yEave + 0.27],
    [rSmoke + 0.012, yApex],
  ];
  B.lathe(0, 0, roofProf, nDrum, { m: M.THATCH, c: thatchC, ao: [0.76, 0.92, 1, 0.96, 0.88] });
  // Solid underside eave soffit ring closing the overhang back to the wall
  B.lathe(0, 0, [[rWall - 0.004, yEave + 0.004], [rEave, yEave]], nDrum, { m: M.THATCH, c: tone(thatchC, 0.55), ao: 0.55 });

  // Overlapping thatch cap bands & lashed hazel binding hoops near crown
  B.mid(() => {
    const bandY = [yEave + 0.15, yEave + 0.275];
    const bandR = [rWall * 0.86, rWall * 0.54];
    for (let i = 0; i < bandY.length; i++) {
      B.lathe(0, 0, [
        [bandR[i] + 0.012, bandY[i] - 0.006],
        [bandR[i] + 0.006, bandY[i] + 0.016],
      ], nDrum, { m: M.THATCH, c: tone(thatchC, 0.82), ao: [0.68, 0.92] });
      B.lathe(0, 0, [
        [bandR[i] + 0.015, bandY[i] - 0.002],
        [bandR[i] + 0.015, bandY[i] + 0.007],
      ], nDrum, { m: M.LOG, c: "#785836", ao: 0.95 });
    }
    B.lathe(0, 0, [
      [rSmoke + 0.022, yApex - 0.016],
      [rSmoke + 0.018, yApex - 0.004],
    ], nDrum, { m: M.LOG, c: "#7a5b38", ao: 0.95 });
  });

  // Open apex smoke collar, dark soot flue & gentle smoke plume
  smokeThroat(B, yApex, rSmoke + 0.014, rSmoke * 0.82, yApex - 0.095, M.THATCH, "#7a5d38");
  B.smoke(0, yApex + 0.035, 0, is2 ? 0.9 : 0.82);
  B.light(0, 0.12, rWall + 0.06, is2 ? 1.5 : 1.1, is2 ? 0.36 : 0.2);

  // Woven wattle perimeter fence (front gap at +z)
  if (B.lod <= 1) wattleFence(B, 0.425, is2 ? 0.096 : 0.088, 0.34, B.lod === 0 ? (is2 ? 12 : 10) : 8);

  // Yard props grounded cleanly inside the fence
  B.mid(() => {
    barrelProp(B, -0.245, 0.004, 0.22, 0.036, 0.082);
    logStack(B, 0.285, 0.004, 0.08, PI * 0.44, is2 ? 4 : 3, 0.155, 0.015, !is2);
    // Tree-stump chopping block right-front
    B.cyl(0.145, 0.004, 0.295, 0.042, 0.056, 7, { m: M.LOG, c: "#6b4b2e", top: { m: M.PLANK, c: PALEW } });
  });
  B.fine(() => {
    clayPotProp(B, -0.205, 0.004, 0.268, 0.026, 0.054);
    bucketProp(B, -0.155, 0.004, 0.248, 0.02, 0.038);
    if (is2) {
      barrelProp(B, -0.28, 0.004, 0.155, 0.033, 0.076, "#745232");
      logStack(B, 0.24, 0.004, -0.18, PI * 0.72, 3, 0.14, 0.014, true);
      sackProp(B, -0.195, 0.004, 0.205, 0.026);
    } else {
      barrelProp(B, -0.275, 0.004, 0.16, 0.031, 0.072, "#745232");
    }
    // Axe wedged into chopping stump
    B.bar([0.145, 0.068, 0.295], [0.205, 0.138, 0.275], 0.009, { m: M.PLANK, c: "#9a7446" });
    B.box(0.145, 0.062, 0.295, 0.032, 0.026, 0.009, { m: M.METAL, c: "#999fa6", ao: 1 });
    // Scattered split billets around stump
    B.bar([0.088, 0.012, 0.295], [0.118, 0.012, 0.318], 0.012, { m: M.LOG, c: "#7d5736" });
    B.bar([0.175, 0.012, 0.335], [0.21, 0.012, 0.322], 0.012, { m: M.LOG, c: "#6e4c2e" });
    // Small leaning shovel near clay pot
    B.bar([-0.185, 0.004, 0.235], [-0.198, 0.115, 0.21], 0.007, { m: M.PLANK, c: "#8a6842" });
    B.box(-0.183, 0.004, 0.237, 0.024, 0.034, 0.006, { m: M.METAL, c: "#5d5e62", ao: 0.9 });
    // Small stones & grass tufts near fence base
    for (const [gx, gz] of [[-0.31, 0.24], [0.28, 0.27], [0.06, 0.37]]) {
      B.box(gx, 0.0, gz, 0.034, 0.02, 0.028, { m: M.ROCK, c: "#8a857b", taper: 0.008, skip: "b" });
      leafClump(B, gx + 0.024, 0.0, gz - 0.012, 0.026, 0.022, 0.024, "#64823e");
    }
  });
}

/* =========================================================================
   GRADE 3 & 4: Rubble-Stone Drum, Dual-Zone Roof, Gabled Porch & Yard Shed
   ========================================================================= */
function buildStead(B, l) {
  const is4 = l >= 4;
  const rWall = is4 ? 0.304 : 0.292;
  const hWall = is4 ? 0.24 : 0.225;
  const nDrum = sides(B, 16, 10, 7);
  const apronY = 0.016;
  const rEave = rWall + 0.098;
  const yEave = hWall - 0.03;
  const ySplit = hWall + 0.148;
  const rSplit = 0.248;
  const yApex = hWall + (is4 ? 0.388 : 0.37);
  const rChim = 0.076;

  // Flagstone ring apron & front entry landing
  B.mid(() => {
    B.cyl(0, -0.22, 0, 0.435, 0.22 + apronY, sides(B, 18, 12, 8), {
      m: M.FLAG, c: FLAGST, top: { m: M.FLAG, c: "#b2a791" }, ao: 0.94,
    });
    B.box(0, -0.22, 0.38, 0.26, 0.22 + apronY, 0.15, { m: M.FLAG, c: "#b5aa94", skip: "b", ao: 0.94 });
    if (is4) {
      B.lathe(0, 0, [[0.442, 0], [0.442, apronY + 0.008], [0.422, apronY + 0.008]], sides(B, 18, 12, 8), {
        m: M.ASHLAR, c: "#9a907e", ao: [0.75, 0.98, 0.9],
      });
    }
  });

  // Sunk rubble foundation & main rubble-stone drum
  B.cyl(0, -0.3, 0, rWall + 0.016, 0.345, nDrum, { m: M.RUBBLE, c: DARKST, open: 1 });
  B.cyl(0, 0.042, 0, rWall, hWall - 0.042, nDrum, { m: M.RUBBLE, c: STONE, open: 1, ao: [0.8, 0.95] });

  // Heavy half-timber bay posts & horizontal wall-plate band
  B.mid(() => {
    const nPosts = is4 ? 10 : 8;
    for (let i = 0; i < nPosts; i++) {
      const a = i * TAU / nPosts + 0.4;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.42) continue;
      B.box(Math.sin(a) * (rWall + 0.006), apronY, Math.cos(a) * (rWall + 0.006), 0.026, hWall - apronY + 0.008, 0.026, {
        m: M.LOG, c: DARKW, skip: "b", ao: [0.72, 0.72, 0.95, 0.95],
      });
    }
    B.lathe(0, 0, [[rWall + 0.012, hWall - 0.022], [rWall + 0.012, hWall + 0.002]], nDrum, { m: M.PLANK, c: DARKW, ao: 0.9 });
  });

  // Mullioned stone-trimmed windows around the drum
  B.mid(() => {
    const wAngles = is4 ? [0.92, -0.92, 1.98, -1.98, PI] : [0.94, -0.94, 2.2, -2.2];
    for (const a of wAngles) {
      B.at(Math.sin(a) * (rWall + 0.003), 0.092, Math.cos(a) * (rWall + 0.003), a, () => {
        B.window(is4 ? 0.08 : 0.072, is4 ? 0.088 : 0.078, { kind: is4 ? 1 : 0, sill: 1, frame: "#8d8472" });
      });
    }
  });

  // Projecting gabled timber entrance porch (+z, face = 0)
  const pz = 0.398, pw = 0.215, pStepY = is4 ? 0.056 : 0.044;
  // Stone porch plinth & front steps
  B.box(0, -0.2, (rWall + pz) / 2, pw + 0.055, 0.2 + pStepY, pz - rWall + 0.055, {
    m: M.ASHLAR, c: "#9a9180", skip: "b", top: { m: M.FLAG, c: "#b4a993" },
  });
  B.box(0, apronY, pz + 0.038, pw + 0.04, (pStepY - apronY) * 0.55, 0.042, {
    m: M.ASHLAR, c: "#b2a895", skip: "b", ao: 0.92,
  });
  // Recessed planked doorway inside porch
  B.at(0, pStepY, rWall - 0.004, 0, () => {
    B.door(0.14, 0.175, { c: is4 ? "#425846" : "#5e3d24", frame: is4 ? "#7f7666" : "#4a3524" });
  });
  // Porch side cheek walls & stout corner posts on stone bases
  for (const s of [-1, 1]) {
    B.box(s * (pw / 2), pStepY, pz, 0.038, 0.036, 0.038, { m: M.ASHLAR, c: "#8a8172", ao: 0.95 });
    B.box(s * (pw / 2), pStepY + 0.036, pz, 0.028, hWall - pStepY - 0.03, 0.028, { m: M.PLANK, c: OAK, ao: 0.95 });
    B.mid(() => {
      B.box(s * (pw / 2), pStepY, (rWall + pz) / 2, 0.024, hWall - pStepY, pz - rWall - 0.014, {
        m: M.PLANK, c: "#65462d", skip: "tb", ao: 0.8,
      });
    });
  }
  // Porch tie beam, arched truss, gable shake roof & crossed horn bargeboards
  B.box(0, hWall - 0.008, pz, pw + 0.045, 0.028, 0.036, { m: M.PLANK, c: DARKW, ao: 0.95 });
  const pLen = pz - (rWall - 0.095);
  const pMidZ = pz - pLen / 2 + 0.01;
  B.at(0, hWall + 0.012, pMidZ, PI / 2, () => {
    B.gable(0, 0, 0, pLen, 0.145, pw + 0.018, {
      m: M.TILE, c: is4 ? "#7c573a" : SHAKE, trim: DARKW, e: 0.028,
      gable: { m: M.TIMBER, c: "#d4c3a0", bays: 0.14 },
    });
  });
  B.mid(() => {
    const bz = pz + 0.036;
    // Crossed bargeboards rising past peak into Norse X-finial horns
    B.bar([-pw / 2 - 0.034, hWall + 0.004, bz], [0.028, hWall + 0.198, bz], 0.016, { m: M.PLANK, c: DARKW });
    B.bar([pw / 2 + 0.034, hWall + 0.004, bz], [-0.028, hWall + 0.198, bz], 0.016, { m: M.PLANK, c: DARKW });
    // Vertical king-post + diagonal truss struts on gable face
    B.bar([0, hWall + 0.016, bz - 0.018], [0, hWall + 0.142, bz - 0.018], 0.014, { m: M.PLANK, c: DARKW });
    B.bar([-0.068, hWall + 0.016, bz - 0.018], [0, hWall + 0.088, bz - 0.018], 0.011, { m: M.PLANK, c: OAK });
    B.bar([0.068, hWall + 0.016, bz - 0.018], [0, hWall + 0.088, bz - 0.018], 0.011, { m: M.PLANK, c: OAK });
  });
  // Twin warm hanging porch lanterns
  B.mid(() => {
    wallLamp(B, -pw / 2 - 0.016, 0.168, pz + 0.012, 2.0, 0.65, 0.85);
    wallLamp(B, pw / 2 + 0.016, 0.168, pz + 0.012, 2.0, 0.65, 0.85);
  });

  // Dual-zone conical roof: golden thatch lower skirt + wood-shake upper cone
  B.lathe(0, 0, [
    [rEave, yEave],
    [rEave * 0.94, yEave + 0.032],
    [rSplit + 0.008, ySplit],
  ], nDrum, { m: M.THATCH, c: is4 ? "#b49655" : THATCH1, ao: [0.78, 0.96, 0.95] });
  B.lathe(0, 0, [[rWall - 0.006, yEave + 0.004], [rEave, yEave]], nDrum, { m: M.PLANK, c: "#493522", ao: 0.55 });

  // Upper wood-shake cone with slight overhanging lip casting natural shadow line
  B.lathe(0, 0, [
    [rSplit + 0.022, ySplit - 0.014],
    [rSplit + 0.01, ySplit + 0.018],
    [rChim + 0.008, yApex],
  ], nDrum, { m: M.TILE, c: is4 ? "#7b563a" : SHAKE, ao: [0.72, 0.96, 0.92] });
  B.lathe(0, 0, [[rSplit - 0.012, ySplit - 0.01], [rSplit + 0.022, ySplit - 0.014]], nDrum, { m: M.PLANK, c: "#463320", ao: 0.5 });

  // Radial gabled dormers (3 at l=3, 4 richer dormers at l=4)
  const dormAngles = is4 ? [0.95, -0.95, 2.18, -2.18] : [1.06, -1.06, PI];
  for (const a of dormAngles) {
    gableDormer(B, a, 0.285, hWall + 0.072, 0.112, 0.088, 0.118, M.TILE, is4 ? "#785337" : SHAKE, DARKW, "#6b4c32", {
      crossed: is4, winKind: is4 ? 1 : 0, eave: 0.018, rise: 0.068,
    });
  }

  // Circular masonry chimney collar crowning apex
  B.cyl(0, yApex - 0.028, 0, rChim + 0.012, 0.095, sides(B, 12, 9, 6), {
    m: M.ASHLAR, c: "#a39987", open: 1, ao: [0.78, 0.96],
  });
  B.lathe(0, 0, [
    [rChim + 0.02, yApex + 0.062],
    [rChim + 0.024, yApex + 0.078],
    [rChim * 0.72, yApex + 0.078],
  ], sides(B, 12, 9, 6), { m: M.ASHLAR, c: "#b8ae9b", ao: [0.85, 1, 0.6] });
  B.mid(() => {
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      B.box(Math.sin(a) * (rChim + 0.008), yApex + 0.032, Math.cos(a) * (rChim + 0.008), 0.022, 0.034, 0.018, {
        m: M.ASHLAR, c: "#998f7e", ao: 0.9,
      });
    }
  });
  smokeThroat(B, yApex + 0.074, rChim * 0.85, rChim * 0.64, yApex - 0.02, M.ASHLAR, "#8d8475");
  B.smoke(0, yApex + 0.1, 0, is4 ? 1.1 : 0.98);
  B.light(0, 0.16, rWall + 0.14, 2.2, 0.55, 1);

  // Lean-to firewood shed on left flank (-x)
  B.mid(() => {
    B.at(-rWall - 0.055, apronY, 0.02, -PI / 2, () => {
      for (const sx of [-0.088, 0.088]) {
        B.box(sx, 0, 0.055, 0.018, 0.118, 0.018, { m: M.LOG, c: DARKW, skip: "b" });
      }
      B.poly([[-0.105, 0.115, 0.068], [0.105, 0.115, 0.068], [0.105, 0.165, -0.055], [-0.105, 0.165, -0.055]], {
        m: M.TILE, c: SHAKE, uv: [[0, 0], [0.21, 0], [0.21, 0.14], [0, 0.14]], ao: [0.85, 0.85, 1, 1],
      });
      B.poly([[-0.105, 0.158, -0.055], [0.105, 0.158, -0.055], [0.105, 0.108, 0.068], [-0.105, 0.108, 0.068]], {
        m: M.PLANK, c: "#4e3824", uv: [[0, 0], [0.21, 0], [0.21, 0.14], [0, 0.14]], ao: 0.55,
      });
      logStack(B, 0, 0, 0.004, 0, is4 ? 4 : 3, 0.145, 0.014);
    });
  });

  // Stone water trough front-left & rustic oak bench front-right
  B.mid(() => {
    B.at(-0.245, apronY, 0.25, 0.65, () => {
      B.box(0, 0, 0, 0.135, 0.052, 0.064, { m: M.ASHLAR, c: "#9a9181", skip: "b", top: { m: M.ASHLAR, c: "#b2a896" } });
      B.box(0, 0.044, 0, 0.105, 0.011, 0.038, { m: M.WATER, c: "#42788a", ao: 0.92 });
      B.fine(() => {
        B.box(-0.045, 0.052, -0.016, 0.014, 0.046, 0.014, { m: M.LOG, c: DARKW });
        B.bar([-0.045, 0.09, -0.014], [-0.045, 0.088, 0.016], 0.007, { m: M.METAL, c: IRON });
      });
    });
    // Rustic bench right of porch
    B.at(0.248, apronY, 0.245, -0.68, () => {
      B.box(0, 0.042, 0, 0.125, 0.014, 0.042, { m: M.PLANK, c: OAK, ao: 0.96 });
      for (const lx of [-0.048, 0.048]) {
        B.box(lx, 0, 0, 0.016, 0.042, 0.034, { m: M.PLANK, c: DARKW, skip: "b" });
      }
    });
  });

  B.fine(() => {
    // Leaning spoked cart wheel left of porch
    B.at(-0.185, apronY + 0.044, 0.34, 0.35, () => {
      B.ring(0, 0, 0, 0.042, 0.007, 10, { m: M.PLANK, c: DARKW, up: 1 });
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 4;
        B.bar([Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0], [-Math.cos(a) * 0.04, -Math.sin(a) * 0.04, 0], 0.005, { m: M.PLANK, c: OAK });
      }
    });
    barrelProp(B, -0.155, apronY, 0.365, 0.028, 0.068);
    sackProp(B, -0.195, apronY, 0.375, 0.022);
    barrelProp(B, -0.355, apronY, -0.115, 0.03, 0.072, "#735030");
    bucketProp(B, 0.158, apronY, 0.372, 0.019, 0.038);
    if (is4) {
      barrelProp(B, 0.335, apronY, 0.095, 0.03, 0.07);
      flowerBox(B, 0.195, apronY, 0.335, -0.52, 0.088, 0.028, 0.03, 9);
    }
    // Dried herb bundles & climbing ivy beside front-left wall window
    herbBundle(B, -0.258, 0.145, 0.165, -1.0);
    herbBundle(B, -0.215, 0.142, 0.218, -0.78);
    for (const [ix, iy, iz] of [[-0.175, 0.04, 0.242], [-0.19, 0.08, 0.232], [-0.205, 0.118, 0.22]]) {
      leafClump(B, ix, iy, iz, 0.032, 0.034, 0.026, "#4d7036");
    }
  });
}

/* =========================================================================
   GRADE 5: Grand Raised Ashlar Hall, Slate Aisle, Clerestory & Cupola Spire
   ========================================================================= */
function buildGrandHall(B) {
  const nMain = sides(B, 12, 9, 6);
  const nTer = sides(B, 20, 12, 8);
  const rTer = 0.442, yTer = 0.068;
  const rDrum = 0.296, yDrumTop = 0.278;
  const rAisleEave = 0.382, yAisleEave = 0.256;
  const rCler = 0.228, yClerTop = 0.482;
  const rUpEave = 0.262, yUpEave = 0.474;
  const rCupola = 0.058, yCupolaBase = 0.648, yCupolaTop = 0.722;

  // 1. Raised dressed-ashlar terrace plinth with coping cornice
  B.cyl(0, -0.3, 0, rTer, 0.3 + yTer, nTer, {
    m: M.ASHLAR, c: "#a89d8a", top: { m: M.FLAG, c: "#bfb49d" }, ao: [0.65, 0.96],
  });
  B.mid(() => {
    B.lathe(0, 0, [
      [rTer + 0.008, yTer - 0.016],
      [rTer + 0.008, yTer + 0.004],
      [rTer - 0.014, yTer + 0.004],
    ], nTer, { m: M.ASHLAR, c: "#c2b8a3", ao: [0.85, 1, 0.92] });
  });

  // Grand front stair flight (+z, face = 0, max z = 0.458 <= 0.47) & newel piers
  for (let i = 0; i < 3; i++) {
    const sy = yTer * (3 - i) / 3;
    B.box(0, 0, 0.416 + i * 0.016, 0.256 - i * 0.006, sy, 0.02, {
      m: M.ASHLAR, c: i % 2 ? "#c2b7a1" : "#b8ad97", skip: "b", ao: 0.95,
    });
  }
  for (const s of [-1, 1]) {
    B.box(s * 0.148, 0, 0.402, 0.046, yTer + 0.062, 0.046, {
      m: M.ASHLAR, c: "#bdb39d", skip: "b", top: { m: M.ASHLAR, c: "#d1c7b2" }, ao: 0.95,
    });
    // Twin tripod fire braziers atop the front stair newel piers
    B.mid(() => brazier(B, s * 0.148, yTer + 0.062, 0.402, 0.88));
  }

  // Timber X-rail balustrade wrapping terrace edge
  if (B.lod <= 1) {
    const rBal = rTer - 0.012, yRail = yTer + 0.062, gap = 0.36;
    const nSeg = B.lod === 0 ? 12 : 8;
    for (let i = 0; i < nSeg; i++) {
      const a0 = gap + (TAU - gap * 2) * i / nSeg;
      const a1 = gap + (TAU - gap * 2) * (i + 1) / nSeg;
      const x0 = Math.sin(a0) * rBal, z0 = Math.cos(a0) * rBal;
      const x1 = Math.sin(a1) * rBal, z1 = Math.cos(a1) * rBal;
      // Intermediate stone/oak piers
      if (i > 0) {
        const stonePier = i === 3 || i === 7 || i === 10 || (B.lod === 1 && i === 4);
        B.box(x0, yTer, z0, stonePier ? 0.032 : 0.015, stonePier ? 0.072 : 0.066, stonePier ? 0.032 : 0.015, {
          m: stonePier ? M.ASHLAR : M.PLANK, c: stonePier ? "#bdb39d" : DARKW, skip: "b", ao: 0.94,
        });
      }
      B.bar([x0, yRail, z0], [x1, yRail, z1], 0.012, { m: M.PLANK, c: OAK });
      B.bar([x0, yTer + 0.018, z0], [x1, yTer + 0.018, z1], 0.01, { m: M.PLANK, c: DARKW });
      B.fine(() => {
        B.bar([x0, yTer + 0.02, z0], [x1, yRail - 0.004, z1], 0.007, { m: M.PLANK, c: "#6b472b" });
        B.bar([x1, yTer + 0.02, z1], [x0, yRail - 0.004, z0], 0.007, { m: M.PLANK, c: "#6b472b" });
      });
    }
  }

  // 2. Dressed ashlar lower 12-bay drum
  B.cyl(0, yTer, 0, rDrum + 0.012, 0.032, nMain, { m: M.ASHLAR, c: "#9a9080", open: 1, ao: [0.76, 0.95] });
  B.cyl(0, yTer + 0.03, 0, rDrum, yDrumTop - yTer - 0.03, nMain, { m: M.ASHLAR, c: ASH, open: 1, ao: [0.85, 0.96] });
  // Oak buttress columns on drum corners
  B.mid(() => {
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + PI / 12;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.34) continue;
      B.box(Math.sin(a) * (rDrum + 0.008), yTer + 0.028, Math.cos(a) * (rDrum + 0.008), 0.022, yDrumTop - yTer - 0.028, 0.022, {
        m: M.PLANK, c: OAK, skip: "b", ao: 0.94,
      });
    }
  });
  // Arched leaded windows & hanging flower boxes in drum bays
  B.mid(() => {
    for (let i = 1; i <= 11; i++) {
      const a = i * TAU / 12;
      if (B.lod === 1 && i % 3 !== 0) continue;
      B.at(Math.sin(a) * (rDrum * Math.cos(PI / 12) + 0.004), yTer + 0.068, Math.cos(a) * (rDrum * Math.cos(PI / 12) + 0.004), a, () => {
        B.window(0.068, 0.095, { kind: 1, sill: 1, frame: "#8d8372" });
      });
      if (B.lod === 0 && (i === 1 || i === 11 || i === 2 || i === 10)) {
        flowerBox(B, Math.sin(a) * (rDrum + 0.015), yTer + 0.004, Math.cos(a) * (rDrum + 0.015), a, 0.088, 0.026, 0.032, i * 3);
      }
    }
  });

  // 3. Grand arched-bargeboard portico (+z, face = 0)
  const pW = 0.195, pZ = 0.352;
  B.at(0, yTer, rDrum - 0.01, 0, () => {
    B.door(0.145, 0.172, { c: "#5a3b22", frame: "#8e8473" });
    B.fine(() => {
      // Double-door vertical center seam & brass ring knockers
      B.bar([0, 0.004, 0.018], [0, 0.17, 0.018], 0.007, { m: M.PLANK, c: "#3a2515" });
      for (const s of [-1, 1]) {
        B.box(s * 0.024, 0.08, 0.02, 0.012, 0.012, 0.01, { m: M.METAL, c: GOLD, ao: 1 });
      }
    });
  });
  for (const s of [-1, 1]) {
    B.box(s * (pW / 2), yTer, pZ, 0.038, 0.034, 0.038, { m: M.ASHLAR, c: "#9a9080", ao: 0.94 });
    B.box(s * (pW / 2), yTer + 0.034, pZ, 0.028, yDrumTop - yTer - 0.03, 0.028, { m: M.PLANK, c: OAK, ao: 0.95 });
    B.mid(() => {
      B.box(s * (pW / 2), yTer, (rDrum + pZ) / 2, 0.022, yDrumTop - yTer, pZ - rDrum, { m: M.PLANK, c: "#5c3f28", skip: "tb", ao: 0.85 });
    });
  }
  B.box(0, yDrumTop - 0.01, pZ, pW + 0.036, 0.026, 0.036, { m: M.PLANK, c: DARKW, ao: 0.95 });
  const pLen = pZ - (rDrum - 0.12);
  B.at(0, yDrumTop + 0.008, pZ - pLen / 2 + 0.01, PI / 2, () => {
    B.gable(0, 0, 0, pLen, 0.135, pW + 0.02, {
      m: M.SLATE, c: SLATE, trim: OAK, e: 0.026,
      gable: { m: M.PLANK, c: "#6b472b" },
    });
  });
  B.mid(() => {
    const bz = pZ + 0.032;
    // Arched oak bargeboard ribs framing the grand portico gable
    const arch = [[-0.12, 0.0], [-0.088, 0.068], [-0.045, 0.112], [0, 0.136], [0.045, 0.112], [0.088, 0.068], [0.12, 0.0]];
    for (let i = 0; i < arch.length - 1; i++) {
      B.bar([arch[i][0], yDrumTop + arch[i][1], bz], [arch[i + 1][0], yDrumTop + arch[i + 1][1], bz], 0.016, { m: M.PLANK, c: OAK });
    }
    dragonCrest(B, 0, yDrumTop + 0.136, bz - 0.002, 0, 1.0, OAK, GOLD);
    wallLamp(B, -pW / 2 - 0.012, yTer + 0.13, pZ + 0.01, 2.2, 0.72, 0.78);
    wallLamp(B, pW / 2 + 0.012, yTer + 0.13, pZ + 0.01, 2.2, 0.72, 0.78);
  });

  // 4. Flared slate lower aisle roof + 12 radial oak ribs + 4 finial dormers
  B.lathe(0, 0, [
    [rAisleEave, yAisleEave],
    [rDrum + 0.03, yAisleEave + 0.042],
    [rCler + 0.006, yAisleEave + 0.138],
  ], nMain, { m: M.SLATE, c: SLATE, ao: [0.76, 0.94, 0.95] });
  B.lathe(0, 0, [[rDrum - 0.008, yAisleEave + 0.006], [rAisleEave, yAisleEave]], nMain, { m: M.PLANK, c: "#3f2e20", ao: 0.5 });

  // Radial oak hip ribs (only at LOD 0/1 to stay far under tris limit)
  B.mid(() => {
    const step = B.lod === 0 ? 1 : 2;
    for (let i = 0; i < 12; i += step) {
      const a = i * TAU / 12 + PI / 12;
      const sx = Math.sin(a), cz = Math.cos(a);
      B.bar([sx * (rAisleEave + 0.006), yAisleEave + 0.004, cz * (rAisleEave + 0.006)],
        [sx * (rCler + 0.008), yAisleEave + 0.136, cz * (rCler + 0.008)], 0.014, { m: M.PLANK, c: OAK });
      if (B.lod === 0) {
        B.bar([sx * (rAisleEave + 0.002), yAisleEave + 0.004, cz * (rAisleEave + 0.002)],
          [sx * (rAisleEave + 0.018), yAisleEave + 0.02, cz * (rAisleEave + 0.018)], 0.011, { m: M.PLANK, c: tone(OAK, 1.1) });
      }
    }
  });
  for (const a of [0.98, -0.98, 2.15, -2.15]) {
    gableDormer(B, a, 0.292, yAisleEave + 0.056, 0.098, 0.072, 0.105, M.SLATE, "#49535e", OAK, "#6b472b", {
      dragon: true, winKind: 1, eave: 0.016, rise: 0.06,
    });
  }

  // 5. Recessed 12-sided glowing clerestory drum
  B.cyl(0, yAisleEave + 0.128, 0, rCler, yClerTop - (yAisleEave + 0.128), nMain, {
    m: M.PLASTER, c: "#c9b796", open: 1, ao: [0.85, 0.96],
  });
  B.mid(() => {
    // Timber cornice band & glowing clerestory window in every bay
    B.lathe(0, 0, [[rCler + 0.014, yClerTop - 0.016], [rCler + 0.014, yClerTop + 0.006]], nMain, { m: M.PLANK, c: DARKW, ao: 0.92 });
    const yWin = yAisleEave + 0.146;
    const step = B.lod === 0 ? 1 : 3;
    for (let i = 0; i < 12; i += step) {
      const a = i * TAU / 12;
      B.at(Math.sin(a) * (rCler * Math.cos(PI / 12) + 0.004), yWin, Math.cos(a) * (rCler * Math.cos(PI / 12) + 0.004), a, () => {
        B.window(0.072, 0.054, { kind: 0, sill: 0, frame: "#5d3e24" });
      });
      if (B.lod === 0) {
        const ap = a + PI / 12;
        B.box(Math.sin(ap) * (rCler + 0.006), yAisleEave + 0.128, Math.cos(ap) * (rCler + 0.006), 0.016, 0.088, 0.016, {
          m: M.PLANK, c: DARKW, skip: "b",
        });
      }
    }
  });

  // 6. Upper ribbed slate cone with verdigris copper seam ribs
  B.lathe(0, 0, [
    [rUpEave, yUpEave],
    [rUpEave * 0.72, yUpEave + 0.056],
    [rCupola + 0.018, yCupolaBase],
  ], nMain, { m: M.SLATE, c: "#54606d", ao: [0.78, 0.96, 0.95] });
  B.lathe(0, 0, [[rCler - 0.006, yUpEave + 0.004], [rUpEave, yUpEave]], nMain, { m: M.PLANK, c: "#3f2e20", ao: 0.5 });

  // Verdigris copper seam ribs & decorative copper collar at cone crown
  B.mid(() => {
    const step = B.lod === 0 ? 1 : 2;
    for (let i = 0; i < 12; i += step) {
      const a = i * TAU / 12 + PI / 12;
      const sx = Math.sin(a), cz = Math.cos(a);
      B.bar([sx * (rUpEave + 0.005), yUpEave + 0.002, cz * (rUpEave + 0.005)],
        [sx * (rCupola + 0.02), yCupolaBase + 0.002, cz * (rCupola + 0.02)], 0.01, { m: M.METAL, c: COPPER });
    }
    B.lathe(0, 0, [
      [rCupola + 0.044, yCupolaBase - 0.032],
      [rCupola + 0.022, yCupolaBase + 0.004],
    ], nMain, { m: M.METAL, c: COPPER, ao: [0.85, 1] });
  });
  // Two charming upper mini-dormers flanking the front face
  B.fine(() => {
    for (const a of [0.68, -0.68]) {
      gableDormer(B, a, 0.168, yUpEave + 0.056, 0.068, 0.048, 0.072, M.SLATE, "#49535e", COPPER, "#5c3f28", {
        winKind: 1, sill: 0, eave: 0.012, rise: 0.044,
      });
    }
  });

  // 7. Open smoke lantern cupola with warm hearth glow & gilded spire finial
  B.cyl(0, yCupolaBase - 0.006, 0, rCupola + 0.012, 0.018, sides(B, 10, 8, 6), { m: M.ASHLAR, c: "#bdb39e", ao: 0.92 });
  // Glowing inner hearth core seen through cupola columns
  B.cyl(0, yCupolaBase + 0.012, 0, rCupola * 0.62, yCupolaTop - yCupolaBase - 0.014, sides(B, 8, 6, 5), {
    m: M.GLOW, c: "#ff9b42", open: 1, ao: 1,
  });
  B.mid(() => {
    const nc = B.lod === 0 ? 8 : 6;
    for (let i = 0; i < nc; i++) {
      const a = i * TAU / nc;
      B.box(Math.sin(a) * rCupola, yCupolaBase + 0.012, Math.cos(a) * rCupola, 0.011, yCupolaTop - yCupolaBase - 0.008, 0.011, {
        m: M.METAL, c: IRON, ao: 0.95,
      });
    }
  });
  // Flared miniature pagoda slate cupola roof
  B.lathe(0, 0, [
    [rCupola + 0.036, yCupolaTop - 0.008],
    [rCupola * 0.72, yCupolaTop + 0.022],
    [0.018, yCupolaTop + 0.058],
  ], sides(B, 10, 8, 6), { m: M.SLATE, c: "#4d5864", ao: [0.78, 0.95, 1] });
  // Gilded bronze-gold spire finial
  B.lathe(0, 0, [
    [0.022, yCupolaTop + 0.054],
    [0.016, yCupolaTop + 0.068],
    [0.021, yCupolaTop + 0.08],
    [0.009, yCupolaTop + 0.098],
    [0, yCupolaTop + 0.168],
  ], sides(B, 8, 6, 5), { m: M.METAL, c: GOLD, ao: [0.85, 0.95, 1, 1, 1] });

  B.smoke(0, yCupolaTop + 0.012, 0, 1.15);
  B.light(0, yCupolaBase + 0.042, 0, 2.4, 0.65, 1);

  // 8. Terrace dressing: banner stands, shields, barrels, front planter boxes
  B.mid(() => {
    bannerStand(B, -0.355, yTer, 0.215, 0.55, 0.23, "#9b7a38");
    bannerStand(B, 0.355, yTer, 0.215, -0.55, 0.23, "#9b7a38");
    barrelProp(B, 0.345, yTer, -0.05, 0.03, 0.072);
    barrelProp(B, 0.33, yTer, -0.13, 0.027, 0.064, "#735030");
  });
  B.fine(() => {
    shieldProp(B, -0.255, yTer, 0.338, 0.38, 0.038, "#6e382e");
    shieldProp(B, -0.305, yTer, 0.295, 0.52, 0.036, "#42566e");
    shieldProp(B, 0.265, yTer, 0.332, -0.4, 0.038, "#6e382e");
    flowerBox(B, -0.235, yTer, 0.365, 0.45, 0.095, 0.028, 0.034, 2);
    flowerBox(B, 0.235, yTer, 0.365, -0.45, 0.095, 0.028, 0.034, 7);
    barrelProp(B, 0.375, yTer, -0.09, 0.026, 0.06, "#6b4a2f");
    // Tiny terracotta planter by portico base
    clayPotProp(B, -0.175, yTer, 0.295, 0.022, 0.044, "#945435");
  });
}

export const ROUNDHOUSE = {
  roundhouse(B, rawL) {
    const l = Math.max(1, Math.min(5, Math.round(rawL || 1)));
    B.room({
      x: 0, z: 0,
      w: 0.38 + l * 0.015,
      d: 0.38 + l * 0.015,
      n: l >= 5 ? 2 : 1,
      base: l >= 5 ? 0.06 : 0.03,
      st: 0.28,
      doors: [[0, 0, 0.13]],
    });
    if (l <= 2) buildPrimitive(B, l);
    else if (l <= 4) buildStead(B, l);
    else buildGrandHall(B);
  },
};

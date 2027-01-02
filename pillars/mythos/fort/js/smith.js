import { burnYard, BURNER_PARTS, drawBurner } from "./burner.js";
import { beast } from "./farmhands.js";
import { guild, grindstand, SMITH_PARTS, drawSmith } from "./blacksmith.js";
import { FURNACE_PARTS, drawBloomery } from "./bloomery.js";
import { heatOf, metalShop } from "./ironwork.js";
import { localRig, timberOrigin } from "./milldrive.js";
/* The blacksmith (Joseph, 23 Dec 2026: "we definitely need a blacksmith, like a deep"): charcoal from the burner's clamp, ore smelted at the forge, and a smithy with a bench for every kind of work: tools, weapons,
   horseshoes, armor. Front to +z. What it is all for, and the master smith, are in kit.js; who makes what of what in trades.js. */
import { MAT as M, tone } from "./build.js"; import { BIG, wing, barrel, crate, lamp, post, table, floor } from "./big.js";
const PI = Math.PI, HP = PI / 2, WOOD = "#8a6442", DARKW = "#5b412b", STONE = "#a79c88", IRON = "#4c4744", STEEL = "#8d939a", h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, fr = (v) => v - Math.floor(v);
export const anvil = (B, x, z, a = 0) => B.at(x, 0, z, a, () => {
  if (B.lod === 2) {
    B.box(0, 0, 0, .11, .115, .11, { m: M.LOG, c: "#6b4e33", skip: "b" });
    B.box(0, .115, 0, .15, .074, .058, { m: M.METAL, c: "#666b72", bottom: 1 });
    return;
  }
  // Iron-banded oak stump (0..0.115) supporting a London-pattern anvil with
  // exact face height ANVIL_TOP = .189.
  B.cyl(0, 0, 0, .068, .115, B.lod ? 7 : 12, { m: M.LOG, c: "#6b4e33", r2: .062, top: { m: M.PLANK, c: "#a07c52" } });
  const I = { m: M.METAL, c: "#666b72", ao: 1 }, D = { m: M.METAL, c: "#3a383c", ao: 1 };
  B.mid(() => {
    for (const y of [.026, .084]) B.lathe(0, 0, [[.067, y], [.066, y + .012]], B.lod ? 7 : 12, D);
  });
  B.box(0, .115, 0, .082, .018, .060, I);
  B.box(0, .133, 0, .044, .022, .038, I);
  B.box(0, .155, 0, .120, .034, .054, I);
  B.mid(() => {
    B.bar([.054, .176, 0], [.126, .180, 0], .027, I);
    B.bar([.118, .178, 0], [.144, .182, 0], .014, I);
    B.box(-.070, .160, 0, .028, .020, .042, I);
  });
  B.fine(() => {
    for (const s of [-1, 1]) B.box(s * .034, .115, .026, .012, .010, .010, D);
  });
});

/* Arched medieval forge furnace with ash vault, brick-voussoir fire arch,
   battered hood, banded brick chimney stack and stepped stone cap. */
const hearth = (B, x, z, h, big = 1, lv = 1) => {
  const sm = lv >= 5 ? M.ASHLAR : M.RUBBLE, sc = lv >= 5 ? "#aba18f" : STONE;
  const bm = M.BRICK, bc = lv >= 4 ? "#8a4836" : "#96543d";
  const w = .48 * big, d = .38;
  const cw = lv >= 5 ? .21 : lv >= 3 ? .19 : .17;
  if (B.lod === 2) {
    B.box(x, 0, z, w, .45, d, { m: sm, c: sc, skip: "b" });
    B.box(x, .45, z - .02, w * .92, .20, d * .88, { m: M.METAL, c: "#4d453f", taper: .14, bottom: 1 });
    B.chimney(x, .63, z - .02, h, { m: bm, c: bc, w: cw, smoke: 0 });
    B.light(x, .35, z + .2, 2.8, .9, 2);
    return;
  }
  // Lower masonry plinth flanking a recessed dark coal/ash vault on +z.
  B.box(x, 0, z - .06, w, .17, d - .12, { m: sm, c: sc });
  for (const s of [-1, 1]) B.box(x + s * (w * .34), 0, z + .09, w * .32, .17, .14, { m: sm, c: sc });
  B.box(x, 0, z + .07, w * .36, .03, .10, { m: M.SOIL, c: "#1d1613", ao: .6 });
  B.box(x, .135, z + .09, w * .40, .035, .14, { m: M.ASHLAR, c: "#b3a895", bottom: 1 });
  // Hearth work table + raised brick/stone back and cheeks.
  B.box(x, .17, z, w + .03, .034, d + .02, { m: M.ASHLAR, c: "#afa491", bottom: 1 });
  B.box(x, .195, z - .01, w * .68, .022, d * .58, { m: M.SOIL, c: "#241a14", ao: .8, bottom: 1 });
  B.mid(() => {
    for (const s of [-1, 1]) B.box(x + s * (w * .42), .204, z - .01, .065, .052, d, { m: sm, c: "#b3a895" });
    B.box(x, .204, z - .15, w, .28, .09, { m: sm, c: sc });
    for (const s of [-1, 1]) B.box(x + s * (w * .38), .204, z - .04, .06, .27, .20, { m: sm, c: sc });
    // Forged iron poker/tongs rest bar across the front lip.
    B.bar([x - w * .45, .186, z + d * .52], [x + w * .45, .186, z + d * .52], .009, { m: M.METAL, c: IRON });
    for (let i = 0; i < 7; i++) B.blob(x + (h1(i) - .5) * .20 * big, .210, z + (h1(i + 5) - .5) * .12, .024, { m: M.CLOTH, c: i % 3 ? "#1f1a18" : "#3a2520", seed: i, tiny: 1 });
  });
  // Live embers, flame, and chimney smoke plume are emitted by drawSmith() when active.
  // Brick voussoir fire-arch framing the firebox opening.
  B.mid(() => {
    const ar = .135 * big;
    for (let i = 0; i < 7; i++) {
      const a = PI * (i + .5) / 7;
      B.box(x + Math.cos(a) * ar, .33 + Math.sin(a) * ar * .85, z + .095, .044, .036, .075, { m: bm, c: i % 2 ? bc : tone(bc, .86) });
    }
  });
  // Iron corner posts supporting the battered metal & brick hood.
  for (const s of [-1, 1]) B.box(x + s * .21 * big, .204, z - .13, .05, .28, .05, { m: M.METAL, c: IRON });
  const H = { m: M.METAL, c: "#4d453f", ao: 1 };
  B.at(x, .45, z - .02, 0, () => {
    const a = .28 * big, b = .20, c = .115, t = .21;
    for (const P of [
      [[-a, 0, b], [a, 0, b], [c, t, c], [-c, t, c]],
      [[a, 0, -b], [-a, 0, -b], [-c, t, -c], [c, t, -c]],
      [[a, 0, b], [a, 0, -b], [c, t, -c], [c, t, c]],
      [[-a, 0, -b], [-a, 0, b], [-c, t, c], [-c, t, -c]],
    ]) B.poly(P, H);
    B.poly([[-a, .004, -b], [a, .004, -b], [a, .004, b], [-a, .004, b]], { m: M.METAL, c: "#2b2622", ao: .5 });
  });
  // Stepped brick & stone stack with iron tension bands at L2+.
  B.chimney(x, .63, z - .02, h, { m: bm, c: bc, w: cw, smoke: 0 });
  if (lv >= 2) B.mid(() => {
    const bands = lv >= 4 ? [.28, .58, .82] : [.35, .72];
    for (const f of bands) B.box(x, .63 + h * f, z - .02, cw + .022, .022, cw + .022, { m: M.METAL, c: IRON, bottom: 1 });
    B.box(x, .63 + h - .02, z - .02, cw + .065, .040, cw + .065, { m: M.ASHLAR, c: "#b5aa96", bottom: 1 });
    if (lv >= 4) for (const s of [-1, 1]) B.cyl(x + s * .048, .63 + h + .02, z - .02, .034, .09, 8, { m: M.BRICK, c: "#9a523c" });
  });
  B.light(x, .35, z + .2, 2.8, .9, 2);
};

export const bellows = (B, x, z, a = 0, bare = false) => B.at(x, 0, z, a, () => {
  if (B.lod === 2) { B.box(0, 0, 0, .22, bare ? .22 : .29, .30, { m: M.PLANK, c: "#6a4630", skip: "b" }); return; }
  for (const s of [-1, 1]) {
    B.box(s * .10, 0, .10, .052, .026, .052, { m: M.ASHLAR, c: "#a89d8a" });
    post(B, s * .10, .10, .34, DARKW, .032);
  }
  B.box(0, .20, 0, .17, .018, .31, { m: M.PLANK, c: WOOD, ao: 1, bottom: 1 });
  B.mid(() => {
    B.bar([0, .21, -.15], [0, .20, -.28], .026, { m: M.METAL, c: IRON });
    B.bar([-.10, .32, .10], [.10, .32, .10], .014, { m: M.METAL, c: IRON });
  });
  if (bare) return;
  B.box(0, .218, .01, .142, .058, .26, { m: M.CLOTH, c: "#6a4630", ao: 1, taper: .02 });
  B.box(0, .276, .01, .156, .016, .29, { m: M.PLANK, c: "#9a7448", ao: 1, bottom: 1 });
  B.mid(() => {
    B.bar([0, .32, .10], [0, .42, .26], .018, { m: M.LOG, c: "#7a5a3c" });
    B.bar([0, .42, .26], [0, .28, .26], .008, { m: M.METAL, c: IRON });
  });
});

export const trough = (B, x, z, w = .30, stone = false) => {
  if (stone) {
    B.box(x, 0, z, w + .04, .125, .17, { m: M.ASHLAR, c: "#a99e8b", skip: "b" });
    B.mid(() => {
      for (const s of [-1, 1]) B.box(x, .125, z + s * .072, w + .05, .022, .032, { m: M.ASHLAR, c: "#bdb29d", bottom: 1 });
      for (const s of [-1, 1]) B.box(x + s * (w / 2 + .008), .125, z, .032, .022, .12, { m: M.ASHLAR, c: "#bdb29d", bottom: 1 });
      B.bar([x - w / 2 - .03, .19, z], [x - w / 2 + .03, .17, z], .012, { m: M.METAL, c: "#5a534c" });
      B.box(x - w / 2 - .03, 0, z, .032, .19, .032, { m: M.ASHLAR, c: "#9a9080" });
    });
    B.poly([[x - w / 2 + .015, .127, z + .056], [x + w / 2 - .015, .127, z + .056], [x + w / 2 - .015, .127, z - .056], [x - w / 2 + .015, .127, z - .056]], { m: M.WATER, c: "#3a5c6c", ao: 1 });
    return;
  }
  B.box(x, 0, z, w, .11, .14, { m: M.PLANK, c: "#6b4e33", skip: "b" });
  B.mid(() => {
    for (const s of [-1, 1]) B.box(x + s * (w / 2 - .015), 0, z, .026, .122, .148, { m: M.METAL, c: IRON });
    B.box(x, .085, z, w + .006, .016, .148, { m: M.METAL, c: IRON, bottom: 1 });
  });
  B.poly([[x - w / 2 + .02, .1125, z + .05], [x + w / 2 - .02, .1125, z + .05], [x + w / 2 - .02, .1125, z - .05], [x - w / 2 + .02, .1125, z - .05]], { m: M.WATER, c: "#3a5866", ao: 1 });
};

/* Wheelwright tyre rack & hanging rims along the east dwarf wall (L2+). */
const tyreRack = (B, x, z, n = 3) => B.mid(() => B.at(x, 0, z, 0, () => {
  for (const dz of [-.18, .18]) post(B, 0, dz, .30, DARKW, .030);
  B.box(0, .27, 0, .032, .026, .42, { m: M.PLANK, c: "#6b4e33", bottom: 1 });
  B.box(0, .02, 0, .09, .020, .38, { m: M.PLANK, c: DARKW });
  for (let i = 0; i < n; i++) B.at(0, .125, -.11 + i * .11, HP, () => B.ring(0, 0, 0, .095, .012, B.lod ? 8 : 14, { m: M.METAL, c: i % 2 ? IRON : "#555960", up: 1 }));
}));

/* Segmental stone arch span between adjacent arcade piers at L5. */
const stoneArchSpan = (B, xA, xB, z, y0, yTop, mat) => {
  const mx = (xA + xB) / 2, r = (xB - xA) / 2 - .038, segs = B.lod ? 3 : 5;
  B.mid(() => {
    for (let k = 0; k < segs; k++) {
      const a0 = PI * k / segs, a1 = PI * (k + 1) / segs;
      const X = (a) => mx - Math.cos(a) * r, Y = (a) => y0 + Math.sin(a) * (yTop - y0 - .04);
      for (const s of [1, -1]) {
        const P = [[X(a0), Y(a0), z + s * .048], [X(a1), Y(a1), z + s * .048], [X(a1), yTop, z + s * .048], [X(a0), yTop, z + s * .048]];
        B.poly(s > 0 ? P : P.reverse(), { ...mat, ao: 1, uv: P.map((v) => [v[0], v[1]]) });
      }
      B.bar([X(a0), Y(a0), z], [X(a1), Y(a1), z], .028, { ...mat, c: tone(mat.c, k % 2 ? .92 : 1.04) });
    }
  });
};

/* a work bench and what lies on it, by kind */
export const sword = (B, a, b, c = STEEL) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]; B.bar(at(.24), b, .016, { m: M.METAL, c }); B.bar(a, at(.22), .013, { m: M.CLOTH, c: "#4a3020" }); const g = at(.23); B.box(g[0], g[1] - .006, g[2], .050, .012, .016, { m: M.METAL, c: "#b98f3a", ao: 1 }); };
const shield = (B, x, y, z, r, c, a = 0) => B.lod === 2 ? B : B.at(x, y, z, a, () => { const n = B.lod ? 8 : 14, P = [], q = []; for (let i = 0; i < n; i++) { const A = i / n * PI * 2; P.push([Math.cos(A) * r, Math.sin(A) * r, 0]); q.push([Math.cos(A) * .5 + .5, Math.sin(A) * .5 + .5]); } B.poly(P, { m: M.CLOTH, c, uv: q, ao: 1 }); B.mid(() => { B.ring(0, 0, .002, r, .008, n, { m: M.METAL, c: "#6d7076", up: 1 }); B.blob(0, 0, .006, r * .24, { m: M.METAL, c: "#9a9fa6", sq: 1, seed: 1, tiny: 1 }); }); });
// A separate visor, brow roll and shoulder plates at inspection distance.
function armourTrim(B,s){
  const gold={m:M.METAL,c:"#bd914f"},trim={m:M.METAL,c:"#424b57"};
  B.box(0,.422*s,.036*s,.058*s,.009*s,.006,trim);
  B.box(0,.433*s,.036*s,.061*s,.006*s,.008,gold);
  B.box(0,.395*s,.037*s,.008*s,.044*s,.009,gold);
  B.box(0,.245*s,.048*s,.020*s,.019*s,.008,gold);
  B.lathe(0,0,[[.068*s,.155*s],[.068*s,.165*s]],11,gold);
  for(const d of [-1,1]){
    B.bar([.004*d,.315*s,.064*s],[.044*d,.355*s,.045*s],.006,gold);
    B.bar([.012*d,.307*s,.06*s],[.051*d,.334*s,.034*s],.007,trim);
    B.dome(.062*d,.348*s,.004,.032,.031,8,trim);
    B.box(.064*d,.34*s,.028,.044,.009,.018,gold);
  }
}
const mail = (B, x, z, s = 1, a = 0, helm = 1) => B.at(x, 0, z, a, () => { if (B.lod === 2) { B.box(0, 0, 0, .10 * s, .44 * s, .07 * s, { m: M.METAL, c: "#7f858c", ao: 1, skip: "b" }); return; } B.box(0, 0, 0, .10 * s, .014, .10 * s, { m: M.PLANK, c: DARKW }); B.bar([0, 0, 0], [0, .18 * s, 0], .018 * s, { m: M.LOG, c: "#6b4e33" }); const n = B.lod ? 6 : 11, C = { m: M.METAL, c: "#7f858c", ao: 1 }; B.lathe(0, 0, [[.066 * s, .14 * s], [.060 * s, .20 * s], [.046 * s, .255 * s], [.060 * s, .32 * s], [.062 * s, .362 * s], [.026 * s, .388 * s]], n, C); B.mid(() => { for (const q of [-1, 1]) B.bar([q * .048 * s, .362 * s, 0], [q * .092 * s, .27 * s, .01], .036 * s, C); B.lathe(0, 0, [[.0485 * s, .248 * s], [.0485 * s, .264 * s]], n, { m: M.CLOTH, c: "#5a3b26", ao: 1 }); }); if (helm) { B.fine(()=>armourTrim(B,s)); B.lathe(0, 0, [[.036 * s, .395 * s], [.038 * s, .435 * s], [.028 * s, .465 * s], [0, .485 * s]], n, { m: M.METAL, c: "#9a9fa6", ao: 1 }); B.fine(() => B.box(0, .400 * s, .036 * s, .010 * s, .045 * s, .008, { m: M.METAL, c: "#8a8f96", ao: 1 })); } });
const bench = (B, x, z, w, a, on) => B.at(x, 0, z, a, () => { if (B.lod === 2) { B.box(0, 0, 0, w, .147, .15, { m: M.PLANK, c: "#7a5a3c", skip: "b" }); return; } B.box(0, .125, 0, w, .022, .15, { m: M.PLANK, c: "#8a6442", ao: 1, bottom: 1 }); for (const s of [-1, 1]) for (const q of [-1, 1]) B.box(s * (w / 2 - .03), 0, q * .05, .030, .125, .030, { m: M.PLANK, c: DARKW }); B.mid(() => { B.box(0, .045, 0, w - .06, .012, .11, { m: M.PLANK, c: "#7a5a3c", ao: 1 }); on(.147); }); });
export const FIRE = [.30, -.40], ANVIL = [.30, .10], ANVIL2 = [-.24, .16];
const clamp1 = (B, x, z, r, k) => { /* the clamp: wood stacked on end, turfed over and earthed up, breathing smoke through holes near the foot */ B.blob(x, -.02, z, r, { m: M.SOIL, c: "#4a3a2b", sq: .78, half: 1, bump: .10, seed: k }); B.mid(() => { for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + k; B.blob(x + Math.cos(a) * r * .62, r * .42, z + Math.sin(a) * r * .62, r * .26, { m: M.LEAF, c: ["#5d6b38", "#6b7440", "#4f5c32"][i % 3], sq: .45, seed: i + k, tiny: 1 }); } for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .4 + k; B.box(x + Math.cos(a) * r * .93, .045, z + Math.sin(a) * r * .93, .05, .04, .05, { m: M.SOIL, c: "#15100c", ao: .5 }); } /* the foot of the stack shows: billets leaning in all round, the earth sliding down between them */ const n = Math.round(r * (B.lod ? 40 : 74)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = h1(i + k * 7), R1 = r * (1.03 + .03 * q), R2 = r * (.84 + .04 * q); B.bar([x + Math.cos(a) * R1, -.01, z + Math.sin(a) * R1], [x + Math.cos(a) * R2, r * (.36 + .08 * q), z + Math.sin(a) * R2], (B.lod ? .062 : .036) * (.85 + .3 * q), { m: M.LOG, c: ["#4a382a", "#5a4532", "#3d2f24"][i % 3] }); } B.disc(x, r * .775, z, r * .14, 8, { m: M.SOIL, c: "#1a120d", ao: .6 }); }); };
export const SMITHS = {
  /* 2 by 2, out where the smoke troubles nobody. Wood is stacked, covered with turf and earth, and smoulders for days without ever burning */
  charcoal(B, l) { burnYard(B,l,clamp1); },
  /* 3 by 3. Grounded in smithy-lv1/3/5 plates:
     L1 village timber-and-thatch forge shed -> L2 farrier + ridge vent ->
     L3 two-storey jettied half-timbered red-tile bladesmith -> L4 twin-hearth
     slate armourer -> L5 stone-arcaded guild court with upper gallery. */
  smithy(B, l, live = false) {
    const R = l < 3 ? { m: M.THATCH, c: "#8e7d50" } : l < 4 ? { m: M.TILE, c: "#9e4f34" } : { m: M.SLATE, c: l === 5 ? "#434b59" : "#4f5866" };
    const W = l < 2 ? { m: M.LOG, c: "#7a5a3c" } : l < 5 ? { m: M.RUBBLE, c: "#a99e89" } : { m: M.ASHLAR, c: "#b2a794" };
    const TRIM = { m: M.ASHLAR, c: "#bcb19c" };
    const H = .66, w = 1.86, x0 = .22, zb = -1.06, zf = -.10;
    // Courtyard ground: earth perimeter + cobble apron at L1-L2; kerbed flagstones at L3-L5 (kerb <= .030 so pickup bay stays open).
    floor(B, 2.88, 2.88, l < 3 ? { m: M.SOIL, c: "#7b694f" } : { m: M.FLAG, c: l === 5 ? "#a2998b" : "#93897a" });
    if (l < 3) {
      B.box(.18, .010, .38, 1.86, .016, 1.18, { m: M.FLAG, c: "#8e8475", skip: "b" });
    } else B.mid(() => {
      for (const s of [-1, 1]) B.box(0, .012, s * 1.40, 2.88, .018, .09, TRIM);
      for (const s of [-1, 1]) B.box(s * 1.40, .012, 0, .09, .018, 2.74, TRIM);
    });
    // West domestic/guild wing (registers B.rooms cleanly for inside.js).
    wing(B, l, {
      x: -1.00, z: -.54, w: .82, d: 1.24, turned: 0, n: l > 2 ? 2 : 1,
      W: l < 2 ? { m: M.LOG, c: "#7a5a3c" } : l < 5 ? { m: M.TIMBER, c: "#dfd0b0", bays: .19 } : { m: M.TIMBER, c: "#e6d8bc", bays: .17 },
      R, win: { w: .095, h: .135, shut: l >= 3 ? "#4b382b" : "#5a3a2c" },
      doors: [{ u: 0, c: "#4a3322" }], chimneys: l >= 5 ? [[-.28, -.12]] : [], jetty: l >= 3 ? .035 : 0,
      dormers: l >= 3 ? { n: 1 } : null
    });
    // Forge hall rear wall, low rubble dwarf wall on east, and open front bay posts / arcade.
    B.box(x0, 0, zb, w, H + .04, .10, { ...W, skip: "b" });
    B.box(x0 + w / 2, 0, zb + .32, .10, H + .04, .64, { ...W, skip: "b" });
    if (l < 3) {
      // L1-L2 drystone dwarf wall closing the east edge of the forge yard.
      B.box(x0 + w / 2, 0, .18, .12, .22, .86, { m: M.RUBBLE, c: "#9a907d" });
      B.mid(() => B.box(x0 + w / 2, .22, .18, .14, .026, .88, TRIM));
    } else {
      // L3-L5 stone east gable wall stub framing the forge bay.
      B.box(x0 + w / 2, 0, -.24, .11, H + .04, .46, { ...W, skip: "b" });
      B.mid(() => B.box(x0 + w / 2, 0, .42, .12, .24, .86, { ...W }));
    }
    const n = 4, postsX = [];
    for (let i = 0; i < n; i++) {
      const x = x0 - w / 2 + .05 + i * (w - .10) / (n - 1);
      postsX.push(x);
      if (l === 5) {
        // Chamfered dressed ashlar piers carrying the L5 guild arcade.
        B.box(x, 0, zf, .092, H, .092, W);
        B.mid(() => {
          B.box(x, 0, zf, .108, .09, .108, TRIM);
          B.box(x, H - .05, zf, .112, .05, .112, TRIM);
        });
      } else {
        B.mid(() => B.box(x, 0, zf, .082, .075, .082, TRIM));
        B.box(x, B.lod === 2 ? 0 : .075, zf, .056, B.lod === 2 ? H : H - .075, .056, { m: M.PLANK, c: DARKW });
        B.mid(() => {
          for (const s of [-1, 1]) {
            if (x + s * .14 < x0 + w / 2 && x + s * .14 > x0 - w / 2)
              B.bar([x, H - .18, zf], [x + s * .14, H - .02, zf], l >= 3 ? .030 : .026, { m: M.PLANK, c: "#6b4e33" });
          }
        });
      }
    }
    // L5 segmental ashlar arcade arches and stepped outer buttress piers.
    if (l === 5) {
      for (let i = 0; i < postsX.length - 1; i++) stoneArchSpan(B, postsX[i], postsX[i + 1], zf, .44, H, W);
      B.mid(() => {
        for (const s of [-1, 1]) {
          const bx = x0 + s * (w / 2 + .13);
          B.box(bx, 0, zf, .16, .26, .16, TRIM);
          B.box(bx, .26, zf, .12, .22, .12, W);
          B.bar([bx, .42, zf], [x0 + s * (w / 2 - .02), H - .04, zf], .055, TRIM);
        }
      });
    }
    B.box(x0, H - .04, zf, w + .06, .058, .072, l === 5 ? TRIM : { m: M.PLANK, c: "#6b4e33" });
    // L5 upper jettied half-timbered guild gallery over the forge hall.
    const roofY = l === 5 ? H + .32 : H + .015;
    if (l === 5) {
      B.box(x0, H + .018, (zb + zf) / 2 + .02, w + .06, .30, zf - zb + .08, { m: M.TIMBER, c: "#e6d8bc", bays: .17 });
      B.mid(() => {
        B.box(x0, H + .01, zf + .06, w + .08, .028, .04, { m: M.PLANK, c: DARKW, bottom: 1 });
        for (const u of [-.62, -.02, .56]) {
          B.at(x0 + u, H + .09, zf + .09, 0, () => B.window(.16, .15, { kind: 1, frame: "#4a3626" }));
        }
        // Central projecting leaded-glass gable oriel over the master's hall.
        B.box(x0, H + .06, zf + .16, .34, .22, .14, { m: M.TIMBER, c: "#e6d8bc", bays: .14, bottom: 1 });
        B.gable(x0, H + .28, zf + .16, .38, .12, .18, { ...R, gable: { m: M.TIMBER, c: "#e6d8bc" }, e: .03 });
        B.at(x0, H + .10, zf + .232, 0, () => B.window(.14, .13, { kind: 1, frame: "#3a2a1e" }));
      });
    }
    B.gable(x0, roofY, (zb + zf) / 2, w, l === 5 ? .48 : .44, zf - zb, { ...R, gable: l < 4 ? { m: M.PLANK, c: "#7a5a3c" } : W, e: .09 });
    // Thatch ridge poles (L1-L2), ridge smoke louver (L2+), L3 stone shoulder & iron cresting (L5).
    if (l < 3) B.mid(() => {
      for (let i = -3; i <= 3; i++) {
        const rx = x0 + i * .24;
        for (const s of [-1, 1]) B.bar([rx - .02, roofY + .44, (zb + zf) / 2], [rx + .02, roofY + .49, (zb + zf) / 2 + s * .07], .014, { m: M.LOG, c: "#6f5336" });
      }
    });
    if (l > 1) B.mid(() => {
      const ly = roofY + (l === 5 ? .39 : .36);
      B.box(x0 - .42, ly, (zb + zf) / 2, .48, .11, .17, { m: M.PLANK, c: "#6b4e33", bottom: 1 });
      B.gable(x0 - .42, ly + .11, (zb + zf) / 2, .50, .10, .20, { ...R, gable: { m: M.PLANK, c: "#6b4e33" }, e: .035 });
    });
    if (l >= 3) B.mid(() => {
      // Dressed bargeboard finials and iron tie-rod bracing the master smithy roof.
      for (const s of [-1, 1]) B.box(x0 + s * (w / 2 - .04), H + .01, zf - .02, .11, .035, .11, TRIM);
      B.bar([x0 - .64, H - .03, zf], [x0 + 1.06, H - .03, zf], .010, { m: M.METAL, c: IRON });
      // Post-vice bolted to the east tool rail corner.
      B.box(1.18, 0, .06, .08, .14, .08, { m: M.PLANK, c: DARKW });
      B.box(1.18, .14, .06, .065, .048, .052, { m: M.METAL, c: IRON, bottom: 1 });
      B.bar([1.14, .165, .09], [1.22, .165, .09], .009, { m: M.METAL, c: STEEL });
    });
    if (l === 5) B.mid(() => {
      for (let i = -4; i <= 4; i++) B.bar([x0 + i * .20, roofY + .48, (zb + zf) / 2], [x0 + i * .20, roofY + .55, (zb + zf) / 2], .008, { m: M.METAL, c: IRON });
      B.bar([x0 - .85, roofY + .52, (zb + zf) / 2], [x0 + .85, roofY + .52, (zb + zf) / 2], .007, { m: M.METAL, c: IRON });
    });
    // Projecting timber canopy sheltering the main hearth mouth at [.92, .20].
    B.mid(() => {
      B.box(.92, H - .03, .14, .68, .045, .50, { m: M.PLANK, c: "#6b4e33", bottom: 1 });
      B.gable(.92, H + .015, .14, .70, .18, .52, { ...R, gable: { m: M.PLANK, c: "#7a5a3c" }, e: .05 });
      B.box(.62, 0, .36, .065, .07, .065, TRIM);
      B.box(.62, .07, .36, .048, H - .09, .048, { m: M.PLANK, c: DARKW });
    });
    // Main hearth at [.92, .20], bellows at [1.28, .24]; twin vaulted hearth at L4+.
    const [fx, fz] = FIRE;
    hearth(B, fx + .62, .20, l > 3 ? 1.18 : l > 2 ? 1.02 : .84, 1, l);
    bellows(B, fx + .62 + .36, .24, PI * .5 + .2, true);
    if (l >= 4) hearth(B, -.26, -.54, l === 5 ? 1.16 : 1.00, .86, l);
    void fz;
    // Primary anvil [.30, .36], quench trough [.30, .72], secondary anvil [-.24, .50].
    anvil(B, ANVIL[0], ANVIL[1] + .26, .2);
    trough(B, .30, .72, .34, l >= 4);
    if (l > 2) anvil(B, ANVIL2[0], ANVIL2[1] + .34, -.4);
    // Tool bench + hanging wall tools (empty fixtures when live === true).
    bench(B, -1.00, .46, .52, .06, (y) => {
      if (live) return;
      for (let i = 0; i < 4; i++) {
        const u = -.19 + i * .125;
        B.bar([u, y + .008, -.05], [u + .02, y + .008, .05], .012, { m: M.PLANK, c: "#a07a4c" });
        B.box(u + .02, y, .05, i % 2 ? .055 : .036, .020, .026, { m: M.METAL, c: STEEL, ao: 1 });
      }
    });
    if (!live) B.mid(() => {
      for (let i = 0; i < 5; i++) {
        const u = x0 - .55 + i * .16;
        B.bar([u, .28, zb + .062], [u, .52, zb + .062], .010, { m: M.PLANK, c: "#a07a4c" });
        B.box(u, .50, zb + .066, i % 2 ? .07 : .045, .04, .014, { m: M.METAL, c: STEEL, ao: 1 });
      }
    });
    // L2+ weapon bench, rack, shields, grindstone, farrier rail & wheelwright tyre rack.
    if (l > 1) {
      bench(B, -.98, .98, .54, -.05, (y) => {
        if (live) return;
        for (let i = 0; i < 3; i++) sword(B, [-.21, y + .010, -.045 + i * .045], [.18, y + .010, -.040 + i * .045]);
      });
      B.at(-.40, 0, 1.18, .1, () => {
        for (const s of [-1, 1]) post(B, s * .22, 0, .26, DARKW, .03);
        B.box(0, .22, 0, .48, .022, .03, { m: M.PLANK, c: DARKW, bottom: 1 });
        B.box(0, .06, 0, .48, .022, .03, { m: M.PLANK, c: DARKW, bottom: 1 });
        if (!live) B.mid(() => {
          for (let i = 0; i < 6; i++) sword(B, [-.18 + i * .072, .36, .03], [-.18 + i * .072, .02, .045]);
        });
      });
      if (!live) for (let i = 0; i < Math.min(3, l - 1); i++) shield(B, -.46 + i * .20, .115, 1.33, .088, ["#7a2f2a", "#3f5a3c", "#37506c"][i], 0);
      grindstand(B);
      // Farrier rail along east border (x = 1.30), keeping x ∈ [.46..1.14], z ∈ [.84..1.48] open for yardstock!
      B.at(1.30, 0, .86, 0, () => {
        for (const z of [-.26, .26]) post(B, 0, z, .24, DARKW, .04);
        B.box(0, .20, 0, .034, .034, .60, { m: M.PLANK, c: "#7a5a3c", bottom: 1 });
        if (!live) B.mid(() => {
          for (let i = 0; i < 5; i++) {
            const z = -.20 + i * .10;
            for (const s of [-1, 1]) B.bar([.026, .185, z + s * .018], [.026, .145, z + s * .014], .008, { m: M.METAL, c: STEEL });
            B.bar([.026, .185, z - .018], [.026, .195, z], .008, { m: M.METAL, c: STEEL });
            B.bar([.026, .195, z], [.026, .185, z + .018], .008, { m: M.METAL, c: STEEL });
          }
        });
      });
      barrel(B, 1.30, .54, 0, .05, .11);
      if (l >= 3) tyreRack(B, 1.24, -.46, l === 5 ? 4 : 3);
    }
    guild(B, l);
    // Armor stands placed on the west-front courtyard clear of the pickup bay (empty when live === true).
    if (!live && l > 3) {
      for (let i = 0; i < 4; i++) mail(B, -.72 + i * .22, 1.24 + (i % 2) * .05, .98, -.15 + i * .1);
    }
    // Charcoal bin tucked at [.92, .56] (z max .65), leaving front-right pickup bay unobstructed.
    B.box(.92, 0, .56, .24, .10, .18, { m: M.PLANK, c: "#6b4e33" });
    if (!live) B.mid(() => {
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4, r = .082 * Math.sqrt(i / 18);
        B.blob(.92 + Math.cos(a) * r, .128 - r * .27, .56 + Math.sin(a) * r, .030, { m: M.ROCK, c: i % 3 ? "#332a29" : "#514748", facet: 1, sq: .73, seed: i, tiny: 1 });
      }
    });
    crate(B, -1.28, .16, 0, .13, .2);
    lamp(B, x0 - w / 2 + .05, H - .18, zf + .05);
    lamp(B, x0 + w / 2 - .05, H - .18, zf + .05);
    B.light(x0, .4, .1, 2.2, .5);
    // Hanging wrought-iron horseshoe sign projecting from the west wing corner.
    B.mid(() => {
      B.bar([-.60, .50, -.04], [-.60, .50, .18], .012, { m: M.METAL, c: IRON });
      B.bar([-.60, .42, -.04], [-.60, .50, .06], .009, { m: M.METAL, c: IRON });
      B.at(-.60, .37, .12, HP, () => {
        for (let i = 0; i < 7; i++) {
          const a = -.6 + i * .72, b = a + .72;
          B.bar([Math.sin(a - PI * .69) * -.045, .055 + Math.cos(a - PI * .69) * .05, 0], [Math.sin(b - PI * .69) * -.045, .055 + Math.cos(b - PI * .69) * .05, 0], .013, { m: M.METAL, c: STEEL });
        }
      });
    });
  },
};
for (const n in SMITHS) BIG[n] = SMITHS[n]; void table; void tone;
BIG.smithyyard = (B, l) => SMITHS.smithy(B, l, true);

/* ---------- the goods: one piece (ten) and a stack (a hundred): registered in army.js ---------- */
const lump = (B, x, y, z, r, k, c) => B.blob(x, y, z, r, { m: c === COAL ? M.CLOTH : M.ROCK, c: c[k % c.length], facet: 1, sq: .8, seed: k, tiny: 1 }), ORE = ["#8a5236", "#6f5a50", "#9a6442", "#5f5450"], COAL = ["#231f1d", "#2d2826", "#1b1816"];
export const heap = (B, n, r, s, c) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n) * r, y = (1 - q / r) * r * .75; lump(B, Math.cos(a) * q, y + s * .5, Math.sin(a) * q, s * (.8 + .4 * h1(i)), i, c); } };
export const hammer = (B, x, y, z, a) => B.at(x, y, z, a, () => { B.bar([0, .008, -.055], [0, .008, .045], .009, { m: M.PLANK, c: "#a07a4c" }); B.box(0, 0, .045, .036, .018, .020, { m: M.METAL, c: STEEL, ao: 1 }); });
export const shoe = (B, x, y, z, a) => B.at(x, y, z, a, () => { const P = [[-.018, -.022], [-.024, .002], [-.014, .020], [.014, .020], [.024, .002], [.018, -.022]]; for (let i = 0; i < 5; i++) B.bar([P[i][0], .006, P[i][1]], [P[i + 1][0], .006, P[i + 1][1]], .010, { m: M.METAL, c: STEEL }); });
export const SMITHY = {
  ...FURNACE_PARTS, ...SMITH_PARTS, ...BURNER_PARTS,
  p_ore: (B) => heap(B, 5, .026, .016, ORE), s_ore: (B) => heap(B, 26, .082, .022, ORE), p_charcoal: (B) => heap(B, 5, .026, .015, COAL), s_charcoal: (B) => heap(B, 28, .084, .021, COAL),
  p_tools: (B) => { hammer(B, -.016, 0, 0, .1); hammer(B, .018, 0, .004, -.12); }, s_tools: (B) => { B.box(0, 0, 0, .15, .035, .11, { m: M.PLANK, c: WOOD, ao: 1 }); for (let i = 0; i < 9; i++) hammer(B, (i % 3 - 1) * .044, .036 + (i / 3 | 0) * .018, 0, (i % 2 ? 0 : PI) + .1 * (i % 3 - 1)); },
  p_arms: (B) => { for (const s of [-1, 1]) sword(B, [s * .014, .010, -.075], [s * .014, .010, .085]); }, s_arms: (B) => { B.box(0, 0, 0, .15, .030, .05, { m: M.PLANK, c: DARKW, ao: 1 }); for (let i = 0; i < 7; i++) sword(B, [-.060 + i * .020, .16, .004], [-.060 + i * .020, .012, .010]); shield(B, 0, .075, .034, .046, "#7a2f2a"); },
  p_mail: (B) => { B.box(0, 0, 0, .062, .022, .050, { m: M.METAL, c: "#7f858c", ao: 1 }); B.lathe(0, 0, [[.020, .022], [.021, .036], [.013, .048], [0, .054]], 8, { m: M.METAL, c: "#9a9fa6", ao: 1 }); }, s_mail: (B) => { for (const s of [-1, 1]) B.at(s * .040, 0, 0, s * .2, () => mail(B, 0, 0, .40)); },
  p_shoes: (B) => { shoe(B, -.022, 0, 0, .2); shoe(B, .024, 0, .006, -.3); }, s_shoes: (B) => { B.box(0, 0, 0, .15, .030, .10, { m: M.PLANK, c: WOOD, ao: 1 }); for (let i = 0; i < 12; i++) shoe(B, (i % 3 - 1) * .048, .031 + (i / 6 | 0) * .012, ((i / 3 | 0) % 2 - .5) * .050, i * .7); },
  /* a bar straight from the fire; one spark */ hot: (B) => B.box(0, 0, 0, .020, .012, .13, { m: M.GLOW, c: "#ff8a34", ao: 1 }), spark: (B) => B.box(0, 0, 0, .009, .009, .009, { m: M.GLOW, c: "#ffc060", ao: 1 }),
};
/* ---------- seen ---------- */
// Only a villager actually assigned to this building can play its smith.
// Use the same origin for people and machinery, including rotated plan cores.
function workAt(c,T,y,put,shown,night){
  const {b}=y, R=c.realm, S=c.S;
  if(R.works?.[b.id])return;
  const o=timberOrigin(b,c.L);
  if(!o||!shown(S.project(o.x,o.h,o.z),3*S.cam.z))return;
  const rig=localRig(T,o), p=heatOf(R,y);
  // Reserve one real operator before porters can claim the entire shop.
  // Reuse this identity between tasks. A census releases a reassigned adult.
  const operator=R.people && night<=.9 && !R.stopped?.[b.id] && !R.fires?.shut(b.id)
    && c.part(b.id+"/operator",w=>w.w===b.id && R.people.age(w)>=16);
  const man=(u,v,a,act,phase,gear=null)=>{
    if(!p.active||!R.people||night>.9)return false;
    if(!operator)return false;
    const k=Math.cos(o.yaw),s=Math.sin(o.yaw);
    put("bearded",o.x+k*u+s*v,o.z+k*v-s*u,o.h+.026,o.yaw+a,
      act,phase,.60,[.13,.09,.055],gear,1,operator);
    return true;
  };
  const vapour=(u,h,v,r,opacity)=>{
    const k=Math.cos(o.yaw),s=Math.sin(o.yaw);
    T.push(T.under,[o.x+k*u+s*v,o.h+h,o.z+k*v-s*u,r],[0,-1-opacity,0,0]);
  };
  const draw=b.type==="forge"?drawBloomery:b.type==="charcoal"?drawBurner:drawSmith;
  const aux=b.type==="smithy"&&(b.level||1)>=2&&p.active&&operator&&R.people&&night<=.9
    && c.part(b.id+"/bellows",w=>w.w===b.id&&w.id!==operator.id&&R.people.age(w)>=16);
  const auxMan=aux?(u,v,a,act,phase,gear=null)=>{
    if(!p.active||!R.people||night>.9)return false;
    const k=Math.cos(o.yaw),s=Math.sin(o.yaw);
    put("man",o.x+k*u+s*v,o.z+k*v-s*u,o.h+.026,o.yaw+a,act,phase,.58,[.14,.09,.06],gear,1,aux);
    return true;
  }:null;
  if(b.type==="smithy")draw(rig,y,p,man,S.cam.z>46,vapour,auxMan);
  else draw(rig,y,p,man,S.cam.z>46,vapour);
  if(p.product==="shoes" && b.level>1 && night<.9){
    const co=Math.cos(o.yaw),si=Math.sin(o.yaw);
    beast(T,S,c.L,"horse",o.x+.94*co+1.02*si,o.z+1.02*co-.94*si,o.yaw+.1,0,
      p.progress*8,.37,.262,[.10,.045,.02,0]);
  }
}

export function smithing(c,T,t,size,big,night,put,shown){
  const R=c.realm,Q=R?.trades;
  if(!Q||c.S.cam.z<11)return;
  for(const y of Q.yards())if(metalShop(y.b.type))workAt(c,T,y,put,shown,night);
}

import { beast } from "./farmhands.js";
import { guild, grindstand, SMITH_PARTS, drawSmith } from "./blacksmith.js";
import { FURNACE_PARTS, drawBloomery } from "./bloomery.js";
import { heatOf } from "./ironwork.js";
import { localRig, timberOrigin } from "./milldrive.js";
/* The blacksmith (Joseph, 23 Dec 2026: "we definitely need a blacksmith, like a deep"): charcoal from the burner's clamp, ore smelted at the forge, and a smithy with a bench for every kind of work: tools, weapons,
   horseshoes, armor. Front to +z. What it is all for, and the master smith, are in kit.js; who makes what of what in trades.js. */
import { MAT as M, tone } from "./build.js"; import { BIG, wing, barrel, crate, lamp, post, table, floor, logs } from "./big.js";
const PI = Math.PI, HP = PI / 2, WOOD = "#8a6442", DARKW = "#5b412b", STONE = "#a79c88", IRON = "#4c4744", STEEL = "#8d939a", h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, fr = (v) => v - Math.floor(v);
export const anvil = (B, x, z, a = 0) => B.at(x, 0, z, a, () => { B.cyl(0, 0, 0, .062, .115, B.lod ? 7 : 11, { m: M.LOG, c: "#6b4e33", top: { m: M.PLANK, c: "#a07c52" } }); const I = { m: M.METAL, c: "#6a6e74", ao: 1 }; B.box(0, .115, 0, .075, .018, .055, I); B.box(0, .133, 0, .040, .022, .036, I); B.box(0, .155, 0, .115, .034, .052, I); B.mid(() => { B.bar([.055, .176, 0], [.118, .180, 0], .026, I); B.box(-.068, .160, 0, .024, .020, .040, I); }); });
/* a raised hearth of stone with coals in it, a hood over it and the flue going up. The bellows stand beside */
const hearth = (B, x, z, h, big = 1) => { B.box(x, 0, z, .46 * big, .17, .36, { m: M.RUBBLE, c: STONE }); B.box(x, .17, z, .30 * big, .028, .22, { m: M.SOIL, c: "#241a14", ao: .8 }); B.mid(() => { for (const s of [-1, 1]) B.box(x + s * .20 * big, .17, z, .06, .05, .36, { m: M.ASHLAR, c: "#b3a895" }); for (const s of [-1, 1]) B.box(x, .17, z + s * .15, .36 * big, .05, .06, { m: M.ASHLAR, c: "#b3a895" }); }); B.blob(x, .185, z, .085, { m: M.GLOW, c: "#ff7a2a", sq: .32, half: 1, seed: 2, tiny: 1 }); B.mid(() => { for (let i = 0; i < 7; i++) B.blob(x + (h1(i) - .5) * .20, .195, z + (h1(i + 5) - .5) * .13, .024, { m: M.CLOTH, c: i % 3 ? "#1f1a18" : "#7a2c12", seed: i, tiny: 1 }); }); B.flame(x, .235, z, .55); for (const s of [-1, 1]) B.box(x + s * .21 * big, .21, z - .13, .05, .28, .05, { m: M.METAL, c: IRON }); const H = { m: M.METAL, c: "#5a5048", ao: 1 }; B.at(x, .46, z - .02, 0, () => { const a = .27 * big, b = .20, c = .10, t = .20; for (const [P, q] of [[[[-a, 0, b], [a, 0, b], [c, t, c], [-c, t, c]], 0], [[[a, 0, -b], [-a, 0, -b], [-c, t, -c], [c, t, -c]], 0], [[[a, 0, b], [a, 0, -b], [c, t, -c], [c, t, c]], 0], [[[-a, 0, -b], [-a, 0, b], [-c, t, c], [-c, t, -c]], 0]]) { void q; B.poly(P, H); } B.poly([[-a, .004, -b], [a, .004, -b], [a, .004, b], [-a, .004, b]], { m: M.METAL, c: "#2f2a26", ao: .5 }); }); B.chimney(x, .62, z - .02, h, { m: M.BRICK, c: "#8f5540", w: .17, smoke: 1.7 }); B.light(x, .35, z + .2, 3, 1.15, 2); };
export const bellows = (B, x, z, a = 0) => B.at(x, 0, z, a, () => { for (const s of [-1, 1]) post(B, s * .10, .10, .30, DARKW, .03); B.box(0, .20, 0, .16, .016, .30, { m: M.PLANK, c: WOOD, ao: 1, bottom: 1 }); B.box(0, .216, .01, .135, .055, .25, { m: M.CLOTH, c: "#6a4630", ao: 1, taper: .02 }); B.box(0, .271, .01, .15, .014, .28, { m: M.PLANK, c: "#9a7448", ao: 1, bottom: 1 }); B.mid(() => { B.bar([0, .21, -.15], [0, .20, -.26], .026, { m: M.METAL, c: IRON }); B.bar([0, .30, .12], [.02, .40, .26], .018, { m: M.LOG, c: "#7a5a3c" }); }); });
export const trough = (B, x, z, w = .30) => { B.box(x, 0, z, w, .11, .14, { m: M.PLANK, c: "#6b4e33" }); B.poly([[x - w / 2 + .02, .1125, z + .05], [x + w / 2 - .02, .1125, z + .05], [x + w / 2 - .02, .1125, z - .05], [x - w / 2 + .02, .1125, z - .05]], { m: M.WATER, c: "#3a5866", ao: 1 }); };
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
const clamp1 = (B, x, z, r, k) => { /* the clamp: wood stacked on end, turfed over and earthed up, breathing smoke through holes near the foot */ B.blob(x, -.02, z, r, { m: M.SOIL, c: "#4a3a2b", sq: .78, half: 1, bump: .10, seed: k }); B.mid(() => { for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + k; B.blob(x + Math.cos(a) * r * .62, r * .42, z + Math.sin(a) * r * .62, r * .26, { m: M.LEAF, c: ["#5d6b38", "#6b7440", "#4f5c32"][i % 3], sq: .45, seed: i + k, tiny: 1 }); } for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .4 + k; B.box(x + Math.cos(a) * r * .93, .045, z + Math.sin(a) * r * .93, .05, .04, .05, { m: M.SOIL, c: "#15100c", ao: .5 }); } /* the foot of the stack shows: billets leaning in all round, the earth sliding down between them */ const n = Math.round(r * (B.lod ? 40 : 74)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = h1(i + k * 7), R1 = r * (1.03 + .03 * q), R2 = r * (.84 + .04 * q); B.bar([x + Math.cos(a) * R1, -.01, z + Math.sin(a) * R1], [x + Math.cos(a) * R2, r * (.36 + .08 * q), z + Math.sin(a) * R2], (B.lod ? .062 : .036) * (.85 + .3 * q), { m: M.LOG, c: ["#4a382a", "#5a4532", "#3d2f24"][i % 3] }); } B.disc(x, r * .775, z, r * .14, 8, { m: M.SOIL, c: "#1a120d", ao: .6 }); }); B.smoke(x, r * .80, z, 2.0); B.smoke(x + r * .8, .10, z + r * .3, .8); };
export const SMITHS = {
  /* 2 by 2, out where the smoke troubles nobody. Wood is stacked, covered with turf and earth, and smoulders for days without ever burning */
  charcoal(B, l) {
    floor(B, 1.88, 1.88, { m: M.SOIL, c: "#5a4a3a" }); clamp1(B, .28, .24, l > 2 ? .40 : .44, 1); if (l > 2) clamp1(B, -.44, .46, .30, 4);
    /* the burner's hut: poles leaning together, turf over them */ B.at(-.50, 0, l > 2 ? -.44 : -.30, .5, () => { B.cone(0, 0, 0, .34, .58, B.lod ? 7 : 11, { m: M.THATCH, c: "#7d7a4c" }); B.mid(() => { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + .2; B.bar([Math.cos(a) * .37, 0, Math.sin(a) * .37], [-Math.cos(a) * .03, .66, -Math.sin(a) * .03], .018, { m: M.LOG, c: "#6b5236" }); } B.poly([[-.075, .0, .315], [.075, .0, .315], [.055, .25, .200], [-.055, .25, .200]], { m: M.CLOTH, c: "#6d5a42", ao: .8 }); }); });
    logs(B, .30, -.66, .66, 3, 0); if (l > 1) logs(B, .78, -.20, .52, l > 3 ? 3 : 2, HP); if (l > 3) { for (let i = 0; i < 3; i++) B.box(-.80, i * .10, -.02 + i * .01, .20, .095, .26, { m: M.THATCH, c: "#7a6a44", ao: 1 }); } B.mid(() => { for (let i = 0; i < 9; i++) { const q = h1(i), Q = h1(i + 20); B.blob(.70 + q * .18, .015, .70 + Q * .16, .032, { m: M.CLOTH, c: "#1c1816", facet: 1, seed: i, tiny: 1 }); } B.at(.52, 0, .80, .3, () => { B.lathe(0, 0, [[.055, 0], [.078, .09], [.072, .092], [.04, .07]], 10, { m: M.THATCH, c: "#9a7848" }); for (let i = 0; i < 6; i++) B.blob(Math.cos(i * 2.4) * .034, .092, Math.sin(i * 2.4) * .034, .026, { m: M.CLOTH, c: "#1c1816", facet: 1, seed: i, tiny: 1 }); }); /* a rake and a ladder to mend the earth with */ B.bar([.74, 0, .30], [.60, .40, .22], .012, { m: M.PLANK, c: WOOD }); for (const s of [-.03, .03]) B.bar([-.04 + s, 0, .56], [.10 + s, .36, .34], .013, { m: M.PLANK, c: "#7a5a3c" }); for (let i = 1; i < 5; i++) B.bar([-.07 + i * .028, i * .07, .56 - i * .043], [-.01 + i * .028, i * .07, .56 - i * .043], .010, { m: M.PLANK, c: "#7a5a3c" }); }); if (l > 4) { B.dome(-.10, 0, -.62, .22, .30, B.lod ? 8 : 12, { m: M.BRICK, c: "#96563f" }); B.smoke(-.10, .32, -.62, 1.4); } B.light(.3, .3, .6, 1.5, .35);
  },
  /* 3 by 3. A forge floor open to the yard under one great roof, and a house behind. The first bench is for tools; then come weapons and the farrier; the last has armor and two fires */
  smithy(B, l) {
    const R = l < 2 ? { m: M.THATCH, c: "#8d7c50" } : l < 4 ? { m: M.SLATE, c: "#565c66" } : { m: M.SLATE, c: "#454c5a" }, W = l < 2 ? { m: M.LOG, c: "#7a5a3c" } : l < 4 ? { m: M.RUBBLE, c: "#a99e89" } : { m: M.ASHLAR, c: "#aaa08e" }, H = .66, w = 1.86, x0 = .22, zb = -1.06, zf = -.10; floor(B, 2.88, 2.88, { m: M.FLAG, c: "#8d8375" });
    wing(B, l, { x: -1.02, z: -.62, w: .76, d: 1.10, turned: 0, n: l > 2 ? 2 : 1, W: l < 2 ? { m: M.LOG, c: "#7a5a3c" } : l < 4 ? { m: M.TIMBER, c: "#d8c7a2", bays: .19 } : W, R, win: { w: .09, h: .13, shut: "#5a3a2c" }, doors: [{ u: 0, c: "#4a3322" }], chimneys: [], jetty: 0 });
    /* the great roof: a back wall, posts in front, tie beams, and a slot along the ridge for the heat */ B.box(x0, 0, zb, w, H + .04, .09, { ...W, skip: "b" }); B.box(x0 + w / 2, 0, zb + .30, .09, H + .04, .60, { ...W, skip: "b" }); const n = 4; for (let i = 0; i < n; i++) { const x = x0 - w / 2 + .05 + i * (w - .10) / (n - 1); B.box(x, 0, zf, .070, .06, .070, { m: M.ASHLAR, c: "#b3a895" }); B.box(x, .06, zf, .052, H - .06, .052, { m: M.PLANK, c: DARKW }); B.mid(() => { for (const s of [-1, 1]) if (x + s * .13 < x0 + w / 2 && x + s * .13 > x0 - w / 2) B.bar([x, H - .16, zf], [x + s * .13, H - .02, zf], .026, { m: M.PLANK, c: "#6b4e33" }); }); } B.box(x0, H - .04, zf, w + .04, .055, .06, { m: M.PLANK, c: "#6b4e33" });
    B.gable(x0, H + .015, (zb + zf) / 2, w, .44, zf - zb, { ...R, gable: l < 4 ? { m: M.PLANK, c: "#7a5a3c" } : W, e: .09 }); if (l > 1) B.mid(() => { B.box(x0 - .42, H + .37, (zb + zf) / 2, .46, .10, .16, { m: M.PLANK, c: "#6b4e33" }); B.gable(x0 - .42, H + .47, (zb + zf) / 2, .48, .09, .19, { ...R, gable: { m: M.PLANK, c: "#6b4e33" }, e: .035 }); });
    /* the fire stands just outside the line of the posts, so that it is seen */ const [fx, fz] = FIRE; hearth(B, fx + .62, .20, l > 3 ? 1.02 : .90, 1); bellows(B, fx + .62 + .36, .24, PI * .5 + .2); if (l > 4) hearth(B, -.52, .30, .98, .85); void fz;
    anvil(B, ANVIL[0], ANVIL[1] + .26, .2); trough(B, .30, .72, .34); if (l > 2) anvil(B, ANVIL2[0], ANVIL2[1] + .34, -.4);
    /* tools: hammers, axes, a plough share, on a bench and hung on the wall behind */ bench(B, -.98, .46, .52, .06, (y) => { for (let i = 0; i < 4; i++) { const u = -.19 + i * .125; B.bar([u, y + .008, -.05], [u + .02, y + .008, .05], .012, { m: M.PLANK, c: "#a07a4c" }); B.box(u + .02, y, .05, i % 2 ? .055 : .036, .020, .026, { m: M.METAL, c: STEEL, ao: 1 }); } }); B.mid(() => { for (let i = 0; i < 5; i++) { const u = x0 - .55 + i * .16; B.bar([u, .28, zb + .058], [u, .52, zb + .058], .010, { m: M.PLANK, c: "#a07a4c" }); B.box(u, .50, zb + .062, i % 2 ? .07 : .045, .04, .014, { m: M.METAL, c: STEEL, ao: 1 }); } });
    /* weapons: blades on a bench, a rack of them, a stone to grind on, shields along the edge */ if (l > 1) { bench(B, -.96, .98, .56, -.05, (y) => { for (let i = 0; i < 3; i++) sword(B, [-.22, y + .010, -.045 + i * .045], [.18, y + .010, -.040 + i * .045]); }); B.at(-.40, 0, 1.18, .1, () => { for (const s of [-1, 1]) post(B, s * .22, 0, .26, DARKW, .03); B.box(0, .22, 0, .48, .022, .03, { m: M.PLANK, c: DARKW }); B.box(0, .06, 0, .48, .022, .03, { m: M.PLANK, c: DARKW }); B.mid(() => { for (let i = 0; i < 6; i++) sword(B, [-.18 + i * .072, .36, .03], [-.18 + i * .072, .02, .045]); }); }); for (let i = 0; i < Math.min(3, l - 1); i++) shield(B, -.36 + i * .20, .115, 1.33, .088, ["#7a2f2a", "#3f5a3c", "#37506c"][i], 0); grindstand(B); }
    guild(B,l);
    /* armor on its stands */ if (l > 3) { const N = 4; for (let i = 0; i < N; i++) mail(B, .10 + i * .20, 1.20 + (i % 2) * .06, .98, -.15 + i * .1); }
    /* the farrier: a rail to tie a horse to, shoes on pegs, a keg of nails */ if (l > 1) { B.at(1.12, 0, .98, 0, () => { for (const z of [-.26, .26]) post(B, 0, z, .24, DARKW, .04); B.box(0, .20, 0, .034, .034, .60, { m: M.PLANK, c: "#7a5a3c" }); B.mid(() => { for (let i = 0; i < 5; i++) { const z = -.20 + i * .10; for (const s of [-1, 1]) B.bar([.026, .185, z + s * .018], [.026, .145, z + s * .014], .008, { m: M.METAL, c: STEEL }); B.bar([.026, .185, z - .018], [.026, .195, z + .0], .008, { m: M.METAL, c: STEEL }); B.bar([.026, .195, z], [.026, .185, z + .018], .008, { m: M.METAL, c: STEEL }); } }); }); barrel(B, 1.30, .62, 0, .05, .11); }
    /* Charcoal bin and tool chest. Iron stock follows the tray. */ B.box(.92, 0, .62, .24, .10, .20, { m: M.PLANK, c: "#6b4e33" }); B.mid(() => { for(let i=0;i<18;i++){
      const a=i*2.4,r=.087*Math.sqrt(i/18);
      B.blob(.92+Math.cos(a)*r,.128-r*.27,.62+Math.sin(a)*r,.031,
        {m:M.ROCK,c:i%3?"#332a29":"#514748",facet:1,sq:.73,seed:i,tiny:1});
    } }); crate(B, -1.28, .16, 0, .13, .2); lamp(B, x0 - w / 2 + .05, H - .18, zf + .04); lamp(B, x0 + w / 2 - .05, H - .18, zf + .04); B.light(x0, .4, .1, 2.2, .5);
    /* the sign: a horseshoe */ B.mid(() => { B.bar([-1.02 + .36, .50, -.07], [-1.02 + .36, .50, .16], .012, { m: M.METAL, c: IRON }); B.at(-.66, .37, .10, HP, () => { for (let i = 0; i < 7; i++) { const a = -.6 + i * .72, b = a + .72; B.bar([Math.sin(a - PI * .69) * -.045, .055 + Math.cos(a - PI * .69) * .05, 0], [Math.sin(b - PI * .69) * -.045, .055 + Math.cos(b - PI * .69) * .05, 0], .013, { m: M.METAL, c: STEEL }); } }); });
  },
};
for (const n in SMITHS) BIG[n] = SMITHS[n]; void table; void tone;

/* ---------- the goods: one piece (ten) and a stack (a hundred): registered in army.js ---------- */
const lump = (B, x, y, z, r, k, c) => B.blob(x, y, z, r, { m: c === COAL ? M.CLOTH : M.ROCK, c: c[k % c.length], facet: 1, sq: .8, seed: k, tiny: 1 }), ORE = ["#8a5236", "#6f5a50", "#9a6442", "#5f5450"], COAL = ["#231f1d", "#2d2826", "#1b1816"];
export const heap = (B, n, r, s, c) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n) * r, y = (1 - q / r) * r * .75; lump(B, Math.cos(a) * q, y + s * .5, Math.sin(a) * q, s * (.8 + .4 * h1(i)), i, c); } };
export const hammer = (B, x, y, z, a) => B.at(x, y, z, a, () => { B.bar([0, .008, -.055], [0, .008, .045], .009, { m: M.PLANK, c: "#a07a4c" }); B.box(0, 0, .045, .036, .018, .020, { m: M.METAL, c: STEEL, ao: 1 }); });
export const shoe = (B, x, y, z, a) => B.at(x, y, z, a, () => { const P = [[-.018, -.022], [-.024, .002], [-.014, .020], [.014, .020], [.024, .002], [.018, -.022]]; for (let i = 0; i < 5; i++) B.bar([P[i][0], .006, P[i][1]], [P[i + 1][0], .006, P[i + 1][1]], .010, { m: M.METAL, c: STEEL }); });
export const SMITHY = {
  ...FURNACE_PARTS, ...SMITH_PARTS,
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
  const draw=b.type==="forge"?drawBloomery:drawSmith;
  draw(rig,y,p,man,S.cam.z>46,vapour);
  if(p.product==="shoes" && b.level>1 && night<.9){
    const co=Math.cos(o.yaw),si=Math.sin(o.yaw);
    beast(T,S,c.L,"horse",o.x+.94*co+1.02*si,o.z+1.02*co-.94*si,o.yaw+.1,0,
      p.progress*8,.37,.262,[.10,.045,.02,0]);
  }
}

export function smithing(c,T,t,size,big,night,put,shown){
  const R=c.realm,Q=R?.trades;
  if(!Q||c.S.cam.z<11)return;
  for(const y of Q.yards()){
    if(y.b.type==="forge"||y.b.type==="smithy")workAt(c,T,y,put,shown,night);
    if(y.b.type==="charcoal"&&y.run&&Q.pace(y)>0){
      const b=y.b,o=timberOrigin(b,c.L);
      if(!o||!shown(c.S.project(o.x,o.h,o.z),3*c.S.cam.z))continue;
      const w=c.part(b.id+"/operator",p=>p.w===b.id);
      if(!w)continue;
      const co=Math.cos(o.yaw),si=Math.sin(o.yaw);
      put("man",o.x+co*.84+si*.30,o.z+co*.30-si*.84,o.h+.026,o.yaw-HP,5,
        y.run.t*1.2,.4,[.13,.09,.055],null,1,w);
    }
  }
}

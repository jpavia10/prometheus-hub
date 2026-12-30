/* What the people on the fields work with and what they leave standing there: long scythes, sickles, hoes and a shepherd's crook, a harrow, the chain of a four-ox team,
   freshly turned earth, and the harvest of each crop as it stands in the field and as it goes home on a shoulder. Who uses it, where and when, is in fieldcrew.js.
   It is read by the thread that puts models together (wardrobe.js reads harvest.js, which reads this), so nothing here may touch the page. */
import { GEAR } from "./people.js"; import { Mesh } from "./limbs.js"; import { MAT as M } from "./build.js";
const P = Math.PI, hand = .478, h1 = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const done = (f) => () => { const B = new Mesh(); f(B); const o = B.done(); return { p: o.p, n: o.n, c: o.c, m: o.m, i: o.i }; }, iron = (B, f) => { const a = B.dx; B.dx = 1; f(); B.dx = a; };
/* how each crop looks once it is cut: stalk, head, how tall it stands and how thick, and how it is brought in */
export const CUT = {
  wheat: { straw: 0xc08f3e, head: 0xf0c566, h: .185, r: .036, tool: "scythe" }, rye: { straw: 0xa07a48, head: 0xc9a56c, h: .215, r: .032, tool: "scythe" },
  barley: { straw: 0xb98a3c, head: 0xe9bb62, h: .155, r: .038, tool: "scythe" }, oats: { straw: 0xc3a565, head: 0xf3e0ae, h: .185, r: .037, tool: "scythe" },
  beans: { straw: 0x5d5630, head: 0x3f3522, h: .120, r: .044, tool: "sickle" }, flax: { straw: 0xb09a58, head: 0x8d7440, h: .160, r: .026, tool: "" },
  hemp: { straw: 0x6f7f45, head: 0x4c6a34, h: .300, r: .038, tool: "" }, greens: { straw: 0x9b7344, head: 0x7fa35c, h: .06, r: .052, tool: "basket" }
};
const hex = (c) => "#" + c.toString(16).padStart(6, "0"), shade = (c, k) => { const q = (s) => Math.max(0, Math.min(255, Math.round((c >> s & 255) * k))); return "#" + ((q(16) << 16) | (q(8) << 8) | q(0)).toString(16).padStart(6, "0"); };

/* ---- in their hands. A tool lies along +z from the right hand (bone 10), and the pose turns it (army-gl.js, 17 and 50 to 54) ---- */
export const FIELDGEAR = {
  fscythe: done((B) => {
    B.beam([.125, hand, -.36], [.112, hand - .014, .24], .0115, 0xb08c60, 10); B.beam([.112, hand - .014, .24], [.10, hand + .004, .64], .0115, 0xa88356, 10); B.beam([.122, hand, -.02], [.125, hand + .075, -.02], .009, 0x8d6a42, 10); B.beam([.114, hand - .012, .20], [.116, hand + .062, .20], .009, 0x8d6a42, 10);
    iron(B, () => { const n = 6, at = (i) => { const t = i / n; return [.10 - .56 * t, hand - .004, .645 - .17 * t * t]; }, wide = (i) => .052 * (1 - i / n) + .004; for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), c = [b[0], b[1] + .006, b[2] - wide(i + 1)], d = [a[0], a[1] + .006, a[2] - wide(i)]; B.face([a, b, c, d], 0xd2d6da, 10); B.face([a, d, c, b], 0xaeb3b8, 10); } });
  }),
  sickle: done((B) => { B.beam([.125, hand, -.035], [.125, hand, .055], .011, 0x8d6a42, 10); iron(B, () => { const n = 7, at = (i, r) => { const a = -.5 + i / n * 3.3; return [.125 - .085 + Math.cos(a) * r, hand, .135 + Math.sin(a) * r]; }; for (let i = 0; i < n; i++) { const w = .024 * (1 - i / n) + .004, q = [at(i, .095), at(i + 1, .095), at(i + 1, .095 - w), at(i, .095 - w)]; B.face(q, 0xd2d6da, 10); B.face(q.slice().reverse(), 0xaeb3b8, 10); } }); }),
  fhoe: done((B) => { B.beam([.125, hand, -.30], [.125, hand, .56], .0105, 0xb08c60, 10); iron(B, () => { B.beam([.125, hand, .55], [.125, hand - .05, .575], .010, 0x7b7f84, 10); B.box(.068, hand - .135, .565, .114, .090, .012, 0x9a9ea4, 10); }); }),
  crook: done((B) => { B.beam([.125, .02, .015], [.125, 1.08, .015], .0105, 0x7a5a3c, 10); let a = [.125, 1.08, .015]; for (let i = 1; i <= 7; i++) { const t = i / 7 * 3.7, p = [.125, 1.08 + Math.sin(t) * .062, .015 + (1 - Math.cos(t)) * .056]; B.beam(a, p, .010 - i * .0004, 0x7a5a3c, 10); a = p; } }),
};
/* a small lantern of horn on his belt, for the hours when it is dark (its panes shine: people.js, kind 2) */
FIELDGEAR.fieldlamp = done((B) => { B.beam([.115, .50, .055], [.150, .47, .085], .008, 0x4a4038, 0); B.box(.150, .375, .085, .050, .010, .050, 0x3a3532, 0); B.box(.150, .458, .085, .054, .012, .054, 0x3a3532, 0); B.dx = 2; B.box(.150, .384, .085, .042, .074, .042, 0xffc668, 0); B.dx = 0; });
/* a load on the shoulder: stalks in front, heads behind, tied in the middle, in the colour of the crop */
const tote = (k, o = {}) => done((B) => { const c = CUT[k], L = o.L || .84, w = o.w || 1; B.at(.085, .815, .30, 0, (q) => q.at(0, 0, 0, 0, (u) => { u.turn(0, 0, 0, [[.030 * w, 0], [.082 * w, .02], [.058 * w, L * .42], [.074 * w, L * .72]], 8, c.straw, 0); u.turn(0, 0, 0, [[.074 * w, L * .72], [.108 * w, L * .92], [.060 * w, L], [0, L * 1.01]], 8, c.head, 0, { cs: [c.head, c.straw, c.head] }); u.turn(0, 0, 0, [[.061 * w, L * .40], [.063 * w, L * .47]], 8, 0x6b4a28, 0); }, 1, -P / 2 - .10));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .070 * w * Math.sqrt((i + .6) / 9), x = .085 + Math.cos(a) * r, y = .82 + Math.sin(a) * r * .8; B.beam([x, y, .26], [x + Math.cos(a) * .03, y + .065 + Math.sin(a) * .03, -L + .34 - h1(i) * .07], .0075, i % 3 ? c.straw : c.head, 0); } });
for (const k of ["wheat", "rye", "barley", "oats"]) FIELDGEAR["tote_" + k] = tote(k, { L: CUT[k].h * 4.5 }); FIELDGEAR.tote_flax = tote("flax", { L: .74, w: .8 }); FIELDGEAR.tote_beans = tote("beans", { L: .60, w: 1.15 });
/* what each crop is carried in with */
export const TOTE = { wheat: ["tote_wheat"], rye: ["tote_rye"], barley: ["tote_barley"], oats: ["tote_oats"], beans: ["tote_beans"], flax: ["tote_flax"], hemp: ["carryhemp"], greens: ["basketg"] };
Object.assign(GEAR, FIELDGEAR);

/* ---- on the ground ---- */
export const FIELDRIG = {};
/* one sheaf on its end, leaning towards +z, where the others of its stook lean against it */
const stand = (k) => (B) => { const c = CUT[k], n = B.lod ? 5 : 8, H = c.h, lean = .30, prof = [[c.r, 0], [c.r * .62, H * .46], [c.r * .74, H * .56], [c.r * 1.30, H * .80], [c.r * 1.05, H * .95], [0, H]], col = [c.straw, 0x6b4a28, c.straw, c.head, c.head];
  const at = (j, i) => { const [r, y] = prof[j], a = i / n * 2 * P, q = j && j < 5 ? 1 + .22 * (h1(i * 3.1 + j * 7.7) - .5) : 1; return [Math.sin(a) * r * q, y * (j > 2 ? .94 + .12 * h1(i * 5.3 + j) : 1), Math.cos(a) * r * q + y * lean]; };
  for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const p = [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)]; B.poly(j === 4 ? p.slice(0, 3) : p, { m: M.HAY, c: shade(col[j], .98 + .42 * h1(i * 1.7 + j * 4.1)), ao: j ? 1 : [.5, .5, .9, .9] }); } };
for (const k in CUT) if (k !== "greens") FIELDRIG["s_shock_" + k] = stand(k);
/* what one man has cut in a third of a tile: stalks laid side by side across the way he goes, all their heads to his left */
const swathe = (k) => (B) => { const c = CUT[k], n = B.lod ? 9 : 22, L = Math.min(.29, c.h * 1.35); for (let i = 0; i < n; i++) { const r = (e) => h1(i * 5.7 + e), z = (i + .5) / n * .38 - .19 + (r(1) - .5) * .05, x = .12 + (r(2) - .5) * .10, a = (r(3) - .5) * .9 * (i % 4 ? .7 : 1.4), y = .006 + .022 * r(4), S = Math.sin(a) * L, K = Math.cos(a) * L, w = B.lod ? .020 : .0095, m = { m: M.BARE, ao: .72 + .28 * r(7) }; B.bar([x, y * .6, z], [x - K * .72, y + .006, z + S * .72], w, { ...m, c: shade(c.straw, .92 + .40 * r(5)) }); B.bar([x - K * .72, y + .006, z + S * .72], [x - K, y + .008, z + S], w * 2.1, { ...m, c: shade(c.head, .88 + .26 * r(6)) }); } };
for (const k in CUT) if (k !== "greens") FIELDRIG["s_swathe_" + k] = swathe(k);
/* a basket of cabbages and leeks */
FIELDRIG.s_shock_greens = (B) => { const c = CUT.greens; B.cyl(0, 0, 0, .040, .046, B.lod ? 6 : 9, { m: M.PLANK, c: hex(c.straw), r2: c.r }); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .030 : 0; B.blob(Math.cos(a) * r, .050 + (i ? 0 : .010), Math.sin(a) * r, .019, { c: ["#7fa35c", "#93b56e", "#668b4a"][i % 3], sq: .8, seed: i, tiny: 1 }); } };
/* earth just turned over, as wide as a tile and as long as the plough gets in a third of a second: its ridges lie where the ground's own will (glsl.js: five to a tile, one on each edge), and it is as
   dark. The ground itself only turns tile by tile, and this fills the tile the plough is in */
export const FURROW = .11;
FIELDRIG.s_furrow = (B) => { const S = { m: M.SOIL, ao: 1 }, L = FURROW / 2 + .004; for (let i = 0; i <= 5; i++) { const x = i / 5 - .5, h = .015; for (const q of [-1, 1]) { if (i === 0 && q < 0 || i === 5 && q > 0) continue; /* the crest, its side and the bottom of the furrow, each darker */ const X = [0, .035, .070, .1], Y = [h, h * .8, h * .3, .002], C = q > 0 ? ["#63503f", "#4e3d30", "#2c211a"] : ["#5a4838", "#403126", "#261c16"]; for (let k = 0; k < 3; k++) { const p = [[x + q * X[k + 1], Y[k + 1], L], [x + q * X[k + 1], Y[k + 1], -L], [x + q * X[k], Y[k], -L], [x + q * X[k], Y[k], L]]; B.poly(q > 0 ? p : p.reverse(), { ...S, c: C[k], n: p.map(() => [q * .18, .98, 0]) }); } } }
  if (!B.lod) for (let k = 0; k < 9; k++) { const x = Math.round((h1(k * 3.3 + 1) - .5) * 5) / 5 * .96 + (h1(k * 9.1) - .5) * .07, w = .010 + .014 * h1(k * 7.1); B.box(x, .008, (h1(k * 5.9) - .5) * FURROW, w, w * .6, w, { ...S, c: ["#6d5a49", "#4a392d", "#7d6a58"][k % 3], taper: w * .2 }); } };
/* these two are in a man's own measure, like the plough (crops.js). From the first yoke to the second; and a frame of oak with iron teeth, and its ropes to the horse */
FIELDRIG.oxchain = (B) => { B.bar([0, .80, .30], [0, .80, 1.60], .030, { m: M.PLANK, c: "#5f452e" }); };
FIELDRIG.fharrow = (B) => { const O = { m: M.PLANK, c: "#7a5838", ao: 1 }, I = { m: M.METAL, c: "#4c4a48", ao: 1 }; for (const x of [-.40, -.14, .14, .40]) B.box(x, .075, 0, .060, .055, .96, O); for (const z of [-.40, -.13, .14, .41]) { B.box(0, .118, z, .92, .038, .060, { ...O, c: "#8a6644" }); if (!B.lod) for (const x of [-.40, -.14, .14, .40]) B.box(x, .0, z, .022, .085, .022, I); } for (const q of [-1, 1]) B.bar([q * .34, .12, .46], [q * .17, .60, 1.78], .016, { m: M.PLANK, c: "#a08a62" }); B.box(0, .15, -.18, .30, .09, .26, { m: M.ROCK, c: "#8d8678", taper: .03 }); };

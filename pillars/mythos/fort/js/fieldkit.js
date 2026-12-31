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
  beans: { straw: 0x7d7040, head: 0x5c4c2e, h: .120, r: .044, tool: "sickle" }, flax: { straw: 0xb09a58, head: 0x8d7440, h: .160, r: .026, tool: "" },
  hemp: { straw: 0x7f8a54, head: 0x5d7340, h: .300, r: .038, tool: "" }, greens: { straw: 0x9b7344, head: 0x7fa35c, h: .06, r: .052, tool: "basket" }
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
/* what is picked goes into a basket held before him: empty, and with apples in it */
const wicker = (B, f) => B.at(-.02, .42, .20, 0, (q) => { q.turn(0, 0, 0, [[.075, 0], [.10, .10], [.09, .10], [.066, .03], [0, .03]], 9, 0xa07a4c, 0); if (f) f(q); });
FIELDGEAR.fbasket = done((B) => wicker(B)); FIELDGEAR.fapples = done((B) => wicker(B, (q) => { for (let i = 0; i < 12; i++) { const r = .066 * Math.sqrt((i + .4) / 12), a = i * 2.4; q.ball(Math.sin(a) * r, .092 + (i < 4 ? .020 : 0), Math.cos(a) * r, .021, .020, .021, [0xb8402e, 0xc9803a, 0x9a2f28, 0xa8a040][i % 4], 0, { n: 5, m: 3 }); } }));
/* the fruit pickers' ladder on a shoulder, and (below) leaning in a tree */
FIELDGEAR.carryladder = done((B) => { for (const x of [.045, .175]) B.beam([x, .800, -1.02], [x, .815, 1.08], .016, 0xa8845a, 0); for (let i = 0; i < 9; i++) { const z = -.92 + i * .235; B.beam([.045, .805, z], [.175, .805, z], .011, 0x8d6a42, 0); } });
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
  for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const p = [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)]; B.poly(j === 4 ? p.slice(0, 3) : p, { m: k === "hemp" && j > 2 ? M.LEAF : k === "hemp" || k === "beans" ? M.BARE : M.HAY, c: shade(col[j], (k === "hemp" || k === "beans" ? .72 : .98) + .42 * h1(i * 1.7 + j * 4.1)), ao: j ? 1 : [.5, .5, .9, .9] }); } };
for (const k in CUT) if (k !== "greens") FIELDRIG["s_shock_" + k] = stand(k);
/* what one man has cut in a third of a tile: stalks laid side by side across the way he goes, all their heads to his left */
const swathe = (k) => (B) => { const c = CUT[k], n = B.lod ? 9 : 22, L = Math.min(.29, c.h * 1.35); for (let i = 0; i < n; i++) { const r = (e) => h1(i * 5.7 + e), z = (i + .5) / n * .38 - .19 + (r(1) - .5) * .05, x = .12 + (r(2) - .5) * .10, a = (r(3) - .5) * .9 * (i % 4 ? .7 : 1.4), y = .006 + .022 * r(4), S = Math.sin(a) * L, K = Math.cos(a) * L, w = B.lod ? .020 : .0095, m = { m: M.BARE, ao: .72 + .28 * r(7) }; B.bar([x, y * .6, z], [x - K * .72, y + .006, z + S * .72], w, { ...m, c: shade(c.straw, .82 + .36 * r(5)) }); B.bar([x - K * .72, y + .006, z + S * .72], [x - K, y + .008, z + S], w * 2.1, { ...m, c: shade(c.head, .78 + .26 * r(6)) }); } };
for (const k in CUT) if (k !== "greens") FIELDRIG["s_swathe_" + k] = swathe(k);
/* a basket of cabbages and leeks */
FIELDRIG.s_shock_greens = (B) => { const c = CUT.greens; B.cyl(0, 0, 0, .040, .046, B.lod ? 6 : 9, { m: M.PLANK, c: hex(c.straw), r2: c.r }); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .030 : 0; B.blob(Math.cos(a) * r, .050 + (i ? 0 : .010), Math.sin(a) * r, .019, { c: ["#7fa35c", "#93b56e", "#668b4a"][i % 3], sq: .8, seed: i, tiny: 1 }); } };
/* earth just turned over, as wide as a tile and as long as the plough gets in a third of a second: its ridges lie where the ground's own will (glsl.js: five to a tile, one on each edge), and it is as
   dark. The ground itself only turns tile by tile, and this fills the tile the plough is in */
export const FURROW = .11;
FIELDRIG.s_furrow = (B) => {
  const L = FURROW / 2 + .003, na = B.lod ? 2 : 4, X = B.lod ? [0, .05, .1, .15] : [0, .025, .05, .075, .1, .125, .15, .175], W = .2, wave = (x) => .5 + .5 * Math.cos(x * 10 * P), N = 5 * X.length;
  /* light on the crests, dark in between, and never twice the same: the shade is said at every corner, so it runs from one to the next as it does on the ground; and the end of one length is the beginning of another */
  const at = (i, j) => { const x = Math.min(.5, Math.floor(i / X.length) * W + X[i % X.length] - .5), q = wave(x), r = h1(i * 5.3 + (j % na) * 13.9), e = h1(i * 2.9 + (j % na) * 7.7); return { p: [x, .001 + .013 * q + .005 * r, L - 2 * L * j / na], a: Math.min(1, (.44 + .36 * q) * (.92 + .16 * r)), n: [-Math.sin(x * 10 * P) * -.30, .95, (e - .5) * .3] }; };
  for (let i = 0; i < N; i++) for (let j = 0; j < na; j++) { const V = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; B.poly(V.map((v) => v.p), { m: M.BARE, c: [122, 101, 80], n: V.map((v) => v.n), ao: 1 }); for (let v = 0, o = B.c.length - 16; v < 4; v++) for (let e = 0; e < 3; e++) B.c[o + v * 4 + e] = Math.round(B.c[o + v * 4 + e] * V[v].a); }
  if (!B.lod) for (let k = 0; k < 20; k++) { const x = h1(k * 3.3 + 1) * .96 - .48, w = .004 + .010 * h1(k * 7.1) * h1(k * 2.3); B.box(x, .002 + .013 * wave(x), (h1(k * 5.9) - .5) * FURROW, w * 1.3, w * .6, w, { m: M.BARE, ao: 1, c: [[122, 104, 84], [58, 47, 37], [98, 82, 65], [80, 66, 52]][k % 4], taper: w * .25, skip: "b" }); }
};
/* it stands at 0 and leans towards +z, in tiles (grovework.js: FOOT) */
FIELDRIG.s_ladder = (B) => { const O = { m: M.BARE, c: "#a9855c" }, H = .60, D = .40; for (const q of [-1, 1]) B.bar([q * .034, 0, 0], [q * .022, H, D], .0085, O); for (let i = 1; i < 8; i++) { const k = i / 8, w = .034 - .012 * k; B.bar([-w, H * k, D * k], [w, H * k, D * k], .006, { ...O, c: "#8d6a42" }); } };
/* these two are in a man's own measure, like the plough (crops.js). From the first yoke to the second; and a frame of oak with iron teeth, and its ropes to the horse */
FIELDRIG.oxchain = (B) => { B.bar([0, .80, .30], [0, .80, 1.60], .030, { m: M.PLANK, c: "#5f452e" }); };
FIELDRIG.fharrow = (B) => { const O = { m: M.PLANK, c: "#7a5838", ao: 1 }, I = { m: M.METAL, c: "#4c4a48", ao: 1 }; for (const x of [-.40, -.14, .14, .40]) B.box(x, .075, 0, .060, .055, .96, O); for (const z of [-.40, -.13, .14, .41]) { B.box(0, .118, z, .92, .038, .060, { ...O, c: "#8a6644" }); if (!B.lod) for (const x of [-.40, -.14, .14, .40]) B.box(x, .0, z, .022, .085, .022, I); } for (const q of [-1, 1]) B.bar([q * .34, .12, .46], [q * .17, .60, 1.78], .016, { m: M.PLANK, c: "#a08a62" }); B.box(0, .15, -.18, .30, .09, .26, { m: M.ROCK, c: "#8d8678", taper: .03 }); };

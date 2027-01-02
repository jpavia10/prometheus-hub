/* Hemp, from the field to somebody's back and to a pipe on a bench (Joseph, 23 Dec 2026: "I would like to have a hemp aspect with detailed hemp crops that basically look like weed. And I want it to be able to
   make like tunics and stuff like that, like clothes, and then also like in RimWorld they call it smoke leaf, and you can just smoke it"). Three workshops, front to +z: the curing barn, the weaver and the tailor.
   Who works in them and what moves is in spinning(), at the end; the rules are in trades.js and comforts.js. */
import { MAT as M, tone } from "./build.js"; import { BIG, wing, barrel, crate, sack, lamp, post, table, floor } from "./big.js";
import { localRig, timberOrigin } from "./milldrive.js";
import { PIECE } from "./goods.js";
import { batchClock, emitPlume, whole, subtractStaged, stageWorkshopStock } from "./shopwork.js";
const PI = Math.PI, HP = PI / 2, WOOD = "#8a6442", DARKW = "#5b412b", STONE = "#b3a895", h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/* what hemp can be dyed with what grows round about: weld, madder, woad, walnut, and left as it is */
export const DYES = ["#cfc19c", "#8f4a3c", "#4a617c", "#b1934a", "#66754a", "#75563e", "#d8cdb2", "#6a5068"];
/* a plant hung up by its stalk, head down: a stem, leaves folded in against it, a fat head at the end. h: from the pole down */
const hung = (B, x, y, z, h, k, dry, back) => { const G = dry ? ["#8d9a55", "#a3a662", "#7d8a48", "#b0a870"] : ["#5f8038", "#6f9142", "#517030", "#7d9a4c"], q = h1(k), t = (q - .5) * .05, u0 = (h1(k + 2) - .5) * .02; if (B.lod === 2) return; const at = (u) => [x + t * u, y - h * u, z + u0 * u]; if (!B.lod) B.bar([x, y + .012, z], at(.5), .007, { m: M.LOG, c: "#8a8a52" });
  /* leaves hanging limp, pointed, one over another like feathers */ const n = B.lod ? 4 : back ? 6 : 12; for (let i = 0; i < n; i++) { const u = .16 + .62 * i / n, p = at(u), a = i * 2.4 + k, L = h * (.30 - .10 * u) * (.8 + .5 * h1(k + i)), w = L * (B.lod ? .22 : .15), s = Math.sin(a), c = Math.cos(a), O = .020 + .012 * Math.sin(PI * u), P = [[p[0], p[1], p[2]], [p[0] + s * O + c * w, p[1] - L * .45, p[2] + c * O - s * w], [p[0] + s * O * 1.5, p[1] - L, p[2] + c * O * 1.5], [p[0] + s * O - c * w, p[1] - L * .45, p[2] + c * O + s * w]]; B.poly(P, { m: M.LEAF, c: G[(i + (q * 9 | 0)) % 4], ao: 1, n: P.map(() => [s, .35, c]), uv: [[.5, 0], [1, .5], [.5, 1], [0, .5]] }); }
  /* the head: fat, at the bottom */ const m = B.lod || back ? 1 : 3; for (let i = 0; i < m; i++) { const p = at(.74 + i * .10); B.blob(p[0], p[1], p[2], (B.lod ? .024 : .023 - i * .004), { m: M.LEAF, c: dry ? ["#b3b070", "#a39a5c", "#c0b27a"][i] : ["#8aa552", "#9ab360", "#a9bd70"][i], sq: 1.5, seed: k * 5 + i, tiny: 1 }); } };
/* a pole of them, close together, along x */
const pole = (B, x0, x1, y, z, h, k, dry, back) => { B.mid(() => B.log([x0 - .03, y, z], [x1 + .03, y, z], .012, { c: "#7a5a3c" })); const n = Math.max(2, Math.round((x1 - x0) / (B.lod || back ? .11 : .062))); if (B.lod === 2) { B.box((x0 + x1) / 2, y - h, z, x1 - x0, h * .9, .07, { m: M.LEAF, c: dry ? "#97a05a" : "#648540", ao: .9 }); return; } for (let i = 0; i < n; i++) hung(B, x0 + (i + .5) * (x1 - x0) / n, y, z, h * (.88 + .22 * h1(k + i * 3)), k * 7 + i, dry, back); };
/* a length of cloth over a line: down one side and down the other, a little full at the foot, moving in the wind */
const sheet = (B, x, y, z, w, h, c, a = 0) => { if (B.lod === 2) { B.at(x, y, z, a, () => B.box(0, -h, 0, w, h, .022, { m: M.CLOTH, c, ao: 1 })); return; } B.at(x, y, z, a, () => { const n = B.lod ? 1 : 4, f = (i, d) => [-w / 2 + i * w / n, -d, .014 + (d > .01 ? Math.sin(i * 2.1 + w * 40) * .012 : 0)]; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const P = [f(i, h * (s > 0 ? 1 : .86)), f(i + 1, h * (s > 0 ? 1 : .86)), f(i + 1, 0), f(i, 0)].map(([X, Y, Z]) => [X, Y, Z * s]); B.poly(s > 0 ? P : [P[1], P[0], P[3], P[2]], { m: M.CLOTH, c: s > 0 ? c : tone(c, .86), ao: 1, uv: s > 0 ? [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]] : [[(i + 1) / n, 0], [i / n, 0], [i / n, 1], [(i + 1) / n, 1]], cloth: [.30, .30, 0, 0] }); } }); };
/* a bolt: cloth rolled up on a board */
const bolt = (B, x, y, z, len, r, c, a = 0) => B.at(x, y, z, a, () => { if (B.lod) { B.box(0, 0, 0, len, r * 2, r * 2, { m: M.CLOTH, c, ao: 1 }); return; } B.log([-len / 2, r, 0], [len / 2, r, 0], r, { c, m: M.CLOTH, end: tone(c, .72) }); });
/* a tunic on a wooden form: shoulders, short sleeves, a belt, the skirt wider below. A cloak goes over it if there is one */
const tunic = (B, x, z, s, c, cloak, a = 0, y = 0) => B.at(x, y, z, a, () => { if (B.lod === 2) { B.box(0, 0, 0, .12 * s, .38 * s, .09 * s, { m: M.CLOTH, c, ao: 1 }); return; } const C = { m: M.CLOTH, c, ao: 1 }, n = B.lod ? 6 : 10; B.bar([0, 0, 0], [0, .16 * s, 0], .014 * s, { m: M.LOG, c: "#6b4e33" }); B.box(0, 0, 0, .10 * s, .012 * s, .10 * s, { m: M.PLANK, c: DARKW }); B.lathe(0, 0, [[.066 * s, .13 * s], [.056 * s, .20 * s], [.043 * s, .255 * s], [.056 * s, .32 * s], [.058 * s, .36 * s], [.026 * s, .384 * s]], n, C); B.disc(0, .132 * s, 0, .064 * s, n, { m: M.PLANK, c: DARKW, ao: .8 }); B.disc(0, .381 * s, 0, .026 * s, n, { m: M.CLOTH, c: tone(c, .45), ao: 1 }); B.mid(() => B.blob(0, .392 * s, 0, .017 * s, { m: M.PLANK, c: "#9a7448", sq: 1.2, seed: 2, tiny: 1 })); if (B.lod) return; for (const q of [-1, 1]) B.bar([q * .045 * s, .36 * s, 0], [q * .088 * s, .285 * s, .012 * s], .032 * s, C); B.lathe(0, 0, [[.0455 * s, .248 * s], [.0455 * s, .264 * s]], n, { m: M.CLOTH, c: "#5a3b26", ao: 1 }); B.box(0, .245 * s, .046 * s, .014 * s, .020 * s, .006 * s, { m: M.METAL, c: "#b98f3a", ao: 1 }); if (cloak) { const Z = [-.010, -.045, -.075]; B.poly([[-.066 * s, .10 * s, -.074 * s], [.066 * s, .10 * s, -.074 * s], [.056 * s, .372 * s, -.022 * s], [-.056 * s, .372 * s, -.022 * s]].reverse(), { m: M.CLOTH, c: cloak, ao: 1, uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); for (const q of [-1, 1]) { const P = [[q * .066 * s, .10 * s, -.074 * s], [q * .078 * s, .12 * s, .012 * s], [q * .060 * s, .368 * s, .012 * s], [q * .056 * s, .372 * s, -.022 * s]]; B.poly(q > 0 ? P.slice().reverse() : P, { m: M.CLOTH, c: tone(cloak, .92), ao: 1 }); B.poly(q > 0 ? P : P.slice().reverse(), { m: M.CLOTH, c: tone(cloak, .7), ao: 1 }); } void Z; } });
/* the loom: two posts leaning on a beam, the warp hanging from it with clay weights, cloth growing from the top. k: how much is done */
export const LOOMS = (l) => (l < 3 ? [[-.02, .34]] : l < 5 ? [[-.30, .34], [.34, .34]] : [[-.48, .34], [0, .34], [.48, .34]]);
const loom = (B, x, z, c, k) => B.at(x, 0, z, 0, () => { const W = .30, H = .44, O = { m: M.PLANK, c: "#7a5a3c" }; if (B.lod === 2) { B.box(0, 0, 0, W, H, .10, O); return; } for (const s of [-1, 1]) { B.bar([s * W / 2, .03, .05], [s * W / 2, H + .03, -.03], .026, O); B.mid(() => B.box(s * W / 2, 0, .02, .05, .03, .16, { m: M.PLANK, c: DARKW })); } B.log([-W / 2 - .05, H, -.025], [W / 2 + .05, H, -.025], .018, { c: "#6b4e33" }); const p = (y, o = 0) => [y, .046 - (y - .03) * .175 + .012 + o]; const y1 = H - .015, y0 = H - .02 - k * .26; { const [a, za] = p(y0), [b, zb] = p(y1); B.poly([[-W / 2 + .03, a, za], [W / 2 - .03, a, za], [W / 2 - .03, b, zb], [-W / 2 + .03, b, zb]], { m: M.CLOTH, c, ao: 1, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); }
  B.mid(() => { const n = B.lod ? 5 : 12; for (let i = 0; i < n; i++) { const u = -W / 2 + .035 + i * (W - .07) / (n - 1), [a, za] = p(.08), [b, zb] = p(y0); B.bar([u, a, za], [u, b, zb], .0045, { m: M.CLOTH, c: "#e0d5b6" }); if (!(i % 2)) B.blob(u, .072, za, .013, { m: M.SOIL, c: "#a56a48", sq: .8, seed: i, tiny: 1 }); } const [h, zh] = p(.20, .03); B.bar([-W / 2 - .03, h, zh], [W / 2 + .03, h, zh], .012, { m: M.PLANK, c: "#a98a5e" }); }); });
const vat = (B, x, z, c, r = .095) => { if (B.lod === 2) { B.box(x, 0, z, r * 1.8, .15, r * 1.8, { m: M.PLANK, c: "#7a5638" }); return; } B.lathe(x, z, [[r * .9, 0], [r, .06], [r, .13], [r * .96, .15]], B.lod ? 7 : 12, { m: M.PLANK, c: "#7a5638" }); B.disc(x, .137, z, r * .93, B.lod ? 7 : 12, { m: M.WATER, c: tone(c, .78), ao: 1 }); B.mid(() => sheet(B, x - r * .2, .152, z + r * .98, r * 1.1, .10, tone(c, 1.1))); B.fine(() => { for (const y of [.03, .11]) B.lathe(x, z, [[r * 1.025, y], [r * 1.025, y + .014]], 12, { m: M.METAL, c: "#5a5048", ao: 1 }); B.bar([x + .02, .13, z], [x + r * 1.1, .27, z - .03], .010, { m: M.LOG, c: "#9a7a52" }); }); };
export const CLOTHWORKS = {
  /* 2 by 2. A tall barn that the wind goes through: its walls are slats with gaps between, a raised ridge lets the damp out, and hemp hangs in rows from the poles, green at one end and dry at the other */
  curing(B, l) {
    const R = l < 3 ? { m: M.THATCH, c: "#97875a" } : l < 5 ? { m: M.SLATE, c: "#6b5e4c" } : { m: M.TILE, c: "#8f5232" }, W = 1.36, D = 1.02, H = l < 3 ? .70 : l < 5 ? .84 : .94, X = -.10, Z = -.22, zf = Z + D / 2, zb = Z - D / 2, foot = l < 3 ? 0 : .10; floor(B, 1.88, 1.88, { m: M.SOIL, c: "#8f7a58" });
    if (foot) { B.box(X, -.4, zb, W + .06, .4 + foot, .09, { m: l > 4 ? M.ASHLAR : M.RUBBLE, c: STONE, skip: "b" }); for (const s of [-1, 1]) B.box(X + s * W / 2, -.4, Z, .09, .4 + foot, D + .06, { m: l > 4 ? M.ASHLAR : M.RUBBLE, c: STONE, skip: "b" }); }
    /* the frame */ for (const z of [zf, zb]) for (let i = 0; i < 4; i++) B.box(X - W / 2 + i * W / 3, z === zf ? 0 : foot, z, .055, H - (z === zf ? 0 : foot), .055, { m: M.PLANK, c: DARKW }); for (const z of [zf, zb]) B.box(X, H - .10, z, W + .06, .055, .06, { m: M.PLANK, c: "#6b4e33" }); B.mid(() => { for (const s of [-1, 1]) B.box(X + s * W / 2, H - .10, Z, .055, .05, D, { m: M.PLANK, c: "#6b4e33" }); });
    /* slats at the back and the sides: boards with air between them */ const n = B.lod === 2 ? 2 : B.lod ? 5 : 11, slats = (len, put) => { for (let i = 0; i < n; i++) put(-len / 2 + (i + .5) * len / n, len / n * (B.lod === 2 ? .96 : .74), ["#8d6c48", "#7f6040", "#97764f"][i % 3]); }; slats(W - .06, (u, w, c) => B.box(X + u, foot, zb, w, H - foot - .03, .022, { m: M.PLANK, c })); for (const s of [-1, 1]) slats(D - .06, (u, w, c) => B.box(X + s * W / 2, foot, Z + u, .022, H - foot - .03, w, { m: M.PLANK, c }));
    B.gable(X, H + .02, Z, W, .44, D, { ...R, gable: { m: M.PLANK, c: "#86663f" }, e: .11 });
    /* the raised ridge */ if (l > 1) B.at(X, H + .37, Z, 0, () => { for (const s of [-1, 1]) for (let i = 0; i < (B.lod ? 1 : 3); i++) B.box(0, i * .028, s * .075, W * .62, B.lod ? .08 : .018, .018, { m: M.PLANK, c: "#6b4e33" }); B.gable(0, .085, 0, W * .62, .085, .17, { ...R, gable: { m: M.PLANK, c: "#7a5a3c" }, e: .035 }); });
    /* the poles, one behind another and two high when the barn is tall enough */ const rows = l > 3 ? 2 : 1; for (let q = 0; q < rows; q++) for (let j = 0; j < 3; j++) pole(B, X - W / 2 + .06, X + W / 2 - .06, H - .09 - q * .34 - (j ? 0 : .02), j ? zf - .04 - j * .26 : zf + .075, j ? .30 : .36, 3 + j * 5 + q * 11, j > 0, j > 0); 
    /* outside, on a rail in the sun, what came in today; a block to trim on, baskets of tops, crocks to keep it in */ post(B, .84, -.55, .44, DARKW, .04); post(B, .84, .28, .44, DARKW, .04); B.at(.84, 0, -.135, HP, () => pole(B, -.38, .38, .42, 0, .30, 41, false)); table(B, .18, .62, .1); B.mid(() => { B.blob(.16, .125, .62, .035, { m: M.LEAF, c: "#9aa75a", sq: .6, seed: 3, tiny: 1 }); B.blob(.24, .123, .64, .026, { m: M.LEAF, c: "#aab268", sq: .6, seed: 5, tiny: 1 }); }); const basket = (x, z, k) => { B.lathe(x, z, [[.055, 0], [.078, .09], [.072, .092], [.04, .07]], B.lod ? 7 : 11, { m: M.THATCH, c: "#a8814f" }); for (let i = 0; i < (B.lod ? 1 : 4); i++) B.blob(x + Math.cos(i * 1.7) * .028, .092, z + Math.sin(i * 1.7) * .028, .036, { m: M.LEAF, c: ["#8fa050", "#a3ad60", "#7f9148"][(i + k) % 3], sq: .8, seed: k * 3 + i, tiny: 1 }); }; basket(-.12, .70, 1); basket(-.32, .60, 2); if (l > 1) for (let i = 0; i < Math.min(5, l + 1); i++) B.lathe(-.80 + (i % 3) * .125, .46 + Math.floor(i / 3) * .15, [[.034, 0], [.054, .045], [.050, .095], [.026, .120], [.034, .135], [0, .136]], B.lod ? 6 : 10, { m: M.SOIL, c: ["#a8663f", "#96583a", "#b57a4c"][i % 3], ao: 1 }); if (l > 2) crate(B, .56, .74, 0, .15, .2); lamp(B, X + W / 2 - .05, H - .12, zf + .04); B.light(X, .4, zf, 1.8, .55);
  },
  /* 3 by 2. Grounded in weaver-lv1/3/5 plates:
     L1 thatched village weaver cottage + tripod cauldron -> L2 timber-frame loom house ->
     L3 two-storey red-tile weaver's house + hoist gable + dye shed -> L4 slate guildhouse ->
     L5 Flemish Cloth Hall with stepped gables, bell turret, stone arcade, balustrade & tapestries.
     Front-right bay x∈[.76,1.44], z∈[.26,.94] stays flat and clear for yardstock.js. */
  weaver(B, l, live = false) {
    const R = l < 3 ? { m: M.THATCH, c: "#9d8854" } : l === 3 ? { m: M.TILE, c: "#a35232" } : { m: M.SLATE, c: l === 5 ? "#434f5e" : "#4f5c69" };
    const W = l < 2 ? { m: M.TIMBER, c: "#dfd0ad", bays: .22 } : l < 5 ? { m: M.TIMBER, c: "#e6d8bc", bays: .18 } : { m: M.ASHLAR, c: "#cbc1ae" };
    const TRIM = { m: M.ASHLAR, c: "#d4cbb8" }, BRK = { m: M.BRICK, c: "#94503a" };
    const two = l > 2 ? 2 : 1, w = l < 3 ? 1.18 : l < 5 ? 1.50 : 1.56, X = l < 3 ? -.12 : l < 5 ? -.06 : -.04, D = .80, Z = -.42;
    const eaveY = .08 + two * .34, jetty = l === 3 ? .025 : l === 4 ? .035 : 0;
    const rise = (D + jetty) * .56, ridgeY = eaveY + rise;

    // Ground & perimeter kerb (kerb height <= .026 so pickup bay stays clear).
    floor(B, 2.88, 1.88, l < 3 ? { m: M.SOIL, c: "#8e7a56" } : { m: M.FLAG, c: l === 5 ? "#a79d8e" : "#968c7c" });
    if (l < 3) {
      B.box(X, .009, .24, w + .20, .014, .92, { m: M.FLAG, c: "#8e8474", skip: "b" });
    } else B.mid(() => {
      for (const s of [-1, 1]) B.box(0, .008, s * .90, 2.88, .014, .08, TRIM);
      for (const s of [-1, 1]) B.box(s * 1.40, .008, 0, .08, .014, 1.78, TRIM);
    });

    // Main weaver's house wing (registers B.rooms cleanly for inside.js; chimney offset gives zero static smoke).
    wing(B, l, {
      x: X, z: Z, w, d: D, n: two, W, R,
      win: { w: l > 2 ? .12 : .095, h: l > 2 ? .15 : .125, shut: l === 5 ? "#38485e" : "#3f6390", kind: l === 5 ? 1 : 0 },
      doors: [{ s: "s", u: l < 3 ? -.38 : -.46, c: "#3f5670" }],
      chimneys: [[-.40, 0]], jetty, dormers: l >= 3 ? { n: 2 } : null, rise: l === 5 ? rise : undefined
    });

    // Thatch crossed ridge poles (L1-L2).
    if (l < 3) B.mid(() => {
      for (let i = -2; i <= 2; i++) {
        const rx = X + i * .22;
        for (const s of [-1, 1]) B.bar([rx - .02, ridgeY, Z], [rx + .02, ridgeY + .055, Z + s * .07], .014, { m: M.LOG, c: "#6f5336" });
      }
      // Wattle hurdle fence segment along west edge (weaver-lv1).
      if (l === 1) {
        for (let i = 0; i < 4; i++) B.box(-1.38, 0, .02 + i * .16, .020, .18, .020, { m: M.PLANK, c: DARKW });
        for (let r = 0; r < 3; r++) B.box(-1.38, .03 + r * .045, .26, .016, .022, .50, { m: M.PLANK, c: r % 2 ? "#8e7048" : "#a08256" });
      }
    });

    // Hoist lucarne gable with pulley projecting forward at L3-L5 (weaver-lv3/5).
    if (l >= 3) B.mid(() => {
      const hy = eaveY + .06, hz = Z + D / 2 + .09;
      B.box(X + .06, hy, hz, .30, .24, .18, l === 5 ? W : { m: M.TIMBER, c: "#e6d8bc", bays: .14 });
      B.gable(X + .06, hy + .24, hz, .34, .14, .22, { ...R, gable: l === 5 ? W : { m: M.TIMBER, c: "#e6d8bc" }, e: .035 });
      B.box(X + .06, hy + .04, hz + .092, .13, .14, .018, { m: M.PLANK, c: "#3f3022" });
      B.bar([X + .06, hy + .23, hz + .04], [X + .06, hy + .23, hz + .20], .018, { m: M.PLANK, c: DARKW });
      B.at(X + .06, hy + .19, hz + .18, HP, () => B.ring(0, 0, 0, .030, .009, 10, { m: M.METAL, c: "#4a4642", up: 1 }));
    });

    // Flemish crow-stepped ashlar gable parapets, stone finials, and bell/clock turret cupola at L5 (weaver-lv5).
    if (l === 5) {
      for (const s of [-1, 1]) {
        const gx = X + s * (w / 2 + .01);
        B.box(gx, 0, Z, .07, eaveY + .04, D + .08, TRIM);
        if (B.lod < 2) {
          for (let i = 0; i < 4; i++) {
            const hw = (D + .08) * (1 - i * .22);
            B.box(gx, eaveY + i * .115, Z, .075, .125, hw, TRIM);
          }
          B.finial(gx, eaveY + .46, Z, .14, "#b8ac95");
        } else {
          B.box(gx, eaveY, Z, .075, .36, D * .65, TRIM);
        }
      }
      // Central ridge slate bell turret cupola & brass vane.
      B.box(X, ridgeY - .10, Z, .22, .22, .22, TRIM);
      B.mid(() => {
        for (const sx of [-.08, .08]) for (const sz of [-.08, .08]) B.box(X + sx, ridgeY + .12, Z + sz, .036, .16, .036, TRIM);
        B.cyl(X, ridgeY + .15, Z, .045, .07, 8, { m: M.METAL, c: "#b98f3a" });
      });
      B.cone(X, ridgeY + .28, Z, .155, .20, 8, R);
      B.mid(() => B.finial(X, ridgeY + .46, Z, .13, "#d4a644"));
    }

    // Front loom gallery porch (timber posts at L1-L4; 3-bay segmental ashlar stone arcade + balustrade at L5).
    const PH = l === 5 ? .54 : .52, px = LOOMS(l), pw = l < 3 ? .72 : l < 5 ? 1.18 : 1.56, pc = l < 3 ? -.02 : l < 5 ? .02 : 0, zf = .58;
    const pStops = l < 3 ? [-pw / 2, pw / 2] : l < 5 ? [-pw / 2, 0, pw / 2] : [-pw / 2, -pw / 6, pw / 6, pw / 2];
    for (const dx of pStops) {
      const gx = pc + dx;
      if (l === 5) {
        B.box(gx, 0, zf, .090, PH, .090, W);
        B.mid(() => {
          B.box(gx, 0, zf, .106, .07, .106, TRIM);
          B.box(gx, PH - .05, zf, .110, .05, .110, TRIM);
        });
      } else {
        B.mid(() => B.box(gx, 0, zf, .072, .06, .072, TRIM));
        B.box(gx, B.lod === 2 ? 0 : .06, zf, .048, B.lod === 2 ? PH - .03 : PH - .09, .048, { m: M.PLANK, c: DARKW });
        B.mid(() => {
          for (const s of [-1, 1]) if (dx + s * .14 > -pw / 2 && dx + s * .14 < pw / 2)
            B.bar([gx, PH - .16, zf], [gx + s * .13, PH - .03, zf], .024, { m: M.PLANK, c: "#6b4e33" });
        });
      }
    }
    B.box(pc, PH - .03, zf, pw + .08, .045, .068, l === 5 ? TRIM : { m: M.PLANK, c: "#6b4e33" });
    if (l === 5) {
      // Segmental ashlar arches, flat stone gallery balustrade & hanging guild tapestries.
      B.mid(() => {
        for (let i = 0; i < pStops.length - 1; i++) {
          const xA = pc + pStops[i], xB = pc + pStops[i + 1], mx = (xA + xB) / 2, r = (xB - xA) / 2 - .036;
          for (let k = 0; k < 4; k++) {
            const a0 = PI * k / 4, a1 = PI * (k + 1) / 4;
            B.bar([mx - Math.cos(a0) * r, .38 + Math.sin(a0) * .12, zf], [mx - Math.cos(a1) * r, .38 + Math.sin(a1) * .12, zf], .028, TRIM);
          }
          // Upper guild tapestry banner hung over the stone balustrade.
          sheet(B, mx, PH + .13, zf + .046, .20, .20, ["#8f332c", "#2d4c70", "#a67e2a"][i]);
        }
        B.box(pc, PH + .015, zf, pw + .08, .028, .06, TRIM);
        B.box(pc, PH + .13, zf, pw + .08, .026, .06, TRIM);
        for (let i = 0; i <= 12; i++) B.box(pc - pw / 2 + i * pw / 12, PH + .04, zf, .022, .09, .028, TRIM);
      });
    }
    // Sloped porch roof back into main wing.
    {
      const y0 = PH + .015, y1 = PH + .15, z0 = zf + .06, z1 = -.01, a = pc - pw / 2 - .06, b = pc + pw / 2 + .06, L = Math.hypot(z0 - z1, y1 - y0);
      B.poly([[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]], { ...R, ao: 1, uv: [[0, 0], [b - a, 0], [b - a, L], [0, L]] });
      B.poly([[a, y0 - .02, z0], [a, y1 - .02, z1], [b, y1 - .02, z1], [b, y0 - .02, z0]], { m: M.PLANK, c: "#6b4e33", ao: .7 });
      B.box((a + b) / 2, y0 - .025, z0, b - a, .032, .022, { m: M.PLANK, c: DARKW });
    }
    // Weighted warp looms under the porch (exact LOOMS(l) anchors preserved).
    px.forEach(([x, z], i) => loom(B, x, z, DYES[[0, 1, 2][i]], [.55, .8, .35][i]));

    // West side: oak retting trough, scutching board, spinning wheel frame, and static sheaves/bolts (!live).
    B.at(-1.18, 0, -.28, HP, () => {
      B.box(0, 0, 0, .70, .13, .24, { m: M.PLANK, c: "#6f5238" });
      B.poly([[-.32, .1325, .09], [.32, .1325, .09], [.32, .1325, -.09], [-.32, .1325, -.09]], { m: M.WATER, c: "#5d6a3c", ao: 1 });
      if (!live) B.mid(() => {
        for (let i = 0; i < 6; i++) B.bar([-.28 + h1(i) * .04, .1345, -.068 + i * .026], [.28 + h1(i + 9) * .04, .139, -.068 + i * .026], .014, { m: M.LOG, c: ["#9aa05c", "#878d4c"][i % 2] });
      });
    });
    if (!live) {
      for (let i = 0; i < 3; i++) B.at(-1.26 + i * .13, 0, .54 + (i % 2) * .12, i, () => {
        if (B.lod === 2) { B.box(0, 0, 0, .12, .26, .12, { m: M.HAY, c: "#b9b070" }); return; }
        B.cone(0, 0, 0, .068, .28, 9, { m: M.HAY, c: "#b9b070" });
        B.fine(() => B.lathe(0, 0, [[.046, .12], [.046, .136]], 9, { m: M.PLANK, c: "#7a5a3c", ao: 1 }));
        B.mid(() => B.blob(0, .28, 0, .040, { m: M.HAY, c: "#a9a45e", sq: 1.2, seed: i, tiny: 1 }));
      });
    }
    // Spinning wheel frame (static wheel rim drawn only in preview when not animated by spinning()).
    B.mid(() => {
      B.at(-.96, 0, .28, .25, () => {
        B.box(0, .055, .14, .05, .02, .24, { m: M.PLANK, c: WOOD });
        for (const s of [-1, 1]) B.bar([s * .03, 0, -.02], [s * .015, .125, 0], .013, { m: M.PLANK, c: DARKW });
        B.box(0, 0, .22, .024, .055, .024, { m: M.PLANK, c: DARKW });
        if (!live) B.at(0, .115, 0, HP, () => B.ring(0, 0, 0, .095, .010, B.lod ? 9 : 14, { m: M.PLANK, c: "#8a6442", up: 1 }));
        B.blob(0, .115, .24, .024, { m: M.CLOTH, c: "#e6dcc0", sq: 1.5, seed: 2, tiny: 1 });
      });
    });
    // Cloth folding / inspection table at L3+ on west front clear of pickup bay.
    if (l >= 3) {
      table(B, -.96, .70, .08);
      if (!live) B.mid(() => {
        for (let i = 0; i < Math.min(4, l); i++) bolt(B, -1.04 + (i % 2) * .12, .115 + Math.floor(i / 2) * .055, .70, .18, .026, DYES[(i * 2 + 1) % 7], .06);
      });
    }

    // East-rear dye court (strictly z <= .12 so front-right bay x∈[.76,1.44], z∈[.26,.94] stays wide open!).
    if (l === 1) {
      // L1 village tripod cauldron over stone fire ring (weaver-lv1; live fire emitted in Delivery 5b).
      B.mid(() => {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094;
          B.bar([1.08 + Math.cos(a) * .11, 0, -.32 + Math.sin(a) * .11], [1.08, .30, -.32], .012, { m: M.PLANK, c: DARKW });
        }
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047;
          B.blob(1.08 + Math.cos(a) * .08, .016, -.32 + Math.sin(a) * .08, .022, { m: M.RUBBLE, c: "#8a8072", facet: 1, seed: i, tiny: 1 });
        }
        B.lathe(1.08, -.32, [[.065, .07], [.078, .12], [.066, .16]], 9, { m: M.METAL, c: "#3f3836" });
        B.disc(1.08, .156, -.32, .062, 9, { m: M.WATER, c: "#7f342c", ao: 1 });
      });
    } else if (l >= 3) {
      // Covered east lean-to dye shed with brick dye furnace & copper-hooped vats (weaver-lv3/5).
      B.box(1.12, 0, -.58, .50, .18, .28, l === 5 ? W : BRK);
      B.chimney(1.26, .18, -.64, .78 + l * .05, { ...BRK, w: .12, smoke: 0 });
      B.mid(() => {
        B.cyl(1.02, .18, -.58, .082, .08, 10, { m: M.METAL, c: "#5a4236" });
        B.disc(1.02, .258, -.58, .075, 10, { m: M.WATER, c: "#7d2e28", ao: 1 });
        if (l >= 4) {
          B.cyl(1.20, .18, -.54, .072, .08, 10, { m: M.METAL, c: "#5a4236" });
          B.disc(1.20, .258, -.54, .065, 10, { m: M.WATER, c: "#2d4c72", ao: 1 });
        }
        // Lean-to canopy posts & roof over dye court.
        for (const z of [-.82, -.02]) post(B, 1.38, z, .48, DARKW, .036);
        B.poly([[.80, .58, .02], [1.44, .47, .02], [1.44, .47, -.84], [.80, .58, -.84]], { ...R, ao: 1, uv: [[0, .86], [.64, .86], [.64, 0], [0, 0]] });
        B.poly([[.80, .56, -.84], [1.44, .45, -.84], [1.44, .45, .02], [.80, .56, .02]], { m: M.PLANK, c: "#6b4e33", ao: .7 });
      });
    }
    const V = [[.96, -.18, "#8f3a30"], [1.22, -.22, "#2f4f7a"], [1.10, .02, "#b58a2c"]].slice(0, l === 1 ? 0 : l === 2 ? 2 : 3);
    for (const [vx, vz, vc] of V) vat(B, vx, vz, vc);

    // Cloth drying racks (strictly clear of pickup bay x∈[.76,1.44], z∈[.26,.94]).
    const line = (x0, z0, x1, z1, h, n, k) => {
      post(B, x0, z0, h + .03, DARKW, .032);
      post(B, x1, z1, h + .03, DARKW, .032);
      B.mid(() => B.bar([x0, h, z0], [x1, h, z1], .008, { m: M.PLANK, c: "#c9b78c" }));
      const a = Math.atan2(-(z1 - z0), x1 - x0), L = Math.hypot(x1 - x0, z1 - z0);
      if (!live) for (let i = 0; i < n; i++) {
        const u = (i + .5) / n;
        sheet(B, x0 + (x1 - x0) * u, h, z0 + (z1 - z0) * u, L / n * .84, .24 + .05 * h1(k + i), DYES[(k + i) % Math.min(DYES.length, l * 2 + 1)], a);
      }
    };
    line(.86, -.84, .86, -.36, .42, 2, 0);
    if (l >= 2) line(-.64, .80, .58, .80, .38, l >= 4 ? 5 : 4, 2);
    if (l >= 4) line(-1.36, -.80, -.92, -.80, .42, 2, 5);

    // Hanging guild shuttle sign at L4+ (weaver-lv3/5).
    if (l >= 4) B.mid(() => {
      B.bar([-.82, .48, -.02], [-.82, .48, .18], .012, { m: M.METAL, c: "#3a3634" });
      B.box(-.82, .36, .12, .016, .11, .14, { m: M.PLANK, c: "#d9c594" });
      B.bar([-.83, .38, .08], [-.83, .44, .16], .010, { m: M.CLOTH, c: "#8f332c" });
    });

    // Static finished cloth bolts by the porch edge (omitted when live === true in Delivery 5c).
    if (!live) {
      for (let i = 0; i < Math.min(4, l + 1); i++) bolt(B, .52 + (i % 2) * .04, Math.floor(i / 2) * .058, .66 + (i % 2) * .06, .18, .028, DYES[(i * 3 + 1) % 7], .1);
    }
    lamp(B, pc + pw / 2 - .02, .40, zf + .04);
    B.light(pc, .35, .45, 2.0, .6);
  },
  /* 2 by 2. Grounded in tailor-lv1/3/5 plates:
     L1 thatched plaster cottage + striped awning + drop counter + shears sign ->
     L2 timber-frame + stone kerb + 2-tier bolt shelf + pressing brazier ->
     L3 two-storey jettied clay-tile house + dormers + glowing glazed bay window + gilded shears ->
     L4 slate guild draper + upper front balcony balustrade + crimson valances ->
     L5 Master Clothier Hall with ashlar ground, dark-oak gallery, bronze ridge cresting, twin brick chimneys, NE oriel turret & banners.
     Front-right bay x∈[.28,.96], z∈[.26,.96] stays flat and clear for yardstock.js. */
  tailor(B, l, live = false) {
    const R = l < 3 ? { m: M.THATCH, c: "#9d8956" } : l === 3 ? { m: M.TILE, c: "#a35134" } : { m: M.SLATE, c: l === 5 ? "#434f60" : "#515e70" };
    const W = l === 1 ? { m: M.PLASTER, c: "#dfd2b2" } : l === 2 ? { m: M.TIMBER, c: "#e6d7b4", bays: .20 } : l === 3 ? { m: M.TIMBER, c: "#ebdcbd", bays: .18 } : l === 4 ? { m: M.TIMBER, c: "#e3d2ae", bays: .16 } : { m: M.ASHLAR, c: "#cec3ae" };
    const TRIM = { m: M.ASHLAR, c: "#d8cfbd" }, BRK = { m: M.BRICK, c: "#9a543c" };
    const two = l > 2 ? 2 : 1, w = l < 3 ? 1.04 : l < 5 ? 1.18 : 1.24, x = l < 3 ? -.16 : -.12, d = l < 5 ? .82 : .84, z = -.34, zf = z + d / 2;
    const eaveY = .08 + two * .34, jetty = l === 3 ? .03 : l === 4 ? .035 : 0;
    const jOff = l === 3 || l === 4 ? .035 : 0, rise = (d + jOff * 2) * .56, ridgeY = eaveY + rise;

    // Ground plane and low cobble apron / ashlar kerb (<= .022 so pickup bay stays clear).
    floor(B, 1.88, 1.88, l < 3 ? { m: M.SOIL, c: "#917d5b" } : { m: M.FLAG, c: l === 5 ? "#b2a796" : "#a39885" });
    if (l < 3) {
      B.box(-.16, .008, .32, 1.06, .014, .72, { m: M.FLAG, c: "#978c7a", skip: "b" });
    } else B.mid(() => {
      for (const s of [-1, 1]) B.box(0, .008, s * .90, 1.88, .014, .08, TRIM);
      for (const s of [-1, 1]) B.box(s * .90, .008, 0, .08, .014, 1.72, TRIM);
    });

    // Main wing (chimneys placed explicitly below with smoke: 0 so zero static smoke).
    wing(B, l, {
      x, z, w, d, n: two, W, R,
      win: { w: l > 2 ? .105 : .095, h: l > 2 ? .14 : .125, shut: l === 5 ? "#5a2a30" : "#8a3c44", kind: l === 5 ? 1 : 0 },
      doors: l < 3
        ? [{ s: "s", u: -.32, c: "#7a3038" }, { s: "s", u: .12, w: .42, h: .22, c: DARKW }]
        : [{ s: "s", u: -.32, c: l === 5 ? "#5a3a24" : "#7a3038" }],
      chimneys: [], dormers: l >= 3 ? { n: l === 5 ? 3 : 2 } : undefined, jetty,
    });

    // Chimneys embedded into roof slopes with zero static smoke (live smoke emitted by drawTailor).
    if (l < 3) {
      B.chimney(x + .30, eaveY + rise * .30, z - .10, .48, { m: M.RUBBLE, c: STONE, w: .11, smoke: 0 });
    } else if (l < 5) {
      B.chimney(x + .32, eaveY + .08, z - .12, .56, { m: l > 3 ? M.BRICK : M.RUBBLE, c: l > 3 ? "#9a543c" : STONE, w: .11, smoke: 0 });
    } else {
      for (const s of [-1, 1]) B.chimney(x + s * .36, eaveY + .08, z - .14, .56, { ...BRK, w: .12, smoke: 0 });
    }

    // L1-L2 thatch crossed ridge poles (tailor-lv1).
    if (l < 3) B.mid(() => {
      for (let i = -2; i <= 2; i++) {
        const rx = x + i * .20;
        for (const s of [-1, 1]) B.bar([rx - .02, ridgeY - .01, z], [rx + .02, ridgeY + .055, z + s * .07], .014, { m: M.LOG, c: "#6f5336" });
      }
    });

    // L1-L2 drop-shutter shop counter & striped canvas awning; L2 adds stone plinth trim & pressing brazier stand.
    const X = x + .12, y0 = .13;
    if (l < 3) {
      B.poly([[X - .23, y0, zf + .046], [X + .23, y0, zf + .046], [X + .23, .345, zf + .046], [X - .23, .345, zf + .046]], { m: M.PLANK, c: "#3a2a1e", ao: .8 });
      B.box(X, .345, zf + .05, .52, .030, .036, { m: M.PLANK, c: DARKW });
      for (const s of [-1, 1]) B.box(X + s * .245, 0, zf + .05, .030, .35, .036, { m: M.PLANK, c: DARKW });
      B.box(X, y0 - .018, zf + .115, .48, .018, .155, { m: M.PLANK, c: "#9a7448", ao: 1, bottom: 1 });
      B.mid(() => {
        for (const s of [-1, 1]) B.bar([X + s * .19, y0 - .015, zf + .18], [X + s * .19, 0, zf + .05], .014, { m: M.PLANK, c: DARKW });
        B.box(X, y0 + .085, zf + .058, .44, .012, .030, { m: M.PLANK, c: "#8a6442", ao: 1 });
        // Red-and-cream striped awning with grounded front posts.
        for (const s of [-1, 1]) B.box(X + s * .26, 0, zf + .22, .026, .345, .026, { m: M.PLANK, c: DARKW });
        B.at(X, .42, zf + .01, 0, () => {
          B.poly([[-.30, -.085, .23], [.30, -.085, .23], [.30, 0, 0], [-.30, 0, 0]], { m: M.STRIPE, c: "#a33c38", uv: [[0, 0], [1, 0], [1, 1], [0, 1]], ao: 1 });
          B.poly([[-.30, -.10, .23], [-.30, -.015, 0], [.30, -.015, 0], [.30, -.10, .23]], { m: M.CLOTH, c: "#6e2a28", ao: .7 });
          B.box(0, -.112, .225, .60, .028, .012, { m: M.STRIPE, c: "#a33c38", ao: 1 });
        });
        if (!live) {
          for (let i = 0; i < (l === 2 ? 6 : 4); i++) bolt(B, X - .15 + (i % 3) * .15, y0 + .02 + Math.floor(i / 3) * .085, zf + .062, .125, .025, DYES[(i * 2 + 1) % 8]);
          bolt(B, X - .12, y0, zf + .125, .15, .022, "#3f6390", .15);
          B.box(X + .10, y0, zf + .125, .15, .012, .095, { m: M.CLOTH, c: "#a8483a", ao: 1 });
        }
      });
      if (l === 2) B.mid(() => {
        // L2 stone plinth kerb and iron pressing brazier stand.
        B.box(x, 0, zf + .02, w + .08, .085, .048, TRIM);
        B.cyl(-.42, 0, .18, .052, .06, 8, { m: M.RUBBLE, c: STONE });
        B.cyl(-.42, .06, .18, .042, .045, 8, { m: M.METAL, c: "#3f3b38" });
      });
    } else {
      // L3-L5 projecting glazed shopfront display bay window (glows warm at night; max z <= .24).
      const bx = x + .22, bz = zf + .075, bw = .38, bd = .16;
      B.box(bx, 0, bz, bw + .04, .10, bd + .02, l === 5 ? TRIM : { m: M.RUBBLE, c: STONE, skip: "b" });
      B.box(bx, .10, bz, bw, .26, bd, { m: M.PLANK, c: DARKW });
      B.box(bx, .12, bz + .076, bw - .05, .20, .014, { m: M.GLOW, c: "#ffd890", ao: 1 });
      B.mid(() => {
        // Dark oak mullions framing the showcase bay glass panes.
        for (const u of [-.14, 0, .14]) B.box(bx + u, .11, bz + .082, .016, .24, .014, { m: M.PLANK, c: "#4a3322" });
        B.box(bx, .34, bz + .082, bw + .02, .022, .020, { m: M.PLANK, c: "#4a3322" });
        B.at(bx, .12, bz + .080, 0, () => B.window(bw - .08, .20, { sill: 0, frame: "#4a3322" }));
        for (const s of [-1, 1]) B.at(bx + s * (bw / 2 + .002), .12, bz, s * HP, () => B.window(bd - .05, .20, { sill: 0, frame: "#4a3322" }));
        // Sloped tiled/slate hood tying solidly into the south wall.
        B.poly([[bx - bw / 2 - .03, .36, bz + bd / 2 + .025], [bx + bw / 2 + .03, .36, bz + bd / 2 + .025], [bx + bw / 2 + .03, .43, zf - .01], [bx - bw / 2 - .03, .43, zf - .01]], { ...R, ao: 1, uv: [[0, 0], [1, 0], [1, .4], [0, .4]] });
        B.poly([[bx - bw / 2 - .03, .345, bz + bd / 2 + .025], [bx - bw / 2 - .03, .415, zf - .01], [bx + bw / 2 + .03, .415, zf - .01], [bx + bw / 2 + .03, .345, bz + bd / 2 + .025]], { m: M.PLANK, c: DARKW, ao: .7 });
        // Crimson scalloped valances at L4-L5.
        if (l >= 4) {
          B.poly([[bx - bw / 2 - .025, .31, bz + bd / 2 + .03], [bx + bw / 2 + .025, .31, bz + bd / 2 + .03], [bx + bw / 2 + .025, .365, bz + bd / 2 + .018], [bx - bw / 2 - .025, .365, bz + bd / 2 + .018]], { m: M.CLOTH, c: "#8f2c30", ao: 1 });
          B.box(bx, .302, bz + bd / 2 + .03, bw + .05, .010, .010, { m: M.METAL, c: "#c99b3b" });
        }
      });
      // Arched oak shop door surround on south-west front.
      B.mid(() => {
        const dx = x - .32;
        B.box(dx, 0, zf + .022, .22, .28, .048, l === 5 ? TRIM : { m: M.ASHLAR, c: "#b8ad98" });
        B.box(dx, .02, zf + .042, .14, .23, .020, { m: M.PLANK, c: l === 5 ? "#5a3a24" : "#7a3038" });
        if (l >= 4) B.poly([[dx - .13, .29, zf + .10], [dx + .13, .29, zf + .10], [dx + .13, .35, zf + .01], [dx - .13, .35, zf + .01]], { m: M.CLOTH, c: "#8f2c30", ao: 1 });
      });
      // L3+ 2-tier west bolt display rack tucked cleanly beside door.
      B.at(-.66, 0, .16, 0, () => {
        for (const s of [-1, 1]) B.box(s * .10, 0, 0, .024, .24, .09, { m: M.PLANK, c: DARKW });
        for (const ry of [.06, .15]) B.box(0, ry, 0, .21, .014, .085, { m: M.PLANK, c: WOOD });
        B.box(0, .23, 0, .22, .016, .095, { m: M.PLANK, c: DARKW });
        if (!live) B.mid(() => {
          for (let i = 0; i < 4; i++) bolt(B, -.045 + (i % 2) * .09, .074 + Math.floor(i / 2) * .09, 0, .085, .022, DYES[(i * 2 + 1) % 8], HP);
        });
      });
      // L4-L5 upper front balcony balustrade grounded with wall brackets.
      if (l >= 4) B.mid(() => {
        const by = .42, bz2 = zf + .068, bw2 = .76, bx2 = x - .06;
        B.box(bx2, by, bz2, bw2, .024, .062, { m: M.PLANK, c: DARKW });
        B.box(bx2, by + .11, bz2 + .022, bw2, .020, .024, { m: M.PLANK, c: "#6b4e33" });
        for (let i = 0; i <= 6; i++) {
          const ux = bx2 - bw2 / 2 + i * bw2 / 6;
          B.box(ux, by + .02, bz2 + .022, .018, .095, .020, { m: M.PLANK, c: DARKW });
          if (i === 0 || i === 3 || i === 6) B.bar([ux, by - .09, zf], [ux, by + .01, bz2 + .022], .022, { m: M.PLANK, c: DARKW });
        }
        if (l === 5) {
          sheet(B, bx2 - .20, by + .12, bz2 + .042, .16, .14, "#8f2c30");
          sheet(B, bx2 + .20, by + .12, bz2 + .042, .16, .14, "#2d4c70");
        }
      });
    }

    // L5 Master Clothier Hall: dark-oak upper gallery bands, bronze ridge cresting, NE corner oriel turret, heraldic crest & banners.
    if (l === 5) {
      B.mid(() => {
        // Dark-oak half-timbered upper gallery pilasters framing ashlar ground floor.
        B.box(x, .41, zf + .012, w + .03, .036, .032, { m: M.PLANK, c: DARKW });
        B.box(x, .74, zf + .012, w + .03, .034, .032, { m: M.PLANK, c: DARKW });
        for (let i = 0; i <= 4; i++) B.box(x - w / 2 + i * w / 4, .42, zf + .012, .032, .34, .028, { m: M.PLANK, c: DARKW });
        // Bronze ridge cresting & finials embedded into ridge.
        B.box(x, ridgeY - .015, z, w + .06, .036, .026, { m: M.METAL, c: "#c99b3b" });
        for (let i = -3; i <= 3; i++) B.box(x + i * .18, ridgeY + .01, z, .016, .052, .016, { m: M.METAL, c: "#d4a644" });
        for (const s of [-1, 1]) B.finial(x + s * (w / 2 + .01), ridgeY - .02, z, .15, "#d4a644");
        // Heraldic golden crossed-shears crest mounted cleanly on central dormer gable.
        B.box(x, .95, .02, .18, .12, .024, { m: M.METAL, c: "#8f2c30" });
        B.bar([x - .05, .97, .036], [x + .05, 1.05, .036], .012, { m: M.METAL, c: "#e0b54a" });
        B.bar([x + .05, .97, .036], [x - .05, 1.05, .036], .012, { m: M.METAL, c: "#e0b54a" });
        // Hanging vertical crimson guild banners (M.CLOTH on iron arms, zero B.flag).
        for (const [bx3, bz3, ang] of [[x - w / 2 - .01, zf - .02, -HP], [x + w / 2 + .01, zf - .02, HP]]) {
          B.at(bx3, .66, bz3, ang, () => {
            B.bar([0, 0, 0], [0, 0, .14], .012, { m: M.METAL, c: "#3a3634" });
            sheet(B, 0, 0, .11, .09, .19, "#8f2c30", HP);
          });
        }
      });
      // NE corner oriel turret with grounded shaft, leaded panes, conical slate spire & brass vane (max z <= -.05).
      const tx = x + w / 2 + .04, tz = -.24;
      B.cyl(tx, 0, tz, .085, .36, 8, W);
      B.mid(() => B.lathe(tx, tz, [[.086, .34], [.136, .41], [.136, .42]], 6, TRIM));
      B.cyl(tx, .41, tz, .135, .28, 6, { m: M.PLANK, c: DARKW });
      B.mid(() => {
        for (const a of [0, 1.05, -1.05]) B.at(tx + Math.cos(a) * .128, .48, tz + Math.sin(a) * .128, HP - a, () => B.window(.075, .14, { sill: 0, frame: "#4a3322" }));
        B.lathe(tx, tz, [[.138, .66], [.148, .69]], 6, TRIM);
      });
      B.cone(tx, .67, tz, .175, .34, 6, R);
      B.mid(() => B.finial(tx, .99, tz, .14, "#d4a644"));
    }

    // Hanging wrought-iron shears sign (iron at L1-L2, gilded at L3-L5; bracket stays z <= .24).
    B.mid(() => {
      const sx = l < 3 ? x - w / 2 + .02 : x + w / 2 - .01, sy = l < 3 ? .40 : .52;
      const bladeC = l >= 3 ? "#d8a842" : "#8f959c";
      B.bar([sx, sy, zf - .01], [sx, sy, zf + .16], .012, { m: M.METAL, c: "#403b37" });
      B.at(sx, sy - .12, zf + .10, HP, () => {
        B.box(0, 0, 0, .12, .11, .012, { m: M.PLANK, c: l >= 3 ? "#5a3328" : "#d8c594" });
        for (const s of [-1, 1]) {
          B.bar([s * .020, .018, .010], [-s * .022, .095, .010], .009, { m: M.METAL, c: bladeC });
          B.bar([s * .020, .018, -.010], [-s * .022, .095, -.010], .009, { m: M.METAL, c: bladeC });
        }
      });
    });

    // Cutting table, bobbin wheel frame (static wheel rim only !live), and west airing rail (x=-.90).
    table(B, -.66, .52, .12);
    if (!live) B.mid(() => {
      bolt(B, -.70, .115, .50, .14, .024, "#5d7a45", .28);
      B.box(-.60, .116, .54, .085, .008, .065, { m: M.CLOTH, c: "#e4dac0", ao: 1 });
    });
    B.mid(() => {
      B.at(-.82, 0, .32, .22, () => {
        B.box(0, .052, .10, .048, .020, .18, { m: M.PLANK, c: WOOD });
        for (const s of [-1, 1]) B.bar([s * .026, 0, -.01], [s * .014, .110, 0], .012, { m: M.PLANK, c: DARKW });
        B.box(0, 0, .16, .022, .052, .022, { m: M.PLANK, c: DARKW });
        if (!live) B.at(0, .105, 0, HP, () => B.ring(0, 0, 0, .078, .009, B.lod ? 9 : 14, { m: M.PLANK, c: "#8a6442", up: 1 }));
        B.blob(0, .105, .17, .020, { m: M.CLOTH, c: "#e6dcc0", sq: 1.4, seed: 3, tiny: 1 });
      });
    });
    {
      const rx = -.90, z0 = -.72, z1 = -.18;
      post(B, rx, z0, .46, DARKW, .032);
      post(B, rx, z1, .46, DARKW, .032);
      B.mid(() => B.bar([rx, .44, z0], [rx, .44, z1], .008, { m: M.PLANK, c: "#c9b78c" }));
      if (!live) {
        const cnt = l >= 3 ? 3 : 2;
        for (let i = 0; i < cnt; i++) sheet(B, rx, .44, z0 + (i + .5) * (z1 - z0) / cnt, .15, .24, DYES[(i * 2 + 2) % 8], HP);
      }
    }

    // Static garment display forms strictly outside front-right bay x∈[.28,.96], z∈[.26,.96].
    if (!live) {
      const F = [
        [.62, -.02, 1.0, "#8f4a3c", "#46523c"],
        [.76, -.22, .94, "#d9cba6", null],
        [-.24, .54, 1.0, "#4a617c", "#5a4650"],
        [.04, .52, .90, "#b1934a", null],
        [.68, .12, .82, "#66754a", null],
      ];
      F.slice(0, l).forEach(([a, b, s, c, k], i) => tunic(B, a, b, s, c, k, -.25 + i * .22));
    }

    lamp(B, X + .22, .36, zf + .06);
    B.light(X, .32, zf + .20, 1.9, .62);
  },
};
for (const n in CLOTHWORKS) BIG[n] = CLOTHWORKS[n];
BIG.weaveryard = (B, l) => CLOTHWORKS.weaver(B, l, true);
void barrel; void sack;

/* ---------- the goods themselves, one piece (ten of it) and a stack (a hundred): registered in army.js ---------- */
const sheaf = (B, n, dry) => { const g = dry ? ["#a5a468", "#b3af74", "#93965a"] : ["#7e9250", "#8f9f5c", "#6f8544"]; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n) * .020, x = Math.cos(a) * q, y = .022 + Math.sin(a) * q * .8; B.bar([x, y, -.085], [x * 1.25, y, .080 + (i % 3) * .008], .0075, { m: M.LOG, c: g[i % 3], ao: 1 }); } for (let i = 0; i < 5; i++) B.blob((i % 3 - 1) * .016, .024 + (i >> 1) * .008, .088 + (i % 2) * .018, .017, { m: M.LEAF, c: ["#5f8038", "#6f9142", "#8ba04e"][i % 3], sq: .8, seed: i, tiny: 1 }); B.box(0, .001, -.02, .046, .042, .008, { m: M.PLANK, c: "#8a6a3a", ao: 1 }); };
const crock = (B, x, z, y = 0) => B.lathe(x, z, [[.014, y], [.023, y + .020], [.021, y + .042], [.011, y + .050], [.015, y + .055], [0, y + .056]], 9, { m: M.SOIL, c: ["#a8663f", "#96583a", "#b57a4c"][Math.abs(Math.round(x * 40 + z * 70)) % 3], ao: 1 });
const folded = (B, x, y, z, i) => { const c = DYES[(i * 3 + 1) % 8]; B.box(x, y, z, .062, .011, .052, { m: M.CLOTH, c, ao: 1 }); B.box(x, y + .011, z + .016, .060, .003, .016, { m: M.CLOTH, c: tone(c, .82), ao: 1 }); };
const tub = (B, x, z, y, k) => { B.lathe(x, z, [[.026, y], [.036, y + .038], [.033, y + .039], [.018, y + .03]], 9, { m: M.THATCH, c: "#a8814f" }); for (let i = 0; i < 4; i++) B.blob(x + Math.cos(i * 1.7) * .013, y + .040, z + Math.sin(i * 1.7) * .013, .0165, { m: M.LEAF, c: ["#8fa050", "#a3ad60", "#7f9148"][(i + k) % 3], sq: .9, seed: k * 3 + i, tiny: 1 }); };
export const HEMP = {
  p_hemp: (B) => sheaf(B, 9), s_hemp: (B) => { let k = 0; for (const [n, y] of [[4, 0], [3, .038], [2, .076], [1, .114]]) for (let i = 0; i < n; i++, k++) B.at((i - (n - 1) / 2) * .046, y, (k % 3 - 1) * .008, k % 2 ? PI : 0, () => sheaf(B, 6, k % 3 === 2)); },
  p_tops: (B) => tub(B, 0, 0, 0, 1), s_tops: (B) => { for (let i = 0; i < 4; i++) tub(B, (i % 2 - .5) * .080, ((i >> 1) - .5) * .080, 0, i); B.box(0, .052, 0, .15, .006, .15, { m: M.PLANK, c: WOOD, ao: 1 }); for (let i = 0; i < 3; i++) tub(B, (i - 1) * .040 * (i === 1 ? 0 : 1.1), (i === 1 ? .036 : -.030), .058, i + 4); },
  p_cloth: (B) => bolt(B, 0, 0, 0, .095, .017, DYES[2], HP), s_cloth: (B) => { let k = 0; for (const [n, y] of [[4, 0], [3, .030], [2, .060], [1, .090]]) for (let i = 0; i < n; i++, k++) bolt(B, (i - (n - 1) / 2) * .038, y, (k % 3 - 1) * .008, .135, .0175, DYES[(k * 3) % 8], HP); },
  p_clothes: (B) => { for (let i = 0; i < 3; i++) folded(B, 0, i * .014, 0, i); }, s_clothes: (B) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) folded(B, s * .036 + (i % 3 - 1) * .002, i * .014 + .012, 0, i + (s > 0 ? 4 : 0)); B.box(0, 0, 0, .155, .012, .072, { m: M.PLANK, c: WOOD, ao: 1 }); },
  p_leaf: (B) => crock(B, 0, 0), s_leaf: (B) => { B.box(0, 0, 0, .15, .010, .11, { m: M.PLANK, c: WOOD, ao: 1 }); for (const z of [-.052, .052]) B.box(0, .010, z, .15, .022, .007, { m: M.PLANK, c: "#7a5a3c", ao: 1 }); for (let i = 0; i < 6; i++) crock(B, (i % 3 - 1) * .047, ((i / 3 | 0) - .5) * .050, .010); for (let i = 0; i < 4; i++) crock(B, (i % 2 - .5) * .048, ((i >> 1) - .5) * .046, .062); },
  /* somewhere to sit by a door */ seat: (B) => { B.box(0, .082, 0, .26, .016, .085, { m: M.PLANK, c: "#8a6442", ao: 1, bottom: 1 }); for (const s of [-1, 1]) B.box(s * .10, 0, 0, .020, .082, .070, { m: M.PLANK, c: DARKW }); },
  millSpinWeaverWheel(B) {
    B.ring(0, 0, 0, .095, .010, B.lod ? 9 : 16, { m: M.PLANK, c: "#8a6442", up: 1 });
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 4;
      B.bar([-Math.cos(a) * .092, -Math.sin(a) * .092, 0], [Math.cos(a) * .092, Math.sin(a) * .092, 0], .006, { m: M.PLANK, c: "#a98a5e" });
    }
    B.box(0, -.012, 0, .026, .026, .030, { m: M.PLANK, c: DARKW });
  },
  weaverBeater(B) {
    B.box(0, 0, 0, .27, .022, .026, { m: M.PLANK, c: "#9a7448", ao: 1 });
    for (const s of [-1, 1]) B.box(s * .12, -.02, 0, .018, .055, .018, { m: M.PLANK, c: DARKW });
  },
  weaverShuttle(B) {
    B.box(0, 0, 0, .072, .014, .022, { m: M.PLANK, c: "#b5864c", ao: 1 });
    B.box(0, .010, 0, .036, .012, .012, { m: M.CLOTH, c: "#f0e6cc", ao: 1 });
  },
  weaverClothWeb(B) {
    B.box(0, -.12, 0, .23, .12, .012, { m: M.CLOTH, c: "#8f332c", ao: 1 });
  },
  weaverFire(B) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57, r = i ? .028 : 0;
      B.cone(Math.cos(a) * r, 0, Math.sin(a) * r, .026 - (i ? .005 : 0), .078 + (i % 2) * .034, 5, { m: M.GLOW, c: i % 2 ? "#ff7720" : "#ffe290" });
    }
  },
  weaverPaddle(B) {
    B.bar([0, 0, 0], [.025, .18, -.02], .009, { m: M.LOG, c: "#9a7a52" });
    B.box(0, -.01, 0, .032, .048, .010, { m: M.PLANK, c: "#7a5638" });
  },
  weaverFleeceBasket(B) {
    B.lathe(0, 0, [[.042, 0], [.058, .068], [.054, .070], [.032, .054]], B.lod ? 7 : 10, { m: M.THATCH, c: "#a8814f" });
    for (let i = 0; i < (B.lod ? 1 : 4); i++) {
      B.blob(Math.cos(i * 1.6) * .022, .070, Math.sin(i * 1.6) * .022, .026, { m: M.CLOTH, c: ["#ebe3d0", "#e0d6be", "#f2ece0"][i % 3], sq: .85, seed: i + 3, tiny: 1 });
    }
  },
  weaverBolt(B) {
    bolt(B, 0, 0, 0, .17, .026, DYES[2], 0);
  },
  weaverLinenBolt(B) {
    bolt(B, 0, 0, 0, .15, .024, "#e4dac0", 0);
  },
  weaverHungCloth(B) {
    sheet(B, 0, 0, 0, .18, .24, DYES[1], 0);
  },
  weaverWetStalks(B) {
    for (let i = 0; i < 6; i++) {
      const x = -.068 + i * .026;
      B.bar([x, 0, -.26 + h1(i) * .04], [x, .005, .26 + h1(i + 9) * .04], .014, { m: M.LOG, c: ["#9aa05c", "#878d4c"][i % 2] });
    }
  },
};

export function drawWeaver(rig, y, clock, detail, vapour) {
  const l = y.b?.level || 1, active = !!clock?.active, p = clock?.progress || 0;
  // Spinning wheel rotates strictly while active and rests stationary when paused/idle.
  rig("millSpinWeaverWheel", -.96, .115, .28, active ? p * PI * 18 : 0, 1, .25 - HP);
  const looms = LOOMS(l);
  for (let i = 0; i < looms.length; i++) {
    const [lx, lz] = looms[i];
    const osc = active ? Math.sin(p * PI * 24 + i * 1.9) : 0;
    const sweep = active ? Math.sin(p * PI * 12 + i * 1.4) : 0;
    rig("weaverBeater", lx, .21 + osc * .018, lz + .042 - osc * .012);
    if (active) {
      rig("weaverShuttle", lx + sweep * .105, .24, lz + .035, 0, 1, sweep * .08);
      if (detail) rig("weaverClothWeb", lx, .41, lz - .002, 0, .30 + .70 * p);
    }
  }
  // Intermediate work-in-progress tied to the active batch.
  if (y.run && detail) {
    if ((y.run.need?.hemp || y.run.need?.flax) && p < .75) rig("weaverWetStalks", -1.18, .138, -.28);
    if (l >= 3 && p > .45) rig("weaverBolt", -.96, .118, .70, 0, .92, .06);
  }
  if (!active) return;
  // Active dye cauldron fire, stirring paddle, rising dye steam, and dye-chimney smoke plume.
  if (l === 1) {
    rig("weaverFire", 1.08, .018, -.32, 0, .82 + .18 * Math.sin(p * PI * 14), p * PI * 8);
    rig("weaverPaddle", 1.08 + Math.cos(p * PI * 10) * .022, .16, -.32 + Math.sin(p * PI * 10) * .022, .18 * Math.sin(p * PI * 10));
    emitPlume(vapour, 1.08, .18, -.32, p * 6, detail ? 5 : 2, .05, .26, .034, .058, .38, .03, .016);
  } else if (l === 2) {
    rig("weaverPaddle", .96 + Math.cos(p * PI * 10) * .025, .15, -.18 + Math.sin(p * PI * 10) * .025, .16 * Math.sin(p * PI * 10));
    emitPlume(vapour, .96, .17, -.18, p * 5, detail ? 4 : 2, .05, .22, .032, .052, .34, .02, .014);
    emitPlume(vapour, 1.22, .17, -.22, p * 5 + .4, detail ? 3 : 2, .04, .20, .030, .050, .30, .02, .014);
  } else {
    rig("weaverFire", 1.02, .06, -.44, 0, .72 + .18 * Math.sin(p * PI * 16), p * PI * 6);
    rig("weaverPaddle", .96 + Math.cos(p * PI * 10) * .025, .15, -.18 + Math.sin(p * PI * 10) * .025, .16 * Math.sin(p * PI * 10));
    emitPlume(vapour, 1.02, .27, -.58, p * 6, detail ? 4 : 2, .05, .24, .035, .058, .36, .03, .016);
    const chimTop = .18 + .78 + l * .05 + .04;
    emitPlume(vapour, 1.26, chimTop, -.64, p * 7, detail ? 5 : 3, .13, .36, .052, .088, .42, .05, .024);
  }
}

function weaverSpecs(y) {
  const l = y.b?.level || 1, g = y.goods || {}, tr = y.tray || {};
  const maxDrying = l >= 4 ? 5 : 4;
  const hungCount = l >= 2 ? Math.min(maxDrying, Math.ceil((whole(g.cloth) + (y.run ? 4 : 0)) / 3)) : 0;
  return [
    // Raw input stocks on west workcourt, clear of spinning wheel, table, and front-right pickup bay.
    { subtract: false, count: Math.min(5, Math.ceil(whole(tr.hemp) / PIECE)),
      place: (i, _n, at) => at("p_hemp", -1.28 + (i % 2) * .14, 0, .48 + Math.floor(i / 2) * .12, HP, .92) },
    { subtract: false, count: Math.min(4, Math.ceil(whole(tr.flax) / PIECE)),
      place: (i, _n, at) => at("p_hemp", -1.28 + (i % 2) * .14, Math.floor(i / 2) * .048, -.76, HP, .86) },
    { subtract: false, count: Math.min(5, Math.ceil(whole(tr.wool) / PIECE)),
      place: (i, _n, at) => at("weaverFleeceBasket", -1.18 + (i % 2) * .13, 0, .14 + Math.floor(i / 2) * .13, i * .5, .95) },
    // Front drying-line display reflects real cloth stock and active weaving batch.
    { subtract: false, count: hungCount,
      place: (i, _n, at) => {
        const u = (i + .5) / maxDrying;
        at("weaverHungCloth", -.64 + 1.22 * u, .38, .80, 0, 1);
      } },
    // Finished cloth bolts staged on L3+ folding table and porch edge (clear of bay x∈[.76,1.44], z∈[.26,.94]).
    { key: "cloth", unit: 1, count: Math.min(l >= 3 ? 12 : 6, whole(g.cloth)),
      place: (i, _n, at) => {
        if (l >= 3 && i < 6) {
          at("weaverBolt", -.96, .115 + Math.floor(i / 2) * .052, .67 + (i % 2) * .056, .06, .95);
        } else {
          const j = l >= 3 ? i - 6 : i;
          at("weaverBolt", .50 + (j % 2) * .04, Math.floor(j / 2) * .052, .62 + (j % 2) * .05, .10, .95);
        }
      } },
    // Finished linen bolts stacked on open west apron (clear of drying post, table, hemp sheaves, and pickup bay).
    { key: "linen", unit: 1, count: Math.min(l >= 3 ? 6 : 4, whole(g.linen)),
      place: (i, _n, at) => {
        const bx = l >= 3 ? -1.22 : .34, bz = l >= 3 ? .80 : .63;
        at("weaverLinenBolt", bx, Math.floor(i / 2) * .048, bz + (i % 2) * .054, l >= 3 ? 0 : HP, .95);
      } },
  ];
}

export function weaverLeft(y) {
  return subtractStaged(y.goods, weaverSpecs(y));
}

export function weaverStock(S, y) {
  return stageWorkshopStock(S, y, "weaver", "weaver/", weaverSpecs(y), String(y.b?.level || 1));
}

/* ---------- seen: at the looms, at the vats, under the drying poles, at the tailor's table; and in the evening a pipe by the door ---------- */
const HANDS = {
  weaver: (l) => [...LOOMS(l).map(([x]) => [x, .53, PI, 11, "woman", 1.9]), ...(l < 3 ? [[.84, -.04, HP * .6, 5, "man", 1.5]] : [[.84, .04, PI * .85, 5, "man", 1.5], [-.90, .44, -HP * .8, 5, "woman", 1.3]])],
  curing: () => [[.18, .84, PI, 4, "man", 1.6], [.60, -.12, HP, 11, "woman", .8]],
  tailor: () => [[-.62, .74, PI, 4, "woman", 1.1], [-.02, .42, 0, 0, "man", .6]],
};
const fr = (v) => v - Math.floor(v);
export function spinning(c, T, t, size, big, night, put, shown) {
  const S = c.S, L = c.L, R = c.realm, Q = R && R.trades; if (!Q || S.cam.z < 11) return;
  for (const y of Q.yards()) { const b = y.b, f = b.foot, H = HANDS[b.type]; if (!f || !H || night > .85) continue; const core = y.core || [b.x - f[0] + f[2] / 2, b.y - f[1] + f[3] / 2]; if (!shown(S.project(core[0], L.heightAt(...core), core[1]), 3 * S.cam.z)) continue; const yaw = (f[4] || 0) * HP, C = Math.cos(yaw), D = Math.sin(yaw), h0 = L.heightAt(...core) + .027, at = (u, v) => [core[0] + C * u + D * v, core[1] - D * u + C * v];
    let weaverActive = true;
    if (b.type === "weaver" && !R.works?.[b.id]) {
      const o = timberOrigin(b, L);
      if (o) {
        const clock = batchClock(R, y);
        weaverActive = clock.active;
        const vapour = (u, h, v, r, opacity) => T.push(T.under, [o.x + Math.cos(o.yaw) * u + Math.sin(o.yaw) * v, o.h + h, o.z + Math.cos(o.yaw) * v - Math.sin(o.yaw) * u, r], [0, -1 - opacity, 0, 0]);
        drawWeaver(localRig(T, o), y, clock, S.cam.z > 40, vapour);
      }
    }
    H(b.level || 1).forEach(([u, v, a, act, who, pace], i) => { if (b.type === "weaver" ? !weaverActive : (!y.run && i)) return; const m = c.part(`${b.id}/h${i}`, (p) => p.w === b.id && (who === "woman") === !!p.s, (p) => p.w === b.id, (p) => !p.w && R.people.age(p) >= 14); if (m === null) return; const [x, z] = at(u, v); put(who, x, z, h0, yaw + a, y.run ? act : 0, t * (y.run ? pace * 1.6 : 1) + i, fr(i * .37 + b.x * .11), [.16, .10, .05], null, 1, m || null); }); }
  /* evenings */ const K = R.comforts; if (!K || K.lit < .5 || night < .30 || !R.people || S.cam.z < 15) return; let n = 0;
  for (const o of R.rooms || []) { if (n >= 12) break; const b = o.b, d = R.door(b); if (!d || !shown(S.project(d[0], L.heightAt(...d), d[1]))) continue; const home = R.people.home(b.id).filter((p) => K.smokes(p)); if (!home.length || (b.id.length * 7 + b.x * 13 + b.y * 5) % 10 >= [0, 4, 8][K.smoke]) continue; const m = c.part("pipe" + b.id, (p) => p.h === b.id && K.smokes(p)); if (!m) continue; n++; const mid = b.foot ? [b.x - b.foot[0] + b.foot[2] / 2, b.y - b.foot[1] + b.foot[3] / 2] : [b.x + .5, b.y + .5], round = b.foot && b.foot[5], a = Math.round(Math.atan2(d[0] - mid[0], d[1] - mid[1]) / HP) * HP, half = b.foot ? (Math.abs(Math.sin(a)) > .5 ? b.foot[2] : b.foot[3]) / 2 : .5, side = b.foot ? .52 : .30, /* on a bench against the wall, beside the door */ X = round ? d[0] - Math.sin(a) * .10 : mid[0] + Math.sin(a) * (half + .06) + Math.cos(a) * side, Z = round ? d[1] - Math.cos(a) * .10 : mid[1] + Math.cos(a) * (half + .06) - Math.sin(a) * side, h = L.heightAt(X, Z) + .02, sd = fr(b.x * .37 + b.y * .61); T.push(T.kit("seat"), [X, h, Z, a], [0, sd, 0, size]);
    put(m.s ? "woman" : "bearded", X, Z, h + .0, a, 10, t * .8 + sd * 9, sd, [.10, .08, .05], ["pipe"], 1, m); /* he draws, and breathes it out */ const k = fr(t * .16 + sd); for (let q = 0; q < 4; q++) { const e = k * 1.5 - q * .13; if (e < 0 || e > 1) continue; T.push(T.under, [X + Math.sin(a) * (.09 + e * .16) + Math.sin(t * .7 + q) * .02 * e, h + (.27 + e * .62) * size * 2.2, Z + Math.cos(a) * (.09 + e * .16), .035 + .10 * e], [0, -1 - .85 * (1 - e) * Math.min(1, e * 6), 0, 0]); } }
}

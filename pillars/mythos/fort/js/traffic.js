/* Wagons on the roads and ships on the water. Where each one is comes from routes.js; this makes them and puts them on the screen. */
import { Mesh, MAT as M, tone } from "./build.js"; import { WATER, FLEET, GAP, WAGON, line, along, trip, opening } from "./routes.js"; import { caravans, placeOf, onRoad } from "./caravan.js"; import { gifts } from "./peace.js";
const PI = Math.PI, OAK = "#6b4b30", PALE = "#a07a50";
const h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const pennon = (B, c, d) => { B.bar([0, 0, 0], [0, .60, 0], .011, { m: M.PLANK, c: "#5b412b" }); B.box(0, .592, 0, .018, .026, .018, { m: M.METAL, c: "#c79a3c", ao: 1 }); B.bar([-.085, .565, .010], [.085, .565, .010], .008, { m: M.PLANK, c: "#6b4b30" }); const P = [[-.08, .562], [.08, .562], [.08, .34], [0, .285], [-.08, .34]]; for (const [z, q] of [[.015, 1], [.012, -1]]) { const f = P.map(([x, y]) => [x, y, z]); B.poly(q > 0 ? f.slice().reverse() : f, { m: M.CLOTH, c, ao: 1, uv: P.map(([x, y]) => [x * 4 + 2, y * 4]) }); const e = [[0, .52], [.036, .455], [0, .39], [-.036, .455]].map(([x, y]) => [x, y, z + q * .002]); B.poly(q > 0 ? e.slice().reverse() : e, { m: M.CLOTH, c: d, ao: 1, uv: [[2, 2], [3, 2], [3, 3], [2, 3]] }); } };
import { storeModels } from "./stores.js";
import { yardModels, sawn } from "./stockyard.js";
import { YARD_KITS } from "./yardkit.js";
import { CAMP_KITS } from "./camp-parts.js";
export const RIGS = {
  ...yardModels, ...storeModels, ...YARD_KITS, ...CAMP_KITS,
  /* a carrier's wagon, about four metres, its canvas over four hoops; the horses are the army's own, walking in front */
  wagon(B) {
    const P = { m: M.PLANK, c: "#8a6442", ao: 1 }; B.box(0, .085, 0, .19, .022, .44, { ...P, bottom: 1 }); for (const s of [1, -1]) { B.box(s * .095, .105, 0, .014, .07, .44, { ...P, c: "#7a5636" }); for (const z of [.14, -.14]) { B.at(s * .112, .078, z, PI / 2, () => { B.ring(0, 0, 0, .066, .009, 14, { m: M.PLANK, c: "#5b412b", up: 1 }); for (let k = 0; k < 4; k++) { const a = k * PI / 4; B.bar([Math.cos(a) * .062, Math.sin(a) * .062, 0], [-Math.cos(a) * .062, -Math.sin(a) * .062, 0], .009, { m: M.PLANK, c: "#5b412b" }); } B.box(0, -.012, 0, .024, .024, .03, { m: M.METAL, c: "#403b37", ao: 1 }); }); } }
    for (const z of [.22, -.22]) B.box(0, .105, z, .19, .06, .014, { ...P, c: "#7a5636" }); const n = 10, r = .1, C = (i, z, k = 1) => { const a = PI * i / n; return [Math.cos(a) * r * k, .165 + Math.sin(a) * .135 * k, z]; }; const zs = [-.23, -.12, 0, .1]; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const sag = (z) => Math.abs(z) < .05 || j === 1 ? .97 : 1, a = C(i, zs[j]), b = C(i + 1, zs[j]), c = C(i + 1, zs[j + 1], sag(zs[j + 1])), d = C(i, zs[j + 1], sag(zs[j + 1])); B.poly([d, c, b, a], { m: M.CLOTH, c: "#d6c8a6", ao: [1, 1, 1, 1], uv: [[2, 2], [3, 2], [3, 3], [2, 3]] }); const q = [a, b, c, d].map((v) => [v[0] * .95, .165 + (v[1] - .165) * .95, v[2]]); B.poly(q, { m: M.CLOTH, c: "#9a8d70", ao: .7, uv: [[2, 2], [3, 2], [3, 3], [2, 3]] }); }
    { const e = []; for (let i = 0; i <= n; i++) e.push(C(i, -.229)); B.poly(e.slice().reverse(), { m: M.CLOTH, c: "#c4b591", ao: .85, uv: e.map(() => [2, 2]) }); } B.box(0, .15, .17, .17, .014, .06, P); B.bar([0, .09, .22], [0, .10, .60], .014, { m: M.PLANK, c: "#5b412b" }); for (const [x, z, c] of [[-.05, .12, "#8a6442"], [.045, .1, "#a77f52"]]) B.box(x, .107, z, .06, .06, .06, { m: M.PLANK, c, ao: 1 });
  },
  /* an open cart for what the builders need: the load is put on it piece by piece (haul.js says how much), so what is seen is what is there */
  // Side frames bolt onto the common chassis. The bed stays clear for
  // fort116's independently animated loads during each stop.
  stage_skid(B) {
    const timber={m:M.PLANK,c:"#845832",ao:1};
    for(const z of [-.177,-.058,.058,.177]) B.box(0,0,z,.374,.021,.024,timber);
    for(const x of [-.188,.188]) for(const z of [-.154,.154]){
      B.box(x,0,z,.013,.098,.016,{...timber,c:"#684121"});
      B.box(x,.073,z,.015,.011,.018,{m:M.METAL,c:"#625846",ao:1});
    }
  },
  bolster(B) {
    RIGS.cart(B);
    for (const z of [-.181,-.055,.055,.181])
      B.box(0,.106,z,.18,.047,.024,{m:M.PLANK,c:"#92623b",ao:1});
    for(const d of [-1,1])for(const s of [-1,1]){
      B.box(s*.102,.13,d*.145,.014,.163,.018,{m:M.PLANK,c:"#805434",ao:1});
      B.box(s*.102,.245,d*.145,.017,.018,.021,{m:M.METAL,c:"#514a40",ao:1});
    }
  },
  tipper(B) {
    RIGS.cart(B);
    for(const s of [-1,1]){
      for(const h of [.145,.177]) B.box(s*.103,h,0,.014,.030,.44,{m:M.PLANK,c:"#856345",ao:1});
      for(const z of [-.185,.185])B.box(s*.112,.128,z,.008,.072,.025,{m:M.METAL,c:"#4a4844",ao:1});
      B.box(0,.132,s*.224,.20,.061,.014,{m:M.PLANK,c:"#614734",ao:1});
    }
  },
  pannier(B) {
    RIGS.cart(B);
    for(const s of [-1,1]){
      for(let i=0;i<5;i++)B.box(s*.103,.136+i*.015,0,.013,.012,.44,{m:M.PLANK,c:i%2?"#c09758":"#ae7942",ao:1});
      for(let i=-2;i<=2;i++)B.box(s*.11,.123,i*.102,.008,.092,.012,{c:"#76512d",ao:1});
    }
  },
  cart(B) {
    const P = { m: M.PLANK, c: "#8f6a47", ao: 1 }; B.box(0, .088, 0, .20, .018, .46, { ...P, bottom: 1 }); for (const s of [1, -1]) { B.box(s * .101, .100, 0, .012, .040, .46, { ...P, c: "#7a5636" }); for (const z of [-.20, -.07, .07, .20]) B.box(s * .110, .080, z, .010, .085, .016, { ...P, c: "#6a4a30" }); B.at(s * .126, .092, -.02, PI / 2, () => { B.ring(0, 0, 0, .088, .010, 16, { m: M.PLANK, c: "#5b412b", up: 1 }); for (let k = 0; k < 5; k++) { const a = k * PI / 5; B.bar([Math.cos(a) * .084, Math.sin(a) * .084, 0], [-Math.cos(a) * .084, -Math.sin(a) * .084, 0], .009, { m: M.PLANK, c: "#6a4c33" }); } B.box(0, -.014, 0, .028, .028, .034, { m: M.METAL, c: "#403b37", ao: 1 }); }); B.bar([s * .055, .095, .20], [s * .055, .125, .66], .012, { m: M.PLANK, c: "#5b412b" }); }
    B.box(0, .100, -.232, .20, .035, .012, { ...P, c: "#7a5636" }); B.box(0, .100, .232, .20, .05, .012, { ...P, c: "#7a5636" }); B.bar([-.125, .092, -.02], [.125, .092, -.02], .014, { m: M.METAL, c: "#403b37" });
  },
  /* the banner a town's men carry in front of their carts. The cloth hangs from a cross-pole */
  pennon_joseph(B) { pennon(B, "#8f2a24", "#e8c25a"); }, pennon_sebastian(B) { pennon(B, "#3d6fb0", "#d9c27a"); }, pennon_claude(B) { pennon(B, "#c9713a", "#f0e4c8"); }, pennon_chatgpt(B) { pennon(B, "#2f8f6a", "#e6e0c8"); }, pennon_gemini(B) { pennon(B, "#7d58b8", "#cfe0f0"); }, pennon_grok(B) { pennon(B, "#8a8d92", "#23252a"); },
  /* two poles and a cloth, in a man's own measure: for carrying the wounded */
  litter(B) { for (const x of [-.17, .17]) B.bar([x, 0, -.82], [x, 0, .82], .030, { m: M.PLANK, c: "#8a6a48" }); B.box(0, -.012, 0, .33, .014, 1.12, { m: M.CLOTH, c: "#d8ccb0", ao: 1, bottom: 1 }); },
  /* a deer that has been shot: on its side in the grass, or over a man's shoulders. In a man's own measure */
  game(B) { const C = "#94683f", D = "#7a5434", P = "#cbb089"; B.at(0, 0, 0, 0, () => { const seg = (a, b, r, c) => B.bar(a, b, r, { m: M.BARE, c, ao: 1 }); seg([0, .11, -.40], [0, .13, -.14], .25, C); seg([0, .12, -.16], [0, .13, .16], .26, C); seg([0, .13, .14], [0, .12, .34], .22, C); seg([0, .125, .32], [.05, .11, .52], .12, D); seg([.05, .11, .50], [.10, .07, .68], .105, C); seg([.09, .075, .66], [.115, .05, .76], .06, D); seg([.02, .07, -.30], [.02, .07, .24], .20, P); for (const [z, x] of [[-.32, .36], [-.24, .40], [.18, .38], [.26, .34]]) { seg([.08, .07, z], [x, .035, z + .06], .055, C); seg([x, .035, z + .06], [x + .20, .02, z - .02], .034, D); } for (const s of [0, 1]) { seg([.055 + s * .03, .14, .60], [.02 + s * .07, .22, .54], .018, "#d6c8a4"); seg([.02 + s * .07, .22, .54], [.03 + s * .10, .30, .60], .014, "#d6c8a4"); } seg([0, .14, -.40], [-.02, .11, -.48], .05, "#eadfca"); }); },
  /* one piece of each good, lying lengthwise along z, its foot at 0. A piece is ten, wherever it is seen (goods.js) */
  p_logs(B) { B.at(0, .021, -.21, 0, () => { const n = 7; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = (t, z) => [Math.cos(t) * .021, Math.sin(t) * .021, z]; B.poly([p(a, 0), p(b, 0), p(b, .42), p(a, .42)].reverse(), { m: M.LOG, c: "#77583c", ao: 1, uv: [[0, 0], [.1, 0], [.1, 1], [0, 1]], n: [a, b, b, a].map((t) => [Math.cos(t), Math.sin(t), 0]).reverse() }); } for (const [z, d] of [[0, -1], [.42, 1]]) { const P = []; for (let i = 0; i < n; i++) { const a = d * i / n * 2 * PI; P.push([Math.cos(a) * .021, Math.sin(a) * .021, z]); } B.poly(P, { c: "#cfa671", ao: 1 }); } }); },
  p_beams(B) { sawn(B, .0302, .0306, .434, "#b59468", "#dcc194"); },
  p_planks(B) { for (let i = 0; i < 2; i++) B.box((i ? .003 : -.002), i * .009, i ? .008 : 0, .072, .0085, .40, { c: i ? "#dcbf90" : "#cba974", ao: 1 }); },
  p_stone(B) { B.box(0, 0, 0, .066, .046, .078, { m: M.RUBBLE, c: "#b9ae99", ao: 1, taper: .003 }); },
  /* ten of each, stacked as they are kept */
  s_logs(B) { let k = 0; for (const [n, y] of [[4, 0], [3, .037], [2, .074], [1, .111]]) for (let i = 0; i < n; i++, k++) B.at((i - (n - 1) / 2) * .043, y, (k % 3 - 1) * .008, 0, () => RIGS.p_logs(B)); },
  s_beams(B) { for (let k = 0; k < 10; k++) B.at((k % 5 - 2) * .031, Math.floor(k / 5) * .029, (k % 3 - 1) * .006, 0, () => RIGS.p_beams(B)); },
  s_planks(B) { for (let k = 0; k < 10; k++) B.at((k % 2 - .5) * .076, Math.floor(k / 2) * .019, (k % 3 - 1) * .006, 0, () => RIGS.p_planks(B)); },
  s_stone(B) { for (let k = 0; k < 8; k++) B.at((k % 2 - .5) * .088 + (k > 3 ? .004 : 0), Math.floor(k / 4) * .047, (Math.floor(k / 2) % 2 - .5) * .086, k * .07, () => B.box(0, 0, 0, .084, .046, .082, { m: M.RUBBLE, c: k % 3 ? "#b9ae99" : "#aca08b", ao: 1, taper: .003 })); },
  s_iron(B) { for (let k = 0; k < 10; k++) B.at((k % 5 - 2) * .027, Math.floor(k / 5) * .021, 0, k > 4 ? .06 : 0, () => B.box(0, 0, 0, .024, .02, .12, { m: M.METAL, c: "#6d6a68", ao: 1, taper: .004 })); },
  p_iron(B) { B.box(0, 0, 0, .034, .02, .07, { m: M.METAL, c: "#6d6a68", ao: 1, taper: .006 }); },
  p_food(B) { B.blob(0, .032, 0, .036, { c: "#cdb88e", sq: .85, seed: 3, tiny: 1 }); },
  p_coffer(B) { const W = { m: M.PLANK, c: "#5f3f28", ao: 1 }, I = { m: M.METAL, c: "#b98f3a", ao: 1 }; B.box(0, 0, 0, .074, .036, .118, W); B.box(0, .036, 0, .078, .013, .122, { ...W, c: "#74502f", taper: .010 }); for (const z of [-.036, .036]) { B.box(0, -.001, z, .077, .0385, .010, I); B.box(0, .0365, z, .080, .0145, .010, { ...I, taper: .010 }); } B.box(.039, .024, 0, .006, .018, .018, I); },
  p_gold(B) { B.box(0, 0, 0, .05, .034, .036, { m: M.PLANK, c: "#7a5636", ao: 1 }); B.box(0, .034, 0, .052, .010, .038, { m: M.METAL, c: "#c79a3c", ao: 1 }); },
  /* a round-bellied trader of fifteen metres with one square sail. Bow to +z, y = 0 at the waterline */
  ship(B) {
    B.at(0, 0, 0, 0, () => {
      const n = 14, L = 7.4, m = 5, C = (v, a, b) => v < a ? a : v > b ? b : v, wide = (t) => 1.22 * (t < .5 ? .62 + .38 * Math.sin(PI * t) : Math.pow(Math.max(0, 1 - Math.pow((t - .5) / .5, 2.3)), .62)), top = (t) => .92 + 1.9 * Math.pow(Math.abs(t - .42), 2.3) + (t < .2 ? .1 : 0), keel = (t) => -.62 + Math.pow(C((t - .72) / .28, 0, 1), 2.2) * 1.25 + Math.pow(C((.12 - t) / .12, 0, 1), 2) * .3, pt = (t, s, q, k = 1) => [q * wide(t) * Math.pow(s, .42) * k, keel(t) + (top(t) - keel(t)) * s, (t - .5) * L + (t > .5 ? .45 * s * Math.pow((t - .5) * 2, 3) : 0)], U = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let i = 0; i < n; i++) for (const q of [1, -1]) { const a = i / n, c = (i + 1) / n; for (let j = 0; j < m; j++) { const f = [pt(a, j / m, q), pt(a, (j + 1) / m, q), pt(c, (j + 1) / m, q), pt(c, j / m, q)]; B.poly(q > 0 ? f.reverse() : f, { m: M.PLANK, c: j === m - 1 ? "#8f3f2e" : ["#5d4129", "#6b4b30", "#74533a", "#7d5b3e"][j], ao: [.8, .95, .95, .8] }); } const I = [pt(a, .62, q, .93), pt(a, 1, q, .93), pt(c, 1, q, .93), pt(c, .62, q, .93)]; B.poly(q > 0 ? I : I.reverse(), { m: M.PLANK, c: "#8a6a48", ao: .62 }); const e = pt(a, 1, q, .97), g = pt(c, 1, q, .97); B.bar([e[0], e[1] + .02, e[2]], [g[0], g[1] + .02, g[2]], .11, { m: M.PLANK, c: PALE }); }
      for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, A = pt(a, .66, 1, .95), D = pt(c, .66, 1, .95); B.poly([[-A[0], A[1], A[2]], [-D[0], D[1], D[2]], [D[0], D[1], D[2]], [A[0], A[1], A[2]]], { m: M.PLANK, c: "#9a7a54", ao: .72 }); } for (let j = 0; j < 5; j++) { const u = pt(0, j / m, 1), v = pt(0, (j + 1) / m, 1); B.poly([[-v[0], v[1], v[2]], [v[0], v[1], v[2]], [u[0], u[1], u[2]], [-u[0], u[1], u[2]]], { m: M.PLANK, c: OAK, ao: .9 }); }
      const W = (x, y, z, w, h, d, c) => B.box(x, y, z, w, h, d, { m: M.PLANK, c, ao: 1, bottom: 1 }); W(0, 1.62, -2.97, 1.84, .1, 1.5, "#9a7a54"); for (const x of [-.82, .82]) for (const z of [-3.6, -2.3]) W(x, .5, z, .1, 1.7, .1, OAK); for (const x of [-.86, .86]) for (let k = 0; k < 4; k++) W(x, 1.72, -3.58 + k * .4, .08, .36, .24, "#8a5b3a"); for (let k = 0; k < 5; k++) W(-.76 + k * .38, 1.72, -3.7, .24, .36, .08, "#8a5b3a"); W(0, -.7, -3.85, .12, 2, .34, "#5d4129");
      B.cyl(0, .2, .25, .13, 6.4, 8, { m: M.PLANK, c: "#9a7a54", r2: .07 }); B.cyl(0, 6.2, .25, .2, .36, 8, { m: M.PLANK, c: "#7d5b3e", r2: .27 }); B.bar([-2.35, 5.65, .4], [2.35, 5.65, .4], .12, { m: M.PLANK, c: "#9a7a54" }); B.mid(() => { for (const [x, y, z] of [[0, 1.75, 3.8], [0, 1.7, -3.6], [1.2, .95, -.7], [-1.2, .95, -.7], [1.2, .95, -.1], [-1.2, .95, -.1]]) B.bar([0, 6.3, .25], [x, y, z], .035, { c: "#4a3b2a" }); });
      const V = 7, S = 7, at = (u, v) => { const bel = .95 * Math.pow(Math.sin(PI * (.10 + .72 * v)), 1.1) * (.35 + .65 * Math.sin(PI * u)); return [(u - .5) * (4.5 - .5 * v), 5.6 - 3.7 * v + .22 * Math.sin(PI * u) * v, .46 + bel]; }; for (let st = 0; st < S; st++) for (let j = 0; j < V; j++) { const a = at(st / S, (j + 1) / V), b = at((st + 1) / S, (j + 1) / V), c = at((st + 1) / S, j / V), d = at(st / S, j / V), o = { m: M.CLOTH, c: st % 2 ? "#96372b" : "#ddd0b2", uv: [[2, 2], [3, 2], [3, 3], [2, 3]] }; B.poly([a, b, c, d], { ...o, ao: 1 }); B.poly([d, c, b, a].map((v) => [v[0] * .985, v[1], v[2] - .09]), { ...o, c: tone(o.c, .8), ao: .9 }); }
      B.at(0, 6.5, .25, PI, () => B.flag(0, 0, 0, 1, "#96372b", { w: 1, t: .34 })); for (const [x, z, c] of [[.35, 1.5, "#a77f52"], [-.4, 1.3, "#8a6442"], [.5, -1.2, "#c9b48a"]]) W(x, .72, z, .42, .38, .42, c); for (const z of [2.1, -1]) B.cyl(-.2, .72, z, .2, .42, 8, { m: M.PLANK, c: "#8a6442" });
    }, .257);
  },
  /* a river man's boat, with a net over the side */
  skiff(B) { const n = 8, L = .62, hw = (t) => .006 + .1 * Math.pow(Math.max(0, Math.sin(PI * (.02 + t * .96))), .62), yt = (t) => .05 + .05 * Math.pow(Math.abs(t - .45) * 2, 2.4), z = (t) => (t - .5) * L, K = { m: M.PLANK, c: "#6f5036" }; for (let i = 0; i < n; i++) for (const q of [1, -1]) { const a = i / n, c = (i + 1) / n, f = [[q * hw(a) * .55, -.05, z(a)], [q * hw(a), yt(a), z(a)], [q * hw(c), yt(c), z(c)], [q * hw(c) * .55, -.05, z(c)]]; B.poly(q > 0 ? f.slice().reverse() : f, { ...K, ao: [.8, 1, 1, .8] }); B.poly(q > 0 ? f : f.slice().reverse(), { ...K, c: "#8a6a48", ao: .7 }); B.bar(f[1], f[2], .014, { m: M.PLANK, c: PALE }); } for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n; B.poly([[-hw(a) * .8, .022, z(a)], [-hw(c) * .8, .022, z(c)], [hw(c) * .8, .022, z(c)], [hw(a) * .8, .022, z(a)]], { ...K, c: "#7d5f42", ao: .7 }); } B.box(0, .03, .1, .17, .012, .05, { ...K, c: PALE, ao: 1 }); B.box(0, .03, -.13, .16, .012, .05, { ...K, c: PALE, ao: 1 }); B.box(0, .0, .19, .09, .05, .07, { m: M.PLANK, c: "#a77f52", ao: 1 }); B.bar([.1, .06, .02], [.24, -.03, .16], .01, { c: PALE }); B.bar([-.1, .06, .02], [-.24, -.03, .16], .01, { c: PALE }); }
};
export const rig = (name, lod = 0) => { const B = new Mesh(lod); RIGS[name](B); return B; };

export class Traffic {
  constructor(S, L, W, shut) { this.S = S; this.L = L; this.shut = shut; this.roads = W.index.highways.map((p) => { const e = p[p.length - 1], near = W.index.plots.reduce((a, q) => (Math.hypot(q.center[0] - e[0], q.center[1] - e[1]) < Math.hypot(a.center[0] - e[0], a.center[1] - e[1]) ? q : a)); return { l: line(p), s0: 0, owner: near.owner }; }); this.now = () => Date.now(); this.kingdoms = W.index.kingdoms; this.water = this.kingdoms ? [] : FLEET.map(([k, what, n, v]) => ({ l: line(WATER[k]), what, n, v })); this.stale = true; this.t0 = 0; }
  /* something was built or taken down on his land: see again how far in the wagons can come */
  changed() { this.stale = true; }
  deck(x, y) { const h = this.L.heightAt(x, y); if (h > .3) return h; for (const s of this.S.spans || []) if (Math.abs(s[0] - x) < 4 && Math.abs(s[2] - y) < 4) return .34; return Math.max(h, -.4); }
  /* the road to a town, how long it is, and where its carts are put down at his end; and where a caravan is now */
  road(owner) { const r = this.roads.find((q) => q.owner === owner); if (r && this.stale) this.open(); return r; }
  open() { this.stale = false; for (const r of this.roads) r.s0 = opening(r.l, this.shut); }
  quay(owner) { const r = this.road(owner); if (!r) return null; for (const side of [1, -1]) for (const d of [.95, 1.5]) { const p = along(r.l, r.s0 + 1.2), x = p[0] - p[3] * d * side, y = p[1] + p[2] * d * side; if (!this.shut(Math.floor(x), Math.floor(y))) return [x, y]; } const p = along(r.l, r.s0 + 1.5); return [p[0], p[1]]; }
  where(key) { const c = onRoad(this).find((q) => (q.key || q.owner) === key); if (!c || c.st === "wait") return null; const r = this.road(c.owner), p = placeOf(r, c, Math.min(1, c.carts.length - 1)) || placeOf(r, c, 0); return p && [p.x, p.y, c]; }
  /* the caravan under a finger */
  under(p) { if (!this.J || this.S.cam.z < 8) return null; let best = null, bd = 26; for (const c of onRoad(this)) { if (c.st === "wait") continue; const r = this.road(c.owner); for (let i = -1; i < c.carts.length; i++) { const q = placeOf(r, c, i); if (!q) continue; const s = this.S.project(q.x, this.deck(q.x, q.y) + .15, q.y), d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < Math.max(bd, best ? 0 : this.S.cam.z * .35)) { bd = d; best = c; } } } return best; }
  /* T: the army's drawing (army.js), which owns the horses and the people */
  draw(T, K, big) {
    const S = this.S, c = S.cam, z = c.z, t = Date.now() / 1000 % 864000, seen = (p, r) => p[0] > -r && p[1] > -r && p[0] < S.w + r && p[1] < S.h + r; this.on = 0; /* carts on wheels in view, for the ear (hearing.js) */ this.rolling = 0;
    this.merchants?.(T,K,big);
    if (z > 1.7) for (const f of this.water) for (let i = 0; i < f.n; i++) { const sd = h1(i * 3.1 + f.v * 97 + f.l.L), D = f.l.L, [s, way] = trip(t * f.v + i / f.n * 2 * (D + 40) + sd * 60, 6, D - 6, 34), p = along(f.l, s); const q = S.project(p[0], -1.2, p[1]); if (!seen(q, z * 2 + 20)) continue; const w = way || (s > D / 2 ? 1 : -1), side = f.what === "ship" ? 2.4 : 1.2, x = p[0] - p[3] * side * w, y = p[1] + p[2] * side * w, bob = Math.sin(t * .9 + sd * 40) * .012, a = Math.atan2(p[2] * w, p[3] * w) + Math.sin(t * .31 + sd * 9) * .03; T.push(T.kit(f.what), [x, (f.what === "ship" ? -1.2 : -1.18) + bob, y, a], [0, sd, 0, f.what === "ship" ? Math.max(1, 3.2 / z) : 1.1]); this.on++; if (way && z > 6) { /* the wake: foam at the bow, opening out behind */ const dx = p[2] * w, dy = p[3] * w, big = f.what === "ship", L = big ? 1.9 : .6, n = big ? 16 : 9; for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const u = k / (n - 1), b = L * (.42 - 1.75 * u), o = (big ? .10 : .035) + L * .20 * u, wob = Math.sin(t * 2.2 - k * 1.3 + e) * .02 * L; T.push(T.under, [x + dx * b + dy * e * (o + wob), -1.185, y + dy * b - dx * e * (o + wob), L * (.085 + .13 * u)], [0, .62 * (1 - u) + .05, 0, 0]); } } if (f.what === "skiff" && z > 7) T.push(T.crew(sd < .5 ? "farmer" : "man"), [x, -1.16 + bob, y, a], [way ? 5 : 0, t * 3 + sd * 9, sd, K * big], [.13 + .1 * sd, .10, .07, 0]); }
    if (z < 5) return; if (this.stale) this.open(); if(this.J)caravans(this, T, K, big, t); gifts(this, T, K, big, t);
    if (this.kingdoms) return; // No decorative traffic in the new world.
    this.roads.forEach((r, j) => { const D = r.l.L - r.s0; if (D < 30) return; const n = Math.max(2, Math.round(2 * D / GAP)); for (let i = 0; i < n; i++) { const sd = h1(i * 7.3 + j * 31), [s, way] = trip(t * WAGON + i / n * 2 * (D + 8) + sd * 34, Math.max(r.s0 + 1.2, 9), r.l.L - 1, 8), p = along(r.l, s); const g = S.project(p[0], this.S.gy, p[1]); if (!seen(g, z * 2 + 260)) continue; const w = way || (s > r.l.L / 2 ? -1 : 1), x = p[0] - p[3] * .62 * w, y = p[1] + p[2] * .62 * w, h = this.deck(x, y); if (!seen(S.project(x, h, y), z * 1.5 + 20)) continue; const dx = p[2] * w, dy = p[3] * w, a = Math.atan2(dx, dy), k = big, f = .46 * k; this.on++; this.rolling++;
      T.push(T.kit("wagon"), [x, h, y, a + Math.sin(t * 3 + sd * 50) * (way ? .008 : 0)], [0, sd, 0, k]); T.push(T.under, [x, h, y, .30 * k], [.42, 0, 0, 0]); const ph = t * 3.2 + sd * 20; for (const q of [-1, 1]) { const X = x + dx * f + dy * q * .085 * k, Y = y + dy * f - dx * q * .085 * k; T.push(T.crew("horse"), [X, h, Y, a], [way ? 13 : 12, ph + q, sd + q * .3, K * k * .96], [.2, .1, .05, 0]); T.push(T.under, [X, h, Y, .15 * k], [.4, 0, 0, 0]); } T.push(T.crew(sd < .3 ? "bearded" : sd < .6 ? "farmer" : "man"), [x + dx * .165 * k, h + (.164 - .30 * K) * k, y + dy * .165 * k, a], [12, t + sd * 9, sd, K * k], [.10 + .22 * h1(i + j), .09 + .08 * sd, .07 + .1 * h1(i * 5 + j), 0]); } });
  }
}

/* What is handled at the lumber camp and the sawmill: logs that grow shorter, boards, poles and saws. Read by wardrobe.js (through fellers.js and trades.js), drawn by sawcrew.js, campcrew.js and woodsmen.js.
   A part whose name begins with millSpin turns about its own z and is drawn out to any length along its y (glsl.js, OBJ_VERT): so one model is every log there is, whichever way it lies. */
import { MAT as M } from "./build.js";
const PI = Math.PI, TAU = PI * 2;
/* what is there but has not been carried to its pile yet: { logs } at a camp, { beams, planks } at a mill, by yard. The pile shows the rest (yardstock.js), so all that is drawn is all there is */
export const ASIDE = new WeakMap();
/* a round thing from y 0 to its own length: r at its foot, r1 at its head */
const round = (B, r, r1, n, c, d, end, o = {}) => {
  const at = (i, q) => { const a = i / n * TAU + .2; return [Math.cos(a) * q, 0, Math.sin(a) * q]; }, N = (i) => { const a = i / n * TAU + .2; return [Math.cos(a), 0, Math.sin(a)]; };
  for (let i = 0; i < n; i++) B.poly([at(i + 1, r), at(i, r), at(i, r1), at(i + 1, r1)], { m: o.m || M.PLANK, c: i % 3 === 1 ? d : c, ao: 1, st: [0, 0, 1, 1], uv: [[(i + 1) * .07, 0], [i * .07, 0], [i * .07, 0], [(i + 1) * .07, 0]], n: [N(i + 1), N(i), N(i), N(i + 1)] });
  const P = Array.from({ length: n }, (_, i) => at(i, r)), Q = Array.from({ length: n }, (_, i) => at(n - i, r1)); B.poly(P, { m: M.BARE, c: end, ao: 1, st: P.map(() => 0) }); B.poly(Q, { m: M.BARE, c: end, ao: 1, st: Q.map(() => 1) });
};
/* boards standing side by side as they come from the saw, with the light between them */
const boards = (B) => { const w = .0245, g = .0305; for (let i = 0; i < 4; i++) { const z = (i - 1.5) * g, h = i === 0 || i === 3 ? .034 : .049, c = ["#e0bb80", "#efd29b", "#e6c48b", "#d9b377"][i], a = [-h, 0, z - w / 2], b = [h, 0, z - w / 2], e = [h, 0, z + w / 2], f = [-h, 0, z + w / 2]; for (const [p, q] of [[a, f], [f, e], [e, b], [b, a]]) B.poly([p, q, q, p], { m: M.BARE, c, ao: 1, st: [0, 0, 1, 1] }); B.poly([b, e, f, a], { m: M.BARE, c: "#f3dcae", ao: 1, st: [0, 0, 0, 0] }); B.poly([a, f, e, b], { m: M.BARE, c: "#f3dcae", ao: 1, st: [1, 1, 1, 1] }); } };
export const WOOD_PARTS = {
  /* .056 thick, as the trestles, the bench and the skids are made for */
  millSpinLog(B) { round(B, .056, .053, B.lod ? 7 : 10, "#7a5a3f", "#604630", "#e3bd82"); },
  millSpinBoards: boards,
  /* a peavey: an ash pole, with its iron and its hook at the low end */
  millSpinPole(B) { round(B, .0085, .0070, 5, "#b98a55", "#a87a48", "#d9b377"); B.box(0, -.004, 0, .019, .050, .019, { m: M.METAL, c: "#4a4a50" }); B.bar([.006, .046, 0], [.034, .004, 0], .008, { m: M.METAL, c: "#4a4a50" }); },
  /* birch twigs on a stick */
  millSpinBroom(B) { round(B, .0068, .0062, 5, "#b98a55", "#a87a48", "#d9b377"); B.box(0, -.004, 0, .058, .056, .026, { m: M.HAY, c: "#8d6a3c", taper: .008 }); B.box(0, .050, 0, .034, .012, .020, { m: M.CLOTH, c: "#c9b48a" }); },
  /* one board and one beam, as they lie in the yard (yardkit.js) */
  s_board(B) { B.box(0, 0, 0, .0302, .0126, .44, { m: M.BARE, c: "#e2bd84", ao: 1 }); }, s_balk(B) { B.box(0, 0, 0, .0198, .0192, .44, { m: M.BARE, c: "#cda163", ao: 1 }); },
  /* the felling saw: its blade lies flat, a handle stands up at each end */
  fellSaw(B) { const S = { m: M.METAL, c: "#c4c9c6", ao: 1, bottom: 1 }; B.box(0, -.002, 0, .034, .005, .37, S); for (const d of [-1, 1]) B.bar([0, -.020, d * .183], [0, .052, d * .183], .013, { m: M.PLANK, c: "#8a5a34" }); B.fine(() => { for (let i = -11; i < 11; i++) { const z = i * .015, P = [[.016, 0, z], [.026, 0, z + .0075], [.016, 0, z + .015]]; B.poly(P, S); B.poly(P.slice().reverse(), S); } }); },
  /* where a tree has been cut: the stump with its light top */
  stumpcut(B) { B.lathe(0, 0, [[.086, -.03], [.066, .012], [.062, .060]], 9, { m: M.PLANK, c: "#5d4633", ao: [.6, .8, 1] }); B.disc(0, .0605, 0, .061, 9, { m: M.BARE, c: "#e6c188" }); B.disc(0, .0612, 0, .024, 7, { m: M.BARE, c: "#c9985c" }); },
  /* the mouth an axe has cut: light wood, wide in front, on the side to which it is to fall (+x) */
  notch(B) { const c = "#f0cf96"; for (const s of [-1, 1]) { const P = [[.012, 0, -.052], [.012, 0, .052], [.074, s * .036, .040], [.074, s * .036, -.040]]; B.poly(P, { m: M.BARE, c, ao: 1 }); B.poly(P.slice().reverse(), { m: M.BARE, c, ao: 1 }); } B.box(.052, -.034, 0, .020, .068, .092, { m: M.BARE, c: "#dcb274", ao: 1 }); },
  /* branches thrown on a heap */
  brush(B) { for (let i = 0; i < (B.lod ? 7 : 13); i++) { const a = i * 2.4, r = .10 + .02 * (i % 4), y = .015 + .013 * (i % 5); B.bar([Math.cos(a) * r, y, Math.sin(a) * r], [-Math.cos(a + .5) * r * .9, y + .045, -Math.sin(a + .5) * r * .9], .011, { m: M.LOG, c: i % 2 ? "#6b5138" : "#7d6044" }); } for (let i = 0; i < 6; i++) { const a = i * 1.9 + .6, r = .06 + .055 * (i % 3) / 2; B.blob(Math.cos(a) * r, .050 + .012 * (i % 3), Math.sin(a) * r, .046, { m: M.LEAF, c: ["#5f7f3c", "#6f8f45", "#4f7036"][i % 3], sq: .62, seed: i + 2, tiny: 1 }); } },
  /* an iron maul for the wedge, and a wooden one for the dogs, are the hammer they have */
};

/* ---------- drawing with them ---------- */
/* anything of the millSpin kind from one point to another, all in the world's own measure */
export function stretch(T, name, x0, y0, z0, x1, y1, z1, k = 1, sd = .42) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, g = Math.hypot(dx, dz), d = Math.hypot(g, dy); if (d < .002) return;
  T.push(T.kit(name), [x0, y0, z0, Math.atan2(-dz, dx)], [d, sd, -Math.atan2(g, dy), k]);
}

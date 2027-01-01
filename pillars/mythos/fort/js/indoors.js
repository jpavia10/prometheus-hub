/* The rooms at eye level (homework FD-25: "Let him walk up to a door, see it open, and go in: the same rooms at eye level").
   inside.js draws a floor as it is seen from above, with the walls cut off at the height of a man's shoulder and no ceiling.
   Whoever stands in it needs the rest: walls up to the ceiling, the wall over a doorway, beams, and windows to look out of.

   Nothing about a building is written down here a second time. inside.js is asked to draw the floor, and this file listens:
   the slabs say where the rooms are, the low walls say where there is a wall and where a door. The furniture goes through as it
   is. The model of the building is asked in the same way for its doors and windows, so the holes in the walls are exactly where
   he sees them from the street. A change to a house or to its furniture is a change here too, with nothing to copy.

   stroll.js asks it while Lord Joseph walks (Visit). Within shows and lights the rooms, Folk puts the people of the town in them. */
import { MAT as M, Mesh, tone } from "./build.js";
import { HEAD, insideOf } from "./inside.js"; import { wants, SWING, EYE_ROOM } from "./feet.js"; import { floorFrom, netFrom, boxesFrom, planOf, roomIn, floorOfRoom, flightsOf, sideHoles, onIt, laneAt, ZONE, SLIM, NIGH } from "./walkplan.js"; import { laneOf, wayUp } from "./houseplan.js"; import { inStair, stairUp, railRound } from "./stairs.js";
import { bellows, trough } from "./smith.js"; import { cup } from "./goldsmith.js"; import { chair } from "./joiner.js"; import { basket } from "./kiln.js";
import { cask } from "./cooper.js"; import { bag } from "./mills.js"; import { bucket, ladder, watercart } from "./firehouse.js"; import { HAWKRIG } from "./falconry.js"; import { coil } from "./ropery.js"; import { bundle, jar, flask } from "./apothecary.js"; import { ham } from "./smokehouse.js";

const PI = Math.PI, HP = PI / 2, hyp = Math.hypot;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const DARK = "#553c28", OLD = "#6a4c33"; const LIME = { m: M.PLASTER, c: "#efe6d0" };

/* how high a doorway between two rooms is; how near to the floor a sill comes; how far the wall stands back from the outer face,
   so that the two never lie in one plane; how wide a new doorway is */
export const LINTEL = .262, SILL = .05, BACK = .008, WAY = .17;

/* sides as everywhere in the game: 0 +z, 1 +x, 2 -z, 3 -x */
export const sideOf = (nx, nz) => (Math.abs(nz) >= Math.abs(nx) ? (nz > 0 ? 0 : 2) : nx > 0 ? 1 : 3);
export const OUT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const lenOf = (r, s) => (s & 1 ? r.z1 - r.z0 : r.x1 - r.x0);
/* where x, z is along wall s of a room, counted from the middle of it, and how far outside its outer face */
export const along = (r, s, x, z) => {
  const X = (r.x0 + r.x1) / 2, Z = (r.z0 + r.z1) / 2;
  return s === 0 ? [X - x, z - r.z1] : s === 1 ? [z - Z, x - r.x1] : s === 2 ? [x - X, r.z0 - z] : [Z - z, r.x0 - x];
};
/* the other way round: the spot u along wall s, o into the room from its outer face, and the way a thing with its back to that wall looks */
export const spot = (r, s, u, o) => {
  const X = (r.x0 + r.x1) / 2, Z = (r.z0 + r.z1) / 2;
  return s === 0 ? [X - u, r.z1 - o, PI] : s === 1 ? [r.x1 - o, Z + u, -HP] : s === 2 ? [X + u, r.z0 + o, 0] : [r.x0 + o, Z - u, HP];
};

/* ---------- listening ---------- */
/* what a building's model says of itself: the doors and windows it draws, looking out along nx, nz. A window is a pane of glass
   that can be lit (o.win), whoever draws it: build.js, homes.js or a building's own file. A pane that lies or leans is a skylight */
export function survey(key, model) {
  const B = new Mesh(0), doors = [], windows = [], bits = []; B.rooms = [];
  const door = B.door, poly = B.poly; let own_ = 0;
  B.door = function (w, h, o) {
    const a = this.pt([0, 0, 0]), n = this.dir([0, 0, 1]), k = this.T.k;
    doors.push({ x: a[0], y: a[1], z: a[2], nx: n[0], nz: n[2], w: w * k, h: h * k }); own_++; try { return door.call(this, w, h, o); } finally { own_--; }
  };
  B.poly = function (pts, o) {
    if (o.win && o.m === M.GLASS) {
      const q = pts.map((v) => this.pt(v)), y = q.map((v) => v[1]), y0 = Math.min(...y), y1 = Math.max(...y);
      const [a, b, c] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, flat = hyp(nx, nz);
      if (flat > Math.abs(ny) * 4) {
        const X = nx / flat, Z = nz / flat, u = q.map((v) => v[0] * Z - v[2] * X), u0 = Math.min(...u), u1 = Math.max(...u), m = (u0 + u1) / 2, d = a[0] * X + a[2] * Z;
        windows.push({ x: m * Z + d * X, y: y0, z: -m * X + d * Z, nx: X, nz: Z, w: u1 - u0, h: y1 - y0 });
      }
    }
    /* a pointed leaf of oak, as a church has it, is a door too */
    if (!own_ && o.m === M.PLANK && pts.length > 6 && !o.n) { const q = pts.map((v) => this.pt(v)), y = q.map((v) => v[1]), n = this.dir([0, 0, 1]), u = q.map((v) => v[0] * n[2] - v[2] * n[0]), w = Math.max(...u) - Math.min(...u), y0 = Math.min(...y), h = Math.max(...y) - y0, m = (Math.max(...u) + Math.min(...u)) / 2, d = q[0][0] * n[0] + q[0][2] * n[2]; if (Math.abs(n[1]) < .1 && w > .12 && w < .40 && h > .22 && h < .7 && y0 < .34) doors.push({ x: m * n[2] + d * n[0], y: y0, z: -m * n[0] + d * n[2], nx: n[0], nz: n[2], w, h }); }
    /* colored glass is not a pane that is lit: every piece of it glows in its own color */
    if (o.m === M.GLOW && !o.n) {
      const q = pts.map((v) => this.pt(v)), [a, b, c] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hyp(nx, ny, nz) || 1, X = Math.round(nx / l), Z = Math.round(nz / l);
      if (Math.abs(nx / l) > .97 || Math.abs(nz / l) > .97) { const u = q.map((v) => v[0] * Z - v[2] * X), y = q.map((v) => v[1]); bits.push({ X, Z, d: a[0] * X + a[2] * Z, u0: Math.min(...u), u1: Math.max(...u), y0: Math.min(...y), y1: Math.max(...y), q, c: o.c }); }
    }
    return poly.call(this, pts, o);
  };
  try { model(B, key); } catch (_) { /* what it has said so far still holds */ }
  /* the pieces that lie side by side in one plane are one window */
  const own = bits.map((_, i) => i), root = (i) => (own[i] === i ? i : (own[i] = root(own[i]))), G = .014;
  for (let i = 0; i < bits.length; i++) for (let j = i + 1; j < bits.length; j++) { const a = bits[i], b = bits[j]; if (a.X === b.X && a.Z === b.Z && Math.abs(a.d - b.d) < .014 && a.u0 < b.u1 + G && b.u0 < a.u1 + G && a.y0 < b.y1 + G && b.y0 < a.y1 + G) own[root(i)] = root(j); }
  const sets = new Map(); bits.forEach((b, i) => { const k = root(i); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(b); });
  for (const L of sets.values()) { const u0 = Math.min(...L.map((b) => b.u0)), u1 = Math.max(...L.map((b) => b.u1)), y0 = Math.min(...L.map((b) => b.y0)), y1 = Math.max(...L.map((b) => b.y1)), { X, Z, d } = L[0], m = (u0 + u1) / 2; if (L.length < 3 || u1 - u0 < .045 || u1 - u0 > .7 || y1 - y0 < .08) continue; windows.push({ x: m * Z + d * X, y: y0, z: -m * X + d * Z, nx: X, nz: Z, w: u1 - u0, h: y1 - y0, stained: L }); }
  /* the drawing itself is kept for the shell and the yard: a large house takes a while to draw */ return { doors, windows, mesh: B };
}

/* ---------- made to be seen from close by ---------- */
/* inside.js draws its things small, to be looked at from over the roof. Whoever stands beside them sees more, so the same calls are answered
   here with more: a wall of a hearth is laid stone by stone, a jug is turned on a wheel, and on a plate there is something to eat */
const h1 = (n) => { const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
/* kinds of plain color with a skin of its own (see inShader): hewn stone, glazed clay, bread */ const HEWN = 1, CLAY = 2, CRUST = 3;
/* a box of masonry: every stone by itself, with a hollow joint round it, the courses of unequal height, black with soot round a mouth of fire. soot: how high the blackest place is; 0: none */
export function stones(B, x, y, z, w, h, d, c, soot = 0, core = true) {
  const skin = .0035; if (core) { B.plain++; B.box(x, y, z, w - skin * 2, h, d - skin * 2, { m: 0, win: HEWN, c: tone(c, .42), ao: .8 }); B.plain--; }
  const seed = x * 31 + z * 17 + w * 7; let v = y, row = 0;
  while (v < y + h - .004) {
    let t = .020 + .013 * h1(seed + row * 3.1); if (y + h - v - t < .014) t = y + h - v; const shift = h1(seed + row * 5.7);
    for (let s = 0; s < 4; s++) {
      const L = s & 1 ? d : w, D = (s & 1 ? w : d) / 2; if (L < .02) continue; let u = -L / 2, k = 0;
      while (u < L / 2 - .003) {
        let q = k ? .026 + .030 * h1(seed + row * 7.3 + k * 1.9 + s * 11) : .016 + .030 * shift; if (L / 2 - u - q < .016) q = L / 2 - u; const g = .0016, b = Math.min(.0042, t * .2), u0 = u + (k ? g : 0), u1 = u + q - (u + q < L / 2 - .001 ? g : 0), a0 = v + g, a1 = v + t - g, id = seed + row * 19 + k * 3 + s * 41, out = skin * (.35 + .65 * h1(id + .5));
        const at = (p, a, o) => (s === 0 ? [x + p, a, z + D - skin + o] : s === 1 ? [x + D - skin + o, a, z - p] : s === 2 ? [x - p, a, z - D + skin - o] : [x - D + skin - o, a, z + p]), m = (a0 + a1) / 2, P = at((u0 + u1) / 2, m, 0);
        /* the smoke has gone over it: most just over the flames, on what looks at them */ let k0 = .80 + .36 * h1(id); if (soot) { const e = hyp(P[0] * .9, (P[1] - soot) * (P[1] > soot ? .55 : 1.2), Math.max(0, P[2] - .03) * 1.6); k0 *= 1 - .86 * clamp((s === 2 || Math.abs(P[0]) < .001 ? .150 : .128) / (e + .02) - .72, 0, 1); }
        const warm = h1(id + 7) - .5, C = tone(c, k0).map((n, i) => clamp(Math.round(n * (1 + warm * [.10, .02, -.12][i])), 0, 255)), o = { m: 0, win: HEWN, c: C, ao: .95 }, E = { ...o, c: tone(C, .80), ao: .85 }, A = [at(u0, a0, 0), at(u1, a0, 0), at(u1, a1, 0), at(u0, a1, 0)], j = (n) => b * (.6 + .8 * h1(id + n)), F = [at(u0 + j(1), a0 + j(2), out), at(u1 - j(3), a0 + j(4), out), at(u1 - j(5), a1 - j(6), out), at(u0 + j(7), a1 - j(8), out)];
        B.poly(F, o); for (let i = 0; i < 4; i++) B.poly([A[i], A[(i + 1) % 4], F[(i + 1) % 4], F[i]], i === 2 ? o : E); u += q; k++;
      }
    }
    v += t; row++;
  }
  return B;
}
/* the same outline with its bends rounded where a potter's hand would round them, and its edges left sharp */
export function turned(prof) {
  const n = prof.length, D = prof.slice(1).map((q, i) => { const x = q[0] - prof[i][0], y = q[1] - prof[i][1], l = hyp(x, y) || 1; return [x / l, y / l, l]; }), out = [prof[0]];
  const bend = (i) => i > 0 && i < n - 1 && D[i - 1][0] * D[i][0] + D[i - 1][1] * D[i][1] > .45, tan = (i, side) => { if (!bend(i)) return D[side]; const x = D[i - 1][0] + D[i][0], y = D[i - 1][1] + D[i][1], l = hyp(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < n - 1; i++) { const a = prof[i], b = prof[i + 1], L = D[i][2], t0 = tan(i, i), t1 = tan(i + 1, i), k = bend(i) || bend(i + 1) ? 3 : 1; for (let j = 1; j <= k; j++) { const t = j / k, u = t * t, v = u * t, f = [2 * v - 3 * u + 1, v - 2 * u + t, -2 * v + 3 * u, v - u]; out.push(j === k ? b : [Math.max(0, f[0] * a[0] + f[1] * L * t0[0] + f[2] * b[0] + f[3] * L * t1[0]), f[0] * a[1] + f[1] * L * t0[1] + f[2] * b[1] + f[3] * L * t1[1]]); } }
  return out;
}
/* what is on the plate: a loaf with its cuts, cheese, two apples, a leg of fowl, or stew. r: how much room there is */
function food(B, x, y, z, r, id) {
  const a = id * 40, co = Math.cos(a), si = Math.sin(a), at = (u, v) => [x + u * co - v * si, z + u * si + v * co], ball = (u, v, h, R, o) => { const [X, Z] = at(u, v); B.blob(X, y + h, Z, R, { m: 0, win: CRUST, bump: .05, seed: id * 9 + u, ...o }); }, k = Math.floor(id * 5);
  if (k === 0) { ball(0, 0, r * .10, r * .86, { sq: .78, half: 1, c: "#b0742f" }); for (const u of [-.3, 0, .3]) { const [p, q] = [at(u * r, -r * .42), at(u * r, r * .42)]; B.bar([p[0], y + r * .74 - Math.abs(u) * r * .18, p[1]], [q[0], y + r * .74 - Math.abs(u) * r * .18, q[1]], .0018, { m: 0, win: CRUST, c: "#e6c384" }); } }
  else if (k === 1) { const P = [at(-r * .8, -r * .45), at(r * .8, 0), at(-r * .8, r * .45)], h = r * .62; B.poly([2, 1, 0].map((i) => [P[i][0], y + h, P[i][1]]), { m: 0, win: CRUST, c: "#e8c25a", ao: 1 }); for (let i = 0; i < 3; i++) { const [p, q] = [P[i], P[(i + 1) % 3]]; B.poly([[q[0], y, q[1]], [p[0], y, p[1]], [p[0], y + h, p[1]], [q[0], y + h, q[1]]], { m: 0, win: CRUST, c: i === 2 ? "#c98f3a" : "#efd078", ao: [.7, .7, 1, 1] }); } ball(-r * .1, r * .72, r * .22, r * .26, { c: "#b0742f" }); }
  else if (k === 2) { ball(-r * .34, 0, r * .42, r * .44, { c: "#a8332a", sq: .92 }); ball(r * .42, r * .18, r * .38, r * .40, { c: "#b9a03a", sq: .92 }); for (const [u, v] of [[-.34, 0], [.42, .18]]) { const [X, Z] = at(u * r, v * r); B.bar([X, y + r * .76, Z], [X + .001, y + r * 1.02, Z], .0013, { m: 0, c: "#4a3423" }); } }
  else if (k === 3) { ball(-r * .22, 0, r * .36, r * .56, { c: "#9a5a26", sq: .72 }); ball(r * .24, 0, r * .30, r * .30, { c: "#a86a30", sq: .8 }); const [p, q] = [at(r * .2, 0), at(r * .98, 0)]; B.bar([p[0], y + r * .30, p[1]], [q[0], y + r * .36, q[1]], .0032, { m: 0, c: "#e9dfc6" }); ball(-r * .1, r * .66, r * .10, r * .22, { c: "#7a9a48" }); }
  else { B.disc(x, y + r * .10, z, r * .98, 16, { m: 0, win: CRUST, c: "#8a5426" }); for (const [u, v, c] of [[-.4, .2, "#c9772e"], [.3, .4, "#d9b878"], [.1, -.4, "#c9772e"], [.5, -.2, "#7a4322"]]) ball(u * r, v * r, r * .10, r * .20, { c, sq: .6 }); }
}
/* a fire that burns: logs across one another with the glow between them, and flames that end in points */
function blaze(B, x, y, z, seed) {
  B.plain++; for (let i = 0; i < 9; i++) { const a = h1(seed + i) * PI * 2, q = .010 + .032 * h1(seed + i * 2.3); B.blob(x + Math.cos(a) * q, y + .002, z + Math.sin(a) * q * .7, .006 + .005 * h1(seed + i * 5), { m: M.GLOW, c: ["#c8401a", "#e8641e", "#8a2a14"][i % 3], sq: .6, half: 1, seed: i, tiny: 1 }); }
  for (const [u, v, r, h, c, lean] of [[-0.034, 0.002, 0.006, 0.03, "#ff7a10", -0.004], [-0.022, -0.004, 0.0075, 0.052, "#ff8412", -0.005], [-0.01, 0.004, 0.008, 0.066, "#ff8c16", -0.002], [0.003, -0.006, 0.009, 0.086, "#ff9018", 0.002], [0.014, 0.003, 0.008, 0.07, "#ff8612", 0.003], [0.025, -0.003, 0.007, 0.046, "#ff7e10", 0.005], [0.036, 0.002, 0.0055, 0.028, "#ff760e", 0.004], [-0.016, 0.008, 0.0045, 0.036, "#ffc23c", -0.002], [-0.002, 0.007, 0.0052, 0.048, "#ffd052", 0.001], [0.01, 0.009, 0.0045, 0.038, "#ffc642", 0.002], [0.021, 0.006, 0.0036, 0.024, "#ffba34", 0.002]]) {
    const n = 8, K = [[.55, 0], [1, .18], [.80, .42], [.40, .72], [0, 1]]; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const P = (k, i) => { const [q, t] = K[k], a = PI * 2 * i / n + t * 1.2; return [x + u + lean * t * t * 3 + Math.sin(a) * q * r, y + .006 + t * h, z + v + Math.cos(a) * q * r]; }, L = [P(k, i), P(k, i + 1), P(k + 1, i + 1), P(k + 1, i)]; if (k === 3) L.pop(); B.poly(L, { m: M.GLOW, c, ao: 1 }); }
  }
  B.plain--;
}

/* A mesh that keeps the furniture and only writes down the slabs and the low walls. inside.js draws both straight on the floor and
   everything else set down somewhere (Mesh.at), and nothing else there is as high as HEAD or as thin as a slab */
export class Listener extends Mesh {
  constructor(y) { super(0); this.y = y; this.deep = 0; this.rooms = undefined; this.plan = []; this.pieces = []; this.fires = []; this.tops = []; this.later = []; this.wicks = []; this.plain = 0; }
  /* every piece of furniture is remembered by itself, so that one that would block a doorway can be left out */
  at(...a) {
    const from = this.idx.length; let T; this.deep++; const fn = a[4]; a[4] = (B) => { T = this.T; return fn(B); }; try { return super.at(...a); } finally { if (!--this.deep) { if (this.idx.length > from) this.pieces.push([from, this.idx.length, T, this.what]); this.what = undefined; } }
  }
  box(x, y, z, w, h, d, o) {
    if (this.deep) {
      if (this.plain) return super.box(x, y, z, w, h, d, o);
      /* Lord Joseph's colors are green and gold: the long carpet before his chair, and the velvet on it */ if (this.lord && o.m === M.CLOTH) { if (o.c === "#2f4a72" && h === .185) o = { ...o, c: "#2f6a3c" }; else if (o.c === "#d0a848" && h === .060) { arms(this, x, .116, z + d / 2 + .0016); return this; } if (y === 0 && h === .004 && w > .9) o = { ...o, c: "#b48c35" }; else if (y === .0042 && w > .9) o = { ...o, c: "#1d4428" }; else if (y === .0064 && w > .9) o = { ...o, c: "#2b6539" }; else if (o.c === "#7a2430") o = { ...o, c: "#1f4a2b" }; else if (o.c === "#8f2f3a" || o.c === "#8f2f3") o = { ...o, c: "#2f6f3f" }; }
      if (w === .043 && d === .105) this.what = "stairs"; else if (w === .36 && h === .003) this.what = "well";
      if (o.m === M.RUBBLE && h > .15) { if (z < 0 && y === 0) this.fires.push({ T: this.T, w }); /* its stones are laid later, one part of it at a time: until then it is as large as they are */ this.later.push({ T: this.T, a: [x, y, z, w, h, d, o.c, .13] }); return super.box(x, y, z, w - .007, h, d - .007, { m: 0, win: HEWN, c: tone(o.c, .42), ao: .8 }); }
      /* a table's top: on it there is a candle at night */ if (h === .014 && y === .100) this.tops.push({ T: this.T, w, d });
      return super.box(x, y, z, w, h, d, o);
    }
    if (h === .0125) this.plan.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, floor: o.m, sides: [0, 1, 2, 3].map(() => ({ segs: [], part: false })) });
    else if (h === HEAD && y === this.y && this.plan.length) { this.wall(this.plan[this.plan.length - 1], x, z, w, d, o); return this; }
    else if (h === HEAD + .003 && y === this.y) return this; /* the posts beside a door */
    return super.box(x, y, z, w, h, d, o);
  }
  wall(r, x, z, w, d, o) {
    /* it lies along the side whose outer face it touches; inside.js goes round from side 0 to side 3 */
    for (let s = r.last || 0; s < 4; s++) {
      const L = s & 1 ? d : w, t = s & 1 ? w : d, [u] = along(r, s, x, z), [, off] = along(r, s, x + OUT[s][0] * t / 2, z + OUT[s][1] * t / 2), S = r.sides[s];
      if (Math.abs(off) > 1e-6 || Math.abs(t - .042) > 1e-6 && Math.abs(t - .012) > 1e-6) continue;
      r.last = s; S.segs.push([u - L / 2, u + L / 2]); S.part = t < .02; if (!S.part) r.wall ??= { m: o.m, c: o.c }; return;
    }
  }
  disc(x, y, z, r, n, o) {
    if (!this.deep && y === this.y) this.plan.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, round: r, floor: o.m, sides: [0, 1, 2, 3].map(() => ({ segs: [], part: false })) });
    return super.disc(x, y, z, r, n, o);
  }
  /* what is small and round, seen from an arm's length away */
  lathe(x, z, prof, n, o) {
    /* on its stand in the hall: a coat of cloth over mail, a belt, and an iron hat with a brim */
    if (this.deep && !this.plain && o.m === M.METAL && prof.length > 2 && (o.c === "#8a9098" && prof[0][0] === .036 || o.c === "#a4a9b0" && prof[0][0] === .019)) {
      this.plain++; const mail = { m: M.METAL, c: "#6d737a", ao: 1 }; if (o.c === "#8a9098") { const coat = this.lord ? "#2a6238" : "#8b7650", N = 16, at = (y0, y1, r0, r1, c, fold = 0) => { for (let i = 0; i < N; i++) { const P = [[i, y0, r0], [i + 1, y0, r0], [i + 1, y1, r1], [i, y1, r1]].map(([i, y, r]) => { const A = PI * 2 * i / N, q = r * (1 + fold * (y1 - y > 1e-6 ? 1 : 0) * Math.cos(A * 5)); return [x + Math.sin(A) * q * 1.12, y, z + Math.cos(A) * q * .78]; }), M_ = [i, i + 1, i + 1, i].map((i) => { const A = PI * 2 * i / N; return [Math.sin(A) * .78, .12, Math.cos(A) * 1.12]; }); this.poly(P, { ...c, n: M_ }); } }, cloth = { m: M.CLOTH, c: coat, ao: 1 };
        at(.036, .050, .0335, .0335, mail); at(.044, .108, .0375, .0290, cloth, .10); at(.106, .113, .0305, .0305, { m: 0, c: "#4a2f1b", ao: 1 }); at(.112, .150, .0290, .0345, cloth); at(.150, .172, .0345, .0290, cloth); at(.172, .183, .0290, .0125, mail); at(.183, .194, .0125, .0110, mail); for (const e of [-1, 1]) this.at(x, 0, z, 0, (B) => B.bar([e * .034, .166, 0], [e * .044, .104, .006], .0135, mail)); if (this.lord) arms(this, x, .137, z + .0285, .52); }
      else super.lathe(x, z, [[.0330, .1960], [.0335, .1975], [.0215, .2030], [.0205, .2150], [.0140, .2255], [0, .2300]], 16, { m: M.METAL, c: "#9aa0a7", ao: 1 }); this.plain--; return this; }
    if (this.deep && !this.plain && prof.every((q) => q[0] < .2)) { const clay = o.m === M.SOIL, r = Math.max(...prof.map((q) => q[0])); super.lathe(x, z, prof.length > 3 ? turned(prof) : prof, Math.max(n, r > .06 ? 22 : 16), clay ? { ...o, m: 0, win: CLAY, ao: .95 } : o); if (clay && prof.length > 3 && prof[prof.length - 1][1] - prof[0][1] > .024 && r < .03) this.ear(x, z, prof, o); return this; }
    const r = this.plan[this.plan.length - 1]; if (this.deep || !r || !r.round) return super.lathe(x, z, prof, n, o);
    r.wall = { m: o.m, c: o.c }; r.gap = o.a0 || 0; return this;
  }
  /* the handle of a jug, and the dark of its mouth */
  ear(x, z, prof, o) {
    const y0 = prof[0][1], y1 = prof[prof.length - 1][1], h = y1 - y0, at = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) { const [a, b] = [prof[i], prof[i + 1]], t = (y - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * t; } return prof[prof.length - 1][0]; }, a = h1(x * 91 + z * 57 + 3) * PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    const P = [[at(y0 + h * .86) - .001, y0 + h * .86], [at(y0 + h * .86) + .007, y0 + h * .84], [at(y0 + h * .5) + .008, y0 + h * .60], [at(y0 + h * .34) - .001, y0 + h * .36]].map(([r, y]) => [x + dx * r, y, z + dz * r]); for (let i = 0; i < 3; i++) this.bar(P[i], P[i + 1], .0036, { m: 0, c: o.c });
    super.disc(x, y1 - .002, z, prof[prof.length - 1][0] * .86, 14, { m: 0, c: tone(o.c, .22), ao: .6 });
  }
  /* a plate with something on it, or a mug */
  cyl(x, y, z, r, h, n, o) {
    if (!this.deep || this.plain || !o.top || o.top.m !== M.HAY || r > .022 || y < .05) return super.cyl(x, y, z, r, h, n, o); const id = h1(this.p.length * .37 + x * 13); this.plain++;
    const ware = o.m === M.SOIL ? { m: 0, win: CLAY, c: o.c } : o;
    if (h > r) { /* a mug: staves and two hoops, beer to the brim */ const wood = o.m === M.PLANK; super.lathe(x, z, [[r, y], [r * .97, y + h], [r * .78, y + h], [r * .76, y + h * .86]], 12, wood ? { m: M.PLANK, c: tone(o.c, .9), ao: .95 } : ware); super.disc(x, y + h * .87, z, r * .77, 12, { m: 0, win: CRUST, c: "#e8dcc0" }); if (wood) for (const v of [.18, .74]) super.lathe(x, z, [[r * 1.04, y + h * v], [r * 1.03, y + h * (v + .10)]], 12, { m: M.METAL, c: "#6a655c", ao: 1 }); const a = id * PI * 2, dx = Math.cos(a), dz = Math.sin(a), H = (o, v) => [x + dx * o, y + h * v, z + dz * o]; for (const [p, q] of [[H(r * .9, .80), H(r * 1.65, .76)], [H(r * 1.65, .80), H(r * 1.65, .26)], [H(r * 1.65, .28), H(r * .95, .24)]]) this.bar(p, q, .0036, { m: M.PLANK, c: tone(o.c, .8) }); }
    else { super.lathe(x, z, [[r * .62, y], [r * 1.10, y + h * .85], [r * 1.10, y + h], [r * .74, y + h * .45], [0, y + h * .42]], 16, { ...ware, ao: 1 }); food(this, x, y + h * .45, z, r * .72, id); }
    this.plain--; return this;
  }
  /* a cask lying on its side: fourteen staves, wider in the middle, four hoops that sit tight and a head that stands back from the rim. Other round wood is only rounder */
  /* a fire that isn't a hearth: where its light comes from, how strong it is, and 1 when it reaches across the room */ glow(q, k, w) { (this.glows ??= []).push({ q: this.pt(q), k, w }); }
  log(a, b, r, o = {}) {
    if (!this.deep || this.plain) return super.log(a, b, r, o); const L = b[2] - a[2]; if (!(o.end && o.m === M.PLANK && r > .03 && a[0] === b[0] && a[1] === b[1])) return super.log(a, b, r, o);
    this.plain++; this.cask = [a[0], a[1]]; const n = 14, m = 2, R = (t) => r * (.83 + .17 * (1 - (2 * t - 1) ** 2)), pt = (t, i, k = 0) => { const A = PI * 2 * i / n, q = R(t) + k; return [a[0] + Math.sin(A) * q, a[1] + Math.cos(A) * q, a[2] + L * t]; }, nm = (t, i) => { const A = PI * 2 * i / n; return [Math.sin(A), Math.cos(A), (2 * t - 1) * .34 * r * 4 / L]; }, turn = L > 0, face = (q, N, o) => this.poly(turn ? q : [...q].reverse(), { ...o, n: turn ? N : [...N].reverse() });
    for (let i = 0; i < n; i++) { const c = tone(o.c, .84 + .26 * h1(i * 3.7 + a[0] * 31 + a[1] * 17)); for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, q = [[t0, i], [t0, i + 1], [t1, i + 1], [t1, i]]; face(q.map(([t, i]) => pt(t, i)), q.map(([t, i]) => nm(t, i)), { m: M.PLANK, c, ao: 1, uv: q.map(([t, k]) => [(k - i) * .0196 + i * .31, L * t + i * .17]) }); } }
    for (const [t0, w] of [[.03, .075], [.20, .065], [.735, .065], [.895, .075]]) for (let i = 0; i < n; i++) { const q = [[t0, i], [t0, i + 1], [t0 + w, i + 1], [t0 + w, i]]; face(q.map(([t, i]) => pt(t, i, .0013)), q.map(([t, i]) => nm(t, i)), { m: M.METAL, c: "#3b3734", ao: 1 }); }
    for (const [t, e] of [[0, -1], [1, 1]]) { const k = R(t), z = a[2] + L * t, in_ = z - e * Math.sign(L) * .006, ring = (q, z, i) => { const A = PI * 2 * i / n; return [a[0] + Math.sin(A) * q, a[1] + Math.cos(A) * q, z]; }, out = [0, 0, e * Math.sign(L)]; if (out[2] < 0) { /* the end against the wall */ this.poly(Array.from({ length: n }, (_, i) => ring(k, z, n - i)), { m: M.PLANK, c: tone(o.c, .7), n: Array(n).fill(out), ao: .8 }); continue; } for (let i = 0; i < n; i++) { this.poly([ring(k, z, i), ring(k, z, i + 1), ring(k * .91, z, i + 1), ring(k * .91, z, i)], { m: M.PLANK, c: tone(o.c, .8), n: [out, out, out, out], ao: 1 }); this.poly([ring(k * .91, z, i), ring(k * .91, z, i + 1), ring(k * .91, in_, i + 1), ring(k * .91, in_, i)], { m: M.PLANK, c: tone(o.c, .45), ao: .7 }); }
      this.poly(Array.from({ length: n }, (_, i) => ring(k * .915, in_, i)), { m: M.PLANK, c: tone(o.end, .82), n: Array(n).fill(out), ao: 1, uv: Array.from({ length: n }, (_, i) => { const A = PI * 2 * i / n; return [Math.sin(A) * k, Math.cos(A) * k]; }) }); }
    this.plain--; return this;
  }
  /* the hoop that was drawn round it hangs in the air beside a rounder cask */ ring(x, y, z, R, r, n, o) { if (this.deep && !this.plain && o.up && o.m === M.METAL && this.cask && this.cask[0] === x && this.cask[1] === y) return this; return super.ring(x, y, z, R, r, n, o); }
  blob(x, y, z, r, o) {
    if (!this.deep || this.plain) return super.blob(x, y, z, r, o); if (o.m === M.HAY && r < .035 && !o.half) { this.plain++; food(this, x, y - r * .7, z, r * 1.25, .01 + .18 * h1(x * 7 + z * 3 + r)); this.plain--; return this; } if (o.m !== M.GLOW) return super.blob(x, y, z, r, { ...o, tiny: 0, bump: .08, ...(r < .035 && (o.m === M.HAY || o.m === M.PLASTER) ? { m: 0, win: CRUST } : {}) });
    if (r < .01) { this.wicks.push(this.pt([x, y, z])); return super.lathe(x, z, [[.0008, y - r * 1.9], [r * .62, y - r * .9], [r * .55, y + r * .1], [r * .22, y + r * 1.5], [0, y + r * 2.4]], 8, { m: M.GLOW, c: "#ffd889", ao: .5 }); }
    /* the fire on a hearth is drawn once, by its larger glow */ if (r > .03) blaze(this, x, y, z, o.seed || 1); return this;
  }
}

export function hear(I, f, bare = false) {
  const y = I.base + f * I.storey + .012, B = new Listener(y); B.lord = I.lord; if (bare) { B.plain = 1; B.poly = () => B; } const uses = I.draw(B, f), rooms = [];
  for (const q of B.plan) {
    const r = { x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, round: q.round, gap: q.gap, floor: q.floor, wall: q.wall || { m: M.PLASTER, c: "#e6dabd" }, part: [], t: [], doors: [] };
    for (let s = 0; s < 4; s++) {
      const S = q.sides[s], L = lenOf(r, s) / 2; r.part[s] = S.part; r.t[s] = S.part ? .012 : .042; if (r.round) continue;
      /* where the low wall is missing there is a door */ let u = -L;
      for (const [a, b] of S.segs.sort((p, q) => p[0] - q[0])) { if (a - u > .05) r.doors.push({ s, u: (u + a) / 2, w: a - u, way: S.part }); u = Math.max(u, b); }
      if (L - u > .05) r.doors.push({ s, u: (u + L) / 2, w: L - u, way: S.part });
    }
    if (r.round && r.gap) r.doors.push({ s: 0, u: 0, w: 2 * r.round * Math.sin(r.gap), way: false });
    rooms.push(r);
  }
  return { rooms, mesh: B, y, uses };
}

/* ---------- which room leads where ---------- */
export const THICK = .042; const touch = (a, b) => [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1), Math.max(a.z0, b.z0), Math.min(a.z1, b.z1)];
/* the clear floor of a room, between its walls */
export const clear = (r) => ({ x0: r.x0 + r.t[3], x1: r.x1 - r.t[1], z0: r.z0 + r.t[2], z1: r.z1 - r.t[0] });

/* What stands in the way of a man, on a fine net: everything between his shin and his chin */
export class Cover {
  /* on: between his shins and his chin. high: at the height of his eyes, where a camera would be in it */
  constructor(B, y, cell = .03) {
    this.cell = cell; this.on = new Set(); this.high = new Set(); const p = B.p, I = B.idx, lo = y + .045, hi = y + .23, up = y + .19, top = y + .31;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ya = p[a + 1], yb = p[b + 1], yc = p[c + 1]; if (ya < lo && yb < lo && yc < lo || ya > top && yb > top && yc > top) continue;
      const ux = p[b] - p[a], uy = yb - ya, uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = yc - ya, vz = p[c + 2] - p[a + 2], wx = vx - ux, wy = vy - uy, wz = vz - uz, n = Math.max(1, Math.ceil(Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz)) / (cell * .8)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, h = ya + uy * u + vy * v; if (h <= lo || h >= top) continue; const k = this.key(p[a] + ux * u + vx * v, p[a + 2] + uz * u + vz * v); if (h < hi) this.on.add(k); if (h > up) this.high.add(k); }
    }
  }
  /* a plot that is spoken for */ take(q) { for (let x = q[0]; x <= q[1]; x += this.cell * .9) for (let z = q[2]; z <= q[3]; z += this.cell * .9) this.on.add(this.key(x, z)); }
  key(x, z) { return Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell); }
  at(x, z) { return this.on.has(this.key(x, z)); }
  tall(x, z) { return this.high.has(this.key(x, z)); }
  /* how much is in the way just inside wall s of r, for w to both sides of u */
  before(r, s, u, w, deep = .17) { let n = 0; for (let o = THICK + .01; o < deep; o += this.cell) for (let v = u - w / 2; v <= u + w / 2; v += this.cell) { const [x, z] = spot(r, s, v, o); if (this.at(x, z)) n++; } return n; }
}

/* Every room can be walked into. Wings stand in one another, because from outside nobody sees it: there the walls between are left
   out and the two are one hall. Where two only touch and there is no way yet, a doorway goes where the furniture leaves most room.
   And a room that nobody can reach has its own door to the yard, where its model draws one if it does */
export function join(rooms, S, cover, ground = true) {
  const own = rooms.map((_, i) => i), root = (i) => (own[i] === i ? i : (own[i] = root(own[i]))), tie = (a, b) => { own[root(a)] = root(b); };
  const pairs = []; for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) pairs.push([i, j]);
  for (const [i, j] of pairs) {
    const a = rooms[i], b = rooms[j]; if (a.round || b.round) continue;
    const [x0, x1, z0, z1] = touch(clear(a), clear(b)); if (x1 - x0 > .12 && z1 - z0 > .12) { tie(i, j); continue; }
    if (a.part.some(Boolean) && b.part.some(Boolean)) { const q = touch(a, b), w = Math.max(q[1] - q[0], q[3] - q[2]), t = Math.min(q[1] - q[0], q[3] - q[2]); if (w > .3 && t > -.001) tie(i, j); }
  }
  for (const [i, j] of pairs) {
    if (root(i) === root(j)) continue; const a = rooms[i], b = rooms[j]; if (a.round || b.round) continue; let best = null;
    /* between a high nave and its aisles there is a row of arches */ if (Math.abs((a.H || 0) - (b.H || 0)) > .1) { let row = false; for (const s of [0, 1, 2, 3]) { const x = s & 1, gap = s === 0 ? b.z0 - a.z1 : s === 1 ? b.x0 - a.x1 : s === 2 ? a.z0 - b.z1 : a.x0 - b.x1, lo = Math.max(x ? a.z0 : a.x0, x ? b.z0 : b.x0) + THICK, hi = Math.min(x ? a.z1 : a.x1, x ? b.z1 : b.x1) - THICK; if (Math.abs(gap) > .05 || hi - lo < .3) continue; const n = Math.max(1, Math.round((hi - lo) / .42)), w = (hi - lo) / n; for (let k = 0; k < n; k++) { const m = lo + (k + .5) * w, P = x ? [a.x1, m] : [m, a.z1]; a.doors.push({ s, u: along(a, s, ...P)[0], w: w - .08, way: true, arch: 1 }); b.doors.push({ s: (s + 2) % 4, u: along(b, (s + 2) % 4, ...P)[0], w: w - .08, way: true, arch: 1 }); } row = true; } if (row) { tie(i, j); continue; } }
    for (const s of [0, 1, 2, 3]) {
      const t = (s + 2) % 4, gap = s === 0 ? b.z0 - a.z1 : s === 1 ? b.x0 - a.x1 : s === 2 ? a.z0 - b.z1 : a.x0 - b.x1; if (gap > .10 || gap < -2 * THICK - .12) continue;
      const x = s & 1, lo = Math.max(x ? a.z0 : a.x0, x ? b.z0 : b.x0) + THICK, hi = Math.min(x ? a.z1 : a.x1, x ? b.z1 : b.x1) - THICK; if (hi - lo < WAY + .02) continue;
      const n = Math.max(1, Math.round((hi - lo - WAY) / .04)); for (let k = 0; k <= n; k++) {
        const m = lo + WAY / 2 + (hi - lo - WAY) * k / n, P = x ? [a.x1, m] : [m, a.z1], [u] = along(a, s, ...P), [v] = along(b, t, ...P), much = cover.before(a, s, u, WAY) + cover.before(b, t, v, WAY) + Math.abs(k / n - .5) * .5;
        if (!best || much < best.much) best = { much, s, t, u, v };
      }
    }
    if (!best) continue; a.doors.push({ s: best.s, u: best.u, w: WAY, way: true }); b.doors.push({ s: best.t, u: best.v, w: WAY, way: true }); tie(i, j);
  }
  if (!ground) return rooms;
  for (let i = 0; i < rooms.length; i++) {
    if (root(i) !== i) continue; const L = rooms.filter((_, j) => root(j) === i); if (L.some((r) => r.doors.some((d) => !d.way))) continue; let best = null;
    for (const r of L) for (let s = 0; s < 4; s++) {
      if (r.part[s] || r.round) continue; const half = lenOf(r, s) / 2 - THICK - .09; if (half < 0) continue;
      const drawn = S.doors.filter((e) => sideOf(e.nx, e.nz) === s).map((e) => [...along(r, s, e.x, e.z), e.w]).filter((q) => Math.abs(q[1]) < .145 && Math.abs(q[0]) < half + .03);
      for (const u of [...drawn.map((q) => q[0]), 0, -half * .5, half * .5, -half, half]) {
        const [x, z] = spot(r, s, u, -.12); if (rooms.some((q) => q !== r && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1)) continue;
        /* the front of a house is where people come from */ const is = drawn.find((q) => q[0] === u), much = cover.before(r, s, u, .15) * 2 + (is ? -20 : 0) + [0, 3, 6, 3][s] + Math.abs(u) * .5; if (!best || much < best.much) best = { much, r, s, u, w: is ? clamp(is[2], .13, .30) : .16 };
      }
    }
    if (best) best.r.doors.push({ s: best.s, u: best.u, w: best.w, way: false, made: true });
  }
  return rooms;
}

/* ---------- walls ---------- */
/* a wall L long and H high with holes in it, as boards [u0, u1, v0, v1]: whole between the holes, filled up under and over each */
export function strips(L, H, holes) {
  const Q = holes.map((h) => [clamp(h[0], -L / 2, L / 2), clamp(h[1], -L / 2, L / 2), Math.max(0, h[2]), Math.min(H, h[3])]).filter((h) => h[1] - h[0] > .01 && h[3] - h[2] > .01), out = [];
  const U = [...new Set([-L / 2, L / 2, ...Q.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b); let last = null;
  for (let i = 0; i < U.length - 1; i++) {
    const a = U[i], b = U[i + 1]; if (b - a < .004) continue; const m = (a + b) / 2, V = []; let v = 0; for (const h of Q.filter((h) => m > h[0] && m < h[1]).sort((p, q) => p[2] - q[2])) { if (h[2] - v > .004) V.push([v, h[2]]); v = Math.max(v, h[3]); } if (H - v > .004) V.push([v, H]);
    /* a board goes on as long as nothing changes */ if (last && last.b === a && last.V.length === V.length && last.V.every((q, k) => q[0] === V[k][0] && q[1] === V[k][1])) { for (const q of last.out) q[1] = b; last.b = b; continue; }
    const now = V.map(([c, d]) => [a, b, c, d]); out.push(...now); last = { b, V, out: now };
  }
  return out;
}
/* what is left of a rectangle when others are taken out of it */
export function rest(r, L) {
  let out = [[r.x0, r.x1, r.z0, r.z1]];
  for (const q of L) out = out.flatMap(([a, b, c, d]) => {
    const x0 = Math.max(a, q.x0), x1 = Math.min(b, q.x1), z0 = Math.max(c, q.z0), z1 = Math.min(d, q.z1); if (x1 - x0 < 1e-4 || z1 - z0 < 1e-4) return [[a, b, c, d]];
    return [[a, b, c, z0], [a, b, z1, d], [a, x0, z0, z1], [x1, b, z0, z1]].filter((v) => v[1] - v[0] > 1e-3 && v[3] - v[2] > 1e-3);
  });
  return out;
}

/* A way through is as wide as a man, a pace deep on both sides. What stands in one is not set down: pieces of furniture whose foot
   lies across it. Gives how many were left out */
/* piece k of what stands in a room is taken away */
const drop = (B, k) => { const q0 = B.pieces[k], [i0, i1] = q0, c = i1 - i0; B.idx.splice(i0, c); for (const q of B.pieces) if (q[0] >= i1) { q[0] -= c; q[1] -= c; } B.pieces[k] = [i0, i0, ...q0.slice(2)]; };
/* where it stands: [x from, to, z from, to, how high] */
const spread = (B, [i0, i1]) => { const p = B.p; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = -1e9; for (let i = i0; i < i1; i++) { const v = B.idx[i] * 3; a = Math.min(a, p[v]); b = Math.max(b, p[v]); c = Math.min(c, p[v + 2]); d = Math.max(d, p[v + 2]); e = Math.max(e, p[v + 1]); } return [a, b, c, d, e]; };
/* From above it doesn't show that a counter stands so near to the wall that nobody fits behind it. Here it comes forward by a step where there is room before it, and whoever serves there with it */
function offWall(B, q, cover, step = .10) {
  let n = 0; for (const u of q.uses) { if (u[5] !== "serve") continue; const r = q.rooms.find((r) => u[0] > r.x0 && u[0] < r.x1 && u[1] > r.z0 && u[1] < r.z1); if (!r || Math.min(u[0] - r.x0 - r.t[3], r.x1 - r.t[1] - u[0], u[1] - r.z0 - r.t[2], r.z1 - r.t[0] - u[1]) > .05) continue;
    const s = Math.sin(u[2]), c = Math.cos(u[2]), x = u[0] + s * .085, z = u[1] + c * .085, e = B.pieces.find((e) => { if (e[1] <= e[0]) return false; const w = spread(B, e); return w[4] < q.y + .22 && w[4] > q.y + .09 && x > w[0] && x < w[1] && z > w[2] && z < w[3]; }); if (!e) continue; const w = spread(B, e), dx = Math.round(s) * step, dz = Math.round(c) * step; let ok = true;
    for (let a = w[0] + .01; a < w[1] && ok; a += .028) for (let b = w[2] + .01; b < w[3]; b += .028) { const X = a + dx, Z = b + dz; if (X > w[0] - .015 && X < w[1] + .015 && Z > w[2] - .015 && Z < w[3] + .015) continue; if (cover.at(X, Z) || X < r.x0 + .05 || X > r.x1 - .05 || Z < r.z0 + .05 || Z > r.z1 - .05) { ok = false; break; } } if (!ok) continue;
    const V = new Set(); for (let i = e[0]; i < e[1]; i++) V.add(B.idx[i]); for (const i of V) { B.p[i * 3] += dx; B.p[i * 3 + 2] += dz; } for (const k of B.wicks) if (k[0] > w[0] && k[0] < w[1] && k[2] > w[2] && k[2] < w[3]) { k[0] += dx; k[2] += dz; } if (e[2]) { e[2].x += dx; e[2].z += dz; } u[0] += dx; u[1] += dz; n++; } return n;
}
/* Whoever writes, weaves or counts sits at it, and from above nobody asks on what: a stool for him, unless there is one */
export function stools(B, q, ways) {
  let n = 0; for (const [x, z, a, act, , what] of q.uses) { if (act !== 10 || what !== "write" && what !== "work" || /* in a tower he would trip over it on his way to the stairs */ ways.some((m) => x > m[0] - .2 && x < m[1] + .2 && z > m[2] - .2 && z < m[3] + .2) || q.rooms.some((r) => r.round && r.round < .5) || B.pieces.some((e) => { if (e[1] <= e[0]) return false; const w = spread(B, e); return w[4] < q.y + .10 && w[4] > q.y + .03 && Math.abs((w[0] + w[1]) / 2 - x) < .04 && Math.abs((w[2] + w[3]) / 2 - z) < .04; })) continue;
    B.at(x, q.y, z, a, (B) => { const P = { m: M.PLANK, c: OLD, ao: 1 }; B.cyl(0, .058, 0, .032, .012, 12, { ...P, top: P }); for (let i = 0; i < 3; i++) { const a = i * 2.09; B.bar([Math.cos(a) * .024, 0, Math.sin(a) * .024], [Math.cos(a) * .016, .060, Math.sin(a) * .016], .010, { m: M.PLANK, c: DARK }); } }); n++; } return n;
}
export function clearWays(B, rooms, y) {
  let n = 0; const p = B.p, box = B.pieces.map(([i0, i1]) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = i0; i < i1; i++) { const v = B.idx[i] * 3, x = p[v], z = p[v + 2]; if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; } return [a, b, c, d]; });
  for (const r of rooms) for (const d of r.doors) {
    const hit = new Set(), [mx, mz] = spot(r, d.s, d.u, .10), R = .24; for (let k = 0; k < B.pieces.length; k++) {
      const q = box[k]; if (q[0] > mx + R || q[1] < mx - R || q[2] > mz + R || q[3] < mz - R) continue;
      const [i0, i1] = B.pieces[k]; if (i1 <= i0) continue; let in_ = false;
      for (let i = i0; i < i1 && !in_; i++) { const v = B.idx[i] * 3, h = p[v + 1] - y; if (h < .045 || h > .23) continue; const [u, off] = along(r, d.s, p[v], p[v + 2]); in_ = off < -r.t[d.s] + .004 && off > -(d.arch ? .22 : .17) && Math.abs(u - d.u) < Math.min(d.w / 2 - .02, .07); }
      if (in_) hit.add(k);
    }
    for (const k of [...hit].sort((a, b) => b - a)) { drop(B, k); n++; }
  }
  return n;
}

/* what the drawing has set against a wall that in truth stands further in would be out in the street: it is not set down */
export function shutOut(B, rooms) {
  let n = 0; const p = B.p; for (const r of rooms) if (!r.round) for (let s = 0; s < 4; s++) if (r.from[s] > .085) for (let k = B.pieces.length - 1; k >= 0; k--) { const [i0, i1] = B.pieces[k]; if (i1 <= i0) continue; let far = -9, u0 = 9; for (let i = i0; i < i1; i++) { const v = B.idx[i] * 3, [u, off] = along(r, s, p[v], p[v + 2]); if (off > far) far = off; if (Math.abs(u) < u0) u0 = Math.abs(u); } if (far < -r.from[s] || far > .02 || u0 > lenOf(r, s) / 2) continue; drop(B, k); n++; }
  return n;
}

/* ---------- the stairs ---------- */
/* In the drawing a staircase is a mark that says there are rooms over these: it ends in the air, and the way down above it is painted on the floor. To go up it has to reach, and the floor above has to be open over it.
   A flight: x, z its middle; a: the way it climbs, along its own u, from -L / 2 to L / 2; side: on which side of it one can fall off, where its rail is; y, rise: from which floor and how high; hole: from which u on the floor over it is open */
export const WIDE = .116; const MAN = .262, FOOT = .13;
export const place = (F, u, v) => { const c = Math.cos(F.a), s = Math.sin(F.a); return [F.x + u * c + v * s, F.z - u * s + v * c]; };
export const lies = (F, x, z) => { const c = Math.cos(F.a), s = Math.sin(F.a), p = x - F.x, q = z - F.z; return [p * c - q * s, p * s + q * c]; };
export const plot = (F, u0, u1, v0 = -(F.w || WIDE) / 2, v1 = (F.w || WIDE) / 2) => { const [a, b] = place(F, u0, v0), [c, d] = place(F, u1, v1); return [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)]; }, meet = (p, q) => p[0] < q[1] - 1e-6 && p[1] > q[0] + 1e-6 && p[2] < q[3] - 1e-6 && p[3] > q[2] + 1e-6;
/* does the whole of plot q lie on the floor of room r */
const holds = (r, q, t = THICK) => { if (r.round) { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return [[0, 2], [0, 3], [1, 2], [1, 3]].every(([i, j]) => hyp(q[i] - x, q[j] - z) < r.round - THICK + .004); } const T = r.to || [t, t, t, t], e = .010; return q[0] > r.x0 + T[3] - e && q[1] < r.x1 - T[1] + e && q[2] > r.z0 + T[2] - e && q[3] < r.z1 - T[0] + e; };
/* what must stay free before the doors of a room */
const before = (r) => r.doors.map((d) => { const [a, b] = spot(r, d.s, d.u - d.w / 2, -.02), [c, e] = spot(r, d.s, d.u + d.w / 2, .19); return [Math.min(a, c), Math.max(a, c), Math.min(b, e), Math.max(b, e)]; });
/* how high the stairs are at u along them, over the floor they stand on */
export const climb = (F, u, v = 0) => { if (!F.turn) return clamp((u + F.L / 2 + F.t * .5) / F.L, 0, 1) * F.rise; /* of one that turns the second flight goes on from the landing, back the same way */ const up = laneAt(F, v) ? 1 - clamp((u + F.L / 2 - F.t * .5) / F.run, 0, 1) / 2 : clamp((u + F.L / 2 + F.t * .5) / F.run, 0, 1) / 2; return up * F.rise; };
/* the place o before one of its ends: k -1 its foot, 1 its head */ export const port = (F, k, o = 0) => (F.turn ? place(F, -F.L / 2 - o, laneOf(F, k > 0 ? 1 : 0)) : place(F, k * (F.L / 2 + o), 0));
/* rooms: those of this floor; over: those above; drawn: where the drawing has its stairs, the best place first; shun: plots to keep out of; cover: what stands about */
export function flight(rooms, over, y, H, rise, drawn, shun, cover) {
  const n = Math.max(6, Math.round(rise / .030)), no = [...shun, ...rooms.flatMap(before)], up = over.flatMap(before), tower = over.some((r) => r.round); let best = null;
  const look = (x, z, a, side, price) => {
    (tower ? [1, .86, .74, .62, .52, .42] : [1, .86, .74, .62, .52]).forEach((k, i) => { const L = rise * k, F = { x, z, a, side, L, y, rise, n, t: L / n }, own = price + i * (tower ? .6 : 1.3), foot = tower ? .07 : FOOT; if (best && best.price <= own) return; const low = plot(F, -L / 2 - foot, L / 2), high = plot(F, -L / 2, L / 2 + foot); if (!rooms.some((r) => holds(r, low)) || !over.some((r) => holds(r, high)) || no.some((q) => meet(q, low)) || up.some((q) => meet(q, high))) return;
      let much = 0; if (price > 1) for (let u = -L / 2 - foot; u <= L / 2; u += .03) for (let v = -WIDE / 2; v <= WIDE / 2; v += .03) if (cover.at(...place(F, u, v))) much++; if (best && best.price <= own + much * .12) return; F.hole = -L / 2 + L * clamp((H - .036 - MAN) / rise, 0, .42); F.price = own + much * .12; best = F; });
  };
  for (const [T, price] of drawn) { const a = Math.atan2(T.s, T.c); look(T.x, T.z, a, 1, price); look(T.x, T.z, a + PI, -1, price + .5); }
  /* the floor above may be smaller: then along its walls */ for (const [r, more] of [...rooms.map((r) => [r, 0]), ...over.map((r) => [r, .4])]) for (let s = 0; s < 4; s++) { if (r.part[s]) continue; const o = r.round ? 0 : (r.to ? r.to[s] : THICK) + WIDE / 2 + .003, half = r.round ? 0 : lenOf(r, s) / 2; for (let u = -half; u <= half; u += .06) for (const [e, j] of r.round ? [.08, .12, .16, .20, .24, .28].flatMap((e) => [[e, 0], [e, .045], [e, -.045]]) : [[0, 0]]) { let x, z, a; if (r.round) { x = (r.x0 + r.x1) / 2 + OUT[s][0] * e + OUT[s][1] * j; z = (r.z0 + r.z1) / 2 + OUT[s][1] * e + OUT[s][0] * j; a = s & 1 ? HP : 0; } else [x, z, a] = spot(r, s, u, o); const F = { x, z, a }, [p, q] = place(F, 0, .05), side = (p - x) * OUT[s][0] + (q - z) * OUT[s][1] < 0 ? 1 : -1; /* in a tower close to the wall, so that the next stairs have the other side */ const far = r.round ? (.28 - e) * 22 : 0; look(x, z, a, side, 3 + far + more); look(x, z, a + PI, -side, 3.2 + far + more); } }
  return best;
}

/* ---------- the tools of each trade ---------- */
/* inside.js gives a workshop its shelves and chests; seen from above that will do. Whoever stands in it wants to see what is made here, and somebody at it. Every piece has its back to -z
   and its front to +z, like the furniture. size: how wide, how deep, how high; at: where he works at it (x, z, which way he looks, what he does, what he holds, how fast); mid: it stands
   free in the room; near: beside which other piece. What the yards of the town have already is taken from there */
const K = (c, ao = 1) => ({ m: M.PLANK, c, ao }), IRONC = "#4c4744", STEELC = "#9aa0a7", CLOTHS = ["#7a2f3a", "#2f5a6a", "#b48c35", "#3f6b46", "#6a4a7a", "#c9b48a"];
const legged = (B, w, d, h, c = OLD) => { for (const s of [-1, 1]) for (const q of [-1, 1]) B.box(s * (w / 2 - .014), 0, q * (d / 2 - .014), .018, h, .018, K(c)); for (const q of [-1, 1]) B.box(0, h * .22, q * (d / 2 - .014), w - .03, .012, .010, K(c)); };
const hang = (B, x, y, z, what, k = 0) => { /* a tool on its peg */ B.bar([x, y + .004, z - .008], [x, y + .008, z + .012], .005, K(DARK)); const I = { m: M.METAL, c: IRONC, ao: 1 }, S = { m: M.METAL, c: STEELC, ao: 1 }, w = K(k % 2 ? "#a07a4c" : "#8a6440");
  if (what === "hammer") { B.bar([x, y + .002, z + .006], [x, y - .078, z + .006], .0075, w); B.box(x, y - .012, z + .006, .034, .015, .016, I); }
  else if (what === "tongs") { for (const s of [-1, 1]) { B.bar([x + s * .011, y - .092, z + .006], [x + s * .002, y - .026, z + .006], .0042, I); B.bar([x + s * .002, y - .026, z + .006], [x - s * .008, y + .004, z + .006], .0048, I); } }
  else if (what === "shoe") { const P = [[-.012, -.034], [-.017, -.016], [-.011, 0], [.011, 0], [.017, -.016], [.012, -.034]]; for (let i = 0; i < 5; i++) B.bar([x + P[i][0], y + P[i][1], z + .007], [x + P[i + 1][0], y + P[i + 1][1], z + .007], .0055, I); }
  else if (what === "saw") { B.poly([[x - .013, y - .006, z + .007], [x + .015, y - .006, z + .007], [x + .008, y - .115, z + .007], [x - .003, y - .115, z + .007]].reverse(), S); B.poly([[x - .013, y - .006, z + .006], [x + .015, y - .006, z + .006], [x + .008, y - .115, z + .006], [x - .003, y - .115, z + .006]], S); B.box(x + .001, y - .012, z + .006, .032, .022, .009, w); }
  else if (what === "adze") { B.bar([x, y, z + .006], [x + .004, y - .100, z + .006], .0068, w); B.box(x + .010, y - .010, z + .006, .030, .006, .017, S); }
  else if (what === "square") { B.box(x, y - .080, z + .006, .009, .084, .004, w); B.box(x + .022, y - .006, z + .006, .050, .008, .003, S); }
  else if (what === "auger") { B.bar([x - .022, y - .004, z + .006], [x + .022, y - .004, z + .006], .0075, w); B.bar([x, y - .004, z + .006], [x, y - .086, z + .006], .0036, S); }
  else if (what === "shears") { for (const s of [-1, 1]) { B.bar([x + s * .003, y - .070, z + .006], [x - s * .003, y - .028, z + .006], .0040, S); B.bar([x - s * .003, y - .028, z + .006], [x - s * .008, y, z + .006], .0032, I); } } };
const wall = (B, w, y, L) => { B.box(0, y, .004, w, .018, .009, K(DARK)); L.forEach((q, i) => hang(B, -w / 2 + (i + .5) * w / L.length, y + .004, .010, q, i)); };
const roll = (B, x, y, z, w, r, c) => { B.log([x - w / 2, y + r, z], [x + w / 2, y + r, z], r, { m: M.CLOTH, c, end: tone(c, .72) }); B.box(x, y + r * 1.86, z + r * .2, w - .002, .0016, r * 1.1, { m: M.CLOTH, c: tone(c, 1.12), ao: 1 }); };
const glowing = (B, x, y, z, r, n) => { /* charcoal, black at the rim and red in the middle, with small flames over it */ for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n) * r, up = y + (1 - q / r) * r * .30, R = .012 + .005 * h1(i * 3.1); B.blob(x + Math.cos(a) * q, up, z + Math.sin(a) * q * .8, R, { m: 0, c: ["#1b1817", "#262120", "#312a27"][i % 3], seed: i, facet: 1, sq: .8, half: 1, ao: 1 }); if (q < r * .74) B.blob(x + Math.cos(a + .5) * q, up + R * .10, z + Math.sin(a + .5) * q * .8, R * .86, { m: M.GLOW, c: ["#c8401a", "#e8641e", "#a8300f"][i % 3], sq: .7, half: 1, seed: i, tiny: 1 }); } blaze(B, x, y + r * .20, z, x * 7 + z * 3 + n); };
/* the town's own hawk (falconry.js) on a perch, every other one with its hood on; a wheel with teeth */
const hawk = (B, x, y, z, a, k) => B.at(x, y, z, a, (B) => (k % 2 ? HAWKRIG.hawkhood : HAWKRIG.hawk)(B));
const cog = (B, x, y, z, R, n, o, turn = 0) => { const P = (a, r) => [x + Math.sin(a) * r, y + Math.cos(a) * r, z]; B.ring(x, y, z, R * .90, R * .075, 30, { ...o, up: 1 }); for (let i = 0; i < 6; i++) B.bar([x, y, z], P(turn + i * PI / 3, R * .88), R * .11, o); for (let i = 0; i < n; i++) { const a = turn + i / n * PI * 2; B.bar(P(a, R * .94), P(a, R * 1.10), PI * 2 * R / n * .46, o); } B.at(x, y, z, 0, (B) => B.ring(0, 0, 0, R * .10, R * .07, 12, { ...o, up: 1 })); };
export const CRAFT = {
  /* the smith's fire: a table of stone in the middle of the shop with coals on it, over it a hood of brick on four iron posts that takes the smoke up through the roof; where there is room, a bellows at its side */
  smithfire: { size: [.30, .24, 9], mid: 1, room: .12, draw(B, k, H, x = 0) {
    const w = .30, d = .24, br = { m: M.BRICK, c: "#94543c", ao: 1 }, y0 = .275, I = { m: M.METAL, c: IRONC, ao: 1 }; stones(B, x, 0, 0, w - .016, .120, d - .016, "#8f8778"); B.box(x, .120, 0, w, .014, d, { m: M.ASHLAR, c: "#a59a86", ao: 1, bottom: 1 }); B.disc(x, .1345, 0, .098, 18, { m: 0, c: "#2a2422", ao: 1 }); glowing(B, x, .140, 0, .080, 26); for (const [q, e] of [[-.10, .09], [.06, -.10]]) B.bar([x + q, .142, e], [x + q * .3, .150, e * .2], .0075, { m: M.METAL, c: "#55504c" });
    for (const s of [-1, 1]) for (const q of [-1, 1]) B.bar([x + s * (w / 2 - .012), .134, q * (d / 2 - .012)], [x + s * (w / 2 - .012), y0 + .004, q * (d / 2 - .012)], .0095, I); for (const q of [-1, 1]) B.box(x, y0, q * (d / 2 - .010), w + .008, .012, .018, I); for (const s of [-1, 1]) B.box(x + s * (w / 2 - .010), y0, 0, .018, .012, d, I);
    const Q = (y, u, v) => [[x - u, y, v], [x + u, y, v], [x + u, y, -v], [x - u, y, -v]], L = Q(y0 + .012, w / 2 + .002, d / 2 + .002), T = Q(H + .01, .068, .058); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = i % 2 ? d : w, h = Math.max(.03, H - y0); B.poly([L[i], L[j], T[j], T[i]], { ...br, uv: [[0, 0], [l, 0], [l * .72, h], [l * .28, h]] }); B.poly([T[i], T[j], L[j], L[i]], { m: 0, c: "#1f1b19", ao: .7 }); } B.glow([x, .185, 0], 1.0, 1); } },
  smithfire2: { size: [.70, .24, 9], mid: 1, room: .12, draw(B, k, H) { CRAFT.smithfire.draw(B, k, H, -.20); bellows(B, .155, 0, -HP); B.bar([.02, .165, 0], [-.10, .145, 0], .020, { m: M.METAL, c: IRONC, ao: 1 }); } },
  anvil: { size: [.20, .12, .19], mid: 1, near: "smithfire", room: .19, at: [[0, -.185, 0, 4, "hammer", 5.0]], draw(B) { /* an anvil as one sees it from near: a foot with four toes, a waist, a face worn bright, a horn, on an elm block with an iron band */
    B.lathe(0, 0, [[.060, 0], [.056, .050], [.056, .108], [0, .108]], 16, { m: M.LOG, c: "#6b4e33", ao: 1 }); B.disc(0, .1085, 0, .056, 16, { m: M.PLANK, c: "#8f6f4a", ao: 1 }); for (const y of [.018, .084]) B.lathe(0, 0, [[.0605 - y * .06, y], [.0600 - y * .06, y + .010]], 16, { m: M.METAL, c: "#3a3633", ao: 1 });
    const I = { m: M.METAL, c: "#47433f", ao: 1 }, ring = (y, a, b) => [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], R = [ring(.109, .044, .031), ring(.118, .040, .028), ring(.130, .021, .016), ring(.142, .021, .016), ring(.156, .050, .021), ring(.180, .052, .022)]; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 4; j++) { const q = (j + 1) % 4; B.poly([R[i][j], R[i][q], R[i + 1][q], R[i + 1][j]], I); } B.poly(R[5], { m: M.METAL, c: "#8b8a88", ao: 1 });
    const n = 10, O = [[.052, .0135, .1665], [.075, .0120, .1680], [.095, .0075, .1715], [.110, .0012, .1755]], P = (k, i) => { const [x, r, y] = O[k], A = PI * 2 * i / n; return [x, y + Math.sin(A) * r, Math.cos(A) * r]; }, N = (i) => { const A = PI * 2 * i / n; return [.25, Math.sin(A), Math.cos(A)]; }; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) B.poly([P(k, i), P(k + 1, i), P(k + 1, i + 1), P(k, i + 1)].reverse(), { ...I, c: "#55504c", n: [N(i), N(i), N(i + 1), N(i + 1)].reverse() }); B.box(-.060, .160, 0, .020, .018, .034, I);
    B.box(.006, .1802, 0, .058, .0055, .011, { m: M.GLOW, c: "#ff8a2c", ao: 1 }); B.bar([-.024, .184, 0], [-.096, .196, -.034], .0045, { m: M.METAL, c: IRONC }); B.bar([-.024, .181, .003], [-.094, .192, -.042], .0045, { m: M.METAL, c: IRONC }); hang(B, .040, .128, .052, "hammer"); } },
  trough: { size: [.27, .14, .11], draw(B) { trough(B, 0, 0, .26); B.box(.10, .112, 0, .008, .010, .15, K(OLD)); B.bar([.06, .06, .05], [.085, .190, .015], .0050, { m: M.METAL, c: IRONC }); B.bar([.074, .06, .05], [.079, .190, .012], .0050, { m: M.METAL, c: IRONC }); } },
  smithtools: { size: [.34, .03, .25], hung: 1, draw(B) { wall(B, .33, .215, ["tongs", "hammer", "shoe", "tongs", "shoe", "hammer", "tongs"]); } },
  ingots: { size: [.20, .12, .09], draw(B, k) { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j > 1); i++) { const o = { m: M.METAL, c: ["#5e5a58", "#6b6664", "#544f4c"][(i + j + k) % 3], ao: 1 }; j % 2 ? B.box((i - 1) * .050, .004 + j * .022, 0, .040, .020, .110, { ...o, taper: .004 }) : B.box(0, .004 + j * .022, (i - (j > 1 ? .5 : 1)) * .038, .160, .020, .032, { ...o, taper: .004 }); } } },
  /* a small furnace of brick for gold and silver, and the bench it is worked at */
  goldfire: { size: [.18, .17, .30], room: .20, at: [[0, .175, PI, 5, "tongsg", 1.1]], draw(B) { stones(B, 0, 0, 0, .17, .085, .16, "#8f8778"); B.dome(0, .085, -.004, .072, .105, 14, { m: M.BRICK, c: "#a4614a" }); B.cyl(0, .176, -.020, .022, .070, 9, { m: M.BRICK, c: "#8f5340" }); B.poly([[-.026, .094, .070], [.026, .094, .070], [.022, .126, .066], [0, .134, .064], [-.022, .126, .066]], { m: M.GLOW, c: "#ffa040", ao: 1 }); for (const [x, c] of [[-.055, "#7a5a3c"], [.056, "#5b524c"]]) B.lathe(x, .058, [[.009, .086], [.013, .100], [.011, .108], [.008, .104]], 9, { m: 0, win: CLAY, c }); B.glow([0, .12, .10], .55, 1); } },
  goldbench: { size: [.32, .15, .16], room: .19, at: [[-.05, .135, PI, 4, "chaserg", 5.6]], draw(B) { B.box(0, .108, 0, .32, .016, .145, { ...K("#94693f"), bottom: 1 }); legged(B, .31, .13, .108); B.box(-.05, .124, .030, .070, .004, .070, { m: M.CLOTH, c: "#5a3a26", ao: 1 }); B.box(-.05, .128, .030, .024, .014, .018, { m: M.METAL, c: "#6a6e74", ao: 1 }); for (const [x, z, s, n] of [[.055, -.035, .75, 0], [.095, -.028, .62, 1], [.13, -.038, .7, 2]]) cup(B, x, .124, z, s, n); B.ring(.040, .1262, .020, .010, .0022, 12, { m: M.METAL, c: "#e0b040" }); B.ring(.066, .1262, .030, .008, .0020, 12, { m: M.METAL, c: "#e8e2d0" }); for (let i = 0; i < 5; i++) B.bar([-.145 + i * .009, .126, -.05], [-.142 + i * .009, .127, -.012], .0026, { m: M.METAL, c: STEELC }); B.cyl(.135, .124, .030, .017, .010, 10, { m: M.PLANK, c: DARK, top: { m: M.METAL, c: "#e0b040" } }); } },
  goldshelf: { size: [.30, .05, .27], hung: 1, draw(B, k) { for (const y of [.150, .205]) { B.box(0, y, .010, .29, .009, .046, K("#6a472b")); for (const s of [-1, 1]) B.bar([s * .12, y - .030, -.008], [s * .12, y, .026], .006, { m: M.METAL, c: IRONC }); } for (let i = 0; i < 5; i++) cup(B, -.115 + i * .057, .159, .012, .72 + .2 * h1(i + k), i + k); for (let i = 0; i < 4; i++) B.lathe(-.10 + i * .066, .010, [[.018, .214], [.020, .216], [.008, .219], [0, .219]], 14, { m: M.METAL, c: i % 2 ? "#e0b040" : "#d9d6cc" }); } },
  /* a cask being raised over its fire, the horse where staves are shaved, the staves that wait */
  raising: { size: [.21, .21, .33], mid: 1, room: .19, at: [[0, -.195, 0, 4, "hoopg", 5.2]], draw(B) { const n = 14, r0 = .096, r1 = .066, y0 = .085, y1 = .300; for (let i = 0; i < n; i++) { const A = i / n * PI * 2, w0 = PI / n * .84, w1 = PI / n * .985, P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], c = ["#c2935a", "#b0824a", "#cfa368", "#a37643"][(i * 3) % 4], ym = .20, rm = .090; for (const [ra, ya, wa, rb, yb, wb] of [[r0, y0, w0, rm, ym, w1], [rm, ym, w1, r1, y1, w1]]) { B.poly([P(A - wa, ra, ya), P(A + wa, ra, ya), P(A + wb, rb, yb), P(A - wb, rb, yb)], { m: M.PLANK, c, ao: 1 }); B.poly([P(A - wb, rb - .008, yb), P(A + wb, rb - .008, yb), P(A + wa, ra - .008, ya), P(A - wa, ra - .008, ya)], { m: M.PLANK, c: tone(c, .5), ao: .8 }); } B.poly([P(A - w1, r1, y1), P(A + w1, r1, y1), P(A + w1, r1 - .008, y1), P(A - w1, r1 - .008, y1)], { m: M.PLANK, c: tone(c, 1.1), ao: 1 }); }
    for (const [r, y, h] of [[.0735, .272, .014], [.0850, .222, .014]]) B.lathe(0, 0, [[r + .0035, y], [r + .001, y + h]], 18, { m: M.METAL, c: "#55504c", ao: 1 }); B.cyl(0, .055, 0, .050, .012, 12, { m: M.METAL, c: IRONC }); for (let i = 0; i < 3; i++) { const a = i * 2.094; B.bar([Math.sin(a) * .045, .055, Math.cos(a) * .045], [Math.sin(a) * .066, 0, Math.cos(a) * .066], .008, { m: M.METAL, c: IRONC }); } glowing(B, 0, .067, 0, .034, 9); B.glow([0, .10, .12], .45, 1); } },
  shavehorse: { size: [.10, .40, .16], mid: 1, room: .10, at: [[0, -.10, 0, 10, "drawknifeg", 1.4]], draw(B) { const P = K("#94693f"); B.box(0, .055, 0, .072, .015, .40, { ...P, bottom: 1 }); for (const z of [-.16, .15]) for (const s of [-1, 1]) B.bar([s * .022, .056, z], [s * .048, 0, z + (z > 0 ? .02 : -.02)], .013, K(OLD)); B.poly([[-.030, .072, .020], [-.030, .072, .19], [-.030, .108, .20], [-.030, .100, .010]], K(OLD)); B.box(0, .100, .085, .058, .010, .19, { ...K("#a98556"), bottom: 1 }); B.box(0, .070, .175, .050, .032, .012, K(OLD)); for (const s of [-1, 1]) B.box(s * .034, .020, .090, .008, .130, .014, K(OLD)); B.box(0, .136, .090, .080, .020, .022, K("#7f5c39")); B.box(0, .1105, .060, .030, .006, .20, { ...K("#d3a970"), bottom: 1 }); for (let i = 0; i < 9; i++) B.ring(.05 * Math.sin(i * 2.3) * (1 + .6 * h1(i)), .004, .10 + .09 * Math.cos(i * 1.7), .008, .0016, 7, { ...K("#e0c08a"), up: i % 2 }); } },
  staves: { size: [.26, .12, .11], draw(B, k) { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) B.box((j % 2 ? 0 : (i - 2.5) * .040), .002 + j * .024 + (i % 2) * .001, (j % 2 ? (i - 2.5) * .019 : 0), j % 2 ? .245 : .034, .010, j % 2 ? .017 : .110, { ...K(["#c2935a", "#b0824a", "#cfa368", "#a37643"][(i * 3 + j + k) % 4]), bottom: 1 }); } },
  hoops: { size: [.22, .04, .24], hung: 1, draw(B) { B.box(0, .215, .004, .21, .018, .009, K(DARK)); for (const [x, r, n] of [[-.060, .044, 4], [.050, .054, 5]]) { B.bar([x, .222, 0], [x, .226, .030], .006, K(DARK)); for (let i = 0; i < n; i++) B.ring(x + i * .0012, .222 - r + i * .001, .010 + i * .0045, r - i * .0018, .0022, 22, { m: i % 3 === 2 ? M.PLANK : M.METAL, c: i % 3 === 2 ? "#8a6a44" : "#5a5550", up: 1 }); } } },
  /* the joiner's bench: a plane on it, a board in the vice, shavings under it */
  workbench: { size: [.40, .16, .17], room: .20, at: [[-.05, .150, PI, 5, "planeg", 2.6]], draw(B, k) { B.box(0, .106, 0, .40, .022, .150, { ...K("#b48f5d"), bottom: 1 }); legged(B, .37, .13, .106); B.box(0, .030, 0, .33, .010, .110, { ...K(OLD), bottom: 1 }); B.box(-.02, .128, .025, .27, .010, .048, { ...K("#d3a970"), bottom: 1 }); B.box(.187, .098, .086, .060, .030, .018, K("#8a6440")); B.bar([.187, .112, .085], [.187, .112, .125], .012, K(OLD)); B.bar([.165, .112, .122], [.209, .112, .122], .007, K("#a07a4c")); for (const [x, z] of [[.10, -.040], [.15, -.030]]) B.bar([x, .1295, z - .02], [x + .03, .1295, z + .02], .0055, { m: M.METAL, c: STEELC }); B.box(-.13, .128, -.048, .054, .020, .022, K("#8f5f38")); B.bar([-.118, .146, -.048], [-.126, .166, -.048], .008, K(DARK)); B.bar([-.02, .134, -.050], [.05, .134, -.044], .007, K("#a07a4c")); B.box(-.026, .128, -.050, .024, .026, .022, K("#7a5636"));
    for (let i = 0; i < 16; i++) { const a = i * 2.4 + k, q = .03 + .10 * h1(i + k); B.ring(-.04 + Math.sin(a) * q * 1.5, .004 + .003 * (i % 2), .06 + Math.cos(a) * q * .8, .008 + .004 * h1(i * 5), .0018, 7, { ...K(i % 2 ? "#e0c08a" : "#d3ab6c"), up: i % 3 === 0 }); } for (let i = 0; i < 3; i++) B.box(-.10 + i * .012, .040, 0, .20, .010, .024 + i * .01, { ...K(["#c79a62", "#a98556", "#d3a970"][i]), bottom: 1 }); } },
  sawing: { size: [.36, .14, .13], mid: 1, room: .19, at: [[.06, -.165, 0, 5, "sawg", 3.2]], draw(B) { for (const x of [-.12, .12]) { for (const s of [-1, 1]) { B.bar([x - .03, 0, s * .055], [x + .004, .100, s * .010], .012, K(OLD)); B.bar([x + .03, 0, s * .055], [x - .004, .100, s * .010], .012, K(OLD)); } B.box(x, .094, 0, .030, .018, .130, K("#8a6440")); } for (const [z, c] of [[-.030, "#c79a62"], [.022, "#d3a970"]]) B.box(z * .4, .112, z, .40, .014, .046, { ...K(c), bottom: 1 }); for (let i = 0; i < 7; i++) B.disc(.06 + .03 * Math.sin(i * 2.4), .0014 + i * .0002, .02 + .04 * Math.cos(i * 1.9), .022, 9, { m: M.HAY, c: "#d9b878", ao: 1 }); } },
  boards: { size: [.30, .09, .32], draw(B, k) { for (let i = 0; i < 7; i++) { const x = -.12 + i * .040, h = .24 + .075 * h1(i * 3 + k), z = -.030 + (i % 2) * .012; B.poly([[x - .017, 0, z + .062], [x + .017, 0, z + .062], [x + .017, h, z], [x - .017, h, z]], K(["#c79a62", "#a98556", "#d3a970", "#8a6440"][(i + k) % 4])); B.poly([[x + .017, 0, z + .062], [x + .017, 0, z + .052], [x + .017, h, z - .010], [x + .017, h, z]], K(tone("#a98556", .8))); B.poly([[x - .017, 0, z + .052], [x - .017, 0, z + .062], [x - .017, h, z], [x - .017, h, z - .010]], K(tone("#a98556", .8))); B.poly([[x - .017, h, z], [x + .017, h, z], [x + .017, h, z - .010], [x - .017, h, z - .010]], K("#dcb67c")); } } },
  joinertools: { size: [.34, .03, .25], hung: 1, draw(B) { wall(B, .33, .215, ["saw", "adze", "square", "auger", "hammer", "saw", "adze"]); } },
  newchairs: { size: [.24, .11, .16], draw(B, k) { chair(B, -.055, 0, .005, .25, 1.05, 0, "#c8935a"); chair(B, .060, 0, 0, -.35, 1.05, k % 2, "#b07a44"); } },
  /* the great wheel, turned by hand by a woman who walks to and fro; wool in baskets, cloth in rolls, the tailor's table and the coat on its stand */
  spinwheel: { size: [.34, .12, .23], mid: 1, room: .17, at: [[-.02, -.150, 0, 5, "", 1.7]], draw(B) { const P = K("#8a6440"); B.box(0, .055, 0, .32, .014, .040, { ...P, bottom: 1 }); for (const [x, s] of [[-.13, -1], [-.13, 1], [.14, 0]]) B.bar([x, .056, s * .010], [x + (x < 0 ? -.02 : .02), 0, s * .05], .012, P); B.bar([-.075, .066, -.016], [-.075, .150, -.016], .013, P); B.ring(-.075, .140, .004, .085, .0055, 28, { ...K("#a07a4c"), up: 1, w: .016 }); for (let i = 0; i < 10; i++) { const a = i * PI / 5; B.bar([-.075, .140, .004], [-.075 + Math.sin(a) * .083, .140 + Math.cos(a) * .083, .004], .0045, P); } B.cyl(-.075, .133, .002, .012, .014, 9, P); for (const z of [-.014, .014]) B.bar([.125, .068, z], [.125, .128, z], .008, P); B.bar([.125, .122, -.020], [.125, .122, .056], .0040, { m: M.METAL, c: STEELC }); B.blob(.125, .122, .030, .013, { m: M.CLOTH, c: "#e6dcc4", sq: .9, seed: 2, tiny: 1 }); for (const s of [-1, 1]) B.bar([-.075, .140 + s * .085, .004], [.125, .122 + s * .005, .004], .0012, { m: M.CLOTH, c: "#d8cdb4" }); } },
  wool: { size: [.22, .11, .11], draw(B, k) { for (const [x, z, r, n] of [[-.055, 0, .046, 0], [.050, .006, .042, 1]]) { basket(B, x, z, 0, r, .058, null, n ? "#a37a48" : "#8f6a3e"); for (let i = 0; i < 6; i++) { const a = i * 1.05; B.blob(x + Math.sin(a) * r * .45 * (i > 0), .062 + (i ? 0 : .012), z + Math.cos(a) * r * .45 * (i > 0), .017, { m: M.CLOTH, c: n ? CLOTHS[(i + k) % 6] : ["#e6dcc4", "#d9cdb0"][i % 2], seed: i, tiny: 1 }); } } } },
  bolts: { size: [.26, .12, .17], draw(B, k) { B.box(0, .100, 0, .26, .012, .115, { ...K("#8a6440"), bottom: 1 }); legged(B, .25, .11, .100); let i = k; for (const [y, z] of [[.112, -.030], [.112, .016], [.144, -.008]]) roll(B, 0, y, z, .21, .0195, CLOTHS[i++ % 6]); for (const z of [-.025, .020]) roll(B, 0, .034, z, .20, .0190, CLOTHS[i++ % 6]); B.box(0, .026, 0, .22, .008, .090, { ...K(OLD), bottom: 1 }); } },
  cutting: { size: [.36, .17, .15], mid: 1, room: .19, at: [[0, .150, PI, 5, "shearsg", 1.6]], draw(B, k) { const c = CLOTHS[(k + 1) % 6]; B.box(0, .108, 0, .36, .014, .160, { ...K("#a98556"), bottom: 1 }); legged(B, .34, .14, .108); B.box(-.03, .1222, .004, .24, .0022, .150, { m: M.CLOTH, c, ao: 1 }); B.poly([[-.15, .1220, .0795], [.09, .1220, .0795], [.09, .060, .0835], [-.15, .066, .0835]].reverse(), { m: M.CLOTH, c: tone(c, .92), ao: 1 }); for (const [a, b] of [[[-.09, -.04], [-.04, -.055]], [[-.04, -.055], [.02, -.04]], [[.02, -.04], [.03, .04]], [[.03, .04], [-.09, .045]], [[-.09, .045], [-.09, -.04]]]) B.bar([a[0], .1250, a[1]], [b[0], .1250, b[1]], .0016, { m: M.PLASTER, c: "#f2ecdc" }); roll(B, .145, .122, 0, .030, .014, CLOTHS[(k + 3) % 6]); B.blob(.125, .126, -.055, .008, { m: M.CLOTH, c: "#a8332a", seed: 1, tiny: 1 }); B.bar([.095, .1245, .050], [.150, .1245, .058], .0028, K("#e0c08a")); } },
  coatstand: { size: [.12, .11, .25], room: .13, draw(B, k) { const c = CLOTHS[k % 6], N = 18, at = (y0, y1, r0, r1, o, fold = 0) => { for (let i = 0; i < N; i++) { const P = [[i, y0, r0], [i + 1, y0, r0], [i + 1, y1, r1], [i, y1, r1]].map(([i, y, r], j) => { const A = PI * 2 * i / N, q = r * (1 + (j < 2 ? fold : 0) * Math.cos(A * 6)); return [Math.sin(A) * q * 1.12, y, Math.cos(A) * q * .78]; }); B.poly(P, { ...o, n: [i, i + 1, i + 1, i].map((i) => { const A = PI * 2 * i / N; return [Math.sin(A) * .78, .12, Math.cos(A) * 1.12]; }) }); } }, C = { m: M.CLOTH, c, ao: 1 }; B.bar([0, 0, 0], [0, .08, 0], .012, K(OLD)); for (let i = 0; i < 3; i++) { const a = i * 2.094; B.bar([0, .02, 0], [Math.sin(a) * .045, 0, Math.cos(a) * .045], .009, K(OLD)); }
    at(.055, .125, .048, .031, C, .12); at(.122, .130, .0325, .0325, { m: M.PLANK, c: "#4a2f1b", ao: 1 }); at(.129, .172, .031, .037, C); at(.172, .192, .037, .030, C); at(.192, .203, .030, .013, C); at(.203, .222, .013, .012, { m: M.CLOTH, c: "#cdbb94", ao: 1 }); B.cyl(0, .220, 0, .013, .006, 10, K(OLD)); for (const s of [-1, 1]) { B.bar([s * .036, .186, 0], [s * .050, .120, .008], .015, C); B.ring(s * .050, .120, .008, .0085, .0024, 9, { m: M.CLOTH, c: "#c9a24a" }); } for (let i = 0; i < 5; i++) B.blob(0, .180 - i * .012, .0245 + (i < 3 ? .003 : .001), .0026, { m: M.METAL, c: "#e0b040", seed: i, tiny: 1 }); } },
  /* the tanner: hides stretched in frames to dry, and the beam they are scraped on */
  hide: { size: [.25, .10, .27], mid: 1, room: .11, draw(B, k) { const c = ["#a9825a", "#8a6240", "#c2a27a"][k % 3], P = K("#7f5c39"), z = (y) => .030 - y * .22; for (const s of [-1, 1]) { B.bar([s * .115, 0, z(0)], [s * .115, .262, z(.262)], .013, P); B.bar([s * .115, 0, -.045], [s * .115, .20, z(.20)], .010, P); } for (const y of [.035, .245]) B.bar([-.122, y, z(y)], [.122, y, z(y)], .012, P); const H_ = [[-.070, .062], [-.030, .078], [.030, .078], [.072, .060], [.078, .095], [.060, .125], [.066, .165], [.082, .205], [.052, .214], [.020, .204], [.012, .226], [-.012, .226], [-.022, .204], [-.054, .216], [-.080, .204], [-.066, .165], [-.060, .125], [-.080, .096]]; B.poly(H_.map(([x, y]) => [x, y, z(y) + .004]), { m: M.CLOTH, c, ao: 1 }); B.poly(H_.map(([x, y]) => [x, y, z(y) + .003]).reverse(), { m: M.CLOTH, c: tone(c, 1.18), ao: 1 }); for (const i of [0, 3, 4, 7, 11, 14, 17]) { const [x, y] = H_[i], top = y > .2 ? .245 : null, X = top ? x : Math.sign(x) * .115; B.bar([x, y, z(y) + .004], [X, top || y, z(top || y) + .003], .0022, { m: M.CLOTH, c: "#cdbb94" }); } } },
  beam: { size: [.13, .34, .17], mid: 1, room: .14, at: [[0, .205, PI, 5, "drawknifeg", 1.9]], draw(B) { const n = 7, a = [.090, .165], b = [.150, -.150], r = .046; for (let i = 0; i < n; i++) { const A = -HP + PI * i / n, D = -HP + PI * (i + 1) / n, P = (t, [y, z]) => [Math.sin(t) * r, y + Math.cos(t) * r - r, z]; B.poly([P(A, a), P(D, a), P(D, b), P(A, b)], { ...K("#8a6440"), n: [A, D, D, A].map((t) => [Math.sin(t), Math.cos(t), .15]) }); } for (const s of [-1, 1]) B.bar([s * .028, .105, -.105], [s * .055, 0, -.140], .014, K(OLD)); B.poly([[-.052, .070, .155], [.054, .072, .150], [.050, .128, -.02], [.030, .146, -.10], [-.032, .146, -.10], [-.050, .126, -.02]].map(([x, y, z]) => [x, y + .012 - Math.abs(x) * .35, z]), { m: M.CLOTH, c: "#b48c62", ao: 1 }); for (const s of [-1, 1]) B.bar([s * .02, .06, .15], [s * .03, 0, .160], .012, K(OLD)); } },
  /* the bowyer: bows without a string on their pegs, arrows in a tub */
  bows: { size: [.32, .03, .26], hung: 1, draw(B, k) { for (const y of [.075, .205]) B.box(0, y, .004, .31, .014, .009, K(DARK)); for (let i = 0; i < 6; i++) { const x = -.125 + i * .050, c = ["#b98a4e", "#c9a064", "#8f5f38"][(i + k) % 3], n = 8, L = .115 - .012 * (i % 2), P = (t) => [x + .018 * (1 - t * t) - .010, .145 + t * L, .014 + .004 * (1 - t * t)]; for (let j = 0; j < n; j++) { const a = j / n * 2 - 1, b = (j + 1) / n * 2 - 1; B.bar(P(a), P(b), .0062 - .0022 * Math.abs(a + b) / 2, K(c)); } B.bar(P(-.10), P(.10), .0084, { m: M.CLOTH, c: "#5a3a26" }); if (i % 2) B.bar(P(-.97), P(.97), .0012, { m: M.CLOTH, c: "#e6dcc4" }); } } },
  arrows: { size: [.10, .10, .22], draw(B, k) { cask(B, 0, 0, 0, .042, .085, { open: 1, n: 14 }); for (let i = 0; i < 14; i++) { const a = i * 2.4 + k, q = .026 * Math.sqrt((i + .5) / 14), x = Math.cos(a) * q, z = Math.sin(a) * q, X = x * 1.9, Z = z * 1.9, h = .185 + .018 * h1(i * 3); B.bar([x, .060, z], [X, h, Z], .0030, K("#d8bd8a")); const c = ["#efe8d8", "#a8332a", "#efe8d8", "#3f6b46"][i % 4]; for (const t of [0, 1.05, 2.1]) { const u = Math.cos(t + i) * .0065, v = Math.sin(t + i) * .0065, F = [[X, h - .004, Z], [X + u, h - .008, Z + v], [X + u, h - .026, Z + v], [X * .97, h - .032, Z * .97]]; B.poly(F, { m: M.CLOTH, c, ao: 1 }); B.poly([...F].reverse(), { m: M.CLOTH, c, ao: 1 }); } } } },
  /* the chandler: candles on their rods over the tallow */
  dipping: { size: [.32, .16, .25], mid: 1, room: .17, at: [[0, .175, PI, 5, "ladleg", 1.2]], draw(B) { for (const s of [-1, 1]) for (const q of [-1, 1]) B.box(s * .150, 0, q * .060, .013, .245, .013, K(OLD)); for (const q of [-1, 1]) B.box(0, .225, q * .060, .31, .012, .012, K("#8a6440")); for (let i = 0; i < 5; i++) { const x = -.112 + i * .056; B.bar([x, .240, -.072], [x, .240, .072], .0050, K("#a07a4c")); for (let j = 0; j < 5; j++) { const z = -.050 + j * .025, L = .050 + .012 * h1(i * 5 + j); B.bar([x, .240, z], [x, .222, z], .0012, { m: M.CLOTH, c: "#e6dcc4" }); B.lathe(x, z, [[.0014, .222 - L], [.0050, .226 - L], [.0042, .214], [.0008, .222]], 7, { m: 0, c: i % 2 ? "#efe2bd" : "#f3ecd6", ao: 1 }); } } B.box(0, 0, 0, .25, .060, .100, { ...K("#7f5c39") }); B.box(0, .060, 0, .236, .002, .086, { m: 0, c: "#ecd9a4", ao: 1 }); } },
  wax: { size: [.20, .10, .10], draw(B, k) { for (const [x, y, z] of [[-.055, 0, 0], [.005, 0, .008], [.062, 0, -.004], [-.025, .032, .002], [.035, .032, 0]]) B.lathe(x, z, [[.030, y], [.028, y + .030], [.024, y + .032], [0, y + .032]], 14, { m: 0, c: ["#e0b04a", "#d39a34", "#efcf7a"][(Math.round(x * 50) + k + 9) % 3], ao: 1 }); } },
  /* a copper over a fire of its own, for beer and for dye */
  copper: { size: [.23, .23, .22], mid: 1, room: .17, at: [[0, -.215, 0, 5, "paddleg", 1.3]], draw(B) { stones(B, 0, 0, 0, .21, .075, .21, "#8f8778"); B.poly([[-.034, .004, .1062], [.034, .004, .1062], [.030, .046, .1062], [0, .056, .1062], [-.030, .046, .1062]], { m: M.GLOW, c: "#e8641e", ao: 1 }); const C = { m: M.METAL, c: "#a8623a", ao: 1 }; B.lathe(0, 0, [[.070, .072], [.092, .095], [.100, .140], [.098, .180], [.106, .188], [.106, .194], [.094, .194], [.092, .150]], 24, C); B.disc(0, .166, 0, .094, 24, { m: 0, c: "#a8763a", ao: 1 }); for (let i = 0; i < 9; i++) B.blob(Math.cos(i * 2.4) * .024 * Math.sqrt(i), .166, Math.sin(i * 2.4) * .024 * Math.sqrt(i), .010 + .005 * h1(i), { m: 0, c: "#ecdcae", sq: .3, half: 1, seed: i, tiny: 1 }); for (const s of [-1, 1]) B.ring(s * .108, .160, 0, .016, .0030, 12, { ...C, up: 1 }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; B.blob(Math.cos(a) * .1015, .150, Math.sin(a) * .1015, .0030, { ...C, c: "#c98a5a", seed: i, tiny: 1 }); } B.glow([0, .06, .15], .45, 1); } },
  hops: { size: [.30, .09, .10], draw(B, k) { for (const [x, r, s] of [[-.075, .050, 0], [.062, .056, 1]]) { basket(B, x, 0, 0, r, .062, null, s ? "#a37a48" : "#8f6a3e"); for (let i = 0; i < 9; i++) { const a = i * 2.4 + k, q = r * .72 * Math.sqrt((i + .5) / 9); B.blob(x + Math.cos(a) * q, .064 + .014 * (1 - q / r), Math.sin(a) * q, .013, { m: 0, c: s ? ["#7f9a4a", "#93ad5c", "#6c8a3e"][i % 3] : ["#d8b060", "#c79a4a", "#e2c27a"][i % 3], sq: 1.1, seed: i, facet: 1 }); } } } },
  /* the wine press: two posts, a great screw, a basket of staves, a tub for the must */
  winepress: { size: [.30, .26, .31], mid: 1, room: .16, at: [[-.02, .225, PI, 5, "", 1.1]], draw(B) { const P = K("#7f5c39"); B.box(0, .030, 0, .28, .030, .20, { ...P, bottom: 1 }); for (const s of [-1, 1]) { B.box(s * .118, 0, 0, .030, .285, .036, P); B.box(s * .118, 0, 0, .042, .030, .18, P); } B.box(0, .262, 0, .29, .034, .046, K("#6a472b")); B.lathe(0, 0, [[.066, .060], [.066, .075], [.070, .076], [.070, .062]], 16, { m: M.METAL, c: IRONC, ao: 1 }); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; B.at(Math.sin(a) * .066, .060, Math.cos(a) * .066, a, (B) => B.box(0, 0, 0, .018, .098, .007, { ...K(i % 2 ? "#b0824a" : "#9a6f3e"), bottom: 1 })); } for (const y of [.078, .134]) B.lathe(0, 0, [[.0712, y], [.0712, y + .010]], 20, { m: M.METAL, c: IRONC, ao: 1 }); B.disc(0, .140, 0, .062, 16, { m: 0, c: "#5a2338", ao: 1 }); B.cyl(0, .146, 0, .056, .020, 16, K("#a07a4c")); for (let i = 0; i < 9; i++) B.lathe(0, 0, [[.013, .166 + i * .0115], [.0175, .1705 + i * .0115], [.013, .175 + i * .0115]], 12, K("#c9a064")); B.bar([-.085, .206, .060], [.085, .206, -.060], .011, K("#a07a4c")); B.lathe(0, .115, [[.036, 0], [.040, .038], [.035, .038], [.034, .026]], 14, K("#8a6440")); B.disc(0, .029, .115, .034, 14, { m: 0, c: "#6b1f3a", ao: 1 }); B.box(0, .044, .108, .022, .006, .030, P); } },
  grapes: { size: [.24, .11, .11], draw(B, k) { for (const [x, r, c] of [[-.058, .050, ["#4a2350", "#5e2c60", "#3b1c44"]], [.056, .050, ["#8fa046", "#a5b45a", "#7c8c3a"]]]) { basket(B, x, 0, 0, r, .056, null); for (let i = 0; i < 26; i++) { const a = i * 2.4 + k, q = r * .86 * Math.sqrt((i + .5) / 26); B.blob(x + Math.cos(a) * q, .056 + .020 * (1 - q / r), Math.sin(a) * q, .0088, { m: 0, c: c[i % 3], seed: i, tiny: 1 }); } } } },
  /* the mill: where the flour comes down, the bags that are full, the scales */
  mealbin: { size: [.24, .20, .32], room: .18, at: [[-.02, .185, PI, 5, "", 1.2]], draw(B, k, H) { const P = K("#a98556"); for (const s of [-1, 1]) { B.box(0, 0, s * .085, .24, .085, .010, P); B.box(s * .115, 0, 0, .010, .085, .17, P); } B.box(0, .004, 0, .22, .050, .16, { m: 0, c: "#efe8d6", ao: 1 }); B.lathe(0, -.02, [[.070, .054], [.045, .072], [.016, .088], [0, .092]], 14, { m: 0, c: "#f6f0e2", ao: 1 }); for (const s of [-1, 1]) { B.poly([[s * .022, .135, .002], [s * .022, .135, -.042], [s * .032, H, -.095], [s * .032, H, -.045]], P); B.poly([[s * .022, .135, -.042], [s * .022, .135, .002], [s * .032, H, -.045], [s * .032, H, -.095]], P); } B.poly([[-.022, .135, .002], [.022, .135, .002], [.032, H, -.045], [-.032, H, -.045]], P); B.lathe(0, -.020, [[.024, .148], [.028, .128], [.019, .108], [.022, .098]], 12, { m: M.CLOTH, c: "#d8cdb4", ao: 1 }); for (const s of [-1, 1]) B.bar([s * .105, .08, -.080], [s * .034, H - .01, -.090], .010, K(OLD)); } },
  bags: { size: [.30, .15, .15], draw(B, k) { for (const [x, z, y] of [[-.092, -.012, 0], [0, .006, 0], [.092, -.008, 0], [-.045, -.004, .066], [.048, 0, .066]]) bag(B, x + .003 * (k % 3), z, .92, y, h1(x * 9 + k) * .8 - .4); } },
  scales: { size: [.24, .12, .26], room: .15, draw(B) { B.box(0, 0, 0, .10, .014, .10, K(OLD)); B.bar([0, .010, 0], [0, .250, 0], .013, K("#7f5c39")); B.bar([-.100, .240, .010], [.100, .232, .010], .0070, { m: M.METAL, c: IRONC }); B.blob(0, .254, 0, .009, { m: M.METAL, c: "#b08a3e", seed: 1, tiny: 1 }); for (const [x, y] of [[-.096, .238], [.096, .231]]) { for (let i = 0; i < 3; i++) { const a = i * 2.094; B.bar([x, y, .010], [x + Math.sin(a) * .030, y - .120, .010 + Math.cos(a) * .030], .0016, { m: M.METAL, c: "#8b8278" }); } B.lathe(x, .010, [[0, y - .129], [.024, y - .126], [.034, y - .116], [.031, y - .116], [.022, y - .123], [0, y - .125]], 16, { m: M.METAL, c: "#a8763a", ao: 1 }); } for (const [x, r, h] of [[.090, .010, .020], [.104, .007, .014]]) B.cyl(x, .108, .010, r, h, 9, { m: M.METAL, c: "#4c4744" }); B.blob(-.096, .116, .010, .017, { m: 0, c: "#efe8d6", sq: .5, half: 1, seed: 3, tiny: 1 }); } },
  /* the mews: hawks on their perch, hoods and gloves on the wall. The kennel: hounds asleep in the straw */
  perch: { size: [.30, .09, .24], room: .16, mid: 1, draw(B, k) { for (const s of [-1, 1]) { B.box(s * .120, 0, 0, .040, .012, .090, K(OLD)); B.bar([s * .120, .010, 0], [s * .120, .125, 0], .012, K("#7f5c39")); } B.log([-.140, .128, 0], [.140, .128, 0], .010, K("#8a6440")); B.box(0, .1195, .0105, .20, .018, .0015, { m: M.CLOTH, c: "#6a7a4c", ao: 1 }); hawk(B, -.068, .138, 0, .35, k); hawk(B, .058, .138, 0, -.45, k + 1); for (const x of [-.068, .058]) B.bar([x, .134, .010], [x + .02, .092, .014], .0014, K("#5a3a26")); } },
  hoods: { size: [.26, .03, .25], hung: 1, draw(B, k) { B.box(0, .215, .004, .25, .016, .009, K(DARK)); for (let i = 0; i < 5; i++) { const x = -.10 + i * .05; B.bar([x, .222, 0], [x, .226, .020], .005, K(DARK)); if (i % 2) { B.box(x, .150, .014, .030, .062, .010, { m: M.CLOTH, c: "#7a5636", ao: 1, taper: -.004 }); for (let j = 0; j < 4; j++) B.box(x - .012 + j * .008, .126 + .003 * (j % 3), .014, .0066, .026, .009, { m: M.CLOTH, c: "#86603c", ao: 1 }); } else { B.blob(x, .200, .016, .012, { m: M.CLOTH, c: CLOTHS[(i + k) % 6], seed: i, sq: 1.05 }); B.bar([x, .210, .016], [x, .224, .017], .0030, { m: M.CLOTH, c: "#e0b040" }); } } } },
  houndbed: { size: [.27, .20, .09], room: .11, draw(B, k) { B.box(0, 0, 0, .26, .030, .19, { ...K(OLD) }); B.box(0, .028, 0, .245, .008, .175, { m: M.HAY, c: "#cfae62", ao: 1 }); for (let i = 0; i < 16; i++) { const a = h1(i + k) * 6; B.bar([-.115 + .23 * h1(i * 3), .037, -.08 + .16 * h1(i * 7)], [-.115 + .23 * h1(i * 3) + Math.cos(a) * .03, .041, -.08 + .16 * h1(i * 7) + Math.sin(a) * .03], .0022, { m: M.HAY, c: "#dcc07c" }); } B.bar([.085, .042, .060], [.108, .042, .072], .0055, { m: 0, c: "#ece2cc" }); for (const [x, z] of [[.083, .056], [.080, .063], [.110, .068], [.108, .076]]) B.blob(x, .042, z, .0042, { m: 0, c: "#f2ead8", seed: 1, tiny: 1 }); } },
  leashes: { size: [.24, .03, .25], hung: 1, draw(B) { B.box(0, .215, .004, .23, .016, .009, K(DARK)); for (let i = 0; i < 5; i++) { const x = -.092 + i * .046, c = ["#5a3a26", "#7a5636", "#3b2a1e"][i % 3]; B.bar([x, .222, 0], [x, .226, .018], .005, K(DARK)); if (i % 2) { B.ring(x, .200, .012, .018, .0028, 14, { m: M.CLOTH, c, up: 1 }); B.blob(x, .181, .013, .0034, { m: M.METAL, c: "#e0b040", seed: i, tiny: 1 }); } else for (const s of [-1, 1]) { B.bar([x, .220, .012], [x + s * .009, .160, .012], .0030, { m: M.CLOTH, c }); B.bar([x + s * .009, .160, .012], [x + s * .003, .112 + s * .008, .012], .0030, { m: M.CLOTH, c }); } } } },
  bowls: { size: [.18, .08, .03], draw(B) { for (const [x, c, w] of [[-.045, "#a8663f", 1], [.040, "#8a5a3a", 0]]) { B.lathe(x, 0, [[.026, 0], [.034, .018], [.030, .018], [.024, .006]], 16, { m: 0, win: CLAY, c, ao: 1 }); B.disc(x, w ? .013 : .010, 0, .029, 16, w ? { m: M.WATER, c: "#4d6f7a", ao: 1 } : { m: 0, c: "#6b4a30", ao: 1 }); } B.bar([.078, .005, -.01], [.084, .005, .03], .0060, { m: 0, c: "#ece2cc" }); for (const [x, z] of [[.075, -.012], [.081, -.013], [.082, .033], [.088, .032]]) B.blob(x, .005, z, .0046, { m: 0, c: "#f2ead8", seed: 1, tiny: 1 }); } },
  /* the firehouse: leather buckets in a row, the ladders, the water cart */
  buckets: { size: [.36, .06, .27], hung: 1, draw(B, k) { B.box(0, .250, .004, .35, .016, .009, K(DARK)); for (let i = 0; i < 6; i++) { const x = -.145 + i * .058; B.bar([x, .256, 0], [x, .260, .034], .006, K(DARK)); bucket(B, x, .182, .026, i + k); } } },
  ladders: { size: [.44, .05, .24], hung: 1, draw(B) { for (const [y, z] of [[.115, .010], [.185, .010]]) { for (const x of [-.13, .13]) { B.bar([x, y - .006, -.018], [x, y - .006, z + .022], .009, K(DARK)); B.bar([x, y - .006, z + .022], [x, y + .012, z + .024], .007, K(DARK)); } ladder(B, [-.21, y + .026, z], [.21, y + .026, z], [0, 1, 0], .046, 9); } } },
  watercarts: { size: [.30, .40, .24], mid: 1, room: .12, draw(B) { watercart(B, .3); } },
  hooks: { size: [.20, .06, .33], draw(B) { for (let i = 0; i < 4; i++) { const x = -.066 + i * .044, h = .285 + .012 * (i % 2); B.bar([x, 0, .024], [x, h, -.018], .0085, K(["#a07a4c", "#8a6440"][i % 2])); B.bar([x, h - .01, -.017], [x, h + .020, -.020], .0060, { m: M.METAL, c: IRONC }); B.bar([x, h + .002, -.018], [x + .018, h + .004, -.008], .0050, { m: M.METAL, c: IRONC }); B.bar([x + .018, h + .004, -.008], [x + .020, h - .012, -.004], .0044, { m: M.METAL, c: IRONC }); } B.box(0, .130, -.018, .19, .012, .014, K(DARK)); } },
  /* the works of the great clock, and the bench where a wheel is filed */
  clockwork: { size: [.32, .22, .33], mid: 1, room: .14, at: [[-.02, .185, PI, 5, "", 1.0]], draw(B, k, H) { const I = { m: M.METAL, c: "#3f3b38", ao: 1 }, G = { m: M.METAL, c: "#b08a3e", ao: 1 }; for (const s of [-1, 1]) for (const q of [-1, 1]) { B.box(s * .140, 0, q * .072, .014, .292, .014, I); B.blob(s * .140, .300, q * .072, .010, { ...G, seed: 1, tiny: 1 }); } for (const y of [.030, .280]) { for (const q of [-1, 1]) B.box(0, y, q * .072, .29, .012, .010, I); for (const s of [-1, 1]) B.box(s * .140, y, 0, .010, .012, .15, I); } for (const [x, y, z, R, t, o, a] of [[-.052, .150, .046, .070, 22, G, 0], [.052, .118, .036, .044, 14, I, .2], [.046, .212, .046, .046, 15, G, .1], [-.044, .228, .010, .030, 11, I, .3]]) { cog(B, x, y, z, R, t, o, a); B.bar([x, y, -.074], [x, y, .074], .008, I); } B.log([-.052, .150, -.055], [-.052, .150, .020], .026, K("#8a6440")); for (let i = 0; i < 6; i++) B.ring(-.052, .150, -.046 + i * .010, .0275, .0024, 14, { m: M.CLOTH, c: "#cdb88a", up: 1 }); B.bar([-.078, .150, -.030], [-.078, .062, -.030], .0030, { m: M.CLOTH, c: "#cdb88a" }); B.cyl(-.078, .034, -.030, .016, .030, 12, { m: M.METAL, c: "#6a6660" }); B.bar([.10, .292, 0], [.10, Math.min(H, .40), 0], .005, I); B.bar([.02, .314, 0], [.18, .314, 0], .0050, I); for (const x of [.03, .17]) B.cyl(x, .298, 0, .008, .014, 9, { m: M.METAL, c: "#6a6660" }); } },
  gearbench: { size: [.32, .15, .16], room: .18, at: [[.02, .140, PI, 5, "", 2.2]], draw(B) { B.box(0, .106, 0, .32, .018, .145, { ...K("#94693f"), bottom: 1 }); legged(B, .30, .125, .106); const G = { m: M.METAL, c: "#b08a3e", ao: 1 }; for (const [x, z, R] of [[-.095, 0, .040], [.105, -.022, .024]]) { B.ring(x, .1275, z, R * .9, R * .10, 24, G); for (let i = 0; i < 5; i++) { const a = i * PI * .4; B.bar([x, .1275, z], [x + Math.cos(a) * R * .9, .1275, z + Math.sin(a) * R * .9], R * .11, G); } for (let i = 0; i < 16; i++) { const a = i * PI / 8; B.bar([x + Math.cos(a) * R * .95, .1275, z + Math.sin(a) * R * .95], [x + Math.cos(a) * R * 1.13, .1275, z + Math.sin(a) * R * 1.13], R * .12, G); } } for (let i = 0; i < 5; i++) { B.bar([-.02 + i * .013, .1258, -.050], [-.018 + i * .013, .1258, -.012], .0036, { m: M.METAL, c: STEELC }); B.bar([-.018 + i * .013, .1258, -.012], [-.0175 + i * .013, .1258, .006], .0060, K("#a07a4c")); } B.box(.045, .124, .040, .030, .018, .022, { m: M.METAL, c: "#4c4744", ao: 1 }); } },
  /* the lighthouse: jars of oil, rope, a chart under a stone */
  oiljars: { size: [.30, .12, .15], draw(B, k) { for (const [x, z, s] of [[-.100, 0, 1], [-.030, .012, .82], [.040, -.006, 1.06], [.108, .008, .78]]) { B.lathe(x, z, [[.022 * s, 0], [.036 * s, .040 * s], [.038 * s, .070 * s], [.024 * s, .105 * s], [.016 * s, .112 * s], [.020 * s, .124 * s], [.014 * s, .124 * s], [.012 * s, .110 * s]], 16, { m: 0, win: CLAY, c: ["#a8663f", "#93553a", "#b8784c"][(Math.round(x * 40) + k + 9) % 3], ao: 1 }); B.cyl(x, .118 * s, z, .012 * s, .010, 10, K("#c9a064")); } } },
  ropes: { size: [.24, .12, .10], draw(B, k) { coil(B, -.060, 0, 0, .052, k, undefined, 4); coil(B, .058, 0, .006, .042, k + 1, undefined, 3); } },
  chart: { size: [.28, .16, .15], room: .18, at: [[0, .145, PI, 5, "", .9]], draw(B) { B.box(0, .106, 0, .28, .014, .155, { ...K("#94693f"), bottom: 1 }); legged(B, .26, .135, .106); B.box(0, .1202, .004, .19, .0012, .115, { m: 0, c: "#ecdfbe", ao: 1 }); for (const [a, b] of [[[-.08, -.03], [-.03, -.045]], [[-.03, -.045], [.02, -.02]], [[.02, -.02], [.035, .03]], [[.035, .03], [.08, .045]]]) B.bar([a[0], .1216, a[1]], [b[0], .1216, b[1]], .0014, { m: 0, c: "#7a5a3c" }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; B.bar([-.050, .1216, .032], [-.050 + Math.cos(a) * .017, .1216, .032 + Math.sin(a) * .017], .0010, { m: 0, c: i % 2 ? "#a8332a" : "#2f4a72" }); } B.log([-.120, .126, .02], [-.030, .126, .058], .0055, { m: 0, c: "#e6d8b4", end: "#c9b98e" }); for (const [x, z] of [[.088, -.045], [-.088, -.044]]) B.blob(x, .122, z, .008, { m: M.ROCK, c: "#8d8778", sq: .7, half: 1, seed: 2 }); for (const s of [-1, 1]) B.bar([.05, .1225, -.01], [.05 + s * .012, .1225, .030], .0022, { m: M.METAL, c: "#b08a3e" }); } },
  /* the miner's: ore in baskets, picks on the wall */
  ore: { size: [.26, .12, .11], draw(B, k) { for (const [x, r, c] of [[-.062, .052, ["#6b5a4c", "#7a4a36", "#57504a"]], [.060, .052, ["#5b5650", "#8a7a5c", "#4a4641"]]]) { basket(B, x, 0, 0, r, .058, null, "#7f5f3a"); for (let i = 0; i < 12; i++) { const a = i * 2.4 + k, q = r * .74 * Math.sqrt((i + .5) / 12); B.blob(x + Math.cos(a) * q, .058 + .020 * (1 - q / r), Math.sin(a) * q, .0145, { m: 0, c: c[i % 3], seed: i * 3 + k, facet: 1, sq: .9 }); if (i % 4 === 0) B.blob(x + Math.cos(a) * q, .070 + .018 * (1 - q / r), Math.sin(a) * q, .0040, { m: M.METAL, c: "#d9a24a", seed: i, facet: 1 }); } } } },
  picks: { size: [.30, .04, .26], hung: 1, draw(B) { B.box(0, .222, .004, .29, .016, .009, K(DARK)); for (let i = 0; i < 4; i++) { const x = -.108 + i * .072; B.bar([x, .228, 0], [x, .232, .022], .006, K(DARK)); B.bar([x, .226, .014], [x, .100, .014], .0082, K(i % 2 ? "#a07a4c" : "#8a6440")); if (i % 2) { B.box(x, .102, .014, .034, .010, .006, { m: M.METAL, c: STEELC, ao: 1 }); B.box(x, .070, .014, .034, .034, .0050, { m: M.METAL, c: STEELC, ao: 1 }); } else { B.bar([x - .036, .206, .014], [x, .218, .014], .0066, { m: M.METAL, c: IRONC }); B.bar([x, .218, .014], [x + .036, .206, .014], .0066, { m: M.METAL, c: IRONC }); } } } },
  /* herbs and hams under the beams, along the wall: a man walks under nothing that hangs lower than his head */
  herbsup: { size: [.28, .06, .30], hung: 1, low: .205, draw(B, k, H) { B.bar([-.14, H - .036, 0], [.14, H - .036, 0], .0070, K("#a07a4c")); for (const x of [-.12, .12]) B.bar([x, H - .036, 0], [x, H, 0], .0030, { m: M.CLOTH, c: "#cdb88a" }); for (let i = 0; i < 4; i++) bundle(B, -.099 + i * .066, H - .034, (i % 2) * .006, i + k, .56); } },
  hams: { size: [.30, .06, .30], hung: 1, low: .215, draw(B, k, H) { B.bar([-.15, H - .030, 0], [.15, H - .030, 0], .0080, K(DARK)); for (const x of [-.13, .13]) B.bar([x, H - .030, 0], [x, H, 0], .0050, { m: M.METAL, c: IRONC }); for (let i = 0; i < 4; i++) { const x = -.108 + i * .072; if (i % 2) { for (let j = 0; j < 4; j++) B.blob(x, H - .052 - j * .016, 0, .0085, { m: 0, c: "#8a3f2a", sq: 1.15, seed: j, tiny: 1 }); B.bar([x, H - .030, 0], [x, H - .046, 0], .0018, { m: M.CLOTH, c: "#e6dcc4" }); } else ham(B, x, H - .030, 0, .62, i + k, i); } } },
  mortar: { size: [.26, .14, .16], room: .18, at: [[-.03, .135, PI, 5, "pestleg", 2.2]], draw(B, k) { B.box(0, .106, 0, .26, .014, .130, { ...K("#94693f"), bottom: 1 }); legged(B, .24, .11, .106); B.lathe(-.030, .020, [[.016, .120], [.020, .124], [.026, .148], [.022, .148], [.015, .128], [0, .127]], 16, { m: M.MARBLE, c: "#cfc8b8", ao: 1 }); for (const [x, z, s, i] of [[.045, -.030, .045, 0], [.078, -.026, .038, 1], [.106, -.032, .048, 2]]) flask(B, x, .120, z, s, ["#5f8f86", "#a8663f", "#7a5a8a"][(i + k) % 3]); jar(B, -.095, .120, -.026, .046); for (let i = 0; i < 5; i++) B.blob(.060 + i * .010, .122, .030 + .006 * (i % 2), .0075, { m: 0, c: ["#5f8f45", "#7a5a8a", "#8a9a4c"][(i + k) % 3], sq: .5, seed: i, tiny: 1 }); } },
  /* the hunter's wall; loaves; saddles; a butt to shoot at; masks for the players */
  antlers: { size: [.24, .06, .30], hung: 1, draw(B) { B.box(0, .150, .006, .060, .072, .010, { ...K("#6a472b"), taper: .006 }); B.blob(0, .176, .020, .014, { m: 0, c: "#e6dcc4", sq: 1.25, seed: 1 }); for (const s of [-1, 1]) { const A = [[.008, .190, .020], [.040, .214, .030], [.066, .248, .026], [.070, .290, .020]].map(([x, y, z]) => [x * s, y, z]), c = { m: 0, c: "#a98e68" }; for (let i = 0; i < 3; i++) B.bar(A[i], A[i + 1], .0070 - i * .0015, c); for (const [p, q] of [[[.024, .202, .026], [.032, .232, .040]], [[.052, .230, .028], [.040, .262, .036]], [[.066, .250, .026], [.092, .272, .030]]]) B.bar([p[0] * s, p[1], p[2]], [q[0] * s, q[1], q[2]], .0042, c); } } },
  loaves: { size: [.26, .06, .26], hung: 1, draw(B, k) { for (const y of [.130, .190]) { B.box(0, y, .012, .25, .008, .055, K("#8a6440")); for (const s of [-1, 1]) B.bar([s * .100, y - .026, -.008], [s * .100, y, .032], .006, K(DARK)); for (let i = 0; i < 5; i++) { const x = -.098 + i * .049; B.blob(x, y + .008, .014, i % 2 ? .019 : .022, { m: 0, win: CRUST, c: ["#c98f4a", "#b0742f", "#d9a65c"][(i + k + (y > .15)) % 3], sq: .72, half: 1, bump: .05, seed: i + k }); } } B.bar([.115, .02, .030], [.100, .255, .004], .0072, K("#a07a4c")); B.box(.1155, .004, .032, .050, .060, .006, K("#b98f5c")); } },
  tack: { size: [.30, .10, .26], hung: 1, draw(B, k) { B.box(0, .225, .004, .29, .016, .009, K(DARK)); for (const x of [-.080, .080]) { B.log([x, .150, -.004], [x, .150, .075], .012, K("#7f5c39")); const c = x < 0 ? "#7a4a2c" : "#5a3a26"; for (const s of [-1, 1]) { B.poly([[x, .166, .010], [x, .166, .072], [x + s * .034, .120, .066], [x + s * .034, .120, .016]].map((p) => p), { m: M.CLOTH, c, ao: 1 }); B.poly([[x, .166, .072], [x, .166, .010], [x + s * .034, .120, .016], [x + s * .034, .120, .066]], { m: M.CLOTH, c, ao: 1 }); B.bar([x + s * .034, .122, .042], [x + s * .036, .075, .042], .0036, { m: M.CLOTH, c }); B.ring(x + s * .036, .066, .042, .009, .0022, 10, { m: M.METAL, c: STEELC, up: 1 }); } B.box(x, .163, .040, .024, .008, .060, { m: M.CLOTH, c: tone(c, 1.15), ao: 1 }); B.box(x, .166, .070, .022, .018, .008, { m: M.CLOTH, c, ao: 1 }); } B.ring(0, .190, .012, .026, .0032, 16, { m: M.CLOTH, c: CLOTHS[k % 6], up: 1 }); for (const s of [-1, 1]) B.bar([s * .020, .172, .012], [s * .012, .110, .012], .0032, { m: M.CLOTH, c: "#5a3a26" }); } },
  butt: { size: [.25, .13, .30], room: .20, draw(B, k) { for (const [x, z] of [[-.075, .045], [.075, .045], [0, -.058]]) B.bar([x, 0, z], [x * .5, .270, -.012], .011, K(OLD)); const at = [0, .165, .018]; B.at(...at, 0, (B) => { const ring = (r0, r1, z, c, m = 0) => { for (let i = 0; i < 24; i++) { const a = PI * 2 * i / 24, b = PI * 2 * (i + 1) / 24, P = (r, t) => [Math.sin(t) * r, Math.cos(t) * r, z]; B.poly([P(r0, b), P(r1, b), P(r1, a), P(r0, a)], { m, c, ao: 1, n: Array(4).fill([0, 0, 1]) }); } }; for (let i = 0; i < 24; i++) { const a = PI * 2 * i / 24, b = PI * 2 * (i + 1) / 24, P = (t, z) => [Math.sin(t) * .105, Math.cos(t) * .105, z]; B.poly([P(b, -.026), P(b, .014), P(a, .014), P(a, -.026)].reverse(), { m: M.HAY, c: "#cfae62", ao: 1 }); } ring(.080, .105, .0142, "#d9c48c", M.HAY); ring(.055, .080, .0144, "#efe6d0"); ring(.028, .055, .0146, "#2f4a72"); ring(.001, .028, .0148, "#a8332a"); for (let i = 0; i < 4; i++) { const a = i * 2.1 + k, r = .018 + .020 * i, x = Math.cos(a) * r, y = Math.sin(a) * r; B.bar([x, y, .010], [x * 1.05, y + .010, .090], .0030, K("#d8bd8a")); B.bar([x * 1.045, y + .009, .078], [x * 1.05, y + .010, .092], .0080, { m: M.CLOTH, c: i % 2 ? "#efe8d8" : "#3f6b46" }); } }); } },
  masks: { size: [.32, .04, .26], hung: 1, draw(B, k) { B.box(0, .232, .004, .31, .014, .009, K(DARK)); for (let i = 0; i < 4; i++) { const x = -.114 + i * .076, c = ["#d9c28a", "#a8332a", "#e9e2d0", "#3f6b46"][(i + k) % 4]; B.at(x, .185, .006, 0, (B) => { B.lathe(0, 0, [[0, -.036], [.018, -.026], [.028, 0], [.026, .020], [.012, .034], [0, .036]], 14, { m: 0, c, ao: 1 }); for (const s of [-1, 1]) { B.blob(s * .011, .008, .0245, .0048, { m: 0, c: "#17120f", sq: .7, seed: 1, tiny: 1 }); B.bar([s * .004, .018 + (i % 2 ? .004 : 0), .0255], [s * .018, .018 + (i % 2 ? 0 : .005), .0215], .0026, { m: 0, c: "#3a2a1c" }); } const u = i % 2 ? -1 : 1; for (const s of [-1, 1]) B.bar([0, -.016 - u * .003, .0275], [s * .012, -.016 + u * .004, .0235], .0034, { m: 0, c: "#5a1f1a" }); B.blob(0, -.002, .029, .0050, { m: 0, c: tone(c, .92), sq: 1.2, seed: 2, tiny: 1 }); }); B.bar([x, .222, .008], [x, .238, .006], .0016, { m: M.CLOTH, c: "#a8332a" }); } } },
};
/* which trade has what; the first that is wanted comes first, and what doesn't fit is left out */
const HOLDS = new Set(["tavern", "inn", "theater", "range", "healer"]); /* where nothing of the house's own goes for them */
export const CRAFTS = {
  smithy: [["smithfire2", "smithfire"], "anvil", "smithtools", "trough", "ingots"], forge: ["smithfire", "anvil", "ingots", "smithtools", "trough", "ingots"], goldsmith: ["goldfire", "goldbench", "goldshelf", "goldshelf"],
  cooper: ["raising", "shavehorse", "hoops", "staves", "joinertools"], joiner: ["workbench", "sawing", "joinertools", "boards", "newchairs"], workshop: ["workbench", "joinertools", "boards", "sawing"], lumber: ["boards", "joinertools"],
  weaver: ["spinwheel", "wool", "bolts", "wool", "spinwheel", "bolts"], tailor: ["cutting", "coatstand", "bolts", "coatstand"], tannery: ["beam", "hide", "hide", "hide"], bowyer: ["shavehorse", "bows", "arrows", "bows", "arrows"], chandler: ["dipping", "wax", "herbsup", "wax"],
  brewery: ["copper", "hops", "hops"], winery: ["winepress", "grapes", "grapes"], windmill: ["mealbin", "bags", "scales"], bakery: ["loaves"], falconry: ["perch", "perch", "hoods", "hoods"], kennels: ["houndbed", "houndbed", "bowls", "leashes", "houndbed"],
  firehouse: ["watercarts", "buckets", "ladders", "hooks", "buckets"], clocktower: ["clockwork", "gearbench", "ropes"], lighthouse: ["oiljars", "chart", "ropes"], mine: ["ore", "picks", "ore"], apothecary: ["mortar", "herbsup", "herbsup"], healer: ["herbsup", "mortar", "herbsup"],
  hunter: ["antlers", "bows"], forester: ["antlers", "hide", "bows"], tavern: ["hams"], inn: ["hams"], stable: ["tack", "tack"], range: ["butt", "bows", "arrows", "butt"], theater: ["coatstand", "masks", "coatstand", "masks"], dyehouse: ["copper", "bolts"], school: [],
};

/* ---------- a floor to stand in ---------- */
/* What is behind the door of a building: one floor of it at eye level. mesh: everything there is to see; rooms: where he may be;
   doors, ways, windows: the holes in its walls, each with the way it looks (nx, nz: outward); H: how high the ceiling is */
export class Floor {
  /* I: what inside.js says of the building; S: what survey() found; f: which floor */
  /* slow: it is made in steps (work.next()), for somebody who has a frame to draw in between */
  /* below: the stairs that come up to it, a flight of the floor under it */
  constructor(I, S, f = 0, slow = false, below = null) { this.work = this.steps(I, S, f, below); if (!slow) while (!this.work.next().done); }
  *steps(I, S, f, below) {
    /* a house with a floor plan: its rooms, doors and stairs are read there, not out of the drawing (walkplan.js) */ if (I.plan) { yield* floorFrom(this, I, S, f); return; }
    const q = hear(I, f); yield; this.f = f; this.y = q.y; /* a low hut has nothing over it but its roof: there he may stand up straight */ this.H = Math.max(I.storey - .016, f + 1 < I.floors ? 0 : .30); this.S = S; this.uses = q.uses; this.mesh = q.mesh; this.loft = new Mesh(0); this.doors = []; this.ways = []; this.windows = [];
    /* the rooms over it: where there is none there is the roof */ const over = f + 1 < I.floors ? hear(I, f + 1, true).rooms : [], under = (r) => { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return over.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); };
    
    /* a church is as high as its upper windows, not as the storey of a house */ for (const r of q.rooms) { r.H = this.H; if (I.floors === 1 && !r.round) for (const w of S.windows) if (w.stained) { const e = sideOf(w.nx, w.nz), [u, off] = along(r, e, w.x, w.z); if (Math.abs(off) < .10 && Math.abs(u) < lenOf(r, e) / 2 - .04) r.H = Math.max(r.H, w.y + w.h + .05 - this.y); } /* the walls of a church are limewashed over the stone, with red lines painted on: white takes the light in */ r.lime = I.floors === 1 && !r.round && r.wall.m !== M.PLASTER && S.windows.some((w) => w.stained); }
    /* what was its door in the drawing leads into the aisle that was built on later */ for (const r of q.rooms) if (r.H > this.H + .1) r.doors = r.doors.filter((d) => { const [x, z] = spot(r, d.s, d.u, -.07); return d.way || !q.rooms.some((o) => o !== r && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); });
    /* the drawn stairs and the painted way down make room for real ones */ const B = q.mesh, spots = []; for (let k = B.pieces.length - 1; k >= 0; k--) { const e = B.pieces[k]; if (e[3] && e[1] > e[0]) { spots.push([e[2], e[3] === "stairs" ? 0 : 1]); drop(B, k); } } spots.sort((a, b) => a[1] - b[1]); this.down = below; this.up = null; this.lid = new Mesh(0);
    yield; this.cover = new Cover(B, q.y); if (offWall(B, q, this.cover)) { yield; this.cover = new Cover(B, q.y); } const at0 = (T, u0, u1, v0, v1) => plot({ x: T.x, z: T.z, a: Math.atan2(T.s, T.c) }, u0, u1, v0, v1), mine = below ? [plot(below, below.hole - .02, below.L / 2 + FOOT)] : [], keep = [...mine, ...(over.length && spots[0] ? [at0(spots[0][0], -.24, .24, -.06, .06)] : [])]; for (const k of keep) this.cover.take(k);
    this.rooms = join(q.rooms, S, this.cover, !f); this.rooms.forEach((r) => this.depth(r)); this.left = shutOut(B, this.rooms);
    if (over.length) { if (keep.length) this.cover = new Cover(B, q.y); const shun = B.fires.map(({ T }) => at0(T, -.17, .17, -.09, .22)); if (below) { const w = WIDE / 2; shun.push(plot(below, below.hole - .13, below.L / 2 + .15, below.side > 0 ? -w : -w - .13, below.side > 0 ? w + .13 : w)); } yield; this.up = flight(this.rooms, over, q.y, this.H, I.storey, spots, shun, this.cover); if (this.up) mine.push(plot(this.up, -this.up.L / 2 - FOOT * .8, this.up.L / 2)); }
    /* nothing stands where one goes up or comes out */ for (let k = B.pieces.length - 1; k >= 0; k--) { const e = B.pieces[k]; if (e[1] <= e[0]) continue; const w = spread(B, e); if (w[4] > q.y + .012 && mine.some((m) => meet(m, w))) { drop(B, k); this.left++; } }
    this.left += clearWays(B, this.rooms, q.y); if (stools(B, q, mine) || this.left || keep.length) { yield; this.cover = new Cover(B, q.y); }
    /* the tools of the trade */ const own = !f && CRAFTS[I.type], extra = []; if (own) { this.type = I.type; this.kit = []; this.bores = new Map(this.rooms.map((r) => [r, r.round ? [[], [], [], []] : [0, 1, 2, 3].map((s) => this.holes(r, s))])); this.gone = 0; for (const names of own) for (const name of [names].flat()) { yield; if (this.equip(name, [...mine, ...keep], extra)) break; } delete this.bores; if (this.kit.length) { yield; this.cover = new Cover(B, q.y); } }

    yield; yield* this.finish();
    const done = []; for (const r of this.rooms) { yield; r.flat = under(r) || !!I.say; r.at = done.length; this.depth(r); if (r.round) this.tower(r); else this.room(r); 
      /* what is under the roof is drawn by itself: from the street it isn't shown, since the real roof may lie lower there */ if (r.flat) this.ceiling(r, done.filter((o) => !o.round)); else { const B = this.mesh; this.mesh = this.loft; this.ceiling(r, done.filter((o) => !o.round)); this.mesh = B; } done.push(r); }
    /* the places where somebody sits, lies or works, as far as what he does it at is still there and he has the room for it */
    { const C = this.cover, near = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (C.at(x + i * r, z + j * r)) return true; return false; }; this.uses = this.uses.map((u) => { const o = [...u.slice(0, 6)]; /* the chimney comes down before his face here: whoever cooks stands a hand further back */ if (o[5] === "cook") for (const d of [.05, .03]) { const x = o[0] - Math.sin(o[2]) * d, z = o[1] - Math.cos(o[2]) * d; if (!C.at(x, z)) { o[0] = x; o[1] = z; break; } } return o; }).filter(([x, z, a, act]) => this.rooms.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) && !mine.some(([a0, a1, b0, b1]) => x > a0 - .06 && x < a1 + .06 && z > b0 - .06 && z < b1 + .06) && (act === 9 || act === 10 ? near(x, z, .02) : !C.at(x, z) && this.rooms.some((r) => { const t = r.to || r.t; return r.round ? hyp(x - (r.x0 + r.x1) / 2, z - (r.z0 + r.z1) / 2) < r.round - .08 : x > r.x0 + t[3] + .03 && x < r.x1 - t[1] - .03 && z > r.z0 + t[2] + .03 && z < r.z1 - t[0] - .03; }) && near(x + Math.sin(a) * .11, z + Math.cos(a) * .11, .03))); this.uses.unshift(...extra); }
    this.ups = this.up ? [this.up] : []; this.downs = this.down ? [this.down] : []; if (this.up || this.down) { yield; this.stairs(); }
  }
  /* one piece of the trade's own, where there is room for it and a way round it: against a wall, or free in the room beside the piece it belongs to. ways: ground that has to stay open. True if it was put there */
  equip(name, ways, extra) {
    /* what the house has besides may go when there is no room otherwise: a bed first, since there are more upstairs, then a chest or crates, the desk last; three things at the most, and never what is worked at */
    const loose = new Map(), cost = [], most = HOLDS.has(this.type) ? 0 : Math.min(3 - this.gone, this.kit.length < 2 ? 2 : 1); if (most > 0) this.mesh.pieces.forEach((e, i) => { if (e[1] <= e[0] || e[3] || this.kit.some((q) => q.piece === i)) return; const q = spread(this.mesh, e), g = .02, mine_ = this.uses.filter((u) => u[0] > q[0] - .13 && u[0] < q[1] + .13 && u[1] > q[2] - .13 && u[1] < q[3] + .13); if (q[4] < this.y + .04 || q[1] - q[0] > .5 || q[3] - q[2] > .5 || mine_.some((u) => u[5] === "work" || u[5] === "serve" || u[5] === "cook")) return; cost[i] = mine_.some((u) => u[5] === "sleep") ? .12 : mine_.length ? .8 : .4; for (let x = q[0] - g; x <= q[1] + g; x += .014) for (let z = q[2] - g; z <= q[3] + g; z += .014) { const k = this.cover.key(x, z); if (!loose.has(k)) loose.set(k, i); } });
    const c = CRAFT[name], [w, d, h] = c.size, B = this.mesh, y = this.y, C = this.cover, half = .5, by = c.near && this.kit.find((e) => e.name.startsWith(c.near)), id = this.kit.length, doors = this.rooms.flatMap((r) => (r.round ? r.doors.map((d) => [...spot(r, d.s ?? 0, d.u, .05), d.w / 2]) : [0, 1, 2, 3].flatMap((s) => this.bores.get(r)[s].filter((q) => q[4] !== "window").map((q) => [...spot(r, s, (q[0] + q[1]) / 2, .05), (q[1] - q[0]) / 2])))); let best = null, top = -9, away;
    const taken = this.uses.filter((u) => u[5] !== "sleep" || most < 1).concat(extra), may = (k) => { const i = loose.get(k); if (i === undefined) return false; away.add(i); return away.size <= most; }, look = (r, x, z, a, wall) => {
      away = new Set(); const co = Math.cos(a), si = Math.sin(a), at = (u, v) => [x + u * co + v * si, z - u * si + v * co], to = (X, Z) => { const p = X - x, q = Z - z; return [p * co - q * si, p * si + q * co]; }, m = c.hung ? .01 : .105, back = wall ? 0 : m, front = c.room || (c.hung ? .02 : .13), t = r.to || r.t, X0 = (r.x0 + r.x1) / 2, Z0 = (r.z0 + r.z1) / 2, out = (X, Z, g = 0) => (r.round ? hyp(X - X0, Z - Z0) > r.round - .045 - g : X < r.x0 + t[3] + g || X > r.x1 - t[1] - g || Z < r.z0 + t[2] + g || Z > r.z1 - t[0] - g);
      for (const [X, Z, , wide] of doors) { const [u, v] = to(X, Z), n = hyp(Math.max(0, Math.abs(u) - w / 2), Math.max(0, Math.abs(v) - d / 2)); if (n < .13 + wide * half) return -9; }
      for (const [X, Z] of taken) { const [u, v] = to(X, Z); if (Math.abs(u) < w / 2 + .05 && Math.abs(v) < d / 2 + .05) return -9; }
      const nu = Math.ceil((w + 2 * m) / .03), v0 = -d / 2 - back, v1 = d / 2 + front, nv = Math.ceil((v1 - v0) / .03); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = -w / 2 - m + (w + 2 * m) * i / nu, v = v0 + (v1 - v0) * j / nv, [X, Z] = at(u, v), body = Math.abs(u) <= w / 2 + .001 && Math.abs(v) <= d / 2 + .001; if (out(X, Z)) { if (body && (!wall || v > -d / 2 + .004) || !wall && !c.near && v > -d / 2 && v < d / 2) return -9; continue; } if (c.hung) { /* over a chest, but not over a shelf */ if (body && C.tall(X, Z)) return -9; } else if (C.at(X, Z) && !may(C.key(X, Z))) return -9; if (body && ways.some(([a0, a1, b0, b1]) => X > a0 - .02 && X < a1 + .02 && Z > b0 - .02 && Z < b1 + .02)) return -9; }
      for (const [ux, uz] of c.at || []) { const [X, Z] = at(ux, uz); if (C.at(X, Z) && !may(C.key(X, Z)) || out(X, Z, .04) || ways.some(([a0, a1, b0, b1]) => X > a0 - .06 && X < a1 + .06 && Z > b0 - .06 && Z < b1 + .06) || taken.some((q) => hyp(q[0] - X, q[1] - Z) < .15)) return -9; }
      const far = doors.reduce((n, [X, Z]) => Math.min(n, hyp(X - x, Z - z)), 9), lost = [...away].reduce((n, i) => n + cost[i], 0); return -lost + (by ? 3 - Math.abs(hyp(by.x - x, by.z - z) - .36) * 2 : Math.min(far, 1.1) + .15 * h1(x * 7 + z * 3 + id) - (wall ? 0 : .6 * hyp(x - (r.x0 + r.x1) / 2, z - (r.z0 + r.z1) / 2))); };
    for (const r of this.rooms) { const t = r.to || r.t; if (r.round && !c.mid) { if (c.hung) continue; /* in a round tower with its back to the wall */ for (let i = 0; i < 40; i++) { const a = PI * i / 20, q = Math.sqrt(Math.max(0, (r.round - .05) ** 2 - w * w / 4)) - d / 2, x = (r.x0 + r.x1) / 2 - Math.sin(a) * q, z = (r.z0 + r.z1) / 2 - Math.cos(a) * q, v = look(r, x, z, a, true); if (v > top) { top = v; best = [x, z, a, away]; } } } else if (c.mid) { for (let x = r.x0 + t[3] + d / 2 + .10; x < r.x1 - t[1] - d / 2 - .09; x += .06) for (let z = r.z0 + t[2] + d / 2 + .10; z < r.z1 - t[0] - d / 2 - .09; z += .06) for (const a of [0, HP, PI, -HP]) { const v = look(r, x, z, a, false); if (v > top) { top = v; best = [x, z, a, away]; } } }
      else for (let s = 0; s < 4; s++) { const L = lenOf(r, s) / 2, holes = this.bores.get(r)[s], a0 = -L + t[(s + 1) % 4] + w / 2 + .008, a1 = L - t[(s + 3) % 4] - w / 2 - .008; if (r.part[s]) continue; for (let i = 0, n = Math.floor((a1 - a0) / .04); i <= n; i++) { const u = a0 + (n ? (a1 - a0) * i / n : 0); if (holes.some((q) => q[0] < u + w / 2 + .015 && q[1] > u - w / 2 - .015 && (q[4] !== "window" || /* a bench may stand under it, and herbs may hang over it */ q[2] < h - .07 && q[3] > (c.low || 0) + .025))) continue; const [x, z, a] = spot(r, s, u, t[s] + d / 2 + .004), v = look(r, x, z, a, true); if (v > top) { top = v; best = [x, z, a, away]; } } } }
    if (!best) return false; const [x, z, a, less] = best, co = Math.cos(a), si = Math.sin(a), k = Math.floor(h1(x * 31 + z * 17 + id) * 60);
    for (const i of less) { const q = spread(B, B.pieces[i]), in_ = (X, Z, g = .005) => X > q[0] - g && X < q[1] + g && Z > q[2] - g && Z < q[3] + g; drop(B, i); this.gone++; B.wicks = B.wicks.filter((v) => !in_(v[0], v[2])); /* and the stool that stood before it */ this.uses = this.uses.filter((u) => { if (!in_(u[0], u[1], u[5] === "sleep" ? .02 : .13)) return true; if (u[3] === 10) B.pieces.forEach((e, j) => { if (e[1] <= e[0] || e[3]) return; const w = spread(B, e); if (w[1] - w[0] < .10 && w[3] - w[2] < .10 && w[4] < y + .10 && hyp((w[0] + w[1]) / 2 - u[0], (w[2] + w[3]) / 2 - u[1]) < .05) drop(B, j); }); return false; }); }
    if (less.size) this.cover = new Cover(B, y); const N = this.cover; B.plain++; B.at(x, y, z, a, () => c.draw(B, k, this.H)); B.plain--; this.kit.push({ name, x, z, a, piece: B.pieces.length - 1 }); for (let u = -w / 2; u <= w / 2 + .001; u += .012) for (let v = -d / 2; v <= d / 2 + .001; v += .012) { const X = x + u * co + v * si, Z = z - u * si + v * co, q = N.key(X, Z); if (!c.hung) N.on.add(q); if (h > .19) N.high.add(q); }
    for (const [ux, uz, ua, act, gear, pace] of c.at || []) extra.push([x + ux * co + uz * si, z - ux * si + uz * co, a + ua, act, y, "work", gear, pace]); return true;
  }
  /* what a man who stands here sees and one who looks in from above doesn't: a breast of stone from the mantel up to the ceiling, a candle on every table, and in a room without either a lantern under the beams. Then the mesh draws like any other */
  *finish() {
    const B = this.mesh, H = this.H, kept = (T) => B.pieces.some((q) => q[1] > q[0] && q[2] === T), as = (T, fn) => { const o = B.T; B.T = T; fn(); B.T = o; }; B.deep = 1; B.lamps = []; for (const { T, a } of B.later) if (kept(T)) { as(T, () => stones(B, ...a, false)); yield; }
    for (const { T, w } of B.fires) if (kept(T)) as(T, () => { const m = .158; stones(B, 0, HEAD + .010, .0275, w, H - HEAD - .010, .100, "#a89a80"); stones(B, 0, m + .020, .0675, w - .084, HEAD - m - .010, .020, "#a89a80", .15); B.plain++; B.box(0, m, .0720, w + .010, .021, .032, { m: M.PLANK, c: "#4a3423", bottom: 1 }); B.box(0, m + .021, .0760, w + .030, .006, .044, { m: M.PLANK, c: OLD, bottom: 1 }); B.plain--; B.lamps.push({ q: B.pt([0, .070, .060]), k: .85, w: 1 }); });
    for (const { T, w, d } of B.tops) if (kept(T) && w > .16) as(T, () => { const L = []; if (w > .4) for (let x = -Math.floor((w - .2) / .34) * .17; x <= w / 2 - .06; x += .34) L.push([x + .025, 0]); else L.push([w / 2 - .022, -d / 2 + .022]); for (const [x, z] of L) { const p = B.pt([x, .15, z]); if (B.wicks.some((q) => hyp(q[0] - p[0], q[2] - p[2]) < .16)) continue; B.cyl(x, .114, z, .011, .0025, 12, { m: M.METAL, c: "#b08a3e" }); const t = .013 + .008 * h1(p[0] * 7 + p[2] * 5); B.cyl(x, .1165, z, .0034, t, 9, { m: 0, win: CLAY, c: "#efe6cc" }); B.wicks.push(B.pt([x, .1165 + t + .008, z])); B.lathe(x, z, [[.0006, .1165 + t + .001], [.0026, .1165 + t + .005], [.0022, .1165 + t + .009], [.0008, .1165 + t + .014], [0, .1165 + t + .018]], 8, { m: M.GLOW, c: "#ffd889", ao: .5 }); } });
    for (const q of B.wicks) B.lamps.push({ q, k: .15, w: 0 }); for (const g of B.glows || []) B.lamps.push(g);
    /* at a long table so many candles stand that each lights the faces round it: one light for every two of them */ for (const { T, w } of B.tops) if (kept(T) && w > .4) as(T, () => { const m = Math.max(1, Math.round(w / .62)); for (let i = 0; i < m; i++) B.lamps.push({ q: B.pt([((i + .5) / m - .5) * w, .185, 0]), k: .62, w: .6 }); });
    /* in a great hall a wheel of iron with eight candles hangs over the middle of it, or two */
    for (const r of this.rooms) { const { H } = r, w = r.x1 - r.x0, d = r.z1 - r.z0, n = r.round || r.mid || w * d < 2.2 ? 0 : Math.min(3, Math.round(w * d / 2.4)); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, x = (r.x0 + r.x1) / 2 + (w > d ? t * w : 0), z = (r.z0 + r.z1) / 2 + (w > d ? 0 : t * d), y = this.y + Math.max(.268, Math.min(H, .60) - .058), I = { m: M.METAL, c: "#3a3633", ao: 1 };
      B.ring(x, y, z, .062, .0028, 28, I); for (let j = 0; j < 4; j++) { const a = j * HP, u = x + Math.cos(a) * .062, v = z + Math.sin(a) * .062; B.bar([u, y, v], [x, y + .034, z], .002, I); B.bar([x, y, z], [u, y, v], .0026, I); } B.bar([x, y + .034, z], [x, this.y + H + .01, z], .003, I);
      for (let j = 0; j < 8; j++) { const a = (j + .5) * PI / 4, u = x + Math.cos(a) * .062, v = z + Math.sin(a) * .062, h = .010 + .005 * h1(j + x * 9 + z); B.cyl(u, y + .002, v, .0030, h, 8, { m: 0, win: CLAY, c: "#efe6cc" }); B.lathe(u, v, [[.0006, y + h + .003], [.0022, y + h + .006], [.0008, y + h + .011], [0, y + h + .014]], 6, { m: M.GLOW, c: "#ffd070", ao: .5 }); } B.lamps.push({ q: [x, y - .012, z], k: .80, w: .7 }); } }
    /* a lantern: iron, four small panes, on a hook in the beam */
    for (const r of this.rooms) { const [x, z] = r.mid || [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]; const own = B.lamps.filter(({ q }) => roomIn(r, q[0], q[2])), size = floorOfRoom(r); /* a candle stand in the corner doesn't light a dormitory */ if (r.round && r.round < .2 || own.some((l) => l.w) || own.length && (size < .7 || own.reduce((n, l) => n + l.k, 0) > size * .5)) continue;
      const { H } = r, y = this.y + Math.max(.262, Math.min(H, .40) - .058), I = { m: M.METAL, c: "#3a3633", ao: 1 }; B.bar([x, y + .038, z], [x, this.y + H + .01, z], .0025, I); B.lathe(x, z, [[.0135, y], [.0145, y + .003], [.0125, y + .004]], 8, { ...I, m: M.METAL }); B.lathe(x, z, [[.0145, y + .027], [.0060, y + .036], [.0020, y + .040]], 8, I); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HP, u = x + Math.cos(a) * .0118, v = z + Math.sin(a) * .0118; B.bar([u, y + .003, v], [u, y + .028, v], .0018, I); }
      B.blob(x, y + .015, z, .0036, { m: M.GLOW, c: "#ffd070", seed: 1, tiny: 1 }); B.lamps.push({ q: [x, y + .012, z], k: .55, w: .5 }); }
  }
  /* the floor is open where the stairs come up, the ceiling where they go through, and there they are */
  stairs() {
    if (this.plan) { this.turning(); return; } const B = this.mesh, { y, H } = this, cut = []; for (const up of this.ups) { const [a, b, c, d] = plot(up, up.hole, up.L / 2); cut.push([a, b, y + H - .07, y + H + .02, c, d]); } for (const down of this.downs) { const [a, b, c, d] = plot(down, down.hole, down.L / 2); cut.push([a, b, y - .02, y + .006, c, d]); }
    Object.assign(B, pierce(B, cut)); B.deep = 1; B.plain++; const wood = { m: M.PLANK, c: OLD, ao: 1, bottom: 1 }, dark = { m: M.PLANK, c: DARK, ao: 1, bottom: 1 };
    for (const up of this.ups) { const { L, rise, n, t, side: e } = up, wide_ = up.w || WIDE, w = wide_ / 2, h = rise / n, steep = rise / L > 1.35, /* another flight comes up under it: there it is open below */ over = up.over, stone = !this.f && !this.plan && this.rooms.some((r) => r.wall.m !== M.PLASTER && holds(r, plot(up, -L / 2, L / 2))) && !steep;
      B.at(up.x, y, up.z, up.a, () => {
        for (let i = 1; i <= n; i++) { const u = -L / 2 + (i - .5) * t, v = i * h, c = tone("#8a6644", .86 + .24 * h1(i * 3.7 + up.x)); if (stone) { if (i < n) B.box(u, 0, 0, t, v - .007, wide_ - .006, { m: M.ASHLAR, c: "#7d7466", ao: 1 }); B.box(u - .002, v - .007, 0, t + .004, .007, wide_, { m: M.ASHLAR, c: "#8f8676", ao: 1 }); continue; }
          B.box(u - .003, v - .008, 0, t + .007, .008, wide_ - .008, { ...wood, c }); if (steep) continue; B.box(u - t / 2 + .002, v - h, 0, .004, h - .008, wide_ - .012, { ...dark, bottom: 0 }); /* what is between the tread and the string that carries it */ for (const s of [-1, 1]) if (i < n) { const lo = Math.max(0, v - h - .030); B.box(u, lo, s * (w - .0075), t + .0006, v - .008 - lo, .005, { ...dark, c: tone(DARK, 1.12), bottom: 0 }); } }
        /* the string: a board on edge from the floor to the floor above, and under it the closet of upright boards, a little further in, no two of one color */ if (!stone && !steep) for (const s of [-1, 1]) { const z = s * (w - .0015), at = (u) => (u + L / 2) * h / t, wide = .036, P = [[-L / 2, 0], [-L / 2, .012], [L / 2 - t, at(L / 2 - t) + .012 - .004], [L / 2 - .001, at(L / 2 - t) + .012 - .004], [L / 2 - .001, at(L / 2) - wide - .004], [-L / 2 + wide * t / h, 0]], face = (q, o) => B.poly(s > 0 ? q : [...q].reverse(), o), str = { m: M.PLANK, c: tone(OLD, .92), ao: 1 };
          face(P.map(([a, b]) => [a, b, z]), { ...str, uv: P.map(([a, b]) => { const l = hyp(t, h); return [(b * t - a * h) / l, (a * t + b * h) / l]; }) }); for (const [a, b] of [[1, 2], [4, 5]]) { const [p, q] = [P[a], P[b]]; B.poly([[p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], z - s * .008], [p[0], p[1], z - s * .008]], str); }
          const m = Math.max(3, Math.round((L - wide * t / h) / .038)), u0 = -L / 2 + wide * t / h + .004, d = (L / 2 - .003 - u0) / m; for (let i = 0; i < m; i++) { const a = u0 + i * d, top = at(a) - .012; if (over && a + d > up.hole) break; const r = h1(i * 3.3 + s + up.z), from = r * 1.7; if (top < .006) continue; B.at(0, -from, 0, 0, () => B.box(a + d / 2, from, s * (w - .0125 + .0016 * (i & 1)), d - .0022, top, .005, { m: M.PLANK, c: tone("#5f4530", .82 + .36 * r), ao: 1 })); } { const u1 = over ? up.hole : L / 2; B.box((u0 + u1) / 2, 0, s * (w - .0165), u1 - u0, .004, .003, dark); } }
        if (!stone && !steep) { if (over) B.box(up.hole - .003, 0, 0, .006, (up.hole + L / 2) * h / t - .040, wide_ - .008, dark); else B.box(L / 2 - .003, 0, 0, .006, rise - .014, wide_ - .008, dark); } if (steep) for (const s of [-1, 1]) B.bar([-L / 2 - .004, .002, s * (w - .006)], [L / 2, rise - .004, s * (w - .006)], .017, dark);
        /* a rail on the side where one can fall */ for (const e_ of up.mid ? [1, -1] : [e]) { const v = e_ * (w - .009), top = .112, rail = { m: M.LOG, c: "#5b3f2a", ao: 1 }; B.box(-L / 2 + .006, 0, v, .015, h + top + .012, .015, dark); B.box(-L / 2 + .006, h + top + .012, v, .020, .006, .020, { ...dark, c: OLD }); B.bar([-L / 2 + .006, h + top, v], [L / 2 - .004, rise + top, v], .0062, rail); for (let i = 2; i < n; i++) { const u = -L / 2 + (i - .5) * t; B.bar([u, i * h, v], [u, i * h + top - .002, v], .0030, rail); } }
      });
      /* the edge of the floor above, seen from below */ const u0 = up.hole, m = (u0 + L / 2) / 2, len = L / 2 - u0, lo = H - .038, hi = rise - .014 - lo; B.at(up.x, y, up.z, up.a, () => { for (const s of [-1, 1]) B.box(m, lo, s * (w + .006), len + .024, hi, .012, dark); B.box(u0 - .006, lo, 0, .012, hi, wide_, dark); B.box(L / 2 + .006, lo, 0, .012, hi, wide_, dark); });
      /* boards between the ceiling and the floor over it, so that no light comes through the seams of what was sawn */ if (!this.plan) { const r = this.rooms.find((r) => holds(r, plot(up, -L / 2, L / 2))); if (r) { const [a, b, c, d] = plot(up, u0 - .004, L / 2 + .004, -w - .004, w + .004), t = r.to, box = r.round ? { x0: r.x0 + .06, x1: r.x1 - .06, z0: r.z0 + .06, z1: r.z1 - .06 } : { x0: r.x0 + t[3], x1: r.x1 - t[1], z0: r.z0 + t[2], z1: r.z1 - t[0] }; if (!r.round) for (const [p, q, e, f] of rest(box, [{ x0: a, x1: b, z0: c, z1: d }])) B.box((p + q) / 2, y + rise - .0118, (e + f) / 2, q - p + .004, .003, f - e + .004, dark); } }
      /* until the floor above is there it is dark up there */ this.lid.at(up.x, y, up.z, up.a, (Q) => { Q.box(m, rise - .010, 0, len + .02, .004, wide_ + .02, { m: 0, c: "#0b0806", ao: 1, bottom: 1 }); }); }
    for (const down of this.downs) { const { L, side: e } = down, w = (down.w || WIDE) / 2, u0 = down.hole, rail = { m: M.LOG, c: "#5b3f2a", ao: 1 }, top = .112; B.at(down.x, y, down.z, down.a, () => {
        const line = (P, Q) => { const l = hyp(Q[0] - P[0], Q[1] - P[1]), k = Math.max(1, Math.round(l / .036)); B.bar([P[0], top, P[1]], [Q[0], top, Q[1]], .0062, rail); B.bar([P[0], .012, P[1]], [Q[0], .012, Q[1]], .0046, rail); for (let i = 1; i < k; i++) { const x = P[0] + (Q[0] - P[0]) * i / k, z = P[1] + (Q[1] - P[1]) * i / k; B.bar([x, .012, z], [x, top, z], .0030, rail); } }, post = (x, z) => { B.box(x, 0, z, .015, top + .012, .015, dark); B.box(x, top + .012, z, .020, .006, .020, { ...dark, c: OLD }); };
        const v = e * (w + .010), o = -e * (w + .010), [bx, bz] = place(down, (u0 + L / 2) / 2, -e * (w + .06)), bare = this.rooms.some((r) => (r.rects ? [-.02, .02].every((i) => [-.02, .02].every((j) => roomIn(r, bx + i, bz + j))) : holds(r, [bx - .02, bx + .02, bz - .02, bz + .02]))); post(u0 - .008, v); post(L / 2 - .004, v); line([u0 - .008, v], [L / 2 - .004, v]); line([u0 - .008, v], [u0 - .008, o]); if (bare) { post(u0 - .008, o); post(L / 2 - .004, o); line([u0 - .008, o], [L / 2 - .004, o]); } }); }
    B.plain--; B.deep = 0;
  }
  /* the stairs of a floor plan: the same one sees from above (stairs.js), so he climbs what is drawn */
  turning() {
    const B = this.mesh, { y, H } = this, hole = (F, a, b) => { const [x0, x1, z0, z1] = plot(F, -F.L / 2, F.L / 2); return [x0, x1, a, b, z0, z1]; }, dark = { m: M.PLANK, c: DARK, ao: 1, bottom: 1 }; Object.assign(B, pierce(B, [...this.ups.map((F) => hole(F, y + H - .07, y + H + .02)), ...this.downs.map((F) => hole(F, y - .02, y + .006))])); B.deep = 1; B.plain++;
    for (const F of this.ups) { const { L, w, rise } = F, lo = H - .038, hi = rise - .014 - lo; inStair(B, F, y, () => { stairUp(B, F); /* the edge of the floor above, seen from below */ for (const s of [-1, 1]) { B.box(0, lo, s * (w / 2 + .006), L + .024, hi, .012, dark); B.box(s * (L / 2 + .006), lo, 0, .012, hi, w, dark); } }); /* until that floor is there it is dark up there */ this.lid.at(F.x, y, F.z, F.a, (Q) => { Q.box(0, rise + .004, 0, L + .02, .004, w + .02, { m: 0, c: "#0b0806", ao: 1, bottom: 1 }); }); }
    for (const F of this.downs) inStair(B, F, y, () => railRound(B, F, F.rail)); /* what is walled up behind them */ for (const F of [...this.ups, ...this.downs]) for (const [x0, z0, x1, z1] of F.fills[this.ups.includes(F) ? 0 : 1]) B.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, H, z1 - z0, { ...this.rooms[0].wall, ao: 1 }); B.plain--; B.deep = 0;
  }
  /* The walls of the model aren't always where the rooms end (a cottage's stand a hand further in). A wall fills what lies between the
     two, or its windows would hang behind it: from: how far in from the room's edge it begins; to: where the room begins */
  depth(r) {
    r.from = []; r.to = []; for (let s = 0; s < 4; s++) { let d = 0; for (const w of this.S.windows) { if (sideOf(w.nx, w.nz) !== s) continue; const [u, off] = along(r, s, w.x, w.z), v = w.y - this.y; if (off < -.004 && off > (w.stained ? -.20 : -.075) && Math.abs(u) < lenOf(r, s) / 2 && v > -.05 && v < this.H) d = Math.max(d, -off); } r.from[s] = r.part[s] ? 0 : d + BACK; r.to[s] = r.part[s] ? .012 : Math.max(THICK, r.from[s] + .008); }
  }
  /* the holes in wall s of room r: [from, to, sill, top, kind] */
  holes(r, s) {
    if (r.only !== undefined) return r.holes; if (r.edges) return sideHoles(r, s); /* a plan has said where they are */
    const half = lenOf(r, s) / 2, H = r.H, out = [];
    /* one hall with a neighbor: no wall at all where the neighbor's floor goes on */
    if (!r.part[s]) for (const o of this.rooms) { if (o === r || o.round) continue; const c = clear(o), [x0, z0] = spot(r, s, -half, THICK / 2), [x1, z1] = spot(r, s, half, THICK / 2), side = s & 1; if (side ? x0 < c.x0 || x0 > c.x1 : z0 < c.z0 || z0 > c.z1) continue; const P = side ? [[x0, c.z0], [x0, c.z1]] : [[c.x0, z0], [c.x1, z0]], [a, b] = P.map((q) => along(r, s, ...q)[0]).sort((a, b) => a - b), A = Math.max(a, -half), E = Math.min(b, half); if (E - A > .02) out.push([A, E, 0, Math.min(H, o.H), "open"]); }
    const free = (a, b, c = 0, d = 9) => !out.some((q) => a < q[1] + .012 && b > q[0] - .012 && c < q[3] + .02 && d > q[2] - .02);
    for (const d of r.doors) if (d.s === s) { let top = Math.max(d.arch ? .30 : d.way ? LINTEL : .285, Math.min(H * .72, .42)), lies = 0; /* a doorway goes with the room it is in */ let c = d.u, w = d.w, near = .46; if (!d.way) for (const e of this.S.doors) { const [u, off] = along(r, s, e.x, e.z); if (sideOf(e.nx, e.nz) === s && Math.abs(u - d.u) < .08 && off > -.16 && Math.abs(off) < near) { near = Math.abs(off); top = e.y + e.h - this.y - .004; lies = off; /* a door at the front of a porch of its own: the way to it is as wide as that door */ if (off > .05) { c = u; w = e.w; } } } if (free(c - w / 2, c + w / 2)) out.push([c - w / 2, c + w / 2, 0, clamp(top, .24, H - .02), d.way ? "way" : "door", lies]); }
    if (!r.part[s]) for (const w of this.S.windows) {
      if (sideOf(w.nx, w.nz) !== s || Math.max(Math.abs(w.nx), Math.abs(w.nz)) < .95) continue; const [u, off] = along(r, s, w.x, w.z), v = w.y - this.y, h = [u - w.w / 2, u + w.w / 2, Math.max(v, SILL), Math.min(v + w.h, H - .03), "window", off, w.stained];
      if (off < -.10 || off > .34 /* the house may stand out from the room by as much as a man's arm is long: then the window is at the end of a niche */ || h[0] < -half + THICK || h[1] > half - THICK || h[3] - h[2] < .035 || !free(h[0], h[1], h[2], h[3])) continue;
      const [x, z] = spot(r, s, u, -.12); if (this.rooms.some((o) => o !== r && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && h[2] < o.H)) continue; out.push(h);
    }
    return out;
  }
  /* a board on wall s of r: u along it, v over the floor, o in from the room's edge */
  put(r, s, u, v, o, w, h, d, q) { const [x, z, a] = spot(r, s, u, o); this.mesh.at(x, this.y + v, z, a, (B) => B.box(0, 0, 0, w, h, d, { bottom: 1, ...q })); }
  note(L, r, s, h) { const o = (r.from[s] + r.to[s]) / 2, [x, z] = spot(r, s, (h[0] + h[1]) / 2, o); L.push({ x, z, y: this.y + h[2], w: h[1] - h[0], h: h[3] - h[2], nx: OUT[s][0], nz: OUT[s][1], room: r.at, deep: h[4] === "door" && h[5] > .05 ? h[5] : 0 }); }
  room(r) {
    const { H } = r, stone = r.wall.m !== M.PLASTER, wall = r.lime ? LIME : r.wall, beam = { m: M.PLANK, c: stone ? OLD : DARK, ao: 1 }, /* dressed stone round a hole is as dark as the wall it is in: the light in here is not the sun's */ trim = stone ? { m: M.ASHLAR, c: tone(r.wall.c, .46), ao: 1 } : beam;
    for (let s = 0; s < 4; s++) {
      if (r.only !== undefined && s !== r.only) continue; const L = lenOf(r, s), holes = this.holes(r, s), a = r.from[s], T = r.to[s], put = (...q) => this.put(r, s, ...q);
      /* each lies a hair over the next, or the day outside would shine through the seams */ const face = r.part[s] ? { m: M.PLANK, c: "#8d6a45" } : wall; for (const [u0, u1, v0, v1] of strips(L, H, holes)) { /* what is over or under a hole stands a hair before the rest. None has sides, or their edges would show as a dotted line down the wall: the sides of a hole are drawn by themselves */ const part = v0 > 0 || v1 < H ? .0012 : 0; put((u0 + u1) / 2, v0 - .0008, (a + T + part) / 2, u1 - u0 + (part ? .012 : .0016), v1 - v0 + .0016, T - a + part, holes.length ? { ...face, skip: "ew" } : face); }
      for (const h of holes) for (const e of [0, 1]) { const u = h[e], [x, z, A] = spot(r, s, u, (a + T) / 2), [x1, z1] = spot(r, s, u + 1, (a + T) / 2), q = ((x1 - x) * Math.cos(A) - (z1 - z) * Math.sin(A)) * (e ? -1 : 1), v0 = Math.max(0, h[2]), v1 = Math.min(H, h[3]), d = (T - a) / 2 * q; if (Math.abs(u) < L / 2 - .001) this.mesh.at(x, this.y, z, A, (B) => B.poly([[0, v0, d], [0, v0, -d], [0, v1, -d], [0, v1, d]], { ...face, built: 1, n: Array(4).fill([q, 0, 0]) })); }
      if (r.lime) for (const v of [.150, .158, H - .040]) for (const [u0, u1] of strips(L, .02, holes.filter((h) => h[2] < v + .02 && h[3] > v - .02).map((h) => [h[0] - .022, h[1] + .022, 0, .02]))) put((u0 + u1) / 2, v, T + .0008, u1 - u0, v > .155 && v < .2 ? .0020 : .0038, .0024, { m: 0, c: "#c25a3c", ao: 1 });
      for (const h of holes) this.frame(r, s, h, trim); if (r.part[s]) continue;
      /* what one sees of the house's frame from indoors: a board along the foot of the wall, a plate along the top, posts between */
      const solid = (list, pad) => strips(L, .02, list.map((h) => [h[0] - pad, h[1] + pad, 0, .02])); for (const [u0, u1] of solid(holes.filter((h) => h[2] < .02), .016)) put((u0 + u1) / 2, 0, T + .003, u1 - u0, .018, .008, trim); for (const [u0, u1] of solid(holes.filter((h) => h[4] === "open" && h[3] > H - .01), 0)) put((u0 + u1) / 2, H - .030, T + .006, u1 - u0, .030, .014, beam);
      if (!stone) { const n = Math.max(1, Math.round(L / .42)); for (let i = 0; i <= n; i++) { let u = -L / 2 + T + .012 + i / n * (L - T * 2 - .024); const open = (u) => !holes.some((h) => u > h[0] - .030 && u < h[1] + .030), on = (u) => (r.hung || []).find((h) => u > h[0] - .013 && u < h[1] + .013), h = on(u); /* a cloak or a hanging has its place between two posts: the post stands beside it */ if (h) u = [h[0] - .015, h[1] + .015].filter((v) => Math.abs(v) < L / 2 - .04 && open(v) && !on(v)).sort((a, b) => Math.abs(a - u) - Math.abs(b - u))[0]; if (u !== undefined && open(u)) put(u, 0, T + .004, .022, H, .011, beam); } }
    }
  }
  /* the frame round a hole; a window has a sill and small panes in lead, or bars of wood in a poor house */
  frame(r, s, h, trim) {
    const [a, b, c, d, kind] = h, m = (a + b) / 2, w = b - a, F = r.from[s], T = r.to[s], put = (...q) => this.put(r, s, ...q); if (kind === "open") return;
    for (const e of [-1, 1]) put(m + e * (w / 2 + .007), c, T + .004, .016, d - c, .014, trim); put(m, d, T + .005, w + .046, .018, .016, trim); if ((kind === "door" || kind === "window" && !h[6]) && h[5] > .012) { /* the house's wall stands further out than the room ends: the hole is lined that far */ const D = h[5] + F - .002, o = F - D / 2; for (const e of [-1, 1]) put(m + e * (w / 2 + .004), c, o, .008, d - c, D, r.wall); put(m, d, o, w + .016, .008, D, r.wall); put(m, c - .008, o, w + .016, .008, D, c > .01 ? r.wall : { m: M.FLAG, c: "#a59a86", ao: .8 }); } this.note(kind === "window" ? this.windows : kind === "door" ? this.doors : this.ways, r, s, h);
    if (kind !== "window") { put(m, -.003, (F + T) / 2, w, .005, T - F + .014, { m: r.floor === M.FLAG ? M.ASHLAR : M.PLANK, c: r.floor === M.FLAG ? "#6f675b" : OLD, ao: 1 }); return; }
    put(m, c - .012, T - .004, w + .04, .012, .044, trim);
    if (h[6]) { /* stone round its pointed head, and in it the same pieces of glass as outside, with the day behind them */ this.windows[this.windows.length - 1].stained = 1; put(m, c, F + .003, w, d - c, .004, { ...r.wall, c: tone(r.wall.c, .55), ao: .8 }); const k = h[5] + F + .0062, B = this.mesh, [ox, oz] = OUT[s], lo = this.y + c, hi = this.y + d, [mx, mz] = spot(r, s, m, 0), my = (lo + hi) / 2, half = clamp(w / 2, .03, .26); for (const b of h[6]) { const P = b.q.map(([x, y, z]) => [x - ox * k, clamp(y, lo, hi), z - oz * k]).reverse(); /* where each corner lies in the window, and half its width: the pattern is drawn from that (pane, below) */ B.poly(P, { m: M.GLOW, c: b.c, ao: .62 + half, uv: P.map(([x, y, z]) => [-(x - mx) * oz + (z - mz) * ox, y - my]) }); } return; }
    const poor = r.floor !== M.FLAG && !this.f, k = poor ? .009 : .0032, q = { m: poor ? M.PLANK : M.METAL, c: poor ? OLD : "#2c2a28", ao: 1 }, n = Math.max(2, Math.round(w / (poor ? .05 : .026))), v = Math.max(2, Math.round((d - c) / (poor ? .07 : .034))), o = (F + T) / 2;
    for (let i = 1; i < n; i++) put(a + w * i / n, c, o, k, d - c, k, q); for (let i = 1; i < v; i++) put(m, c + (d - c) * i / v, o, w, k, k, q);
  }
  /* a round room: its wall goes all the way round but for the door */
  tower(r) {
    const { y } = this, { H } = r, q = r.round, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, t = THICK, d = r.doors.find((e) => !e.way), g = d ? Math.asin(clamp(d.w / 2 / q, 0, .9)) : 0, ring = (v0, v1, o) => this.mesh.lathe(cx, cz, [[q - BACK, y + v0], [q - BACK, y + v1], [q - t, y + v1], [q - t, y + v0]], 24, { ...r.wall, ...o });
    const top = Math.min(.27, H - .02); ring(0, g ? top : H, g ? { arc: PI * 2 - g * 2, a0: g } : {}); if (g) { ring(top, H, {}); this.note(this.doors, r, 0, [-d.w / 2, d.w / 2, 0, top]); } if (r.flat) return;
    /* under its own roof: boards up to a point, and the rafters that carry them */ const B = this.mesh, up = q * .62; void B; this.loft.lathe(cx, cz, [[.001, y + H + up], [q - .01, y + H]], 24, { m: M.PLANK, c: "#8a6c4c", ao: .8 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, s = Math.sin(a), c = Math.cos(a); this.loft.bar([cx + s * (q - .02), y + H - .004, cz + c * (q - .02)], [cx + s * .03, y + H + up - .03, cz + c * .03], .020, { m: M.PLANK, c: DARK, ao: 1 }); }
  }
  /* boards on joists, and a girder where the room is wide; under the roof there are its rafters instead. Where two rooms are one hall only the first has the ceiling */
  ceiling(r, before) {
    const B = this.mesh, { y } = this, { H } = r, x0 = r.x0 + r.to[3] - .004, x1 = r.x1 - r.to[1] + .004, z0 = r.z0 + r.to[2] - .004, z1 = r.z1 - r.to[0] + .004, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, stone = r.wall.m !== M.PLASTER, wide = w > d, long = wide ? w : d, short = wide ? d : w, c = stone ? OLD : DARK, beam = { m: M.PLANK, c, ao: 1, bottom: 1 }, at = (u, v) => (wide ? [cx + u, cz + v] : [cx + v, cz + u]);
    if (r.round && !r.flat) return; /* tower() has made its roof */
    if (r.flat || r.round || before.some((o) => o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1)) {
      const left = r.round ? [[x0, x1, z0, z1]] : rest({ x0, x1, z0, z1 }, before.map((o) => ({ x0: o.x0 + o.to[3], x1: o.x1 - o.to[1], z0: o.z0 + o.to[2], z1: o.z1 - o.to[0] })));
      for (const [a, b, e, f] of left) {
        B.box((a + b) / 2, y + H, (e + f) / 2, b - a, .010, f - e, { m: M.PLANK, c: "#8f7252", bottom: 1, ao: .9 }); const W = b - a, D = f - e, l = wide ? W : D, n = Math.max(1, Math.round(l / .145));
        for (let i = 0; i < n; i++) { const u = (i + .5) / n * l; B.box(wide ? a + u : (a + b) / 2, y + H - .026, wide ? (e + f) / 2 : e + u, wide ? .024 : W, .026, wide ? D : .024, { ...beam, c: i % 3 ? c : tone(c, 1.08) }); }
      }
      if (short > .62 && left.length === 1) { const [x, z] = at(0, 0); B.box(x, y + H - .050, z, wide ? long : .042, .030, wide ? .042 : long, { ...beam, c: tone(c, .92) }); }
      return;
    }
    const rise = clamp(short * (stone ? .62 : .46), .16, .62), Y = y + H, P = (u, v, h) => { const [x, z] = at(u, v); return [x, Y + h, z]; }, up = (a, b, c) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    for (const s of [-1, 1]) { const q = [P(-long / 2, s * short / 2, 0), P(long / 2, s * short / 2, 0), P(long / 2, 0, rise), P(-long / 2, 0, rise)]; B.poly(up(q[0], q[1], q[2]) < 0 ? q : [q[0], q[3], q[2], q[1]], { built: 1, m: M.PLANK, c: "#8a6c4c", ao: .8, uv: [[0, 0], [long, 0], [long, short * .62], [0, short * .62]] }); }
    for (const e of [-1, 1]) { const a = P(e * long / 2, -short / 2, 0), b = P(e * long / 2, short / 2, 0), t = P(e * long / 2, 0, rise), n = wide ? (b[1] - a[1]) * (t[2] - a[2]) - (b[2] - a[2]) * (t[1] - a[1]) : (b[0] - a[0]) * (t[1] - a[1]) - (b[1] - a[1]) * (t[0] - a[0]), L = n * -e > 0; B.poly(L ? [a, b, t] : [b, a, t], { built: 1, ...(r.lime ? LIME : r.wall), ao: .9, uv: L ? [[0, 0], [short, 0], [short / 2, rise]] : [[short, 0], [0, 0], [short / 2, rise]] }); }
    const n = Math.max(2, Math.round(long / .40)), q = { m: M.PLANK, c, ao: 1 };
    for (let i = 0; i <= n; i++) { const u = clamp(i / n * long - long / 2, -long / 2 + .014, long / 2 - .014); for (const s of [-1, 1]) { B.bar(P(u, s * short / 2, .004), P(u, 0, rise - .012), .026, q); B.bar(P(u, s * short * .30, .004), P(u, s * .012, rise * .44), .018, q); } B.bar(P(u, -short / 2, .004), P(u, short / 2, .004), .034, { ...q, c: tone(c, .94) }); B.bar(P(u, 0, .004), P(u, 0, rise - .02), .024, q); }
    for (const v of [-.25, .25]) B.bar(P(-long / 2, v * short, rise * .5 - .010), P(long / 2, v * short, rise * .5 - .010), .022, q); B.bar(P(-long / 2, 0, rise - .012), P(long / 2, 0, rise - .012), .026, q);
  }
}

/* The ground floor, or floor f, of the building drawn as key; null when there are no rooms in it (a dock, a stall, open ground) */
export function indoors(key, type, model, seed = 1, f = 0) {
  const I = insideOf(key, type, model, seed); if (!I || f >= I.floors) return null; const q = new Floor(I, survey(key, model), f); return q.rooms.length ? q : null;
}

/* ---------- the house around the rooms ---------- */
/* What is left of a mesh when boxes [x0, x1, y0, y1, z0, z1] are cut out of it. Whatever lies in a box is gone, and what reaches into one ends at its edge */
export function pierce(B, boxes) {
  const { p, n, u, c, m, idx } = B, O = { p: [], n: [], u: [], c: [], m: [], idx: [] }, was = new Map(), E = 1e-5;
  const old = (i) => { let k = was.get(i); if (k === undefined) { k = O.p.length / 3; was.set(i, k); O.p.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); for (const [a, b] of [[O.n, n], [O.c, c], [O.m, m]]) a.push(b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]); O.u.push(u[i * 2], u[i * 2 + 1]); } return k; };
  const pack = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 4], n[i * 4 + 1], n[i * 4 + 2], n[i * 4 + 3], u[i * 2], u[i * 2 + 1], c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  /* one polygon by the plane where number k of a place is v: [what is below it, what is above it] */
  const split = (P, k, v) => { const L = [], H = []; let lo = false, hi = false; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = a[k] - v, db = b[k] - v; if (da <= E) L.push(a); if (da >= -E) H.push(a); if (da < -E) lo = true; if (da > E) hi = true; if (da < -E && db > E || da > E && db < -E) { const q = mix(a, b, da / (da - db)); L.push(q); H.push(q); } } return [lo ? L : null, hi ? H : null]; };
  for (let t = 0; t < idx.length; t += 3) {
    const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]], A = i * 3, C = j * 3, D = k * 3, lo = [0, 1, 2].map((q) => Math.min(p[A + q], p[C + q], p[D + q])), hi = [0, 1, 2].map((q) => Math.max(p[A + q], p[C + q], p[D + q]));
    const near = boxes.filter((b) => hi[0] > b[0] + E && lo[0] < b[1] - E && hi[1] > b[2] + E && lo[1] < b[3] - E && hi[2] > b[4] + E && lo[2] < b[5] - E); if (!near.length) { O.idx.push(old(i), old(j), old(k)); continue; }
    let Ps = [[pack(i), pack(j), pack(k)]], cut = false;
    for (const b of near) { const N = []; for (const P of Ps) { let in_ = P; const out = []; for (let q = 0; q < 3 && in_; q++) { let [a, c2] = split(in_, q, b[q * 2]); if (a && c2) out.push(a); if (!c2) { in_ = null; break; } [a, c2] = split(c2, q, b[q * 2 + 1]); if (a && c2) out.push(c2); in_ = a; } if (in_) { N.push(...out); cut = true; } else N.push(P); } Ps = N; }
    if (!cut) { O.idx.push(old(i), old(j), old(k)); continue; }
    for (const P of Ps) { const s = O.p.length / 3; for (const v of P) { O.p.push(v[0], v[1], v[2]); O.n.push(Math.round(v[3]), Math.round(v[4]), Math.round(v[5]), Math.round(v[6])); O.u.push(v[7], v[8]); O.c.push(Math.round(v[9]), Math.round(v[10]), Math.round(v[11]), Math.round(v[12])); O.m.push(m[i * 4], m[i * 4 + 1], m[i * 4 + 2], m[i * 4 + 3]); } for (let q = 1; q < P.length - 1; q++) O.idx.push(s, s + q, s + q + 1); }
  }
  return O;
}
/* two meshes as one */
const join2 = (A, B) => { const n = A.p.length / 3, o = {}; for (const k of ["p", "n", "u", "c", "m"]) o[k] = [...A[k], ...B[k]]; o.idx = [...A.idx, ...B.idx.map((i) => i + n)]; return o; };
/* the leaf of a door, hung at its left edge, w wide and h high, seen from the street in +z: boards, two ledges behind, straps, a ring to pull on both sides */
export function leaf(B, w, h, c = "#5a3d26") {
  const n = Math.max(3, Math.round(w / .034)), T = .012, iron = { m: M.METAL, c: "#3a3633", bottom: 1, ao: 1 }; for (let i = 0; i < n; i++) B.box((i + .5) * w / n, .003, 0, w / n - .0014, h - .006, T, { m: M.PLANK, c: tone(c, i % 2 ? 1 : 1.09), bottom: 1, ao: 1 });
  for (const y of [h * .17, h * .72]) { B.box(w / 2, y, -T * .9, w - .012, .024, T * .8, { m: M.PLANK, c: tone(c, .82), bottom: 1, ao: 1 }); B.box(w * .42, y + .006, T * .62, w * .84, .011, .0032, iron); for (let i = 0; i < 4; i++) B.blob(w * (.08 + i * .22), y + .0115, T * .8, .0036, { m: M.METAL, c: "#6a6660", tiny: 1, seed: i }); }
  B.bar([w * .14, h * .22, -T * .9], [w * .84, h * .72, -T * .9], .016, { m: M.PLANK, c: tone(c, .84) }); for (const s of [1, -1]) { B.ring(w * .84, h * .44, s * T * .95, .012, .0024, 12, { m: M.METAL, c: "#8a7a52", up: 1 }); B.box(w * .84, h * .455, s * T * .68, .016, .016, .003, iron); } return B;
}
/* The house itself, from the same model as in the street, with real holes where its doors and windows are painted on: he looks in from outside,
   and out from inside, and nothing of it has to be taken away. low: what stays when he is in; top: the roof over him, which the rooms have
   their own of; leaves: the doors, each to be turned on its hinges */
/* the room there is in a floor's rooms, windows and doors: the drawn walls make way for it */
function boxesOf(Q) {
  if (Q.plan) return boxesFrom(Q);
  const { y, H, rooms } = Q, boxes = [];
    const box = (r, s, u0, u1, o0, o1, v0, v1) => { const [a, b] = spot(r, s, u0, o0), [c, d] = spot(r, s, u1, o1); boxes.push([Math.min(a, c), Math.max(a, c), y + v0, y + v1, Math.min(b, d), Math.max(b, d)]); };
    for (const r of rooms) {
      if (r.round) { for (const d of r.doors) if (!d.way) box(r, 0, d.u - d.w / 2, d.u + d.w / 2, -.16, THICK + .02, 0, Q.doors.find((e) => e.room === r.at)?.h || .27); const q = r.round * .70, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; boxes.push([x - q, x + q, y - .006, y + H, z - q, z + q]); continue; }
      for (let s = 0; s < 4; s++) for (const [a, b, c, d, what, off = 0, st] of Q.holes(r, s)) if (what === "window" && !st) box(r, s, a, b, -Math.max(off, 0) - .020, r.to[s] + .01, c, d); else if (what === "door") box(r, s, a, b, -Math.max(off, 0) - .040, r.to[s] + .01, 0, d); /* and nothing of the house's own wall is left between two rooms where one goes through */ else if (what === "way") box(r, s, a, b, -.13, r.to[s] + .01, -.004, d);
      /* what stood in the thickness of the floors goes too, or it would come out under the ceiling */ boxes.push([r.x0 + r.to[3], r.x1 - r.to[1], y - (Q.f ? .014 : .006), y + r.H + (r.flat ? .012 : -.004), r.z0 + r.to[2], r.z1 - r.to[0]]);
    }
  return boxes;
}
/* a room of a plan may have any shape: it is taken as the boxes it is made of */ const roofed = (r) => (r.rects ? r.rects.map(([x0, x1, z0, z1]) => ({ H: r.H, x0, x1, z0, z1 })) : [r]);
export class Shell {
  constructor(Q, key, model) {
    const { y, H, rooms } = Q, B = Q.S.mesh || survey(key, model).mesh, X = new Mesh(0), boxes = [];
    this.leaves = Q.doors.map((d) => { const r = rooms[d.room], drawn = d.deep > 0 || Q.S.doors.some((e) => hyp(e.x - d.x, e.z - d.z) < .20 && e.nx * d.nx + e.nz * d.nz > .7), t = THICK / 2, L = new Mesh(0), x = d.x + d.nx * (d.deep || t - .010), z = d.z + d.nz * (d.deep || t - .010), a = Math.atan2(d.nx, d.nz);
      /* a door that nobody painted on the house has its frame and its step too */ if (!drawn) X.at(d.x + d.nx * (t + .002), y - .014, d.z + d.nz * (t + .002), a, (b) => b.door(d.w, d.h + .010)); leaf(L, d.w - .004, d.h - .003, ["#5a3d26", "#4c4a34", "#5b3426", "#3f4a4c"][Math.floor(h1(d.x * 7 + d.z * 3 + key.length) * 4)]); void r; return { mesh: L, x: x - d.nz * (d.w / 2 - .002), z: z + d.nx * (d.w / 2 - .002), y, yaw: a }; });
    boxes.push(...boxesOf(Q));
    const O = pierce(X.idx.length ? join2(B, X) : B, boxes), L = [], T = []; for (let t = 0; t < O.idx.length; t += 3) { const v = [0, 1, 2].map((k) => O.idx[t + k] * 3), hi = Math.max(...v.map((i) => O.p[i + 1])), x = v.map((i) => O.p[i]), z = v.map((i) => O.p[i + 2]); (rooms.flatMap(roofed).some((r) => hi > y + r.H + .03 && Math.max(...x) > r.x0 - .05 && Math.min(...x) < r.x1 + .05 && Math.max(...z) > r.z0 - .05 && Math.min(...z) < r.z1 + .05) ? T : L).push(O.idx[t], O.idx[t + 1], O.idx[t + 2]); }
    this.boxes = boxes; this.full = O; this.low = { ...O, idx: L }; this.top = { ...O, idx: T }; this.key = key;
  }
  /* the house as it is round somebody who may be upstairs: Qs, its floors so far, the last of them new. What lies over a room under the roof is left out, because there the rafters are its roof */
  raise(Qs) {
    const O = this.full = pierce(this.full, boxesOf(Qs[Qs.length - 1])), high = Qs.flatMap((Q) => Q.rooms.filter((r) => !r.flat).map((r) => [Q.y + r.H + .03, r.x0 - .05, r.x1 + .05, r.z0 - .05, r.z1 + .05])), under = Qs.flatMap((Q) => Q.rooms.filter((r) => !r.flat).map((r) => [Q.y + r.H - .003, r.x0 + r.to[3] - .01, r.x1 - r.to[1] + .01, r.z0 + r.to[2] - .01, r.z1 - r.to[0] + .01])), { p } = O, L = [];
    for (let t = 0; t < O.idx.length; t += 3) { const a = O.idx[t] * 3, b = O.idx[t + 1] * 3, c = O.idx[t + 2] * 3, hi = Math.max(p[a + 1], p[b + 1], p[c + 1]), x0 = Math.min(p[a], p[b], p[c]), x1 = Math.max(p[a], p[b], p[c]), z0 = Math.min(p[a + 2], p[b + 2], p[c + 2]), z1 = Math.max(p[a + 2], p[b + 2], p[c + 2]); if (!high.some((q) => hi > q[0] && x1 > q[1] && x0 < q[2] && z1 > q[3] && z0 < q[4]) && !under.some((q) => hi > q[0] && x0 > q[1] && x1 < q[2] && z0 > q[3] && z1 < q[4])) L.push(O.idx[t], O.idx[t + 1], O.idx[t + 2]); }
    return { ...O, idx: L };
  }
}

/* ---------- where he can put his feet ---------- */
/* a square of the net; what is lower than this he steps over; what is higher than this is over his head; how near he comes to a thing */
/* what is no higher than KERB he steps over: nearly every yard has a border of stones */
export const CELL = .03, SHIN = .055, CHIN = .23, KERB = .078;
export const WALL = 1, FLOOR = 2, YARD = 3, STEP = 4; const GAP = .075; /* STEP: stairs; GAP: no higher does he step up, nor down */
/* A net over a building and its yard. On every square it is written whether he may stand there and how high. Nobody has written down
   where the tables are: what is drawn is laid on the net, so he walks round a table that somebody moves tomorrow.
   He can't get stuck. Only squares count that hang together with the edge of the ground, and each of them leads back the way he came.
   Where a door, a room or the street could not be reached for something in the way, the shortest way there is cleared: he brushes past it */
export class Ground {
  /* Q: a ground floor; key, model: the building, for what stands in its yard; foot: how wide and deep its ground is, in its own measure */
  constructor(Q, key, model, foot = [1, 1], slow = false) {
    const R = Q.rooms; this.Q = Q; this.x0 = Math.min(-foot[0] / 2, ...R.map((r) => r.x0)) - CELL; this.z0 = Math.min(-foot[1] / 2, ...R.map((r) => r.z0)) - CELL; this.w = Math.ceil((Math.max(foot[0] / 2, ...R.map((r) => r.x1)) + CELL - this.x0) / CELL); this.d = Math.ceil((Math.max(foot[1] / 2, ...R.map((r) => r.z1)) + CELL - this.z0) / CELL);
    const n = this.n = this.w * this.d; this.kind = new Uint8Array(n).fill(YARD); this.shut = new Uint8Array(n); this.tall = new Uint8Array(n); this.high = new Float32Array(n); this.foot = foot; this.cleared = 0;
    this.work = this.steps(key, model); if (!slow) while (!this.work.next().done);
  }
  *steps(key, model) { if (this.Q.plan) netFrom(this); else { this.house(); this.ramps(); } yield; if (this.Q.f) this.outs = []; else { this.yard(key, model); yield; this.lanes(); } yield; this.reach(); }
  /* stairs are floor that rises. One goes up the middle of them */
  ramps() { const { up, down } = this.Q; for (const F of [up, down]) if (F) for (let q = 0; q < this.n; q++) { const [u, v] = lies(F, ...this.mid(q)); if (u < (F === up ? -F.L / 2 : F.hole) || u > F.L / 2 || Math.abs(v) > WIDE / 2) continue; this.kind[q] = STEP; this.high[q] = F.y + climb(F, u); this.shut[q] = Math.abs(v) > .044 ? 1 : 0; this.tall[q] = this.high[q] > this.Q.y + .16 ? 1 : 0; } }
  /* the flight he is on at x, z, and how far up it: null when he is on none */
  flight(x, z) { const q = this.at(x, z); if (q < 0 || this.kind[q] !== STEP) return null; const { up, down } = this.Q; for (const F of [up, down]) if (F) { const [u, v] = lies(F, x, z); if (Math.abs(u) <= F.L / 2 + CELL && Math.abs(v) <= WIDE / 2 + CELL) return { F, u, v, t: climb(F, u) / F.rise }; } return null; }
  /* how high he stands at x, z */
  stand(x, z) { const f = this.flight(x, z), q = this.at(x, z); return f ? f.F.y + climb(f.F, f.u) : q < 0 ? 0 : this.high[q]; }
  /* from one square to another without climbing or falling; onto stairs and off them only at their ends, not through the rail */
  level(a, b, most = GAP) { const A = this.kind[a] === STEP, B = this.kind[b] === STEP; if (!A && !B) return true; if (Math.abs(this.high[a] - this.high[b]) > most) return false; if (A && B) return true; const { up, down } = this.Q, [x, z] = this.mid(A ? b : a), p = this.mid(A ? a : b); for (const F of [up, down]) if (F) { const [u, v] = lies(F, ...p); if (Math.abs(u) > F.L / 2 + .001 || Math.abs(v) > WIDE / 2 + .001) continue; const [w] = lies(F, x, z); return F === up ? w < -F.L / 2 + CELL / 2 : w > F.L / 2 - CELL / 2; } return true; }
  at(x, z) { const i = Math.floor((x - this.x0) / CELL), j = Math.floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.w || j >= this.d ? -1 : j * this.w + i; }
  mid(q) { return [this.x0 + (q % this.w + .5) * CELL, this.z0 + (Math.floor(q / this.w) + .5) * CELL]; }
  /* every square of a wall's stretch: from u0 to u1 along it, from o0 to o1 inward from its outer face */
  stretch(r, s, u0, u1, o0, o1, fn) { for (let o = o0; o <= o1; o += CELL * .45) for (let u = u0; u <= u1; u += CELL * .45) { const q = this.at(...spot(r, s, u, o)); if (q >= 0) fn(q, o); } }
  house() {
    const { Q, kind, high, shut } = this, y = Q.y;
    for (let q = 0; q < this.n; q++) {
      const [x, z] = this.mid(q); for (const r of Q.rooms) {
        if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; const t = r.to || r.t; let in_;
        if (r.round) { const d = hyp(x - (r.x0 + r.x1) / 2, z - (r.z0 + r.z1) / 2); if (d > r.round) continue; in_ = d < r.round - THICK; } else in_ = x > r.x0 + t[3] && x < r.x1 - t[1] && z > r.z0 + t[2] && z < r.z1 - t[0];
        if (in_) { kind[q] = FLOOR; high[q] = y; break; } kind[q] = WALL;
      }
    }
    /* the openings between rooms, as deep as the walls on both sides */
    for (const r of Q.rooms) if (!r.round) for (let s = 0; s < 4; s++) for (const [a, b, c, , what] of Q.holes(r, s)) if (c < .01 && what !== "door") this.stretch(r, s, a + .006, b - .006, -.12, r.to[s] + .01, (q) => { const [x, z] = this.mid(q); if (kind[q] === WALL || Q.rooms.some((o) => o !== r && x > o.x0 - .12 && x < o.x1 + .12 && z > o.z0 - .12 && z < o.z1 + .12)) { kind[q] = FLOOR; high[q] = y; } });
    for (let q = 0; q < this.n; q++) if (kind[q] === FLOOR) { const [x, z] = this.mid(q); if (Q.cover.at(x, z)) shut[q] = 1; if (Q.cover.tall(x, z)) this.tall[q] = 1; }
  }
  /* what stands in the yard between his shins and his chin. The house itself is there too, and a yard is no place to walk under its eaves' posts */
  yard(key, model) {
    const B = this.Q.S.mesh || survey(key, model).mesh, top = this.top = new Float32Array(this.n), most = Math.max(this.Q.y + .02, KERB), p = B.p, I = B.idx, { shut, kind } = this;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, lo = Math.min(p[a + 1], p[b + 1], p[c + 1]), hi = Math.max(p[a + 1], p[b + 1], p[c + 1]); if (hi < .012 || lo > Math.max(CHIN, most)) continue;
      /* what lies flat and no higher than the floor within may be a step or a terrace before the door */ const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], ny = uz * vx - ux * vz, flat = ny > .8 * hyp(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      const m = Math.max(hyp(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), hyp(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]), hyp(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2])), n = Math.min(240, Math.max(1, Math.ceil(m / (CELL * .8))));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, h = p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v; if (h < .012 || h > CHIN && !flat || h < KERB && !flat) continue; const q = this.at(p[a] + ux * u + vx * v, p[a + 2] + uz * u + vz * v); if (q < 0 || kind[q] !== YARD) continue; if (h > KERB && h <= CHIN) shut[q] = 1; if (flat && h <= most && h > top[q]) top[q] = h; }
    }
  }
  /* from every outer door down to the ground: as wide as the door, level over the sill, then sloping as the steps there do, until a whole man stands free */
  lanes() {
    const { Q, kind, shut, high } = this, y = Q.y; this.outs = [];
    Q.doors.forEach((d, i) => {
      const w = d.w / 2 - .004, sill = .06 + (d.deep || 0), cell = (o, u) => this.at(d.x + d.nx * o - d.nz * u, d.z + d.nz * o + d.nx * u), every = (o0, o1, fn) => { for (let o = o0; o <= o1; o += CELL * .45) for (let u = -w; u <= w; u += CELL * .45) { const q = cell(o, u); if (q >= 0) fn(q, o); } };
      /* he goes down as the steps there do, never faster than a man can, and never up again: how high he is at each half square */
      const D = CELL * .5, H = [], far = 1.5 + (d.deep || 0); let end = 0; for (let i = 0, h = y; i * D <= far; i++) { const o = sill + i * D; let t = 0; for (const u of [-w * .5, 0, w * .5]) { const q = cell(o, u); if (q >= 0) t = Math.max(t, this.top[q]); } h = Math.min(h, Math.max(t > SHIN ? t : 0, h - D * 1.1)); H.push(h); if (h > .004) continue; let ok = true; every(o - D, o + CELL * 2.5, (q) => { if (shut[q] || kind[q] !== YARD) ok = false; }); if (ok || cell(o, 0) < 0) { end = o; break; } } if (!end) end = sill + (H.length - 1) * D;
      every(-.12, end + CELL * 2, (q, o) => { if (kind[q] === FLOOR && o < 0 && !shut[q]) return; if (kind[q] === FLOOR && o < -.05) { shut[q] = 0; return; } if (kind[q] === FLOOR && o > sill) return; kind[q] = o < sill ? FLOOR : YARD; shut[q] = 0; high[q] = o < sill ? y : H[Math.min(H.length - 1, Math.max(0, Math.round((o - sill) / D)))]; });
      /* where he stands when he is out: as far down the lane as there is room for him */ let q = cell(0, 0); for (let o = sill; o <= end + CELL * 1.5; o += CELL * .5) { const e = cell(o, 0); if (e >= 0 && this.fits(e)) q = e; } this.outs[i] = { d, end, q };
    });
    /* and everywhere else in the yard he stands on what is laid there: flags, a terrace, the border */ for (let q = 0; q < this.n; q++) if (kind[q] === YARD && !shut[q] && !high[q] && this.top[q] <= KERB) high[q] = this.top[q];
  }
  /* he is as wide as three squares */
  round_(q) { const i = q % this.w, o = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = q + b * this.w + a; if (i + a >= 0 && i + a < this.w && j >= 0 && j < this.n) o.push(j); } return o; }
  /* wide: where the walls and the furniture come from a plan it is known to a hair how far the next of them is (walkplan.js) */
  fits(q) { if (this.wide && this.wide[q] >= 0) return this.wide[q] > SLIM; const i = q % this.w, { shut, kind, w, n } = this; if (kind[q] === STEP) return !shut[q]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = q + b * w + a; if (i + a < 0 || i + a >= w || j < 0 || j >= n) continue; if (kind[j] === STEP) { if (Math.abs(this.high[j] - this.high[q]) > GAP) return false; continue; } if (shut[j] || kind[j] === WALL) return false; } return true; }
  /* how far x, z is from the next wall or table, between the squares too, where that is known */
  gap(x, z) { const W = this.wide, q = this.at(x, z); if (!W || q < 0 || W[q] < 0) return 9; const i = (x - this.x0) / CELL - .5, j = (z - this.z0) / CELL - .5, a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, g = (k, l) => { const e = l * this.w + k; return k < 0 || k >= this.w || l < 0 || l >= this.d ? W[q] : W[e] >= 0 ? Math.min(W[e], .2) : this.kind[e] === WALL ? 0 : W[q]; }; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; }
  next(q) { const i = q % this.w; return [i ? q - 1 : -1, i < this.w - 1 ? q + 1 : -1, q >= this.w ? q - this.w : -1, q < this.n - this.w ? q + this.w : -1]; }
  /* over the edge of the ground the map decides (stroll.js) */
  edge(q) { const [x, z] = this.mid(q); return this.kind[q] === YARD && (Math.abs(x) > this.foot[0] / 2 - CELL * 1.6 || Math.abs(z) > this.foot[1] / 2 - CELL * 1.6); }
  flood(from) { const seen = new Uint8Array(this.n), Q = []; for (const q of from) if (q >= 0 && !seen[q] && this.fits(q)) { seen[q] = 1; Q.push(q); } while (Q.length) { const q = Q.pop(); for (const e of this.next(q)) if (e >= 0 && !seen[e] && this.fits(e) && this.level(q, e)) { seen[e] = 1; Q.push(e); } } return seen; }
  /* the cheapest way from what is reached to a square that will do: a clear square costs one, one with something on it sixteen, a wall can't be passed. What stands on it no longer counts */
  clear(from, will) {
    const cost = new Float32Array(this.n).fill(1e9), back = new Int32Array(this.n).fill(-1), B = [[]]; for (let q = 0; q < this.n; q++) if (from[q]) { cost[q] = 0; B[0].push(q); }
    const price = (q) => { if (this.kind[q] === STEP) return -1; let n = 0; for (const j of this.round_(q)) { if (this.kind[j] === WALL) return -1; if (this.kind[j] === STEP) { if (!this.level(q, j)) return -1; continue; } if (this.shut[j]) n++; } return n ? 4 + n * 2 : 1; };
    for (let c = 0; c < B.length; c++) for (const q of B[c] || []) { if (cost[q] < c) continue; if (c && will(q)) { let e = q, n = 0; while (e >= 0 && !from[e]) { for (const j of this.round_(e)) if (this.shut[j] && this.kind[j] !== STEP) { this.shut[j] = 0; n++; if (this.wide) this.wide[j] = -1; } if (this.wide) this.wide[e] = -1; e = back[e]; } this.cleared += n; return true; } for (const e of this.next(q)) { if (e < 0) continue; const p = price(e); if (p < 0) continue; const k = c + p; if (k < cost[e]) { cost[e] = k; back[e] = q; (B[k] ||= []).push(e); } } }
    return false;
  }
  reach() {
    const { Q } = this, { up, down } = Q, by = (F, u) => this.at(...place(F, u, 0)), /* before the end of a flight of a plan, where there is room for him */ end = (F, k) => { for (let o = .04; o < ZONE; o += .01) { const q = this.at(...port(F, k, o)); if (q >= 0 && this.fits(q)) return q; } return this.at(...port(F, k, .06)); }; /* upstairs he comes from the stairs, not from a door */ const home = Q.plan && Q.f ? Q.downs.map((F) => end(F, 1)) : down ? [by(down, down.L / 2 + CELL * 1.6), by(down, down.L / 2 - CELL * .6)] : this.outs.map((o) => o.q); if (down && !this.fits(home[0])) { const from = new Uint8Array(this.n); from[home[0]] = 1; for (const q of this.round_(home[0])) if (this.kind[q] === FLOOR) this.shut[q] = 0; } let seen = this.flood(home); const some = (fn) => { for (let q = 0; q < this.n; q++) if (seen[q] && fn(q)) return true; return false; };
    /* a door whose lane is no wider than he is */ for (const o of this.outs) { const q = this.at(o.d.x - o.d.nx * .12, o.d.z - o.d.nz * .12); if (q >= 0 && !seen[q]) { const from = new Uint8Array(this.n); from[o.q] = 1; this.clear(from, (e) => e === q); } } seen = this.flood(home);
    if (!Q.f && !some((q) => this.edge(q))) { this.clear(seen, (q) => this.edge(q)); seen = this.flood(home); }
    for (const r of Q.rooms) { const inr = (q) => { const [x, z] = this.mid(q); return this.kind[q] === FLOOR && roomIn(r, x, z) && (r.rects || x > r.x0 + THICK && x < r.x1 - THICK && z > r.z0 + THICK && z < r.z1 - THICK); }; let free = 0, got = 0, best = -1; for (let q = 0; q < this.n; q++) if (inr(q) && this.fits(q)) { free++; if (seen[q]) got++; else if (best < 0) best = q; } if (free && got < free * .5) { this.clear(seen, (q) => inr(q) && !seen[q] && this.fits(q) && this.many(q, seen) > free * .3); seen = this.flood(home); } }
    /* and to the foot of the next stairs */ for (const F of Q.plan ? Q.ups : up ? [up] : []) { const q = Q.plan ? end(F, -1) : by(up, -up.L / 2 - CELL * 1.6); if (q >= 0 && !seen[q]) { this.clear(seen, (e) => e === q); seen = this.flood(home); } }
    this.seen = seen;
  }
  /* how much floor hangs together with q */
  many(q, seen) { if (this.lump && this.lump.has(q)) return this.lump.get(q); const S = this.flood([q]); let n = 0; const L = []; for (let e = 0; e < this.n; e++) if (S[e] && !seen[e]) { n++; L.push(e); } this.lump ??= new Map(); for (const e of L) this.lump.set(e, n); return n; }
  /* may he stand there? Off the net it isn't for this building to say: null */
  may(x, z) { const q = this.at(x, z); return q < 0 ? null : !!this.seen[q]; }
  /* from x, z by dx, dz: straight on, or along what is in the way. Gives where he comes to, which is always a place he may stand; null when he is off the net. A square from which nothing is seen (he was there when the house went up) lets him out to the nearest that is */
  go(x, z, dx, dz) {
    const n = Math.max(1, Math.ceil(hyp(dx, dz) / (CELL * .5))), ok = (a, b) => this.may(a, b) !== false; if (this.may(x, z) === false) return this.near(x, z);
    for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n; if (ok(x + a, z + b)) { x += a; z += b; } else if (ok(x + a, z)) x += a; else if (ok(x, z + b)) z += b; else break; } return [x, z];
  }
  near(x, z) { let best = null, bd = 1e9; for (let q = 0; q < this.n; q++) if (this.seen[q]) { const m = this.mid(q), d = hyp(m[0] - x, m[1] - z); if (d < bd) { bd = d; best = m; } } return best; }
  height(x, z) { const q = this.at(x, z); return q < 0 ? 0 : this.high[q]; }
  indoors(x, z) { const q = this.at(x, z); return q >= 0 && (this.kind[q] === FLOOR || this.kind[q] === STEP); }
}

/* ---------- the light in it ---------- */
/* Under a roof there is no sky. What light there is comes in at the windows and an open door, and from the fire and the candles; the
   sun comes in only where a line to it goes through a window, so it lies on the floor in the shape of the panes. The stone, the wood
   and the cloth are painted by the game's own shader (glsl.js, OBJ_FRAG): this takes that text as it is, and changes three places in
   it, which are looked for by their words. A place that isn't found is left as it was, and the test says so */
const MAXW = 10, MAXL = 6;
export const LIGHTS = /* glsl */`uniform int uInLN, uInWN; uniform vec4 uInL[${MAXL}], uInWA[${MAXW}], uInWB[${MAXW}]; uniform vec4 uInC[${MAXL}]; uniform vec3 uInAir; uniform float uInLit, uInWT[${MAXW}]; uniform vec2 uInWF[${MAXW}], uInLF[${MAXL}]; /* from which floor up to which ceiling the light of each of them reaches */
/* A window as glaziers made it about 1300: small pieces in lead, a blue ground, round pictures one over the other on red, and a border of red and white. q: from the middle of the window; hw: half its width; w: how wide a pixel is there. rgb: what comes through; a: how much of it is lead */
vec4 pane(vec2 q, float hw, float w){
  float in_=hw-.013, bw=hw-abs(q.x), lead=0., per=in_*2.18, k=floor(q.y/per+.5), R=in_*.90; vec2 m=vec2(q.x,q.y-k*per); float d=length(m); vec3 c; float s;
  /* the pieces: no two alike */ vec2 g=q/.0155, f=floor(g); float d1=9., d2=9.; vec2 id=f; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=f+vec2(x,y), r=o+.5+(vec2(h21(o+3.1),h21(o+8.7))-.5)*.72-g; float e=dot(r,r); if(e<d1){ d2=d1; d1=e; id=o; } else if(e<d2) d2=e; } s=h21(id+k*1.7); float edge=(sqrt(d2)-sqrt(d1))*.0155;
  if(bw<.013){ float b=floor(q.y/.021), fy=abs(fract(q.y/.021)-.5)*.021; c=mod(b,2.)<.5?vec3(.50,.020,.016):vec3(.62,.60,.44); s=h21(vec2(b,7.)); edge=min(.0105-fy,min(bw,abs(bw-.013))); }
  else if(d<R){ float r2=d/R; c=r2>.86?(s<.5?vec3(.80,.46,.06):vec3(.66,.64,.48)):r2>.50?(s<.80?vec3(.46,.014,.014):s<.92?vec3(.20,.02,.14):vec3(.78,.42,.05)):(s<.30?vec3(.74,.68,.50):s<.52?vec3(.03,.24,.08):s<.72?vec3(.76,.40,.05):s<.88?vec3(.03,.08,.46):vec3(.30,.03,.16)); edge=min(edge,min(R-d,min(abs(d-R*.86),abs(d-R*.50)))); }
  else { c=s<.78?vec3(.014,.045,.42):s<.90?vec3(.03,.12,.50):s<.96?vec3(.48,.018,.016):vec3(.66,.64,.48); edge=min(edge,min(d-R,abs(bw-.013))); }
  /* blown by hand: thick here, thin there */ c*=.50+1.0*h21(id+21.3+k); lead=(1.-smoothstep(.0009,.0017+w,edge))*clamp(.0034/(.0026+w),.0,1.); /* iron bars across it hold it up */ float b=abs(fract(q.y/(per*.5)+.25)-.5)*per*.5; b=per*.25-b; lead=max(lead,(1.-smoothstep(.0014,.0022+w,b))*clamp(.004/(.002+w),.0,1.)); return vec4(c,lead); }
vec3 litIn(vec3 alb, vec3 N, vec3 P, float ao, float wrap){
  /* what is thrown back and forth between the walls until it comes from everywhere */ vec3 l=uInAir*(.84+.16*N.y)*(ao*.75+.25); vec3 sun=vec3(0.);
  for(int i=0;i<${MAXW};i++){ if(i>=uInWN) break; if(P.y<uInWF[i].x||P.y>uInWF[i].y) continue; vec3 n=vec3(uInWB[i].x,0.,uInWB[i].y), d=uInWA[i].xyz-P; float hw=uInWA[i].w, hh=uInWB[i].z, r2=dot(d,d), way=dot(d,n); if(way<=0.) continue; vec3 D=d*inversesqrt(max(r2,1e-5)); float area=4.*hw*hh;
    float st=uInWT[i]; l+=uSky*mix(vec3(1.),vec3(.70,.60,.78),st)*(max(dot(N,D)*.8+.2,0.)*max(dot(D,n),0.)*area/(r2*1.5+area)*3.4*uInWB[i].w)*(ao*.7+.3);
    float s=dot(uSun,n); if(s>.03&&uInWB[i].w>.0){ float t=way/s; vec3 q=P+uSun*t-uInWA[i].xyz; float a=dot(q,vec3(-n.z,0.,n.x)), e=.003+t*.010, k=smoothstep(hw+e,hw-e,abs(a))*smoothstep(hh+e,hh-e,abs(q.y)); if(k>.01){ vec3 tint=vec3(1.);
      if(st>.5){ /* through colored glass the sun lays the same colors on the floor, the softer the farther they fall */ float b=e*.7+.0012; vec4 g0=pane(vec2(a+b,q.y+b*.4),hw,b), g1=pane(vec2(a-b*.4,q.y+b),hw,b), g2=pane(vec2(a-b,q.y-b*.4),hw,b), g3=pane(vec2(a+b*.4,q.y-b),hw,b); tint=(g0.rgb*(1.-g0.a)+g1.rgb*(1.-g1.a)+g2.rgb*(1.-g2.a)+g3.rgb*(1.-g3.a))*.62; }
      else { /* the shadow of the bars, softer the farther it falls */ vec2 g=abs(fract(vec2(a,q.y)/vec2(.026,.034))-.5); k*=mix(.72,.34+.66*smoothstep(.5,.5-.09-e*6.,max(g.x,g.y)),smoothstep(.030,.006,e)); }
      k*=shadowAt(uInWA[i].xyz+n*.16,n); sun=max(sun,k*tint); } } }
  l+=uSunCol*(sun*clamp((dot(N,uSun)+wrap)/(1.+wrap),0.,1.)*cloudShade(P.xz));
  /* a flame is never still: it leans, so the light and the shade of a beam move on the wall */
  for(int i=0;i<${MAXL};i++){ if(i>=uInLN) break; if(P.y<uInLF[i].x||P.y>uInLF[i].y) continue; float ph=float(i)*7.31; vec2 w=texture(tNoise,vec2(uTime*.31+ph,ph*.37)).rg-.5; vec3 d=uInL[i].xyz+vec3(w.x,abs(w.y)*.5,w.y)*.050-P; float r2=dot(d,d), fl=.86+.14*sin(uTime*7.9+ph)*sin(uTime*5.3+ph*1.7)+w.x*.55; l+=uInC[i].rgb*(uInL[i].w*fl*(max(dot(N,d*inversesqrt(max(r2,1e-5))),0.)*.92+.08)/(1.+r2*uInC[i].w))*(ao*.6+.4); }
  return alb*l; }
`;
const CALL = "vec3 lit(vec3 alb, vec3 N, vec3 P, float ao, float hgt, float wrap){";
const PLACES = [
  /* light */ [CALL, LIGHTS + CALL + " return litIn(alb,N,P,ao,wrap);"],
  /* nothing rains on a wall in here: no damp at its foot and no moss */ ["c*=mix(1.,.62,smoothstep(.22,.0,vY)*.7);", ""],
  /* plain color with a skin of its own: stone as hewn, clay under its glaze, bread. And everything is as large as it is beside a man: a board as wide as his foot is long, a flag as long as his pace */ ["if(real){ vec2 w=", `if(m==0&&uPhoto>.5&&vM.y>.5){ int k=int(vM.y+.5); vec2 w=abs(N.y)>.7?vW.xz:vec2(abs(N.x)>abs(N.z)?vW.z:vW.x,vW.y); vec4 g=texture(tNoise,w*(k==2?2.3:7.)+vM.y*.3); if(k==1){ float hg; vec3 t=scan(24,w,3.4,1.0,N,hg); float a=dot(textureLod(tPh,vec3(.5,.5,24.),9.).rgb,vec3(.33)); a*=a; c*=mix(1.,clamp(dot(t,vec3(.33))/max(a,.01),.35,1.9),.62)*(.82+.36*g.g); } else if(k==2){ c*=.86+.26*g.g; vec3 V=uEye.w>0.?normalize(uEye.xyz-vW):uViewDir; float r=1.-abs(dot(N,V)); spec=.05*r*r+.03*smoothstep(.55,.95,N.y*.5+.5); } else { c*=mix(.66,1.22,g.b)*(.92+.2*nz.a); } }
  if(real){ vec2 w=`],
  /* a flame is as bright as it is and no brighter: over a table at night it would be a white hole. And what shines, shines with the light of the room, not with a sun that isn't in it */ ["mix(.05,1.,wick(vSeed-100.)):1.); c*=.35; ao=1.; }", "1.:1.); if(vC.a<.6&&uInLit<.35) discard; /* nobody burns a candle by daylight */ if(vC.a>.6&&vC.a<.9) { vec4 g=pane(vUv,vC.a-.62,length(fwidth(vUv))*.7); vec3 V=normalize(uEye.xyz-vW); /* the day behind it, and more of it where the sun stands behind the glass one looks through */ em=g.rgb*(1.-g.a)*(uSky*1.55+uSunCol*(.16+1.1*pow(max(dot(-V,uSun),0.),6.)))*(.66+.68*nz.g)*(.90+.20*nz.b); } else em*=vec3(.80,.60,.34); c*=.02; ao=1.; }"], ["N.y*.5+.5)*uSky*.9; }", "N.y*.5+.5)*uInAir*2.2; }"],
  ["vec3 r=lit(c,N,vW,ao,max(vY,0.),wrap)+em; if(spec>0.) r+=spec*uSunCol*.35*shadowAt(vW,N);", "vec3 li=lit(vec3(1.),N,vW,ao,max(vY,0.),wrap), r=c*li+em+spec*li*.55;"],
  /* and it is whitewashed: less of the stains that the photograph of an old outer wall has */ ["c=scan(l,at,sc,bu,N,hg);", "if(m==2) sc=2.6; else if(m==6) sc=3.3; else if(m==7) sc=2.4; else if(m==4) sc=1.3; else if(m==1&&!cut) sc=1.9; else if(m==3||foot) sc=2.5; else if(m==19) sc=2.3; else if(m==22) sc=1.8; else if(m==15) sc=1.6; c=scan(m==4?5:l,at,sc,bu,N,hg); if(m==6||m==7){ /* the photograph is of a board with bright knots, and repeats: from above they are specks, but here they would look back at him in rows. They stay as dark as old knots are */ vec3 me=lin(textureLod(tPh,vec3(.5,.5,float(l)),9.).rgb); float k=dot(c,vec3(.34,.42,.24))/max(dot(me,vec3(.34,.42,.24)),.004), warm=c.r/max(c.b,.004)*me.b/max(me.r,.004); c=mix(c,me*(.44+.22*min(k,1.4))*vec3(1.,.95,.88),smoothstep(1.15,2.0,k*mix(1.,warm,.5))*.94); } if(m==4) c=mix(vec3(.40,.38,.34),c,.42);"],
];
/* the game's text for buildings, for use under a roof; and how many of the places it changes were found */
export function inShader(text) { let found = 0; for (const [a, b] of PLACES) if (text.includes(a)) { text = text.replace(a, () => b); found++; } return { text, found, all: PLACES.length }; }

/* ---------- a building he is in ---------- */
/* S: the scene; Batch and toGeometry: the scene's own (scene.js). One building at a time: its rooms, and
   around them the house with its doors and windows open. The street's own drawing of it is put aside meanwhile */
/* the page's own kind of a pair of numbers; anything with x and y will do */ const pairOf = (S) => { for (const k in S.U) { const v = S.U[k].value; if (v && v.isVector2) return v.constructor; } return class { constructor(x = 0, y = 0) { this.isVector2 = true; this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } toArray(a, i) { a[i] = this.x; a[i + 1] = this.y; return a; } }; };
export class Within {
  constructor(S, Batch, toGeometry) {
    Object.assign(this, { S, Batch, toGeometry }); const o = S.M.obj, Four = S.U.uCutBox.value.constructor, Three = S.U.uHaze.value.constructor, Two = pairOf(S), many = (n, K) => ({ value: Array.from({ length: n }, () => new K()) }), num = (value = 0) => ({ value });
    this.u = { uInLN: num(), uInWN: num(), uInL: many(MAXL, Four), uInWA: many(MAXW, Four), uInWB: many(MAXW, Four), uInC: many(MAXL, Four), uInAir: { value: new Three() }, uInLit: num(), uInWT: { value: new Float32Array(MAXW) }, uInWF: many(MAXW, Two), uInLF: many(MAXL, Two) };
    /* no weather gets in, and nothing of the rooms is cut away with the house */ const dry = { uSnow: num(), uWet: num(), uMist: num(), uNewN: num() };
    this.mat = new o.constructor({ glslVersion: o.glslVersion, vertexShader: o.vertexShader, fragmentShader: inShader(o.fragmentShader).text, uniforms: { ...o.uniforms, ...dry, ...this.u }, side: o.side }); this.on = null;
    /* the same as the street's, but not cut away with it */ const own = (m) => new m.constructor({ glslVersion: m.glslVersion, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...m.uniforms, uNewN: num() }, side: m.side, colorWrite: m.colorWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }); this.out = own(o); this.outD = own(S.M.objD);
  }
  /* Q: a Floor; H: its Shell; at: [x, y, z, yaw, k], where the building's own piece stands, and how large. The house of the street makes room for this one, which looks the same and has its doors and windows open */
  enter(Q, H, at) {
    this.leave(); const S = this.S, [x, y, z, yaw, k] = at, own = this.street(H.key, x, z), L = [], set = (mesh, mats, lift, seed = own[0]) => { if (!mesh.idx.length) return null; const b = new this.Batch(this.toGeometry(mesh), mats); b.list.push(x, y, z, yaw, lift, seed, 0, k); b.commit(); L.push(b); return b; }, both = [[S.main, this.out, 1], [S.shade, this.outD, 0]];
    const o = this.on = { Q, H, x, y, z, yaw, k, c: Math.cos(yaw) * k, s: Math.sin(yaw) * k, L, set, f: 0, fl: [], inner: null, own, both, in: null }; o.fl.push(this.floor(Q)); o.low = set(H.low, both, own[1]); o.top = set(H.top, both, own[1]);
    o.leaves = H.leaves.map((q) => { const b = new this.Batch(this.toGeometry(q.mesh), [[S.main, this.out, 1], [S.main, this.mat, 1]]); b.list.push(0, 0, 0, 0, 0, .5, 0, k); L.push(b); return { ...q, b, a: -1 }; });
    this.open = new Map(); S.cuts = [{ x, z, h: -1, neat: 1 }]; S.U.uCutBox.value.set(0, 0, 0, 0); const F = S.B && S.B.flame; if (F) { const { commit } = Object.getPrototypeOf(F); this.fire = F; F.commit = () => { this.quench(F.list); commit.call(F); }; } this.turn(false); H.leaves.forEach((_, i) => this.swing(i, 0)); /* it looks the same and casts the same shadow as the one that stood there: only the flames are sorted anew */ if (F) F.commit(); return o;
  }
  /* a forge or an oven that is drawn on the house for the street burns with a flame of the street's. Where the house has made room for its rooms that flame would hang in the air: it is left out while he is near */
  quench(F) {
    const o = this.on; if (!o) return; const { A, B } = F, out = this.quenched = []; let n = 0; for (let i = 0; i < F.n; i++) {
      const q = i * 4, y = (A[q + 1] - o.y) / o.k; let in_ = false; if (Math.abs(A[q] - o.x) < 6 && Math.abs(A[q + 2] - o.z) < 6) { const [x, z] = this.local(A[q], A[q + 2]); in_ = o.fl.some((f) => f && f.Q.rooms.some((r) => roomIn(r, x, z) && y > f.Q.y - .02 && y < f.Q.y + r.H)); }
      if (in_) { out.push([...A.subarray(q, q + 4), ...B.subarray(q, q + 4)]); continue; } if (n !== i) for (let j = 0; j < 4; j++) { A[n * 4 + j] = A[q + j]; B[n * 4 + j] = B[q + j]; } n++;
    } F.n = n;
  }
  /* a floor of rooms, what is under the roof there, and the dark over stairs that lead nowhere yet */
  floor(Q) { const { set } = this.on, m = [[this.S.main, this.mat, 1]]; return { Q, rooms: set(Q.mesh, m, 0, .5), loft: set(Q.loft, m, 0, .5), lid: Q.lid ? set(Q.lid, m, 0, .5) : null }; }
  /* floor n is there too, and low is the house round all of them (Shell.raise) */
  raise(n, Q, low) { const o = this.on; if (!o || o.fl[n]) return; o.fl[n] = this.floor(Q); if (low) { if (o.inner) this.drop(o.inner); o.inner = o.set(low, [o.both[0]], 0, o.own[1]); } this.dress(); this.first(); }
  drop(b) { const { L } = this.on, i = L.indexOf(b); if (i >= 0) L.splice(i, 1); for (const m of b.meshes) m.parent.remove(m); b.geo.dispose(); }
  /* he is on floor f now */
  stands(f) { const o = this.on; if (!o || o.f === f || !o.fl[f]) return; o.f = f; o.Q = o.fl[f].Q; this.dress(); }
  /* what is to be seen: from the street the ground floor, from within the floor he is on and those next to it */
  dress() { const o = this.on, in_ = !!o.in, see = (b, on) => { if (b) for (const m of b.meshes) m.visible = on; }, near = (i) => (in_ ? Math.abs(i - o.f) < 2 : i === 0) && !!o.fl[i]; o.fl.forEach((q, i) => { if (!q) return; see(q.rooms, near(i)); see(q.loft, in_ && near(i)); see(q.lid, near(i) && !near(i + 1)); }); if (o.low) { see(o.low, true); if (in_ && o.inner) o.low.meshes[0].visible = false; } see(o.inner, in_); if (o.top) { see(o.top, true); o.top.meshes[0].visible = !in_; } }
  leave() { const o = this.on; if (!o) return; this.on = null; if (this.fire) { const F = this.fire; delete F.commit; this.fire = null; if (this.quenched && this.quenched.length) { for (const e of this.quenched) F.list.push(...e); F.commit(); } this.quenched = null; } for (const b of o.L) { for (const m of b.meshes) m.parent.remove(m); b.geo.dispose(); } this.S.cuts = null; }
  /* what makes the house of the street the one it is, and no other: [its seed, how far its walls are stretched] */
  street(key, x, z) { for (const [n, q] of this.S.batches || []) if (n.startsWith(key + "|")) { const { A, B } = q.list; for (let i = 0; i < q.list.n; i++) if (Math.abs(A[i * 4] - x) + Math.abs(A[i * 4 + 2] - z) < .03) return [B[i * 4 + 1], B[i * 4]]; } return [0, 0]; }
  /* he is in the house, or out of it: the roof over him is the one of the rooms, or the one of the street */
  turn(inside) { const o = this.on; if (!o || o.in === inside) return; o.in = inside; this.dress(); for (const l of o.leaves) { l.b.meshes[0].visible = !inside; l.b.meshes[1].visible = inside; } /* what is nearest is drawn first when he is in here: behind these walls the town need not be painted at all */ this.first(); }
  first() { const o = this.on; if (o) for (const b of o.L) for (const m of b.meshes) if (m.material === this.mat) m.renderOrder = o.in ? -5 : 1; }
  /* door i stands a wide open: 0 shut, 1 as far as it goes, inward */
  swing(i, a) {
    const o = this.on, l = o && o.leaves[i]; if (!l || l.a === a) return; l.a = a; this.open.set(i, a); const [x, z] = this.world(l.x, l.z); l.b.reset(); l.b.list.push(x, o.y + l.y * o.k, z, o.yaw + l.yaw + a * 1.72, 0, .5, 0, o.k); l.b.commit(); l.b.meshes[0].visible = !o.in; l.b.meshes[1].visible = !!o.in;
  }
  /* from the building's own measure to the land's, and back */
  world(x, z) { const o = this.on; return [o.x + x * o.c + z * o.s, o.z - x * o.s + z * o.c]; }
  local(X, Z) { const o = this.on, k = o.k * o.k, x = X - o.x, z = Z - o.z; return [(x * o.c - z * o.s) / k, (x * o.s + z * o.c) / k]; }
  /* the windows and fires nearest to x, z (the land's measure), as many as the shader has room for; the last of them fade, so that none goes out with a jump. night: 0 by day, 1 when the lamps are lit */
  light(X, Z, night = 0) {
    const o = this.on; if (!o) return; const { Q, k, y } = o, u = this.u, sky = this.S.U.uSky.value, sunny = this.S.U.uSunCol.value, near = (L, max, by = (q, d) => d) => { const D = L.map((q) => { const [a, b] = this.world(q.x, q.z); return { q, a, b, d: by(q, hyp(a - X, b - Z)) }; }).sort((a, b) => a.d - b.d), far = D[max] ? D[max].d : 1e9; return D.slice(0, max).map((e) => ({ ...e, f: clamp((far - e.d) / .35, 0, 1) })); };
    /* the floors that are seen, each with its own light: it stops at the boards */ const floors = (o.in ? [o.f, o.f - 1, o.f + 1] : [0]).filter((i) => o.fl[i]).map((i) => { const F = o.fl[i].Q; return { F, far: i === o.f ? 0 : .45, lo: i ? F.y - .013 : -9, hi: o.fl[i + 1] ? F.y + F.H + .012 : 99 }; }), band = (v, q) => v.set(y + q.lo * k, y + q.hi * k);
    const L = floors.flatMap(({ F, far, lo, hi }) => [...F.windows, ...F.doors.map((d, i) => ({ ...d, gap: this.open.get(i) || 0 })).filter((d) => d.gap > .02)].map((q) => ({ ...q, far, lo, hi }))), W = near(L, MAXW, (q, d) => d + q.far), /* the game's night sky is lighter than any real one, so that he can find his way in the streets. In here it would be as light as day: a little of it is enough */ dusk = 1 - .78 * night, turn = (nx, nz) => [(nx * o.c + nz * o.s) / k, (-nx * o.s + nz * o.c) / k]; u.uInWN.value = W.length;
    W.forEach(({ q, a, b, f }, i) => { const [nx, nz] = turn(q.nx, q.nz); u.uInWA.value[i].set(a, y + (q.y + q.h / 2) * k, b, q.w / 2 * k * (q.gap || 1)); u.uInWB.value[i].set(nx, nz, q.h / 2 * k, f * dusk); u.uInWT.value[i] = q.stained ? 1 : 0; band(u.uInWF.value[i], q); });
    /* the more window the room has, the lighter it is where none is seen; and where there is little of it a candle burns by day too */
    const [lx, lz] = this.local(X, Z), R = Q.rooms.find((r) => roomIn(r, lx, lz)) || Q.rooms[0], size = floorOfRoom(R), pane = Q.windows.reduce((n, w) => n + (w.room === R.at ? w.w * w.h : 0), 0) + Q.doors.reduce((n, d, i) => n + (d.room === R.at ? d.w * d.h * (this.open.get(i) || 0) : 0), 0), share = Math.max(pane / size, Q.rooms.some((r) => r.H > Q.H + .1) ? .115 : 0) /* a high church is lit from above */, /* hardly any window at all: then candles are kept burning there */ blind = clamp(1 - share * 55, 0, 1), /* the candles in a house are lit before it is dark in the street */ lit = Math.max(clamp(night * 2.2, 0, 1), clamp(1.15 - share * 24, 0, .8 + .2 * blind)), air = clamp(share * 5, .28, .55) * dusk * (1 - .4 * night);
    /* what all the flames of the room together leave on walls they don't look at; and in a great hall the eye gets used to the dark, so each of them reaches farther */ /* and whoever stands in the dark street sees a window as a warm light, since his eye is used to less */ const hall = clamp((size - 3.6) / 5, 0, 1), street = o.in ? 0 : night, all = Q.mesh.lamps.reduce((n, { q, k }) => n + (roomIn(R, q[0], q[2]) ? k : 0), 0), warm = (.007 + .020 * clamp(all / size, 0, 1.6)) * lit * (1 + 5 * street) * (1 + 4.2 * blind * (1 - night)) * (1 + 1.5 * hall), wide = clamp(size, 1, 3.6) * (1 + .5 * hall);
    u.uInLit.value = lit; u.uInAir.value.set(sky.x * air + sunny.x * air * .22 + warm, sky.y * air + sunny.y * air * .18 + warm * .58, sky.z * air + sunny.z * air * .12 + warm * .30);
    /* a hearth burns all day */ const F = near(floors.flatMap(({ F, far, lo, hi }) => F.mesh.lamps.map(({ q, k, w }) => ({ x: q[0], z: q[2], q, w, s: k * (w === 1 ? .5 + .9 * lit : lit * (w ? 1.8 : 1.5)), far, lo, hi }))).filter((e) => e.s > .01), MAXL, (q, d) => (d + q.far) / (q.w ? 2.4 : 1)); u.uInLN.value = F.length;
    F.forEach(({ q, a, b, f }, i) => { const w = q.w; u.uInL.value[i].set(a, y + (q.q[1] + .02) * k, b, q.s * f * (1 + 1.6 * street)); band(u.uInLF.value[i], q); /* a fire reaches across a room, a candle across a table */ u.uInC.value[i].set(1.30, .60, .21, (w === 1 ? 13 : w === .6 ? 14 - 6 * hall : w ? 9 : 34) / (w === .7 || w === .6 ? 1 : wide)); });
  }
}

/* ---------- the people in it ---------- */
/* Whoever lives or works in a house is there at the hours when he would be. They are the people of the town, each with a name, an age and a trade (villagers.js), as
   they are seen in the street; nobody is made up for a room. Who is in, and at which place, goes by the rule that holds when the roof is lifted (peek.js) */
const frac = (v) => v - Math.floor(v), YOUNG = 14, SEATED = new Set(["eat", "sit", "write"]), OPEN = new Set(["tavern", "inn", "gaming", "bathhouse"]), STUDY = new Set(["library", "scriptorium"]), HEARD = new Set(["school", "chapel", "minster"]);
/* R: the realm; b: the building; out: the ids of those who are seen elsewhere just now */
export function present(R, b, out = new Set()) {
  const V = R && R.people; if (!V || !V.staff || !V.L) return null; const h = R.hour ?? 12, sleep = h >= 22 || h < 5.8, meal = h >= 6 && h < 8 || h >= 12 && h < 13.4 || h >= 18 && h < 21.5, adult = (p) => V.age(p) >= YOUNG, home = V.home(b.id), staff = V.staff(b.id), idle = (n) => V.L.filter((p) => adult(p) && !p.w).slice(0, n); let L;
  if (home.length) L = [...home.filter((p) => sleep || meal || !p.w || !adult(p) && frac(p.id * .37) < .5), ...(sleep ? [] : staff)];
  else if (OPEN.has(b.type)) { const K = R.comforts, n = sleep ? 1 : meal ? 12 : 4; L = [...staff, ...V.L.filter((p) => adult(p) && p.w !== b.id && (b.type !== "tavern" && b.type !== "inn" || !K || K.merry < .5 || K.drinks(p))).slice(0, n)]; }
  else if (b.type === "school") L = sleep ? [] : [...staff, ...V.L.filter((p) => !adult(p) && V.age(p) >= 5)];
  else if (b.type === "chapel" || b.type === "minster") L = sleep ? [] : [...staff, ...idle(6)];
  else if (b.type === "keep") L = sleep ? staff.slice(0, 2) : meal ? [...staff, ...idle(10)] : staff;
  else if (STUDY.has(b.type)) L = sleep ? [] : [...staff, ...idle(3)];
  else L = sleep ? staff.filter((p, i) => !i || !p.h) : staff;
  return { L: [...new Set(L)].filter((p) => !(p.m > 0) && !out.has(p.id)), sleep, meal, home: home.length > 0, adult };
}
/* Q: a floor; who: those who are in and have no place yet; last: there is no floor over it. Each gets a place of its uses: [person, place] */
export function placed(Q, who, W, last = true) {
  const U = Q.uses, of = (...k) => U.filter((u) => k.includes(u[5])), beds = of("sleep"), work = of("work", "serve", "write", "pray", "cook"), seats = of("eat", "sit"); let L = who, spots;
  if (W.sleep) { spots = beds; if (last || !Q.f && !beds.length) spots = [...beds, ...seats.slice(0, 1)]; if (!W.home) L = L.slice(0, Math.max(1, beds.length)); }
  else if (W.home) { if (Q.f) L = L.filter((p) => !W.adult(p) || frac(p.id * .71) < .25); spots = [...work.filter((u) => u[5] === "cook"), ...(W.meal ? seats : []), ...work.filter((u) => u[5] !== "cook"), ...seats]; }
  else spots = [...work, ...seats];
  /* a small child neither cooks nor weighs gold */ const o = [], left = [...spots]; for (const p of L) { const i = left.findIndex((u) => W.sleep || W.adult(p) || u[5] === "eat" || u[5] === "sit"); if (i < 0) { if (!left.length) break; continue; } const [u] = left.splice(i, 1); o.push([p, u]); /* and nobody stands in another's lap */ for (let j = left.length - 1; j >= 0; j--) if (hyp(left[j][0] - u[0], left[j][1] - u[1]) < (u[3] === 9 ? .15 : .095)) left.splice(j, 1); } return o;
}
/* What they do in a room and nobody does in the street: 40 asleep, 41 a cup or a bite at the table (t: 0 to 1), 42 telling something with the hands, 43 a bow (t: 0 to 1), 44 standing at ease. The part of the number after the point turns the head */
const POSES = /* glsl */`else if(a==40){ fall=1.5208; float q=sin(uTime*1.25+sd*20.); aL=vec2(.06+.01*q,.05); aR=vec2(.10+.01*q,.03); eL=.16; eR=.22; lL=.03; lR=-.02; kL=.06; kR=.02; hd=.10; hy=(fract(sd*9.)-.5)*.8; }
    else if(a==41||a==42||a==45){ drop=.24; lL=1.23; lR=1.17; kL=1.20; kR=1.27; float q=sin(uTime*1.1+sd*9.); bob=q*.003; if(a==41){ float u=smoothstep(0.,.32,t)*(1.-smoothstep(.62,.95,t)); aL=vec2(.62,.12); eL=.95; aR=vec2(mix(.66,1.02,u),mix(.10,-.20,u)); eR=mix(.92,1.92,u); lean=mix(.13,.03,u); hd=.16*u-.06; wp=-.30*u; } else if(a==42){ aL=vec2(.60+.10*sin(t*.7),.10); eL=.95; aR=vec2(.82+.22*S,.12+.16*C); eR=1.15+.30*sin(t*1.7+1.); lean=.05+.03*S; hd=.05*sin(t*.9); } else { aL=vec2(.62,.02); aR=vec2(.60,.02); eL=.90; eR=.95; lean=.10+.01*q; hd=-.05-.30*t+.05*sin(uTime*.4+sd*30.); } }
    else if(a==43){ float u=smoothstep(0.,.32,t)*(1.-smoothstep(.62,1.,t)); lean=.72*u; hd=-.30*u; aR=vec2(.62*u,.08-.42*u); eR=.18+1.25*u; aL=vec2(-.10*u,.08+.10*u); lL=.16*u; lR=-.20*u; kR=.14*u; }
    else if(a==46){ float q=sin(t*.6+sd*9.); aL=vec2(.50+.12*sin(t*.8),-.02); eL=1.15+.10*q; aR=vec2(.85+.30*S*(.5+.5*q),.14+.12*C); eR=1.05+.30*sin(t*1.3+1.); hy=.40*sin(t*.31+sd*6.); hd=-.04; bob=.003*S; tw=.10*q; lL=.05; lR=-.04; }
    else if(a==44){ float q=sin(uTime*1.1+sd*30.); aL=vec2(.40,-.30); aR=vec2(.44,-.32); eL=1.05+.02*q; eR=1.00+.02*q; bob=q*.003; lean=-.02; tw=.05*sin(uTime*.23+sd*40.); }
    `;
const NOTE = "else if(a==9){", HEADS = "bool L=b==2||b==4||b==6||b==8||b==11;";
/* the street's own shader for people (army-gl.js), under a roof. found: how many of the places it changes were there */
export function folkShader(vert, frag) {
  let found = 0; const swap = (s, a, b, all) => { if (!s.includes(a)) return s; found++; return all ? s.split(a).join(b) : s.replace(a, () => b); };
  vert = swap(vert, NOTE, POSES + NOTE); vert = swap(vert, HEADS, "if(a>=40) hy+=(iB.x-float(a))*2.6; " + HEADS);
  /* they are lit as the room is, not by a sky that isn't there */ const at = frag.lastIndexOf("void main(){"); let head = frag.slice(0, at), body = frag.slice(at); if (at >= 0) found++; head = swap(head, CALL, LIGHTS + CALL + " return litIn(alb,N,P,ao,wrap);");
  body = swap(body, "uViewDir", "toEye", true); body = swap(body, "uSunCol", "(uInAir*1.6)", true); body = swap(body, "uSky", "(uInAir*2.)", true); body = body.replace("void main(){", "void main(){ vec3 toEye=uEye.w>0.?normalize(uEye.xyz-vW):uViewDir;"); return { vert, frag: head + body, found, all: 7 };
}
/* what a figure and his clothes are drawn with, fetched when the first house with people in it is opened. In the page all of it is there already */
let wares = null; const fetchWares = () => (wares ||= Promise.all([import("../../../../kit/vendor/three/build/three.module.min.js"), import("./glsl.js"), import("./army-gl.js"), import("./crowd.js"), import("./beasts.js")]).then(([THREE, G, A, C, B]) => (wares = { THREE, G, A, C, B })).catch(() => (wares = { none: true })));
export const figure = async (name) => { const [{ FOLK, GEAR, BEASTS }, { blocks }] = await Promise.all([import("./wardrobe.js"), import("./lighter.js")]), f = FOLK[name] || GEAR[name] || BEASTS[name]; if (!f) return null; const { p, n, c, m, i } = blocks(f()); return { p, n, c, m, i }; };
/* how near Lord Joseph has to be for them to look up; how near for whoever stands to turn and bow; when they go back to what they were doing */
const PACE = .20, STRIDE = 25.5, /* tiles a second, and how far his legs swing for a tile */ SEEN = 1.5, GREET = .80, AGAIN = 1.25, CUPS = 24, LIFT = .022;
/* a blanket over somebody who lies on his back: his feet at 0, his head towards -z. straw: a sack of it under him, with a sheet over it */
function blanket(B, k, c, id, straw) {
  if (straw) { B.box(0, -.020, -.125, .125, .024, .32, { m: M.HAY, c: "#c9ad68", ao: 1 }); B.box(0, .003, -.125, .118, .005, .30, { m: M.CLOTH, c: "#cdbf9f", ao: 1 }); }
  /* a cloth lies on him: over his feet, his legs and his arms, down onto the bed beside him, and over its edge. top: how high he is under it at t (0 his feet, 1 his chest); base: the bed; half: how far it lies flat */
  const L = .228 * k, n = 20, half = straw ? .060 : .0735, hang = straw ? .020 : .034, base = straw ? .0115 : .0158, fall = [0, .010, .022, .034].filter((v) => v <= hang), side = [...[0, .008, .016, .025, .033, .041, .049, .057, .066].filter((v) => v < half - .004), half, ...fall.slice(1).map((v) => half + v), half + hang], S = [...side.slice(1).reverse().map((v) => -v), ...side], fat = .55 + .45 * k;
  const top = (x, t) => { const q = Math.abs(x), feet = Math.exp(-(((t - .185) / .055) ** 2)), legs = 1 - smooth(.48, .62, t), /* and it is tucked in at the end */ end = smooth(.015, .150, t), wide = (.030 + .021 * smooth(.44, .66, t)) * (.5 + .5 * k), up = (.036 + .021 * feet + .008 * smooth(.46, .70, t)) * fat, body = (1 - smooth(wide * .62, wide * 1.42, q)) * end, dip = legs * (1 - feet * .4) * .010 * Math.exp(-((x / .010) ** 2)); return base + Math.max(0, (up - dip) * body) + /* folds: they run from him to the edge, and none is like the next */ .0015 * Math.sin(t * 23 + id * 1.7 + q * 34) * smooth(.012, .040, q) * (1 - body * .6) + .0006 * Math.sin(t * 47 + x * 80 + id); };
  const at = (v, t) => { const q = Math.abs(v), e = Math.sign(v), z = .033 - t * L; if (q <= half) return [v, top(v, t), z]; const d = q - half, w = .0035 * Math.sin(t * 24 + id + e) * d / hang; return [e * (half + .004 * Math.min(1, d / .008) + w), top(e * half, t) - d + .002 * (1 - Math.min(1, d / .008)), z]; };
  const nor = (v, t) => { const a = at(v - .003, t), b = at(v + .003, t), c = at(v, t - .012), d = at(v, t + .012), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], r = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return r[1] < 0 && Math.abs(v) <= half || r[0] * v < 0 && Math.abs(v) > half ? r.map((q) => -q) : r; };
  B.plain = (B.plain || 0) + 1; const pale = tone(c, 1.5); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, stripe = i === 5 || i === 7; for (let j = 0; j < S.length - 1; j++) { const q = [[S[j], t0], [S[j + 1], t0], [S[j + 1], t1], [S[j], t1]]; B.poly(q.map(([v, t]) => at(v, t)), { m: M.CLOTH, c: i >= n - 2 ? "#ddd2b8" : stripe ? pale : c, n: q.map(([v, t]) => nor(v, t)), uv: q.map(([v, t]) => [v, t * L]), ao: 1 }); } } B.plain--;
}
/* his arms on a banner: a sword upright in a flame, gold on green, with a gold hem. x, y: the middle of it */
function arms(B, x, y, z, k_ = 0) {
  const N = [0, 0, 1], put = (P, c, k = 0, m = M.CLOTH) => B.poly(P.map(([a, b]) => [x + a * (k_ || 1.22), y + b * (k_ || 1.22), z + k]), { m, c, n: P.map(() => N), ao: 1 }), bar = (a0, a1, b0, b1, c, k, m) => put([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], c, k, m), gold = "#c9922a", dark = "#3a2a17";
  put([[0, -.030], [.020, -.024], [.027, -.004], [.019, .008], [.023, .030], [.008, .020], [0, .055], [-.008, .024], [-.022, .034], [-.018, .008], [-.027, -.006], [-.020, -.024]], gold); put([[0, -.024], [.012, -.018], [.016, -.004], [.009, .006], [.011, .017], [0, .032], [-.010, .019], [-.008, .006], [-.016, -.006], [-.012, -.018]], "#e6b64a", .0006);
  /* the sword is sewn on with a dark edge, or it would be lost in the flame */ put([[-.0052, -.014], [.0052, -.014], [.0052, .038], [0, .049], [-.0052, .038]], dark, .0010); bar(-.0150, .0150, -.0190, -.0120, dark, .0011); bar(-.0036, .0036, -.0355, -.0175, dark, .0010);
  put([[-.0030, -.014], [.0030, -.014], [.0030, .036], [0, .044], [-.0030, .036]], "#e9ecee", .0014, 0); bar(-.013, .013, -.0175, -.0135, "#e9ecee", .0016, 0); bar(-.0020, .0020, -.034, -.0175, "#b9c0c6", .0015, 0); put([[0, -.0395], [.0036, -.036], [0, -.0325], [-.0036, -.036]], "#e9ecee", .0016, 0);
  if (!k_) for (const [a0, a1, b0, b1] of [[-.0355, .0355, -.0765, -.0725], [-.0355, .0355, .0690, .0705], [-.0355, -.0335, -.0725, .0690], [.0335, .0355, -.0725, .0690]]) bar(a0, a1, b0, b1, gold);
}
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const CUP = ["mug"];
export class Folk {
  static figs = new Map(); /* models that were made once, by name. null: there is none */
  /* v: the Visit they belong to */
  constructor(v) { this.v = v; this.t = 0; this.L = []; this.kits = new Map(); this.asked = new Map(); this.busy = false; }
  get R() { const v = this.v; return v.realm || v.S.sites && v.S.sites.R || null; }
  /* a house is open: they take their places on its floors as these are made */
  open(b) { this.clear(); this.b = b; const R = this.R; if (!R || !R.people) return; if (!wares) fetchWares(); this.W = present(R, b, new Set((this.v.S.hits || []).map((h) => h[0] && h[0].id))); this.rest = this.W ? [...this.W.L] : []; }
  /* the animals of the house: hounds asleep in their straw, Lord Joseph's own two before his chair, at home a cat or a dog by the fire, a cat where there is grain. They are the town's own (beasts.js, kennels.js) */
  animals(Q, G) {
    if (this.tame || !this.W || !G || !G.seen) return; const { type, id } = this.b, L = this.tame = [], n = [...String(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7), add = (kind, x, z, a, act, y = Q.y) => { const e = { kind, x, z, a, act, y, f: 0, sd: frac(n * .377 + L.length * .29), up: 0 }; L.push(e); return e; };
    for (const [i, e] of (Q.kit || []).filter((e) => e.name === "houndbed").entries()) add(["talbot", "brachet", "gazehound"][(i + n) % 3], e.x + Math.sin(e.a + HP) * .015, e.z + Math.cos(e.a + HP) * .015, e.a + HP + (i % 2 ? .25 : PI - .2), 18, Q.y + .034);
    const fire = Q.uses.find((u) => u[5] === "cook"), chair = Q.uses.find((u) => u[5] === "rule"), near = (u, lo, hi, big = .085) => { let best = null, bd = 9; for (let q = 0; q < G.n; q++) { if (!G.seen[q] || G.kind[q] !== FLOOR) continue; const [x, z] = G.mid(q), d = hyp(x - u[0], z - u[1]); if (d < lo || d > hi || d + .1 * h1(q) >= bd || Q.uses.some((v) => hyp(v[0] - x, v[1] - z) < .115) || L.some((e) => hyp(e.x - x, e.z - z) < .24) || Q.doors.some((e) => hyp(e.x - x, e.z - z) < .26)) continue; let ok = true; for (let a = 0; a < 10 && ok; a++) for (const r of [.05, big]) { const m = G.at(x + Math.cos(a * PI / 5) * r, z + Math.sin(a * PI / 5) * r); if (m < 0 || !G.seen[m] || G.kind[m] !== FLOOR || G.high[m] > Q.y + .004) { ok = false; break; } } if (ok) { bd = d + .1 * h1(q); best = [x, z]; } } return best; };
    const put = (kind, at, act) => { if (!at) return; const e = add(kind, ...at, h1(at[0] * 13 + at[1] * 7) * 6.28, act), start = G.outs && G.outs.length ? G.outs.map((o) => o.q) : [], bar = this.around(G, e), free = this.count(G, start, null); if (this.count(G, start, bar) >= (free - bar.size) * .97) e.bar = bar; else L.pop(); };
    if (type === "keep" && chair) for (const k of [0, 1]) put("gazehound", near(chair, .16, .70, .12), k ? 19 : 18); else if (this.W.home && fire && n % 5) put(n % 5 < 3 ? "cat" : "brachet", near(fire, .12, .55), n % 3 ? 18 : 19); else if ((type === "tavern" || type === "inn") && fire) put("brachet", near(fire, .12, .70), 18); else if (type === "kennels" && Q.doors[0]) put("talbot", near([Q.doors[0].x, Q.doors[0].z], .35, .9), 19);
    else if (["windmill", "watermill", "granary", "bakery", "library", "scriptorium", "apothecary"].includes(type) && n % 3 && Q.doors[0]) put("cat", near([Q.doors[0].x, Q.doors[0].z], .30, 1.1), n % 2 ? 18 : 19);
  }
  /* floor f of it is there. G: its ground, kept passable */
  floor(f, Q, G, last) {
    if (!f) this.animals(Q, G);
    if (!this.W || !this.rest.length || !Q.uses || this.L.some((e) => e.f === f)) return; const V = this.R.people, new_ = [], front = !f && !this.W.sleep && HEARD.has(this.b.type) ? this.rest.find((p) => p.w === this.b.id && this.W.adult(p)) : null, before = front && this.before(Q, G), got = placed(Q, before ? this.rest.filter((p) => p !== front) : this.rest, this.W, last); for (const [p, u] of got) { const look = V.look(p), sd = frac(p.id * .377), e = { p, f, x: u[0], z: u[1], a: u[2], y: u[4], act: u[3], what: u[5], who: look.who, k: look.k, look, sd, gear: null, turn: 0, head: 0, bow: 0, met: false, away: 9, near: 0 }; e.lies = u[3] === 9; if (e.lies) e.a += PI; /* his head on the pillow, his feet at the other end */ e.sits = u[3] === 10; e.stands = !e.lies && !e.sits; /* every other guest has a cup before him */ if (e.sits && e.what === "eat" && OPEN.has(this.b.type) && p.id % 2) e.gear = ["mug"]; /* the tools of a trade are in his hands */ if (u[6]) e.gear = [u[6]]; e.pace = u[7]; if (e.sits && u[5] !== "sit") e.y = Q.y + LIFT; /* on a stool or a bench */ /* a child sits as high as the grown on the same bench, with his feet off the floor: else his chin would lie on the table */ if (e.sits && e.k < 1) e.y += (1 - e.k) * .24 * MAN; new_.push(e); }
    /* who sits at a table together: each turns to the one nearest to him */ for (const e of new_) if (e.sits) { let bd = .34; for (const q of new_) if (q !== e && q.sits) { const d = hyp(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; e.mate = q; } } }
    if (before) { const look = V.look(front), e = { p: front, f, x: before[0], z: before[1], a: before[2], y: Q.y, act: 46, what: "tell", who: look.who, k: look.k, look, sd: frac(front.id * .377), gear: null, turn: 0, head: 0, bow: 0, met: false, away: 9, near: 0, stands: true }; new_.push(e); }
    /* who has no bed sleeps on straw by the wall, and who has no place to work at stands and talks */ if (G && G.seen) { const got_ = new Set(got.map(([p]) => p)), left = this.rest.filter((p) => !got_.has(p) && !(before && p === front)), add = (p, x, z, a, o) => { const look = V.look(p), e = { p, f, x, z, a, y: Q.y, act: 0, what: "stand", who: look.who, k: look.k, look, sd: frac(p.id * .377), gear: null, turn: 0, head: 0, bow: 0, met: false, away: 9, near: 0, ...o }; new_.push(e); return e; };
      if (this.W.sleep && this.W.home && last) for (const p of left.slice(0, 6)) { const q = this.pallet(Q, G, new_); if (!q) break; add(p, q[0], q[1], q[2], { y: Q.y + .020, act: 9, what: "sleep", lies: true, straw: true }); }
      else if (!this.W.sleep && !this.W.home && !f) for (const p of left.filter(this.W.adult).slice(0, 4)) { const q = this.room(Q, G, [...new_, ...(this.tame || [])]); if (!q) break; add(p, ...q, { stands: true }); } }
    if (new_.some((e) => e.lies)) this.bedding(f, Q, new_.filter((e) => e.lies));
    /* whoever stands is in the way, unless he would shut the way to something */ if (G && G.seen) { const start = G.outs && G.outs.length ? G.outs.map((o) => o.q) : Q.downs.map((D) => G.at(...port(D, 1, .06))), free = this.count(G, start, null); for (const e of new_) if (e.stands) { const bar = this.around(G, e); if (this.count(G, start, bar) >= (free - bar.size) * .97) e.bar = bar; } }
    if (G && G.seen && !this.W.sleep && !f) this.goes(Q, G, new_);
    this.L.push(...new_); const taken = new Set(new_.map((e) => e.p)); this.rest = this.rest.filter((p) => !taken.has(p));
  }
  /* one of them is on his feet: in a tavern and at the lord's table somebody brings the cups round, at home a child can't sit still. stops: where he goes, one after the other, and back to his own place each time he has served */
  goes(Q, G, L) {
    const t = this.b.type, up = L.filter((e) => e.stands && e.what !== "tell"), house = OPEN.has(t) || t === "keep" && this.W.meal; let e = null, stops = [];
    const clear = (q) => q >= 0 && G.seen[q] && G.kind[q] === FLOOR && !G.shut[q], /* every square he may stand on has room round it */ roomy = (x, z) => clear(G.at(x, z)), beside = (g) => { for (const r of [.13, .17, .21]) for (let i = 0; i < 12; i++) { const a = g.a + PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .52, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; if (roomy(x, z) && !L.some((o) => o !== g && hyp(o.x - x, o.z - z) < .10)) return [x, z, g.x, g.z]; } return null; };
    if (house) { const at = (e) => clear(G.at(e.x, e.z)); /* who stands behind the counter stays there; of the others who work here one gets up from his seat */ e = up.find((e) => e.what === "stand" && at(e)) || up.filter((e) => e.what === "cook" && at(e))[1]; if (!e && (e = L.find((e) => e.sits && e.p.w === this.b.id && this.W.adult(e.p)))) { const q = this.room(Q, G, L.filter((o) => o !== e)); if (q) { for (const o of L) if (o.mate === e) o.mate = null; Object.assign(e, { x: q[0], z: q[1], a: q[2], y: Q.y, act: 0, what: "stand", sits: false, stands: true, mate: null, gear: null }); } else e = null; } e ||= up.find(at); if (e) stops = L.filter((g) => g.sits).sort((a, b) => h1(a.p.id) - h1(b.p.id)).slice(0, 5).map(beside).filter(Boolean); }
    else if (this.W.home && !this.W.meal) { const young = (p) => !this.W.adult(p) && this.R.people.age(p) >= 4; e = L.find((e) => young(e.p)); /* where there are more people than seats, one of the children without a seat */ const p = !e && Q.plan && this.rest.find((p) => young(p) && !L.some((o) => o.p === p)); if (p) { const look = this.R.people.look(p); e = { p, f: Q.f, x: 0, z: 0, a: 0, y: Q.y, act: 0, what: "stand", who: look.who, k: look.k, look, sd: frac(p.id * .377), gear: null, turn: 0, head: 0, bow: 0, met: false, away: 9, near: 0 }; } /* in a small house he is not sent looking for bare floor */ const bare = Q.plan && G.seen.reduce((L, on, q) => (on && clear(q) ? (L.push(q), L) : L), []); if (e) { for (let i = 0; i < 60 && stops.length < 5; i++) { const q = bare ? bare[Math.floor(h1(i * 3.1 + e.p.id) * bare.length)] ?? -1 : Math.floor(h1(i * 3.1 + e.p.id) * G.n), [x, z] = G.mid(q); if (clear(q) && roomy(x, z) && stops.every((o) => hyp(o[0] - x, o[1] - z) > .25)) stops.push([x, z, x + h1(i) - .5, z + h1(i + 9) - .5]); } if (stops.length && p) L.push(e); if (stops.length) Object.assign(e, { sits: false, stands: true, act: 0, y: Q.y, x: stops[0][0], z: stops[0][1], mate: null, gear: null, child: true }); } }
    if (!e || !stops.length) return; e.bar = null; e.G = G; e.stops = stops; e.home = [e.x, e.z, e.x + Math.sin(e.a), e.z + Math.cos(e.a)]; e.at = 0; e.wait = 2 + 3 * e.sd; e.way = null; e.gone = 0;
  }
  /* the way from where he is to x, z over open floor, round whoever stands there, with the corners cut */
  way(e, x, z) {
    const G = e.G, bar = new Set(this.L.filter((o) => o !== e && o.f === e.f && o.bar).flatMap((o) => [...o.bar])), ok = (q) => q >= 0 && G.seen[q] && G.kind[q] === FLOOR && !bar.has(q), near = (x, z) => { const q = G.at(x, z); if (ok(q)) return q; let best = -1, bd = .2; for (let a = -.12; a <= .12; a += CELL * .9) for (let b = -.12; b <= .12; b += CELL * .9) { const n = G.at(x + a, z + b), d = hyp(a, b); if (ok(n) && d < bd) { bd = d; best = n; } } return best; }, a = near(e.x, e.z), b = near(x, z); if (a < 0 || b < 0) return null;
    const back = new Int32Array(G.n).fill(-2), L = [b]; back[b] = -1; for (let i = 0; i < L.length && back[a] === -2; i++) for (const n of G.next(L[i])) if (n >= 0 && back[n] === -2 && ok(n)) { back[n] = L[i]; L.push(n); } if (back[a] === -2) return null; const P = [[e.x, e.z]]; for (let q = a; q >= 0; q = back[q]) P.push(G.mid(q)); P.push([x, z]);
    const free = (p, q) => { const d = hyp(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / (CELL * .5)), sx = -(q[1] - p[1]) / (d || 1) * .012, sz = (q[0] - p[0]) / (d || 1) * .012; for (let i = 0; i <= n; i++) { const u = p[0] + (q[0] - p[0]) * i / n, v = p[1] + (q[1] - p[1]) * i / n; if (!ok(G.at(u + sx, v + sz)) || !ok(G.at(u - sx, v - sz))) return false; } return true; }, o = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 60); while (j > i + 1 && !free(P[i], P[j])) j--; o.push(P[j]); i = j; } return o;
  }
  /* he walks on. d: how far Lord Joseph is; true while he is on his way */
  walk(e, dt, d) {
    if (d < .17) return false; if (e.wait > 0) { e.wait -= dt; if (e.wait <= 0) { const n = e.stops.length, s = e.child ? e.stops[++e.at % n] : e.out ? e.home : e.stops[e.at++ % n]; e.out = !e.child && !e.out; e.way = this.way(e, s[0], s[1]); e.to = s; e.leg = 1; if (!e.way) e.wait = 2; } return false; }
    let left = PACE * (e.child ? 1.5 : 1) * dt; while (left > 0 && e.way && e.leg < e.way.length) { const [x, z] = e.way[e.leg], dx = x - e.x, dz = z - e.z, n = hyp(dx, dz); if (n > .004) e.face = Math.atan2(dx, dz); if (n <= left) { e.x = x; e.z = z; left -= n; e.gone += n; e.leg++; } else { e.x += dx / n * left; e.z += dz / n * left; e.gone += left; left = 0; } }
    if (!e.way || e.leg >= e.way.length) { e.way = null; e.wait = e.child ? 1.5 + 4 * h1(e.at + e.p.id) : e.out ? 2.6 : 4 + 5 * h1(e.at + e.p.id); e.face = Math.atan2(e.to[2] - e.x, e.to[3] - e.z); return false; } return true;
  }
  /* before the first row of the benches, where the priest or the teacher stands: [x, z, the way he looks] */
  before(Q, G) {
    const U = Q.uses.filter((u) => u[5] === "sit"); if (U.length < 3 || !G || !G.seen) return null; const a = U[0][2], R = U.filter((u) => Math.cos(u[2] - a) > .9), s = Math.sin(a), c = Math.cos(a), on = R.map((u) => u[0] * s + u[1] * c), side = R.map((u) => u[0] * c - u[1] * s), first = Math.max(...on), mid = (Math.min(...side) + Math.max(...side)) / 2;
    for (let d = .34; d < 1; d += .04) for (const q of [0, .08, -.08, .16, -.16]) { const m = mid + q, x = (first + d) * s + m * c, z = (first + d) * c - m * s; if ([[0, 0], [.07, 0], [-.07, 0], [0, .07], [0, -.07]].every(([i, j]) => { const n = G.at(x + i, z + j); return n >= 0 && G.seen[n] && G.kind[n] === FLOOR; })) return [x, z, a + PI]; } return null;
  }
  /* a stretch of bare floor along a wall, as long as a man and out of the way: [x, z, the way his feet point] */
  pallet(Q, G, L) {
    for (const r of Q.rooms.flatMap((r) => r.edges || [r])) if (!r.round) for (const s of r.only === undefined ? [2, 3, 1, 0] : [r.only]) { const n = lenOf(r, s) / 2; for (let u = -n + .24; u <= n - .24; u += .06) { const at = (du, o) => spot(r, s, u + du, r.to[s] + o); let ok = true; for (let du = -.155; du <= .156 && ok; du += .031) for (const o of [.020, .055, .090, .125]) { const q = G.at(...at(du, o)); if (q < 0 || G.kind[q] !== FLOOR || G.shut[q]) { ok = false; break; } } if (!ok) continue; const [x, z] = at(0, .070); if (L.some((e) => e.lies && hyp((e.mx ?? e.x) - x, (e.mz ?? e.z) - z) < .19) || Q.doors.some((d) => hyp(d.x - x, d.z - z) < .30) || r.doors.some((d) => d.s === s && Math.abs(d.u - u) < d.w / 2 + .17) || flightsOf(Q).some((F) => { const [a, b] = lies(F, x, z); return Math.abs(a) < F.L / 2 + .25 && Math.abs(b) < .22; })) continue; const [fx, fz] = at(-.115, .070), a = Math.atan2(fx - x, fz - z); return [fx, fz, a]; } }
    /* a small room has no bare wall left: in the middle of the floor, where most of them slept */ if (Q.plan) for (let q = 0; q < G.n; q += 2) if (G.seen[q] && !G.shut[q]) { const [x, z] = G.mid(q); for (const [c, s] of [[1, 0], [0, 1]]) { let ok = true; for (let u = -.155; u <= .156 && ok; u += .031) for (let v = -.06; v <= .061; v += .03) { const e = G.at(x + u * c + v * s, z + u * s + v * c); if (e < 0 || G.kind[e] !== FLOOR || G.shut[e]) { ok = false; break; } } if (!ok || L.some((e) => e.lies && hyp(e.x - x, e.z - z) < .26) || Q.doors.some((d) => hyp(d.x - x, d.z - z) < .28) || flightsOf(Q).some((F) => { const [a, b] = lies(F, x, z); return Math.abs(a) < F.L / 2 + .22 && Math.abs(b) < .20; })) continue; return [x - .115 * c, z - .115 * s, Math.atan2(-c, -s)]; } } return null;
  }
  /* room to stand in, near the others: [x, z, the way he looks] */
  room(Q, G, L) {
    const hub = L.find((e) => !e.lies), r0 = Q.rooms[0], cx = hub ? hub.x : (r0.x0 + r0.x1) / 2, cz = hub ? hub.z : (r0.z0 + r0.z1) / 2; let best = null, bd = 1e9; for (let q = 0; q < G.n; q += 3) { if (!G.seen[q] || G.kind[q] !== FLOOR) continue; const [x, z] = G.mid(q), d = Math.abs(hyp(x - cx, z - cz) - .24) + h1(q) * .10; if (d >= bd || L.some((e) => hyp(e.x - x, e.z - z) < .17) || Q.doors.some((e) => hyp(e.x - x, e.z - z) < .32) || flightsOf(Q).some((F) => { const [a, b] = lies(F, x, z); return Math.abs(a) < F.L / 2 + .2 && Math.abs(b) < .16; })) continue; let ok = true; for (const [a, b] of [[.07, 0], [-.07, 0], [0, .07], [0, -.07]]) { const n = G.at(x + a, z + b); if (n < 0 || !G.seen[n] || G.kind[n] !== FLOOR) { ok = false; break; } } if (ok) { bd = d; best = [x, z, Math.atan2(cx - x, cz - z) + (hub ? 0 : h1(q) * 6)]; } } return best;
  }
  /* what lies over them, and under those who have no bed */
  bedding(f, Q, L) {
    const v = this.v, W = v.W, o = W.on; if (!o) return; const B = new Mesh(0); for (const e of L) B.at(e.x, e.y, e.z, e.a, () => blanket(B, e.k, ["#7a4a3a", "#4d6070", "#6d6a45", "#8a7550", "#5a4a63"][e.p.id % 5], e.p.id, e.straw)); if (!B.idx.length) return; const b = new v.Batch(v.toGeometry(B), [[v.S.main, W.mat, 1]]); b.list.push(o.x, o.y, o.z, o.yaw, 0, .5, 0, o.k); b.commit(); this.beds.push({ f, b });
  }
  around(G, e, r = .070) { const o = new Set(); for (let x = -r; x <= r; x += CELL * .8) for (let z = -r; z <= r; z += CELL * .8) if (hyp(x, z) <= r) { const q = G.at(e.x + x, e.z + z); if (q >= 0) o.add(q); } return o; }
  count(G, from, bar) { const S = new Uint8Array(G.n), L = from.filter((q) => q >= 0 && G.seen[q] && !(bar && bar.has(q))); for (const q of L) S[q] = 1; for (let i = 0; i < L.length; i++) for (const n of G.next(L[i])) if (n >= 0 && !S[n] && G.seen[n] && !(bar && bar.has(n)) && G.level(L[i], n)) { S[n] = 1; L.push(n); } return L.length; }
  /* does somebody stand on square q of floor f */
  bars(f, q) { if (this.tame && !f) for (const e of this.tame) if (e.bar && e.bar.has(q)) return true; for (const e of this.L) if (e.f === f && e.bar && e.bar.has(q)) return true; return false; }
  clear() { for (const { b } of this.beds || []) { for (const m of b.meshes) if (m.parent) m.parent.remove(m); b.geo.dispose(); } this.beds = []; this.L = []; this.tame = null; this.rest = []; this.W = null; for (const k of this.kits.values()) { if (k.mesh.parent) k.mesh.parent.remove(k.mesh); k.g.dispose(); } }
  /* the model of somebody or of something he holds: null while it is being made */
  fig(name) {
    const F = Folk.figs; if (F.has(name)) return F.get(name); const c = this.v.crew, t = this.asked.get(name);
    if (t) { if (t.got !== undefined) { this.asked.delete(name); if (t.got || !t.retry) F.set(name, t.got || null); else this.here(name); } else if (!(c && c.ok) || t.late()) { this.asked.delete(name); this.here(name); } return null; }
    if (this.asked.size > 2) return null; if (c && c.ok && !c.slept) { const q = c.ask({ folk: name }); q.retry = true; this.asked.set(name, q); } else this.here(name); return null;
  }
  /* made on this thread, one at a time */ here(name) { if (this.busy) return; this.busy = true; figure(name).then((o) => Folk.figs.set(name, o), () => Folk.figs.set(name, null)).finally(() => { this.busy = false; }); }
  dress() {
    const { THREE, G, A } = wares, S = this.v.S, W = this.v.W, { vert, frag } = folkShader(A.MAN_VERT, G.LIGHT + A.MAN_FRAG); this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: G.COMMON + vert, fragmentShader: G.COMMON + frag, uniforms: { ...W.mat.uniforms, uHorse: { value: 0 } }, side: THREE.DoubleSide }); this.four = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: this.mat.vertexShader, fragmentShader: this.mat.fragmentShader, uniforms: { ...W.mat.uniforms, uHorse: { value: 1 } }, side: THREE.DoubleSide });
    this.shade = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: G.COMMON + A.FOOT_VERT, fragmentShader: G.COMMON + A.FOOT_FRAG, uniforms: { ...S.U }, transparent: true, depthWrite: false }); const g = new THREE.InstancedBufferGeometry(); g.setAttribute("aQ", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.kits.set("", this.kit(g, this.shade, 6)); this.ready = true;
  }
  kit(g, mat, order) { const { THREE } = wares, d = ["iA", "iB", "iC"].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CUPS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }), mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = order; return { g, d, mesh, n: 0 }; }
  put(name, a, b, c, mat = this.mat) {
    let k = this.kits.get(name); if (!k) { const o = this.fig(name); if (!o) return false; const { THREE } = wares, g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(o.p, 3)); g.setAttribute("nrm", new THREE.BufferAttribute(o.n, 4, true)); g.setAttribute("col", new THREE.BufferAttribute(o.c, 4, true)); g.setAttribute("mtl", new THREE.BufferAttribute(o.m, 4, false)); g.setIndex(new THREE.BufferAttribute(o.i, 1)); this.kits.set(name, k = this.kit(g, mat, 2)); }
    if (k.n >= CUPS) return true; const q = k.n++ * 4; k.d[0].array.set(a, q); k.d[1].array.set(b, q); k.d[2].array.set(c, q); return true;
  }
  /* here: where Lord Joseph stands, in the house's own measure, and on which floor */
  frame(dt, x, z, f, inside) {
    this.t += dt; const o = this.v.W.on; /* those in the street have no word for him while he is in here (stroll.js, who()) */ if (o && inside && this.v.S.hits) this.v.S.hits.length = 0; if (!o || !this.L.length && !(this.tame && this.tame.length) || !wares || !wares.A) return; if (!this.ready) this.dress(); const S = this.v.S, { t } = this, k = o.k, V = this.R && this.R.people; for (const q of this.kits.values()) q.n = 0;
    for (const { f, b } of this.beds) for (const m of b.meshes) m.visible = o.in ? Math.abs(f - o.f) < 2 : f === 0;
    for (const e of this.L) {
      if (o.in ? Math.abs(e.f - o.f) > 1 : e.f > 0) continue; const same = inside && e.f === f, dx = x - e.x, dz = z - e.z, d = same ? hyp(dx, dz) * k : 9; let act = e.act, ph = t * (e.pace || (act === 3 ? 3.4 : act === 5 ? 1.5 : .9)) + e.p.id, want = 0, head = 0, y = e.y;
      const turn = (a) => { let q = (Math.atan2(dx, dz) - a) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; return q; };
      if (e.lies) { act = 40; }
      else if (e.sits) { act = 45; const m = t * .10 + e.sd * 7, n = Math.floor(m), r = h1(n * 7.3 + e.p.id); ph = e.what === "write" || STUDY.has(this.b.type) ? 1 : this.b.type === "chapel" || this.b.type === "minster" ? .7 : 0;
        if (!ph && (e.what === "eat" || e.what === "sit")) { if (e.mate) { let q = (Math.atan2(e.mate.x - e.x, e.mate.z - e.z) - e.a) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; head = clamp(q, -.95, .95) * (r < .75 ? 1 : 0); } if (e.gear && r < .45) { act = 41; ph = clamp(frac(m) * 3.2 - .4, 0, 1); head *= ph > 0 && ph < 1 ? .2 : 1; } else if (e.mate && r > .62) { act = 42; ph = t * 2.6 + e.sd * 9; } }
        if (d < SEEN * .8) head = clamp(turn(e.a), -1.2, 1.2); }
      else if (e.stops && (e.met || d > GREET) && !(e.bow > 0)) { const goes = this.walk(e, dt, d); if (e.face !== undefined) { let q = (e.face - e.a) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; e.a += clamp(q, -dt * 5, dt * 5); } if (goes) { act = 1; ph = e.gone * STRIDE / e.k; } else { act = e.out ? 46 : 44; ph = t * 1.7 + e.sd * 9; if (d < GREET) head = clamp(turn(e.a), -1.2, 1.2); } e.gear = !e.child && e.out ? CUP : null; e.near = 0; if (d > 2.5) { if ((e.away += dt) > 25) e.met = false; } else e.away = 0; }
      else { /* whoever stands turns to him, bows once, and goes back to his work when he walks on */ if (d < GREET) e.near = Math.min(1, e.near + dt * 2.5); else if (d > AGAIN) e.near = Math.max(0, e.near - dt * 1.2); if (d > 2.5) { if ((e.away += dt) > 25) e.met = false; } else e.away = 0; if (e.near > .5) { want = turn(e.a); act = 44; ph = t; if (!e.met && Math.abs(want - e.turn) < .35) { e.met = true; e.bow = 1; } } else if (act === 0) act = 44; else if (act === 46) ph = t * 1.7 + e.sd * 9; if (e.bow > 0) { act = 43; ph = 1 - e.bow; e.bow = Math.max(0, e.bow - dt / 1.9); } }
      { let q = (want - e.turn) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; e.turn += clamp(q, -dt * 4.2, dt * 4.2); e.head += clamp(head - e.head, -dt * 2.6, dt * 2.6); }
      const [X, Z] = this.v.W.world(e.x, e.z), Y = o.y + y * k, yaw = o.yaw + e.a + e.turn, size = MAN * e.k * (.94 + .1 * e.sd), A = [X, Y, Z, yaw], B = [act >= 40 ? act + clamp(e.head / 2.6, -.49, .49) : act, ph, e.sd, size], C = [...this.cloth(e), 0]; /* nobody sleeps in a hat: they lie there as they sit in the tub (bathers.js) */ if (!this.put(e.lies && Folk.figs.get("tub" + e.who) !== null ? "tub" + e.who : e.who, A, B, C)) continue; if (e.gear) for (const g of e.gear) this.put(g, A, B, C); if (!e.lies) this.put("", [X, o.y + this.v.e.fl[e.f].Q.y * k - .004, Z, .10 * e.k], [0, 0, 0, 0], [0, 0, 0, 0]);
      /* he sees their names and hears what they say */ if (same && S.hits && !e.lies && d < 1.1) S.hits.push([e.p, X, o.y + this.v.e.fl[e.f].Q.y * k, Z, e.k]);
    }
    if (this.tame && !(o.in && o.f > 1)) for (const e of this.tame) { /* a dog gets up when he comes near; a cat has seen lords before */ const d = inside && !f ? hyp(x - e.x, z - e.z) * k : 9; if (e.kind !== "cat") e.up = clamp(e.up + (d < .55 ? dt * 1.4 : d > 1.1 ? -dt * .5 : 0), 0, 1); const [X, Z] = this.v.W.world(e.x, e.z), size = MAN * wares.B.SIZE[e.kind]; if (this.put(e.kind, [X, o.y + e.y * k, Z, o.yaw + e.a], [e.up > .5 ? 19 : e.act, t, e.sd, size], [0, 0, 0, 0], this.four) && e.bar) this.put("", [X, o.y + e.y * k - .004, Z, .62 * size], [0, 0, 0, 0], [0, 0, 0, 0]); }
    for (const q of this.kits.values()) { const on = q.n > 0; if (on && !q.mesh.parent) S.main.add(q.mesh); q.mesh.visible = on; if (on) { q.g.instanceCount = q.n; for (const a of q.d) { a.clearUpdateRanges(); a.addUpdateRange(0, q.n * 4); a.needsUpdate = true; } } } void V;
  }
  /* the color of his clothes, as in the street */ cloth(e) { if (!e.c) { try { e.c = wares.C.Crowd.prototype.clothOf.call({ realm: this.R }, e.p, e.look); } catch (_) { e.c = [.12, .09, .05]; } } return e.c; }
}

/* ---------- going in ---------- */
/* how near a house is when its doors and windows are opened for him; how near he is to a door that opens before him, and how far when it shuts behind him; how long that takes, in seconds */
export const NEAR = 2.4, OPENS = .60, SHUTS = .95, EARLY = 5;
const ease = (t) => t * t * (3 - 2 * t);
/* What walking the town (stroll.js) needs of all this. Each frame it is told where he is and where he is seen from, and it answers whether he may step
   somewhere (step), how high the floor is under him (height), and whether the camera has room (clear). Wherever a house isn't his business it says undefined, and the town's own rules hold.
   o: { S, Batch, toGeometry, model, pieces(b): what a building is drawn with (peek.js), foot(b): [width, depth] of its ground } */
/* ---------- made out of sight ---------- */
/* A house in small steps: everything about it that can be known without a screen */
export function* making({ key, type, seed, foot }, model) {
  const I = insideOf(key, type, model, seed); if (!I) return null; I.lord = type === "keep"; I.type = type; planOf(I, key); yield; const S = survey(key, model); yield; const Q = new Floor(I, S, 0, true); yield* Q.work; if (!Q.rooms.length || !Q.doors.length) return null; yield; const H = new Shell(Q, key, model); yield;
  const G = new Ground(Q, key, model, foot, true); yield* G.work; return { Q, H, G, raw: { I, S, H, fl: [Q] } };
}
/* floor n of a house that has been made: raw is what is left of the making; the floors under it are made first where they are missing. low: the house with that floor open too */
export function* raising(raw, n, foot) {
  let low = null, G = null; for (let f = raw.fl.length; f <= n; f++) { const { up, ups } = raw.fl[f - 1]; if (!ups.length || f >= raw.I.floors) return null; const Q = new Floor(raw.I, raw.S, f, true, up); yield* Q.work; yield; raw.fl.push(Q); low = raw.H.raise(raw.fl); yield; }
  const Q = raw.fl[n]; if (!low) low = raw.H.raise(raw.fl); yield; G = new Ground(Q, "", null, foot, true); yield* G.work; return { Q, G, low, n };
}
/* a house as plain numbers, to be handed from one thread to another without copying; and what it was again */
const flat = (B, T) => { const o = { p: new Float32Array(B.p), n: new Int8Array(B.n), u: new Float32Array(B.u), c: new Uint8Array(B.c), m: new Uint8Array(B.m), idx: new Uint32Array(B.idx) }; for (const k in o) T.push(o[k].buffer); if (B.lamps) o.lamps = B.lamps; return o; };
const floorOf = (Q, T) => ({ uses: Q.uses, f: Q.f, y: Q.y, H: Q.H, up: Q.up, down: Q.down, ups: Q.ups, downs: Q.downs, plan: !!Q.plan, tiles: Q.tiles, rooms: Q.rooms, doors: Q.doors, windows: Q.windows.map((q) => ({ ...q })), mesh: flat(Q.mesh, T), loft: flat(Q.loft, T), lid: flat(Q.lid, T) });
export function pack({ Q, H, G, low, n: n_ }) {
  const T = [], { x0, z0, w, d, n, kind, shut, high, seen, tall, foot, outs, cleared } = G; for (const a of [kind, shut, high, seen, tall]) T.push(a.buffer);
  return [{ n: n_, low: low ? flat(low, T) : null, Q: floorOf(Q, T), H: H && { key: H.key, low: flat(H.low, T), top: flat(H.top, T), leaves: H.leaves.map((l) => ({ ...l, mesh: flat(l.mesh, T) })) }, G: { x0, z0, w, d, n, kind, shut, high, seen, tall, foot, outs, cleared } }, T];
}
export function unpack(d) { const as = (K, o) => Object.assign(Object.create(K.prototype), o), Q = as(Floor, d.Q); return { Q, H: d.H && as(Shell, d.H), G: as(Ground, { ...d.G, Q }), low: d.low, n: d.n }; }
/* The drawing of a large house takes a tenth of a second, and he would stand still for as long. So another thread does it (this same file, see its end), as maker.js has the models of the town made. It is hired when he goes for a walk and sent home when it has had nothing to do for a while */
import { layered } from "./inside.js"; /* is the furniture layer on: the other thread is told */
export class Far {
  static one = null; static hire() { if (typeof Worker === "undefined" || typeof document === "undefined") return null; if (!Far.one || !Far.one.ok) { try { Far.one = new Far(new Worker(new URL("./indoors.js", import.meta.url), { type: "module" })); } catch (_) { return null; } } return Far.one; }
  constructor(w) { this.w = w; this.ok = true; this.n = 0; this.asked = new Map(); this.answers = 0; w.onmessage = (e) => { const { n, d, bad } = e.data, t = this.asked.get(n); this.answers++; this.asked.delete(n); if (t) t.got = bad ? null : d ? (d.fig || unpack(d)) : null; if (t && bad) this.stop(); this.rest(); }; w.onerror = () => this.stop(); w.postMessage({ n: 0, layer: layered() }); this.rest(); }
  ask(q) { const n = ++this.n, t0 = Date.now(), t = { n, got: undefined, late: () => Date.now() - t0 > 6000 }; this.asked.set(n, t); this.w.postMessage({ n, folk: q.folk, key: q.key, type: q.type, seed: q.seed, foot: q.foot, floor: q.floor || 0 }); this.rest(); return t; }
  forget(t) { if (this.asked.delete(t.n) && this.ok) this.w.postMessage({ drop: t.n }); }
  rest() { clearTimeout(this.nap); this.nap = setTimeout(() => { if (!this.asked.size) { this.slept = true; this.stop(); } }, 120000); }
  /* whoever still waits makes it himself */ stop() { this.ok = false; clearTimeout(this.nap); for (const t of this.asked.values()) t.late = () => true; this.asked.clear(); try { this.w.terminate(); } catch (_) { /* it is gone already */ } if (Far.one === this) Far.one = null; }
}

export class Visit {
  constructor(o) { Object.assign(this, o); this.W = new Within(o.S, o.Batch, o.toGeometry); this.kept = new Map(); this.b = null; this.job = null; this.none = new Set(); this.doors = []; this.asks = new Map(); this.crew = o.crew === undefined ? Far.hire() : o.crew; this.folk = new Folk(this); }
  name(b) { return b.id + ":" + b.type + ":" + (b.level || 1) + ":" + (b.rotation || 0); }
  /* a house is made in small steps, one a frame, so that he never stands still while it is done */
  *make(b) {
    const w = this.want(b); if (!w) return undefined; const e = yield* making(w, this.model); return e && { ...e, at: w.at, w };
  }
  /* what has to be known of a house to make it, and where it stands */
  want(b) { const P = this.pieces(b), q = P.find((p) => /^(home_|big_|core_)/.test(p[0])) || P[0]; if (!q) return undefined; /* it isn't drawn yet */ const [key, x, y, z, yaw, k] = q; return { key, type: b.type, seed: b.seed || 1, foot: this.foot(b), at: [x, y, z, yaw, k] }; }
  /* the same, made out of sight: it only looks whether the house has come. If it doesn't come, it is made here after all */
  *wait(b, id) {
    const w = this.want(b); if (!w) return undefined; /* he may have gone past and come back */ const t = this.asks.get(id) || this.crew.ask(w); this.asks.set(id, t); if (this.asks.size > 3) { const [k, o] = this.asks.entries().next().value; this.crew.forget(o); this.asks.delete(k); }
    for (;;) { const e = t.got; if (e !== undefined) { this.asks.delete(id); return e && { ...e, at: w.at, w }; } if (!this.crew.ok || t.late()) { this.crew.forget(t); this.asks.delete(id); return yield* this.make(b); } yield; }
  }
  /* floor n of the house he is in, made while he looks round on the one below */
  *higher(e, n) { if (this.crew && this.crew.ok) { const t = this.crew.ask({ ...e.w, floor: n }); while (t.got === undefined && this.crew.ok && !t.late()) yield; if (t.got !== undefined) return t.got; } if (!e.raw) { const g = yield* making(e.w, this.model); if (!g) return null; e.raw = g.raw; } return yield* raising(e.raw, n, e.w.foot); }
  /* the floor he is on */ get Q() { return this.e.fl[this.f].Q; } get G() { return this.e.fl[this.f].G; }
  /* how far he is from the walls of a house */
  far(e, X, Z) { const [x, , z, yaw, k] = e.at, c = Math.cos(yaw), s = Math.sin(yaw), u = ((X - x) * c - (Z - z) * s) / k, v = ((X - x) * s + (Z - z) * c) / k; let d = 1e9; for (const r of e.Q.rooms) d = Math.min(d, hyp(Math.max(r.x0 - u, 0, u - r.x1), Math.max(r.z0 - v, 0, v - r.z1)) * k); return d; }
  /* X, Z: where he stands. town: the buildings near him. Which of them is his for now: the one he is in, or the nearest */
  choose(X, Z, town) {
    if (this.b && this.inside) return this.b; let best = null, bd = NEAR; for (const b of town) { const id = this.name(b), e = this.kept.get(id); if (this.none.has(id) || this.later && this.later.id === id) continue; const f = this.foot(b), d = e ? this.far(e, X, Z) : Math.max(0, hyp(b.x - X, b.y - Z) - Math.max(f[0], f[1]) / 2) + .2; if (d - (b === this.b ? .35 : 0) < bd) { bd = d - (b === this.b ? .35 : 0); best = b; } } return best;
  }
  /* eye: [x, z] the camera; night: 0 by day, 1 when the lamps are lit */
  frame(dt, X, Z, eye, night, town) {
    /* a house whose model is still being made has nothing to go by yet: it is asked again in a moment */ if (this.later && (this.later.t -= dt) <= 0) this.later = null;
    const W = this.W, b = this.choose(X, Z, town), id = b && this.name(b);
    if (id !== this.id) { if (this.crew && this.crew.slept) this.crew = Far.hire(); this.job = null; this.leave(); if (b) { this.id = id; this.b = b; const e = this.kept.get(id); if (e) this.show(e); else this.job = this.crew && this.crew.ok ? this.wait(b, id) : this.make(b); } }
    else if (this.job) { let r; try { r = this.job.next(); } catch (_) { r = { done: true, value: null }; } if (r.done) { this.job = null; if (r.value) { this.keep(id, r.value); this.show(r.value); } else { if (r.value === undefined) this.later = { id, t: .3 }; else this.none.add(id); this.leave(); } } }
    this.soon(dt, X, Z, town); if (!W.on) return; const e = this.e, [x, z] = W.local(X, Z), [ex, ez] = W.local(...eye); this.climb(x, z); this.inside = this.f > 0 || e.G.indoors(x, z); /* his eye is where he is, also when it touches a wall */ W.turn(this.f > 0 || e.G.indoors(ex, ez) || this.inside && hyp(ex - x, ez - z) < .16); this.build();
    /* how he moves, evened out over a tenth of a second */ { const h = this.moved ||= [X, Z, 0, 0], k = Math.min(1, dt * 12), t = Math.max(dt, 1e-3), far = hyp(X - h[0], Z - h[1]) > .5; h[2] = far ? 0 : h[2] + ((X - h[0]) / t - h[2]) * k; h[3] = far ? 0 : h[3] + ((Z - h[1]) / t - h[3]) * k; h[0] = X; h[1] = Z; }
    e.Q.doors.forEach((d, i) => { const q = this.doors[i], [dx, dz] = W.world(d.x + d.nx * d.deep, d.z + d.nz * d.deep), to = this.f ? false : wants(dx - X, dz - Z, this.moved[2], this.moved[3]); if (to !== null) q.to = to ? 1 : 0; if (q.a !== q.to) { const was = q.a; q.a = q.to ? Math.min(1, q.a + dt / SWING) : Math.max(0, q.a - dt / SWING); W.swing(i, ease(q.a)); if (this.heard && (was === 0 || q.a === 0)) this.heard(q.to ? "open" : "shut", d); } });
    W.light(eye[0], eye[1], night); this.folk?.frame(dt, x, z, this.f, this.inside);
  }
  /* the house he is walking up to is asked for before he is near it, so that its door has opened when he is there */
  soon(dt, X, Z, town) {
    const w = this.way ||= [X, Z, 0, 0]; w[2] += (X - w[0] - w[2]) * Math.min(1, dt * 6); w[3] += (Z - w[1] - w[3]) * Math.min(1, dt * 6); w[0] = X; w[1] = Z; if (this.next) { let r; try { r = this.next.g.next(); } catch (_) { r = { done: true, value: null }; } if (r.done) { const { id } = this.next; this.next = null; if (r.value) this.keep(id, r.value); } return; }
    if (this.job || this.inside || !this.crew || !this.crew.ok || (this.asked = (this.asked || 0) - dt) > 0) return; this.asked = .25; const l = hyp(w[2], w[3]); if (l < 1e-4) return; let best = null, bd = EARLY; for (const b of town) { const id = this.name(b); if (id === this.id || this.kept.has(id) || this.none.has(id) || this.later && this.later.id === id) continue; const dx = b.x + .5 - X, dz = b.y + .5 - Z, d = hyp(dx, dz); if (d < bd && (dx * w[2] + dz * w[3]) / (l * d || 1) > .6) { bd = d; best = b; } } if (best) { const id = this.name(best); this.next = { id, g: this.wait(best, id) }; }
  }
  keep(id, e) { this.kept.set(id, e); if (this.kept.size > 6) for (const k of this.kept.keys()) if (k !== this.id && k !== id) { this.kept.delete(k); break; } }
  /* near the top of the stairs he belongs to the floor above: of the steps under its boards that floor knows nothing */
  climb(x, z) { if (this.Q.plan) { this.tread(x, z); return; } const s = this.G.flight(x, z); if (!s) return; const { fl } = this.e, { up, down } = this.Q; if (s.F === up && s.t > .82 && fl[this.f + 1]) this.f++; else if (s.F === down && s.t < .74 && this.f) this.f--; else return; this.W.stands(this.f); }
  /* the next floor is made while he is in the house, and so is there before he has found the stairs */
  build() { const e = this.e, n = this.f + 1; if (this.more) { let r; try { r = this.more.next(); } catch (_) { r = { done: true, value: null }; } if (!r.done) return; const at = this.moreAt; this.more = null; if (r.value) { e.fl[at] = { Q: r.value.Q, G: r.value.G }; e.low = r.value.low; this.W.raise(at, r.value.Q, r.value.low); this.people(at); } else (e.none ||= new Set()).add(at); return; } if (this.inside && this.Q.ups.length && !e.fl[n] && !(e.none && e.none.has(n))) { this.moreAt = n; this.more = this.higher(e, n); } }
  show(e) { this.e = e; this.f = 0; this.on = null; this.more = null; e.fl ||= [{ Q: e.Q, G: e.G }]; this.W.enter(e.Q, e.H, e.at); /* he has been here before: its upper floors are there already */ e.fl.forEach((q, i) => { if (i) this.W.raise(i, q.Q, i === e.fl.length - 1 ? e.low : null); }); this.doors = e.Q.doors.map(() => ({ a: 0, to: 0 })); this.folk?.open(this.b); e.fl.forEach((_, i) => this.people(i)); }
  people(i) { const { Q, G } = this.e.fl[i]; this.folk?.floor(i, Q, G, !Q.ups.length); }
  /* the way he goes when he is told to (offer): over what is open on this floor, round what stands there, to where the stairs begin or to the end of it; as it was offered where there is no way over the floor */
  lead(X, Z, o) {
    const W = this.W, G = this.G, stairs = /up|down/.test(o.say), [a, b] = W.local(X, Z), end = W.local(...(stairs ? o.points[0] : o.points.at(-1))), rest = stairs ? o.points.slice(1) : [], C = CELL; const near = (x, z) => { let best = -1, bd = .25; for (let i = -8; i < 9; i++) for (let j = -8; j < 9; j++) { const q = G.at(x + i * C, z + j * C), d = hyp(i, j) * C; if (d < bd && q >= 0 && G.seen[q]) { bd = d; best = q; } } return best; }, from = near(a, b), to = near(...end); if (from < 0 || to < 0) return o.points.map((p) => [...p]);
    const go = (q, n) => n >= 0 && G.seen[n] && G.level(q, n, .10), back = new Int32Array(G.n).fill(-2), L = [to]; back[to] = -1; for (let i = 0; i < L.length && back[from] === -2; i++) { const q = L[i], [x, z] = G.mid(q); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = G.at(x + u * C, z + v * C); if (n < 0 || back[n] !== -2 || !go(q, n) || u && v && !(go(q, G.at(x + u * C, z)) && go(q, G.at(x, z + v * C)))) continue; back[n] = q; L.push(n); } } if (back[from] === -2) return o.points.map((p) => [...p]);
    const P = [[a, b]]; for (let q = from; q >= 0; q = back[q]) P.push(G.mid(q)); /* corners cut where there is room for his shoulders */ const free = (p, q) => { const d = hyp(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / (C * .5)), sx = -(q[1] - p[1]) / (d || 1) * .02, sz = (q[0] - p[0]) / (d || 1) * .02; let was = -1; for (let i = 0; i <= n; i++) { const u = p[0] + (q[0] - p[0]) * i / n, v = p[1] + (q[1] - p[1]) * i / n, c = G.at(u, v); for (const k of [-1, 0, 1]) { const e = G.at(u + sx * k, v + sz * k); if (e < 0 || !G.seen[e]) return false; } if (was >= 0 && !G.level(was, c, .10)) return false; was = c; } return true; }, out = []; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 80); while (j > i + 1 && !free(P[i], P[j])) j--; out.push(W.world(...P[j])); i = j; } return out.concat(rest.map((p) => [...p]));
  }
  /* what he can do where he stands, for a button: go in, go out, go up or down, with the way there in points of the town; null when there is nothing by him. yaw: which way he looks */
  offer(x, y, yaw = 0) {
    const W = this.W, o = W.on, e = this.e; if (!o || !e || !e.fl || !e.fl[0]) return null; const [u, v] = W.local(x, y), Q = (e.fl[this.f] || e.fl[0]).Q, P = (F, a, b = 0) => W.world(...place(F, a, b)), /* how much he looks that way, 1 to -1: toward where it leads him */ looks = (p) => { const d = [p[0] - x, p[1] - y]; return (d[0] * -Math.sin(yaw) + d[1] * -Math.cos(yaw)) / (hyp(d[0], d[1]) || 1); }; let best = null; /* as far in as the floor is open, a hand from what stands there */ const deep = (f, at, L) => { const G = e.fl[f] && e.fl[f].G, ok = ([a, b]) => { const q = G ? G.at(a, b) : -1; return q >= 0 && G.seen[q] && !G.shut[q]; }; let to = L[0]; for (const u of L) { if (G && !ok(at(u))) break; to = u; } return W.world(...at(to)); }; /* of two things he could do, the one he looks at, and then the nearer one */ const add = (d, far, say, points) => { const c = looks(points.at(-1)), n = d - c * .5; if (d < far && c > (d < .22 ? -.2 : .3) && (!best || n < best.n)) best = { d, n, say, points }; };
    if (!this.inside) { for (const d of Q.doors) add(hyp(d.x + d.nx * d.deep - u, d.z + d.nz * d.deep - v), 1.0, "Go in", [W.world(d.x + d.nx * (d.deep + .16), d.z + d.nz * (d.deep + .16)), W.world(d.x, d.z), deep(0, (u) => [d.x - d.nx * u, d.z - d.nz * u], [.08, .12, .16, .20, .24, .28, .32])]); return best; }
    const past = Q.plan ? [.07, .10, .13] : [.05, .08, .11, .14]; /* over its steps, from its foot to its head */ const steps = (F) => (F.turn ? wayUp(F).slice(1, -1).map(([a, b]) => P(F, a, b)) : [-.5, -.3, -.1, .1, .3, .5].map((t) => P(F, F.L * t))); for (const F of Q.ups) add(hyp(...port(F, -1).map((n, i) => n - [u, v][i])), .55, "Go up", [...steps(F), deep(this.f + 1, (u) => port(F, 1, u), past)]); for (const F of Q.downs) add(hyp(...port(F, 1).map((n, i) => n - [u, v][i])), .55, "Go down", [...steps(F).reverse(), deep(this.f - 1, (u) => port(F, -1, u), past)]);
    if (!this.f) for (const d of Q.doors) add(hyp(d.x - d.nx * .1 - u, d.z - d.nz * .1 - v), .42, "Go out", [W.world(d.x - d.nx * .12, d.z - d.nz * .12), W.world(d.x + d.nx * d.deep, d.z + d.nz * d.deep), deep(0, (u) => [d.x + d.nx * (d.deep + u), d.z + d.nz * (d.deep + u)], [.10, .16, .22, .28, .34, .40])]); return best;
  }
  leave() { this.folk?.clear(); this.W.leave(); this.moved = null; this.e = null; this.b = null; this.id = null; this.inside = false; this.job = null; this.more = null; this.f = 0; this.on = null; }
  /* may the middle of him be at X, Z when he comes from X0, Z0, a step away? undefined: that is not for a house to say. rude: he has stood before somebody for a while and squeezes past */
  free(X, Z, X0, Z0, rude = false) {
    const W = this.W; if (!W.on) return undefined; if (this.Q.plan) return this.pass(X, Z, X0, Z0, rude); const G = this.G, [u, v] = W.local(X, Z), q = G.at(u, v), q0 = G.at(...W.local(X0, Z0)), up = this.Q.up; if (q < 0) return this.f ? false : undefined; if (!G.seen[q]) return false; /* he may be where nobody can stand, because the house was made round him: any way out will do */ if (q0 >= 0 && G.seen[q0] && !G.level(q0, q, .10) && /* the lowest two steps he also takes from the side */ !(G.kind[q0] === STEP !== (G.kind[q] === STEP) && Math.abs(G.high[q0] - G.high[q]) < .065 && up && G.high[G.kind[q] === STEP ? q : q0] < up.y + .065)) return false;
    /* not through the people either, unless he stands among them already */ if (!rude && q !== q0 && this.folk?.bars(this.f, q) && !this.folk.bars(this.f, q0)) return false; if (up && !this.e.fl[this.f + 1] && G.kind[q] === STEP) { const s = G.flight(u, v); if (s && s.t > .5) return false; } return true;
  }
  /* the flight he is on at x, z (the house's own measure), as Ground.flight says it */
  flight(x, z) { if (!this.Q.plan) return this.G.flight(x, z); const F = this.on; if (!F) return null; const [u, v] = lies(F, x, z); return { F, u, v, t: climb(F, u, v) / F.rise }; }
  /* ---------- the stairs of a floor plan ----------
     A floor may have several, and one to the third floor stands right over the one to the second: at the same spot he may be on either, or on the floor beside them. So the net of a floor knows them only as something in the way, and which flight he is on
     is remembered (on). He comes onto one at its end, ZONE before it, and leaves it at an end: at the foot for the floor it stands on, at the head for the one over it. Both are on the same side of it, next to each other: which one it is says the flight he is on */
  opens(x, z) {
    const { on, f } = this, { fl } = this.e, main = (n) => { const G = fl[n] && fl[n].G, q = G ? G.at(x, z) : -1; return q < 0 ? (n || !G ? false : undefined) : !!G.seen[q] && G.gap(x, z) > NIGH; };
    if (on) { const [u, v] = lies(on, x, z); const k = laneAt(on, v); if (onIt(on, u, v)) return !(k && !fl[on.f + 1]); return u < -on.L / 2 && main(on.f + k); }
    const m = main(f); if (m !== false) return m; const { downs } = this.Q; for (const F of flightsOf(this.Q)) { const [u, v] = lies(F, x, z); if (onIt(F, u, v) && u <= .05 - F.L / 2 && laneAt(F, v) === (downs.includes(F) ? 1 : 0)) return true; } return false;
  }
  pass(X, Z, X0, Z0, rude) { const W = this.W, [x, z] = W.local(X, Z), r = this.opens(x, z); if (r !== true || this.on || rude || !this.folk) return r; const G = this.G, q = G.at(x, z), q0 = G.at(...W.local(X0, Z0)); return !(q !== q0 && this.folk.bars(this.f, q) && !this.folk.bars(this.f, q0)); }
  /* he is at x, z now: does he set foot on a flight, or leave the one he is on? Told after every small step (stroll.js), so that none is stepped over */
  tread(x, z) {
    if (!this.on) { const { ups, downs } = this.Q, at = (F, k) => { const [u, v] = lies(F, x, z); return Math.abs(v) < F.w / 2 && laneAt(F, v) === k && u > .002 - F.L / 2 && u < 0; }; this.on = ups.find((F) => at(F, 0)) || downs.find((F) => at(F, 1)) || null; if (!this.on) return; }
    const F = this.on, [u, v] = lies(F, x, z), t = climb(F, u, v) / F.rise; let n = this.f; if (u < -F.L / 2) { n = F.f + laneAt(F, v); this.on = null; } else if (t > .82) n = F.f + 1; else if (t < .74) n = F.f; if (n !== this.f && this.e.fl[n]) { this.f = n; this.W.stands(n); }
  }
  /* the same in the land's measure */ trod(X, Z) { if (this.W.on && this.e && this.Q.plan) this.tread(...this.W.local(X, Z)); }
  /* which way he goes for a push along dx, dz (one long). On stairs, and before them, he is led to their middle: they are hardly wider than he is; and before a door to the middle of the door */
  guide(X, Z, dx, dz) {
    const W = this.W; if (!W.on) return [dx, dz]; const [x, z] = W.local(X, Z), o = W.on, c = o.c / o.k, s = o.s / o.k, a = dx * c - dz * s, b = dx * s + dz * c, out = (i, j) => { const n = hyp(i, j) || 1, u = i / n, v = j / n; return [u * c + v * s, v * c - u * s]; }; for (const F of this.on ? [this.on] : [...this.Q.ups, ...this.Q.downs]) { const w = F.w || WIDE, plan = F.turn, down = this.Q.downs.includes(F), [u, v] = lies(F, x, z), [on, off] = [a * Math.cos(F.a) - b * Math.sin(F.a), a * Math.sin(F.a) + b * Math.cos(F.a)], way = (p, q) => out(p * Math.cos(F.a) + q * Math.sin(F.a), -p * Math.sin(F.a) + q * Math.cos(F.a)); if (plan) { const to = this.lane(F, u, v, on, off, down); if (to) return way(...to); continue; } if (Math.abs(u) > F.L / 2 + .16 || Math.abs(v) > w * .6 || down && u < F.hole || /* beside them he goes his own way */ Math.abs(u) < F.L / 2 && Math.abs(v) > w / 2 || Math.abs(on) < .5 || Math.abs(u) > F.L / 2 && on * u > 0) continue; const to = clamp(-v * 14, -.9, .9) * Math.abs(on), C = Math.cos(F.a), S = Math.sin(F.a); return out(on * C + to * S, -on * S + to * C); }
    if (!this.f) for (const d of this.Q.doors) { const u = (x - d.x) * d.nx + (z - d.z) * d.nz, v = -(x - d.x) * d.nz + (z - d.z) * d.nx, on = a * d.nx + b * d.nz, lane = d.deep + .5; if (Math.abs(v) > .24 || (on < -.6 ? u < -.06 || u > lane : on > .6 ? u > d.deep || u < -.17 : true)) continue; const to = clamp(-v * 7, -.62, .62) * Math.abs(on); return out(on * d.nx - to * d.nz, on * d.nz + to * d.nx); } return [dx, dz];
  }
  /* the same on a stair that turns, in its own measure: [along, across], or null where he goes as he likes. on, off: how he pushes, along it and across */
  lane(F, u, v, on, off, down) {
    const here = this.on === F, k = here ? laneAt(F, v) : +down, aside = v - laneOf(F, k), past = -u - F.L / 2; if (!here) { if (Math.abs(aside) > F.lane * .6) return null; /* just off the last step and already turning: a hand farther out, and then round the end of the rail, instead of against it */ if (past > 0 && past < .05 && on < .5 && on > -.7) return [-.7, off]; if (past > .16 || past < -.05 || past > 0 && on < 0) return null; /* where another flight begins right beside it: he is led to the one he is making for */ if (past > 0 && Math.abs(aside + off / Math.max(on, .1) * past) > F.lane * .6) return null; }
    /* on the landing he turns where he likes, and is led to a flight when he makes for it */ if (Math.abs(on) < .5 || on > 0 && u > F.run - F.L / 2) return null; return [on, clamp(-aside * 14, -.9, .9) * Math.abs(on)];
  }
  /* which way the walls of the house run: the cosine and sine of its turn */ get turnedBy() { const o = this.W.on; return o ? [o.c / o.k, -o.s / o.k] : [1, 0]; }
  /* one step from X, Z the way dx, dz points: the way he can go, which is aside where something stands before him; null when there is none */
  step(X, Z, dx, dz) {
    if (!this.W.on) return undefined; const G = this.G, W = this.W, may = (a, b) => { const r = this.free(a, b, X, Z); return r === undefined ? null : r; }, n0 = hyp(dx, dz) || 1; const raw = [dx / n0, dz / n0]; [dx, dz] = this.guide(X, Z, ...raw);
    const n = 1, r = CELL * 1.3 * W.on.k, here = may(X, Z), ahead = may(X + dx / n * r, Z + dz / n * r); if (here === null && ahead === null) return undefined;
    /* he is where nobody can stand, because the house was made round him: any way out will do */ if (here === false) { const m = G.near(...W.local(X, Z)); if (!m) return undefined; const [a, b] = W.world(...m), l = hyp(a - X, b - Z) || 1; return [(a - X) / l, (b - Z) / l]; }
    if (ahead === null) return undefined; /* where he is led, and where that is blocked, where he points himself */ for (const [dx_, dz_] of dx === raw[0] && dz === raw[1] ? [raw] : [[dx, dz], raw]) for (const a of [0, .35, -.35, .75, -.75, 1.15, -1.15]) { const c = Math.cos(a), s = Math.sin(a), u = (dx_ * c - dz_ * s) / n, v = (dx_ * s + dz_ * c) / n; if (may(X + u * r, Z + v * r) !== false && may(X + u * r * .5, Z + v * r * .5) !== false) return [u * c, v * c]; } return null;
  }
  /* may he stand at X, Z */
  may(X, Z) { if (!this.W.on) return undefined; if (this.Q.plan) return this.opens(...this.W.local(X, Z)); const r = this.G.may(...this.W.local(X, Z)); return r === null ? (this.f ? false : undefined) : r; }
  /* how high the camera may be at X, Z: under the ceiling, also where the stairs begin, until the hole in it is over him */
  roof(X, Z) {
    const o = this.W.on; if (!o) return undefined; const [x, z] = this.W.local(X, Z); if (!this.G.indoors(x, z)) return undefined; const r = o.Q.rooms.find((r) => roomIn(r, x, z)) || o.Q, s = this.flight(x, z);
    if (s && this.Q.plan) return undefined; /* (over a stair of a plan the floor is open from its first step on) */ if (s) return s.F === o.Q.up && s.u > s.F.hole - .04 ? undefined : o.y + (o.Q.y + r.H - .03) * o.k; return o.y + (o.Q.y + Math.min(r.H - .045, .275)) * o.k;
  }
  /* how far behind him the camera may be. In a doorway, under the eaves, it looks out of his own eyes, and in a small room too: he would stand before all there is to see. In a hall it follows him again, closer than in the street */
  behind(X, Z) {
    const o = this.W.on; if (!o) return undefined; const [x, z] = this.W.local(X, Z); let n = 1e9; /* on the stairs, and at both ends of them, out of his own eyes too */ for (const F of flightsOf(o.Q)) { const [u, v] = lies(F, x, z), far = Math.max(Math.abs(u) - F.L / 2, Math.abs(v) - (F.w || WIDE) / 2); if (far < .22) n = Math.min(n, .06 + Math.max(0, far - .06) * 2.7); } for (const d of o.Q.doors) { const u = (x - d.x) * d.nx + (z - d.z) * d.nz, v = Math.abs((x - d.x) * d.nz - (z - d.z) * d.nx); if (v < d.w / 2 + .03 && u > -.30) n = Math.min(n, u < .16 + d.deep ? .06 : .06 + (u - .16 - d.deep) * 2.7); }
    if (this.inside) { const r = o.Q.rooms.find((r) => roomIn(r, x, z)); n = Math.min(n, r && floorOfRoom(r) > 1.6 ? .50 : .06); } return n > 5 ? undefined : n;
  }
  /* the street before the nearest door, for when he goes back up to the map from inside a house; undefined when he is out already */
  out(X, Z) { const o = this.W.on; if (!o || !this.inside) return undefined; const [x, z] = this.W.local(X, Z); const G = this.e.fl[0].G; let best = null, bd = 1e9; G.outs.forEach(({ d, q }) => { const n = hyp(d.x - x, d.z - z); if (n < bd && G.seen[q]) { bd = n; best = this.W.world(...G.mid(q)); } }); return best || undefined; }
  /* how high he stands, over the sea like every height in the game; undefined where the land says it */
  height(X, Z) { const o = this.W.on; if (!o) return undefined; const [x, z] = this.W.local(X, Z), G = this.G, q = G.at(x, z); if (this.Q.plan) { const s = this.flight(x, z); if (s) return o.y + (s.F.y + climb(s.F, s.u, s.v)) * o.k; if (this.f || q >= 0 && G.kind[q] === FLOOR) return o.y + (this.f || !G.high[q] ? this.Q.y : G.high[q]) * o.k; } if (q < 0 || !this.f && (!G.seen[q] || G.high[q] <= 0)) return this.f ? o.y + this.Q.y * o.k : undefined; return o.y + (G.flight(x, z) ? G.stand(x, z) : this.f ? this.Q.y : G.high[q]) * o.k; }
  /* is there room for the camera at X, Z: as much on every side as it needs to see no wall from within (EYE_ROOM) */
  clear(X, Z) { if (!this.W.on) return undefined; const G = this.G, R = EYE_ROOM, D = R * .71, [x, z] = this.W.local(X, Z), q0 = G.at(x, z); if (q0 < 0) return this.f ? false : undefined; for (const [a, b] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [D, D], [D, -D], [-D, D], [-D, -D]]) { if (this.on) { /* over the steps there is room as wide as they are */ const [u, v] = lies(this.on, x + a, z + b); if (u >= -this.on.L / 2 - .05 && u <= this.on.L / 2 + (this.on.turn ? .002 : .05) && Math.abs(v) <= this.on.w / 2 + .002) continue; } const q = G.at(x + a, z + b); if (q >= 0 && (G.kind[q] === WALL || G.kind[q] !== YARD && G.tall[q])) return false; } return true; }
}

/* this file as the other thread's own (Far): asked for a house, it makes one and hands it over */
if (typeof document === "undefined" && typeof self !== "undefined" && typeof self.postMessage === "function") {
  const draw = import("./draw.js"), line = [], left = new Map(); let busy = false, layer = null; const breath = () => new Promise((go) => setTimeout(go, 0));
  const work = async () => { if (busy) return; busy = true; const { model } = await draw; await layer; for (await breath(); line.length; await breath()) { const q = line.shift(), { n } = q; if (q.folk) { try { const fig = await figure(q.folk), T = fig ? [...new Set([fig.p, fig.n, fig.c, fig.m, fig.i].map((a) => a.buffer))] : []; self.postMessage({ n, d: fig && { fig } }, T); } catch (_) { self.postMessage({ n, d: null }); } continue; } try { const name = q.key + "|" + q.seed, all = (g) => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }; let r = { value: null }; if (!q.floor || !left.has(name)) { r.value = all(making(q, model)); if (r.value) { left.delete(name); left.set(name, r.value.raw); if (left.size > 2) left.delete(left.keys().next().value); } } if (q.floor) r.value = left.has(name) ? all(raising(left.get(name), q.floor, q.foot)) : null; if (r.value) { const [d, T] = pack(r.value); self.postMessage({ n, d }, T); } else self.postMessage({ n, d: null }); } catch (err) { self.postMessage({ n, bad: String(err && err.message || err) }); } } busy = false; };
  self.onmessage = ({ data: q }) => { if (q.layer) layer = import("./furnish.js").then(layered); if (q.drop) { const i = line.findIndex((e) => e.n === q.drop); if (i >= 0) line.splice(i, 1); } else if (q.n) { line.push(q); work(); } };
}

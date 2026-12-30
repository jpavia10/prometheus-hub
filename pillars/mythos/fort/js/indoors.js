/* The rooms at eye level (homework FD-25: "Let him walk up to a door, see it open, and go in: the same rooms at eye level").
   inside.js draws a floor as it is seen from above, with the walls cut off at the height of a man's shoulder and no ceiling.
   Whoever stands in it needs the rest: walls up to the ceiling, the wall over a doorway, beams, and windows to look out of.

   Nothing about a building is written down here a second time. inside.js is asked to draw the floor, and this file listens:
   the slabs say where the rooms are, the low walls say where there is a wall and where a door. The furniture goes through as it
   is. The model of the building is asked in the same way for its doors and windows, so the holes in the walls are exactly where
   he sees them from the street. A change to a house or to its furniture is a change here too, with nothing to copy.

   No other file knows this one yet, and it changes none. The rooms are made by indoors(), shown and lit by Within. */
import { MAT as M, Mesh, tone } from "./build.js";
import { HEAD, insideOf } from "./inside.js";

const PI = Math.PI, HP = PI / 2, hyp = Math.hypot;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const DARK = "#553c28", OLD = "#6a4c33", LIME = { m: M.PLASTER, c: "#efe6d0" };

/* how high a doorway between two rooms is; how near to the floor a sill comes; how far the wall stands back from the outer face,
   so that the two never lie in one plane; how wide a new doorway is */
export const LINTEL = .262, SILL = .05, BACK = .008, WAY = .17;

/* sides as everywhere in the game: 0 +z, 1 +x, 2 -z, 3 -x */
export const sideOf = (nx, nz) => (Math.abs(nz) >= Math.abs(nx) ? (nz > 0 ? 0 : 2) : nx > 0 ? 1 : 3);
export const OUT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const lenOf = (r, s) => (s & 1 ? r.z1 - r.z0 : r.x1 - r.x0);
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
class Listener extends Mesh {
  constructor(y) { super(0); this.y = y; this.deep = 0; this.rooms = undefined; this.plan = []; this.pieces = []; this.fires = []; this.tops = []; this.later = []; this.wicks = []; this.plain = 0; }
  /* every piece of furniture is remembered by itself, so that one that would block a doorway can be left out */
  at(...a) {
    const from = this.idx.length; let T; this.deep++; const fn = a[4]; a[4] = (B) => { T = this.T; return fn(B); }; try { return super.at(...a); } finally { if (!--this.deep) { if (this.idx.length > from) this.pieces.push([from, this.idx.length, T, this.what]); this.what = undefined; } }
  }
  box(x, y, z, w, h, d, o) {
    if (this.deep) {
      if (this.plain) return super.box(x, y, z, w, h, d, o);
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
    if (h > r) { /* a mug: staves and two hoops, beer to the brim */ const wood = o.m === M.PLANK; super.lathe(x, z, [[r, y], [r * .97, y + h], [r * .78, y + h], [r * .76, y + h * .86]], 14, wood ? { m: M.PLANK, c: tone(o.c, .9), ao: .95 } : ware); super.disc(x, y + h * .87, z, r * .77, 14, { m: 0, win: CRUST, c: "#e8dcc0" }); if (wood) for (const v of [.18, .74]) super.lathe(x, z, [[r * 1.04, y + h * v], [r * 1.03, y + h * (v + .10)]], 14, { m: M.METAL, c: "#6a655c", ao: 1 }); const a = id * PI * 2, dx = Math.cos(a), dz = Math.sin(a), H = (o, v) => [x + dx * o, y + h * v, z + dz * o]; for (const [p, q] of [[H(r * .9, .80), H(r * 1.65, .76)], [H(r * 1.65, .80), H(r * 1.65, .26)], [H(r * 1.65, .28), H(r * .95, .24)]]) this.bar(p, q, .0036, { m: M.PLANK, c: tone(o.c, .8) }); }
    else { super.lathe(x, z, [[r * .62, y], [r * 1.10, y + h * .85], [r * 1.10, y + h], [r * .74, y + h * .45], [0, y + h * .42]], 18, { ...ware, ao: 1 }); food(this, x, y + h * .45, z, r * .72, id); }
    this.plain--; return this;
  }
  blob(x, y, z, r, o) {
    if (!this.deep || this.plain) return super.blob(x, y, z, r, o); if (o.m === M.HAY && r < .035 && !o.half) { this.plain++; food(this, x, y - r * .7, z, r * 1.25, .01 + .18 * h1(x * 7 + z * 3 + r)); this.plain--; return this; } if (o.m !== M.GLOW) return super.blob(x, y, z, r, { ...o, tiny: 0, bump: .08, ...(r < .035 && (o.m === M.HAY || o.m === M.PLASTER) ? { m: 0, win: CRUST } : {}) });
    if (r < .01) { this.wicks.push(this.pt([x, y, z])); return super.lathe(x, z, [[.0008, y - r * 1.9], [r * .62, y - r * .9], [r * .55, y + r * .1], [r * .22, y + r * 1.5], [0, y + r * 2.4]], 8, { m: M.GLOW, c: "#ffd889", ao: .5 }); }
    /* the fire on a hearth is drawn once, by its larger glow */ if (r > .03) blaze(this, x, y, z, o.seed || 1); return this;
  }
}

export function hear(I, f, bare = false) {
  const y = I.base + f * I.storey + .012, B = new Listener(y); if (bare) { B.plain = 1; B.poly = () => B; } const uses = I.draw(B, f), rooms = [];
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
const THICK = .042, touch = (a, b) => [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1), Math.max(a.z0, b.z0), Math.min(a.z1, b.z1)];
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
const place = (F, u, v) => { const c = Math.cos(F.a), s = Math.sin(F.a); return [F.x + u * c + v * s, F.z - u * s + v * c]; }, lies = (F, x, z) => { const c = Math.cos(F.a), s = Math.sin(F.a), p = x - F.x, q = z - F.z; return [p * c - q * s, p * s + q * c]; };
const plot = (F, u0, u1, v0 = -WIDE / 2, v1 = WIDE / 2) => { const [a, b] = place(F, u0, v0), [c, d] = place(F, u1, v1); return [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)]; }, meet = (p, q) => p[0] < q[1] - 1e-6 && p[1] > q[0] + 1e-6 && p[2] < q[3] - 1e-6 && p[3] > q[2] + 1e-6;
/* does the whole of plot q lie on the floor of room r */
const holds = (r, q, t = THICK) => { if (r.round) { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return [[0, 2], [0, 3], [1, 2], [1, 3]].every(([i, j]) => hyp(q[i] - x, q[j] - z) < r.round - THICK + .004); } const T = r.to || [t, t, t, t], e = .010; return q[0] > r.x0 + T[3] - e && q[1] < r.x1 - T[1] + e && q[2] > r.z0 + T[2] - e && q[3] < r.z1 - T[0] + e; };
/* what must stay free before the doors of a room */
const before = (r) => r.doors.map((d) => { const [a, b] = spot(r, d.s, d.u - d.w / 2, -.02), [c, e] = spot(r, d.s, d.u + d.w / 2, .19); return [Math.min(a, c), Math.max(a, c), Math.min(b, e), Math.max(b, e)]; });
/* how high the stairs are at u along them, over the floor they stand on */
export const climb = (F, u) => clamp((u + F.L / 2 + F.t * .5) / F.L, 0, 1) * F.rise;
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

/* ---------- a floor to stand in ---------- */
/* What is behind the door of a building: one floor of it at eye level. mesh: everything there is to see; rooms: where he may be;
   doors, ways, windows: the holes in its walls, each with the way it looks (nx, nz: outward); H: how high the ceiling is */
export class Floor {
  /* I: what inside.js says of the building; S: what survey() found; f: which floor */
  /* slow: it is made in steps (work.next()), for somebody who has a frame to draw in between */
  /* below: the stairs that come up to it, a flight of the floor under it */
  constructor(I, S, f = 0, slow = false, below = null) { this.work = this.steps(I, S, f, below); if (!slow) while (!this.work.next().done); }
  *steps(I, S, f, below) {
    const q = hear(I, f); yield; this.f = f; this.y = q.y; /* a low hut has nothing over it but its roof: there he may stand up straight */ this.H = Math.max(I.storey - .016, f + 1 < I.floors ? 0 : .30); this.S = S; this.uses = q.uses; this.mesh = q.mesh; this.loft = new Mesh(0); this.doors = []; this.ways = []; this.windows = [];
    /* the rooms over it: where there is none there is the roof */ const over = f + 1 < I.floors ? hear(I, f + 1, true).rooms : [], under = (r) => { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return over.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); };
    
    /* a church is as high as its upper windows, not as the storey of a house */ for (const r of q.rooms) { r.H = this.H; if (I.floors === 1 && !r.round) for (const w of S.windows) if (w.stained) { const e = sideOf(w.nx, w.nz), [u, off] = along(r, e, w.x, w.z); if (Math.abs(off) < .10 && Math.abs(u) < lenOf(r, e) / 2 - .04) r.H = Math.max(r.H, w.y + w.h + .05 - this.y); } /* the walls of a church are limewashed over the stone, with red lines painted on: white takes the light in */ r.lime = I.floors === 1 && !r.round && r.wall.m !== M.PLASTER && S.windows.some((w) => w.stained); }
    /* what was its door in the drawing leads into the aisle that was built on later */ for (const r of q.rooms) if (r.H > this.H + .1) r.doors = r.doors.filter((d) => { const [x, z] = spot(r, d.s, d.u, -.07); return d.way || !q.rooms.some((o) => o !== r && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); });
    /* the drawn stairs and the painted way down make room for real ones */ const B = q.mesh, spots = []; for (let k = B.pieces.length - 1; k >= 0; k--) { const e = B.pieces[k]; if (e[3] && e[1] > e[0]) { spots.push([e[2], e[3] === "stairs" ? 0 : 1]); drop(B, k); } } spots.sort((a, b) => a[1] - b[1]); this.down = below; this.up = null; this.lid = new Mesh(0);
    yield; this.cover = new Cover(B, q.y); const at0 = (T, u0, u1, v0, v1) => plot({ x: T.x, z: T.z, a: Math.atan2(T.s, T.c) }, u0, u1, v0, v1), mine = below ? [plot(below, below.hole - .02, below.L / 2 + FOOT)] : [], keep = [...mine, ...(over.length && spots[0] ? [at0(spots[0][0], -.24, .24, -.06, .06)] : [])]; for (const k of keep) this.cover.take(k);
    this.rooms = join(q.rooms, S, this.cover, !f); this.rooms.forEach((r) => this.depth(r)); this.left = shutOut(B, this.rooms);
    if (over.length) { if (keep.length) this.cover = new Cover(B, q.y); const shun = B.fires.map(({ T }) => at0(T, -.17, .17, -.09, .22)); if (below) { const w = WIDE / 2; shun.push(plot(below, below.hole - .13, below.L / 2 + .15, below.side > 0 ? -w : -w - .13, below.side > 0 ? w + .13 : w)); } yield; this.up = flight(this.rooms, over, q.y, this.H, I.storey, spots, shun, this.cover); if (this.up) mine.push(plot(this.up, -this.up.L / 2 - FOOT * .8, this.up.L / 2)); }
    /* nothing stands where one goes up or comes out */ for (let k = B.pieces.length - 1; k >= 0; k--) { const e = B.pieces[k]; if (e[1] <= e[0]) continue; const w = spread(B, e); if (w[4] > q.y + .012 && mine.some((m) => meet(m, w))) { drop(B, k); this.left++; } }
    this.left += clearWays(B, this.rooms, q.y); if (this.left || keep.length) { yield; this.cover = new Cover(B, q.y); }

    yield; yield* this.finish();
    const done = []; for (const r of this.rooms) { yield; r.flat = under(r) || !!I.say; r.at = done.length; this.depth(r); if (r.round) this.tower(r); else this.room(r); 
      /* what is under the roof is drawn by itself: from the street it isn't shown, since the real roof may lie lower there */ if (r.flat) this.ceiling(r, done.filter((o) => !o.round)); else { const B = this.mesh; this.mesh = this.loft; this.ceiling(r, done.filter((o) => !o.round)); this.mesh = B; } done.push(r); }
    if (this.up || this.down) { yield; this.stairs(); }
  }
  /* what a man who stands here sees and one who looks in from above doesn't: a breast of stone from the mantel up to the ceiling, a candle on every table, and in a room without either a lantern under the beams. Then the mesh draws like any other */
  *finish() {
    const B = this.mesh, H = this.H, kept = (T) => B.pieces.some((q) => q[1] > q[0] && q[2] === T), as = (T, fn) => { const o = B.T; B.T = T; fn(); B.T = o; }; B.deep = 1; B.lamps = []; for (const { T, a } of B.later) if (kept(T)) { as(T, () => stones(B, ...a, false)); yield; }
    for (const { T, w } of B.fires) if (kept(T)) as(T, () => { const m = .158; stones(B, 0, HEAD + .010, .0275, w, H - HEAD - .010, .100, "#a89a80"); stones(B, 0, m + .020, .0675, w - .084, HEAD - m - .010, .020, "#a89a80", .15); B.plain++; B.box(0, m, .0720, w + .010, .021, .032, { m: M.PLANK, c: "#4a3423", bottom: 1 }); B.box(0, m + .021, .0760, w + .030, .006, .044, { m: M.PLANK, c: OLD, bottom: 1 }); B.plain--; B.lamps.push({ q: B.pt([0, .070, .060]), k: .85, w: 1 }); });
    for (const { T, w, d } of B.tops) if (kept(T) && w > .16) as(T, () => { const L = []; if (w > .4) for (let x = -Math.floor((w - .2) / .34) * .17; x <= w / 2 - .06; x += .34) L.push([x + .025, 0]); else L.push([w / 2 - .022, -d / 2 + .022]); for (const [x, z] of L) { const p = B.pt([x, .15, z]); if (B.wicks.some((q) => hyp(q[0] - p[0], q[2] - p[2]) < .16)) continue; B.cyl(x, .114, z, .011, .0025, 12, { m: M.METAL, c: "#b08a3e" }); const t = .013 + .008 * h1(p[0] * 7 + p[2] * 5); B.cyl(x, .1165, z, .0034, t, 9, { m: 0, win: CLAY, c: "#efe6cc" }); B.wicks.push(B.pt([x, .1165 + t + .008, z])); B.lathe(x, z, [[.0006, .1165 + t + .001], [.0026, .1165 + t + .005], [.0022, .1165 + t + .009], [.0008, .1165 + t + .014], [0, .1165 + t + .018]], 8, { m: M.GLOW, c: "#ffd889", ao: .5 }); } });
    for (const q of B.wicks) B.lamps.push({ q, k: .15, w: 0 });
    /* in a great hall a wheel of iron with eight candles hangs over the middle of it, or two */
    for (const r of this.rooms) { const { H } = r, w = r.x1 - r.x0, d = r.z1 - r.z0, n = r.round || w * d < 2.2 ? 0 : Math.min(3, Math.round(w * d / 2.4)); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, x = (r.x0 + r.x1) / 2 + (w > d ? t * w : 0), z = (r.z0 + r.z1) / 2 + (w > d ? 0 : t * d), y = this.y + Math.max(.268, Math.min(H, .60) - .058), I = { m: M.METAL, c: "#3a3633", ao: 1 };
      B.ring(x, y, z, .062, .0028, 28, I); for (let j = 0; j < 4; j++) { const a = j * HP, u = x + Math.cos(a) * .062, v = z + Math.sin(a) * .062; B.bar([u, y, v], [x, y + .034, z], .002, I); B.bar([x, y, z], [u, y, v], .0026, I); } B.bar([x, y + .034, z], [x, this.y + H + .01, z], .003, I);
      for (let j = 0; j < 8; j++) { const a = (j + .5) * PI / 4, u = x + Math.cos(a) * .062, v = z + Math.sin(a) * .062, h = .010 + .005 * h1(j + x * 9 + z); B.cyl(u, y + .002, v, .0030, h, 8, { m: 0, win: CLAY, c: "#efe6cc" }); B.lathe(u, v, [[.0006, y + h + .003], [.0022, y + h + .006], [.0008, y + h + .011], [0, y + h + .014]], 6, { m: M.GLOW, c: "#ffd070", ao: .5 }); } B.lamps.push({ q: [x, y - .012, z], k: .80, w: .7 }); } }
    /* a lantern: iron, four small panes, on a hook in the beam */
    for (const r of this.rooms) { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; if (r.round && r.round < .2 || B.lamps.some(({ q }) => q[0] > r.x0 && q[0] < r.x1 && q[2] > r.z0 && q[2] < r.z1)) continue;
      const { H } = r, y = this.y + Math.max(.262, Math.min(H, .40) - .058), I = { m: M.METAL, c: "#3a3633", ao: 1 }; B.bar([x, y + .038, z], [x, this.y + H + .01, z], .0025, I); B.lathe(x, z, [[.0135, y], [.0145, y + .003], [.0125, y + .004]], 8, { ...I, m: M.METAL }); B.lathe(x, z, [[.0145, y + .027], [.0060, y + .036], [.0020, y + .040]], 8, I); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HP, u = x + Math.cos(a) * .0118, v = z + Math.sin(a) * .0118; B.bar([u, y + .003, v], [u, y + .028, v], .0018, I); }
      B.blob(x, y + .015, z, .0036, { m: M.GLOW, c: "#ffd070", seed: 1, tiny: 1 }); B.lamps.push({ q: [x, y + .012, z], k: .55, w: .5 }); }
  }
  /* the floor is open where the stairs come up, the ceiling where they go through, and there they are */
  stairs() {
    const B = this.mesh, { up, down, y, H } = this, cut = []; if (up) { const [a, b, c, d] = plot(up, up.hole, up.L / 2); cut.push([a, b, y + H - .07, y + H + .02, c, d]); } if (down) { const [a, b, c, d] = plot(down, down.hole, down.L / 2); cut.push([a, b, y - .02, y + .006, c, d]); }
    Object.assign(B, pierce(B, cut)); B.deep = 1; B.plain++; const wood = { m: M.PLANK, c: OLD, ao: 1, bottom: 1 }, dark = { m: M.PLANK, c: DARK, ao: 1, bottom: 1 }, w = WIDE / 2;
    if (up) { const { L, rise, n, t, side: e } = up, h = rise / n, steep = rise / L > 1.35, stone = !this.f && this.rooms.some((r) => r.wall.m !== M.PLASTER && holds(r, plot(up, -L / 2, L / 2))) && !steep;
      B.at(up.x, y, up.z, up.a, () => {
        for (let i = 1; i <= n; i++) { const u = -L / 2 + (i - .5) * t, v = i * h, c = tone("#8a6644", .86 + .24 * h1(i * 3.7 + up.x)); if (stone) { if (i < n) B.box(u, 0, 0, t, v - .007, WIDE - .006, { m: M.ASHLAR, c: "#7d7466", ao: 1 }); B.box(u - .002, v - .007, 0, t + .004, .007, WIDE, { m: M.ASHLAR, c: "#8f8676", ao: 1 }); continue; }
          B.box(u - .003, v - .008, 0, t + .007, .008, WIDE - .008, { ...wood, c }); if (steep) continue; B.box(u - t / 2 + .002, v - h, 0, .004, h - .008, WIDE - .012, { ...dark, bottom: 0 }); /* what is between the tread and the string that carries it */ for (const s of [-1, 1]) if (i < n) { const lo = Math.max(0, v - h - .030); B.box(u, lo, s * (w - .0075), t + .0006, v - .008 - lo, .005, { ...dark, c: tone(DARK, 1.12), bottom: 0 }); } }
        /* the string: a board on edge from the floor to the floor above, and under it the closet of upright boards, a little further in, no two of one color */ if (!stone && !steep) for (const s of [-1, 1]) { const z = s * (w - .0015), at = (u) => (u + L / 2) * h / t, wide = .036, P = [[-L / 2, 0], [-L / 2, .012], [L / 2 - t, at(L / 2 - t) + .012 - .004], [L / 2 - .001, at(L / 2 - t) + .012 - .004], [L / 2 - .001, at(L / 2) - wide - .004], [-L / 2 + wide * t / h, 0]], face = (q, o) => B.poly(s > 0 ? q : [...q].reverse(), o), str = { m: M.PLANK, c: tone(OLD, .92), ao: 1 };
          face(P.map(([a, b]) => [a, b, z]), { ...str, uv: P.map(([a, b]) => { const l = hyp(t, h); return [(b * t - a * h) / l, (a * t + b * h) / l]; }) }); for (const [a, b] of [[1, 2], [4, 5]]) { const [p, q] = [P[a], P[b]]; B.poly([[p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], z - s * .008], [p[0], p[1], z - s * .008]], str); }
          const m = Math.max(3, Math.round((L - wide * t / h) / .038)), u0 = -L / 2 + wide * t / h + .004, d = (L / 2 - .003 - u0) / m; for (let i = 0; i < m; i++) { const a = u0 + i * d, top = at(a) - .012, r = h1(i * 3.3 + s + up.z), from = r * 1.7; if (top < .006) continue; B.at(0, -from, 0, 0, () => B.box(a + d / 2, from, s * (w - .0125 + .0016 * (i & 1)), d - .0022, top, .005, { m: M.PLANK, c: tone("#5f4530", .82 + .36 * r), ao: 1 })); } B.box((u0 + L / 2) / 2, 0, s * (w - .0165), L / 2 - u0, .004, .003, dark); }
        if (!stone && !steep) B.box(L / 2 - .003, 0, 0, .006, rise - .014, WIDE - .008, dark); if (steep) for (const s of [-1, 1]) B.bar([-L / 2 - .004, .002, s * (w - .006)], [L / 2, rise - .004, s * (w - .006)], .017, dark);
        /* a rail on the side where one can fall */ const v = e * (w - .009), top = .112, rail = { m: M.LOG, c: "#5b3f2a", ao: 1 }; B.box(-L / 2 + .006, 0, v, .015, h + top + .012, .015, dark); B.box(-L / 2 + .006, h + top + .012, v, .020, .006, .020, { ...dark, c: OLD }); B.bar([-L / 2 + .006, h + top, v], [L / 2 - .004, rise + top, v], .0062, rail); for (let i = 2; i < n; i++) { const u = -L / 2 + (i - .5) * t; B.bar([u, i * h, v], [u, i * h + top - .002, v], .0030, rail); }
      });
      /* the edge of the floor above, seen from below */ const u0 = up.hole, m = (u0 + L / 2) / 2, len = L / 2 - u0, lo = H - .038, hi = rise - .014 - lo; B.at(up.x, y, up.z, up.a, () => { for (const s of [-1, 1]) B.box(m, lo, s * (w + .006), len + .024, hi, .012, dark); B.box(u0 - .006, lo, 0, .012, hi, WIDE, dark); B.box(L / 2 + .006, lo, 0, .012, hi, WIDE, dark); });
      /* boards between the ceiling and the floor over it, so that no light comes through the seams of what was sawn */ { const r = this.rooms.find((r) => holds(r, plot(up, -L / 2, L / 2))); if (r) { const [a, b, c, d] = plot(up, u0 - .004, L / 2 + .004, -w - .004, w + .004), t = r.to, box = r.round ? { x0: r.x0 + .06, x1: r.x1 - .06, z0: r.z0 + .06, z1: r.z1 - .06 } : { x0: r.x0 + t[3], x1: r.x1 - t[1], z0: r.z0 + t[2], z1: r.z1 - t[0] }; if (!r.round) for (const [p, q, e, f] of rest(box, [{ x0: a, x1: b, z0: c, z1: d }])) B.box((p + q) / 2, y + rise - .0118, (e + f) / 2, q - p + .004, .003, f - e + .004, dark); } }
      /* until the floor above is there it is dark up there */ this.lid.at(up.x, y, up.z, up.a, (Q) => { Q.box(m, rise - .010, 0, len + .02, .004, WIDE + .02, { m: 0, c: "#0b0806", ao: 1, bottom: 1 }); }); }
    if (down) { const { L, side: e } = down, u0 = down.hole, rail = { m: M.LOG, c: "#5b3f2a", ao: 1 }, top = .112; B.at(down.x, y, down.z, down.a, () => {
        const line = (P, Q) => { const l = hyp(Q[0] - P[0], Q[1] - P[1]), k = Math.max(1, Math.round(l / .036)); B.bar([P[0], top, P[1]], [Q[0], top, Q[1]], .0062, rail); B.bar([P[0], .012, P[1]], [Q[0], .012, Q[1]], .0046, rail); for (let i = 1; i < k; i++) { const x = P[0] + (Q[0] - P[0]) * i / k, z = P[1] + (Q[1] - P[1]) * i / k; B.bar([x, .012, z], [x, top, z], .0030, rail); } }, post = (x, z) => { B.box(x, 0, z, .015, top + .012, .015, dark); B.box(x, top + .012, z, .020, .006, .020, { ...dark, c: OLD }); };
        const v = e * (w + .010), o = -e * (w + .010), [bx, bz] = place(down, (u0 + L / 2) / 2, -e * (w + .06)), bare = this.rooms.some((r) => holds(r, [bx - .02, bx + .02, bz - .02, bz + .02])); post(u0 - .008, v); post(L / 2 - .004, v); line([u0 - .008, v], [L / 2 - .004, v]); line([u0 - .008, v], [u0 - .008, o]); if (bare) { post(u0 - .008, o); post(L / 2 - .004, o); line([u0 - .008, o], [L / 2 - .004, o]); } }); }
    B.plain--; B.deep = 0;
  }
  /* The walls of the model aren't always where the rooms end (a cottage's stand a hand further in). A wall fills what lies between the
     two, or its windows would hang behind it: from: how far in from the room's edge it begins; to: where the room begins */
  depth(r) {
    r.from = []; r.to = []; for (let s = 0; s < 4; s++) { let d = 0; for (const w of this.S.windows) { if (sideOf(w.nx, w.nz) !== s) continue; const [u, off] = along(r, s, w.x, w.z), v = w.y - this.y; if (off < -.004 && off > (w.stained ? -.20 : -.075) && Math.abs(u) < lenOf(r, s) / 2 && v > -.05 && v < this.H) d = Math.max(d, -off); } r.from[s] = r.part[s] ? 0 : d + BACK; r.to[s] = r.part[s] ? .012 : Math.max(THICK, r.from[s] + .008); }
  }
  /* the holes in wall s of room r: [from, to, sill, top, kind] */
  holes(r, s) {
    const half = lenOf(r, s) / 2, H = r.H, out = [];
    /* one hall with a neighbor: no wall at all where the neighbor's floor goes on */
    if (!r.part[s]) for (const o of this.rooms) { if (o === r || o.round) continue; const c = clear(o), [x0, z0] = spot(r, s, -half, THICK / 2), [x1, z1] = spot(r, s, half, THICK / 2), side = s & 1; if (side ? x0 < c.x0 || x0 > c.x1 : z0 < c.z0 || z0 > c.z1) continue; const P = side ? [[x0, c.z0], [x0, c.z1]] : [[c.x0, z0], [c.x1, z0]], [a, b] = P.map((q) => along(r, s, ...q)[0]).sort((a, b) => a - b), A = Math.max(a, -half), E = Math.min(b, half); if (E - A > .02) out.push([A, E, 0, Math.min(H, o.H), "open"]); }
    const free = (a, b, c = 0, d = 9) => !out.some((q) => a < q[1] + .012 && b > q[0] - .012 && c < q[3] + .02 && d > q[2] - .02);
    for (const d of r.doors) if (d.s === s) { let top = d.arch ? .30 : d.way ? LINTEL : .285, lies = 0; let c = d.u, w = d.w, near = .46; if (!d.way) for (const e of this.S.doors) { const [u, off] = along(r, s, e.x, e.z); if (sideOf(e.nx, e.nz) === s && Math.abs(u - d.u) < .08 && off > -.16 && Math.abs(off) < near) { near = Math.abs(off); top = e.y + e.h - this.y - .004; lies = off; /* a door at the front of a porch of its own: the way to it is as wide as that door */ if (off > .05) { c = u; w = e.w; } } } if (free(c - w / 2, c + w / 2)) out.push([c - w / 2, c + w / 2, 0, clamp(top, .24, H - .02), d.way ? "way" : "door", lies]); }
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
      const L = lenOf(r, s), holes = this.holes(r, s), a = r.from[s], T = r.to[s], put = (...q) => this.put(r, s, ...q);
      /* each lies a hair over the next, or the day outside would shine through the seams */ for (const [u0, u1, v0, v1] of strips(L, H, holes)) put((u0 + u1) / 2, v0 - .0008, (a + T) / 2, u1 - u0 + .0016, v1 - v0 + .0016, T - a, r.part[s] ? { m: M.PLANK, c: "#8d6a45" } : wall); if (r.lime) for (const v of [.150, .158, H - .040]) for (const [u0, u1] of strips(L, .02, holes.filter((h) => h[2] < v + .02 && h[3] > v - .02).map((h) => [h[0] - .022, h[1] + .022, 0, .02]))) put((u0 + u1) / 2, v, T + .0008, u1 - u0, v > .155 && v < .2 ? .0020 : .0038, .0024, { m: 0, c: "#c25a3c", ao: 1 });
      for (const h of holes) this.frame(r, s, h, trim); if (r.part[s]) continue;
      /* what one sees of the house's frame from indoors: a board along the foot of the wall, a plate along the top, posts between */
      const solid = (list, pad) => strips(L, .02, list.map((h) => [h[0] - pad, h[1] + pad, 0, .02])); for (const [u0, u1] of solid(holes.filter((h) => h[2] < .02), .016)) put((u0 + u1) / 2, 0, T + .003, u1 - u0, .018, .008, trim); for (const [u0, u1] of solid(holes.filter((h) => h[4] === "open" && h[3] > H - .01), 0)) put((u0 + u1) / 2, H - .030, T + .006, u1 - u0, .030, .014, beam);
      if (!stone) { const n = Math.max(1, Math.round(L / .42)); for (let i = 0; i <= n; i++) { const u = -L / 2 + T + .012 + i / n * (L - T * 2 - .024); if (!holes.some((h) => u > h[0] - .030 && u < h[1] + .030)) put(u, 0, T + .004, .022, H, .011, beam); } }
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
  const { y, H, rooms } = Q, boxes = [];
    const box = (r, s, u0, u1, o0, o1, v0, v1) => { const [a, b] = spot(r, s, u0, o0), [c, d] = spot(r, s, u1, o1); boxes.push([Math.min(a, c), Math.max(a, c), y + v0, y + v1, Math.min(b, d), Math.max(b, d)]); };
    for (const r of rooms) {
      if (r.round) { for (const d of r.doors) if (!d.way) box(r, 0, d.u - d.w / 2, d.u + d.w / 2, -.16, THICK + .02, 0, Q.doors.find((e) => e.room === r.at)?.h || .27); const q = r.round * .70, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; boxes.push([x - q, x + q, y - .006, y + H, z - q, z + q]); continue; }
      for (let s = 0; s < 4; s++) for (const [a, b, c, d, what, off = 0, st] of Q.holes(r, s)) if (what === "window" && !st) box(r, s, a, b, -Math.max(off, 0) - .020, r.to[s] + .01, c, d); else if (what === "door") box(r, s, a, b, -Math.max(off, 0) - .040, r.to[s] + .01, 0, d); /* and nothing of the house's own wall is left between two rooms where one goes through */ else if (what === "way") box(r, s, a, b, -.13, r.to[s] + .01, -.004, d);
      /* what stood in the thickness of the floors goes too, or it would come out under the ceiling */ boxes.push([r.x0 + r.to[3], r.x1 - r.to[1], y - (Q.f ? .014 : .006), y + r.H + (r.flat ? .012 : -.004), r.z0 + r.to[2], r.z1 - r.to[0]]);
    }
  return boxes;
}
export class Shell {
  constructor(Q, key, model) {
    const { y, H, rooms } = Q, B = Q.S.mesh || survey(key, model).mesh, X = new Mesh(0), boxes = [];
    this.leaves = Q.doors.map((d) => { const r = rooms[d.room], drawn = d.deep > 0 || Q.S.doors.some((e) => hyp(e.x - d.x, e.z - d.z) < .20 && e.nx * d.nx + e.nz * d.nz > .7), t = THICK / 2, L = new Mesh(0), x = d.x + d.nx * (d.deep || t - .010), z = d.z + d.nz * (d.deep || t - .010), a = Math.atan2(d.nx, d.nz);
      /* a door that nobody painted on the house has its frame and its step too */ if (!drawn) X.at(d.x + d.nx * (t + .002), y - .014, d.z + d.nz * (t + .002), a, (b) => b.door(d.w, d.h + .010)); leaf(L, d.w - .004, d.h - .003, ["#5a3d26", "#4c4a34", "#5b3426", "#3f4a4c"][Math.floor(h1(d.x * 7 + d.z * 3 + key.length) * 4)]); void r; return { mesh: L, x: x - d.nz * (d.w / 2 - .002), z: z + d.nx * (d.w / 2 - .002), y, yaw: a }; });
    boxes.push(...boxesOf(Q));
    const O = pierce(X.idx.length ? join2(B, X) : B, boxes), L = [], T = []; for (let t = 0; t < O.idx.length; t += 3) { const v = [0, 1, 2].map((k) => O.idx[t + k] * 3), hi = Math.max(...v.map((i) => O.p[i + 1])), x = v.map((i) => O.p[i]), z = v.map((i) => O.p[i + 2]); (rooms.some((r) => hi > y + r.H + .03 && Math.max(...x) > r.x0 - .05 && Math.min(...x) < r.x1 + .05 && Math.max(...z) > r.z0 - .05 && Math.min(...z) < r.z1 + .05) ? T : L).push(O.idx[t], O.idx[t + 1], O.idx[t + 2]); }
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
const WALL = 1, FLOOR = 2, YARD = 3, STEP = 4, GAP = .075; /* STEP: stairs; GAP: no higher does he step up, nor down */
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
  *steps(key, model) { this.house(); this.ramps(); yield; if (this.Q.f) this.outs = []; else { this.yard(key, model); yield; this.lanes(); } yield; this.reach(); }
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
  fits(q) { const i = q % this.w, { shut, kind, w, n } = this; if (kind[q] === STEP) return !shut[q]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = q + b * w + a; if (i + a < 0 || i + a >= w || j < 0 || j >= n) continue; if (kind[j] === STEP) { if (Math.abs(this.high[j] - this.high[q]) > GAP) return false; continue; } if (shut[j] || kind[j] === WALL) return false; } return true; }
  next(q) { const i = q % this.w; return [i ? q - 1 : -1, i < this.w - 1 ? q + 1 : -1, q >= this.w ? q - this.w : -1, q < this.n - this.w ? q + this.w : -1]; }
  /* over the edge of the ground the map decides (stroll.js) */
  edge(q) { const [x, z] = this.mid(q); return this.kind[q] === YARD && (Math.abs(x) > this.foot[0] / 2 - CELL * 1.6 || Math.abs(z) > this.foot[1] / 2 - CELL * 1.6); }
  flood(from) { const seen = new Uint8Array(this.n), Q = []; for (const q of from) if (q >= 0 && !seen[q] && this.fits(q)) { seen[q] = 1; Q.push(q); } while (Q.length) { const q = Q.pop(); for (const e of this.next(q)) if (e >= 0 && !seen[e] && this.fits(e) && this.level(q, e)) { seen[e] = 1; Q.push(e); } } return seen; }
  /* the cheapest way from what is reached to a square that will do: a clear square costs one, one with something on it sixteen, a wall can't be passed. What stands on it no longer counts */
  clear(from, will) {
    const cost = new Float32Array(this.n).fill(1e9), back = new Int32Array(this.n).fill(-1), B = [[]]; for (let q = 0; q < this.n; q++) if (from[q]) { cost[q] = 0; B[0].push(q); }
    const price = (q) => { if (this.kind[q] === STEP) return -1; let n = 0; for (const j of this.round_(q)) { if (this.kind[j] === WALL) return -1; if (this.kind[j] === STEP) { if (!this.level(q, j)) return -1; continue; } if (this.shut[j]) n++; } return n ? 4 + n * 2 : 1; };
    for (let c = 0; c < B.length; c++) for (const q of B[c] || []) { if (cost[q] < c) continue; if (c && will(q)) { let e = q, n = 0; while (e >= 0 && !from[e]) { for (const j of this.round_(e)) if (this.shut[j] && this.kind[j] !== STEP) { this.shut[j] = 0; n++; } e = back[e]; } this.cleared += n; return true; } for (const e of this.next(q)) { if (e < 0) continue; const p = price(e); if (p < 0) continue; const k = c + p; if (k < cost[e]) { cost[e] = k; back[e] = q; (B[k] ||= []).push(e); } } }
    return false;
  }
  reach() {
    const { Q } = this, { up, down } = Q, by = (F, u) => this.at(...place(F, u, 0)); /* upstairs he comes from the stairs, not from a door */ const home = down ? [by(down, down.L / 2 + CELL * 1.6), by(down, down.L / 2 - CELL * .6)] : this.outs.map((o) => o.q); if (down && !this.fits(home[0])) { const from = new Uint8Array(this.n); from[home[0]] = 1; for (const q of this.round_(home[0])) if (this.kind[q] === FLOOR) this.shut[q] = 0; } let seen = this.flood(home); const some = (fn) => { for (let q = 0; q < this.n; q++) if (seen[q] && fn(q)) return true; return false; };
    /* a door whose lane is no wider than he is */ for (const o of this.outs) { const q = this.at(o.d.x - o.d.nx * .12, o.d.z - o.d.nz * .12); if (q >= 0 && !seen[q]) { const from = new Uint8Array(this.n); from[o.q] = 1; this.clear(from, (e) => e === q); } } seen = this.flood(home);
    if (!Q.f && !some((q) => this.edge(q))) { this.clear(seen, (q) => this.edge(q)); seen = this.flood(home); }
    for (const r of Q.rooms) { const inr = (q) => { const [x, z] = this.mid(q); return this.kind[q] === FLOOR && x > r.x0 + THICK && x < r.x1 - THICK && z > r.z0 + THICK && z < r.z1 - THICK; }; let free = 0, got = 0, best = -1; for (let q = 0; q < this.n; q++) if (inr(q) && this.fits(q)) { free++; if (seen[q]) got++; else if (best < 0) best = q; } if (free && got < free * .5) { this.clear(seen, (q) => inr(q) && !seen[q] && this.fits(q) && this.many(q, seen) > free * .3); seen = this.flood(home); } }
    /* and to the foot of the next stairs */ if (up) { const q = by(up, -up.L / 2 - CELL * 1.6); if (q >= 0 && !seen[q]) { this.clear(seen, (e) => e === q); seen = this.flood(home); } }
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
  ["vec3 r=lit(c,N,vW,ao,max(vY,0.),wrap)+em+spec*uSunCol*.35*shadowAt(vW,N);", "vec3 li=lit(vec3(1.),N,vW,ao,max(vY,0.),wrap), r=c*li+em+spec*li*.55;"],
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
    this.open = new Map(); S.cuts = [{ x, z, h: -1, neat: 1 }]; S.U.uCutBox.value.set(0, 0, 0, 0); this.turn(false); H.leaves.forEach((_, i) => this.swing(i, 0)); S.dirty = S.shadowDirty = true; return o;
  }
  /* a floor of rooms, what is under the roof there, and the dark over stairs that lead nowhere yet */
  floor(Q) { const { set } = this.on, m = [[this.S.main, this.mat, 1]]; return { Q, rooms: set(Q.mesh, m, 0, .5), loft: set(Q.loft, m, 0, .5), lid: Q.lid ? set(Q.lid, m, 0, .5) : null }; }
  /* floor n is there too, and low is the house round all of them (Shell.raise) */
  raise(n, Q, low) { const o = this.on; if (!o || o.fl[n]) return; o.fl[n] = this.floor(Q); if (low) { if (o.inner) this.drop(o.inner); o.inner = o.set(low, [o.both[0]], 0, o.own[1]); } this.dress(); }
  drop(b) { const { L } = this.on, i = L.indexOf(b); if (i >= 0) L.splice(i, 1); for (const m of b.meshes) m.parent.remove(m); b.geo.dispose(); }
  /* he is on floor f now */
  stands(f) { const o = this.on; if (!o || o.f === f || !o.fl[f]) return; o.f = f; o.Q = o.fl[f].Q; this.dress(); }
  /* what is to be seen: from the street the ground floor, from within the floor he is on and those next to it */
  dress() { const o = this.on, in_ = !!o.in, see = (b, on) => { if (b) for (const m of b.meshes) m.visible = on; }, near = (i) => (in_ ? Math.abs(i - o.f) < 2 : i === 0) && !!o.fl[i]; o.fl.forEach((q, i) => { if (!q) return; see(q.rooms, near(i)); see(q.loft, in_ && near(i)); see(q.lid, near(i) && !near(i + 1)); }); if (o.low) { see(o.low, true); if (in_ && o.inner) o.low.meshes[0].visible = false; } see(o.inner, in_); if (o.top) { see(o.top, true); o.top.meshes[0].visible = !in_; } this.S.dirty = true; }
  leave() { const o = this.on; if (!o) return; this.on = null; for (const b of o.L) { for (const m of b.meshes) m.parent.remove(m); b.geo.dispose(); } this.S.cuts = null; this.S.dirty = this.S.shadowDirty = true; }
  /* what makes the house of the street the one it is, and no other: [its seed, how far its walls are stretched] */
  street(key, x, z) { for (const [n, q] of this.S.batches || []) if (n.startsWith(key + "|")) { const { A, B } = q.list; for (let i = 0; i < q.list.n; i++) if (Math.abs(A[i * 4] - x) + Math.abs(A[i * 4 + 2] - z) < .03) return [B[i * 4 + 1], B[i * 4]]; } return [0, 0]; }
  /* he is in the house, or out of it: the roof over him is the one of the rooms, or the one of the street */
  turn(inside) { const o = this.on; if (!o || o.in === inside) return; o.in = inside; this.dress(); for (const l of o.leaves) { l.b.meshes[0].visible = !inside; l.b.meshes[1].visible = inside; } this.S.dirty = true; }
  /* door i stands a wide open: 0 shut, 1 as far as it goes, inward */
  swing(i, a) {
    const o = this.on, l = o && o.leaves[i]; if (!l || l.a === a) return; l.a = a; this.open.set(i, a); const [x, z] = this.world(l.x, l.z); l.b.reset(); l.b.list.push(x, o.y + l.y * o.k, z, o.yaw + l.yaw + a * 1.72, 0, .5, 0, o.k); l.b.commit(); l.b.meshes[0].visible = !o.in; l.b.meshes[1].visible = !!o.in; this.S.dirty = this.S.shadowDirty = true;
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
    const [lx, lz] = this.local(X, Z), R = Q.rooms.find((r) => lx > r.x0 && lx < r.x1 && lz > r.z0 && lz < r.z1) || Q.rooms[0], size = (R.x1 - R.x0) * (R.z1 - R.z0), pane = Q.windows.reduce((n, w) => n + (w.room === R.at ? w.w * w.h : 0), 0) + Q.doors.reduce((n, d, i) => n + (d.room === R.at ? d.w * d.h * (this.open.get(i) || 0) : 0), 0), share = Math.max(pane / size, Q.rooms.some((r) => r.H > Q.H + .1) ? .115 : 0) /* a high church is lit from above */, /* hardly any window at all: then candles are kept burning there */ blind = clamp(1 - share * 55, 0, 1), lit = Math.max(night, clamp(1.15 - share * 24, 0, .8 + .2 * blind)), air = clamp(share * 5, .16, .55) * dusk * (1 - .4 * night);
    /* what all the flames of the room together leave on walls they don't look at; and in a great hall the eye gets used to the dark, so each of them reaches farther */ /* and whoever stands in the dark street sees a window as a warm light, since his eye is used to less */ const street = o.in ? 0 : night, all = Q.mesh.lamps.reduce((n, { q, k }) => n + (q[0] > R.x0 && q[0] < R.x1 && q[2] > R.z0 && q[2] < R.z1 ? k : 0), 0), warm = (.004 + .010 * clamp(all / size, 0, 1.6)) * lit * (1 + 5 * street) * (1 + 2.6 * blind * (1 - night)),  wide = clamp(size, 1, 3.6);
    u.uInLit.value = lit; u.uInAir.value.set(sky.x * air + sunny.x * air * .22 + warm, sky.y * air + sunny.y * air * .18 + warm * .58, sky.z * air + sunny.z * air * .12 + warm * .30);
    /* a hearth burns all day */ const F = near(floors.flatMap(({ F, far, lo, hi }) => F.mesh.lamps.map(({ q, k, w }) => ({ x: q[0], z: q[2], q, w, s: k * (w === 1 ? .5 + .5 * lit : lit), far, lo, hi }))).filter((e) => e.s > .01), MAXL, (q, d) => (d + q.far) / (q.w ? 2.4 : 1)); u.uInLN.value = F.length;
    F.forEach(({ q, a, b, f }, i) => { const w = q.w; u.uInL.value[i].set(a, y + (q.q[1] + .02) * k, b, q.s * f * (1 + 1.6 * street)); band(u.uInLF.value[i], q); /* a fire reaches across a room, a candle across a table */ u.uInC.value[i].set(1.30, .60, .21, (w === 1 ? 13 : w ? 9 : 34) / (w === .7 ? 1 : wide)); });
  }
}

/* ---------- going in ---------- */
/* how near a house is when its doors and windows are opened for him; how near he is to a door that opens before him, and how far when it shuts behind him; how long that takes, in seconds */
export const NEAR = 2.4, OPENS = .60, SHUTS = .95, SWING = .55;
const ease = (t) => t * t * (3 - 2 * t);
/* What walking the town (stroll.js) needs of all this. Each frame it is told where he is and where he is seen from, and it answers whether he may step
   somewhere (step), how high the floor is under him (height), and whether the camera has room (clear). Wherever a house isn't his business it says undefined, and the town's own rules hold.
   o: { S, Batch, toGeometry, model, pieces(b): what a building is drawn with (peek.js), foot(b): [width, depth] of its ground } */
/* ---------- made out of sight ---------- */
/* A house in small steps: everything about it that can be known without a screen */
export function* making({ key, type, seed, foot }, model) {
  const I = insideOf(key, type, model, seed); if (!I) return null; yield; const S = survey(key, model); yield; const Q = new Floor(I, S, 0, true); yield* Q.work; if (!Q.rooms.length || !Q.doors.length) return null; yield; const H = new Shell(Q, key, model); yield;
  const G = new Ground(Q, key, model, foot, true); yield* G.work; return { Q, H, G, raw: { I, S, H, fl: [Q] } };
}
/* floor n of a house that has been made: raw is what is left of the making; the floors under it are made first where they are missing. low: the house with that floor open too */
export function* raising(raw, n, foot) {
  let low = null, G = null; for (let f = raw.fl.length; f <= n; f++) { const { up } = raw.fl[f - 1]; if (!up || f >= raw.I.floors) return null; const Q = new Floor(raw.I, raw.S, f, true, up); yield* Q.work; yield; raw.fl.push(Q); low = raw.H.raise(raw.fl); yield; }
  const Q = raw.fl[n]; if (!low) low = raw.H.raise(raw.fl); yield; G = new Ground(Q, "", null, foot, true); yield* G.work; return { Q, G, low, n };
}
/* a house as plain numbers, to be handed from one thread to another without copying; and what it was again */
const flat = (B, T) => { const o = { p: new Float32Array(B.p), n: new Int8Array(B.n), u: new Float32Array(B.u), c: new Uint8Array(B.c), m: new Uint8Array(B.m), idx: new Uint32Array(B.idx) }; for (const k in o) T.push(o[k].buffer); if (B.lamps) o.lamps = B.lamps; return o; };
const floorOf = (Q, T) => ({ f: Q.f, y: Q.y, H: Q.H, up: Q.up, down: Q.down, rooms: Q.rooms, doors: Q.doors, windows: Q.windows.map((q) => ({ ...q })), mesh: flat(Q.mesh, T), loft: flat(Q.loft, T), lid: flat(Q.lid, T) });
export function pack({ Q, H, G, low, n: n_ }) {
  const T = [], { x0, z0, w, d, n, kind, shut, high, seen, tall, foot, outs, cleared } = G; for (const a of [kind, shut, high, seen, tall]) T.push(a.buffer);
  return [{ n: n_, low: low ? flat(low, T) : null, Q: floorOf(Q, T), H: H && { key: H.key, low: flat(H.low, T), top: flat(H.top, T), leaves: H.leaves.map((l) => ({ ...l, mesh: flat(l.mesh, T) })) }, G: { x0, z0, w, d, n, kind, shut, high, seen, tall, foot, outs, cleared } }, T];
}
export function unpack(d) { const as = (K, o) => Object.assign(Object.create(K.prototype), o), Q = as(Floor, d.Q); return { Q, H: d.H && as(Shell, d.H), G: as(Ground, { ...d.G, Q }), low: d.low, n: d.n }; }
/* The drawing of a large house takes a tenth of a second, and he would stand still for as long. So another thread does it (this same file, see its end), as maker.js has the models of the town made. It is hired when he goes for a walk and sent home when it has had nothing to do for a while */
export class Far {
  static one = null; static hire() { if (typeof Worker === "undefined" || typeof document === "undefined") return null; if (!Far.one || !Far.one.ok) { try { Far.one = new Far(new Worker(new URL("./indoors.js", import.meta.url), { type: "module" })); } catch (_) { return null; } } return Far.one; }
  constructor(w) { this.w = w; this.ok = true; this.n = 0; this.asked = new Map(); this.answers = 0; w.onmessage = (e) => { const { n, d, bad } = e.data, t = this.asked.get(n); this.answers++; this.asked.delete(n); if (t) t.got = bad ? null : d ? unpack(d) : null; if (t && bad) this.stop(); this.rest(); }; w.onerror = () => this.stop(); w.postMessage({ n: 0 }); this.rest(); }
  ask(q) { const n = ++this.n, t0 = Date.now(), t = { n, got: undefined, late: () => Date.now() - t0 > 6000 }; this.asked.set(n, t); this.w.postMessage({ n, key: q.key, type: q.type, seed: q.seed, foot: q.foot, floor: q.floor || 0 }); this.rest(); return t; }
  forget(t) { if (this.asked.delete(t.n) && this.ok) this.w.postMessage({ drop: t.n }); }
  rest() { clearTimeout(this.nap); this.nap = setTimeout(() => { if (!this.asked.size) { this.slept = true; this.stop(); } }, 120000); }
  /* whoever still waits makes it himself */ stop() { this.ok = false; clearTimeout(this.nap); for (const t of this.asked.values()) t.late = () => true; this.asked.clear(); try { this.w.terminate(); } catch (_) { /* it is gone already */ } if (Far.one === this) Far.one = null; }
}

export class Visit {
  constructor(o) { Object.assign(this, o); this.W = new Within(o.S, o.Batch, o.toGeometry); this.kept = new Map(); this.b = null; this.job = null; this.none = new Set(); this.doors = []; this.asks = new Map(); this.crew = o.crew === undefined ? Far.hire() : o.crew; }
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
    else if (this.job) { let r; try { r = this.job.next(); } catch (_) { r = { done: true, value: null }; } if (r.done) { this.job = null; if (r.value) { this.kept.set(id, r.value); if (this.kept.size > 5) this.kept.delete(this.kept.keys().next().value); this.show(r.value); } else { if (r.value === undefined) this.later = { id, t: .3 }; else this.none.add(id); this.leave(); } } }
    if (!W.on) return; const e = this.e, [x, z] = W.local(X, Z), [ex, ez] = W.local(...eye); this.climb(x, z); this.inside = this.f > 0 || e.G.indoors(x, z); /* his eye is where he is, also when it touches a wall */ W.turn(this.f > 0 || e.G.indoors(ex, ez) || this.inside && hyp(ex - x, ez - z) < .16); this.build();
    e.Q.doors.forEach((d, i) => { const q = this.doors[i], n = this.f ? 9 : hyp(d.x + d.nx * d.deep - x, d.z + d.nz * d.deep - z) * W.on.k; if (n < OPENS) q.to = 1; else if (n > SHUTS) q.to = 0; if (q.a !== q.to) { const was = q.a; q.a = q.to ? Math.min(1, q.a + dt / SWING) : Math.max(0, q.a - dt / SWING); W.swing(i, ease(q.a)); if (this.heard && (was === 0 || q.a === 0)) this.heard(q.to ? "open" : "shut", d); } });
    W.light(eye[0], eye[1], night);
  }
  /* near the top of the stairs he belongs to the floor above: of the steps under its boards that floor knows nothing */
  climb(x, z) { const s = this.G.flight(x, z); if (!s) return; const { fl } = this.e, { up, down } = this.Q; if (s.F === up && s.t > .82 && fl[this.f + 1]) this.f++; else if (s.F === down && s.t < .74 && this.f) this.f--; else return; this.W.stands(this.f); }
  /* the next floor is made while he is in the house, and so is there before he has found the stairs */
  build() { const e = this.e, n = this.f + 1; if (this.more) { let r; try { r = this.more.next(); } catch (_) { r = { done: true, value: null }; } if (!r.done) return; const at = this.moreAt; this.more = null; if (r.value) { e.fl[at] = { Q: r.value.Q, G: r.value.G }; e.low = r.value.low; this.W.raise(at, r.value.Q, r.value.low); } else (e.none ||= new Set()).add(at); return; } if (this.inside && this.Q.up && !e.fl[n] && !(e.none && e.none.has(n))) { this.moreAt = n; this.more = this.higher(e, n); } }
  show(e) { this.e = e; this.f = 0; this.more = null; e.fl ||= [{ Q: e.Q, G: e.G }]; this.W.enter(e.Q, e.H, e.at); /* he has been here before: its upper floors are there already */ e.fl.forEach((q, i) => { if (i) this.W.raise(i, q.Q, i === e.fl.length - 1 ? e.low : null); }); this.doors = e.Q.doors.map(() => ({ a: 0, to: 0 })); }
  leave() { this.W.leave(); this.e = null; this.b = null; this.id = null; this.inside = false; this.job = null; this.more = null; this.f = 0; }
  /* one step from X, Z the way dx, dz points: the way he can go, which is aside where something stands before him; null when there is none */
  step(X, Z, dx, dz) {
    if (!this.W.on) return undefined; const G = this.G, W = this.W, q0 = G.at(...W.local(X, Z)), up = this.Q.up, dark = up && !this.e.fl[this.f + 1], may = (a, b) => { const [u, v] = W.local(a, b), q = G.at(u, v); if (q < 0) return this.f ? false : null; if (!G.seen[q] || q0 >= 0 && !G.level(q0, q, .10)) return false; if (dark && G.kind[q] === STEP) { const s = G.flight(u, v); if (s && s.t > .5) return false; } return true; };
    /* on stairs, and before them, he is led to the middle: they are hardly wider than he is */ for (const F of [up, this.Q.down]) if (F) { const [x, z] = W.local(X, Z), [u, v] = lies(F, x, z); if (Math.abs(u) > F.L / 2 + .16 || Math.abs(v) > WIDE * .6 || F === this.Q.down && u < F.hole || /* beside them he goes his own way */ Math.abs(u) < F.L / 2 && Math.abs(v) > WIDE / 2) continue; const [ax, az] = place({ ...F, x: 0, z: 0 }, 1, 0), [ex, ez] = W.world(x + ax, z + az), c = (ex - X) / W.on.k, s = (ez - Z) / W.on.k, l = hyp(dx, dz) || 1, on = (dx * c + dz * s) / l; if (Math.abs(on) < .5 || Math.abs(u) > F.L / 2 && on * u > 0) continue; const [bx, bz] = place({ ...F, x: 0, z: 0 }, 0, 1), [gx, gz] = W.world(x + bx, z + bz), px = (gx - X) / W.on.k, pz = (gz - Z) / W.on.k, to = clamp(-v * 14, -.9, .9); dx = (c * on + px * to * Math.abs(on)) * l; dz = (s * on + pz * to * Math.abs(on)) * l; break; }
    const n = hyp(dx, dz) || 1, r = CELL * 1.3 * W.on.k, here = may(X, Z), ahead = may(X + dx / n * r, Z + dz / n * r); if (here === null && ahead === null) return undefined;
    /* he is where nobody can stand, because the house was made round him: any way out will do */ if (here === false) { const m = G.near(...W.local(X, Z)); if (!m) return undefined; const [a, b] = W.world(...m), l = hyp(a - X, b - Z) || 1; return [(a - X) / l, (b - Z) / l]; }
    if (ahead === null) return undefined; for (const a of [0, .35, -.35, .75, -.75, 1.15, -1.15]) { const c = Math.cos(a), s = Math.sin(a), u = (dx * c - dz * s) / n, v = (dx * s + dz * c) / n; if (may(X + u * r, Z + v * r) !== false && may(X + u * r * .5, Z + v * r * .5) !== false) return [u * c, v * c]; } return null;
  }
  /* may he stand at X, Z */
  may(X, Z) { if (!this.W.on) return undefined; const r = this.G.may(...this.W.local(X, Z)); return r === null ? (this.f ? false : undefined) : r; }
  /* how high the camera may be at X, Z: under the ceiling */
  roof(X, Z) { const o = this.W.on; if (!o) return undefined; const [x, z] = this.W.local(X, Z); if (!this.G.indoors(x, z) || this.G.flight(x, z)) return undefined; return o.y + (o.Q.y + Math.min((o.Q.rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) || o.Q).H - .045, .275)) * o.k; }
  /* how far behind him the camera may be. In a doorway, under the eaves, it looks out of his own eyes, and in a small room too: he would stand before all there is to see. In a hall it follows him again, closer than in the street */
  behind(X, Z) {
    const o = this.W.on; if (!o) return undefined; const [x, z] = this.W.local(X, Z); let n = 1e9; /* on the stairs, and at both ends of them, out of his own eyes too */ for (const F of [o.Q.up, o.Q.down]) if (F) { const [u, v] = lies(F, x, z), far = Math.max(Math.abs(u) - F.L / 2, Math.abs(v) - WIDE / 2); if (far < .22) n = Math.min(n, .06 + Math.max(0, far - .06) * 2.7); } for (const d of o.Q.doors) { const u = (x - d.x) * d.nx + (z - d.z) * d.nz, v = Math.abs((x - d.x) * d.nz - (z - d.z) * d.nx); if (v < d.w / 2 + .03 && u > -.30) n = Math.min(n, u < .16 + d.deep ? .06 : .06 + (u - .16 - d.deep) * 2.7); }
    if (this.inside) { const r = o.Q.rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); n = Math.min(n, r && (r.x1 - r.x0) * (r.z1 - r.z0) > 1.6 ? .50 : .06); } return n > 5 ? undefined : n;
  }
  /* the street before the nearest door, for when he goes back up to the map from inside a house; undefined when he is out already */
  out(X, Z) { const o = this.W.on; if (!o || !this.inside) return undefined; const [x, z] = this.W.local(X, Z); const G = this.e.fl[0].G; let best = null, bd = 1e9; G.outs.forEach(({ d, q }) => { const n = hyp(d.x - x, d.z - z); if (n < bd && G.seen[q]) { bd = n; best = this.W.world(...G.mid(q)); } }); return best || undefined; }
  /* how high he stands, over the sea like every height in the game; undefined where the land says it */
  height(X, Z) { const o = this.W.on; if (!o) return undefined; const [x, z] = this.W.local(X, Z), G = this.G, q = G.at(x, z); if (q < 0 || !this.f && (!G.seen[q] || G.high[q] <= 0)) return this.f ? o.y + this.Q.y * o.k : undefined; return o.y + (G.flight(x, z) ? G.stand(x, z) : this.f ? this.Q.y : G.high[q]) * o.k; }
  /* is there room for the camera at X, Z: a hand's breadth of it on every side */
  clear(X, Z) { if (!this.W.on) return undefined; const G = this.G, [x, z] = this.W.local(X, Z), q0 = G.at(x, z); if (q0 < 0) return this.f ? false : undefined; for (const [a, b] of [[0, 0], [.035, 0], [-.035, 0], [0, .035], [0, -.035]]) { const q = G.at(x + a, z + b); if (q >= 0 && (G.kind[q] === WALL || G.kind[q] !== YARD && G.tall[q])) return false; } return true; }
}

/* this file as the other thread's own (Far): asked for a house, it makes one and hands it over */
if (typeof document === "undefined" && typeof self !== "undefined" && typeof self.postMessage === "function") {
  const draw = import("./draw.js"), line = [], left = new Map(); let busy = false; const breath = () => new Promise((go) => setTimeout(go, 0));
  const work = async () => { if (busy) return; busy = true; const { model } = await draw; for (await breath(); line.length; await breath()) { const q = line.shift(), { n } = q; try { const name = q.key + "|" + q.seed, all = (g) => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }; let r = { value: null }; if (!q.floor || !left.has(name)) { r.value = all(making(q, model)); if (r.value) { left.delete(name); left.set(name, r.value.raw); if (left.size > 2) left.delete(left.keys().next().value); } } if (q.floor) r.value = left.has(name) ? all(raising(left.get(name), q.floor, q.foot)) : null; if (r.value) { const [d, T] = pack(r.value); self.postMessage({ n, d }, T); } else self.postMessage({ n, d: null }); } catch (err) { self.postMessage({ n, bad: String(err && err.message || err) }); } } busy = false; };
  self.onmessage = ({ data: q }) => { if (q.drop) { const i = line.findIndex((e) => e.n === q.drop); if (i >= 0) line.splice(i, 1); } else if (q.n) { line.push(q); work(); } };
}

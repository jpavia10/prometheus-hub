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
const DARK = "#553c28", OLD = "#6a4c33";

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
  const B = new Mesh(0), doors = [], windows = []; B.rooms = [];
  const door = B.door, poly = B.poly;
  B.door = function (w, h, o) {
    const a = this.pt([0, 0, 0]), n = this.dir([0, 0, 1]), k = this.T.k;
    doors.push({ x: a[0], y: a[1], z: a[2], nx: n[0], nz: n[2], w: w * k, h: h * k }); return door.call(this, w, h, o);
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
    return poly.call(this, pts, o);
  };
  try { model(B, key); } catch (_) { /* what it has said so far still holds */ }
  return { doors, windows };
}

/* A mesh that keeps the furniture and only writes down the slabs and the low walls. inside.js draws both straight on the floor and
   everything else set down somewhere (Mesh.at), and nothing else there is as high as HEAD or as thin as a slab */
class Listener extends Mesh {
  constructor(y) { super(0); this.y = y; this.deep = 0; this.rooms = undefined; this.plan = []; this.pieces = []; }
  /* every piece of furniture is remembered by itself, so that one that would block a doorway can be left out */
  at(...a) {
    const from = this.idx.length; this.deep++; try { return super.at(...a); } finally { if (!--this.deep && this.idx.length > from) this.pieces.push([from, this.idx.length]); }
  }
  box(x, y, z, w, h, d, o) {
    if (this.deep) return super.box(x, y, z, w, h, d, o);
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
  lathe(x, z, prof, n, o) {
    const r = this.plan[this.plan.length - 1]; if (this.deep || !r || !r.round) return super.lathe(x, z, prof, n, o);
    r.wall = { m: o.m, c: o.c }; r.gap = o.a0 || 0; return this;
  }
}

/* one floor, listened to: { rooms, mesh: the furniture, y, uses } */
export function hear(I, f) {
  const y = I.base + f * I.storey + .012, B = new Listener(y), uses = I.draw(B, f), rooms = [];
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
  constructor(B, y, cell = .03) {
    this.cell = cell; this.on = new Set(); const p = B.p, I = B.idx, lo = y + .045, hi = y + .23;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < lo || Math.min(p[a + 1], p[b + 1], p[c + 1]) > hi) continue;
      const n = Math.max(1, Math.ceil(Math.max(hyp(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), hyp(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]), hyp(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2])) / (cell * .8)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, h = p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v; if (h > lo && h < hi) this.on.add(this.key(p[a] + (p[b] - p[a]) * u + (p[c] - p[a]) * v, p[a + 2] + (p[b + 2] - p[a + 2]) * u + (p[c + 2] - p[a + 2]) * v)); }
    }
  }
  key(x, z) { return Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell); }
  at(x, z) { return this.on.has(this.key(x, z)); }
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
      const drawn = S.doors.filter((e) => sideOf(e.nx, e.nz) === s).map((e) => [...along(r, s, e.x, e.z), e.w]).filter((q) => Math.abs(q[1]) < .12 && Math.abs(q[0]) < half + .03);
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
  const Q = holes.map((h) => [clamp(h[0], -L / 2, L / 2), clamp(h[1], -L / 2, L / 2), Math.max(0, h[2]), Math.min(H, h[3])]).filter((h) => h[1] - h[0] > .01 && h[3] - h[2] > .01).sort((a, b) => a[0] - b[0]), out = []; let u = -L / 2;
  for (const [a, b, c, d] of Q) { const A = Math.max(a, u); if (A - u > .004) out.push([u, A, 0, H]); if (b <= A + .004) continue; if (c > .004) out.push([A, b, 0, c]); if (H - d > .004) out.push([A, b, d, H]); u = b; }
  if (L / 2 - u > .004) out.push([u, L / 2, 0, H]); return out;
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
export function clearWays(B, rooms, y) {
  let n = 0; const p = B.p;
  for (const r of rooms) for (const d of r.doors) {
    const hit = new Set(); for (let k = 0; k < B.pieces.length; k++) {
      const [i0, i1] = B.pieces[k]; if (i1 <= i0) continue; let in_ = false;
      for (let i = i0; i < i1 && !in_; i++) { const v = B.idx[i] * 3, h = p[v + 1] - y; if (h < .045 || h > .23) continue; const [u, off] = along(r, d.s, p[v], p[v + 2]); in_ = off < -r.t[d.s] + .004 && off > -.17 && Math.abs(u - d.u) < Math.min(d.w / 2 - .02, .07); }
      if (in_) hit.add(k);
    }
    for (const k of [...hit].sort((a, b) => b - a)) { const [i0, i1] = B.pieces[k], c = i1 - i0; B.idx.splice(i0, c); for (const q of B.pieces) if (q[0] >= i1) { q[0] -= c; q[1] -= c; } B.pieces[k] = [i0, i0]; n++; }
  }
  return n;
}

/* ---------- a floor to stand in ---------- */
/* What is behind the door of a building: one floor of it at eye level. mesh: everything there is to see; rooms: where he may be;
   doors, ways, windows: the holes in its walls, each with the way it looks (nx, nz: outward); H: how high the ceiling is */
export class Floor {
  /* I: what inside.js says of the building; S: what survey() found; f: which floor */
  constructor(I, S, f = 0) {
    const q = hear(I, f); this.f = f; this.y = q.y; /* a low hut has nothing over it but its roof: there he may stand up straight */ this.H = Math.max(I.storey - .016, f + 1 < I.floors ? 0 : .30); this.S = S; this.uses = q.uses; this.mesh = q.mesh; this.doors = []; this.ways = []; this.windows = [];
    /* the rooms over it: where there is none there is the roof */ const over = f + 1 < I.floors ? hear(I, f + 1).rooms : [], under = (r) => { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return over.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); };
    this.rooms = join(q.rooms, S, new Cover(q.mesh, q.y), !f); this.left = clearWays(q.mesh, this.rooms, q.y); this.cover = new Cover(q.mesh, q.y); this.mesh.deep = 1; /* from here on it draws like any other */
    const done = []; this.rooms.forEach((r) => { r.flat = under(r) || !!I.say; r.at = done.length; this.depth(r); if (r.round) this.tower(r); else this.room(r); this.ceiling(r, done.filter((o) => !o.round)); done.push(r); });
  }
  /* The walls of the model aren't always where the rooms end (a cottage's stand a hand further in). A wall fills what lies between the
     two, or its windows would hang behind it: from: how far in from the room's edge it begins; to: where the room begins */
  depth(r) {
    r.from = []; r.to = []; for (let s = 0; s < 4; s++) { let d = 0; for (const w of this.S.windows) { if (sideOf(w.nx, w.nz) !== s) continue; const [u, off] = along(r, s, w.x, w.z), v = w.y - this.y; if (off < -.004 && off > -.075 && Math.abs(u) < lenOf(r, s) / 2 && v > -.05 && v < this.H) d = Math.max(d, -off); } r.from[s] = r.part[s] ? 0 : d + BACK; r.to[s] = r.part[s] ? .012 : Math.max(THICK, r.from[s] + .008); }
  }
  /* the holes in wall s of room r: [from, to, sill, top, kind] */
  holes(r, s) {
    const half = lenOf(r, s) / 2, H = this.H, out = [];
    /* one hall with a neighbor: no wall at all where the neighbor's floor goes on */
    if (!r.part[s]) for (const o of this.rooms) { if (o === r || o.round) continue; const c = clear(o), [x0, z0] = spot(r, s, -half, THICK / 2), [x1, z1] = spot(r, s, half, THICK / 2), side = s & 1; if (side ? x0 < c.x0 || x0 > c.x1 : z0 < c.z0 || z0 > c.z1) continue; const P = side ? [[x0, c.z0], [x0, c.z1]] : [[c.x0, z0], [c.x1, z0]], [a, b] = P.map((q) => along(r, s, ...q)[0]).sort((a, b) => a - b), A = Math.max(a, -half), E = Math.min(b, half); if (E - A > .02) out.push([A, E, 0, H, "open"]); }
    const free = (a, b) => !out.some((q) => a < q[1] + .012 && b > q[0] - .012);
    for (const d of r.doors) if (d.s === s) { let top = d.way ? LINTEL : .285; if (!d.way) for (const e of this.S.doors) { const [u, off] = along(r, s, e.x, e.z); if (sideOf(e.nx, e.nz) === s && Math.abs(u - d.u) < .08 && Math.abs(off) < .16) top = e.y + e.h - this.y - .004; } if (free(d.u - d.w / 2, d.u + d.w / 2)) out.push([d.u - d.w / 2, d.u + d.w / 2, 0, clamp(top, .24, H - .02), d.way ? "way" : "door"]); }
    if (!r.part[s]) for (const w of this.S.windows) {
      if (sideOf(w.nx, w.nz) !== s || Math.max(Math.abs(w.nx), Math.abs(w.nz)) < .95) continue; const [u, off] = along(r, s, w.x, w.z), v = w.y - this.y, h = [u - w.w / 2, u + w.w / 2, Math.max(v, SILL), Math.min(v + w.h, H - .03), "window"];
      if (Math.abs(off) > .10 || h[0] < -half + THICK || h[1] > half - THICK || h[3] - h[2] < .035 || !free(h[0], h[1])) continue;
      const [x, z] = spot(r, s, u, -.12); if (this.rooms.some((o) => o !== r && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1)) continue; out.push(h);
    }
    return out;
  }
  /* a board on wall s of r: u along it, v over the floor, o in from the room's edge */
  put(r, s, u, v, o, w, h, d, q) { const [x, z, a] = spot(r, s, u, o); this.mesh.at(x, this.y + v, z, a, (B) => B.box(0, 0, 0, w, h, d, { bottom: 1, ...q })); }
  note(L, r, s, h) { const o = (r.from[s] + r.to[s]) / 2, [x, z] = spot(r, s, (h[0] + h[1]) / 2, o); L.push({ x, z, y: this.y + h[2], w: h[1] - h[0], h: h[3] - h[2], nx: OUT[s][0], nz: OUT[s][1], room: r.at }); }
  room(r) {
    const { H } = this, stone = r.wall.m !== M.PLASTER, beam = { m: M.PLANK, c: stone ? OLD : DARK, ao: 1 }, trim = stone ? { m: M.ASHLAR, c: tone(r.wall.c, .90), ao: 1 } : beam;
    for (let s = 0; s < 4; s++) {
      const L = lenOf(r, s), holes = this.holes(r, s), a = r.from[s], T = r.to[s], put = (...q) => this.put(r, s, ...q);
      for (const [u0, u1, v0, v1] of strips(L, H, holes)) put((u0 + u1) / 2, v0, (a + T) / 2, u1 - u0, v1 - v0, T - a, r.part[s] ? { m: M.PLANK, c: "#8d6a45" } : r.wall);
      for (const h of holes) this.frame(r, s, h, trim); if (r.part[s]) continue;
      /* what one sees of the house's frame from indoors: a board along the foot of the wall, a plate along the top, posts between */
      const solid = (list, pad) => strips(L, .02, list.map((h) => [h[0] - pad, h[1] + pad, 0, .02])); for (const [u0, u1] of solid(holes.filter((h) => h[2] < .02), .016)) put((u0 + u1) / 2, 0, T + .003, u1 - u0, .018, .008, trim); for (const [u0, u1] of solid(holes.filter((h) => h[4] === "open"), 0)) put((u0 + u1) / 2, H - .030, T + .006, u1 - u0, .030, .014, beam);
      if (!stone) { const n = Math.max(1, Math.round(L / .42)); for (let i = 0; i <= n; i++) { const u = -L / 2 + T + .012 + i / n * (L - T * 2 - .024); if (!holes.some((h) => u > h[0] - .030 && u < h[1] + .030)) put(u, 0, T + .004, .022, H, .011, beam); } }
    }
  }
  /* the frame round a hole; a window has a sill and small panes in lead, or bars of wood in a poor house */
  frame(r, s, h, trim) {
    const [a, b, c, d, kind] = h, m = (a + b) / 2, w = b - a, F = r.from[s], T = r.to[s], put = (...q) => this.put(r, s, ...q); if (kind === "open") return;
    for (const e of [-1, 1]) put(m + e * (w / 2 + .007), c, T + .004, .016, d - c, .014, trim); put(m, d, T + .005, w + .046, .018, .016, trim); this.note(kind === "window" ? this.windows : kind === "door" ? this.doors : this.ways, r, s, h);
    if (kind !== "window") { put(m, -.003, (F + T) / 2, w, .005, T - F + .014, { m: r.floor === M.FLAG ? M.ASHLAR : M.PLANK, c: r.floor === M.FLAG ? "#a59a86" : OLD, ao: 1 }); return; }
    put(m, c - .012, T - .004, w + .04, .012, .044, trim); const poor = r.floor !== M.FLAG && !this.f, k = poor ? .009 : .0032, q = { m: poor ? M.PLANK : M.METAL, c: poor ? OLD : "#2c2a28", ao: 1 }, n = Math.max(2, Math.round(w / (poor ? .05 : .026))), v = Math.max(2, Math.round((d - c) / (poor ? .07 : .034))), o = (F + T) / 2;
    for (let i = 1; i < n; i++) put(a + w * i / n, c, o, k, d - c, k, q); for (let i = 1; i < v; i++) put(m, c + (d - c) * i / v, o, w, k, k, q);
  }
  /* a round room: its wall goes all the way round but for the door */
  tower(r) {
    const { H, y } = this, q = r.round, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, t = THICK, d = r.doors.find((e) => !e.way), g = d ? Math.asin(clamp(d.w / 2 / q, 0, .9)) : 0, ring = (v0, v1, o) => this.mesh.lathe(cx, cz, [[q - BACK, y + v0], [q - BACK, y + v1], [q - t, y + v1], [q - t, y + v0]], 24, { ...r.wall, ...o });
    const top = Math.min(.27, H - .02); ring(0, g ? top : H, g ? { arc: PI * 2 - g * 2, a0: g } : {}); if (g) { ring(top, H, {}); this.note(this.doors, r, 0, [-d.w / 2, d.w / 2, 0, top]); } if (r.flat) return;
    /* under its own roof: boards up to a point, and the rafters that carry them */ const B = this.mesh, up = q * .62; B.lathe(cx, cz, [[.001, y + H + up], [q - .01, y + H]], 24, { m: M.PLANK, c: "#8a6c4c", ao: .8 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, s = Math.sin(a), c = Math.cos(a); B.bar([cx + s * (q - .02), y + H - .004, cz + c * (q - .02)], [cx + s * .03, y + H + up - .03, cz + c * .03], .020, { m: M.PLANK, c: DARK, ao: 1 }); }
  }
  /* boards on joists, and a girder where the room is wide; under the roof there are its rafters instead. Where two rooms are one hall only the first has the ceiling */
  ceiling(r, before) {
    const B = this.mesh, { y, H } = this, x0 = r.x0 + r.to[3] - .004, x1 = r.x1 - r.to[1] + .004, z0 = r.z0 + r.to[2] - .004, z1 = r.z1 - r.to[0] + .004, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, stone = r.wall.m !== M.PLASTER, wide = w > d, long = wide ? w : d, short = wide ? d : w, c = stone ? OLD : DARK, beam = { m: M.PLANK, c, ao: 1, bottom: 1 }, at = (u, v) => (wide ? [cx + u, cz + v] : [cx + v, cz + u]);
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
    for (const e of [-1, 1]) { const a = P(e * long / 2, -short / 2, 0), b = P(e * long / 2, short / 2, 0), t = P(e * long / 2, 0, rise), n = wide ? (b[1] - a[1]) * (t[2] - a[2]) - (b[2] - a[2]) * (t[1] - a[1]) : (b[0] - a[0]) * (t[1] - a[1]) - (b[1] - a[1]) * (t[0] - a[0]), L = n * -e > 0; B.poly(L ? [a, b, t] : [b, a, t], { built: 1, ...r.wall, ao: .9, uv: L ? [[0, 0], [short, 0], [short / 2, rise]] : [[short, 0], [0, 0], [short / 2, rise]] }); }
    const n = Math.max(2, Math.round(long / .40)), q = { m: M.PLANK, c, ao: 1 };
    for (let i = 0; i <= n; i++) { const u = clamp(i / n * long - long / 2, -long / 2 + .014, long / 2 - .014); for (const s of [-1, 1]) { B.bar(P(u, s * short / 2, .004), P(u, 0, rise - .012), .026, q); B.bar(P(u, s * short * .30, .004), P(u, s * .012, rise * .44), .018, q); } B.bar(P(u, -short / 2, .004), P(u, short / 2, .004), .034, { ...q, c: tone(c, .94) }); B.bar(P(u, 0, .004), P(u, 0, rise - .02), .024, q); }
    for (const v of [-.25, .25]) B.bar(P(-long / 2, v * short, rise * .5 - .010), P(long / 2, v * short, rise * .5 - .010), .022, q); B.bar(P(-long / 2, 0, rise - .012), P(long / 2, 0, rise - .012), .026, q);
  }
}

/* The ground floor, or floor f, of the building drawn as key; null when there are no rooms in it (a dock, a stall, open ground) */
export function indoors(key, type, model, seed = 1, f = 0) {
  const I = insideOf(key, type, model, seed); if (!I || f >= I.floors) return null; const q = new Floor(I, survey(key, model), f); return q.rooms.length ? q : null;
}

/* ---------- where he can put his feet ---------- */
/* a square of the net; what is lower than this he steps over; what is higher than this is over his head; how near he comes to a thing */
export const CELL = .03, SHIN = .055, CHIN = .23;
const WALL = 1, FLOOR = 2, YARD = 3;
/* A net over a building and its yard. On every square it is written whether he may stand there and how high. Nobody has written down
   where the tables are: what is drawn is laid on the net, so he walks round a table that somebody moves tomorrow.
   He can't get stuck. Only squares count that hang together with the edge of the ground, and each of them leads back the way he came.
   Where a door, a room or the street could not be reached for something in the way, the shortest way there is cleared: he brushes past it */
export class Ground {
  /* Q: a ground floor; key, model: the building, for what stands in its yard; foot: how wide and deep its ground is, in its own measure */
  constructor(Q, key, model, foot = [1, 1]) {
    const R = Q.rooms; this.Q = Q; this.x0 = Math.min(-foot[0] / 2, ...R.map((r) => r.x0)) - CELL; this.z0 = Math.min(-foot[1] / 2, ...R.map((r) => r.z0)) - CELL; this.w = Math.ceil((Math.max(foot[0] / 2, ...R.map((r) => r.x1)) + CELL - this.x0) / CELL); this.d = Math.ceil((Math.max(foot[1] / 2, ...R.map((r) => r.z1)) + CELL - this.z0) / CELL);
    const n = this.n = this.w * this.d; this.kind = new Uint8Array(n).fill(YARD); this.shut = new Uint8Array(n); this.high = new Float32Array(n); this.foot = foot; this.cleared = 0;
    this.house(); this.yard(key, model); this.lanes(); this.reach();
  }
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
    for (let q = 0; q < this.n; q++) if (kind[q] === FLOOR) { const [x, z] = this.mid(q); if (Q.cover.at(x, z)) shut[q] = 1; }
  }
  /* what stands in the yard between his shins and his chin. The house itself is there too, and a yard is no place to walk under its eaves' posts */
  yard(key, model) {
    const B = new Mesh(1), top = this.top = new Float32Array(this.n), most = this.Q.y + .02; try { model(B, key); } catch (_) { return; } const p = B.p, I = B.idx, { shut, kind } = this;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, lo = Math.min(p[a + 1], p[b + 1], p[c + 1]), hi = Math.max(p[a + 1], p[b + 1], p[c + 1]); if (hi < SHIN || lo > Math.max(CHIN, most)) continue;
      /* what lies flat and no higher than the floor within may be a step or a terrace before the door */ const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], ny = uz * vx - ux * vz, flat = ny > .8 * hyp(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      const m = Math.max(hyp(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), hyp(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]), hyp(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2])), n = Math.min(240, Math.max(1, Math.ceil(m / (CELL * .8))));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, h = p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v; if (h < SHIN || h > CHIN && !flat) continue; const q = this.at(p[a] + ux * u + vx * v, p[a + 2] + uz * u + vz * v); if (q < 0 || kind[q] !== YARD) continue; if (h <= CHIN) shut[q] = 1; if (flat && h <= most && h > top[q]) top[q] = h; }
    }
  }
  /* from every outer door down to the ground: as wide as the door, level over the sill, then sloping as the steps there do, until a whole man stands free */
  lanes() {
    const { Q, kind, shut, high } = this, y = Q.y; this.outs = [];
    Q.doors.forEach((d, i) => {
      const w = d.w / 2 - .004, cell = (o, u) => this.at(d.x + d.nx * o - d.nz * u, d.z + d.nz * o + d.nx * u), every = (o0, o1, fn) => { for (let o = o0; o <= o1; o += CELL * .45) for (let u = -w; u <= w; u += CELL * .45) { const q = cell(o, u); if (q >= 0) fn(q, o); } };
      /* he goes down as the steps there do, never faster than a man can, and never up again: how high he is at each half square */
      const D = CELL * .5, H = [], far = 1.5; let end = 0; for (let i = 0, h = y; i * D <= far; i++) { const o = .06 + i * D; let t = 0; for (const u of [-w * .5, 0, w * .5]) { const q = cell(o, u); if (q >= 0) t = Math.max(t, this.top[q]); } h = Math.min(h, Math.max(t > SHIN ? t : 0, h - D * 1.1)); H.push(h); if (h > .004) continue; let ok = true; every(o - D, o + CELL * 2.5, (q) => { if (shut[q] || kind[q] !== YARD) ok = false; }); if (ok || cell(o, 0) < 0) { end = o; break; } } if (!end) end = .06 + (H.length - 1) * D;
      every(-.12, end + CELL * 2, (q, o) => { if (kind[q] === FLOOR && o < 0 && !shut[q]) return; if (kind[q] === FLOOR && o < -.05) { shut[q] = 0; return; } if (kind[q] === FLOOR && o > .06) return; kind[q] = o < .06 ? FLOOR : YARD; shut[q] = 0; high[q] = o < .06 ? y : H[Math.min(H.length - 1, Math.max(0, Math.round((o - .06) / D)))]; });
      /* where he stands when he is out: as far down the lane as there is room for him */ let q = cell(0, 0); for (let o = .06; o <= end + CELL * 1.5; o += CELL * .5) { const e = cell(o, 0); if (e >= 0 && this.fits(e)) q = e; } this.outs[i] = { d, end, q };
    });
  }
  /* he is as wide as three squares */
  round_(q) { const i = q % this.w, o = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = q + b * this.w + a; if (i + a >= 0 && i + a < this.w && j >= 0 && j < this.n) o.push(j); } return o; }
  fits(q) { const i = q % this.w, { shut, kind, w, n } = this; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = q + b * w + a; if (i + a < 0 || i + a >= w || j < 0 || j >= n) continue; if (shut[j] || kind[j] === WALL) return false; } return true; }
  next(q) { const i = q % this.w; return [i ? q - 1 : -1, i < this.w - 1 ? q + 1 : -1, q >= this.w ? q - this.w : -1, q < this.n - this.w ? q + this.w : -1]; }
  /* over the edge of the ground the map decides (stroll.js) */
  edge(q) { const [x, z] = this.mid(q); return this.kind[q] === YARD && (Math.abs(x) > this.foot[0] / 2 - CELL * 1.6 || Math.abs(z) > this.foot[1] / 2 - CELL * 1.6); }
  flood(from) { const seen = new Uint8Array(this.n), Q = []; for (const q of from) if (q >= 0 && !seen[q] && this.fits(q)) { seen[q] = 1; Q.push(q); } while (Q.length) { const q = Q.pop(); for (const e of this.next(q)) if (e >= 0 && !seen[e] && this.fits(e)) { seen[e] = 1; Q.push(e); } } return seen; }
  /* the cheapest way from what is reached to a square that will do: a clear square costs one, one with something on it sixteen, a wall can't be passed. What stands on it no longer counts */
  clear(from, will) {
    const cost = new Float32Array(this.n).fill(1e9), back = new Int32Array(this.n).fill(-1), B = [[]]; for (let q = 0; q < this.n; q++) if (from[q]) { cost[q] = 0; B[0].push(q); }
    const price = (q) => { let n = 0; for (const j of this.round_(q)) { if (this.kind[j] === WALL) return -1; if (this.shut[j]) n++; } return n ? 4 + n * 2 : 1; };
    for (let c = 0; c < B.length; c++) for (const q of B[c] || []) { if (cost[q] < c) continue; if (c && will(q)) { let e = q, n = 0; while (e >= 0 && !from[e]) { for (const j of this.round_(e)) if (this.shut[j]) { this.shut[j] = 0; n++; } e = back[e]; } this.cleared += n; return true; } for (const e of this.next(q)) { if (e < 0) continue; const p = price(e); if (p < 0) continue; const k = c + p; if (k < cost[e]) { cost[e] = k; back[e] = q; (B[k] ||= []).push(e); } } }
    return false;
  }
  reach() {
    const { Q } = this; let seen = this.flood(this.outs.map((o) => o.q)); const some = (fn) => { for (let q = 0; q < this.n; q++) if (seen[q] && fn(q)) return true; return false; };
    /* a door whose lane is no wider than he is */ for (const o of this.outs) { const q = this.at(o.d.x - o.d.nx * .12, o.d.z - o.d.nz * .12); if (q >= 0 && !seen[q]) { const from = new Uint8Array(this.n); from[o.q] = 1; this.clear(from, (e) => e === q); } } seen = this.flood(this.outs.map((o) => o.q));
    if (!some((q) => this.edge(q))) { this.clear(seen, (q) => this.edge(q)); seen = this.flood(this.outs.map((o) => o.q)); }
    for (const r of Q.rooms) { const inr = (q) => { const [x, z] = this.mid(q); return this.kind[q] === FLOOR && x > r.x0 + THICK && x < r.x1 - THICK && z > r.z0 + THICK && z < r.z1 - THICK; }; let free = 0, got = 0, best = -1; for (let q = 0; q < this.n; q++) if (inr(q) && this.fits(q)) { free++; if (seen[q]) got++; else if (best < 0) best = q; } if (free && got < free * .5) { this.clear(seen, (q) => inr(q) && !seen[q] && this.fits(q) && this.many(q, seen) > free * .3); seen = this.flood(this.outs.map((o) => o.q)); } }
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
  indoors(x, z) { const q = this.at(x, z); return q >= 0 && this.kind[q] === FLOOR; }
}

/* ---------- the light in it ---------- */
/* Under a roof there is no sky. What light there is comes in at the windows and an open door, and from the fire and the candles; the
   sun comes in only where a line to it goes through a window, so it lies on the floor in the shape of the panes. The stone, the wood
   and the cloth are painted by the game's own shader (glsl.js, OBJ_FRAG): this takes that text as it is, and changes three places in
   it, which are looked for by their words. A place that isn't found is left as it was, and the test says so */
const MAXW = 10, MAXL = 6;
export const LIGHTS = /* glsl */`uniform int uInLN, uInWN; uniform vec4 uInL[${MAXL}], uInWA[${MAXW}], uInWB[${MAXW}]; uniform vec4 uInC[${MAXL}]; uniform vec3 uInAir;
vec3 litIn(vec3 alb, vec3 N, vec3 P, float ao, float wrap){
  /* what is thrown back and forth between the walls until it comes from everywhere */ vec3 l=uInAir*(.84+.16*N.y)*(ao*.75+.25); float sun=0.;
  for(int i=0;i<${MAXW};i++){ if(i>=uInWN) break; vec3 n=vec3(uInWB[i].x,0.,uInWB[i].y), d=uInWA[i].xyz-P; float hw=uInWA[i].w, hh=uInWB[i].z, r2=dot(d,d), way=dot(d,n); if(way<=0.) continue; vec3 D=d*inversesqrt(max(r2,1e-5)); float area=4.*hw*hh;
    l+=uSky*(max(dot(N,D)*.8+.2,0.)*max(dot(D,n),0.)*area/(r2*1.5+area)*3.4*uInWB[i].w)*(ao*.7+.3);
    float s=dot(uSun,n); if(s>.03&&uInWB[i].w>.0){ float t=way/s; vec3 q=P+uSun*t-uInWA[i].xyz; float a=dot(q,vec3(-n.z,0.,n.x)), e=.003+t*.010, k=smoothstep(hw+e,hw-e,abs(a))*smoothstep(hh+e,hh-e,abs(q.y)); if(k>.01){ /* the shadow of the bars, softer the farther it falls */ vec2 g=abs(fract(vec2(a,q.y)/vec2(.026,.034))-.5); k*=mix(.72,.34+.66*smoothstep(.5,.5-.09-e*6.,max(g.x,g.y)),smoothstep(.030,.006,e)); k*=shadowAt(uInWA[i].xyz+n*.16,n); sun=max(sun,k); } } }
  l+=uSunCol*(sun*clamp((dot(N,uSun)+wrap)/(1.+wrap),0.,1.)*cloudShade(P.xz));
  /* a flame is never still: it leans, so the light and the shade of a beam move on the wall */
  for(int i=0;i<${MAXL};i++){ if(i>=uInLN) break; float ph=float(i)*7.31; vec2 w=texture(tNoise,vec2(uTime*.31+ph,ph*.37)).rg-.5; vec3 d=uInL[i].xyz+vec3(w.x,abs(w.y)*.5,w.y)*.050-P; float r2=dot(d,d), fl=.86+.14*sin(uTime*7.9+ph)*sin(uTime*5.3+ph*1.7)+w.x*.55; l+=uInC[i].rgb*(uInL[i].w*fl*(max(dot(N,d*inversesqrt(max(r2,1e-5))),0.)*.86+.14)/(1.+r2*uInC[i].w))*(ao*.6+.4); }
  return alb*l; }
`;
const CALL = "vec3 lit(vec3 alb, vec3 N, vec3 P, float ao, float hgt, float wrap){";
const PLACES = [
  /* light */ [CALL, LIGHTS + CALL + " return litIn(alb,N,P,ao,wrap);"],
  /* nothing rains on a wall in here: no damp at its foot and no moss */ ["c*=mix(1.,.62,smoothstep(.22,.0,vY)*.7);", ""],
  /* and it is whitewashed: less of the stains that the photograph of an old outer wall has */ ["c=scan(l,at,sc,bu,N,hg);", "c=scan(m==4?5:l,at,sc,bu,N,hg); if(m==4) c=mix(vec3(.40,.38,.34),c,.42);"],
];
/* the game's text for buildings, for use under a roof; and how many of the places it changes were found */
export function inShader(text) { let found = 0; for (const [a, b] of PLACES) if (text.includes(a)) { text = text.replace(a, () => b); found++; } return { text, found, all: PLACES.length }; }

/* ---------- a building he is in ---------- */
/* S: the scene; Batch and toGeometry: the scene's own (scene.js). One building at a time. The house itself is taken away down to its
   floor, as it is to look inside from above, and the rooms stand in its place */
export class Within {
  constructor(S, Batch, toGeometry) {
    Object.assign(this, { S, Batch, toGeometry }); const o = S.M.obj, Four = S.U.uCutBox.value.constructor, Three = S.U.uHaze.value.constructor, many = (n, K) => ({ value: Array.from({ length: n }, () => new K()) }), num = (value = 0) => ({ value });
    this.u = { uInLN: num(), uInWN: num(), uInL: many(MAXL, Four), uInWA: many(MAXW, Four), uInWB: many(MAXW, Four), uInC: many(MAXL, Four), uInAir: { value: new Three() } };
    /* no weather gets in, and nothing of the rooms is cut away with the house */ const dry = { uSnow: num(), uWet: num(), uMist: num(), uNewN: num() };
    this.mat = new o.constructor({ glslVersion: o.glslVersion, vertexShader: o.vertexShader, fragmentShader: inShader(o.fragmentShader).text, uniforms: { ...o.uniforms, ...dry, ...this.u }, side: o.side }); this.on = null;
  }
  /* Q: a Floor; at: [x, y, z, yaw, k], where the building's own piece stands, and how large; foot: how wide and deep its ground is */
  enter(Q, at, foot = [1, 1]) {
    this.leave(); const S = this.S, [x, y, z, yaw, k] = at, batch = new this.Batch(this.toGeometry(Q.mesh), [[S.main, this.mat, 1]]); batch.list.push(x, y, z, yaw, 0, .5, 0, k); batch.commit();
    this.on = { Q, x, y, z, yaw, k, c: Math.cos(yaw) * k, s: Math.sin(yaw) * k, batch, foot }; this.open = new Map(); this.house(); S.dirty = S.shadowDirty = true; return this.on;
  }
  leave() { const o = this.on; if (!o) return; this.on = null; for (const m of o.batch.meshes) this.S.main.remove(m); o.batch.geo.dispose(); this.S.cuts = null; this.S.U.uCutBox.value.set(0, 0, 0, 0); this.S.dirty = this.S.shadowDirty = true; }
  /* from the building's own measure to the land's, and back */
  world(x, z) { const o = this.on; return [o.x + x * o.c + z * o.s, o.z - x * o.s + z * o.c]; }
  local(X, Z) { const o = this.on, k = o.k * o.k, x = X - o.x, z = Z - o.z; return [(x * o.c - z * o.s) / k, (x * o.s + z * o.c) / k]; }
  /* what is taken away: the house over his floor, with its eaves, but not what stands in the yard */
  house() {
    const o = this.on, R = o.Q.rooms, x0 = Math.min(...R.map((r) => r.x0)), x1 = Math.max(...R.map((r) => r.x1)), z0 = Math.min(...R.map((r) => r.z0)), z1 = Math.max(...R.map((r) => r.z1)), [x, z] = this.world((x0 + x1) / 2, (z0 + z1) / 2), side = Math.abs(o.s) > Math.abs(o.c), w = (x1 - x0) / 2 * o.k + .19, d = (z1 - z0) / 2 * o.k + .19;
    this.S.cuts = [{ x: o.x, z: o.z, w: o.foot[0], d: o.foot[1], h: (o.Q.y - .006) * o.k, neat: 1 }]; this.S.U.uCutBox.value.set(x, z, side ? d : w, side ? w : d);
  }
  /* the windows and fires nearest to x, z (the land's measure), as many as the shader has room for; the last of them fade, so that none goes out with a jump. night: 0 by day, 1 when the lamps are lit */
  light(X, Z, night = 0) {
    const o = this.on; if (!o) return; const { Q, k, y } = o, u = this.u, sky = this.S.U.uSky.value, sunny = this.S.U.uSunCol.value, near = (L, max) => { const D = L.map((q) => { const [a, b] = this.world(q.x, q.z); return { q, a, b, d: hyp(a - X, b - Z) }; }).sort((a, b) => a.d - b.d), far = D[max] ? D[max].d : 1e9; return D.slice(0, max).map((e) => ({ ...e, f: clamp((far - e.d) / .35, 0, 1) })); };
    const L = [...Q.windows, ...Q.doors.map((d, i) => ({ ...d, gap: this.open.get(i) || 0 })).filter((d) => d.gap > .02)], W = near(L, MAXW), turn = (nx, nz) => [(nx * o.c + nz * o.s) / k, (-nx * o.s + nz * o.c) / k]; u.uInWN.value = W.length;
    W.forEach(({ q, a, b, f }, i) => { const [nx, nz] = turn(q.nx, q.nz); u.uInWA.value[i].set(a, y + (q.y + q.h / 2) * k, b, q.w / 2 * k * (q.gap || 1)); u.uInWB.value[i].set(nx, nz, q.h / 2 * k, f); });
    /* the more window the room has, the lighter it is where none is seen; and where there is little of it a candle burns by day too */
    const [lx, lz] = this.local(X, Z), R = Q.rooms.find((r) => lx > r.x0 && lx < r.x1 && lz > r.z0 && lz < r.z1) || Q.rooms[0], size = (R.x1 - R.x0) * (R.z1 - R.z0), pane = Q.windows.reduce((n, w) => n + (w.room === R.at ? w.w * w.h : 0), 0) + Q.doors.reduce((n, d, i) => n + (d.room === R.at ? d.w * d.h * (this.open.get(i) || 0) : 0), 0), share = pane / size, lit = Math.max(night, clamp(1.15 - share * 24, 0, .8)), air = clamp(share * 5, .16, .55);
    u.uInAir.value.set(sky.x * air + sunny.x * air * .22 + .036 * lit, sky.y * air + sunny.y * air * .18 + .021 * lit, sky.z * air + sunny.z * air * .12 + .010 * lit);
    /* a hearth burns all day */ const fire = (q) => Q.mesh.flames.some((e) => hyp(e[0] - q[0], e[2] - q[2]) < .12) || q[1] - Q.y < .10, F = near(Q.mesh.lights.map((q) => ({ x: q[0], z: q[2], q, s: fire(q) ? .5 + .5 * lit : lit * .8 })).filter((e) => e.s > .02), MAXL); u.uInLN.value = F.length;
    F.forEach(({ q, a, b, f }, i) => { u.uInL.value[i].set(a, y + (q.q[1] + .02) * k, b, q.s * f * clamp(q.q[3] * .45, .6, 1.1)); u.uInC.value[i].set(1.25, .62, .24, 22 / clamp(q.q[3] * q.q[3], .7, 4)); });
  }
}

/* Furniture as a layer of its own (Joseph, 30 Dec 2026: the rooms and how we fill them "can be two different systems"). No house is known here and nothing is drawn. A room comes in as an outline with its doors, its stairs and its windows; out comes what stands
   where. A thing never stands in a door, on a stair or on the way between them, and a person can walk up to every one of them.
   So a room may have any shape and any size, on any floor, and may grow or shrink: it is furnished again by the same rules.
     furnish(room)      one room         roomsOf(plan)   the one place where a plan's rooms come in: when Claude's floor plan is there, it is read here and nowhere else
     furnishAll(plan)   a whole house, floor by floor
   Lengths are in tiles, the ground is x and z, an angle a turns z toward x: a thing at angle a faces (sin a, cos a), its back is behind it. A person is .258 high and needs WAY between things to walk through. */
import { WAY, STAIR } from "./ruler.js";
const PI = Math.PI, HP = PI / 2, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* ---------- what there is ----------
   w, d: how wide it is along the wall behind it and how far it comes out into the room; h: how high.
   at: where it goes. wall: its back to a wall. corner: the same, and best in a corner. end: in the middle of the wall that matters. middle: in the open floor
   front: the free floor it needs before it, to stand at it, open it, sit down; side: along one of its sides, to get in (a bed); back: between it and the wall (whoever serves behind a counter); round: on all sides
   high: it would cover a window. sizes: the same thing larger or smaller, the largest first that fits: [w, d, seats]
   likes: near: [what, how much]; window, corner, door (minus: away from it), hearth */
export const THINGS = {
  bed: { w: .165, d: .31, h: .125, at: "wall", side: .11, likes: { corner: 1, door: -1, hearth: -.4 } },
  bunk: { w: .155, d: .31, h: .30, at: "wall", side: .11, high: true, likes: { corner: 1, door: -1 } },
  cradle: { w: .10, d: .12, h: .08, at: "wall", front: .10, likes: { near: ["bed", 1.5], door: -.6, hearth: -.5 } },
  chest: { w: .135, d: .075, h: .072, at: "wall", front: .12, likes: { near: ["bed", 1], window: .3 } },
  stand: { w: .07, d: .05, h: .19, at: "wall", front: .06, likes: { near: ["bed", .8], corner: .5, window: -.4 } },
  hearth: { w: .27, d: .13, h: .42, at: "wall", front: .17, high: true, outer: true, likes: { middle: 1, door: -.5 } },
  cupboard: { w: .27, d: .08, h: .22, at: "wall", front: .13, high: true, likes: { hearth: .8, door: -.3 } },
  shelf: { w: .22, d: .05, h: .21, at: "wall", front: .10, high: true, likes: { door: -.2 } },
  books: { w: .24, d: .05, h: .22, at: "wall", front: .12, high: true, likes: { near: ["books", .7] } },
  rack: { w: .19, d: .04, h: .16, at: "wall", front: .12, likes: { door: .3 } },
  armor: { w: .08, d: .07, h: .22, at: "corner", front: .08, likes: { corner: 1 } },
  desk: { w: .21, d: .12, h: .114, at: "wall", front: .13, likes: { window: 1.2, door: -.3 } },
  loom: { w: .20, d: .17, h: .20, at: "wall", front: .13, likes: { window: 1, door: -.4 }, out: .056 },
  herbs: { w: .21, d: .11, h: .14, at: "wall", front: .12, likes: { window: .8 } },
  counting: { w: .21, d: .12, h: .125, at: "wall", front: .13, likes: { door: -1 } },
  dough: { w: .23, d: .12, h: .124, at: "wall", front: .13, likes: { near: ["oven", 1.2] } },
  oven: { w: .24, d: .23, h: .17, at: "wall", front: .18, high: true, outer: true, likes: { middle: .4, door: -.6 } },
  vat: { w: .17, d: .17, h: .10, at: "wall", front: .12, likes: { near: ["vat", .6], door: -.3 } },
  tub: { w: .15, d: .15, h: .045, at: "wall", front: .12, likes: { near: ["tub", .3], door: -.5 } },
  casks: { w: .40, d: .12, h: .17, at: "wall", front: .12, likes: { near: ["counter", 1.2], door: -.4 } },
  barrel: { w: .095, d: .09, h: .10, at: "corner", front: .06, likes: { corner: 1.4, near: ["barrel", .4], door: -.2 } },
  sacks: { w: .15, d: .09, h: .13, at: "corner", front: .06, likes: { corner: 1.2, near: ["sacks", .5], hearth: -.4 } },
  crates: { w: .18, d: .09, h: .15, at: "corner", front: .06, likes: { corner: 1.2, near: ["crates", .5] } },
  stall: { w: .31, d: .35, h: .15, at: "wall", front: .16, likes: { near: ["stall", 1.5] } },
  bench: { w: .22, d: .06, h: .072, at: "wall", front: .10, likes: { hearth: .5, window: .5 } },
  counter: { w: .45, d: .10, h: .117, at: "wall", front: .16, back: .13, likes: { near: ["casks", 1], door: -.5, middle: .6 }, sizes: [[.45, .10], [.32, .10]] },
  altar: { w: .25, d: .16, h: .12, at: "end", front: .20 },
  throne: { w: .35, d: .27, h: .22, at: "end", front: .20 },
  table: { h: .114, at: "middle", round: .05, seat: "stool", sizes: [[.34, .13, 6], [.24, .13, 4], [.20, .12, 2], [.15, .12, 2], [.13, .11, 1]], likes: { hearth: .5 } },
  study: { h: .114, at: "middle", round: .05, seat: "stool", sizes: [[.24, .13, 2], [.20, .12, 1]], likes: { window: .4 } },
  long: { h: .114, at: "middle", round: .05, seat: "bench", d: .15, sizes: [[1.3, .15], [1.0, .15], [.7, .15], [.46, .15]] },
  pew: { h: .115, d: .06, at: "row", sizes: [[.40, .06], [.34, .06], [.24, .06], [.16, .06]], step: .165 },
  rug: { h: .006, at: "under", sizes: [[.42, .30], [.30, .20], [.26, .16]] },
};
const SEAT = { stool: .075, bench: .055 }; /* how far a seat reaches out beyond its table */
/* ---------- what goes where ----------
   By what a room is for, the most needed first: [what, how many]. How many is a number, or { each: one for so much floor, least, most }; a third word puts it elsewhere than it usually goes (a stack in the middle of a store). must: a room with this much floor to spare, beside its doors, stairs and ways, is not right without it (in square tiles) */
export const ROOMS = {
  /* a house of one room: there he cooks, eats and sleeps */ hut: { list: [["hearth", 1], ["cupboard", 1], ["bed", { each: .5, least: 1, most: 3 }], ["table", 1], ["chest", { each: .8, least: 1, most: 2 }], ["shelf", { each: .6, least: 0, most: 2 }], ["stand", 1], ["barrel", { each: .8, least: 0, most: 1 }], ["bench", { each: .9, least: 0, most: 1 }], ["rug", 1]], must: { hearth: .3, bed: .3 } },
  living: { list: [["hearth", 1], ["cupboard", { each: 1.5, least: 1, most: 2 }], ["table", { each: .8, least: 1, most: 4 }], ["chest", { each: 1.1, least: 1, most: 2 }], ["shelf", { each: .5, least: 1, most: 4 }], ["loom", { each: 1.4, least: 0, most: 1 }], ["bench", { each: .6, least: 0, most: 3 }], ["barrel", { each: 1, least: 0, most: 2 }], ["sacks", { each: 1.2, least: 0, most: 2 }], ["stand", { each: 1.1, least: 0, most: 2 }], ["rug", 1]], must: { hearth: .35, table: .4 } },
  bedroom: { list: [["bed", { each: .22, least: 1, most: 7 }], ["chest", { each: .3, least: 1, most: 4 }], ["stand", { each: .9, least: 1, most: 2 }], ["cradle", { each: .6, least: 0, most: 1 }], ["shelf", { each: .45, least: 0, most: 3 }], ["desk", { each: .9, least: 0, most: 1 }], ["bench", { each: .6, least: 0, most: 2 }], ["rug", 1]], must: { bed: .32 } },
  bunks: { list: [["bunk", { each: .22, least: 1, most: 14 }], ["chest", { each: .4, least: 1, most: 5 }], ["rack", { each: .6, least: 1, most: 4 }], ["table", { each: 1, least: 0, most: 3 }], ["armor", { each: 1.2, least: 0, most: 3 }], ["stand", { each: 1.2, least: 1, most: 2 }], ["barrel", { each: 1.2, least: 0, most: 2 }]], must: { bunk: .32 } },
  work: { list: [["desk", { each: 1.3, least: 1, most: 2 }], ["shelf", { each: .36, least: 1, most: 5 }], ["loom", { each: .8, least: 0, most: 2 }], ["chest", { each: .9, least: 1, most: 2 }], ["rack", { each: .9, least: 0, most: 2 }], ["crates", { each: .5, least: 1, most: 4 }], ["barrel", { each: .6, least: 1, most: 3 }], ["sacks", { each: .9, least: 0, most: 3 }], ["bench", { each: 1, least: 0, most: 2 }], ["table", { each: .75, least: 0, most: 2 }]], must: { desk: .3 } },
  store: { list: [["crates", { each: .24, least: 1, most: 8 }], ["sacks", { each: .24, least: 1, most: 8 }], ["barrel", { each: .24, least: 1, most: 8 }], ["shelf", { each: .6, least: 0, most: 4 }], ["casks", { each: .7, least: 0, most: 4 }], ["crates", { each: .5, least: 0, most: 8 }, "middle"], ["sacks", { each: .7, least: 0, most: 6 }, "middle"]], must: { crates: .15 } },
  taproom: { list: [["counter", 1], ["casks", { each: 1.2, least: 1, most: 3 }], ["hearth", { each: 3, least: 1, most: 2 }], ["table", { each: .34, least: 1, most: 14 }], ["barrel", { each: .6, least: 0, most: 5 }], ["bench", { each: .7, least: 0, most: 4 }], ["shelf", { each: .9, least: 0, most: 3 }], ["stand", { each: 1.4, least: 0, most: 2 }]], must: { counter: .6, table: .8 } },
  hall: { list: [["throne", 1], ["long", { each: 1.4, least: 1, most: 4 }], ["hearth", { each: 2.4, least: 1, most: 2 }], ["armor", { each: .7, least: 2, most: 8 }], ["rack", { each: 1.1, least: 1, most: 3 }], ["chest", { each: 1, least: 1, most: 3 }], ["stand", { each: 1, least: 0, most: 4 }], ["bench", { each: 1, least: 0, most: 4 }]], must: { throne: 1.2, long: 1.2 } },
  chapel: { list: [["altar", 1], ["pew", 40], ["stand", { each: .5, least: 2, most: 6 }], ["bench", { each: 1, least: 0, most: 3 }], ["chest", { each: 1.5, least: 0, most: 1 }]], must: { altar: .4, pew: .6 } },
  school: { list: [["pew", 24], ["desk", 1], ["books", { each: .5, least: 1, most: 5 }], ["hearth", 1], ["shelf", { each: 1, least: 0, most: 2 }], ["chest", { each: 1.2, least: 0, most: 1 }]], must: { pew: .6 } },
  library: { list: [["books", { each: .2, least: 1, most: 18 }], ["study", { each: .6, least: 1, most: 7 }], ["desk", { each: 1.2, least: 1, most: 2 }], ["stand", { each: .9, least: 1, most: 3 }], ["chest", { each: 1, least: 0, most: 2 }], ["bench", { each: 1, least: 0, most: 2 }]], must: { books: .2 } },
  counting: { list: [["counter", 1], ["counting", { each: .8, least: 1, most: 3 }], ["chest", { each: .3, least: 1, most: 7 }], ["desk", { each: 1.4, least: 1, most: 2 }], ["books", { each: .7, least: 1, most: 3 }], ["shelf", { each: .8, least: 0, most: 3 }], ["stand", { each: 1, least: 1, most: 2 }], ["bench", { each: .9, least: 0, most: 2 }], ["table", { each: 1.4, least: 0, most: 1 }], ["rug", 1]], must: { counting: .4 } },
  sickroom: { list: [["bed", { each: .3, least: 1, most: 8 }], ["herbs", { each: 1.6, least: 1, most: 2 }], ["shelf", { each: .5, least: 1, most: 4 }], ["tub", 1], ["stand", { each: 1, least: 1, most: 2 }], ["chest", { each: .8, least: 0, most: 3 }], ["bench", { each: 1, least: 0, most: 2 }]], must: { bed: .25, herbs: .4 } },
  bakery: { list: [["oven", { each: 2.4, least: 1, most: 2 }], ["dough", { each: .6, least: 1, most: 3 }], ["sacks", { each: .36, least: 1, most: 6 }], ["shelf", { each: .6, least: 1, most: 3 }], ["barrel", { each: .7, least: 0, most: 3 }], ["table", { each: 1.2, least: 0, most: 2 }], ["crates", { each: 1, least: 0, most: 2 }]], must: { oven: .4 } },
  brewery: { list: [["vat", { each: .36, least: 1, most: 7 }], ["casks", { each: .7, least: 1, most: 4 }], ["sacks", { each: .7, least: 1, most: 4 }], ["barrel", { each: .45, least: 1, most: 5 }], ["crates", { each: .9, least: 0, most: 3 }], ["shelf", { each: 1.2, least: 0, most: 2 }]], must: { vat: .3 } },
  bath: { list: [["tub", { each: .26, least: 1, most: 9 }], ["hearth", 1], ["shelf", { each: .7, least: 1, most: 3 }], ["stand", { each: .9, least: 1, most: 2 }], ["bench", { each: .6, least: 0, most: 4 }], ["chest", { each: 1.2, least: 0, most: 1 }]], must: { tub: .25 } },
  stable: { list: [["stall", { each: .36, least: 1, most: 12 }], ["sacks", { each: .6, least: 1, most: 4 }], ["barrel", { each: .7, least: 1, most: 3 }], ["rack", { each: 1, least: 0, most: 2 }], ["crates", { each: 1.2, least: 0, most: 2 }]], must: { stall: .5 } },
  landing: { list: [["chest", 1], ["bench", 1], ["shelf", { each: .5, least: 0, most: 2 }], ["stand", { each: .7, least: 0, most: 1 }]], must: {  } },
};
/* ---------- sums with rectangles ---------- */
/* a rectangle on the floor: its middle, its turn, half its width along its own u and half its depth along its own v (v is the way it faces) */
export const rect = (x, z, a, w, d) => ({ x, z, a, u: w / 2, v: d / 2, c: Math.cos(a), s: Math.sin(a) });
export const spot = (r, u, v) => [r.x + u * r.c + v * r.s, r.z - u * r.s + v * r.c];
const corners = (r, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => spot(r, a * (r.u + m), b * (r.v + m)));
/* how far x, z is from it, 0 inside */
export const off = (r, x, z) => { const X = x - r.x, Z = z - r.z, u = Math.abs(X * r.c - Z * r.s) - r.u, v = Math.abs(X * r.s + Z * r.c) - r.v; return u <= 0 && v <= 0 ? 0 : hyp(Math.max(0, u), Math.max(0, v)); };
/* do two of them touch, or come nearer than gap */
export function touch(p, q, gap = 0) { const X0 = q.x - p.x, Z0 = q.z - p.z, far = p.u + p.v + q.u + q.v + gap; if (X0 * X0 + Z0 * Z0 > far * far) return false; for (const [m, n] of [[p, q], [q, p]]) { const X = n.x - m.x, Z = n.z - m.z, c = Math.abs(m.c * n.c + m.s * n.s), s = Math.abs(m.s * n.c - m.c * n.s); if (Math.abs(X * m.c - Z * m.s) >= m.u + n.u * c + n.v * s + gap - 1e-9 || Math.abs(X * m.s + Z * m.c) >= m.v + n.u * s + n.v * c + gap - 1e-9) return false; } return true; }
export function inside(P, x, z) { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) on = !on; } return on; }
const toLine = (x, z, [a, b], [c, d]) => { const X = c - a, Z = d - b, t = clamp(((x - a) * X + (z - b) * Z) / (X * X + Z * Z || 1), 0, 1); return hyp(x - a - X * t, z - b - Z * t); };
export const areaOf = (P) => Math.abs(P.reduce((n, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return n + a * d - c * b; }, 0)) / 2;
/* its walls: from, to, how long, and the way into the room; one straight wall is one wall, also when the outline has a corner in the middle of it */
export function wallsOf(P0) {
  const P = P0.filter(([a, b], i) => { const [c, d] = P0[(i + P0.length - 1) % P0.length], [e, f] = P0[(i + 1) % P0.length]; return Math.abs((a - c) * (f - b) - (b - d) * (e - a)) > 1e-7; }), turn = P.reduce((n, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return n + a * d - c * b; }, 0) > 0 ? 1 : -1;
  return P.map((p, i) => { const q = P[(i + 1) % P.length], L = hyp(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L; return { p, q, L, tx, tz, nx: -tz * turn, nz: tx * turn, i }; });
}
const C = .02, BODY = WAY / 2, SLACK = .010, GAP = .008, BACK = .006, DOOR = .16;
/* ---------- one room ----------
   room: { use, outline: [[x, z], ...], doors: [{ x, z, nx, nz, w }], stairs: [{ x, z, a, L, w, down }], windows: [{ x, z, w, sill }], outer: [is wall i an outer wall], fixed: [{ what, x, z, a }], seed }
     a door: the middle of the opening, on the outline, and the way into this room. A stair climbs along its own u from -L / 2 to L / 2 (indoors.js, a flight); down: it is the end of one that comes up from below, and its hole is where it lies
   gives { set: [{ what, x, z, a, w, d, seats }], left: what had no room, ways: the ways that stay free, keep: the floor kept free at doors and stairs, apart: doors and stairs that nobody can come to from the first door, which is for the plan to mend } */
/* furnishing(room) is the same work in small steps, a piece at a time, for a game that is drawing meanwhile: call next() until it is done, the last value is the room */
export function furnish(room) { const g = furnishing(room); for (;;) { const s = g.next(); if (s.done) return s.value; } }
export function* furnishing(room) {
  const P = room.outline, W = wallsOf(P), area = areaOf(P), R = { P, W, area, room, set: [], left: [], ways: [], keep: [], front: [], seed: room.seed || 1 }; R.box = [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))];
  R.doors = (room.doors || []).map((d) => ({ ...d, at: [d.x + d.nx * (BODY + .02), d.z + d.nz * (BODY + .02)] })); R.stairs = room.stairs || []; R.windows = room.windows || [];
  for (const d of R.doors) R.keep.push(rect(d.x + d.nx * Math.max(DOOR, d.w) / 2, d.z + d.nz * Math.max(DOOR, d.w) / 2, Math.atan2(d.nx, d.nz), d.w + .03, Math.max(DOOR, d.w)));
  /* the stairs themselves, and the floor before their first step, or behind the last of those that come up */ for (const s of R.stairs) { const w = s.w || STAIR.w, k = s.down ? 1 : -1; s.body = rect(s.x, s.z, s.a, s.L, w); R.keep.push(s.body); s.at = spot(s.body, k * (s.L / 2 + BODY + .02), 0); const m = spot(s.body, k * (s.L / 2 + STAIR.landing / 2), 0); R.keep.push(rect(m[0], m[1], s.a, STAIR.landing, w + .02)); }
  grid(R); yield; yield* ways(R); yield; R.open = open(R); for (const f of room.fixed || []) stand(R, f.what, f.x, f.z, f.a, THINGS[f.what].sizes?.[0] || [THINGS[f.what].w, THINGS[f.what].d], { fixed: true });
  const use = ROOMS[room.use] || ROOMS.work; for (const [what, n, at] of use.list) { const T = THINGS[what], many = typeof n === "number" ? n : clamp(Math.floor(area / n.each + .25), n.least, n.most), had = at ? 0 : R.set.filter((s) => s.what === what).length; for (let i = had; i < many; i++) { yield; if (yield* PLACE[at || T.at](R, what, T, i)) continue; if (!i || use.must[what] !== undefined && i < (n.least || 1)) R.left.push(what); break; } }
  return { set: R.set, left: R.left, ways: R.ways, keep: R.keep, apart: R.apart || [], area, open: R.open, must: Object.entries(use.must || {}).filter(([, a]) => R.open >= a).map(([k]) => k) };
}
/* the floor in squares: how far each is from the walls (and, as things are set down, from them) */
function grid(R) {
  const [x0, z0, x1, z1] = R.box, w = R.gw = Math.ceil((x1 - x0) / C) + 1, d = R.gd = Math.ceil((z1 - z0) / C) + 1; R.room_ = new Float32Array(w * d); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C, q = j * w + i; if (!inside(R.P, x, z)) { R.room_[q] = -1; continue; } let n = 9; for (const e of R.W) n = Math.min(n, toLine(x, z, e.p, e.q)); for (const s of R.stairs) n = Math.min(n, off(s.body, x, z)); R.room_[q] = n; }
  R.at = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= w || j >= d ? -1 : j * w + i; }; R.mid = (q) => [x0 + (q % w + .5) * C, z0 + (Math.floor(q / w) + .5) * C];
}
/* from some places over all floor where there is room for a person, until the nearest of the others is come to: which square that is, and where he came from to every square */
function flood(R, starts, ends, dear) {
  const room = R.room_;
  const w = R.gw, n = room.length, D = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), K = new Float64Array(n * 8 + 8), V = new Int32Array(n * 8 + 8), min = BODY - SLACK, ok = (q) => room[q] >= min; let h = 0; const push = (d, q) => { let i = h++; while (i) { const p = (i - 1) >> 1; if (K[p] <= d) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = d; V[i] = q; }, pop = () => { const q = V[0]; h--; if (h) { const d = K[h], v = V[h]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= h) break; if (c + 1 < h && K[c + 1] < K[c]) c++; if (K[c] >= d) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = d; V[i] = v; } return q; };
  for (const s of starts) { D[s] = 0; push(0, s); }
  while (h) { const d = K[0], q = pop(); if (d > D[q]) continue; if (ends.has(q)) return { q, from }; const i = q % w; for (let k = 0; k < 8; k++) { const [a, b, l] = NEXT[k]; const e = q + b * w + a; if (i + a < 0 || i + a >= w || e < 0 || e >= n || !ok(e) || a && b && !(ok(q + a) && ok(q + b * w))) continue; const v = d + l * C * dear(e); if (v < D[e] - 1e-7) { D[e] = v; from[e] = q; push(v, e); } } } return null;
}
/* the same without the distances: to which squares he can come at all */
function fill(R, at, room) { const w = R.gw, s = nearest(R, at, room), on = new Uint8Array(room.length); if (s < 0) return null; const n = on.length, Q = new Int32Array(n), min = BODY - SLACK; let h = 1; Q[0] = s; on[s] = 1; const go = (e) => { if (!on[e] && room[e] >= min) { on[e] = 1; Q[h++] = e; } }; while (h) { const q = Q[--h], i = q % w; if (i + 1 < w) go(q + 1); if (i > 0) go(q - 1); if (q + w < n) go(q + w); if (q >= w) go(q - w); } return on; }
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
/* The ways between the doors and the stairs, as people walk them, before anything is set down. A way goes a little rather along another way than beside it. They stay free, WAY wide */
function* ways(R) {
  const S = [...R.doors.map((d) => d.at), ...R.stairs.map((s) => s.at)]; R.spots = S; if (!S.length) { /* a room nobody has given a door yet: from its middle */ let b = 0; R.room_.forEach((v, q) => { if (v > R.room_[b]) b = q; }); R.spots = [R.mid(b)]; return; }
  const on = new Set(), at = S.map((p) => nearest(R, p)), done = at[0] < 0 ? [] : [0]; for (let left = S.map((_, i) => i).slice(1); left.length;) { yield; const same = left.find((i) => at[i] >= 0 && done.some((k) => at[k] === at[i])); if (same) { done.push(same); left = left.filter((i) => i !== same); continue; } const best = flood(R, done.map((i) => at[i]), new Set(left.map((i) => at[i])), (q) => (on.has(q) ? .55 : 1)); if (!best) { /* the plan has a door or a stair nobody can come to from the others: that is said, and the rest is furnished */ R.apart = left.map((i) => S[i]); R.spots = (done.length ? done : [0]).map((i) => S[i]); break; } const L = []; for (let q = best.q; q >= 0; q = best.from[q]) { L.push(R.mid(q)); on.add(q); } R.ways.push(straight(R, L)); const i = left.find((i) => at[i] === best.q); done.push(i); left = left.filter((k) => k !== i); }
}
const nearest = (R, at, room = R.room_) => { let b = -1, bd = .14; for (let i = -7; i < 8; i++) for (let j = -7; j < 8; j++) { const q = R.at(at[0] + i * C, at[1] + j * C); if (q < 0 || room[q] < BODY - SLACK) continue; const m = R.mid(q), d = hyp(m[0] - at[0], m[1] - at[1]); if (d < bd) { bd = d; b = q; } } return b; };
/* corners cut where there is room */
function straight(R, L) { const free = (p, q) => { const n = Math.ceil(hyp(q[0] - p[0], q[1] - p[1]) / (C * .7)); for (let i = 1; i < n; i++) { const e = R.at(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n); if (e < 0 || R.room_[e] < BODY - SLACK) return false; } return true; }, o = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && !free(L[i], L[j])) j--; o.push(L[j]); i = j; } return o; }
/* how much floor is left for furniture */
function open(R) { let n = 0; for (let q = 0; q < R.room_.length; q++) if (R.room_[q] > 0) { const [x, z] = R.mid(q); if (!R.keep.some((k) => off(k, x, z) === 0) && !R.ways.some((L) => L.some((p, i) => i && toLine(x, z, L[i - 1], p) < BODY))) n++; } return n * C * C; }
/* ---------- setting down ---------- */
/* what a thing takes: its body with its seats, and the free floor it needs. Each need is a list: one of them is enough (a bed is got into from either side) */
export function takes(what, x, z, a, [w, d, seats]) {
  /* out: the one who weaves has a bench of his own before the loom */ const T = THINGS[what], body = rect(x, z, a, w, d), reach = T.seat ? SEAT[T.seat] : 0, all = reach ? rect(x, z, a, w, d + (seats === 1 ? 1 : 2) * reach) : T.out ? rect(...spot(body, 0, T.out / 2), a, w, d + T.out) : body; if (seats === 1) [all.x, all.z] = spot(body, 0, reach / 2);
  const strip = (u, v, W, D) => { const p = spot(body, u, v); return rect(p[0], p[1], a, W, D); }, needs = []; if (T.front) needs.push([strip(0, d / 2 + T.front / 2, w, T.front)]); if (T.back) needs.push([strip(0, -d / 2 - T.back / 2, w + .02, T.back)]); if (T.side) needs.push([-1, 1].map((k) => strip(k * (w / 2 + T.side / 2), .02, T.side, d - .06))); return { body, all, needs };
}
const within = (R, r) => { for (const e of corners(r, -.002)) if (!inside(R.P, ...e)) return false; for (const p of R.P) if (off(r, ...p) === 0 && !onEdge(r, p)) return false; for (const e of R.W) if (cuts(r, e)) return false; return true; }, onEdge = (r, [x, z]) => { const X = x - r.x, Z = z - r.z; return Math.abs(X * r.c - Z * r.s) > r.u - .004 || Math.abs(X * r.s + Z * r.c) > r.v - .004; };
/* does a wall go through it */
function cuts(r, e) { let a = 0, b = 1; const X = e.p[0] - r.x, Z = e.p[1] - r.z, DX = e.q[0] - e.p[0], DZ = e.q[1] - e.p[1]; for (const [o, k, h] of [[X * r.c - Z * r.s, DX * r.c - DZ * r.s, r.u - .003], [X * r.s + Z * r.c, DX * r.s + DZ * r.c, r.v - .003]]) { if (Math.abs(k) < 1e-9) { if (Math.abs(o) >= h) return false; continue; } let p = (-h - o) / k, q = (h - o) / k; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); if (a >= b) return false; } return true; }
const onWay = (R, r) => (R.lanes ||= R.ways.flatMap((L) => L.slice(1).map(([c, d], i) => { const [a, b] = L[i]; return rect((a + c) / 2, (b + d) / 2, Math.atan2(c - a, d - b), WAY, hyp(c - a, d - b) + WAY * .6); }))).some((q) => touch(r, q));
/* could it stand there, going by the room and what is there already? How well is another question */
function fits(R, what, x, z, a, size) {
  const T = THINGS[what], t = takes(what, x, z, a, size); for (const k of R.keep) if (touch(t.all, k, .004)) return null; for (const s of R.set) if (touch(t.all, s.t.all, GAP)) return null; for (const s of R.set) for (const n of s.t.needs) if (!n.some((f) => f.ok && !touch(t.all, f, -.004))) return null; if (onWay(R, t.all) || !within(R, t.all)) return null; if (T.high) for (const w of R.windows) if ((w.sill ?? .13) < T.h && off(rect(x, z, a, size[0], size[1] + .06), w.x, w.z) < (w.w || .12) * .5) return null;
  if (T.round) { const ring = rect(t.all.x, t.all.z, a, 2 * t.all.u + 2 * T.round, 2 * t.all.v + 2 * T.round); for (const s of R.set) if (touch(ring, s.t.all)) return null; } for (const n of t.needs) { let any = false; for (const f of n) { f.ok = within(R, f) && !R.set.some((s) => touch(f, s.t.all, -.004)) && !R.stairs.some((s) => touch(f, s.body, -.004)); any ||= f.ok; } if (!any) return null; } return t;
}
/* he can still come to every door, every stair and before every thing */
function reached(R, t) {
  const room = R.room_.slice(), near = (r) => { const m = r.u + r.v + BODY + .06, [x0, z0] = R.box, to = (v, n) => clamp(Math.floor(v / C), 0, n - 1); for (let j = to(r.z - m - z0, R.gd); j <= to(r.z + m - z0, R.gd); j++) for (let i = to(r.x - m - x0, R.gw); i <= to(r.x + m - x0, R.gw); i++) { const q = j * R.gw + i; if (room[q] > 0) room[q] = Math.min(room[q], off(r, x0 + (i + .5) * C, z0 + (j + .5) * C)); } }; near(t.all); const f = fill(R, R.spots[0], room); if (!f) return null;
  for (const p of R.spots) { const q = nearest(R, p, room); if (q < 0 || !f[q]) return null; } const comes = (n) => n.some((r) => { if (!r.ok) return false; /* well within it, not at its edge */ for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) { const q = R.at(...spot(r, r.u * i / 5, r.v * j / 5)); if (q >= 0 && f[q]) return true; } return false; });
  for (const s of [...R.set.map((s) => s.t), t]) { for (const n of s.needs) if (!comes(n)) return null; if (!s.needs.length && !around(R, s.all, f)) return null; } return room;
}
/* before a table: some of the floor round it can be come to */
const around = (R, r, f) => { for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const m of [.05, .08]) { const q = R.at(...spot(r, u * (r.u + m), v * (r.v + m))); if (q >= 0 && f[q]) return true; } return false; };
function stand(R, what, x, z, a, size, o = {}) { const t = o.t || fits(R, what, x, z, a, size) || (o.fixed ? takes(what, x, z, a, size) : null); if (!t) return false; const room = reached(R, t); if (!room && !o.fixed) return false; if (room) R.room_ = room; for (const n of t.needs) for (const f of n) f.ok ??= true; R.set.push({ what, x, z, a, w: size[0], d: size[1], seats: size[2] || 0, t, wall: o.wall }); return true; }
const jitter = (R, n) => { const v = Math.sin((R.seed + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
/* how good a place is, by what the thing likes */
function worth(R, T, x, z, near) {
  const L = T.likes || {}, D = (pts) => { let n = 9; for (const p of pts) n = Math.min(n, hyp(p[0] - x, p[1] - z)); return n; }, close = (n, r) => Math.max(0, 1 - n / r); let v = 0; if (L.door) v += L.door * close(D(R.doors.map((d) => [d.x, d.z])), .7); if (L.window) v += L.window * close(D(R.windows.map((w) => [w.x, w.z])), .3); if (L.hearth) v += L.hearth * close(D(R.set.filter((s) => s.what === "hearth").map((s) => [s.x, s.z])), .8); if (L.near) v += L.near[1] * close(D(R.set.filter((s) => s.what === L.near[0]).map((s) => [s.x, s.z])), .6); if (L.corner) v += L.corner * close(near, .14); if (L.middle) v += L.middle * Math.min(1, near / .5); return v;
}
/* the best first; the first of them that leaves everything within reach is taken */
function* settle(R, what, L) { L.sort((a, b) => b.v - a.v); for (let i = 0; i < Math.min(40, L.length); i++) { if (i % 4 === 0) yield; const c = L[i]; if (stand(R, what, c.x, c.z, c.a, c.size, { t: c.t, wall: c.wall })) return true; } return false; }
const PLACE = {
  /* its back to a wall: every place along every wall, both ends flush */
  *wall(R, what, T, n) { for (const size of T.sizes || [[T.w, T.d]]) { const L = [], [w, d] = size; for (const e of R.W) { if (e.i % 4 === 3) yield; if (e.L < w + .004 || T.outer && R.room.outer && R.room.outer[e.i] === false) continue; const a = Math.atan2(e.nx, e.nz), o = d / 2 + BACK + (T.back || 0), m = e.L - w - .008, N = Math.max(1, Math.ceil(m / .035)); for (let i = 0; i <= N; i++) { const u = w / 2 + .004 + m * i / N, x = e.p[0] + e.tx * u + e.nx * o, z = e.p[1] + e.tz * u + e.nz * o, t = fits(R, what, x, z, a, size); if (t) L.push({ x, z, a, t, size, wall: e.i, v: worth(R, T, x, z, Math.min(u - w / 2, e.L - u - w / 2)) + jitter(R, n * 31 + e.i * 7 + i) * .12 }); } } if (yield* settle(R, what, L)) return true; } return false; },
  *corner(R, what, T, n) { return yield* PLACE.wall(R, what, T, n); },
  /* in the middle of the wall that matters: far from the door, wide, and with depth before it */
  *end(R, what, T) { const L = [], size = [T.w, T.d]; for (const e of R.W) { if (e.L < T.w + .1) continue; const a = Math.atan2(e.nx, e.nz), o = T.d / 2 + BACK + .03; let deep = 0; const mx = (e.p[0] + e.q[0]) / 2, mz = (e.p[1] + e.q[1]) / 2; while (deep < 6 && inside(R.P, mx + e.nx * (deep + .05), mz + e.nz * (deep + .05))) deep += .05; for (const k of [0, -.06, .06, -.14, .14, -.24, .24]) { if (Math.abs(k) > e.L / 2 - T.w / 2 - .02) continue; const x = mx + e.tx * k + e.nx * o, z = mz + e.tz * k + e.nz * o, t = fits(R, what, x, z, a, size), door = R.doors.reduce((n, q) => Math.min(n, hyp(q.x - x, q.z - z)), 2); if (t) L.push({ x, z, a, t, size, wall: e.i, v: deep + door * .8 - Math.abs(k) * 3 }); } } return yield* settle(R, what, L); },
  /* in the open: the first in the best of it, the next ones in line with it and as near as one can still pass between */
  *middle(R, what, T, n) {
    const turns = [...new Set(R.W.filter((e) => e.L > .2).map((e) => +((Math.atan2(e.nx, e.nz) % HP + HP) % HP).toFixed(3)))].slice(0, 3), had = R.set.filter((s) => s.what === what && s.wall === undefined), [x0, z0, x1, z1] = R.box; for (const size of T.sizes || [[T.w, T.d]]) { if (had.length && size[0] > had[0].w) continue; const L = []; for (const t0 of turns.length ? turns : [0]) for (const a of [t0, t0 + HP]) { yield; if (had.length && Math.abs(Math.sin(a - had[0].a)) > .02 && R.area < 3) continue; for (let z = z0 + .10, k = 1; z < z1; z += .045, k++) { if (k % 8 === 0) yield; for (let x = x0 + .10; x < x1; x += .045) { const q = R.at(x, z); if (q < 0 || R.room_[q] < size[1] / 2) continue; const t = fits(R, what, x, z, a, size); if (!t) continue; let air = 9; for (const e of R.W) for (const c of corners(t.all)) air = Math.min(air, toLine(...c, e.p, e.q)); for (const s of R.set) if (touch(rect(t.all.x, t.all.z, a, 2 * t.all.u + .5, 2 * t.all.v + .5), s.t.all)) for (const c of corners(t.all)) air = Math.min(air, off(s.t.all, ...c)); if (air < (R.set.length && air < WAY - .02 ? .02 : 0)) continue; const open = R.room_[q]; /* one stands in the open; many stand in order, a way apart */ const order = n || (T.many ??= 0) ? -Math.abs(air - WAY) * 2 - had.reduce((m, s) => Math.min(m, Math.min(Math.abs(s.x - x), Math.abs(s.z - z))), 1) : Math.min(air, .5) * 2 + open; L.push({ x, z, a, t, size, v: order + worth(R, T, x, z, 1) * .5 + jitter(R, n * 13 + q) * .03 }); } } } if (yield* settle(R, what, L)) return true; } return false;
  },
  /* benches one behind the other, all looking at the end that matters, on both sides of the way to it */
  *row(R, what, T) {
    const E = R.set.find((s) => THINGS[s.what].at === "end"), far = E ? null : [...R.W].sort((p, q) => R.doors.reduce((n, d) => n + toLine(d.x, d.z, q.p, q.q), 0) - R.doors.reduce((n, d) => n + toLine(d.x, d.z, p.p, p.q), 0))[0], n = E ? [Math.sin(E.a), Math.cos(E.a)] : [far.nx, far.nz], o = E ? [E.x, E.z] : [(far.p[0] + far.q[0]) / 2, (far.p[1] + far.q[1]) / 2], face = Math.atan2(-n[0], -n[1]), side = [n[1], -n[0]], from = E ? E.d / 2 + .24 : .36;
    for (let k = 0; k < 60; k++) for (const size of T.sizes) { if (k % 3 === 0) yield; const L = []; for (const s of [-1, 1]) for (let e = 0; e < 30; e++) { const u = s * (WAY / 2 + .02 + size[0] / 2 + e * .05), v = from + k * T.step, x = o[0] + n[0] * v + side[0] * u, z = o[1] + n[1] * v + side[1] * u, t = fits(R, what, x, z, face, size); if (t) L.push({ x, z, a: face, t, size, v: -e - (s > 0 ? .1 : 0) }); } if (yield* settle(R, what, L)) return true; } return false;
  },
  /* a rug lies under the table, or before the bed; it takes no floor from anybody */
  *under(R, what, T) { const on = R.set.find((s) => s.what === "table" || s.what === "study"), bed = R.set.find((s) => s.what === "bed"); for (const size of T.sizes) { let at = on ? [on.x, on.z, on.a] : null; if (!at) { let b = -1; R.room_.forEach((v, q) => { if (v > 0 && (b < 0 || v > R.room_[b])) b = q; }); if (b < 0 || R.room_[b] < size[1] * .5) continue; at = [...R.mid(b), bed ? bed.a + HP : 0]; } for (const a of [at[2], at[2] + HP]) { const t = takes(what, at[0], at[1], a, size); if (!within(R, t.body) || R.stairs.some((s) => touch(t.body, s.body))) continue; if (R.set.some((s) => s !== on && touch(t.body, s.t.body, 0) && s.what !== "table")) continue; R.set.unshift({ what, x: at[0], z: at[1], a, w: size[0], d: size[1], seats: 0, t: { body: t.body, all: rect(0, 1e6, 0, 0, 0), needs: [] }, flat: true }); return true; } } return true; },
};
/* where the seats of a table stand: [x, z, the way whoever sits there looks] */
export function seatsOf(s) { const T = THINGS[s.what], r = rect(s.x, s.z, s.a, s.w, s.d), o = []; if (T?.seat !== "stool") return o; for (let i = 0; i < s.seats; i++) { const k = s.seats === 1 ? 1 : i % 2 ? 1 : -1, n = Math.ceil(s.seats / 2), u = s.seats > 2 ? ((i >> 1) - (n - 1) / 2) * Math.min(.115, (s.w - .06) / Math.max(1, n - 1)) : 0, p = spot(r, u, k * (s.d / 2 + .045)); o.push([p[0], p[1], s.a + (k > 0 ? PI : 0)]); } return o; }
/* ---------- the one place where a plan comes in ----------
   Until Claude's floor plan is there: { floors: [{ rooms: [as furnish takes them] }] }, every floor with rooms, doors and stairs of its own. When his plan has another form, this function turns it into that one, and nothing else in here changes */
export function roomsOf(plan) { return plan.floors.flatMap((F, f) => F.rooms.map((r, i) => ({ ...r, f, id: r.id ?? `${f}:${i}`, seed: r.seed ?? (plan.seed || 1) * 31 + f * 7 + i }))); }
export const furnishAll = (plan) => roomsOf(plan).map((r) => ({ room: r, ...furnish(r) }));

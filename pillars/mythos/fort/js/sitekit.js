/* The ground beside a building site, and how its people use it (Joseph, 30 Dec 2026: "Construction staging and use needs improvements").
   Three things, and none of them changes what is delivered, what is used or how fast anything is built:
   · staging(): once for each site, where every material of its bill lies, where a man stands to take it, where pieces are prepared, and which ground that takes
   · Ways: how somebody gets from one of those places to the wall without walking through the wall, the stacks or the house next door
   · Mates: the builders on the screen. site.js says what each should be doing at a moment of the work; here he goes there on his own feet. So nobody jumps when
     the work stops, starts again, is set aside or gets another pair of hands
   The stacks themselves are drawn by sites.js out of freight.js, piece for piece as haul.js counts them. This only reads where they are. */
import { MAT as M, tone } from "./build.js";
import { pads } from "./freight.js";
import { gauge } from "./stockyard.js";
import { lie, sum, ARMS } from "./goods.js";
import { sequence } from "./raising.js";
import { upway } from "./rising.js";
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v), PI = Math.PI;

/* ---------- what is being used, and when ---------- */
/* every good of a bill, with the part of the work that uses it up. The same sum as used() in haul.js, turned round */
export function spans(need, job) {
  const all = sum(need || {}), o = {}; let n = 0; if (!all) return o;
  for (const g of sequence(job)) if (need[g] > 0) { const a = n; n += need[g]; o[g] = [.04 + .96 * a / all, .04 + .96 * n / all]; }
  return o;
}
/* which of them the work is drawing on at p */
export const goodAt = (S, p) => { let last = ""; for (const g in S) { last = g; if (p < S[g][1] - 1e-9) return g; } return last; };
const STONE = new Set(["stone", "ashlar", "brick", "lime"]), WOOD = new Set(["logs", "beams", "planks"]), COVER = new Set(["rooftile", "planks", "beams", "logs"]);
/* too much for one man on a ladder: these are handed up, or go up on the rope */
export const HEAVY = new Set(["logs", "beams", "ashlar", "iron"]);
/* does this material belong in that part of the work */
export function fits(c, g) {
  /* a turn in a workshop or a keep is a band of everything that is at that height (gangs.js): what he brings belongs to some of it */ if (c.all) return c.all.some((q) => fits(q, g));
  if (c.how === "lay" || c.name === "footing" || c.name === "chimney") return STONE.has(g);
  if (c.name === "roof" || c.name === "ridge") return COVER.has(g);
  if (c.name === "panels" || c.how === "cob") return g === "lime";
  if (c.name === "ground") return false;
  if (c.name === "joinery" || c.name === "dressing") return WOOD.has(g) || g === "iron" || g === "gold";
  return WOOD.has(g);
}
/* daub and mortar come out of the trough */
export const wet = (c) => c.name === "panels" || c.how === "cob";
/* a log is squared where it lies, and goes to the wall as a beam */
export const armful = (g) => g === "logs" ? "carrybeam" : ARMS[g] || "carrysack";
/* and which bench a piece is prepared at */
export const benchOf = (g) => WOOD.has(g) || g === "rooftile" ? "saw" : g === "lime" ? "mix" : STONE.has(g) ? "bank" : "";

/* ---------- the plan of the ground ---------- */
/* a yard's own directions (across, out) in the world, as sites.js lays its stacks */
export const onYard = (y, u, v) => [y.x + y.b * u + y.a * v, y.z - y.a * u + y.b * v];
export const faceOn = (y, du, dv) => Math.atan2(y.b * du + y.a * dv, -y.a * du + y.b * dv);
/* where a good lies: the middle of its place, and half its width and depth. Always the same for one good, so a new delivery never moves another */
export function bay(g) {
  const q = pads[g];
  if (q) { const { pitch } = gauge(g); return { u: q[0], v: q[1], w: q[2] * pitch / 2, d: q[3] * q[4] / 2 }; }
  /* the coffers for a great hall have a place to themselves, four by four, so that they are a low stack and not a tower */ if (g === "gold") return { u: .525, v: .62, w: .132, d: .112 };
  const [a, v] = lie(g, 0), [b] = lie(g, 4); return g === "food" ? null : { u: (a + b) / 2, v: v - .20, w: Math.abs(b - a) / 2 + .045, d: .155 };
}
/* and what is counted by tens lies in it five wide and three deep, so that seven hundred tiles are a low stack and not a pillar */
export const looseSlot = (g, k) => { const q = bay(g); if (g === "gold") return [q.u + (k % 4 - 1.5) * .060, q.v + (1.5 - (k >> 2) % 4) * .050, (k >> 4) * .045]; return [q.u + (k % 5 - 2) * .082, q.v + (1 - Math.floor(k / 5) % 3) * .098, Math.floor(k / 15) * .044]; };
/* where he stands to take from it (across, out), and which way he looks. The middle of the yard is full of brick, so it is taken from the open end */
function standAt(g) {
  const q = bay(g); if (!q) return [0, .60, 0, -1];
  if (g === "iron" || g === "brick" || g === "ashlar") return [q.u * .5, .565, 0, -1];
  if (pads[g]) { const s = Math.sign(q.u); return [q.u + s * (q.w + .105), q.v, -s, 0]; }
  return [q.u, q.v + q.d + .12, 0, -1];
}
/* the whole of it for one site. yard: { x, z, a, b, h (how much higher or lower than the building it lies) }; open(x, y): ground where something may be put down; built(x, y): the building's own tiles.
   Everything in it is plain numbers: it goes from the background thread to the picture and back */
export function staging(yard, need, job, open, built = () => false) {
  const S = spans(need, job), goods = {}, rects = [];
  for (const g in S) {
    const [u, v, du, dv] = standAt(g), q = bay(g); goods[g] = { span: S[g], at: onYard(yard, u, v), face: faceOn(yard, du, dv), bay: q };
    if (q) rects.push([q.u - q.w, q.v - q.d, q.u + q.w, q.v + q.d]);
  }
  /* the benches: on open ground to one side of the stacks, never on a road, never where something stands. No such ground, no benches */
  let prep = null; const tile = (u, v, is = open) => { const [x, z] = onYard(yard, u, v); return is(Math.floor(x), Math.floor(z)); };
  for (const [s, v0] of [[1, 0], [-1, 0], [1, .95], [-1, .95]]) {
    /* where the wall goes on behind them there will be a scaffold: they keep clear of it */ const v = v0 || (tile(s, -1, built) ? .34 : 0);
    if (![.90, 1.34].every((u) => [-.30, .40].every((w) => tile(u * s, v + w)))) continue;
    const at = (u, w, du, dw) => ({ at: onYard(yard, s * u, v + w), face: faceOn(yard, s * du, dw) });
    prep = { s, v, saw: at(1.00, -.10, 1, 0), bank: at(.97, .30, 1, 0), mix: at(1.24, .15, 0, 1) }; break;
  }
  if (prep) rects.push(prep.s > 0 ? [1.09, prep.v - .33, 1.23, prep.v + .13] : [-1.23, prep.v - .33, -1.09, prep.v + .13]);
  return { yard, goods, rects, prep };
}
/* is a spot of the world on ground the stacks need. grow: by how much more than that */
export function onStacks(st, x, z, grow = 0) {
  const { x: X, z: Z, a, b } = st.yard, dx = x - X, dz = z - Z, u = b * dx - a * dz, v = a * dx + b * dz;
  for (const r of st.rects) if (u > r[0] - grow && u < r[2] + grow && v > r[1] - grow && v < r[3] + grow) return true; return false;
}
/* where those wait who have nothing to build with: round the empty place, where they can see what comes. i: which of them */
export function waitAt(st, g, i) {
  const G = st.goods[g], q = G && G.bay, y = st.yard; if (!q || Math.abs(q.u) < .2 || !pads[g]) { const u = [-.20, .16, -.46, .44][i % 4]; return { at: onYard(y, u, .80 + (i % 2) * .10), face: faceOn(y, -u * .6, i % 2 ? -1 : 1), sit: false }; }
  const s = Math.sign(q.u), [u, v, du, dv] = [[q.w + .085, .02, .5, 1], [q.w + .22, -.18, .15, 1], [q.w + .24, .21, -1, -.2], [q.w + .10, q.d + .15, -.4, -1]][i % 4];
  return { at: onYard(y, q.u + s * u, q.v + v), face: faceOn(y, s * du, dv), sit: i % 4 === 0 };
}

/* The ground the stacks have to themselves, beside the place where the cart stops, so that what is on it is handed across and not thrown: off the road, off the way the cart comes, clear of the
   scaffold and of the neighbours, and where he can see it from above. yard: where the carriers stop (haul.js); way: the way they come; own, clear, other: is a spot in the building, open ground,
   in somebody else's; outer: is there anything for the third row. Where there is no such ground the stacks lie where the cart stops.
   -> [x, z, and the way out from the wall as in yard, the tiles the cart needs] */
export function groundFor(yard, way, own, clear, other, outer) {
  const [X, Z, a, b] = yard, at = (u, v) => [X + b * u + a * v, Z - a * u + b * v], last = []; let left = 2.2;
  for (let i = way.length - 1; i > 0 && left > 0; i--) { const p = way[i], q = way[i - 1], L = hyp(q[0] - p[0], q[1] - p[1]) || 1e-6; for (let s = 0; s < Math.min(L, left); s += .12) last.push([p[0] + (q[0] - p[0]) * s / L, p[1] + (q[1] - p[1]) * s / L]); left -= L; }
  if (!last.length) last.push([X, Z]); const bed = last[Math.min(last.length - 1, 5)], F = outer ? .79 : .47, stop = [...new Set(last.slice(0, 10).map(([x, z]) => Math.floor(x) + "," + Math.floor(z)))];
  /* every spot of a rectangle round (u, v), grown by g */
  const all = (u, v, g, is) => { for (let j = -.47 - g; j < F + g + .2; j += .3) for (let i = -.47 - g; i < .47 + g + .2; i += .3) if (!is(...at(u + Math.min(i, .47 + g), v + Math.min(j, F + g)))) return false; return true; };
  for (const [gap, lane] of [[.37, .15], [.10, .15], [.37, -1], [.02, -1]]) {
    let best = null, bv = 1e9; for (const v of [.65, .95, 1.3, -.45, -.98, .35]) for (const u of [0, .4, -.4, .75, -.75, 1.05, -1.05, 1.4, -1.4]) {
      if (!all(u, v, 0, clear) || !all(u, v, gap, (x, z) => !own(x, z))) continue;
      if (lane > 0 && last.some(([x, z]) => { const dx = x - X, dz = z - Z, U = b * dx - a * dz - u, W = a * dx + b * dz - v; return Math.abs(U) < .47 + lane && W > -.47 - lane && W < F + lane; })) continue;
      const [x, z] = at(u, v), c = hyp(x - bed[0], z - bed[1]) + .5 * hyp(x - X, z - Z) + (all(u, v, .3, (x, z) => !other(x, z)) ? 0 : .6) + ([.6, 1, 1.4].some((k) => own(x + k, z + k)) ? .9 : 0) + .15 * Math.max(0, 1 - Math.abs(u)); if (c < bv) { bv = c; best = [x, z, a, b, stop]; }
    }
    if (best) return best;
  }
  return yard;
}

/* ---------- what is set up on it ---------- */
const OAK = { m: M.PLANK, c: "#7a5638", ao: 1 }, PALE = { m: M.PLANK, c: "#c39a62", ao: 1 }, EARTH = { m: M.SOIL, c: "#dcbf8c", ao: 1 }, TROD = { m: M.SOIL, c: "#ffeab4", ao: 1 };
/* the ground they have walked bare, round the stacks and to the wall: an uneven patch, and crumbs of it where it frays out into the grass. w, d: half its width and depth */
export function drawTrodden(B, w, d, seed = 1) {
  const n = 26, r = (i) => { const s = Math.sin((i % n) * 12.9 + seed * 7.1) * 43758.5; return .90 + .16 * (s - Math.floor(s)); }, P = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(s), 3.2), -1 / 3.2) * r(i); return [c * w * k, .0035, s * d * k]; });
  for (let i = 0; i < n; i++) B.poly([[0, .0045, 0], P[(i + 1) % n], P[i]], TROD);
  for (let i = 0; i < n; i += 2) { const p = P[i], k = 1.05 + .10 * r(i * 5 + 3), q = .020 + .030 * (r(i * 3 + 1) - .9) / .16, O = Array.from({ length: 6 }, (_, j) => { const a = j * Math.PI / 3 + i; return [p[0] * k + Math.cos(a) * q * 1.5, .003, p[2] * k + Math.sin(a) * q]; }); B.poly(O.reverse(), TROD); }
}
/* one place, staked out before anything comes: beaten earth between boards on edge. Empty, it says what is missing. In its own middle */
export function drawBay(B, q, long) {
  const w = q.w + .026, d = q.d + .022; B.box(0, -.03, 0, w * 2, .036, d * 2, EARTH);
  for (const s of [-1, 1]) { B.box(s * w, 0, 0, .013, .022, d * 2 + .013, PALE); B.box(0, 0, s * d, w * 2, .022, .013, PALE); }
  if (long) for (const s of [-1, 1]) for (const e of [-1, 1]) B.box(s * w, 0, e * d, .017, .075, .017, { ...OAK, taper: .003 });
}
/* two trestles for timber; what is on them is what somebody is working at */
export function drawTrestles(B) {
  for (const z of [-.13, .13]) { B.bar([-.062, .094, z], [.062, .094, z], .021, PALE); for (const s of [-1, 1]) for (const e of [-1, 1]) B.bar([s * .045, .092, z], [s * .066, 0, z + e * .034], .012, OAK); }
  B.box(.02, -.012, 0, .22, .017, .38, { m: M.HAY, c: "#cdb078", ao: 1 });
}
/* a mason's block of oak, waist high to a man who kneels, with his chips round it */
export function drawBanker(B) { B.box(0, -.012, 0, .20, .016, .19, { m: M.RUBBLE, c: "#a89d88", ao: 1 }); B.box(0, 0, 0, .092, .062, .092, { ...OAK, taper: .006 }); }
/* the trough mortar and daub are mixed in, with a heap of sand beside it */
export function drawTrough(B, clay) {
  B.box(0, 0, 0, .20, .034, .13, OAK); B.box(0, .026, 0, .172, .013, .102, { m: M.PLASTER, c: clay ? "#a58a5e" : "#d2c8b2", ao: 1 });
  B.box(.02, -.010, .135, .15, .050, .085, { m: M.SOIL, c: clay ? "#8a6a42" : "#c8b383", ao: 1, taper: .034 });
}
/* the next piece for the wall, squared and dressed */
export function drawReady(B, g) {
  if (STONE.has(g)) { const c = g === "brick" ? "#b4583a" : g === "ashlar" ? "#d2c8b2" : "#c4b9a2"; for (const s of [-1, 1]) B.box(s * .024, 0, 0, .043, .030, .066, { m: g === "brick" ? M.BRICK : M.ASHLAR, c, ao: 1, taper: .001 }); }
  else if (g === "rooftile") for (let i = 0; i < 3; i++) B.box(0, i * .013, 0, .075, .012, .085, { m: M.TILE, c: tone("#94583c", .92 + i * .07), ao: 1 });
  else B.box(0, 0, 0, g === "planks" ? .046 : .026, g === "planks" ? .013 : .026, .36, { m: M.BARE, c: g === "planks" ? "#dcb67c" : "#cfa367", ao: 1 });
}
/* the same as things that move, on the rope and on the bench: [model, scale] */
export const PIECE_OF = { logs: ["ys_beam", 1.1], beams: ["ys_beam", 1.1], planks: ["yard_planks", 1.4], rooftile: ["p_rooftile", .9], stone: ["p_stone", .9], ashlar: ["yard_ashlar", 1.5], brick: ["ys_brick", 1.6], iron: ["p_iron", 1.2] };

/* ---------- the ways between them ---------- */
const R = 8; /* so many steps to a tile */
export class Ways {
  /* job: { inside, box or span, stage }; near(x, y): something else stands on that tile */
  constructor(job) {
    this.F = new Map(); /* worked out on the other thread already */ if (job.grid) { [this.x, this.z, this.w, this.d, this.B] = job.grid; return; }
    const st = job.stage, [x0, z0, x1, z1] = job.span; let a = x0, b = z0, c = x1, d = z1;
    for (const p of [...(st ? [...Object.values(st.goods).map((g) => g.at), ...(st.prep ? [st.prep.saw.at, st.prep.mix.at] : []), [st.yard.x, st.yard.z]] : []), job.yard]) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }
    this.x = Math.floor(a) - 1; this.z = Math.floor(b) - 1; this.w = (Math.ceil(c) + 1 - this.x) * R + 1; this.d = (Math.ceil(d) + 1 - this.z) * R + 1;
    /* 1: a wall or a stack. 2: the house next door. He goes round them wherever there is a way round; a yard that is being walled in all round has none, and he steps over */
    const B = this.B = new Uint8Array(this.w * this.d), far = new Set((job.near || []).map((k) => k)), m = .035, in1 = job.inside;
    for (let j = 0; j < this.d; j++) for (let i = 0; i < this.w; i++) { const x = this.x + i / R, z = this.z + j / R; if (in1(x + m, z + m) || in1(x - m, z - m) || in1(x + m, z - m) || in1(x - m, z + m) || st && onStacks(st, x, z, .035)) B[i + j * this.w] = 1; else if (far.size && far.has(Math.floor(x) + "," + Math.floor(z)) && Math.abs(fr(x) - .5) < .42 && Math.abs(fr(z) - .5) < .42) B[i + j * this.w] = 2; }
  }
  at(k) { return [this.x + (k % this.w) / R, this.z + Math.floor(k / this.w) / R]; }
  /* the open step nearest to a spot */
  key(p) {
    const { w, d, B } = this, i = clamp(Math.round((p[0] - this.x) * R), 0, w - 1), j = clamp(Math.round((p[1] - this.z) * R), 0, d - 1); let best = i + j * w, bd = 1e9; if (B[best] !== 1) return best;
    for (let r = 1; r < 7 && bd > 1e8; r++) for (let y = Math.max(0, j - r); y <= Math.min(d - 1, j + r); y++) for (let x = Math.max(0, i - r); x <= Math.min(w - 1, i + r); x++) { const k = x + y * w; if (B[k] === 1) continue; const q = [this.x + x / R, this.z + y / R], v = hyp(q[0] - p[0], q[1] - p[1]) + (this.clear(p, q, 0) ? 0 : .5); if (v < bd) { bd = v; best = k; } } return best;
  }
  /* can he walk straight from one to the other. Near his own feet and at the far end he may brush what he stands at */
  clear(a, b, strict = 1) { const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L * R * 1.6); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, s = L * i / n; const I = Math.round((x - this.x) * R), J = Math.round((z - this.z) * R); if (I < 0 || J < 0 || I >= this.w || J >= this.d) continue; const v = this.B[I + J * this.w]; if (v === 2 && strict) return false; if (v === 1 && s > .10 && L - s > .10) return false; } return true; }
  /* how to get from one spot to every other */
  flood(p) {
    const id = this.key(p); let f = this.F.get(id); if (f) return f; const { w, d, B } = this, n = w * d, from = new Int32Array(n).fill(-1), cost = new Int32Array(n).fill(1e9), rings = [[id]]; cost[id] = 0; from[id] = id;
    for (let c = 0; c < rings.length; c++) { const L = rings[c]; if (!L) continue; for (let h = 0; h < L.length; h++) { const k = L[h]; if (cost[k] !== c) continue; const x = k % w, y = (k - x) / w; for (let e = 0; e < 8; e++) { const X = x + DX[e], Y = y + DY[e]; if (X < 0 || Y < 0 || X >= w || Y >= d) continue; const q = X + Y * w, b = B[q]; if (e > 3 && (B[x + Y * w] === 1 || B[X + y * w] === 1)) continue; const v = c + (e > 3 ? 7 : 5) * (b === 1 ? 60 : b === 2 ? 7 : 1); if (v < cost[q]) { cost[q] = v; from[q] = k; (rings[v] || (rings[v] = [])).push(q); } } } rings[c] = null; }
    f = { id, from }; if (this.F.size > 60) this.F.clear(); this.F.set(id, f); return f;
  }
  /* the way from a to b as corners, a and b with it. Two that are the same way are the same way back */
  go(a, b, home = false) {
    if (hyp(a[0] - b[0], a[1] - b[1]) < .02) return [a, b]; if (this.clear(a, b)) return [a, b]; const f = this.flood(home ? b : a), goal = this.key(home ? a : b); if (f.from[goal] < 0) return [a, b];
    let L = []; for (let k = goal, n = 0; n < 9999; n++) { L.push(this.at(k)); if (k === f.id) break; k = f.from[k]; } if (!home) L.reverse(); L = [a, ...L, b];
    const o = [a]; for (let i = 0; i < L.length - 1;) { let j = i + 1; while (j + 1 < L.length && this.clear(L[i], L[j + 1])) j++; if (hyp(L[j][0] - o[o.length - 1][0], L[j][1] - o[o.length - 1][1]) > .004 || j === L.length - 1) o.push(L[j]); i = j; } return o;
  }
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
export const waysOf = (job) => { let w = HELD.get(job); if (!w) HELD.set(job, w = new Ways(job)); return w; }; const HELD = new WeakMap();

/* ---------- the builders on the screen ---------- */
const PACE = 1.25, HASTE = 1.75, LAG = 5;
const lens = (P) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); return D; };
/* one of them. p: where he is [x, height, z]; te: how far he has got with his day (in seconds of the work), which is where the work is unless something has held him up */
export class Mate {
  constructor(p, i) { Object.assign(this, { p: [...p], i, a: null, te: 0, mode: "plan", path: null, s: 0, walked: 0, load: null, still: 0, since: 0, up: null }); }
  /* sends him along P = [[x, h, z], ...], from where he is */
  send(P, mode, load = null) { this.path = [this.p.slice(), ...P]; this.D = lens(this.path); this.s = 0; this.seg = 1; this.mode = mode; this.load = load; }
  /* one step on his way. True: he is there */
  step(dt, v) {
    const { path: P, D } = this, end = D[D.length - 1], go = Math.min(end - this.s, dt * v); this.s += go; this.walked += go; let i = this.seg; while (i < P.length - 1 && D[i] < this.s) i++; this.seg = i; const a = P[i - 1], b = P[i], k = clamp((this.s - D[i - 1]) / (D[i] - D[i - 1] || 1), 0, 1), dx = b[0] - a[0], dz = b[2] - a[2], dy = b[1] - a[1];
    this.p = [a[0] + dx * k, a[1] + dy * k, a[2] + dz * k]; this.steep = Math.abs(dy) > hyp(dx, dz); if (hyp(dx, dz) > .003) this.a = Math.atan2(dx, dz) + (this.steep && dy < 0 ? PI : 0); return this.s >= end - 1e-6;
  }
  walking() { return { p: this.p, a: this.a, act: this.steep ? this.load ? 56 : 31 : this.load ? 6 : 1, walked: this.walked, climb: !!this.steep, gear: this.load ? [this.load] : null }; }
}
/* down to the ground from wherever a man is: off the platform, along to its ladder, and down it */
export function down(p, c, K) { if (p[1] < .02) return []; /* from high up on the Beacon: round to the ladders, and down those */ if (K && p[1] > .5) return [[K.at[0], p[1], K.at[1]], ...[...K.way].reverse()]; if (!c || !c.top) return [[p[0], 0, p[2]]]; const foot = [c.foot[0], 0, c.foot[1]]; return hyp(p[0] - c.top[0], p[2] - c.top[2]) < .05 || p[1] < c.top[1] - .03 ? [foot] : [c.top.slice(), foot]; }
/* all who are at one site. whereIs, day: from site.js. ctx: { t, dt, stopped, good (what is missing), rate } */
export class Mates {
  constructor() { this.L = []; }
  get size() { return this.L.length; }
  /* somebody new: from where he comes, or where he should be */
  add(p, more) { const m = Object.assign(new Mate(p, this.L.length), more); this.L.push(m); return m; }
  /* the pose of the i-th at this moment, and he has moved on to it */
  pose(job, day, m, i, o, whereIs) {
    const { t, dt, stopped } = o, W = () => waysOf(job), flat = (a, b) => W().go([a[0], a[2] ?? a[1]], b).slice(1).map((q) => [q[0], 0, q[1]]);
    const jolt = dt > 1.4 || dt < 0; /* nobody has looked for a while */
    if (jolt) { m.te = t; m.still = stopped ? 9 : 0; if (stopped && !this.holds(day, t, whereIs)) { const q = this.spot(job, o.good, i); m.p = [q.at[0], 0, q.at[1]]; m.a = q.face; m.mode = "wait"; m.since = 0; m.load = null; } else { m.mode = "plan"; } }
    /* the last stroke is finished before anybody puts his tools down */
    m.still = stopped ? m.still + dt : 0; const was = m.te; if (m.mode === "plan") { const gap = t + (stopped ? .7 : 0) - m.te, v = dt * (o.rate || 1); m.te = gap > LAG * 1.8 || gap < -LAG ? t : m.te + clamp(gap, Math.min(dt, v) * .4, Math.max(dt * 1.5, v * 1.5)); if (gap < 0 && stopped) m.te = t + .7; }
    /* he is behind with his work, and the platform he stands on is about to be struck: he leaves that piece and comes down in time */
    if (!stopped && m.mode === "plan" && m.te < t - .1 && m.p[1] > .12 && m.c && m.c.off * job.secs < t + .9 + m.p[1] * .9) { m.te = t; m.mode = "back"; m.path = null; }
    let q = whereIs(day, m.te);
    if (stopped && m.still > .7 && m.mode !== "wait" && m.mode !== "rest") {
      if (q.act === 30 && m.mode === "plan") { m.te = Math.min(m.te, t); return { ...whereIs(day, m.te), hang: 1 }; } /* a beam in the air is held up as long as it takes */
      const s = this.spot(job, o.good, i), P = down(m.p, q.c || m.c, job.climb), g = P.length ? P[P.length - 1] : m.p; m.send([...P, ...flat(g, s.at)], "wait", m.mode === "plan" ? q.gear && /^carry/.test(q.gear[0]) ? q.gear[0] : null : m.load); m.goal = s; m.c = q.c; m.since = 0;
    }
    if (m.mode === "wait") { if (stopped) { if (m.path) { if (!m.step(dt, PACE)) return m.walking(); m.path = null; m.since = 0; } m.since += dt; const s = m.goal || (m.goal = this.spot(job, o.good, i)); m.a = s.face; if (m.load) { const k = m.since / .6; if (k < 1) return { p: m.p, a: m.a, act: 57, ph: k, gear: k < .5 ? [m.load] : null }; m.load = null; } return { p: m.p, a: m.a, act: s.sit && m.since > .3 ? 10 : 59, ph: m.since, gear: null, waits: 1 }; } m.path = null; m.mode = "back"; }
    if (m.mode === "plan") { const far = hyp(q.p[0] - m.p[0], q.p[1] - m.p[1], q.p[2] - m.p[2]); if (far < .05 + 1.45 * Math.abs(m.te - was) || jolt) { m.p = q.p.slice(); if (q.a !== null && q.a !== undefined) m.a = q.a; m.c = q.c; return q; } m.mode = "back"; m.path = null; }
    /* Back to his work, where he left it. He is a little behind the work then, and makes it up by being quick (te runs after t). What he had put down he takes up again.
       When he is too far behind he leaves that piece to the others */
    if (m.mode === "back") {
      if (!stopped || m.te < t) m.te = Math.max(Math.min(m.te, t), t - LAG); q = whereIs(day, m.te); if (q.gear && /^(carry|pail)/.test(q.gear[0])) { m.te = taken(day, m.te, t - LAG * 1.6); q = whereIs(day, m.te); }
      if (q.p[1] > .12 && m.te < t && q.c && q.c.off * job.secs < t + 1.3 + q.p[1] * .9) { m.te = t; q = whereIs(day, t); } /* too late to go up there */
      if (q.p[1] > .12 && hyp(q.p[0] - m.p[0], q.p[2] - m.p[2]) > .1 && q.c && q.c.off * job.secs < t + .9 + q.p[1] * 1.8) { /* and no use either, when he would have to be down again at once: he waits for him at the foot of it */ const k = day.L.findIndex((s) => s.t1 > t && (s.w ? s.w.P.at(-1)[1] : (s.p || s.c.spot)[1]) < .05); if (k >= 0) { const s = day.L[k]; m.te = Math.min(t + LAG * .9, s.t1); q = { ...whereIs(day, s.t1), p: s.w ? s.w.P.at(-1) : s.p || s.c.spot }; } }
      if (!m.path || hyp(q.p[0] - m.to[0], q.p[1] - m.to[1], q.p[2] - m.to[2]) > .06) { const P = down(m.p, m.c, job.climb), g = P.length ? P[P.length - 1] : m.p, c = q.c; m.to = q.p.slice(); m.send(job.climb && (m.p[1] > .5 || q.p[1] > .5) ? upway(job.climb, m.p, q.p, flat).slice(1) : [...P, ...(q.p[1] > .02 && c && c.top ? [...flat(g, c.foot), ...(hyp(q.p[0] - c.top[0], q.p[2] - c.top[2]) > .05 && q.p[1] > c.top[1] - .03 ? [c.top.slice()] : []), q.p.slice()] : flat(g, [q.p[0], q.p[2]]))], "back", null); m.c = c; }
      if (!m.step(dt, HASTE)) return m.walking(); m.path = null; m.mode = "plan"; m.p = q.p.slice(); m.c = q.c; if (q.a !== null && q.a !== undefined) m.a = q.a; return q;
    }
    return { p: m.p, a: m.a, act: 59, ph: m.since, gear: null, waits: 1 };
  }
  holds(day, t, whereIs) { return whereIs(day, t).act === 30; }
  spot(job, g, i) { const st = job.stage; if (st) { const S = waitAt(st, st.goods[g] ? g : Object.keys(st.goods)[0], i); if (!job.inside(...S.at)) return S; } const y = job.yard; return { at: [y[0] + (i % 2 ? .22 : -.18) * (1 + (i >> 1)), y[1] + .12 * (i >> 1)], face: i * 1.7, sit: false }; }
}
/* the moment he took up what he is carrying at t; if that is too long ago, the moment he is rid of it */
function taken(day, t, least) { const L = day.L; let k = L.length - 1; while (k > 0 && L[k].t0 > t) k--; let a = k; while (a > 0 && L[a].kind !== "take" && (L[a].load || L[a].air)) a--; if (L[a].kind === "take" && L[a].t0 >= least) return L[a].t0; while (k < L.length - 1 && (L[k].load || L[k].air)) k++; return L[k].t0 + 1e-4; }

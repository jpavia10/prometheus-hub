/* The line of buckets as one piece of clockwork (Joseph, 30 Dec 2026: "The fire bucket chain is poorly implemented"). Nothing is drawn here and nothing of the fire's rules is here (fires.js): this says where the line
   runs, who stands where in it, what he holds and how he moves, so that a test can look at every hand of it.

   One clock beats for all of them. On every beat pails change hands, and between two beats everybody goes from where his hands were to where they have to be on the next: to his left, to his right, down to the water, up with
   a throw. What happens on the next beat is settled on this one, and where two people meet is written down once for the two of them. So two hands always meet at the pail, a pail is never in two places, and somebody who
   joins or leaves only changes where the next beats take the others: nobody is moved from his place.
   Lengths are in tiles; what is on a body is in parts of his height, as in people.js (a person is .92). */
import { isWater } from "./pieces.js";
const { PI, min, max, abs, floor, ceil, round, sign, sqrt, hypot: hyp, sin, cos, atan2, acos, asin } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v; export const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, fr = (v) => v - floor(v);
export const wrap = (a) => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
/* a longer way: he gets going, keeps his pace and comes to a stop */ const glide = (k) => { const r = .16, v = 1 / (1 - r); k = clamp(k, 0, 1); return k < r ? v * k * k / (2 * r) : k > 1 - r ? 1 - v * (1 - k) * (1 - k) / (2 * r) : v * (k - r / 2); };

/* ---------- the pose, packed into the one number that the shader gets (army-gl.js, 45, 46 and 48) ---------- */
/* 45 small steps, 46 long strides, 48 a pail swung from the right hand with the left one under it. b: how far to the side of him his hands are (radians), r: how far out, hh: how high, leg: where he is in his stride,
   sp: how far apart his hands are, tilt: how far the pail is tipped */
export const HOLD = 45, STRIDE = 46, SACK = 47, THROW = 48, SPADE = 49;
const cut = (v, a, b, n) => clamp(round((v - a) / (b - a) * n), 0, n), of = (i, a, b, n) => a + (b - a) * i / n, step16 = (leg) => ((round(leg / PI * 8) % 16) + 16) % 16;
export const pack = (act, o) => act === THROW ? cut(o.b, -1.6, 1.6, 63) + cut(o.r, .05, .50, 15) * 64 + cut(o.hh, 0, 1.1, 31) * 1024 + cut(o.tilt || 0, -.4, 2, 31) * 32768 + step16(o.leg || 0) * 1048576
  : cut(o.b, -1.6, 1.6, 127) + cut(o.r, 0, .62, 31) * 128 + cut(o.hh, 0, 1.05, 63) * 4096 + step16(o.leg || 0) * 262144 + cut(o.sp || 0, 0, 1, 3) * 4194304;
export const unpack = (act, v) => act === THROW ? { b: of(v & 63, -1.6, 1.6, 63), r: of(v >> 6 & 15, .05, .50, 15), hh: of(v >> 10 & 31, 0, 1.1, 31), tilt: of(v >> 15 & 31, -.4, 2, 31), leg: (v >> 20 & 15) * PI / 8, sp: 0 }
  : { b: of(v & 127, -1.6, 1.6, 127), r: of(v >> 7 & 31, 0, .62, 31), hh: of(v >> 12 & 63, 0, 1.05, 63), leg: (v >> 18 & 15) * PI / 8, sp: (v >> 22 & 3) / 3, tilt: 0 };
/* the joints for it, the same sums as in the shader (mythos-fort-bucketchain.test.mjs reads the shader for the numbers) */
const ss = (a, b, x) => ease((x - a) / (b - a)), rx = (p, a) => [p[0], p[1] * cos(a) - p[2] * sin(a), p[1] * sin(a) + p[2] * cos(a)], ry = (p, a) => [p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)], rz = (p, a) => [p[0] * cos(a) - p[1] * sin(a), p[0] * sin(a) + p[1] * cos(a), p[2]];
/* a pail on the ground is taken by its handle, with both hands together; one that is passed on is held by the brim, one hand on each side. grip: how far under his hands its bottom is, for pails of size 1 */
const high = (y) => ss(.40, .56, y), apart = (y) => mix(.022, .115, high(y)); export const grip = (y) => mix(.086, .055, high(y));
export const ARM = [.145, .137], FULL = .279;
/* he bends no further than he has to: his shoulders are .285 above his hips, and his arms reach .255 with both hands before him */
export const bow = (r, y) => { const h = y - .46, d = max(hyp(r, h), .03); return clamp(atan2(r, h) - acos(clamp((.0162 + d * d) / (.57 * d), -1, 1)), .04, 1.35); };
export function joints(act, v) {
  const o = unpack(act, v), tw = clamp(o.b * .92, -1.2, 1.2), drop = .17 * ss(.46, .16, o.hh), up = abs(cos(o.leg)) * .012 - drop, lean = bow(o.r * cos(o.b * .5), o.hh - up), f = [sin(o.b), 0, cos(o.b)], l = [cos(o.b), 0, -sin(o.b)], C = [f[0] * o.r, o.hh, f[2] * o.r];
  const w = mix(apart(o.hh), .23, o.sp), T = [-w, w].map((e) => [C[0] + l[0] * e, C[1], C[2] + l[2] * e]);
  return { ...o, lean, tw, up, at: T, arms: T.map((t, i) => { const s = i ? 1 : -1; let p = [t[0], t[1] - up - .46, t[2]]; p = ry(rx(p, -lean), -tw); const r = [p[0] - s * .115, p[1] + .46 - .745, p[2]], a = clamp(atan2(s * r[0], max(-r[1], .08)), -.9, .9), Y = r[1] * cos(a) - s * r[0] * sin(a), D = clamp(hyp(Y, r[2]), .05, FULL), e = acos(clamp((D * D - ARM[0] ** 2 - ARM[1] ** 2) / (2 * ARM[0] * ARM[1]), -.98, .999)); return [atan2(r[2], -Y) - atan2(ARM[1] * sin(e), ARM[0] + ARM[1] * cos(e)), a, e]; }) };
}
/* and where the two hands come to with those joints: left, right */
export function hands(act, v) { const j = joints(act, v); return j.arms.map(([a, b, e], i) => { const s = i ? 1 : -1; let p = [0, -ARM[1], 0]; p = rx(p, -e); p[1] -= ARM[0]; p = rz(rx(p, -a), s * b); p[0] += s * .115; p[1] += .745 - .46; p = rx(ry(p, j.tw), j.lean); return [p[0], p[1] + .46 + j.up, p[2]]; }); }

/* ---------- where the line runs ---------- */
/* open(X, Y): can one walk on that tile. Is there room for something r wide */
export function room(open, x, y, r) { for (let Y = floor(y - r); Y <= floor(y + r); Y++) for (let X = floor(x - r); X <= floor(x + r); X++) { if (open(X, Y)) continue; const dx = max(X - x, 0, x - X - 1), dy = max(Y - y, 0, y - Y - 1); if (dx * dx + dy * dy < r * r) return false; } return true; }
const sees = (open, a, b, r) => { const n = ceil(hyp(b[0] - a[0], b[1] - a[1]) / .12) || 1; for (let i = 0; i <= n; i++) if (!room(open, mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), r)) return false; return true; };
/* a way for something r wide, over points half a tile apart, and then pulled straight. Null: there is none */
export function findWay(open, a, b, r, wide = 9) {
  const x0 = floor(min(a[0], b[0]) - wide) * 2, y0 = floor(min(a[1], b[1]) - wide) * 2, W = ceil(max(a[0], b[0]) + wide) * 2 - x0 + 1, D = ceil(max(a[1], b[1]) + wide) * 2 - y0 + 1, N = W * D, ok = new Int8Array(N), g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), at = (n) => [(x0 + n % W) / 2, (y0 + floor(n / W)) / 2], free = (n) => { if (!ok[n]) { const p = at(n); ok[n] = room(open, p[0], p[1], r) ? 1 : 2; } return ok[n] === 1; };
  const near = (p) => { let best = -1, d = 1.6; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const X = round(p[0] * 2) + i - x0, Y = round(p[1] * 2) + j - y0; if (X < 0 || Y < 0 || X >= W || Y >= D) continue; const n = Y * W + X, q = at(n), e = hyp(q[0] - p[0], q[1] - p[1]); if (e < d && free(n) && (e < .05 || sees(open, p, q, min(r, .12)))) { d = e; best = n; } } return best; }, S = near(a), E = near(b); if (S < 0 || E < 0) return null;
  const ex = E % W, ey = floor(E / W), H = (n) => { const dx = abs(n % W - ex), dy = abs(floor(n / W) - ey); return max(dx, dy) + .414 * min(dx, dy); }, heap = [], F = []; const push = (n, f) => { let i = heap.length; heap.push(n); F.push(f); while (i) { const k = i - 1 >> 1; if (F[k] <= f) break; heap[i] = heap[k]; F[i] = F[k]; i = k; } heap[i] = n; F[i] = f; }, pop = () => { const t = heap[0], n = heap.pop(), f = F.pop(), L = heap.length; if (L) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= L) break; if (k + 1 < L && F[k + 1] < F[k]) k++; if (F[k] >= f) break; heap[i] = heap[k]; F[i] = F[k]; i = k; } heap[i] = n; F[i] = f; } return t; };
  g[S] = 0; push(S, H(S)); while (heap.length) { const n = pop(); if (done[n]) continue; done[n] = 1; if (n === E) break; const x = n % W, y = floor(n / W); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= D) continue; const m = Y * W + X; if (done[m] || !free(m)) continue; const e = g[n] + (i && j ? 1.414 : 1); if (e < g[m]) { const p = at(n), q = at(m); if (i && j && !room(open, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, r)) continue; g[m] = e; from[m] = n; push(m, e + H(m)); } } }
  if (!done[E]) return null; const P = []; for (let n = E; n >= 0; n = from[n]) P.push(at(n)); P.reverse(); P[0] = sees(open, a, P[min(1, P.length - 1)], r) ? a : P[0]; if (P[0] !== a) P.unshift(a); if (hyp(P[P.length - 1][0] - b[0], P[P.length - 1][1] - b[1]) > .05) P.push(b);
  const o = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !sees(open, P[i], P[j], r)) j--; o.push(P[j]); i = j; } return o;
}
/* no corner sharper than people can stand round */
const rounded = (open, P, r) => { const o = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], u = hyp(b[0] - a[0], b[1] - a[1]), v = hyp(c[0] - b[0], c[1] - b[1]); let k = min(.55, u * .48, v * .48), Q = null; for (; k > .08; k *= .6) { const p = [mix(b[0], a[0], k / u), mix(b[1], a[1], k / u)], q = [mix(b[0], c[0], k / v), mix(b[1], c[1], k / v)]; Q = [0, .25, .5, .75, 1].map((t) => [(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]); if (Q.every((e) => room(open, e[0], e[1], r - .06))) break; Q = null; } o.push(...(Q || [b])); } o.push(P[P.length - 1]); return o; };
const DS = .1, GAP = .20;
/* the middle of the line, a place every tenth of a tile. On one side of it the full pails go to the fire, on the other the empty ones come back; g: how far each of the two is from the middle */
export class Lane {
  constructor(P, open, wide = 2) {
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = this.L = D[D.length - 1], n = this.n = max(2, ceil(L / DS) + 1), X = this.X = new Float64Array(n), Y = this.Y = new Float64Array(n), U = this.U = new Float64Array(n), V = this.V = new Float64Array(n), G = this.G = new Float64Array(n); this.ds = L / (n - 1); let k = 1;
    for (let i = 0; i < n; i++) { const s = i * this.ds; while (k < P.length - 1 && D[k] < s) k++; const q = clamp((s - D[k - 1]) / (D[k] - D[k - 1] || 1), 0, 1); X[i] = mix(P[k - 1][0], P[k][0], q); Y[i] = mix(P[k - 1][1], P[k][1], q); }
    for (let i = 0; i < n; i++) { const a = max(0, i - wide), b = min(n - 1, i + wide), l = hyp(X[b] - X[a], Y[b] - Y[a]) || 1; U[i] = (X[b] - X[a]) / l; V[i] = (Y[b] - Y[a]) / l; let g = GAP; while (g > .03 && !(room(open, X[i] - V[i] * g, Y[i] + U[i] * g, .13) && room(open, X[i] + V[i] * g, Y[i] - U[i] * g, .13))) g -= .03; G[i] = max(0, g) * ease(i * this.ds / .55); }
    const T = Float64Array.from(G); for (let i = 0; i < n; i++) { let a = 0, m = 0; for (let j = max(0, i - 3); j <= min(n - 1, i + 3); j++) { let b = 9; for (let e = max(0, j - 3); e <= min(n - 1, j + 3); e++) b = min(b, T[e]); a += b; m++; } G[i] = min(T[i], a / m); }
  }
  /* the place s along it, `lat` of the two lanes to the side (-1 the full ones, 1 the empty ones) and `off` more tiles */
  at(s, lat, off, o) { const i = clamp(s / this.ds, 0, this.n - 1), a = min(this.n - 2, floor(i)), k = i - a, U = this.U, V = this.V; let u = mix(U[a], U[a + 1], k), v = mix(V[a], V[a + 1], k); const l = hyp(u, v) || 1; u /= l; v /= l; const e = mix(this.G[a], this.G[a + 1], k) * lat + off; o.x = mix(this.X[a], this.X[a + 1], k) - v * e; o.y = mix(this.Y[a], this.Y[a + 1], k) + u * e; o.u = u; o.v = v; return o; }
}

/* ---------- how many do what ---------- */
/* what a pail's way is worth: with whoever there is (n) over a line of that length. Two who throw when there are enough; places in the line no closer than .40; the rest take the empty pails back in a line of their own when that
   can be filled, and when it can't some run back with them: children, when there are any (kids; they aren't counted among the hands, because the rules count from fourteen up). Whoever is left over beats out the embers */
const CLOSE = .40, RUN = 1.5, BACK = 1.75, LOAD = 4;
/* the longest gap in a line. When there are too few people for the way, or it is too long, nobody stands in a line with holes in it: everybody runs with a pail of his own, from the water to the fire and back (Round) */ export const LINE = .80;
/* how many beats of a second one round takes, and so how many can run it before they stand and wait for each other at the water */ export const roundOf = (L) => ceil((L - .6) / RUN) + ceil((L - 1) / BACK) + 3;
const runners = (L, draw) => max(2, ceil(roundOf(L) / (draw > 1 ? 1 : 2)) + 1);
export function share(n, L, kids = 0) {
  const o = { draw: 0, pass: 0, toss: 0, back: 0, run: 0, kids: 0, beat: 0, carry: 0 }; if (n < 2) { o.beat = n; return o; } o.draw = 1; o.toss = n >= 8 ? 2 : 1; let rest = n - 1 - o.toss; const full = max(0, round(L / CLOSE) - 1);
  if (L > 1.6 && L / (min(rest, full) + 1) > LINE) { /* two at the water when there are enough: a full pail on every beat */ o.toss = 0; o.draw = n >= 9 ? 2 : 1; o.carry = min(n - o.draw, runners(L, o.draw)); o.beat = n - o.draw - o.carry; return o; } if (!rest) { o.kids = min(1, kids); return o; }
  if (rest - full >= max(2, ceil(L / .80))) { o.pass = full; o.back = min(rest - full, max(2, round(L / .36))); o.beat = rest - full - o.back; return o; }
  const need = ceil((2 * L / RUN + 1.5) / 2 / LOAD); o.kids = min(need, kids); o.run = o.kids ? 0 : clamp(need, 1, max(1, floor(rest * .34))); o.pass = min(rest - o.run, full); o.beat = rest - o.run - o.pass; return o;
}
/* the card says how many there are at a moment of the fire (Fires.about): n * ease((t - 5) / 9). So the r-th of n is in his place at */ export const due = (r, n) => 5 + 9 * (.5 - sin(asin(clamp(1 - 2 * (r + .5) / n, -1, 1)) / 3));

/* ---------- somebody in it ---------- */
/* what his hands do on a beat. N: he stands ready. L: takes from the one before him. R: gives to the one after him. D: at the water. T: throws. P: puts a pail down. G: picks one up. W: waits by the fire */
const BUSY = .11, /* for that part of a beat before and after it, both have their hands on the pail */ PICK = .40, LET = .88, REST = .8;
export class Hand { constructor(o) { Object.assign(this, { p: null, k: 1, role: "", hold: 0, load: 0, in: false, here: false, side: 1, leg: 0, m: 0, fr: null, to: null, via: null, done: false, sd: .5, last: 0, walked: 0, rest: 0, slots: null }, o); } }
/* pails on the ground: three to a row, two rows, and then one in the other. 0: no pail there, 1: a pail, 2: one that somebody is about to take, 3: a place that somebody is about to put one in */
export class Heap {
  constructor(s) { this.s = s; this.a = new Uint8Array(36); }
  get n() { let n = 0; for (const v of this.a) if (v === 1 || v === 2) n++; return n; }
  take() { for (let i = 35; i >= 0; i--) if (this.a[i] === 1) { this.a[i] = 2; return i; } return -1; }
  room() { for (let i = 0; i < 36; i++) if (!this.a[i]) { this.a[i] = 3; return i; } return 35; }
}
/* a pail that is passed on: how high they hold it, how far each of them stands from it along the line, and how far beside the line */
export const HIGH = .62, REACH = .345, SIDE = .16;
const A = {}, B = {}, C = {}, Q = {}, M = {};
export class Chain {
  /* o: lane, n (how many do what, share()), dip {x, y, h, ux, uy, r}: the water and the side he stands on, toss: [{x, y, ax, ay, ah}] where they throw from and at what, H(x, y) the ground */
  constructor(o) { Object.assign(this, { lane: o.lane, dip: o.dip, spots: o.toss, H: o.H || (() => 0), main: [], back: [], toss: [], run: [], t: 0, tick: 0, u: 0, spill: [], thrown: 0, dipped: 0 }); const L = this.lane.L; this.far = new Heap(max(.2, L - .30)); this.home = new Heap(min(.34, L * .4)); this.pace(o.n, true); }
  /* seconds from one beat to the next: longer where they have to run between one another */
  pace(n, first) { const L = this.lane.L, W = max(L / (n.pass + 1), n.back ? L / max(1, n.back - 1) : 0) - .18; this.n = n; this.beatLen = max(1, .42 + W / 1.15); this.lam = ease((W - .10) / .55); this.lamB = n.back ? ease((L / max(1, n.back - 1) - .26) / .55) : 0; if (first && !n.back && !n.run && !n.kids) { /* two people and nobody to run: the pails stay where they meet */ this.home = this.far; this.far.s = clamp(L / (2 * (n.pass + 1)) - .05, .2, max(.2, L - .3)); } }
  every(f) { for (const l of [this.main, this.back, this.toss, this.run]) for (const h of l) f(h); }
  /* how many pails there are, in hands and on the ground */
  pails() { let n = this.far.n + (this.home === this.far ? 0 : this.home.n); this.every((h) => { n += h.role === "run" ? h.load : h.hold ? 1 : 0; }); return n; }
  base(list, i) { const L = this.lane.L; return list === this.back ? list.length < 2 ? L / 2 : mix(L - .30, .42, i / (list.length - 1)) : L * i / this.main.length; }
  heapAt(h, i, o) { const w = this.wide || .085; /* how far from one pail to the next */ this.lane.at(h.s + (i % 3 - 1) * w, 0, ((floor(i / 3) % 2) - .5) * w, o); o.h = floor(i / 6) * .045; return o; }
  /* he takes his part. at: where in the line, for somebody who comes when it is already going */
  add(h, at) {
    const l = h.role === "back" ? this.back : h.role === "toss" ? this.toss : h.role === "run" ? this.run : this.main; let i = h.role === "draw" ? 0 : l.length; if (at !== undefined && (l === this.main || l === this.back)) { i = 0; while (i < l.length && (l === this.main ? this.base(l, i) <= at : this.base(l, i) >= at)) i++; } l.splice(i, 0, h);
    h.dir = l === this.back ? -1 : 1; h.lat = l === this.back || l === this.run ? 1 : -1; if (l === this.toss) { h.spot = this.spots[i % this.spots.length]; h.fr = h.to = this.wait(h); } else if (l === this.run) { h.dir = h.load ? -1 : 1; h.s = at ?? this.lane.L * (.35 + .3 * (i % 2)); h.aside = i % 2 ? .07 : -.07; } else { h.side = at !== undefined && i ? -l[i - 1].side : i % 2 ? 1 : -1; if (at !== undefined) h.fr = h.to = { k: "N", s: at }; } return h;
  }
  /* once everybody has his part: where each stands until it begins */ settle() { for (const l of [this.main, this.back]) l.forEach((h, i) => { if (!h.fr) h.fr = h.to = { k: "N", s: this.base(l, i) }; }); }
  drop(h) { for (const l of [this.main, this.back, this.toss, this.run]) { const i = l.indexOf(h); if (i < 0) continue; l.splice(i, 1); this.every((q) => { for (const k of ["fr", "to"]) if (q[k] && q[k].with === h) q[k] = { ...q[k], with: null }; }); for (const e of [h.fr, h.to, h.via]) if (e && e.heap && e.i >= 0) { const v = e.heap.a[e.i]; if (v === 2) e.heap.a[e.i] = 1; if (v === 3) e.heap.a[e.i] = 0; } } }
  wait(h) { const s = h.spot, l = hyp(s.x - s.ax, s.y - s.ay) || 1; return { k: "W", x: s.x + (s.x - s.ax) / l * .10, y: s.y + (s.y - s.ay) / l * .10, yaw: atan2(s.ax - s.x, s.ay - s.y) }; }
  /* to a pail on the ground, or to a free place for one, from the side where (fx, fy) is */
  grab(k, heap, i, fx, fy) { this.heapAt(heap, i, Q); const l = hyp(fx - Q.x, fy - Q.y) || 1; return { k, heap, i, x: Q.x, y: Q.y, h: Q.h, ux: (fx - Q.x) / l, uy: (fy - Q.y) / l, r: .30 }; }

  /* ---- the clock ---- */
  step(dt) { this.t += dt; let v = this.u + dt / this.beatLen, n = 0; while (v >= 1 && n++ < 40) { this.half(1); this.onBeat(); v -= 1; } this.u = v >= 1 ? 0 : v; this.half(this.u); for (const h of this.run) if (h.here) this.runner(h, dt); }
  /* what happens between two beats: a pail is picked up on the way to the water, and water leaves one */
  half(u) { for (const h of this.main) if (h.via && !h.done && u >= PICK) { h.done = true; h.hold = 2; h.via.heap.a[h.via.i] = 0; } for (const q of this.toss) if (q.to.k === "T" && !q.done && u >= LET) { q.done = true; q.hold = 2; this.thrown++; this.spill.push(q); } }
  onBeat() {
    this.tick++; const L = this.lane.L, main = this.main, back = this.back, toss = this.toss;
    /* the pails that change hands on this beat */
    const land = (h) => { const e = h.to; if (!h.in) return; if (e.k === "R" && e.with) { e.with.hold = h.hold; h.hold = 0; } else if (e.k === "D") { h.hold = 1; this.dipped++; } else if (e.k === "P") { e.heap.a[e.i] = 1; h.hold = 0; } else if (e.k === "G") { e.heap.a[e.i] = 0; h.hold = 2; } }; main.forEach(land); back.forEach(land); toss.forEach(land);
    const over = (h) => { h.leg = (h.leg + h.m) % 2; h.m = 0; h.fr = h.to; h.to = null; h.via = null; h.done = false; if (h.here) h.in = true; }; main.forEach(over); back.forEach(over); toss.forEach(over);
    /* and now what the next one brings */
    let next = null; for (const h of toss) { if (!h.in) { h.to = h.fr; continue; } const s = h.spot; h.to = h.hold === 1 ? { k: "T" } : h.hold === 2 ? this.grab("P", this.far, this.far.room(), s.x, s.y) : this.wait(h); if (h.in && !h.hold && (!next || h.last < next.last)) next = h; }
    const give = (h, n, a, b) => { const m = (a + b) / 2; h.to = { k: "R", m, with: n }; n.to = { k: "L", m }; n.last = this.tick; };
    for (let i = main.length - 1; i >= 0; i--) { const h = main[i], n = i === main.length - 1 ? next : main[i + 1]; if (!h.in) { h.to = h.fr; continue; } if (h.hold === 1 && n && n.in && !n.hold && (n === next || n.to.k === "N")) give(h, n, this.base(main, i), n === next ? L : this.base(main, i + 1)); else if (!i && h.hold !== 1) { const j = h.hold ? 0 : this.home.take(); h.to = j < 0 ? { k: "N", s: 0 } : { k: "D" }; if (!h.hold && j >= 0) { this.lane.at(max(this.home.s - .05, .1), -1, 0, A); h.via = this.grab("G", this.home, j, A.x, A.y); } } else h.to = { k: "N", s: this.base(main, i) }; }
    for (let i = back.length - 1; i >= 0; i--) { const h = back[i], n = back[i + 1]; if (!h.in) { h.to = h.fr; continue; } this.lane.at(this.base(back, i), 1, 0, A); if (h.hold && !n) h.to = this.grab("P", this.home, this.home.room(), A.x, A.y); else if (h.hold && n.in && !n.hold && n.to.k === "N") give(h, n, this.base(back, i), this.base(back, i + 1)); else { const j = !h.hold && !i ? this.far.take() : -1; h.to = j >= 0 ? this.grab("G", this.far, j, A.x, A.y) : { k: "N", s: this.base(back, i) }; } }
  }
  /* back with the empty pails, two in each hand, and up again for more. He isn't in the beat of the line, but the pails he takes and brings are the same ones */
  runner(h, dt) {
    const a = this.home.s + .02, b = this.far.s; if (h.rest > 0) { h.rest -= dt; if (!h.slots && h.rest < REST) { const heap = h.dir > 0 ? this.far : this.home; h.slots = []; for (let i = 0, n = h.dir > 0 ? LOAD : h.load; i < n; i++) { const j = h.dir > 0 ? heap.take() : heap.room(); if (j >= 0) h.slots.push(j); } if (h.dir > 0) { if (!h.slots.length) { h.slots = null; h.rest = REST + .3; return; } for (const j of h.slots) heap.a[j] = 0; h.load = h.slots.length; h.hold = 2; } } if (h.rest <= 0) { if (h.dir < 0) { for (const j of h.slots || []) this.home.a[j] = 1; h.load = 0; h.hold = 0; } h.slots = null; h.dir = -h.dir; h.rest = 0; } return; }
    const v = RUN * dt; h.s += h.dir * v; h.walked += v; if (h.dir < 0 ? h.s <= a : h.s >= b) { h.s = clamp(h.s, a, b); h.rest = REST; h.walked = round(h.walked * 15 / PI) * PI / 15; }
  }
  /* how far his i-th pail is between his hand (0) and the ground (1) */ down(h, i) { if (!h.slots) return 0; const q = 1 - h.rest / REST, k = ease((q - .30 - i * .07) / .26); return h.dir < 0 ? k : 1 - k; }

  /* ---- where he is and how he stands, for a picture ---- */
  /* one end of a beat for him: x, y, yaw, and his hands as b, r, hh; s and al when it is in the line. z: how tall he is drawn, Z: how tall people are drawn, big: how large things are drawn */
  stand(h, e, z, Z, big, o) {
    const lane = this.lane, d = h.dir || 1; o.lane = false; o.sp = 0; o.tilt = 0;
    if (e.k === "N") { lane.at(e.s, h.lat, h.side * SIDE * Z, o); o.lane = true; o.s = e.s; o.al = h.hold ? .30 : -.30; o.yaw = this.face(h, o, o.al, d); o.b = 0; o.r = h.hold ? .24 : .08; o.hh = h.hold ? .62 : .51; o.sp = h.hold ? 0 : .67; return o; }
    if (e.k === "L" || e.k === "R") { lane.at(e.m, h.role === "toss" ? -1 : h.lat, 0, M); const mx = M.x, my = M.y; if (h.role === "toss") { const t = h.spot, l = hyp(t.x - mx, t.y - my) || 1; o.x = mx + (t.x - mx) / l * .33 * Z; o.y = my + (t.y - my) / l * .33 * Z; o.yaw = atan2(mx - o.x, my - o.y); } else { o.s = e.m + REACH * Z * (e.k === "L" ? d : -d); lane.at(o.s, h.lat, h.side * SIDE * Z, o); o.lane = true; o.al = (e.k === "L" ? -1 : 1) * mix(.92, 1.20, h.role === "back" ? this.lamB : this.lam); o.yaw = this.face(h, o, o.al, d); } this.aim(o, mx, my, this.H(mx, my) + HIGH * Z, z); return o; }
    if (e.k === "D") { const w = this.dip, r = w.r + .16 * Z, q = min(r - w.in, .45 * z); o.x = w.x + w.ux * r; o.y = w.y + w.uy * r; o.yaw = atan2(-w.ux, -w.uy); this.over(o, o.x - w.ux * q, o.y - w.uy * q, w.h - .022 * big, z, big); return o; }
    if (e.k === "T") { const t = h.spot; o.x = t.x; o.y = t.y; o.yaw = atan2(t.ax - t.x, t.ay - t.y); o.b = 0; o.r = .38; o.hh = .80; o.tilt = 1.65; return o; }
    if (e.k === "W") { o.x = e.x; o.y = e.y; o.yaw = e.yaw; o.b = 0; o.r = .08; o.hh = .51; o.sp = .67; return o; }
    /* P, G: a pail on the ground, held by its handle */ o.x = e.x + e.ux * e.r * Z; o.y = e.y + e.uy * e.r * Z; o.yaw = atan2(-e.ux, -e.uy); this.over(o, e.x, e.y, this.H(e.x, e.y) + e.h, z, big); return o;
  }
  /* al: how far he has turned from looking across the line to looking along it, the way the pails go */
  face(h, o, al, d) { const c = -h.side * cos(al), s = sin(al) * d; return atan2(-o.v * c + o.u * s, o.u * c + o.v * s); }
  aim(o, x, y, hh, z) { o.b = clamp(wrap(atan2(x - o.x, y - o.y) - o.yaw), -1.5, 1.5); o.r = hyp(x - o.x, y - o.y) / z; o.hh = (hh - this.H(o.x, o.y)) / z; }
  /* the same for a pail whose bottom is to be at hh */
  over(o, x, y, hh, z, big) { this.aim(o, x, y, hh, z); const low = o.hh; let v = .4; for (let i = 0; i < 6; i++) v = low + grip(v) * big / z; o.hh = v; }
  /* between two of them, u of the way. c0, c1: how long he stays with his hands at the one and at the other; leg: where he is in his stride. o.m: how many steps it takes him */
  between(h, a, b, u, c0, c1, Z, leg, o) {
    const k = clamp((u - c0) / (1 - c0 - c1), 0, 1), W = a.lane && b.lane ? abs(b.s - a.s) : hyp(b.x - a.x, b.y - a.y), far = W > .34, go = far ? glide((k - .06) / .90) : ease((k - .04) / .92), per = (far ? 15 : 34) * .262 / Z; o.m = W < .03 ? 0 : max(1, round(W * per / PI));
    if (a.lane && b.lane) { const lam = h.role === "back" ? this.lamB : this.lam; this.lane.at(mix(a.s, b.s, go), h.lat, h.side * SIDE * Z, o); o.yaw = this.face(h, o, mix(a.al, b.al, ease((k - .02) / mix(.92, .40, lam))), h.dir || 1); } else { o.x = mix(a.x, b.x, go); o.y = mix(a.y, b.y, go); if (W > .45) { /* he looks where he is going */ const w = atan2(b.x - a.x, b.y - a.y); o.yaw = a.yaw + wrap(w - a.yaw) * ease(k / .35) + wrap(b.yaw - w) * ease((k - .65) / .35); } else o.yaw = a.yaw + wrap(b.yaw - a.yaw) * ease((k - .02) / .8); }
    const e = ease(k), mid = sin(PI * e) ** 2, full = h.hold > 0; o.b = mix(a.b, b.b, e); o.r = mix(mix(a.r, b.r, e), full ? .24 : .09, mid * .9); o.hh = mix(mix(a.hh, b.hh, e), full ? .62 : .51, mid * .9); o.sp = max(mix(a.sp, b.sp, e), full ? 0 : mid * .67); o.tilt = mix(a.tilt, b.tilt, e); o.leg = PI / 2 + PI * (leg + o.m * go); o.act = far ? STRIDE : HOLD; o.amp = far ? ease(k / .3) * ease((1 - k) / .3) : 0; return o;
  }
  /* o: x, y, h, yaw, act, b, r, hh, leg, sp, tilt */
  pose(h, z, Z, big, o) {
    const u = this.u; if (h.role === "run") return this.dash(h, z, Z, big, o); this.stand(h, h.fr, z, Z, big, A); this.stand(h, h.to, z, Z, big, B);
    const c0 = h.fr.k === "T" ? .06 : h.fr.k === "D" ? .20 : BUSY, c1 = h.to.k === "D" ? .20 : BUSY; if (h.via) { this.stand(h, h.via, z, Z, big, C); this.between(h, A, C, u / PICK, c0 / PICK, .12, Z, h.leg, o); const m = o.m; if (u >= PICK) { this.between(h, C, B, (u - PICK) / (1 - PICK), .10, c1 / (1 - PICK), Z, h.leg + m, o); h.m = m + o.m; } }
    else { if (h.to.k === "T") this.swing(h, A, B, u, Z, o); else this.between(h, A, B, u, c0, c1, Z, h.leg, o); h.m = o.m; } if (h.role === "toss") o.act = THROW; o.h = this.H(o.x, o.y); return o;
  }
  /* he comes up with it, swings it back low, and lets go */
  swing(h, a, b, u, Z, o) { this.between(h, a, b, u / .72, BUSY / .72, .02, Z, h.leg, o); const back = ease((u - .34) / .30), out = ease((u - .74) / .18); o.b = mix(o.b, 0, back); o.r = mix(mix(min(o.r, .3), .15, back), b.r, out); o.r = u < .34 ? mix(a.r, .24, ease((u - BUSY) / .2)) : o.r; o.hh = mix(mix(o.hh, .47, back), b.hh, out); o.tilt = mix(-.38 * back, b.tilt, out); return o; }
  dash(h, z, Z, big, o) {
    const q = h.rest > 0 ? clamp(1 - h.rest / REST, 0, 1) : 0, k = ease(q / .28) * ease((1 - q) / .3), turn = ease((q - .62) / .38); this.lane.at(h.s, 1, h.dir * .07, o); const x0 = o.x, y0 = o.y; if (turn) this.lane.at(h.s, 1, h.dir * .07 * (1 - 2 * turn), o); o.yaw = atan2(o.u * h.dir, o.v * h.dir); o.b = 0; o.r = .06; o.hh = .505; o.sp = 1; o.tilt = 0; o.leg = PI / 2 + h.walked * 15 * .262 / Z; o.act = STRIDE; o.amp = 1;
    if (h.rest > 0) { this.heapAt(h.dir > 0 ? this.far : this.home, 1, Q); const w = clamp(wrap(atan2(Q.x - x0, Q.y - y0) - o.yaw), -1.6, 1.6), g = PI / 2 + PI * round((o.leg - PI / 2) / PI), j = ease(q / .28); o.yaw += w * ease(q / .28) * (1 - turn) + PI * (w < 0 ? -1 : 1) * turn; o.r = mix(.06, .28, k); o.hh = mix(.505, .40, k); o.amp = 1 - (h.rest > REST ? 1 : j); if (h.rest <= REST) o.leg += (g - o.leg) * j; else o.leg = g; } o.h = this.H(o.x, o.y); return o;
  }
  /* where the pail is that he holds, its bottom: i for those a runner has more than one of. After pose() */
  pail(h, o, z, big, i, out) { const w = h.role === "run" ? .23 * (i % 2 ? 1 : -1) : 0, a = o.yaw + o.b; out.x = o.x + (sin(a) * o.r + cos(a) * w) * z; out.y = o.y + (cos(a) * o.r - sin(a) * w) * z; out.h = o.h + o.hh * z - (h.role === "run" ? .086 : grip(o.hh)) * big + (i > 1 ? .030 * big : 0); return out; }
}

/* ---------- few people, or a long way ---------- */
/* Everybody runs with his own pail. At the water one of them stands and fills: he takes the empty ones from the ground, and gives a full one to whoever is next. On one side of the way they run to the fire with full pails, throw, and
   come back on the other side with empty ones. The one at the water goes by the beat, as in the line; those who run take as many beats as it needs, and are at the water when it is their turn: whoever is early runs slower, or waits behind
   the others. h.a, h.b: the beats on which what he does now began and ends */
const HEAD = .86, /* where the first of them waits, that far from the water */ STEP = .36, /* and the next behind him */ SETTLE = .34; /* seconds in which he gets going, or stops */
/* from b to a, and when it is nearly right about always to the same side */ const about = (a) => { a = wrap(a); return a < -2.3 ? a + 2 * PI : a; }, ramped = (k, r) => { r = clamp(r, .02, .5); const v = 1 / (1 - r); k = clamp(k, 0, 1); return k < r ? v * k * k / (2 * r) : k > 1 - r ? 1 - v * (1 - k) * (1 - k) / (2 * r) : v * (k - r / 2); };
export class Round extends Chain {
  constructor(o) { super(o); this.round = true; this.line = []; this.ready = null; this.free = 1; this.plan = []; this.turn = this.spots.map(() => 0); this.home.s = min(.38, this.lane.L * .3); this.head = min(HEAD, this.lane.L * .5); }
  pace(n) { this.n = n; this.beatLen = 1; this.lam = this.lamB = 1; this.slot = n.draw > 1 ? 1 : 2; }
  pails() { let n = this.home.n; this.every((h) => { n += h.hold ? 1 : 0; }); return n; }
  /* waiting for water: the i-th of them */ queue(i) { return { k: "Q", s: min(this.head + STEP * i, this.lane.L * .8), lat: 1, d: -1 }; } /* and before the fire, about to throw */ front(i = 0) { return { k: "Q", s: max(this.lane.L - .30 - STEP * i, this.lane.L * .5), lat: -1, d: 1 }; }
  /* the first round is run by two halves of them: those who bring a full pail from home begin at the fire, the others at the water, where some have been served before the next is there */
  add(h) { h.dir = 1; h.lat = -1; if (h.role === "draw") { h.side = this.main.length ? -1 : 1; h.slide = (this.n.draw > 1 ? .07 : 0) * h.side; this.main.push(h); if (!h.fr) h.fr = h.to = { k: "N", s: 0 }; return h; } h.side = -1; h.a = h.b = this.tick; const i = this.toss.length; this.toss.push(h); if (!h.fr) h.fr = h.to = h.hold === 1 ? this.front((i >> 1) % 2) : this.queue(this.ahead(h.eta || 0)); return h; }
  settle() {}
  ahead(t) { const P = this.plan, n = P.filter((v) => v > t).length; P.push(max(ceil(t) + 1, P.length ? P[P.length - 1] + this.slot : 0)); return n; }
  drop(h) { const i = this.line.indexOf(h); if (i >= 0) this.line.splice(i, 1); if (this.ready === h) this.ready = null; super.drop(h); if (h.role !== "draw" || this.main.length) return; /* somebody else takes over at the water */ const n = this.line.find((q) => q.in && q.b <= this.tick && q.to.k === "Q"); if (n) { this.line.splice(this.line.indexOf(n), 1); this.toss.splice(this.toss.indexOf(n), 1); n.role = "draw"; n.side = 1; n.slide = 0; n.fr = n.to; this.main.push(n); } }
  /* what he does next, and for how many beats */ go(h, to, n) { h.leg = (h.leg + h.m) % 2; h.m = 0; h.fr = h.to; h.to = to; h.a = this.tick; h.b = this.tick + n; h.done = false; }
  /* back for more: when is it his turn, and where does he stand until then */
  more(h) { const from = this.lane.L, need = (s) => max(1, ceil((from - s) / BACK / this.beatLen)), a = this.tick + need(this.head), turn = max(a, this.free); this.free = turn + this.slot; h.turn = turn; this.line.push(h); if (turn - a <= max(2, (a - this.tick) * .45)) return this.go(h, this.queue(0), turn - this.tick); let i = 1; for (; i < 12; i++) { const t = this.tick + need(this.queue(i).s); if (this.line.filter((q) => q !== h && q.turn > t).length <= i) break; } this.go(h, this.queue(i), need(this.queue(i).s)); }
  onBeat() {
    this.tick++; const T = this.tick, L = this.toss;
    /* what is done with this beat */
    for (const h of L) { if (h.here && !h.in) { h.in = true; h.a = h.b = T; if (h.hold !== 1) { h.turn = max(T, this.free); this.free = h.turn + this.slot; this.line.push(h); } continue; } if (!h.in || h.b > T || h.fr === h.to) continue; const e = h.to; if (e.k === "P") { e.heap.a[e.i] = 1; h.hold = 0; } else if (e.k === "L") h.hold = 1; }
    for (const d of this.main) { const e = d.to; if (d.in) { if (e.k === "R" && e.with) d.hold = 0; else if (e.k === "D") { d.hold = 1; this.dipped++; } } d.leg = (d.leg + d.m) % 2; d.m = 0; d.fr = d.to; d.to = null; d.via = null; d.done = false; if (d.here) d.in = true; }
    /* those at the water */ const c = this.ready, m = .27; let given = false;
    for (const d of this.main) { if (!d.in) d.to = d.fr; else if (d.hold === 1) { if (!given && c && c.b <= T && !c.hold) { given = true; d.to = { k: "R", m, with: c }; this.go(c, { k: "L", m }, 1); this.ready = null; } else d.to = { k: "N", s: 0 }; } else { const j = d.hold ? 0 : this.home.take(); d.to = j < 0 ? { k: "N", s: 0 } : { k: "D" }; if (!d.hold && j >= 0) { this.lane.at(max(this.home.s - .1, .1), -.5 * d.side, 0, A); d.via = this.grab("G", this.home, j, A.x, A.y); } } }
    /* the next one puts his pail down and stands ready */ if (!this.ready && (!given || this.main.length > 1)) { const h = this.line[0]; if (h && h.in && h.b <= T && h.to.k === "Q") { this.line.shift(); if (h.turn < T) { const late = T - h.turn; for (const q of this.line) q.turn += late; this.free += late; } this.lane.at(this.home.s + .3, .6, 0, A); this.go(h, this.grab("P", this.home, this.home.room(), A.x, A.y), 1); this.ready = h; } }
    /* and the others */
    for (const h of L) {
      if (!h.in || h.b > T) continue; const k = h.to.k; if (h === this.ready) { if (k === "P") this.go(h, { k: "Q", s: this.home.s + .12, lat: .5, d: -1 }, 1); else this.rest(h); }
      else if (k === "L") { /* he has his water */ const e = this.front(); this.go(h, e, max(1, ceil((e.s - m) / RUN / this.beatLen))); }
      else if (k === "Q" && h.hold === 1) { /* at the fire: where there is room */ let b = 0; for (let i = 1; i < this.spots.length; i++) if (this.turn[i] < this.turn[b]) b = i; if (this.turn[b] <= T) { h.spot = this.spots[b]; this.turn[b] = T + 2; this.go(h, { k: "T" }, 1); } else this.rest(h); }
      else if (k === "T") this.more(h);
      else if (k === "Q") { const i = this.line.indexOf(h), e = this.queue(max(0, i)); if (i >= 0 && (e.s < h.to.s - .05 || e.s > h.to.s + .05 && this.line.some((q) => q !== h && q.to.k === "Q" && abs(q.to.s - h.to.s) < .2 && this.line.indexOf(q) < i))) this.go(h, e, max(1, ceil(abs(e.s - h.to.s) / RUN))); else this.rest(h); }
      else this.rest(h);
    }
  }
  /* he stands where he is */ rest(h) { if (h.fr !== h.to) this.go(h, h.to, 1); else { h.a = this.tick; h.b = this.tick + 1; } }
  stand(h, e, z, Z, big, o) {
    if (e.k !== "Q") { super.stand(h, e, z, Z, big, o); if (h.slide) { o.lane = false; if (e.k === "D") { o.x -= this.dip.uy * h.slide; o.y += this.dip.ux * h.slide; } else if (e.k === "N") { o.x -= o.v * h.slide; o.y += o.u * h.slide; } } return o; } this.lane.at(e.s, e.lat, 0, o); o.lane = false; o.sp = o.tilt = 0; o.s = e.s; o.yaw = atan2(o.u * e.d, o.v * e.d); o.b = 0; o.r = h.hold === 1 ? .24 : h.hold ? .17 : .08; o.hh = h.hold === 1 ? .62 : h.hold ? .54 : .51; o.sp = h.hold ? 0 : .67; return o;
  }
  pose(h, z, Z, big, o) {
    if (h.role === "draw") return super.pose(h, z, Z, big, o); const n = max(1, h.b - h.a), T = n * this.beatLen, u = clamp((this.tick + this.u - h.a) / n, 0, 1); this.stand(h, h.fr, z, Z, big, A); this.stand(h, h.to, z, Z, big, B); o.amp = 0;
    if (h.to.k === "T") { this.swing(h, A, B, u, Z, o); o.act = THROW; } else if (hyp(A.x - B.x, A.y - B.y) > .6 || n > 1 && h.fr !== h.to) this.race(h, A, B, u, T, Z, o); else this.between(h, A, B, u, h.fr.k === "T" ? .06 : BUSY, BUSY, Z, h.leg, o); h.m = o.m; o.h = this.H(o.x, o.y); return o;
  }
  /* a run along the way: off from where he stood, and to the very place where he stands next */
  race(h, a, b, u, T, Z, o) {
    const l = this.lane, sa = h.fr.k === "T" ? l.L : a.s ?? h.fr.m ?? 0, sb = b.s ?? 0, lat = h.to.lat ?? -1, d = sb > sa ? 1 : -1, W = abs(sb - sa) || .01, t = u * T, late = h.fr.k === "L" ? BUSY * this.beatLen : 0, go = ramped((t - late) / (T - late), .4 / (T - late)); l.at(sa, lat, 0, Q); const ax = a.x - Q.x, ay = a.y - Q.y; l.at(sb, lat, 0, Q); const bx = b.x - Q.x, by = b.y - Q.y, la = max(.6, 3 * hyp(ax, ay)), lb = max(.4, 3 * hyp(bx, by)), put = (g, e) => { l.at(mix(sa, sb, g), lat, 0, e); const i = 1 - ease(g * W / la), j = 1 - ease((1 - g) * W / lb); e.x += ax * i + bx * j; e.y += ay * i + by * j; };
    put(min(1, go + .02), Q); const X = Q.x, Y = Q.y; put(max(0, min(go, .98)), Q); const w = atan2(X - Q.x, Y - Q.y); put(go, o); const i = ease((t - late) / SETTLE), j = ease((T - t) / SETTLE); void d; o.yaw = a.yaw + about(w - a.yaw) * i; o.yaw += about(b.yaw - w) * (1 - j); o.m = max(1, round(W * 15 * .262 / Z / PI)); o.leg = PI / 2 + PI * (h.leg + o.m * go);
    const full = h.hold === 1, r = full ? .24 : .17, hh = (full ? .62 : .54) + .012 * sin(o.leg * 2) * i * j; o.b = mix(mix(a.b, 0, i), b.b, 1 - j); o.r = mix(mix(a.r, r, i), b.r, 1 - j); o.hh = mix(mix(a.hh, hh, i), b.hh, 1 - j); o.sp = h.hold ? 0 : mix(a.sp, .67, i); o.tilt = 0; o.amp = min(1, i * j * (full ? .85 : 1)); o.act = STRIDE; return o;
  }
}

/* ---------- the water ---------- */
const isWet = (w, x, y) => { const n = w.name(x, y); return n ? isWater(n) && n !== "bridge" : !!w.wet(x, y); };
/* The nearest place from which one can reach down to open water: a moat, a pond, a river. x, y: a tile to stand on; dx, dy: which way the water is; d: how far. Looked for once, ring by ring, and only as far out as is asked */
export function bank(w, open, cx, cy, far) {
  const X0 = floor(cx), Y0 = floor(cy); let best = null; for (let r = 0; r <= far && !(best && best.d < r - 1); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += abs(j) === r || !r ? 1 : 2 * r) { const x = X0 + i, y = Y0 + j, d = hyp(x + .5 - cx, y + .5 - cy); if (d > far || best && d >= best.d || !open(x, y)) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isWet(w, x + dx, y + dy)) { best = { x, y, dx, dy, d, name: w.name(x + dx, y + dy) || "river" }; break; } } return best;
}
/* Where they really go for water. The rules only know of wells, fountains, mills, docks and baths, and how fast a fire goes down is settled there (Fires.water); but whoever has a moat, a river or the firehouse at his door doesn't run to a
   well at the other end of the town. It is the nearest of them, when it saves at least a third of the way. Null: it is as the rules say */
export function nearer(R, F, b, w) {
  const [x, y, size] = F.middle(b), open = openOf(R), far = w ? hyp(F.middle(w)[0] - x, F.middle(w)[1] - y) * .66 : 26; let best = null, d = far; for (const q of R.w.town()) { if (q.type !== "firehouse" || q.id === b.id || R.works[q.id]) continue; const m = F.middle(q), e = hyp(m[0] - x, m[1] - y); if (e < d) { d = e; best = { id: q.id, name: "firehouse", x: m[0], y: m[1] }; } } const k = bank(R.w, open, x, y, d); if (k && k.d > size / 2) best = { ...k, bank: true }; return best;
}
/* where the pails are filled: the middle of the water (x, y), the side he stands on (ux, uy), how far out that is (r), where the water begins (in) and how high it is (h, the ground included), and where the line begins.
   A well is open to the front and the back, a fountain all round; a mill and a dock stand by water and people go down to it; anywhere else (the baths) a butt is filled at the door */
export function source(R, F, w, open, H, to) {
  const shore = ({ x, y, dx, dy }) => { const ex = x + .5 + dx * .5, ey = y + .5 + dy * .5; return { kind: "bank", x: ex + dx * .3, y: ey + dy * .3, ux: -dx, uy: -dy, r: .30, in: .12, h: min(H(ex, ey), H(ex - dx * .2, ey - dy * .2)) - .01, from: [x + .5 - dx * .1, y + .5 - dy * .1] }; }; if (w.bank) return shore(w);
  const [cx, cy, size] = F.middle(w), S = { kind: "", x: cx, y: cy, r: 0, in: 0, h: 0, ux: 0, uy: 1, from: null }, goal = atan2(to[0] - cx, to[1] - cy), sides = (L) => L.sort((a, b) => abs(wrap(a - goal)) - abs(wrap(b - goal))), clear = (a, d) => room(open, cx + sin(a) * d, cy + cos(a) * d, .2);
  if (w.type === "well" || w.type === "fountain") { const well = w.type === "well", big = size > 1, a0 = (w.rotation || (w.foot && w.foot[4]) || 0) * PI / 2, r = well ? .17 : big ? .82 : .39 + .018 * (w.level || 1), half = size / 2 + .42, A = sides(well ? [a0, a0 + PI] : Array.from({ length: 8 }, (_, i) => a0 + i * PI / 4)), a = A.find((q) => clear(q, half * (well || abs(sin(2 * q)) < .1 ? 1 : 1.3))) ?? A[0]; Object.assign(S, { kind: well ? "well" : "basin", ux: sin(a), uy: cos(a), r, in: well ? .055 : big ? .68 : r - .09, h: H(cx, cy) + (well ? .085 : big ? .15 : .10) }); const d = max(half, r + .3); S.from = [cx + S.ux * d, cy + S.uy * d]; return S; }
  if (w.type === "watermill" || w.type === "dock") { const k = bank(R.w, open, cx, cy, size / 2 + 6); if (k) return shore(k); }
  const d = R.door ? R.door(w) : [cx, cy + size / 2 + .5], l = hyp(d[0] - cx, d[1] - cy) || 1, ux = (d[0] - cx) / l, uy = (d[1] - cy) / l; return Object.assign(S, { kind: "butt", x: d[0] - ux * .18, y: d[1] - uy * .18, ux, uy, r: .075, in: 0, h: H(d[0], d[1]) + .14, from: [d[0] + ux * .3, d[1] + uy * .3] });
}
/* which way the wall that burns looks at them, and where they throw from */
function front(R, f, open) {
  const dx = f.to[0] - f.x, dy = f.to[1] - f.y, nx = abs(dx) > abs(dy) ? Math.sign(dx) : 0, ny = nx ? 0 : Math.sign(dy) || 1, px = -ny, py = nx, wall = [f.to[0] - nx * .5, f.to[1] - ny * .5], P = []; for (const e of [.27, -.27, .55, -.55, 0]) for (const d of [.44, .34]) { const x = wall[0] + px * e + nx * d, y = wall[1] + py * e + ny * d; if (P.length < 2 && room(open, x, y, .07) && !P.some((q) => hyp(q.x - x, q.y - y) < .3)) { const k = f.size * .30; P.push({ x, y, ax: wall[0] + px * e * .7 - nx * k, ay: wall[1] + py * e * .7 - ny * k }); } } if (!P.length) P.push({ x: f.to[0], y: f.to[1], ax: f.x, ay: f.y }); return { spots: P, nx, ny };
}
/* round the house, for those who beat it out: as close as they can stand and swing. Two rows when there are many */
export function ring(open, f, n) { const P = [], c = (v) => clamp(v, -f.size / 2 + .08, f.size / 2 - .08); for (const d of [.32, .62]) { const h = f.size / 2 + d, m = floor(h * 8 / .27), L = []; for (let i = 0; i < m; i++) { const q = (i + (d > .5 ? .5 : 0)) / m * 4, e = floor(q), k = (q - e - .5) * 2 * h, x = e === 0 ? k : e === 1 ? h : e === 2 ? -k : -h, y = e === 0 ? h : e === 1 ? -k : e === 2 ? -h : k; if (room(open, f.x + x, f.y + y, .08)) L.push({ x: f.x + x, y: f.y + y, yaw: atan2(c(x) - x, c(y) - y), far: d > .5, o: fr(i * .618) }); } /* spread over all four sides, however few they are */ L.sort((a, b) => a.o - b.o); P.push(...L); } return P.slice(0, n); }

/* ---------- those who come ---------- */
/* everybody who helps, from where he was to his place and, when it is out, home again */
const onWay = (w, d, o) => { const P = w.P, D = w.D; let i = 1; while (i < P.length - 1 && D[i] < d) i++; const a = P[i - 1], b = P[i], l = D[i] - D[i - 1] || 1, k = clamp((d - D[i - 1]) / l, 0, 1); o.x = mix(a[0], b[0], k); o.y = mix(a[1], b[1], k); o.yaw = atan2(b[0] - a[0], b[1] - a[1]);
  /* round a corner in a bend, and turned with it */ const e = d - D[i - 1] < D[i] - d ? i - 1 : i; if (e < 1 || e >= P.length - 1) return o; const r = min(.24, (D[e] - D[e - 1]) / 2, (D[e + 1] - D[e]) / 2), q = (d - D[e]) / r; if (!(abs(q) < 1)) return o; const p = P[e - 1], c = P[e], n = P[e + 1], t = (q + 1) / 2, u = r / (D[e] - D[e - 1]), v = r / (D[e + 1] - D[e]), y0 = atan2(c[0] - p[0], c[1] - p[1]), y1 = atan2(n[0] - c[0], n[1] - c[1]);
  o.x = c[0] + (1 - t) ** 2 * u * (p[0] - c[0]) + t * t * v * (n[0] - c[0]); o.y = c[1] + (1 - t) ** 2 * u * (p[1] - c[1]) + t * t * v * (n[1] - c[1]); o.yaw = y0 + wrap(y1 - y0) * ease(t); return o; };
const measure = (P) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D, L: D[D.length - 1] }; }, h1 = (n) => fr(sin(n * 127.1 + 3.7) * 43758.5453);
/* he runs, and slows down for the last half a tile */ const run = (p, L) => { const r = clamp(.45 / max(L, .1), .02, .5); return p <= 0 ? 0 : p >= 1 ? 1 : p < 1 - r ? p / (1 - r / 2) : 1 - (1 - p) ** 2 / (2 * r * (1 - r / 2)); };
const Z0 = .30, STOP = .55, /* a runner comes to a stop in this many seconds */ BEND = .8; /* and to set a pail down or to pick it up takes so long */
export const openOf = (R) => { const N = R.map(); return (X, Y) => { const q = R.q(X + .5, Y + .5); return q >= 0 && (N[q] === 0 || N[q] === 4); }; };
export class Brigade {
  /* o.H: how high the ground is; o.where(p): where somebody was seen last, or null; o.idle(p): nobody misses him where he is */
  constructor(R, F, f, o = {}) {
    Object.assign(this, { R, F, f, H: o.H || (() => 0), where: o.where || (() => null), idle: o.idle || (() => false), hands: [], jets: [], chain: null, over: 0, ver: R.ver, asked: 0 }); this.clock = this.now(); this.open = openOf(R); this.front = front(R, f, this.open); const w = this.from(); if (w) this.lay(w);
    const n = this.count(); this.called = n; const want = this.chain ? this.need = share(n, this.lane.L, this.young().length) : { beat: n }, roles = []; if (this.chain) { this.chain.pace(want, true); const o = want; if (o.toss) roles.push("toss"); for (let i = 0; i < o.draw; i++) roles.push("draw"); if (o.toss > 1) roles.push("toss"); for (let i = 0; i < o.pass; i++) roles.push(i % 2 ? "pass" : "pail"); /* every other one brings a full pail from home: that is as many as the line can keep moving, so it is under way as soon as they stand */ for (let i = 0; i < o.carry; i++) roles.push(i % 2 ? "fetch" : "carry"); for (let i = 0; i < o.back; i++) roles.push("back"); for (let i = 0; i < o.run; i++) roles.push("run"); } for (let i = 0; i < want.beat; i++) roles.push("beat");
    this.ring = ring(this.open, f, want.beat + 16); roles.forEach((r, i) => this.hands.push(this.make(r === "pail" ? "pass" : r === "fetch" ? "carry" : r, i, r === "pail" || r === "carry"))); for (let i = 0; i < (want.kids || 0); i++) { const h = this.make("run", this.hands.length); h.young = true; this.hands.push(h); } if (o.night > .4 && this.lane) this.lights(this.young().length - (want.kids || 0)); if (this.chain) { const C = this.chain, pass = this.hands.filter((h) => h.role === "pass").reverse(); for (const h of this.hands) if (h.role !== "pass" && h.role !== "beat" && h.role !== "lamp") { h.eta = due(h.i, n); C.add(h); } for (const h of pass) C.add(h); C.settle(); } this.enlist(this.hands); const at = this.fire(); for (const h of this.hands) h.t1 = h.young ? 9 + 1.3 * (h.i - n) : due(h.i, n); if (at > 1.5) for (const h of this.hands) if (h.t1 < at + 1) this.arrive(h);
  }
  /* the water they go to */ from() { const f = this.f, id = f.near ? f.near.bank ? "" : f.near.id : f.w; return id ? this.R.w.town().find((b) => b.id === id) : f.near || null; }
  /* his time, which stands still when his town does, and runs when it runs */ now() { return this.R.t + (this.R.acc || 0); } fire() { return this.f.t + (this.R.acc || 0); }
  lay(w) {
    const { R, f, open, H } = this, S = this.water = source(R, this.F, w, open, H, f.to), { nx, ny } = this.front, ends = [[f.to[0] + nx * .55, f.to[1] + ny * .55], [f.to[0] + nx * .15, f.to[1] + ny * .15], f.to]; let P = null; for (const r of [.44, .34, .24, .14]) { for (const e of ends) if (room(open, e[0], e[1], r)) { P = findWay(open, S.from, e, r); if (P) { P = rounded(open, P, r); break; } } if (P) break; } if (!P) P = f.P && !f.near ? f.P.map((q) => [q[0], q[1]]) : this.road(...S.from, ...f.to).P; const a = [S.x + S.ux * (S.r + .05), S.y + S.uy * (S.r + .05)]; if (hyp(P[0][0] - a[0], P[0][1] - a[1]) > .05) P.unshift(a);
    this.lane = new Lane(P, open); const n = share(this.count(), this.lane.L, this.young().length); if (n.carry) this.lane = new Lane(P, open, 6); /* who runs takes a bend wider than who stands in it */ const high = f.high || .8; for (const q of this.front.spots) q.ah = H(q.ax, q.ay) + high * .55; this.chain = new (n.carry ? Round : Chain)({ lane: this.lane, n, dip: S, toss: this.front.spots, H });
  }
  /* children who hold a lantern beside the way, where there is room: up to three. They aren't counted among the hands */
  lights(n) { const l = this.lane, had = [], most = min(n, l.L > 9 ? 3 : l.L > 3 ? 2 : 1); for (const k of [.52, .28, .78, .40, .66, .16]) { if (had.length >= most) return; if (had.some((q) => abs(q - k) * l.L < 1.6)) continue; for (const e of [.24, -.24, .16, -.16]) { const o = {}; l.at(l.L * k, sign(e), e, o); if (!room(this.open, o.x, o.y, .08)) continue; const h = this.make("lamp", this.hands.length); h.young = true; h.spot = { x: o.x, y: o.y, yaw: atan2(o.v * sign(e), -o.u * sign(e)) }; this.hands.push(h); had.push(k); break; } } }
  /* as many as the rules say there are, and no more than there are people */
  able() { const V = this.R.people; return V ? V.L.filter((p) => p.m <= 0 && V.age(p) >= 14) : null; }
  young() { const V = this.R.people; return V ? V.L.filter((p) => p.m <= 0 && V.age(p) >= 7 && V.age(p) < 14) : []; }
  count() { const L = this.able(), n = this.F.hands(); return L ? min(n, L.length) : n; }
  make(role, i, brings = role === "toss") { return new Hand({ role, i, id: this.asked++, sd: fr(i * .381 + .13), st: "wait", key: "fire" + this.asked, hold: brings ? 1 : role === "draw" || role === "back" || role === "carry" ? 2 : 0, load: role === "run" ? 3 : 0, t0: 0, t1: 0, x: 0, y: 0, yaw: 0, way: null, seen: false }); }
  /* who takes which part: the fire wardens go to the front, and for the others whoever is nearest */
  enlist(L) {
    const V = this.R.people, busy = new Set(this.hands.map((h) => h.p)), of = (l) => l.filter((p) => !busy.has(p)).map((p) => { const s = this.where(p), h = s || this.doorOf(p.h) || this.doorOf(p.w) || [this.f.x + 6 * sin(p.id), this.f.y + 6 * cos(p.id)], b = p.w && V.block(p.w); return { p, seen: !!s, x: h[0], y: h[1], warden: !!b && b.type === "firehouse", less: this.idle(p) ? 0 : 3.5 }; }), grown = V ? of(this.able()) : null, kids = V && L.some((h) => h.young) ? of(this.young()) : null, town = V ? null : this.R.w.town().filter((b) => b.type === "house" || b.type === "cottage");
    const order = ["toss", "beat", "draw", "pass", "carry", "run", "back", "lamp"]; for (const h of [...L].sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role))) { this.goal(h, A); h.gx = A.x; h.gy = A.y; h.gyaw = A.yaw; const all = h.young ? kids : grown; if (!all) { const b = town.length ? town[floor(h1(h.id) * town.length)] : null, d = b ? this.R.door(b) : [h.gx + 5 * sin(h.id), h.gy + 5 * cos(h.id)]; h.x = d[0]; h.y = d[1]; continue; } let best = null, bd = 1e9; for (const c of all) { if (!c) continue; const d = hyp(c.x - h.gx, c.y - h.gy) + c.less - (c.warden ? 200 : 0); if (d < bd) { bd = d; best = c; } } if (!best) continue; all.splice(all.indexOf(best), 1); h.p = best.p; h.warden = best.warden; h.seen = best.seen; h.x = h.ox = best.x; h.y = h.oy = best.y; h.yaw = atan2(this.f.x - h.x, this.f.y - h.y); }
  }
  doorOf(id) { const V = this.R.people, b = id && V && V.block(id); return b ? this.R.door(b) : null; }
  /* where he will stand */
  goal(h, o) { if (h.role === "beat" || h.role === "lamp") { if (!h.spot) { const taken = new Set(this.hands.map((q) => q.spot)); h.spot = this.ring.find((q) => !taken.has(q)) || { x: this.f.to[0], y: this.f.to[1], yaw: 0 }; } o.x = h.spot.x; o.y = h.spot.y; o.yaw = h.spot.yaw; return o; } if (h.role === "run") { this.chain.lane.at(h.s, 1, h.dir * .07, o); o.yaw = atan2(o.u * h.dir, o.v * h.dir); return o; } return this.chain.stand(h, h.fr, Z0, Z0, 1.15, o); }
  arrive(h) { h.st = "here"; h.here = true; h.x = h.gx; h.y = h.gy; h.since = this.clock; }
  road(ax, ay, bx, by) { const Y = this.R.haul; const w = Y ? Y.way([ax, ay], [bx, by]) : null; /* ways are remembered by the half tile: his own begins where he is and ends where he goes */ return measure([[ax, ay], ...(w ? w.P.slice(1, -1).map((p) => [p[0], p[1]]) : []), [bx, by]]); }
  /* ---- one picture's worth ---- */
  step() {
    const now = this.now(), dt = clamp(now - this.clock, 0, 30); this.clock = now; const on = !this.over && this.F.on === this.f; if (!on && !this.over) this.end(); const t = on ? this.fire() : 0, C = this.chain;
    /* one of them finds his way in a picture, and no more */ let asked = false; for (const h of this.hands) { if (h.way || h.st !== "wait" && h.st !== "go" && h.st !== "fetch") continue; if (asked) continue; asked = true; h.way = h.st === "wait" ? this.road(h.x, h.y, h.gx, h.gy) : this.road(h.x, h.y, h.tx, h.ty); const D = max(.05, h.way.L); if (h.st === "wait") { const slack = max(h.t1, t + .3), e = h.late ? .1 : .5 + .05 * h.i; h.t0 = max(e, t + .02, slack - D / 1.5); if (D / max(.05, h.t1 - h.t0) > 2.2) h.t1 = h.t0 + D / 2.2; } else { h.t0 = max(now, h.t0); h.t1 = h.t0 + D / (h.st === "fetch" ? 1.1 : h.load || h.hold ? .8 : .95); } }
    if (on) { for (const h of this.hands) if (h.st === "wait" && h.way && t >= h.t0) { h.st = "come"; h.seen = true; } for (const h of this.hands) if (h.st === "come" && t >= h.t1) { this.arrive(h); if (h.late && C && h.role !== "beat" && h.role !== "lamp") C.add(h, h.role === "run" ? h.gs : h.at); } if (C) { C.step(dt); while (C.spill.length) this.splash(C.spill.shift()); } if (now - (this.looked || 0) > 1) { this.looked = now; this.muster(t); } if (this.ver !== this.R.ver) { this.ver = this.R.ver; if (C) this.relay(); } }
    else for (const h of this.hands) if (h.st === "go" && h.way && now >= h.t1) h.st = "gone"; else if (h.st === "fetch" && h.way && now >= h.t1) { h.st = "go"; h.way = null; h.last = null; h.yaw0 = undefined; h.x = h.tx; h.y = h.ty; [h.tx, h.ty] = h.home; h.lift = now + .35; h.t0 = h.lift + BEND; } this.jets = this.jets.filter((j) => now - j.t0 < 3.2); return this.over ? this.hands.some((h) => h.st !== "gone") || now - this.over < 3 : true;
  }
  /* somebody who has gone to be a soldier, or has moved away, isn't here any more; when he rings the bell more of them come */
  muster(t) {
    const V = this.R.people, C = this.chain; if (V) for (const h of [...this.hands]) if (h.p && (h.p.m > 0 || V.stamp !== this.stamp && !V.L.includes(h.p))) { if (C) C.drop(h); this.hands.splice(this.hands.indexOf(h), 1); } this.stamp = V && V.stamp; const n = this.count(), here = this.hands.filter((h) => !h.young).length; if (n <= here || t < 1) return; let more = n - here; const L = [], put = (role, k) => { for (let i = 0; i < k; i++) { const h = this.make(role, this.hands.length); h.late = true; h.t1 = 0; this.hands.push(h); L.push(h); } more -= k; }; this.called = n;
    if (C && C.round) { const k = min(more, max(0, runners(this.lane.L, C.main.length) - C.toss.length)); put("carry", k); L.forEach((h, i) => { h.dir = 1; h.lat = -1; h.side = -1; h.fr = h.to = C.queue(C.line.length + i); h.at = 0; }); } else if (C) { const l = this.lane.L, c = this.need = { ...this.need }, free = max(0, round(l / CLOSE) - 1 - c.pass), p = min(more, free); put("pass", p); c.pass += p; if (!c.back && more >= max(2, ceil(l / .80))) { c.back = min(more, max(2, round(l / .36))); put("back", c.back); } C.pace(c); const at = L.filter((h) => h.role === "pass"), ba = L.filter((h) => h.role === "back"); at.forEach((h, i) => { h.at = l * (i + .5) / at.length; }); ba.forEach((h, i) => { h.at = mix(l - .30, .42, ba.length < 2 ? .5 : i / (ba.length - 1)); }); for (const h of [...at, ...ba]) { h.dir = h.role === "back" ? -1 : 1; h.lat = -h.dir; h.side = h.id % 2 ? 1 : -1; h.fr = h.to = { k: "N", s: h.at }; } } if (more > 0) put("beat", more); this.enlist(L);
  }
  /* something was built or taken down: is the line still on open ground? If it isn't it is laid again, and they walk over */
  relay() { const l = this.lane, w = this.from(); this.open = openOf(this.R); for (let i = 6; i < l.n; i += 2) if (!room(this.open, l.X[i], l.Y[i], .12)) { if (!w) return; const C = this.chain, old = l; const n = this.need; for (const h of this.hands) if (h.st === "here") h.from = this.at(h, {}); this.lay(w); const D = this.chain; this.chain = C; C.lane = this.lane; C.dip = D.dip; const k = this.lane.L / old.L; C.far.s = max(.2, this.lane.L - .30); C.pace(n); C.every((h) => { for (const e of [h.fr, h.to]) if (e) { if (e.s !== undefined) e.s *= k; if (e.m !== undefined) e.m *= k; } if (h.s !== undefined) h.s *= k; }); for (const h of this.hands) if (h.st === "here") { const q = this.at(h, {}); h.off = [h.from.x - q.x, h.from.y - q.y, this.clock, hyp(h.from.x - q.x, h.from.y - q.y) / 1.2 + .3]; } return; } }
  splash(h) { const o = this.at(h, {}); this.jets.push({ x: o.x + sin(o.yaw) * o.r * Z0, y: o.y + cos(o.yaw) * o.r * Z0, h: this.H(o.x, o.y) + .80 * Z0, ax: h.spot.ax, ay: h.spot.ay, ah: h.spot.ah, t0: this.clock, sd: h1(this.chain.thrown), T: .62 + .10 * hyp(h.spot.ax - o.x, h.spot.ay - o.y) }); if (this.jets.length > 6) this.jets.shift(); }
  /* It is out. Whoever runs slows down, whoever holds a pail sets it down; they get their breath back, some cheer; then each takes his own pail along and goes home, and a few fetch those that stand about in heaps */
  end() {
    this.over = this.clock; const C = this.chain, now = this.clock; for (const h of this.hands) {
      if (h.st === "wait" && !h.seen) { h.st = "gone"; continue; } const was = h.st, o = this.at(h, {}); h.last = { ...o, hh: o.hh ?? .51, r: o.r ?? .08, b: o.b || 0 }; let vx = 0, vy = 0; { const dt = .04, k = this.before(h, dt); if (k) { vx = (o.x - k.x) / dt; vy = (o.y - k.y) / dt; const v = hyp(vx, vy); if (v > 2) { vx *= 2 / v; vy *= 2 / v; } } }
      if (hyp(vx, vy) < .25 || !room(this.open, o.x + vx * STOP / 2, o.y + vy * STOP / 2, .06)) vx = vy = 0; h.v = [vx, vy]; h.st = "go"; h.way = null; h.x = o.x + vx * STOP / 2; h.y = o.y + vy * STOP / 2; h.yaw = o.yaw; if (h.role === "run") h.hold = h.load ? 2 : 0;
      h.cheer = was === "here" && !h.hold && h1(h.id + 9) < .75; if (h.role !== "run" && h.hold) { h.put = now + STOP + .15 + .5 * h1(h.id + 2); h.lift = h.put + 2.4 + 2.6 * h1(h.id + 5); h.t0 = h.lift + BEND; h.pl = [h.x + sin(h.yaw) * .30 * Z0, h.y + cos(h.yaw) * .30 * Z0]; } else h.t0 = now + (was === "come" ? STOP + .1 : 1.2 + 3 * h1(h.id + 5));
      const d = this.doorOf(h.p && h.p.h) || this.doorOf(h.p && h.p.w) || (h.ox !== undefined ? [h.ox, h.oy] : [h.x + 5 * sin(h.id), h.y + 5 * cos(h.id)]); h.tx = d[0]; h.ty = d[1]; }
    if (C) for (const heap of new Set([C.far, C.home])) { for (let i = 0; i < 36; i++) heap.a[i] = heap.a[i] === 1 || heap.a[i] === 2 ? 1 : 0; C.heapAt(heap, 1, Q); const L = this.hands.filter((h) => h.st === "go" && !h.hold && !h.load && h.role !== "beat" && h.role !== "lamp" && !h.slots).sort((a, b) => hyp(a.x - Q.x, a.y - Q.y) - hyp(b.x - Q.x, b.y - Q.y)); for (const h of L) { if (!heap.n) break; h.slots = []; h.heap = heap; for (let i = 0; i < LOAD; i++) { const j = heap.take(); if (j >= 0) h.slots.push(j); } for (const j of h.slots) heap.a[j] = 0; h.role = "run"; h.cheer = false; h.load = h.slots.length; h.hold = 2; h.st = "fetch"; h.lift = 1e9; h.t0 = now + STOP + .3 * h1(h.id); C.heapAt(heap, h.slots[0], Q); const l = hyp(h.x - Q.x, h.y - Q.y) || 1; h.home = [h.tx, h.ty]; h.tx = Q.x + (h.x - Q.x) / l * .30 * Z0; h.ty = Q.y + (h.y - Q.y) / l * .30 * Z0; } }
  }
  /* where he was a moment ago, to know how fast he was going */
  before(h, dt) { const C = this.chain; if (h.st === "come") { const o = {}, f = this.fire() - dt; if (!h.way || f < h.t0) return null; onWay(h.way, h.way.L * run(clamp((f - h.t0) / (h.t1 - h.t0), 0, 1), h.way.L), o); return o; } if (h.st !== "here" || !C || h.role === "beat" || h.role === "lamp") return null; const o = {}; if (h.role === "run") { if (h.rest > 0) return null; const s = h.s; h.s -= h.dir * RUN * dt; C.dash(h, Z0, Z0, 1.15, o); h.s = s; return o; } const u = C.u, d = dt / C.beatLen; if (u < d) return null; C.u = u - d; C.pose(h, Z0, Z0, 1.15, o); C.u = u; C.pose(h, Z0, Z0, 1.15, {}); return o; }
  /* where he is now: x, y, h, yaw, act and how he stands. A picture asks for z (how tall he is), Z and big; without them he is of the common size */
  at(h, o, z = Z0, Z = Z0, big = 1.15) {
    const now = this.clock, H = this.H; o.tilt = 0; o.sp = 0; o.cheer = false; if (h.st === "here") { if (h.role === "lamp") { const s = h.spot; o.x = s.x; o.y = s.y; o.yaw = s.yaw; o.h = H(o.x, o.y); o.act = 0; } else if (h.role === "beat") { const s = h.spot; o.x = s.x; o.y = s.y; o.yaw = s.yaw; o.h = H(o.x, o.y); o.act = s.far ? SPADE : SACK; o.leg = 0; o.t = (now / 1.7 + h1(h.id)) * 2 * PI; } else { this.chain.pose(h, z, Z, big, o); if (h.off) { const k = (now - h.off[2]) / h.off[3]; if (k >= 1) h.off = null; else { const e = 1 - ease(k); o.x += h.off[0] * e; o.y += h.off[1] * e; } } } h.x = o.x; h.y = o.y; h.yaw = o.yaw; return o; }
    const run_ = h.role === "run", empty = h.st === "fetch"; o.x = h.x; o.y = h.y; o.yaw = h.yaw; o.b = 0; o.r = run_ ? .06 : h.hold === 1 ? .24 : h.hold ? .17 : .08; o.hh = run_ ? .505 : h.hold === 1 ? .62 : h.hold ? .54 : .51; o.sp = run_ ? 1 : h.hold ? 0 : .67; o.act = 0; o.leg = PI / 2; o.amp = 0; o.down = false; let going = 0;
    if (h.st === "come" || (h.st === "go" || empty) && h.way && now >= h.t0) { const t = h.st === "come" ? this.fire() : now, p = clamp((t - h.t0) / (h.t1 - h.t0), 0, 1), d = h.way.L * (h.st === "go" ? p : run(p, h.way.L)), from = h.yaw0 ?? (h.yaw0 = h.yaw); onWay(h.way, d, o); const w = o.yaw; if (h.st === "come") { const left = h.t1 - t; o.yaw = left < .35 ? w + wrap(h.gyaw - w) * ease(1 - left / .35) : w; } o.yaw = from + wrap(o.yaw - from) * ease((t - h.t0) / .3); going = 1; o.leg = PI / 2 + d * 16 * .262 / Z; o.amp = ease((t - h.t0) / .3) * (h.st === "go" ? .5 : ease((h.t1 - t) / .3)); h.x = o.x; h.y = o.y; h.yaw = o.yaw; }
    else if (h.st === "go" || empty) { h.yaw0 = undefined; const e = now - this.over, l = h.last; if (l && l.b !== undefined) { if (e < STOP && (h.v[0] || h.v[1])) { /* he runs out */ const k = e / STOP, q = (1 - k) * (1 - k); o.x -= h.v[0] * STOP / 2 * q; o.y -= h.v[1] * STOP / 2 * q; const w = hyp(...h.v) * STOP / 2 * 16 * .262 / Z, g = l.leg || 0, end = PI / 2 + PI * max(ceil((g - PI / 2) / PI), round((g + w - PI / 2) / PI)); o.leg = g + (end - g) * (1 - q); o.amp = (l.amp ?? 1) * (1 - k); going = 2; } if (e < .5) { const k = ease(e / .5); o.b = mix(l.b, 0, k); o.r = mix(l.r, o.r, k); o.hh = mix(l.hh, o.hh, k); o.sp = mix(l.sp || 0, o.sp, k); } } }
    o.going = going; o.h = H(o.x, o.y); o.cheer = !going && !!h.cheer && now - this.over > .6;
    /* down to the ground and up again: once to set his pail there, once to take it */
    if (!going && h.st === "go" && h.lift) { const bend = (t) => { const k = (now - t) / BEND; return k <= 0 || k >= 1 ? 0 : k < .55 ? ease(k / .55) : 1 - ease((k - .55) / .45); }, k = run_ ? bend(h.lift) : max(bend(h.put), bend(h.lift)); if (!run_) o.down = now >= h.put + .55 * BEND && now < h.lift + .55 * BEND; if (o.down) { o.r = mix(.08, o.r, k); o.hh = mix(.51, o.hh, k); o.sp = .67 * (1 - ease(k * 2)); } if (k > 0) { if (run_) { o.r = mix(o.r, .28, k); o.hh = mix(o.hh, .40, k); } else { const [r, hh, b] = [o.r, o.hh, o.b]; this.chain.over(o, h.pl[0], h.pl[1], H(...h.pl), z, big); o.r = mix(r, o.r, k); o.hh = mix(hh, o.hh, k); o.b = mix(b, o.b, k); } } }
    return o;
  }
}

/* Who is on a field and where each of them has got to (Joseph, 30 Dec 2026: "Lack of farming animations tied to real production"). The field itself is in fields.js: what is done
   there, how far it is and why it stands still. Nothing here changes it. From what it says this works out, picture by picture, the people of each round of work (a gang): they come
   out of a door in time, walk to where the work begins, keep up with its real edge, finish the row and go home, while the next ones come on.
   Everybody has a way laid out once, from the door over the rows and back to it, and only how far along it he is changes: so nobody can jump. No drawing here: farmhands.js. */
import { CROPS, TAKES, SEND, strips } from "./fields.js"; import { isSurface } from "./pieces.js"; import { CUT } from "./fieldkit.js"; import { PIECE } from "./goods.js";
const PI = Math.PI, fr = (v) => v - Math.floor(v), h1 = (n) => fr(Math.sin(n * 127.1 + 11.7) * 43758.5453), clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
const wrap = (a) => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
/* what is being done, in one word: exactly the state's own stage, and why nobody is at it */
export const WORKING = { plough: "ploughing", sow: "sowing", grow: "tending", reap: "reaping", rest: "grazing" };
export const NIGHT = .8, WET = .55;
export function why(F, f, night = 0, still = 0) { if (f.dormant) return "winter"; if (night > NIGHT && f.ph === "grow") return "night"; if (f.ph === "reap" && still > 1.4) return "full"; return ""; }
export const stageOf = (f) => WORKING[f.ph];
/* how many there are of each: those who do the work are as many as the state sends out; the others follow what those have really done */
export function handsOf(f, ph = f.ph, crop = f.crop) {
  const n = f.tiles.length, m = SEND[ph] ? SEND[ph](n) : 0; if (ph === "plough") return { plough: m }; if (ph === "sow") return { sow: m, harrow: m }; if (ph === "grow") return { weed: n < 10 ? 1 : Math.min(4, 1 + Math.ceil(n * .035)), check: 1 };
  if (ph === "reap") return { mow: m, bind: crop === "greens" ? 0 : Math.min(4, Math.ceil(m / 2)), carry: clamp(Math.ceil(n / 10), 1, 4) }; return { sheep: Math.min(9, 2 + Math.floor(n * .14)), herd: 1 };
}

/* ---------- a way ---------- */
export class Way {
  constructor(P) { const Q = []; for (const p of P) { const q = Q[Q.length - 1]; if (!q || hyp(p[0] - q[0], p[1] - q[1]) > 1e-4) Q.push(p); } if (Q.length < 2) Q.push([Q[0][0] + .01, Q[0][1]]); const n = this.n = Q.length; this.X = new Float64Array(n); this.Z = new Float64Array(n); this.D = new Float64Array(n); this.A = new Float64Array(n); for (let i = 0; i < n; i++) { this.X[i] = Q[i][0]; this.Z[i] = Q[i][1]; if (i) { const a = Q[i][0] - Q[i - 1][0], b = Q[i][1] - Q[i - 1][1]; this.D[i] = this.D[i - 1] + hyp(a, b); this.A[i - 1] = Math.atan2(a, b); } } this.A[n - 1] = this.A[n - 2]; this.L = this.D[n - 1]; }
  /* where that is, d along it. o keeps the stretch it was on, so there is nothing to look for in the next picture */
  at(d, o) { const D = this.D, n = this.n - 2; let i = o.i | 0; if (i > n) i = n; while (i < n && D[i + 1] <= d) i++; while (i > 0 && D[i] > d) i--; o.i = i; const k = (d - D[i]) / (D[i + 1] - D[i]); o.x = this.X[i] + (this.X[i + 1] - this.X[i]) * k; o.z = this.Z[i] + (this.Z[i + 1] - this.Z[i]) * k; o.a = this.A[i]; return o; }
}
/* the way of one of n over the whole field, band by band as the state counts it, with a proper turn on the headland; and how far along it he is at each step of the plan.
   o.nest: the outermost of one band is the innermost of the next, so that teams wheel inside one another. When there are fewer rows left than hands, they share them */
export function lane(p, dir, r, o = {}) {
  const key = r + (o.nest ? "n" : "") + (o.half ? "h" : ""), kept = p.lanes || (p.lanes = new Map()); if (kept.has(key)) return kept.get(key); const P = [], N = p.S.length, from = new Float64Array(N), span = new Float64Array(N), turn = new Uint8Array(N), own = new Uint8Array(N); let L = 0, last = null, band = 0, arc = 0;
  const add = (a, c) => { const q = dir ? [c, a] : [a, c], e = P[P.length - 1]; if (e) L += hyp(q[0] - e[0], q[1] - e[1]); if (!e || hyp(q[0] - e[0], q[1] - e[1]) > 1e-4) P.push(q); };
  for (let i = 0; i < N; i++) {
    const s = p.S[i]; if (s.turn) { band++; turn[i] = 1; arc = i + 1; continue; } const m = s.R.length, q0 = r % m, share = Math.floor(r / m), of = Math.floor((p.n - 1 - q0) / m) + 1; let q = o.nest && band % 2 ? m - 1 - q0 : q0, row = s.R[q]; own[i] = !share && s.T.some((t) => t[1 - dir] === row) ? 1 : 0; if (!s.T.some((t) => t[1 - dir] === row)) row = s.T.reduce((b, t) => Math.abs(t[1 - dir] - row) < Math.abs(b - row) ? t[1 - dir] : b, 1e9);
    const c = row + .5 + (of > 1 ? (share - (of - 1) / 2) * .76 / of : 0) + (o.half && s.R.includes(row + 1) ? .5 : 0), a0 = s.a + .5 - .5 * s.s, a1 = s.a + .5 + .5 * s.s;
    if (!last) add(a0, c); else if (arc) { from[arc - 1] = L; const e = last.a, w = last.s, R = Math.abs(c - last.c) / 2, B = Math.min(o.bulge ?? .3, Math.max(.12, R)); for (let k = 1; k <= 12; k++) { const u = k / 12, g = PI * u; add(e + (a0 - e) * u + Math.sin(g) * B * w, last.c + (c - last.c) * (1 - Math.cos(g)) / 2); } span[arc - 1] = L - from[arc - 1]; arc = 0; }
    from[i] = L; if (last && Math.abs(c - last.c) > .01 && !turn[i - 1]) add(a0 + .3 * s.s, c); add(a1, c); span[i] = L - from[i]; last = { a: a1, c, s: s.s };
  }
  const v = { P, from, span, turn, own, L }; kept.set(key, v); return v;
}
/* reapers don't go level: the first of them leads, and each of the others is a step behind his neighbour, so that nobody walks into a blade. How far the one in row q of m is before (or
   behind) the middle of the line, in tiles. As many are before it as behind, so what is cut is what the state says; and the line is straight again at both ends of the row */
export const slant = (q, m) => (m < 2 ? 0 : (.5 - q / (m - 1)) * Math.min(.72, .15 * (m - 1)));
function ends(p) { if (p.ends) return p.ends; const E = []; let a = 0; p.S.forEach((s, i) => { if (s.turn || !i) a = s.turn ? i + 1 : 0; if (s.turn) { E[i] = null; return; } const last = p.S[i + 1] && !p.S[i + 1].turn ? 0 : 1; E[i] = [p.S[a].a, 0]; if (last) for (let k = a; k <= i; k++) E[k][1] = s.a; }); return (p.ends = E); }
export function ahead(p, i, k, q) { const s = p.S[i], e = ends(p)[i]; if (!e) return 0; const pos = s.s * (s.a - e[0]) + k, all = s.s * (e[1] - e[0]) + 1; return slant(q, s.R.length) * clamp(Math.min(pos, all - pos) / 1.7, 0, 1); }
/* how much of that tile is cut, 0 to 1, with the line of reapers as it really goes */
export function cut(F, f, t) { const n = F.now(f), d = F.done(f, t); if (f.ph !== "reap" || !n || n.s.turn) return d; const q = n.s.R.indexOf(t[1 - f.dir]); return q < 0 ? d : clamp(n.s.s * (n.s.a - t[f.dir]) + n.k + ahead(n.p, n.i, n.k, q), 0, 1); }
/* how far along his way the edge of the work is, t of the plan being done */
export function reach(p, v, t, o) { const S = p.S; if (t >= p.W - 1e-9) return v.L; let i = o.j | 0; if (i >= S.length || S[i].at > t) i = 0; while (i < S.length - 1 && S[i].at + S[i].w <= t) i++; o.j = i; return v.from[i] + clamp((t - S[i].at) / S[i].w, 0, 1) * v.span[i]; }
/* once round the field, a hand's breadth outside it: for whoever looks how the corn is coming on */
export function round(f) { const d = f.dir, R = new Map(); for (const t of f.tiles) { const c = t[1 - d], a = t[d], e = R.get(c); if (e) { e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], a); } else R.set(c, [a, a]); } const K = [...R.keys()].sort((a, b) => a - b), q = (a, c) => (d ? [c, a] : [a, c]), P = [], e = .14; const lo = K[0], hi = K[K.length - 1]; P.push(q(R.get(lo)[0], lo - e)); P.push(q(R.get(lo)[1] + 1, lo - e)); for (const c of K) { P.push(q(R.get(c)[1] + 1 + e, c + .1)); P.push(q(R.get(c)[1] + 1 + e, c + .9)); } P.push(q(R.get(hi)[1] + 1, hi + 1 + e)); P.push(q(R.get(hi)[0], hi + 1 + e)); for (const c of K.slice().reverse()) { P.push(q(R.get(c)[0] - e, c + .9)); P.push(q(R.get(c)[0] - e, c + .1)); } return P; }

/* ---------- the way home ---------- */
const DOORS = new Set(["cottage", "house", "roundhouse", "townhouse", "manor", "stable", "granary", "inn", "windmill", "bakery"]), BARN = new Set(["stable", "sty", "dairy", "granary"]), OUT = 14, FAR = 30;
/* every way from the field to the nearest door, worked out in one go over the ground round it. Not through standing corn when there is a way about it */
export function homeward(F, f, standing, beasts, far = OUT) {
  const R = F.R || {}, x0 = f.x0 - far, y0 = f.y0 - far, w = f.w + 2 * far, d = f.d + 2 * far, n = w * d, C = new Float64Array(n).fill(1e9), up = new Int32Array(n).fill(-1), root = new Map(), nav = R.open && R.q, heap = [], put = (c, k) => { let i = heap.length; heap.push([c, k]); while (i) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } }, take = () => { const t = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= heap[i][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } return t; };
  const own = new Uint8Array(n), costs = new Float64Array(n); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const X = x0 + i, Y = y0 + j, k = j * w + i, g = F.at(X, Y); own[k] = g === f ? 1 : 0; costs[k] = g === f ? standing ? 7 : 1.05 : nav && !((q) => q >= 0 && R.open(q, 0))(R.q(X + .5, Y + .5)) ? 0 : g ? 3 : R.w.paved && R.w.paved(X + .5, Y + .5) ? .8 : 1; }
  if (R.door) for (const b of R.w.town()) { if (isSurface(b.type) || !DOORS.has(b.type) && !BARN.has(b.type) || b.x < x0 || b.y < y0 || b.x >= x0 + w || b.y >= y0 + d) continue; const p = R.door(b), i = Math.floor(p[0]) - x0, j = Math.floor(p[1]) - y0; if (i < 0 || j < 0 || i >= w || j >= d) continue; const k = j * w + i, c = beasts ? BARN.has(b.type) ? 0 : 9 : b.type === "stable" ? 5 : 0; if (!costs[k] || own[k] || C[k] <= c) continue; C[k] = c; root.set(k, p); put(c, k); }
  /* nobody lives near: look further off. And from a field in the wilds they go off over the land until they are out of sight */
  if (!root.size && R.door && far < FAR) return homeward(F, f, standing, beasts, FAR); if (!root.size) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { if (i && j && i < w - 1 && j < d - 1) continue; const k = j * w + i; if (!costs[k] || own[k]) continue; C[k] = 0; root.set(k, [x0 + i + .5, y0 + j + .5]); put(0, k); }
  while (heap.length) { const [c, k] = take(); if (c > C[k]) continue; const i = k % w, j = k / w | 0; for (let e = 0; e < 8; e++) { const a = e < 4 ? [1, -1, 0, 0][e] : e & 1 ? 1 : -1, b = e < 4 ? [0, 0, 1, -1][e] : e < 6 ? 1 : -1, X = i + a, Y = j + b; if (X < 0 || Y < 0 || X >= w || Y >= d) continue; const q = Y * w + X; if (!costs[q] || e > 3 && (!costs[j * w + X] || !costs[Y * w + i])) continue; const v = c + (costs[k] + costs[q]) / 2 * (e < 4 ? 1 : 1.4142); if (v < C[q]) { C[q] = v; up[q] = k; root.delete(q); put(v, q); } } }
  return { some: root.size > 0,
    /* from there to the door: the corners taken wide, as people do */
    path(x, z) { let i = clamp(Math.floor(x) - x0, 0, w - 1), j = clamp(Math.floor(z) - y0, 0, d - 1), k = j * w + i; if (C[k] > 1e8) { let best = 1e9; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = i + a, Y = j + b; if (X < 0 || Y < 0 || X >= w || Y >= d) continue; const q = Y * w + X; if (C[q] < 1e8 && a * a + b * b < best) { best = a * a + b * b; k = q; } } if (best > 1e8) return null; } const P = [[x, z]]; for (let e = up[k], c = k, g = 0; g < 400; g++) { if (e < 0) { const p = root.get(c); if (p) P.push([p[0], p[1]]); break; } P.push([x0 + e % w + .5, y0 + (e / w | 0) + .5]); c = e; e = up[e]; }
      const S = P.filter((p, q) => !q || q === P.length - 1 || Math.abs((p[0] - P[q - 1][0]) * (P[q + 1][1] - p[1]) - (p[1] - P[q - 1][1]) * (P[q + 1][0] - p[0])) > 1e-6), W = [S[0]]; for (let q = 1; q < S.length - 1; q++) { const [a, b, c] = [S[q - 1], S[q], S[q + 1]], e = Math.min(.45, .45 / (hyp(a[0] - b[0], a[1] - b[1]) || 1)), g = Math.min(.45, .45 / (hyp(c[0] - b[0], c[1] - b[1]) || 1)), A = [b[0] + (a[0] - b[0]) * e, b[1] + (a[1] - b[1]) * e], B = [b[0] + (c[0] - b[0]) * g, b[1] + (c[1] - b[1]) * g]; W.push(A, [(A[0] + B[0]) / 4 + b[0] / 2, (A[1] + B[1]) / 4 + b[1] / 2], B); } W.push(S[S.length - 1]); return W; } };
}

/* ---------- the sheaves that stand on the cut part ---------- each is ten of what the yard has been given, no more and no less (goods.js, PIECE): what still stands out here is taken off the pile at the edge (harvest.js) */
export function shocks(F, f, p, crop) {
  const w = CROPS[crop].ware ? F.wares({ ...f, crop }) : null, per = w ? Object.values(w).reduce((a, v) => a + v, 0) : F.yield(f, f.soil, crop), d = f.dir, C = [], kept = new Map(); let band = 0;
  p.S.forEach((s, i) => { if (s.turn) { band++; return; } const m = s.R.length, along = Math.floor((s.s > 0 ? s.a : -s.a) / 2); s.T.forEach((t) => { const q = Math.floor(s.R.indexOf(t[1 - d]) / 2), key = band + "," + q + "," + along; let c = kept.get(key); if (!c) { kept.set(key, c = { n: 0, a: 0, c: 0, at: 0, m }); C.push(c); } c.n++; c.a += t[d] + .5; c.c += t[1 - d] + .5; c.at = s.at + s.w; }); });
  C.sort((a, b) => a.at - b.at); const X = [], Z = [], A = [], at = [], cell = []; let sum = 0, n = 0; C.forEach((c, j) => { sum += c.n * per; const to = Math.floor(sum / PIECE + 1e-6), k0 = n, all = to - k0, x = c.a / c.n, z = c.c / c.n; for (; n < to; n++) { const k = n - k0, st = Math.floor(k / 6), of = Math.ceil(all / 6), inn = Math.min(6, all - st * 6), g = (k % 6) / inn * 2 * PI + h1(j) * 2, off = (st - (of - 1) / 2) * .52 + (h1(j * 3.7) - .5) * .16, cz = z + (h1(j * 5.1) - .5) * .12; X.push(d ? cz : x + off); Z.push(d ? x + off : cz); A.push(g); at.push(c.at + (k + 1) / all * Math.min(1.2, c.n * .5)); cell.push(j * 4 + st); } });
  return { n, X: Float64Array.from(X), Z: Float64Array.from(Z), A: Float64Array.from(A), at: Float64Array.from(at), cell: Int32Array.from(cell), gone: new Uint8Array(n), took: new Uint8Array(n), ord: Int32Array.from({ length: n }, (_, i) => i), per };
}

/* ---------- one of them ---------- */
const PACE = { plough: [.62, 1.0], sow: [.80, 1.3], harrow: [.80, 1.2], weed: [.70, .9], check: [.55, .7], mow: [.85, 1.35], bind: [.85, 1.35], carry: [.92, 1.2], herd: [.62, .8], sheep: [.62, .8] };
/* which of the field's people that is. The same person does it every time, and nobody has to be in two places when one round of work runs into the next */
const SEAT = { mow: 0, sow: 3, weed: 7, bind: 7, carry: 11, harrow: 11, plough: 15, check: 15, herd: 18, sheep: 40 };
/* how far before him what he cuts with takes hold, in his own heights */
const REACH = { scythe: .80, sickle: .55, hand: .55, basket: .50 }, EDGE = { plough: 1, sow: 1, mow: 1, harrow: 1 };
/* the way home is worked out for one round of work in a picture, however many fields he looks at */
let spent = -1; const afford = (t) => t === spent ? false : (spent = t, true);
class Hand {
  constructor(role, r) { this.role = role; this.r = r; this.seat = SEAT[role] + r; this.sd = fr(this.seat * .377 + .13); this.st = "home"; this.D = this.v = this.off = this.ent = this.end = this.lag = 0; this.x = this.z = this.a = 0; this.act = -1; this.far = 0; this.gone = 0; this.side = 0; this.ph = this.sd * 6; this.gait = 0; this.idle = 0; this.o = { i: 0, j: 0, x: 0, z: 0, a: 0 }; this.w0 = role === "weed" ? .12 : role === "check" ? .64 : 0; this.w1 = role === "weed" ? .62 : role === "check" ? .97 : 2; this.full = this.job = this.tm = this.li = 0; this.leg = null; this.ff = 0; this.to1 = undefined; this.haul = 0; this.yd = null; this.got = []; this.fol = [0, 1, 2, 3].map(() => ({ i: 0, x: 0, z: 0, a: 0, h: null })); }
}

/* ---------- one round of work, and everybody in it ---------- */
export class Gang {
  constructor(C, ph, crop, wait) {
    const { F, f } = C, N = handsOf(f, ph, crop), m = SEND[ph] ? SEND[ph](f.tiles.length) : 0; this.C = C; this.ph = ph; this.crop = crop; this.wait = wait; this.over = this.quit = this.off = false; this.t = this.g = this.still = this.since = this.ts = this.rate = this.lull = 0; this.was = null; this.home = null; this.p = m ? { n: m, ...strips(f.tiles, f.dir, m) } : ph === "grow" ? { n: N.weed, ...strips(f.tiles, f.dir, N.weed) } : null; this.W = m ? this.p.W : CROPS[crop].grow; this.H = [];
    if (ph === "reap") { this.sh = shocks(F, f, this.p, crop); this.up = this.in = this.next = 0; this.keep = 6; this.order(); } for (const role in N) for (let r = 0; r < N[role]; r++) { const h = new Hand(role, r); h.v0 = this.line(h); this.H.push(h); } this.see();
  }
  /* his line of work over the field */
  line(h) {
    const { f } = this.C, r = h.role, d = f.dir; if (r === "plough") return lane(this.p, d, h.r, { nest: 1, bulge: .45 }); if (r === "sow" || r === "harrow") return lane(this.p, d, h.r, { nest: 1, bulge: .38 }); if (r === "mow" || r === "weed") return lane(this.p, d, h.r); if (r === "bind") return lane(this.p, d, Math.min(this.p.n - 1, h.r * 2), { half: 1 });
    if (r === "check") { const P = round(f); return { P, L: new Way(P).L }; } const y = this.yard(h.r); return { P: [y, [y[0] + .02, y[1]]], L: .02 };
  }
  /* his whole way: from the door to where he takes it up, d0 along his line, and over the rest of it. come: false when he is there already */
  lay(h, d0, come) {
    const v = h.v0, P = []; let ent = 0; if (d0 > 0) { const w = v.way || (v.way = new Way(v.P)), o = { i: 0 }; d0 = Math.min(d0, v.L - .01); w.at(d0, o); P.push([o.x, o.z]); for (let i = o.i + 1; i < w.n; i++) P.push([w.X[i], w.Z[i]]); } else { d0 = 0; P.push(...v.P); }
    if (come) { const q = this.home.path(P[0][0], P[0][1]); if (q) { q.reverse(); for (let i = 1; i < q.length; i++) ent += hyp(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); P.unshift(...q.slice(0, -1)); } } h.way = new Way(P); h.ent = ent; h.off = ent - d0; h.end = h.off + v.L; h.o.i = 0; h.D = come ? 0 : ent; h.v = 0; h.job = h.full = 0; for (const e of h.fol) { e.i = 0; e.h = null; }
  }
  yard(k) { const { F, f } = this.C, y = F.yard ? F.yard(f) : [f.x0 + .5, f.y0 + .5], cx = f.x0 + f.w / 2 - y[0], cz = f.y0 + f.d / 2 - y[1], l = hyp(cx, cz) || 1, s = (k % 5 - (k < 3 ? 1 : 2)) * .30, o = .56 + Math.floor(k / 5) * .24; return [y[0] + cx / l * o - cz / l * s, y[1] + cz / l * o + cx / l * s]; }
  /* how far the state is, and how long it still has: before it begins that is less than nothing */
  see(lead = 0, dt = 0) {
    const { f, F } = this.C, k = clamp(F.R.work || 0, .25, 1), T = TAKES[this.ph], m = T ? this.p.n : 0; this.dur = T ? this.W * T / m / k : this.W * 60; if (this.over) { this.since += dt; this.t = this.W + (T ? this.since * m * k / T : 0); this.g = 3; this.still = 0; this.ts = this.t; return; } if (this.wait) { this.t = this.ts = 0; this.g = -lead / this.dur; return; }
    /* the state moves on five times a second and the picture sixty: between two steps he goes on at the pace of the last ones */
    this.lull += dt; const on = this.was === null ? 0 : f.t - this.was; if (Math.abs(on) > 1e-7) { const r = on / Math.max(this.lull, .02); this.rate = this.rate > 0 ? this.rate + (r - this.rate) * .4 : r; this.still = this.lull = 0; } else { this.still += dt; if (this.lull > .5) this.rate = 0; } this.was = f.t; this.t = f.t; this.ts = T ? Math.min(this.W, f.t + Math.min(this.lull, .3) * Math.max(0, this.rate)) : f.t; this.g = f.t / this.W;
  }
  /* how far along his line he should be */
  want(h) {
    const v = h.v0, r = h.role; if (this.wait || r === "carry" || r === "sheep" || r === "herd") return 0; if (r === "weed" || r === "check") { const e = clamp((this.g - h.w0) / (h.w1 - h.w0), 0, 1) * v.L, q = r === "weed" ? .34 : 2.6; /* the women hoe one behind the other, each on her own rows, so that they are not all at the turn at once */ return clamp(Math.floor((e - (r === "weed" ? h.r * 1.3 : 0)) / q) * q, 0, v.L); }
    const e = reach(this.p, v, this.ts, h.o); if (this.ts >= this.W) return v.L; const j = h.o.j, P = this.p.S[j], m = P.R.length, more = Math.floor(h.r / m); /* more hands than rows: one behind the other */
    return clamp(r === "bind" ? Math.floor((e - 1.25) / .8) * .8 : r === "harrow" ? e - 1.7 : r === "mow" ? e + ahead(this.p, j, clamp((this.ts - P.at) / P.w, 0, 1), h.r % m) - this.C.size * REACH[CUT[this.crop].tool || "hand"] - more * .34 : r === "plough" ? e - more * 1.1 : e - more * .5, 0, v.L);
  }
  turning(h) { const v = h.v0, d = h.D - h.off; for (let i = h.o.j; i >= 0 && i > h.o.j - 3; i--) if (v.turn[i] && d >= v.from[i] && d <= v.from[i] + v.span[i]) return true; return false; }
  /* he has just turned to this field: everybody is where the work is */
  settle() { for (const h of this.H) { if (this.off || this.wait || this.g < h.w0 || this.g >= h.w1) { h.st = this.g >= h.w1 ? "gone" : "home"; continue; } this.lay(h, this.want(h), false); this.stand(h); h.snap = 1; } if (this.sh) { while (this.up < this.sh.n && this.sh.at[this.up] <= this.t - this.behind()) this.up++; this.clear(this.up - 24); } }
  clear(n) { const sh = this.sh; for (let i = this.next; i < sh.n && this.in < n; i++) { const k = sh.ord[i]; if (k < this.up && !sh.took[k]) { sh.took[k] = sh.gone[k] = 1; this.in++; } } }
  /* the next one to be carried in: standing, and nobody on his way to it. -1: none just now. cell: from that stook only */
  claim(cell = -1) { const sh = this.sh, O = sh.ord; while (this.next < sh.n && sh.took[O[this.next]]) this.next++; for (let i = this.next; i < sh.n; i++) { const k = O[i]; if (k < this.up && !sh.took[k] && (cell < 0 || sh.cell[k] === cell)) { sh.took[k] = 1; return k; } if (cell >= 0 && i > this.next + 40) break; } return -1; }
  /* what the plough comes to first is taken in first */
  order() { const { f } = this.C, sh = this.sh, S = strips(f.tiles, f.dir, SEND.plough(f.tiles.length)).S, R = new Map(), at = new Map(); for (const s of S) if (s.T) for (const t of s.T) R.set(t[0] + "," + t[1], s.at); for (let i = 0; i < sh.n; i++) at.set(sh.cell[i], Math.min(at.get(sh.cell[i]) ?? 1e9, R.get(Math.floor(sh.X[i]) + "," + Math.floor(sh.Z[i])) ?? 1e9)); sh.ord.sort((a, b) => at.get(sh.cell[a]) - at.get(sh.cell[b]) || sh.cell[a] - sh.cell[b] || a - b); }
  behind() { const h = this.H[0]; return this.crop === "greens" ? .4 : 1.1 * this.p.S[Math.min(this.p.S.length - 1, h.o.j)].R.length; }
  stand(h) { h.st = "on"; h.way.at(h.D, h.o); h.x = h.o.x; h.z = h.o.z; h.a = h.o.a; h.act = -1; h.gait = 0; }
  /* from wherever he is, home by the way he can go. A team needs room to come round, so it leaves from where its beasts are */
  leave(h, t) {
    if (!this.home) { if (!afford(t)) return; this.look(); } const P = []; let D = 0; if (!h.job) { const lead = h.role === "plough" || h.role === "harrow" ? 1.4 : 0; for (let b = -2.4; b <= lead + .01; b += .7) { const d = Math.abs(b) < .36 ? h.D : h.D + b; if (d < 0) continue; h.way.at(d, h.o); const e = P[P.length - 1]; if (e && d <= h.D + 1e-9) D += hyp(h.o.x - e[0], h.o.z - e[1]); P.push([h.o.x, h.o.z]); } } if (!P.length) P.push([h.x, h.z]);
    const e = P[P.length - 1], go = this.home.path(e[0], e[1]); if (go) P.push(...go.slice(1)); h.way = new Way(P); h.D = Math.min(D, h.way.L); h.st = "out"; h.o.i = 0; for (const q of h.fol) q.i = 0; h.job = h.full = 0; h.door = !!go; h.tm = 6;
  }
  look() { const C = this.C, { F, f } = C, stands = this.ph === "grow" || this.ph === "reap" && !this.over, beasts = this.ph === "plough" || this.ph === "sow" || this.ph === "rest", k = (stands ? 1 : 0) + (beasts ? 2 : 0), v = F.ver + "/" + ((F.R && F.R.ver) || 0) + "/" + C.is; /* it stays what it is until something is built */ if (C.waysOf !== v) { C.waysOf = v; C.ways = []; } this.home = C.ways[k] || (C.ways[k] = homeward(F, f, stands, beasts)); }
  /* that much further along */
  walk(h, to, dt, edge = false) { const [a, b] = PACE[h.role], gap = to - h.D, cap = gap > .7 && h.st === "on" && !this.wait ? b : a; /* whoever keeps up with the edge goes at its pace, and not after it */ if (edge && dt > 0) { const q = h.to1 === undefined ? 0 : clamp((to - h.to1) / dt, 0, b); h.ff += (q - h.ff) * Math.min(1, dt * 4); h.to1 = to; } else { h.ff = 0; h.to1 = undefined; }
    const slack = h.ff * .12, want = gap <= 1e-4 - slack ? 0 : Math.min(Math.max(cap, h.ff), h.ff + Math.max(gap, -slack) / .42); h.v += (want - h.v) * Math.min(1, dt * 7); const s = Math.max(0, Math.min(gap + slack, h.v * dt)); h.D += s; h.gone += s; h.lag = gap - s; return s; }
  /* straight across to a place on the open field */
  cross(h, x, z, dt, v) { const a = x - h.x, b = z - h.z, d = hyp(a, b), want = d < .012 ? 0 : Math.min(v, d / .28 + .06); h.v += (want - h.v) * Math.min(1, dt * 7); const s = d < .012 ? 0 : Math.min(d, h.v * dt); if (s > 0) { h.x += a / d * s; h.z += b / d * s; h.to = Math.atan2(a, b); } h.lag = d - s; return s; }
  step(dt, t, size) {
    const sh = this.sh; let busy = 0; if (sh) { const b = this.t - this.behind(); while (this.up < sh.n && sh.at[this.up] <= b) this.up++; if (this.over && this.off) this.clear(sh.n); }
    for (const h of this.H) {
      const shut = this.quit || this.over || this.g >= h.w1; if (h.st === "gone") { if (shut || this.off) continue; h.st = "home"; }
      if (h.st === "home") { if (shut) { h.st = "gone"; continue; } if (this.off) continue; busy++; const lead = (h.w0 - this.g) * this.dur; if (lead > 40) continue; if (!this.home) { if (!afford(t)) continue; this.look(); } const d = this.want(h); if (!h.way || Math.abs(d - (h.ent - h.off)) > .5) this.lay(h, d, true); if (lead > h.ent / PACE[h.role][0] + 1.2 + h.r * .5) continue; h.D = 0; this.stand(h); }
      busy++; const helps = this.ph === "reap" && (h.role === "mow" || h.role === "bind"); let s = 0, to = h.a; /* no room at the edge until the haulers have been: those who bind lend a hand with what lies about, and the reapers rest */ if (h.role === "bind" && !h.haul && h.st === "on" && !this.wait && !this.over && this.still > 2.5 && this.up - this.in > 4 && h.D >= h.ent + .3 && h.lag < .05) { h.haul = 2; h.job = 5; h.yd = this.yard(3 + h.seat); h.v = 0; }
      let free = h.role === "carry" || h.role === "sheep" || h.haul;
      if (h.st === "on" && (shut || this.off)) {
        if (free) { if (!h.full && h.job !== 4 && (this.quit || this.off || h.role === "sheep" || (h.job < 1 || h.job > 4) && !this.left())) this.leave(h, t); }
        else if (h.role === "herd" || this.ph === "grow" || this.quit || this.off) this.leave(h, t);
        else if (h.D >= h.end - .06) { /* the last of it is cut: the reapers and the binders carry too, and the field is soon clear for the plough */ if (helps && this.left()) { h.haul = 1; h.job = 5; h.yd = this.yard(3 + h.seat); h.v = 0; free = true; } else this.leave(h, t); }
      }
      if (h.st === "out") { s = this.walk(h, h.way.L + .5, dt); h.D = Math.min(h.D, h.way.L); if (h.D >= h.way.L - .03 && (h.door || (h.tm -= dt) < 0)) { h.st = "gone"; h.way = null; continue; } h.way.at(h.D, h.o); h.x = h.o.x; h.z = h.o.z; to = h.o.a; this.pose(h, s, dt, t, size, h.D < h.way.L ? "go" : "sit"); }
      else if (h.haul === 2 && h.job === 5 && !this.over && (this.still < 1.4 || !this.left() && this.in >= this.up)) { /* there is room again: back to his row */ const o = h.fol[0]; h.way.at(h.D, o); s = this.cross(h, o.x, o.z, dt, PACE.carry[1]); to = h.to ?? h.a; this.pose(h, s, dt, t, size, "free"); if (h.lag < .02) { h.haul = h.job = 0; h.v = 0; } }
      else if (free && !this.wait && (h.job || h.D >= h.ent - .03)) { s = h.role === "sheep" ? this.graze(h, dt, t) : this.carry(h, dt); to = h.to ?? h.a; this.pose(h, s, dt, t, size, "free"); }
      else { s = this.walk(h, h.off + this.want(h), dt, !!EDGE[h.role] && h.D >= h.ent - .02); h.way.at(h.D, h.o); h.x = h.o.x; h.z = h.o.z; to = h.o.a; if (h.role === "check" && h.v < .03) to = this.inward(h); this.pose(h, s, dt, t, size, h.D < h.ent - .02 ? "go" : "work"); }
      h.side = clamp(h.side + (h.st === "out" || h.D < h.ent - .5 ? .7 : -1.4) * dt, 0, 1); const q = wrap(to - h.a); h.a = wrap(h.a + clamp(q * Math.min(1, dt * 9), -7 * dt, 7 * dt));
    }
    this.done = !busy;
  }
  inward(h) { const { f } = this.C, a = f.x0 + f.w / 2 - h.x, b = f.y0 + f.d / 2 - h.z; return Math.abs(a) / f.w > Math.abs(b) / f.d ? a > 0 ? PI / 2 : -PI / 2 : b > 0 ? 0 : PI; }
  /* sheaves nobody has gone for yet, those about to be bound among them */
  left() { const sh = this.sh; while (this.next < sh.n && sh.took[sh.ord[this.next]]) this.next++; return this.next < sh.n; }
  /* a few sheaves at a time, from the row that was cut first, to the pile at the edge where the haulers fetch them. job: 1 out for them, 2 taking them up, 3 on the way with them, 4 setting them down, 5 nothing to fetch just now */
  carry(h, dt) {
    const sh = this.sh; if (!h.job) h.job = 5; if (h.job === 5) { /* some of it stays standing in its stooks while they reap, as long as there is enough at the edge for the haulers */ const k = this.off || !this.over && this.still < 1.4 && this.up - this.in <= this.keep ? -1 : this.claim(); if (k >= 0) { h.at = k; h.got.length = 0; h.got.push(k); /* from the same stook: three while they reap, as many as he can hold when the plough waits */ for (let q; h.got.length < (this.over ? 5 : 3) && (q = this.claim(sh.cell[k])) >= 0;) h.got.push(q); h.job = 1; h.leg = this.about(h, sh.X[h.at], sh.Z[h.at]); h.li = 0; } const y = h.yd || h.v0.P[0]; return this.cross(h, y[0], y[1], dt, PACE.carry[0]); }
    if (h.job === 1 || h.job === 3) { const p = h.leg[h.li], last = h.li === h.leg.length - 1, d = hyp(p[0] - h.x, p[1] - h.z); if (d < (last ? h.job === 1 ? .12 : .03 : .16)) { if (last) h.tm = h.job++ === 1 ? .85 : .6; else h.li++; } return this.cross(h, p[0], p[1], dt, PACE.carry[h.job === 1 ? 1 : 0]); }
    h.v = 0; h.tm -= dt; if (h.tm > 0) return 0; if (h.job === 2) { for (const i of h.got) sh.gone[i] = 1; h.full = h.got.length; const y = h.yd || h.v0.P[0]; h.leg = this.about(h, y[0], y[1]); h.li = 0; h.job = 3; } else { this.in += h.full; h.full = 0; h.job = 5; } return 0;
  }
  /* the way there, round what still stands */
  about(h, x, z) { const { F, f } = this.C, to = [x, z], n = Math.ceil(hyp(x - h.x, z - h.z) * 1.5); let over = 0; if (!this.over) for (let i = 1; i < n; i++) { const X = Math.floor(h.x + (x - h.x) * i / n), Z = Math.floor(h.z + (z - h.z) * i / n); if (F.at(X, Z) === f && F.done(f, [X, Z]) < .5) over++; } if (over < 2) return [to]; const s = this.p.S[Math.min(this.p.S.length - 1, this.H[0].o.j)], d = f.dir, lo = d ? f.y0 : f.x0, e = s.s > 0 ? lo - .22 : lo + (d ? f.d : f.w) + .22; return d ? [[h.x, e], [x, e], to] : [[e, h.z], [e, z], to]; }
  /* a sheep: where the clock says it grazes (farmhands.js gives the place), and there on its own legs */
  graze(h, dt, t) { const w = this.C.flock(h.r, t); h.job = 1; h.gz = null; if (!w) return 0; if (h.snap) { h.snap = 0; h.x = w.x; h.z = w.y; h.a = w.a; } const s = this.cross(h, w.x, w.y, dt, .7); if (h.lag < .02) { h.to = w.a; h.gz = w; } return s; }
  /* a pose that is held, once the step he is in is done */
  hold(h, to, dt) { if (h.act === to) return; if (h.gait) { const q = Math.ceil(h.ph / PI - .02) * PI; h.ph = Math.min(q, h.ph + 9 * dt); if (h.ph < q - 1e-3) return; } h.act = to; h.gait = 0; h.ph = h.sd * 40; }
  /* a pose that goes with his steps, and one that goes with the clock */
  pace(h, to, s, size) { if (!h.gait) h.ph = Math.ceil(h.ph / PI) * PI; h.act = to; h.gait = 1; h.ph += s * 6.9 / size; }
  beat(h, to, w, dt) { if (h.act !== to) { h.act = to; h.ph = to === 52 ? 0 : h.sd * 6; h.gait = 0; } h.ph += w * dt; }
  /* what his body does. how: on his way, at his work, over the field on his own, or sitting where the way ends */
  pose(h, s, dt, t, size, how) {
    const r = h.haul ? "carry" : h.role, moving = dt > 0 ? s / dt > .035 : h.idle === 0 && h.gait > 0, tool = CUT[this.crop].tool, long = r === "weed" || r === "mow" && tool === "scythe"; h.idle = moving ? 0 : h.idle + dt;
    if (r === "sheep") { h.ph += s * 30; h.act = moving ? 13 : h.gz ? h.gz.act : 17; return; } if (how === "sit") return this.hold(h, 10, dt);
    if (r === "plough") { if (moving || h.act < 0) return this.pace(h, 19, s, size); const q = fr(h.ph / PI - .5); if (q > .03) h.ph += Math.min(5 * dt, (1 - q) * PI); return; }
    if (how === "work" && r === "sow" && moving) return this.pace(h, 18, s, size);
    if (r === "mow" && how === "work") { h.far = h.far ? h.lag > .25 : h.lag > .8; if (!h.far && !this.wait && this.still < 1.4 && h.idle < 1.2 && !this.turning(h)) return this.beat(h, long ? 17 : 54, long ? 3.5 : 3.1, dt); }
    if (moving) return this.pace(h, h.full || r === "mow" && tool === "basket" ? 6 : r === "herd" ? 25 : long ? 53 : 1, s, size);
    if (how === "work" && !this.wait) { if (r === "weed" && (h.idle > .12 || h.act === 5)) return this.beat(h, 5, 2.3, dt); if (r === "bind" && h.D > h.ent + .2 && h.lag < .05 && this.still < 3 && h.idle > .08) return this.beat(h, 52, 3.6, dt); if (r === "check" && fr(t / 9 + h.sd) < .55 && h.idle > .4) return this.beat(h, 54, 1.0, dt); } if (how === "free" && (h.job === 2 || h.job === 4)) return this.beat(h, 52, h.job === 2 ? 7.4 : 6, dt);
    if (r === "mow" && long && !h.gait && !this.wait && fr(t / 23 + h.r * .37) < .5) return this.beat(h, 51, 5.2, dt); this.hold(h, long ? 50 : 0, dt);
  }
}

/* ---------- everybody on one field ---------- */
export class Crew {
  constructor(F, f) { this.F = F; this.f = f; this.L = []; this.now = this.next = null; this.t = undefined; this.size = .3; this.why = ""; this.due = 0; this.n = { s: 0, ph: "", crop: "" }; this.flock = () => null; }
  sig() { const f = this.f; this.ver = this.F.ver; return `${f.id}/${f.tiles.length}/${f.w}/${f.d}/${f.dir}`; }
  open(ph, crop, wait) { const g = new Gang(this, ph, crop, wait); this.L.push(g); return g; }
  /* what comes after this, as the state will have it, and in how many seconds. The harvest waits as long as there is no room for it */
  after() {
    const F = this.F, f = this.f, n = this.n, k = clamp(F.R.work || 0, .25, 1), T = TAKES[f.ph]; n.crop = f.crop; if (T) { n.s = (this.now.W - f.t) * T / this.now.p.n / k; if (f.ph === "plough") n.ph = "sow"; else if (f.ph === "sow") n.ph = "grow"; else { if (this.now.still > 1.4) n.s += 60; n.crop = F.after({ turn: f.turn, want: f.want, crop: f.crop, soil: clamp(f.soil + CROPS[f.crop].soil, 0, 1) }); n.ph = n.crop === "rest" ? "rest" : "plough"; } return n; }
    n.s = (CROPS[f.crop].grow - f.t) * 60 / (f.ph === "grow" ? 1 + .34 * (F.R.rain || 0) : 1); if (f.ph === "grow") n.ph = "reap"; else { n.ph = f.want === "rest" ? "" : "plough"; n.crop = f.want; } return n;
  }
  /* t: the clock of the picture. night: how dark, 0 to 1. rain. size: how large a man is drawn */
  tick(t, night = 0, rain = 0, size = .3) {
    const F = this.F, f = this.f, g0 = this.now; let dt = this.t === undefined ? 0 : t - this.t; const long = this.t === undefined || dt > 1.5 || dt < -1; if (dt < 0) dt = 0; this.t = t; this.size = size; let fresh = long; if (this.ver !== F.ver) { const s = this.sig(); if (s !== this.is) fresh = true; this.is = s; }
    if (g0 && g0.ph === f.ph && g0.crop === f.crop && g0.was !== null && (f.ph !== "rest" && f.t < g0.was - 1e-6 || Math.abs(f.t - g0.was) * (TAKES[f.ph] ? 1 / g0.p.n : 8) > 5)) fresh = true; dt = Math.min(dt, .25);
    const idle = f.dormant && f.ph !== "reap" && f.ph !== "rest" ? "winter" : night > NIGHT && f.ph === "grow" ? "night" : ""; if (fresh) { this.L.length = 0; this.now = this.next = null; }
    if (this.now && (this.now.ph !== f.ph || this.now.crop !== f.crop)) { const g = this.now, n = this.next; g.over = true; if (g.g < .9) g.quit = true; this.now = this.next = null; if (n) { if (n.ph === f.ph && n.crop === f.crop) { n.wait = false; this.now = n; } else n.quit = n.over = true; } this.due = 0; }
    if (!this.now) this.now = this.open(f.ph, f.crop, false); this.now.see(0, dt);
    if (this.due <= t || this.due > t + 1) { this.due = t + .25; const n = this.after(); if (this.next && (n.ph !== this.next.ph || n.crop !== this.next.crop)) { this.next.quit = this.next.over = true; this.next = null; } if (!this.next && n.ph && n.s < 45) this.next = this.open(n.ph, n.crop, true); } else this.n.s -= dt; if (this.next) this.next.see(this.n.s, 0);
    this.why = idle || (f.ph === "reap" && this.now.still > 1.4 ? "full" : ""); for (const g of this.L) { g.off = !!(night > NIGHT && g.ph === "grow" || f.dormant && g.ph !== "reap" && g.ph !== "rest" || rain > WET && g.ph === "grow"); if (g !== this.now && g !== this.next) g.see(0, dt); }
    if (fresh) { this.now.settle(); if (this.next && !this.next.off) for (const h of this.next.H) if (!h.w0 && this.n.s < 12) { this.next.lay(h, 0, false); this.next.stand(h); } }
    for (const g of this.L) g.step(dt, t, size); for (let i = this.L.length - 1; i >= 0; i--) { const g = this.L[i]; if (g.done && g !== this.now && g !== this.next) this.L.splice(i, 1); } return this;
  }
  /* how much of what the yard has been given still stands on the field or is in somebody's arms, in sheaves */
  out() { let n = 0; for (const g of this.L) if (g.sh) n += g.up - g.in; return Math.max(0, n); }
}

/* How they come in (Joseph, 31 Dec 2026: "the caravans literally raced in"; "the animation of walking in needs to be way better"). He has chosen the clearing, and now nine people walk to it out of the woods, beside three wagons,
   in one move that never breaks off: along the ruts of the old lane, out into the grass, round to where each wagon is to stand. Everybody has a place in the line (MARCH, camp-raising.js), a stride of his own, and wanders a little in it.
   All of it follows from the clearing and the clock, like the minute that comes after it. Nothing is simulated, so nothing can be out of step: wheels, hooves and feet turn by the ground they have covered. */
import { PARK, MARCH, LEADER, atWagon } from "./camp-raising.js";
const hyp = Math.hypot, PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), soft = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
/* the lane: how far it goes into the woods and out of them, from the edge of his land, and how it winds (approachWood in opening-shot.js has laid its ruts) */
const LANE = [-13, 3], rut = (u) => -.32 * Math.sin(.46 * u);
/* where the first wagon is when they set off, and how far behind it the others are */
const OFF = -1.6, GAP = 2.15, SPEEDUP = 1.1, STOP = 2;
/* A way as corners, a fifth of a tile apart. bend: how far the two ends of the last curve reach: a wood in the way is gone round */
function lay(entry, end, yaw, bend = .42) {
  const [x0, y0] = entry, P = []; for (let u = LANE[0]; u <= LANE[1] + 1e-9; u += .25) P.push([x0 + u, y0 + rut(u)]);
  const a = P[P.length - 1], L = hyp(end[0] - a[0], end[1] - a[1]), h = Math.max(1.2, L * bend), k = Math.max(1, Math.min(L * .36, 3.2)), b = [a[0] + h, a[1]], c = [end[0] - Math.sin(yaw) * k, end[1] - Math.cos(yaw) * k], n = Math.max(12, Math.ceil(L * 5));
  for (let i = 1; i <= n; i++) { const t = i / n, q = 1 - t; P.push([0, 1].map((j) => q * q * q * a[j] + 3 * q * q * t * b[j] + 3 * q * t * t * c[j] + t * t * t * end[j])); }
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D, L: D[D.length - 1] };
}
/* where that is after s tiles; before its beginning and after its end it goes straight on */
export function onWay(w, s) {
  const { P, D, L } = w; let i; if (s <= 0) i = 1; else if (s >= L) i = P.length - 1; else { let a = 1, b = P.length - 1; while (a < b) { const m = (a + b) >> 1; if (D[m] < s) a = m + 1; else b = m; } i = a; }
  const k = (s - D[i - 1]) / (D[i] - D[i - 1] || 1), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
const course = (w, s, r = .16) => { const a = onWay(w, s - r), b = onWay(w, s + r); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
/* everything about one walk. entry: where the lane comes onto his land; camp: the middle of the camp; o: { speed, reach: how far out they are picked up when the clearing is a long way off, bend } */
export function trek(entry, camp, { speed = .85, reach = 17, bend = .42 } = {}) {
  const ends = [...PARK.map((p) => [p.x, p.y, p.yaw]), [...LEADER, .9]], W = ends.map(([x, y, yaw]) => lay(entry, [camp[0] + x, camp[1] + y], yaw, bend)), from = OFF - LANE[0];
  /* all set off at once and in their order; the first keeps the pace, and the others close up on the way */
  const far = Math.max(0, W[0].L - from - reach), s0 = [0, 1, 2].map((i) => from - i * GAP + far); s0.push(from + MARCH[8].v + far);
  const R = W.map((w, i) => w.L - s0[i]), flat = (i, v) => R[i] / v + SPEEDUP / 2 + STOP / 2, T0 = flat(0, speed), LAG = 1.5, T = [T0, T0 + .5, T0 + 1.3, flat(3, speed)], lag = [0, 0, LAG, 0], V = R.map((r, i) => r / (T[i] - lag[i] - SPEEDUP / 2 - STOP / 2));
  /* the soft spot, a good way before the camp: the last and heaviest wagon all but sticks in it */
  const mire = { t0: T[2] * .50, t1: T[2] * .50 + 3.1 };
  const gone = (i, t) => { const v = V[i], q = T[i] - lag[i]; t = clamp(t, 0, T[i]); if (i === 2) t -= LAG * soft((t - mire.t0) / (mire.t1 - mire.t0)); return t < SPEEDUP ? v * t * t / (2 * SPEEDUP) : t > q - STOP ? R[i] - v * (q - t) * (q - t) / (2 * STOP) : v * (t - SPEEDUP / 2); };
  return { W, T, total: Math.max(...T), mire, V, s0, at: (i, t) => s0[i] + gone(i, t), gone };
}
/* a wagon at a moment: its middle, which way it stands, how far it has come (for its wheels), and its two horses, who are round the bend before it is */
export function wagonAt(K, i, t) {
  const s = K.at(i, t), w = K.W[i], n = PARK[i].len * .62, a = onWay(w, s - n), b = onWay(w, s + n), stand = t >= K.T[i], v = PARK[i].len + .36;
  const end = soft((s - (w.L - 1.1)) / 1.1), yaw = near(Math.atan2(b[0] - a[0], b[1] - a[1]), PARK[i].yaw, end), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, c = onWay(w, s + v), hy = near(course(w, s + v), PARK[i].yaw, end);
  return { x, y, yaw, s, moving: !stand, horse: [x + (c[0] - x) * (1 - end) + Math.sin(yaw) * v * end, y + (c[1] - y) * (1 - end) + Math.cos(yaw) * v * end, hy] };
}
const near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
/* One of the nine: where, which way, what he does, how far he has walked, how high he sits. act 1 walks, 19 pushes, 30 pulls, 10 sits, 11 waves, 0 stands (army-gl.js) */
export function walkerAt(K, i, t) {
  const m = MARCH[i], w = m.way ? 3 : m.w, T = K.T[w], left = T - t, env = clamp(left / 2.5), W = K.W[w], h = i * 2.17 + .6;
  if (m.ride) { const q = wagonAt(K, w, t); return { x: q.x + Math.sin(q.yaw) * m.v, y: q.y + Math.cos(q.yaw) * m.v, yaw: q.yaw, act: 10, ph: t * 2, h: m.ride }; }
  if (m.way && left <= 0) return { x: W.P[W.P.length - 1][0], y: W.P[W.P.length - 1][1], yaw: near(.9, -2.2, soft(-left / .7)), act: left < -.9 ? 11 : 0, ph: t * 2.1, h: 0 };
  const stuck = w === 2 ? soft((t - K.mire.t0 + .2) / .7) * (1 - soft((t - K.mire.t1) / .8)) : 0, dv = (.055 * Math.sin(.53 * t + h) + .03 * Math.sin(1.1 * t + 2 * h)) * env * (1 - stuck) + (m.push ? .07 * stuck : 0), du = (.035 * Math.sin(.41 * t + 1.7 * h)) * env * (1 - stuck);
  const s = K.at(w, t) + (m.way ? 0 : m.v) + dv, u = (m.way ? 0 : m.u) + du, yaw0 = near(course(W, s), m.way ? .9 : PARK[w].yaw, m.way ? 0 : soft((s - m.v - dv - (W.L - 1.1)) / 1.1)), [x, y] = place(K, w, m, s, u, dv, t, yaw0);
  /* he who leads the last wagon turns round to it, and leans on the bridle with both hands; the two behind it put their shoulders to it */
  const turned = m.back ? stuck : 0, standing = left <= 0;
  return { x, y, yaw: near(yaw0 + .05 * Math.sin(.7 * t + h) * env, yaw0 + PI, soft(turned * 1.15 - .1)), act: standing ? 0 : turned > .5 ? 30 : m.push && stuck > .3 ? 19 : 1, ph: standing ? t * 2 : turned > .5 ? t * 5 : 0, walked: K.gone(w, t) + dv + (m.push ? 1.6 * clamp((t - K.mire.t0) / (K.mire.t1 - K.mire.t0)) * .35 : 0), h: 0, step: m.step };
}
function place(K, w, m, s, u, dv, t, yaw) {
  const W = K.W[w], p = onWay(W, s), c = Math.cos(yaw), n = Math.sin(yaw), x = p[0] + c * u, y = p[1] - n * u; if (m.way) return [x, y];
  /* at the end he stands exactly where the minute that follows begins with him */
  const e = soft((K.at(w, t) - (W.L - 1.1)) / 1.1); if (!e) return [x, y]; const q = onWay(W, W.L), [ax, ay] = atWagon(w, m.u, m.v), X = q[0] - PARK[w].x + ax, Y = q[1] - PARK[w].y + ay, back = W.L - K.at(w, t); return [x + (X - Math.sin(PARK[w].yaw) * back - x) * e, y + (Y - Math.cos(PARK[w].yaw) * back - y) * e];
}

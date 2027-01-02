/* The long wagon of the camp, the one that is kept for a caravan (Joseph, 1 Jan 2027). When he travels to another land by road it goes along: its horses are led back to the shafts, it rolls out of its place, along the way the carriers
   would take, and catches up with the party; and on the way home it goes ahead of them, turns before the camp and is backed into its place, where it is unhitched. It stays on the home side of the party all the time, so that nobody passes anybody.
   Nothing of this is saved and nothing of it counts: where it is comes from the trip that is under way (campaign.js) and from nothing else. Places only; drawn in opening-arrival-gl.js, called from kingdom-trade.js. */
import { PARK, HITCH } from "./camp-raising.js";
import { closeEnd } from "./camp-life.js";
import { FLAG, HERD } from "./camp-closing.js";
import { along } from "./routes.js";
import { STRIDE as SMALL } from "./kingdom-settlement.js";
/* behind the party's cart or before its horse; how long the horses are led; what it starts from on their road (kingdom-trade.js, position); half its length with the horses */
export const BEHIND = 2.05, LED = 2.6, WAIT = 3, START = 12, SWING = 3.6, JOIN = START - BEHIND + 1, HALF = PARK[0].len + HITCH.v + .25; const BACKING = .5, PI = Math.PI;
const clamp = (v) => Math.max(0, Math.min(1, v)), soft = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));

/* the trip it is on, or null. Only by road, and only when the camp had been given up before they left: until then it is part of the camp */
export function tripOf(R) { const j = R?.campaign?.journey, L = R?.opening?.journey?.life; return j?.mode === "caravan" && L?.kept && (!L.close || closeEnd(L) < j.at) ? j : null; }

/* ---------- the way from its place to the road ---------- */
const measured = (p) => { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, d, L: d[d.length - 1] }; };
/* corners are cut by no more than half a tile, or it would take the banner along */
const fine = (p) => p.flatMap((a, i) => { const b = p[i + 1]; if (!b) return [a]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (i ? 1.4 : .9))); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
const round = (p) => { for (let n = 0; n < 3; n++) { const q = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1]; if (i) q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (i + 2 < p.length) q.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; } return p; };
/* what stands about its place: the banner, the boards on the stockpile, the horses of the other two */
export const NEAR = [FLAG, [1.35, .05], [1.35, .6], [1.35, 1.2], ...HERD.flat()];
let had = null;
/* road: the line the party goes by on his own land. open(x, y): is there nothing built and no water. It is worked out once for a trip */
export function wayOut(R, j, road, open) {
  const [cx, cy] = R.opening.campCenter(), key = [j.at, j.direction, j.landId, cx, cy].join(); if (had?.key === key && had.R === R) return had; const P = PARK[0], X = cx + P.x, ahead = [X, cy + ([-1.15, -.65].find((y) => [.35, -.2, -.65, -1.15, -1.7].every((v) => v < y - .6 || open(X, cy + v))) ?? .35)], end = along(road, START - BEHIND); let mid = [];
  try { mid = R.haul.way(ahead, [end[0], end[1]]).P.slice(1, -1); } catch (_) { /* no way there yet: straight over */ }
  const l = measured(round(fine([[X, cy + P.y], ahead, ...mid.filter((q) => Math.hypot(q[0] - ahead[0], q[1] - ahead[1]) > .6 && Math.hypot(q[0] - end[0], q[1] - end[1]) > .6), [end[0], end[1]], along(road, JOIN).slice(0, 2)])));
  had = { key, R, l, road };
  /* where it has room to turn round, as near to its place as can be */
  let turn = 2.4, best = -99; for (let s = 1.9; s < Math.min(l.L, 12); s += .25) { const [x, y] = lies(had, s); let free = -8 * NEAR.filter((q) => Math.hypot(cx + q[0] - x, cy + q[1] - y) < HALF + .2).length; for (let k = 0; k < 16; k++) for (const r of [.7, HALF]) { const a = k / 16 * 2 * PI; if (open(x + Math.cos(a) * r, y + Math.sin(a) * r)) free++; } if (free > best) { best = free; turn = s; } if (free === 32) break; } had.turn = turn; had.free = best / 32; return had;
}
/* the place at so many tiles from where it stands, and then along their road; less than nothing is behind it */
const on = (W, s) => (s < 0 ? [W.l.p[0][0], W.l.p[0][1] - s] : s <= W.l.L ? along(W.l, s) : along(W.road, JOIN + s - W.l.L));
/* its wheels keep to the way, those behind as well as those in front: the middle of it cuts the bends */
const AXLE = .55, lies = (W, s) => { const a = on(W, s - AXLE), b = on(W, s + AXLE); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1])]; };

/* where it is. trip: the party's place (kingdom-trade.js, position: route, and s along it from his side). now: this moment, to the fraction of a second. null: still, or already, on the other side of the border */
export function wagonOn(R, trip, now, open) {
  const j = tripOf(R); if (!j) return null; const out = j.direction === "out";
  if (trip.foreign) { /* their maps are drawn smaller than his land is */ const s = trip.s - BEHIND / SMALL; if (s < 0) return null; const a = along(trip.route, Math.max(0, s - .4 / SMALL)), b = along(trip.route, s + .4 / SMALL), [x, y] = along(trip.route, s); return { x, y, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) + (out ? 0 : PI), led: 0, moving: true, roll: now * 1.3 }; }
  const W = wayOut(R, j, trip.route, open), t = out ? now - j.at : j.at + j.duration - now, all = W.l.L + trip.s - BEHIND - JOIN, pull = (u) => soft(u / (j.duration * .13)), led = 1 - soft(t / LED); let D, turned = 0;
  if (out) D = all * pull(t - WAIT); else { const T = W.turn / BACKING, u = t - WAIT; D = u < T ? W.turn * soft(u / T) : W.turn + Math.max(0, all - W.turn) * pull(u - T - SWING); turned = soft((u - T) / SWING); }
  const [x, y, a] = lies(W, D), yaw = a + PI * turned; return { x, y, yaw, led, moving: led === 0 && t > WAIT, roll: D < 12 ? D : now * 1.3, D };
}

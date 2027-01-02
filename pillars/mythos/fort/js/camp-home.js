/* The way home. When somebody of the camp has a bed in the town, he goes there as everybody in the town goes: out of the camp by one of its three sides, along the ways between the houses, and in at the door. Before this they went straight, and with a
   few houses standing that was through the walls. Whoever is called back to the camp for some work comes the same way. In the camp's own measure, its fire at [0, 0]. */
import { route, gateTo } from "./camp-raising.js";
const hyp = Math.hypot, HOMES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "keep", "inn"]);
/* which home: the nearest in which there is still room, three to a home and no more than need be. had: how many go to each already. Returns it as [the middle, half its width, the step before its door, where he goes in] */
export function homeFor(R, [cx, cy], had = new Map()) {
  const all = []; for (const b of R.w.town()) { if (!HOMES.has(b.type) || R.works?.[b.id]) continue; const f = b.foot || [0, 0, 1, 1], x = b.x - f[0] + f[2] / 2, y = b.y - f[1] + f[3] / 2; all.push({ b, x, y, f, d: hyp(x - cx, y - cy), n: had.get(b.id) || 0 }); }
  if (!all.length) return null; const most = Math.max(3, Math.ceil(9 / all.length)), q = all.sort((m, n) => m.d - n.d || (m.b.id < n.b.id ? -1 : 1)).find((m) => m.n < most) || all[0]; let step = null; try { const d = R.door?.(q.b); if (d && Number.isFinite(d[0])) step = [d[0], d[1]]; } catch (_) { /* no way to its door */ }
  const o = { id: q.b.id, to: [q.x, q.y, Math.max(q.f[2], q.f[3]) / 2] }; if (step) { const w = q.f[2] / 2, h = q.f[3] / 2, dx = step[0] - q.x, dy = step[1] - q.y; o.step = step; /* the wall is where the straight way in from that step meets it */ o.sill = Math.abs(dx) / w > Math.abs(dy) / h ? [q.x + Math.sign(dx) * (w - .06), step[1]] : [step[0], q.y + Math.sign(dy) * (h - .06)]; } return o;
}
/* only its corners: the town's ways come tile by tile */
const corners = (P) => { const o = []; for (const p of P) { const n = o.length; if (n && hyp(p[0] - o[n - 1][0], p[1] - o[n - 1][1]) < .02) continue; if (n > 1) { const a = o[n - 2], b = o[n - 1], c = (b[0] - a[0]) * (p[1] - b[1]) - (b[1] - a[1]) * (p[0] - b[0]), d = (b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1]); if (Math.abs(c) < .004 && d > 0) { o[n - 1] = p; continue; } } o.push(p); } return o; };
const two = (v) => Math.round(v * 100) / 100;
/* From a side of the camp to that door. g: what homeFor said; j: how many go beside him */
export function wayHome(R, [cx, cy], g, j = 0) {
  const sill = g.sill ? [g.sill[0] - cx, g.sill[1] - cy] : [g.to[0] - cx, g.to[1] - cy], gate = gateTo(sill, j); if (!g.step) return [gate, sill]; let P = null; try { P = R.haul?.way([cx + gate[0], cy + gate[1]], g.step).P; } catch (_) { /* no map of the ways yet */ }
  return corners([gate, ...(P && P.length > 1 ? P.slice(1).map((p) => [p[0] - cx, p[1] - cy]) : [[g.step[0] - cx, g.step[1] - cy]]), sill]).map((p) => p.map(two));
}
/* and from where he sits. Worked out once for each, when he gets up */
const known = new WeakMap();
export function fromSeat(R, at, g, seat) { let W = known.get(g); if (!W) { const P = wayHome(R, at, g), a = route(seat, P[0]); known.set(g, W = [...a, ...P.slice(1)]); } return W; }
/* how long he is on his way */
export const SPEED = 1.1, onFoot = (R, at, g, seat) => { const W = fromSeat(R, at, g, seat); let L = 0; for (let i = 1; i < W.length; i++) L += hyp(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); return L / SPEED; };

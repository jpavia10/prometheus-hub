/* Joseph's people about their day: from each place of work to the nearest store and back with a load, and from the homes to the market, the well
   and the tavern. Worked out once each time he builds, only along ground a man could walk; the clock then says where each one is, so it costs
   nothing to keep and nobody can get stuck. The stores do not wait for them: what a building makes is in realm.js. No drawing here. */
import { isSurface } from "./pieces.js"; import { hash2 } from "./land.js"; import { stepOf } from "./plan.js";
/* what they carry away, and how many people for each building or tile */
export const LOAD = { lumber: ["carrylog", 2], quarry: ["carrystone", .5], mine: ["carryiron", 2], farm: ["carrywheat", .24], orchard: ["carrysack", .12], vineyard: ["carrysack", .12], windmill: ["carrysack", 1], watermill: ["carrysack", 1], brewery: ["carrysack", 1], forge: ["carryiron", 1] };
export const STORES = new Set(["warehouse", "granary", "keep", "market", "townhall", "dock"]), VISIT = new Set(["market", "tavern", "inn", "well", "chapel", "bakery", "fountain", "townhall", "library", "bathhouse"]), HOMES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor"]);
const hyp = Math.hypot, FAR = 46, PACE = .4, REST = 2.6;
/* where somebody stands who has just come out of a building, or null: open(x, y): can someone stand there */
export const doorOf = (b, open) => { if (isSurface(b.type)) return [b.x + .5, b.y + .5]; if (b.foot && b.foot[5]) { const p = stepOf(b, .32); return open(...p) ? p : null; } const f = b.foot || [0, 0, 1, 1, b.rotation || 0], x0 = b.x - f[0], y0 = b.y - f[1], cx = x0 + f[2] / 2, cy = y0 + f[3] / 2; for (let k = 0; k < 4; k++) { const r = (f[4] + k) % 4, p = r === 1 ? [x0 + f[2] + .32, cy] : r === 3 ? [x0 - .32, cy] : r === 0 ? [cx, y0 + f[3] + .32] : [cx, y0 - .32]; if (open(...p)) return p; } return null; };
export function errands(blocks, open, cap = 40) {
  const door = (b) => doorOf(b, open);
  const leg = (a, b) => { const n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / .22); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (!ok(x, y) || !ok(x + .14, y) || !ok(x - .14, y) || !ok(x, y + .14) || !ok(x, y - .14)) return false; } return true; };
  const seen = new Map(), key = (x, y) => Math.floor(x) * 8192 + Math.floor(y), ok = (x, y) => { const k = key(x, y); let v = seen.get(k); if (v === undefined) seen.set(k, v = open(Math.floor(x) + .5, Math.floor(y) + .5)); return v; };
  /* spread out from every place in the list at once; each tile then knows the way to the nearest of them */
  const field = (list) => { const from = new Map(), Q = []; for (const o of list) { const k = key(...o.p); if (!from.has(k)) { from.set(k, { o, d: 0, up: 0 }); Q.push(k); } } for (let i = 0; i < Q.length && i < 24000; i++) { const k = Q[i], c = from.get(k), x = Math.floor(k / 8192), y = k % 8192; if (c.d >= FAR) continue; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + u) * 8192 + y + v; if (from.has(n) || !ok(x + u + .5, y + v + .5)) continue; from.set(n, { o: c.o, d: c.d + 1, up: k }); Q.push(n); } }
    return (p) => { let k = key(...p), c = from.get(k); if (!c || c.d < 1) return null; const L = [p], end = c.o.p; for (k = c.up; k && (c = from.get(k)); k = c.up) L.push([Math.floor(k / 8192) + .5, k % 8192 + .5]); L.push(end); /* pull the string tight */ const W = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && !leg(L[i], L[j])) j--; W.push(L[j]); i = j; } return W; }; };
  const at = blocks.map((b) => ({ b, t: b.type })), stops = (S) => at.filter((o) => S.has(o.t)).map((o) => ({ ...o, p: door(o.b) })).filter((o) => o.p); let stores = stops(STORES); const homes = stops(HOMES), visits = stops(VISIT); if (!stores.length) stores = homes;
  const toStore = stores.length ? field(stores) : () => null, toVisit = visits.length ? field(visits) : null; /* neighbours call on the home furthest along the street, not their own */ const calls = homes.filter((o, i) => i % 4 === 0), toHome = calls.length ? field(calls) : () => null;
  const out = [], add = (pts, load, sd, b) => { let len = 0; for (let i = 1; i < pts.length; i++) len += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (len > .8) out.push({ pts, len, load, sd, b: b && b.id, door: !!b && !isSurface(b.type) }); };
  const mix = (L, q) => L.map((o) => [hash2(o.b.x, o.b.y, q), o]).sort((a, b) => a[0] - b[0]).map((o) => o[1]), some = Math.ceil(cap * .7); for (const o of mix(at.filter((o) => LOAD[o.t]), 34)) { if (out.length >= some) break; const L = LOAD[o.t]; const h = hash2(o.b.x, o.b.y, 31), n = L[1] >= 1 ? L[1] : h < L[1] ? 1 : 0; if (!n) continue; const p = door(o.b), w = p && toStore(p); if (w) for (let k = 0; k < n; k++) add(w, L[0], (h * 7.3 + k / n + .13) % 1, o.b); }
  for (const o of mix(homes, 35)) { if (out.length >= cap) break; const h = hash2(o.b.x, o.b.y, 32), w = (h < .78 && toVisit || toHome)(o.p), v = (h < .78 ? toHome : toVisit || toHome)(o.p); if (w) add(w, null, h, o.b); if (v && h > .3) add(v, null, (h * 5.7 + .4) % 1, o.b); }
  return out;
}
/* where that one is at time t: { x, y, dx, dy (which way he faces), going (0 standing), full (carrying), walked, seen (0 while he is indoors, at his own end of the way), home }. He keeps to the right all along his way, goes
   round a corner and not over it, and at the end he turns before he comes back: from one picture to the next he is never anywhere else */
const TURN = .7, DOOR = .35, BEND = .15, SIDE = .09, spot = [0, 0];
const on = (e, s) => { const P = e.pts; let i = 1, r = Math.max(0, Math.min(s, e.len)), d = 0; for (; i < P.length; i++) { d = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (r <= d || i === P.length - 1) break; r -= d; } const k = d ? Math.min(1, r / d) : 0; spot[0] = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; spot[1] = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; };
export function whereabouts(e, t) {
  const T = 2 * (e.len / PACE + REST), u = ((t / T + (e.off ?? e.sd)) % 1) * T, half = T / 2, back = u >= half, v = back ? u - half : u, s = Math.min(v * PACE, e.len), stand = s >= e.len, q = back ? e.len - s : s, k = back ? -1 : 1, rest = v - e.len / PACE;
  on(e, q - BEND); const ax = spot[0], ay = spot[1]; on(e, q + BEND); let dx = (spot[0] - ax) * k, dy = (spot[1] - ay) * k; const l = hyp(dx, dy) || 1; dx /= l; dy /= l; on(e, q);
  /* in the last of his rest he turns, in a small half circle */ const w = stand ? Math.max(0, Math.min(1, (rest - (REST - TURN)) / TURN)) : 0; if (w) { const f = w * w * (3 - 2 * w) * Math.PI, c = Math.cos(f), n = Math.sin(f), h = dx; dx = dx * c + dy * n; dy = dy * c - h * n; }
  /* at home he goes in and shuts the door behind him */ const seen = !stand || !back || !e.door ? 1 : Math.max(0, Math.min(1, Math.max(1 - rest / DOOR, (rest - (REST - DOOR)) / DOOR)));
  return { x: spot[0] - dy * SIDE, y: spot[1] + dx * SIDE, dx, dy, going: stand && !w ? 0 : 1, full: !!e.load && !back && !stand, walked: s + w * Math.PI * SIDE, seen, home: stand && back };
}
/* somebody who sets out now, from his own door */
export const setOut = (e, t) => { const T = 2 * (e.len / PACE + REST); e.off = 1 - ((t + DOOR) / T) % 1; return e; };

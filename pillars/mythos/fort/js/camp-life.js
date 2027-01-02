/* How the camp empties. The town counts the beds (realm.js): as homes are finished, as many people as have a bed there get up from the fire and walk home; for every three of them a tent is struck by the two who set it up
   (camp-raising.js, strikePlan); and when the last is down the wagons are gone the next time nobody is looking. Nothing of it changes what the town counts. It is kept with the founding, so a town that is closed in the middle goes on. */
import { tentsFor } from "./camp.js";
import { DOWN, CREW, CARTSTOP, LOADED, OUT, IN, TOWARD, SEATS, STRIKEWAYS, strikePlan } from "./camp-raising.js";
import { breakEnd } from "./camp-breaking.js";
import { moveEnd } from "./camp-moving.js";
import { homeFor, wayHome, onFoot } from "./camp-home.js";
import { closingPlan, CARAVAN, HERDS } from "./camp-closing.js";
/* in which order they leave: those who strike the tents stay until they are down */
export const LEAVE = [0, 4, 1, 5, 8, 2, 6, 3, 7];
/* The last three of them do not go home before the camp is given up (camp-closing.js): the fire out, the rest on the wagon, the horses led over */
const LAST = LEAVE.slice(-3), FADE = 45; /* so long is the burnt place to be seen afterwards */
const plans = new WeakMap(); export const closing = (L) => { const c = L?.close; if (!c) return null; let P = plans.get(c); if (!P) { plans.set(c, P = closingPlan(c)); c.T = P.T; } return P; };
export const closeEnd = (L) => (L?.close ? L.close.t0 + (L.close.T ?? closing(L).T) : 1e18);
/* is it over and done with: what is left is the caravan */
export const givenUp = (L, now) => Boolean(L && (L.kept || now >= closeEnd(L)));
/* what would still have to be fetched from the camp, or taken apart */
export const standing = (op) => [1, 2].filter((w) => op.wagons[w] && op.wagons[w].state !== "dismantled"), lying = (J) => Object.values(J.move?.lying || {}).some((n) => n > 0);
function giveUp(R, op, L, now) {
  const J = op.journey, at = op.campCenter(), G = new Map(L.gone.map((g) => [g.i, g])), who = LAST.map((i) => G.get(i)), here = who.map((g) => g.stay), ready = Math.max(0, ...who.map((g, j) => (here[j] || !g.to ? 0 : g.t + onFoot(R, at, g, SEATS[g.i]) + .5))), pairs = [1, 2].filter((w) => !standing(op).includes(w) && op.wagons[w]);
  L.close = { t0: Math.max(now + .4, ready), crew: LAST.slice(), from: here.map((h) => (h ? 0 : 1)), homes: who.map((g, j) => (g.to ? wayHome(R, at, g, j) : [[.45, 4.1], [.45, 4.3]])), bench: (J.breaking || []).some((q) => q.w === 2) ? 1 : 0, pairs, park: !standing(op).length && !lying(J) && !J.move?.run ? 1 : 0 }; L.herd = pairs.slice();
  const end = closeEnd(L); for (const g of who) { g.t = end; g.stay = 0; g.in = 1; }
}
/* R: the realm. Brings it up to what the town counts now, and returns it: { down: [{ k, t }], gone: [{ i, t, to }], packed }. t: the town's own clock */
export function campLife(R, now = R.t) {
  const op = R.opening, J = op?.journey; if (!J || op.phase !== "camp_complete") return null; const beds = Math.max(0, Math.min(9, R.campBeds || 0)), plan = op.plan, tents = 3 - tentsFor(beds), away = 9 - beds;
  /* a town that had homes before this was kept: it has all happened */
  if (!J.life) { J.life = { down: DOWN.slice(0, tents).map((k) => ({ k, t: -1e6 })), gone: LEAVE.slice(0, away).map((i) => ({ i, t: -1e6 })), packed: beds ? 0 : 1 }; return J.life; }
  const L = J.life, end = (d) => d.t + strikePlan(plan, d.k).T;
  while (L.down.length > tents) L.down.pop(); while (L.down.length < tents) { const k = DOWN[L.down.length], last = L.down[L.down.length - 1]; L.down.push({ k, t: Math.max(now + 1.5, breakEnd(op) + .5, moveEnd(R, op) + .5, last ? end(last) + .5 : 0) }); }
  while (L.gone.length > away) L.gone.pop();
  const had = new Map(); for (const g of L.gone) if (g.id) had.set(g.id, (had.get(g.id) || 0) + 1);
  while (L.gone.length < away) {
    /* who still has a tent to strike does not go home before it is down */ if (L.down.length < 3 && DOWN.slice(L.down.length).some((k) => CREW[k].includes(LEAVE[L.gone.length]))) break;
    const i = LEAVE[L.gone.length], busy = Math.max(0, ...L.down.filter((d) => CREW[d.k].includes(i)).map(end), ...((J.breaking || []).some((q) => q.crew.includes(i)) ? [breakEnd(op)] : []), ...(J.move?.run?.crew?.includes(i) ? [moveEnd(R, op)] : [])), h = homeFor(R, op.campCenter(), had); if (h) had.set(h.id, (had.get(h.id) || 0) + 1);
    L.gone.push({ i, t: Math.max(now + .6 + (L.gone.length % 3) * .9, busy), to: null, ...h, ...(LAST.includes(i) ? { stay: 1 } : {}) });
  }
  if (beds && (L.packed || L.close)) { L.packed = L.kept = 0; L.close = null; for (const g of L.gone) g.in = 0; }
  if (!beds && !L.packed && !L.close && L.down.length === 3 && L.gone.length === 9 && now > end(L.down[2]) + .5 && now > breakEnd(op) + .3 && now > moveEnd(R, op) + .3) giveUp(R, op, L, now);
  if (L.close && now > closeEnd(L) + FADE) { L.packed = L.kept = 1; L.bench = L.close.bench; if (L.close.park) L.parked = 1; }
  return L;
}
/* is somebody still at it */
export const striking = (plan, L, now) => L.down.find((d) => now >= d.t && now < d.t + strikePlan(plan, d.k).T);

/* ---------- the ground it takes up ---------- */
/* Nobody walks through a tent or a stack, no cart is pushed through the fire, and no house is set down on top of them: as long as something of the camp stands on a tile, the town's people go round it (realm.js, look) and nothing is built there (realm.js, promised).
   By tiles from the camp's own. The lane before the stockpile stays open, and that is where whoever fetches from it stands (camp-raising.js, DEPOT) */
const TAKES = { tents: [[-1, -1], [0, -1], [1, -1]], fire: [[0, 0]], stock: [[-2, 1], [-1, 1], [0, 1], [1, 1], [1, 2]], wagons: [[[2, 1], [2, 2]], [[0, 3]], [[-1, 3], [-2, 3]] /* (and the bend behind it, which a cart cut) */], horses: [null, [0, 4], [-1, 4]] };
export function campTiles(R) {
  const op = R.opening, J = op?.journey, s = op?.selectedSite; if (!J || !s || op.phase !== "camp_complete") return []; const L = J.life, out = [], over = givenUp(L, R.t), packed = !!L?.packed || over, add = (list) => { for (const [x, y] of list) out.push((s.x + x) + "," + (s.y + y)); };
  if (!packed) { TAKES.tents.forEach((q, k) => { const d = L?.down.find((v) => v.k === k); if (!d || R.t < d.t + strikePlan(op.plan, k).T) add([q]); }); add(TAKES.fire); }
  /* the horses, where they are: beside their wagon, or with the others */ if (!packed || over) { add(CARAVAN); for (const w of [1, 2]) { const k = (L?.herd || []).indexOf(w); if (k >= 0) add(HERDS[k]); if (op.wagons[w] && (k < 0 || !over)) add([TAKES.horses[w]]); } }
  if (!J.move?.lying || J.move.run || Object.values(J.move.lying).some((n) => n > 0)) add(TAKES.stock);
  TAKES.wagons.forEach((q, w) => { if (op.wagons[w] && (op.wagons[w].state !== "dismantled" || w === 2 && !packed || (J.breaking || []).some((b) => b.w === w && !b.done))) add(q); }); return out;
}
/* The ground between: the town's people may walk there, but no house is set down on it while those of the camp still have to get through with the handcart or with their arms full. Once a tent is down, or the stockpile has been
   carried off, its ways are free */
const along = (list) => { const o = new Set(), G = .06; for (const P of list) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08)); for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n + .5, y = a[1] + (b[1] - a[1]) * j / n + .5; for (const u of [-G, G]) for (const v of [-G, G]) o.add(Math.floor(x + u) + "," + Math.floor(y + v)); } } return [...o].map((q) => q.split(",").map(Number)); };
let ways = null; const waysOf = () => (ways ||= { last: [[2, 2], [2, 3], [1, 3], [3, 3], [3, 2], [3, 1], [3, 0], [2, 0], [2, -1], [1, 4]], tents: STRIKEWAYS.map(along), stock: along([[CARTSTOP, [-2.02, 1.72], [-1.7, 2.0], [-.9, 2.03], LOADED], OUT.west, OUT.east, OUT.south, ...Object.values(IN), [LOADED, ...TOWARD]]) });
export function campWays(R) {
  const op = R.opening, J = op?.journey, s = op?.selectedSite; if (!J || !s || op.phase !== "camp_complete" || J.life?.packed && !J.life.kept) return []; const L = J.life, over = givenUp(L, R.t), out = [], add = (list) => { for (const [x, y] of list) out.push((s.x + x) + "," + (s.y + y)); };
  waysOf(); if (!over) add(ways.last); if (standing(op).length) add(ways.stock); if (!over) ways.tents.forEach((q, k) => { const d = L?.down.find((v) => v.k === k); if (!d || R.t < d.t + strikePlan(op.plan, k).T) add(q); }); if (!J.move?.lying || J.move.run || Object.values(J.move.lying).some((n) => n > 0)) add(ways.stock); return out;
}
/* Does something stand where the camp itself stands? That can only be in a town from before its ground was kept. s: the tile of its fire */
export const builtOver = (s, blocks) => { const own = new Set([...TAKES.tents, ...TAKES.fire, ...TAKES.stock].map(([x, y]) => (s.x + x) + "," + (s.y + y))); return blocks.some((b) => { const [ox, oy, w, h] = b.foot || [0, 0, 1, 1]; if (Math.abs(b.x - s.x) > 12 || Math.abs(b.y - s.y) > 12) return false; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (own.has((b.x - ox + i) + "," + (b.y - oy + j))) return true; return false; }); };
/* looked at once a second. When something has gone, or has been set up, the ways are found anew */
export function takeGround(R) {
  const list = campTiles(R), key = list.join(" "), need = campWays(R), nk = need.join(" "); if (nk !== R.campWayKey) { R.campWayKey = nk; R.campWays = new Set(need); } if (key === (R.campKey || "")) return; const was = R.campHeld || new Set(), now = R.campHeld = new Set(list); R.campKey = key; R.ver = (R.ver || 0) + 1;
  if (R.nav) for (const k of new Set([...was, ...now])) if (was.has(k) !== now.has(k)) { const [x, y] = k.split(",").map(Number), q = R.q(x, y); if (q >= 0) R.nav[q] = R.look(x, y); } for (const m of R.men) if (m.path && !m.up) m.stale = 1;
}

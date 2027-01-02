/* When a warehouse stands, or a granary for the food, the town's books have everything in it at once (inventory.js). Nobody would see how it got there. So here it is carried: three people and a handcart empty the stockpile into the new
   store (camp-raising.js, movingPlan), and until a piece has been set down there it is still seen at the camp, on the cart or in their hands, and not in the store. What the town may spend does not change by it, nor what its carriers do:
   the books are right all the time, only the picture comes after them. Whoever spends from the store meanwhile takes what is there first. */
import { movingSteps, SEATS } from "./camp-raising.js";
import { breakEnd } from "./camp-breaking.js";
import { inDetail, booked } from "./camp-stock.js";
import { closeEnd, standing } from "./camp-life.js";
import { wayHome, onFoot } from "./camp-home.js";
const plans = new WeakMap(), begun = new WeakMap();
/* how the move goes is worked out while they get up from the fire, a few thousandths of a second in every picture, so that the game does not stop for it. ms: how long it may take now. Without it, all of it */
export const planOf = (R, op, run, ms = Infinity) => {
  const p = plans.get(run); if (p) return p; let G = begun.get(run); if (!G) begun.set(run, G = steps(R, op, run)); const end = performance.now() + ms; let q; do q = G.next(); while (!q.done && performance.now() < end); if (!q.done) return null; plans.set(run, q.value); begun.delete(run); return q.value;
};
const steps = (R, op, run) => {
  const [cx, cy] = op.campCenter(), [X, Y, half] = run.to, dx = cx - X, dy = cy - Y, d = Math.hypot(dx, dy) || 1, stop = [X + dx / d * (half + .75), Y + dy / d * (half + .75)], door = [X + dx / d * (half + .12) - cx, Y + dy / d * (half + .12) - cy];
  /* from where the cart leaves the camp, as the town's own carriers would go */ const way = (out) => { try { const P = R.haul.way([cx + out[0], cy + out[1]], stop).P; if (P.length > 1) return P.map((q) => [q[0] - cx, q[1] - cy]); } catch (_) { /* no way there yet: straight over */ } return [out, [stop[0] - cx, stop[1] - cy]]; };
  return movingSteps(run.goods, way, door, run);
};
/* n of those who sit at the fire, for some work in the camp; and when they have beds by now, where each of them comes from. They are the same people all the while: nobody comes out of nowhere, and nobody is in two places */
const SPARE = [6, 7, 2, 3, 5, 1, 0, 4, 8];
export function hands(R, n) { const op = R.opening; const gone = new Map((op.journey?.life?.gone || []).map((g) => [g.i, g])), all = SPARE.filter((i) => op.refugees[i]), here = all.filter((i) => !gone.has(i) || gone.get(i).stay), [cx, cy] = op.campCenter(); return here.length >= n ? { crew: here.slice(0, n), homes: null, ready: 0 } : { crew: all.slice(0, n), ready: Math.max(...all.slice(0, n).map((i) => { const h = gone.get(i); return h?.in ? h.t + .5 : h?.to ? h.t + onFoot(R, [cx, cy], h, SEATS[i]) + .5 : 0; })), homes: all.slice(0, n).map((i, j) => { const h = gone.get(i); return h?.to ? wayHome(R, [cx, cy], h, j) : [[.45, 4.1], [.45, 4.3]]; }) }; }
/* until when the handcart is wanted for it */
export const moveEnd = (R, op) => { const run = op?.journey?.move?.run; return run ? run.t0 + planOf(R, op, run).T : -1e9; };
/* what is being moved at this moment, and how far it has got. null: nothing */
export function movingNow(R, now = R.t + (R.acc || 0)) { const op = R.opening, run = op?.journey?.move?.run; if (!run) return null; const u = now - run.t0; if (u < 0) { planOf(R, op, run, 4); return null; } const P = planOf(R, op, run); return u >= 0 && u < P.T ? { P, u, run } : null; }
const YET = { gone: () => ({}), home: () => ({}) };
const count = (R, plan) => { const yard = plan.yards.find((q) => !q.b), o = {}; if (!yard) return o; for (const b of yard.bays) o[b.g] = b.count; return inDetail(R, o, R.haul.kept()); }, seen = (plan, o) => { const y = plan.yards.find((q) => !q.b); return y && { ...y, bays: Object.keys(o).map((g) => ({ g, count: o[g] })) }; };
/* plan: what lies where by the books; stores(delta): the same with so much less or more of each good. Returns what is to be seen: { plan, camp } */
export function emptying(R, plan, delta, stores) {
  const op = R.opening, J = op?.journey; if (!J || op.phase !== "camp_complete") return { plan, camp: plan.yards.find((q) => !q.b) }; const truth = count(R, plan); const now = R.t + (R.acc || 0), list = [...plan.yards.filter((q) => q.b).map((q) => q.b), ...plan.granaries.map((q) => q.b)].filter(Boolean), ids = list.map((b) => b.id).sort();
  const M = J.move ||= { ids, lying: truth, run: null };
  if (ids.join() !== M.ids.join()) {
    const first = list.find((b) => !M.ids.includes(b.id)); M.ids = ids;
    if (first) { const goods = {}; for (const g in M.lying) { const n = Math.floor(M.lying[g] - (truth[g] || 0)); if (n > 0) goods[g] = n; } const f = first.foot || [0, 0, 1, 1]; if (Object.keys(goods).length) { const H = hands(R, 3), L = J.life; /* nothing else is left for the handcart to do: it is put behind the long wagon afterwards (camp-closing.js) */ M.run = { ...(Object.values(truth).some((n) => n > 0) ? {} : { clear: 1 }), ...(L?.close && !standing(op).length ? { park: 1 } : {}), t0: Math.max(now + 2, breakEnd(op) + .5, L?.close && !L.kept ? closeEnd(L) + .5 : 0, H.ready), goods, crew: H.crew, homes: H.homes, to: [first.x - f[0] + f[2] / 2, first.y - f[1] + f[3] / 2, Math.min(f[2], f[3]) / 2] }; } }
    else M.run = null;
  }
  const q = M.run && (now < M.run.t0 ? { P: YET, u: 0, run: M.run } : movingNow(R, now)); if (M.run && !q) { if (M.run.park && J.life) { const P = planOf(R, op, M.run); J.life.parked = Math.sin(P.cartAt(P.T).yaw) < 0 ? -1 : 1; } M.run = null; }
  if (!q) { M.lying = truth; return { plan, camp: seen(plan, truth) }; }
  const gone = q.P.gone(q.u), home = q.P.home(q.u), kept = R.haul.kept(), held = inDetail(R, kept, kept), less = { ...delta }, lying = { ...truth }; for (const g in q.run.goods) { const there = Math.max(0, Math.floor(held[g] || 0) - (truth[g] || 0)), yet = Math.min(there, q.run.goods[g] - (home[g] || 0)), lies = Math.min(yet, q.run.goods[g] + (gone[g] || 0)); const by = booked(g); less[by] = (less[by] || 0) - yet; if (lies > 0) lying[g] = (truth[g] || 0) + lies; }
  M.lying = lying; const [x, z] = op.depot(); return { plan: stores(less), camp: { x, z, still: !q.P.bare || q.u < q.P.bare.t1, bays: Object.keys(lying).map((g) => ({ g, count: lying[g] })) } };
}

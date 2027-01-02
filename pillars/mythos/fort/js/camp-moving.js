/* When a warehouse stands, or a granary for the food, the town's books have everything in it at once (inventory.js). Nobody would see how it got there. So here it is carried: three people and a handcart empty the stockpile into the new
   store (camp-raising.js, movingPlan), and until a piece has been set down there it is still seen at the camp, on the cart or in their hands, and not in the store. What the town may spend does not change by it, nor what its carriers do:
   the books are right all the time, only the picture comes after them. Whoever spends from the store meanwhile takes what is there first. */
import { movingPlan, ROW } from "./camp-raising.js";
const plans = new WeakMap();
const planOf = (R, op, run) => {
  let p = plans.get(run); if (p) return p; const [cx, cy] = op.campCenter(), [X, Y, half] = run.to, dx = cx - X, dy = cy - Y, d = Math.hypot(dx, dy) || 1, stop = [X + dx / d * (half + .75), Y + dy / d * (half + .75)], door = [X + dx / d * (half + .12) - cx, Y + dy / d * (half + .12) - cy];
  /* from where the cart leaves the camp, as the town's own carriers would go */ const way = (out) => { try { const P = R.haul.way([cx + out[0], cy + out[1]], stop).P; if (P.length > 1) return P.map((q) => [q[0] - cx, q[1] - cy]); } catch (_) { /* no way there yet: straight over */ } return [out, [stop[0] - cx, stop[1] - cy]]; };
  plans.set(run, p = movingPlan(run.goods, way, door)); return p;
};
/* what is being moved at this moment, and how far it has got. null: nothing */
export function movingNow(R, now = R.t + (R.acc || 0)) { const op = R.opening, run = op?.journey?.move?.run; if (!run) return null; const P = planOf(R, op, run), u = now - run.t0; return u >= 0 && u < P.T ? { P, u, run } : null; }
const count = (plan) => { const o = {}; for (const b of plan.yards.find((q) => !q.b)?.bays || []) o[b.g] = b.count; return o; };
/* plan: what lies where by the books; stores(delta): the same with so much less or more of each good. Returns what is to be seen: { plan, camp } */
export function emptying(R, plan, delta, stores) {
  const op = R.opening, J = op?.journey, truth = count(plan); if (!J || op.phase !== "camp_complete") return { plan, camp: plan.yards.find((q) => !q.b) }; const now = R.t + (R.acc || 0), list = [...plan.yards.filter((q) => q.b).map((q) => q.b), ...plan.granaries.map((q) => q.b)].filter(Boolean), ids = list.map((b) => b.id).sort();
  const M = J.move ||= { ids, lying: truth, run: null };
  if (ids.join() !== M.ids.join()) {
    const first = list.find((b) => !M.ids.includes(b.id)); M.ids = ids;
    if (first) { const goods = {}; for (const g in M.lying) { const n = Math.floor(M.lying[g] - (truth[g] || 0)); if (n > 0) goods[g] = n; } const f = first.foot || [0, 0, 1, 1]; if (Object.keys(goods).length) M.run = { t0: now + .5, goods, to: [first.x - f[0] + f[2] / 2, first.y - f[1] + f[3] / 2, Math.min(f[2], f[3]) / 2] }; }
    else M.run = null;
  }
  const q = M.run && (now < M.run.t0 ? { P: planOf(R, op, M.run), u: 0, run: M.run } : movingNow(R, now)); if (M.run && !q) M.run = null;
  if (!q) { M.lying = truth; return { plan, camp: plan.yards.find((y) => !y.b) }; }
  const gone = q.P.gone(q.u), home = q.P.home(q.u), held = R.haul.kept(), less = { ...delta }, lying = { ...truth }; for (const g in q.run.goods) { const there = Math.max(0, Math.floor(held[g] || 0) - (truth[g] || 0)), yet = Math.min(there, q.run.goods[g] - (home[g] || 0)), lies = Math.min(yet, q.run.goods[g] + (gone[g] || 0)); less[g] = (less[g] || 0) - yet; if (lies > 0) lying[g] = (truth[g] || 0) + lies; }
  M.lying = lying; const [x, z] = op.depot(); void ROW; return { plan: stores(less), camp: { x, z, bays: Object.keys(lying).map((g) => ({ g, count: lying[g] })) } };
}

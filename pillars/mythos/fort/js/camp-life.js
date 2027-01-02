/* How the camp empties. The town counts the beds (realm.js): as homes are finished, as many people as have a bed there get up from the fire and walk home; for every three of them a tent is struck by the two who set it up
   (camp-raising.js, strikePlan); and when the last is down the wagons are gone the next time nobody is looking. Nothing of it changes what the town counts. It is kept with the founding, so a town that is closed in the middle goes on. */
import { tentsFor } from "./camp.js";
import { DOWN, CREW, strikePlan } from "./camp-raising.js";
import { breakEnd } from "./camp-breaking.js";
import { moveEnd } from "./camp-moving.js";
/* in which order they leave: those who strike the tents stay until they are down */
export const LEAVE = [0, 4, 1, 5, 8, 2, 6, 3, 7];
const HOMES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "keep", "inn"]);
/* R: the realm. Brings it up to what the town counts now, and returns it: { down: [{ k, t }], gone: [{ i, t, to }], packed }. t: the town's own clock */
export function campLife(R, now = R.t) {
  const op = R.opening, J = op?.journey; if (!J || op.phase !== "camp_complete") return null; const beds = Math.max(0, Math.min(9, R.campBeds || 0)), plan = op.plan, tents = 3 - tentsFor(beds), away = 9 - beds;
  /* a town that had homes before this was kept: it has all happened */
  if (!J.life) { J.life = { down: DOWN.slice(0, tents).map((k) => ({ k, t: -1e6 })), gone: LEAVE.slice(0, away).map((i) => ({ i, t: -1e6 })), packed: beds ? 0 : 1 }; return J.life; }
  const L = J.life, end = (d) => d.t + strikePlan(plan, d.k).T;
  while (L.down.length > tents) L.down.pop(); while (L.down.length < tents) { const k = DOWN[L.down.length], last = L.down[L.down.length - 1]; L.down.push({ k, t: Math.max(now + 1.5, breakEnd(op) + .5, moveEnd(R, op) + .5, last ? end(last) + .5 : 0) }); }
  while (L.gone.length > away) L.gone.pop();
  while (L.gone.length < away) {
    const i = LEAVE[L.gone.length], busy = Math.max(0, ...L.down.filter((d) => CREW[d.k].includes(i)).map(end), ...((J.breaking || []).some((q) => q.crew.includes(i)) ? [breakEnd(op)] : []), ...(J.move?.run?.crew?.includes(i) ? [moveEnd(R, op)] : [])), [cx, cy] = op.campCenter(); let to = null, bd = 1e9;
    for (const b of R.w.town()) { if (!HOMES.has(b.type) || R.works?.[b.id]) continue; const f = b.foot || [0, 0, 1, 1], x = b.x - f[0] + f[2] / 2, y = b.y - f[1] + f[3] / 2, d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; to = [x, y, Math.max(f[2], f[3]) / 2]; } }
    L.gone.push({ i, t: Math.max(now + .6 + (L.gone.length % 3) * .9, busy), to });
  }
  if (beds && L.packed) L.packed = 0; return L;
}
/* is somebody still at it */
export const striking = (plan, L, now) => L.down.find((d) => now >= d.t && now < d.t + strikePlan(plan, d.k).T);

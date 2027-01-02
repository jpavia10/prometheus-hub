/* The temporary stockpile once the camp stands. What lies there is what the town's own books say lies in the open camp (stockyard.js, townStores), down to the unit, on the same places the refugees put it. So it goes down piece by piece as
   the town spends from it, and when nothing is left the boards and the sheet over it are taken away too. When a warehouse stands, or a granary for the food, the books move it there at once; here people carry it over, in plain sight
   (camp-moving.js), and until a piece has been fetched it is still seen where it lay. */
import { BAYS, DEPOT, SHED, onStack } from "./camp-raising.js";
/* The books of a store say "food", and name only what is stacked in yards. What kinds of food it is, the larder knows (realm.js), and clothes, cloth, tools and the rest are in the town's goods like everything else. So whatever they brought is still there
   to be seen on the day after, each thing for what it is, and goes down with what the town uses. o: what the books say lies in the open camp; held: all the town has */
const KINDS = { eggs: "eggs", beans: "beans", fruit: "fruit", honey: "honey", fish: "meat", meat: "meat" }, BESIDES = ["cheese", "smoked", "clothes", "cloth", "tools", "leaf"], FOODS = new Set(["food", ...Object.values(KINDS)]);
/* under which name the books have it */ export const booked = (g) => (FOODS.has(g) ? "food" : g);
export function inDetail(R, o, held) {
  const out = { ...o }, n = Math.floor(o.food || 0), L = R.larder || {}; let all = 0, rest = n; for (const k in L) all += Math.max(0, L[k]); if (n > 0 && all > 0) { for (const k in L) { const g = KINDS[k]; if (!g) continue; const m = Math.min(rest, Math.round(Math.max(0, L[k]) * n / all)); if (m > 0) { out[g] = (out[g] || 0) + m; rest -= m; } } out.food = rest; }
  for (const g of BESIDES) { const m = Math.floor(held[g] || 0); if (m > 0) out[g] = m; } return out;
}
const TALL = .44; /* no stack is higher than a man can reach up to with a load */
/* and under the sheet none higher than the sheet hangs: of very much food the topmost sacks stand for more than one */
const COVER = .245, under = (b) => b.x > SHED.x0 && b.x < SHED.x1, most = (b) => b.c * b.r * Math.floor((under(b) ? COVER : TALL) / b.h + 1e-6);
/* how many things are seen for so many units */
export const shownOf = (g, n) => { const b = BAYS[g]; return b ? Math.min(most(b), Math.ceil(n / (b.one || 1) - 1e-6)) : 0; };
/* q: { x, z, bays } as stockyard.js has them for the open camp: where one stands before the stockpile, and how much of each good lies there; still: it is being carried off, and the sheet over it is not down yet (camp-moving.js). Returns what it can't show */
export function campYard(sites, q) {
  if (sites.S.campView) sites.S.campView.lying = Object.fromEntries(q.bays.map((b) => [b.g, b.count])); const { S, L } = sites, [x0, y0] = [q.x - DEPOT[0], q.z - DEPOT[1]], rest = []; let any = false;
  for (const bay of q.bays) {
    const n = shownOf(bay.g, bay.count); if (!BAYS[bay.g]) { rest.push(bay); continue; } if (!n) continue; any = true;
    S.laid.heap("rack/camp/" + bay.g, [q.x, q.z, n].join("/"), (add) => { for (let k = 0; k < n; k++) { const [u, v, h] = onStack(bay.g, k), X = x0 + u, Y = y0 + v; add(BAYS[bay.g].kit, X, L.heightAt(X, Y) + h, Y, bay.g === "food" ? k * 1.7 : 0, k * .618 % 1, 1); } }, true);
  }
  mark(S, any || !!q.still); return rest;
}
/* is there anything on the stacks: then the boards, the trodden earth and the sheet over it stay (camp-gl.js) */
export function mark(S, any) { const v = S.campView; if (v && v.stock !== any) { v.stock = any; S.dirty = true; } }

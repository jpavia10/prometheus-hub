/* The temporary stockpile once the camp stands. What lies there is what the town's own books say lies in the open camp (stockyard.js, townStores), down to the unit, on the same places the refugees put it. So it goes down piece by piece as
   the town spends from it, and when nothing is left the boards and the sheet over it are taken away too. When a warehouse stands, or a granary for the food, the books move it there at once; here people carry it over, in plain sight
   (camp-moving.js), and until a piece has been fetched it is still seen where it lay. */
import { BAYS, ROW, onStack } from "./camp-raising.js";
const TALL = .44; /* no stack is higher than a man can reach up to with a load */
const most = (b) => b.c * b.r * Math.floor(TALL / b.h);
/* how many things are seen for so many units */
export const shownOf = (g, n) => { const b = BAYS[g]; return b ? Math.min(most(b), Math.ceil(n / (b.one || 1) - 1e-6)) : 0; };
/* q: { x, z, bays } as stockyard.js has them for the open camp: the middle of the stockpile and how much of each good lies there. Returns what it can't show */
export function campYard(sites, q) {
  const { S, L } = sites, [x0, y0] = [q.x - (ROW.x0 + ROW.x1) / 2, q.z - ROW.y], rest = []; let any = false;
  for (const bay of q.bays) {
    const n = shownOf(bay.g, bay.count); if (!BAYS[bay.g]) { rest.push(bay); continue; } if (!n) continue; any = true;
    S.laid.heap("rack/camp/" + bay.g, [q.x, q.z, n].join("/"), (add) => { for (let k = 0; k < n; k++) { const [u, v, h] = onStack(bay.g, k), X = x0 + u, Y = y0 + v; add(BAYS[bay.g].kit, X, L.heightAt(X, Y) + h, Y, bay.g === "food" ? k * 1.7 : 0, k * .618 % 1, 1); } }, true);
  }
  mark(S, any); return rest;
}
/* is there anything on the stacks: then the boards, the trodden earth and the sheet over it stay (camp-gl.js) */
export function mark(S, any) { const v = S.campView; if (v && v.stock !== any) { v.stock = any; S.dirty = true; } }

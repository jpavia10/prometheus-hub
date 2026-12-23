/* What the town is made of, as things that can be picked up (Joseph, 23 Dec 2026: "raw timber plus processed planks. Some are beams some are planks").
   Wood is three goods: logs as they are felled, and beams and planks sawn from them. The top bar still says wood: that is the three together. */
import { BILLS } from "./bills.js";
export const WOOD = ["logs", "beams", "planks"], GOODS = [...WOOD, "stone", "food", "iron", "gold"], CALL = { logs: "timber", beams: "beams", planks: "planks", stone: "stone", food: "food", iron: "iron", gold: "gold", wood: "wood" };
/* the order things are used in on a site, and so the order they are brought */
export const USE = ["stone", "logs", "beams", "planks", "iron", "gold", "food"];
/* one drawn log, beam, stack of planks or block is this much, wherever it is seen: on a shoulder, a cart, in a yard or at a site */
export const PIECE = 10;
/* the stores: the three woods are kept apart, and .wood is their sum. More wood comes in as logs; less goes out of all three alike */
export function purse(o = {}) {
  const p = { logs: 0, beams: 0, planks: 0, stone: 0, food: 0, iron: 0, gold: 0 }; Object.defineProperty(p, "wood", { enumerable: false, get() { return p.logs + p.beams + p.planks; }, set(v) { v = Math.max(0, +v || 0); const s = p.logs + p.beams + p.planks; if (v >= s) p.logs += v - s; else for (const w of WOOD) p[w] *= v / s; } });
  for (const k in o) if (GOODS.includes(k)) p[k] = +o[k] || 0; if (o.wood > 0) Object.assign(p, { logs: o.wood * .4, beams: o.wood * .35, planks: o.wood * .25 }); return p;
}
/* how a price in wood falls into logs, beams and planks for this building, in whole pieces */
const PLAIN = { gate: [10, 60, 30], tower: [20, 60, 20], palisade: [100, 0, 0], bridge: [40, 20, 40], fence: [70, 0, 30], stairs: [0, 60, 40], farm: [60, 0, 40], orchard: [100, 0, 0], pasture: [70, 0, 30], vineyard: [100, 0, 0], quarry: [50, 30, 20], hedge: [100, 0, 0], aqueduct: [40, 60, 0], orrery: [0, 60, 40] };
export const mixOf = (type, l = 1) => (BILLS[type] && BILLS[type].mix[Math.max(0, Math.min(4, l - 1))].some(Boolean) ? BILLS[type].mix[Math.max(0, Math.min(4, l - 1))] : PLAIN[type]) || [20, 50, 30];
/* a price { wood, stone, ... } as goods */
export function goodsOf(cost, type, l = 1) { const o = {}; for (const r in cost) { const n = Math.round(cost[r]); if (!n) continue; if (r !== "wood") { o[r] = (o[r] || 0) + n; continue; } const m = mixOf(type, l), a = Math.round(n * m[0] / 100), b = Math.min(n - a, Math.round(n * m[1] / 100)); if (a) o.logs = a; if (b) o.beams = b; if (n - a - b) o.planks = n - a - b; } return o; }
export const sum = (o) => { let n = 0; for (const k in o) n += o[k]; return n; };
/* back again to what the top bar counts */
export const asCost = (g) => { const o = {}; for (const k in g) { const r = WOOD.includes(k) ? "wood" : k; o[r] = (o[r] || 0) + g[k]; } return o; };

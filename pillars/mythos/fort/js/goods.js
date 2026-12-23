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
/* how pieces lie: in a yard (u along the wall, o out from it, h up) and on a cart (x across, z along, h up). k: the how-manieth of its kind */
const row = (k, n, w) => [k % n, Math.floor(k / n), w];
export function lie(g, k) {
  if (g === "stone") { const c = k % 12, h = Math.floor(k / 12); return [-.45 + (c % 4) * .071 + (h & 1) * .01, .02 + Math.floor(c / 4) * .083, h * .047, 0]; }
  if (g === "logs") { let n = 6, h = 0, c = k; while (c >= n && n > 2) { c -= n; n--; h++; } if (c >= n) { h += Math.floor(c / n); c %= n; } return [-.135 + h * .0215 + c * .043, .15, h * .037, 1]; }
  if (g === "beams") { const [c, h] = row(k, 5); return [.14 + c * .031, .15, h * .029, 1]; }
  if (g === "planks") { const [c, h] = row(k, 2); return [.335 + c * .078, .15, h * .019, 1]; }
  if (g === "iron") { const [c, h] = row(k, 6); return [-.44 + c * .04, .33, h * .021, 1]; }
  if (g === "gold") { const [c, h] = row(k, 4); return [-.16 + c * .058, .42, h * .045, 0]; }
  const [c, h] = row(k, 5); return [.10 + c * .075, .42, h * .05, 0];
}
/* a cart's load, layer on layer: a list of [good, x, z, h] */
export function aboard(load) { const o = []; let h = .106; for (const g of USE) { const n = Math.ceil((load[g] || 0) / PIECE - .05); if (!n) continue; const long = g === "logs" || g === "beams" || g === "planks", per = g === "logs" ? 4 : g === "beams" ? 6 : g === "planks" ? 2 : g === "stone" ? 10 : 12, t = { logs: .037, beams: .029, planks: .019, stone: .047, iron: .021, gold: .045, food: .05 }[g]; for (let k = 0; k < n; k++) { const c = k % per, l = Math.floor(k / per); long ? o.push([g, (c - (per - 1) / 2) * (g === "logs" ? .043 : g === "beams" ? .031 : .078), 0, h + l * t]) : o.push([g, -.066 + (c % (g === "stone" ? 2 : 3)) * (g === "stone" ? .10 : .062), -.17 + Math.floor(c / (g === "stone" ? 2 : 3)) * .085, h + l * t]); } h += Math.ceil(n / per) * t; } return o; }
/* what a man has on his shoulder or in his arms */
export const ARMS = { logs: "carrylog", beams: "carrybeam", planks: "carryplank", stone: "carrystone", iron: "carryiron", food: "carrysack", gold: "carrysack" };

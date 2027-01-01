/* How far each piece can be raised (Joseph, 23 Dec 2026: "all buildings need to be upgradable including walls and Palisades. Not all buildings require 5 levels").
   A level is still a number from 1 to 5, as it is in every town's plan, and it says how a piece looks, what it costs and what it does. What changes here is
   which of them he stops at: a workshop goes from its first to its third look and then to its best, and that is three steps. What stood on a level in between stays as it is. */
import { TYPES } from "./pieces.js";
import { QUARRY_NAMES } from "./stonework.js";
const FIVE = [1, 2, 3, 4, 5], THREE = [1, 3, 5], TWO = [1, 4], ONE = [1];
const STEPS = { /* the one that is built in ten stages (wonder.js) */ beacon: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], wall: [1, 2, 3, 4], palisade: THREE, ...Object.fromEntries(["house", "cottage", "townhouse", "manor", "keep", "barracks", "range", "stable", "townhall", "market", "warehouse", "granary"].map((t) => [t, FIVE])), ...Object.fromEntries(["well", "bridge", "fountain", "statue", "dock", "vineyard"].map((t) => [t, TWO])), ...Object.fromEntries(["stairs", "fence", "hedge", "torch", "lantern", "banner", "campfire", "tent", "stall", "cart", "haystack", "beehive", "arch", "aqueduct", "flowers", "rosearch", "bench", "sundial", "signpost", "barrels", "crates", "woodpile", "weapons", "target", "scarecrow"].map((t) => [t, ONE])) };
export const stepsOf = (type) => STEPS[type] || (TYPES[type] && TYPES[type].flora ? FIVE : THREE);
export const nextStep = (type, l = 1) => stepsOf(type).find((s) => s > l) || 0;
export const lastStep = (type, l = 1) => [...stepsOf(type)].reverse().find((s) => s < l) || 0;
/* which step it is on, and of how many: for the card */
export const rank = (type, l = 1) => { const S = stepsOf(type), i = S.filter((s) => s <= l).length; return [Math.max(1, i), S.length]; };
/* Named upgrade steps, indexed by saved grade. */
export const NAMED = { quarry: { 1: QUARRY_NAMES[0], 3: QUARRY_NAMES[1], 5: QUARRY_NAMES[2] }, wall: { 1: "Rough stone", 2: "Dressed stone", 3: "Cut blocks", 4: "Great wall" }, palisade: { 1: "Sharpened logs", 3: "Braced, with a walk behind", 5: "Banded with iron, and lit" } };
/* the stretch a tile is part of: the tiles of the same piece at the same level that touch, nearest first */
export function stretch(at, x, y, most = 40) { const a = at(x, y); if (!a) return []; const seen = new Set([x + "," + y]), Q = [[x, y]]; for (let i = 0; i < Q.length && Q.length < most; i++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = Q[i][0] + u, Y = Q[i][1] + v, k = X + "," + Y; if (seen.has(k) || Q.length >= most) continue; const b = at(X, Y); if (!b || b.type !== a.type || (b.level || 1) !== (a.level || 1)) continue; seen.add(k); Q.push([X, Y]); } return Q; }

// Advance the lowest benches by one purchasable step. A higher bench must
// never be charged twice when a new row is added to an existing quarry.
export function quarryUpgrade(R, selected) {
  const cells=R.quarries?.get(selected.id)?.cell?.site?.cells;
  if(!cells || cells.length<2)return [];
  let target=Infinity;
  const candidates=[];
  for(const c of cells){
    const b=c.face?.b;
    if(!b || b.type!=="quarry" || b.owner!==selected.owner || R.works[b.id] || R.layAt(b.x,b.y))return [];
    const level=nextStep("quarry",b.level);
    if(!level)continue;
    if(level<target){candidates.length=0;target=level;}
    if(level===target)candidates.push({...b,level});
  }
  // Snake across each row so adjacent tiles can travel as one crew order.
  return candidates.sort((a,b)=>a.y-b.y || (a.y%2 ? b.x-a.x : a.x-b.x));
}

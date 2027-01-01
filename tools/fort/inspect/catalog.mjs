/* Enumerates every Fort building type (levels 1..5, detail 0/1/2) plus home
   shape variants (one room, two rooms, L-shape, two floors) for the Fort Inspector.
   Imports ruler.js classes; touches no game files. */
import { TYPES, isBuilding } from "../../../pillars/mythos/fort/js/pieces.js";
import { model } from "../../../pillars/mythos/fort/js/draw.js";
import { Mesh } from "../../../pillars/mythos/fort/js/build.js";
import { stepsOf } from "../../../pillars/mythos/fort/js/grades.js";
import { SIZED } from "../../../pillars/mythos/fort/js/plan.js";

export const HOME_VARIANTS = [
  { id: "1room", label: "one room", plan: "1" },
  { id: "2room", label: "two rooms", plan: "11" },
  { id: "Lshape", label: "L-shape", plan: "11/10" },
  { id: "2floor", label: "two floors", plan: "2" },
];

export const DETAIL_LEVELS = [0, 1, 2]; // 0 = high/close, 1 = mid, 2 = low/far

const HOME_TYPES = new Set(["cottage", "house", "roundhouse", "townhouse", "manor"]);
const CIVIC_TYPES = new Set([
  "keep", "townhall", "chapel", "shrine", "theater", "library", "school",
  "bank", "bathhouse", "embassy", "clocktower", "observatory", "magetower",
  "healer", "inn", "tavern", "serai", "barracks", "market", "lighthouse", "firehouse",
]);

/* Classify a building type into ruler.js's three classes: home | work | civic */
export function buildingClass(type) {
  if (HOME_TYPES.has(type)) return "home";
  if (CIVIC_TYPES.has(type)) return "civic";
  return "work";
}

/* Resolve the primary model key for a non-sized building at a given level. */
export function resolveModelKey(type, level) {
  const candidates = [`big_${type}:${level}`, `${type}:${level}`];
  for (const key of candidates) {
    try {
      const B = new Mesh(2);
      model(B, key);
      if (B.idx.length > 0) return key;
    } catch (_) {
      // try next candidate
    }
  }
  return null;
}

/* Enumerate all building specs to inspect.
   Each spec: { id, type, level, variant, plan, key, cls, isHome } */
export function enumerateBuildings({ types: filterTypes = null, levels: filterLevels = null } = {}) {
  const specs = [];
  const allTypes = Object.keys(TYPES).filter((t) => TYPES[t] && isBuilding(t));

  for (const type of allTypes) {
    if (filterTypes && !filterTypes.includes(type)) continue;
    const validLevels = (stepsOf(type) || [1]).filter((l) => l >= 1 && l <= 5);
    const levels = filterLevels ? validLevels.filter((l) => filterLevels.includes(l)) : validLevels;
    const cls = buildingClass(type);

    if (SIZED.has(type)) {
      /* Homes: test all 4 required shape variants (1-room, 2-room, L-shape, 2-floor) at every level 1..5 */
      for (const level of levels) {
        for (const v of HOME_VARIANTS) {
          const key = `home_${v.plan}_0_0.0_${type}:${level}`;
          specs.push({
            id: `${type}:${level}:${v.id}`,
            type,
            level,
            variant: v.id,
            variantLabel: v.label,
            plan: v.plan,
            key,
            cls,
            isHome: true,
          });
        }
      }
    } else {
      for (const level of levels) {
        const key = resolveModelKey(type, level);
        if (!key) continue;
        specs.push({
          id: `${type}:${level}`,
          type,
          level,
          variant: "default",
          variantLabel: "default",
          plan: null,
          key,
          cls,
          isHome: false,
        });
      }
    }
  }

  return specs;
}

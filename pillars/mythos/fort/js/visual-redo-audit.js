/* Priority 5 Visual Redo Queue & Rendered Forest Audit (PR #18).
   Verifies live scale hierarchy, placement rules, species variety, living forest expansion,
   and visual-rendering contracts directly against live Fort modules. */
import { TYPES, FOOT } from "./pieces.js";
import { DOOR, HEADROOM, STAIR, WAY, PERSON } from "./ruler.js";
import { TREE } from "./woods.js";
import { KIND, cellOf, bareOf } from "./flora.js";
import { seasonTint, layoutLabels } from "./map.js";

export const FOREST_SPECIES = Object.freeze([
  "oak", "pine", "birch", "poplar", "willow", "ash", "yew", "beech", "cedar", "shrub",
]);

export const VISUAL_SCALE_TARGETS = Object.freeze({
  wall: { tile: true, link: "wall" },
  gate: { tile: true, link: "wall" },
  stairs: { tile: true, paint: 1 },
  inn: { foot: [2, 2], multiStorey: true },
  quarry: { surface: 13, paint: 1 },
  market: { foot: [3, 3] },
  lumber: { foot: [3, 2] },
  warehouse: { foot: [3, 2] },
  houseHierarchy: ["house", "cottage", "townhouse", "manor"],
});

export function auditVisualRedoQueue() {
  const checks = [];

  /* 1. Wall / gate / stairs scale & placement metadata */
  const wallOk = TYPES.wall?.link === "wall" && TYPES.gate?.link === "wall" && TYPES.stairs?.paint === 1 && STAIR.w > 0 && DOOR.home.h >= PERSON && DOOR.civic.h > DOOR.home.h;
  checks.push({ id: "wall_gate_stairs", ok: !!wallOk, detail: `DOOR.home.h=${DOOR.home.h}, PERSON=${PERSON}, STAIR.w=${STAIR.w}` });

  /* 2. Key civic & resource footprints (inn, quarry, market, lumber, warehouse) */
  const footEq = (k, w, d) => Array.isArray(FOOT[k]) && FOOT[k][0] === w && FOOT[k][1] === d;
  const footprintsOk = footEq("inn", 2, 2) && footEq("market", 3, 3) && footEq("lumber", 3, 2) && footEq("warehouse", 3, 2) && TYPES.quarry?.surface === 13 && TYPES.quarry?.paint === 1;
  checks.push({ id: "core_building_scale", ok: !!footprintsOk, detail: `inn=${FOOT.inn}, market=${FOOT.market}, lumber=${FOOT.lumber}, warehouse=${FOOT.warehouse}` });

  /* 3. House hierarchy: house, cottage, townhouse, manor (manor is 3x3) */
  const houseHierarchyOk = VISUAL_SCALE_TARGETS.houseHierarchy.every((k) => TYPES[k]?.cat === "Housing") && footEq("manor", 3, 3) && HEADROOM.home >= PERSON && WAY > 0 && DOOR.home.w > WAY;
  checks.push({ id: "house_hierarchy", ok: !!houseHierarchyOk, detail: `manor=${FOOT.manor}, HEADROOM.home=${HEADROOM.home}, WAY=${WAY}` });

  /* 4. Forest species variety rendered in woods.js + flora.js */
  const missingSpecies = FOREST_SPECIES.filter((sp) => {
    const fk = sp === "yew" ? "wildyew" : sp;
    return !TREE[sp] || KIND[fk] === undefined || typeof cellOf(fk, 0.5) !== "number" || typeof bareOf(fk, 0.5) !== "number";
  });
  checks.push({ id: "forest_species_variety", ok: missingSpecies.length === 0, detail: missingSpecies.length ? `missing: ${missingSpecies.join(",")}` : `${FOREST_SPECIES.length} species mapped` });

  /* 5. Terrain / minimap seasonal & label de-overlap contracts */
  const winterSnow = seasonTint(100, 120, 90, 5, 0.1, "winter");
  const labels = layoutLabels([{ id: "town", name: "Town", at: [2500, 2500] }, { id: "camp", name: "Raiders", at: [2550, 2550] }], 0, 1);
  const mapOk = winterSnow[0] > 150 && winterSnow[2] > 150 && labels.length === 2;
  checks.push({ id: "terrain_fog_minimap", ok: !!mapOk, detail: `winterSnowRGB=${winterSnow.map((v) => Math.round(v)).join(",")}` });

  return { ok: checks.every((c) => c.ok), checks };
}

/* Inspector Family 3: Carrier/hauling routing + closest-resource + pathfinding
   target truth (Section 2.3).
   Flags:
   - Worker choosing a farther valid resource/tree when a closer valid one exists.
   - Worker chopping/targeting empty air (target tile has no valid tree/resource).
   - Felled tree not removed (infinite wood from same tree) or tree appearing out of fog.
   - Hauling failing to boot up automatically when a producer yard has stock and
     warehouse has space. */
import { createSimTown, makeBldg, stepSim, TOWN_X, TOWN_Y } from "../harness.mjs";

export function inspectHauling({ resourceCases = null, autoHaulCheck = null } = {}) {
  const faults = [];

  /* 1. Closest-resource & target-validity verification (supports both synthetic cases & live probes) */
  if (Array.isArray(resourceCases)) {
    for (const rc of resourceCases) {
      const validTargets = (rc.trees || []).filter((t) => t.alive && !t.inFog);
      if (!rc.chosen) {
        if (validTargets.length > 0) {
          faults.push({
            family: 3,
            code: "worker_ignored_available_resource",
            severity: "high",
            worker: rc.worker || "feller",
            message: `${rc.worker || "feller"} found no target despite ${validTargets.length} valid tree(s) nearby.`,
          });
        }
        continue;
      }
      if (!rc.chosen.alive) {
        faults.push({
          family: 3,
          code: "chopping_empty_air",
          severity: "critical",
          worker: rc.worker || "feller",
          target: rc.chosen.id,
          message: `${rc.worker || "feller"} targeted dead/empty tile "${rc.chosen.id}" (chopping air).`,
        });
      }
      if (rc.chosen.inFog) {
        faults.push({
          family: 3,
          code: "resource_from_fog",
          severity: "high",
          worker: rc.worker || "feller",
          target: rc.chosen.id,
          message: `${rc.worker || "feller"} targeted hidden/unrevealed resource "${rc.chosen.id}" out of fog.`,
        });
      }
      if (validTargets.length > 1 && rc.origin) {
        const dist = (t) => Math.hypot(t.x - rc.origin[0], t.y - rc.origin[1]);
        const chosenDist = dist(rc.chosen);
        const closest = validTargets.reduce((best, t) => (dist(t) < dist(best) ? t : best), validTargets[0]);
        const closestDist = dist(closest);
        if (chosenDist > closestDist + 0.5) {
          faults.push({
            family: 3,
            code: "not_closest_resource",
            severity: "high",
            worker: rc.worker || "feller",
            chosenId: rc.chosen.id,
            closestId: closest.id,
            measured: +chosenDist.toFixed(2),
            required: +closestDist.toFixed(2),
            message: `${rc.worker || "feller"} walked past closer tree "${closest.id}" (${closestDist.toFixed(1)}) to "${rc.chosen.id}" (${chosenDist.toFixed(1)}).`,
          });
        }
      }
      if (rc.afterFell && rc.afterFell.stillAlive) {
        faults.push({
          family: 3,
          code: "felled_tree_not_removed",
          severity: "critical",
          target: rc.chosen.id,
          message: `Felled tree "${rc.chosen.id}" was not removed after harvesting.`,
        });
      }
    }
  }

  /* 2. Automatic hauling boot-up check on live Realm + Haul */
  if (autoHaulCheck) {
    const res = autoHaulCheck();
    if (!res.hauled) {
      faults.push({
        family: 3,
        code: "hauling_did_not_boot",
        severity: "critical",
        message: "Hauling did not automatically boot up when producer yard held stock and warehouse had space.",
      });
    }
  } else {
    const sim = createSimTown([
      makeBldg("quarry", TOWN_X, TOWN_Y),
      makeBldg("warehouse", TOWN_X - 6, TOWN_Y),
      ...Array.from({ length: 8 }, (_, i) => makeBldg("house", TOWN_X - 12, TOWN_Y - 8 + i * 2)),
    ]);
    const yard = [...(sim.R.yards?.values() || [])][0];
    if (yard) {
      sim.R.res.stone = 0;
      yard.goods.stone = 20;
      const beforeStone = sim.R.res.stone;
      stepSim(sim.R, 45);
      const hauledOut = yard.goods.stone < 20 || sim.R.res.stone > beforeStone;
      if (!hauledOut) {
        faults.push({
          family: 3,
          code: "hauling_did_not_boot",
          severity: "critical",
          building: "quarry",
          message: "Haul did not automatically move stone from quarry yard to warehouse within 45s.",
        });
      }
    }
  }

  return {
    family: 3,
    name: "hauling_and_targets",
    faults,
  };
}

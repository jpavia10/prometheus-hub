/* Check 2: Headroom over every floor and over every step of a stair.
   Imports HEADROOM and PERSON directly from ruler.js (never copies numbers). */
import { HEADROOM, PERSON } from "../../../../pillars/mythos/fort/js/ruler.js";

const SLAB_THICKNESS = 0.012;
const TOL = 1e-3;

function pointInWell(well, x, z) {
  if (!well || !well.box) return false;
  return x >= well.box.x0 - 0.02 && x <= well.box.x1 + 0.02 && z >= well.box.z0 - 0.02 && z <= well.box.z1 + 0.02;
}

export function checkHeadroom({ spec, exterior, interior }) {
  const faults = [];
  if (!interior || !interior.hasInterior || !Array.isArray(interior.floors)) return faults;

  const reqFloor = HEADROOM[spec.cls] || HEADROOM.work;
  const reqStair = HEADROOM.stair;
  const storey = interior.storey;
  const extTopY = exterior?.bounds?.y1 ?? Infinity;

  for (let f = 0; f < interior.floors.length; f++) {
    const fl = interior.floors[f];
    const isTop = f === interior.floors.length - 1;

    /* 1. Floor-to-ceiling headroom on floor f */
    const clearHeight = isTop
      ? Math.min(storey, Math.max(0, extTopY - fl.yFloor))
      : Math.max(0, storey - SLAB_THICKNESS);

    if (clearHeight + TOL < reqFloor) {
      const belowPerson = clearHeight + TOL < PERSON;
      faults.push({
        check: 2,
        code: "floor_headroom_low",
        severity: belowPerson ? "critical" : "high",
        building: spec.id,
        floor: f,
        measured: +clearHeight.toFixed(4),
        required: reqFloor,
        ratioToPerson: +(clearHeight / PERSON).toFixed(2),
        message: `${spec.id} floor ${f} headroom is ${clearHeight.toFixed(3)} tiles, below ${spec.cls} ruler ${reqFloor} (${(clearHeight / PERSON).toFixed(2)}× person).`,
      });
    }

    /* 2. Headroom over every step of every stair on floor f */
    const nextFloor = interior.floors[f + 1] || null;
    const ceilingY = fl.yFloor + storey - SLAB_THICKNESS;
    const upperCeilingY = nextFloor ? nextFloor.yFloor + storey - SLAB_THICKNESS : Math.min(extTopY, ceilingY + storey);

    for (let si = 0; si < (fl.stairs || []).length; si++) {
      const st = fl.stairs[si];
      let worstClear = Infinity;
      let worstStep = -1;
      let worstAt = null;

      for (let i = 0; i < (st.steps || []).length; i++) {
        const step = st.steps[i];
        /* If an upper floor stair well opens over this step, headroom extends to the upper ceiling */
        const coveredByWell = nextFloor && (nextFloor.wells || []).some((w) => pointInWell(w, step.cx, step.cz));
        const overheadY = coveredByWell ? upperCeilingY : ceilingY;
        const stepClear = overheadY - step.yTop;
        if (stepClear < worstClear) {
          worstClear = stepClear;
          worstStep = i;
          worstAt = [step.cx, step.yTop, step.cz];
        }
      }

      if (worstStep >= 0 && worstClear + TOL < reqStair) {
        const belowPerson = worstClear + TOL < PERSON;
        faults.push({
          check: 2,
          code: "stair_step_headroom_low",
          severity: belowPerson ? "critical" : "high",
          building: spec.id,
          floor: f,
          stairIndex: si,
          stepIndex: worstStep,
          measured: +worstClear.toFixed(4),
          required: reqStair,
          at: worstAt,
          message: `${spec.id} floor ${f} stair step ${worstStep + 1} has only ${worstClear.toFixed(3)} headroom, below stair ruler ${reqStair}.`,
        });
      }
    }
  }

  return faults;
}

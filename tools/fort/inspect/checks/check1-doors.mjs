/* Check 1: Door too low or narrow for a person, including arched and hand-drawn
   doors that measure-buildings.mjs misses.
   Imports DOOR and PERSON directly from ruler.js (never copies numbers). */
import { DOOR, PERSON } from "../../../../pillars/mythos/fort/js/ruler.js";

const TOL = 1e-3;

export function checkDoors({ spec, exterior, hasInterior }) {
  const faults = [];
  const req = DOOR[spec.cls] || DOOR.work;
  const doors = exterior?.doors || [];

  if (!doors.length) {
    /* Only flag missing door when the building has rooms / an interior people enter */
    if (hasInterior) {
      faults.push({
        check: 1,
        code: "door_missing",
        severity: "high",
        building: spec.id,
        detail: exterior?.detail ?? 0,
        measured: null,
        required: { h: req.h, w: req.w },
        message: `${spec.id} (detail ${exterior?.detail ?? 0}) has an interior but no measurable exterior door.`,
      });
    }
    return faults;
  }

  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    if (d.h + TOL < req.h) {
      const belowPerson = d.h + TOL < PERSON;
      faults.push({
        check: 1,
        code: "door_too_low",
        severity: belowPerson ? "critical" : "high",
        building: spec.id,
        detail: exterior?.detail ?? 0,
        doorIndex: i,
        source: d.source,
        measured: d.h,
        required: req.h,
        ratioToPerson: +(d.h / PERSON).toFixed(2),
        at: [d.x, d.y, d.z],
        message: `${spec.id} (detail ${exterior?.detail ?? 0}) ${d.source} door height ${d.h.toFixed(3)} is below ${spec.cls} ruler ${req.h} (${(d.h / PERSON).toFixed(2)}× person${belowPerson ? " — shorter than a person" : ""}).`,
      });
    }
    if (d.w + TOL < req.w) {
      faults.push({
        check: 1,
        code: "door_too_narrow",
        severity: "high",
        building: spec.id,
        detail: exterior?.detail ?? 0,
        doorIndex: i,
        source: d.source,
        measured: d.w,
        required: req.w,
        at: [d.x, d.y, d.z],
        message: `${spec.id} (detail ${exterior?.detail ?? 0}) ${d.source} door width ${d.w.toFixed(3)} is narrower than ${spec.cls} ruler ${req.w}.`,
      });
    }
  }

  return faults;
}

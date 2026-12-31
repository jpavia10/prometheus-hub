/* Check 4: A person can walk from the door to every room and stair with the
   furniture in place. Imports WAY directly from ruler.js (never copies numbers). */
import { WAY } from "../../../../pillars/mythos/fort/js/ruler.js";
import { buildFloorNavGrid } from "../navgrid.mjs";

export function checkWalkability({ spec, interior }) {
  const faults = [];
  if (!interior || !interior.hasInterior || !Array.isArray(interior.floors)) return faults;

  for (let f = 0; f < interior.floors.length; f++) {
    const fl = interior.floors[f];
    const rooms = fl.rooms || [];
    if (!rooms.length) continue;

    const nav = buildFloorNavGrid(fl, { clearance: WAY / 2 });

    if (nav.startBlocked) {
      faults.push({
        check: 4,
        code: "entry_blocked",
        severity: "critical",
        building: spec.id,
        floor: f,
        message: `${spec.id} floor ${f} ${f === 0 ? "front door" : "stair arrival"} is immediately blocked by furniture (clear width < ${WAY}).`,
      });
      continue;
    }

    /* Every room on floor f must be reachable from the door / stair arrival */
    for (let ri = 0; ri < rooms.length; ri++) {
      const r = rooms[ri];
      const res = nav.roomReachable(r);
      if (!res.ok) {
        faults.push({
          check: 4,
          code: "room_unreachable",
          severity: "critical",
          building: spec.id,
          floor: f,
          roomIndex: ri,
          at: [(r.x0 + r.x1) / 2, fl.yFloor, (r.z0 + r.z1) / 2],
          message: `${spec.id} floor ${f} room ${ri + 1} cannot be reached from the ${f === 0 ? "front door" : "stair arrival"} with furniture in place (needs ${WAY} clear passage).`,
        });
      }
    }

    /* Every stair on floor f must be reachable from the door / stair arrival */
    for (let si = 0; si < (fl.stairs || []).length; si++) {
      const st = fl.stairs[si];
      const bx = st.bottomPos[0] - st.dir[0] * 0.08;
      const bz = st.bottomPos[1] - st.dir[1] * 0.08;
      if (!nav.reachable(bx, bz, WAY)) {
        faults.push({
          check: 4,
          code: "walk_to_stair_blocked",
          severity: "critical",
          building: spec.id,
          floor: f,
          stairIndex: si,
          at: [bx, fl.yFloor, bz],
          message: `${spec.id} floor ${f} path from ${f === 0 ? "front door" : "arrival"} to stair ${si + 1} is blocked by furniture.`,
        });
      }
    }
  }

  return faults;
}

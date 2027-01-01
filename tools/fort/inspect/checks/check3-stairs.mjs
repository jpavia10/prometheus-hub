/* Check 3: Stairs — width, slope, free landing at both ends, and reachable from
   the front door. Imports STAIR and WAY directly from ruler.js (never copies numbers). */
import { STAIR, WAY } from "../../../../pillars/mythos/fort/js/ruler.js";
import { buildFloorNavGrid } from "../navgrid.mjs";

const TOL = 1e-3;

function landingBox(pos, dir, length, width) {
  const [px, pz] = pos;
  const [ux, uz] = dir;
  /* Landing extends from pos along dir for `length`, with perpendicular half-width `width / 2` */
  const ex = px + ux * length;
  const ez = pz + uz * length;
  const nx = -uz * (width / 2);
  const nz = ux * (width / 2);
  const xs = [px + nx, px - nx, ex + nx, ex - nx];
  const zs = [pz + nz, pz - nz, ez + nz, ez - nz];
  return {
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    z0: Math.min(...zs),
    z1: Math.max(...zs),
  };
}

export function checkStairs({ spec, interior }) {
  const faults = [];
  if (!interior || !interior.hasInterior || !Array.isArray(interior.floors)) return faults;

  const navByFloor = interior.floors.map((fl) => buildFloorNavGrid(fl, { clearance: WAY / 2 }));

  for (let f = 0; f < interior.floors.length; f++) {
    const fl = interior.floors[f];
    const nav = navByFloor[f];
    const nextNav = navByFloor[f + 1] || null;

    for (let si = 0; si < (fl.stairs || []).length; si++) {
      const st = fl.stairs[si];

      /* a stair of a floor plan is measured by the ruler's line for homes */
      const R = st.planned ? STAIR.home : STAIR;
      const maxSlope = (R.rise / R.run) * 1.2; // 20% tolerance over ideal rise/run ratio

      /* 1. Stair width */
      if (st.width + TOL < R.w) {
        faults.push({
          check: 3,
          code: "stair_too_narrow",
          severity: "high",
          building: spec.id,
          floor: f,
          stairIndex: si,
          measured: st.width,
          required: R.w,
          at: [st.x, fl.yFloor, st.z],
          message: `${spec.id} floor ${f} stair width ${st.width.toFixed(3)} is narrower than ruler ${R.w}.`,
        });
      }

      /* 2. Stair slope (rise/run) */
      if (st.slope > maxSlope + TOL || st.rise > R.rise * 1.25 + TOL || st.run + TOL < R.run * 0.8) {
        faults.push({
          check: 3,
          code: "stair_too_steep",
          severity: "high",
          building: spec.id,
          floor: f,
          stairIndex: si,
          measured: { slope: st.slope, rise: st.rise, run: st.run },
          required: { maxSlope: +maxSlope.toFixed(3), rise: R.rise, run: R.run },
          at: [st.x, fl.yFloor, st.z],
          message: `${spec.id} floor ${f} stair slope ${st.slope.toFixed(2)} (rise ${st.rise.toFixed(3)} / run ${st.run.toFixed(3)}) exceeds ruler (${R.rise}/${R.run}).`,
        });
      }

      /* 3. Free landing at bottom end (extends backwards from bottomPos along -dir) */
      const botDir = [-st.dir[0], -st.dir[1]];
      const botLanding = landingBox(st.bottomPos, botDir, R.landing, Math.min(R.w, st.width));
      if (!nav.boxClear(botLanding)) {
        faults.push({
          check: 3,
          code: "stair_bottom_landing_blocked",
          severity: "high",
          building: spec.id,
          floor: f,
          stairIndex: si,
          required: R.landing,
          at: [st.bottomPos[0], fl.yFloor, st.bottomPos[1]],
          message: `${spec.id} floor ${f} stair lacks a clear ${R.landing} landing at the bottom step (blocked by wall or furniture).`,
        });
      }

      /* 4. Free landing at top end (extends forwards from topPos along +dir on upper floor if present) */
      const topNav = nextNav || nav;
      const topLanding = landingBox(st.topPos, st.topDir || st.dir, R.landing, Math.min(R.w, st.width));
      if (!topNav.boxClear(topLanding)) {
        faults.push({
          check: 3,
          code: "stair_top_landing_blocked",
          severity: "high",
          building: spec.id,
          floor: f,
          stairIndex: si,
          required: R.landing,
          at: [st.topPos[0], fl.yFloor + interior.storey, st.topPos[1]],
          message: `${spec.id} floor ${f} stair lacks a clear ${R.landing} landing at the top step.`,
        });
      }

      /* 5. Reachable from the front door (or arrival well on upper floors) */
      const entryX = st.bottomPos[0] + botDir[0] * (R.landing * 0.5);
      const entryZ = st.bottomPos[1] + botDir[1] * (R.landing * 0.5);
      if (!nav.reachable(entryX, entryZ, WAY)) {
        faults.push({
          check: 3,
          code: "stair_unreachable",
          severity: "critical",
          building: spec.id,
          floor: f,
          stairIndex: si,
          at: [entryX, fl.yFloor, entryZ],
          message: `${spec.id} floor ${f} stair cannot be reached from the ${f === 0 ? "front door" : "arrival stairwell"} with furniture in place.`,
        });
      }
    }
  }

  return faults;
}

/* The settlers who came with Joseph: 9 named founding refugees (exact capacity of 3 starting houses).
   Reconciled 1-to-1 with OpeningFoundingController and Realm.baseCampBeds:
   - The finished camp and the construction sequence share the same footprint
     at the chosen clearing: it is the last moment of the sequence (camp-raising.js).
   - Exact 9 settler slots (no extra anonymous folk) and 3 parked wagon bays (no phantom log walkers).
   - Disperses cleanly once homes house the founding settlers or something is built on their ground. */
import { PARK, SEATS } from "./camp-raising.js";
export const AT = [2504.6, 2502.6], ROOM = 4;
const HOMES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "keep", "inn"]);

export const campOrigin = (opening) => (
  opening && typeof opening.campCenter === "function"
    ? opening.campCenter()
    : opening?.selectedSite
      ? [opening.selectedSite.x + 0.5, opening.selectedSite.y + 0.5]
      : AT
);

export const camped = (blocks, opening = null) => {
  if (opening && !opening.established && opening.phase !== "camp_complete") return false;
  const origin = campOrigin(opening);
  return !blocks.some(
    (b) => HOMES.has(b.type) || (Math.abs(b.x + 0.5 - origin[0]) < ROOM && Math.abs(b.y + 0.5 - origin[1]) < ROOM)
  );
};

/* What stands in it is drawn by camp-gl.js out of the parts it was set up from (camp-parts.js), and where each of them is says camp-raising.js.
   3 parked refugee wagons matching the 3 opening wagon bays (bay_0, bay_1, bay_2) */
export const WAGONS = PARK.map((p) => [p.x, p.y, p.yaw]);
export const HORSES = PARK.slice(0, 2).flatMap((p) => [-1, 1].map((e) => [p.x + Math.sin(p.yaw) * (p.len + .36) + Math.cos(p.yaw) * e * .098, p.y + Math.cos(p.yaw) * (p.len + .36) - Math.sin(p.yaw) * e * .098, p.yaw]));

/* Exact 9 founding settler slots (reconciled 1-to-1 with OpeningFoundingController.refugees) */
export const FOLK = SEATS;

/* Zero phantom log-chopping walkers: all wood production must come from a real Lumber Camp */
export const WALKS = [];


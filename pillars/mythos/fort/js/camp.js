/* The settlers who came with Joseph: 9 named founding refugees (exact capacity of 3 starting houses).
   Reconciled 1-to-1 with OpeningFoundingController and Realm.baseCampBeds:
   - The finished camp and the construction sequence share the same footprint
     at the chosen clearing. The opening director raises them in sequence.
   - Exact 9 settler slots (no extra anonymous folk) and 3 parked wagon bays (no phantom log walkers).
   - Disperses cleanly once homes house the founding settlers or something is built on their ground. */
export const AT = [2504.6, 2502.6], ROOM = 4;
const PI = Math.PI, HOMES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "keep", "inn"]);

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

/* What stands at the founded camp: campfire, 3 refugee tents, 2 supply carts, banner, torches */
export const THINGS = [
  ["campfire:3", 0, 0, .3, 1.15],
  ["tent:2", -1.35, -1.15, .85, 1.15],
  ["tent:3", .35, -1.75, .1, 1.1],
  ["tent:1", 1.47, -1.21, -.15, 1.1],
  ["cart:3", 1.35, .98, .9, 1],
  ["cart:2", -1.65, .58, 2.3, 1],
  ["haystack:1", -2.03, -.64, 0, .62],
  ["banner:2", -.55, -.95, .5, 1],
  ["torch:1", 1.01, -.48, 0, .8],
  ["torch:1", -1.8, -.2, 0, .8],
];

/* 3 parked refugee wagons matching the 3 opening wagon bays (bay_0, bay_1, bay_2) */
export const WAGONS = [[2.0, 2.0, 1.25], [0.0, 2.0, 1.55], [-2.0, 2.0, 1.85]];
export const HORSES = [[2.35, 1.35, .7], [0.35, 1.35, 1.4], [-1.65, 1.35, 2.1], [-2.35, 1.55, .4]];

/* Exact 9 founding settler slots (reconciled 1-to-1 with OpeningFoundingController.refugees) */
const sit = (a, who, act = 10) => [Math.sin(a) * .47, Math.cos(a) * .47, a + PI, act, who];
export const FOLK = [
  sit(.5, "man"),
  sit(1.35, "bearded"),
  sit(2.5, "woman"),
  sit(-1.9, "farmer"),
  sit(-.6, "woman", 0),
  [-1.55, 1.2, 1.1, 11, "man"],
  [1.5, .25, 1.9, 5, "bearded"],
  [.75, -1.15, -.9, 0, "woman"],
  [-.75, .75, .6, 11, "farmer"],
];

/* Zero phantom log-chopping walkers: all wood production must come from a real Lumber Camp */
export const WALKS = [];

// Each item uses the final model and footing. Stages count halves of a
// second at the provisional 45-second pace. A reload resumes the same stage.
const sequence = [[79,10],[6,17],[26,17],[46,17],[1,6],[3,6],[60,7],[66,11],[75,6],[77,6]];
export function raised(index, stage) {
  if(stage == null) return 1;
  const [begin, span]=sequence[index];
  const f=Math.min(1, Math.max(0,(stage-begin)/span));
  return f*f*(3-2*f);
}

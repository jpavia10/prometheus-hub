/* One ruler for everything in the Fort (Joseph, 30 Dec 2026: "they all need to be compared and contrasted against each other"). Lengths in tiles, everything measured by a grown person. The homes (house, cottage, townhouse) are built to it;
   the other buildings are not yet. When Astra settles the scale of the whole world, it is changed here. docs/agents/handoffs/claude-scale-facts-20261230.md has what the buildings measure without it */
export const PERSON = .258; /* a man, from his soles to the top of his head, as the game draws him */
export const METER = PERSON / 1.75; /* so a tile is 6.8 m */
export const DOOR = { home: { h: .40, w: .20 }, work: { h: .38, w: .19 }, civic: { h: .46, w: .26 } }; /* the opening, clear of its frame */
export const STOREY = { home: .56, work: .52, civic: .65 }; /* from floor to floor */
export const HEADROOM = { home: .50, work: .46, civic: .58, stair: .33 }; /* the least that is clear over a floor, and over any step of a stair */
export const STAIR = { w: .15, rise: .030, run: .040, landing: .16, /* in a home, where there is less room: a flight as wide as a person needs, 10 steps up to a landing and 10 back beside it, at 39 degrees (houseplan.js) */ home: { w: .122, rise: .028, run: .035, landing: .124 } }; /* a step, and the free floor before the first and after the last */
export const WAY = .12; /* the least free width between things a person walks through */
export const EYE = .240;
export const WINDOW = { home: { y: .165, h: .215, w: .125, up: .150, uph: .220 } }; /* its sill, its height, its width; and upstairs */

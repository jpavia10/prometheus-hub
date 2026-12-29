/* Stone blocks and metal ingots, stacked in proportion to quantity / capacity.

   stockyard.js places stone and iron as instanced kit pieces on fixed yard racks,
   and goods.js `aboard` lays them on cart beds. Neither is a free-standing pile
   you can drop into a building or prop. This module is that pile, Mesh-built:
     stone, ashlar, brick  dressed blocks in running bond, each course offset half a block;
     iron, silver, gold, copper, lead, tin
                           trapezoid ingots ("pigs") laid in cross-hatched courses,
                           alternate courses turned 90 degrees, as smiths stack them.

   Interface
   ---------
   ingotStack(B, opts)   draws at the current transform, centred on x/z, base at y=0.
     opts.good      "stone" | "ashlar" | "brick" | "iron" | "gold" | "silver" | ... (STACKS).
     opts.quantity  units held.
     opts.capacity  units in a full stack. Required (no canonical scale).
     opts.per       units each visible piece stands for. Required.
     opts.cols      pieces along x per course. opts.rows pieces along z. Defaults per good.
   Shows ceil(quantity / per) pieces, capped at the capacity's piece count; courses fill
   bottom-up, so a part stack has a part-filled top course. Metal sits on a low pallet.
   Returns { pieces, of, fill }.

   stackPieces(n, cols, rows)  pure layout: [[col, row, course]] for n pieces (testable).

   Purely visual; reads and writes no economy or ledger state. */
import { MAT, tone } from "./build.js";
import { crateFill } from "./producecrate.js";

const rgb = (a) => "#" + a.map((v) => v.toString(16).padStart(2, "0")).join("");

export const STACKS = {
  stone: { kind: "block", w: .05, h: .028, d: .036, cols: 3, rows: 2, c: "#b3a895", m: MAT.RUBBLE },
  ashlar: { kind: "block", w: .048, h: .028, d: .07, cols: 3, rows: 1, c: "#c3bca6", m: MAT.ASHLAR },
  brick: { kind: "block", w: .034, h: .018, d: .05, cols: 4, rows: 2, c: "#b35936", m: MAT.BRICK },
  iron: { kind: "pig", w: .05, h: .012, d: .016, cols: 2, rows: 3, c: "#5d6066" },
  gold: { kind: "pig", w: .032, h: .009, d: .014, cols: 2, rows: 3, c: "#e0b54a" },
  silver: { kind: "pig", w: .034, h: .009, d: .014, cols: 2, rows: 3, c: "#c9ccd0" },
  copper: { kind: "pig", w: .045, h: .011, d: .016, cols: 2, rows: 3, c: "#b8693a" },
  lead: { kind: "pig", w: .05, h: .012, d: .017, cols: 2, rows: 3, c: "#6f7378" },
  tin: { kind: "pig", w: .045, h: .011, d: .016, cols: 2, rows: 3, c: "#a9aeb2" }
};

export const stackPieces = (n, cols, rows) => {
  const o = [], per = cols * rows;
  for (let k = 0; k < n; k++) { const c = Math.floor(k / per), q = k % per; o.push([q % cols, Math.floor(q / cols), c]); }
  return o;
};

export function ingotStack(B, { good = "stone", quantity = 0, capacity = 0, per = 0, cols, rows } = {}) {
  const S = STACKS[good] || STACKS.stone, fill = crateFill(quantity, capacity);
  const of = per > 0 ? Math.ceil(capacity / per) : 0, n = per > 0 ? Math.min(of, Math.ceil(Math.max(0, +quantity || 0) / per - 1e-9)) : 0;
  const C = cols || S.cols, R = rows || S.rows, { w, h, d } = S;
  if (S.kind === "pig") {
    /* pallet: two runners and a deck sized to the footprint of a course */
    const span = Math.max(C * w, R * d) * 1.12 + .01, ph = .008;
    for (const x of [-span * .35, span * .35]) B.box(x, 0, 0, .01, ph * .6, span, { m: MAT.PLANK, c: "#5b412b", ao: 1 });
    B.box(0, ph * .6, 0, span, ph * .4, span, { m: MAT.PLANK, c: "#8a6442", ao: 1 });
    /* a course is a square of C x R ingots; odd courses turn 90 degrees */
    const side = Math.max(C * w, R * d);
    for (const [c, r, course] of stackPieces(n, C, R)) {
      const turn = course & 1, y = ph + course * h, step = side / R, x = (c - (C - 1) / 2) * (side / C), z = (r - (R - 1) / 2) * step;
      const tint = rgb(tone(S.c, .9 + ((c * 7 + r * 3 + course * 5) % 5) * .04));
      B.at(turn ? z : x, y, turn ? x : z, turn ? Math.PI / 2 : 0, () => {
        /* trapezoid pig: wide base, narrow top */
        B.box(0, 0, 0, w * .96, h * .98, d * .92, { m: MAT.METAL, c: tint, ao: 1, taper: d * .18 });
      });
    }
  } else {
    for (const [c, r, course] of stackPieces(n, C, R)) {
      /* running bond: courses shift by half a block, alternating either side of centre */
      const x = (c - (C - 1) / 2) * w * 1.02 + (course & 1 ? w * .25 : -w * .25);
      const tint = rgb(tone(S.c, .88 + ((c * 5 + r * 11 + course * 3) % 6) * .03));
      B.box(x, course * h, (r - (R - 1) / 2) * d * 1.02, w * .98, h * .98, d * .98, { m: S.m, c: tint, ao: 1, taper: .001 });
    }
  }
  return { pieces: n, of, fill };
}

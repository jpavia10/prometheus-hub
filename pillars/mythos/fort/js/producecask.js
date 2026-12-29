/* Barrels and casks with visible quantity.

   Reuses cooper.js `cask` (hooped, Mesh-compatible, can lie on its side) for
   closed casks. Adds the one thing the existing barrels cannot show: how much is
   left. A broached cask stands upright with its head off and the liquid level
   visible inside; a store of many casks is a cradled pyramid of full ones lying
   down with the broached one standing beside it.

   Interface
   ---------
   openCask(B, opts)   one upright cask, head removed, contents at proportional height.
     opts.good      "beer" | "wine" | "cider" | "mead" | "milk" | "honey" | "lard" |
                    "water" | ... (see CASK_LIQUOR; unknown keys use a dark brown).
     opts.quantity  units held.
     opts.capacity  units when brim-full. Required (no canonical scale); 0 draws empty.
     opts.r, opts.h radius and height. Default .034 x .080 (cooper.js p_barrels).
   Returns { fill }.

   caskStack(B, opts)  many casks: ceil(capacity / per) places.
     opts.quantity, opts.capacity  for the whole store.
     opts.per       units per cask (e.g. 10 for an Astra parcel). Required.
     opts.r, opts.h as above.
   Full casks lie in a 3-2-1 cradled pyramid along x (repeating pyramids if more);
   a partly drawn cask stands open at the +x end. Empty places draw nothing.
   Returns { full, part }.

   Purely visual; reads and writes no economy or ledger state. */
import { MAT } from "./build.js";
import { cask } from "./cooper.js";
import { crateFill } from "./producecrate.js";

export const CASK_LIQUOR = {
  beer: "#7a4a1c", ale: "#7a4a1c", cider: "#c99a3a", mead: "#d6a443", wine: "#5a1a2a",
  milk: "#f1ede2", honey: "#d99a2a", lard: "#ece2c8", water: "#4d7891", oil: "#b8a03a", vinegar: "#9a6a3a"
};
const STAVE = "#a87c4a", HOOP = "#4c4744";

export function openCask(B, { good = "beer", quantity = 0, capacity = 0, r = .034, h = .080 } = {}) {
  const fill = crateFill(quantity, capacity), R0 = .82, bulge = (v) => r * (R0 + (1 - R0) * Math.sin(Math.PI * v));
  const out = [0, .22, .5, .78, 1].map((v) => [bulge(v), v * h]), wall = r * .07;
  /* staves, open at the top: the profile stops at the rim instead of closing to the axis */
  B.lathe(0, 0, [[0, 0], ...out], 12, { m: MAT.PLANK, c: STAVE, ao: [.7, .8, 1, 1, 1, .9] });
  /* inside wall: same curve walked top-down so the faces point inward */
  B.lathe(0, 0, out.slice().reverse().map(([q, y]) => [q - wall, y]), 12, { m: MAT.PLANK, c: "#5b412b", ao: .6 });
  /* rim and iron hoops */
  B.lathe(0, 0, [[out[4][0], h], [out[4][0] - wall, h]], 12, { m: MAT.PLANK, c: "#c79f6a", ao: 1 });
  if (!B.lod) for (const v of [.08, .3, .7, .92]) B.lathe(0, 0, [[bulge(v) + .0015, v * h], [bulge(v + .05) + .0015, (v + .05) * h]], 12, { m: MAT.METAL, c: HOOP, ao: 1 });
  if (fill > 0) {
    const y = Math.max(h * .04, h * fill * .97);
    B.disc(0, y, 0, bulge(y / h) - wall * 1.1, 12, { m: MAT.WATER, c: CASK_LIQUOR[good] || "#4a3420", ao: .9 });
  }
  return { fill };
}

export function caskStack(B, { good = "beer", quantity = 0, capacity = 0, per = 0, r = .034, h = .080 } = {}) {
  if (!(per > 0) || !(capacity > 0)) return { full: 0, part: 0 };
  const q = Math.max(0, Math.min(capacity, +quantity || 0)), full = Math.floor(q / per), rest = q - full * per;
  const d = r * 2.02, rows = [3, 2, 1], pile = Math.ceil(full / 6);
  /* lying casks: axis along z, cradled 3-2-1 */
  for (let k = 0, p = 0; k < full; p++) {
    const x0 = (p - (pile - 1) / 2) * d * 3.3;
    for (let row = 0; row < rows.length && k < full; row++)
      for (let c = 0; c < rows[row] && k < full; c++, k++)
        cask(B, x0 + (c - (rows[row] - 1) / 2) * d, row * r * 1.72, 0, r, h, { lie: 1, k: k % 4, turn: k * .7 });
  }
  if (rest > 0) B.at(Math.max(1, pile) * d * 3.3 / 2 + r * 1.6, 0, 0, 0, () => openCask(B, { good, quantity: rest, capacity: per, r, h }));
  return { full, part: rest > 0 ? 1 : 0 };
}

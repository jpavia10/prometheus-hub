/* Variable-fill sack for grain, flour and other loose dry goods.

   The existing big.js `sack` and stores.js `bin_sack` are always full. This one
   slumps with its contents: a full sack stands plump and tied at the neck, a
   half sack sags with a folded-over mouth, an empty one lies as a flat folded cloth.

   Interface
   ---------
   produceSack(B, opts)  draws into a build.js Mesh at the current transform
                         (place it with B.at(x, y, z, yaw, fn)).
     opts.good      "grain" | "flour" | "barley" | "salt" | "spice" | ... (see SACK_CLOTH).
     opts.quantity  units held.
     opts.capacity  units held when full. Required; there is no canonical scale
                    (Astra provisions are ten-unit parcels). Missing or 0 draws empty.
     opts.size      full height in tile units. Default .09 (matches big.js sack).
     opts.seed      any number; varies cloth tone so rows of sacks are not stamped.
   Returns { fill }.

   sackRow(B, opts)      several sacks side by side for a larger stock.
     opts.quantity, opts.capacity  as above, for the whole row.
     opts.per       units each sack holds (e.g. 10 for an Astra parcel). Required.
     opts.gap       spacing between sack centres. Default size * .95.
   Draws ceil(capacity / per) sacks centred on x; full ones first, then the
   partly filled one, then empties. Returns { full, part, empty }.

   Purely visual; reads and writes no economy or ledger state. */
import { MAT, tone } from "./build.js";
import { crateFill } from "./producecrate.js";

const rgb = (a) => "#" + a.map((v) => v.toString(16).padStart(2, "0")).join("");
const lerp = (a, b, t) => a + (b - a) * t;

/* cloth colour and the colour of what spills at the mouth */
export const SACK_CLOTH = {
  grain: ["#a8926a", "#d8b65a"], barley: ["#b09a70", "#cfae62"], flour: ["#d9cfbb", "#efe9dc"],
  salt: ["#bdb3a0", "#f2f0ea"], spice: ["#9b7a52", "#b0582a"], tea: ["#8a7a58", "#5d6b3a"],
  wool: ["#a99572", "#ece3d0"], feathers: ["#b5a27c", "#f0ece4"], food: ["#a8926a", "#c9a25a"]
};
const PLAIN = ["#a8926a", "#c9a25a"];

/* profile [radius, height] at full (F) and nearly empty (E); same point count so they blend */
const F = [[.030, 0], [.047, .013], [.050, .036], [.041, .062], [.016, .078], [.012, .084], [.024, .099], [0, .093]];
const E = [[.050, 0], [.058, .004], [.056, .010], [.046, .016], [.030, .020], [.026, .022], [.030, .026], [0, .024]];

export function produceSack(B, { good = "grain", quantity = 0, capacity = 0, size = .09, seed = 0 } = {}) {
  const fill = crateFill(quantity, capacity), k = size / .093, [cloth, spill] = SACK_CLOTH[good] || PLAIN;
  const c = rgb(tone(cloth, .92 + (Math.abs(Math.round(seed * 37)) % 16) / 100));
  /* fill eases in: a little grain already lifts the sack off the floor */
  const t = fill <= 0 ? 0 : .18 + .82 * Math.sqrt(fill);
  const prof = F.map(([r, y], i) => [lerp(E[i][0], r, t) * k, lerp(E[i][1], y, t) * k]);
  B.lathe(0, 0, prof, 9, { m: MAT.PLASTER, c, ao: [.75, .85, 1, 1, .9, .8, 1, 1] });
  if (B.lod || fill <= 0) return { fill };
  B.fine(() => {
    if (fill >= .98) /* tied neck */ B.lathe(0, 0, [[prof[4][0] * .9, prof[4][1]], [prof[5][0] * 1.15, prof[5][1]]], 9, { m: MAT.CLOTH, c: "#6b5236", ao: 1 });
    else /* open mouth rolled back, contents showing */ B.disc(0, prof[5][1] + .002 * k, 0, prof[5][0] * 1.4, 9, { m: MAT.PLAIN, c: spill, ao: .9 });
  });
  return { fill };
}

export function sackRow(B, { good = "grain", quantity = 0, capacity = 0, per = 0, size = .09, gap = size * .95 } = {}) {
  if (!(per > 0) || !(capacity > 0)) return { full: 0, part: 0, empty: 0 };
  const n = Math.ceil(capacity / per), q = Math.max(0, Math.min(capacity, +quantity || 0));
  const full = Math.floor(q / per), rest = q - full * per, part = rest > 0 ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const held = i < full ? per : i === full ? rest : 0;
    B.at((i - (n - 1) / 2) * gap, 0, (i & 1) * size * .08, i * .7, () => produceSack(B, { good, quantity: held, capacity: per, size, seed: i }));
  }
  return { full, part, empty: n - full - part };
}

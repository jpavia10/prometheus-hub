/* Produce crate: a reusable, open-topped slatted crate whose contents are
   visible and fill in proportion to quantity / capacity.

   Interface
   ---------
   produceCrate(B, opts)          draws into a build.js Mesh (B) at the current
                                  transform; wrap in B.at(x, y, z, yaw, fn) to place it.
     opts.good      commodity key (goods.js names: "food", "fruit", "grain", "grapes",
                    "salt", "coal", "ore", "cheese", ...). Unknown keys fall back
                    to a neutral sack-brown heap.
     opts.quantity  units held (ledger units, not pieces). Default 0.
     opts.capacity  units the crate holds when level-full. Required: there is no canonical
                    storage scale (Astra provisions come in ten-unit parcels). Missing or 0 draws empty.
     opts.size      outer width/depth in tile units. Default .1.
     opts.wood      slat colour. Default the stall-crate brown used in models.js.
   Returns { fill, pieces } — fill in [0, 1], pieces actually drawn.

   crateFill(quantity, capacity)  the clamped [0, 1] fill fraction (pure, testable).
   CRATE_LOOKS                    per-commodity look table: [colour, shape, piece radius].

   Purely visual: reads nothing from and writes nothing to the economy or ledger.
   Geometry reuses Mesh.box / blob / cyl / fine. */
import { MAT, tone } from "./build.js";

const rgb = (a) => "#" + a.map((v) => v.toString(16).padStart(2, "0")).join("");

/* shape: "round" (blobs: fruit, veg), "heap" (a domed mound: grain, salt, coal),
   "block" (small boxes: cheese, ore, brick), "jar" (short cylinders: honey, pots) */
export const CRATE_LOOKS = {
  food: ["#c9733a", "round", .016], fruit: ["#c8413a", "round", .015], apples: ["#c8413a", "round", .015],
  grapes: ["#6b3a7a", "round", .009], cabbage: ["#7fa64a", "round", .02], turnips: ["#e6d6c0", "round", .016],
  grain: ["#d8b65a", "heap", 0], barley: ["#cfae62", "heap", 0], flour: ["#efe9dc", "heap", 0],
  salt: ["#f2f0ea", "heap", 0], sand: ["#d9c48f", "heap", 0], lime: ["#e8e4d8", "heap", 0],
  coal: ["#34312d", "heap", 0], charcoal: ["#3d3833", "heap", 0], spice: ["#b0582a", "heap", 0], tea: ["#5d6b3a", "heap", 0],
  cheese: ["#e6c25a", "block", .018], ore: ["#8a5743", "block", .015], brick: ["#b35936", "block", .014],
  smoked: ["#7a3f2a", "block", .016], iron: ["#5d6066", "block", .014],
  honey: ["#d99a2a", "jar", .012], pots: ["#b8714a", "jar", .013], milk: ["#f4f1e8", "jar", .012]
};
const FALLBACK = ["#a9865a", "round", .015];

export const crateFill = (quantity, capacity) => {
  const q = +quantity || 0, c = +capacity || 0;
  return c > 0 ? Math.max(0, Math.min(1, q / c)) : 0;
};

export function produceCrate(B, { good = "food", quantity = 0, capacity = 0, size = .1, wood = "#a77f52" } = {}) {
  const s = size, h = s * .72, t = s * .07, floor = t * .8, fill = crateFill(quantity, capacity);
  const W = { m: MAT.PLANK, c: wood, ao: 1 }, dark = rgb(tone(wood, .72));
  /* floor, four corner posts and two slats per side with a gap so contents show through */
  B.box(0, 0, 0, s, floor, s, { ...W, c: dark });
  for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(x * (s - t) / 2, 0, z * (s - t) / 2, t, h, t, { ...W, c: dark });
  for (const y of [h * .12, h * .62]) {
    for (const z of [-1, 1]) B.box(0, y, z * (s - t * .6) / 2, s - t * 1.6, h * .3, t * .6, W);
    for (const x of [-1, 1]) B.box(x * (s - t * .6) / 2, y, 0, t * .6, h * .3, s - t * 1.6, W);
  }
  if (fill <= 0) return { fill, pieces: 0 };

  const [c, shape, r0] = CRATE_LOOKS[good] || FALLBACK, inner = s - t * 2.2, top = floor + (h - floor) * fill;
  const M = { m: MAT.PLAIN, c, ao: .9 };
  if (shape === "heap" || B.lod) {
    /* loose goods (and every good at coarse LOD): a level bed with a gentle crown */
    B.box(0, floor, 0, inner, Math.max(.001, top - floor), inner, M);
    if (!B.lod) B.fine(() => B.blob(0, top - inner * .12, 0, inner * .42, { ...M, c: rgb(tone(c, 1.06)) }));
    return { fill, pieces: 0 };
  }
  /* discrete pieces: a hidden filler bed up to the last full layer, then the
     visible top layer drawn piece by piece so the surface reads as produce */
  const r = Math.min(r0, inner / 4), per = Math.max(2, Math.floor(inner / (r * 2))), step = inner / per;
  const bed = Math.max(0, top - floor - r * 1.6);
  if (bed > .001) B.box(0, floor, 0, inner, bed, inner, { ...M, c: rgb(tone(c, .7)) });
  /* top layer is partial too: its share of the final layer's pieces */
  const layer = r * 1.6, layers = Math.max(1, (h - floor) / layer), frac = fill * layers % 1 || 1;
  const n = Math.max(1, Math.round(per * per * (fill >= 1 ? 1 : frac))), y = floor + bed;
  let pieces = 0;
  for (let k = 0; k < n; k++) {
    /* deterministic jitter so neighbouring crates do not look stamped */
    const i = k % per, j = Math.floor(k / per), jx = Math.sin(k * 12.9898 + per) * r * .25, jz = Math.cos(k * 78.233) * r * .25;
    const x = -inner / 2 + step * (i + .5) + jx, z = -inner / 2 + step * (j + .5) + jz, tint = rgb(tone(c, .9 + (k * 37 % 20) / 100));
    if (shape === "round") B.blob(x, y + r, z, r, { ...M, c: tint });
    else if (shape === "jar") B.cyl(x, y, z, r * .8, r * 1.6, 7, { ...M, c: tint });
    else B.box(x, y, z, r * 1.7, r * 1.3, r * 1.7, { ...M, c: tint });
    pieces++;
  }
  return { fill, pieces };
}

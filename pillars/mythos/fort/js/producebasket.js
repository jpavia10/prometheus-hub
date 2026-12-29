/* Woven produce basket with proportional contents.

   crops.js `p_basket` and the people.js carried baskets are fixed, always heaped.
   This basket fills from the bottom: a dark bed for the hidden layers and the top
   layer drawn piece by piece in rings. Fill is clamped to [0, 1]; only a full
   basket gets a crowned heap above the rim.
   Commodity looks are shared with the produce crate (producecrate.js CRATE_LOOKS),
   so "fruit", "grapes", "cabbage", "grain", "cheese" etc. read the same in both.

   Interface
   ---------
   produceBasket(B, opts)  one basket at the current transform.
     opts.good      commodity key from CRATE_LOOKS. Unknown keys: neutral brown.
     opts.quantity  units held.
     opts.capacity  units when level-full. Required (no canonical scale); 0 draws empty.
     opts.r         rim radius. Default .045.  opts.h height. Default .05.
     opts.handle    true draws a bent-withy hoop handle. Default false.
   Returns { fill, pieces }.

   Purely visual; reads and writes no economy or ledger state. */
import { MAT, tone } from "./build.js";
import { CRATE_LOOKS, crateFill } from "./producecrate.js";

const rgb = (a) => "#" + a.map((v) => v.toString(16).padStart(2, "0")).join("");
const WICKER = "#a07a4c";

export function produceBasket(B, { good = "fruit", quantity = 0, capacity = 0, r = .045, h = .05, handle = false } = {}) {
  const fill = crateFill(quantity, capacity), foot = r * .7, wall = r * .08, rad = (y) => foot + (r - foot) * (y / h);
  /* body: woven bands alternating tone, open top */
  const bands = B.lod ? 1 : 5;
  B.disc(0, .001, 0, foot, 11, { m: MAT.THATCH, c: rgb(tone(WICKER, .8)) });
  for (let i = 0; i < bands; i++) {
    const y0 = h * i / bands, y1 = h * (i + 1) / bands;
    B.lathe(0, 0, [[rad(y0), y0], [rad(y1), y1]], 11, { m: MAT.THATCH, c: rgb(tone(WICKER, i & 1 ? .9 : 1.05)), ao: .7 + .3 * i / bands });
  }
  B.lathe(0, 0, [[rad(h) - wall, h], [rad(0) - wall, 0]], 11, { m: MAT.THATCH, c: rgb(tone(WICKER, .6)), ao: .6 });
  B.ring(0, h, 0, r, wall * .7, 11, { m: MAT.THATCH, c: rgb(tone(WICKER, .85)) });
  if (handle && !B.lod) {
    const n = 7; let p = [-r, h, 0];
    for (let k = 1; k <= n; k++) { const a = Math.PI * k / n, q = [-r * Math.cos(a), h + r * 1.1 * Math.sin(a), 0]; B.bar(p, q, wall * 1.2, { m: MAT.THATCH, c: WICKER }); p = q; }
  }
  if (fill <= 0) return { fill, pieces: 0 };

  const [c, shape, r0] = CRATE_LOOKS[good] || ["#a9865a", "round", .015], top = h * fill * .96;
  const M = { m: MAT.PLAIN, c, ao: .9 };
  if (shape === "heap" || B.lod) {
    B.disc(0, top, 0, rad(top) - wall, 11, M);
    if (fill >= 1 && !B.lod) B.fine(() => B.dome(0, top, 0, rad(top) - wall, h * .25, 9, M));
    return { fill, pieces: 0 };
  }
  /* hidden bed under the top layer */
  const pr = Math.min(r0, r / 4), bed = Math.max(.001, top - pr * 1.6);
  B.disc(0, bed, 0, rad(bed) - wall, 11, { ...M, c: rgb(tone(c, .65)) });
  /* top layer in rings out to the wall at that height; a full basket crowns with a second, smaller ring */
  let pieces = 0;
  const layer = (y, R) => {
    if (R < pr) { B.blob(0, y + pr, 0, pr, M); pieces++; return; }
    for (let q = 0; q <= R - pr * .5; q += pr * 1.9) {
      const n = q ? Math.floor(2 * Math.PI * q / (pr * 2)) : 1;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + q * 7, x = Math.cos(a) * q, z = Math.sin(a) * q, tint = rgb(tone(c, .9 + (pieces * 37 % 20) / 100));
        if (shape === "jar") B.cyl(x, y, z, pr * .8, pr * 1.6, 7, { ...M, c: tint });
        else if (shape === "block") B.box(x, y, z, pr * 1.6, pr * 1.2, pr * 1.6, { ...M, c: tint });
        else B.blob(x, y + pr, z, pr, { ...M, c: tint });
        pieces++;
      }
    }
  };
  layer(bed, rad(bed + pr) - wall - pr * .2);
  if (fill >= 1 && !B.lod) layer(bed + pr * 1.6, (rad(top) - wall) * .55);
  return { fill, pieces };
}

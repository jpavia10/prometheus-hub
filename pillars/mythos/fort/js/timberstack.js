/* Timber packing: logs, hewn beams and sawn planks as one Mesh-built stack whose
   size follows quantity / capacity.

   stockyard.js already lays timber out as instanced kit pieces on fixed yard racks
   (placeRack, one rack per material, tied to the yard plan). This module is the
   free-standing equivalent for any building, cart bed or prop: no plan, no kit
   instancing, just geometry at the current transform. Packing per material:
     logs    round, bark-ended, nested courses of C and C-1 between two stakes per side;
     beams   squared, in a crisp grid, each course crossed by two bearers;
     planks  flat in courses separated by stickers (thin cross battens) to dry.

   Interface
   ---------
   timberStack(B, opts)  draws at the current transform, long axis along z.
     opts.good      "logs" | "beams" | "planks" (also "firewood" -> short logs).
     opts.quantity  units held.
     opts.capacity  units in a full stack. Required (no canonical scale); 0 draws nothing
                    but the bearers.
     opts.per       units each visible piece stands for. Required.
     opts.cols      pieces per bottom course. Default: logs 5, beams 6, planks 4.
     opts.len       piece length. Default .24 (firewood .1).
   Shows ceil(quantity / per) pieces, never more than the capacity's piece count.
   Courses fill left to right, bottom up, so a part stack reads as a ragged top.
   Returns { pieces, of, fill }.

   Purely visual; reads and writes no economy or ledger state. */
import { MAT } from "./build.js";
import { crateFill } from "./producecrate.js";

export const TIMBER = {
  logs: { r: .014, cols: 5, bark: "#6e4e33", end: "#c79f6a" },
  firewood: { r: .009, cols: 6, bark: "#714829", end: "#cfa36d", len: .1 },
  beams: { w: .022, h: .022, cols: 6, c: "#a77b4e" },
  planks: { w: .05, h: .008, cols: 4, c: "#e0b47c" }
};
const BEARER = { m: MAT.PLANK, c: "#5b412b", ao: 1 };

export function timberStack(B, { good = "logs", quantity = 0, capacity = 0, per = 0, cols, len } = {}) {
  const T = TIMBER[good] || TIMBER.logs, L = len || T.len || .24, fill = crateFill(quantity, capacity);
  const of = per > 0 ? Math.ceil(capacity / per) : 0, n = per > 0 ? Math.min(of, Math.ceil(Math.max(0, +quantity || 0) / per - 1e-9)) : 0;
  const C = cols || T.cols, z0 = -L / 2, z1 = L / 2;
  /* ground bearers keep the stack off the earth */
  for (const z of [-L * .35, L * .35]) B.box(0, 0, z, (T.r ? T.r * 2.1 : T.w * 1.08) * C + .01, .006, .012, BEARER);
  const y0 = .006;
  if (good === "logs" || good === "firewood") {
    const d = T.r * 2.05; let k = 0, row = 0, top = 0;
    while (k < n) {
      const w = C - (row & 1), y = y0 + T.r + row * T.r * 1.74;
      for (let c = 0; c < w && k < n; c++, k++) { const x = (c - (w - 1) / 2) * d; B.log([x, y, z0], [x, y, z1], T.r * (.92 + (k * 7 % 5) * .03), { c: T.bark, end: T.end }); }
      top = y + T.r; row++;
    }
    /* stakes hold the bottom course in */
    if (!B.lod) for (const x of [-1, 1]) for (const z of [-L * .35, L * .35]) B.box(x * (C * d / 2 + .004), y0, z, .006, Math.max(top, T.r * 2) * .9, .006, BEARER);
  } else {
    const { w, h, c } = T, gap = good === "planks" ? .004 : .001, stick = good === "planks" ? .004 : .006;
    for (let k = 0; k < n; k++) {
      const col = k % C, row = Math.floor(k / C), y = y0 + row * (h + stick), x = (col - (C - 1) / 2) * (w + gap);
      B.box(x, y, 0, w, h, L * (.97 + (k * 11 % 4) * .01), { m: MAT.PLANK, c, ao: 1 });
      /* stickers / bearers on top of each completed course */
      if (col === C - 1 || k === n - 1) if (!B.lod && k < n - 1) for (const z of [-L * .35, L * .35]) B.box(0, y + h, z, C * (w + gap), stick, .008, BEARER);
    }
  }
  return { pieces: n, of, fill };
}

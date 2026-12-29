/* Amphorae and sealed storage jars.

   No equivalent existed in Fort (only the small inside.js/models.js pots). A sealed
   vessel cannot show its level, so quantity reads two ways: full vessels are stoppered
   (wax or clay seal), and the one in use stands unsealed with its contents visible
   at the mouth, the surface sinking into the neck and shoulder as it empties.

   Interface
   ---------
   storageJar(B, opts)  one vessel at the current transform.
     opts.form      "amphora" (tall, two handles, pointed foot set in a ring stand) or
                    "jar" (squat lidded storage jar / pithos). Default "amphora".
     opts.good      "wine" | "oil" | "honey" | "olives" | "garum" | "grain" | ... (JAR_GOODS).
     opts.quantity  units held.
     opts.capacity  units when full. Required (no canonical scale); 0 draws empty.
     opts.sealed    force sealed (true) or open (false). Default: sealed only when full.
     opts.size      overall height. Default .11 amphora, .08 jar.
   Returns { fill, sealed }.

   jarRow(B, opts)      a store of vessels, ceil(capacity / per) places along x.
     opts.quantity, opts.capacity  for the whole store.
     opts.per       units per vessel (e.g. 10 for an Astra parcel). Required.
     opts.form, opts.good, opts.size  as above. opts.gap default size * .55.
   Full ones sealed first, then the open part-full one, then empty open ones.
   Returns { full, part, empty }.

   Purely visual; reads and writes no economy or ledger state. */
import { MAT, tone } from "./build.js";
import { crateFill } from "./producecrate.js";

const rgb = (a) => "#" + a.map((v) => v.toString(16).padStart(2, "0")).join("");

export const JAR_GOODS = {
  wine: "#5a1a2a", oil: "#b8a03a", honey: "#d99a2a", olives: "#4f5a2a", garum: "#6a3a1a",
  grain: "#d8b65a", water: "#4d7891", vinegar: "#9a6a3a", milk: "#f1ede2", lard: "#ece2c8"
};
const CLAY = "#b8714a";

/* unit profiles [radius, height] on a 1-high vessel; index NECK marks where the mouth starts */
const FORMS = {
  amphora: { prof: [[0, 0], [.02, 0], [.06, .1], [.17, .38], [.2, .58], [.16, .72], [.07, .78], [.055, .84], [.06, .95], [.075, 1]], h: .11, mouth: .06 },
  jar: { prof: [[0, 0], [.22, 0], [.34, .18], [.4, .45], [.38, .7], [.27, .87], [.2, .9], [.21, .97], [.24, 1]], h: .08, mouth: .21 }
};

export function storageJar(B, { form = "amphora", good = "wine", quantity = 0, capacity = 0, sealed, size, seed = 0 } = {}) {
  const F = FORMS[form] || FORMS.amphora, s = size || F.h, fill = crateFill(quantity, capacity);
  const shut = sealed === undefined ? fill >= .999 : !!sealed;
  const clay = rgb(tone(CLAY, .92 + (Math.abs(Math.round(seed * 29)) % 14) / 100)), P = F.prof.map(([r, y]) => [r * s, y * s]);
  const lift = form === "amphora" ? s * .06 : 0;
  if (form === "amphora") /* ring stand for the pointed foot */ B.lathe(0, 0, [[s * .09, 0], [s * .1, lift * .5], [s * .07, lift], [s * .06, lift]], 10, { m: MAT.PLANK, c: "#6b4e30", ao: 1 });
  B.at(0, lift, 0, 0, () => {
    B.lathe(0, 0, P, 11, { m: MAT.PLAIN, c: clay, ao: [.7, .7, .85, 1, 1, 1, .95, .9, 1, 1] });
    if (form === "amphora" && !B.lod) for (const x of [-1, 1]) B.bar([x * s * .06, s * .9, 0], [x * s * .17, s * .84, 0], s * .022, { m: MAT.PLAIN, c: clay });
    const top = P[P.length - 1][1];
    if (shut) {
      /* stopper: wax-red seal on an amphora, a flat clay lid with a knob on a jar */
      if (form === "amphora") B.dome(0, top - s * .01, 0, F.mouth * s * 1.15, s * .045, 9, { m: MAT.PLAIN, c: "#8f2f24", ao: 1 });
      else { B.cyl(0, top, 0, F.mouth * s * 1.2, s * .03, 11, { m: MAT.PLAIN, c: rgb(tone(clay, .85)), ao: 1 }); B.fine(() => B.blob(0, top + s * .04, 0, s * .035, { m: MAT.PLAIN, c: clay })); }
    } else if (fill > 0) {
      /* level surface: walk the profile to the height and take its inner radius there */
      const y = Math.max(s * .1, top * fill * .98); let r = P[1][0];
      for (let i = 1; i < P.length; i++) if (P[i][1] >= y) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; r = r0 + (r1 - r0) * (y - y0) / ((y1 - y0) || 1); break; }
      /* only a surface inside the mouth or just below it is seen; deeper ones read dark */
      const deep = y < P[P.length - 4][1], c = JAR_GOODS[good] || "#4a3420";
      B.disc(0, y, 0, Math.min(r, F.mouth * s) * .92, 11, { m: MAT.WATER, c: deep ? rgb(tone(c, .55)) : c, ao: .9 });
    } else B.disc(0, top - s * .04, 0, F.mouth * s * .85, 11, { m: MAT.PLAIN, c: "#2a1d14" });
  });
  return { fill, sealed: shut };
}

export function jarRow(B, { form = "amphora", good = "wine", quantity = 0, capacity = 0, per = 0, size, gap } = {}) {
  if (!(per > 0) || !(capacity > 0)) return { full: 0, part: 0, empty: 0 };
  const s = size || (FORMS[form] || FORMS.amphora).h, g = gap || s * (form === "jar" ? .9 : .55);
  const n = Math.ceil(capacity / per), q = Math.max(0, Math.min(capacity, +quantity || 0)), full = Math.floor(q / per), rest = q - full * per;
  for (let i = 0; i < n; i++) {
    const held = i < full ? per : i === full ? rest : 0;
    B.at((i - (n - 1) / 2) * g, 0, (i & 1) * s * .12, i * 1.3, () => storageJar(B, { form, good, quantity: held, capacity: per, size: s, seed: i }));
  }
  return { full, part: rest > 0 ? 1 : 0, empty: n - full - (rest > 0 ? 1 : 0) };
}

/* How nine people unload three wagons and set up their camp by hand (Joseph, 31 Dec 2026: the tents "grew instead of being built", and the unloading and the stockpile "does not exist").
   One clock, in seconds since the last wagon stood still, says where everybody is, what he has in his hands, what is still on the wagons, what lies on the stacks and how far every tent, rope and stone has got.
   All of it is worked out once, from nothing but what the wagons carry: the same load gives the same minute, whether the game counts it in tenths of a second or jumps, and a reload goes on where it was.
   Nothing here draws (opening-arrival-gl.js, camp-gl.js) and nothing here owns goods (opening-founding.js books every event of this plan in its ledger).
   Places are in tiles from the middle of the camp, x to the east and y to the south; a yaw of 0 looks south. */
import { PERSON } from "./ruler.js";
import { HAND_CAP, handCap } from "./carry-caps.js";
import { getProvisional } from "./provisional-config.js";
const CART = getProvisional("opening.camp_cart"), PACE = getProvisional("opening.camp_pace");
const hyp = Math.hypot, PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const WALK = PACE.walk, LADEN = PACE.laden; /* tiles a second, empty-handed and with a load */

/* ---------- the plan of the ground ---------- */
/* Joseph, 1 Jan 2027: "a lot of overlapping animations when the people are unloading the stuff, the carts overlap with each other". So every wagon stands right at its own stacks, and nobody's way crosses another's: the long timber wagon
   beside the timber, which is rolled down two skids from its side; the store wagon and the tumbril with their tails to the goods they carry. Between them and the stacks is open ground to walk on (Day, below, keeps people apart on it). */
export const RING = .158, BANNER = [.52, -.70], TORCHES = [[-.56, -.50], [.80, -.10]];
/* side: where its canvas is laid out before it is drawn over the ridge; its frame is put together on the other side */
/* Everything is measured by a grown person (ruler.js). A tent is for three sleepers, its ridge not quite one and a half times as high as they are; the middle one is the founder's, a little larger and better made than the others, with the
   banner by its door (Joseph, 31 Dec 2026, 21:28). w, l, h: how wide, how long and how high */
export const TENTS = [{ x: -1.14, y: -.66, yaw: .72, side: 1, w: .58, l: .68, h: 1.40 * PERSON }, { x: -.02, y: -1.28, yaw: .03, side: 1, w: .74, l: .84, h: 1.68 * PERSON, own: 1 }, { x: 1.13, y: -.72, yaw: -.66, side: -1, w: .58, l: .68, h: 1.40 * PERSON }];
/* where the wagons stop. len, wide: half of it. via: the corner it takes on its way there. graze: where its horses go when they are unhitched, across and along */
export const PARK = [{ x: 1.89, y: 1.35, yaw: PI, len: .74, wide: .165, via: [.34, 2.86, 1.47], graze: [-.27, .10] }, { x: -.07, y: 2.66, yaw: .55, len: .35, wide: .145, graze: [.06, .30] }, { x: -1.17, y: 2.66, yaw: .55, len: .35, wide: .145, graze: [-.06, .30] }];
/* the two horses before a wagon: how far before its end, how far apart, how large. A horse's back is as high as a man's shoulder */
export const HITCH = { v: .44, u: .125, size: 1.32 };
/* where the handcart they push along comes to a stand, and where it is left when the camp is set up */
export const CARTEND = { x: 1.185, y: 2.60, yaw: PI, via: [.30, 3.05, 1.47] }, CARTSTOP = [-1.98, 1.25, 0];
/* The stockpile, places on trodden earth with boards between them. x, y: the middle of each; c, r: how many lie side by side and how many behind one another; u, v, h: how much room one takes, and how high. one: how many units a thing that
   is seen stands for. at: where somebody stands to set it down (x is the place's own); deep: he steps in to reach the back of the row, which is filled before the front */
export const ROW = { y: 1.30, d: .25, x0: -1.72, x1: 1.42, pass: [-1.02, -.735] };
/* where whoever fetches from it, or brings something, stands with his cart: in the lane before it */
export const DEPOT = [(ROW.x0 + ROW.x1) / 2, 1.86];
const BACK = 1.19, FORE = 1.42;
export const BAYS = {
  logs: { x: 1.185, y: .835, c: 20, r: 1, u: .0215, v: .45, h: .0205, kit: "ys_log" }, beams: { x: 1.185, y: 1.375, c: 20, r: 1, u: .0215, v: .45, h: .0206, kit: "ys_beam" },
  planks: { x: 1.185, y: 1.915, c: 10, r: 1, u: .0325, v: .45, h: .0148, kit: "ys_plank", at: 2.29 }, firewood: { x: -1.125, c: 5, r: 2, u: .0305, v: .215, h: .0262, kit: "ys_billet" },
  /* a varied table (Joseph, 1 Jan 2027): bread, eggs, cooked beans, apples, honey, meat, cheese and smoked fish, all ready to eat, no unrefined grain; spare clothes and cloth for blankets, enough for twelve and more. Each is what it looks like: under the sheet */
  food: { x: -.57, y: BACK, c: 2, r: 1, u: .116, v: .12, h: .078, kit: "camp_sack", one: 10, deep: 1 }, fruit: { x: -.35, y: BACK, c: 2, r: 1, u: .081, v: .08, h: .052, kit: "p_fruit", one: 10, deep: 1 }, beans: { x: -.17, y: BACK, c: 2, r: 1, u: .081, v: .08, h: .046, kit: "p_pods", one: 10, deep: 1 },
  eggs: { x: .01, y: BACK, c: 2, r: 1, u: .081, v: .08, h: .052, kit: "p_basket", one: 10, deep: 1 }, honey: { x: .18, y: BACK, c: 3, r: 1, u: .050, v: .05, h: .048, kit: "p_honey", one: 5, deep: 1 }, cheese: { x: .345, y: BACK, c: 3, r: 1, u: .056, v: .05, h: .028, kit: "p_cheeses", one: 6, deep: 1 },
  /* smokeleaf with the food, where it keeps dry (Joseph, 1 Jan 2027: the founders bring a generous supply) */
  leaf: { x: -.60, y: FORE, c: 3, r: 2, u: .052, v: .054, h: .056, kit: "p_leaf", one: 10 }, smoked: { x: -.40, y: FORE, c: 2, r: 1, u: .108, v: .07, h: .055, kit: "p_smoked", one: 6 }, meat: { x: -.22, y: FORE, c: 2, r: 1, u: .055, v: .07, h: .024, kit: "p_hams", one: 10 },
  clothes: { x: -.05, y: FORE, c: 3, r: 1, u: .066, v: .06, h: .042, kit: "p_clothes", one: 2 }, cloth: { x: .16, y: FORE, c: 5, r: 1, u: .036, v: .10, h: .033, kit: "p_cloth", one: 2 }, tools: { x: .35, y: FORE, c: 2, r: 1, u: .070, v: .12, h: .020, kit: "p_tools", one: 2 },
  stone: { x: -1.465, y: 1.40, c: 7, r: 3, u: .070, v: .088, h: .046, kit: "p_stone" }, iron: { x: .59, y: 1.42, c: 4, r: 2, u: .037, v: .078, h: .021, kit: "p_iron" }, gold: { x: .59, y: 1.20, c: 1, r: 1, u: .09, v: .14, h: .052, kit: "p_coffer", one: 25, deep: 1 },
  /* nobody brought any, but a town without a warehouse may come to have some: across the lane, one on either side of the two small wagons, because where they lay before stands the handcart (PR #41) */
  brick: { x: .65, y: 2.95, at: 2.58, look: 0, c: 4, r: 8, u: .037, v: .055, h: .0176, kit: "ys_brick" }, ashlar: { x: -1.85, y: 2.80, at: 3.16, c: 4, r: 6, u: .052, v: .078, h: .029, kit: "yard_ashlar" },
};
/* the boards on edge between them, two high: sixteen of the planks they brought. The last two stop what is rolled. x, y; and where he stands who knocks them in */
const STOPPED = .948, KERB = (x) => [x, 1.30, x, 1.68, PI]; export const KERBING = [KERB(-1.735), KERB(-1.212), KERB(-1.038), KERB(-.717), KERB(.495), KERB(.692), [STOPPED, .835, STOPPED - .13, .835, PI / 2], [STOPPED, 1.375, STOPPED - .13, 1.375, PI / 2]];
export const KERBS = KERBING.map((k) => k[0]);
/* the sheet over the food and the clothes: front posts and back posts. lay: where the four poles for it are put down first */
export const SHED = { x0: -.70, x1: .70, y0: 1.045, y1: 1.565, back: 1.03 * PERSON, front: 1.24 * PERSON, lay: [0, 1, 2, 3].map((i) => [-.50, .955 - i * .0225]) };
/* where the timber comes down: the side of the long wagon, and the near edge of the stacks. Two poles lean from the one to the other before each */
/* where the handcart stands, and where it is unloaded behind the long wagon */
export const CART_PARKS = [CARTSTOP, [1.89, 2.44, PI]];
export const SKID = { from: 1.715, to: 1.408, at: { logs: [.70, .97], beams: [1.24, 1.51] } };
/* where everybody is once it is done: x, y, which way he looks, what he does, and who the figure is */
const sit = (a, who, act = 10) => [Math.sin(a) * .47, Math.cos(a) * .47, a + PI, act, who];
export const SEATS = [sit(.5, "man"), sit(1.35, "bearded"), sit(2.5, "woman"), sit(-1.9, "farmer"), sit(-.6, "woman", 0), [-1.38, .80, 1.8, 0, "man"], [1.42, .42, -1.6, 11, "bearded"], [.50, -.50, -2.2, 0, "woman"], [.68, .20, -1.8, 11, "farmer"]];
/* How they come. w: beside which wagon (4: the handcart); v, u: how far before its middle and how far to the right of it he walks; step: how long his stride is; way: he has one of his own. The eighth goes ahead with the banner, one leads the horses of each
   wagon by the bridle, two push the handcart behind the first, two more push the last wagon where the ground is soft while he who leads it looks back, and the oldest rides */
export const MARCH = [
  { w: 0, v: 1.16, u: .34, step: 1 }, { w: 1, v: 1.02, u: .36, step: 1.06 }, { w: 4, v: -.36, u: -.09, step: .95, cart: 1 }, { w: 2, v: -.58, u: .11, step: .92, push: 1 }, { w: 2, v: -.58, u: -.11, step: 1.03, push: 1 },
  { w: 2, v: 1.02, u: -.36, step: 1.02, back: 1 }, { w: 4, v: -.36, u: .09, step: .97, cart: 1 }, { w: 1, v: .245, u: .0, step: 1, ride: .190 }, { w: 0, v: 2.0, u: 0, step: 1, way: 1 },
];
export const LEADER = [BANNER[0] - .30, BANNER[1] + .16]; /* where he stands with it and calls the others in */

const turn = (x, y, yaw, u, v) => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, y - Math.sin(yaw) * u + Math.cos(yaw) * v];
export const atTent = (k, u, v) => turn(TENTS[k].x, TENTS[k].y, TENTS[k].yaw, u, v);
export const atWagon = (w, u, v) => { const q = w === 4 ? CARTEND : PARK[w]; return turn(q.x, q.y, q.yaw, u, v); };
export const face = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/* ---------- where each piece lies ---------- */
/* the k-th thing in its place on the stack: x, y and how high. Layer by layer, and every other layer of sacks lies in the hollows of the one below */
export function onStack(g, k) {
  const b = BAYS[g], n = b.c * b.r, l = Math.floor(k / n), j = k % n, c = j % b.c, r = Math.floor(j / b.c), off = g === "food" && l % 2 ? .45 : 0;
  return [b.x + (c - (b.c - 1) / 2 + (c < b.c - 1 ? off : 0)) * b.u, (b.y ?? ROW.y) + (r - (b.r - 1) / 2) * b.v, .009 + l * b.h];
}
/* and on its wagon: across, along (the horses are at +) and how high. The long wagon carries its timber in three lengths, one behind the other, each before its own stack: logs, beams, and the boards at the tail */
const BED = .135, TIMBER = { logs: [13, .0215, .0205, .515], beams: [13, .0215, .0206, -.025], planks: [8, .0325, .0148, -.515] };
export function onWagon(w, g, k) {
  if (TIMBER[g]) { const [c, u, h, v] = TIMBER[g]; return [(k % c - (c - 1) / 2) * u, w === 0 ? v : 0, BED + Math.floor(k / c) * h]; }
  const two = (i, v0, h0, n = 4, dv = .118, dh = .078, du = .122) => [(i % 2 - .5) * du, v0 + Math.floor(i / 2) % n * dv, h0 + Math.floor(i / 2 / n) * dh];
  if (g === "food") return two(k, -.20, .112);
  if (g === "firewood") return [(k % 7 - 3) * .0290, -.16, .195 + Math.floor(k / 7) * .0262];
  /* baskets and crocks stand on the floor behind, bales and bolts before them, tools along the side */
  const ON = { fruit: (i) => [-.075 + i * .085, .125, .112], beans: (i) => [-.075 + i * .085, .215, .112], eggs: (i) => [-.075 + i * .085, .30, .112], honey: (i) => [-.10 + i * .05, .055, .195], cheese: (i) => [.06, .03 + i * .05, .195], meat: (i) => [.0 + i * .055, .115, .168], smoked: (i) => [-.06 + (i % 2) * .115, .205, .165 + (i >> 1) * .055],
    clothes: (i) => [-.07 + i % 3 * .068, .285, .165 + Math.floor(i / 3) * .042], cloth: (i) => [-.09 + i % 5 * .036, -.055, .195 + Math.floor(i / 5) * .034], tools: (i) => [.085, -.27 + i % 2 * .125, .112 + Math.floor(i / 2) * .020], leaf: (i) => [-.10 + i % 4 * .052, -.28 + Math.floor(i / 4) % 2 * .054, .112 + Math.floor(i / 8) * .056] };
  if (ON[g]) return ON[g](k);
  if (g === "gold") return [.055, .215, .112 + k * .05];
  if (g === "iron") return [-.055 + (k % 4 - 1.5) * .037, .215, .112 + Math.floor(k / 4) * .021];
  return [(k % 3 - 1) * .078, -.245 + Math.floor(k / 3) % 6 * .070, .112 + Math.floor(k / 18) * .046];
}

/* ---------- ways round what stands there ---------- */
const box = (x, y, yaw, w, l) => ({ x, y, c: Math.cos(yaw), s: Math.sin(yaw), w: w / 2, l: l / 2 });
const rect = (x0, x1, y0, y1) => box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0);
const SOLID = [...TENTS.map((t) => box(t.x, t.y, t.yaw, t.w, t.l)), rect(ROW.pass[1], .70, 1.05, 1.56), rect(ROW.x0 - .02, ROW.pass[0], 1.05, 1.56), rect(.935, 1.42, .59, 2.16), rect(1.42, 1.70, .60, 1.62), box(0, 0, 0, 1, 1) /* the fire, and those who sit round it */,
  ...PARK.map((p) => box(p.x, p.y, p.yaw, p.wide * 2, p.len * 2)),
  /* the shafts, and its horses there and where they graze */ ...PARK.map((p) => { const l = HITCH.v + .26 + Math.max(0, p.graze[1]), u = p.graze[0] / 2, v = p.len + l / 2; return box(p.x + Math.cos(p.yaw) * u + Math.sin(p.yaw) * v, p.y - Math.sin(p.yaw) * u + Math.cos(p.yaw) * v, p.yaw, .40 + Math.abs(p.graze[0]), l); })];
/* PR #41 (Neon): explicit footprint collision spots & SAT OBB clearance validator, for the camp as it is laid out here. The two places of the handcart: by the stockpile, where it stands, and behind the long wagon, where it is unloaded */
const span = (x0, x1, y0, y1) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, yaw: 0, w: x1 - x0, l: y1 - y0 });
export const CAMP_FOOTPRINTS = [
  ...TENTS.map((t, i) => ({ id: `tent_${i}`, kind: "tent", x: t.x, y: t.y, yaw: t.yaw, w: t.w, l: t.l })),
  { id: "shed_canopy", kind: "canopy", x: (SHED.x0 + SHED.x1) / 2, y: (SHED.y0 + SHED.y1) / 2, yaw: 0, w: SHED.x1 - SHED.x0, l: SHED.y1 - SHED.y0 },
  { id: "stockpile_east", kind: "stockpile", ...span(ROW.pass[1], .70, 1.05, 1.56) },
  { id: "stockpile_west", kind: "stockpile", ...span(ROW.x0 - .02, ROW.pass[0], 1.05, 1.56) },
  { id: "timber", kind: "stockpile", ...span(.935, 1.42, .59, 2.16) },
  { id: "campfire", kind: "campfire", x: 0, y: 0, yaw: 0, w: .36, l: .36 },
  ...PARK.map((p, i) => ({ id: `wagon_${i + 1}`, kind: "wagon", x: p.x + Math.sin(p.yaw) * (HITCH.v + .26) / 2, y: p.y + Math.cos(p.yaw) * (HITCH.v + .26) / 2, yaw: p.yaw, w: p.wide * 2, l: p.len * 2 + HITCH.v + .26 })), /* with its shafts */
  ...CART_PARKS.map(([x, y, yaw], i) => ({ id: `handcart_${i}`, kind: "cart", x, y, yaw, w: .30, l: .44 })),
];
function obbCorners(f) { const c = Math.cos(f.yaw), s = Math.sin(f.yaw), hw = f.w / 2, hl = f.l / 2; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [f.x + u * hw * c + v * hl * s, f.y - u * hw * s + v * hl * c]); }
function satGap(a, b) {
  const ca = obbCorners(a), cb = obbCorners(b), axes = [];
  for (const pts of [ca, cb]) for (let i = 0; i < 2; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dy) || 1; axes.push([-dy / L, dx / L]); }
  let best = -1e9;
  for (const [ax, ay] of axes) {
    const pa = ca.map((p) => p[0] * ax + p[1] * ay), pb = cb.map((p) => p[0] * ax + p[1] * ay);
    const sep = Math.max(Math.min(...pb) - Math.max(...pa), Math.min(...pa) - Math.max(...pb));
    if (sep > best) best = sep;
  }
  return best;
}
export function campClearanceReport() {
  const overlaps = [];
  let minGap = Infinity;
  for (let i = 0; i < CAMP_FOOTPRINTS.length; i++) {
    for (let j = i + 1; j < CAMP_FOOTPRINTS.length; j++) {
      const a = CAMP_FOOTPRINTS[i], b = CAMP_FOOTPRINTS[j];
      /* The shed canopy intentionally shelters the east stockpile food/tools zone */
      if ((a.id === "shed_canopy" && b.id === "stockpile_east") || (b.id === "shed_canopy" && a.id === "stockpile_east")) continue;
      const gap = satGap(a, b);
      if (gap < minGap) minGap = gap;
      if (gap < 0) overlaps.push({ a: a.id, b: b.id, gap: +gap.toFixed(4) });
    }
  }
  const bayList = Object.entries(BAYS).map(([k, b]) => ({ id: `bay_${k}`, kind: "bay", x: b.x, y: b.y ?? ROW.y, yaw: 0, w: b.c * b.u, l: b.r * b.v }));
  for (let i = 0; i < bayList.length; i++) {
    for (let j = i + 1; j < bayList.length; j++) {
      const gap = satGap(bayList[i], bayList[j]);
      if (gap < 0) overlaps.push({ a: bayList[i].id, b: bayList[j].id, gap: +gap.toFixed(4) });
    }
    for (const c of CAMP_FOOTPRINTS.filter((f) => f.kind === "cart" || f.kind === "tent" || f.kind === "wagon")) {
      const gap = satGap(bayList[i], c);
      if (gap < 0) overlaps.push({ a: bayList[i].id, b: c.id, gap: +gap.toFixed(4) });
    }
  }
  return { ok: overlaps.length === 0, overlaps, minGap: +minGap.toFixed(4), footprints: CAMP_FOOTPRINTS };
}
/* does the straight way from a to b go through it, or nearer to it than half a man is wide. Where he starts or stops at it, only through it */
const BODY = .05, inside = (q, p, m) => { const x = p[0] - q.x, y = p[1] - q.y; return Math.abs(x * q.c - y * q.s) < q.w + m && Math.abs(x * q.s + y * q.c) < q.l + m; };
const hits = (q, a, b, m) => {
  const ax = a[0] - q.x, ay = a[1] - q.y, bx = b[0] - q.x, by = b[1] - q.y, far = q.w + q.l + .1; if (ax > far && bx > far || ax < -far && bx < -far || ay > far && by > far || ay < -far && by < -far) return false;
  if (m === undefined) m = inside(q, a, BODY) || inside(q, b, BODY) ? .005 : -BODY; const x0 = ax * q.c - ay * q.s, y0 = ax * q.s + ay * q.c, dx = bx * q.c - by * q.s - x0, dy = bx * q.s + by * q.c - y0, W = q.w - m, L = q.l - m; let t0 = 0, t1 = 1;
  if (Math.abs(dx) < 1e-9) { if (Math.abs(x0) >= W) return false; } else { const u = (-W - x0) / dx, v = (W - x0) / dx; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
  if (Math.abs(dy) < 1e-9) { if (Math.abs(y0) >= L) return false; } else { const u = (-L - y0) / dy, v = (L - y0) / dy; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t1 > t0;
};
/* whoever goes to the fire comes in from outside that ring, straight */
export const toFire = (x, y) => { const k = .61 / Math.max(Math.abs(x), Math.abs(y)); return [x * k, y * k]; }, round = (x, y) => Math.max(Math.abs(x), Math.abs(y)) < .55;
const clear = (a, b) => !SOLID.some((q) => hits(q, a, b)), G = .105;
const NODES = SOLID.flatMap((q) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => { const u = i * (q.w + G), v = j * (q.l + G); return [q.x + u * q.c + v * q.s, q.y - u * q.s + v * q.c]; })).filter((p) => !SOLID.some((q) => inside(q, p, .06)));
let SEEN = null;
/* shun: a place that is not to be passed close by */
export function route(a, b, shun = null) {
  const no = (p) => shun && hyp(p[0] - shun[0], p[1] - shun[1]) < .22, off = (p, q) => shun && hits(box(shun[0], shun[1], 0, .12, .12), p, q, -BODY);
  if (clear(a, b) && !off(a, b)) return [a, b];
  SEEN ||= NODES.map((p) => NODES.map((q) => (p !== q && clear(p, q) ? hyp(p[0] - q[0], p[1] - q[1]) : 0)));
  const n = NODES.length, D = NODES.map((p) => (!no(p) && clear(a, p) && !off(a, p) ? hyp(p[0] - a[0], p[1] - a[1]) : 1e9)), from = D.map(() => -1), done = D.map(() => false), last = NODES.map((p) => (!no(p) && clear(p, b) && !off(p, b) ? hyp(p[0] - b[0], p[1] - b[1]) : 1e9));
  for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && D[i] < 1e9 && !no(NODES[i]) && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; done[k] = true; for (let i = 0; i < n; i++) if (SEEN[k][i] && D[k] + SEEN[k][i] < D[i] && !off(NODES[k], NODES[i])) { D[i] = D[k] + SEEN[k][i]; from[i] = k; } }
  let k = -1; for (let i = 0; i < n; i++) if (D[i] + last[i] < 1e8 && (k < 0 || D[i] + last[i] < D[k] + last[k])) k = i; if (k < 0) return [a, b];
  const P = [b]; for (; k >= 0; k = from[k]) P.unshift(NODES[k]); return [a, ...P];
}
const long = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
export const along = (P, s) => { for (let i = 1; i < P.length; i++) { const l = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l || i === P.length - 1) { const k = l ? clamp(s / l) : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; } s -= l; } return P[0]; };
const nearA = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
/* a cart's heading along its way: it turns into the way it is going and settles facing where it will stop, never flipping: which way it goes is followed from the beginning, so a way back along itself is one turn and not one to and fro */
const going = (q, w) => { if (!q.th) { const n = Math.max(4, Math.ceil(q.L / .05)); let a = null; q.th = Array.from({ length: n + 1 }, (_, i) => { const x = q.L * i / n, h = q.near || .6, d = face(along(q.W, Math.max(0, x - h)), along(q.W, Math.min(q.L, x + h))); return (a = nearA(a ?? q.yaw0, d, 1)); }); } const x = q.L ? clamp(w / q.L) * (q.th.length - 1) : 0, i = Math.min(q.th.length - 2, Math.floor(x)); return q.th[i] + (q.th[i + 1] - q.th[i]) * (x - i); };
const cartHeading = (q, w) => { const a = going(q, w), a0 = going(q, 0), a1 = going(q, q.L), e = Math.min(1.3, q.L * .4), end = nearA(a1, q.yaw1, 1), k = clamp((w - Math.max(0, q.L - e)) / Math.max(.01, Math.min(e, q.L))), u = q.L ? w / q.L : 1, sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }; return [q.yaw0 + (a - q.yaw0) * clamp(w / Math.min(2, q.L)) + (end - a1) * sm(k), a + (q.yaw0 - a0) * (1 - sm(u)) + (end - a1) * sm(u)]; };
/* How long it takes, and how far they are at each moment of it: in a bend they go as slowly as the one on the outside can step. q: { W, L, yaw0, yaw1 }; v: tiles a second straight ahead. Returns the time, and leaves q.far: of a part of the time, which part of the way */
const TURN = 1.9; /* radians a second */
function pace(q, v) {
  const n = Math.max(4, Math.ceil(q.L / .05)), at = [0]; let a = cartHeading(q, 0); for (let i = 1; i <= n; i++) { const b = cartHeading(q, q.L * i / n); at.push(at[i - 1] + Math.max(q.L / n / v, Math.abs(nearA(0, b[0] - a[0], 1)) / TURN, Math.abs(nearA(0, b[1] - a[1], 1)) / TURN)); a = b; }
  const T = at[n]; q.far = (k) => { const t = clamp(k) * T; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= t) lo = m; else hi = m; } return (lo + (at[hi] > at[lo] ? clamp((t - at[lo]) / (at[hi] - at[lo])) : 1)) / n; }; return T;
}
/* the sides by which one leaves the camp: that which is nearest to h. j: how many go beside him */
const GATES = [[-2.55, .66], [.45, 4.1], [3.05, 2.9]]; /* in the west before the handcart, and not through it */
export const gateTo = (h, j = 0) => { const g = GATES.reduce((m, c) => (hyp(h[0] - c[0], h[1] - c[1]) < hyp(h[0] - m[0], h[1] - m[1]) ? c : m)); return [g[0] + Math.sign(g[0]) * j * .16, g[1] + (g[1] > 4 ? 0 : j * (g[0] < 0 ? -.10 : .16))]; };
/* from a to b past the handcart: the corners he goes round, none if it is not in his way. at: where it stands, x, y, yaw */
function roundCart(a, b, at, near = .055) {
  const c = Math.cos(at[2]), s = Math.sin(at[2]), l = (p) => { const x = p[0] - at[0], y = p[1] - at[1]; return [c * x - s * y, s * x + c * y]; }, B = { x: 0, y: 0, c: 1, s: 0, w: .09, l: .25 }, cut = (p, q) => hits(B, p, q, -near), A = l(a), E = l(b), K = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [u * .17, v * .33]); if (!cut(A, E)) return [];
  let best = null; for (let k = 0; k < 4; k++) for (const d of [1, -1]) for (let n = 1; n < 4; n++) { const P = Array.from({ length: n }, (_, m) => K[(k + d * m + 4) % 4]), W = [A, ...P, E]; if (W.some((p, m) => m && cut(W[m - 1], p))) continue; const L = long(W); if (!best || L < best.L) best = { L, P }; } return best ? best.P.map(([u, v]) => turn(...at, u, v)) : near > .02 ? roundCart(a, b, at, .015) : [];
}
/* ---------- the minute itself ---------- */
/* Who works with whom: people of one height carry between them. The last has nobody, and sees to the fire */
export const PAIRS = [[0, 4], [1, 5], [2, 6], [3, 7]], LONE = 8;
/* what he does, as the figures know it (army-gl.js) */
export const DOES = { stand: 0, go: 1, dig: 5, carry: 6, call: 11, kneel: 20, tap: 29, take: 55, put: 57, hand: 58 };
const STAND = 0, CALL = 11, PULL = 30, KNEEL = 20, TAP = 29, STRIKE = 32, TAKE = 55, PUT = 57, HAND = 58, PUSH = 19, DIG = 5, CARRY = 6, GO = 1;
const FLY = .22; /* how long a piece is on its way from where it lay into his hands, and out of them */
/* Nobody walks through anybody. Where everyone is at every twentieth of a second is written down as it is decided, and whoever sets off next looks there first: he waits a moment, or goes round. In tiles: how much room a man takes, one with boards on
   his shoulder (three rounds in a row), and the handcart with those who push it */
export const BARROW = [[0, .20, .10], [0, .06, .11], [0, -.09, .11]];
const MAN = [[0, 0, BODY]], BOARDS = [[0, 0, BODY], [.04, .175, .035], [.04, -.175, .035]], ROLLED = [[0, 0, BODY], [.05, .08, .04], [.05, -.08, .04]], WIDER = [...BARROW, [0, -.19, .09]], TICK = .05, WAITS = 4;

export class Day {
  constructor(loads, cart = CARTEND) {
    Object.assign(this, { loads, L: Array.from({ length: 9 }, () => []), t: Array(9).fill(0), p: [], f: [], out: [], E: [], C: [], P: {}, tail: [0, 0, 0], room: [], log: [], bad: 0, cart: { free: 0, segs: [], pos: [cart.x, cart.y], yaw: cart.yaw, from: [cart.x, cart.y, cart.yaw] } });
    /* they stand where they walked */
    MARCH.forEach((m, i) => { this.p.push(m.way ? LEADER : atWagon(m.w, m.ride ? .30 : m.u, m.v)); this.f[i] = m.way ? -2.2 : (m.w === 4 ? CARTEND : PARK[m.w]).yaw; });
  }
  /* ---- who is where ---- */
  hold(who, t0, t1, at, body = MAN) { for (let k = Math.floor(t0 / TICK); k <= Math.floor(t1 / TICK); k++) { const t = clamp((k + .5) * TICK, t0, t1), [x, y, a = 0] = at(t), R = this.room[k] ||= [], s = Math.sin(a), c = Math.cos(a); for (const [u, v, r] of body) this.log.push(k), R.push(x + c * u + s * v, y - s * u + c * v, r, who); } }
  /* what has been decided can be taken back: for a walk that turns out to have somebody in its way */
  mark() { return { L: this.L.map((l) => l.length), t: this.t.slice(), p: this.p.slice(), f: this.f.slice(), out: this.out.slice(), E: this.E.length, C: this.C.length, log: this.log.length, bad: this.bad }; }
  undo(m) { m.L.forEach((n, i) => { this.L[i].length = n; }); for (let i = 0; i < 9; i++) { this.t[i] = m.t[i]; this.p[i] = m.p[i]; this.f[i] = m.f[i]; this.out[i] = m.out[i]; } this.bad = m.bad; this.E.length = m.E; this.C.length = m.C; while (this.log.length > m.log) this.room[this.log.pop()].length -= 4; }
  /* how often somebody else is in the way */
  crowd(who, t0, t1, at, body = MAN, most = 1e9) {
    let n = 0; const all = Array.isArray(who), mine = all ? who : [who], others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((o) => !mine.includes(o)), cart = mine.includes("cart") ? null : (this.neat ? WIDER : BARROW).map(([u, v, r]) => [...turn(this.cart.pos[0], this.cart.pos[1], this.cart.yaw, u, v), BODY + r]), last = Math.floor(t1 / TICK);
    for (let k = Math.floor(t0 / TICK); k <= last; k++) {
      const t = clamp((k + .5) * TICK, t0, t1), [x, y, a = 0] = at(t), R = this.room[k], s = body === MAN ? 0 : Math.sin(a), c = body === MAN ? 1 : Math.cos(a); let m = 0;
      for (let b = 0; b < body.length && !m; b++) {
        const [u, v, r] = body[b], X = x + c * u + s * v, Y = y - s * u + c * v; if (R) for (let i = 0; i < R.length; i += 4) { const dx = R[i] - X, dy = R[i + 1] - Y, d = R[i + 2] + r; if (dx * dx + dy * dy < d * d && (all ? !mine.includes(R[i + 3]) : R[i + 3] !== who)) { m = 1; break; } }
        /* and those of whom nobody knows yet where they go next: a moment longer where they are */
        if (!m) for (const o of others) if (t > this.t[o] && t < this.t[o] + (this.neat || .7)) { const dx = this.p[o][0] - X, dy = this.p[o][1] - Y, d = BODY + r; if (dx * dx + dy * dy < d * d) { m = 1; break; } }
      }
      if (!m && cart && t > this.cart.free) for (const q of cart) { const dx = q[0] - x, dy = q[1] - y; if (dx * dx + dy * dy < q[2] * q[2]) { m = 1; break; } }
      n += m; if (m) this.met = [x, y]; if (n >= most) return n;
    }
    return n;
  }
  /* The same for one man on his way, asked thousands of times: when somebody is in his way first, or -1. He waits for d seconds where he is and then walks along P, L long; nobody has come to where he waits before `known`. With `most` it is counted instead, as crowd does */
  first(i, P, L, d, v, to, until, known = -1, most = 0) {
    const t0 = this.t[i], a = this.p[i], set = t0 + d, C = this.cart, near = this.neat || .7, last = Math.floor(until / TICK), count = most > 0, T = this.t, Q = this.p, bar = this.neat ? WIDER : BARROW, cs = Math.sin(C.yaw), cc = Math.cos(C.yaw), pad = this.patient ? .005 : 0; let n = 0, j = 1, s0 = 0, l = P.length > 1 ? hyp(P[1][0] - P[0][0], P[1][1] - P[0][1]) : 0;
    for (let k = Math.max(Math.floor(t0 / TICK), Math.floor(known / TICK - .5)); k <= last; k++) {
      const t = clamp((k + .5) * TICK, t0, until), w = (t - set) * v; let x, y; if (w >= L) [x, y] = to; else if (w <= 0) [x, y] = a; else { while (w - s0 > l && j < P.length - 1) { s0 += l; j++; l = hyp(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); } const e = l ? clamp((w - s0) / l) : 0; x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * e; y = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * e; }
      const R = this.room[k]; let hit = false; if (R) for (let n = 0; n < R.length; n += 4) { const dx = R[n] - x, dy = R[n + 1] - y, m = R[n + 2] + BODY + pad; if (dx * dx + dy * dy < m * m && R[n + 3] !== i) { hit = true; break; } }
      if (!hit) for (let o = 0; o < 9; o++) if (o !== i && t > T[o] && t < T[o] + near) { const dx = Q[o][0] - x, dy = Q[o][1] - y; if (dx * dx + dy * dy < 4 * BODY * BODY) { hit = true; break; } }
      if (!hit && t > C.free) for (let b = 0; b < bar.length; b++) { const [u, w2, q] = bar[b], dx = C.pos[0] + cc * u + cs * w2 - x, dy = C.pos[1] - cs * u + cc * w2 - y, m = BODY + q; if (dx * dx + dy * dy < m * m) { hit = true; break; } }
      if (hit) { this.met = [x, y]; if (!count) return t; if (++n >= most) return n; }
    } return count ? n : -1;
  }
  /* The way there, and when to set off. Straight or round what stands there, a little to the left or the right of that, and if somebody is in the way of all of it, a moment later */
  way(i, to, o = {}) {
    if (!o.door && round(...to)) o = { ...o, door: toFire(...to) }; const a = this.p[i], out = this.out[i], v = o.v || WALK, body = o.body || MAN, first = out ? [a, ...route(out, o.door || to)] : route(a, o.door || to), base = o.door ? [...first, to] : first, L0 = long(base); if (L0 < .012) return null;
    const all = [base]; for (const d of [.11, -.11, .22, -.22]) { const P = base.length > 2 ? base.slice() : [a, [a[0] + (to[0] - a[0]) * .3, a[1] + (to[1] - a[1]) * .3], [a[0] + (to[0] - a[0]) * .7, a[1] + (to[1] - a[1]) * .7], to], Q = P.map((q, k) => { if (!k || k === P.length - 1 || out && k === 1 || o.door && k === P.length - 2) return q; const e = P[k - 1], f = P[k + 1], l = hyp(f[0] - e[0], f[1] - e[1]) || 1; return [q[0] + (f[1] - e[1]) / l * d, q[1] - (f[0] - e[0]) / l * d]; }); if (L0 > .5 && Q.every((q, k) => !k || clear(Q[k - 1], q) && (!this.neat || k === Q.length - 1 || !SOLID.some((b) => inside(b, q, BODY))))) all.push(Q); }
    let best = null; const dwell = o.dwell ?? .5, t = this.t[i], a0 = [a[0], a[1], this.f[i]], a1 = [to[0], to[1], o.face ?? 0], long1 = body !== MAN, run = (P, L, d) => (u) => { const w = (u - t - d) * v; if (w >= L) return a1; if (w <= 0) return a0; const p = along(P, w); if (long1) p.push(face(along(P, Math.max(0, w - .05)), along(P, Math.min(L, w + .05)))); return p; };
    let W = all.map((P) => ({ P, L: long(P) })).sort((p, q) => p.L - q.L);
    /* the handcart stands in the middle of it: round one end of it or the other */
    if (this.neat) { const [X, Y] = this.cart.pos, B = box(X, Y, this.cart.yaw, .18, .50), cut = (p, q) => hits(B, p, q, -BODY - .01); /* the step in to where he stands, or out from there, is as it is */ const mid = base.slice(out ? 1 : 0, o.door ? -1 : undefined); if (mid.some((p, k) => k && cut(mid[k - 1], p))) for (const e of [1, -1]) {
      const P = [mid[0]]; for (let k = 1; k < mid.length; k++) { const p = mid[k - 1], q = mid[k]; if (cut(p, q)) { const a0 = Math.atan2(p[0] - X, p[1] - Y), d = (((Math.atan2(q[0] - X, q[1] - Y) - a0) * e) % (2 * PI) + 2 * PI) % (2 * PI), n = Math.ceil(d / .5); for (let m = 1; m < n; m++) { const g = a0 + e * d * m / n, u = Math.abs(Math.sin(g - this.cart.yaw)), h = .25 + .17 * (1 - u); P.push([X + Math.sin(g) * h, Y + Math.cos(g) * h]); } } P.push(q); }
      const Q = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && (cut(P[i], P[j]) || !clear(P[i], P[j]))) j--; Q.push(P[j]); i = j; } if (Q.every((q, k) => !k || clear(Q[k - 1], q) && !cut(Q[k - 1], q))) { const all2 = [...(out ? [a] : []), ...Q, ...(o.door ? [to] : [])]; W.push({ P: all2, L: long(all2) }); } } }
    /* somebody stands right in it: another way round */
    if (base.length > 2 && !o.door && !out && (long1 ? this.crowd(i, t, t + W[0].L / v + dwell, run(W[0].P, W[0].L, 0), body, 1) : this.first(i, W[0].P, W[0].L, 0, v, to, t + W[0].L / v + dwell) >= 0)) { const m = this.met; if (hyp(m[0] - to[0], m[1] - to[1]) > .3 && hyp(m[0] - a[0], m[1] - a[1]) > .3) { const P = route(a, to, m), L = long(P); if (L < L0 * 2.2 + 1) W.push({ P, L }); } }
    if (long1) { for (let d = 0; d < WAITS && !best; d += .15) for (const { P, L } of W) { const on = run(P, L, d), at = t + d + L / v; if (!this.crowd(i, t, at + dwell, on, body, 1)) { best = { P, L, d, at, n: 0, on }; break; } } }
    else { let known = -1, no = 0; for (let d = 0; d < WAITS && !best && !no; d += .15) { for (const { P, L } of W) { const at = t + d + L / v, met = this.first(i, P, L, d, v, to, at + dwell, known); if (met < 0) { best = { P, L, d, at, n: 0, on: run(P, L, d) }; break; } /* while he waited: then it is no use to wait longer */ if (met <= t + d) { no = 1; break; } } known = t + d; } }
    /* nobody would let him through: then where it is least crowded (and whoever asked thinks again) */
    if (!best) for (const d of [0, .5, 1, 1.6, 2.4]) for (const { P, L } of W) { const on = run(P, L, d), at = t + d + L / v, n = long1 ? this.crowd(i, t, at + dwell, on, body, best ? best.n : 1e9) : this.first(i, P, L, d, v, to, at + dwell, -1, best ? best.n : 1e9); if (!best || n < best.n) best = { P, L, d, at, n, on }; }
    return best;
  }
  /* ---- one man ---- */
  act(i, T, act, o = {}) { if (T <= 1e-6) return this; const f = o.face ?? this.f[i], p = this.p[i]; this.L[i].push({ t0: this.t[i], t1: this.t[i] + T, p, f0: this.f[i], f, act, rate: o.rate || 0, once: o.once || 0, gear: o.gear || null }); this.hold(i, this.t[i], this.t[i] + T, () => [...p, f], o.body); this.f[i] = f; this.t[i] += T; return this; }
  go(i, to, o = {}) {
    if (this.around && !o.plan && !o.corner) this.skirt(i, to, o); if (!o.door && round(...to)) o = { ...o, door: toFire(...to) }; let w = o.plan || this.way(i, to, o); if (!w) return this; if (!o.plan) for (let k = 0; k < (this.patient ? 40 : 20) && w && w.n; k++) { if (!(this.neat && (k < 8 || !this.patient) && this.aside(i, w))) /* not to and fro for ever: then he lets them by */ this.rest(i, .3, o); w = this.way(i, to, o); } if (!w) return this; this.bad += w.n; if (w.d > 1e-6) this.act(i, w.d, o.act === CARRY ? CARRY : STAND, { rate: o.act === CARRY ? .01 : 2, body: o.body }); const { P, L } = w, v = o.v || WALK, t0 = this.t[i];
    this.L[i].push({ t0, t1: t0 + L / v, P, L, f0: this.f[i], act: o.act || GO, gear: o.gear || null, f: o.face }); this.hold(i, t0, t0 + L / v, (t) => w.on(t), o.body); const a = along(P, L - .04); this.f[i] = o.face ?? face(a, to); this.p[i] = to; this.t[i] += L / v; this.out[i] = o.door || null; return this;
  }
  /* the handcart stands in his way there: first round its corners. around: everybody does, wherever he goes */
  skirt(i, to, o = {}) { const at = [...this.cart.pos, this.cart.yaw], out = this.out[i], near = round(...to) ? toFire(...to) : to, R = out ? [this.p[i], ...route(out, near)] : route(this.p[i], near); for (let k = 1; k < R.length; k++) for (const q of roundCart(R[k - 1], R[k], at)) this.go(i, q, { ...o, dwell: .1, corner: 1 }); return this; }
  /* He waits a moment; and if somebody is coming by where he stands, he steps aside for him */
  rest(i, T, o = {}) {
    const [x, y] = this.p[i], t = this.t[i], act = o.act === CARRY ? CARRY : STAND, more = { rate: act === CARRY ? .01 : 2, body: o.body }; if (!this.crowd(i, t, t + T + .6, () => this.p[i], MAN, 1)) return this.act(i, T, act, more);
    let b = null; for (const r of [.14, .24, .36, .5]) { for (let k = 0; k < 8 && !b; k++) { const q = [x + Math.sin(k * PI / 4) * r, y + Math.cos(k * PI / 4) * r]; if (round(...q) || SOLID.some((s) => inside(s, q, BODY + .01)) || !clear([x, y], q)) continue; const w = this.way(i, q, { dwell: T + .8 }); if (w && !w.n && w.d < .5) b = { q, w }; } if (b) break; }
    return b ? this.go(i, b.q, { plan: b.w, act: o.act === CARRY ? CARRY : GO }) : this.act(i, T, act, more);
  }
  /* Somebody who has nothing to do just now stands where i wants to go, or right beside it: he steps out of the way. w: the way i would take. Returns whether somebody did */
  aside(i, w) {
    const P = []; for (let d = 0; d <= w.L; d += .05) P.push(along(w.P, d)); P.push(w.P[w.P.length - 1]); const off = (q, m) => P.every((p) => hyp(p[0] - q[0], p[1] - q[1]) > m);
    for (let o = 0; o < 9; o++) { if (o === i || this.t[o] > w.at || off(this.p[o], BODY * 2)) continue; const [x, y] = this.p[o], list = []; for (const r of [.16, .26, .38, .52]) for (let k = 0; k < 12; k++) { const q = [x + Math.sin(k * PI / 6) * r, y + Math.cos(k * PI / 6) * r]; if (!round(...q) && off(q, BODY * 2 + .03) && !SOLID.some((s) => inside(s, q, BODY + .01)) && clear(this.out[o] || [x, y], q)) list.push(q); }
      for (const q of list) { const v = this.way(o, q, { dwell: 1 }); if (v && !v.n && v.d < .4) { this.go(o, q, { plan: v }); return true; } } } return false;
  }
  /* a few steps on which something hangs: he looks at it all the while, and how long they take is given */
  lean(i, a, b, T, f, act = CARRY, alone = 0) { if (alone) for (let d = 0; d < 3; d += .2) if (!this.crowd(i, this.t[i] + d, this.t[i] + d + T, (t) => { const k = clamp((t - this.t[i] - d) / T); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, MAN, 1)) { this.act(i, d, HAND, { rate: 2, face: f }); break; } const t0 = this.t[i]; this.L[i].push({ t0, t1: t0 + T, P: [a, b], L: hyp(b[0] - a[0], b[1] - a[1]), f0: this.f[i], f, act, slow: 1 }); this.hold(i, t0, t0 + T, (t) => { const k = clamp((t - t0) / T); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, f]; }); this.p[i] = b; this.f[i] = f; this.t[i] += T; return this; }
  till(i, t, act = STAND, o = {}) { if (t > this.t[i] + 1e-6) this.act(i, t - this.t[i], act, { rate: 2, ...o }); return this; }
  meet(a) { const t = Math.max(...a.map((i) => this.t[i])); for (const i of a) this.till(i, t); return t; }
  /* ---- goods ---- */
  count(k, g, t) { let n = k === "yard" ? 0 : this.loads[k]?.[g] || 0; for (const e of this.E) if (e.t <= t + 1e-9 && e.g === g && e.at === k) n += e.n; return n; }
  ev(t, at, g, n, by, what) { this.E.push({ t, at, g, n, by, what }); }
  part(id, k, t0, t1 = t0) { (this.P[id] ||= {})[k] = [t0, t1]; }
  load(a, how, from, t, more = {}) { const c = { a, by: a[0], g: "", n: 1, how, from, t0: t, t1: t + FLY, t2: 1e9, t3: 1e9, ...more }; this.C.push(c); return c; }
  lands(c, t, to) { c.t3 = t; c.t2 = Math.max(c.t1, t - FLY); c.to = to; return t; }
  /* everybody has a place of his own at the tail (tails, below) */
  turnAt(w, a) { return this.meet(a); }
  /* He takes n of a good off a wagon or a stack. Returns what he carries */
  take(a, src, g, n, how, o = {}) {
    const T = o.T || .50, t = typeof src === "number" ? this.turnAt(src, a, .16) : this.meet(a);
    for (const i of a) this.act(i, T, TAKE, { once: 1, face: o.face, body: how === "shoulder" && !this.neat ? BOARDS : undefined }); this.ev(t + T * .34, src, g, -n, a[0], src === "yard" ? "draw" : "take"); return this.load(a, how, src, t + T * .34, { g, n });
  }
  /* and lets it down. to: "yard", or a list of places [x, y, height, yaw] where the pieces are built in */
  put(a, c, to, o = {}) { const T = o.T || .46, t = this.meet(a), at = this.lands(c, t + T * .56, to); for (const i of a) this.act(i, T, PUT, { once: 1, face: o.face, body: c.how === "shoulder" && !this.neat ? BOARDS : undefined }); this.ev(at, to === "yard" ? "yard" : "use", c.g, c.n, a[0], to === "yard" ? "put" : "use"); return at; }

  /* ---- a few of them are called to some work in the camp they live in, and go back when it is done: from the fire and to it; or, if they have a bed by now, from their own door. homes: where that is, for each ---- */
  /* one after another; and if one of them cannot get past those who have yet to go, in another order: that in which nobody is in anybody's way, and of those the quickest. f: (who, which of them) */
  inTurn(who, f, slack) { for (const _ of this.turns(who, f, slack)); }
  *turns(who, f, slack = 6) { /* one order after another, so that a game that is being played need not wait for all of them at once */
    const ready = () => Math.max(...who.map((i) => this.t[i])), t0 = ready(), go = (o) => { const m = this.mark(), bad = this.bad; for (const j of o) f(who[j], j); return { o, m, n: this.bad - bad, at: ready() }; }, n = who.map((_, j) => j); let B = go(n); if (!B.n && B.at < t0 + slack || who.length > 3) return; this.undo(B.m);
    const all = (L) => (L.length < 2 ? [L] : L.flatMap((x, k) => all([...L.slice(0, k), ...L.slice(k + 1)]).map((R) => [x, ...R]))); for (const o of all(n).slice(1)) { yield; const A = go(o); this.undo(A.m); if (A.n < B.n || A.n === B.n && A.at < B.at - .2) B = A; if (!B.n && B.at < t0 + slack) break; } go(B.o);
  }
  doorway(h, j) { return typeof h[0] === "number" ? [gateTo(h, j), h] : h; } /* a save from before the ways were kept says only where the door is */
  stroll(i, P, o = {}) { const L = long(P), v = o.v || WALK, n = P.length; if (L < 1e-6) return; if (o.wait) { let bd = 0, bn = 1e9; for (let d = 0; d < 4; d += .25) { const c = this.crowd(i, this.t[i] + d, this.t[i] + d + L / v, (t) => along(P, (t - this.t[i] - d) * v), MAN, bn); if (c < bn) { bn = c; bd = d; } if (!c) break; } this.bad += bn; this.act(i, bd, STAND, { rate: 2 }); } const t0 = this.t[i]; this.L[i].push({ t0, t1: t0 + L / v, P, L, f0: this.f[i], act: o.act || GO }); this.hold(i, t0, t0 + L / v, (t) => along(P, (t - t0) * v)); this.t[i] += L / v; this.p[i] = P[n - 1]; this.f[i] = face(P[n - 2], P[n - 1]); this.out[i] = null; }
  muster(who, homes) { this.neat = 2.5; /* there is room now: they keep a hand's breadth from every corner */ who.forEach((i, j) => { const h = homes?.[j]; this.L[i] = []; if (h) { const P = this.doorway(h, j).slice().reverse(); this.f[i] = face(P[0], P[1]); this.stroll(i, P); } else { this.p[i] = SEATS[i].slice(0, 2); this.f[i] = SEATS[i][2]; this.out[i] = round(...this.p[i]) ? toFire(...this.p[i]) : null; } }); }
  dismiss(who, homes) { for (const _ of this.leaving(who, homes)); }
  *leaving(who, homes) { yield* this.turns(who, (i, j) => { const h = homes?.[j]; if (h) { const P = this.doorway(h, j); if (this.patient) this.skirt(i, P[0]); this.go(i, P[0]); this.stroll(i, P, { wait: 1 }); return; } const [x, y, f, act] = SEATS[i]; if (this.patient) this.skirt(i, [x, y]); this.go(i, [x, y], this.patient ? { dwell: 8 } : {}); this.act(i, .4, act === CALL ? STAND : act, { face: f, rate: 1 }); /* and there he stays */ this.hold(i, this.t[i], this.t[i] + 15, () => [x, y, f]); }, 14); }

  /* ---- unloading ---- */
  behind(w, k = 0) { return atWagon(w, k * .105, -PARK[w].len - .13); }
  /* where somebody can stand to take from a wagon: two behind it, and of the small ones two more at its corners. Nearest in time, with nobody in the way */
  tails(w) { const q = PARK[w], A = [[-.09, -q.len - .13, 0], [.09, -q.len - .13, 0]]; if (w) A.push([-q.wide - .12, -q.len + .10, PI / 2], [q.wide + .12, -q.len + .10, -PI / 2]); return A.map(([u, v, a]) => [atWagon(w, u, v), q.yaw + a]); }
  /* and where to set something down: along the front of its place */
  fronts(g) { const b = BAYS[g], w = Math.max(.04, b.c * b.u / 2 - .02), x = b.x, y = b.at ?? 1.685; return [0, -.5, .5, -1, 1, -1.6, 1.6].map((e) => [x + e * Math.min(w, .17), y]).map((p) => (b.deep ? { to: [p[0], BAYS[g].y + .17], door: [p[0], y] } : { to: p })); }
  front(g, k = 0) { return [BAYS[g].x + k * .12, BAYS[g].at ?? 1.685]; }
  best(i, list, o) { let b = null; for (const q of list) { const w = this.way(i, q.to, { ...o, door: q.door }); if (!w) return { q, w }; if (!b || w.n < b.w.n || w.n === b.w.n && w.at < b.w.at) b = { q, w }; } return b; }
  /* to the best of several places; and while there is somebody at every one of them, he waits a moment and looks again. Returns which it was */
  reach(i, list, o) { let B = null; for (let k = 0; k < 20; k++) { B = this.best(i, list, o); if (!B.w || !B.w.n) break; if (k > 7 && this.patient || !this.aside(i, B.w)) this.rest(i, .3, o); } this.go(i, B.q.to, { ...o, plan: B.w || undefined, door: B.q.door }); return B.q; }
  /* one man and as much as he can hold */
  trip(i, w, g, n, how) {
    const A = this.best(i, this.tails(w).map(([to, f]) => ({ to, f })), { dwell: 1.1 }); this.go(i, A.q.to, { plan: A.w }); const c = this.take([i], w, g, n, how, { face: A.q.f }), body = how === "shoulder" ? BOARDS : MAN;
    const B = this.best(i, this.fronts(g), { v: LADEN, dwell: 1, body }); this.go(i, B.q.to, { v: LADEN, act: CARRY, body, plan: B.w, door: B.q.door }); return this.put([i], c, "yard", { face: PI });
  }
  /* ---- the timber: logs and beams are never carried by hand (Joseph hand caps). They go over the side of the long wagon and roll down two poles, one after another, a man at each end of them; onto their stack, or onto the handcart */
  rolls(who, g, n, each, to = "yard", rel = null) {
    const t = this.meet(who), DOWN1 = .95, all = (n - 1) * each + DOWN1, lot = 8; let last = null;
    for (let k = 0; k < n; k += rel ? n : lot) { const m = rel ? n : Math.min(lot, n - k), t0 = t + .3 + k * each, t3 = t0 + (m - 1) * each + DOWN1; this.ev(t0, 0, g, -m, who[0], "take"); const c = this.load([], "skid", 0, t0, { by: who[0], g, n: m, each, roll: DOWN1, rel }); c.t2 = t3 - .05; c.t3 = t3; c.to = rel ? "cart" : "yard"; if (!rel) this.ev(t3, "yard", g, m, who[0], "put"); last = c; }
    for (const i of who) this.act(i, .3 + all + .05, DIG, { rate: 5.4, gear: ["hoe"], face: this.p[i][0] < PARK[0].x ? PI / 2 : this.f[i] }); return last;
  }
  /* ---- the handcart ---- */
  cartAt(u) { const cart = this.cart; let q = null; for (const r of cart.segs) if (r.t0 <= u && (!q || r.t0 > q.t0)) q = r; if (!q) { const [x, y, yaw] = cart.from; return { x, y, yaw, s: 0 }; } if (u >= q.t1) return { x: q.to[0], y: q.to[1], yaw: q.yaw1, s: q.s0 + q.L }; const w = q.far((u - q.t0) / (q.t1 - q.t0)) * q.L, p = along(q.W, w), [yaw, pyaw] = cartHeading(q, w); return { x: p[0], y: p[1], yaw, pyaw, s: q.s0 + w }; }
  /* They take it there. via: the corners of the way, or none */
  pushCart(crew, to, yaw, via = null, o = {}) {
    const cart = this.cart; for (const i of crew) this.till(i, cart.free); crew.forEach((i, j) => this.go(i, turn(cart.pos[0], cart.pos[1], cart.yaw, crew.length > 1 ? (j ? .09 : -.09) : 0, -.36), { face: cart.yaw }));
    const W = smoothWay(via ? [cart.pos, ...via, to] : route(cart.pos, to)), L = long(W), yaw0 = cart.yaw, yaw1 = nearA(yaw0, yaw, 1), seg = { t0: 0, W, L, to, yaw0, yaw1, s0: cart.s || 0, near: this.neat ? .3 : 0 }, T = Math.max(.35, pace(seg, o.v || CART.pushSpeed)), who = [...crew, "cart"], off = crew.map((_, j) => (crew.length > 1 ? [(j ? .09 : -.09), -.36] : [0, -.36])), body = [...BARROW, ...off.map(([u, v]) => [u, v, BODY])];
    seg.t0 = this.meet(crew); const at = (t) => { const w = seg.far((t - seg.t0) / T) * L, p = along(W, w); return [...p, cartHeading(seg, w)[0]]; }; let bd = 0, bn = 1e9; for (let d = 0; d < WAITS; d += .2) { const n = this.crowd(who, seg.t0 + d, seg.t0 + d + T, (t) => at(t - d), body, bn); if (n < bn) { bn = n; bd = d; } if (!n) break; }
    for (const i of crew) this.act(i, bd, HAND, { rate: 2 }); const t0 = this.t[crew[0]]; seg.t0 = t0; seg.t1 = t0 + T; this.hold("cart", cart.free, t0, () => [...cart.pos, yaw0], BARROW); cart.segs.push(seg); cart.s = seg.s0 + L; this.hold("cart", t0, t0 + T, at, BARROW);
    crew.forEach((i, j) => { const [u, v] = off[j]; this.L[i].push({ t0, t1: t0 + T, cart: (q) => this.cartAt(q), u, v, f0: this.f[i], act: PUSH }); this.hold(i, t0, t0 + T, (t) => { const [x, y, a] = at(t); return turn(x, y, a, u, v); }); this.p[i] = turn(to[0], to[1], yaw1, u, v); this.f[i] = yaw1; this.t[i] = t0 + T; this.out[i] = null; });
    cart.pos = to; cart.yaw = yaw1; cart.free = t0 + T; return t0 + T;
  }
  /* what lies on the cart slides off it, piece after piece, to where it is wanted. lay: [x, y, height, yaw] of each; rel: where it lay on the cart, [across, along, height] */
  tip(crew, g, lay, rel, from, o = {}) {
    const n = lay.length, t = this.meet(crew), each = .24, T = .25 + (n - 1) * each + .75, c = this.load([], "cart", "cart", from, { by: o.by ?? crew[0], g, n, rel, each, was: n }); c.t1 = from + .01; c.t2 = t + .15; c.t3 = t + T; c.to = lay; if (o.what) this.ev(c.t3, o.what === "put" ? "yard" : o.what, g, n, c.by, o.what === "put" ? "put" : o.what); for (const i of crew) this.act(i, T, HAND, { rate: 3 }); this.cart.free = this.t[crew[0]]; return c;
  }
  /* and from the ground up onto it. lay: where each lies; rel: and where on the cart */
  heave(crew, g, lay, rel, o = {}) {
    const n = lay.length, t = this.meet(crew), each = .24, T = .25 + (n - 1) * each + .75, c = this.load([], "skid", "ground", t + .15, { by: crew[0], g, n, lay, rel, each, roll: .7, was: n }); c.t2 = t + T - .05; c.t3 = t + T; c.to = "cart"; for (const i of crew) this.act(i, T, HAND, { rate: 3 }); this.cart.free = this.t[crew[0]]; return c;
  }
}
/* corners rounded off, as one pushes a cart round them */
function smoothWay(P) { if (P.length < 3) return P; let Q = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / .16)); for (let k = 1; k <= n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } for (let k = 0; k < 5; k++) Q = Q.map((q, i) => (i && i < Q.length - 1 ? [(Q[i - 1][0] + 2 * q[0] + Q[i + 1][0]) / 4, (Q[i - 1][1] + 2 * q[1] + Q[i + 1][1]) / 4] : q)); return Q; }

/* How much is taken at a time, and how it is held: Joseph's hand caps (carry-caps.js) hold here too. Two stones, four boards, a sack;
   logs and beams never by hand at all: they roll down the skids from the wagon and ride on the handcart. Nothing is taken from under something else */
export const LOTS = { logs: CART.lotLogs, beams: CART.lotBeams, planks: 4, stone: 2, food: 1, firewood: 6, iron: 2, gold: 1, brick: 6, ashlar: 2, leaf: 1, eggs: 1, beans: 1, fruit: 1, honey: 1, meat: 1, cheese: 1, smoked: 1, clothes: 1, cloth: 1, tools: 1 }; const HOW = { logs: "cart", beams: "cart", stone: "arms", planks: "shoulder", food: "sack", firewood: "arms", iron: "arms", gold: "arms", leaf: "arms", eggs: "arms", beans: "arms", fruit: "arms", honey: "arms", meat: "arms", cheese: "arms", smoked: "arms", clothes: "arms", cloth: "arms", tools: "arms", brick: "arms", ashlar: "arms" };
/* in which order a wagon is emptied: what goes to the back of the row first, and the boards before all, because they are what the kerbs are made of */
const UNIT = (g) => BAYS[g].one || 1, EACH = [[0, "planks"], [1, "fruit"], [1, "beans"], [1, "eggs"], [1, "honey"], [1, "cheese"], [1, "food"], [1, "firewood"], [1, "meat"], [1, "smoked"], [1, "clothes"], [1, "cloth"], [1, "tools"], [1, "leaf"], [2, "gold"], [2, "stone"], [2, "iron"]];
/* where the two men at the ends of the timber stand, and he between the two stacks who steadies both; the way in to him, before anything rolls */
const ENDS = { logs: [1.585, .490], mid: [1.555, 1.105], beams: [1.555, 1.715] };
/* how the poles for the tents lie on the handcart: beams to the left, logs to the right of them */
const onBarrow = (g, k) => (g === "beams" ? [-.068 + k % 2 * .0215, 0, .156 + (k >> 1) * .0206] : [-.018 + k % 4 * .0215, 0, .156 + (k >> 2) * .0205]);
export const WAIT_FOR_ALL = 1;

export function raisingPlan(loads) {
  const D = new Day(loads), t = D.t, left = loads.map((l) => ({ ...l })), held = {}; /* left: nobody has been sent for it yet; held: kept back on the stacks for somebody */
  const grab = (w, g, most = LOTS[g] * UNIT(g)) => { const n = Math.min(left[w]?.[g] || 0, most); if (n > 0) left[w][g] -= n; return n; };
  const lies = (g, n, at) => D.count("yard", g, at) - (held[g] || 0) >= n, keep = (g, n) => { held[g] = (held[g] || 0) + n; }, fetched = (g, n) => { held[g] -= n; };
  /* each goes where most is left to carry, so that the wagons are empty at about the same time; to the front of the row only when nothing is missing at the back of it */
  let deep = 0; const isOpen = (i, w, g) => left[w]?.[g] > 0 && HAND_CAP[g] > 0 && (w !== 1 || BAYS[g].deep || g === "firewood" || !EACH.some(([v, h]) => v === 1 && BAYS[h].deep && left[1]?.[h] > 0) && deep <= t[i] + .9);
  const todo = (w) => EACH.reduce((n, [v, g]) => n + (v === w ? Math.ceil((left[w]?.[g] || 0) / LOTS[g] / UNIT(g)) : 0), 0), at = [0, 0, 0];
  const waited = Array(9).fill(0), seated = new Set();
  const single = (i, list = EACH) => {
    const W = [0, 1, 2].filter((w) => list.some(([v, g]) => v === w && isOpen(i, w, g))).sort((a, b) => todo(b) / (1 + at[b]) - todo(a) / (1 + at[a])); if (!W.length || seated.has(i) || left.every((l, w) => todo(w) < 5) && seated.size < 5 && ![1, 4, 8, 5].includes(i)) return false; let pick = W[0]; const was = D.mark();
    /* if there is somebody in the way of it, another wagon, or a moment's patience */
    const go = (w) => { const g = list.find(([v, g]) => v === w && isOpen(i, w, g))[1], n = Math.min(left[w][g], LOTS[g] * UNIT(g)); return [w, g, n, D.trip(i, w, g, n, HOW[g])]; }; let done = null;
    for (const w of W) { const q = go(w); if (D.bad === was.bad) { done = q; break; } D.undo(was); }
    if (!done) { if (waited[i]++ < 10) { D.rest(i, .2); return true; } done = go(pick); } waited[i] = 0;
    const [w, g, n, end] = done; left[w][g] -= n; at[w] += .5; if (BAYS[g].deep && w === 1) deep = Math.max(deep, end); for (const k in at) at[k] *= .8; return true;
  };
  const T = [0, 4, 1], [, , C, E] = PAIRS, two = [5, LONE];

  /* ---- a tent, by two of them. First its canvas, off the wagon ---- */
  const roll = (m, k) => {
    const q = TENTS[k], s = q.side, u = s * (q.w / 2 + .27), A = D.best(m, D.tails(1).map(([to, f]) => ({ to, f })), { dwell: 1.2 }); D.go(m, A.q.to, { plan: A.w }); const at = D.turnAt(1, [m], .7), c = D.load([m], "roll", 1, at + .3, { roll: k }); D.act(m, .9, TAKE, { once: 1, face: A.q.f }); D.part("rolls", k, c.t0);
    if (k === 1) D.go(m, [-.90, .86], { v: LADEN, act: CARRY, dwell: .05, body: ROLLED }); /* one this way round the stacks, one that way */ D.go(m, atTent(k, u, -q.l / 2 - .16), { v: LADEN, act: CARRY, dwell: .9, body: ROLLED }); D.part("tent" + k, "roll", D.lands(c, t[m] + .45, [[...atTent(k, u, -q.l / 2), .03, q.yaw]])); D.act(m, .8, PUT, { once: 1, face: q.yaw });
  };
  const FOOT = (q) => 2 * q.h - .45; /* where the middle of a post lies: its head at the ridge, the rest of it beyond the hole */
  const posts = (k) => { const q = TENTS[k], s = q.side; return [-1, 1].map((z) => [...atTent(k, -s * (FOOT(q) / 2), z * (q.l / 2 - .02)), .011, q.yaw + PI / 2]); }, ridge = (k) => { const q = TENTS[k], s = q.side; return [-1, 1].map((z) => [...atTent(k, -s * (q.h - .006), z * (q.l / 2 - .205)), .022, q.yaw]); };
  const tent = ([a, b], k) => {
    const q = TENTS[k], s = q.side, w = q.w / 2, l = q.l / 2, at = (u, v) => atTent(k, u, v), yaw = (u, v) => q.yaw + Math.atan2(u, v), P = (n, t0, t1) => D.part("tent" + k, n, t0, t1); let T0;
    /* each digs a hole for the foot of a post */
    for (const [m, z] of [[a, -1], [b, 1]]) { D.go(m, at(-s * .17, z * (l + .02)), { dwell: 1.3 }); T0 = t[m]; D.act(m, 1.25, DIG, { rate: 6, face: yaw(s, 0), gear: ["hoe"] }); P(z < 0 ? "hole0" : "hole1", T0 + .2, t[m]); }
    /* the posts and the two poles of the ridge are lashed together as they lie */
    D.go(a, at(-s * .53, -l + .02), { dwell: 3 }); D.go(b, at(-s * .53, l - .02), { dwell: 3 }); T0 = D.meet([a, b]); for (const m of [a, b]) D.act(m, 1.5, KNEEL, { once: 1, face: yaw(s, 0) }); P("lash", T0 + .3, T0 + 1.2);
    /* and stood up: a man at each post, who walks in under it */
    T0 = t[a]; for (const [m, e] of [[a, -1], [b, 1]]) D.lean(m, at(-s * .53, e * (l - .02)), at(-s * .12, e * (l + .03)), 2.4, yaw(s, 0)); P("raise", T0, T0 + 2.4);
    /* one holds it, the other rolls out the canvas along its foot */
    D.go(a, at(s * (w + .27), -l - .10)); T0 = t[a]; D.lean(a, D.p[a], at(s * (w + .27), l - .06), 1.9, yaw(0, 1), PUSH, 1); T0 = t[a] - 1.9; P("unroll", T0, T0 + 1.9); D.till(b, t[a] + .1, HAND, { rate: 2.2, face: yaw(0, -1) });
    /* two lines go over the ridge, and they haul it across from the far side */
    D.go(a, at(-s * (w + .34), -l * .62), { dwell: 3 }); D.go(b, at(-s * (w + .34), l * .62), { dwell: 3 }); T0 = D.meet([a, b]); for (const m of [a, b]) D.act(m, 2.9, PULL, { rate: 5.2, face: yaw(s, 0) }); P("lines", T0, T0 + 2.9); P("pull", T0 + .35, T0 + 2.8);
    /* pegs: three on a side, and one for the line at each end */
    const peg = (m, n, u, v, du, dv) => { D.go(m, at(u + du, v + dv), { dwell: .9 }); const t0 = t[m]; D.act(m, .82, TAP, { rate: 2 * PI / .41, face: yaw(-du, -dv), gear: ["hammer"] }); P(n, t0 + .12, t0 + .78); };
    for (const [m, e, o] of [[a, -s, 0], [b, s, 3]]) for (let i = 0; i < 3; i++) peg(m, "peg" + (o + i), e * (w + .03), (m === a ? 1 : -1) * (i - 1) * (l - .05), e * .15, 0);
    peg(a, "guy1", 0, l + .30, .15, .03); peg(b, "guy0", 0, -l - .30, -.15, -.03);
    /* and the door is tied back */
    D.go(a, at(.15, l + .13), { dwell: 1.3 }); D.go(b, at(-.15, l + .13), { dwell: 1.3 }); for (const [m, n] of [[a, "door1"], [b, "door0"]]) { T0 = t[m]; D.act(m, 1.25, HAND, { rate: 4, face: yaw(0, -1) }); P(n, T0 + .2, T0 + 1.15); }
  };

  /* ---- the timber. The handcart stands where the stacks will be, and what the tents and the sheet over the food need rolls straight onto it; then the rest, onto the stacks, in one go ---- */
  const B0 = grab(0, "beams", 6), L0 = grab(0, "logs", 10), nb = B0 >> 1, EMPTY = 1.0;
  const yardmen = () => {
    horses(T[0], 0); D.go(T[1], ENDS.mid, { P: 0, door: [1.555, 1.70] }); D.go(T[0], ENDS.logs); D.go(T[2], ENDS.beams); D.skid = Math.max(t[T[0]], t[T[2]]) + .1; for (const i of T) D.till(i, D.skid + .9);
  };
  const tour = () => {
    const S = (k) => Array.from({ length: k }, (_, j) => j), rel = (g, n) => S(n).map((j) => onBarrow(g, j)), [m, n] = C;
    let bt = 0, lt = 0; for (const i of [T[2], T[1]]) D.till(i, D.cart.free); if (B0) { const c = D.rolls([T[2], T[1]], "beams", B0, .30, "cart", rel("beams", B0)); bt = c.t3; D.part("skids", "cart_beams", 0, bt); for (const i of C) D.till(i, bt + .2, HAND, { rate: 2 }); }
    D.pushCart(C, [1.185, .835], PI, []); for (const i of [T[0], T[1]]) D.till(i, D.cart.free); if (L0) { const c = D.rolls([T[0], T[1]], "logs", L0, .28, "cart", rel("logs", L0)); lt = c.t3; D.part("skids", "cart_logs", 0, lt); for (const i of C) D.till(i, lt + .2, HAND, { rate: 2 }); }
    /* and round the camp with it. Two beams and two logs for each tent, the top ones first, four logs for the sheet */
    let b = B0, l = L0; const part = (g, n) => { const hi = g === "beams" ? b : l, k = Math.min(n, hi); if (g === "beams") b -= k; else l -= k; return S(k).map((j) => onBarrow(g, hi - 1 - j)); };
    const drop = (k) => { const R = part("beams", 2), Q = part("logs", 2); if (Q.length) D.part("tent" + k, "logs", D.tip(C, "logs", ridge(k).slice(0, Q.length), Q, lt, { what: "use", by: T[0] }).t3); if (R.length) D.part("tent" + k, "beams", D.tip(C, "beams", posts(k).slice(0, R.length), R, bt, { what: "use", by: T[2] }).t3); };
    D.pushCart(C, [1.70, -.40], PI + .12, [[1.17, .40], [1.20, .10], [1.44, -.12]]); drop(2);
    D.pushCart(C, [-.655, -1.30], .03, [[1.84, -.66], [1.92, -1.02], [1.72, -1.62], [1.0, -1.98], [.2, -2.16], [-.45, -2.06], [-.655, -1.72]]); drop(1);
    D.pushCart(C, [-.70, .68], -PI / 2 + .1, [[-.60, -.72], [-.545, -.30], [-.50, .28], [-.56, .58]]); { const Q = part("logs", 4); if (Q.length) D.part("shed", "lay", D.tip(C, "logs", SHED.lay.slice(0, Q.length).map(([x, y]) => [x, y, .020, PI / 2]), Q, lt, { what: "use", by: T[0] }).t3); }
    D.pushCart(C, [-1.64, -.06], PI + .1, [[-1.15, .68], [-1.50, .50], [-1.66, .24]]); drop(0);
    D.pushCart(C, CARTSTOP.slice(0, 2), CARTSTOP[2], [[-1.74, -.42], [-1.98, -.52], [-2.12, -.20], [-2.06, .40]]);
  };
  const stacks = () => { /* both stacks at once: a log and a beam by turns, he in the middle at the ends of both */
    const t0 = D.meet(T), nl = grab(0, "logs", 1e9), nb2 = grab(0, "beams", 1e9), each = Math.max(.27, 40 / Math.max(1, nl, nb2)), mid = T[1]; if (nl) D.rolls([T[0]], "logs", nl, Math.min(.32, each)); if (nb2) D.rolls([T[2]], "beams", nb2, Math.min(.36, each * (nl ? Math.max(1, nl / nb2) : 1))); D.act(mid, Math.max(t[T[0]], t[T[2]]) - t0, HAND, { rate: 5.4, face: PI / 2 });
    D.part("skids", "logs", D.skid, t[T[0]]); D.part("skids", "beams", D.skid, t[T[2]]); D.out[mid] = [1.555, 1.70];
  };
  /* ---- the boards that divide the stacks: four at a time, and two are knocked in at each place ---- */
  const boards = (m, two) => {
    const n = Math.min(4, left[0]?.planks || 0); if (n < 4) return; left[0].planks -= 4; const A = D.best(m, D.tails(0).map(([to, f]) => ({ to, f })), { dwell: .75 }); D.go(m, A.q.to, { plan: A.w }); const c = D.take([m], 0, "planks", 4, "shoulder", { face: A.q.f }); c.drops = [];
    two.forEach((i, j) => { const [, , x, y, f] = KERBING[i]; D.go(m, [x, y], { v: LADEN, act: CARRY, body: BOARDS, dwell: 1.6 }); const t0 = t[m], at = t0 + .35; D.act(m, .62, PUT, { once: 1, face: f }); D.ev(at, "use", "planks", 2, m, "use"); D.part("kerbs", i, at); c.drops.push(at, at); D.act(m, .9, TAP, { rate: 2 * PI / .45, face: f, gear: ["hammer"] }); D.part("kerbs", "s" + i, t0 + .7, t[m]); }); D.lands(c, c.drops[3], "built");
  };
  /* ---- the sheet over the food and the clothes: the wagon's own cover ---- */
  const hood = ([a, b]) => { D.go(a, atWagon(1, -.27, -.20)); D.go(b, atWagon(1, .27, -.20)); const T0 = D.meet([a, b]); for (const [m, e] of [[a, -1], [b, 1]]) D.lean(m, D.p[m], atWagon(1, e * .27, .20), 2, PARK[1].yaw - e * PI / 2); D.part("hood", "back", T0 + .1, T0 + 1.9); };
  const shed = ([a, b]) => {
    /* the four poles lie behind the row. Each is dragged to its place by one end, walked up and driven in; the front ones first */
    const post = [[SHED.x0, SHED.y0], [SHED.x1, SHED.y0], [SHED.x0, SHED.y1], [SHED.x1, SHED.y1]];
    for (const j of [1, 0]) for (const [m, e] of [[a, 0], [b, 1]]) { const k = e + j * 2, [X, Y] = post[k], from = [SHED.lay[k][0] + (e ? .18 : -.18), SHED.lay[k][1] - .10], to = [X + (e ? .05 : -.05), Y + (j ? .17 : -.17)]; D.go(m, from); D.act(m, .4, TAKE, { once: 1, face: 0 }); const way = D.way(m, to, { v: .8 }), t0 = t[m]; D.go(m, to, { v: .8, act: CARRY, plan: way }); const t1 = t[m]; D.part("shed", "drag" + k, t0 + (way?.d || 0), t1); (D.trail ||= {})[k] = way; D.act(m, .9, HAND, { rate: 3, face: j ? PI : 0 }); D.act(m, 1.3, STRIKE, { rate: 2 * PI / .5, face: j ? PI : 0, gear: ["hammer"] }); D.part("shed", "post" + k, t1, t[m]); }
    /* the cover lies folded on the wagon's fore end */
    D.go(a, atWagon(1, -.27, .20)); let t0 = t[a]; const c = D.load([a], "roll", 1, t0 + .3, { roll: "hood" }); D.act(a, .9, TAKE, { once: 1, face: PARK[1].yaw + PI / 2 }); D.part("hood", "off", c.t0); D.go(a, [(SHED.x0 + SHED.x1) / 2 - .05, SHED.y0 - .20], { v: LADEN, act: CARRY }); D.part("shed", "roll", D.lands(c, t[a] + .45, [[(SHED.x0 + SHED.x1) / 2, SHED.y0 - .06, .03, PI / 2]])); D.act(a, .8, PUT, { once: 1, face: 0 });
    D.go(b, [SHED.x1 - .12, SHED.y1 + .30]); D.go(a, [SHED.x0 + .12, SHED.y1 + .30]); t0 = D.meet([a, b]); for (const m of [a, b]) D.act(m, 2.5, PULL, { rate: 5.2, face: PI }); D.part("shed", "lines", t0, t0 + 2.5); D.part("shed", "pull", t0 + .3, t0 + 2.4);
    for (const [m, x, n] of [[a, SHED.x0, "tie0"], [b, SHED.x1, "tie1"]]) { D.go(m, [x + (m === a ? .1 : -.1), SHED.y1 + .15]); t0 = t[m]; D.act(m, .9, HAND, { rate: 4, face: PI }); D.part("shed", n, t0, t[m]); }
  };
  /* ---- the fire: eight stones off the stack, two at a time, and dead wood from the edge of the clearing ---- */
  const ring = (m, k) => {
    const A = D.best(m, D.fronts("stone"), { dwell: .6 }); D.go(m, A.q.to, { plan: A.w }); const c = D.take([m], "yard", "stone", 2, "arms", { face: PI }), a = PI + (k * 2 + .5) * PI / 4; fetched("stone", 2); c.drops = []; D.go(m, [Math.sin(a) * .31, Math.cos(a) * .31], { v: LADEN, act: CARRY });
    for (const j of [0, 1]) { const t0 = t[m], at = t0 + .37; D.act(m, .66, PUT, { once: 1, face: a + PI }); D.ev(at, "use", "stone", 1, m, "use"); D.part("fire", "stone" + (k * 2 + j), at); c.drops.push(at); } D.lands(c, c.drops[1], "built");
  };
  const sticks = (m) => {
    let c = null; for (let j = 0; j < 3; j++) { D.go(m, [-2.22 - .06 * j, .30 + .24 * j], { act: j ? CARRY : GO }); D.act(m, .75, TAKE, { once: 1 }); c ||= D.load([m], "sticks", "ground", t[m] - .4, { parts: [] }); c.parts.push(t[m] - .4); }
    D.go(m, [-.31, .02], { v: LADEN, act: CARRY }); c.drops = []; for (let j = 0; j < 3; j++) { const at = t[m] + .38; D.act(m, .7, PUT, { once: 1, face: PI / 2 }); D.part("fire", "wood" + j, at); c.drops.push(at); } D.lands(c, c.drops[2], "built");
  };
  const light = (m) => { D.go(m, [-.28, .10]); const t0 = t[m]; D.act(m, 2.6, KNEEL, { once: 1, face: face([-.28, .10], [0, 0]) }); D.part("fire", "smoke", t0 + .9, t0 + 1.7); D.part("fire", "lit", t0 + 1.7, t0 + 2.6); };
  /* ---- the torches they came with, and their banner ---- */
  const torch = (m, k) => {
    const [x, y] = TORCHES[k], A = D.best(m, D.tails(1).map(([to, f]) => ({ to, f })), { dwell: 1 }); D.go(m, A.q.to, { plan: A.w }); const at = D.turnAt(1, [m], .5), c = D.load([m], "torch", 1, at + .3); D.act(m, .7, TAKE, { once: 1, face: A.q.f }); D.part("torches", "off" + k, at + .3); D.go(m, [x + .02, y + .15], { v: LADEN, act: CARRY });
    const t0 = t[m]; D.act(m, .5, HAND, { rate: 3, face: PI }); D.lands(c, t0 + .3, [[x, y, 0, 0]]); D.act(m, 1.1, STRIKE, { rate: 2 * PI / .55, face: PI, gear: ["hammer"] }); D.part("torches", "in" + k, t0 + .3, t[m]); const t1 = t[m]; D.act(m, .9, HAND, { rate: 4, face: PI }); D.part("torches", "lit" + k, t1 + .6, t[m]);
  };
  /* one digs the hole; he who carried it all the way puts its foot in and walks it up */
  const banner = (m, n) => {
    const [x, y] = BANNER; D.go(n, [x + .16, y + .10], { dwell: 2.6 }); const t0 = t[n]; D.act(n, 2.2, DIG, { rate: 5, face: face([.16, .10], [0, 0]), gear: ["hoe"] }); D.part("banner", "hole", t0 + .3, t[n]);
    D.till(m, t0 + .5, CALL, { rate: 2.1 }); D.go(m, [x - .33, y + .02], { act: CARRY }); D.till(m, t[n], STAND, { face: PI / 2 }); const T0 = D.meet([m, n]); D.part("banner", "set", T0, T0 + .5); D.part("banner", "up", T0 + .5, T0 + 2.3); D.act(m, .5, CARRY, { face: PI / 2, rate: .01 }); D.lean(m, [x - .33, y + .02], [x - .13, y + .02], 1.8, PI / 2);
    D.act(n, 2.3, KNEEL, { once: 1, face: -PI / 2 }); D.part("banner", "fast", T0 + 2.3, T0 + 3.6); D.act(m, 1.3, HAND, { rate: 2, face: PI / 2 }); D.act(n, 1.3, STRIKE, { rate: 2 * PI / .5, face: -PI / 2, gear: ["hammer"] });
  };
  /* ---- the horses are taken out of the shafts and led a few steps aside, to graze. They stay with the camp ---- */
  const horses = (m, w) => {
    const q = PARK[w], e = w ? 1 : 1, v = q.len + HITCH.v, [gu, gv] = q.graze, side = HITCH.u + .17; D.go(m, atWagon(w, e * side, v - .10), { dwell: 2.6 }); let t0 = t[m]; D.act(m, 1.4, HAND, { rate: 3.4, face: q.yaw - e * PI / 2 }); D.part("horses", "off" + w, t0 + 1.1); t0 = t[m]; const L = hyp(gu, gv) || .1; D.lean(m, D.p[m], atWagon(w, e * side + gu, v - .10 + gv), L / .32, q.yaw, CARRY, 1); t0 = t[m] - L / .32; D.part("horses", "led" + w, t0, t[m]);
    D.act(m, .8, HAND, { rate: 3, face: q.yaw - e * PI / 2 });
  };

  /* ---- and when there is nothing left for somebody to do he goes and sits down ---- */
  const sitDown = (i) => { seated.add(i); const [x, y, f, act] = SEATS[i]; let w = null; for (const dwell of [25, 12, 5, 2, 2, 2]) { w = D.way(i, [x, y], { dwell }); if (!w || !w.n) break; D.rest(i, .3); w = null; } D.go(i, [x, y], { plan: w || undefined }); D.act(i, .5, act === CALL ? STAND : act, { face: f, rate: 1 }); D.hold(i, t[i], t[i] + 40, () => [x, y]); };

  /* ---- who does what, in which order. While a job has to wait for something, they unload ---- */
  const landed = (k) => (w, at) => (D.P["tent" + k]?.beams?.[0] ?? 1e9) <= at + .2 && (D.P["tent" + k]?.roll?.[0] ?? 1e9) <= at + .2;
  const job = (fn, when, pre) => ({ fn, when, pre }), many = (who) => who.map((i) => single(i)).some(Boolean);
  const Q = new Map([
    [[...T, ...C], [job(() => { D.pushCart(C, [1.185, 1.375], PI, []); boards(T[2], [7, 6]); yardmen(); tour(); stacks(); })]],
    [E, [job(() => hood(E)), job(() => { roll(E[0], 2); roll(E[1], 1); }), job(() => tent(E, 2), landed(2)), job(() => tent(E, 1), landed(1))]],
    [two, [job(() => { horses(two[0], 2); banner(LONE, two[0]); horses(two[0], 1); roll(LONE, 0); boards(two[0], [0, 1]); }), job(() => { boards(two[0], [2, 3]); boards(LONE, [4, 5]); })]],
  ]), then = new Map([
    [0, [[C, [job(() => tent(C, 0), landed(0))]], [[T[0]], [job(() => torch(T[0], 1), (w, at) => at > 50)]], [[T[1]], []], [[T[2]], [job(() => torch(T[2], 0), (w, at) => at > 50)]]]],
    [2, [[[two[0]], []], [[LONE], [...[0, 1, 2, 3].map((k) => job(() => ring(LONE, k), (w, at) => lies("stone", 2, at), () => keep("stone", 2))), job(() => sticks(LONE))]]]],
    [1, [[E, [job(() => shed(E), (w, at) => !EACH.some(([v, g]) => v === 1 && BAYS[g].deep && left[1]?.[g] > 0) && deep <= at)]]]],
  ]);
  const live = new Set(Q.keys()), names = new Map([...Q.keys()].map((k, i) => [k, i])); let guard = 0;
  while (live.size && guard++ < 6000) {
    let who = null, at = 1e9; for (const w of live) { const q = Math.max(...w.map((i) => t[i])); if (q < at) { at = q; who = w; } }
    const L = Q.get(who); if (L.length && (!L[0].when || L[0].when(who, at))) { const j = L.shift(); j.pre?.(); j.fn(); if (!L.length && names.has(who)) { live.delete(who); for (const [w, q] of then.get(names.get(who)) || []) { Q.set(w, q); live.add(w); } } continue; }
    /* the two of a pair go each on his own while they wait */
    if (many(who)) continue; if (!L.length) { live.delete(who); if (!names.has(who)) for (const i of who) if (i !== LONE) sitDown(i); continue; }
    for (const i of who) D.rest(i, .3);
  }
  /* the fire is lit when everything is in its place, and they sit down to it */
  const done = Math.max(...t.filter((_, i) => i !== LONE)); D.go(LONE, [-.28, .10], { dwell: 6 }); D.till(LONE, done - 2.6); light(LONE); for (const i of [0, 1, 2, 3, 4, 5, 6, 7, LONE]) if (!seated.has(i)) sitDown(i); const end = Math.max(...t); SEATS.forEach(([, , , act], i) => D.till(i, end, act === CALL ? STAND : act, { rate: 1 }));

  /* every event in its order, with what there was before it: so the top piece goes first, and a new one comes to lie on top */
  const Ev = D.E.sort((a, b) => a.t - b.t || a.n - b.n), now = { yard: {} }; loads.forEach((l, w) => { now[w] = { ...l }; });
  for (const e of Ev) { const o = now[e.at]; if (!o) continue; e.was = o[e.g] || 0; o[e.g] = e.was + e.n; }
  for (const c of D.C) { if (!c.g || c.how === "cart") continue; const a = Ev.find((e) => e.t === c.t0 && e.g === c.g && e.by === c.by && e.n < 0), b = c.to === "yard" && Ev.find((e) => e.t === c.t3 && e.g === c.g && e.by === c.by && e.n > 0); c.was = a ? a.was : 0; c.lands = b ? b.was : 0; }
  const unloaded = Math.max(0, ...Ev.filter((e) => e.what === "put").map((e) => e.t)), first = Math.min(end, ...TENTS.map((_, k) => D.P["tent" + k]?.roll?.[0] ?? end));
  return { T: end, unloaded, first, people: D.L, events: Ev, carried: D.C.sort((a, b) => a.t0 - b.t0), parts: D.P, loads, cartAt: (u) => D.cartAt(u), cartSegs: D.cart.segs, trail: D.trail || {} };
}

/* ---------- a moment of it ---------- */
/* what is where, by the plan: on the wagons, in hands, on the stacks, and built in */
export function goodsAt(plan, t) { const o = { wagons: plan.loads.map((l) => ({ ...l })), yard: {}, hands: {}, used: {} }; for (const e of plan.events) { if (e.t > t + 1e-9) break; const at = typeof e.at === "number" ? o.wagons[e.at] : e.at === "yard" ? o.yard : o.used; at[e.g] = (at[e.g] || 0) + e.n; o.hands[e.g] = (o.hands[e.g] || 0) - e.n; } return o; }
/* how far a stage of a part is: 0 not begun, 1 done */
export const stage = (plan, id, k, t) => { const q = plan.parts[id]?.[k]; return !q ? 0 : t >= q[1] ? 1 : t <= q[0] ? 0 : (t - q[0]) / (q[1] - q[0]); };
const mix2 = (a, b, k) => a + (b - a) * k, near = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
export function personAt(plan, i, t) {
  const L = plan.people[i]; let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].t0 <= t) lo = m; else hi = m - 1; }
  const s = L[lo], u = clamp((t - s.t0) / (s.t1 - s.t0)), k = clamp((t - s.t0) / .2);
  /* with the cart: in the shafts or behind it */ if (s.cart) { const q = s.cart(clamp(t, s.t0 + 1e-6, s.t1 - 1e-6)); return { p: turn(q.x, q.y, q.pyaw ?? q.yaw, s.u, s.v), a: near(s.f0, q.pyaw ?? q.yaw, k), act: s.act, walked: q.s, gear: null, go: 1 }; }
  /* what he once did, done backwards: he does not walk backwards for it */ if (s.back) { const q = personAt(s.back.plan, i, mix2(s.back.from, s.back.to, u)); if (q.go && !q.slow) q.a += PI; q.a = near(s.f0, q.a, k); return q; }
  if (s.P) { /* slow: he leans into it, and does not stride */ const e = s.slow ? u * u * (3 - 2 * u) : u, w = e * s.L, p = along(s.P, w), a = along(s.P, Math.max(0, w - .05)), b = along(s.P, Math.min(s.L, w + .05)), f = s.f ?? face(a, b); return { p, a: near(s.f0, f, k), act: s.act, walked: w, gear: s.gear, go: 1, slow: s.slow }; }
  return { p: s.p, a: near(s.f0, s.f, k), act: s.act, ph: s.once ? u * (s.act === KNEEL ? 2 : 1) : (t - s.t0) * (s.rate || 2), gear: s.gear, go: 0 };
}

/* ---------- boards on a shoulder ---------- */
/* They are nearly twice as long as he is tall. He does not swing them round among the others: before he turns with them he stands them on end beside him, and lays them on his shoulder again when he is on his way; and where somebody would be in their
   way he lifts them too. (Joseph, 2 Jan 2027: "No clipping/overlap".) It takes no time of the plan's: it is only how he holds them.
   boardsUp: how far up they stand at a moment, 0 on his shoulder to 1. boardsAt: where the middle of them is then, by a, where he is and looks, and how far they reach from it along his way. All for a person of a grown one's size */
export const TIP = 1.42, BOARD = .44, RISE = .24, SINK = .34; const ups = new WeakMap(), easy = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const boardsAt = (a, e) => { const s = Math.sin(a.a), c = Math.cos(a.a), f = mix2(.01, .02, e); return { x: a.p[0] + c * .045 + s * f, y: a.p[1] - s * .045 + c * f, h: mix2(.775 * PERSON, .030 + BOARD / 2 * Math.sin(TIP), e), reach: BOARD / 2 * Math.cos(e * TIP) }; };
const upAt = (U, t) => { let e = 0; for (const [a, b] of U) e = Math.max(e, t < a ? easy(1 - (a - t) / RISE) : t > b ? easy(1 - (t - b) / SINK) : 1); return e; };
export function boardsUp(plan, c, t) {
  let U = ups.get(c); if (!U) { ups.set(c, U = []); const i = c.a[0], L = plan.people[i] || [], w = L.find((s) => s.P && s.t0 >= c.t0 - 1e-6), end = Math.min(c.t2, c.t0 + 60); if (!L.length) return 0;
    if (w && w.t0 < end) { const a = personAt(plan, i, w.t0 + .001).a, b = personAt(plan, i, Math.min(w.t0 + .22, w.t1)).a; if (Math.abs(near(0, b - a, 1)) > .5) U.push([c.t1, Math.min(end, w.t0 + .22)]); }
    /* and nobody is brushed by them: looked at again with what he does about it, until nobody is */
    for (let n = 0; n < 6; n++) { const more = []; for (let u = c.t1; u < end; u += .05) { const me = personAt(plan, i, u), q = boardsAt(me, upAt(U, u)), s = Math.sin(me.a), k = Math.cos(me.a); for (let o = 0; o < plan.people.length; o++) { if (o === i || !plan.people[o]?.length || c.a.includes(o)) continue; const p = personAt(plan, o, u).p, x = p[0] - q.x, y = p[1] - q.y; if (Math.abs(x) + Math.abs(y) < .5 && hyp(x * k - y * s, Math.max(0, Math.abs(x * s + y * k) - q.reach)) < .062) { more.push([u - .06, u + .06]); break; } } }
      if (!more.length) break; U = [...U, ...more].sort((a, b) => a[0] - b[0]).reduce((R, q) => { const l = R[R.length - 1]; if (l && q[0] - l[1] < .5) l[1] = Math.max(l[1], q[1]); else R.push([...q]); return R; }, []); ups.set(c, U); } }
  return upAt(U, t);
}

/* ---------- the handcart, when nothing is left for it to do ---------- */
/* it stands across behind the long wagon, which stays. And how it gets there: from where it stood all the while, or from the way it came back by with the last of the stockpile (from the east it stands the other way round) */
export const PARKED = [1.92, 2.40, PI / 2], TO_PARKED = [[-2.05, 1.85], [-1.45, 2.0], [-.3, 1.97], [.50, 2.0], [1.0, 2.38], [1.45, 2.42]];
export const parkFrom = (come) => (!come ? TO_PARKED : come[0][0] < -1 ? [...come.slice(0, -2), [-2.08, 1.75], [-1.5, 1.93], ...TO_PARKED.slice(2)] : come[0][0] > 2 ? [[2.5, 2.62]] : [come[0], [1.10, 2.78], [1.42, 2.44]]);

/* ---------- a tent is struck ---------- */
/* When three more of them have a bed at home, a tent comes down, by the two who set it up and in the order they did it, backwards: the door, the pegs, the sheet off the ridge and rolled up, the frame laid down. Then all of it is put
   on the wagons. Returns, like the plan above, where the two are and what they carry, and S(t): the stages of the tent at that moment */
export const DOWN = [2, 0, 1]; /* the founder's is the last */
export const CREW = [PAIRS[2], PAIRS[3], PAIRS[3]];
const HURRY = 1.3, struck = new WeakMap(), HOME = [[1.5, 2.75], [1.05, 2.45], [.62, 1.92], [.2, 1.89], [-1.3, 1.90], [-2.1, 1.86], [-2.5, 1.55], [-2.55, .85], [-2.32, .42], [-2.05, .48]]; /* and back from there to where the handcart stands */
/* the handcart's ways for it: where it stands by each tent, how it gets there, and from there to the tail of the long wagon */
const FETCH = [
  [[-1.64, -.06, PI + .1], [[-2.10, .85], [-1.95, .25]], [[-1.80, -.42], [-2.06, -.50], [-2.16, -.10], [-2.12, 1.2], [-1.90, 1.85], [-1.2, 1.98], [.6, 2.0], [1.05, 2.5], [1.5, 2.85]]],
  [[-.655, -1.30, PI], [[-2.10, .85], [-1.75, .52], [-1.0, .62], [-.58, .45], [-.545, -.30]], [[-.55, -1.90], [.2, -2.14], [1.1, -1.96], [2.0, -1.45], [2.62, -.5], [2.66, 1.6], [2.45, 2.7], [2.05, 2.9]]],
  [[1.70, -.40, PI + .12], [[-2.10, .85], [-1.75, .50], [-1.0, .66], [-.2, .74], [.50, .70], [.80, .46], [1.10, .12], [1.52, -.02]], [[1.90, -.96], [2.42, -.98], [2.66, -.3], [2.66, 1.6], [2.45, 2.7], [2.05, 2.9]]],
];
/* the ground those ways need, tent by tent, and the cart's own way back: nothing may be built on it while it is wanted (camp-life.js) */
export const STRIKEWAYS = FETCH.map(([stop, there, home]) => [[CARTSTOP, ...there, stop, ...home, [1.89, 2.44]], [[1.89, 2.44], ...HOME, CARTSTOP]]);
export function strikePlan(plan, k) {
  let all = struck.get(plan); if (!all) struck.set(plan, all = {}); if (all[k]) return all[k];
  const D = new Day(plan.loads, { x: CARTSTOP[0], y: CARTSTOP[1], yaw: CARTSTOP[2] }), t = D.t, [a, b] = CREW[k], q = TENTS[k], P = plan.parts["tent" + k], l = q.l / 2, s = q.side, at = (u, v) => atTent(k, u, v), T1 = Math.max(P.door0[1], P.door1[1]) - .05, T0 = P.raise[0], turnOf = Math.atan2(s, 0) + q.yaw;
  for (let i = 0; i < 9; i++) if (i !== a && i !== b) { D.p[i] = [99, 99 + i]; t[i] = 1e9; } for (const i of [a, b]) { D.p[i] = SEATS[i].slice(0, 2); D.f[i] = SEATS[i][2]; D.L[i] = []; D.out[i] = round(...D.p[i]) ? toFire(...D.p[i]) : null; D.go(i, personAt(plan, i, T1).p); } const back = D.meet([a, b]), T = (T1 - T0) / HURRY;
  for (const i of [a, b]) { const e = personAt(plan, i, T0 + .01); D.L[i].push({ t0: t[i], t1: t[i] + T, f0: D.f[i], back: { plan, from: T1, to: T0 + .01 } }); D.p[i] = e.p; D.f[i] = e.a; t[i] += T; D.act(i, 1.1, KNEEL, { once: 1, face: turnOf }); } const loose = t[a] - .3;
  /* one takes the sheet to the long wagon, which is kept (the store wagon may have been taken apart by then, and the sheets hung in the air where it had stood); then the two poles of the ridge and the two posts go onto the handcart, and with it to the long wagon */
  const sheet = [...at(s * (q.w / 2 + .27), -l), .03, q.yaw + PI / 2]; D.go(a, at(s * (q.w / 2 + .27), -l - .16)); const c1 = D.load([a], "roll", "ground", t[a] + .2, { roll: k, lay: [sheet] }); D.act(a, .6, TAKE, { once: 1 }); D.go(a, atWagon(0, -.30, SHEETS[k][1]), { v: LADEN, act: CARRY }); D.lands(c1, t[a] + .3, [sheetAt(k)]); D.act(a, .6, PUT, { once: 1, face: PARK[0].yaw + PI / 2 });
  const near = (first) => { const far = (L) => L.reduce((n, i, j) => n + hyp(...turn(D.cart.pos[0], D.cart.pos[1], D.cart.yaw, j ? .09 : -.09, -.36).map((v, e) => v - D.p[i][e])), 0); return first ? (t[a] <= t[b] ? [a, b] : [b, a]) : far([a, b]) <= far([b, a]) ? [a, b] : [b, a]; }; /* each to the handle on his side; the first time, whoever is there first takes the far one */
  const [stop, there, home] = FETCH[k], logs = [-1, 1].map((z) => [...at(-s * (q.h - .006), z * (l - .205)), .022, q.yaw]), beams = [-1, 1].map((z) => [...at(-s * (q.h - .225), z * (l - .02)), .011, q.yaw + PI / 2]);
  const first = near(1); D.neat = .7; first.forEach((i, j) => D.go(i, turn(D.cart.pos[0], D.cart.pos[1], D.cart.yaw, j ? .09 : -.09, -.36))); D.neat = 0; D.pushCart(first, stop.slice(0, 2), stop[2], there); const c2 = D.heave([a, b], "logs", logs, [0, 1].map((j) => onBarrow("logs", j))), c3 = D.heave([a, b], "beams", beams, [0, 1].map((j) => onBarrow("beams", j)));
  D.pushCart(near(), [1.89, 2.44], PI, home); D.tip([a, b], "logs", [0, 1].map((j) => bundle(k, j)), c2.rel, c2.t3); D.tip([a, b], "beams", [2, 3].map((j) => bundle(k, j)), c3.rel, c3.t3); D.pushCart(near(), CARTSTOP.slice(0, 2), CARTSTOP[2], HOME);
  for (const i of [a, b]) { const [x, y, f, act] = SEATS[i]; D.go(i, [x, y]); D.act(i, .4, act === CALL ? STAND : act, { face: f, rate: 1 }); }
  const S = (time) => { const at2 = T1 - (clamp(time - back, 0, T)) * HURRY; return (n) => (n === "roll" ? (time < c1.t0 ? 1 : 0) : n === "logs" ? (time < c2.t0 ? 1 : 0) : n === "beams" ? (time < c3.t0 ? 1 : 0) : n === "lash" && time > loose ? 0 : stage(plan, "tent" + k, n, at2)); };
  return (all[k] = { T: Math.max(t[a], t[b]), crew: [a, b], people: D.L, carried: D.C.sort((x, y) => x.t0 - y.t0), loads: plan.loads, S, cartAt: (u) => D.cartAt(u), cartSegs: D.cart.segs });
}
/* where the sheet of a tent that is down lies on it: across its front, one behind the other. Filled from the side on which nothing stands */
const SHEETS = [0, 1, 2].map((k) => { const v = .405 + .118 * DOWN.indexOf(k); return [atWagon(0, 0, v), v]; });
export const sheetAt = (k) => [...SHEETS[k][0], .190, PARK[0].yaw + PI / 2];
/* where the timber of a tent that is down lies on the first wagon: two poles and two posts of each, side by side */
export const bundle = (k, j) => { const n = DOWN.indexOf(k) * 4 + j; return [...atWagon(0, (n - 5.5) * .0225, -.02), .137, PARK[0].yaw]; };

/* ---------- and the stockpile itself is taken away ---------- */
/* Two untie the sheet, let it slide to the back and roll it up, pull the poles and drag them to the handcart; the third knocks out the boards that stood between the stacks, two places at a time. cart: where it stands. Returns what is seen of
   it at a moment: the stages of the sheet and of the boards, what lies on the handcart, and how all of it is carried in */
const POLE = .45;
function* clearing(D, who, cart) {
  const t = D.t, { x0, x1, y0, y1 } = SHED, [a, c, b] = who.slice().sort((i, j) => D.p[i][0] - D.p[j][0]), off = { shed: {}, kerbs: {} }, drags = [], rig = [], T0 = Math.min(...who.map((i) => t[i])), on = (u, v) => turn(...cart, u, v), ya = cart[2], go = (i, to, o = {}) => { D.skirt(i, to, o); D.go(i, to, o); };
  const beside = (i, o = {}) => { const L = [[-.19, .02], [-.19, -.14], [-.19, .17], [.19, .02], [.19, -.14], [.19, .17]].map(([u, v]) => ({ to: on(u, v), f: ya - Math.sign(u) * PI / 2 })); D.skirt(i, L[D.p[i][1] > cart[1] ? 0 : 3].to, o); return D.reach(i, L, { v: LADEN, act: CARRY, dwell: .9, ...o }); };
  /* the sheet */
  for (const [m, x, n, e] of [[a, x0, "tie0", 1], [b, x1, "tie1", -1]]) { go(m, [x + e * .1, y1 + .15]); const s = t[m]; D.act(m, .9, HAND, { rate: 4, face: PI }); off.shed[n] = [s, t[m]]; D.go(m, [x + e * .12, y1 + .25], { dwell: 2 }); }
  /* meanwhile the boards: of the two places that are nearest to each other. Two of them belong to the timber */
  const load = []; const boards = (m, two) => { two.forEach((k, j) => { const [x, v, X, Y, f] = KERBING[k]; go(m, [X, Y], j ? { v: LADEN, act: CARRY } : {}); const s = t[m]; D.act(m, .9, HAND, { rate: 5, face: f }); const q = D.load([m], "shoulder", "ground", t[m], { g: "planks", n: 2, over: j * 2, lay: [[x, v, .012, 0], [x, v, .034, 0]] }); off.kerbs["s" + k] = [s, t[m] - .05]; off.kerbs[k] = [t[m], t[m]]; D.act(m, .4, TAKE, { once: 1, face: f }); load.push(q); });
    const P = beside(m), at = t[m] + .28; load.slice(-2).forEach((q, j) => { const r = [0, 1].map((i) => { const n = load.indexOf(q) * 2 + i; return [-.060 + (n % 2) * .034, 0, .156 + (n >> 1) * .0148]; }); D.lands(q, at, r.map(([u, v, h]) => [...on(u, v), h, ya])); rig.push(...r.map((at2) => ({ kit: "ys_plank", at: at2, t0: at, t1: 1e9, n: load.indexOf(q) }))); void j; }); D.act(m, .5, PUT, { once: 1, face: P.f }); };
  yield; boards(c, [0, 1]); yield;
  { const s = D.meet([a, b]); for (const m of [a, b]) D.act(m, 2.5, PULL, { rate: 5.2, face: PI }); off.shed.lines = [s, s + 2.5]; off.shed.pull = [s + .1, s + 2.3]; }
  yield; boards(c, [2, 3]); yield;
  /* a pole: loosened, pulled and laid down inwards, then dragged by its end to the handcart and laid on it */
  const pole = (m, k) => { const e = k % 2, j = k >> 1, X = e ? x1 : x0, Y = j ? y1 : y0, f = j ? PI : 0; go(m, [X + (e ? .05 : -.05), Y + (j ? .17 : -.17)]); let s = t[m]; D.act(m, .5, HAND, { rate: 5, face: f }); D.act(m, 1.3, HAND, { rate: 3, face: f }); off.shed["post" + k] = [s + .4, t[m]]; s = t[m]; off.shed["drag" + k] = [s - .01, s]; beside(m, { v: .8 }); drags.push({ k, m, s, e: t[m] }); const q = D.load([], "skid", "ground", t[m] + .1, { by: m, g: "logs", n: 1, was: 1, each: .24, roll: .7, pole: k, rel: [[.030 + (drags.length % 2) * .0215, 0, .156 + ((drags.length - 1) >> 1) * .0205]] }); q.t2 = t[m] + .85; q.t3 = t[m] + .9; q.to = "cart"; drags[drags.length - 1].q = q; D.act(m, .95, HAND, { rate: 3, face: face(D.p[m], cart) }); rig.push({ kit: "ys_log", at: [...q.rel[0]], t0: q.t3, t1: 1e9, pole: 1 }); };
  pole(b, 3); yield; pole(a, 2); yield; boards(c, [4, 5]); yield; pole(b, 1); yield; pole(a, 0); yield; boards(c, [6, 7]); yield;
  /* the sheet last, on top of the rest */
  { const m = t[a] <= t[b] ? a : b; D.till(m, Math.max(...load.map((v) => v.t3)) - 3.2); go(m, [(x0 + x1) / 2 - .05, y0 - .20]); const q = D.load([m], "roll", "ground", t[m] + .5, { roll: "hood", lay: [[(x0 + x1) / 2, y0 - .06, .034, PI / 2]] }); off.shed.roll = [q.t0, q.t0]; D.act(m, .9, TAKE, { once: 1, face: 0 }); const P = beside(m), h = .156 + 8 * .0148 + .032; D.lands(q, t[m] + .3, [[...on(-.02, 0), h, ya]]); rig.push({ kit: "camp_rollhood", at: [-.02, 0, h], t0: q.t3, t1: 1e9, roll: 1 }); D.act(m, .5, PUT, { once: 1, face: P.f }); }
  /* how each pole lies at every moment while it is dragged: its far end comes after him who has it */
  const at = new Map(); for (const d of drags) { const L = D.L[d.m], who1 = (u) => personAt({ people: { [d.m]: L } }, d.m, u).p, e = d.k % 2, X = e ? x1 : x0, Y = d.k >> 1 ? y1 : y0; let tail = [X + (e ? -POLE : POLE), Y]; const P = []; for (let u = d.s; ; u += .05) { const w = Math.min(u, d.e), k = Math.min(1, (w - d.s) / .5), p = who1(w), h = [X + (p[0] - X) * k, Y + (p[1] - Y) * k], dx = tail[0] - h[0], dy = tail[1] - h[1], l = hyp(dx, dy) || 1; tail = [h[0] + dx / l * POLE, h[1] + dy / l * POLE]; P.push([...h, dx / l, dy / l]); if (u >= d.e) break; } at.set(d.k, { ...d, P }); const [hx, hy, dx, dy] = P[P.length - 1]; d.q.lay = [[hx + dx * POLE / 2, hy + dy * POLE / 2, .05, Math.atan2(dx, dy)]]; }
  const stageOf = (id) => (u) => { const f = (n) => { const q = off[id][n]; return !q ? (String(n).startsWith("drag") ? 0 : 1) : 1 - clamp((u - q[0]) / Math.max(1e-6, q[1] - q[0])); }; if (id === "shed") { f.trail = (i) => { const d = at.get(i); if (!d || u < d.s) return null; const q = d.P[Math.min(d.P.length - 1, Math.floor((u - d.s) / .05))]; return q; }; f.away = (i) => { const d = at.get(i); return !!d && u >= d.q.t0; }; f.sig = () => [0, 1, 2, 3].map((i) => (f.away(i) ? "-" : (f.trail(i) || [0]).map((v) => Math.round(v * 100)).join("/"))).join(); } return f; };
  const ready = D.meet(who);
  return { t0: T0, t1: ready, shed: stageOf("shed"), kerbs: stageOf("kerbs"), rig,
    /* and into the store with it: the poles slide off, the rest they carry */
    *home(end, door, yaw) {
      const into = (i) => { const to = [door[0] + (who.indexOf(i) - 1) * .12 * Math.cos(yaw), door[1] - (who.indexOf(i) - 1) * .12 * Math.sin(yaw)]; D.skirt(i, to, { v: LADEN, act: CARRY }); D.go(i, to, { v: LADEN, act: CARRY }); }, back = (i) => { const to = turn(...end, yaw, ...[[-.32, -.28], [.32, -.28], [.32, .24]][who.indexOf(i)]); D.skirt(i, to); D.go(i, to, { dwell: 1 }); };
      const fetch = (items, how, more) => { const i = who.reduce((p, q) => (t[q] < t[p] ? q : p)), L = [[.19, .04], [.19, -.14], [-.19, .04], [-.19, -.14]].map(([u, v]) => ({ to: turn(...end, yaw, u, v) })); D.skirt(i, L[0].to); D.reach(i, L, { dwell: .6 }); const s = t[i] + .16, q = D.load([i], how, "cart", s, { ...more, lay: items.map((r) => [...turn(...end, yaw, r.at[0], r.at[1]), r.at[2], yaw]) }); for (const r of items) r.t1 = s; D.act(i, .5, TAKE, { once: 1, face: face(D.p[i], end) }); into(i); D.lands(q, t[i] + .25, items.map(() => [...door, .02, yaw])); D.act(i, .46, PUT, { once: 1 }); back(i); };
      fetch(rig.filter((r) => r.roll), "roll", { roll: "hood" }); const P = rig.filter((r) => r.kit === "ys_plank").sort((p, q) => q.at[2] - p.at[2]); for (let k = 0; k < P.length; k += 4) yield fetch(P.slice(k, k + 4), "shoulder", { g: "planks", n: 4 });
      const s = D.meet(who), logs = rig.filter((r) => r.pole), q = D.load([], "cart", "cart", s + .1, { by: who[0], g: "logs", n: logs.length, each: .24, roll: .7, rel: logs.map((r) => r.at) }); q.t2 = s + .1; q.t3 = s + .1 + (logs.length - 1) * .24 + .75; q.to = logs.map(() => [...door, .02, yaw]); for (const r of logs) r.t1 = q.t0; for (const i of who) D.act(i, q.t3 - s, HAND, { rate: 3, face: yaw });
    } };
}

/* ---------- the stockpile is emptied into a store ---------- */
/* Three people and a handcart. goods: what is to go; way: from the camp to the store, as corners in the camp's measure; door: where it is set down there. They carry to the cart as much as hands hold, take it over, carry it in, and come
   back for more, as often as it takes. Returns what the plans above do, and where the cart is and what lies on it */
export const CARTFUL = CART.capacity;
/* where the cart is loaded: in the lane before the row, and beside the timber; and by which ways it leaves the camp, the last corner outside of it */
/* and how the cart comes from that lane alongside the timber: in a bend wide enough that none of its corners touches a stack */
export const LOADED = [.10, 2.03], TOWARD = [[.25, 2.2], [.70, 2.35], [.80, 2.15], [.80, 1.95], [.80, 1.70], [.80, 1.45]], BESIDE = { logs: [.80, .835], beams: [.80, 1.375] }, OUT = { west: [...TOWARD, [.80, .72], [.60, .76], [-.2, .76], [-1.0, .68], [-1.75, .55], [-2.3, .45]], east: [[.55, 2.1], [1.02, 2.55], [1.6, 2.85], [2.3, 2.9], [3.0, 2.9]], south: [[.55, 2.1], [1.04, 2.6], [1.24, 3.3], [1.28, 4.2]] }, IN = { west: [[-2.3, 1.3], [-2.05, 1.85], [-1.3, 2.03]], east: [[2.3, 2.9], [1.6, 2.85], [1.02, 2.55], [.55, 2.1]], south: [[1.24, 3.3], [1.04, 2.6], [.55, 2.1]] };
/* way: the corners from the camp to the store; or, given where it leaves the camp, such corners */
export function movingPlan(...a) { const G = movingSteps(...a); let q = G.next(); while (!q.done) q = G.next(); return q.value; }
/* the same, a little at a time: it is long, and a game that is being played must not stand still for it (camp-moving.js) */
export function* movingSteps(goods, way, door, { crew = [0, 1, 2], homes = null, park = 0, clear: all = 0 } = {}) {
  let who = crew;
  const D = new Day([]), t = D.t, left = { ...goods }, rolls = []; Object.assign(D.cart, { pos: CARTSTOP.slice(0, 2), yaw: CARTSTOP[2], free: 0 }); for (let i = 0; i < 9; i++) if (!who.includes(i)) { D.p[i] = [99, 99 + i]; t[i] = 1e9; } D.patient = 1; D.muster(who, homes); D.neat = 12; /* who has nothing to do just now stands there for a good while */
  const thing = (g) => BAYS[g]?.one || 1, kinds = Object.keys(goods).filter((g) => BAYS[g] && goods[g] > 0), rear = (x, y, a, u, v) => turn(x, y, a, u, v), from = (e) => (typeof way === "function" ? way(e) : [e, ...way.slice(1)]);
  /* the side on which the store lies; with timber on it the cart goes round by the west, where it comes out from beside the stacks */
  const aim = Math.abs(door[0]) > Math.abs(door[1]) ? (door[0] < 0 ? "west" : "east") : door[1] > 0 ? "south" : "west", road = {}; const roadOf = (side) => (road[side] ||= (() => { const e = OUT[side][OUT[side].length - 1], R = from(e); return { R: [e, ...R.slice(1)], end: R[R.length - 1] }; })());
  let cartPos = CARTSTOP.slice(0, 2), cartYaw = CARTSTOP[2];
  const cartAt = (u) => { let q = null; for (const r of rolls) if (r.t0 <= u) q = r; if (!q) return { x: CARTSTOP[0], y: CARTSTOP[1], yaw: CARTSTOP[2], s: 0 }; if (u >= q.t1) return { x: q.to[0], y: q.to[1], yaw: q.yaw1, s: q.s0 + q.L }; const w = q.far((u - q.t0) / (q.t1 - q.t0)) * q.L, p = along(q.W, w); const [yaw, pyaw] = cartHeading(q, w); return { x: p[0], y: p[1], yaw, pyaw, s: q.s0 + w }; };
  const roll = (to, yaw, via) => {
    const at = [[0, .47], [-.09, -.36], [.09, -.36]], grip = at.map((q) => rear(cartPos[0], cartPos[1], cartYaw, ...q)), far = (L) => L.reduce((n, i, j) => n + hyp(D.p[i][0] - grip[j][0], D.p[i][1] - grip[j][1]), 0); /* each to the handle that is nearest, so that nobody has to get past another */ who = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => o.map((k) => crew[k])).sort((a, b) => far(a) - far(b))[0]; /* and round its corners, not across it */ 
    const last1 = Math.max(...who.map((i) => t[i])); for (const i of who) D.till(i, last1 - 3); /* not to the handles while one of them still goes to and fro there */
    D.inTurn(who, (i, j) => { D.skirt(i, grip[j]); /* to the handle on the other side: behind him who has the near one */ const u = Math.cos(cartYaw) * (D.p[i][0] - cartPos[0]) - Math.sin(cartYaw) * (D.p[i][1] - cartPos[1]), e = Math.sign(u); if (j && e * at[j][0] < 0 && Math.abs(u) > .1) for (const q of [[e * .24, -.36], [e * .18, -.53], [at[j][0], -.53]]) D.go(i, rear(...cartPos, cartYaw, ...q), { dwell: .1 }); D.go(i, grip[j], { dwell: 3 }); });
    const routeW = smoothWay([cartPos, ...via, to]), len = long(routeW), t0 = D.meet(who), goal = yaw ?? face(along(routeW, len - .2), to), yaw1 = nearA(cartYaw, goal, 1), last = rolls[rolls.length - 1], q = { t0, W: routeW, L: len, to, yaw0: cartYaw, yaw1, s0: last ? last.s0 + last.L : 0, near: .3 }, T = Math.max(.35, pace(q, CART.pushSpeed));
    q.t1 = t0 + T; rolls.push(q);
    who.forEach((i, j) => { D.L[i].push({ t0, t1: t0 + T, cart: cartAt, u: at[j][0], v: at[j][1], L: len, f0: D.f[i], act: j ? PUSH : GO }); D.p[i] = rear(to[0], to[1], yaw1, ...at[j]); D.f[i] = yaw1; t[i] = t0 + T; D.out[i] = null; });
    cartPos = to; cartYaw = yaw1; Object.assign(D.cart, { pos: to, yaw: yaw1, free: t0 + T });
  };
  /* it came from the east and stands the other way round: it turns a little further from the wagon that is behind it */ const leave = (W) => (Math.sin(cartYaw) < 0 ? [[.42, 2.06], ...W.slice(1)] : W);
  const total = { ...goods }; let guard = 0, come = null;
  while (kinds.some((g) => left[g] > 0) && guard++ < 60) {
    let room = CARTFUL; const on = {}, own = {}; let bed = 0; /* own: what lies outside the shed one man sees to, for there is no room for two */
    roll(LOADED, null, come || [[-2.02, 1.72], [-1.7, 2.0], [-.9, 2.03]]);
    /* hand goods carried to the cart where it stands */
    while (room > 0) {
      yield; const g = kinds.find((k) => left[k] > 0 && handCap(k) > 0); if (!g) break;
      const n = Math.min(left[g], LOTS[g] * thing(g)), i = (BAYS[g].at && own[g]) ?? who.reduce((a, b) => (t[b] < t[a] ? b : a)); own[g] = i; left[g] -= n; on[g] = (on[g] || 0) + n; room -= thing(g) > 1 ? 4 : n;
      D.skirt(i, [BAYS[g].x, BAYS[g].at ?? 1.69]); D.reach(i, D.fronts(g), { dwell: BAYS[g].deep ? 1.9 : .7 }); D.take([i], "yard", g, n, HOW[g], { face: BAYS[g].look ?? PI }); const c = D.C[D.C.length - 1]; c.was = total[g]; total[g] -= n;
      const B = D.reach(i, [[.19, .02], [.19, -.14], [.19, .17], [-.19, .02], [-.19, -.14], [-.19, .17]].map(([u, v]) => ({ to: rear(cartPos[0], cartPos[1], cartYaw, u, v), f: cartYaw - Math.sign(u) * PI / 2 })), { v: LADEN, act: CARRY, dwell: .7 });
      const at = t[i] + .28, k0 = bed; bed += Math.ceil(n / thing(g)); D.lands(c, at, Array.from({ length: Math.ceil(n / thing(g)) }, (_, j) => [...rear(cartPos[0], cartPos[1], cartYaw, ((k0 + j) % 2 - .5) * .07, ((k0 + j >> 1) % 3 - 1) * .11), .16, cartYaw])); D.act(i, .5, PUT, { once: 1, face: B.f }); D.ev(at, "cart", g, n, i, "load");
    }
    /* logs and beams: the cart itself goes to them and they slide on, never by hand */
    let side = aim, timber = false;
    for (const g of ["beams", "logs"]) while (left[g] > 0 && room > 0 && kinds.includes(g)) {
      const n = Math.min(left[g], LOTS[g], room); left[g] -= n; on[g] = (on[g] || 0) + n; room -= n;
      if (!timber || hyp(cartPos[0] - BESIDE[g][0], cartPos[1] - BESIDE[g][1]) > .01) roll(BESIDE[g], PI, timber ? [] : leave(TOWARD.slice(0, g === "beams" ? 5 : 6))); timber = true; side = "west";
      const slide = .35 + CART.slideSecPerPiece * n, t0 = D.meet(who);
      D.ev(t0 + .1, "yard", g, -n, 0, "draw");
      const c = D.load([], "cart", "yard", t0 + .1, { by: 0, g, n }); c.was = total[g]; total[g] -= n; c.t1 = t0 + slide;
      c.to = Array.from({ length: n }, (_, j) => [...rear(cartPos[0], cartPos[1], cartYaw, (j % 8 - 3.5) * .0215, 0), .16 + (j >> 3) * .0205, cartYaw]); c.t2 = c.t3 = t0 + slide;
      for (const i of who) D.act(i, slide, HAND, { rate: 3, face: PI });
      D.ev(t0 + slide, "cart", g, n, 0, "load");
    }
    /* over to the store */
    const { R, end } = roadOf(side), ea = face(along(R, Math.max(0, long(R) - .3)), end), west = OUT.west; roll(end, ea, [...(timber ? west.slice(TOWARD.length + (cartPos[1] > 1 ? 0 : 1)) : leave(OUT[side])), ...R.slice(1, -1)]);
    /* and in: hand goods carried, logs and beams slid off the cart at the door */
    for (const g of kinds) while (on[g] > 0) {
      yield; const n = Math.min(on[g], LOTS[g] * thing(g)); on[g] -= n;
      if (HAND_CAP[g] === 0) {
        const slide = .35 + CART.slideSecPerPiece * n, s0 = D.meet(who);
        const c = D.load([], "cart", "cart", s0 + .1, { by: 0, g, n, lay: Array.from({ length: n }, () => [...end, .16, ea]) }); c.t1 = s0 + slide;
        D.ev(s0 + .1, "cart", g, -n, 0, "unload");
        const a2 = s0 + slide; c.to = Array.from({ length: n }, () => [...door, .02, ea]); c.t2 = s0 + .1; c.t3 = a2;
        for (const i of who) D.act(i, slide, HAND, { rate: 3, face: ea });
        D.ev(a2, "store", g, n, 0, "store"); continue;
      }
      const i = who.reduce((a, b) => (t[b] < t[a] ? b : a)); D.reach(i, [[.19, .04], [.19, -.14], [-.19, .04], [-.19, -.14]].map(([u, v]) => ({ to: rear(end[0], end[1], ea, u, v) })), { dwell: .6 });
      const s0 = t[i], c = D.load([i], HOW[g], "cart", s0 + .16, { g, n, lay: Array.from({ length: Math.ceil(n / thing(g)) }, () => [...end, .16, ea]) }); D.ev(s0 + .16, "cart", g, -n, i, "unload"); D.act(i, .5, TAKE, { once: 1, face: face(D.p[i], end) });
      const into = [door[0] + (who.indexOf(i) - 1) * .12 * Math.cos(ea), door[1] - (who.indexOf(i) - 1) * .12 * Math.sin(ea)]; D.skirt(i, into, { v: LADEN, act: CARRY }); D.go(i, into, { v: LADEN, act: CARRY });
      const a2 = t[i] + .25; D.lands(c, a2, Array.from({ length: Math.ceil(n / thing(g)) }, () => [...door, .02, ea])); D.act(i, .46, PUT, { once: 1 }); D.ev(a2, "store", g, n, i, "store"); /* and out of the door again, back beside the cart */ const beside = rear(end[0], end[1], ea, ...[[-.32, -.28], [.32, -.28], [.32, .24]][who.indexOf(i)]); D.skirt(i, beside); D.go(i, beside, { dwell: 1 });
    }
    come = [...R.slice(1, -1).reverse(), R[0], ...IN[side]];
    if (!kinds.some((g) => left[g] > 0)) break;
  }
  /* and when nothing lies there any more: the sheet, its four poles and the boards between the stacks come down by hand and go into the store as the last load */
  let bare = null; if (come && all) { yield; roll(LOADED, null, come); yield; bare = yield* clearing(D, who, [...cartPos, cartYaw]); yield; const { R, end } = roadOf(aim), ea = face(along(R, Math.max(0, long(R) - .3)), end); roll(end, ea, [...leave(OUT[aim]), ...R.slice(1, -1)]); yield; yield* bare.home(end, door, ea); come = [...R.slice(1, -1).reverse(), R[0], ...IN[aim]]; yield; }
  /* the handcart goes back to where it belongs, and they to the fire */
  if (park) roll(PARKED.slice(0, 2), come && come[0][0] > 2 ? -PI / 2 : PARKED[2], parkFrom(come)); else { roll(CARTSTOP.slice(0, 2), CARTSTOP[2], [...(come[come.length - 1][0] < -1 ? come.slice(0, -1) : [...come.slice(0, -1), [.55, 2.0], [.25, 1.90], [-.5, 1.88], [-1.3, 1.90]]), /* where the sheet was there is room now */ [-2.0, 1.95], [-2.5, 1.55], [-2.55, .85], [-2.32, .42], [-2.05, .48]]); /* he who was between its shafts steps round it, on the side away from the stones */ D.stroll(who[0], [D.p[who[0]], rear(...cartPos, cartYaw, -.24, .40), rear(...cartPos, cartYaw, -.27, -.25)]); } yield; yield* D.leaving(crew, homes); yield;
  const sumAt = (u, at) => { const o = {}; for (const e of Ev) { if (e.t > u) break; if (e.at === at) o[e.g] = (o[e.g] || 0) + e.n; } return o; }, Ev = D.E.sort((a, b) => a.t - b.t);
  return { T: Math.max(...who.map((i) => t[i])), crew: who, people: D.L, carried: D.C.sort((a, b) => a.t0 - b.t0), loads: [], bare, events: Ev, cartAt, onCart: (u) => sumAt(u, "cart"), gone: (u) => sumAt(u, "yard"), home: (u) => sumAt(u, "store") };
}

/* A wonder going up (homework FD-35). Every other building is broken into its stones and boards by crafted.js, and that is right for a house that is done in five minutes. The Beacon stands under the masons' hands for weeks and
   is larger than twenty houses, so it would be drawn as two hundred thousand triangles all that time. Here nothing is broken up: the model is taken as it is and sorted into courses, a hand high and a sixteenth of the way round, and
   they are laid one after the other from the ground up. What stands in the stage before and in the next one alike stays where it is; only a scaffold or a heap that has moved on is taken away.
   No more triangles than the finished stage has. site.js does the rest: when each is laid, and by whom. */
import { Mesh } from "./build.js"; import { model } from "./draw.js";
const BAND = .20, WAYS = 16, TAU = Math.PI * 2;
const drawn = (q) => { const B = new Mesh(0); B.at(0, 0, 0, q.plain.yaw, () => model(B, q.plain.key), q.plain.k); return B; };
/* a triangle, known by where it is and what color it has */
const marks = (B) => { const n = B.idx.length / 3, L = new Array(n), P = B.p, r = (v) => Math.round(v * 200 + .137); for (let t = 0; t < n; t++) { const a = B.idx[t * 3], b = B.idx[t * 3 + 1], c = B.idx[t * 3 + 2]; L[t] = `${r(P[a * 3] + P[b * 3] + P[c * 3])},${r(P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1])},${r(P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2])},${B.c[a * 4] + B.c[a * 4 + 1] * 3 + B.m[a * 4] * 7}`; } return L; };
/* q: the stage; other: the one before it, or after it. Gives what Crafted.finish() gives */
export function rising(q, other) {
  const B = drawn(q), mine = marks(B), there = new Map(); if (other) for (const k of marks(drawn(other))) there.set(k, (there.get(k) || 0) + 1);
  const cells = new Map(), P = B.p; for (let t = 0; t < mine.length; t++) { const k = mine[t], left = there.get(k) || 0; if (left) there.set(k, left - 1); let x = 0, y = 0, z = 0; for (let i = 0; i < 3; i++) { const v = B.idx[t * 3 + i] * 3; x += P[v] / 3; y += P[v + 1] / 3; z += P[v + 2] / 3; } const r = Math.hypot(x, z), band = Math.max(0, Math.floor(y / BAND)), way = r < .35 ? 0 : Math.floor((Math.atan2(x, z) / TAU + 1) % 1 * WAYS), ring = Math.min(5, Math.floor(r / 1.3)), key = `${left ? "k" : "n"}|${band}|${way}|${ring}`; let c = cells.get(key); if (!c) cells.set(key, c = { band, way, ring, T: [] }); c.T.push(t); }
  const O = { p: [], n: [], c: [], m: [], u: [], idx: [], parts: [], feet: [], straw: false };
  for (const c of [...cells.values()].sort((a, b) => a.band - b.band || a.way - b.way || a.ring - b.ring)) { const v0 = O.p.length / 3, i0 = O.idx.length, had = new Map(); for (const t of c.T) for (let i = 0; i < 3; i++) { const v = B.idx[t * 3 + i]; let w = had.get(v); if (w === undefined) { had.set(v, w = O.p.length / 3); O.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); for (let j = 0; j < 4; j++) { O.n.push(B.n[v * 4 + j]); O.c.push(B.c[v * 4 + j]); O.m.push(B.m[v * 4 + j]); } O.u.push(B.u[v * 2], B.u[v * 2 + 1]); } O.idx.push(w); } O.parts.push({ stage: "footing", key: 0, how: "set", w: Math.sqrt(c.T.length), lift: c.band, row: c.ring, run: c.way, v0, v1: O.p.length / 3, i0, i1: O.idx.length }); }
  /* where the people stand who hand it up: all round, on the walk below the terrace */
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, s = Math.sin(a), c = Math.cos(a); O.feet.push({ x: s * 4.45, z: c * 4.45, a: s, b: c, tx: c, tz: -s, len: 1.5 }); } return O;
}

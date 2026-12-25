/* The Beacon's light (Joseph's homework FD-35, 25 Dec 2026: "The beam must be real light in the game that turns slowly, not painted over the picture. Keep FD-15's speed").
   High on the Beacon burns a fire between turning mirrors. They throw two arms of light, one opposite the other, and it all goes round once in 40 seconds. This file knows where the fire stands, which way the arms point, and what
   stands in their way. The shaders (glsl.js, armAt) ask it for every point they paint: a wall that faces the fire grows bright as the arm comes by, one that turns its back on it stays dark, and so does whatever stands behind it.
   What stands in the way is one small table: for each of 1024 directions and 256 distances the steepest line from the fire to the top of anything nearer than that. A point is in the light when the line from the fire down to it is
   steeper still. The table is reckoned once from the land, the houses, the walls and the trees as they are drawn (their own roofs, not boxes), a little in every frame, and only the directions in which something has changed are
   reckoned again. So nothing more is drawn for the shadows, and a point pays for one look into the table, only where an arm lies, only at night, and only when there is a Beacon.
   Over the picture that is slid (still.js) the light is worked out afresh for every point the arm touches, from how far away it is, which way it faces and what color it has. Nothing of it is ever painted into that picture.
   hits(x, y) says whether a spot is in the light at this moment: the raiders are seen by it (wonder.js). */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; import { IDX, PLOT } from "./land.js"; import { D8 } from "./walls.js";
/* seconds for one turn; how far the light goes and from where on it grows weaker, in tiles; */ export const TURN = 40, REACH = 90, WANE = 60;
/* half an arm, as the sine of its angle: nothing beyond the first, all of it within the second (it is half as bright 4.5 degrees from its middle). And the fire itself is no point: so many tiles more on each side */ export const EDGE = .135, CORE = .02, BROAD = .35;
/* directions, distances, and how long one distance is */ export const WAYS = 1024, STEPS = 256, STEP = (REACH + 2) / STEPS;
/* how much light there is before the sky is dark: 0 by day, 1 at night. glow: how the windows shine at this hour (sky.js) */ export const darkness = (glow) => { const t = Math.min(1, Math.max(0, (glow - .55) / .43)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, CHUNK = 15, WILD = 40, CELL = .25, HALF = Math.ceil((REACH + 3) / CELL), SIDE = HALF * 2, GRID = 2, GN = Math.ceil((REACH + 4) / GRID) * 2 + 1, NONE = -1e6;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* which way one arm points at a moment, in radians from south (+y) toward east (+x); the other points the opposite way. t: seconds */ export const angleAt = (t) => ((t % TURN + TURN) % TURN) / TURN * TAU;
/* how much of an arm falls on a spot dx, dy from the fire, with nothing in the way: 0 to 1 */
export function armOn(dx, dy, a) { const r = Math.hypot(dx, dy); if (r >= REACH) return 0; const w = Math.max(0, Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) - BROAD) / Math.max(r, .01); return w >= EDGE ? 0 : (1 - smooth(CORE, EDGE, w)) * (1 - smooth(WANE, REACH, r)) * smooth(2, 15, r); }
/* what a model looks like from above: how high it is over each fifth of a tile. From the model as it is drawn from afar */
export function relief(g) {
  if (g.userData.relief !== undefined) return g.userData.relief; const P = g.attributes.position.array, I = g.index.array, s = .2; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); top = Math.max(top, P[i + 1]); }
  if (!(top > .3) || x1 - x0 < .2 || z1 - z0 < .2) return (g.userData.relief = null); const w = Math.ceil((x1 - x0) / s) + 1, d = Math.ceil((z1 - z0) / s) + 1, H = new Float32Array(w * d).fill(NONE);
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = (P[a] - x0) / s, az = (P[a + 2] - z0) / s, bx = (P[b] - x0) / s, bz = (P[b + 2] - z0) / s, cx = (P[c] - x0) / s, cz = (P[c + 2] - z0) / s, D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-4) continue; const lx = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)), hx = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - .5)), lz = Math.max(0, Math.ceil(Math.min(az, bz, cz) - .5)), hz = Math.min(d - 1, Math.floor(Math.max(az, bz, cz) - .5));
    for (let z = lz; z <= hz; z++) for (let x = lx; x <= hx; x++) { const u = x + .5, v = z + .5, k = ((bz - cz) * (u - cx) + (cx - bx) * (v - cz)) / D, l = ((cz - az) * (u - cx) + (ax - cx) * (v - cz)) / D, m = 1 - k - l; if (k < -.001 || l < -.001 || m < -.001) continue; const y = k * P[a + 1] + l * P[b + 1] + m * P[c + 1], q = z * w + x; if (y > H[q]) H[q] = y; } }
  return (g.userData.relief = { H, w, d, x0, z0, s, r: Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) });
}
/* no shadow of their own: too thin, too low, or drawn another way (walls, towers and gates come from the land's own list; the Beacon does not stand in its own light) */
const SKIP = /^(wall|stairs|stairFoot|tower|gate|fenceArm|hedgeArm|palisadeArm|aqueductArm|lantern|slab|vines|lily|reeds|sails|wheel|rings|hand|big_beacon|beacon|bridge|core_beacon)/;

/* the table of one fire */
class Table {
  constructor(L, at) {
    Object.assign(this, at); this.L = L; this.fire = this.g + this.h; this.ox = this.x - HALF * CELL; this.oy = this.y - HALF * CELL; this.gx = this.x - (GN - 1) / 2 * GRID; this.gy = this.y - (GN - 1) / 2 * GRID;
    this.tops = new Float32Array(SIDE * SIDE).fill(NONE); this.ground = new Float32Array(GN * GN); this.laid = 0; this.M = new Float32Array(WAYS * STEPS).fill(-8); this.half = new Uint16Array(WAYS * STEPS).fill(THREE.DataUtils.toHalfFloat(-8)); this.stale = new Uint8Array(WAYS).fill(1); this.todo = WAYS;
    this.sq = new Map(); this.woods = new Map(); this.late = new Map(); this.trees = null; this.look = 0; this.turns = 0; this.sent = [];
    this.places = []; for (const p of L.plots) for (let j = Math.floor((this.y - REACH - p.y0) / CHUNK); j <= Math.floor((this.y + REACH - p.y0) / CHUNK); j++) for (let i = Math.floor((this.x - REACH - p.x0) / CHUNK); i <= Math.floor((this.x + REACH - p.x0) / CHUNK); i++) if (i >= 0 && j >= 0 && i < PLOT / CHUNK && j < PLOT / CHUNK) this.places.push([p.i * 1e6 + j * 1000 + i, p, i, j]);
    this.groves = []; for (let j = Math.floor((this.y - REACH) / WILD); j <= Math.floor((this.y + REACH) / WILD); j++) for (let i = Math.floor((this.x - REACH) / WILD); i <= Math.floor((this.x + REACH) / WILD); i++) this.groves.push((j + 400) * 1000 + i + 400);
  }
  /* the directions in which something between these corners lies have to be reckoned again */
  spoil(x0, y0, x1, y1) { const X = this.x, Y = this.y; if (x0 <= X + 1 && x1 >= X - 1 && y0 <= Y + 1 && y1 >= Y - 1) { this.stale.fill(1); this.todo = WAYS; return; } const m = Math.atan2((x0 + x1) / 2 - X, (y0 + y1) / 2 - Y); let a = 0, b = 0; for (const x of [x0, x1]) for (const y of [y0, y1]) { let d = Math.atan2(x - X, y - Y) - m; d -= Math.round(d / TAU) * TAU; a = Math.min(a, d); b = Math.max(b, d); } for (let i = Math.floor((m + a) / TAU * WAYS) - 1; i <= Math.ceil((m + b) / TAU * WAYS); i++) { const k = ((i % WAYS) + WAYS) % WAYS; if (!this.stale[k]) { this.stale[k] = 1; this.todo++; } } }
  /* a square of a town: which corner of the grid it covers, its own buildings reaching over its edges */
  box(p, i, j) { const m = 7; return [p.x0 + i * CHUNK - m, p.y0 + j * CHUNK - m, p.x0 + (i + 1) * CHUNK + m, p.y0 + (j + 1) * CHUNK + m]; }
  /* what stands there is laid out from above, within a, b, c, d */
  stamp(S, p, i, j, c, R) {
    let lack = false; const T = this.tops, X0 = clamp(Math.floor((R[0] - this.ox) / CELL), 0, SIDE), Y0 = clamp(Math.floor((R[1] - this.oy) / CELL), 0, SIDE), X1 = clamp(Math.ceil((R[2] - this.ox) / CELL), 0, SIDE), Y1 = clamp(Math.ceil((R[3] - this.oy) / CELL), 0, SIDE); if (X1 <= X0 || Y1 <= Y0) return false;
    if (c) for (const [key, l] of c.items) { if (SKIP.test(key)) continue; const G = S.geoCache, g = G.get(key + "|1") || G.get(key + "|2") || G.get(key + "|0"); if (!g) { lack = true; continue; } const r = relief(g); if (!r) continue; for (let n = 0; n < l.n; n++) { const q = n * 4, x = l.A[q], y = l.A[q + 1], z = l.A[q + 2], a = l.A[q + 3], k = l.B[q + 3] || 1, cs = Math.cos(a), sn = Math.sin(a), e = r.r * k;
      const xa = Math.max(X0, Math.floor((x - e - this.ox) / CELL)), xb = Math.min(X1, Math.ceil((x + e - this.ox) / CELL)), ya = Math.max(Y0, Math.floor((z - e - this.oy) / CELL)), yb = Math.min(Y1, Math.ceil((z + e - this.oy) / CELL)); for (let v = ya; v < yb; v++) for (let u = xa; u < xb; u++) { const dx = this.ox + (u + .5) * CELL - x, dz = this.oy + (v + .5) * CELL - z, lx = Math.floor(((dx * cs - dz * sn) / k - r.x0) / r.s), lz = Math.floor(((dx * sn + dz * cs) / k - r.z0) / r.s); if (lx < 0 || lz < 0 || lx >= r.w || lz >= r.d) continue; const h = r.H[lz * r.w + lx]; if (h < .25) continue; const t = y + h * k, o = v * SIDE + u; if (t > T[o]) T[o] = t; } } }
    /* walls, with their gates and towers: as high as they stand, half a tile and a little thick, toward each neighbour */
    const L = this.L, W = S.runs, dot = (x, z, r, t) => { const a = Math.max(X0, Math.round((x - r - this.ox) / CELL)), b = Math.min(X1, Math.round((x + r - this.ox) / CELL)), c = Math.max(Y0, Math.round((z - r - this.oy) / CELL)), d = Math.min(Y1, Math.round((z + r - this.oy) / CELL)); for (let v = c; v < d; v++) for (let u = a; u < b; u++) { const o = v * SIDE + u; if (t > T[o]) T[o] = t; } };
    if (c) for (let b = j * CHUNK; b < (j + 1) * CHUNK; b++) for (let a = i * CHUNK; a < (i + 1) * CHUNK; a++) { const t = p.type[b * PLOT + a]; if (t !== IDX.wall && t !== IDX.tower && t !== IDX.gate) continue; const x = p.x0 + a, y = p.y0 + b, top = W.top(x, y); if (t === IDX.tower) { dot(x + .5, y + .5, .5, top + .3); continue; } for (const q of [-1, ...W.wall.links(x, y)]) for (const s of q < 0 ? [0] : [.25, .5]) dot(x + .5 + (q < 0 ? 0 : D8[q][0] * s), y + .5 + (q < 0 ? 0 : D8[q][1] * s), .28, top); }
    return lack;
  }
  /* one square is as it is now: what it covered before is cleared, and whatever else reaches in there is laid out again */
  square(S, k, p, i, j, c) {
    const B = this.box(p, i, j), x0 = clamp(Math.floor((B[0] - this.ox) / CELL), 0, SIDE), x1 = clamp(Math.ceil((B[2] - this.ox) / CELL), 0, SIDE), y0 = clamp(Math.floor((B[1] - this.oy) / CELL), 0, SIDE), y1 = clamp(Math.ceil((B[3] - this.oy) / CELL), 0, SIDE), was = this.sq.get(k); let lack = false; if (was && was.c) { for (let y = y0; y < y1; y++) this.tops.fill(NONE, y * SIDE + x0, y * SIDE + x1); for (const [q, o] of this.sq) if (q !== k && o.c && Math.abs(o.i - i) < 2 && Math.abs(o.j - j) < 2 && o.p === p) this.stamp(S, p, o.i, o.j, o.c, B); }
    if (c) lack = this.stamp(S, p, i, j, c, B); this.sq.set(k, { c, p, i, j, lack: lack ? 40 : 0 }); this.grove(k, c && c.tree); if (c || was && was.c) this.spoil(...B);
  }
  /* the trees of one square, or of one piece of the wild wood */
  grove(k, l) { const was = this.woods.get(k), o = []; if (l) for (let i = 0; i < l.n; i++) { const q = i * 4, x = l.A[q], y = l.A[q + 1], z = l.A[q + 2], s = l.A[q + 3], r = Math.hypot(x - this.x, z - this.y); if (r > 3 && r < REACH && s > .5) o.push(x, z, y, s); } if (!o.length && !was || was && was.length === o.length && was.every((v, i) => v === o[i])) return; for (const list of [was, o]) if (list && list.length) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < list.length; i += 4) { a = Math.min(a, list[i]); c = Math.max(c, list[i]); b = Math.min(b, list[i + 1]); d = Math.max(d, list[i + 1]); } this.spoil(a - 1, b - 1, c + 1, d + 1); } if (o.length) this.woods.set(k, o); else this.woods.delete(k); this.trees = null; }
  /* which trees lie in which direction: how far, and how steep the line to the top of the crown, lower toward its sides */
  plant() { const T = this.trees = Array.from({ length: WAYS }, () => null); for (const o of this.woods.values()) for (let i = 0; i < o.length; i += 4) { const dx = o[i] - this.x, dz = o[i + 1] - this.y, y = o[i + 2], s = o[i + 3], r = Math.hypot(dx, dz), half = .34 * s, m = Math.atan2(dx, dz) / TAU * WAYS, w = half / r / TAU * WAYS, j = Math.ceil((r + .45 * s + .2) / STEP); if (j >= STEPS) continue; for (let a = Math.ceil(m - w - .5); a <= Math.floor(m + w - .5); a++) { const e = (a + .5 - m) / w, k = ((a % WAYS) + WAYS) % WAYS; (T[k] = T[k] || []).push(j, (y + .92 * s * Math.sqrt(Math.max(0, 1 - .75 * e * e)) - this.fire) / r); } } }
  /* the height of the land, a little below what it is, so that no field lies in its own shadow */
  landAt(x, y) { const u = clamp((x - this.gx) / GRID, 0, GN - 1.001), v = clamp((y - this.gy) / GRID, 0, GN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * GN + i, G = this.ground; return (G[q] * (1 - a) + G[q + 1] * a) * (1 - b) + (G[q + GN] * (1 - a) + G[q + GN + 1] * a) * b; }
  /* one direction, from the fire outwards */
  sweep(k) { const a = (k + .5) / WAYS * TAU, sx = Math.sin(a), sy = Math.cos(a), M = this.M, H = this.half, T = this.tops, F = this.fire, o = k * STEPS, t = this.trees[k], half = THREE.DataUtils.toHalfFloat; let m = -8; if (t) this.wood = this.wood || new Float32Array(STEPS); const W = this.wood; if (t) { W.fill(-8); for (let i = 0; i < t.length; i += 2) if (t[i + 1] > W[t[i]]) W[t[i]] = t[i + 1]; }
    for (let j = 0; j < STEPS; j++) { const d = (j + .5) * STEP, x = this.x + sx * d, y = this.y + sy * d; let h = this.landAt(x, y) - .08; const u = ((x - this.ox) / CELL) | 0, v = ((y - this.oy) / CELL) | 0, top = T[v * SIDE + u]; if (top > h) h = top; const s = (h - F) / d; if (s > m) m = s; if (t && W[j] > m) m = W[j]; M[o + j] = m; H[o + j] = half(m > 4 ? 4 : m); } }
  /* a little of the work: about ms thousandths of a second. a: which way the light goes now; what it reaches next is reckoned first. True while there is more to do */
  work(S, ms, a) {
    const t0 = performance.now(), late = () => performance.now() - t0 > ms; if (this.laid < GN) { do { const j = this.laid++, y = this.gy + j * GRID; for (let i = 0; i < GN; i++) this.ground[j * GN + i] = this.L.heightAt(this.gx + i * GRID, y); } while (this.laid < GN && !late()); return true; }
    /* has a square changed since it was last looked at? */ const P = this.places; for (let n = Math.min(P.length, this.turns ? 24 : P.length); n > 0; n--) { const [k, p, i, j] = P[this.look = (this.look + 1) % P.length], c = S.chunks.get(k), was = this.sq.get(k); if (c === undefined || was && was.c === c && !(was.lack && --was.lack === 0)) continue; this.square(S, k, p, i, j, c); if (late()) return true; }
    for (const k of this.groves) { const w = S.wild.get(k); if (!w || this.late.get(k) === w) continue; this.late.set(k, w); this.grove("w" + k, w); } this.turns = 1; if (!this.todo) return false; if (!this.trees) { this.plant(); if (late()) return true; }
    const at = Math.floor(a / TAU * WAYS), S8 = this.stale; for (let q = -26, n = 0; q < WAYS / 2 && this.todo; q++) for (const w of [0, WAYS / 2]) { const k = (at + w + q + WAYS) % WAYS; if (!S8[k]) continue; this.sweep(k); S8[k] = 0; this.todo--; this.sent.push(k); if (++n % 8 === 0 && late()) return true; } return this.todo > 0;
  }
  /* the steepest line to anything nearer than r in this direction. ang: from south toward east */
  steep(ang, r) { const v = ((ang / TAU) % 1 + 1) % 1 * WAYS - .5, u = clamp(r / STEP - .5, 0, STEPS - 1.001), i = u | 0, f = u - i, j = Math.floor(v), g = v - j, M = this.M, row = (k) => { const q = ((k % WAYS) + WAYS) % WAYS * STEPS + i; return M[q] * (1 - f) + M[q + 1] * f; }; return row(j) * (1 - g) + row(j + 1) * g; }
  /* 1 where nothing stands between the fire and this spot, 0 behind something. y: how high the spot is */
  free(x, z, y) { const dx = x - this.x, dz = z - this.y, r = Math.hypot(dx, dz); if (r < 1) return 1; return 1 - smooth(-.02, .22, (this.steep(Math.atan2(dx, dz), r - .3) - (y - this.fire) / r) * r); }
}

export class Lantern {
  /* L: the land. S: the scene, if there is one; without it there are no shadows of buildings, only of hills */
  constructor(L, S = null) { this.L = L; this.S = S; this.list = []; this.time = 0; this.night = S ? 0 : 1; this.none = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(-8)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); this.none.needsUpdate = true; this.tex = null; this.near = null; }
  /* where a fire burns between its mirrors. list: [{ x, y: the middle of its ground, in tiles; h: how high above the ground the fire is; g: how high the ground is there, if it is known; on: 0 dark, 1 burning, or between }]. To be called whenever that changes, and as often as one likes: nothing is made again unless it stands elsewhere */
  set(list) {
    const S = this.S, was = this.list, n = (this.list = (list || []).filter((o) => o.on > 0).map((o) => { let g = o.g; if (g === undefined) { g = -9; for (const [u, v] of [[0, 0], [-6, -6], [6, -6], [-6, 6], [6, 6]]) g = Math.max(g, this.L.heightAt(o.x + u, o.y + v)); } const old = was.find((q) => q.x === o.x && q.y === o.y && q.h === o.h && q.g === g); if (old) { old.on = Math.min(1, o.on); return old; } return Object.assign(new Table(this.L, { x: o.x, y: o.y, h: o.h, g }), { on: Math.min(1, o.on) }); }));
    if (S && (n.length !== was.length || n.some((o, i) => o !== was[i]))) { this.near = null; S.dirty = true; } if (!n.length && this.tex) { this.tex.dispose(); this.tex = null; this.near = null; }
  }
  /* radians now, from south toward east (dx = sin, dy = cos); the other arm points the opposite way */ angle(t = this.time) { return angleAt(t); }
  /* is this spot in the light: 0 no, 1 wholly. t: seconds, or nothing for what the picture shows now. y: how high above the ground it is looked at */
  hits(x, y, t = this.time, up = .15) { let best = 0; if (this.night > 0) for (const o of this.list) { const k = armOn(x - o.x, y - o.y, angleAt(t)) * o.on * this.night; if (k > best) best = Math.max(best, k * o.free(x, y, this.L.heightAt(x, y) + up)); } return best; }
  /* does it burn at all tonight */ get lit() { return this.list.length > 0 && this.night > .002; }
  /* once a frame, from the scene: which way it points, how dark it is, and a little work on the table. By day, or without a Beacon, there is nothing to do */
  tick(S, ms = .7) {
    const U = S.U; this.time = S.time % 3600; if (!this.list.length) { if (U.uArmOn.value) U.uArmOn.value = 0; return; } this.night = S.under ? 0 : darkness(S.sky.glow); const c = S.cam; let n = this.list[0]; if (this.list.length > 1) for (const o of this.list) if (Math.hypot(o.x - c.x, o.y - c.y) < Math.hypot(n.x - c.x, n.y - c.y)) n = o;
    const a = this.angle(); U.uArmOn.value = this.night * n.on; U.uArm.value.set(n.x, n.fire, n.y); U.uArmD.value.set(Math.sin(a), Math.cos(a)); if (this.night <= 0) return; if (n !== this.near) { this.near = n; if (this.tex) this.tex.dispose(); const t = this.tex = new THREE.DataTexture(n.half, STEPS, WAYS, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; U.tArm.value = t; n.sent.length = 0; }
    n.work(S, n.todo > WAYS / 2 ? ms * 3 : ms, a); if (n.sent.length) this.send(S.renderer, n);
  }
  /* the directions that were reckoned go to the graphics card, and only they */
  send(r, n) {
    const gl = r.getContext(), id = r.properties.get(this.tex).__webglTexture, L = n.sent.splice(0).sort((a, b) => a - b); if (!id) { this.tex.needsUpdate = true; return; } r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, id); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (let i = 0; i < L.length;) { let j = i + 1; while (j < L.length && L[j] === L[j - 1] + 1) j++; const y = L[i], h = L[j - 1] - y + 1; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, STEPS, h, gl.RED, gl.HALF_FLOAT, n.half.subarray(y * STEPS, (y + h) * STEPS)); i = j; } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }
}

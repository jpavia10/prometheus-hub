/* The ground of Highwater: heights, water, woods, and the grid people build on.
   World: X to the right, Z toward you (north is -Z), one unit is two metres. The building grid is turned 45 degrees to the screen:
   gx = (X + Z) r + G/2, gy = (Z - X) r + G/2. No drawing code here, so the rules and the tests can use it too. */
export const N = 1024, X0 = -320, Z0 = -400, SPAN = 640, CELL = SPAN / N, SEA = 0;
export const G = 460, R2 = Math.SQRT1_2, HALF = G / 2;
export const PLAY = { x0: -150, x1: 150, z0: -118, z1: 96 }; /* where anyone may walk or build */
export const toGrid = (x, z) => [(x + z) * R2 + HALF, (z - x) * R2 + HALF];
export const toWorld = (gx, gy) => [((gx - HALF) - (gy - HALF)) * R2, ((gx - HALF) + (gy - HALF)) * R2];
export const hash2 = (a, b, s = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2654435761); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* heights and levels travel as the difference from what their neighbours foretell; undo that */
function un16(b, at) { const n = N * N, o = new Uint16Array(n); for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) { const d = ((b[at + q] << 8) | b[at + n + q]) - 32768, p = j && i ? o[q - 1] + o[q - N] - o[q - N - 1] : i ? o[q - 1] : j ? o[q - N] : 0; o[q] = p + d; } return o; }
export class Land {
  constructor(bytes, falls) {
    const n = N * N, h = un16(bytes, 0), w = un16(bytes, n * 2); this.H = new Float32Array(n); this.W = new Float32Array(n); for (let q = 0; q < n; q++) { this.H[q] = h[q] / 128 - 40; this.W[q] = w[q] ? w[q] / 128 - 1 : -99; }
    this.fx = new Int8Array(bytes.buffer, bytes.byteOffset + n * 4, n); this.fz = new Int8Array(bytes.buffer, bytes.byteOffset + n * 5, n); this.F = bytes.subarray(n * 6, n * 7); this.falls = falls; this.grid();
  }
  static async load(base) { const r = await fetch(base + "world/land.bin.gz"); if (!r.ok) throw new Error("The land answered " + r.status); const s = r.body.pipeThrough(new DecompressionStream("gzip")), f = await (await fetch(base + "world/falls.json")).json(); return new Land(new Uint8Array(await new Response(s).arrayBuffer()), f); }
  bil(A, x, z) { const a = clamp((x - X0) / CELL - .5, 0, N - 1.001), b = clamp((z - Z0) / CELL - .5, 0, N - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * N + i; return (A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + N] * (1 - u) + A[q + N + 1] * u) * v; }
  height(x, z) { return this.bil(this.H, x, z); }
  cell(x, z) { return clamp((z - Z0) / CELL | 0, 0, N - 1) * N + clamp((x - X0) / CELL | 0, 0, N - 1); }
  level(x, z) { const q = this.cell(x, z), w = this.W[q]; return this.H[q] < SEA && w < SEA ? SEA : w; }
  depth(x, z) { return Math.max(0, this.level(x, z) - this.height(x, z)); }
  slope(x, z) { const e = .8; return Math.hypot(this.height(x + e, z) - this.height(x - e, z), this.height(x, z + e) - this.height(x, z - e)) / (2 * e); }
  forest(x, z) { return this.F[this.cell(x, z)] / 255; }
  /* ground a person on foot reads: 0 open, 1 shallow, 2 deep water, 3 too steep, 4 off the map. Heights at the corners of each tile */
  grid() {
    const k = this.kind = new Uint8Array(G * G), gh = this.gh = new Float32Array((G + 1) * (G + 1)); for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const [x, z] = toWorld(i, j); gh[j * (G + 1) + i] = this.height(x, z); }
    for (let j = 0, q = 0; j < G; j++) for (let i = 0; i < G; i++, q++) { const [x, z] = toWorld(i + .5, j + .5); if (x < PLAY.x0 || x > PLAY.x1 || z < PLAY.z0 || z > PLAY.z1) { k[q] = 4; continue; } const d = this.depth(x, z); k[q] = d > .42 ? 2 : this.slope(x, z) > 1.05 ? 3 : d > .04 ? 1 : 0; }
  }
  gheight(gx, gy) { const i = clamp(gx | 0, 0, G - 1), j = clamp(gy | 0, 0, G - 1), u = gx - i, v = gy - j, q = j * (G + 1) + i, a = this.gh; return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + G + 1] * (1 - u) + a[q + G + 2] * u) * v; }
  /* every wild tree: the same ones each time, thinned where the woods thin. {x, z, gx, gy, kind, size, seed} */
  trees() { const o = [], S = 2.1; for (let j = 0; j < 250 / S + 60; j++) for (let i = 0; i < 480 / S; i++) { const x = -240 + (i + .15 + .7 * hash2(i, j, 1)) * S, z = -205 + (j + .15 + .7 * hash2(i, j, 2)) * S; const f = this.forest(x, z), r = hash2(i, j, 3); if (r > f * .95 + (f > .02 ? .03 : .011)) continue; const h = this.height(x, z); if (h < 1.9 || this.level(x, z) > h - .15 || this.slope(x, z) > 1.0) continue; const nw = x < 10 ? 1 : 0, high = clamp((h - 14) / 22, 0, 1), p = hash2(i, j, 4); const kind = f < .1 && p > .55 ? 3 : p < .22 + high * .34 + (nw ? .06 : .26) ? 1 : p < .80 ? 0 : p < .93 ? 2 : 3; const [gx, gy] = toGrid(x, z); o.push({ x, z, gx, gy, kind, size: .72 + .5 * hash2(i, j, 5) + (f > .6 ? .12 : 0), seed: hash2(i, j, 6) }); } return o; }
  /* stone and iron that can be worked, and what the sea throws up: fixed places, found once */
  spots() { const P = [["stone", 62, -48, 6], ["stone", -44, -98, 7], ["stone", 76, 22, 6], ["stone", 6, -88, 5], ["iron", 88, -62, 5], ["iron", -92, -92, 5], ["iron", 92, 4, 4], ["berry", -40, -18, 4], ["berry", 48, 30, 3], ["berry", -66, 34, 4]]; return P.map(([kind, x, z, r], id) => { let best = [x, z], b = 1e9; for (let a = 0; a < 60; a++) { const t = a * 2.4, d = Math.sqrt(a) * 1.6, X = x + Math.cos(t) * d, Z = z + Math.sin(t) * d, s = this.slope(X, Z) * 6 + this.depth(X, Z) * 40 + d * .15 + (this.height(X, Z) < 2 ? 9 : 0) + Math.abs(this.height(X + r, Z) - this.height(X - r, Z)) + Math.abs(this.height(X, Z + r) - this.height(X, Z - r)); if (s < b) { b = s; best = [X, Z]; } } const [gx, gy] = toGrid(...best); return { id, kind, x: best[0], z: best[1], gx, gy, r }; }); }
}

/* A figure that is a finger's breadth high on the screen needs no buttons (Claude, 24 Dec 2026: Lord Joseph was drawn with 20,870 triangles from however far away). The same model with fewer triangles, for when he is small:
   corners that would fall on the same dot of the screen are taken together, if they move with the same limb and have the same colour, and the triangles that have then no size are left out.
   Only the list of triangles is new; the corners are the model's own, so nothing else is kept twice. */
export const CELLS = [.013, .026, .048];
/* p: places, m: what each corner is made of and which limb it moves with, c: colours; all by corner. I: the triangles. size: how near two corners are to be one */
export function lighter(p, m, c, I, size) {
  const n = p.length / 3, first = new Map(), to = new Uint32Array(n), k = 1 / size; for (let i = 0; i < n; i++) { const a = Math.round(p[i * 3] * k) + 512, b = Math.round(p[i * 3 + 1] * k) + 512, d = Math.round(p[i * 3 + 2] * k) + 512, q = i * 4, key = a + "," + b + "," + d + "," + m[q] + "," + m[q + 1] + "," + m[q + 2] + "," + m[q + 3] + "," + (c[q] >> 5) + "," + (c[q + 1] >> 5) + "," + (c[q + 2] >> 5); const o = first.get(key); if (o === undefined) { first.set(key, i); to[i] = i; } else to[i] = o; }
  const out = [], seen = new Set(); for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], d = to[I[i + 2]]; if (a === b || b === d || a === d) continue; const s = a < b ? (a < d ? [a, b, d] : [d, a, b]) : (b < d ? [b, d, a] : [d, a, b]), key = s[0] + "," + s[1] + "," + s[2]; if (seen.has(key)) continue; seen.add(key); out.push(a, b, d); } return I instanceof Uint32Array ? new Uint32Array(out) : new Uint16Array(out);
}
/* which of them, when a model's own unit is so many dots high; -1: the whole model */
export const levelAt = (dots) => { let l = -1; CELLS.forEach((s, i) => { if (s * dots <= .95) l = i; }); return l; };

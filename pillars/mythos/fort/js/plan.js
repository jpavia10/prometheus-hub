/* The plan of a building Joseph sizes himself: "22/10" is two rows, and each digit is how many floors stand on that tile. No drawing here, so the save, the
   rules, the tests and the fold can all read it. homes.js builds the house from it. In a block it is the sixth part of its foot:
   foot: [tiles left of x, tiles above y, width, depth, door side, plan]. Tiles with a 0 are not the house's: anything may stand there. */
export const D4 = [[0, 1], [1, 0], [0, -1], [-1, 0]], MAXW = 6, MAXH = 3, MAXC = 24;
/* the pieces he can size, and what each is to begin with: a townhouse has an upper floor from the start */
export const SIZED = new Map([["house", "1"], ["cottage", "1"], ["townhouse", "2"]]);
export function readPlan(t) { const rows = String(t).split("/").map((r) => [...r].map(Number)); return { w: rows[0].length, d: rows.length, at: (i, j) => (rows[j] && rows[j][i]) || 0, rows }; }
export const writePlan = (rows) => rows.map((r) => r.join("")).join("/");
export const cellsOf = (t) => { const p = readPlan(t), o = []; for (let j = 0; j < p.d; j++) for (let i = 0; i < p.w; i++) if (p.at(i, j)) o.push([i, j, p.at(i, j)]); return o; };
/* how much house it is: a cell on the ground counts one, each floor over it a little less */
export const sizeOf = (t) => cellsOf(t).reduce((a, c) => a + 1 + (c[2] - 1) * .8, 0);
export function goodPlan(t) {
  if (typeof t !== "string" || !/^[0-3]+(\/[0-3]+)*$/.test(t)) return false; const p = readPlan(t); if (p.w > MAXW || p.d > MAXW || p.rows.some((r) => r.length !== p.w)) return false; const C = cellsOf(t); if (!C.length || C.length > 24) return false;
  if (p.rows[0].every((v) => !v) || p.rows[p.d - 1].every((v) => !v) || p.rows.every((r) => !r[0]) || p.rows.every((r) => !r[p.w - 1])) return false; /* no empty edge */
  const seen = new Set([C[0][0] + "," + C[0][1]]), Q = [C[0]]; while (Q.length) { const [i, j] = Q.pop(); for (const [a, b] of D4) { const k = (i + a) + "," + (j + b); if (p.at(i + a, j + b) && !seen.has(k)) { seen.add(k); Q.push([i + a, j + b]); } } } return seen.size === C.length;
}

/* what a bigger house earns: [size, what, whether this one can have it]. The card says only what homes.js really builds, so change both together */
const upper = (t) => cellsOf(t).some((c) => c[2] > 1);
export const EARNS = [[2, "a porch"], [3, "a second chimney"], [3, "flower boxes at its windows", (t, l) => l > 1], [4, "dormers in the roof", (t, l) => l > 2], [5, "a gallery along the upper floor", upper], [7, "a bell turret"], [9, "a gilded weathervane"]];
export const earned = (t, l) => EARNS.filter(([n, , ok]) => sizeOf(t) >= n - .001 && (!ok || ok(t, l))).map((e) => e[1]), nextEarn = (t, l) => { const e = EARNS.find(([n, , ok]) => sizeOf(t) < n - .001 && (!ok || ok(t, l))); return e ? e[1] : null; };
/* the foot of a plan whose own tile lies i, j into it */
export const planFoot = (t, i, j, face) => { const p = readPlan(t); return [i, j, p.w, p.d, face & 3, t]; };
/* trims the empty edges a pull may leave. Returns the plan and how far its corner moved */
export function tidy(rows) { let R = rows.map((r) => [...r]), di = 0, dj = 0; while (R.length > 1 && R[0].every((v) => !v)) { R.shift(); dj++; } while (R.length > 1 && R[R.length - 1].every((v) => !v)) R.pop(); while (R[0].length > 1 && R.every((r) => !r[0])) { R = R.map((r) => r.slice(1)); di++; } while (R[0].length > 1 && R.every((r) => !r[r.length - 1])) R = R.map((r) => r.slice(0, -1)); return { t: writePlan(R), di, dj }; }
/* pulling: a stretch of wall on side f, from tile a to tile b along it at depth line k, moved out by n tiles (or in, when n is below 0).
   Out: each tile outside takes the floors of the wall it grew from. In: those tiles go. Returns { t, di, dj } or null when it can't be */
export function pull(t, f, a, b, k, n) {
  const p = readPlan(t), pad = Math.max(0, n) + 1, W = p.w + pad * 2, D = p.d + pad * 2, R = Array.from({ length: D }, (_, j) => Array.from({ length: W }, (_, i) => p.at(i - pad, j - pad))), [dx, dz] = D4[f];
  for (let q = a; q <= b; q++) { const i = f & 1 ? k : q, j = f & 1 ? q : k, h = p.at(i, j); if (!h) continue; if (n > 0) for (let s = 1; s <= n; s++) { const y = R[j + pad + dz * s], x = i + pad + dx * s; if (y[x]) break; y[x] = h; } else for (let s = 0; s < -n; s++) { const y = R[j + pad - dz * s], x = i + pad - dx * s; if (!y || !y[x]) break; y[x] = 0; } }
  if (R.every((r) => r.every((v) => !v))) return null; const o = tidy(R); o.di -= pad; o.dj -= pad; return goodPlan(o.t) ? o : null;
}
/* the stretches of wall there are to take hold of: each side of each wing-end or run, whole, and each tile of it */
export function runsOf(t) { const p = readPlan(t), out = []; for (let f = 0; f < 4; f++) { const [dx, dz] = D4[f], along = f & 1 ? p.d : p.w, deep = f & 1 ? p.w : p.d; for (let k = 0; k < deep; k++) { let run = null; for (let q = 0; q <= along; q++) { const i = f & 1 ? k : q, j = f & 1 ? q : k, on = q < along && p.at(i, j) && !p.at(i + dx, j + dz); if (on && !run) run = { f, k, a: q, b: q }; else if (on) run.b = q; else if (run) { out.push(run); run = null; } } } } return out; }
/* floors: every tile of a patch up or down one */
export function raise(t, tiles, by) { const p = readPlan(t), R = p.rows.map((r) => [...r]); for (const [i, j] of tiles) if (R[j] && R[j][i]) R[j][i] = Math.max(1, Math.min(MAXH, R[j][i] + by)); const o = writePlan(R); return o === t ? null : o; }
/* a quarter turn, the way the round arrow turns a building: its south side comes to face east. i, j: a tile to follow through the turn */
export function turnPlan(t, i = 0, j = 0) { const p = readPlan(t), R = Array.from({ length: p.w }, () => new Array(p.d).fill(0)); for (let b = 0; b < p.d; b++) for (let a = 0; a < p.w; a++) R[p.w - 1 - a][b] = p.at(a, b); return { t: writePlan(R), i: j, j: p.w - 1 - i }; }
/* where the door goes: on the door side, on the wall nearest the front and the middle. { i, j, f } */
export function doorIn(t, face) { const p = readPlan(t); let door = null; for (const f of [face, (face + 1) % 4, (face + 3) % 4, (face + 2) % 4]) { let bd = 1e9; for (const [i, j] of cellsOf(t)) { const [a, b] = D4[f]; if (p.at(i + a, j + b)) continue; const out = f === 0 ? p.d - 1 - j : f === 1 ? p.w - 1 - i : f === 2 ? j : i, side = f % 2 ? Math.abs(j + .5 - p.d / 2) : Math.abs(i + .5 - p.w / 2), v = side + out * .4; if (v < bd) { bd = v; door = { i, j, f }; } } if (door) break; } return door; }
/* in the world: the point just outside a sized building's door */
export function stepOf(b, out = .5) { const f = b.foot, d = doorIn(f[5], f[4]), [a, c] = D4[d.f]; return [b.x - f[0] + d.i + .5 + a * (.5 + out), b.y - f[1] + d.j + .5 + c * (.5 + out)]; }

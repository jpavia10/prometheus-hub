/* The plan of a building Joseph sizes himself: "22/10" is two rows, and each digit is how many floors stand on that tile. No drawing here, so the save, the
   rules, the tests and the fold can all read it. homes.js builds the house from it. In a block it is the sixth part of its foot:
   foot: [tiles left of x, tiles above y, width, depth, door side, plan]. Tiles with a 0 are not the house's: anything may stand there.
   Any other building can be sized too (Joseph, 23 Dec 2026: "Same requirements for variable building sizes for all buildings including barracks and towers", and "it doesn't mean that the windmill itself
   has to be bigger, but there could be an ancillary building or accessory dwelling unit or a garden ... that applies for every building"). The building itself keeps its shape: it is the c tiles of the plan.
   What he adds round it is its own: 1-3 a wing with that many floors, g open ground that belongs to it (a garden, a yard, a paddock). d, e and f are the building itself with one, two or three floors put under it. */
export const D4 = [[0, 1], [1, 0], [0, -1], [-1, 0]], MAXW = 6, MAXH = 3, MAXC = 24, ROUND = 4;
/* the pieces he can size, and what each is to begin with: a townhouse has an upper floor from the start */
export const SIZED = new Map([["house", "1"], ["cottage", "1"], ["townhouse", "2"]]);
/* a tile of a plan as a number: 0 not his, 1-3 a wing's floors, 4 open ground, 5-8 the building itself with none to three floors under it */
const CODE = "0123gcdef"; export const YARD = 4, CORE = 5, isCore = (v) => v >= CORE, floorsOf = (v) => v >= CORE ? v - 4 : v === YARD ? 0 : v, isWing = (v) => v > 0 && v < YARD;
export function readPlan(t) { const rows = String(t).split("/").map((r) => [...r].map((c) => Math.max(0, CODE.indexOf(c)))); return { w: rows[0].length, d: rows.length, at: (i, j) => (rows[j] && rows[j][i]) || 0, rows }; }
export const writePlan = (rows) => rows.map((r) => r.map((v) => CODE[v]).join("")).join("/");
/* only some of a plan's tiles, the rest empty, in the same box */
export const only = (t, ok) => { const p = readPlan(t); return p.rows.map((r) => r.map((v) => (ok(v) ? CODE[v] : "0")).join("")).join("/"); };
/* the ground of the building itself: { i, j, w, d, up: floors under it } or null for a home, which is all wings */
export function coreOf(t) { const C = cellsOf(t).filter((c) => isCore(c[2])); if (!C.length) return null; const I = C.map((c) => c[0]), J = C.map((c) => c[1]), i = Math.min(...I), j = Math.min(...J); return { i, j, w: Math.max(...I) - i + 1, d: Math.max(...J) - j + 1, up: C[0][2] - CORE, n: C.length }; }
/* the parts that hang together, each as a plan of its own in the same box */
export function partsIn(t, ok) { const p = readPlan(t), seen = new Set(), out = []; for (const [i, j, v] of cellsOf(t)) { if (!ok(v) || seen.has(i + "," + j)) continue; const Q = [[i, j]]; seen.add(i + "," + j); for (let k = 0; k < Q.length; k++) for (const [a, b] of D4) { const x = Q[k][0] + a, y = Q[k][1] + b, s = x + "," + y; if (!seen.has(s) && ok(p.at(x, y))) { seen.add(s); Q.push([x, y]); } } const has = new Set(Q.map((q) => q.join())); out.push({ cells: Q, t: p.rows.map((r, y) => r.map((c, x) => (has.has(x + "," + y) ? CODE[c] : "0")).join("")).join("/") }); } return out; }
export const cellsOf = (t) => { const p = readPlan(t), o = []; for (let j = 0; j < p.d; j++) for (let i = 0; i < p.w; i++) if (p.at(i, j)) o.push([i, j, p.at(i, j)]); return o; };
/* how much building it is: a cell on the ground counts one, each floor over it a little less, and open ground very little */
export const sizeOf = (t) => cellsOf(t).reduce((a, c) => a + (c[2] === YARD ? .15 : 1 + (floorsOf(c[2]) - 1) * .8), 0);
export function goodPlan(t, core = null) {
  if (typeof t !== "string" || !/^[0-3gcdef]+(\/[0-3gcdef]+)*$/.test(t)) return false; const p = readPlan(t); if (p.rows.some((r) => r.length !== p.w)) return false; const C = cellsOf(t); if (!C.length) return false; const K = coreOf(t), wings = C.filter((c) => isWing(c[2])), yards = C.filter((c) => c[2] === YARD);
  /* a home: at most six by six of house, and a garden beside it. Any other building: exactly the ground its kind has, and up to four tiles added on every side */ if (!core) { if (K || !wings.length || wings.length > MAXC || yards.length > MAXC || p.w > MAXW + 3 || p.d > MAXW + 3) return false; const I = wings.map((c) => c[0]), J = wings.map((c) => c[1]); if (Math.max(...I) - Math.min(...I) >= MAXW || Math.max(...J) - Math.min(...J) >= MAXW) return false; }
  else { if (!K || K.n !== K.w * K.d || !(K.w === core[0] && K.d === core[1] || K.w === core[1] && K.d === core[0]) || C.some((c) => isCore(c[2]) && c[2] !== K.up + CORE)) return false; if (K.i > ROUND || K.j > ROUND || p.w - K.i - K.w > ROUND || p.d - K.j - K.d > ROUND || wings.length > 40 || yards.length > 72) return false; }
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
   Out: each tile outside takes the floors of the wall it grew from, or what he has chosen to add (o.add: 1 a wing, 4 open ground). In: those tiles go, but never the building itself. Returns { t, di, dj } or null when it can't be. o.core: the ground its kind has */
export function pull(t, f, a, b, k, n, o = {}) {
  const p = readPlan(t), pad = Math.max(0, n) + 1, W = p.w + pad * 2, D = p.d + pad * 2, R = Array.from({ length: D }, (_, j) => Array.from({ length: W }, (_, i) => p.at(i - pad, j - pad))), [dx, dz] = D4[f];
  for (let q = a; q <= b; q++) { const i = f & 1 ? k : q, j = f & 1 ? q : k, h0 = p.at(i, j); if (!h0) continue; const h = o.add === YARD ? YARD : o.add ? isWing(h0) ? h0 : 1 : isCore(h0) ? 1 : h0; if (n > 0) for (let s = 1; s <= n; s++) { const y = R[j + pad + dz * s], x = i + pad + dx * s; if (y[x]) break; y[x] = h; } else for (let s = 0; s < -n; s++) { const y = R[j + pad - dz * s], x = i + pad - dx * s; if (!y || !y[x] || isCore(y[x])) break; y[x] = 0; } }
  if (R.every((r) => r.every((v) => !v))) return null; const u = tidy(R); u.di -= pad; u.dj -= pad; return goodPlan(u.t, o.core || null) ? u : null;
}
/* the stretches of wall there are to take hold of: each side of each wing-end or run, whole, and each tile of it */
export function runsOf(t) { const p = readPlan(t), out = []; for (let f = 0; f < 4; f++) { const [dx, dz] = D4[f], along = f & 1 ? p.d : p.w, deep = f & 1 ? p.w : p.d; for (let k = 0; k < deep; k++) { let run = null; for (let q = 0; q <= along; q++) { const i = f & 1 ? k : q, j = f & 1 ? q : k, on = q < along && p.at(i, j) && !p.at(i + dx, j + dz); if (on && !run) run = { f, k, a: q, b: q }; else if (on) run.b = q; else if (run) { out.push(run); run = null; } } } } return out; }
/* floors: every tile of a patch up or down one */
export function raise(t, tiles, by) { const p = readPlan(t), R = p.rows.map((r) => [...r]); for (const [i, j] of tiles) if (R[j] && R[j][i] && R[j][i] !== YARD) R[j][i] = isCore(R[j][i]) ? Math.max(CORE, Math.min(CORE + 3, R[j][i] + by)) : Math.max(1, Math.min(MAXH, R[j][i] + by)); const o = writePlan(R); return o === t ? null : o; }
/* a quarter turn, the way the round arrow turns a building: its south side comes to face east. i, j: a tile to follow through the turn */
export function turnPlan(t, i = 0, j = 0) { const p = readPlan(t), R = Array.from({ length: p.w }, () => new Array(p.d).fill(0)); for (let b = 0; b < p.d; b++) for (let a = 0; a < p.w; a++) R[p.w - 1 - a][b] = p.at(a, b); return { t: writePlan(R), i: j, j: p.w - 1 - i }; }
/* where the door goes: on the door side, on the wall nearest the front and the middle. { i, j, f } */
export function doorIn(t0, face) { const K = coreOf(t0), t = only(t0, K ? isCore : isWing), p = readPlan(t); let door = null; for (const f of [face, (face + 1) % 4, (face + 3) % 4, (face + 2) % 4]) { let bd = 1e9; for (const [i, j] of cellsOf(t)) { const [a, b] = D4[f]; if (p.at(i + a, j + b)) continue; const out = f === 0 ? p.d - 1 - j : f === 1 ? p.w - 1 - i : f === 2 ? j : i, side = f % 2 ? Math.abs(j + .5 - p.d / 2) : Math.abs(i + .5 - p.w / 2), v = side + out * .4; if (v < bd) { bd = v; door = { i, j, f }; } } if (door) break; } return door; }
/* in the world: the point just outside a sized building's door */
export function stepOf(b, out = .5) { const f = b.foot, d0 = doorIn(f[5], f[4]), [a, c] = D4[d0.f], p = readPlan(f[5]), d = { ...d0 }; while (p.at(d.i + a, d.j + c)) { d.i += a; d.j += c; } /* past its own garden */ return [b.x - f[0] + d.i + .5 + a * (.5 + out), b.y - f[1] + d.j + .5 + c * (.5 + out)]; }
/* the shapes he can ask for by name (Joseph, 23 Dec: "There's no way to build T, L, U or C shapes"). Each is drawn small, and grows to the size of what he has */
export const SHAPES = { line: ["Line", "111"], L: ["L", "100/111"], T: ["T", "111/010"], U: ["U", "101/111"], Z: ["Z", "110/011"], cross: ["Cross", "010/111/010"], court: ["Court", "111/101/111"] };
const flip = (t) => writePlan(readPlan(t).rows.map((r) => [...r].reverse()));
/* long: how long its body is; arm: how far its wings reach; h: its floors */
function drawn(kind, long, arm, h) {
  const n = Math.max(3, Math.min(MAXW, long)), a = Math.max(1, Math.min(MAXW - 1, arm)), R = (w, d) => Array.from({ length: d }, () => new Array(w).fill(0)), put = (g, i, j) => { g[j][i] = h; }; let g;
  if (kind === "line") { g = R(Math.max(2, Math.min(MAXW, long)), 1); g[0].fill(h); } else if (kind === "Z") { const k = Math.max(2, Math.ceil(n / 2)); g = R(Math.min(MAXW, 2 * k - 1), 2); for (let i = 0; i < k; i++) { put(g, i, 0); put(g, Math.min(MAXW, 2 * k - 1) - 1 - i, 1); } }
  else if (kind === "cross") { const w = n | 1, m = (Math.min(5, w) - 1) / 2; g = R(m * 2 + 1, 3); for (let i = 0; i <= m * 2; i++) put(g, i, 1); put(g, m, 0); put(g, m, 2); } else if (kind === "court") { const d = Math.max(3, Math.min(5, a + 1)); g = R(n, d); for (let i = 0; i < n; i++) { put(g, i, 0); put(g, i, d - 1); } for (let j = 0; j < d; j++) { put(g, 0, j); put(g, n - 1, j); } }
  else { g = R(n, a + 1); const body = kind === "T" ? 0 : a; for (let i = 0; i < n; i++) put(g, i, body); for (let j = 0; j <= a; j++) { if (kind === "L" || kind === "U") put(g, 0, j); if (kind === "U") put(g, n - 1, j); if (kind === "T") put(g, (n - 1) >> 1, j); } }
  return writePlan(g);
}
/* all the ways one shape can lie, each once */
export function liesOf(kind, t) { const p = readPlan(t), C = cellsOf(t), h = Math.max(1, Math.min(...C.map((c) => c[2]))), long = Math.max(p.w, p.d), short = Math.min(p.w, p.d); let q = drawn(kind, long, Math.max(1, short - 1), h); const L = []; for (const m of [q, flip(q)]) { let o = m; for (let k = 0; k < 4; k++) { if (!L.includes(o)) L.push(o); o = turnPlan(o).t; } } return L.filter((q) => goodPlan(q)); }
/* which named shape a plan is, whatever its size or the way it lies; "" when it is his own */
export function shapeOf(t) { const thin = (rows) => { const R = []; for (const r of rows) if (!R.length || R[R.length - 1].join() !== r.join()) R.push(r); return R; }, across = (R) => R[0].map((_, i) => R.map((r) => r[i])), norm = (s) => { let R = readPlan(s).rows.map((r) => r.map((v) => +(v > 0))); R = across(thin(across(thin(R)))); return writePlan(R); }, me = norm(t); if (!t.includes("0")) { const p = readPlan(t); return Math.min(p.w, p.d) === 1 && Math.max(p.w, p.d) > 1 ? "line" : ""; } for (const k in SHAPES) { if (k === "line") continue; let q = SHAPES[k][1]; for (const m of [q, flip(q)]) { let o = m; for (let i = 0; i < 4; i++) { if (norm(o) === me) return k; o = turnPlan(o).t; } } } return ""; }
/* a shape set down where the old one stood: same middle, near enough. Returns { t, x0, y0 } */
export function reshape(kind, f) { const L = liesOf(kind, f.t); if (!L.length) return null; const heights = new Set(cellsOf(f.t).map(c=>c[2])), mixedTurn = heights.size>1 && shapeOf(f.t)===kind; const at = L.indexOf(f.t), t = mixedTurn ? turnPlan(f.t).t : L[shapeOf(f.t) === kind && at >= 0 ? (at + 1) % L.length : 0], p = readPlan(f.t), q = readPlan(t); const mid = f.mid || [f.x0 + p.w / 2, f.y0 + p.d / 2]; /* turning it again and again must not walk it across the land */ return { ...f, t, mid, x0: Math.round(mid[0] - q.w / 2), y0: Math.round(mid[1] - q.d / 2) }; }
/* ground a wagon can stand on and stuff can lie on */
const BARE = new Set(["grass", "meadow", "road", "street", "plaza", "garden", "farm"]); export const bare = (name) => !name || BARE.has(name);
/* where the stuff for a site is set down: beside it, near the door, on open ground if there is some. box: { plan, face, x0, y0 }; free(x, y): is that tile open
   -> the middle of the yard, the way out from the wall (a, b) and the tile's own numbers */
export function yardOf(box, free = () => true) {
  const p = readPlan(box.plan), d0 = doorIn(box.plan, box.face), O = []; for (const [i, j] of cellsOf(box.plan)) D4.forEach(([a, b], f) => { if (p.at(i + a, j + b)) return; const X = box.x0 + i, Y = box.y0 + j; O.push({ i: X, j: Y, a, b, f, v: Math.hypot(i - d0.i, j - d0.j) + (f === d0.f ? 0 : 1.5) + (free(X + a, Y + b) ? 0 : 20) + (i === d0.i && j === d0.j && f === d0.f ? 1.2 : 0) }); });
  O.sort((p, q) => p.v - q.v); const e = O[0]; return { ...e, x: e.i + .5 + e.a * .98, y: e.j + .5 + e.b * .98 };
}
/* the line round a plan, standing o outside its walls: a list of closed rings of corners [x, z]. out(i, j, f): how much further out that tile's wall is being pulled just now */
export function ringsOf(t, x0 = 0, y0 = 0, o = .06, out = () => 0) {
  const p = readPlan(t), E = new Map(), at = (x, z) => x + "," + z, from = [[0, 1], [1, 1], [1, 0], [0, 0]], to = [[1, 1], [1, 0], [0, 0], [0, 1]];
  for (const [i, j] of cellsOf(t)) D4.forEach(([a, b], f) => { if (p.at(i + a, j + b)) return; const e = { i, j, f, s: at(i + from[f][0], j + from[f][1]), e: [i + to[f][0], j + to[f][1]], off: o + out(i, j, f) }; if (!E.has(e.s)) E.set(e.s, []); E.get(e.s).push(e); });
  const rings = []; for (const list of E.values()) while (list.length) {
    const ring = []; let e = list.pop(); while (e) { ring.push(e); const L = E.get(at(...e.e)); if (!L || !L.length) break; /* two wings that only touch at a corner: keep to the one we are on */ let k = L.findIndex((q) => q.i === e.i && q.j === e.j); if (k < 0) k = 0; e = L.splice(k, 1)[0]; }
    const V = [], n = ring.length; for (let k = 0; k < n; k++) { const a = ring[k], b = ring[(k + 1) % n], [x, z] = a.e, [ax, az] = D4[a.f], [bx, bz] = D4[b.f]; if (a.f === b.f) { if (Math.abs(a.off - b.off) < 1e-6) continue; V.push([x0 + x + ax * a.off, y0 + z + az * a.off], [x0 + x + ax * b.off, y0 + z + az * b.off]); } else V.push([x0 + x + ax * a.off + bx * b.off, y0 + z + az * a.off + bz * b.off]); }
    rings.push(V);
  } return rings;
}

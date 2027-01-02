/* How a run of wall (or palisade, hedge, fence) lies on the ground.
   Every piece finds its neighbours in all eight directions, so a run may turn on the diagonal. Then each piece is eased along its own
   run: the stepped tiles of a slanting or a round wall settle onto the line they were drawn for. Three things never move: a corner
   with two straight arms, a place where runs meet, and the piece beside a gate or a tower.
   Nothing here is stored. It is worked out from the tiles, so every wall already built takes the new shape. No drawing code here. */
export const HALF = .42; /* half the thickness of a wall */
export const D8 = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]]; /* even = straight, odd = diagonal */
const REACH = 3, SAG = .72, WIDE = 11, NEAR = .74;
const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

export class Lines {
  /* own(x, y): this piece, the kind that bends. joins(x, y): anything it holds on to, itself included */
  constructor(own, joins) { this.own = own; this.joins = joins; this.L = new Map(); this.A = new Map(); this.N = new Map(); this.F = new Map(); }
  clear() { this.L.clear(); this.A.clear(); this.N.clear(); this.F.clear(); }
  /* the directions (0-7) a piece holds on in. A diagonal counts only when no straight way round joins the same two pieces */
  links(x, y) { const k = y * 8192 + x; let o = this.L.get(k); if (o) return o; o = []; const s = []; for (let i = 0; i < 8; i += 2) { s[i] = this.joins(x + D8[i][0], y + D8[i][1]); if (s[i]) o.push(i); } for (let i = 1; i < 8; i += 2) if (!s[i - 1] && !s[(i + 1) % 8] && this.joins(x + D8[i][0], y + D8[i][1])) o.push(i); this.L.set(k, o); return o; }
  /* part of a block of wall at least two thick both ways */
  solid(x, y) { if (!this.own(x, y)) return false; for (const a of [-1, 1]) if (this.own(x + a, y)) for (const b of [-1, 1]) if (this.own(x, y + b) && this.own(x + a, y + b)) return true; return false; }
  fixed(x, y) {
    if (!this.own(x, y)) return true; const l = this.links(x, y); if (l.length !== 2 || this.solid(x, y)) return true;
    const t = (l[1] - l[0] + 8) % 8; if (t !== 2 && t !== 6) return false; return this.arm(x, y, l[0], l[1]) && this.arm(x, y, l[1], l[0]);
  }
  /* a right angle is a true corner when each arm runs on straight for three pieces, or for two and then ends, meets another run, or
     turns the same way again (a small square). In a stepped slope the next turn goes the other way, so it is eased instead */
  arm(x, y, i, j) { const X = x + D8[i][0], Y = y + D8[i][1]; if (!this.links(X, Y).includes(i)) return false; const U = X + D8[i][0], V = Y + D8[i][1], l = this.links(U, V); if (l.length !== 2) return true; const straight = l.includes(i); if (i % 2) return straight; if (straight) return true; const k = l[0] === (i + 4) % 8 ? l[1] : l[0]; return ((i - j - 4 + 16) % 8 < 4) === ((k - i + 8) % 8 < 4); }
  /* from (x, y), which was reached going in direction d: the next piece along, or null at the end of the run */
  next(x, y, d) { if (this.fixed(x, y)) return null; const l = this.links(x, y), i = l[0] === (d + 4) % 8 ? l[1] : l[0]; return [x + D8[i][0], y + D8[i][1], i]; }
  /* the first easing: the mean of the run on both sides, as far as the run stays close to a line */
  ease(x, y) {
    const k = y * 8192 + x; let r = this.A.get(k); if (r) return r; const c = [x + .5, y + .5]; r = c;
    if (!this.fixed(x, y)) {
      const l = this.links(x, y); let a = [x + D8[l[0]][0], y + D8[l[0]][1], l[0]], b = [x + D8[l[1]][0], y + D8[l[1]][1], l[1]]; const S = [];
      for (let h = 1; h <= REACH && a && b; h++) { const m = [(a[0] + b[0]) / 2 + .5, (a[1] + b[1]) / 2 + .5]; if (Math.hypot(m[0] - c[0], m[1] - c[1]) > SAG) break; S.push(m); if (a[0] === b[0] && a[1] === b[1]) break; a = this.next(...a); b = this.next(...b); if (a && b && Math.abs(a[0] - x) + Math.abs(a[1] - y) === 0) break; }
      let w = 1, X = c[0], Z = c[1]; S.forEach((m, i) => { const q = Math.cos(Math.PI * (i + 1) / (2 * (S.length + 1))), v = 2 * q * q; w += v; X += v * m[0]; Z += v * m[1]; }); r = [X / w, Z / w];
    }
    this.A.set(k, r); return r;
  }
  /* the second: the gentle curve that passes closest to the longest stretch of the run it can speak for. A tile's centre is never more
     than about .7 from the line that was drawn through it, so a stretch counts as one curve while no centre strays further than that.
     A fixed piece is held to exactly. Averaging alone would leave a small ring looking like a square with soft corners */
  fit(x, y) {
    const k = y * 8192 + x; let r = this.F.get(k); if (r) return r; if (this.fixed(x, y)) { r = [x + .5, y + .5]; this.F.set(k, r); return r; } const l = this.links(x, y), side = [[], []];
    for (const s of [0, 1]) { let c = [x + D8[l[s]][0], y + D8[l[s]][1], l[s]], p = this.ease(x, y), t = 0; for (let h = 0; h < WIDE && c; h++) { if (c[0] === x && c[1] === y) break; const e = this.ease(c[0], c[1]); t += Math.hypot(e[0] - p[0], e[1] - p[1]); p = e; const f = this.fixed(c[0], c[1]); side[s].push([s ? t : -t, c[0] + .5, c[1] + .5, f]); c = f ? null : this.next(...c); } }
    r = this.ease(x, y); for (let h = Math.max(side[0].length, side[1].length); h >= 2; h--) {
      const P = [[0, x + .5, y + .5, false], ...side[0].slice(0, h), ...side[1].slice(0, h)], T = Math.max(...P.map((q) => Math.abs(q[0]))) + .8; let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0; const X = [0, 0, 0], Z = [0, 0, 0];
      for (const q of P) { const t = q[0], c = Math.cos(Math.PI / 2 * t / T), w = q[3] ? 60 : c * c; s0 += w; s1 += w * t; s2 += w * t * t; s3 += w * t * t * t; s4 += w * t * t * t * t; for (const [V, v] of [[X, q[1] - x], [Z, q[2] - y]]) { V[0] += w * v; V[1] += w * v * t; V[2] += w * v * t * t; } }
      const D = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s2 * s3) + s2 * (s1 * s3 - s2 * s2); if (Math.abs(D) < 1e-9) continue; const solve = (V) => [(V[0] * (s2 * s4 - s3 * s3) - s1 * (V[1] * s4 - s3 * V[2]) + s2 * (V[1] * s3 - s2 * V[2])) / D, (s0 * (V[1] * s4 - V[2] * s3) - V[0] * (s1 * s4 - s3 * s2) + s2 * (s1 * V[2] - V[1] * s2)) / D, (s0 * (s2 * V[2] - s3 * V[1]) - s1 * (s1 * V[2] - V[1] * s2) + V[0] * (s1 * s3 - s2 * s2)) / D]; const a = solve(X), b = solve(Z);
      if (P.every((q) => Math.hypot(a[0] + a[1] * q[0] + a[2] * q[0] * q[0] - q[1] + x, b[0] + b[1] * q[0] + b[2] * q[0] * q[0] - q[2] + y) < (q[3] ? .2 : NEAR))) { r = [x + a[0], y + b[0]]; break; }
    }
    this.F.set(k, r); return r;
  }
  /* where a piece really stands, and what it holds on to */
  node(x, y) { const k = y * 8192 + x; let n = this.N.get(k); if (n) return n; const l = this.links(x, y), p = this.fit(x, y); n = { x: p[0], z: p[1], links: l, fixed: this.fixed(x, y), solid: this.solid(x, y) }; if (!n.fixed) { const a = this.fit(x + D8[l[0]][0], y + D8[l[0]][1]), b = this.fit(x + D8[l[1]][0], y + D8[l[1]][1]); n.x = p[0] * .6 + (a[0] + b[0]) * .2; n.z = p[1] * .6 + (a[1] + b[1]) * .2; } this.N.set(k, n); return n; }
  /* where the piece ends and its neighbour in direction i begins. Gates and towers are rigid: the wall runs right up to them */
  meet(x, y, i) { const p = this.node(x, y), X = x + D8[i][0], Y = y + D8[i][1], q = this.node(X, Y); if (this.own(X, Y)) return [(p.x + q.x) / 2, (p.z + q.z) / 2]; const u = unit(p.x - q.x, p.z - q.z); return [q.x + u[0] * .5, q.z + u[1] * .5]; }
  /* the way the run passes through a piece, as a unit vector; null where runs meet or a piece stands alone */
  along(x, y) { const n = this.node(x, y); if (n.links.length === 1) { const m = this.meet(x, y, n.links[0]); return unit(n.x - m[0], n.z - m[1]); } if (n.links.length !== 2) return null; const a = this.meet(x, y, n.links[0]), b = this.meet(x, y, n.links[1]); return unit(b[0] - a[0], b[1] - a[1]); }
  /* the straight lengths that draw one piece of a run: {x, z, yaw, len, m0, m1}. m0 and m1 slant the two ends so that lengths meet
     without a gap; from the piece's first link to its second */
  lengths(x, y) {
    const n = this.node(x, y), P = [n.x, n.z], l = n.links; if (n.solid || l.length > 2 || !l.length) return [];
    const at = (i) => this.node(x + D8[i][0], y + D8[i][1]), A = this.meet(x, y, l[0]), qa = at(l[0]), ta = unit(P[0] - qa.x, P[1] - qa.z);
    if (l.length === 1) { const E = [P[0] + ta[0] * .40, P[1] + ta[1] * .40]; return [piece(A, ta, E, ta)]; }
    const B = this.meet(x, y, l[1]), qb = at(l[1]), tb = unit(qb.x - P[0], qb.z - P[1]), turn = Math.abs(ta[0] * tb[1] - ta[1] * tb[0]);
    if (turn < .045 && ta[0] * tb[0] + ta[1] * tb[1] > 0) return [piece(A, ta, B, tb)];
    if (n.fixed) { const m = unit(ta[0] + tb[0], ta[1] + tb[1]); return [piece(A, ta, P, m), piece(P, m, B, tb)]; }
    const Q = [A[0] * .25 + P[0] * .5 + B[0] * .25, A[1] * .25 + P[1] * .5 + B[1] * .25], m = unit(B[0] - A[0], B[1] - A[1]); return [piece(A, ta, Q, m), piece(Q, m, B, tb)];
  }
}
/* one length from a to b, its ends cut square to the run's own direction there */
function piece(a, ta, b, tb) { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || .001, s = [dx / len, dz / len], X = [s[1], -s[0]]; const cut = (t) => { const c = t[0] * s[0] + t[1] * s[1], v = -(t[0] * X[0] + t[1] * X[1]) / Math.max(c, .3); return Math.max(-1.2, Math.min(1.2, v)); }; return { x: a[0], z: a[1], yaw: Math.atan2(s[0], s[1]), len, m0: cut(ta), m1: cut(tb), s, side: X }; }

/* ---------- laying whole shapes: the tiles under a line, a ring or a square ----------
   thin: pieces that hold hands on the diagonal; otherwise every step shares a side, as ground must */
export function lineTiles(ax, ay, bx, by, thin) { const o = [[ax, ay]], dx = Math.abs(bx - ax), dy = Math.abs(by - ay), sx = Math.sign(bx - ax), sy = Math.sign(by - ay); let x = ax, y = ay, e = dx - dy; while ((x !== bx || y !== by) && o.length < 1600) { const f = 2 * e; if (thin) { if (f > -dy) { e -= dy; x += sx; } if (f < dx) { e += dx; y += sy; } } else if (f + dy > dx - f || y === by) { e -= dy; x += sx; } else { e += dx; y += sy; } o.push([x, y]); } return o; }
export function ringTiles(cx, cy, r, thin) {
  if (r < 1) return [[cx, cy]]; const seen = new Map(), put = (x, y) => seen.set(x + "," + y, [x, y]); const n = Math.ceil(r * 16); let px = null, py = null;
  for (let i = 0; i <= n; i++) { const a = Math.PI * 2 * i / n, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (px !== null && !thin && x !== px && y !== py) put(Math.abs(Math.hypot(x - cx, py - cy) - r) < Math.abs(Math.hypot(px - cx, y - cy) - r) ? x : px, Math.abs(Math.hypot(x - cx, py - cy) - r) < Math.abs(Math.hypot(px - cx, y - cy) - r) ? py : y); put(x, y); px = x; py = y; }
  const o = [...seen.values()]; if (!thin) return o;
  /* drop the elbow where a step can be taken straight across, so that the ring is one piece thick */ const has = (x, y) => seen.has(x + "," + y); for (const [x, y] of o) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (has(x, y) && has(x + a, y) && has(x, y + b) && !has(x - a, y) && !has(x, y - b)) { seen.delete(x + "," + y); break; } return [...seen.values()];
}
export function squareTiles(ax, ay, bx, by) { const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), o = []; for (let x = x0; x <= x1; x++) o.push([x, y0]); for (let y = y0 + 1; y <= y1; y++) o.push([x1, y]); if (y1 > y0) for (let x = x1 - 1; x >= x0; x--) o.push([x, y1]); if (x1 > x0) for (let y = y1 - 1; y > y0; y--) o.push([x0, y]); return o; }
export function filledSquareTiles(ax, ay, bx, by) { const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), o = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o.push([x, y]); return o; }
/* PR #41: area pieces (quarry, farm, pasture, etc., where thin=false) fill the square (4x4=16); linear link pieces (walls, fences, palisades) keep the perimeter ring. */
export function shapeTilesForPiece(shape, a, b, thin) { const r = Math.min(70, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); if (shape === "line") return lineTiles(a[0], a[1], b[0], b[1], thin); if (shape === "ring") return ringTiles(a[0], a[1], r, false); return thin ? squareTiles(a[0], a[1], b[0], b[1]) : filledSquareTiles(a[0], a[1], b[0], b[1]); }

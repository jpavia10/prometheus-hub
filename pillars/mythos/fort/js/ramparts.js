/* Draws everything that runs: walls with their stairs, gates and towers, and the lighter runs (palisade, fence, hedge, aqueduct).
   The shape of a run comes from walls.js. This file decides what each piece shows: which side is open to a stair, where a higher wall
   ends above a lower one, how far a stair climbs. */
import { IDX, NAMES } from "./land.js"; import { WALL_H, TYPES } from "./pieces.js"; import { Lines, D8, HALF } from "./walls.js"; import { coreOf } from "./plan.js";
const WALL = IDX.wall, GATE = IDX.gate, TOWER = IDX.tower, STAIRS = IDX.stairs, PI = Math.PI, HP = PI / 2;
const wallish = (t) => t === WALL || t === GATE || t === TOWER, unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const O4 = [[0, 1], [1, 0], [0, -1], [-1, 0]]; /* a turn of 0-3; O4[i] is D8[2 * i] */

export class Ramparts {
  constructor(land) {
    const L = this.L = land, is = (n) => (x, y) => L.tile(x, y) === IDX[n], run = (n, ...more) => new Lines(is(n), (x, y) => { const t = L.tile(x, y); return t === IDX[n] || wallish(t) || more.includes(t); });
    this.wall = new Lines((x, y) => L.tile(x, y) === WALL, (x, y) => wallish(L.tile(x, y)));
    this.light = { palisade: run("palisade"), hedge: run("hedge"), fence: run("fence", IDX.hedge), aqueduct: run("aqueduct", IDX.cascade, IDX.watermill) };
  }
  clear() { this.wall.clear(); for (const f of Object.values(this.light)) f.clear(); }
  /* does a change here reach further than its own tile? */
  runs(x, y) { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = this.L.tile(x + a, y + b); if (wallish(t) || t === STAIRS || t === IDX.palisade || t === IDX.hedge || t === IDX.fence || t === IDX.aqueduct) return true; } return false; }
  ground(x, y) { return this.L.heightAt(x + .5, y + .5); }
  height(x, y) { const L = this.L, t = L.tile(x, y); if (t === WALL) return Math.max(1, L.stackAt(x, y)) * WALL_H; let m = 0; for (const i of this.wall.links(x, y)) { const X = x + D8[i][0], Y = y + D8[i][1]; if (L.tile(X, Y) === WALL) m = Math.max(m, L.stackAt(X, Y) * WALL_H); } return t === TOWER ? Math.max(3 * WALL_H, m + .74) + this.storeys(x, y) * WALL_H : Math.max(1, m + .32); } /* a tower stands high enough over its walls for a man to walk in at a door */
  /* floors he has added to a tower (its foot's plan) */
  storeys(x, y) { const p = this.L.plotAt(x, y), f = p && p.feet && p.feet.get((y - p.y0) * 750 + x - p.x0), K = f && f[5] && coreOf(f[5]); return K ? K.up : 0; }
  top(x, y) { return wallish(this.L.tile(x, y)) ? this.ground(x, y) + this.height(x, y) : -99; }

  /* ---------- stairs ---------- */
  /* the way a stair on the ground climbs, 0-3: as it was turned if a wall stands there, else to the nearest wall. A line of stairs is one flight */
  way(x, y) { const L = this.L, rot = L.plotAt(x, y) ? this.rotAt(x, y) : 0; const far = (k) => { for (let d = 1; d <= 9; d++) { const t = L.tile(x + O4[k][0] * d, y + O4[k][1] * d); if (t === STAIRS) continue; return wallish(t) ? d + (t === WALL ? 0 : .5) : 99; } return 99; }; let best = far(rot), k = rot; if (best > 90) for (let i = 0; i < 4; i++) { const d = far(i); if (d < best) { best = d; k = i; } } return { k, ahead: best > 90 ? -1 : Math.floor(best) - 1 }; }
  rotAt(x, y) { const p = this.L.plotAt(x, y); return p ? p.rot[(y - p.y0) * 750 + x - p.x0] & 3 : 0; }
  /* where a flight on the ground starts, how high this part of it is, and how long */
  flight(x, y) {
    const L = this.L, w = this.way(x, y), d = O4[w.k], g = this.ground(x, y), at = [x + .5 - d[0] * .5, y + .5 - d[1] * .5], yaw = Math.atan2(d[0], d[1]); if (w.ahead < 0) return { at, yaw, y: g, rise: WALL_H, len: 1, k: w.k, to: null };
    let b = 0; while (b < 8 && L.tile(x - d[0] * (b + 1), y - d[1] * (b + 1)) === STAIRS && this.way(x - d[0] * (b + 1), y - d[1] * (b + 1)).k === w.k) b++;
    const X = x + d[0] * (w.ahead + 1), Y = y + d[1] * (w.ahead + 1), foot = this.ground(x - d[0] * b, y - d[1] * b), head = L.tile(X, Y) === WALL ? this.top(X, Y) : this.ground(X, Y) + WALL_H, n = w.ahead + b + 1, R = Math.max(.1, head - foot - .012);
    return { at, yaw, y: foot + R * b / n, rise: R / n, len: w.ahead ? 1.001 : .5 + this.face(x, y, w.k), k: w.k, to: [X, Y], g, steps: n };
  }
  /* from the middle of a tile to the face of the wall next to it */
  face(x, y, k) { const d = O4[k], X = x + d[0], Y = y + d[1], W = this.wall; if (this.L.tile(X, Y) !== WALL) return .46; const n = W.node(X, Y); if (n.solid) return .52; if (n.links.length > 2) return 1 - (n.links.some((i) => i % 2) ? .56 : HALF) + .03; if (!n.links.length) return 1 - HALF + .03; const t = W.along(X, Y), N = [-t[1], t[0]], c = Math.abs(d[0] * N[0] + d[1] * N[1]); if (c < .4) return .62; const s = ((n.x - x - .5) * N[0] + (n.z - y - .5) * N[1]) / (d[0] * N[0] + d[1] * N[1]); return Math.max(.42, Math.min(1.35, s - HALF / c + .36 * Math.sqrt(1 - c * c) / c + .03)); }
  /* the stairs on the ground that arrive at this wall, as directions 0-3 */
  arrivals(x, y) { const o = []; for (let i = 0; i < 4; i++) { const X = x + O4[i][0], Y = y + O4[i][1]; if (this.L.tile(X, Y) === STAIRS) { const w = this.way(X, Y); if (w.k === (i + 2) % 4 && w.ahead === 0) o.push(i); } } return o; }
  /* the higher walls a stair on this wall could climb to */
  higher(x, y) { const m = this.top(x, y); return this.wall.links(x, y).filter((i) => { const X = x + D8[i][0], Y = y + D8[i][1]; return this.L.tile(X, Y) === WALL && this.top(X, Y) > m + .3; }); }
  /* a stair that stands on a wall: which neighbour it climbs to, from where to where, and how high */
  upstair(x, y) {
    const s = this.L.stepsAt(x, y); if (!s) return null; const W = this.wall, n = W.node(x, y), rot = s - 1, h = this.higher(x, y), i = h.includes(rot * 2) ? rot * 2 : h.length ? h[rot % h.length] : rot * 2, linked = n.links.includes(i), P = [n.x, n.z];
    const B = linked ? n.solid ? [P[0] + D8[i][0] * .5, P[1] + D8[i][1] * .5] : W.meet(x, y, i) : [P[0] + D8[i][0] * .5, P[1] + D8[i][1] * .5], u = unit(P[0] - B[0], P[1] - B[1]); let A = [P[0] + u[0] * .42, P[1] + u[1] * .42]; if (linked && n.links.length === 2 && !n.solid) A = W.meet(x, y, n.links[0] === i ? n.links[1] : n.links[0]);
    const dx = B[0] - A[0], dz = B[1] - A[1]; return { at: A, yaw: Math.atan2(dx, dz), len: Math.hypot(dx, dz) + .01, rise: h.length ? this.top(x + D8[i][0], y + D8[i][1]) - this.top(x, y) - .012 : WALL_H, i, to: h.length ? [x + D8[i][0], y + D8[i][1]] : null, choices: h.length };
  }

  /* ---------- drawing. S is the scene; out collects the instances ---------- */
  /* which of the four stones (models.js, GRADES): his walls by their level; every other town's are as they always were */
  grade(x, y) { const p = this.L.plotAt(x, y); return p && p.owner === "joseph" ? [0, 1, 0, 2, 3][Math.max(1, Math.min(4, p.level[(y - p.y0) * 750 + x - p.x0] || 1))] : 0; }
  drawWall(S, out, x, y, g, sd) {
    const L = this.L, K = this.grade(x, y), W = this.wall, n = W.node(x, y), H = this.height(x, y), top = g + H, P = [n.x, n.z], arr = this.arrivals(x, y), cap = (q, u, v) => S.seg(out, "wallCap:" + (v + K * 2) + ":p", q[0], g, q[1], Math.atan2(u[0], u[1]), H, 1, 0, 0);
    /* how this wall ends toward a neighbour: 0 it runs on, 1 a bare step, 2 closed by a battlement */ const step = (X, Y) => { const t = L.tile(X, Y); if (t !== WALL) return 0; const d = top - this.top(X, Y); if (d < .02) return 0; if (d < .4) return 1; const up = this.upstair(X, Y); return up && up.to && up.to[0] === x && up.to[1] === y ? 1 : 2; };
    if (n.solid) { S.piece(out, "wallTop:1:p", x + .5, g, y + .5, 0, H, sd); for (let i = 0; i < 4; i++) { const X = x + O4[i][0], Y = y + O4[i][1], t = L.tile(X, Y); let v = 1; if (t === WALL) { const s = step(X, Y); if (!s) { if (W.solid(X, Y)) continue; v = 2; } else v = s === 1 ? 2 : 1; } else if (wallish(t) || arr.includes(i)) v = 2; S.piece(out, "wallSide:" + (v + K * 2) + ":p", x + .5, g, y + .5, i * HP, H, sd); } }
    else if (!n.links.length) { const r = L.plotAt(x, y) ? this.rotAt(x, y) : 0, d = O4[r], side = [d[1], -d[0]]; let bits = 0, ends = 0; for (const i of arr) { const v = O4[i], a = v[0] * side[0] + v[1] * side[1], b = v[0] * d[0] + v[1] * d[1]; if (Math.abs(a) > .5) bits |= a > 0 ? 2 : 1; else ends |= b > 0 ? 2 : 1; } S.seg(out, "wallSeg:" + (1 + K * 8 + bits) + ":p", P[0] - d[0] * HALF, g, P[1] - d[1] * HALF, Math.atan2(d[0], d[1]), H, 2 * HALF, 0, 0); cap([P[0] + d[0] * HALF, P[1] + d[1] * HALF], d, ends & 2 ? 1 : 2); cap([P[0] - d[0] * HALF, P[1] - d[1] * HALF], [-d[0], -d[1]], ends & 1 ? 1 : 2); }
    else if (n.links.length <= 2) {
      const q = W.lengths(x, y); let open = 0; for (const s of q) { let bits = 0; for (const i of arr) { const v = [x + .5 + O4[i][0] - P[0], y + .5 + O4[i][1] - P[1]], a = v[0] * s.side[0] + v[1] * s.side[1], b = v[0] * s.s[0] + v[1] * s.s[1]; if (n.links.length === 1 && b > Math.abs(a)) open = 1; else bits |= a > 0 ? 2 : 1; } S.seg(out, "wallSeg:" + (1 + K * 8 + bits + (s.len < .72 ? 4 : 0)) + ":p", s.x, g, s.z, s.yaw, H, s.len, s.m0, s.m1); }
      for (const i of n.links) { const X = x + D8[i][0], Y = y + D8[i][1], s = step(X, Y); if (s) { const m = W.meet(x, y, i), o = W.node(X, Y); cap(m, unit(o.x - P[0], o.z - P[1]), s); } }
      if (n.links.length === 1) { const e = q[0], u = W.along(x, y); cap([e.x + e.s[0] * e.len, e.z + e.s[1] * e.len], u, open ? 1 : 2); }
    } else {
      const slant = n.links.some((i) => i % 2), R = slant ? .5 : HALF; if (slant) S.piece(out, "wallHub:" + (1 + K) + ":p", P[0], g, P[1], PI / 14, H, sd); else S.seg(out, "wallSeg:" + (4 + K * 8) + ":p", P[0], g, P[1] - HALF, 0, H, 2 * HALF, 0, 0);
      for (const i of n.links) { const m = W.meet(x, y, i), u = unit(m[0] - P[0], m[1] - P[1]), len = Math.hypot(m[0] - P[0], m[1] - P[1]) - R; if (!slant) cap([P[0] + u[0] * R, P[1] + u[1] * R], u, 1); if (len > .03) S.seg(out, "wallSeg:" + (5 + K * 8) + ":p", P[0] + u[0] * R, g, P[1] + u[1] * R, Math.atan2(u[0], u[1]), H, len, 0, 0); const s = step(x + D8[i][0], y + D8[i][1]); if (s) cap(m, u, s); }
      if (!slant) for (let i = 0; i < 4; i++) if (!n.links.includes(i * 2)) cap([P[0] + O4[i][0] * R, P[1] + O4[i][1] * R], O4[i], arr.includes(i) ? 1 : 2);
    }
    const up = this.upstair(x, y); if (up) S.seg(out, "stairs:2:p", up.at[0], top, up.at[1], up.yaw, up.rise, up.len, 0, 0);
  }
  drawStairs(S, out, x, y) { const f = this.flight(x, y); S.seg(out, "stairs:1:p", f.at[0], f.y, f.at[1], f.yaw, f.rise, f.len, 0, 0); if (f.to && f.y > f.g + .3) S.seg(out, "stairFoot:1:p", f.at[0], f.g, f.at[1], f.yaw, f.y - f.g, 1, 0, 0); }
  /* gates and towers stand square to the wall that runs through them. A gate's own wall lies along its x */
  yaw(x, y, rot, quarter) { const W = this.wall, l = W.links(x, y); if (l.length === 2 && Math.abs(((l[1] - l[0] + 8) % 8) - 4) < 2) { const a = W.node(x + D8[l[0]][0], y + D8[l[0]][1]), b = W.node(x + D8[l[1]][0], y + D8[l[1]][1]); let [dx, dz] = unit(b.x - a.x, b.z - a.z); if (dx < -1e-6 || Math.abs(dx) < 1e-6 && dz > 0) { dx = -dx; dz = -dz; } const r = Math.atan2(-dz, dx); return quarter ? r - Math.round(r / HP) * HP : r; } if (quarter) return 0; let ax = 0, az = 0; for (const i of l) { ax += Math.abs(D8[i][0]); az += Math.abs(D8[i][1]); } return ax === az ? rot * HP : ax > az ? 0 : HP; }
  /* the doors of a tower (Joseph, 23 Dec 2026: "when a wall meets a tower at the level the soldier is walking, there should be a door ... variable based on where the wall or ground intersects").
     One on every side a wall comes to, at the height of that wall's walk; and one at the foot, on a side with no wall, towards a road if there is one, else towards the middle of the town.
     -> [{ side 0-3 of the tower's own faces, along, y over the tower's ground, to: the tile it opens on, foot }] */
  doors(x, y) {
    const L = this.L, W = this.wall, g = this.ground(x, y), H = this.height(x, y), yaw = this.yaw(x, y, 0, true), o = [], used = new Set(), tight = new Set(), c = [x + .5, y + .5], face = (dx, dz) => { let best = 0, bv = -9; for (let s = 0; s < 4; s++) { const a = yaw + s * HP, v = Math.sin(a) * dx + Math.cos(a) * dz; if (v > bv) { bv = v; best = s; } } const a = yaw + best * HP; return [best, Math.cos(a) * dx - Math.sin(a) * dz]; };
    for (const i of W.links(x, y)) { const X = x + D8[i][0], Y = y + D8[i][1], t = L.tile(X, Y); const n = W.node(X, Y), u = unit(n.x - c[0], n.z - c[1]), [side, along] = face(u[0], u[1]); used.add(side); if (i % 2) for (const q of [i - 1, (i + 1) % 8]) tight.add(face(D8[q][0], D8[q][1])[0]); if (t !== WALL) continue; const h = this.top(X, Y) - g; if (h < .1 || h > H - .32 - .28) continue; o.push({ side, along: Math.max(-.34, Math.min(.34, along * .56)), y: h, to: [X, Y], foot: false }); }
    const p = L.plotAt(x, y), mid = p && p.used ? [(p.used[0] + p.used[2]) / 2 + .5, (p.used[1] + p.used[3]) / 2 + .5] : c, m = unit(mid[0] - c[0] + 1e-4, mid[1] - c[1]); let best = null, bv = -9; for (let i = 0; i < 4; i++) { const [side] = face(O4[i][0], O4[i][1]); if (used.has(side)) continue; const X = x + O4[i][0], Y = y + O4[i][1], t = L.tile(X, Y); if (wallish(t) || t && !this.free(t)) continue; const v = (this.road(t) ? 3 : 0) - (tight.has(side) ? 2 : 0) + O4[i][0] * m[0] + O4[i][1] * m[1]; if (v > bv) { bv = v; best = { side, along: 0, y: Math.max(-.25, Math.min(.25, L.heightAt(c[0] + O4[i][0] * .72, c[1] + O4[i][1] * .72) - g)), to: [X, Y], foot: true }; } } if (best) o.push(best); return o;
  }
  free(t) { const n = NAMES[t - 1], T = TYPES[n]; return !!T && !!T.surface && !T.water; }
  road(t) { return t === IDX.road || t === IDX.street || t === IDX.plaza || t === IDX.bridge; }
  /* a post on every tile and an arm toward every neighbour it holds */
  drawLight(S, out, name, lv, x, y, g, sd, rot) { const F = this.light[name], n = F.node(x, y), a = F.along(x, y), arm = (dx, dz, len) => S.seg(out, name + "Arm:" + lv + ":p", n.x, g, n.z, Math.atan2(dx, dz), 0, len / .5, 0, 0); S.piece(out, name + "Post:" + lv + ":p", n.x, g, n.z, a ? Math.atan2(a[0], a[1]) : 0, 0, sd); if (!n.links.length) { for (const i of [rot, (rot + 2) % 4]) arm(O4[i][0], O4[i][1], .5); return; } for (const i of n.links) { const X = x + D8[i][0], Y = y + D8[i][1]; let m; if (F.own(X, Y)) m = F.meet(x, y, i); else { const q = wallish(this.L.tile(X, Y)) ? this.wall.node(X, Y) : { x: X + .5, z: Y + .5 }, u = unit(n.x - q.x, n.z - q.z); m = [q.x + u[0] * .34, q.z + u[1] * .34]; } arm(m[0] - n.x, m[1] - n.z, Math.hypot(m[0] - n.x, m[1] - n.z)); } }
  /* level stretches on top of the walls where a guard can walk: from x z, to x z, height */
  beats(p) { const o = [], W = this.wall, L = this.L; if (!p.used) return o; const [x0, y0, x1, y1] = p.used, done = new Set(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (L.tile(x, y) !== WALL || done.has(x + "," + y)) continue; const l = W.links(x, y); if (l.length !== 2) continue; const h = this.top(x, y), a = W.node(x, y), pts = [[a.x, a.z]]; let c = [x + D8[l[1]][0], y + D8[l[1]][1], l[1]], keep = [[x, y]], end = null; for (let k = 0; k < 16 && c; k++) { if (L.tile(c[0], c[1]) !== WALL || L.stepsAt(c[0], c[1]) || Math.abs(this.top(c[0], c[1]) - h) > .05 || done.has(c[0] + "," + c[1])) break; const n = W.node(c[0], c[1]), dx = n.x - a.x, dz = n.z - a.z, D = Math.hypot(dx, dz) || 1; if (pts.some((q) => Math.abs((q[0] - a.x) * dz - (q[1] - a.z) * dx) / D > .15)) break; pts.push([n.x, n.z]); keep.push([c[0], c[1]]); end = n; c = W.next(...c); } if (end && pts.length >= 4) { for (const k of keep) done.add(k.join()); o.push([a.x, a.z, end.x, end.z, h]); } } return o; }
}

/* How Lord Joseph gets about in the street and in the houses (Joseph, 30 Dec 2026: walking, turning, doors and stairs "should feel like entering an inn in World of Warcraft: no sticking on corners, the door opens before he reaches it, and the camera never
   goes through a wall"). Sums only: stroll.js asks where he comes to, indoors.js which door opens, both ask where the camera may be. Nothing here knows of a house or a town: they are told as a function free(x, y), may the middle of a man be there */
const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* one small step; how far to the side he will go round a corner, a post or a door's edge by himself; how fast he goes meanwhile, of his own pace */
export const PACE = .02, ROUND = .17, ASIDE = .75;
const FAN = [.3, .6, .9, 1.2];
/* From x, y pushed along dx, dy (one long), `way` far: [x, y, how far he came]. Straight on; along the wall that is in the way (ax: which way the walls run, the cosine and sine of the house's turn); round what is round or slanting; and where he runs into
   the edge of something he could pass a hand's breadth further on, a door's jamb above all, he goes past it as anybody would. mind: what he remembers from one step to the next, so that he goes round a thing on one side and doesn't dither before it */
export function go(x, y, dx, dy, way, free, ax = [1, 0], mind = {}) {
  if (mind.to && mind.dx * dx + mind.dy * dy < .85) mind.to = null; let left = way, came = 0; const [c, s] = ax, a = dx * c + dy * s, b = -dx * s + dy * c, along = Math.abs(a) >= Math.abs(b) ? [[a, 0], [0, b]] : [[0, b], [a, 0]];
  while (left > 1e-6) {
    const p = Math.min(PACE, left); left -= p; if (free(x + dx * p, y + dy * p)) { x += dx * p; y += dy * p; came += p; if (mind.to && (mind.left -= p) < 0) mind.to = null; continue; }
    /* already on his way round something */ if (mind.to) { const [u, v] = mind.to; if (free(x + u * p, y + v * p) && (mind.far -= p) > 0) { x += u * p; y += v * p; came += p * hyp(u, v); mind.left = .05; continue; } mind.to = null; }
    let to = null, round = false; for (const [i, j] of along) { const n = Math.abs(i + j); if (n < .26) continue; const u = i * c - j * s, v = i * s + j * c; if (free(x + u * p, y + v * p) && free(x + u / n * PACE, y + v / n * PACE)) { to = [u, v]; break; } }
    if (!to) round = !!(to = past(x, y, dx, dy, free)); if (!to) for (const f of FAN) { for (const g of [f, -f]) { const k = Math.cos(g), l = Math.sin(g), u = dx * k - dy * l, v = dx * l + dy * k; if (free(x + u * PACE, y + v * PACE)) { to = [u * k, v * k]; break; } } if (to) break; }
    if (!to || !free(x + to[0] * p, y + to[1] * p)) break; x += to[0] * p; y += to[1] * p; came += p * hyp(...to); if (round) { mind.to = to; mind.dx = dx; mind.dy = dy; mind.left = .05; mind.far = ROUND * 1.4; }
  }
  return [x, y, came];
}
/* the side on which there is a way past what stands before him, no more than ROUND off: where he can go sideways to it and then on. The nearer one, and of two alike the one he leans to */
export function past(x, y, dx, dy, free) {
  const R = PACE, open = (o) => { for (let d = R; d <= .09; d += R) if (!free(x - dy * o + dx * d, y + dx * o + dy * d)) return false; return true; }; const ok = [true, true];
  for (let o = R * .5; o <= ROUND; o += R * .5) for (const i of [0, 1]) { const q = i ? -o : o; if (!ok[i]) continue; if (!free(x - dy * q, y + dx * q)) { ok[i] = false; continue; } if (open(q)) { const t = i ? -ASIDE : ASIDE; return [-dy * t, dx * t]; } } return null;
}
/* his speed comes and goes like a man's, not like a switch: v now, to: what he is pushed to */
export const gather = (v, to, dt) => (to > v ? Math.min(to, v + dt * 5.5) : Math.max(to, v - dt * 9));
/* A door opens in time for whoever comes to it. dx, dz: from him to the door; vx, vz: how he moves, in tiles a second. SWING: how long it takes. True: open it, false: let it fall shut, null: leave it */
export const SWING = .38, AT = .34, SOON = .95, MISS = .30;
export function wants(dx, dz, vx, vz) { const n = hyp(dx, dz), v = hyp(vx, vz); if (n < AT) return true; if (v > .12) { const on = (dx * vx + dz * vz) / v, off = Math.abs(dx * vz - dz * vx) / v; if (on > 0 && off < MISS && on < AT + v * SOON) return true; } return n > .95 ? false : null; }
/* Where the camera is: from his head, at x, y, back along bx, by for `want`, and aside by `side` to his right (rx, ry). clear(x, y): is there room for it. Never farther than the last place from which every place to his head had room, so there is never a wall
   between it and him. Gives how much of the way it may go, 0 (his own eyes) to 1 */
export function room(x, y, bx, by, want, rx, ry, side, clear) { const X = bx * want + rx * side, Y = by * want + ry * side, n = Math.ceil(hyp(X, Y) / .018); for (let i = 1; i <= n; i++) if (!clear(x + X * i / n, y + Y * i / n)) return Math.max(0, i - 1.5) / n; return 1; }
/* how near a wall it may come; eye.js draws from half as near on, so nothing of the wall is cut away before it */
export const EYE_ROOM = .028, FIRST = .017;
/* How far it is behind him in this picture. was: in the last one; most: how far it may be (room); soon: how far it could be if he turned a little, the nearest of those (LOOK). Before something comes between them it draws in evenly, so that it hardly ever has to jump; when it must, it does, at once; and it goes back again slowly */
export const LOOK = [[.22, .07], [.45, .20], [.70, .38]];
export function ease(was, most, dt, soon = most) { const to = Math.min(most, soon); if (was === undefined) return to; return Math.min(most, was + (to - was) * Math.min(1, dt * (to < was ? 7 : 3))); }

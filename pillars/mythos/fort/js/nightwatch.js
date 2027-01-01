/* After dark the watch goes about with lanterns in the hand (Joseph, 31 Dec 2026, on the sun and moon switch: "lanterns/guards/night behavior"). Whoever walks a beat has
   one, and of those who stand about every third. It is only what is seen: nobody fights, walks or sees any differently for it. Every light has a place in the world (glow.js). */
import { RIGS } from "./traffic.js";
import { U } from "./realm.js";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (v) => (v = clamp(v, 0, 1), v * v * (3 - 2 * v));
export const MOST = 40; /* so many at once, the nearest to the middle of his screen */
/* who carries one: his own people under arms, outdoors, on their feet */
export const carries = (m) => { const k = U[m.u]; return !!k && !m.side && m.hp > 0 && !m.inn && !m.up && !k.horse && !k.lord && !k.art && m.u !== "lamp" && (!!m.beat || m.id % 3 === 0); };
/* a horn lantern in an iron frame, its foot at nought */
RIGS.watch_lantern = (B) => { const I = { c: "#9a7633", ao: 1 }, r = .034; B.box(0, 0, 0, r * 2.3, .012, r * 2.3, I); for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(x * r, .010, z * r, .008, .088, .008, I); B.box(0, .096, 0, r * 2.3, .012, r * 2.3, I); B.box(0, .108, 0, r * 1.2, .020, r * 1.2, I); B.box(0, .012, 0, r * 1.5, .084, r * 1.5, { c: "#ffcf7a", ao: 1 }); };
const WARM = [1, .66, .28], HOT = [1, .84, .50];
export function nightwatch(G, R, T) {
  const S = G.S, dark = ease((S.U.uGlowy.value - .35) / .4); if (dark <= .01 || !R.men || R.free) return; const near = [], x0 = S.cam.x, y0 = S.cam.y, far = 1400 / S.cam.z + 6;
  for (const m of R.men) { if (!carries(m) || m.rx === undefined) continue; const d = Math.hypot(m.rx - x0, m.ry - y0); if (d < far) near.push([d, m]); } if (near.length > MOST) { near.sort((a, b) => a[0] - b[0]); near.length = MOST; }
  const k = G.z = .262 * clamp(36 / S.cam.z, 1, 1.4), t = S.time, V = S.U.uViewDir.value; for (const [, m] of near) { const sd = m.sd ?? (m.id * .618) % 1, sway = .012 * Math.sin(t * 4.4 + sd * 40), [x, y, z] = G.on(m, -.21, .44, .15 + sway), f = .92 + .08 * Math.sin(t * 8.3 + sd * 50) * Math.sin(t * 4.7 + sd * 9); if (S.cam.z > 54) T.push(T.kit("watch_lantern"), [x, y, z, (m.rw ?? m.yaw) || 0], [0, sd, 0, k]); /* every glow is moved toward the eye as far as it is wide, or the ground would cut it off in a line */ const near = (size, h) => [x + V.x * size, h + V.y * size, z + V.z * size], c = y + .055 * k, foot = m.rh !== undefined ? m.rh + .02 : y - .4 * k; G.spark(near(.12 * k, c), .24 * k, HOT, dark * f); G.spark(near(.85 * k, c), .78 * k, WARM, .46 * dark * f); /* and what it throws on the ground about his feet */ G.spark(near(2.2 * k, foot), 2.1 * k, WARM, .17 * dark * f); G.light(x, y, z, 2.1, WARM, 1.15 * dark * f); }
}

/* After dark the watch goes about with lanterns at the belt (Joseph, 31 Dec 2026, on the sun and moon switch: "lanterns/guards/night behavior"). Whoever walks a beat has
   one, and of those who stand about every third. It is only what is seen: nobody fights, walks or sees any differently for it. Every light has a place in the world (glow.js). */
import { RIGS } from "./traffic.js";
import { U } from "./realm.js";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (v) => (v = clamp(v, 0, 1), v * v * (3 - 2 * v));
export const MOST = 40; /* so many at once, the nearest to the middle of his screen */
/* who carries one: his own people under arms, outdoors, on their feet */
export const carries = (m) => { const k = U[m.u]; return !!k && !m.side && m.hp > 0 && !m.inn && !m.up && !k.horse && !k.lord && !k.art && m.u !== "lamp" && (!!m.beat || m.id % 3 === 0); };
/* a horn lantern in an iron frame, its foot at nought */
RIGS.belt_lantern = (B) => { const I = { c: "#3a3128", ao: 1 }, r = .034; B.box(0, 0, 0, r * 2.3, .012, r * 2.3, I); for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(x * r, .010, z * r, .008, .088, .008, I); B.box(0, .096, 0, r * 2.3, .012, r * 2.3, I); B.box(0, .108, 0, r * 1.2, .020, r * 1.2, I); B.box(0, .012, 0, r * 1.5, .084, r * 1.5, { c: "#ffcf7a", ao: 1 }); };
const WARM = [1, .66, .28], HOT = [1, .84, .50];
export function nightwatch(G, R, T) {
  const S = G.S, dark = ease((S.U.uGlowy.value - .35) / .4); if (dark <= .01 || !R.men || R.free) return; const near = [], x0 = S.cam.x, y0 = S.cam.y, far = 1400 / S.cam.z + 6;
  for (const m of R.men) { if (!carries(m) || m.rx === undefined) continue; const d = Math.hypot(m.rx - x0, m.ry - y0); if (d < far) near.push([d, m]); } if (near.length > MOST) { near.sort((a, b) => a[0] - b[0]); near.length = MOST; }
  const k = G.z = .262 * clamp(36 / S.cam.z, 1, 1.4), t = S.time; for (const [, m] of near) { const sd = m.sd ?? (m.id * .618) % 1, sway = .012 * Math.sin(t * 4.4 + sd * 40), [x, y, z] = G.on(m, -.165, .40, .03 + sway), f = .92 + .08 * Math.sin(t * 8.3 + sd * 50) * Math.sin(t * 4.7 + sd * 9); if (S.cam.z > 20) T.push(T.kit("belt_lantern"), [x, y, z, (m.rw ?? m.yaw) || 0], [0, sd, 0, k], [1, 1, 1, 0]); const p = [x, y + .055 * k, z]; G.spark(p, .15 * k, HOT, .95 * dark * f); G.spark(p, .62 * k, WARM, .30 * dark * f); G.light(x, y, z, 1.35, WARM, .62 * dark * f); }
}

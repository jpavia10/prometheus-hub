/* The people of every town, seen close: they walk the streets, stand guard on the walls and work where the work is. Joseph's soldiers are in
   army.js; these are only for the eye. Nobody is simulated: where each one is comes from the clock, exactly as the small figures did that
   are drawn from further away (PARTS.folk in models.js), so nobody jumps as he zooms in. */
import { plotOf } from "./pieces.js"; import { NAMES, PLOT, hash2 } from "./land.js";
const PI = Math.PI, fr = (v) => v - Math.floor(v), NEAR = 13, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* linear colours of everyday cloth, and each town's own for its guards */
const CLOTH = [[.16, .055, .035], [.045, .085, .13], [.20, .135, .045], [.075, .10, .045], [.21, .18, .13], [.085, .045, .10], [.12, .075, .04], [.06, .10, .095]];
const LIVERY = { joseph: [.25, .03, .026], sebastian: [.03, .09, .26], claude: [.32, .10, .025], chatgpt: [.03, .17, .10], gemini: [.13, .07, .30], grok: [.16, .16, .17] };
/* who is at work in a building's own ground: x and z in its model (front to +z), the way they face, what they do, who, and with what.
   act: 0 stand, 3 strike down (axe, pick), 4 hammer, 5 hoe or scrub, 7 fence, 8 shoot, 10 sit, 11 call and wave */
const S = 0, N = PI, E = PI / 2, W = -PI / 2;
export const WORK = {
  barracks: [[-.35, .30, E, 7, "sword", "swordg", "shield"], [-.05, .30, W, 7, "sword", "swordg", "shield"], [.55, .62, E, 7, "spear", "swordg", "shield"], [.86, .62, W, 7, "sword", "swordg", "shield"], [.25, .92, N, 11, "sword"], [-.45, .95, E, 0, "spear", "spearg"], [1.45, .25, W, 0, "spear", "spearg"]],
  range: [[-1.2, .08, S, 8, "bow", "bowg"], [-.45, .02, S, 8, "bow", "bowg"], [.4, .06, S, 8, "bow", "bowg"], [1.15, .02, S, 8, "bow", "bowg"], [0, -.3, S, 0, "bearded"]],
  stable: [[.5, .45, W, 5, "man"], [-.6, .55, E, 0, "farmer"]],
  lumber: [[-1.1, .5, E, 3, "man", "axe"], [.15, .62, W, 3, "bearded", "axe"], [.75, .5, N, 5, "man"]],
  mine: [[-.7, .35, N, 3, "man", "pick"], [.65, .3, N + .4, 3, "bearded", "pick"], [.1, .85, E, 5, "man"]],
  forge: [[.5, .1, N, 4, "bearded", "hammer"], [.05, .62, E, 0, "man"]],
  market: [[-.95, 1.22, E, 0, "woman"], [-.72, 1.25, W, 11, "man"], [-.1, 1.28, N, 0, "farmer"], [.12, 1.2, N, 0, "woman"], [.62, 1.3, N + .5, 0, "man", "carrysack"], [1.15, .95, W, 0, "bearded"], [1.22, .2, S, 0, "woman"], [-1.25, .1, N, 0, "man"], [.36, 1.02, N, 11, "bearded"]],
  tavern: [[-.66, .28, S, 10, "man"], [-.3, .40, S, 10, "bearded"], [.05, .64, S, 10, "farmer"], [-.45, .82, N, 0, "woman"]],
  inn: [[-.6, .35, E, 0, "man"], [-.35, .35, W, 11, "woman"]],
  workshop: [[-.6, .28, S, 4, "man", "hammer"], [.3, .45, E, 5, "bearded"]],
  granary: [[-.3, .6, N, 5, "farmer"], [.4, .7, W, 0, "man"]], warehouse: [[-.7, .62, E, 5, "man"], [.5, .7, W, 0, "bearded"]],
  school: [[-.5, .5, E, 11, "mage"], [-.15, .42, W, 10, "man"], [-.05, .62, W, 10, "woman"], [.1, .48, W, 10, "man"]],
  chapel: [[-.7, .62, E, 0, "woman"], [-.45, .66, W, 0, "man"]], healer: [[-.3, .6, E, 0, "mage"], [0, .6, W, 0, "woman"]],
  townhall: [[-.8, 1.0, E, 0, "mage"], [-.5, 1.05, W, 11, "man"], [.9, 1.2, W, 0, "woman"], [1.6, 1.45, N, 0, "spear", "spearg"], [-1.6, 1.45, N, 0, "spear", "spearg"]],
  library: [[-.5, 1.05, E, 0, "mage"], [-.2, 1.1, W, 0, "man"]], theater: [[-.4, .35, S, 11, "mage"], [.35, .3, W, 7, "sword", "swordg"], [.65, .3, E, 7, "knight", "swordg"]],
  keep: [[-.55, 2.95, S, 0, "spear", "spearg"], [.55, 2.95, S, 0, "spear", "spearg"], [-1.2, 1.7, E, 7, "sword", "swordg", "shield"], [-.85, 1.7, W, 7, "sword", "swordg", "shield"], [1.3, 1.9, N, 0, "knight"]],
  windmill: [[.5, .6, W, 5, "farmer"]], brewery: [[-.6, .55, E, 5, "bearded"], [.3, .6, W, 0, "woman"]], bank: [[-.3, .72, S, 0, "spear", "spearg"], [.3, .72, S, 0, "spear", "spearg"]], embassy: [[-.35, 1.1, S, 0, "spear", "spearg"], [.35, 1.1, S, 0, "spear", "spearg"]]
};
/* and on open tiles: one here and there */
const FIELD = { farm: [.17, 5, "farmer", "hoe"], orchard: [.05, 11, "woman"], vineyard: [.07, 5, "woman"], lavender: [.05, 5, "woman"], quarry: [.24, 3, "man", "pick"], garden: [.05, 5, "woman"], pasture: [.012, 0, "farmer", "staff"], plaza: [.075, 0, "woman"], stall: [.9, 0, "bearded"] };
const QUARRY = NAMES.indexOf("quarry") + 1, PLAZA = NAMES.indexOf("plaza") + 1;
export class Crowd {
  constructor(S, L) { this.S = S; this.L = L; this.spots = []; this.seen = null; }
  owner(x, y) { const p = plotOf(this.L.plots, x, y); return p ? p.owner : "joseph"; }
  /* who works where, over what is on the screen: only when the view has moved */
  look() {
    const V = this.S, L = this.L, c = V.cam, o = this.spots = []; if (c.z < 19) return;
    for (const [k, b] of V.batches) { if (!k.startsWith("big_") || !b.list.n) continue; const crew = WORK[k.slice(4, k.indexOf(":"))]; if (!crew) continue; const A = b.list.A; for (let i = 0; i < b.list.n; i++) { const q = i * 4, x = A[q], y = A[q + 1], z = A[q + 2], a = A[q + 3], C = Math.cos(a), D = Math.sin(a); crew.forEach((w, j) => { const sd = hash2(x * 2 | 0, z * 2 | 0, 90 + j); o.push([x + C * w[0] + D * w[1], y + .027, z - D * w[0] + C * w[1], a + w[2], w[3], w[4], w.slice(5), sd]); }); } }
    const hw = V.hw * 1.05, hd = V.hd * 1.1, R = V.right, F = V.fwd, r = hw + hd; for (const p of L.plots) { const x0 = Math.max(p.x0, Math.floor(c.x - r)), x1 = Math.min(p.x0 + PLOT - 1, Math.ceil(c.x + r)), y0 = Math.max(p.y0, Math.floor(c.y - r)), y1 = Math.min(p.y0 + PLOT - 1, Math.ceil(c.y + r)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = p.type[(y - p.y0) * PLOT + x - p.x0]; if (!t) continue; const f = FIELD[NAMES[t - 1]]; if (!f) continue; const s = hash2(x, y, 88); if (s > f[0]) continue; const a = (x - c.x) * R[0] + (y - c.y) * R[2], b = (x - c.x) * F[0] + (y - c.y) * F[2]; if (Math.abs(a) > hw || Math.abs(b) > hd + 2) continue; if (p.part && p.part[(y - p.y0) * PLOT + x - p.x0]) continue; const tight = t === QUARRY, X = x + (tight ? .06 : .25 + .5 * hash2(x, y, 86)), Y = y + (tight ? .94 : .25 + .5 * hash2(x, y, 87)); const a0 = hash2(x, y, 85) * 2 * PI, h = L.heightAt(X, Y); o.push([X, h, Y, a0, f[1], f[2], f.slice(3), s / f[0]]); if (t === PLAZA) { const n = s / f[0] < .35 ? 2 : 1; for (let k = 0; k < n; k++) { const b = a0 + (n > 1 ? (k ? .75 : -.75) : 0), r = .2; /* someone to talk to, face to face */ o.push([X + Math.sin(b) * r, h, Y + Math.cos(b) * r, b + PI, k || s / f[0] > .7 ? 11 : 0, k ? "farmer" : "man", [], fr(s / f[0] + .31 + k * .27)]); } } } }
  }
  draw(T, K, big) {
    const V = this.S, z = V.cam.z, on = z > NEAR, B = V.B; for (const k of ["folk", "guard"]) for (const m of B[k].meshes) m.visible = !on && B[k].list.n > 0; if (!on) { this.n = 0; return; }
    const t = V.U.uTime.value, night = clamp(V.sky?.glow ?? 0, 0, 1), awake = 1 - .72 * night, shown = (p) => p[0] > -14 && p[1] > -14 && p[0] < V.w + 14 && p[1] < V.h + 26, size = K * big; let n = 0; const put = (who, x, y, h, a, act, ph, sd, col, gear, k = 1) => { const A = [x, h, y, a], b = [act, ph, sd, size * k * (.94 + .1 * sd)], C = [...col, 0]; T.push(T.crew(who), A, b, C); if (gear) for (const g of gear) T.push(T.crew(g), A, b, C); T.push(T.under, [x, h, y, .095 * big * k], [.3, 0, 0, 0]); n++; };
    for (const kind of ["folk", "guard"]) { const l = B[kind].list, A = l.A, Q = l.B; for (let e = 0; e < l.n * (kind === "folk" ? 3 : 1); e++) { const i = Math.floor(e / (kind === "folk" ? 3 : 1)), q = i * 4, more = e - i * (kind === "folk" ? 3 : 1), sd = more ? fr(Q[q + 1] + more * .3719) : Q[q + 1]; /* close up there are three for each one seen from afar */ if (kind === "folk" && fr(sd * 91.7) > awake) continue; const x0 = A[q], y0 = A[q + 1], dx = A[q + 2] - x0, dy = A[q + 3] - y0, len = Math.hypot(dx, dy) || .1, u = t * Q[q + 3] / Math.max(len, .1) + sd * 7; let k = fr(u * .5) * 2; const back = k >= 1 ? -1 : 1; if (back < 0) k = 2 - k; const ux = dx / len * back, uy = dy / len * back, side = (fr(sd * 13) - .5) * .5 * (kind === "folk" ? 1 : .5), x = x0 + dx * k - uy * side, y = y0 + dy * k + ux * side, h = Q[q]; if (!shown(V.project(x, h, y))) continue; const s2 = fr(sd * 57.3), a = Math.atan2(ux, uy), ph = k * len * 26 * back;
      if (kind === "guard") put("spear", x, y, h, a, 1, ph, sd, LIVERY[this.owner(x, y)] || LIVERY.grok, ["spearg", "shield"]); else { const who = s2 < .40 ? "man" : s2 < .72 ? "woman" : s2 < .84 ? "farmer" : s2 < .96 ? "bearded" : "mage", load = who !== "woman" && who !== "mage" && fr(sd * 31.1) < .13; put(who, x, y, h, a, load ? 6 : 1, ph, sd, CLOTH[Math.floor(fr(sd * 23.9) * CLOTH.length)], load ? [fr(sd * 77) < .5 ? "carrysack" : "carrylog"] : null, fr(sd * 19.3) < .09 ? .66 : 1); } } }
    if (this.seen !== V.gathered) { this.seen = V.gathered; this.look(); }
    const quick = night > .6; for (const [x, h, y, a, act, who, gear, sd] of this.spots) { const guard = who === "spear" && act === 0; if (quick && !guard && who !== "man") continue; if (!shown(V.project(x, h, y))) continue; let c = act, ph = t * (act === 3 ? 3.3 : act === 4 ? 6.5 : act === 5 ? 2.4 : 2.1) + sd * 40; if (act === 7) { const q = fr(t / 1.5 + sd * 3); c = q < .62 ? 7 : 0; ph = q / .62; } else if (act === 8) { const q = fr(t / 3.1 + sd * 5); c = q < .55 ? 8 : 0; ph = q / .55; } else if (act === 11) { const q = fr(t / 7 + sd); c = q < .45 ? 11 : 0; } const col = ["sword", "spear", "bow", "knight"].includes(who) ? LIVERY[this.owner(x, y)] || LIVERY.grok : CLOTH[Math.floor(fr(sd * 23.9 + x * 3.7) * CLOTH.length)]; put(who, x, y, h, a, c, ph, sd, col, gear); }
    this.n = n;
  }
}

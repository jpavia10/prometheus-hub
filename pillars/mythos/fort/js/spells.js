/* What the mages can do (Joseph, 23 Dec 2026: "increase the growth speed of a forest for a certain region with a cool animation"). This is the first; rain and lightning are in skies.js. From the top of the mages' tower a light goes over and into the ground;
   roots of it run out under the wood, and where they pass every stump and sapling comes up to a whole tree. Only what was felled comes back: a wood is never put where none was. It costs by the tree, so foresters are still
   worth having. No drawing here: quicken.js shows it. */
import { Skies } from "./skies.js";
const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* how far it reaches from the place he chose, by the tower's level, in tiles; what one tree costs; seconds of light on its way, and seconds the roots take to the edge */
export const REACHES = [0, 7, 8.5, 10, 12, 14], TOLL = { gold: 5, candles: .2 }, FLIGHT = 1.7, SPREAD = 5.2, AFTER = 5.2, /* and how long after the light has passed a tree comes up */ LAG = 1.15;
export class Spells {
  constructor(R) { this.R = R; this.on = null; this.aim = null; this.sky = new Skies(this); R.spells = this; }
  /* his best tower with somebody in it; under a scaffold it is no use */
  tower() { const R = this.R, T = (R.w ? R.w.town() : []).filter((b) => b.type === "magetower" && !(R.works && R.works[b.id] && R.works[b.id].k === "up")); return T.sort((a, b) => (b.level || 1) - (a.level || 1))[0] || null; }
  reach(b = this.tower()) { return b ? REACHES[clamp(b.level || 1, 1, 5)] : 0; }
  /* what stands about a place and what would come up */
  look(x, y, r = this.reach() || REACHES[1], now = Date.now()) { const W = this.R.fellers && this.R.fellers.W, o = { x, y, r, stand: 0, young: 0, stumps: 0, wake: [] }; if (!W) return o; for (const t of W.near(x, y, r, now, true)) { if (t.k === "shrub") continue; if (!W.cut.has(t.key)) { o.stand++; continue; } if (t.g > 0) o.young++; else o.stumps++; o.wake.push(t); } o.price = this.price(o.wake.length); return o; }
  price(n) { if (this.R.free || !n) return {}; const o = {}; for (const g in TOLL) o[g] = Math.max(1, Math.ceil(TOLL[g] * n)); return o; }
  /* where it would do the most, among the places that have been cut */
  best() { const W = this.R.fellers && this.R.fellers.W, r = this.reach(); if (!W || !r) return null; const L = []; for (const k of W.cut.keys()) { const t = W.tree(k); if (t && t.k !== "shrub") L.push(t); } let at = null, most = 0; const step = Math.max(1, Math.floor(L.length / 160)); for (let i = 0; i < L.length; i += step) { let n = 0; for (const q of L) if (hyp(q.x - L[i].x, q.y - L[i].y) <= r) n++; if (n > most) { most = n; at = { x: L[i].x, y: L[i].y, n }; } } return at; }
  /* why it can't be done, or "" when it can */
  why(q, has) { const b = this.tower(); if (!b) return "tower"; if (this.on || this.sky.on) return "busy"; if (!q.wake.length) return "whole"; for (const g in q.price) if (has(g) < q.price[g]) return g; return ""; }
  cast(q, has, take) {
    const no = this.why(q, has); if (no) return no; for (const g in q.price) take(g, q.price[g]); const b = this.tower(), f = b.foot || [0, 0, 4, 4, 0], W = this.R.fellers.W, wake = q.wake.map((t) => ({ key: t.key, x: t.x, y: t.y, h: t.h, s: t.s, d: t.d })).sort((a, c) => a.d - c.d); W.waking = new Set(wake.map((t) => t.key)); W.born = new Set();
    this.on = { x: q.x, y: q.y, r: q.r, t: 0, v: q.r / SPREAD, front: -1, wake, next: 0, came: [], from: [b.x - f[0] + f[2] / 2, b.y - f[1] + f[3] / 2, b.level || 1], beat: 0, seed: (q.x * 7.13 + q.y * 3.71) % 1 }; this.aim = null; this.R.say("spell", { x: q.x, y: q.y, n: wake.length }); return "";
  }
  step(dt) {
    this.sky.step(dt); const c = this.on; if (!c) return; c.t += dt; c.front = (c.t - FLIGHT) * c.v; if (c.front > 0 && !c.struck) { c.struck = true; this.R.say("struck", { x: c.x, y: c.y }); }
    /* a few times a second the trees the light has reached are let go: the stump is gone and in the shader the tree comes up out of the ground */
    const W = this.R.fellers.W; c.beat -= dt; if (c.next < c.wake.length && c.front > 0 && (c.beat <= 0 || c.front > c.r + LAG * c.v)) { c.beat = .34; const up = c.front - LAG * c.v, to = up + c.v * .30; let n = 0; while (c.next < c.wake.length && c.wake[c.next].d <= to) { const t = c.wake[c.next++]; t.t = c.t + Math.max(0, (t.d - up) / c.v); W.wake(t.key); c.came.push(t); n++; } if (n) this.R.say("grown", { x: c.x, y: c.y, n }); }
    if (c.t > FLIGHT + SPREAD + AFTER) { while (c.next < c.wake.length) W.wake(c.wake[c.next++].key); W.waking = W.born = null; this.on = null; this.R.say("awake", { x: c.x, y: c.y, n: c.wake.length }); }
  }
}

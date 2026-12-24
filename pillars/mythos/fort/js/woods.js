/* The woods, tree by tree (Joseph, 23 Dec 2026: "you might have to add a little bit more depth to the forestry ... it's a big aspect of these type of games"). Before, no tree was ever cut: timber appeared at
   the lumber camp. Every tree has its place, kind and size from the land itself, always the same; what is written down is only which were felled, and when, and which stumps have been planted again. A stump
   stands for a while, then something grows: by itself slowly, sooner where a forester has set a sapling. A year here is a week. No drawing in this file: flora.js photographs them, scene.js sets them out. */
/* gangs a lumber camp sends out, and foresters a forester's house does, by level */
export const GANGS = (l) => (l > 4 ? 4 : l > 2 ? 2 : 1), SETTERS = (l) => (l > 4 ? 3 : l > 2 ? 2 : 1), /* and how far they will walk to a stump, in tiles */ ROAMS = (l) => 34 + 14 * l;
export const WILD = 40, STEP = 1.55, ROWS = Math.ceil(WILD / STEP), DAY = 864e5, STUMP = .6 * DAY, SELF = 24 * DAY, SET = 9 * DAY, REACH = 74; const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, hash2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; } /* as in land.js, which asks this file for his groves */, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const keyOf = (cx, cy, i, j) => ((cx + 400) * 1000 + cy + 400) * 1000 + j * ROWS + i, cellAt = (key) => { const q = Math.floor(key / 1000); return [Math.floor(q / 1000) - 400, q % 1000 - 400]; };
/* woods of his own, within a walk of the crossroads: nine of them, no two alike. at: his middle. How thick the wood is at x, y: 0 to 1 */
export function groves(at) { const G = Array.from({ length: 9 }, (_, k) => { const a = k * .698 + (hash2(k, 3, 71) - .5) * .42, r = 36 + hash2(k, 5, 72) * 30 + (k % 3) * 6; return { x: at[0] + Math.cos(a) * r, y: at[1] + Math.sin(a) * r, r: 9.5 + 7.5 * hash2(k, 7, 73), q: .72 + .56 * hash2(k, 9, 74), t: hash2(k, 11, 75) * 3.1 }; }); return Object.assign((x, y) => { let v = 0; for (const g of G) { const dx = x - g.x, dy = y - g.y; if (Math.abs(dx) > 26 || Math.abs(dy) > 26) continue; const c = Math.cos(g.t), s = Math.sin(g.t), u = (dx * c + dy * s) * g.q, w = (dy * c - dx * s) / g.q, A = Math.atan2(w, u), d = hyp(u, w) / (g.r * (1 + .16 * Math.sin(A * 3 + g.x) + .09 * Math.sin(A * 5 + g.y))); v = Math.max(v, .92 * (1 - sm(.62, 1.06, d))); } return v; }, { list: G }); }
/* the trees and the boulders of one square of forty by forty. land: { forestAt, heightAt, plotAt, tile }; roadAt(x, y): tiles to a road. Never on or beside a piece, a road or water */
export function treesIn(land, cx, cy, roadAt) {
  const x0 = cx * WILD, y0 = cy * WILD, trees = [], rocks = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < ROWS; i++) {
    const gx = cx * ROWS + i, gy = cy * ROWS + j, x = x0 + (i + hash2(gx, gy, 1)) * STEP, y = y0 + (j + hash2(gx, gy, 2)) * STEP, f = land.forestAt(x, y), lone = hash2(gx, gy, 9) < .009, edge = f + (hash2(gx >> 1, gy >> 1, 5) - .5) * .5; if (edge < .30 && !lone) continue; const h = land.heightAt(x, y); if (h < -.75 || h > 112 || roadAt(x, y) < 3.4) continue;
    const tx = Math.floor(x), ty = Math.floor(y), own = land.grove && land.grove(x, y) > .05, m = own ? 2 : 1; if (land.plotAt(tx, ty)) { let busy = false; for (let v = -m; v <= m && !busy; v++) for (let u = -m; u <= m; u++) if (land.tile(tx + u, ty + v)) { busy = true; break; } if (busy) continue; }
    if (lone && edge < .30 && hash2(gx, gy, 14) < .3) { rocks.push([x, h - .02, y, hash2(gx, gy, 15) * 6.28, .5 + .8 * hash2(gx, gy, 16), 1 + Math.floor(hash2(gx, gy, 17) * 5)]); continue; }
    const sp = hash2(gx, gy, 3), zone = hash2(Math.floor(x / 110), Math.floor(y / 110), 6) * .5 + hash2(Math.floor(x / 37), Math.floor(y / 37), 7) * .3; let k = h > 34 + sp * 26 || zone > .55 ? (sp < .9 ? "pine" : "birch") : sp < .60 ? "oak" : sp < .75 ? "birch" : sp < .86 ? "pine" : sp < .93 ? "poplar" : "shrub"; if (lone && edge < .30 && sp > .45) k = "shrub"; if (h < .1 && sp > .5) k = "willow";
    const s = (k === "shrub" ? 1.15 : k === "pine" ? 2.7 : k === "poplar" ? 2.5 : 2.35) * (.78 + .5 * hash2(gx, gy, 4)); trees.push({ key: keyOf(cx, cy, i, j), x, y, h: h - .03, s, k, rank: hash2(gx, gy, 8), sd: hash2(gx, gy, 12), a: hash2(gx, gy, 10), b: hash2(gx, gy, 13) }); }
  trees.sort((p, q) => p.rank - q.rank); return { trees, rocks };
}
/* what a trunk of this size makes, in the count of the stores: what is stacked is what fell */
export const logsOf = (t) => (t.k === "shrub" ? 0 : Math.max(20, Math.round(t.s * (t.g === undefined ? 1 : t.g) * (t.k === "oak" ? 27 : t.k === "pine" ? 24 : 21) / 10) * 10));
export const TREE = { oak: "an oak", pine: "a pine", birch: "a birch", poplar: "a poplar", willow: "a willow", shrub: "a bush" };
export class Woods {
  constructor(land, roadAt, save, at, now = Date.now()) { this.land = land; this.at = at; this.roadAt = roadAt; this.cells = new Map(); this.ver = 0; /* squares to be drawn again */ this.news = []; this.cut = new Map(); if (typeof save === "string") for (const e of save.split(",")) { const [k, t, p] = e.split(".").map((v) => parseInt(v, 36)); if (Number.isFinite(k) && Number.isFinite(t)) this.cut.set(k, { t: t * 6e4, p: Number.isFinite(p) && p ? p * 6e4 : 0 }); } this.tidy(now); }
  /* he has built somewhere: which trees are in the way has to be looked at again */
  look(x, y) { if (x === undefined) this.cells.clear(); else { const cx = Math.floor(x / WILD), cy = Math.floor(y / WILD); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.cells.delete((cx + i + 400) * 1000 + cy + j + 400); } this.ver++; }
  /* only the woods about his town are counted tree by tree; the rest of the land is as it is */ mine(cx, cy) { const m = this.at; return !m || Math.abs((cx + .5) * WILD - m[0]) < 160 && Math.abs((cy + .5) * WILD - m[1]) < 160; }
  cell(cx, cy) { const k = (cx + 400) * 1000 + cy + 400; let c = this.cells.get(k); if (!c) { if (this.cells.size > 400) this.cells.clear(); this.cells.set(k, c = treesIn(this.land, cx, cy, this.roadAt)); } return c; }
  /* how far it has grown: 1 is a whole tree, 0 a stump */
  grown(key, now = Date.now()) { const c = this.cut.get(key); return c ? this.age(c, now) : 1; }
  age(c, now) { const v = c.p ? (now - c.p) / SET : (now - c.t - STUMP) / SELF; return v < 0 ? 0 : v >= 1 ? 1 : .12 + .88 * Math.pow(v, .8); }
  tidy(now = Date.now()) { for (const [k, c] of this.cut) if (this.age(c, now) >= 1) this.cut.delete(k); }
  /* the trees within r of a place, nearest first, each with how far off it is (d) and how grown (g) */
  near(x, y, r, now = Date.now(), all) { const o = []; for (let j = Math.floor((y - r) / WILD); j <= Math.floor((y + r) / WILD); j++) for (let i = Math.floor((x - r) / WILD); i <= Math.floor((x + r) / WILD); i++) for (const t of this.cell(i, j).trees) { const d = hyp(t.x - x, t.y - y); if (d > r) continue; const g = this.grown(t.key, now); if (all || g > 0) o.push({ ...t, d, g }); } return o.sort((a, b) => a.d - b.d); }
  /* worth an axe: grown enough, and not a bush */
  fit(t) { return t.k !== "shrub" && t.g * t.s > 1.7; }
  /* the next one to go: near by, and rather a big one. taken: spoken for already */
  choose(x, y, taken, now = Date.now()) { for (const r of [16, 30, 48, REACH]) { let best = null, bs = 1e9; const L = this.near(x, y, r + 5, now); for (const t of L) { if (t.d > r || !this.fit(t) || taken && taken.has(t.key)) continue; let v = t.d - 2.2 * t.s * t.g; if (v > bs) continue; /* from the open side in, where there is room for it to fall and he can see them at it: not one with others standing in front of it */ for (const q of L) { const u = q.x - t.x + q.y - t.y; if (u > .6 && u < 6.4 && Math.abs(q.x - t.x - q.y + t.y) < 3.2 && q.g > .5) v += 3; } if (v < bs) { bs = v; best = t; } } if (best) return best; } return null; }
  fell(key, now = Date.now()) { this.cut.set(key, { t: now, p: 0 }); this.ver++; this.news.push(cellAt(key)); }
  plant(key, now = Date.now()) { const c = this.cut.get(key); if (!c || c.p) return false; c.p = now; this.ver++; this.news.push(cellAt(key)); return true; }
  /* the mages woke it (spells.js): it is a whole tree again, there and then */
  wake(key) { if (!this.cut.delete(key)) return false; if (this.born) this.born.add(key); this.ver++; this.news.push(cellAt(key)); return true; }
  /* the nearest stump with nothing set beside it */
  stump(x, y, taken, r = REACH) { let best = null, bd = r; for (const [k, c] of this.cut) { if (c.p || taken && taken.has(k)) continue; const t = this.tree(k); if (!t) continue; const d = hyp(t.x - x, t.y - y); if (d < bd) { bd = d; best = { ...t, d }; } } return best; }
  tree(key) { const [i, j] = cellAt(key); return this.cell(i, j).trees.find((t) => t.key === key) || null; }
  /* for the card of a camp: how many stand within its reach, how many are coming on, and how far the nearest is */
  count(x, y, r = REACH, now = Date.now()) { let stand = 0, young = 0, stumps = 0, first = 0; for (const t of this.near(x, y, r, now, true)) { if (t.k === "shrub") continue; if (this.fit(t)) { stand++; if (!first) first = t.d; } else if (t.g > 0 && this.cut.has(t.key)) young++; else if (!t.g) stumps++; } return { stand, young, stumps, first }; }
  save() { const o = []; /* what is just being woken is as good as grown */ for (const [k, c] of [...this.cut].filter(([k]) => !(this.waking && this.waking.has(k))).slice(-2400)) o.push(`${k.toString(36)}.${Math.round(c.t / 6e4).toString(36)}${c.p ? "." + Math.round(c.p / 6e4).toString(36) : ""}`); return o.join(","); }
}

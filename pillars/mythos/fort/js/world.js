/* The world in the phone's memory. Towns come from the packed files made from world.json; Joseph's own changes sit on top (store.js). */
import { TYPES, WALL_H, isSurface } from "./pieces.js";
import { Land, PLOT, IDX } from "./land.js";
const un = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) for (let k = 0; k < a[i + 1]; k++) o.push(a[i]); return o; };
export function unpackTown(c) { const t = un(c.t), x = un(c.x), y = un(c.y), r = un(c.r), l = un(c.l), a = un(c.a), o = new Array(t.length); let px = 0, py = 0; for (let i = 0; i < t.length; i++) { px += x[i]; py += y[i]; o[i] = { owner: c.owner, type: c.types[t[i]], x: px, y: py, rotation: r[i], level: l[i], placed_at: c.at[a[i]], ...(c.ids ? { id: c.ids[i], placed_by: c.by[i] } : {}) }; } return o; }
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u.split("/").pop() + " answered " + r.status); return r.json(); };
export async function loadWorld(base, mine) {
  const idx = await json(base + "world/index.json"); const land = new Land(idx); const towns = {}; await Promise.all([land.load(base), ...idx.plots.map(async (p) => { towns[p.owner] = p.count ? unpackTown(await json(base + `world/town-${p.owner}.json`)) : []; })]);
  const shared = towns.joseph; if (mine) towns.joseph = mine(shared); const W = new World(idx, land, towns); W.sharedJoseph = shared; return W;
}
export class World {
  constructor(index, land, towns) { this.index = index; this.land = land; this.towns = towns; for (const p of land.plots) this.settle(p); }
  /* write a town onto its tiles */
  settle(p) { const B = this.towns[p.owner] || []; p.type.fill(0); p.level.fill(0); p.rot.fill(0); p.stack.fill(0); p.steps.fill(0); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, turned = 0, builds = 0; for (const b of B) { const q = (b.y - p.y0) * PLOT + b.x - p.x0; if (b.type === "stairs" && p.stack[q]) p.steps[q] = 1 + ((b.rotation || 0) & 3); else { if (b.type === "wall") { if (p.type[q] === IDX.stairs) p.steps[q] = 1 + p.rot[q]; p.stack[q]++; } p.type[q] = IDX[b.type]; p.level[q] = b.level || 1; p.rot[q] = (b.rotation || 0) & 3; } if (b.x < x0) x0 = b.x; if (b.x > x1) x1 = b.x; if (b.y < y0) y0 = b.y; if (b.y > y1) y1 = b.y; if (!isSurface(b.type) && !TYPES[b.type].link && !TYPES[b.type].flora) { builds++; if (b.rotation) turned++; } } p.used = B.length ? [x0, y0, x1, y1] : null; p.auto = p.owner !== "joseph" && builds > 0 && turned / builds < .12; p.folk = null; p.heart = this.heart(B, p); }
  /* where a town is worth looking at: the densest square of buildings */
  heart(B, p) { const m = new Map(); let best = 0, at = p.center; for (const b of B) { if (isSurface(b.type)) continue; const k = Math.floor(b.x / 12) + "," + Math.floor(b.y / 12), n = (m.get(k) || 0) + (TYPES[b.type].link || TYPES[b.type].flora ? .15 : 1); m.set(k, n); if (n > best) { best = n; at = [(Math.floor(b.x / 12) + .5) * 12, (Math.floor(b.y / 12) + .5) * 12]; } } return at; }
  /* highways cross rivers on stone bridges: find where the ground under a highway is wet */
  spans() { const out = [], L = this.land; for (const r of this.index.highways) { let run = null; const end = () => { if (run && Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]) > 2) { const a = run.a, b = run.b, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, y = .28; const n = Math.ceil((d + 12) / 4); for (let i = 0; i < n; i++) { const t = -6 + (i + .5) * (d + 12) / n; out.push([a[0] + ux * t, y, a[1] + uy * t, Math.atan2(ux, uy)]); } } run = null; }; for (let i = 0; i < r.length - 1; i++) { const [ax, ay] = r[i], [bx, by] = r[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; if (L.heightAt(x, y) < -.75) { if (!run) run = { a: [x, y] }; run.b = [x, y]; } else if (run && Math.hypot(x - run.b[0], y - run.b[1]) > 5) end(); } } end(); } return out; }
}
void WALL_H;

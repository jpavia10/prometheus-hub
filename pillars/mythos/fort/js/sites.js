import { layHarvest, cropCart } from "./harvest.js";
import { pressStock, pressLeft } from "./presshouse.js";
import { kitchenStock, bakeryLeft } from "./bakehouse.js";
import { smithStock, smithLeft } from "./blacksmith.js";
import { weaverStock, weaverLeft } from "./cloth.js";
import { timberOrigin } from "./milldrive.js";
/* The building sites on the screen: for every job in realm.works, its mesh with the parts where they are at this moment, the faint house it will be while it
   waits, the builders at it, the dust, and the sound of it. What happens when is worked out once, in site.js. */
import { HEAP } from "./lair.js"; import { sortAt, KINDS } from "./timber.js"; import { PILES } from "./crops.js"; import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; import { plot, unpack, around, dayOf, whereIs, takeOver } from "./site.js"; import { toGeometry, Batch } from "./scene.js"; import { Laid } from "./laid.js"; import { bare, coreOf } from "./plan.js"; import { footFor, shows, TYPES, homely, plainPlan, planOf } from "./pieces.js"; import { coreKey, CORE_K } from "./estate.js"; import { FLOOR, lookName } from "./homes.js"; import { hash2 } from "./land.js"; import { placed, model } from "./draw.js"; import { Mesh } from "./build.js"; import { boxOf } from "./haul.js"; import { USE, PIECE, ARMS, lie, cartFrame, cartPiecePose, goodsOf } from "./goods.js";
import { freight, handoffs, pads, slot, stage } from "./freight.js";
import { paintStock } from "./stockyard.js";
import { Yards, NO_YARD } from "./yardstock.js";
import { isBuilding } from "./pieces.js";
import { dockHeap } from "./quarrykit.js";
import { Mates, waysOf, down, onYard, PIECE_OF, bay, looseSlot, groundFor } from "./sitekit.js";
import { lacks } from "./foreman.js";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, fr = (v) => v - Math.floor(v), hyp = Math.hypot, S0 = (d) => d > 1.4;
/* what lies in the outer row of a staging ground, a step beyond its own tile */ const OUTER = ["rooftile", "lime", "gold"];
const CLOTH = [[.16, .055, .035], [.045, .085, .13], [.20, .135, .045], [.075, .10, .045], [.12, .075, .04]];
/* what the ground of a piece is made of, when there is no more to it than ground */
const GROUND = { farm: "earth", orchard: "earth", vineyard: "earth", pasture: "earth", garden: "earth", lavender: "earth", road: "earth", street: "stone", plaza: "stone", moat: "dug", quarry: "dug" };
export class Sites {
  /* S scene, R realm, L land. sound(kind, k): a knock or a stone set down */
  constructor(S, R, L, sound, back) { Object.assign(this, { S, R, L, sound }); this.jobs = new Map(); this.off = []; this.n = 0; S.sites = this; if (back) this.hire(); }
  /* the sums are done on another thread where there is one. If it can't be had, or fails, they are done here, and only take longer */
  hire() { try { const w = this.far = new Worker(new URL("./site-worker.js", import.meta.url), { type: "module" }); w.onmessage = (e) => { const { n, m, bad, k, days } = e.data; if (days) { for (const j of this.jobs.values()) if (j.n === n) j.plans[k] = days; return; } for (const j of this.jobs.values()) { if (j.n === n && !j.job) { bad ? this.settle(j, plot(...j.ask)) : this.settle(j, unpack(m)); this.rehide(); } else if (j.anew && j.anew.n === n) { const { by } = j.anew; j.anew = null; if (bad) continue; w.postMessage({ n: j.n, gone: 1 }); Object.assign(j, { n, by, plans: { [by.crew]: null }, stale: true }); this.settle(j, unpack(m)); } } }; w.onerror = () => { this.far = null; for (const j of this.jobs.values()) { j.plans = null; j.anew = null; } for (const j of this.jobs.values()) if (!j.job) this.settle(j, plot(...j.ask)); this.rehide(); }; } catch (_) { this.far = null; } }
  /* what a block looks like as a job: its plan and corner, or for the others its ground and how it is drawn */
  spec(b) { if (!b) return null; const f = b.foot || footFor(b.type, b.rotation || 0), x0 = b.x - (f ? f[0] : 0), y0 = b.y - (f ? f[1] : 0), face = f ? f[4] : b.rotation || 0; if (b.type === "tower") { /* a wall tower: its height comes from the walls beside it, so how it stands is asked of the picture (scene.js) */ const plan = f && f[5] || "c", K = coreOf(plan), q = { own: f ? [f[0], f[1]] : [0, 0], style: "tower", plan, face, level: b.level || 1, x0, y0 }, p = plan.split("/"), ox = x0 + p[0].length / 2, oz = y0 + p.length / 2, g = this.ground(q); q.core = this.S.standing([{ x: b.x, y: b.y, type: "tower", level: b.level || 1, foot: [0, 0, 1, 1, 0, "cdef"[K.up]] }]).map(([k, how, A, B]) => [k, how, [A[0] - ox, A[1] - g, A[2] - oz, A[3]], B]); return q; } if (homely(b.type) || f && f[5]) return { own: f ? [f[0], f[1]] : [0, 0], style: homely(b.type) ? lookName(b.type, b.x, b.y) : b.type, plan: f && f[5] || plainPlan(b.type), face, level: b.level || 1, x0, y0 }; const w = f ? f[2] : 1, d = f ? f[3] : 1, key = coreKey(b.type, !!b.foot) + ":" + (b.level || 1); const st = b.foot ? { yaw: face * Math.PI / 2, k: 1 } : this.S.poise(this.S.land.plots.find((p) => p.owner === "joseph"), b.type, b.x, b.y, b.rotation || 0); return { plan: Array(d).fill("1".repeat(w)).join("/"), face, level: b.level || 1, x0, y0, plain: { key, yaw: st.yaw, k: st.k } }; }
  /* a stretch of small pieces: how its tiles will stand when it is done, and how they stand now if anything does. Both are drawn just as the picture will draw them */
  stretch(w) {
    const S = this.S, q = boxOf(w), p = q.plan.split("/"), ox = q.x0 + p[0].length / 2, oz = q.y0 + p.length / 2, g = this.ground(q), here = (t) => this.R.w.get(t.x, t.y), by = Object.values(this.R.works).filter((o) => o !== w && o.k === "lay").flatMap((o) => o.tiles).filter((t) => t.x > q.x0 - 9 && t.y > q.y0 - 9 && t.x < q.x0 + 17 && t.y < q.y0 + 17).map((t) => ({ x: t.x, y: t.y, ...shows([...here(t).filter((b) => !t.was.some((o) => o.id === b.id)), ...t.up]) })), look = (T, more) => { const list = S.standing(T, more).map(([k, how, A, B]) => [k, how, [A[0] - ox, A[1] - g, A[2] - oz, A[3]], B]), soil = T.filter((t) => GROUND[t.type]).map((t) => [t.x + .5 - ox, this.L.heightAt(t.x + .5, t.y + .5) - g, t.y + .5 - oz, GROUND[t.type]]); return { ...q, level: Math.max(1, ...T.map((t) => t.level || 1)), plain: { list, soil } }; };
    const now = w.tiles.map((t) => ({ x: t.x, y: t.y, ...shows([...here(t).filter((b) => !t.was.some((o) => o.id === b.id)), ...t.up]) })), was = w.tiles.map((t) => ({ x: t.x, y: t.y, ...shows(here(t)) })), old = was.some((t) => t.type && !TYPES[t.type].flora); return { now: w.k === "lay" ? look(now, by) : null, was: old || w.k === "pull" ? look(was) : null, old };
  }
  ground(q) { const L = this.L, p = q.plan.split("/"), w = p[0].length, d = p.length; let g = -9; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) g = Math.max(g, L.heightAt(q.x0 + .2 + u * (w - .4), q.y0 + .2 + v * (d - .4))); return g; }
  /* the picture leaves out a house that is being worked on: the site draws it */
  hides(x, y) { const k = this.hidden; return !!k && k.has(x + "," + y); }
  /* is there a job on this square whose sums are not in yet */
  waits(x, y, n) { if (!this.far) return false; const R = this.R; for (const id in R.works) { const j = this.jobs.get(id); if (j && j.job) continue; const b = R.about(id, R.works[id]); if (b && b.x >= x && b.y >= y && b.x < x + n && b.y < y + n) return true; } return false; }
  /* the building itself, when a job on its tile only adds to it: where it stands and which model it is */
  still(x, y) { for (const j of this.jobs.values()) if (j.still && j.b.x === x && j.b.y === y) return j.still; return null; }
  same(w, b, now, was) { if (w.k !== "grow" || !now || !was || homely(b.type) || b.type === "tower" || (w.was.level || 1) !== (b.level || 1)) return null; const at = (q, o) => { const K = coreOf(planOf(o)); return K && [q.x0 + K.i, q.y0 + K.j, K.up, q.face, K.n, K.w, K.d].join(); }; if (at(now, b) !== at(was, w.was)) return null; const K = coreOf(planOf(b)), big = K.n > 1; return { key: coreKey(b.type, big) + ":" + (b.level || 1), x: now.x0 + K.i + K.w / 2, y: this.ground(now) + K.up * FLOOR, z: now.y0 + K.j + K.d / 2, yaw: now.face * Math.PI / 2, k: big ? 1 : CORE_K }; }
  sync() {
    // Extending a long cut can relocate a shared hoist several chunks away.
    // Invalidate changed geometry only, never on a receipt or camera pan.
    const plan=this.R.pitPlan;
    if(plan!==this.pits){
      for(const [key,tile] of plan?.grid||[]){
        if(this.pits?.grid.get(key)?.signature!==tile.signature)this.S.touch(tile.x,tile.y);
      }
      this.pits=plan;
    }
    const R = this.R, seen = new Set(); let made = 0; for (const id in R.works) { const w = R.works[id], b = R.about(id, w); if (!b) continue; seen.add(id); let j = this.jobs.get(id); const sig = [w.k, w.T, b.x, b.y, b.level, b.foot].join(); if (j && j.sig === sig) { j.w = w; j.b = b; continue; } if (made) continue; made++; if (j) this.drop(id); this.jobs.set(id, j = this.make(id, w, b, sig)); this.rehide(); }
    for (const id of [...this.jobs.keys()]) if (!seen.has(id)) this.drop(id, true);
  }
  make(id, w, b, sig) {
    const H = this.R.haul, yard = (q) => { if (q && H) { q.carried = 1; if((w.k==="up" || w.k==="grow" && q.plain) && w.need){q.bill=w.need;q.bond=w.bond;} if (w.need || w.salv) { const y = w.need ? this.place(id, w, b) : H.yard(id, w, b); q.yard = this.ground4(q, y); if (w.need) { q.need = w.need; q.tie = w.bond ? 1 : 0; } } } return q; }; if (w.tiles) return this.lays(id, w, b, sig, yard);
    const S = this.S, now = w.k === "up" || w.k === "grow" ? this.spec(b) : null, was = w.k === "grow" ? this.spec(w.was) : w.k === "down" || w.k === "move" ? this.spec(b) : null, free = (x, y) => bare(this.L.name(x, y));
    const j = { id, w, b, sig, job: null, meshes: [], days: null, born: S.time, n: ++this.n, still: this.same(w, b, now, was), ask: [yard(now), yard(was), w.T, free] };
    /* the house it will be, faint, for as long as it waits; and where a moved one is going */
    const to = w.k === "move" ? w.to : w.k === "up" || w.k === "grow" ? b : null; if (to) { const q = this.spec(to), own = !q.plain, key = own ? `${/[a-z]/.test(q.plan) ? "estate" : "home"}_${q.plan}_${q.face}_${q.own.join(".")}_${q.style}:${q.level}` : q.plain.key, p = q.plan.split("/"), show = (src) => { if (j.plan || this.jobs.get(id) !== j && j.shown) return; const c = new THREE.InstancedBufferGeometry(); for (const [n, a] of Object.entries(src.attributes)) if (n !== "iA" && n !== "iB") c.setAttribute(n, a); c.setIndex(src.index); c.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array([q.x0 + p[0].length / 2, this.ground(q), q.y0 + p.length / 2, own ? 0 : q.plain.yaw]), 4)); c.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array([0, .4, 0, own ? 1 : q.plain.k]), 4)); c.instanceCount = 1; const m = new THREE.Mesh(c, S.M.plan); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 30; S.main.add(m); j.plan = m; }; if (q.core) show(toGeometry(((B) => { placed(B, q.core); model(B, key); return B; })(new Mesh(0)))); else S.when(key, 1, show); j.shown = 1; /* and what will stand there in the end is made while they build */ S.ready(to); }
    return this.count(j);
  }
  /* The ground the stacks have to themselves (groundFor, sitekit.js), worked out once for a site. The carriers know nothing of it: where they stop, and how far that is, stays with haul.js */
  place(id, w, b) {
    const H = this.R.haul, y = H.yard(id, w, b), P = this.grounds || (this.grounds = new Map()), was = P.get(id); if (was && was.y === y) return was.at;
    const q = boxOf(w, b), rows = q.plan.split("/"), own = (x, z) => { const c = (rows[Math.floor(z) - q.y0] || "")[Math.floor(x) - q.x0]; return !!c && c !== "0"; };
    let way = []; try { const g = USE.find((k) => w.need && w.need[k] > 0), d = w.src || H.depot(g, y[0], y[1]); way = H.way([d[0], d[1]], [y[0], y[1]]).P; } catch (_) { /* no way there yet: any side will do */ }
    const at = groundFor(y, way, own, (x, z) => { const X = Math.floor(x), Z = Math.floor(z), n = this.L.name(X, Z); return (!n || n === "grass" || n === "meadow") && !own(x, z) && !this.worn(X, Z) && !this.R.promised(X, Z, id); }, (x, z) => !own(x, z) && !bare(this.L.name(Math.floor(x), Math.floor(z))), OUTER.some((g) => w.need && w.need[g] > 0));
    P.set(id, { y, at }); return at;
  }
  /* is it trodden bare there: where the stacks lie, and a step round what is going up. No grass grows through either (scene.js, tufts) */
  bare(x, z) {
    for (const [id, j] of this.jobs) { const q = j.job && j.job.box; if (q && !j.tiles) { const p = q.plan.split("/"); if (x > q.x0 - .22 && x < q.x0 + p[0].length + .22 && z > q.y0 - .22 && z < q.y0 + p.length + .22) return true; } const g = this.grounds && this.grounds.get(id); if (!g) continue; const [X, Z, a, b] = g.at, dx = x - X, dz = z - Z, u = b * dx - a * dz, v = a * dx + b * dz; if (Math.abs(u) < .80 && v > -.78 && v < .98) return true; }
    return false;
  }
  /* where the stacks of a site lie, how much lower or higher that is than the building, and which tiles round it are roads: nothing is set up on those */
  ground4(q, y) { const way = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = Math.floor(y[0]) + i, z = Math.floor(y[1]) + j, n = this.L.name(x, z); if (n && n !== "grass" && n !== "meadow" || this.worn(x, z)) way.push(x + "," + z); } return { x: y[0], y: y[1], a: y[2], b: y[3], h: this.L.heightAt(y[0], y[1]) + .007 - this.ground(q), way, stop: y[4] || null }; }
  /* the old roads across the land have no pieces of their own: they are only where the ground is worn (scene.js) */
  worn(x, z) { return !!this.S.roadAt && this.S.roadAt(x + .5, z + .5) < 1.5; }
  /* walls, fields, lamps: the stretch marked out as it will be, and then laid piece by piece like any building */
  lays(id, w, b, sig, yard) {
    const S = this.S, { now, was, old } = this.stretch(w), free = (x, y) => bare(this.L.name(x, y)), j = { id, w, b, sig, job: null, meshes: [], days: null, born: S.time, n: ++this.n, ask: [yard(now), yard(was), w.T, free], tiles: w.tiles, hide: old };
    if (now) { const p = now.plan.split("/"), B = placed(new Mesh(0), now.plain.list); if (B.idx.length) { const c = toGeometry(B); c.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array([now.x0 + p[0].length / 2, this.ground(now), now.y0 + p.length / 2, 0]), 4)); c.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array([0, .4, 0, 1]), 4)); c.instanceCount = 1; const m = new THREE.Mesh(c, S.M.plan); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 30; S.main.add(m); j.plan = m; } }
    return this.count(j);
  }
  /* how many builders are seen at it */ hands(w) { return Math.min(4, w.hands || 0); }
  /* how many the plan is made for, and how fast the clock of the work runs for them: with half of them it runs slower, and they walk no slower for it (realm.js, raise) */
  by(w) { const all = this.R.hands(w.T), n = w.hands || all; return { crew: clamp(this.hands(w) || Math.min(4, all), 1, 4), pace: Math.round(100 / Math.pow(n / all, .8)) / 100 }; }
  /* more of them or fewer than it was planned for: it is planned again, and goes on from where it is */
  again(j) {
    /* at the Beacon nobody waits for the plan: the courses have their moments however many are at it (site.js, highDay) */ if (j.job && j.job.climb) return;
    const by = this.by(j.w); if (by.crew === j.by.crew && Math.abs(by.pace - j.by.pace) < .03 || j.anew) return; if (!this.far) { j.by = by; j.days = null; this.settle(j, plot(...j.what, by)); return; }
    j.anew = { n: ++this.n, by }; this.far.postMessage({ ...this.asks(j), n: j.anew.n, by, hands: by.crew });
  }
  /* their days. Nothing: they are still being worked out */
  days(j, n) { const { w, job } = j; if (j.days && j.days.length === n && !j.stale) return j.days; let D = null; if (this.far && j.plans) { D = j.plans[n]; if (D === undefined) { j.plans[n] = null; this.far.postMessage({ n: j.n, hands: n }); } if (!D) return j.days && (w.eta <= 0 || j.stale && j.days.length === n) ? j.days : Array(n).fill(null); j.stale = false; } else D = Array.from({ length: n }, (_, i) => dayOf(job, i, n)); if (w.from) j.come = around(w.from, job.yard, job.inside); return (j.days = D); }
  /* the sums, on the other thread where there is one */
  count(j) {
    const by = j.by = this.by(j.w); j.what = [...j.ask]; j.ask.push(by); if (this.far) { this.far.postMessage({ ...this.asks(j), n: j.n, by, hands: by.crew }); j.plans = { [by.crew]: null }; } else this.settle(j, plot(...j.ask)); this.spot(j); return j;
  }
  /* what the other thread has to know of it */
  asks(j) { const [now, was, secs, free] = j.what, q = now || was, p = q.plan.split("/"), shut = []; for (let y = q.y0 - 9; y < q.y0 + p.length + 9; y++) for (let x = q.x0 - 9; x < q.x0 + p[0].length + 9; x++) if (!free(x, y)) shut.push(x + "," + y); return { now, was, secs, shut }; }
  /* the sums are in: the site takes the place of what stood there */
  settle(j, job) {
    const S = this.S, { b } = j, g = this.ground(job.box), geo = toGeometry(job.mesh); if (j.job) { /* planned anew */ if (j.p !== undefined && j.p > .002 && job.own === j.job.own) takeOver(j.job.T, job.T, job.own, j.p); for (const m of j.meshes) m.parent.remove(m); j.geo?.dispose(); } geo.setAttribute("aT", new THREE.Float32BufferAttribute(job.T, 4)); geo.setAttribute("aP", new THREE.Float32BufferAttribute(job.V, 4)); const A = new THREE.InstancedBufferAttribute(new Float32Array([job.ox, g, job.oz, 0]), 4), B = new THREE.InstancedBufferAttribute(new Float32Array([0, hash2(b.x, b.y, 7), 0, 1]), 4); B.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("iA", A); geo.setAttribute("iB", B); geo.instanceCount = 1; { const P = job.mesh.p; let h = 0; for (let i = 1; i < P.length; i += 3) if (P[i] > h) h = P[i]; j.high = h + .5; }
    const mesh = (scene, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; scene.add(m); return m; }; Object.assign(j, { job, geo, B, g, p: undefined, ask: null, meshes: job.mesh.idx.length ? [mesh(S.main, S.M.site, 1), mesh(S.shade, S.M.siteD, 0)] : [] }); S.tuftMap?.clear(); this.spot(j);
  }
  drop(id) { const j = this.jobs.get(id); if (!j) return; this.leave(j, j.w.t >= j.w.T - .01); this.grounds?.delete(id); for (const m of j.meshes) m.parent.remove(m); if (j.plan) { j.plan.parent.remove(j.plan); j.plan.geometry.dispose(); } if (j.geo) j.geo.dispose(); if (this.far) this.far.postMessage({ n: j.n, gone: 1 }); this.jobs.delete(id); for (const t of j.tiles || [j.b]) this.S.touch(t.x, t.y); this.rehide(); this.spot(j); }
  /* the picture is painted afresh where this job is */ spot(j) { const q = j.job ? j.job.box : (j.ask && (j.ask[0] || j.ask[1])); if (!q) { this.S.dirty = this.S.shadowDirty = true; return; } const p = q.plan.split("/"); this.S.spot(q.x0, q.y0, p[0].length, p.length, j.high || 6); }
  rehide() { const h = new Set(); for (const j of this.jobs.values()) if (j.job) { if (!j.tiles) h.add(j.b.x + "," + j.b.y); else if (j.hide) for (const t of j.tiles) h.add(t.x + "," + t.y); } const same = this.hidden && h.size === this.hidden.size && [...h].every((k) => this.hidden.has(k)); if (same) return; for (const k of [...h, ...(this.hidden || [])]) { const [x, y] = k.split(",").map(Number); this.S.touch(x, y); } this.hidden = h; }
  progress(j) { return j.w.eta > 0 || !j.w.hands ? j.w.t / j.w.T : clamp(j.w.t / j.w.T, 0, 1); }
  /* every frame */
  frame() {
    this.sync(); const S = this.S; let moving = false; for (const j of this.jobs.values()) { if (j.job && j.w.hands) this.again(j); const p = this.progress(j); if (j.job && j.p !== p) { j.p = p; j.B.array[2] = p; j.B.needsUpdate = true; moving = true; } if (j.plan) { const show = j.w.k === "move" || !j.job || p < .10; /* until the first stones are down, so there is always something there */ j.plan.visible = show; } }
    if (moving && S.time - (this.shaded || 0) > .2) { this.shaded = S.time; S.shadowDirty = true; } return moving || !!this.R.haul && this.R.haul.hands.some((h) => h.st !== "idle" || h.t < 3);
  }
  /* everything on its way and everything set down: whole construction materials and packaged wares, on shoulders, on carts, at the sites and in the heaps. What is seen is what is there */
  carry(T, size, big) {
    const S = this.S, L = this.L, H = this.R.haul, R = this.R, Q = S.laid, near = (x, y, r = 150) => { const c = S.project(x, L.heightAt(x, y), y); return c[0] > -r && c[1] > -r && c[0] < S.w + r && c[1] < S.h + r + 40; };
    Q.begin(); /* a harvest, by kind: sheaves laid ears inward, layer on layer; baskets side by side */
    const rick = (id,y) => { if (near(y.x,y.y)) layHarvest(Q,L,id,y); };
    const pile = (id, goods, x, y, a, b, W = null) => { if (!near(x, y)) return; const N = USE.map((g) => Math.min(120, Math.ceil((goods[g] || 0) / PIECE - .05))), wood = (k) => (W ? sortAt(W, k * PIECE + PIECE / 2, goods.logs || 0) : ""); Q.heap(id, N.join() + (W ? "w" + KINDS.map((k) => Math.round((W[k] || 0) / PIECE)).join() : "") + "@" + x + "," + y, (add) => { const yaw = Math.atan2(a, b); for (const [w, g] of USE.entries()) { const n = N[w]; for (let k = 0; k < n; k++) { const [u, o, h, long] = lie(g, k), q = hash2(k, x * 8 | 0, 3), X = x + b * u + a * (o - .10), Y = y - a * u + b * (o - .10); add("p_" + g + (g === "logs" ? wood(k) : ""), X, L.heightAt(X, Y) + h + .004, Y, yaw + (long ? (q - .5) * .05 : (q - .5) * .22), q); } } }); };
    const flow = handoffs(H), landing = new Map();
    for (const id in R.works) {
      const w=R.works[id], b=R.about(id,w);
      if (!b || !w.need) continue;
      const y=this.place(id,w,b), [x,z,a,c]=y, goods=H.lies(w), yaw=Math.atan2(a,c);
      const base=L.heightAt(x,z)+.007;
      landing.set(id,{x,z,a,c,base,yaw,goods:{...goods}});
      for (const [g,n] of Object.entries(flow.at.get(id)||{})) goods[g]=(goods[g]||0)+n;
      if (near(x,z,Math.max(150,S.cam.z))) {
        const loose = {}, runs = [];
        for (const g in goods) {
          if (!pads[g]) loose[g]=goods[g];
          else if (goods[g]>=1) runs.push(g+Math.floor(goods[g]+1e-7));
        }
        if (runs.length) Q.heap("skids/"+id,[x,z,yaw,base,...runs].join(),add=>{
          const place=(name,u,v,h,k,i)=>add(name,x+c*u+a*v,base+h,z-a*u+c*v,yaw,fr(i*.618),k);
          for (const g of ["stone","logs","beams","planks"]) {
            if (goods[g]>=1) place("stage_skid",pads[g][0],pads[g][1],0,1,0);
          }
          stage(goods,place);
        });
        for(const g in loose)if(loose[g]>=.5&&bay(g)){
          // Tiles and lime lie three rows deep and low, inside their own boards.
          const n=Math.ceil(loose[g]/PIECE-.05); delete loose[g];
          if(n>0)Q.heap("loose/"+id+g,[x,z,yaw,base,n].join(),add=>{
            for(let i=0;i<n;++i){const [u,v,h]=looseSlot(g,i);add("p_"+g,x+c*u+a*v,base+h+.006,z-a*u+c*v,yaw,fr(i*.618),1);}
          });
        }
        if (Object.keys(loose).length) pile("w"+id,loose,x,z,a,c);
      }
      if (w.src) pile("s"+id,H.left(id,w),w.src[0],w.src[1],w.src[2]||0,w.src[3]??1);
    }
    for (const id in R.works) { const w = R.works[id]; if (w.k !== "move" || w.eta > 0 || !w.hands) continue; const b = R.about(id, w), y = H.yard(id, w, b), all = goodsOf(R.worth(b), b.type, b.level || 1), o = {}; for (const g in all) o[g] = all[g] * w.t / w.T; pile("m" + id, o, y[0], y[1], y[2], y[3]); } for (const h of H.heaps) pile("h" + h.x + "," + h.y, h.goods, h.x, h.y, 0, 1); /* what the raiders have carried off lies in their camp */ if (R.lair && R.lair.on) pile("lair", R.lair.hoard, R.lair.x + HEAP[0], R.lair.y + HEAP[1], 0, 1); const yards = new Set(), docks = new Set(); this.yards = this.yards || new Yards(this); if (R.yards) for (const [k, y] of R.yards) if (y.kinds) rick("y" + k, y); else if (pressStock(S,y)) {
      const rest=pressLeft(y);
      if(Object.values(rest).some(n=>n>0))pile("y"+k,rest,y.x,y.y,0,1);
    } else if (kitchenStock(S,y)) {
      const rest=bakeryLeft(y);
      if(Object.values(rest).some(n=>n>0))pile("y"+k,rest,y.x,y.y,0,1,y.woods);
    } else if (smithStock(S,y)) {
      const rest=smithLeft(y);
      if(Object.values(rest).some(n=>n>0)){
        yards.add("y"+k);
        if(!this.hides(y.b.x,y.b.y)&&this.yards.paint("y"+k,{...y,goods:rest},near))continue;
        pile("y"+k,rest,y.x+.42,y.y-.12,0,1,y.woods);
      }
    } else if (weaverStock(S,y)) {
      const rest=weaverLeft(y);
      if(Object.values(rest).some(n=>n>0)){
        yards.add("y"+k);
        if(!this.hides(y.b.x,y.b.y)&&this.yards.paint("y"+k,{...y,goods:rest},near))continue;
        pile("y"+k,rest,y.x+.42,y.y-.12,0,1,y.woods);
      }
    } else if (y.b.foot || isBuilding(y.b.type)) {
      // Every workshop's goods wait in a yard staked out for all it may hold.
      yards.add("y"+k);
      if (!NO_YARD.has(y.b.type) && !this.hides(y.b.x,y.b.y) && this.yards.paint("y"+k,y,near)) continue;
      pile("y" + k, y.goods, y.x + .42, y.y - .12, 0, 1, y.woods); } else if (y.faces && S.cam.z>13 && !this.hides(y.b.x,y.b.y)) {
      // The working face already carries the shared stone rack. Clay and sand
      // still go to their original shipping point.
      const {stone,...other}=y.goods, site=y.faces[0]?.cell?.site;
      if(site&&!docks.has(site)){docks.add(site);dockHeap(Q,L,site,near);}
      if(Object.values(other).some(n=>n>0))pile("y"+k,other,y.x,y.y,0,1,y.woods);
    } else pile("y" + k, y.goods, y.x, y.y, 0, 1, y.woods);
    this.yards.forget(yards); paintStock(this, FLOOR, flow.stores); Q.end(T); /* which wood somebody has on his shoulder or on the cart: what lies where it came from */ let every = -1; const shoulder = (h) => { const Z = R.timber; if (!Z) return ""; const y = h.of && R.yards && R.yards.get(h.of), r = fr(h.id * .618 + .3); if (y && y.woods) return sortAt(y.woods, r * Math.max(1, y.goods.logs || 0), y.goods.logs || 0); if (every < 0) every = Z.all(); return sortAt(Z.stock, r * every, every); };
    for (const h of H.hands) { if (h.st === "idle" && (h.of || h.t > 2.6) || !near(h.x, h.y)) continue; const full = ["carry", "drop", "back", "put"].includes(h.st), going = ["go", "carry", "take", "back"].includes(h.st), sd = fr(h.id * .377 + .11), man = T.town && T.town.part ? T.town.part("h" + h.id, (p) => !!h.of && p.w === (R.yards && R.yards.get(h.of) || { b: {} }).b.id, (p) => !p.w && R.people.age(p) >= 14, (p) => p.w !== "crew" && R.people.age(p) >= 14) : null, o = man ? R.people.look(man) : null, who = o ? o.who : h.id % 3 === 1 ? "bearded" : "man", col = [...CLOTH[(o ? o.coat : h.id) % CLOTH.length], 0];
      if (!h.cart) { const g = USE.find((k) => h.load && h.load[k] > 0), side = .07, x = h.x - Math.cos(h.a) * side * (h.id & 1 ? 1 : -1) * .8, y = h.y + Math.sin(h.a) * side * (h.id & 1 ? 1 : -1) * .8, A = [x, L.heightAt(x, y) + .02, y, h.a], B = [going ? full ? 6 : 1 : h.st === "idle" ? 0 : 5, going ? h.walked * 26 : S.time * 2.4 + sd * 40, sd, size * (.94 + .1 * sd)]; T.push(T.crew(who), A, B, col); if (man) S.hits.push([man, x, A[1], y, 1]); if (full && g) T.push(T.crew(g === "food" && PILES[h.kind] ? PILES[h.kind] === "p_sheaf" ? "carrywheat" : "basketg" : ARMS[g] + (g === "logs" ? shoulder(h) : "")), A, B, col); T.push(T.under, [x, A[1], y, .095 * big], [.3, 0, 0, 0]); continue; }
      const x = h.x, y = h.y, bx = x + (h.bx - x) * big, by = y + (h.by - y) * big, yaw = Math.atan2(x - bx, y - by), gh = L.heightAt(bx, by) + .01, c = Math.cos(yaw), s = Math.sin(yaw); T.push(T.kit(cartFrame(h.load)), [bx, gh, by, yaw], [0, sd, 0, big]); T.push(T.under, [bx, gh, by, .30 * big], [.42, 0, 0, 0]); T.push(T.crew("horse"), [x, L.heightAt(x, y) + .01, y, yaw], [going ? 13 : 12, going ? h.walked * 24 : S.time * .8 + sd * 9, sd, size * .97], [[.2, .1, .05, 0], [.11, .06, .035, 0], [.30, .24, .17, 0]][h.id % 3]); T.push(T.under, [x, L.heightAt(x, y) + .01, y, .15 * big], [.4, 0, 0, 0]);
      if (h.load && (full || h.st==="load" || h.st==="lift")) {
        const P=(h.st==="lift"&&R.yards?.get(h.yard)?.kinds?[]:cropCart(h)) || flow.carts.get(h) || freight(h.load), side=h.id&1?1:-1;
        const target=h.st==="drop" && landing.get(h.w);
        const wood=h.load.logs ? shoulder(h) : "";
        for (const [i,[g,ox,oz,oh,kit,scale,index,f=0]] of P.entries()) {
          const [px,pz,ph,angle]=f ? cartPiecePose(g,ox,oz,oh,yaw,f,side) : [ox,oz,oh,yaw];
          let X=bx+(px*c+pz*s)*big, Z=by+(-px*s+pz*c)*big, Y=gh+ph*big, turn=angle;
          if (f && target && pads[g]) {
            const d=target, [u,v,rise]=slot(g,Math.floor(d.goods[g]||0)+index);
            const t=f*f*(3-2*f);
            X+=(d.x+d.c*u+d.a*v-X)*t;
            Z+=(d.z-d.a*u+d.c*v-Z)*t;
            Y+=(d.base+rise-Y)*t + (g==="logs"?.032:.095)*Math.sin(f*Math.PI);
            turn+=Math.atan2(Math.sin(d.yaw-angle),Math.cos(d.yaw-angle))*t;
          }
          T.push(T.kit(kit+(g==="logs"?wood:"")), [X,Y,Z,turn], [0,fr(i*.37+sd),0,scale*big]);
        }
      }
      /* the driver walks at the horse's head */ const mx = x + (c * .13 + s * .02) * big, my = y + (-s * .13 + c * .02) * big, A = [mx, L.heightAt(mx, my) + .02, my, yaw], B = [going ? 1 : 5, going ? h.walked * 26 : S.time * 2.4 + sd * 20, sd, size]; T.push(T.crew(who), A, B, col); if (man) S.hits.push([man, mx, A[1], my, 1]); T.push(T.under, [mx, A[1], my, .095 * big], [.3, 0, 0, 0]); }
  }
  /* ---- the builders. What each should be doing comes from his day (site.js), and he gets there on his own feet (sitekit.js, Mates) ---- */
  /* the way from one place in the town to another, round whatever stands between */
  route(a, b) { try { const P = this.R.haul.way([a[0], a[1]], [b[0], b[1]]).P; return P.length > 1 ? P.slice(1).map((p) => [p[0], 0, p[1]]) : [[b[0], 0, b[1]]]; } catch (_) { return [[b[0], 0, b[1]]]; } }
  /* up to the edge of the site by the town's ways, and the last steps between its stacks */
  way4(j, a, to) { const { job } = j, P = this.route(a, job.yard), near = (p) => hyp(p[0] - job.yard[0], p[2] - job.yard[1]) < 1.5; while (P.length && near(P[P.length - 1])) P.pop(); const g = P.length ? P[P.length - 1] : [a[0], 0, a[1]]; return [...P, ...waysOf(job).go([g[0], g[2]], [to[0], to[2]]).slice(1).map((p) => [p[0], 0, p[1]])]; }
  come(j, m, to) { const P = down(m.p, m.c, j.job && j.job.climb), g = P.length ? P[P.length - 1] : m.p; m.send([...P, ...this.way4(j, [g[0], g[2]], to)], "come", m.load); }
  crew(j, n, days) {
    const { w, job } = j, M = j.mates || (j.mates = new Mates()), first = j.seen === undefined, from = w.from || job.yard;
    while (M.size > n) this.send(j, M.L.pop(), false);
    while (M.size < n) {
      const i = M.size, d = days[i], k = this.off.findIndex((m) => m.from === j.id || w.from && m.x0 === w.from[0] && m.y0 === w.from[1]); let m;
      /* whoever is still walking away from the last job is the man who comes to this one */
      if (k >= 0) { m = this.off.splice(k, 1)[0]; m.i = i; m.lay = 0; M.L.push(m); m.mode = "back"; m.aim = undefined; m.path = null; }
      else if (w.eta > 0 || !first) m = M.add([from[0] + (i - 1) * .12, 0, from[1] + (i % 2) * .12], { role: `b${j.id}:${i}`, mode: "back" });
      else m = M.add(d ? whereIs(d, w.t).p : [job.yard[0] + (i - 1) * .16, 0, job.yard[1] + .7], { role: `b${j.id}:${i}` });
      m.te = w.t;
      if (w.eta > 0) { const to = d ? d.start : [job.yard[0] + (i - 1) * .16, 0, job.yard[1] + .7]; this.come(j, m, to); const end = m.D[m.D.length - 1], all = this.R.free ? .4 : Math.max(1.5, Math.min(12, end / 1.6)); if (k < 0 && first && w.eta < all - .5) m.step(1, end * (1 - w.eta / all)); }
    }
    return M;
  }
  builders(j, T, size, big) {
    const S = this.S, { w, job } = j, n = this.hands(w), days = this.days(j, n), M = this.crew(j, n, days), dt = j.seen === undefined ? 1e9 : S.time - j.seen; j.seen = S.time;
    const gone = dt < 1.4 && dt > 0 ? (w.t - (j.last ?? w.t)) / dt : 1; j.last = w.t; j.rate = (j.rate ?? 1) * .8 + clamp(gone, 0, 3) * .2;
    /* a handful of stones is not worth getting up for: they go back to it when there is work for a while */
    const H = this.R.haul, stopped = !!(w.wait || w.held) || w.eta <= 0 && !!H && !!w.need && M.L.some((m) => m.mode === "wait") && H.reach(w) < 1 && H.reach(w) * w.T - w.t < 1.8, o = { t: w.t, dt: dt > 1e8 ? 9 : dt, stopped, good: stopped ? lacks(w) : "", rate: j.rate };
    M.L.forEach((m, i) => { const d = days[i]; let q;
      if (w.eta > 0) { if (m.mode !== "come") this.come(j, m, d ? d.start : [job.yard[0], 0, job.yard[1] + .7]); const left = m.D[m.D.length - 1] - m.s, v = clamp(left / Math.max(.05, w.eta), 0, 3.4); if (left > .02 && dt < 9) { m.step(dt, v); q = m.walking(); if (v > 2.1 && !m.load) q.act = 2; if (!m.load) q.gear = ["hammer"]; } else q = { p: m.p, a: m.a, act: 0, gear: ["hammer"] }; m.te = w.t; }
      else if (!d) q = { p: m.p, a: m.a, act: 59, ph: S.time + i, gear: null, waits: 1 };
      else { if (m.mode === "come") { m.mode = "back"; m.path = null; m.load = null; m.aim = undefined; } q = M.pose(job, d, m, i, o, whereIs); }
      this.person(j, T, m, q, size, big, d, stopped);
    });
  }
  /* one of them on the screen, with what he has in his hands and what hangs on his rope or lies on his bench */
  person(j, T, m, q, size, big, d, stopped) {
    const S = this.S, L = this.L, { job } = j, i = m.i, sd = fr(hash2(job.ox * 2 | 0, job.oz * 2 | 0, 40 + i) + i * .29); if (m.sd === undefined) { m.sd = sd; m.coat = i * 2 + (job.ox | 0); m.body = i % 3 === 1 ? "bearded" : "man"; }
    const man = T.town && T.town.part ? T.town.part(m.role, (p) => p.w === "crew", (p) => !p.w && this.R.people.age(p) >= 14, (p) => this.R.people.age(p) >= 14) : null, look = man ? this.R.people.look(man) : null, /* he comes to work in his own clothes */ col = man && T.town.clothOf ? T.town.clothOf(man, look) : CLOTH[m.coat % CLOTH.length];
    const [x, h, y] = q.p, H = h > .02 ? j.g + h : L.heightAt(x, y) + .02, a = q.a ?? m.a ?? m.sd * 6.28, act = q.act; m.a = a;
    const pace = act === 30 ? 5.6 : act === 29 ? 7.4 : act === 32 ? 6.2 : act === 3 ? 5.2 : act === 58 ? 4.4 : 3.2;
    /* a load in the air is held while the next delivery is late: he shifts his grip, and does not pull */
    const ph = q.ph !== undefined ? q.ph : q.walked !== undefined ? q.walked * (q.climb ? 38 : 26) : (q.elapsed ?? S.time * .4) * pace + (act === 30 ? i * 3.14 + (q.hang ? .22 * Math.sin(S.time * 1.7 + i) : 0) : 0);
    const At = [x, H, y, a], Bt = [act, ph, m.sd, size * (.94 + .1 * m.sd)], Ct = [col[0], col[1], col[2], 0]; T.push(T.crew(look ? look.who : m.body), At, Bt, Ct); if (man) S.hits.push([man, x, H, y, 1]); if (q.gear) for (const g of q.gear) T.push(T.crew(g), At, Bt, Ct); T.push(T.under, [x, H, y, .095 * big], [.3, 0, 0, 0]);
    const kit = (g, x, h, z, yaw) => { const [name, k] = PIECE_OF[g] || PIECE_OF.stone; T.push(T.kit(name), [x, h, z, yaw], [0, m.sd, 0, k]); };
    if (q.piece) kit(q.piece.g, q.piece.at[0], j.g + q.piece.at[1], q.piece.at[2], q.piece.a + (q.piece.hung ? 1.57 + .10 * Math.sin(S.time * 1.9 + i) : 0));
    if (q.bench && job.stage && job.stage.prep) { const P = job.stage.prep, wood = !["stone", "ashlar", "brick"].includes(q.bench), [X, Z] = onYard(job.stage.yard, P.s * (wood ? 1.16 : 1.09), P.v + (wood ? -.10 : .30)); kit(q.bench, X, L.heightAt(X, Z) + (wood ? .108 : .066), Z, Math.atan2(job.stage.yard.a, job.stage.yard.b)); }
    if (d && (act === 32 || act === 29) && !stopped) { const beat = Math.floor(ph / 6.2831853 - .76); if (this.sound && d.stroke === act && beat === d.beat + 1) this.sound("wood", x, y); d.beat = beat; d.stroke = act; } else if (d) d.stroke = 0;
  }
  /* the work is done, or put off, or there is none for him: he takes what is left over back to the store, and is gone when he is through its door */
  send(j, m, done) {
    const { w, job, b } = j, H = this.R.haul; if (!H || !job || j.seen === undefined || S0(this.S.time - j.seen)) return; const held = m.load; const P = down(m.p, m.c, j.job && j.job.climb), g = P.length ? P[P.length - 1] : m.p; let to; try { to = H.depot("planks", g[0], g[2]); } catch (_) { to = [g[0] + 4, g[2] + 4]; }
    m.send([...P, ...this.route([g[0], g[2]], to)], "off", done ? [["carryladder", "carryplank", "carrybasket", "carryplank"][m.i % 4]][0] : null); if (P.length) m.climbs = 1; m.lay = !done && held ? .5 : 0; m.held = held; m.from = j.id; m.x0 = b.x; m.y0 = b.y; m.left = 0; m.job = { ox: job.ox, oz: job.oz, stage: null }; m.g = j.g; this.off.push(m); while (this.off.length > 12) this.off.shift(); void w;
  }
  leave(j, done) { const M = j.mates; if (!M || !M.size) return; for (const m of M.L.splice(0)) this.send(j, m, done); j.last = undefined; }
  leaving(T, size, big, dt) {
    if (!this.off.length) return; if (dt > 1.4 || dt < 0) { this.off.length = 0; return; } const S = this.S; this.off = this.off.filter((m) => { m.left += dt; let q; if (m.lay > 0) { m.lay -= dt; const k = 1 - Math.max(0, m.lay) / .5; q = { p: m.p, a: m.a, act: 57, ph: k, gear: k < .5 && m.held ? [m.held] : null }; } else { const there = m.step(dt, m.load ? 1.25 : 1.4); if (there || m.left > 40) return false; q = m.walking(); } const c = S.project(m.p[0], this.L.heightAt(m.p[0], m.p[2]), m.p[2]); if (c[0] > -60 && c[1] > -60 && c[0] < S.w + 60 && c[1] < S.h + 60) this.person({ job: m.job, g: m.g }, T, m, q, size, big, null, true); return true; });
  }
  /* the builders: drawn by army.js with everyone else */
  draw(T, K, big) {
    const S = this.S, L = this.L, size = K * big; S.laid = S.laid || new Laid(S, Batch, (name) => T.kit(name)); if (S.cam.z < 11 || !this.R.haul) S.laid.clear(); if (S.cam.z < 11) return; if (this.R.haul) this.carry(T, size, big); const dt = S.time - (this.drawn ?? S.time); this.drawn = S.time; for (const j of this.jobs.values()) { const { w, job } = j; if (!job || !w.hands && !(j.mates && j.mates.size)) continue; const c = S.project(job.ox, j.g, job.oz); if (c[0] < -400 || c[1] < -400 || c[0] > S.w + 400 || c[1] > S.h + 500) { j.seen = undefined; continue; }
      if (w.hands) this.builders(j, T, size, big); else { this.leave(j, false); continue; }
      const t = w.t;
      /* the wagon with what it takes */ const k = job.cart; if (k && w.eta <= 0) { const p = w.t / w.T, wag = (d, home) => { const X = k.x + k.a * d, Y = k.z + k.b * d, h = L.heightAt(X, Y) + .01, a = Math.atan2(k.a, k.b) + (home ? 0 : Math.PI), going = d > .01 && !(p > k.there && p < k.off), sx = Math.sin(a), cz = Math.cos(a), hx = X + sx * .60 * big, hy = Y + cz * .60 * big; T.push(T.kit("wagon"), [X, h, Y, a], [0, .5, 0, big]); T.push(T.under, [X, h, Y, .30 * big], [.42, 0, 0, 0]); T.push(T.crew("horse"), [hx, L.heightAt(hx, hy) + .01, hy, a], [going ? 13 : 12, going ? d * 24 : S.time * .8, fr(job.ox * .37), size * .97], [.2, .1, .05, 0]); T.push(T.under, [hx, L.heightAt(hx, hy) + .01, hy, .15 * big], [.4, 0, 0, 0]); }; if (p < k.there) wag(k.run * (1 - p / k.there), false); else if (p < k.off) wag(0, false); else { const d = (w.t - k.off * w.T) * .75; if (d < k.run) wag(d, true); } }
      const cue=w.eta>0||w.wait||w.held?null:job.cues.find(c=>c.a*job.secs<=t&&c.b*job.secs>t);
      if(cue&&(cue.gone||["ground","footing","chimney"].includes(cue.name))){
        const age=fr((t-cue.a*job.secs)*1.18+.24);
        if(age<.54)for(let i=0;i<4;i++){
          const k=age/.54;
          T.push(T.under,[cue.x+(hash2(i,3,1)-.5)*(.09+k*.24),j.g+cue.y+.015+k*.09,
            cue.z+(hash2(i,5,2)-.5)*(.09+k*.24),.042+.105*k],
            [0,-.34*(1-k)*Math.min(1,k*6),0,0]);
        }
      }
    }
    this.leaving(T, size, big, dt);
  }
}

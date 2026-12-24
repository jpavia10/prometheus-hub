/* What has been set down and lies there: the stores in front of the warehouse, the granary's yard, the harvest beside the fields, what waits at a building site (Joseph's homework FD-15, 24 Dec 2026).
   It was the dearest thing in the picture: every sack and every plank of his was drawn afresh in every frame, in a town of sixty buildings more than all his people together. Goods that lie still are now painted into the picture
   that is slid (still.js), like the houses. A heap somebody is at, one that has changed in the last few seconds, is drawn by itself until it comes to rest, so a piece is there the moment it is set down and gone the moment it is
   taken. And what is small on the screen is drawn with fewer triangles (lighter.js), never so few that a dot of it would look different. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; import { lighter, GRAIN, grainAt } from "./lighter.js";
/* how long a heap counts as being worked at, in seconds */ export const REST = 4;
export class Laid {
  /* S: the scene; Batch: its own; kit(name): a piece of goods, { g: its model, less: the same with fewer triangles, if they are there already }, or nothing while it is still being made */
  constructor(S, Batch, kit) { Object.assign(this, { S, Batch, kit }); this.B = new Map(); this.heaps = new Map(); this.fine = new Map(); this.ver = 0; this.sig = ""; this.l = -1; this.seen = new Set(); }
  begin() { this.seen.clear(); }
  /* he is too far away to see any of it */
  clear() { if (this.sig === "") return; this.sig = ""; this.ver++; this.heaps.clear(); for (const b of this.B.values()) { b.reset(); b.commit(); } }
  /* one heap as it is now. id: which it is; sig: what lies in it; lay(add): sets out every piece of it. always: it is never drawn by itself: whole stacks, which hardly ever change */
  heap(id, sig, lay, always) {
    let h = this.heaps.get(id); const t = this.S.time, set = () => { const L = []; lay((name, x, y, z, yaw, seed, k = 1) => L.push([name, x, y, z, yaw, 0, seed, 0, k])); return L; }; if (!h) { /* the very first picture has it in it already; one that is begun later shows at once too */ const P = this.S.slide, late = P && P.now, L = set(); this.heaps.set(id, h = { sig, L, hot: -1e9, since: late ? -1 : 0, cool: 0, add: late ? L : [] }); } else if (h.sig !== sig) {
      const was = h.L; h.sig = sig; h.L = set(); if (always) { /* what is new shows at once, if nothing had to make room for it */ const old = new Set(was.map(String)), add = h.L.filter((p) => !old.has(String(p))); h.add = h.L.length - add.length === was.length ? add : []; h.since = -1; } else { h.hot = t; h.since = -1; } }
    if (h.hot > t) h.hot = t - REST; /* the clock was put back */ this.seen.add(id); return h;
  }
  /* everything is set out: what is at rest goes to the picture, and T draws the rest */
  end(T) {
    const S = this.S, t = S.time, P = S.slide, slid = P && P.on, l = S.eye ? -1 : grainAt(S.cam.z * (S.dpr || 1)); let sig = l + "|"; for (const id of [...this.heaps.keys()]) if (!this.seen.has(id)) this.heaps.delete(id);
    for (const [id, h] of this.heaps) { h.on = slid && t - h.hot < REST; if (!h.on && h.L.length) sig += id + ":" + h.sig + ";"; }
    if (sig !== this.sig) { this.sig = sig; this.ver++; this.l = l; for (const b of this.B.values()) b.reset(); for (const h of this.heaps.values()) if (!h.on) { if (h.since < 0) h.since = this.ver; for (const p of h.L) { const b = this.batch(p[0], l); if (!b) { /* still being made: once it is there it is drawn, and does not wait for the picture */ this.sig = ""; h.since = -1; h.cool = 1; break; } b.list.push(p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]); } } for (const b of this.B.values()) b.commit(); }
    if (!slid) return; const has = (h) => h.since >= 0 && P.now && P.now.laid >= h.since && !(P.fade > 0 && P.was && P.was.laid < h.since); this.live = 0;
    for (const h of this.heaps.values()) { const L = h.on ? h.L : has(h) ? null : h.cool ? h.L : h.add; if (h.on) h.cool = 1; else if (!L) { h.cool = 0; h.add = []; } if (L) for (const p of L) { T.push(T.kit(p[0]), [p[1], p[2], p[3], p[4]], [p[5], p[6], p[7], p[8]]); this.live++; } }
  }
  batch(name, l) { const k = name + "|" + l; let b = this.B.get(k); if (!b) { const q = this.kit(name); if (!q || !q.g) return null; const g = q.g, c = new THREE.InstancedBufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) if (n !== "iA" && n !== "iB") c.setAttribute(n, a); c.setIndex(l >= 0 && q.less && q.less[l] || this.index(name, g, l)); this.B.set(k, b = new this.Batch(c, [[this.S.main, this.S.M.obj, 1]])); } return b; }
  /* the same model with fewer triangles */
  index(name, g, l) { if (l < 0) return g.index; const k = name + "|" + l; let q = this.fine.get(k); if (!q) { const a = g.attributes; q = new THREE.BufferAttribute(lighter(a.position.array, a.mtl.array, a.col.array, g.index.array, GRAIN[l], a.nrm.array), 1); this.fine.set(k, q); } return q; }
}

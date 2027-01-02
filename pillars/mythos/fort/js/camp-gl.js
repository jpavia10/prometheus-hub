/* The settlers' camp on the screen. Each part of it (camp-parts.js) is a model of its own, drawn again only while somebody is at it, and left alone when it is done: two or three small ones at a time. Its shadow is the sun's own.
   The same object shows the finished camp for as long as they live in it. */
import { LEFT } from "./camp-closing.js";
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js";
import { Mesh } from "./build.js";
import { stage } from "./camp-raising.js";
import { drawTent, wornOf, drawSkids, drawKerbs, drawShed, drawFire, drawBanner, drawTorches, drawHood, rutsOf, RUT_VERT, RUT_FRAG } from "./camp-parts.js";
import { PARK, TENTS, BAYS, ROW, SKID, goodsAt } from "./camp-raising.js";
import { onWay } from "./camp-walkin.js";
import { hash2 } from "./land.js";
const BALL = new THREE.Sphere(new THREE.Vector3(), 1), DONE = () => 1;
/* what the camp consists of: what each is called in the plan, and how it is drawn. stock: it belongs to the stockpile */
const PARTS = [["tent0", (B, g, S) => drawTent(B, g, S, 0)], ["tent1", (B, g, S) => drawTent(B, g, S, 1)], ["tent2", (B, g, S) => drawTent(B, g, S, 2)], ["fire", drawFire], ["banner", drawBanner], ["torches", drawTorches], ["kerbs", drawKerbs, 1], ["shed", drawShed, 1]];
/* the pole that is being dragged to its place: its forward end is in the hand of him who walks. [x, y, and which way the rest of it lies behind him] */
const trailOf = (plan, i, t) => { const w = plan.trail?.[i], q = plan.parts.shed?.["drag" + i]; if (!w || !q || t <= q[0]) return null; const p = w.on(Math.min(t, q[1]) + 0), a = w.on(Math.min(t, q[1]) - .22), d = Math.hypot(a[0] - p[0], a[1] - p[1]); return d > .01 ? [p[0], p[1], (a[0] - p[0]) / d, (a[1] - p[1]) / d] : null; };
const STAGES = ["roll", "hole0", "hole1", "beams", "logs", "lash", "raise", "unroll", "lines", "pull", "peg0", "peg1", "peg2", "peg3", "peg4", "peg5", "guy0", "guy1", "door0", "door1"];
/* and of the stockpile, when it is taken away (camp-raising.js, clearing) */
const OFF = { shed: ["lay", "roll", "lines", "pull", "tie0", "tie1", ...[0, 1, 2, 3].flatMap((i) => ["post" + i, "drag" + i])], kerbs: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [String(i), "s" + i]) };
/* above this many of the page's pixels to a tile every rope is drawn */ const FINE = 34;
export class CampView {
  constructor(S, toGeometry) { Object.assign(this, { S, toGeometry }); this.L = new Map(); this.glow = null; this.at = null; this.shaded = 0; }
  /* one model: made when it is first wanted, filled again when sig changes, and drawn where the camp is */
  part(id, sig, draw, shadow = true) {
    const S = this.S; let p = this.L.get(id); if (p && p.sig === sig) { this.see(p, true); return p; } const B = new Mesh(S.cam.z < FINE ? 1 : 0); draw(B);
    if (!p) this.L.set(id, p = { id, meshes: [] }); p.sig = sig; p.B = { lights: B.lights, flames: B.flames, smokes: B.smokes }; p.n = B.idx.length; if (!p.n) { this.see(p, false); return p; }
    const g = p.geo, same = g && g.attributes.position.count === B.p.length / 3 && g.index.count === B.idx.length; if (same) for (const [n, a] of [["position", B.p], ["nrm", B.n], ["uv", B.u], ["col", B.c]]) { g.attributes[n].array.set(a); g.attributes[n].needsUpdate = true; }
    else { const o = this.toGeometry(B); o.boundingSphere = BALL; o.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(this.place), 4)); o.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array([0, .37, 0, 1]), 4)); o.instanceCount = 1; if (g) g.dispose(); p.geo = o; for (const m of p.meshes) m.geometry = o; }
    if (!p.meshes.length) for (const [scene, mat, order] of [[S.main, S.M.obj, 1], ...(shadow ? [[S.shade, S.M.objD, 0]] : [])]) { const m = new THREE.Mesh(p.geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; scene.add(m); p.meshes.push(m); }
    this.fresh = true; this.see(p, true); return p;
  }
  see(p, on) { p.used = on; for (const m of p.meshes) m.visible = on && p.n > 0; }
  /* where it all is, and how the ground lies there */
  settle(at, H) {
    const k = at.join(); if (this.key === k) return; this.key = k; this.clear(); const y = H(at[0], at[1]); this.at = at; this.H = H; this.place = [at[0], y, at[1], 0]; this.g = (u, v) => H(at[0] + u, at[1] + v) - y; this.S.tuftMap?.clear(); this.S.dirty = true;
  }
  /* The parts at a moment of the plan; plan null: everything is done. stock: is there anything on the stacks, or going to be */
  frame(at, H, plan, t, { stock = true, worn = stock ? 1 : this.fade ?? 1, hood = false, tents = true, down = null } = {}) {
    this.settle(at, H); this.fresh = false; const lod = this.S.cam.z < FINE ? 1 : 0, g = this.g, seen = new Set(); let busy = false;
    for (const [id, draw, yard] of PARTS) {
      if (yard ? !stock : !tents) continue; seen.add(id);
      /* a tent that is down, or coming down (camp-life.js) */ const q = down && down[id]; if (q !== undefined && q !== null) { if (!q) { seen.delete(id); continue; } let sig = lod + "down"; for (const k of LEFT[id] || OFF[id] || STAGES) { const v = q(k); if (v > 0 && v < 1) busy = true; sig += "," + Math.round(v * 150); } if (q.sig) sig += q.sig(); this.part(id, sig, (B) => draw(B, g, q)); continue; }
      if (!plan) { this.part(id, "done" + lod, (B) => draw(B, g, DONE)); continue; }
      const keys = plan.parts[id]; let sig = lod + "", begun = false; for (const k in keys) { const v = stage(plan, id, k, t); if (v > 0) begun = true; if (v > 0 && v < 1) busy = true; sig += "," + Math.round(v * 150); } if (!begun) { seen.delete(id); continue; } const S2 = (k) => stage(plan, id, k, t); S2.trail = (i) => trailOf(plan, i, t); this.part(id, sig, (B) => draw(B, g, S2));
    }
    if (worn > 0 && (stock || tents)) { seen.add("worn"); this.worn(worn); }
    /* the poles against the long wagon */ { const P = plan?.parts.skids, goods = P && t < Math.max(P.logs?.[1] || 0, P.beams?.[1] || 0) + 2 ? goodsAt(plan, t) : null, high = (g2) => { const n = goods?.wagons[0]?.[g2] || 0; return .145 + Math.ceil(n / 13) * .0205; }, low = (g2) => { const c = plan?.parts.skids?.["cart_" + g2]; return c && t < c[1] ? [.166, SKID.to - .10] : [.016 + Math.floor((goods?.yard[g2] || 0) / BAYS[g2].c) * .0205, SKID.to + .004]; };
      const pairs = ["logs", "beams"].map((g2) => { const q = P?.[g2], k = !q ? 0 : Math.round(20 * Math.max(0, Math.min((t - q[0]) / .9, (q[1] + 1.2 - t) / .9, 1))) / 20; return { at: SKID.at[g2], k, top: k ? high(g2) : .145, foot: k ? low(g2) : [.016, SKID.to] }; }); seen.add("skids"); this.part("skids", lod + JSON.stringify(pairs), (B) => drawSkids(B, g, pairs)); }
    if (hood) { seen.add("hood"); const k = stage(plan, "hood", "back", t), q = PARK[1]; this.part("hood", lod + "/" + Math.round(k * 120), (B) => B.at(q.x, g(q.x, q.y), q.y, q.yaw, () => drawHood(B, k))); }
    for (const p of this.L.values()) if (!seen.has(p.id) && !p.ruts && p.used) { this.see(p, false); this.fresh = true; }
    /* its shadow goes up with it, a little behind */ const S = this.S; if (this.fresh && (!busy || S.time - this.shaded > .4 || S.time < this.shaded)) { this.shaded = S.time; S.shadowDirty = true; }
    this.burn();
  }
  /* the ground where they walk, as bare as it is by now */
  worn(k) {
    const S = this.S; if (!S.limeMat) return; this.rut(); const sig = Math.round(k * 24); let p = this.L.get("worn"); if (p?.sig === sig) { this.see(p, true); return; } const q = wornOf(this.g, k), o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(q.P, 3)); o.setAttribute("aR", new THREE.Float32BufferAttribute(q.R, 3)); o.setIndex(q.I); o.boundingSphere = BALL;
    if (p) { p.geo.dispose(); p.geo = o; for (const m of p.meshes) m.geometry = o; } else { const m = new THREE.Mesh(o, this.rutMat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 5; S.main.add(m); this.L.set("worn", p = { id: "worn", meshes: [m], geo: o }); } p.sig = sig; p.n = q.I.length; this.fresh = true; this.see(p, true);
  }
  rut() { const S = this.S; this.rutMat ||= (() => { const m = S.limeMat(RUT_VERT, RUT_FRAG); m.uniforms.uAt = { value: new THREE.Vector3() }; return m; })(); this.rutMat.uniforms.uAt.value.set(...this.place.slice(0, 3)); }
  /* what the wheels have left in the grass, as far as each wagon has come. s: how far along its way each is */
  ruts(at, H, walk, s) {
    this.settle(at, H); const S = this.S; if (!S.limeMat) return; this.rut();
    walk.W.slice(0, 3).forEach((w, i) => {
      const id = "ruts" + i; let p = this.L.get(id);
      if (!p || p.walk !== walk) { /* none under the trees, where the ground is roots and old leaves: they begin as the wagons come out, and only the last one, which all but stuck, has cut in deep */
        const from = Math.max(0, walk.s0[i] - 1), to = w.L - PARK[i].len * .6, P = [], soft = i === 2 ? [walk.at(2, walk.mire.t0), walk.at(2, walk.mire.t1)] : null; for (let d = from; d <= to; d += .2) { const q = onWay(w, d); P.push([q[0] - at[0], q[1] - at[1]]); }
        const deep = (d) => { d += from; const begin = Math.max(0, Math.min(1, (d - walk.s0[0] - 1.5) / 3.5)), mud = soft ? Math.max(0, 1 - Math.abs(d + .1 - (soft[0] + soft[1]) / 2) / ((soft[1] - soft[0]) / 2 + .5)) : 0; return begin * (.30 + .70 * Math.min(1, mud * 1.6)); };
        const R = rutsOf(this.g, P, i ? .158 : .176, deep), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(R.P, 3)); g.setAttribute("aR", new THREE.Float32BufferAttribute(R.R, 3)); g.setIndex(R.I); g.boundingSphere = BALL;
        if (p) for (const m of p.meshes) m.parent?.remove(m); const m = new THREE.Mesh(g, this.rutMat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; S.main.add(m); this.L.set(id, p = { id, meshes: [m], geo: g, n: R.I.length, ruts: R.at.map((d) => d + from), walk });
      }
      let n = 0; const rear = s[i] - PARK[i].len * .6; while (n < p.ruts.length - 1 && p.ruts[n + 1] <= rear) n++; p.geo.setDrawRange(0, n * 12); this.see(p, n > 0);
    });
  }
  /* lamps, flames and smoke go with the scene's own. They are set out when the picture is, so it is made again when one is lit */
  burn() {
    const o = { lamp: [], flame: [], smoke: [] }, [x, y, z] = this.place || [0, 0, 0]; let sig = ""; for (const id of ["fire", "torches"]) { const p = this.L.get(id); if (!p || !p.used) continue; const q = p.B; sig += id + q.lights.length + "/" + q.flames.length + "/" + q.smokes.length + "/" + (q.smokes[0]?.[3] || 0);
      q.lights.forEach((a) => o.lamp.push([x + a[0], y + a[1], z + a[2], a[3], a[4], a[5], 0, 0])); q.flames.forEach((a, i) => { const sd = hash2(i, id.length, 3); /* the flame itself, knee to hip high, and the shine about it */ o.flame.push([x + a[0], y + a[1], z + a[2], .26 * a[3], 0, sd, 0, 0], [x + a[0], y + a[1] + .03, z + a[2], .95 * Math.min(1, a[3] * 1.9), 1, sd, 0, 0]); }); q.smokes.forEach((a) => { for (let i = 0; i < 6; i++) o.smoke.push([x + a[0], y + a[1], z + a[2], 1, a[3], hash2(i, 9, 4), i / 6 + .37, 0]); }); }
    if (sig === this.lit) return; this.lit = sig; this.glow = sig ? o : null; this.S.dirty = this.S.lampDirty = true;
  }
  /* called when the scene is set out (scene.js, gather). live: the founding itself is on the screen and says what is to be seen */
  gather(S, near, H) {
    if (!S.directArrival) { if ((S.camp || this.stock) && near && S.campAt) this.frame(S.campAt, H, null, 0, { stock: !!this.stock, tents: S.camp, down: this.down }); else if (this.key) this.hide(); }
    if (this.glow && near) for (const k of ["lamp", "flame", "smoke"]) for (const q of this.glow[k]) S.B[k].list.push(...q);
  }
  /* no grass grows through the stacks, the tents and the fire, nor where the wagons stand (scene.js, tufts) */
  bare(x, y) { if (!this.key) return false; const u = x - this.at[0], v = y - this.at[1]; if (Math.abs(u) > 2.5 || v < -2.4 || v > 4) return false; if (Math.abs(u) < 1.1 && v > -1.0 && v < .8 || v > .9 && v < 2.4 && u > ROW.x0 - .15 && u < 1.8 || u > .8 && u < 2.1 && v > .3 && v < 2.4) return true; const on = (q, w, l, more = 0) => { const a = u - q.x, b = v - q.y, c = Math.cos(q.yaw), s = Math.sin(q.yaw), e = (a * c - b * s) * (q.side || 1); return e > -w && e < w + more && Math.abs(a * s + b * c) < l; }; /* and where the sheet of a tent is laid out first */ return TENTS.some((q) => on(q, .54, .66, .46)) || PARK.some((q, i) => on(q, i ? .46 : .34, q.len + (i ? .42 : .30))) || Math.abs(u + 1.95) < .24 && v > .8 && v < 1.75; }
  hide() { for (const p of this.L.values()) this.see(p, false); this.glow = null; this.lit = ""; }
  clear() { for (const p of this.L.values()) { for (const m of p.meshes) m.parent?.remove(m); p.geo?.dispose(); } this.L.clear(); this.glow = null; this.lit = ""; }
}

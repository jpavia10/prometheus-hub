/* Setting a house out on its ground, the way a master builder did it: pegs at the corners, a cord run from one to the next, and lime poured along it. What Joseph pulls
   is cut into the turf and filled with lime as well, like the chalk figures on the downs, and the number of floors is read off a banded rod with a flag on it.
   (23 Dec 2026: "the ui is less impressive than the building animation and outline".) The lime is ruddle, red ochre, wherever the house can't stand. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js";
import { Mesh, MAT as M } from "./build.js"; import { ringsOf } from "./plan.js"; import { FLOOR } from "./homes.js";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (t) => 1 - (1 - t) * (1 - t) * (1 - t);

/* ---- what it is made of ---- */
const OAK = "#a98457", KIT = {
  /* a split oak stake, its head beaten flat and dipped in lime, with two turns of cord */
  peg(B) { B.box(0, -.02, 0, .040, .155, .040, { m: M.PLANK, c: OAK, ao: 1, taper: .001 }); B.box(0, .135, 0, .046, .034, .046, { c: "#efeadb", ao: 1, taper: .006 }); for (const y of [.098, .112]) B.box(0, y, 0, .052, .011, .052, { c: "#cdb98c", ao: 1, taper: .003 }); },
  /* a tile's length of cord, hanging a little. How far along it a point is, is also how far it climbs (glsl.js, uSeg) */
  cord(B) { const n = 8, r = .0085, y = (t) => .108 - .026 * Math.sin(Math.PI * t), ring = (t) => [0, 1, 2, 3].map((k) => [Math.cos(k * Math.PI / 2 + .78) * r, y(t) + Math.sin(k * Math.PI / 2 + .78) * r, t]); for (let i = 0; i < n; i++) { const a = ring(i / n), b = ring((i + 1) / n), s = [i / n, i / n, (i + 1) / n, (i + 1) / n]; for (let k = 0; k < 4; k++) { const q = (k + 1) % 4, N = [Math.cos(k * Math.PI / 2 + 1.57), Math.sin(k * Math.PI / 2 + 1.57), 0]; B.poly([a[k], a[q], b[q], b[k]], { c: i % 2 ? "#e6dab6" : "#dccda3", ao: 1, st: s, n: [N, N, N, N] }); } } },
  /* the rod: a band for every floor a house can have */
  rod(B) { for (let k = 0; k < 3; k++) { B.box(0, k * FLOOR, 0, .040, FLOOR, .040, { c: k % 2 ? "#a8402a" : "#efeadb", ao: 1 }); B.box(0, (k + 1) * FLOOR - .008, 0, .058, .016, .058, { c: "#4a3524", ao: 1 }); } B.box(0, 3 * FLOOR, 0, .034, .30, .034, { m: M.PLANK, c: OAK, ao: 1 }); B.box(0, 3 * FLOOR + .30, 0, .05, .045, .05, { c: "#d9a842", ao: 1, taper: .016 }); B.box(0, -.02, 0, .12, .05, .12, { m: M.RUBBLE, c: "#9d927d", ao: 1, taper: .02 }); },
  pole(B) { B.box(0, 0, 0, .030, .52, .030, { m: M.PLANK, c: OAK, ao: 1 }); },
  /* a pennon on a sliding collar */
  flag(B) { const w = .46, h = .25, n = 7, C = "#e7b04a"; B.box(0, -.03, 0, .062, .07, .062, { c: "#4a3524", ao: 1 }); B.box(0, h - .02, 0, .056, .03, .056, { c: "#4a3524", ao: 1 }); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y = (t, s) => h / 2 + s * h / 2 * (1 - t * .96), P = [[a * w, y(a, -1), 0], [b * w, y(b, -1), 0], [b * w, y(b, 1), 0], [a * w, y(a, 1), 0]], c = i === 1 ? "#a8402a" : C; B.poly(P, { m: M.CLOTH, c, ao: 1, cloth: [a, b, b, a], uv: [[a, 0], [b, 0], [b, 1], [a, 1]] }); B.poly([P[1], P[0], P[3], P[2]], { m: M.CLOTH, c, ao: 1, cloth: [b, a, a, b], uv: [[b, 0], [a, 0], [a, 1], [b, 1]] }); } },
};
const LIME_VERT = /* glsl */`uniform mat4 projectionMatrix, viewMatrix; in vec3 position; in vec4 aT; out vec3 vW; out vec4 vT; void main(){ vW=position; vT=aT; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
/* vT: across, along, what it is (0 a line, 1 an arrow), and its colour (0 lime, 1 ruddle, 2 the one in his hand) */
const LIME_FRAG = /* glsl */`uniform float uWpp; in vec3 vW; in vec4 vT; out vec4 o;
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y); }
void main(){ float n=nz(vW.xz*21.)*.6+nz(vW.xz*53.)*.4, d; vec2 q=vT.xy;
  if(vT.z<.5) d=abs(q.x)-max(.030,1.5*uWpp); else if(vT.z>1.5){ /* a turning arrow: most of a ring, and its head */ float a=atan(q.y,q.x), R=length(q); vec2 e=vec2(cos(-.75),sin(-.75))*.20, tn=vec2(sin(.75),cos(.75)), nn=e/.20, h=q-e; float ring=max(abs(R-.20)-.042,(a<-.75&&a>-1.95)?min(length(h),length(q-vec2(cos(-1.95),sin(-1.95))*.20))-.0:-1.); float hx=dot(h,nn), hy=-dot(h,tn); d=min(ring,max((abs(hx)-.125*(.17-hy)/.19)*.84,-.02-hy)); } else { float y=q.y; float shaft=max(abs(q.x)-.062,max(-y,y-.36)); float head=max((abs(q.x)-.215*(.66-y)/.33)*.84,.33-y); d=min(shaft,head); }
  d+=(n-.5)*.020; float aa=max(fwidth(d),.0008), fill=1.-smoothstep(-aa,aa,d), cut=1.-smoothstep(-aa,aa,d-(vT.z<.5?.012:.020)-uWpp*.7); if(cut<.01) discard;
  vec3 lime=vT.w>1.5?vec3(1.,.73,.24):vT.w>.5?vec3(.62,.15,.075):vec3(.90,.885,.82); lime*=.86+.22*n; vec3 alb=mix(vec3(.075,.052,.032),lime,fill);
  vec3 r=lit(alb,vec3(0.,1.,0.),vW+vec3(0.,.01,0.),1.,0.,.25); /* it can be made out at night too */ r=max(r,alb*(vT.w>1.5?.42:.20)); r=finish(r,vW,0.); o=vec4(r,mix(cut*.62,1.,fill)*(.90+.10*n)); }`;

export class SetOut {
  /* Batch and toGeometry are the scene's own (scene.js) */
  constructor(S, Batch, toGeometry) {
    this.S = S; this.B = {}; for (const k in KIT) { const b = new Mesh(0); KIT[k](b); const m = k === "cord" ? "seg" : "obj"; this.B[k] = new Batch(toGeometry(b), [[S.main, S.M[m], 6], [S.shade, S.M[m + "D"], 0]]); }
    const g = this.geo = new THREE.BufferGeometry(); this.cap = 0; this.grow(600); const m = this.lime = new THREE.Mesh(g, S.limeMat(LIME_VERT, LIME_FRAG)); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.matrixAutoUpdate = false; S.main.add(m); this.form = this.ring = null; this.arrows = []; this.flag = this.turn = null; this.t0 = -1e9; this.was = "";
  }
  grow(n) { this.cap = n; this.P = new Float32Array(n * 3); this.T = new Float32Array(n * 4); this.geo.setAttribute("position", new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute("aT", new THREE.BufferAttribute(this.T, 4).setUsage(THREE.DynamicDrawUsage)); this.geo._maxInstanceCount = undefined; }
  /* form: { t, x0, y0, ok, out } is a house being set out, pegs and all. again: drive the pegs in afresh */
  plan(form, again) { if (form && (!this.form || again)) this.t0 = this.S.time; this.form = form; if (!form) { this.arrows = []; this.flag = null; } }
  /* the ground of something he has picked: a line of lime round it and no more */
  mark(form) { this.ring = form; }
  high(x, z) { return this.S.land.heightAt(x, z); }
  quad(a, b, c, d) { for (const q of [a, b, c, a, c, d]) { if (this.n >= this.cap) { const P = this.P, T = this.T; this.grow(this.cap * 2); this.P.set(P); this.T.set(T); } this.P.set([q[0], this.high(q[0], q[1]) + .014, q[1]], this.n * 3); this.T.set(q.slice(2, 6), this.n * 4); this.n++; } }
  line(A, B, col, k = 1) { const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1e-6, u = [dx / L, dz / L], w = .11, m = Math.max(1, Math.ceil(L * k / .5)), P = (s, v) => [A[0] + u[0] * s - u[1] * v, A[1] + u[1] * s + u[0] * v, v, s, 0, col]; const e = .03, S = (i) => -e + (L * k + (k < 1 ? 0 : 2 * e)) * i / m; for (let i = 0; i < m; i++) this.quad(P(S(i), -w), P(S(i + 1), -w), P(S(i + 1), w), P(S(i), w)); }
  arrow(a) { const c = a.k || 1, P = (v, s) => [a.x + (-a.dz * v + a.dx * (s - .33)) * c, a.y + (a.dx * v + a.dz * (s - .33)) * c, v, s, 1, a.hot ? 2 : a.bad ? 1 : 0]; for (let i = 0; i < 3; i++) for (const v of [-.26, 0]) this.quad(P(v, -.05 + i * .26), P(v, -.05 + (i + 1) * .26), P(v + .26, -.05 + (i + 1) * .26), P(v + .26, -.05 + i * .26)); }
  spin(a) { const c = a.k, R = Math.cos(a.yaw), Q = Math.sin(a.yaw), P = (u, v) => [a.x + (R * u - Q * v) * c, a.y + (-Q * u - R * v) * c, u, v, 2, 0]; for (const u of [-.32, 0]) for (const v of [-.32, 0]) this.quad(P(u, v), P(u + .32, v), P(u + .32, v + .32), P(u, v + .32)); }
  /* once a frame, before the picture is drawn */
  tick() {
    const S = this.S, age = S.time - this.t0, live = this.form && age >= 0 && age < 1.5, f = this.form, now = JSON.stringify([f && [f.t, f.x0, f.y0, f.ok, f.out && f.out.r], this.ring, this.arrows, this.flag, this.turn, live ? S.time : 0]); if (now === this.was) return; const pegs = !!f || this.had; this.had = !!f; this.was = now; this.n = 0; for (const k in this.B) this.B[k].reset();
    if (this.ring) for (const V of ringsOf(this.ring.t, this.ring.x0, this.ring.y0, .06)) V.forEach((a, i) => this.line(a, V[(i + 1) % V.length], this.ring.bad ? 1 : 0));
    if (f) for (const V of ringsOf(f.t, f.x0, f.y0, .10, f.out && ((i, j, s) => f.out.is(i, j, s) ? f.out.r : 0))) {
      const n = V.length, step = Math.min(.055, .5 / n), T = (i, late, len) => live ? clamp((age - i * step - late) / len, 0, 1) : 1; V.forEach((a, i) => {
        const b = V[(i + 1) % n], y = this.high(...a), d = T(i, 0, .17); if (d > 0) this.B.peg.list.push(a[0], y + (1 - d * d) * .55, a[1], .3 + i, 0, 0, 0, 1);
        const k = ease(T(i, .15, .22)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (k > 0 && L > .05) { this.B.cord.list.push(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), (this.high(...b) - y) * k, L * k, 0, 0); this.line(a, b, f.ok ? 0 : 1, k); } }); }
    if (!live || age > .42) { for (const a of this.arrows) this.arrow(a); if (this.turn && f) this.spin(this.turn); }
    const F = this.flag; if (F) { const y = this.high(F.x, F.y) + (F.base || 0), h = live ? F.h * ease(clamp((age - .25) / .5, 0, 1)) : F.h; this.B[F.short ? "pole" : "rod"].list.push(F.x, y, F.y, .2, 0, 0, 0, 1); this.B.flag.list.push(F.x, y + h, F.y, F.yaw, 0, 0, 0, clamp(62 / S.cam.z, 1, 1.7)); }
    for (const k in this.B) this.B[k].commit(); this.lime.visible = this.n > 0; this.geo.setDrawRange(0, this.n); this.geo.attributes.position.needsUpdate = this.geo.attributes.aT.needsUpdate = true; if (pegs) S.shadowDirty = true;
  }
}

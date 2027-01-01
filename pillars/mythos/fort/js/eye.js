/* The town seen from the street (Joseph, 23 Dec 2026, approved: "Walking the town at street level as Lord Joseph"). The land has always been drawn from the air by a camera that sees everything the same size. This is the other one: it stands
   among the houses, near things are large and far ones small, there is a sky, and the distance goes into haze. The models are the same, for they were always whole. scene.js asks it instead of its own camera while S.eye is set. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; import { COMMON, LIGHT } from "./glsl.js"; import { CHUNK } from "./scene.js"; import { PLOT, NAMES } from "./land.js"; import { FIRST } from "./feet.js";
const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* how far it sees, in tiles; how much of that is behind it; from where on the models get simpler */
export const FAR = 38, BACK = 7, HAZE = 1 / 25, PLAIN = [9, 21];
/* What is out of his sight isn't drawn (Joseph, 30 Dec 2026: "laggy as shit"). A phone held upright shows him about a tenth of what lies round him, and the street used to be drawn with all that lay within forty tiles to the left and right of him,
   half a million triangles in every picture. SLACK: how far he may turn, STRIDE: how far he may walk, before it is gone through again; CLOSE: nearer than this it stays, wherever he looks; GONE: beyond this the haze has taken it, and people and carts were drawn as far as seventeen hundred tiles away; WHOLE: beyond this one house a plainer model does;
   AHEAD, SPAN: where the shadows are, round a spot so far ahead of him and so far to each side of it */
export const SLACK = .42, STRIDE = 1.6, CLOSE = 5, GONE = FAR * 1.3, WHOLE = [8, 28], AHEAD = 7, SPAN = 11;
/* half of how wide he sees over the ground, in radians, when he looks up or down by pitch: near the corners of the picture it is more than in its middle */
export const spread = (fov, aspect, pitch) => { const t = Math.tan(fov * Math.PI / 360), d = Math.cos(pitch) - t * Math.abs(Math.sin(pitch)); return d < .2 ? Math.PI : Math.atan(t * aspect / d); };
/* may something of radius r, dx, dz from him, be seen by somebody who looks along f (its x and z)? c and s: the cosine and sine of half of how wide he sees */
export const inSight = (dx, dz, r, f, c, s) => Math.abs(dx * f[2] - dz * f[0]) * c - (dx * f[0] + dz * f[2]) * s < r;
/* how far a model reaches from where it stands, and how high: gone through once */
const reachOf = (g) => { let r = g.userData.reach; if (r) return r; let a = 0, h = 0; const p = g.attributes.position; if (p) for (let i = 0, A = p.array; i < A.length; i += 3) { const d = A[i] * A[i] + A[i + 2] * A[i + 2]; if (d > a) a = d; if (A[i + 1] > h) h = A[i + 1]; } return g.userData.reach = [Math.sqrt(a), h]; };
const STRETCHED = /^(wallSeg|wallCap|stairs|stairFoot|fenceArm|hedgeArm|palisadeArm|aqueductArm)/; let ta = new Float32Array(4096), tb = new Float32Array(4096);
const NEARBY = 7.5, SOFT = new Set(["pasture", "orchard", "meadow", "garden"]);
const SKY_VERT = /* glsl */`in vec2 aQ; out vec2 vQ; void main(){ vQ=aQ; gl_Position=vec4(aQ,.99999,1.); }`;
const SKY_FRAG = /* glsl */`uniform vec3 uRx, uRy, uRz, uTop; uniform float uDull,uKingdoms; in vec2 vQ; out vec4 o; void main(){ vec3 d=normalize(uRz+uRx*vQ.x+uRy*vQ.y); float u=max(d.y,0.); vec3 c=mix(uHaze,uTop,1.-exp(-u*3.4)); float s=max(dot(d,uSun),0.); vec3 g=uSunCol*(pow(s,900.)*7.+pow(s,60.)*.20+pow(s,7.)*.07)*(1.-uDull*.9); c+=g;
  if(d.y>.0){ vec2 p=d.xz/(d.y+.10); vec2 q=p*.035+uFocus*.0009+vec2(uTime*.0016,uTime*.0007); float n=texture(tNoise,q).g*.55+texture(tNoise,q*2.7+.3).g*.28+texture(tNoise,q*6.9-.2).g*.17; float cover=mix(.56,.30,uDull), k=smoothstep(cover,cover+.17,n)*smoothstep(.0,.16,d.y); float lit=.62+.55*smoothstep(cover+.30,cover,n); vec3 w=(uSky*.85+uSunCol*(.30+.5*pow(s,5.)))*lit*mix(1.,.62,uDull); c=mix(c,w,k*.88);
    if(uGlowy>.35){ vec2 t=d.xz/(d.y+.35)*46.; vec2 f=floor(t); float r=h21(f+3.7); vec2 e=fract(t)-.5-(vec2(h21(f),h21(f+9.1))-.5)*.6; c+=vec3(.9,.94,1.)*smoothstep(.985,1.,r)*exp(-dot(e,e)*130.)*(.5+.5*sin(uTime*2.+r*900.))*smoothstep(.35,.9,uGlowy)*(1.-k)*(1.-uDull)*1.3; } }
  // The setting sun and thin upper banks moving over Westhaven.
  float evening=uKingdoms*(1.-smoothstep(.14,.36,uSun.y))*smoothstep(.1,.5,-uSun.x)*(1.-uDull*.92);
  if(evening>.001){
    float height=max(0.,d.y);
    vec3 horizon=vec3(1.26,.36,.10), rose=vec3(.58,.18,.18), plum=vec3(.048,.067,.158);
    vec3 col=mix(horizon,rose,smoothstep(0.,.24,height));
    col=mix(col,plum,smoothstep(.12,.49,height));
    vec2 uv=vec2(dot(d.xz,vec2(.7071)),height*3.8)/(.27+height);
    uv*=vec2(.24,.47);uv.x+=uTime*.0008;
    float veil=texture(tNoise,uv).g*.62+texture(tNoise,uv*2.63).r*.23+texture(tNoise,uv*6.3).g*.15;
    float band=smoothstep(.42,.60,veil)*smoothstep(.017,.13,height);
    col=mix(col,vec3(.095,.050,.104),band*.78);
    col+=vec3(.7,.228,.092)*exp(-abs(veil-.455)*55.)*smoothstep(.04,.22,height);
    float chord=length(d-uSun);
    col+=vec3(1.,.45,.095)*(.31*exp(-chord*5.)+1.6*exp(-chord*21.));
    col+=vec3(7.,4.3,1.)*(1.-smoothstep(.028,.031,chord))*(1.-.7*band);
    c=mix(c,col,evening);
  }
  float g1=dot(c,vec3(.30,.59,.11)); c=mix(vec3(g1),c,.92); c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); o=vec4(c+(h21(gl_FragCoord.xy)-.5)/255.,1.); }`;
export class Eye {
  constructor(S, {horizon=FAR}={}) {
    this.horizon=horizon;
    this.S = S; this.cam = new THREE.PerspectiveCamera(60, 1, FIRST, Math.max(FAR * 2.4,horizon+4)); this.at = [0, 1, 0]; this.yaw = 0; this.pitch = 0; this.fov = 62; this.v = new THREE.Vector3(); this.f = [0, 0, 1]; this.D = [0, 0, 1]; this.had = null; this.shaded = null; this.was = { cam: { ...S.cam } };
    const g = new THREE.BufferGeometry(); g.setAttribute("aQ", new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)); const N = () => ({ value: new THREE.Vector3() }); this.u = { uRx: N(), uRy: N(), uRz: N(), uTop: N(), uDull: { value: 0 } };
    this.sky = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: COMMON + SKY_VERT, fragmentShader: COMMON + LIGHT + SKY_FRAG, uniforms: { ...S.U, ...this.u }, depthWrite: false })); this.sky.frustumCulled = false; /* after the houses and the ground, so that it is painted only where nothing stands before it: indoors that is nowhere */ this.sky.renderOrder = 6; S.main.add(this.sky); this.half = Math.PI; this.due = false; S.grid = () => this.ground();
  }
  leave() { const S = this.S; delete S.grid; S.main.remove(this.sky); this.sky.geometry.dispose(); this.sky.material.dispose(); S.eye = null; Object.assign(S.cam, this.was.cam); S.U.uEye.value.w = 0; S.gathered = S.shadowAtView = S.lampAtView = null; S.dirty = S.shadowDirty = S.lampDirty = true; }
  /* before the scene does its sums: the middle of what is to be gathered lies ahead */
  place() { const c = this.S.cam, y = this.yaw, d = (FAR - BACK) / 2; this.f = [-Math.sin(y), 0, -Math.cos(y)]; c.yaw = y; c.z = 40; c.x = this.at[0] + this.f[0] * d; c.y = this.at[2] + this.f[2] * d; }
  /* after them: how much is covered, and which way is up */
  set() {
    const S = this.S, U = S.U, p = this.pitch, cp = Math.cos(p), sp = Math.sin(p), f = this.f, a = this.at, D = [f[0] * cp, sp, f[2] * cp]; S.hw = (FAR + BACK) * .46; S.hd = (FAR + BACK) / 2; S.up = [-f[0] * sp, cp, -f[2] * sp]; S.vdir = [-D[0], -D[1], -D[2]]; this.D = D; const cam = this.cam; cam.fov = this.fov; cam.aspect = S.w / S.h; cam.position.set(...a); cam.up.set(0, 1, 0); cam.lookAt(a[0] + D[0], a[1] + D[1], a[2] + D[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const t = Math.tan(this.fov * Math.PI / 360), R = S.right, k = S.sky, dull = S.storm ? S.storm.cover : 0; this.u.uRx.value.set(R[0] * t * cam.aspect, 0, R[2] * t * cam.aspect); this.u.uRy.value.set(S.up[0] * t, S.up[1] * t, S.up[2] * t); this.u.uRz.value.set(...D); this.u.uDull.value = dull; const night = k.glow || 0; /* the haze is the color of the air low down: the sky's, with some of the sun's in it */ const air = k.sky.map((v, i) => (v * [.84, .92, 1.06][i] + k.sunCol[i] * (.10 + .04 * (2 - i))) * (1 - .30 * night)); if(S.land?.world?.kingdoms && k.day && k.sun[0]<-.1) {
      const glow=clamp((.36-k.sun[1])/.22,0,1)*(1-.92*dull);
      for(let i=0;i<3;i++) air[i]+=([.86,.24,.075][i]-air[i])*glow;
    }
    U.uHaze.value.set(...air); this.u.uTop.value.set(...k.sky.map((v, i) => v * [.42, .66, 1.12][i] * (1 - .35 * night))); U.uEye.value.set(a[0], a[1], a[2], HAZE*FAR/this.horizon); U.uEyeP.value = 2 * t / (S.h * S.dpr) * 1.7;
  }
  /* the ground under what he sees: from a little behind him to where the haze ends, and no wider than that. Behind him lay as much again, and to his sides more */
  ground() {
    const S=this.S,c=S.cam,old={x:c.x,y:c.y,z:c.z,hw:S.hw,hd:S.hd};
    // A tree card can be seen beyond the old ground cut. At Westhaven
    // carry the real ground to the outer reefs. A coarser mesh there
    // keeps the ordinary street view and its near-field cost unchanged.
    const far=this.horizon;
    const half=Math.min(1.2,spread(this.fov,S.w/S.h,Math.abs(this.pitch)<.3?.3:1.2));
    c.z=far>FAR?8:16;
    const over=210*6/c.z*S.cp/S.sp;
    S.hw=Math.min(far>FAR?far*1.35:old.hw,far*Math.tan(half)+1.5);
    S.hd=(far+3-over)/2;
    c.x=this.at[0]+this.f[0]*(far-S.hd);
    c.y=this.at[2]+this.f[2]*(far-S.hd);
    const g=Object.getPrototypeOf(S).grid.call(S,S.hw,S.hd);
    Object.assign(c,{x:old.x,y:old.y,z:old.z});
    S.hw=old.hw;S.hd=old.hd;
    return g;
  }
  /* the models of a square of the land: whole near by, simpler farther off, none of it when it lies behind him. x, z: its middle */
  lod(x, z) { const dx = x - this.at[0], dz = z - this.at[2], d = Math.max(0, hyp(dx, dz) - CHUNK * .6); return dx * this.f[0] + dz * this.f[2] < -CHUNK * .8 ? -1 : d < PLAIN[0] ? 0 : d < PLAIN[1] ? 1 : 2; }
  /* What was gathered goes by squares of fifteen tiles. Now each thing by itself: a house some way off is drawn with a plainer model, and what he can't see is left out. What throws a shadow where he sees it is drawn for the shadows all the same,
     and with the plainer model as well, unless it stands beside him. In every list come first those that are both, then those he only sees, or those that only throw a shadow: b.nSeen and b.nCast say how many of the list each picture takes (b.cast is the batch's own way to a plainer shadow, scene.js) */
  sort() {
    const S = this.S, a = this.at, half = Math.min(Math.PI, this.half + SLACK), box = this.sunny(), push = (b, A, B, q) => b.list.push(A[q], A[q + 1], A[q + 2], A[q + 3], B[q], B[q + 1], B[q + 2], B[q + 3]), of = (l) => [...S.batches].map(([n, b]) => { const i = n.lastIndexOf("|"); return { k: n.slice(0, i), l: +n.slice(i + 1), b }; }).filter((e) => l === undefined || e.l === l); this.extra = new Map();
    for (const l of [0, 1]) for (const { k, b } of of(l)) { const n = b.list.n; if (!n) continue; const { A, B } = b.list; let m = 0, far; for (let i = 0; i < n; i++) { const q = i * 4; if (hyp(A[q] - a[0], A[q + 2] - a[2]) > WHOLE[l] && (far ??= S.tryBatch(k, l + 1)) && far !== b) { push(far, A, B, q); continue; } if (m !== i) for (let j = 0, w = m * 4; j < 4; j++) { A[w + j] = A[q + j]; B[w + j] = B[q + j]; } m++; } b.list.n = m; }
    for (const { k, l, b } of of()) { if (!b.list.n) continue; const [r, h] = reachOf(b.geo), long = STRETCHED.test(k); this.sift(b, (A, B, q) => (long ? r + 1 + B[q + 1] : r * B[q + 3]) + .1, (A, B, q) => (long ? 1 : B[q + 3]) * h + Math.max(0, B[q]), half, box, !l && !long ? S.tryBatch(k, 1) : null); }
    for (const [b, L] of this.extra) { const was = b.list.n; if (!was) b.nSeen = 0; for (const [A, B, n] of L) b.list.add(A.subarray(0, n * 4), B.subarray(0, n * 4)); b.nCast = b.list.n; }
    this.sift(S.B.tree, (A, B, q) => A[q + 3] * .8, (A, B, q) => A[q + 3] * 1.3, half, box); this.sift(S.B.tuft, () => .5, null, half, null);
  }
  /* plain: the list of the plainer model, that throws the shadows of what isn't beside him */
  sift(b, wide, high, half, box, plain) {
    const L = b.list, { A, B, n } = L, a = this.at, f = this.f, C = Math.cos(half), W = Math.sin(half), P = plain && plain !== b ? { A: new Float32Array(n * 4), B: new Float32Array(n * 4), n: 0 } : null; if (ta.length < n * 4) { ta = new Float32Array(A.length); tb = new Float32Array(A.length); } let c = 0, e = 0; const put = (T, U, to, q) => { for (let j = 0; j < 4; j++) { T[to + j] = A[q + j]; U[to + j] = B[q + j]; } };
    for (let i = 0; i < n; i++) { const q = i * 4, r = wide(A, B, q), dx = A[q] - a[0], dz = A[q + 2] - a[2], near = dx * dx + dz * dz < (CLOSE + r) * (CLOSE + r), sees = near || inSight(dx, dz, r + STRIDE, f, C, W), dark = box && box(A[q], A[q + 1], A[q + 2], r, high(A, B, q)); if (P) { if (dark && !near) put(P.A, P.B, P.n++ * 4, q); if (near) put(A, B, c++ * 4, q); else if (sees) put(ta, tb, e++ * 4, q); } else if (sees) put(A, B, c++ * 4, q); else if (dark) put(ta, tb, e++ * 4, q); }
    A.set(ta.subarray(0, e * 4), c * 4); B.set(tb.subarray(0, e * 4), c * 4); L.n = c + e; b.nSeen = P ? c + e : c; b.nCast = P ? c : c + e; if (P && P.n) { const x = this.extra.get(plain); x ? x.push([P.A, P.B, P.n]) : this.extra.set(plain, [[P.A, P.B, P.n]]); }
  }
  /* what he sees, or what throws the shadows */
  only(k) { const S = this.S; for (const b of [...S.batches.values(), S.B.tree]) if (b.list.n && b[k] !== undefined) { b.geo.instanceCount = b[k]; b.meshes[k === "nCast" ? 1 : 0].visible = b[k] > 0; } }
  /* does something at x, y, z, r wide and h high, throw a shadow on the part of the ground that gets shadows: the same box along the sun's rays that scene.js draws them in (drawShadow) */
  sunny() {
    const S = this.S, s = S.sky.sun, R = S.right, F = S.fwd, f = [this.at[0] + this.f[0] * AHEAD, S.gy, this.at[2] + this.f[2] * AHEAD], up = Math.abs(s[1]) > .95 ? [0, 0, 1] : [0, 1, 0], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], X = cross(up, s), l = Math.hypot(...X), Y = cross(s, X.map((v) => v / l)); for (let i = 0; i < 3; i++) X[i] /= l;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const h of [-.5, 2.2]) { const q = [(R[0] * i + F[0] * j) * SPAN, h, (R[2] * i + F[2] * j) * SPAN], u = q[0] * X[0] + q[1] * X[1] + q[2] * X[2], v = q[0] * Y[0] + q[1] * Y[1] + q[2] * Y[2]; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    return (x, y, z, r, h) => { const p = x - f[0], q = y + h / 2 - f[1], w = z - f[2], u = p * X[0] + q * X[1] + w * X[2], v = p * Y[0] + q * Y[1] + w * Y[2], k = Math.hypot(r, h / 2); return u > x0 - k && u < x1 + k && v > y0 - k && v < y1 + k; };
  }
  /* short grass about his feet, finer than the map ever shows: in patches, not on roads or floors, always in the same places */
  grass() {
    this.sort?.(); const S = this.S, L = S.land, o = S.B.tuft.list, st = .27, n = Math.ceil(NEARBY / st), cx = Math.floor((this.at[0] + this.f[0] * 3) / st), cz = Math.floor((this.at[2] + this.f[2] * 3) / st), gk = `${cx >> 1},${cz >> 1}`;
    if (this._gk === gk && this._ga) { o.add(this._ga, this._gb); return; }
    const h = (a, b, k) => { const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, A = [], B = [];
    for (let j = cz - n; j <= cz + n; j++) for (let i = cx - n; i <= cx + n; i++) { const a = h(i, j, 1), x = (i + h(i, j, 2)) * st, z = (j + h(i, j, 3)) * st, X = Math.floor(x), Z = Math.floor(z); if (hyp(i - cx, j - cz) > n || a > .14 + .75 * Math.pow(h(X >> 1, Z >> 1, 5), 1.6)) continue; const p = L.plotAt(X, Z), t = p ? p.type[(Z - p.y0) * PLOT + X - p.x0] : 0; if (t && !SOFT.has(NAMES[t - 1]) || S.roadAt(x, z) < 1.8) continue; const g = L.heightAt(x, z); if (g < -.4) continue; A.push(x, g, z, .15 + .15 * h(i, j, 6)); B.push(a > .97 ? 4 : a > .4 ? 7 : 0, h(i, j, 7), 0, 0); }
    this._gk = gk; this._ga = new Float32Array(A); this._gb = new Float32Array(B); o.add(this._ga, this._gb);
  }
  turned(v, move, turn) { if (!v) return true; const d = Math.abs(((this.yaw - v.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI); return d > turn || hyp(this.at[0] - v.x, this.at[2] - v.z) > move; }
  /* is somebody dx, dz from him in the picture, give or take r? For what is set out anew in every picture: people, carts */
  sees(dx, dz, r) { const h = this.half + .12; return dx * dx + dz * dz < GONE * GONE && inSight(dx, dz, r, this.f, Math.cos(h), Math.sin(h)); }
  /* The lists, and the shadows in the picture after that: never both in one. Both stand for where he was when the lists were made, a few steps back at most */
  prepare() {
    const S = this.S, G = this.had; this.half = spread(this.fov, S.w / S.h, this.pitch);
    if (S.dirty || this.turned(G, STRIDE, SLACK + G?.half - this.half)) { /* everything changes in every picture: then the shadows can't wait for a quiet one */ const now = this.due; S.dirty = S.soft = false; const t = performance.now(); S.gather(1); S.stats.gatherMs = performance.now() - t; if (S.more) S.dirty = true; this.had = { x: this.at[0], z: this.at[2], yaw: this.yaw, half: this.half, f: this.f, right: S.right, fwd: S.fwd, gy: S.gy }; this.only("nSeen"); S.shadowDirty = false; this.due = true; if (now || !this.shaded) this.shadows(); }
    else if (S.shadowDirty || this.due) this.shadows();
    if (S.lampDirty || S.sky.lamp > .01 && S.lampStale) { S.drawLamps(); S.lampStale = false; }
  }
  /* only where he can see them well: finer for being fewer */
  shadows() {
    const S = this.S, H = this.had, c = S.cam, k = { x: c.x, y: c.y }, was = { hw: S.hw, hd: S.hd, gy: S.gy, right: S.right, fwd: S.fwd }; c.x = H.x + H.f[0] * AHEAD; c.y = H.z + H.f[2] * AHEAD; Object.assign(S, { hw: SPAN, hd: SPAN, gy: H.gy, right: H.right, fwd: H.fwd });
    this.only("nCast"); S.drawShadow([1, 1]); this.only("nSeen"); Object.assign(c, k); Object.assign(S, was); this.shaded = H; this.due = false;
  }
  project(x, y, z) { const v = this.v.set(x, y, z); if ((x - this.at[0]) * this.D[0] + (y - this.at[1]) * this.D[1] + (z - this.at[2]) * this.D[2] < .05) return [-9999, -9999]; v.project(this.cam); return [(v.x + 1) / 2 * this.S.w, (1 - v.y) / 2 * this.S.h]; }
}

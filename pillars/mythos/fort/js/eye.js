/* The town seen from the street (Joseph, 23 Dec 2026, approved: "Walking the town at street level as Lord Joseph"). The land has always been drawn from the air by a camera that sees everything the same size. This is the other one: it stands
   among the houses, near things are large and far ones small, there is a sky, and the distance goes into haze. The models are the same, for they were always whole. scene.js asks it instead of its own camera while S.eye is set. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; import { COMMON, LIGHT } from "./glsl.js"; import { CHUNK } from "./scene.js"; import { PLOT, NAMES } from "./land.js";
const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* how far it sees, in tiles; how much of that is behind it; from where on the models get simpler */
export const FAR = 38, BACK = 7, HAZE = 1 / 25, PLAIN = [9, 21];
/* how far round him the town is drawn while he is in a house and sees it only through a door or a window, whichever way he turns */ const ROUND = 16; const NEARBY = 7.5, SOFT = new Set(["pasture", "orchard", "meadow", "garden"]);
const SKY_VERT = /* glsl */`in vec2 aQ; out vec2 vQ; void main(){ vQ=aQ; gl_Position=vec4(aQ,.99999,1.); }`;
const SKY_FRAG = /* glsl */`uniform vec3 uRx, uRy, uRz, uTop; uniform float uDull; in vec2 vQ; out vec4 o; void main(){ vec3 d=normalize(uRz+uRx*vQ.x+uRy*vQ.y); float u=max(d.y,0.); vec3 c=mix(uHaze,uTop,1.-exp(-u*3.4)); float s=max(dot(d,uSun),0.); vec3 g=uSunCol*(pow(s,900.)*7.+pow(s,60.)*.20+pow(s,7.)*.07)*(1.-uDull*.9); c+=g;
  if(d.y>.0){ vec2 p=d.xz/(d.y+.10); vec2 q=p*.035+uFocus*.0009+vec2(uTime*.0016,uTime*.0007); float n=texture(tNoise,q).g*.55+texture(tNoise,q*2.7+.3).g*.28+texture(tNoise,q*6.9-.2).g*.17; float cover=mix(.56,.30,uDull), k=smoothstep(cover,cover+.17,n)*smoothstep(.0,.16,d.y); float lit=.62+.55*smoothstep(cover+.30,cover,n); vec3 w=(uSky*.85+uSunCol*(.30+.5*pow(s,5.)))*lit*mix(1.,.62,uDull); c=mix(c,w,k*.88);
    if(uGlowy>.35){ vec2 t=d.xz/(d.y+.35)*46.; vec2 f=floor(t); float r=h21(f+3.7); vec2 e=fract(t)-.5-(vec2(h21(f),h21(f+9.1))-.5)*.6; c+=vec3(.9,.94,1.)*smoothstep(.985,1.,r)*exp(-dot(e,e)*130.)*(.5+.5*sin(uTime*2.+r*900.))*smoothstep(.35,.9,uGlowy)*(1.-k)*(1.-uDull)*1.3; } }
  float g1=dot(c,vec3(.30,.59,.11)); c=mix(vec3(g1),c,.92); c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); o=vec4(c+(h21(gl_FragCoord.xy)-.5)/255.,1.); }`;
export class Eye {
  constructor(S) {
    this.S = S; this.cam = new THREE.PerspectiveCamera(60, 1, .035, FAR * 2.4); this.at = [0, 1, 0]; this.yaw = 0; this.pitch = 0; this.fov = 62; this.v = new THREE.Vector3(); this.f = [0, 0, 1]; this.D = [0, 0, 1]; this.had = null; this.shaded = null; this.was = { cam: { ...S.cam } };
    const g = new THREE.BufferGeometry(); g.setAttribute("aQ", new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)); const N = () => ({ value: new THREE.Vector3() }); this.u = { uRx: N(), uRy: N(), uRz: N(), uTop: N(), uDull: { value: 0 } };
    this.sky = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: COMMON + SKY_VERT, fragmentShader: COMMON + LIGHT + SKY_FRAG, uniforms: { ...S.U, ...this.u }, depthWrite: false, depthTest: false })); this.sky.frustumCulled = false; this.sky.renderOrder = -1000; S.main.add(this.sky);
  }
  leave() { const S = this.S; S.main.remove(this.sky); this.sky.geometry.dispose(); this.sky.material.dispose(); S.eye = null; Object.assign(S.cam, this.was.cam); S.U.uEye.value.w = 0; S.gathered = S.shadowAtView = S.lampAtView = null; S.dirty = S.shadowDirty = S.lampDirty = true; }
  /* before the scene does its sums: the middle of what is to be gathered lies ahead */
  place() { const c = this.S.cam, y = this.yaw, d = this.within ? 0 : (FAR - BACK) / 2; this.f = [-Math.sin(y), 0, -Math.cos(y)]; c.yaw = y; c.z = 40; c.x = this.at[0] + this.f[0] * d; c.y = this.at[2] + this.f[2] * d; }
  /* after them: how much is covered, and which way is up */
  set() {
    const S = this.S, U = S.U, p = this.pitch, cp = Math.cos(p), sp = Math.sin(p), f = this.f, a = this.at, D = [f[0] * cp, sp, f[2] * cp]; S.hw = this.within ? ROUND : (FAR + BACK) * .46; S.hd = this.within ? ROUND : (FAR + BACK) / 2; S.up = [-f[0] * sp, cp, -f[2] * sp]; S.vdir = [-D[0], -D[1], -D[2]]; this.D = D; const cam = this.cam; cam.fov = this.fov; cam.aspect = S.w / S.h; cam.position.set(...a); cam.up.set(0, 1, 0); cam.lookAt(a[0] + D[0], a[1] + D[1], a[2] + D[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const t = Math.tan(this.fov * Math.PI / 360), R = S.right, k = S.sky, dull = S.storm ? S.storm.cover : 0; this.u.uRx.value.set(R[0] * t * cam.aspect, 0, R[2] * t * cam.aspect); this.u.uRy.value.set(S.up[0] * t, S.up[1] * t, S.up[2] * t); this.u.uRz.value.set(...D); this.u.uDull.value = dull; const night = k.glow || 0; /* the haze is the color of the air low down: the sky's, with some of the sun's in it */ const air = k.sky.map((v, i) => (v * [.84, .92, 1.06][i] + k.sunCol[i] * (.10 + .04 * (2 - i))) * (1 - .30 * night)); U.uHaze.value.set(...air); this.u.uTop.value.set(...k.sky.map((v, i) => v * [.42, .66, 1.12][i] * (1 - .35 * night))); U.uEye.value.set(a[0], a[1], a[2], HAZE); U.uEyeP.value = 2 * t / (S.h * S.dpr) * 1.7;
  }
  /* the models of a square of the land: whole near by, simpler farther off, none of it when it lies behind him. x, z: its middle */
  lod(x, z) { const dx = x - this.at[0], dz = z - this.at[2], d = Math.max(0, hyp(dx, dz) - CHUNK * .6); return !this.within && dx * this.f[0] + dz * this.f[2] < -CHUNK * .8 ? -1 : d < PLAIN[0] ? 0 : d < PLAIN[1] ? 1 : 2; }
  /* short grass about his feet, finer than the map ever shows: in patches, not on roads or floors, always in the same places */
  grass() {
    const S = this.S, L = S.land, o = S.B.tuft.list, st = .27, n = Math.ceil(NEARBY / st), cx = Math.floor((this.at[0] + this.f[0] * 3) / st), cz = Math.floor((this.at[2] + this.f[2] * 3) / st), gk = `${cx >> 1},${cz >> 1}`;
    if (this._gk === gk && this._ga) { o.add(this._ga, this._gb); return; }
    const h = (a, b, k) => { const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, A = [], B = [];
    for (let j = cz - n; j <= cz + n; j++) for (let i = cx - n; i <= cx + n; i++) { const a = h(i, j, 1), x = (i + h(i, j, 2)) * st, z = (j + h(i, j, 3)) * st, X = Math.floor(x), Z = Math.floor(z); if (hyp(i - cx, j - cz) > n || a > .14 + .75 * Math.pow(h(X >> 1, Z >> 1, 5), 1.6)) continue; const p = L.plotAt(X, Z), t = p ? p.type[(Z - p.y0) * PLOT + X - p.x0] : 0; if (t && !SOFT.has(NAMES[t - 1]) || S.roadAt(x, z) < 1.8) continue; const g = L.heightAt(x, z); if (g < -.4) continue; A.push(x, g, z, .15 + .15 * h(i, j, 6)); B.push(a > .97 ? 4 : a > .4 ? 7 : 0, h(i, j, 7), 0, 0); }
    this._gk = gk; this._ga = new Float32Array(A); this._gb = new Float32Array(B); o.add(this._ga, this._gb);
  }
  turned(v, move, turn) { if (!v || !!v.within !== !!this.within) return true; if (this.within) return hyp(this.at[0] - v.x, this.at[2] - v.z) > move; const d = Math.abs(((this.yaw - v.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI); return d > turn || hyp(this.at[0] - v.x, this.at[2] - v.z) > move; }
  prepare() {
    const S = this.S, me = () => ({ x: this.at[0], z: this.at[2], yaw: this.yaw, within: this.within }); if (S.dirty || this.turned(this.had, 3.5, .42)) { S.dirty = S.soft = false; const t = performance.now(); S.gather(1); S.stats.gatherMs = performance.now() - t; if (S.more) S.dirty = true; else this.had = me(); }
    /* shadows only where he can see them well: finer for being fewer */ if (S.shadowDirty || this.turned(this.shaded, 1.6, .5)) { const c = S.cam, k = { x: c.x, y: c.y, hw: S.hw, hd: S.hd, gy: S.gy }; { const d = this.within ? 0 : 7; c.x = this.at[0] + this.f[0] * d; c.y = this.at[2] + this.f[2] * d; } S.hw = S.hd = 11; S.drawShadow([1, 1]); c.x = k.x; c.y = k.y; S.hw = k.hw; S.hd = k.hd; this.shaded = me(); }
    if (S.lampDirty || S.sky.lamp > .01 && S.lampStale) { S.drawLamps(); S.lampStale = false; }
  }
  project(x, y, z) { const v = this.v.set(x, y, z); if ((x - this.at[0]) * this.D[0] + (y - this.at[1]) * this.D[1] + (z - this.at[2]) * this.D[2] < .05) return [-9999, -9999]; v.project(this.cam); return [(v.x + 1) / 2 * this.S.w, (1 - v.y) / 2 * this.S.h]; }
}

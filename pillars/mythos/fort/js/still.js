/* What stands still is drawn once and slid (Joseph's homework FD-2, 24 Dec 2026: "draw the ground and everything that stands still once and slide it while the view moves").
   The view is flat (no perspective), so going along the land is the same picture moved by so many pixels. That picture, a little larger than the screen, is painted a strip at a time, one or a few strips each
   frame, with the scene's own models and materials; when all its strips are done it takes the place of the last one, over a few frames, so that the wind in the leaves and the flicker of the lamps go on without a step.
   Each frame then costs one strip, one copy, and what really moves: people, beasts, sails, flags, fires, smoke, and the water. The water is always the scene's own, drawn fresh: the picture remembers where there is water
   and how far away everything is, so whoever walks behind a house is still behind it.
   When he goes faster than the strips can follow, the picture he is leaving is copied along and only the two edges that come into view are painted.
   While he zooms, the last picture is stretched or shrunk, as a map does, and people and water are drawn sharp on top; a new one is painted when it no longer covers the view or has grown too coarse, and again when he stops
   (Claude, 24 Dec 2026: every frame of a zoom used to be drawn whole, and the game opens with one). When something is built or taken down the picture is painted afresh in that same frame.
   While he zooms on, the next picture is painted a few strips a frame too, at the size he will have come to (it used to be painted all at once, a dozen frames' work in one, several times in every zoom).
   Rain slides as well: the town is drawn upside down once for each picture, for its puddles, and a new picture every third of a second makes them shiver. Lightning and a spell's light come and go too fast for that, so they are laid
   over the picture as it is shown; what is painted is always the town without them.
   When it cannot help it stands aside and the scene draws everything as it always did: while he turns (with fewer pixels, for as long as he turns), while something rises, while he looks inside a building. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; import { Turf } from "./turf.js";
export const STRIPS = 16; const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), even = (v) => 2 * Math.round(v / 2); /* some glass is a fine chequer of whole pixels, and must fall on the same ones */
/* room to slide in, in the page's pixels, sideways and up and down */
export const ROOM = [40, 64];
/* how many strips a frame. fast: how much of that room he goes in one frame. A picture must be done, and shown for as long again, before he has left it; when he hardly moves there is no hurry, and few are painted: low */
export const pace = (fast, low = 1) => clamp(STRIPS / Math.max(2, Math.floor((1.94 / Math.max(fast, 1e-4) - 1) / 2)), low, STRIPS / 2);
/* how much a picture may be stretched while he zooms */ const SOFT = 1.5;
/* how far the shadows reach beyond the view, sideways and up and down: as far as a picture may lie */
const shade = (S) => [S.w, S.h].map((n, i) => Math.max(1.18, 1.06 + ROOM[i] * 2 / n));
/* what moves by itself inside a model: water, a fall, embers, and a flag or a sheet that hangs free */
const MOVES = new Set([16, 17, 21]), FREE = 60;
const COPY_VERT = "in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }", COPY_FRAG = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tA, tB, tD; uniform vec2 uA, uB; uniform float uK, uZ, uD, uE; uniform vec2 uG; uniform vec3 uFog; uniform float uPhoto, uExpo, uHaze; uniform vec4 uSee; uniform vec3 uHazeAt; out vec4 o;
/* light that comes and goes, a bolt's or a spell's, is laid over the picture: where every spot of it lies is known from how far away it is, and which way it faces from its neighbours. uLay: the middle of the view, one pixel to the side, one up, and the way to the eye */
uniform vec3 uLay[4]; uniform vec4 uLayK; uniform int uSpellN; uniform vec4 uSpell[4]; uniform vec3 uSpellC[4]; uniform vec3 uBolt, uSunD; uniform float uDay;
/* The far side of the view is a little hazier than the near side (finish, in glsl.js), so the haze belongs to the view and not to the land: it is moved along with him. uSee: how a pixel and its depth lie along the way ahead; uHazeAt: where the view and the two pictures have their middle */
/* from the light in the scene to what the screen shows (finish), and back again */
vec3 tint(float g){ return mix(vec3(.90,.95,1.06),vec3(1.03,1.,.94),smoothstep(.02,.35,g))*mix(.80,1.,smoothstep(.0,.22,g)); }
const vec3 LUM=vec3(.30,.59,.11);
vec3 shown(vec3 c){ c=max(c,0.); if(uPhoto>.5){ float g=dot(c,LUM); c=mix(vec3(g),c,.80)*tint(g); } c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 light(vec3 c){ c=pow(c,vec3(2.2)); vec3 a=2.51-2.43*c, b=.03-.59*c; c=(sqrt(b*b+.56*a*c)-b)/(2.*a)/uExpo; if(uPhoto>.5){ float g=dot(c,LUM); vec3 h=c; for(int i=0;i<4;i++){ h=c/tint(g); g=dot(h,LUM); } c=g+(h-g)/.80; } return c; }
float haze(float d){ return clamp(d*.16+.03,0.,.22)*uHaze; }
vec3 lamps(vec3 c, float z){ if(uSpellN<1&&uBolt.x<.002) return c; vec2 q=gl_FragCoord.xy-uLayK.xy; vec3 P=uLay[0]+uLay[1]*q.x+uLay[2]*q.y+uLay[3]*(uLayK.z-z*uLayK.w), n=cross(dFdx(P),dFdy(P)); n/=max(length(n),1e-6); if(dot(n,uLay[3])<0.) n=-n; vec3 l=uBolt*(max(dot(n,uSunD),0.)*.7+.4);
  for(int i=0;i<4;i++){ if(i>=uSpellN) break; vec3 d=uSpell[i].xyz-P; float r=length(d), f=max(1.-r/uSpell[i].w,0.); if(f>0.) l+=.55*uSpellC[i]*(f*f/(1.+7.*r*r)*(max(dot(n,d/max(r,.01)),0.)*.8+.2)); }
  if(l.r+l.g+l.b<.004) return c; vec3 a=light(c); return shown(a+(a/uDay+.012)*l); }
/* the picture at another size: between its pixels for the colour, the nearest one for how far away it is */
void main(){ if(uG.x!=1.){ vec2 q=gl_FragCoord.xy*uG+uA, f=q-.5; ivec2 n=ivec2(floor(q)), i=ivec2(floor(f)), m=textureSize(tA,0)-1; f-=vec2(i); vec4 a=texelFetch(tA,clamp(n,ivec2(0),m),0); float d=texelFetch(tD,clamp(n,ivec2(0),m),0).r;
    vec3 c=mix(mix(texelFetch(tA,clamp(i,ivec2(0),m),0).rgb,texelFetch(tA,clamp(i+ivec2(1,0),ivec2(0),m),0).rgb,f.x),mix(texelFetch(tA,clamp(i+ivec2(0,1),ivec2(0),m),0).rgb,texelFetch(tA,clamp(i+1,ivec2(0),m),0).rgb,f.x),f.y);
    float z=clamp(d*uD+uZ+uE*gl_FragCoord.y,0.,1.); o=vec4(lamps(c,z),1.); gl_FragDepth=a.a<.004||d>=1.?1.:z; return; }
  ivec2 p=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(tA,p+ivec2(uA),0); float d=texelFetch(tD,p+ivec2(uA),0).r; vec3 c=a.rgb, b=uK>0.?texelFetch(tB,p+ivec2(uB),0).rgb:vec3(0.);
  if(uHaze>.004){ vec3 f=uFog;
    float at=uSee.x+gl_FragCoord.y*uSee.y+d*uSee.z, k=1.-haze(at-uHazeAt.x); float ka=k/(1.-haze(at-uHazeAt.y)), kb=k/(1.-haze(at-uHazeAt.z)); if(abs(ka-1.)>.0005) c=shown(f+(light(c)-f)*ka); if(uK>0.&&abs(kb-1.)>.0005) b=shown(f+(light(b)-f)*kb); }
  if(uK>0.) c=mix(c,b,uK); o=vec4(lamps(c,clamp(d+uZ,0.,1.)),1.); /* where there is water the way is left open for it */ gl_FragDepth=a.a<.004||d>=1.?1.:clamp(d+uZ,0.,1.); }`;
/* The same when there is nothing to work out: the picture as it is, or the last one still showing through it. That is nearly every frame, and the whole screen goes through here (Joseph's homework FD-15, 24 Dec 2026: from close by, this was the dearest thing in a frame) */
const JUST = (two) => `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tA, tB, tD; uniform vec2 uA, uB; uniform float uK, uZ; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), q=p+ivec2(uA); vec4 a=texelFetch(tA,q,0); float d=texelFetch(tD,q,0).r; o=vec4(${two ? "mix(a.rgb,texelFetch(tB,p+ivec2(uB),0).rgb,uK)" : "a.rgb"},1.); gl_FragDepth=a.a<.004||d>=1.?1.:clamp(d+uZ,0.,1.); }`;
/* which of the three: 0 just the picture, 1 two of them, 2 everything has to be thought of. o: { other: at another size, haze, bolt, spells, fade } */
export const howShown = (o) => (o.other || o.haze > .004 || o.bolt >= .002 || o.spells > 0 ? 2 : o.fade > 0 ? 1 : 0);
/* the triangles of a model that stand still and those that don't; null when all of them stand */
export function parts(g) {
  if (g.userData.parts !== undefined) return g.userData.parts; const m = g.attributes.mtl && g.attributes.mtl.array, n = g.attributes.nrm && g.attributes.nrm.array, I = g.index.array; if (!m || !n) return (g.userData.parts = null); const A = [], B = [];
  for (let i = 0; i < I.length; i += 3) { let live = false; for (let k = 0; k < 3; k++) { const v = I[i + k] * 4; if (MOVES.has(m[v]) || n[v + 3] >= FREE) live = true; } (live ? B : A).push(I[i], I[i + 1], I[i + 2]); }
  const index = (L) => (I instanceof Uint32Array ? new THREE.Uint32BufferAttribute(L, 1) : new THREE.Uint16BufferAttribute(L, 1)); return (g.userData.parts = B.length ? { still: index(A), live: index(B), all: !A.length } : null);
}
/* the same model, to be set out a second time */
const twin = (g, index) => { const c = new THREE.InstancedBufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) if (n !== "iA" && n !== "iB") c.setAttribute(n, a); c.setIndex(index || g.index); return c; };

export class Still {
  /* S: the scene. Batch, matOf: its own; own: models that turn, which are never part of the picture; ground: the ground's two halves */
  constructor(S, { Batch, matOf, own, vert, frag, mk }) {
    Object.assign(this, { S, Batch, matOf, own }); this.on = !S.opts.keep; this.pics = []; this.now = this.was = this.job = this.next = null; this.vz = 0; this.key = ""; this.same = 0; this.z0 = 0; this.n = this.redone = this.hold = 0; this.v = [0, 0]; this.slabs = Array.from({ length: STRIPS }, () => ({ scene: this.scene(), B: new Map(), stamp: "" })); this.bands = []; this.patches = []; this.flags = new Map(); this.stats = { slid: 0, whole: 0, hops: 0 };
    const wet = "outC=vec4(r,isW?0.:1.); }", seen = frag.lastIndexOf("outC=vec4(r,1.); }"); this.can = seen > 0 && /bool isW/.test(frag); /* the ground's own words have changed: then nothing is slid */ if (!this.can) return;
    this.earth = mk(vert, frag.slice(0, seen) + wet + frag.slice(seen + 18)); this.water = mk(vert, frag, { p: { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 } }); this.turf = new Turf(this, mk, vert);
    const U = this.U = { tA: { value: null }, tB: { value: null }, tD: { value: null }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uK: { value: 0 }, uZ: { value: 0 }, uG: { value: new THREE.Vector2(1, 1) }, uD: { value: 1 }, uE: { value: 0 }, uFog: S.U.uFog, uPhoto: S.U.uPhoto, uExpo: S.U.uExpo, uHaze: { value: 0 }, uSee: { value: new THREE.Vector4() }, uHazeAt: { value: new THREE.Vector3() }, uLay: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uLayK: { value: new THREE.Vector4() }, uSpellN: S.U.uSpellN, uSpell: S.U.uSpell, uSpellC: S.U.uSpellC, uBolt: { value: new THREE.Vector3() }, uSunD: S.U.uSun, uDay: { value: 1 } }; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.copy = this.scene(); this.ways = [JUST(false), JUST(true), COPY_FRAG].map((f) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: COPY_VERT, fragmentShader: f, uniforms: U, depthFunc: THREE.AlwaysDepth })); const m = new THREE.Mesh(g, this.ways[2]); m.frustumCulled = false; this.copy.add(m);
    this.cam = new THREE.OrthographicCamera(); this.flat = new THREE.OrthographicCamera(); this.tall = null;
  }
  scene() { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; return s; }
  /* is there anything about this moment that has to be drawn whole */
  still() { const S = this.S, U = S.U; return this.on && this.can && !S.open && !S.under && !(U.uCutBox.value.z > 0) && !S.rising && !S.changing && S.w > 0; }
  /* everything that, changed, makes the picture wrong and not only a little late */
  sign() { const S = this.S, c = S.cam, U = S.U, s = U.uSel.value, z = U.uSelS.value; return [S.canvas.width, S.canvas.height, S.w, S.h, c.yaw, U.uFine.value, U.uPhoto.value, U.uTreePh.value, S.quality, S.shadowSize, U.uBuild.value.x, ...(U.uBuild.value.x > .01 ? [s.x, s.y, s.z, s.w, z.x, z.y] : [])].join(); }
  drop() { this.now = this.was = this.job = this.next = null; this.same = 0; this.vz = 0; }
  sizes() { const S = this.S; this.mx = even(ROOM[0] * S.canvas.width / S.w); this.my = even(ROOM[1] * S.canvas.height / S.h); }
  /* called once a frame, when the view is known. True: what stands still will come from the picture */
  step() {
    const S = this.S, A = S.aimed, q = this.last || A, z = S.cam.z; this.last = A; this.n++; const k = this.sign(), d = [A.su - q.su, A.sv - q.sv], same = k === this.key && z === this.z0; this.v = same ? [this.v[0] * .6 + d[0] * .4, this.v[1] * .6 + d[1] * .4] : [0, 0];
    if (!this.still()) { this.drop(); this.key = ""; return this.count(false); } if (k !== this.key) { this.drop(); this.key = k; this.z0 = z; return this.count(false); }
    /* land he has not seen before is laid out over several frames: until it all lies there it is drawn whole */ if (S.dirty && S.more) { this.drop(); this.same = 2; this.z0 = z; return this.count(false); }
    this.sizes(); const anew = S.dirty && !S.soft; if (z !== this.z0) { const d = Math.log(z / this.z0); this.z0 = z; this.same = 0; return this.count(this.zoom(anew, d)); } this.next = null; this.vz = 0; if (this.job && this.job.z !== z) this.job = null;
    this.same++; if (!this.now && this.same < 3) return this.count(false); const mx = this.mx, my = this.my, fast = Math.max(Math.abs(this.v[0]) / mx, Math.abs(this.v[1]) / my);
    if (anew && this.now && S.spots.length && this.fits(this.now) && this.patch(this.now, S.spots.slice())) { this.was = this.job = null; this.fade = 0; return this.count(true); } if (anew) this.turf.drop(); if (anew || !this.now) { this.redo(1, this.v); this.was = null; this.fade = 0; return this.count(this.fits(this.now)); }
    /* the faster he goes, the more strips a frame, so that a picture is done before he has left it; faster still, and the last one is taken along */ let each = pace(fast, this.slow()); const other = this.now.z !== z; if (other) each = Math.max(each, STRIPS / 4); /* he has just stopped zooming, and it is not sharp yet */ this.each = each;
    if (fast > .39 && !other) this.job = null; else { if (!this.job) { this.owe = -each; this.begin(); } this.some(each); }
    if (!this.fits(this.now) && !this.hop()) { this.fade = 0; return this.count(this.covers(this.now)); } this.now.age++; this.fade = this.fits(this.was) ? clamp(1 - this.now.age / Math.max(2, Math.ceil(STRIPS / each)), 0, 1) : 0; return this.count(true);
  }
  /* the least that is painted, when he stands still: enough for leaves and lamps to move by. From far off nobody sees them move */
  slow() { const S = this.S, z = S.cam.z; return (z < 9 ? .4 : z < 26 ? .6 : .8) * (S.every || 1); }
  some(each) { for (this.owe += each + 1e-6; this.owe >= 1 && this.job; this.owe--) this.strip(); }
  /* as if he stood so near */
  as(z) { const S = this.S; S.cam.z = z; S.view(); S.aim(); S.tell(); }
  /* a whole picture at once, here and now. k: at how much of this size, so that it lasts while he goes on zooming the same way */
  redo(k = 1, v = [0, 0]) { const was = this.v; this.v = v; this.job = this.next = null; this.each = STRIPS; this.rush = true; this.begin(this.S.cam.z * k); while (this.job) this.strip(); this.rush = false; this.v = was; this.redone = this.n; this.stats.redo = (this.stats.redo || 0) + 1; }
  /* something was built, or taken down: only that part of the picture is painted, where it stands and where its shadow falls. False: it is too much of it, and a new one is better */
  patch(p, spots) {
    const S = this.S, c = S.cam, [kx, ky] = this.scale(), R = S.right, Q = S.up, s = S.sky.sun, e = S.U.uLamp.value > .02 ? 2.5 : 1; let a = 1e9, b = -1e9, o = 1e9, q = -1e9; const at = (x, y, z) => { const X = x - p.T[0], Y = y - p.T[1], Z = z - p.T[2], u = (X * R[0] + Z * R[2]) * kx + p.w / 2, v = (X * Q[0] + Y * Q[1] + Z * Q[2]) * ky + p.h / 2; a = Math.min(a, u); b = Math.max(b, u); o = Math.min(o, v); q = Math.max(q, v); };
    for (const [x, y, w, d, h] of spots) { const g = S.land.heightAt(x + w / 2, y + d / 2), k = h / Math.max(s[1], .14); for (const X of [x - e, x + w + e]) for (const Z of [y - e, y + d + e]) { at(X, g - .7, Z); at(X, g + h, Z); at(X - s[0] * k, g, Z - s[2] * k); } } a = clamp(Math.floor(a), 0, p.w); b = clamp(Math.ceil(b), 0, p.w); o = clamp(Math.floor(o), 0, p.h); q = clamp(Math.ceil(q), 0, p.h); if ((b - a) * (q - o) > p.w * p.h * .85) return false;
    const x = c.x, y = c.y; c.x = p.at[0]; c.y = p.at[1]; S.view(); S.aim(); this.sown(p); S.prepare(1.5, shade(S)); const all = !S.more; p.lists = S.lists; p.shade = S.shades; const laid = p.laid; this.mark(p); p.laid = laid; c.x = x; c.y = y; S.view(); S.aim(); S.tell(); if (!all) { S.dirty = true; return false; }
    p.kept = false; let n = 0; if (b > a) for (let v = o; v < q; v += p.sh) { const t = (this.patches[n] = this.patches[n] || { scene: this.scene(), B: new Map(), stamp: "" }); n++; this.paint(t, p, this.slab, a, v, b - a, Math.min(p.sh, q - v)); } if (this.turf.known) this.turf.known.forget(p.sv - p.h / 2 + o, p.sv - p.h / 2 + q); this.stats.patches = (this.stats.patches || 0) + 1; return true;
  }
  /* while he zooms: the last picture at another size, and the next one painted meanwhile, for where he will be when it is done. d: how much nearer he came in this frame */
  zoom(anew, d) {
    const S = this.S, z = S.cam.z, out = d < 0; this.vz = this.vz * d > 0 ? this.vz * .6 + d * .4 : d; this.was = null; this.fade = 0; if (anew) this.job = this.next = null; if (this.job && (out ? this.job.z >= z : this.job.z <= z)) this.job = null; /* it was for where he comes from */ if (this.next && this.covers(this.next)) { this.now = this.next; this.next = null; } const p = this.now;
    if (!anew && p && z / p.z < SOFT && this.covers(p)) {
      /* for how many frames it will still do */ const w = Math.max(Math.abs(this.vz), .001), room = Math.min(p.w / S.canvas.width, p.h / S.canvas.height), last = Math.floor(Math.log(out ? z / p.z * room : SOFT * p.z / z) / w) - 2;
      if (this.job) { const left = STRIPS - this.job.i; this.some(Math.min(STRIPS / 2, Math.max(this.each, left / Math.max(1, last)))); }
      else if (!this.next && last < STRIPS + 2) { const n = clamp(last, 2, STRIPS); this.each = STRIPS / n; this.owe = 0; let to = out ? z * Math.exp(-w * (n + 1)) * .82 : z * Math.min(1.35, Math.exp(w * (n + 1)) * 1.05); const g = S.toZ; if (g && (out ? g < z && g > to : g > z && g < to)) to = g; this.begin(to); }
      return true;
    }
    if (p && this.n - this.redone < 3) this.hold = 8; if (this.hold > 0) { this.hold--; this.now = this.job = this.next = null; return false; }
    this.redo(out ? .82 : 1.08); return this.covers(this.now);
  }
  /* how the view lies in a picture that was painted at another size. The view tilts a little as he zooms (scene.js, view), so it is the ground that is laid on the ground: so many of its pixels to one, sideways and up, from where,
     and what that does to how far away things are: a part that is the same everywhere, and one that grows up the screen */
  lie(p) {
    const S = this.S, T = S.aimed.T, [kx, ky] = this.scale(), q = p.z / S.cam.z, F = S.fwd, R = S.right, D = [T[0] - p.T[0], T[1] - p.T[1], T[2] - p.T[2]], a = D[0] * R[0] + D[2] * R[2], b = D[0] * F[0] + D[2] * F[2], W = S.canvas.width, H = S.canvas.height, gy = q * p.sp / S.sp, up = (S.cp - p.cp) / S.sp / ky;
    return { gx: q, gy, x: p.w / 2 - q * W / 2 + a * kx * q, y: p.h / 2 - gy * H / 2 + (b * p.sp + D[1] * p.cp) * ky * q, off: S.dist - p.dist - b * p.cp + D[1] * p.sp - up * H / 2, up };
  }
  covers(p) { if (!p) return false; const q = this.lie(p), S = this.S; return q.x >= 0 && q.y >= 0 && q.x + q.gx * S.canvas.width <= p.w && q.y + q.gy * S.canvas.height <= p.h; }
  fits(p) { const A = this.S.aimed; return !!p && p.z === this.S.cam.z && Math.abs(A.su - p.su) <= p.mx && Math.abs(A.sv - p.sv) <= p.my; }
  count(yes) { this.stats[yes ? "slid" : "whole"]++; return yes; }
  /* three pictures: the one shown, the one before it that it fades from, and the one being painted */
  sheet() {
    const S = this.S, r = S.renderer, w = S.canvas.width + this.mx * 2, h = S.canvas.height + this.my * 2, sh = 2 * Math.ceil(h / STRIPS / 2), make = (W, H, samples) => { const t = new THREE.WebGLRenderTarget(W, H, { samples, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); r.initRenderTarget(t); return t; };
    if (!this.pics.length || this.pics[0].w !== w || this.pics[0].h !== h) { this.free(); const smooth = S.renderer.getContext().getContextAttributes(); this.pics = [0, 1, 2].map(() => ({ rt: make(w, h, 0), w, h, sh })); const many = smooth && smooth.antialias ? 4 : 0; this.slab = make(w, sh, many); this.post = make(2 * this.mx, h, many); this.now = this.was = this.next = null; }
    return this.pics.find((p) => p !== this.now && p !== this.was && p !== this.next);
  }
  free() { for (const p of this.pics) { p.rt.depthTexture.dispose(); p.rt.dispose(); } for (const t of [this.slab, this.post]) if (t) { t.depthTexture.dispose(); t.dispose(); } this.pics = []; this.slab = this.post = null; if (this.turf) this.turf.free(); this.now = this.was = this.job = this.next = null; }
  /* where the next picture will be wanted, and everything it needs: the lists, the shadows and the lamps round that place */
  begin(z = this.S.cam.z) {
    const z0 = this.S.cam.z; if (z !== z0) this.as(z);
    const n = Math.ceil(STRIPS / this.each) + 1, p = this.sheet(), go = (v, m) => (Math.abs(v) < .3 ? 0 : clamp(v * n + Math.sign(v) * m * .5, -m * .95, m * .95)); this.place(p, go(this.v[0], this.mx), go(this.v[1], this.my)); p.time = this.S.time; p.age = p.i = 0; this.turf.begin(p); this.job = p; if (z !== z0) this.as(z0);
  }
  /* sets a picture out so many pixels beside the view. from: the picture it goes on from, which it shares its depths with */
  place(p, du, dv, from) {
    const S = this.S, c = S.cam, [kx, ky] = this.scale(), a = du / kx, b = dv / ky / S.sp, keep = [c.x, c.y]; c.x += S.right[0] * a + S.fwd[0] * b; c.y += S.right[2] * a + S.fwd[2] * b; S.view(); S.aim(); const A = S.aimed; Object.assign(p, { su: A.su, sv: A.sv, T: A.T, at: [c.x, c.y], mx: this.mx, my: this.my, z: c.z, dist: S.dist, far: S.camera.far, sp: S.sp, cp: S.cp, hw: S.hw + ROOM[0] / c.z, hd: S.hd + ROOM[1] / c.z / S.sp }); if (from) { const u = (p.su - from.su) / kx, v = (p.sv - from.sv) / ky; p.T = from.T.map((t, i) => t + S.right[i] * u + S.up[i] * v); }
    this.sown(p); S.prepare(1.5, shade(S)); this.pool(p); p.lists = S.lists; p.shade = S.shades; p.grid = S.grid(p.hw, p.hd); this.mark(p); c.x = keep[0]; c.y = keep[1]; S.view(); S.aim(); S.tell();
  }
  /* the crops that stand in it */
  sown(p) { const S = this.S; if (S.crops) { const a = S.hw, b = S.hd, few = 4 * a * b <= 130, w = Math.max(a, p.hw), d = Math.max(b, p.hd), q = few ? Math.min(1, Math.sqrt(130 / (4 * w * d))) : 1; S.hw = Math.max(a, w * q); S.hd = Math.max(b, d * q); S.crops.tick(); S.hw = a; S.hd = b; } }
  /* what is set out for it: when this changes, its models are set out again */
  mark(p) { const S = this.S; p.laid = S.laid ? S.laid.ver : 0; p.stamp = [S.lists, p.laid, S.crops ? S.crops.sig : "", p.su, p.sv, this.key, this.felled()].join("|"); }
  /* the town upside down, for this picture's puddles (storm.js) */
  pool(p) { const S = this.S, G = S.stormGL; p.mir = null; if (!G || !G.shows(S.storm)) return; const key = [p.su, p.sv, p.z, S.lists, p.w, p.h].join(); if (this.pooled && this.pooled.key === key) { p.mir = this.pooled.mir; return; } const f = S.storm.flash; S.storm.flash = 0; G.mirror(S.storm, p); S.storm.flash = f; p.mir = [S.U.uMirP.value, S.U.uMirK.value.clone()]; this.pooled = { key, mir: p.mir }; }
  scale() { const S = this.S; return [S.canvas.width / (S.w / S.cam.z), S.canvas.height / (S.h / S.cam.z)]; }
  /* he goes faster than the strips: what is still in view of the last picture is copied to where it now lies, and the edges are painted, with the same wind in the leaves, so that nothing shows where they meet */
  hop() {
    const S = this.S, q = this.now, A = S.aimed; if (!q || q.z !== S.cam.z) return false; const w = q.w, h = q.h, go = (v, m) => (Math.abs(v) < .3 ? 0 : Math.sign(v) * m * Math.min(.95, .3 + Math.abs(v) / m * 2)), lu = go(this.v[0], this.mx), lv = go(this.v[1], this.my), far = [A.su + lu - q.su, A.sv + lv - q.sv]; if (Math.abs(far[0]) > w * .45 || Math.abs(far[1]) > h * .45) return false;
    const off = (A.T[0] - q.T[0]) * S.vdir[0] + (A.T[1] - q.T[1]) * S.vdir[1] + (A.T[2] - q.T[2]) * S.vdir[2]; if (Math.abs(off) > 200) return false; /* the depths would run out */
    const p = this.pics.find((o) => o !== q); this.job = this.was = null; this.place(p, lu, lv, q); p.kept = false; p.time = q.time; p.at = q.at; p.age = 1e3; p.laid = q.laid; const du = p.su - q.su, dv = p.sv - q.sv, W = w - Math.abs(du), H = h - Math.abs(dv); this.blit(q.rt, p.rt, Math.max(0, du), Math.max(0, dv), W, H, Math.max(0, -du), Math.max(0, -dv));
    /* the side that comes into view, top to bottom, and what is left of the top or the bottom */ let n = 0; const one = (t, x, y, w, h) => { const b = (this.bands[n] = this.bands[n] || { scene: this.scene(), B: new Map(), stamp: "" }); n++; this.paint(b, p, t, x, y, w, h); }, x0 = du > 0 ? W : 0, y0 = dv > 0 ? H : 0; for (let x = 0; x < w - W; x += this.post.width) one(this.post, x0 + x, 0, Math.min(this.post.width, w - W - x), h); for (let y = 0; y < h - H; y += q.sh) one(this.slab, du > 0 ? 0 : w - W, y0 + y, W, Math.min(q.sh, h - H - y));
    this.now = p; this.stats.hops++; return true;
  }
  felled() { const U = this.S.U; let s = ""; for (let i = 0; i < U.uFellN.value; i++) s += U.uFell.value[i].x + "," + U.uFell.value[i].y + ";"; return s; }
  /* one strip of it */
  strip() { const S = this.S, p = this.job, y = p.i * p.sh; if (S.lists !== p.lists || S.shades !== p.shade) { this.job = null; return; } /* the lists were made again round another place */ const z = S.cam.z; if (p.z !== z) this.as(p.z); this.paint(this.slabs[p.i], p, this.slab, 0, y, p.w, Math.min(p.sh, p.h - y), p.i); if (p.z !== z) this.as(z); if (++p.i >= STRIPS) { this.job = null; if (p.z !== z) { if (!this.now || this.covers(p)) this.now = p; else this.next = p; } else if (this.fits(p) || !this.fits(this.now)) { this.was = this.now; this.now = p; } } }
  /* a piece of a picture, painted in t and put in its place. b: the models that are set out for it */
  paint(b, p, t, x, y, w, h, i) {
    if (w <= 0 || h <= 0) return; const S = this.S, r = S.renderer, U = S.U, [kx, ky] = this.scale(), cam = this.cam, m = S.camera, far = S.dist, over = (x, y, w, h) => { const o = [(x - p.w / 2) / kx, (x + w - p.w / 2) / kx, (y - p.h / 2) / ky, (y + h - p.h / 2) / ky]; [cam.left, cam.right, cam.bottom, cam.top] = o; cam.updateProjectionMatrix(); return o; }; cam.near = m.near; cam.far = m.far; cam.position.set(p.T[0] + S.vdir[0] * far, p.T[1] + S.vdir[1] * far, p.T[2] + S.vdir[2] * far); cam.up.set(0, 1, 0); cam.quaternion.copy(m.quaternion); const [u0, u1, v0, v1] = over(x, y, w, h);
    const stamp = p.stamp + "|" + [x, y, w, h].join(); if (b.stamp !== stamp) { this.fill(b, p, u0, u1, v0, v1); b.stamp = stamp; }
    /* without the lightning and the spells, which are laid over it later */ const fl = S.storm ? S.storm.flash : 0, sp = U.uSpellN.value, dark = (v) => { S.storm.flash = v; S.setSky(); U.uFlash.value = v; }; if (fl > .001) dark(0); U.uSpellN.value = 0; const mo = U.uMirOn.value; U.uMirOn.value = p.mir ? 1 : 0; if (p.mir) { U.uMirP.value = p.mir[0]; U.uMirK.value.copy(p.mir[1]); U.uMirO.value.set(x, y); U.tMir.value = S.stormGL.rts[1].texture; }
    const now = U.uTime.value, f = U.uFocus.value, fx = f.x, fy = f.y; U.uTime.value = p.time % 3600; f.set(...p.at); S.lay(p.grid); /* the ground of it, from what is kept of it (turf.js) */ const soil = (x, y, w, h, scene, mesh) => { const [, , a, b] = over(x, y, w, h), g = p.grid.rows(p, a, b); mesh.geometry = p.grid.geo; p.grid.geo.setDrawRange(g[0], g[1]); mesh.visible = g[1] > 0; t.viewport.set(0, 0, w, h); r.setRenderTarget(t); r.setClearColor(S.behind(), 1); r.clear(true, true, false); r.render(scene, cam); r.setRenderTarget(null); }, kept = this.turf.ready(p, t, x, y, w, h, i, soil); if (kept) over(x, y, w, h);
    const g = p.grid.rows(p, v0, v1); if (!b.earth) { b.earth = new THREE.Mesh(new THREE.BufferGeometry(), this.earth); b.earth.frustumCulled = false; b.earth.renderOrder = 5; b.scene.add(b.earth); } b.earth.material = kept ? this.turf.mat : this.earth; if (b.earth.geometry !== p.grid.geo) b.earth.geometry = p.grid.geo; p.grid.geo.setDrawRange(g[0], g[1]); b.earth.visible = g[1] > 0;
    t.viewport.set(0, 0, w, h); r.setRenderTarget(t); r.setClearColor(S.behind(), 1); r.clear(true, true, false); r.render(b.scene, cam); r.setRenderTarget(null); U.uTime.value = now; f.set(fx, fy); S.lay(S.gridNow); U.uSpellN.value = sp; U.uMirOn.value = mo; U.uMirO.value.set(0, 0); if (fl > .001) dark(fl); this.blit(t, p.rt, 0, 0, w, h, x, y);
  }
  blit(from, to, x, y, w, h, X, Y, flat) { const r = this.S.renderer, gl = r.getContext(), P = r.properties; r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(from).__webglFramebuffer); r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(to).__webglFramebuffer); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(x, y, x + w, y + h, X, Y, X + w, Y + h, flat ? gl.COLOR_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); }
  /* which of the pieces reach into this strip */
  fill(b, p, u0, u1, v0, v1) {
    const S = this.S, R = S.right, Q = S.up, [X, Y, Z] = p.T, sp = S.sp, cp = S.cp; for (const q of b.B.values()) q.reset(); const seen = (A, i, lo, hi, r) => { const x = A[i] - X, y = A[i + 1] - Y, z = A[i + 2] - Z, u = x * R[0] + z * R[2], v = x * Q[0] + y * Q[1] + z * Q[2]; return u > u0 - r && u < u1 + r && v + hi * cp + r * sp > v0 && v + lo * cp - r * sp < v1; };
    const into = (key, src, geo, mat, order) => { let q = b.B.get(key); if (!q || q.of !== geo) { if (q) for (const m of q.meshes) b.scene.remove(m); q = new this.Batch(twin(geo, src.cut && src.cut.still), [[b.scene, mat, order]]); q.of = geo; b.B.set(key, q); } return q.list; };
    const set = (key, src, how, order) => { const L = src.list, n = L.n; if (!n) return; const geo = src.geo, cut = parts(geo); if (cut && cut.all) return; if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox, w = hyp(Math.max(-bb.min.x, bb.max.x), Math.max(-bb.min.z, bb.max.z)) + .06, lo0 = Math.min(0, bb.min.y), hi0 = bb.max.y, A = L.A, B = L.B; let to = null; for (let i = 0, q = 0; i < n; i++, q += 4) { const k = how === "obj" ? B[q + 3] : 1, r = how === "obj" ? w * k : Math.max(-bb.min.x, bb.max.x) + B[q + 1] + .3; if (!seen(A, q, lo0 * k + Math.min(0, B[q]), hi0 * k + Math.max(0, B[q]) + .06, r)) continue; to = to || into(key, { cut }, geo, src.meshes[0].material, order); to.push(A[q], A[q + 1], A[q + 2], A[q + 3], B[q], B[q + 1], B[q + 2], B[q + 3]); } };
    for (const [k, q] of S.batches) { const how = this.matOf(k.slice(0, k.lastIndexOf("|"))); if (!this.own.has(how)) set(k, q, how, 1); } if (S.crops) for (const [k, q] of S.crops.B) set("~" + k, q, "obj", 3); if (S.laid) for (const [k, q] of S.laid.B) set("_" + k, q, "obj", 1);
    const F = S.U.uFell.value, nf = S.U.uFellN.value, card = (name, up, order) => { const src = S.B[name], L = src.list, A = L.A, B = L.B; let to = null; for (let i = 0, q = 0; i < L.n; i++, q += 4) { const s = A[q + 3]; if (!seen(A, q, -.5 * s, up * s / cp, .7 * s)) continue; if (name === "tree" && nf) { let down = false; for (let j = 0; j < nf; j++) if (Math.abs(A[q] - F[j].x) + Math.abs(A[q + 2] - F[j].y) < .02) down = true; if (down) continue; } to = to || into(":" + name, { cut: null }, src.geo, src.meshes[0].material, order); to.push(A[q], A[q + 1], A[q + 2], s, B[q], B[q + 1], B[q + 2], B[q + 3]); } }; card("tree", 1.3, 3); card("tuft", 1.3, 4);
    for (const q of b.B.values()) q.commit();
  }
  /* The whole scene, when nothing can be slid and he is turning: with fewer pixels, for as long as it goes on. False: the screen has none to spare */
  coarse(cam) {
    const S = this.S, r = S.renderer, k = this.thin || (S.dpr >= 2 ? .66 : S.dpr >= 1.5 ? .75 : 0); if (!k || S.opts.keep && !this.thin || S.ghostOn) return false; const w = Math.round(S.canvas.width * k), h = Math.round(S.canvas.height * k); let c = this.less; if (!c) { const g = new THREE.BufferGeometry(); g.setAttribute("position", this.copy.children[0].geometry.attributes.position); const u = { t: { value: null }, s: { value: new THREE.Vector2() } }, m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: COPY_VERT, fragmentShader: "precision highp float; uniform sampler2D t; uniform vec2 s; out vec4 o; void main(){ o=vec4(texture(t,gl_FragCoord.xy*s).rgb,1.); }", uniforms: u, depthTest: false, depthWrite: false })); m.frustumCulled = false; c = this.less = { rt: new THREE.WebGLRenderTarget(w, h, { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), u, scene: this.scene() }; c.scene.add(m); c.u.t.value = c.rt.texture; }
    if (c.rt.width !== w || c.rt.height !== h) c.rt.setSize(w, h); const K = S.U.uMirK.value, x = K.x, y = K.y; K.x = 1 / w; K.y = 1 / h; r.setRenderTarget(c.rt); r.setClearColor(S.behind(), 1); r.clear(true, true, false); r.render(S.main, cam); r.setRenderTarget(null); K.x = x; K.y = y; c.u.s.value.set(1 / S.canvas.width, 1 / S.canvas.height); r.render(c.scene, this.flat); return true;
  }
  /* the picture, laid under what moves */
  show() {
    const S = this.S, r = S.renderer, U = this.U, p = this.now, w = this.was, A = S.aimed, m = S.camera; U.tA.value = p.rt.texture; U.tD.value = p.rt.depthTexture; const L = p.z === S.cam.z ? null : this.lie(p), deep = m.far - m.near; if (L) { U.uG.value.set(L.gx, L.gy); U.uA.value.set(L.x, L.y); U.uD.value = (p.far - m.near) / deep; U.uE.value = L.up / deep; } else { U.uG.value.set(1, 1); U.uA.value.set(p.mx + A.su - p.su, p.my + A.sv - p.sv); } U.uK.value = this.fade; if (this.fade > 0) { U.tB.value = w.rt.texture; U.uB.value.set(w.mx + A.su - w.su, w.my + A.sv - w.sv); } else U.tB.value = p.rt.texture; const D = [0, 1, 2].map((i) => A.T[i] - p.T[i]); U.uZ.value = (L ? L.off : D[0] * S.vdir[0] + D[1] * S.vdir[1] + D[2] * S.vdir[2]) / (m.far - m.near);
    { const F = S.fwd, H = Math.max(S.U.uViewH.value, 1), px = S.U.uPx.value, on = (v) => (v[0] * F[0] + v[2] * F[2]) / H, up = on(S.up) / this.scale()[1], far = on(S.vdir), at = (x) => on([x[0], 0, x[1]]), st = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; U.uHaze.value = st(12, 2, px) * (.35 + .65 * st(.1, 1.5, px)); U.uSee.value.set(on(A.T) - up * S.canvas.height / 2 + far * (S.dist - m.near - U.uZ.value * (m.far - m.near)), up, -far * (m.far - m.near), 0); U.uHazeAt.value.set(at([S.cam.x, S.cam.y]), at(p.at), at(this.fade > 0 ? w.at : p.at)); } /* and the lights */ { const [kx, ky] = this.scale(), R = S.right, Q = S.up, V = S.vdir, l = U.uLay.value, f = S.storm.flash, s = S.sky; l[0].set(...A.T); l[1].set(R[0] / kx, R[1] / kx, R[2] / kx); l[2].set(Q[0] / ky, Q[1] / ky, Q[2] / ky); l[3].set(...V); U.uLayK.value.set(S.canvas.width / 2, S.canvas.height / 2, S.dist - m.near, m.far - m.near); U.uBolt.value.set(1.0 * f, 1.16 * f, 1.6 * f); const e = (c) => c[0] * .3 + c[1] * .59 + c[2] * .11; U.uDay.value = Math.max(.06, e(s.sky) * .75 + Math.max(0, e(s.sunCol) - 1.42 * f) * .5); }
    this.copy.children[0].material = this.ways[howShown({ other: !!L, haze: U.uHaze.value, bolt: U.uBolt.value.x, spells: S.U.uSpellN.value, fade: this.fade })]; r.render(this.copy, this.flat);
    /* then everything that moves. What stands is put aside for the moment */ const hid = [], hide = (o) => { if (o.visible) { hid.push(o); o.visible = false; } }, bits = []; for (const [k, q] of S.batches) { const n = this.matOf(k.slice(0, k.lastIndexOf("|"))); if (this.own.has(n)) continue; const o = q.meshes[0]; if (!o.visible) continue; hide(o); const cut = parts(q.geo); if (cut) bits.push([k, q, cut]); } hide(S.B.tree.meshes[0]); hide(S.B.tuft.meshes[0]); if (S.crops) for (const q of S.crops.B.values()) hide(q.meshes[0]); if (S.laid) for (const q of S.laid.B.values()) hide(q.meshes[0]);
    const lit = []; for (const [k, q, cut] of bits) { let f = this.flags.get(k); if (!f || f.of !== q.geo) { if (f) S.main.remove(f.mesh); const g = twin(q.geo, cut.live), o = new THREE.Mesh(g, q.meshes[0].material); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 1; o.visible = false; S.main.add(o); this.flags.set(k, f = { of: q.geo, mesh: o, g }); } for (const n of ["iA", "iB"]) if (f.g.attributes[n] !== q.geo.attributes[n]) { f.g.setAttribute(n, q.geo.attributes[n]); f.g._maxInstanceCount = undefined; } f.g.instanceCount = q.geo.instanceCount; f.mesh.visible = true; lit.push(f.mesh); }
    /* a tree that is coming down */ const F = S.U.uFell.value, nf = S.U.uFellN.value, T = this.falling = this.falling || new this.Batch(twin(S.B.tree.geo), [[S.main, S.M.tree, 3]]); T.reset(); if (nf) { const L = S.B.tree.list; for (let i = 0, q = 0; i < L.n; i++, q += 4) for (let j = 0; j < nf; j++) if (Math.abs(L.A[q] - F[j].x) + Math.abs(L.A[q + 2] - F[j].y) < .02) { T.list.push(...L.A.subarray(q, q + 4), ...L.B.subarray(q, q + 4)); break; } } T.commit();
    /* and the water */ const g = S.gMesh, own = g.material, rows = S.gridNow.wet(S); if (rows[1] > 0) { g.material = this.water; S.gridNow.geo.setDrawRange(rows[0], rows[1]); } else hide(g);
    r.render(S.main, m); g.material = own; for (const o of hid) o.visible = true; for (const o of lit) o.visible = false; for (const o of T.meshes) o.visible = false;
  }
}

/* The ground is a sheet of cells that lie on the land's own lattice, so a larger sheet and a smaller one meet in the same corners. A strip draws only the rows of it that can be seen there */
export class Sheet {
  constructor(X, Y) { this.X = X; this.Y = Y; const a = new Float32Array((X + 1) * (Y + 1) * 2); let q = 0; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { a[q++] = i; a[q++] = j; } const g = this.geo = new THREE.BufferGeometry(); g.setAttribute("aG", new THREE.BufferAttribute(a, 2)); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(X * Y * 6), 1)); this.nx = this.ny = 0; }
  cut(nx, ny) { if (this.nx === nx && this.ny === ny) return; this.nx = nx; this.ny = ny; const X = this.X, idx = this.geo.index.array; let q = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (X + 1) + i; idx[q++] = k; idx[q++] = k + 1; idx[q++] = k + X + 2; idx[q++] = k; idx[q++] = k + X + 2; idx[q++] = k + X + 1; } this.geo.index.needsUpdate = true; }
}
/* the lowest and the highest ground of every 39 tiles, with what lies about it, so that no row is ever left out that might be seen */
const SIDE = 8, LAP = 5; export function heights(L, N, CELL) { if (L.lows) return L.lows; const n = Math.ceil(N / SIDE), lo = new Float32Array(n * n).fill(1e9), hi = new Float32Array(n * n).fill(-1e9), H = L.H; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; let a = 1e9, b = -1e9; for (let y = Math.max(0, j * SIDE - LAP); y < Math.min(N, (j + 1) * SIDE + LAP); y++) for (let x = Math.max(0, i * SIDE - LAP), q = y * N + x; x < Math.min(N, (i + 1) * SIDE + LAP); x++, q++) { const h = H[q]; if (h < a) a = h; if (h > b) b = h; } lo[k] = a; hi[k] = b; } return (L.lows = { n, lo, hi, side: SIDE * CELL }); }

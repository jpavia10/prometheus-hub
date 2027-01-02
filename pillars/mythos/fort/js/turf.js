/* The ground, kept (Joseph's homework FD-15, 24 Dec 2026). Working out what the ground looks like, its grass, its earth, its paving and the light on it, is more than half the work of a strip of the picture that is slid (still.js),
   and the ground hardly ever changes: only a cloud's shadow goes over it, and a lamp flickers. So it is painted once without anything on it and kept, and each new strip takes its ground from there: only what has come into view
   since is painted, and every strip in its turn afresh, so that the clouds go on.
   It lies in a picture that has no edges: a pixel of the land always has the same place in it, whatever part of the land is seen, so nothing has to be moved when he goes along. For every row of pixels it is known from where to where it holds. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js"; const mod = (a, n) => ((a % n) + n) % n;
/* in how many pictures each strip of ground comes round again: by day only the clouds move; by night the lamps flicker; in the rain the puddles shiver */
export const ROUND = { day: 4, night: 2, rain: 1 };
export const roundOf = (lamp, wet) => (wet > .01 ? ROUND.rain : lamp > .02 ? ROUND.night : ROUND.day);
const FRAG = "uniform sampler2D tTurf; uniform vec2 uTurfA, uTurfS; in vec3 vW; in float vH; out vec4 outC; void main(){ vec2 q=floor(gl_FragCoord.xy)+uTurfA; q-=uTurfS*step(uTurfS,q); outC=texelFetch(tTurf,ivec2(q),0); }";
/* what of each row is known. No drawing here: rows and columns are counted on the land's own lattice of pixels */
export class Known {
  constructor(w, h) { this.w = w; this.h = h; this.v = new Int32Array(h).fill(-2147483648); this.a = new Int32Array(h); this.b = new Int32Array(h); }
  clear() { this.v.fill(-2147483648); }
  /* rows v0 to v1 have changed */ forget(v0, v1) { if (v1 - v0 >= this.h) return this.clear(); for (let v = Math.floor(v0); v <= v1; v++) { const k = mod(v, this.h); if (this.v[k] === v) this.v[k] = -2147483648; } }
  /* what is missing of a rectangle, as rectangles */
  lacks(u, v, w, h) {
    const out = [], one = (y0, y1, a, b) => { if (b <= a) out.push([u, y0, w, y1 - y0]); else { if (a > u) out.push([u, y0, a - u, y1 - y0]); if (b < u + w) out.push([b, y0, u + w - b, y1 - y0]); } }; let y0 = v, A = null, B = null;
    for (let y = v; y <= v + h; y++) { let a = 0, b = 0; if (y < v + h) { const k = mod(y, this.h); if (this.v[k] === y) { a = Math.max(u, this.a[k]); b = Math.min(u + w, this.b[k]); if (b <= a) a = b = 0; } } if (y === v) { A = a; B = b; } else if (y === v + h || a !== A || b !== B) { one(y0, y, A, B); y0 = y; A = a; B = b; } } return out;
  }
  /* a rectangle has been painted; p: the whole width that is wanted now, [from, to]: what lies outside it has lost its place */
  has(u, v, w, h, p) { for (let y = v; y < v + h; y++) { const k = mod(y, this.h); let a = u, b = u + w; if (this.v[k] === y && this.a[k] <= b && this.b[k] >= a) { a = Math.max(p[0], Math.min(a, this.a[k])); b = Math.min(p[1], Math.max(b, this.b[k])); } this.v[k] = y; this.a[k] = a; this.b[k] = b; } }
}
export class Turf {
  /* P: the picture that is slid; mk: the scene's own way to make a material; vert: how the ground lies */
  constructor(P, mk, vert) { this.P = P; this.u = { tTurf: { value: null }, uTurfA: { value: new THREE.Vector2() }, uTurfS: { value: new THREE.Vector2(1, 1) } }; this.mat = mk(vert, FRAG, { raw: 1 }, this.u); this.scene = P.scene(); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), P.earth); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.rt = null; this.key = ""; this.turn = 0; this.painted = 0; }
  drop() { if (this.known) this.known.clear(); }
  free() { if (this.rt) this.rt.dispose(); this.rt = this.known = null; this.key = ""; }
  /* a new picture is begun. Whether its ground can be kept: not while he zooms, for every one of those pictures has a size of its own */
  begin(p) {
    const S = this.P.S, U = S.U, far = U.uPx.value < 12; p.kept = false; if (p.z !== S.cam.z) return; const _h = Number(S.hour) || 0; const sunBucket = Math.floor((Number(S.hour) || 0) * 12); const twilightBucket = (_h >= 5.5 && _h <= 8.5) || (_h >= 17.0 && _h <= 20.5) ? Math.floor(_h * 60) : sunBucket; const key = [this.P.key, p.z, p.w, p.h, far ? p.at : "", p.skin ? 1 : 0, sunBucket, twilightBucket].join("|"); if (!this.rt || this.rt.width !== p.w || this.rt.height !== p.h) { this.free(); const t = this.rt = new THREE.WebGLRenderTarget(p.w, p.h, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); S.renderer.initRenderTarget(t); this.known = new Known(p.w, p.h); this.u.tTurf.value = t.texture; this.u.uTurfS.value.set(p.w, p.h); } if (key !== this.key) { this.key = key; this.drop(); }
    p.kept = true; p.turn = ++this.turn; p.round = roundOf(U.uLamp.value, U.uWet.value); p.u0 = p.su - p.w / 2; p.v0 = p.sv - p.h / 2;
  }
  /* the land itself has changed somewhere: a field was ploughed, a road laid. list: [x, y, w, d] */
  changed(list, S) { if (!this.known) return; if (!list) return this.drop(); const [, ky] = this.P.scale(), Q = S.up; for (const [x, y, w, d] of list) { let a = 1e9, b = -1e9; for (const X of [x - 1, x + w + 1]) for (const Y of [y - 1, y + d + 1]) { const v = (X * Q[0] + S.land.heightAt(X, Y) * Q[1] + Y * Q[2]) * ky; a = Math.min(a, v); b = Math.max(b, v); } this.known.forget(a - ky * .4, b + ky * .4); } }
  /* sees to it that the ground of a piece of picture p is known, and says so. draw(x, y, w, h, scene): paints that much of the picture with the ground alone, in t */
  ready(p, t, x, y, w, h, i, draw) {
    if (!p.kept) return false; const K = this.known, P = this.P, W = p.w, H = p.h, u = p.u0 + x, v = p.v0 + y, all = i !== undefined && (p.turn + i) % p.round === 0;
    for (const [a, b, c, d] of all ? [[u, v, w, h]] : K.lacks(u, v, w, h)) { draw(a - p.u0, b - p.v0, c, d, this.scene, this.mesh); this.painted += c * d; /* it has no edges: what goes over one comes in at the other */ for (let q = 0; q < c;) { const X = mod(a + q, W), m = Math.min(c - q, W - X); for (let r = 0; r < d;) { const Y = mod(b + r, H), n = Math.min(d - r, H - Y); P.blit(t, this.rt, q, r, m, n, X, Y, true); r += n; } q += m; } K.has(a, b, c, d, [p.u0, p.u0 + W]); }
    this.u.uTurfA.value.set(mod(u, W), mod(v, H)); return true;
  }
}

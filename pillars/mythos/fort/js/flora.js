/* Trees and small plants. Each tree is grown once from trunk, branches and several hundred leaf cards, photographed at the
   game's own angle into a small atlas (normals + shade), then drawn as one lit card per tree: a wood of thousands costs little. */
import * as THREE from "../../../../kit/vendor/three/build/three.module.min.js";
import { COMMON, LEAF_VERT, LEAF_FRAG } from "./glsl.js";
import { saplings } from "./saplings.js";
import { hash2 } from "./land.js"; import { treesIn } from "./woods.js";
/* per-cell trunk base vUv.y in scanned art/trees-n.webp so ash, willow, and bare winter cells sit on the ground (fort122) */
export const TREE_FOOT_PH = [.20, .20, .285, .20, .206, .20, .214, .20, .20, .20, .20, .262, .262, .287, .20, .20];
export const KIND = { oak: 0, pine: 1, birch: 2, willow: 3, blossom: 4, apple: 5, shrub: 6, poplar: 7, /* an old yew: the crown of an oak, dark as a pine and green all winter, on a trunk that is a model of its own (graveyard.js) */ yew: 1.3, /* and one that grows in the wood, trunk and all */ wildyew: 1.2, ash: 8, beech: 9, cedar: 1.08 };
const CELLS = { ash: [2, 5], wildyew: [1, 10], oak: [0, 1], pine: [3, 4, 15], birch: [5], willow: [6], blossom: [7], apple: [8], shrub: [9], poplar: [10], yew: [1], beech: [0, 2], cedar: [4, 15] }, BARE = { ash: [13], wildyew: [1, 10], oak: [11, 12], birch: [13], willow: [14], blossom: [12], apple: [12], shrub: [12], poplar: [13], pine: [3], yew: [1], beech: [11, 12], cedar: [4] };
export const cellOf = (k, r) => { const c = CELLS[k]; return c[Math.floor(r * c.length) % c.length]; };
export const bareOf = (k, r) => { const c = BARE[k]; return c[Math.floor(r * c.length) % c.length]; };
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return (s >>> 8) / 16777216; };

class Grower {
  constructor(seed) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.r = rng(seed); }
  leaf(x, y, z, nx, ny, nz, s, shade, id) { const r = this.r; let ax = nx + (r() - .5) * 1.3, ay = ny + (r() - .5) * 1.1, az = nz + (r() - .5) * 1.3; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; /* card faces ax,ay,az */ let ux = az, uz = -ax, uy = 0; const m = Math.hypot(ux, uz); if (m < .05) { ux = 1; uz = 0; } else { ux /= m; uz /= m; } const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux; const a = r() * 6.28, ca = Math.cos(a) * s, sa = Math.sin(a) * s; const X = [ux * ca + vx * sa, uy * ca + vy * sa, uz * ca + vz * sa], Y = [-ux * sa + vx * ca, -uy * sa + vy * ca, -uz * sa + vz * ca]; const b = this.p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + X[0] * i + Y[0] * j, y + X[1] * i + Y[1] * j, z + X[2] * i + Y[2] * j); this.n.push(nx, ny, nz); this.u.push(i * .5 + .5, j * .5 + .5); this.c.push(shade, id, 1, 1); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  limb(a, b, r0, r1) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; let s = [d[2] / l, 0, -d[0] / l]; const m = Math.hypot(...s); s = m < .05 ? [1, 0, 0] : s.map((v) => v / m); const t = [(d[1] * s[2] - d[2] * s[1]) / l, (d[2] * s[0] - d[0] * s[2]) / l, (d[0] * s[1] - d[1] * s[0]) / l]; const n = 6, q = this.p.length / 3; for (let k = 0; k <= n; k++) { const A = k / n * Math.PI * 2, c = Math.cos(A), e = Math.sin(A), N = [s[0] * c + t[0] * e, s[1] * c + t[1] * e, s[2] * c + t[2] * e]; for (const [P, R] of [[a, r0], [b, r1]]) { this.p.push(P[0] + N[0] * R, P[1] + N[1] * R, P[2] + N[2] * R); this.n.push(...N); this.u.push(0, 0); this.c.push(.55 + .3 * this.r(), 0, 0, 1); } } for (let k = 0; k < n; k++) { const o = q + k * 2; this.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  /* a clump of leaves around a point; crown centre gives the shading */
  clump(c, R, n, s, crown, id, o = {}) { const r = this.r; for (let k = 0; k < n; k++) { const a = r() * 6.283, u = r() * 2 - 1, q = Math.sqrt(1 - u * u); const d = [q * Math.cos(a), u * (o.flat || 1), q * Math.sin(a)]; const m = .72 + .34 * r(); const p = [c[0] + d[0] * R * m, c[1] + d[1] * R * m * (o.sq || .85), c[2] + d[2] * R * m]; let N = [d[0] * .75 + (p[0] - crown[0]) / crown[3] * .5, d[1] * .75 + .28 + (p[1] - crown[1]) / crown[3] * .4, d[2] * .75 + (p[2] - crown[2]) / crown[3] * .5]; const l = Math.hypot(...N); N = N.map((v) => v / l); const deep = Math.min(1, Math.hypot(p[0] - crown[0], (p[1] - crown[1]) * 1.1, p[2] - crown[2]) / crown[3]); const sh = Math.max(.05, Math.min(1, .16 + .42 * deep * deep + .42 * (d[1] * .5 + .5))); this.leaf(p[0], p[1], p[2], N[0], N[1], N[2], s * (.7 + .6 * r()), sh, Math.min(.99, Math.max(0, id + (r() - .5) * .25))); } }
  branch(p, d, len, r, depth, tips) { const e = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]; this.limb(p, e, r, r * .66); if (!depth) { tips && tips.push(e); return; } const k = 2 + (this.r() < .55 ? 1 : 0); for (let i = 0; i < k; i++) { const a = this.r() * 6.28, s = .45 + .4 * this.r(); let q = [d[0] + Math.cos(a) * s, d[1] * .9 + .12, d[2] + Math.sin(a) * s]; const l = Math.hypot(...q); q = q.map((v) => v / l); this.branch(e, q, len * (.62 + .2 * this.r()), r * .62, depth - 1, tips); } }
}
function grow(kind, seed) {
  const g = new Grower(seed), r = g.r;
  if (kind === "oak" || kind === "blossom" || kind === "apple") { const wide = kind === "blossom" ? 1.12 : kind === "apple" ? .92 : 1; const base = kind === "apple" ? .17 : .26, R = .30 * wide, cy = base + R * .92, crown = [0, cy, 0, R * 1.18]; g.limb([0, -.04, 0], [.01, base * .8, 0], .042, .03); for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(); g.limb([.01, base * (.6 + .06 * i), 0], [Math.cos(a) * R * .62, cy + (r() - .3) * R * .5, Math.sin(a) * R * .62], .02, .007); } const N = kind === "apple" ? 11 : 17; for (let i = 0; i < N; i++) { const a = i * 2.399 + r() * .4, u = i / (N - 1) * 1.65 - .62, q = Math.sqrt(Math.max(0, 1 - u * u)); g.clump([Math.cos(a) * q * R * .72, cy + u * R * .66, Math.sin(a) * q * R * .72], R * (.40 + .14 * r()), kind === "apple" ? 46 : 52, .038, crown, r()); } g.clump([0, cy, 0], R * .6, 60, .045, crown, .4); }
  else if (kind === "pine") { const H = .86 + .06 * r(); g.limb([0, -.04, 0], [0, H * .95, 0], .028, .004); const L = 14; for (let k = 0; k < L; k++) { const t = k / (L - 1), y = .13 + t * (H - .15), R = (.25 * Math.pow(1 - t, .88) + .016) * (.92 + .16 * r()); const n = Math.round(12 + 40 * (1 - t)); const off = r() * 6; for (let i = 0; i < n; i++) { const a = off + i / n * 6.283 + (r() - .5) * .3, q = R * (.86 + .28 * r()); for (let s = 0; s < 5; s++) { const f = (s + .8) / 5; const p = [Math.cos(a) * q * f, y - q * .34 * f + (r() - .5) * .014, Math.sin(a) * q * f]; const N = [Math.cos(a) * .70, .64, Math.sin(a) * .70], l = Math.hypot(...N); g.leaf(p[0], p[1], p[2], N[0] / l, N[1] / l, N[2] / l, .030 * (1.12 - t * .4), .10 + .72 * f * (.8 + .2 * r()) + .10 * t, r()); } } } }
  else if (kind === "birch" || kind === "poplar" || kind === "ash") { const pop = kind === "poplar", H = pop ? .92 : .84; g.limb([0, -.04, 0], [.015, H * .55, .01], .021, .014); g.limb([.015, H * .55, .01], [0, H * .92, 0], .014, .004); const N = pop ? 15 : 17; const crown = [0, H * .58, 0, H * .42]; for (let i = 0; i < N; i++) { const t = i / (N - 1), y = (pop ? .16 : .28) + t * (H - (pop ? .2 : .32)); const R = (pop ? .115 : .19) * Math.sin(Math.PI * (.16 + .80 * t)) + .02; const a = i * 2.4; g.clump([Math.cos(a) * R * .55, y, Math.sin(a) * R * .55], R * .74 + .025, pop ? 44 : 34, pop ? .028 : .030, crown, r(), { sq: 1.15 }); } }
  else if (kind === "willow") { const cy = .58, R = .30; g.limb([0, -.04, 0], [.02, .34, 0], .046, .032); const crown = [0, cy, 0, R * 1.3]; for (let i = 0; i < 7; i++) { const a = i * .9; g.limb([.02, .32, 0], [Math.cos(a) * R * .55, cy + .10, Math.sin(a) * R * .55], .02, .007); } for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? R * .5 : 0; g.clump([Math.cos(a) * q, cy + .13 - q * .25, Math.sin(a) * q], R * .42, 40, .034, crown, r()); } for (let i = 0; i < 88; i++) { const a = i * 2.399, q = R * (.55 + .5 * r()), len = .24 + .20 * r(), y = cy + .14 - q * .35; for (let k = 0; k < 9; k++) { const f = k / 9; g.leaf(Math.cos(a) * q * (1 + .12 * f), y - len * f, Math.sin(a) * q * (1 + .12 * f), Math.cos(a) * .85, .35, Math.sin(a) * .85, .019, .30 + .55 * (1 - f) + .1 * r(), .3 + .4 * r()); } } }
  else if (kind === "shrub") { const crown = [0, .09, 0, .24]; for (let i = 0; i < 8; i++) { const a = i * 2.4, q = i ? .13 : 0; g.clump([Math.cos(a) * q, .10 + (i ? 0 : .05), Math.sin(a) * q], .115, 44, .032, crown, r()); } }
  else if (kind === "bare") { const tips = []; g.limb([0, -.04, 0], [0, .24, 0], .040, .028); for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(); g.branch([0, .20 + i * .015, 0], [Math.cos(a) * .55, .8, Math.sin(a) * .55], .17, .019, 3, tips); } }
  else if (kind === "barebirch") { g.limb([0, -.04, 0], [0, .80, 0], .020, .004); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = .26 + i * .044; g.branch([0, y, 0], [Math.cos(a) * .6, .75, Math.sin(a) * .6], .11 * (1 - i * .05), .008, 2); } }
  else if (kind === "barewillow") { g.limb([0, -.04, 0], [.02, .34, 0], .046, .032); for (let i = 0; i < 7; i++) { const a = i * .9, e = [Math.cos(a) * .2, .66, Math.sin(a) * .2]; g.limb([.02, .32, 0], e, .02, .008); for (let k = 0; k < 7; k++) { const b = a + (k - 3) * .22, q = .22 + .10 * r(); const m = [Math.cos(b) * q, .60, Math.sin(b) * q]; g.limb(e, m, .005, .003); g.limb(m, [Math.cos(b) * q * 1.1, .60 - .25 - .15 * r(), Math.sin(b) * q * 1.1], .003, .0015); } } }
  return g;
}
const PLAN = ["oak", "oak", "ash", "pine", "pine", "birch", "willow", "blossom", "apple", "shrub", "poplar", "bare", "bare", "barebirch", "barewillow", "pine"];

// The photographed stand uses a separate, smaller atlas for juvenile forms.
// Each evergreen cell keeps its needles. The other six also have bare copies.
export function saplingCell(kind,g){
  if(g>=.76)return -1;
  if(kind==="pine"||kind==="cedar")return 12+(g<.27?0:g<.43?1:g<.59?2:3);
  const i=g<.31?0:g<.51?1:2;
  if(kind==="oak"||kind==="beech")return i;
  if(kind==="birch"||kind==="ash")return i+3;
  return -1;
}
function nurseryTree(cell) {
  const bare=cell>=6&&cell<12,pine=cell>=12;
  const shape=pine?cell-6:cell%6;
  const g=new Grower(3931+shape*901),raw=atob(saplings[shape]);
  const shade=[0,.47,0,.41],clusters=[];
  // One byte for the segment count, then four per point (x, y, z, girth).
  // Both seasons use precisely the same skeleton.
  let offset=0;
  const read=()=>raw.charCodeAt(offset++);
  while(offset<raw.length){
    const segments=read(),leader=!clusters.length;
    let a,r;
    for(let j=0;j<=segments;j++){
      const b=[(read()-128)/240,read()/240,(read()-128)/240];
      const s=Math.max(read()/4200*(leader?1.5:1.9),leader ? .006 : .0026);
      if(j)g.limb(a,b,r,s);
      a=b;r=s;
    }
    clusters.push(a);
  }
  if(!bare)for(const tip of clusters){
    const u=g.r(),radius=(pine ? .061 : .048)+u*.045;
    g.clump(tip,radius,22,pine ? .025 : .024,shade,g.r(),{sq:pine ? .58 : .89});
  }
  return g;
}

/* photograph every tree into a 4x4 atlas at pitch radians */
export function bakeTrees(renderer, pitch, size = 1024, nursery = false) {
  const rt = () => { const t = new THREE.WebGLRenderTarget(size, size, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); t.texture.colorSpace = THREE.NoColorSpace; return t; };
  const A = rt(), B = rt(), cam = new THREE.OrthographicCamera(-.5, .5, .8, -.2, .1, 10); cam.position.set(0, Math.sin(pitch) * 4, Math.cos(pitch) * 4); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "precision highp float;" + LEAF_VERT, fragmentShader: "precision highp float;" + LEAF_FRAG, uniforms: { uMode: { value: 0 } }, side: THREE.DoubleSide }); const scene = new THREE.Scene(); const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0);
  for (const t of [A, B]) { renderer.setRenderTarget(t); renderer.setScissorTest(false); renderer.setViewport(0, 0, size, size); renderer.clear(true, true, true); }
  const s = size / 4; PLAN.forEach((k, i) => { const g = nursery ? nurseryTree(i) : grow(k, 1009 + i * 7919), geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute("nrm", new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(g.u, 2)); geo.setAttribute("col", new THREE.Float32BufferAttribute(g.c, 4)); geo.setIndex(g.i); const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); for (const [t, mode] of [[A, 0], [B, 1]]) { mat.uniforms.uMode.value = mode; t.viewport.set((i % 4) * s, Math.floor(i / 4) * s, s, s); renderer.setRenderTarget(t); renderer.render(scene, cam); } scene.remove(m); geo.dispose(); });
  renderer.setRenderTarget(old); renderer.autoClear = ac; renderer.setClearColor(cc, ca); mat.dispose(); return { tCardN: A.texture, tCardC: B.texture };
}
/* the small-plant atlas: 0 grass 1 wheat 2 young crop 3 cabbage 4 wildflowers 5 tall green 6 lavender 7 long grass */
export function tuftTexture() {
  const S = 128, c = document.createElement("canvas"); c.width = S * 4; c.height = S * 2; const g = c.getContext("2d"), r = rng(77); g.lineCap = "round";
  const cell = (i, fn) => { g.save(); g.beginPath(); const x = (i % 4) * S, y = i < 4 ? S : 0; g.rect(x, y, S, S); g.clip(); g.translate(x + S / 2, y + S - 2); fn(); g.restore(); };
  const blade = (x, h, lean, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + lean * .3, -h * .6, x + lean, -h); g.stroke(); };
  const grey = (v) => `rgb(${v},${v},${v})`; cell(0, () => { for (let i = 0; i < 22; i++) blade((r() - .5) * 76, 34 + r() * 52, (r() - .5) * 44, 4.5, grey(150 + r() * 90 | 0)); }); cell(7, () => { for (let i = 0; i < 26; i++) blade((r() - .5) * 70, 60 + r() * 60, (r() - .5) * 60, 3.6, grey(140 + r() * 100 | 0)); });
  cell(1, () => { for (let i = 0; i < 17; i++) { const x = (r() - .5) * 92, h = 74 + r() * 40, l = (r() - .5) * 22, k = .8 + r() * .35; blade(x, h, l, 3.4, `rgb(${200 * k | 0},${164 * k | 0},${78 * k | 0})`); g.fillStyle = `rgb(${236 * k | 0},${196 * k | 0},${104 * k | 0})`; g.beginPath(); g.ellipse(x + l, -h, 4.6, 12, l * .02, 0, 7); g.fill(); } });
  cell(2, () => { for (let i = 0; i < 20; i++) { const k = .75 + r() * .45; blade((r() - .5) * 88, 44 + r() * 40, (r() - .5) * 40, 6, `rgb(${122 * k | 0},${168 * k | 0},${66 * k | 0})`); } });
  cell(3, () => { for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 34 - i * 1.15, k = .62 + i * .02; g.fillStyle = `rgb(${132 * k | 0},${182 * k | 0},${112 * k | 0})`; g.beginPath(); g.ellipse(Math.cos(a) * q, -36 + Math.sin(a) * q * .7, 17, 12, a, 0, 7); g.fill(); } });
  /* a loose drift of small heads on thin stems, drawn white: each clump takes its own colour in the shader (poppy, buttercup, cornflower, daisy) */
  cell(4, () => { for (let i = 0; i < 16; i++) blade((r() - .5) * 84, 24 + r() * 34, (r() - .5) * 26, 3.4, "#5f8a3a"); for (let i = 0; i < 11; i++) { const x = (r() - .5) * 92, y = -34 - r() * 66; g.strokeStyle = "#6c9145"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x * .8, 0); g.quadraticCurveTo(x * .85, y * .5, x, y); g.stroke(); const q = 4.6 + r() * 2.6; g.fillStyle = "#fbfbfb"; g.beginPath(); g.ellipse(x, y, q, q * .72, 0, 0, 7); g.fill(); g.fillStyle = "#c9c9c9"; g.beginPath(); g.ellipse(x, y + q * .25, q * .5, q * .3, 0, 0, 7); g.fill(); } });
  cell(5, () => { for (let i = 0; i < 9; i++) { const x = (r() - .5) * 84, h = 84 + r() * 30; blade(x, h, (r() - .5) * 12, 5, "#5f8f3c"); for (let k = 0; k < 6; k++) { g.save(); g.translate(x, -h * (.25 + k * .13)); g.rotate((k % 2 ? 1 : -1) * (.8 + r() * .3)); g.fillStyle = k % 3 ? "#73a845" : "#8abf55"; g.beginPath(); g.ellipse(0, -14, 5, 17, 0, 0, 7); g.fill(); g.restore(); } } });
  cell(6, () => { for (let i = 0; i < 20; i++) { const x = (r() - .5) * 90, h = 62 + r() * 44, l = (r() - .5) * 24; blade(x, h * .7, l * .7, 3, "#7d9a68"); for (let k = 0; k < 6; k++) { const s = .8 + r() * .4; g.fillStyle = `rgb(${150 * s | 0},${122 * s | 0},${206 * s | 0})`; g.beginPath(); g.ellipse(x + l * (.7 + k * .06), -h * (.62 + k * .075), 5.2, 5, 0, 0, 7); g.fill(); } } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}
/* the woods of one 40 x 40 square (woods.js says what stands there), sorted so that a prefix is an even thinning. woods: what has been felled and is growing again */
export { WILD } from "./woods.js";
export function wildWood(land, cx, cy, roadAt, woods, nursery=false, now=Date.now()) {
  const {trees,rocks}=woods?woods.cell(cx,cy):treesIn(land,cx,cy,roadAt);
  const A=new Float32Array(trees.length*4),B=new Float32Array(A.length),stumps=[];
  const changed=woods&&(woods.cut.size||woods.expanded?.size);
  let n=0;
  for(const t of trees){
    const g=changed?woods.grown(t.key,now):1;
    if(g<.5&&(!t.born||woods.cut.has(t.key)))
      stumps.push([t.x,t.h+.03,t.y,t.sd*6.28,t.s*.31]);
    if(!g)continue;
    const k=t.k==="yew"?"wildyew":t.k;
    const juvenile=nursery&&g<1?saplingCell(k,g):-1;
    const i=4*n++;
    A[i]=t.x; A[i+1]=t.h; A[i+2]=t.y; A[i+3]=t.s*g;
    // Cells 16..31 share the existing instance format and shadow pass.
    B[i]=juvenile<0?cellOf(k,t.a):16+juvenile;
    B[i+1]=t.sd+(woods?.born?.has(t.key)?2:0);
    B[i+2]=juvenile<0?bareOf(k,t.b):16+juvenile+(juvenile<6?6:0);
    B[i+3]=KIND[k];
  }
  return {A:n===trees.length?A:A.subarray(0,n*4),B:n===trees.length?B:B.subarray(0,n*4),n,rocks,stumps};
}
void COMMON;

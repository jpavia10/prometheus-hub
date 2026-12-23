/* The model kit. Every building is assembled from these parts at run time; nothing is downloaded.
   Model space: one tile is 1 x 1, centred on 0,0, y up, the front of a building faces +z.
   lod 0 = close, 1 = town view, 2 = far. B.fine() parts exist only close up, B.mid() parts close and in town view.
   A vertex carries a material id (see MAT; object.glsl.js paints them), a colour, baked shade, and a stretch: how much of the
   instance's own height is added to its y (walls and stairs grow with the wall level). */
export const MAT = { PLAIN: 0, ASHLAR: 1, RUBBLE: 2, BRICK: 3, PLASTER: 4, SIDING: 5, PLANK: 6, LOG: 7, THATCH: 8, TILE: 9, SLATE: 10, METAL: 11, CLOTH: 12, GLASS: 13, LEAF: 14, SOIL: 15, WATER: 16, GLOW: 17, MARBLE: 18, FLAG: 19, TIMBER: 20, FALLS: 21, HAY: 22, STRIPE: 23, ROCK: 24 };
const M = MAT;
const hex = (c) => { if (Array.isArray(c)) return c; const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const tone = (c, k) => hex(c).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return A.map((v, i) => Math.round(v + (B[i] - v) * t)); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Mesh {
  constructor(lod = 0) { this.lod = lod; this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.idx = []; this.T = { c: 1, s: 0, x: 0, y: 0, z: 0, k: 1 }; this.lights = []; this.smokes = []; this.flames = []; this.win = 0; this.spin = 0; }
  at(x, y, z, yaw, fn, k = 1) { const o = this.T, c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); const q = this.pt([x, y, z]); this.T = { c: o.c * c - o.s * s, s: o.s * c + o.c * s, x: q[0], y: q[1], z: q[2], k: o.k * k }; fn(this); this.T = o; return this; }
  pt(v) { const t = this.T; return [t.x + (v[0] * t.c + v[2] * t.s) * t.k, t.y + v[1] * t.k, t.z + (-v[0] * t.s + v[2] * t.c) * t.k]; }
  dir(v) { const t = this.T; return [v[0] * t.c + v[2] * t.s, v[1], -v[0] * t.s + v[2] * t.c]; }
  fine(fn) { if (this.lod === 0) fn(this); return this; }
  mid(fn) { if (this.lod <= 1) fn(this); return this; }
  light(x, y, z, r, k = 1, tint = 0) { const q = this.pt([x, y, z]); this.lights.push([...q, r, k, tint]); return this; }
  smoke(x, y, z, k = 1) { this.smokes.push([...this.pt([x, y, z]), k]); return this; }
  flame(x, y, z, k = 1) { this.flames.push([...this.pt([x, y, z]), k]); return this; }
  /* a planar polygon, counter-clockwise from outside. o: {m, c, uv, ao, st (stretch per vertex 0..1), n (normals), cloth} */
  poly(pts, o) {
    const base = this.p.length / 3, P = pts.map((v) => this.pt(v)); const col = hex(o.c || "#999"); const st = o.st, w = o.win || 0; /* a stretched face is measured at its real height, or its normal would point inward */ const S = st ? pts.map((v, i) => [v[0], v[1] + st[i] * 1.2, v[2]]) : pts; let nn = o.n ? null : norm(cross(sub(S[1], S[0]), sub(S[2], S[0])));
    for (let i = 0; i < pts.length; i++) {
      this.p.push(P[i][0], P[i][1], P[i][2]); const N = this.dir(nn || norm(o.n[i])); this.n.push(N[0] * 127, N[1] * 127, N[2] * 127, (o.cloth ? o.cloth[i] : 0) * 127);
      const uv = o.uv ? o.uv[i] : [0, 0]; this.u.push(uv[0], uv[1]); const y = pts[i][1], s = st ? st[i] : 0;
      const ao = o.ao ? (Array.isArray(o.ao) ? o.ao[i] : o.ao) : s > .5 ? 1 : y < .02 ? .55 : y < .2 ? .8 : 1;
      this.c.push(col[0], col[1], col[2], Math.round(ao * 255)); this.m.push(o.m || 0, Math.round(s * 255), w, o.anim || 0);
    }
    for (let i = 1; i < pts.length - 1; i++) this.idx.push(base, base + i, base + i + 1); return this;
  }
  /* a box standing at x,y,z (centre of its foot). o.taper shrinks the top; o.top overrides the top face; o.skip = "tb" etc. */
  box(x, y, z, w, h, d, o) {
    const a = w / 2, b = d / 2, t = o.taper || 0, a2 = a - t, b2 = b - t, s0 = o.s0 || 0, s1 = o.s1 === undefined ? s0 : o.s1, skip = o.skip || "";
    const y1 = y + h, bays = o.bays, st = o.storey || .34; const U = (len) => bays ? Math.max(1, Math.round(len / bays)) : len; const V = (v) => bays ? v / st : v;
    const side = (p0, p1, p2, p3, len) => { const k = U(len); this.poly([p0, p1, p2, p3], { m: o.m, c: o.c, uv: [[0, V(y - (o.v0 || 0))], [k, V(y - (o.v0 || 0))], [k, V(y1 - (o.v0 || 0))], [0, V(y1 - (o.v0 || 0))]], st: [s0, s0, s1, s1], ao: o.ao, anim: o.anim, win: o.win }); };
    if (!skip.includes("s")) side([x - a, y, z + b], [x + a, y, z + b], [x + a2, y1, z + b2], [x - a2, y1, z + b2], w);
    if (!skip.includes("n")) side([x + a, y, z - b], [x - a, y, z - b], [x - a2, y1, z - b2], [x + a2, y1, z - b2], w);
    if (!skip.includes("e")) side([x + a, y, z + b], [x + a, y, z - b], [x + a2, y1, z - b2], [x + a2, y1, z + b2], d);
    if (!skip.includes("w")) side([x - a, y, z - b], [x - a, y, z + b], [x - a2, y1, z + b2], [x - a2, y1, z - b2], d);
    if (!skip.includes("t")) { const q = o.top || o; this.poly([[x - a2, y1, z + b2], [x + a2, y1, z + b2], [x + a2, y1, z - b2], [x - a2, y1, z - b2]], { m: q.m, c: q.c || o.c, uv: [[0, 0], [w, 0], [w, d], [0, d]], st: [s1, s1, s1, s1], ao: 1, anim: o.anim }); }
    if (o.bottom) this.poly([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]], { m: o.m, c: tone(o.c, .5), ao: .5, st: [s0, s0, s0, s0] });
    return this;
  }
  /* gable roof over a w x d footprint, ridge along x. rise h, overhang e; o.gable paints the end walls */
  gable(x, y, z, w, h, d, o) {
    const e = o.e === undefined ? .05 : o.e, a = w / 2 + e, b = d / 2 + e, dy = h * e / (d / 2), L = Math.hypot(h + dy, b), R = x, y0 = y - dy, y1 = y + h; const c = o.c, m = o.m, th = .028;
    const slope = (s) => this.poly(s > 0 ? [[R - a, y0, z + b], [R + a, y0, z + b], [R + a, y1, z], [R - a, y1, z]] : [[R + a, y0, z - b], [R - a, y0, z - b], [R - a, y1, z], [R + a, y1, z]], { m, c, uv: [[0, 0], [2 * a, 0], [2 * a, L], [0, L]], ao: [.86, .86, 1, 1], st: o.st });
    slope(1); slope(-1);
    const g = o.gable; if (g) for (const s of [1, -1]) { const X = x + s * w / 2, p = s > 0 ? [[X, y, z + d / 2], [X, y, z - d / 2], [X, y + h, z]] : [[X, y, z - d / 2], [X, y, z + d / 2], [X, y + h, z]]; const k = g.bays ? Math.max(1, Math.round(d / g.bays)) : d; this.poly(p, { m: g.m, c: g.c, uv: [[0, g.bays ? 0 : y], [k, g.bays ? 0 : y], [k / 2, g.bays ? h / .34 : y + h]], ao: [.9, .9, .75] }); }
    this.mid(() => { const hard = m === MAT.TILE || m === MAT.SLATE, f = o.trim ? tone(o.trim, 1) : hard ? mix("#54402e", c, .12) : tone(c, .62), fm = hard ? MAT.PLANK : 0; /* timber barge boards, and a cap of the roof's own tiles along the ridge */
      for (const s of [1, -1]) for (const t of [1, -1]) { const X = x + s * a; const p = [[X, y0 - th, z + t * b], [X, y0 + th * .4, z + t * b], [X, y1 + th * .4, z], [X, y1 - th * 1.6, z]]; this.poly(s * t > 0 ? [p[0], p[3], p[2], p[1]] : p, { m: fm, c: f, ao: .95 }); }
      for (const t of [1, -1]) { const p = [[x - a, y0 - th, z + t * b], [x + a, y0 - th, z + t * b], [x + a, y0, z + t * b], [x - a, y0, z + t * b]]; this.poly(t > 0 ? p : [p[1], p[0], p[3], p[2]], { m: fm, c: f, ao: .8 }); }
      this.box(x, y1 - .012, z, 2 * a, .03, .045, o.ridge ? { m: MAT.METAL, c: o.ridge, ao: 1 } : hard ? { m, c: tone(c, .92), ao: 1 } : { m: 0, c: tone(c, .8), ao: 1 }); });
    return this;
  }
  /* hipped roof; ridge = share of the width the ridge keeps (0 = pyramid) */
  hip(x, y, z, w, h, d, o) {
    const e = o.e === undefined ? .05 : o.e, a = w / 2 + e, b = d / 2 + e, r = (o.ridge0 || 0) * w / 2, y1 = y + h, y0 = y - .02; const q = { m: o.m, c: o.c }; const Lz = Math.hypot(h, b), Lx = Math.hypot(h, a - r);
    const f = (p, uv) => this.poly(p, { ...q, uv, ao: p.map((v) => v[1] > y0 + .01 ? 1 : .84) });
    if (r > 0) { f([[x - a, y0, z + b], [x + a, y0, z + b], [x + r, y1, z], [x - r, y1, z]], [[0, 0], [2 * a, 0], [a + r, Lz], [a - r, Lz]]); f([[x + a, y0, z - b], [x - a, y0, z - b], [x - r, y1, z], [x + r, y1, z]], [[0, 0], [2 * a, 0], [a + r, Lz], [a - r, Lz]]); }
    else { f([[x - a, y0, z + b], [x + a, y0, z + b], [x, y1, z]], [[0, 0], [2 * a, 0], [a, Lz]]); f([[x + a, y0, z - b], [x - a, y0, z - b], [x, y1, z]], [[0, 0], [2 * a, 0], [a, Lz]]); }
    f([[x + a, y0, z + b], [x + a, y0, z - b], [x + r, y1, z]], [[0, 0], [2 * b, 0], [b, Lx]]); f([[x - a, y0, z - b], [x - a, y0, z + b], [x - r, y1, z]], [[0, 0], [2 * b, 0], [b, Lx]]);
    this.mid(() => { const hard = o.m === MAT.TILE || o.m === MAT.SLATE, t = hard ? mix("#54402e", o.c, .12) : tone(o.c, .6), tm = hard ? MAT.PLANK : 0; for (const s of [1, -1]) { this.poly(s > 0 ? [[x - a, y0 - .03, z + b], [x + a, y0 - .03, z + b], [x + a, y0, z + b], [x - a, y0, z + b]] : [[x + a, y0 - .03, z - b], [x - a, y0 - .03, z - b], [x - a, y0, z - b], [x + a, y0, z - b]], { m: tm, c: t, ao: .8 }); this.poly(s > 0 ? [[x + a, y0 - .03, z + b], [x + a, y0 - .03, z - b], [x + a, y0, z - b], [x + a, y0, z + b]] : [[x - a, y0 - .03, z - b], [x - a, y0 - .03, z + b], [x - a, y0, z + b], [x - a, y0, z - b]], { m: tm, c: t, ao: .8 }); } });
    return this;
  }
  /* a surface of revolution. prof = [[radius, y], ...] bottom to top; n sides; o.arc limits it */
  lathe(x, z, prof, n, o) {
    if (this.lod === 1) n = Math.max(6, Math.round(n * .7)); if (this.lod === 2) n = Math.max(5, Math.round(n * .45)); const arc = o.arc || Math.PI * 2, a0 = o.a0 || 0, per = o.per || 1; let v = 0;
    for (let k = 0; k < prof.length - 1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; const L = Math.hypot(r1 - r0, y1 - y0), sl = (r0 - r1) / (L || 1), cy = (y1 - y0) / (L || 1);
      for (let i = 0; i < n; i++) { const A = a0 + arc * i / n, B = a0 + arc * (i + 1) / n; const ca = Math.sin(A), sa = Math.cos(A), cb = Math.sin(B), sb = Math.cos(B); const na = [ca * cy, sl, sa * cy], nb = [cb * cy, sl, sb * cy]; const R = Math.max(r0, r1) * arc * per;
        const pts = [[x + ca * r0, y0, z + sa * r0], [x + cb * r0, y0, z + sb * r0], [x + cb * r1, y1, z + sb * r1], [x + ca * r1, y1, z + sa * r1]]; const uv = [[R * i / n, v], [R * (i + 1) / n, v], [R * (i + 1) / n, v + L], [R * i / n, v + L]], ns = [na, nb, nb, na];
        const st = o.st ? [o.st[k], o.st[k], o.st[k + 1], o.st[k + 1]] : null; const ao = o.ao ? [o.ao[k], o.ao[k], o.ao[k + 1], o.ao[k + 1]] : null;
        if (r1 < 1e-4) { pts.pop(); uv.pop(); ns.pop(); st && st.pop(); ao && ao.pop(); } this.poly(pts, { m: o.m, c: o.c, uv, n: ns, st, ao, anim: o.anim }); } v += L; }
    return this;
  }
  cyl(x, y, z, r, h, n, o) { const t = o.r2 === undefined ? r : o.r2; this.lathe(x, z, [[r, y], [t, y + h]], n, o); if (!o.open) this.disc(x, y + h, z, t, n, o.top || o); return this; }
  disc(x, y, z, r, n, o) { if (this.lod) n = Math.max(6, Math.round(n * .6)); const p = [], uv = []; for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n; p.push([x + Math.sin(a) * r, y, z + Math.cos(a) * r]); uv.push([Math.sin(a) * r, Math.cos(a) * r]); } return this.poly(p, { m: o.m, c: o.c, uv, ao: o.ao || 1, st: o.sTop ? p.map(() => o.sTop) : null, anim: o.anim }); }
  cone(x, y, z, r, h, n, o) { const e = o.flare || 0; this.lathe(x, z, e ? [[r, y], [r * .55, y + h * .3], [0, y + h]] : [[r, y], [0, y + h]], n, { ...o, ao: e ? [.8, .95, 1] : [.82, 1] }); return this; }
  dome(x, y, z, r, h, n, o) { const pr = [], q = this.lod === 2 ? 3 : this.lod ? 4 : 6; for (let i = 0; i <= q; i++) { const a = Math.PI / 2 * i / q; pr.push([Math.cos(a) * r, y + Math.sin(a) * h]); } pr[q][0] = 0; this.lathe(x, z, pr, n, o); return this; }
  /* a bumpy ball: foliage, rock, hay. seed varies it */
  blob(x, y, z, r, o) {
    const n = o.tiny ? 5 : this.lod === 2 ? 5 : this.lod ? 7 : 10, q = o.tiny ? 3 : this.lod === 2 ? 3 : this.lod ? 4 : 6, sq = o.sq || .85, sd = o.seed || 1, k = o.bump === undefined ? .16 : o.bump; const P = [];
    for (let j = 0; j <= q; j++) for (let i = 0; i <= n; i++) { const a = Math.PI * 2 * (i % n) / n, b = -Math.PI / 2 * (o.half ? 0 : 1) + (o.half ? Math.PI / 2 : Math.PI) * j / q; const w = j === 0 && !o.half || j === q ? 0 : o.facet ? Math.sin(a * 2 + sd * 5.1 + j * .8) * .55 + Math.sin(a * 3 - sd * 3.3 + j * 1.3) * .45 : Math.sin(a * 3 + sd * 5.1 + j * 1.7) * .5 + Math.sin(a * 5 - sd * 3.3 + j * 2.9) * .5; const R = r * (1 + w * k); P.push([[x + Math.sin(a) * Math.cos(b) * R, y + Math.sin(b) * R * sq, z + Math.cos(a) * Math.cos(b) * R], [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], .55 + .45 * (Math.sin(b) * .5 + .5)]); }
    for (let j = 0; j < q; j++) for (let i = 0; i < n; i++) { const A = P[j * (n + 1) + i], B = P[j * (n + 1) + i + 1], C = P[(j + 1) * (n + 1) + i + 1], D = P[(j + 1) * (n + 1) + i]; const v = [A, B, C, D]; if (j === q - 1) v.splice(3, 1); this.poly(v.map((s) => s[0]), { m: o.m, c: o.c, uv: v.map((s) => [s[0][0] + s[0][2] * .7, s[0][1]]), n: o.facet ? null : v.map((s) => s[1]), ao: v.map((s) => s[2]), cloth: o.sway ? v.map(() => o.sway) : null }); }
    return this;
  }
  /* a bar between two points: poles, beams, spokes, rails */
  bar(a, b, w, o) { const d = norm(sub(b, a)); let s = cross(d, [0, 1, 0]); if (Math.hypot(...s) < .01) s = [1, 0, 0]; s = norm(s); const t = norm(cross(s, d)), h = w / 2; const c = (p, i, j) => [p[0] + s[0] * h * i + t[0] * h * j, p[1] + s[1] * h * i + t[1] * h * j, p[2] + s[2] * h * i + t[2] * h * j]; const L = Math.hypot(...sub(b, a)), q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) { const [i0, j0] = q[i], [i1, j1] = q[(i + 1) % 4]; this.poly([c(a, i1, j1), c(a, i0, j0), c(b, i0, j0), c(b, i1, j1)], { m: o.m || 0, c: o.c, uv: [[0, 0], [w, 0], [w, L], [0, L]], ao: o.ao || .95, anim: o.anim }); }
    this.fine(() => { this.poly([c(b, 1, 1), c(b, -1, 1), c(b, -1, -1), c(b, 1, -1)].reverse(), { c: o.c, ao: 1, anim: o.anim }); }); return this; }
  ring(x, y, z, R, r, n, o) { /* a torus lying flat unless o.up */ const q = this.lod ? 4 : 6; if (this.lod) n = Math.round(n * .6); const P = (i, j) => { const a = Math.PI * 2 * i / n, b = Math.PI * 2 * j / q, k = R + Math.cos(b) * r; const v = o.up ? [Math.sin(a) * k, Math.cos(a) * k, Math.sin(b) * r] : [Math.sin(a) * k, Math.sin(b) * r, Math.cos(a) * k], m = o.up ? [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)] : [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; return [[x + v[0], y + v[1], z + v[2]], m]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const v = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; const w = o.up ? v.slice().reverse() : v; this.poly(w.map((s) => s[0]), { m: o.m, c: o.c, n: w.map((s) => s[1]), ao: 1, anim: o.anim, uv: w.map(() => [0, 0]) }); } return this; }

  /* --- openings: placed on a wall plane. side: s n e w of a box centred x,z of size w,d; u along the wall from its centre, v up --- */
  on(x, z, w, d, side, u, v, fn) { const f = { s: [0, d / 2, 0], n: [0, -d / 2, Math.PI], e: [w / 2, 0, Math.PI / 2], w: [-w / 2, 0, -Math.PI / 2] }[side]; const yaw = f[2], c = Math.cos(yaw), s = Math.sin(yaw); return this.at(x + f[0] + u * c, v, z + f[1] - u * s, yaw, fn); }
  /* one window; kind: 0 square, 1 arched, 2 round, 3 tall slit */
  window(w, h, o = {}) { const kind = o.kind || 0, id = 1 + (this.win++ % 250), fr = o.frame || "#4a3626", z = .012; const q = (a, b, y0, y1, zz, k) => this.poly([[a, y0, zz], [b, y0, zz], [b, y1, zz], [a, y1, zz]], k);
    const gl = { m: M.GLASS, c: o.glass || "#5a7284", uv: [[0, 0], [1, 0], [1, 1], [0, 1]], ao: 1, win: id };
    if (kind === 2) { const n = 8, p = [], uv = [], pf = []; for (let i = 0; i < n; i++) { const a = -Math.PI * 2 * i / n; p.push([Math.sin(a) * w / 2, h / 2 + Math.cos(a) * w / 2, z]); pf.push([Math.sin(a) * w * .68, h / 2 + Math.cos(a) * w * .68, z * .5]); uv.push([.5 + Math.sin(a) / 2, .5 + Math.cos(a) / 2]); } p.reverse(); uv.reverse(); pf.reverse(); this.mid(() => this.poly(pf, { c: fr, ao: .9 })); return this.poly(p, { ...gl, uv }); }
    this.fine(() => { const e = .02; const stone = o.frame && o.frame !== "#4a3626", fm = { m: stone ? MAT.ASHLAR : MAT.PLANK, c: stone ? tone(fr, 1.35) : fr, ao: 1 }; if (kind === 1) q(-w / 2 - e, w / 2 + e, -e, h + e, z * .5, { ...fm, ao: .9 }); else { this.box(0, h, .014, w + .05, .02, .03, { ...fm, skip: "n" }); for (const s of [1, -1]) this.box(s * (w / 2 + .009), 0, .013, .018, h, .024, { ...fm, skip: "ntb" }); } if (o.sill !== 0) this.box(0, -.024, .02, w + .06, .022, .04, { m: MAT.ASHLAR, c: "#8d8472", ao: .8, skip: "nb" }); if (o.shut) for (const s of [1, -1]) q(s > 0 ? w / 2 + .012 : -w / 2 - .012 - w * .5, s > 0 ? w / 2 + .012 + w * .5 : -w / 2 - .012, 0, h, z, { m: M.PLANK, c: o.shut, uv: [[0, 0], [.1, 0], [.1, h], [0, h]], ao: 1 }); });
    if (kind === 1) { this.poly([[-w / 2, 0, z], [w / 2, 0, z], [w / 2, h * .7, z], [w * .3, h * .92, z], [0, h, z], [-w * .3, h * .92, z], [-w / 2, h * .7, z]], { ...gl, uv: [[0, 0], [1, 0], [1, .7], [.8, .92], [.5, 1], [.2, .92], [0, .7]] }); } else q(-w / 2, w / 2, 0, h, z, gl); return this; }
  windows(x, z, w, d, sides, y, cols, ww, wh, o = {}) { if (this.lod === 2) return this; for (const s of sides) { const len = s === "s" || s === "n" ? w : d, n = Math.max(1, Math.round(cols * (o.fit ? len / w : 1))); for (let i = 0; i < n; i++) { const u = (i + .5) / n * len - len / 2; if (o.gap && Math.abs(u) < o.gap && s === (o.gapSide || "s")) continue; this.on(x, z, w, d, s, u, y, () => this.window(ww, wh, o)); } } return this; }
  door(w, h, o = {}) { const c = o.c || "#5a3d26", z = .014; this.mid(() => { const e = .022; this.poly([[-w / 2 - e, 0, z * .5], [w / 2 + e, 0, z * .5], [w / 2 + e, h * .75, z * .5], [w * .3, h + e, z * .5], [-w * .3, h + e, z * .5], [-w / 2 - e, h * .75, z * .5]], { c: o.frame || "#3a2a1c", ao: .85 }); });
    this.poly([[-w / 2, 0, z], [w / 2, 0, z], [w / 2, h * .74, z], [w * .28, h, z], [-w * .28, h, z], [-w / 2, h * .74, z]], { m: M.PLANK, c, uv: [[0, 0], [w, 0], [w, h * .7], [w * .8, h], [w * .2, h], [0, h * .7]], ao: [.6, .6, 1, 1, 1, 1] }); this.fine(() => { for (const y of [h * .2, h * .6]) this.poly([[-w * .46, y, z + .003], [w * .3, y + .002, z + .003], [w * .3, y + .012, z + .003], [-w * .46, y + .014, z + .003]], { m: MAT.METAL, c: "#403b37", ao: 1 }); for (const s of [1, -1]) this.box(s * (w / 2 + .012), 0, .016, .022, h * .74, .03, { m: o.frame ? MAT.ASHLAR : MAT.PLANK, c: o.frame ? tone(o.frame, 1.3) : "#4a3626", ao: 1, skip: "nb" }); this.box(0, -.002, .045, w + .06, .02, .07, { m: M.ASHLAR, c: "#a89e8c", ao: .9 }); this.box(w * .28, h * .4, z, .014, .014, .014, { m: M.METAL, c: "#d9b45b", ao: 1 }); }); return this; }
  chimney(x, y, z, h, o = {}) { const w = o.w || .085; this.box(x, y, z, w, h, w, { m: o.m || M.BRICK, c: o.c || "#9a5f45", ao: 1 }); this.mid(() => { this.box(x, y + h, z, w + .025, .025, w + .025, { m: 0, c: tone(o.c || "#9a5f45", .8), ao: 1 }); this.box(x, y + h + .025, z, w * .5, .025, w * .5, { c: "#5a3d30", ao: 1 }); }); if (o.smoke !== 0) this.smoke(x, y + h + .06, z, o.smoke || 1); return this; }
  finial(x, y, z, h, c = "#e0b54a") { return this.mid(() => { this.box(x, y, z, .016, h, .016, { m: M.METAL, c, ao: 1 }); this.fine(() => this.blob(x, y + h, z, .022, { m: M.METAL, c, bump: 0, sq: 1 })); }); }
  /* a flag on a pole; colour 0..: c, points along +x */
  flag(x, y, z, h, c, o = {}) { const w = o.w || .2, t = o.t || .13; this.box(x, y, z, .016, h, .016, { m: 0, c: "#5b4a3a", ao: 1 }); const n = this.lod ? 2 : 5; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y1 = y + h - .015, e = (k) => o.swallow ? 0 : k * t * .28; const pts = [[x + a * w, y1 - t + e(a), z], [x + b * w, y1 - t + e(b), z], [x + b * w, y1 - e(b), z], [x + a * w, y1 - e(a), z]]; const q = { m: M.CLOTH, c, uv: [[a, 0], [b, 0], [b, 1], [a, 1]], ao: 1, cloth: [a, b, b, a] }; this.poly(pts, q); this.poly([pts[1], pts[0], pts[3], pts[2]], { ...q, cloth: [b, a, a, b], uv: [[b, 0], [a, 0], [a, 1], [b, 1]] }); } return this; }
  /* cloth hanging down a wall, facing +z */
  hang(w, h, c) { this.poly([[-w / 2, -h, .02], [w / 2, -h, .02], [w / 2, 0, .02], [-w / 2, 0, .02]], { m: M.CLOTH, c, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], ao: 1, cloth: [.25, .25, 0, 0] }); return this.fine(() => this.box(0, -.005, .02, w + .03, .014, .014, { c: "#5b4a3a", ao: 1 })); }
  /* merlons around the top edge of a square of half-width a at height y */
  crown(x, y, z, a, o) { const t = o.t || .07, h = o.h || .09, n = o.n || 3; this.mid(() => { for (let s = 0; s < 4; s++) this.at(x, y, z, s * Math.PI / 2, () => { this.box(0, 0, a - t / 2, 2 * a, h * .7, t, { m: o.m, c: o.c, ao: 1, s0: o.st || 0 }); const w = 2 * a / (2 * n - 1); for (let i = 0; i < n; i++) this.box(-a + w / 2 + i * 2 * w, h * .7, a - t / 2, w, h, t, { m: o.m, c: tone(o.c, 1.04), ao: 1, s0: o.st || 0 }); }); }); if (this.lod === 2) this.box(x, y, z, 2 * a, h, 2 * a, { m: o.m, c: o.c, ao: 1, s0: o.st || 0 }); return this; }
}

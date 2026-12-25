/* The walk of the people in the Fort and the way a skirt hangs over it, written out as army-gl.js does it in the shader (what 1 and 2, and bone 13), so that a test can put somebody through a stride and look
   whether a knee comes through the cloth. The numbers have to be the same in both; the first test in mythos-fort-walk.test.mjs reads the shader for them. */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, soft = (v, k) => .5 * (v + Math.sqrt(v * v + k * k));
const turn = (p, y0, a) => { const y = p[1] - y0, c = Math.cos(a), s = Math.sin(a); return [p[0], y * c - p[2] * s + y0, y * s + p[2] * c]; };
/* how far each thigh and each knee is bent at t of a walk (fast: a run): { l: [left, right], k: [left, right] } */
export function stride(t, fast = false) { const m = fast ? 1.45 : 1, S = Math.sin(t), c = Math.cos(t - .35); return { l: [S * .55 * m, -S * .55 * m], k: [.9 * m * Math.max(0, c) ** 1.5 + .08, .9 * m * Math.max(0, -c) ** 1.5 + .08] }; }
export const SIT = { l: [1.45, 1.35], k: [1.5, 1.45] };
/* a corner of a leg */
export function limb(p, b, q) { const i = b === 6 || b === 8 ? 0 : 1; if (b >= 8) p = turn(p, .235, q.k[i]); return turn(p, .45, -q.l[i]); }
/* a corner of cloth */
export function skirt(p, { l, k }) {
  const d = Math.max(.45 - p[1], 1e-4), R = .074 - .021 * step(0, .22, d), sit = step(.6, 1, Math.min(...l)); let o = [...p];
  if (sit < 1) { const e = [0, 1].map((i) => { const s = clamp(l[i] - k[i], -1.2, 1.2), hk = .215 * Math.cos(l[i]), he = hk + .19 * Math.cos(s), z = d >= he ? .215 * Math.sin(l[i]) + .19 * Math.sin(s) : d >= hk ? .215 * Math.sin(l[i]) + (d - hk) * Math.tan(s) : d * Math.tan(clamp(l[i], -1.2, 1.2)), q = 1 - step(.035, .17, Math.abs(p[0] + (i ? -.05 : .05))), r = R / mix(Math.cos(l[i]), Math.cos(s), step(hk - .02, hk + .07, d)) - Math.max(R, .83 * Math.sqrt(Math.max((.095 + .09 * d) ** 2 - p[0] * p[0], 0))); return { z, he, F: soft(r + z * 1.08, .02) * q, K: soft(r - z * 1.08, .02) * q }; }), f = step(-.04, .04, p[2]), u = mix(-e[1].K - soft(e[0].K - e[1].K, .02) + .01, e[1].F + soft(e[0].F - e[1].F, .02) - .01, f) * step(.485, .445, p[1]), g = Math.min(.26, Math.abs(e[0].z - e[1].z) * .75), up = Math.max(...e.map((v) => .8 * Math.max(d - v.he - .012, 0) * step(.05, .14, mix(v.K, v.F, f))));
    o[2] += u; o[1] += Math.max(d * (1 - 1 / Math.sqrt(1 + u * u / (d * d))), up); o[0] -= Math.sign(p[0]) * g * 3 * Math.max(Math.abs(p[0]) - .10, 0); }
  if (sit > 0) { const w = step(-.05, .05, p[0]), q = turn(turn(p, .235, mix(k[0], k[1], w) * step(.241, .235, p[1])), .45, -mix(l[0], l[1], w) * step(.446, .440, p[1])); o = o.map((v, i) => mix(v, q[i], sit)); } return o;
}
/* what share of the corners of somebody's legs come out of what is worn over them, over a whole stride. m: a model's { p, m }, m[i * 4] its bone; more: corners nearer to the hem than this are not asked for */
export function bare(o, fast = false, more = .02) {
  const P = (i) => [o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2]], cloth = [], leg = []; let hem = 9; for (let i = 0; i < o.p.length / 3; i++) { const b = o.m[i * 4], p = P(i); if (b === 13) { cloth.push(p); hem = Math.min(hem, p[1]); } else if (b >= 6 && b <= 9 && p[1] < .44) leg.push([p, b]); }
  let all = 0, out = 0, far = 0; const X = .025, Y = .035, over = new Set(); /* what lies over the cloth when he stands still is worn over it */ for (let t = -1; t < 6.28; t += t < 0 ? 1 : .3927) { const q = t < 0 ? { l: [0, 0], k: [0, 0] } : stride(t, fast), G = new Map(); for (const c of cloth) { const p = skirt(c, q), key = (i, j) => i * 1000 + j, i = Math.floor(p[0] / X), j = Math.floor(p[1] / Y); for (const di of [-1, 0, 1]) for (const dj of [-1, 0, 1]) { const g = G.get(key(i + di, j + dj)) || [9, -9]; g[0] = Math.min(g[0], p[2]); g[1] = Math.max(g[1], p[2]); G.set(key(i + di, j + dj), g); } }
    for (const v of leg) { const [c, b] = v, p = limb(c, b, q); if (over.has(v) || c[1] < hem + more || p[1] < hem + more) continue; const g = G.get(Math.floor(p[0] / X) * 1000 + Math.floor(p[1] / Y)); if (!g) continue; const e = Math.max(g[0] - p[2], p[2] - g[1]); if (t < 0) { if (e > 0 || g[1] - g[0] < .05) over.add(v); continue; } if (g[1] - g[0] < .05) continue; /* cloth on one side of him only */ all++; if (e > .004) { out++; far = Math.max(far, e); } } }
  return { all, out, far, share: out / Math.max(all, 1), hem };
}

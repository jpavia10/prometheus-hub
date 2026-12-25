/* Four kinds of wood (homework FD-16). Timber is one count, and everything is paid with it; beside that count the town knows how much of what lies there is oak, pine, ash or yew. The rest is birch, poplar and willow, and
   whatever nobody can tell any more. A kind is never needed, only better: a beam more out of oak, a plank more out of pine, tools that last a fifth longer on ash, bows that hit harder out of yew. The woodcutters go for
   the kind that is short, if one stands not much farther off. Rules first, for the tests; how the logs look (WOODRIG, TRUNKS, WOODGEAR) comes after. The trees are in woods.js, the people who fell them in fellers.js. */
import { MAT as M, tone } from "./build.js"; import { held } from "./kiln.js";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PI = Math.PI, TAU = PI * 2;
export const KINDS = ["oak", "pine", "ash", "yew"], MORE = .10, /* of a beam or a plank, for each that is the right wood */ LASTS = 1.2, /* tools on ash */ HAFT = 1, /* timber to a handle */ STAVE = 5, /* yew to a bow */ HITS = 1.15, ASIDE = 18, /* tiles farther they will go for the right tree */ USEFUL = { oak: "It gives a beam more.", pine: "It gives a plank more.", ash: "Tools with ash handles last a fifth longer.", yew: "The best bows are made of it." };
export const WANT = { oak: 220, pine: 160, ash: 40, yew: 40 };
export class Timber {
  constructor(R, save) { this.R = R; R.timber = this; this.stock = { oak: 0, pine: 0, ash: 0, yew: 0 }; this.hafts = 0; this.staves = 0; if (save && typeof save === "object") { const n = (v) => (Number.isFinite(v) ? clamp(v, 0, 1e7) : 0); KINDS.forEach((k, i) => { this.stock[k] = n(Array.isArray(save.s) ? save.s[i] : 0); }); this.hafts = n(save.h); this.staves = n(save.b); } }
  /* all the timber there is that hasn't been used: in the stores, at the camps, on shoulders and in the trays */
  all() { const R = this.R; let n = R.res.logs || 0; if (R.yards) for (const y of R.yards.values()) n += (y.goods && y.goods.logs || 0) + (y.tray && y.tray.logs || 0); if (R.trades) for (const h of R.trades.hands) if (h.g === "logs") n += h.n || 0; if (R.haul) for (const h of R.haul.hands) if (h.load && !h.w && h.st !== "take" && h.st !== "lift") n += h.load.logs || 0; return n; }
  known() { return KINDS.reduce((a, k) => a + this.stock[k], 0); } other() { return Math.max(0, this.all() - this.known()); }
  /* a trunk has come home: n of it, of this kind of tree, to the yard y */
  came(kind, n, y) { if (!(n > 0)) return; if (y) { const w = y.woods || (y.woods = {}); if (kind in this.stock) w[kind] = (w[kind] || 0) + n; } if (kind in this.stock) this.stock[kind] += n; }
  /* so much of one kind, as much as there is of it */ take(kind, n) { const k = Math.min(this.stock[kind], n); this.stock[kind] -= k; return k; }
  /* what is burned, built with or sold is what nobody has a better use for: first the other woods, then oak and pine, then ash, and yew last */
  trim() { let over = this.known() - this.all(); if (over > .01) { const two = this.stock.oak + this.stock.pine, k = Math.min(over, two); if (two > 0) for (const g of ["oak", "pine"]) this.stock[g] -= k * this.stock[g] / two; over -= k; for (const g of ["ash", "yew"]) { const q = Math.min(over, this.stock[g]); this.stock[g] -= q; over -= q; } for (const g of KINDS) if (this.stock[g] < .01) this.stock[g] = 0; }
    /* and what lies at a camp is no more of a kind than lies there */ if (this.R.yards) for (const y of this.R.yards.values()) if (y.woods) { const has = y.goods.logs || 0, w = KINDS.reduce((a, k) => a + (y.woods[k] || 0), 0), most = y.woods.n || 0; if (has < most && most > 0) for (const k of KINDS) if (y.woods[k]) y.woods[k] *= has / most; else void 0; y.woods.n = has; if (has < .5 || w < .01) for (const k of KINDS) delete y.woods[k]; }
    const p = this.R.res, K = this.R.kit, tools = (p.tools || 0) + (K ? K.tooled : 0) + 3; if (this.hafts > tools) this.hafts = tools; const bows = (p.bows || 0) + (this.R.trades ? this.R.trades.lying("bows") : 0); if (this.staves > bows) this.staves = bows; }
  second() { if (!this.R.free) this.trim(); }
  /* n of timber is being sawn into out.beams and out.planks: how much more comes of it. The right wood goes into each */
  sawn(out) { const o = this.take("oak", out.beams || 0), p = this.take("pine", out.planks || 0), more = { beams: Math.round(o * MORE), planks: Math.round(p * MORE) }; this.extra = (this.extra || 0) + more.beams + more.planks; for (const g of ["beams", "planks"]) if (more[g]) out[g] = (out[g] || 0) + more[g]; return out; }
  /* a round begins at a workshop (trades.js) */
  began(type, need, out) { if (this.R.free) return; if (type === "sawmill") this.sawn(out); else if (type === "smithy" && out.tools && need.logs) this.hafts += out.tools * this.take("ash", need.logs) / need.logs; else if (type === "bowyer" && out.bows && this.stock.yew >= STAVE * out.bows) { this.take("yew", STAVE * out.bows); this.staves += out.bows; } }
  /* is there ash enough for so many handles */ handles(n) { return this.stock.ash >= n * HAFT; }
  /* of the tools in his people's hands, how many are on ash; and how much slower they wear for it */ hafted() { const p = this.R.res, K = this.R.kit, n = (p.tools || 0) + (K ? K.tooled : 0); return n > 0 ? clamp(this.hafts / n, 0, 1) : 0; }
  slower() { return 1 + (LASTS - 1) * this.hafted(); }
  wore(n) { this.hafts = Math.max(0, this.hafts - n * this.hafted()); }
  /* a bow is handed out: is it one of the good ones */ bow() { if (this.staves < 1) return 1; this.staves--; return 2; }
  /* what the woodcutters should look out for: the kind there is least of, for what it is wanted for. Null when there is enough of each */
  short() { const h = this.R.has || {}, on = { oak: h.sawmill || h.lumber, pine: h.sawmill || h.lumber, ash: h.smithy, yew: h.bowyer }; let best = null, bs = 1; for (const k of ["yew", "ash", "oak", "pine"]) { if (!on[k]) continue; const v = this.stock[k] / WANT[k]; if (v < bs) { bs = v; best = k; } } return best; }
  /* he was away: what the camps cut in that time, by the trees that are down */
  away(L) { for (const [k, n] of L) this.came(k, n); this.trim(); }
  say() { const n = (v) => Math.floor(v).toLocaleString("en-US"), L = KINDS.filter((k) => this.stock[k] >= 1).map((k) => `${n(this.stock[k])} ${k}`), o = this.other(); if (!L.length) return "None of it is oak, pine, ash or yew yet, or nobody can tell any more."; if (o >= 1) L.push(`${n(o)} of other trees`); return `Of it, ${L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L[L.length - 1] : L[0]}.`; }
  save() { const r = (v) => Math.round(v * 10) / 10; return { s: KINDS.map((k) => r(this.stock[k])), h: r(this.hafts), b: Math.round(this.staves) }; }
}
/* which kind lies at v of a pile of n timber, when w says how much of it is of each: the other trees lie undermost. "" or "_oak", as the pictures are named */
export const sortAt = (w, v, n) => { if (!w) return ""; let at = Math.max(0, n - KINDS.reduce((a, k) => a + (w[k] || 0), 0)); if (v <= at) return ""; for (const k of KINDS) { at += w[k] || 0; if (v <= at) return "_" + k; } return ""; };

/* ---------- seen ---------- */
/* bark: its color, a second one for the furrows, how deep they are and how many; end: the wet wood, and the dark heart in it */
export const BARK = {
  oak: { c: "#7d6f5c", d: "#5b4f41", f: .10, n: 9, end: "#caa269", heart: "#91643a", h: .66, bend: .016 },
  pine: { c: "#a88f72", d: "#86694f", f: .05, n: 7, end: "#e3c68f", heart: "#cf9d5c", h: .40, bend: .002, top: "#c99d74" },
  ash: { c: "#ece9df", d: "#d2cdbf", f: .035, n: 8, end: "#e2d3b0", heart: "#d0bb8e", h: .34, bend: .006 },
  yew: { c: "#755a50", d: "#523b36", f: .17, n: 5, end: "#e6cf9f", heart: "#a95f36", h: .76, bend: .022 },
  birch: { m: M.CLOTH, c: "#d9d4c8", d: "#45403a", f: .02, n: 6, end: "#e9d6b0", heart: "#dcc08c", h: .30, bend: .008, bands: 1 },
};
/* a round piece of wood lying along z from z0 to z1, its middle at height y, thinner toward z1; both ends cut */
const round = (B, K, y, z0, z1, r0, r1, seg, side) => {
  const L = z1 - z0, N = side, at = (k, i, q = 1) => { const t = k / seg, a = i / N * TAU, r = (r0 + (r1 - r0) * t) * (1 + K.f * Math.sin(a * K.n + t * 3) * (N > 9 ? 1 : .5)) * q, b = K.bend * Math.sin(t * PI * 1.3 + .4) * L / .42 * (r0 / .021); return [Math.cos(a) * r + b, y + Math.sin(a) * r, z0 + L * t]; };
  for (let k = 0; k < seg; k++) for (let i = 0; i < N; i++) { const P = [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)], u = i / N * .3, t = (k + .5) / seg, dark = Math.sin((i + .5) / N * TAU * K.n + t * 3) < -.35, c = K.bands ? tone(K.c, .90 + .16 * ((i * 7 + k * 5) % 5) / 4) : K.top && t > .55 ? tone(K.top, .94 + .1 * ((i * 5 + k) % 3) / 2) : dark ? K.d : tone(K.c, .93 + .14 * ((i * 7 + k * 3) % 5) / 4), A = (i + .5) / N * TAU; void A; B.poly(L > 0 ? P : P.reverse(), { m: K.m || M.LOG, c, ao: 1, uv: (L > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]).map((j) => { const za = z0 + L * k / seg, zb = z0 + L * (k + 1) / seg; return [[za, u], [za, u + .3 / N], [zb, u + .3 / N], [zb, u]][j]; }) }); }
  for (const [k, s] of [[0, -1], [seg, 1]]) for (const [q, c, e] of [[1, K.end, 0], [K.h, K.heart, .0012]]) { const P = Array.from({ length: N }, (_, i) => { const v = at(k, i, q); v[2] += s * Math.sign(L) * e; return v; }); B.poly(s * Math.sign(L) > 0 ? P : P.reverse(), { m: M.CLOTH, c, ao: 1 }); }
  return at;
};
export const WOODRIG = Object.fromEntries(["oak", "pine", "ash", "yew"].flatMap((k) => { const one = (B) => round(B, BARK[k], .021, -.21, .21, .0215, .0200, 1, 7); return [["p_logs_" + k, one], ["s_logs_" + k, (B) => { let j = 0; for (const [n, y] of [[4, 0], [3, .037], [2, .074], [1, .111]]) for (let i = 0; i < n; i++, j++) B.at((i - (n - 1) / 2) * .043, y, (j % 3 - 1) * .008, 0, () => one(B)); }]]; }));
/* a trunk as the oxen drag it, from its butt at z 0 back to its top at z -1: stubs where the branches were, a chain round the butt */
const STUBS = { oak: [[-.34, .7, .075, .022], [-.47, 2.5, .070, .020], [-.58, 1.3, .060, .018], [-.74, 2.1, .055, .015], [-.86, .5, .045, .012]], pine: [-.42, -.56, -.70, -.84].flatMap((z, i) => [0, 1, 2].map((j) => [z, .5 + j * 1.05 + i * .3, .034 - i * .003, .010])), ash: [[-.62, .9, .050, .014], [-.74, 2.3, .045, .012], [-.88, 1.4, .040, .010]], yew: [[-.16, 1.0, .050, .016], [-.30, 2.4, .060, .016], [-.41, .6, .055, .015], [-.55, 1.9, .050, .014], [-.68, 1.1, .045, .012], [-.82, 2.4, .040, .010]], birch: [[-.55, .8, .040, .010], [-.68, 2.2, .040, .010], [-.82, 1.3, .035, .008]] }, SIZE = { oak: [.062, .030, .066], pine: [.050, .021, .054], ash: [.049, .026, .053], yew: [.060, .026, .064], birch: [.043, .020, .047] };
export const TRUNKS = Object.fromEntries(Object.keys(BARK).map((k) => ["trunk_" + k, (B) => { const K = BARK[k], [r0, r1, y] = SIZE[k], at = round(B, { ...K, bend: K.bend * .35 }, y - .008, 0, -1, r0, r1, B.lod ? 3 : 6, B.lod ? 7 : 12), off = (z) => -K.bend * .35 * Math.sin(-z * PI * 1.3 + .4) / .42 * (r0 / .021); void at; if (K.bands) B.fine(() => { for (let i = 0; i < 22; i++) { const z = -.06 - i * .042, a = (i * 2.399) % PI, q = (r0 + (r1 - r0) * -z) * 1.01; B.at(off(z) + Math.cos(a) * q, y - .008 + Math.sin(a) * q, z, 0, () => B.box(0, -.002, 0, .016 + .012 * Math.abs(Math.sin(a)), .004, .006 + .004 * (i % 3), { m: M.CLOTH, c: K.d, ao: 1, bottom: 1 })); } }); for (const [z, a, l, r] of STUBS[k]) { const q = r0 + (r1 - r0) * -z, b = off(z); B.bar([b + Math.cos(a) * q * .8, y - .008 + Math.sin(a) * q * .8, z], [b + Math.cos(a) * (q + l), y - .008 + Math.sin(a) * (q + l), z - .02], r, { m: M.LOG, c: K.top && z < -.5 ? K.top : K.c }); } for (const z of [-.055, -.078]) B.at(off(z), y - .008, z, 0, () => B.ring(0, 0, 0, r0 * 1.10, .0045, 12, { m: M.METAL, c: "#3c3936", up: 1 })); B.bar([off(-.05), y + r0 * .6, -.05], [0, .10, .34], .008, { m: M.METAL, c: "#3c3936" }); }]));
/* the same for a good that may not be timber at all: which picture of it. v is how deep in the pile it lies */ export const kindOf = (g, w, v, n) => (g === "logs" ? g + sortAt(w, v, n) : g);
/* on a shoulder */
const hex = (c) => parseInt(c.slice(1), 16);
export const WOODGEAR = Object.fromEntries(["oak", "pine", "ash", "yew"].map((k) => ["carrylog_" + k, held((B) => { const K = BARK[k]; B.at(.10, .80, -.02, .06, (q) => q.at(0, 0, -.42, 0, (v) => { v.turn(0, 0, 0, [[0, 0], [.055, .001], [.057, .30], [.055, .56], [.052, .84], [0, .841]], 10, hex(K.top || K.c), 0); v.turn(0, -.001, 0, [[0, 0], [.050, .0005]], 10, hex(K.end), 0); v.turn(0, -.002, 0, [[0, 0], [.050 * K.h, .0005]], 10, hex(K.heart), 0); }, 1, PI / 2)); })]));

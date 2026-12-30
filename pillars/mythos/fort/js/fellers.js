import { PILE, roomForOutput } from "./production.js";
import { LANDING_PARTS } from "./woodlanding.js";
/* The people of the woods (Joseph, 23 Dec 2026). From every lumber camp a gang goes out with two oxen: they pick a tree, notch it, chop, shout, and it comes down; they strike off its branches, chain up the
   trunk and the oxen drag it home, where it is timber. More gangs at a better camp. What lies at the camp is what they brought: nothing appears there by itself. A forester goes from stump to stump and sets a
   sapling by each. A tree that is wanted for firewood is split where it fell and comes home on a sledge; of every other one the men carry the branches (winter.js). Only the rules are here, for the tests, and what the woodcutters handle; woodsmen.js shows them at it. The trees are in woods.js. */
import { Mesh, MAT as M } from "./build.js"; import { hash2 } from "./land.js"; import { sum } from "./goods.js"; import { logsOf, GANGS, SETTERS, ROAMS } from "./woods.js"; import { BRANCHES, SPLIT } from "./winter.js"; import { ASIDE, TRUNKS } from "./timber.js"; import { WOOD_PARTS } from "./woodkit.js";
const PI = Math.PI, hyp = Math.hypot, fr = (v) => v - Math.floor(v), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (k) => k * k * (3 - 2 * k);
export const OUT = .95, DRAG = .62, T_CHOP = 15, T_FALL = 2.6, T_TRIM = 9, T_HITCH = 2.2, T_STACK = 2.6, T_REST = 1.6, T_LOP = 4.5, T_SPLIT = 9, SLED = .84, T_SET = 5.5, STAND = .52, HEAP = PILE, LOAD = 64;
/* how long a round takes when the trees stand d tiles off, and what a camp makes by it, against the old count of 52 a minute */
export const round = (d) => d / OUT + d / DRAG + T_CHOP + T_FALL + T_TRIM + T_HITCH + T_STACK + T_REST; export const yields = (d) => (d > 0 ? LOAD * 60 / round(d) / 52 : 0);
export { GANGS, SETTERS };
export class Fellers {
  constructor(R, W) { this.R = R; this.W = W; R.fellers = this; this.gangs = []; this.taken = new Set(); this.far = new Map(); this.look = 0; }
  blocks(type) { return this.R.w.town().filter((b) => b.type === type && !(this.R.works[b.id] && (this.R.works[b.id].k === "up" || this.R.works[b.id].hands && !this.R.works[b.id].eta))); }
  gate(b) { const y = this.R.yards && this.R.yards.get(b.id); if (y) return [y.x, y.y]; const d = this.R.door && b.foot ? this.R.door(b) : null; return d ? [d[0], d[1]] : [b.x + .5, b.y + 1.1]; }
  /* how far off the trees are, looked at now and then */
  reach(b) { const f = this.far.get(b.id), now = this.R.t || 0; if (f && now - f.at < 25 && now >= f.at) return f; const p = this.gate(b), t = this.W.choose(p[0], p[1]); const o = { at: now, d: t ? Math.max(1, t.d) : 0 }; this.far.set(b.id, o); return o; }
  yieldOf(b) { return Math.min(1.35, yields(this.reach(b).d)); }
  muster() {
    const R = this.R, on = new Set(), add = (b, i, kind, n) => { const k = `${b.id}:${i}`; on.add(k); let g = this.gangs.find((q) => q.k === k); const p = this.gate(b); if (!g) this.gangs.push(g = { k, id: b.id, i, kind, st: "rest", t: .5 + i * 4, x: p[0], y: p[1], a: 0, bx: p[0], by: p[1] - .9, s: 0, walked: 0, tree: null, path: null, load: 0, sd: hash2(b.x, b.y, 60 + i) }); const s = R.slots && R.slots.find((q) => q.b.id === b.id), l = b.level || 1; g.b = b; g.pace = clamp((R.work === undefined ? 1 : R.work) * (R.joy || 1) * (R.hungry ? .6 : 1) * (s ? 1 : R.slots ? 0 : 1) * (kind === "fell" ? ([0, 1, 1.6, 2.3, 3.1, 4][l] || 1) / n : 1), 0, 1.5); };
    for (const b of this.blocks("lumber")) { const n = GANGS(b.level || 1); for (let i = 0; i < n; i++) add(b, i, "fell", n); } for (const b of this.blocks("forester")) { const n = SETTERS(b.level || 1); for (let i = 0; i < n; i++) add(b, i, "set", n); }
    if (this.gangs.length !== on.size) { for (const g of this.gangs) if (!on.has(g.k) && g.tree) this.taken.delete(g.tree.key); this.gangs = this.gangs.filter((g) => on.has(g.k)); }
  }
  go(g, st, x, y) { const p = this.R.haul ? this.R.haul.way([g.x, g.y], [x, y]) : { P: [[g.x, g.y], [x, y]], D: [0, hyp(x - g.x, y - g.y)], L: hyp(x - g.x, y - g.y) }; g.path = p; g.s = 0; g.e = 1; g.st = st; }
  walk(g, d) { const p = g.path; g.s += d; g.walked += d; let i = g.e && g.e < p.D.length && p.D[g.e - 1] <= g.s ? g.e : 1; while (i < p.D.length - 1 && p.D[i] < g.s) i++; g.e = i; const a = p.P[i - 1] || p.P[0], b = p.P[i] || a, L = p.D[i] - p.D[i - 1] || 1, k = clamp((g.s - p.D[i - 1]) / L, 0, 1); g.x = a[0] + (b[0] - a[0]) * k; g.y = a[1] + (b[1] - a[1]) * k; if (b !== a && hyp(b[0] - a[0], b[1] - a[1]) > .01) { const w = Math.atan2(b[0] - a[0], b[1] - a[1]); let q = w - g.a; q = Math.atan2(Math.sin(q), Math.cos(q)); g.a += clamp(q, -.16, .16); } const dx = g.x - g.bx, dy = g.y - g.by, D = hyp(dx, dy); if (D > .62) { g.bx += dx / D * (D - .62); g.by += dy / D * (D - .62); } return g.s >= p.L; }
  full(g) { const R = this.R; return !R.free && !!R.cap && R.res.wood >= R.cap.wood || this.heaped(g); }
  heaped(g, job, incoming=0) {
    const y=this.R.yards?.get(g.id);
    if(!y || sum(y.goods)+incoming<HEAP)return false;
    // A blocked stack of logs must not lock out winter fuel (or vice
    // versa). Admit one tree of the other kind and wait for its pickup.
    const split=job==="split",other=split?"timber":"firewood";
    if(!job || !this.R.hearths?.full(other))return true;
    if((y.goods[split?"firewood":"logs"]||0)>=1)return true;
    return this.gangs.some(q=>q.id===g.id && q.st!=="rest");
  }
  // A crew claims the entire tree before a single stroke. Include branches
  // and the loads of other crews that have already left for this landing.
  reserveTree(g,t,job) {
    const y=this.R.yards?.get(g.id);
    if(!y)return true;
    const split=job==="split", n=logsOf(t);
    const fire=split ? Math.round(n*SPLIT) : this.R.hearths && !this.R.hearths.full("firewood") ? Math.round(n*BRANCHES) : 0;
    const load=split ? 0 : n;
    let booked=0;
    for(const q of this.gangs) if(q!==g && q.id===g.id && q.tree)booked+=q.claim || 0;
    const need=load+fire;
    // Preserve the one-load winter relief rule for a blocked product.
    // Apply the winter exception to the load about to land, too. With
    // 419 blocked logs the remaining slot cannot take a whole split tree.
    if (booked+need>roomForOutput(y)+1e-8 && (booked || this.heaped(g,job,need))) {
      if(!booked)y.nextLoad=need;
      return false;
    }
    y.nextLoad=0;
    g.claim=need;
    g.fireClaim=fire;
    return true;
  }
  drop(g) { if (g.tree) this.taken.delete(g.tree.key); g.tree = null; }
  step(dt) {
    this.look -= dt; if (this.look <= 0) { this.look = .7; this.muster(); } const now = Date.now(); for (const g of this.gangs) {
      // A single crosscut crew per landing, independent of how many gangs are out.
      // Only delivered timber on this site can occupy its bench.
      if(g.kind==="fell" && !g.i) {
        const y=this.R.yards?.get(g.id);
        if(y) y.sawTime=y.goods.logs>0 ? ((y.sawTime||0)+dt*g.pace)%(9/1.14) : 0;
      }
      const u = dt * g.pace, brisk = dt * clamp(g.pace, .55, 1.25); if (!g.pace && g.st === "rest") { g.why = "still"; continue; }
      if (g.st === "rest") { g.t -= dt; if (g.t > 0) continue; const p = this.gate(g.b); g.x = g.x || p[0]; g.y = g.y || p[1]; if (g.kind === "fell") {
        const H=this.R.hearths, job=H ? H.next(g.b,g.turn || 0) : this.full(g) ? null : "timber";
        if(!job){ g.why=H && H.mode(g.b)===2 ? "warm" : "full"; g.t=4; continue; }
        if(this.heaped(g,job)){ g.why="pickup"; g.t=4; continue; }
        g.job = job; const Q = this.R.timber, want = Q && job === "timber" ? Q.short(g.turn || 0) : null, t = this.W.choose(p[0], p[1], this.taken, now, want, want ? ASIDE[want] : 0); if (!t) { g.why = "none"; g.t = 9; continue; } if(!this.reserveTree(g,t,job)){g.why="pickup";g.t=4;continue} g.want = want; g.why = ""; g.tree = t; this.taken.add(t.key); g.dir = hash2(t.key % 9973, 3, 8) < .5 ? 1 : -1; const k = STAND / (t.d || 1); this.go(g, "out", t.x + (p[0] - t.x) * k, t.y + (p[1] - t.y) * k); } else if (!this.next(g, p)) { g.why = "none"; g.t = 12; } continue; }
      if (g.st === "out") { if (this.walk(g, OUT * brisk)) { g.st = g.kind === "fell" ? "chop" : "set"; g.t = 0; g.a = Math.atan2(g.tree.x - g.x, g.tree.y - g.y); } continue; }
      if (g.st === "chop") { g.t += u; const beat = Math.floor(g.t / 1.9); if (beat !== g.beat) { g.beat = beat; this.R.say && this.R.say("chop", { x: g.tree.x, y: g.tree.y }); } if (g.t >= T_CHOP * (.75 + .1 * g.tree.s * (g.tree.g || 1))) { g.st = "fall"; g.t = 0; this.R.say && this.R.say("timber", { x: g.tree.x, y: g.tree.y }); } continue; }
      if (g.st === "fall") { g.t += dt; if (g.t >= T_FALL) { this.R.say && this.R.say("down", { x: g.tree.x, y: g.tree.y }); g.st = "trim"; g.t = 0; } continue; }
      if (g.st === "trim") { g.t += u; const split = g.job === "split"; if (g.t >= (split ? T_LOP : T_TRIM)) { this.W.fell(g.tree.key, now); g.st = split ? "split" : "hitch"; g.t = 0; const n = logsOf(g.tree), H = this.R.hearths; g.load = split ? 0 : n; g.fire = g.fireClaim ?? (split ? Math.round(n * SPLIT) : H && !H.full("firewood") ? Math.round(n * BRANCHES) : 0); } continue; }
      if (g.st === "split") { g.t += u; const beat = Math.floor(g.t / 1.1); if (beat !== g.beat) { g.beat = beat; this.R.say && this.R.say("chop", { x: g.tree.x, y: g.tree.y }); } if (g.t >= T_SPLIT) { g.st = "hitch"; g.t = 0; } continue; }
      if (g.st === "hitch") { g.t += dt; if (g.t >= T_HITCH) { const p = this.gate(g.b); this.taken.delete(g.tree.key); this.go(g, "drag", p[0], p[1]); } continue; }
      if (g.st === "drag") { if (this.walk(g, (g.job === "split" ? SLED : DRAG) * brisk)) { g.st = "stack"; g.t = 0; } continue; }
      if (g.st === "stack") { g.t += dt; if (g.t >= T_STACK) { const y = this.R.yards && this.R.yards.get(g.id); if (y) y.goods.logs = (y.goods.logs || 0) + g.load; else if (!this.R.free) this.R.res.logs += g.load; if (this.R.timber && !this.R.free && g.tree) this.R.timber.came(g.tree.k, g.load, y); if (g.fire) { if (y) y.goods.firewood = (y.goods.firewood || 0) + g.fire; else if (!this.R.free) this.R.res.firewood = (this.R.res.firewood || 0) + g.fire; this.burnt = (this.burnt || 0) + g.fire; if (this.R.hearths) this.R.hearths.known = true; } this.brought = (this.brought || 0) + g.load; g.load = 0; g.fire = 0; g.turn = (g.turn || 0) + 1; g.tree = null; g.st = "rest"; g.t = T_REST; } continue; }
      if (g.st === "set") { g.t += dt * clamp(g.pace, .5, 1.3); if (g.t >= T_SET) { this.W.plant(g.tree.key, now); this.drop(g); g.done = (g.done || 0) + 1; if (g.done % 8 === 0 || !this.next(g, [g.x, g.y])) { const p = this.gate(g.b); this.go(g, "home", p[0], p[1]); } } continue; }
      if (g.st === "home" && this.walk(g, OUT * brisk)) { g.st = "rest"; g.t = 3; }
    }
  }
  /* the forester's next stump */
  next(g, p) { const t = this.W.stump(p[0], p[1], this.taken, ROAMS(g.b.level || 1)); if (!t) return false; g.why = ""; g.tree = t; this.taken.add(t.key); const d = hyp(t.x - p[0], t.y - p[1]) || 1, k = Math.min(.9, .3 / d); this.go(g, "out", t.x + (p[0] - t.x) * k, t.y + (p[1] - t.y) * k); return true; }
  /* the trees that were split for the hearths while he was away. Of what they took, the branches of the timber came first */
  burn(mins, took, now = Date.now()) { const L = this.blocks("lumber"); let left = (took - (this.hewn || 0) * BRANCHES) / SPLIT; this.hewn = 0; for (let i = 0; i < 600 && left > 20 && L.length; i++) { const b = L[i % L.length], p = this.gate(b), t = this.W.choose(p[0], p[1], null, now); if (!t) break; left -= logsOf(t); this.W.fell(t.key, now - mins * 6e4 * hash2(i, 3, 9)); } }
  piles() { let n = 0; if (this.R.yards) for (const y of this.R.yards.values()) if (y.b.type === "lumber") n += y.goods.logs || 0; return n; }
  /* he was away: as many trees are down as it takes to make what the camps made, and the foresters went round. The gangs begin again from the camp */
  away(mins, made, now = Date.now()) {
    const L = this.blocks("lumber"), then = (k) => now - mins * 6e4 * (1 - k); let left = made; this.hewn = made; const cut = [], Q = this.R.timber; for (let i = 0; i < 600 && left > 20 && L.length; i++) { const b = L[i % L.length], p = this.gate(b), want = Q && i % 2 < 1 ? Q.short(i >> 1) : null, t = this.W.choose(p[0], p[1], null, now, want, want ? ASIDE[want] : 0); if (!t) break; cut.push([t.k, Math.min(logsOf(t), left)]); left -= logsOf(t); this.W.fell(t.key, then(i * logsOf(t) / Math.max(1, made))); } if (Q && !this.R.free) Q.away(cut);
    let n = Math.floor(mins * 2.2 * this.blocks("forester").reduce((a, b) => a + SETTERS(b.level || 1), 0)); for (const b of this.blocks("forester")) { const p = this.gate(b); for (; n > 0; n--) { const t = this.W.stump(p[0], p[1], null, ROAMS(b.level || 1)); if (!t) break; this.W.plant(t.key, now - mins * 3e4); } }
    this.W.tidy(now); for (const g of this.gangs) { this.drop(g); g.st = "rest"; g.t = 1 + g.i * 3; const p = this.gate(g.b); g.x = p[0]; g.y = p[1]; g.bx = p[0]; g.by = p[1] - .9; g.load = 0; g.fire = 0; } this.far.clear();
  }
  /* for the card of a camp or a forester's hut */
  say(b) {
    const p = this.gate(b), c = this.W.count(p[0], p[1]), G = this.gangs.filter((g) => g.id === b.id), n = (v, one, many) => `${v.toLocaleString("en-US")} ${v === 1 ? one : many}`; if (b.type === "forester") { const q = this.W.cut.size - [...this.W.cut.values()].filter((v) => v.p).length; return !this.W.cut.size ? "No stumps to plant by yet. When your woodcutters have been at work there will be." : q ? `Planting by the stumps, ${n(q, "is", "are")} still bare. A sapling is a tree in nine days.` : "Every stump has its sapling."; }
    const g = G.find((q) => q.st !== "rest") || G[0]; if (!c.stand) return `The wood within reach is cut down.${c.young ? ` ${n(c.young, "tree is", "trees are")} coming on.` : ""} ${this.blocks("forester").length ? "The foresters are planting." : "A forester would bring it back sooner."}`;
    const what = !g ? "" : g.why === "pickup" ? "The yard is waiting for pickup. " : g.why === "full" ? "The stores are full of wood, so they rest. " : g.why === "warm" ? "There is firewood enough for now, so they rest. " : { out: "On their way to a tree. ", chop: "Chopping. ", fall: "It's coming down! ", trim: "Striking off the branches. ", split: "Splitting it for firewood. ", hitch: g.job === "split" ? "Loading the sledge. " : "Chaining up the trunk. ", drag: g.job === "split" ? `The oxen are bringing ${g.fire} firewood home. ` : `The oxen are bringing ${g.load} timber home${g.fire ? `, and the men ${g.fire} firewood` : ""}. `, stack: g.job === "split" ? "Stacking the firewood. " : "Stacking the timber. " }[g.st] || ""; return `${what}${this.R.timber && this.R.timber.short() ? `They look out for ${this.R.timber.short()}, because there is little of it. ` : ""}${n(c.stand, "tree stands", "trees stand")} within reach${kindsOf(c.kinds)}, the nearest ${Math.max(1, Math.round(c.first))} tiles away${c.first > 34 ? ", which is a long haul" : ""}.${c.young ? ` ${n(c.young, "is", "are")} growing again.` : ""}`;
  }
}

/* of those that stand, the four that are good for something */ const kindsOf = (K) => { const L = ["oak", "pine", "ash", "yew"].filter((k) => K && K[k]).map((k) => `${K[k]} ${k}`); return L.length ? ` (${L.join(", ")})` : ""; }, TRUNK = (k) => T_OF[k] || "trunk", T_OF = { oak: "trunk_oak", pine: "trunk_pine", ash: "trunk_ash", yew: "trunk_yew", birch: "trunk_birch" };
/* ---------- seen ---------- */
export const TIMBER = { ...LANDING_PARTS, ...WOOD_PARTS, ...TRUNKS, /* a bee, no more than a spark of gold */ bee(B) { B.box(0, 0, 0, .010, .008, .014, { m: M.CLOTH, c: "#c98f1e", ao: 1, bottom: 1 }); B.box(0, .001, .001, .0108, .0066, .004, { m: M.CLOTH, c: "#2a1c0e", ao: 1, bottom: 1 }); for (const s of [-1, 1]) B.poly(s > 0 ? [[0, .008, 0], [.012, .012, -.006], [.010, .012, .005]] : [[0, .008, 0], [-.010, .012, .005], [-.012, .012, -.006]], { m: M.CLOTH, c: "#e9ebe6", ao: 1 }); },
  /* a trunk as the oxen drag it: from its butt at z 0 back to its top at z -1, with stubs where the branches were, a chain round it, and the bark rubbed */
  trunk(B) { const N = 8, seg = [[0, .058], [-.12, .050], [-.45, .043], [-.78, .034], [-1, .025]], at = (k, i) => { const [z, r] = seg[k], a = i / N * 2 * PI, w = r * (1 + .08 * Math.sin(a * 3 + k * 2)); return [Math.cos(a) * w, .052 + Math.sin(a) * w - (k === 0 ? 0 : .004 * k), z]; }; for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { const P = [at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1)], u = i / N * .3; B.poly(P, { m: M.LOG, c: "#6f6456", ao: 1, uv: [[seg[k][0], u], [seg[k + 1][0], u], [seg[k + 1][0], u + .3 / N], [seg[k][0], u + .3 / N]], n: P.map((p, q) => { const a = (q === 0 || q === 1 ? i : i + 1) / N * 2 * PI; return [Math.cos(a), Math.sin(a), 0]; }) }); } for (const [k, f] of [[0, 1], [4, -1]]) { const P = Array.from({ length: N }, (_, i) => at(k, f > 0 ? i : N - i)); B.poly(P, { m: M.PLANK, c: "#cfa870", ao: 1, uv: P.map((p) => [p[0], p[1]]) }); } for (const [z, a, l] of [[-.36, .7, .05], [-.52, 2.4, .045], [-.63, 1.2, .04], [-.78, 2.0, .04], [-.86, .5, .035]]) B.bar([Math.cos(a) * .03, .05 + Math.sin(a) * .03, z], [Math.cos(a) * (.03 + l), .05 + Math.sin(a) * (.03 + l), z - .02], .014, { m: M.LOG, c: "#7d5d3f" }); for (const z of [-.055, -.075]) B.at(0, .052, z, 0, () => B.ring(0, 0, 0, .060, .0045, 12, { m: M.METAL, c: "#3c3936", up: 1 })); B.bar([0, .06, -.02], [0, .10, .34], .008, { m: M.METAL, c: "#3c3936" }); },
  /* chips and twigs on the ground where they have been at it */
  chips(B) { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .05 + .17 * Math.sqrt(i / 26), q = hash2(i, 4, 4) * 6.28; B.at(Math.cos(a) * r, .003, Math.sin(a) * r, q, () => B.box(0, 0, 0, .016 + .014 * hash2(i, 5, 5), .005, .010, { m: M.PLANK, c: i % 3 ? "#d9b57c" : "#c49a62", ao: 1, skip: "b" })); } },
};
/* how all this is seen: woodsmen.js */ export { felling } from "./woodsmen.js";
void Mesh;

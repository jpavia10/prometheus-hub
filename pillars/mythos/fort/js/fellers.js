import { PILE, roomForOutput } from "./production.js";
import { campWork, LANDING_PARTS, landLoad } from "./woodlanding.js";
/* The people of the woods (Joseph, 23 Dec 2026). From every lumber camp a gang goes out with two oxen: they pick a tree, notch it, chop, shout, and it comes down; they strike off its branches, chain up the
   trunk and the oxen drag it home, where it is timber. More gangs at a better camp. What lies at the camp is what they brought: nothing appears there by itself. A forester goes from stump to stump and sets a
   sapling by each. A tree that is wanted for firewood is split where it fell and comes home on a sledge; of every other one the men carry the branches (winter.js). The first part is only rules, for the tests; felling() below shows it. The trees are in woods.js. */
import { Mesh, MAT as M } from "./build.js"; import { beast } from "./farmhands.js"; import { hash2 } from "./land.js"; import { sum } from "./goods.js"; import { logsOf, GANGS, SETTERS, ROAMS } from "./woods.js"; import { BRANCHES, SPLIT } from "./winter.js"; import { ASIDE, TRUNKS } from "./timber.js";
const PI = Math.PI, hyp = Math.hypot, fr = (v) => v - Math.floor(v), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (k) => k * k * (3 - 2 * k);
export const OUT = .95, DRAG = .62, T_CHOP = 15, T_FALL = 2.6, T_TRIM = 9, T_HITCH = 2.2, T_STACK = 2.6, T_REST = 1.6, T_LOP = 4.5, T_SPLIT = 9, SLED = .84, T_SET = 5.5, STAND = .52, HEAP = PILE, LOAD = 64;
/* how long a round takes when the trees stand d tiles off, and what a camp makes by it, against the old count of 52 a minute */
export const round = (d) => d / OUT + d / DRAG + T_CHOP + T_FALL + T_TRIM + T_HITCH + T_STACK + T_REST; export const yields = (d) => (d > 0 ? LOAD * 60 / round(d) / 52 : 0);
export { GANGS, SETTERS };
export class Fellers {
  constructor(R, W) { this.R = R; this.W = W; R.fellers = this; this.gangs = []; this.taken = new Set(); this.far = new Map(); this.look = 0; this.expandAt = 180; }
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
    this.look -= dt; if (this.look <= 0) { this.look = .7; this.muster(); } const now = Date.now(); this.expandAt -= dt; if (this.expandAt <= 0) { this.expandAt = 180; if (this.W && typeof this.W.expand === "function") this.W.expand(now, 2); } for (const g of this.gangs) {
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
      if (g.st === "set") { if(!g.pace)continue; g.t += dt * clamp(g.pace, .5, 1.3); if (g.t >= T_SET) { this.W.finishOrder(g.tree, now); this.drop(g); g.done = (g.done || 0) + 1; if (g.done % 8 === 0 || !this.next(g, [g.x, g.y])) { const p = this.gate(g.b); this.go(g, "home", p[0], p[1]); } } continue; }
      if (g.st === "home" && this.walk(g, OUT * brisk)) { g.st = "rest"; g.t = 3; }
    }
  }
  /* A marked site inside the house's range comes before routine planting. */
  within(b,x,y) {
    const p=this.gate(b);
    return hyp(x-p[0],y-p[1])<=ROAMS(b.level||1);
  }
  grove(b,x,y) {
    return this.W.markGrove(x,y,this.gate(b),ROAMS(b.level||1));
  }
  task(b,p,taken) {
    const r=ROAMS(b.level||1);
    return this.W.nextOrder(this.gate(b),taken,r)||this.W.stump(p[0],p[1],taken,r);
  }
  next(g, p) { const t = this.task(g.b,p,this.taken); if (!t) return false; g.why = ""; g.tree = t; this.taken.add(t.key); const d = hyp(t.x - p[0], t.y - p[1]) || 1, k = Math.min(.9, .3 / d); this.go(g, "out", t.x + (p[0] - t.x) * k, t.y + (p[1] - t.y) * k); return true; }
  /* the trees that were split for the hearths while he was away. Of what they took, the branches of the timber came first */
  burn(mins, took, now = Date.now()) { const L = this.blocks("lumber"); let left = (took - (this.hewn || 0) * BRANCHES) / SPLIT; this.hewn = 0; for (let i = 0; i < 600 && left > 20 && L.length; i++) { const b = L[i % L.length], p = this.gate(b), t = this.W.choose(p[0], p[1], null, now); if (!t) break; left -= logsOf(t); this.W.fell(t.key, now - mins * 6e4 * hash2(i, 3, 9)); } }
  piles() { let n = 0; if (this.R.yards) for (const y of this.R.yards.values()) if (y.b.type === "lumber") n += y.goods.logs || 0; return n; }
  /* he was away: as many trees are down as it takes to make what the camps made, and the foresters went round. The gangs begin again from the camp */
  away(mins, made, now = Date.now()) {
    const L = this.blocks("lumber"), then = (k) => now - mins * 6e4 * (1 - k); let left = made; this.hewn = made; const cut = [], Q = this.R.timber; for (let i = 0; i < 600 && left > 20 && L.length; i++) { const b = L[i % L.length], p = this.gate(b), want = Q && i % 2 < 1 ? Q.short(i >> 1) : null, t = this.W.choose(p[0], p[1], null, now, want, want ? ASIDE[want] : 0); if (!t) break; cut.push([t.k, Math.min(logsOf(t), left)]); left -= logsOf(t); this.W.fell(t.key, then(i * logsOf(t) / Math.max(1, made))); } if (Q && !this.R.free) Q.away(cut);
    for(const b of this.blocks("forester")){
      if(this.R.work===0||this.R.slots&&!this.R.slots.some(s=>s.b.id===b.id))continue;
      const p=this.gate(b),budget=Math.floor(mins*2.2*SETTERS(b.level||1));
      for(let i=0;i<budget;i++){
        const task=this.task(b,p,null);
        if(!task)break;
        this.W.finishOrder(task,now-mins*3e4);
      }
    }
    if (mins >= 30 && this.W && typeof this.W.expand === "function") this.W.expand(now, Math.min(8, Math.floor(mins / 30))); this.W.tidy(now); for (const g of this.gangs) { this.drop(g); g.st = "rest"; g.t = 1 + g.i * 3; const p = this.gate(g.b); g.x = p[0]; g.y = p[1]; g.bx = p[0]; g.by = p[1] - .9; g.load = 0; g.fire = 0; } this.far.clear();
  }
  /* for the card of a camp or a forester's hut */
  say(b) {
    const p = this.gate(b), c = this.W.count(p[0], p[1]), G = this.gangs.filter((g) => g.id === b.id), n = (v, one, many) => `${v.toLocaleString("en-US")} ${v === 1 ? one : many}`; if (b.type === "forester") {
      const orders=[...this.W.orders.values()].filter(t=>this.within(b,t.x,t.y));
      if(orders.length){
        const count=orders.filter(t=>t.task==="plant").length;
        return [count?n(count,"sapling","saplings")+" to plant":"",
          count<orders.length?n(orders.length-count,"stump","stumps")+" to remove":""].filter(Boolean).join(" · ");
      }
      const q = this.W.cut.size - [...this.W.cut.values()].filter((v) => v.p).length; return !this.W.cut.size ? "Plant a new grove on open ground. Foresters also replant felled trees unless you mark their stumps for removal." : q ? `Planting by the stumps, ${n(q, "is", "are")} still bare. A sapling is a tree in nine days.` : "Every stump has its sapling."; }
    const g = G.find((q) => q.st !== "rest") || G[0]; if (!c.stand) return `The wood within reach is cut down.${c.young ? ` ${n(c.young, "tree is", "trees are")} coming on.` : ""} ${this.blocks("forester").length ? "The foresters are planting." : "A forester would bring it back sooner."}`;
    const what = !g ? "" : g.why === "pickup" ? "The yard is waiting for pickup. " : g.why === "full" ? "The stores are full of wood, so they rest. " : g.why === "warm" ? "There is firewood enough for now, so they rest. " : { out: "On their way to a tree. ", chop: "Chopping. ", fall: "It's coming down! ", trim: "Striking off the branches. ", split: "Splitting it for firewood. ", hitch: g.job === "split" ? "Loading the sledge. " : "Chaining up the trunk. ", drag: g.job === "split" ? `The oxen are bringing ${g.fire} firewood home. ` : `The oxen are bringing ${g.load} timber home${g.fire ? `, and the men ${g.fire} firewood` : ""}. `, stack: g.job === "split" ? "Stacking the firewood. " : "Stacking the timber. " }[g.st] || ""; return `${what}${this.R.timber && this.R.timber.short() ? `They look out for ${this.R.timber.short()}, because there is little of it. ` : ""}${n(c.stand, "tree stands", "trees stand")} within reach${kindsOf(c.kinds)}, the nearest ${Math.max(1, Math.round(c.first))} tiles away${c.first > 34 ? ", which is a long haul" : ""}.${c.young ? ` ${n(c.young, "is", "are")} growing again.` : ""}`;
  }
}

/* of those that stand, the four that are good for something */ const kindsOf = (K) => { const L = ["oak", "pine", "ash", "beech", "cedar", "yew"].filter((k) => K && K[k]).map((k) => `${K[k]} ${k}`); return L.length ? ` (${L.join(", ")})` : ""; }, TRUNK = (k) => T_OF[k] || "trunk", T_OF = { oak: "trunk_oak", pine: "trunk_pine", ash: "trunk_ash", yew: "trunk_yew", birch: "trunk_birch", beech: "trunk_oak", cedar: "trunk_pine" };
/* ---------- seen ---------- */
export const TIMBER = { ...LANDING_PARTS, ...TRUNKS, /* a bee, no more than a spark of gold */ bee(B) { B.box(0, 0, 0, .010, .008, .014, { m: M.CLOTH, c: "#c98f1e", ao: 1, bottom: 1 }); B.box(0, .001, .001, .0108, .0066, .004, { m: M.CLOTH, c: "#2a1c0e", ao: 1, bottom: 1 }); for (const s of [-1, 1]) B.poly(s > 0 ? [[0, .008, 0], [.012, .012, -.006], [.010, .012, .005]] : [[0, .008, 0], [-.010, .012, .005], [-.012, .012, -.006]], { m: M.CLOTH, c: "#e9ebe6", ao: 1 }); },
  /* a trunk as the oxen drag it: from its butt at z 0 back to its top at z -1, with stubs where the branches were, a chain round it, and the bark rubbed */
  trunk(B) { const N = 8, seg = [[0, .058], [-.12, .050], [-.45, .043], [-.78, .034], [-1, .025]], at = (k, i) => { const [z, r] = seg[k], a = i / N * 2 * PI, w = r * (1 + .08 * Math.sin(a * 3 + k * 2)); return [Math.cos(a) * w, .052 + Math.sin(a) * w - (k === 0 ? 0 : .004 * k), z]; }; for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { const P = [at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1)], u = i / N * .3; B.poly(P, { m: M.LOG, c: "#6f6456", ao: 1, uv: [[seg[k][0], u], [seg[k + 1][0], u], [seg[k + 1][0], u + .3 / N], [seg[k][0], u + .3 / N]], n: P.map((p, q) => { const a = (q === 0 || q === 1 ? i : i + 1) / N * 2 * PI; return [Math.cos(a), Math.sin(a), 0]; }) }); } for (const [k, f] of [[0, 1], [4, -1]]) { const P = Array.from({ length: N }, (_, i) => at(k, f > 0 ? i : N - i)); B.poly(P, { m: M.PLANK, c: "#cfa870", ao: 1, uv: P.map((p) => [p[0], p[1]]) }); } for (const [z, a, l] of [[-.36, .7, .05], [-.52, 2.4, .045], [-.63, 1.2, .04], [-.78, 2.0, .04], [-.86, .5, .035]]) B.bar([Math.cos(a) * .03, .05 + Math.sin(a) * .03, z], [Math.cos(a) * (.03 + l), .05 + Math.sin(a) * (.03 + l), z - .02], .014, { m: M.LOG, c: "#7d5d3f" }); for (const z of [-.055, -.075]) B.at(0, .052, z, 0, () => B.ring(0, 0, 0, .060, .0045, 12, { m: M.METAL, c: "#3c3936", up: 1 })); B.bar([0, .06, -.02], [0, .10, .34], .008, { m: M.METAL, c: "#3c3936" }); },
  /* chips and twigs on the ground where they have been at it */
  chips(B) { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .05 + .17 * Math.sqrt(i / 26), q = hash2(i, 4, 4) * 6.28; B.at(Math.cos(a) * r, .003, Math.sin(a) * r, q, () => B.box(0, 0, 0, .016 + .014 * hash2(i, 5, 5), .005, .010, { m: M.PLANK, c: i % 3 ? "#d9b57c" : "#c49a62", ao: 1, skip: "b" })); } },
};
const CLOTHS = [[.16, .055, .035], [.20, .135, .045], [.075, .10, .045], [.12, .075, .04]];
/* c: the crowd (crowd.js). put draws a person. Trees that are being chopped are tilted in the shader: which, and how far, is told in uFell */
export function felling(c, T, t, size, big, night, put, shown) {
  const S = c.S, L = c.L, R = c.realm, F = R && R.fellers, U = S.U, N = U.uFell ? U.uFell.value : null; let n = 0; if (!F) return; const z = S.cam.z, right = S.right, near = (x, y, r) => shown(S.project(x, L.heightAt(x, y), y), r * z);
  for (const g of F.gangs) {
    if (g.st === "rest") continue; const q = g.tree, s = q ? q.s * (q.g || 1) : 0; if (!near(g.x, g.y, 5)) continue; const H = (x, y) => L.heightAt(x, y) + .02, who = (i, x, y, a, act, ph, gear) => { const man = c.part(`${g.k}/${i}`, (p) => p.w === g.id, (p) => !p.w && R.people.age(p) >= 16); if (man === null) return; put(i ? "bearded" : "man", x, y, H(x, y), a, act, ph, fr(g.sd + i * .37), CLOTHS[(i + g.i) % 4], gear, 1, man || null); };
    if (g.kind === "set") { const on = g.st === "set"; who(0, g.x, g.y, g.a, on ? 5 : 1, on ? t * 2.4 : g.walked * 26, on ? ["hoe"] : ["hoe"]); if (on && q) { const k = clamp(g.t / T_SET, 0, 1); if (k > .55) T.push(T.kit("sapling"), [q.x + .12, H(q.x, q.y) - .02, q.y + .06, 0], [0, .5, 0, big * ease((k - .55) / .45)]); } continue; }
    const lie = right ? [right[0] * g.dir, right[2] * g.dir] : [1, 0], len = .42 * s;
    /* the tree: a shiver at each blow, then a lean, then down, and one bounce */
    if (q && N && n < N.length && (g.st === "chop" || g.st === "fall" || g.st === "trim")) { let th = 0; if (g.st === "chop") { const e = fr((g.t * 3.3 + 1.2) / (2 * PI)); th = .013 * Math.exp(-e * 7) * Math.sin(e * 46); const T1 = T_CHOP * (.75 + .1 * s), w = clamp((g.t - T1 + 1.6) / 1.6, 0, 1); th += .055 * w * w * g.dir; } else if (g.st === "fall") { const k = clamp(g.t / (T_FALL * .86), 0, 1); th = g.dir * (.055 + (PI * .485 - .055) * Math.pow(k, 2.7)); const b = clamp((g.t / T_FALL - .86) / .14, 0, 1); th -= g.dir * .05 * Math.sin(b * PI) * (b > 0 ? 1 : 0); } else th = g.dir * PI * .485; N[n++].set(q.x, q.y, th, 0); }
    /* the men */
    const walk = g.walked * 26, ca = Math.cos(g.a), sa = Math.sin(g.a), by = (u, v) => [g.x + ca * u * big + sa * v * big, g.y - sa * u * big + ca * v * big];
    if (g.st === "out") { who(0, ...by(-.13, .10), g.a, 1, walk, ["axe"]); who(1, ...by(.15, -.02), g.a, 1, walk + 2, ["axe"]); }
    else if (g.st === "chop") { const a = Math.atan2(q.x - g.x, q.y - g.y), sx = Math.cos(a), sy = -Math.sin(a); for (const i of [0, 1]) { const f = i ? 1 : -1, X = q.x - Math.sin(a) * .20 + sx * .20 * f, Y = q.y - Math.cos(a) * .20 + sy * .20 * f; who(i, X, Y, Math.atan2(q.x - X, q.y - Y), 3, g.t * 3.3 + (i ? PI : 0) + 1.2, ["axe"]); } T.push(T.kit("chips"), [q.x, H(q.x, q.y) - .014, q.y, g.sd * 6], [0, .5, 0, big * clamp(g.t / 9, .15, 1)]); }
    else if (g.st === "fall") { for (const i of [0, 1]) { const f = i ? .55 : -.25, X = q.x - lie[0] * (.45 + .12 * i) - lie[1] * f * .4, Y = q.y - lie[1] * (.45 + .12 * i) + lie[0] * f * .4; who(i, X, Y, Math.atan2(q.x - X, q.y - Y), i ? 0 : 11, t * 2.1, i ? ["axe"] : null); } T.push(T.kit("chips"), [q.x, H(q.x, q.y) - .014, q.y, g.sd * 6], [0, .5, 0, big]); }
    else if (g.st === "trim") { for (const i of [0, 1]) { const d = len * (i ? .92 : .50) + .10 * Math.sin(g.t * .5 + i), X = q.x + lie[0] * d - lie[1] * .15 * (i ? 1 : -1), Y = q.y + lie[1] * d + lie[0] * .15 * (i ? 1 : -1); who(i, X, Y, Math.atan2(q.x + lie[0] * d - X, q.y + lie[1] * d - Y), 3, t * 3.6 + i * 2.2, ["axe"]); } T.push(T.kit("chips"), [q.x, H(q.x, q.y) - .014, q.y, g.sd * 6], [0, .5, 0, big]); }
    /* split where it lies: one swings, the other sets the next piece up, and the heap grows between them */ else if (g.st === "split") { const k = clamp(g.t / T_SPLIT, 0, 1), P = (d, o) => [q.x + lie[0] * d - lie[1] * o, q.y + lie[1] * d + lie[0] * o], [ax, ay] = P(len * .30, -.17), [cx, cy] = P(len * .62, .17), [hx, hy] = P(len * .48, .20); who(0, ax, ay, Math.atan2(q.x + lie[0] * len * .3 - ax, q.y + lie[1] * len * .3 - ay), 3, t * 2.9, ["axe"]); who(1, cx + .12, cy + .10, Math.atan2(hx - cx, hy - cy), 5, t * 2.3, null); T.push(T.kit("chips"), [q.x + lie[0] * len * .3, H(q.x, q.y) - .014, q.y + lie[1] * len * .3, g.sd * 6], [0, .5, 0, big * 1.2]); if (k < .85) T.push(T.kit(TRUNK(q.k)), [q.x + lie[0] * .04, H(q.x, q.y) - .01, q.y + lie[1] * .04, Math.atan2(-lie[0], -lie[1])], [0, -.01 - g.sd, 0, len * (1 - k)]); for (let i = 0; i < 4; i++) { const e = clamp(k * 4 - i, 0, 1); if (e > .05) T.push(T.kit("s_firewood"), [hx + lie[0] * (i % 2) * .19, H(hx, hy) - .02 - .12 * (1 - e), hy + lie[1] * (i % 2) * .19 + (i > 1 ? .16 : 0), Math.atan2(lie[0], lie[1]) + PI / 2], [0, -.5, 0, big]); } }
    else if (g.st === "hitch") { const k = clamp(g.t / T_HITCH, 0, 1); who(0, q.x - lie[0] * .05 + .12, q.y - lie[1] * .05 + .10, g.sd * 6, 5, t * 2.4, null); who(1, q.x + lie[0] * len * .5 + .12, q.y + lie[1] * len * .5 + .12, g.sd * 6 + 2, 5, t * 2.2, null); void k; }
    else if (g.st === "drag") { const arm = g.fire && g.job !== "split" ? ["carryfirewood"] : null; who(0, ...by(-.24, .20), g.a, arm ? 6 : 1, walk, arm); who(1, g.bx - Math.sin(g.a) * .62 * big + Math.cos(g.a) * .16, g.by - Math.cos(g.a) * .62 * big - Math.sin(g.a) * .16, g.a, arm ? 6 : 1, walk + 3, arm || ["axe"]); }
    else if (g.st === "stack") { who(0, ...by(.16, -.25), g.a + PI / 2, 5, t * 2.4, null); who(1, ...by(.18, -.6), g.a + PI / 2, 5, t * 2.4 + 2, null); }
    /* dust and leaves where it comes down */ if (q && (g.st === "fall" && g.t > T_FALL * .80 || g.st === "trim" && g.t < 1.6)) { const u = g.st === "fall" ? g.t - T_FALL * .80 : g.t + T_FALL * .2; for (let i = 0; i < 9; i++) { const d = len * (.25 + i * .11), sd = hash2(i, 7, 2), k = clamp(u / 1.8, 0, 1); T.push(T.under, [q.x + lie[0] * d + (sd - .5) * .5 * (1 + k), H(q.x, q.y) + .03 + k * .26 * sd, q.y + lie[1] * d + (hash2(i, 9, 3) - .5) * .5 * (1 + k), (.20 + .5 * k) * Math.min(1.3, s / 2)], [0, -.72 * (1 - k) * Math.min(1, u * 9), 0, 0]); } }
    /* the oxen: behind the men on the way out, waiting while they work, and in front of the trunk on the way home */
    { const home = g.st === "drag" || g.st === "stack", wait = !home && g.st !== "out", X = home ? g.x : g.bx, Y = home ? g.y : g.by, a = home ? g.a : wait ? Math.atan2(X - (q ? q.x : 0), Y - (q ? q.y : 0)) + .5 : Math.atan2(g.x - g.bx, g.y - g.by), ox = wait ? X + Math.sin(a) * .35 : X, oy = wait ? Y + Math.cos(a) * .35 : Y, C = Math.cos(a), D = Math.sin(a), go = g.st === "out" || g.st === "drag"; for (const i of [0, 1]) { const f = (i ? .078 : -.078) * big; beast(T, S, L, "ox", ox + C * f, oy - D * f, a, go ? 13 : g.st === "stack" ? 0 : 17, go ? g.walked * 24 + i * 2 : 0, fr(g.sd * 5 + i * .11), size); }
      if (home || g.st === "hitch") { const L1 = len * 1.02; const sled = g.job === "split";
        if(g.st==="stack" && !sled && landLoad(T,L,g,TRUNK(q?.k),L1,g.t/T_STACK))continue;
        if (g.st === "hitch" && sled) { const w = Math.atan2(-lie[0], -lie[1]); T.push(T.kit("sledge"), [q.x + lie[0] * len * .3, H(q.x, q.y) - .01, q.y + lie[1] * len * .3, w], [0, -.5, 0, big]); } else if (g.st === "hitch") T.push(T.kit(TRUNK(q.k)), [q.x + lie[0] * .04, H(q.x, q.y) - .01, q.y + lie[1] * .04, Math.atan2(-lie[0], -lie[1])], [0, -.01 - g.sd, 0, L1]); else { const tx = g.bx, ty = g.by, yaw = Math.atan2(g.x - g.bx, g.y - g.by); sled ? T.push(T.kit("sledge"), [tx + Math.sin(yaw) * .12, H(tx, ty) - .014, ty + Math.cos(yaw) * .12, yaw], [0, -.5, 0, big]) : T.push(T.kit(TRUNK(q ? q.k : "")), [tx + Math.sin(yaw) * .12, H(tx, ty) - .012, ty + Math.cos(yaw) * .12, yaw], [0, -.01 - g.sd, 0, L1]); if (g.st === "drag") for (let i = 0; i < 3; i++) { const k = fr(t * .7 + i / 3), bx = tx - Math.sin(yaw) * L1, by = ty - Math.cos(yaw) * L1; T.push(T.under, [bx + (hash2(i, 2, 1) - .5) * .12, H(bx, by) + .02 + k * .10, by + (hash2(i, 3, 1) - .5) * .12, .10 + .20 * k], [0, -.30 * (1 - k) * Math.min(1, k * 6) * (1 - (R.mud || 0)), 0, 0]); } } } }
  }
  campWork(c,T,put,shown,T_STACK);
  if (U.uFellN) U.uFellN.value = n;
  /* bees about the trees that are left to them, on a warm day */ if (z > 34 && night < .4 && !(R.chill > .3) && F.W.hum) for (const b of F.W.hum(S.cam.x, S.cam.y)) { if (!near(b.x, b.y, 2) || F.W.cut.has(b.key)) continue; const h0 = b.h + b.s * .20; for (let i = 0; i < 9; i++) { const sd = hash2(i, b.key % 997, 5), w = t * (1.1 + sd) + sd * 40, r = .10 + .16 * fr(sd * 7.1) * (1 + .5 * Math.sin(w * .7)); T.push(T.kit("bee"), [b.x + Math.cos(w) * r + .06, h0 + .10 * Math.sin(w * 1.7 + i) + .04 * sd * 5, b.y + Math.sin(w) * r + .10, -w], [0, sd, 0, big]); } }
}
void Mesh;

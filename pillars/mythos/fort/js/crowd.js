import { mineWork } from "./minework.js";
import { quarryWork } from "./quarrykit.js";
import { BENCH,workBench } from "./bench.js";
/* The people of every town, seen close: they walk the streets, stand guard on the walls and work where the work is. Joseph's soldiers are in
   army.js; these are only for the eye. Nobody is simulated: where each one is comes from the clock, exactly as the small figures did that
   are drawn from further away (PARTS.folk in models.js), so nobody jumps as he zooms in. */
import { passer } from "./neighbors.js"; import { bather } from "./bathers.js"; import { fieldwork, beast, strolls } from "./farmhands.js"; import { animals } from "./pets.js"; import { wildlife } from "./wild.js"; import { felling } from "./fellers.js"; import { sawing } from "./trades.js"; import { spinning } from "./cloth.js"; import { brewing, evening } from "./cellar.js"; import { smithing } from "./smith.js"; import { firing } from "./kiln.js"; import { bucketline } from "./fires.js"; import { coopering } from "./cooper.js"; import { joining } from "./joiner.js"; import { playing } from "./gaming.js"; import { watching } from "./firehouse.js"; import { bathing } from "./bathhouse.js"; import { mourning } from "./graveyard.js"; import { hawking } from "./falconry.js"; import { hounding } from "./kennels.js"; import { churning } from "./dairy.js"; import { smoking } from "./smokehouse.js"; import { boiling } from "./saltworks.js"; import { chasing } from "./goldsmith.js"; import { writing } from "./scriptorium.js"; import { burning } from "./limekiln.js"; import { blowing } from "./glassworks.js"; import { hewing } from "./masonry.js"; import { dyeing } from "./dyehouse.js"; import { healing } from "./apothecary.js"; import { conjuring } from "./magery.js"; import { twisting } from "./ropery.js"; import { courting } from "./vices.js"; import { holding } from "./court.js"; import { befriending } from "./peace.js"; import { resting } from "./graves.js"; import { keeping } from "./husbandry.js"; import { LIVERY } from "./journeys.js"; import * as CAMP from "./camp.js"; import { drawOpeningConvoy } from "./opening-arrival-gl.js"; import { errands, whereabouts } from "./errands.js"; import { plotOf } from "./pieces.js"; import { NAMES, PLOT, hash2 } from "./land.js";
const PI = Math.PI, fr = (v) => v - Math.floor(v), NEAR = 13, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* linear colours of everyday cloth, and each town's own for its guards */
const CLOTH = [[.16, .055, .035], [.045, .085, .13], [.20, .135, .045], [.075, .10, .045], [.21, .18, .13], [.085, .045, .10], [.12, .075, .04], [.06, .10, .095]];
/* and the new cloth his weavers dye: madder, woad, weld, leaf green, left as it is, plum, walnut, bleached */
const DYED = [[.22, .045, .030], [.045, .10, .21], [.34, .21, .045], [.095, .16, .05], [.40, .34, .23], [.12, .055, .115], [.22, .105, .045], [.50, .46, .38]];
/* the same from his own dyers: deeper, and nobody in undyed cloth */ const VIVID = [[.34, .030, .026], [.030, .085, .30], [.46, .27, .025], [.060, .19, .045], [.36, .10, .03], [.20, .035, .16], [.09, .16, .22], [.42, .20, .05]];
/* and what came with the traders (traders.js): the blue of Mali, dyed ten times over, on one in three; silk on one in eleven */ const BLUES = [[.012, .034, .16], [.018, .055, .23]], SILKS = [[.48, .022, .030], [.52, .30, .035], [.02, .22, .15]], rare = (Q, p) => (!Q ? null : (p.id * 5) % 11 === 3 && Q.on("silk") ? SILKS[p.id % 3] : (p.id * 7) % 9 < 3 && Q.on("indigo") ? BLUES[p.id & 1] : null);
/* who is at work in a building's own ground: x and z in its model (front to +z), the way they face, what they do, who, and with what.
   act: 0 stand, 3 strike down (axe, pick), 4 hammer, 5 hoe or scrub, 7 fence, 8 shoot, 10 sit, 11 call and wave */
const S = 0, N = PI, E = PI / 2, W = -PI / 2;
export const WORK = {
  barracks: [[-.35, .30, E, 7, "sword", "swordg", "shield"], [-.05, .30, W, 7, "sword", "swordg", "shield"], [.55, .62, E, 7, "spear", "swordg", "shield"], [.86, .62, W, 7, "sword", "swordg", "shield"], [.25, .92, N, 11, "sword"], [-.45, .95, E, 0, "spear", "spearg"], [1.45, .25, W, 0, "spear", "spearg"]],
  range: [[-1.2, .08, S, 8, "bow", "bowg"], [-.45, .02, S, 8, "bow", "bowg"], [.4, .06, S, 8, "bow", "bowg"], [1.15, .02, S, 8, "bow", "bowg"], [0, -.3, S, 0, "bearded"]],
  stable: [[.5, .45, W, 5, "man"], [-.6, .55, E, 0, "farmer"]],
  lumber: [[BENCH.x, BENCH.z+.230, 0, 27, "bearded"], [-1.10, .5, E, 3, "man", "axe"]],
  mine: [[-.7, .35, N, 3, "man", "pick"], [.65, .3, N + .4, 3, "bearded", "pick"], [.1, .85, E, 5, "man"]],
  forge: [[.5, .1, N, 4, "bearded", "hammer"], [.05, .62, E, 0, "man"]],
  market: [[-.95, 1.22, E, 0, "woman"], [-.72, 1.25, W, 11, "man"], [-.1, 1.28, N, 0, "farmer"], [.12, 1.2, N, 0, "woman"], [.62, 1.3, N + .5, 0, "man", "carrysack"], [1.15, .95, W, 0, "bearded"], [1.22, .2, S, 0, "woman"], [-1.25, .1, N, 0, "man"], [.36, 1.02, N, 11, "bearded"]],
  tavern: [[-.66, .28, S, 10, "man"], [-.3, .40, S, 10, "bearded"], [.05, .64, S, 10, "farmer"], [-.45, .82, N, 0, "woman"]],
  inn: [[-.6, .35, E, 0, "man"], [-.35, .35, W, 11, "woman"]],
  workshop: [[-.6, .28, S, 4, "man", "hammer"], [.3, .45, E, 5, "bearded"]],
  granary: [[-.3, .6, N, 5, "farmer"], [.4, .7, W, 0, "man"]], warehouse: [[-.7, .62, E, 5, "man"], [.5, .7, W, 0, "bearded"]],
  school: [[-.5, .5, E, 11, "mage"], [-.15, .42, W, 10, "man"], [-.05, .62, W, 10, "woman"], [.1, .48, W, 10, "man"]],
  chapel: [[-.7, .62, E, 0, "woman"], [-.45, .66, W, 0, "man"]], healer: [[-.3, .6, E, 0, "mage"], [0, .6, W, 0, "woman"]],
  townhall: [[-.8, 1.0, E, 0, "mage"], [-.5, 1.05, W, 11, "man"], [.9, 1.2, W, 0, "woman"], [1.6, 1.45, N, 0, "spear", "spearg"], [-1.6, 1.45, N, 0, "spear", "spearg"]],
  library: [[-.5, 1.05, E, 0, "mage"], [-.2, 1.1, W, 0, "man"]], theater: [[-.4, .35, S, 11, "mage"], [.35, .3, W, 7, "sword", "swordg"], [.65, .3, E, 7, "knight", "swordg"]],
  keep: [[-.55, 2.95, S, 0, "spear", "spearg"], [.55, 2.95, S, 0, "spear", "spearg"], [-1.2, 1.7, E, 7, "sword", "swordg", "shield"], [-.85, 1.7, W, 7, "sword", "swordg", "shield"], [1.3, 1.9, N, 0, "knight"]],
  windmill: [[.5, .6, W, 5, "farmer"]], brewery: [[-.6, .55, E, 5, "bearded"], [.3, .6, W, 0, "woman"]], bank: [[-.3, .72, S, 0, "spear", "spearg"], [.3, .72, S, 0, "spear", "spearg"]], embassy: [[-.35, 1.1, S, 0, "spear", "spearg"], [.35, 1.1, S, 0, "spear", "spearg"]]
};
/* and on open tiles: one here and there */
const FIELD = { farm: [.17, 5, "farmer", "hoe"], orchard: [.05, 11, "woman"], vineyard: [.07, 5, "woman"], lavender: [.05, 5, "woman"], quarry: [.24, 3, "man", "pick"], garden: [.05, 5, "woman"], pasture: [.012, 0, "farmer", "staff"], plaza: [.075, 0, "woman"], stall: [.9, 0, "bearded"] };
/* where people come to who don't work there */
const MEET = new Set(["market", "tavern", "inn", "chapel", "library", "townhall", "school", "theater", "healer", "plaza", "stall", "embassy"]);
const QUARRY = NAMES.indexOf("quarry") + 1, PLAZA = NAMES.indexOf("plaza") + 1;
export class Crowd {
  constructor(S, L) { this.S = S; this.L = L; this.spots = []; this.seen = null; }
  /* Nobody in Joseph's town is an extra: every figure is one of his people (villagers.js). A part to play goes to the one it suits best, and he keeps it until
     the town changes. likes: who it suits, best first. Nobody left for it, and it isn't played: null. Not his town: undefined */
  part(role, ...likes) {
    const V=this.realm && this.realm.people;
    if(!V)return undefined;
    if(this.cast===undefined || this.castOf!==V.stamp){
      const old=this.cast, jobs=this.castJobs;
      this.castOf=V.stamp;
      this.cast=new Map();
      this.free=new Set(V.L.filter(p=>p.m<=0 && V.age(p)>=4));
      // A villager is the same object after a job change. An old part must
      // not keep the woodcutter from appearing at the mill after a transfer.
      this.castJobs=new Map();
      for(const p of this.free)this.castJobs.set(p,p.w);
      if(old)for(const [r,p] of old){
        if(!this.free.has(p) || jobs?.get(p)!==p.w)continue;
        this.cast.set(r,p);
        this.free.delete(p);
        this.kept=true;
      }
    }
    if(this.cast.has(role))return this.cast.get(role);
    for(const f of likes)for(const p of this.free)if(f(p)){
      this.free.delete(p);
      this.cast.set(role,p);
      return p;
    }
    return null;
  }
  owner(x, y) { const p = plotOf(this.L.plots, x, y); return p ? p.owner : "joseph"; }
  /* who works where, over what is on the screen: only when the view has moved */
  /* what colour somebody wears: rare cloth, dyed cloth or homespun */
  clothOf(p, o = this.realm.people.look(p)) { return rare(this.realm.traders, p) || (this.realm.comforts && this.realm.comforts.wears(p)) ? rare(this.realm.traders, p) || (this.realm.comforts.bright(p) ? VIVID : DYED)[o.coat % DYED.length] : CLOTH[o.coat % CLOTH.length]; }
  look() {
    const V = this.S, L = this.L, c = V.cam, o = this.spots = []; if (c.z < 19) return;
    for (const [k, b] of V.batches) { if (!k.startsWith("big_") || !b.list.n) continue; const crew = WORK[k.slice(4, k.indexOf(":"))]; if (!crew) continue; const A = b.list.A; for (let i = 0; i < b.list.n; i++) { const q = i * 4, x = A[q], y = A[q + 1], z = A[q + 2], a = A[q + 3], C = Math.cos(a), D = Math.sin(a); crew.forEach((w, j) => { const sd = hash2(x * 2 | 0, z * 2 | 0, 90 + j); o.push([x + C * w[0] + D * w[1], y + .027, z - D * w[0] + C * w[1], a + w[2], w[3], w[4], w.slice(5), sd, k.slice(4, k.indexOf(":"))]); }); } }
    const hw = V.hw * 1.05, hd = V.hd * 1.1, R = V.right, F = V.fwd, r = hw + hd; for (const p of L.plots) { const x0 = Math.max(p.x0, Math.floor(c.x - r)), x1 = Math.min(p.x0 + PLOT - 1, Math.ceil(c.x + r)), y0 = Math.max(p.y0, Math.floor(c.y - r)), y1 = Math.min(p.y0 + PLOT - 1, Math.ceil(c.y + r)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = p.type[(y - p.y0) * PLOT + x - p.x0]; if (!t) continue; const f = FIELD[NAMES[t - 1]]; if (!f) continue; if (NAMES[t - 1] === "farm" && p.owner === "joseph" && this.realm && this.realm.fields) continue; /* fieldwork, farmhands.js */ const s = hash2(x, y, 88); if (s > f[0]) continue; const a = (x - c.x) * R[0] + (y - c.y) * R[2], b = (x - c.x) * F[0] + (y - c.y) * F[2]; if (Math.abs(a) > hw || Math.abs(b) > hd + 2) continue; if (p.part && p.part[(y - p.y0) * PLOT + x - p.x0]) continue; if(t===QUARRY && p.owner==="joseph" && this.realm?.quarries)continue; const tight = t === QUARRY, X = x + (tight ? .06 : .25 + .5 * hash2(x, y, 86)), Y = y + (tight ? .94 : .25 + .5 * hash2(x, y, 87)); const a0 = hash2(x, y, 85) * 2 * PI, h = L.heightAt(X, Y); o.push([X, h, Y, a0, f[1], f[2], f.slice(3), s / f[0], NAMES[t - 1]]); if (t === PLAZA) { const n = s / f[0] < .35 ? 2 : 1; for (let k = 0; k < n; k++) { const b = a0 + (n > 1 ? (k ? .75 : -.75) : 0), r = .2; /* someone to talk to, face to face */ o.push([X + Math.sin(b) * r, h, Y + Math.cos(b) * r, b + PI, k || s / f[0] > .7 ? 11 : 0, k ? "farmer" : "man", [], fr(s / f[0] + .31 + k * .27), "plaza"]); } } } }
  }
  draw(T, K, big) {
    const V = this.S, z = V.cam.z, on = z > NEAR, B = V.B; for (const k of ["folk", "guard"]) for (const m of B[k].meshes) m.visible = !on && B[k].list.n > 0; if (!on) { this.n = 0; return; }
    const t = V.U.uTime.value, night = clamp(V.sky?.glow ?? 0, 0, 1), rain = V.storm ? V.storm.rain : 0, dry = rain < .35, awake = (1 - .72 * night) * (1 - .66 * rain), /* most of them stay in when it pours */ shown = (p, r = 0) => p[0] > -14 - r && p[1] > -14 - r && p[0] < V.w + 14 + r && p[1] < V.h + 26 + r, size = K * big; let n = 0; const V0 = this.realm && this.realm.people, grown = (p) => V0.age(p) >= 14, idle = (p) => !p.w && grown(p), put = (who, x, y, h, a, act, ph, sd, col, gear, k = 1, p = null) => { if (p) { /* one too many: he weaves on his way home */ if (act === 1 && this.realm.comforts && this.realm.comforts.tipsy(p)) { const w = Math.sin(t * 1.3 + p.id), q = .09 * w; x += Math.cos(a) * q; y -= Math.sin(a) * q; a += .42 * Math.cos(t * 1.3 + p.id); } /* whoever stands about when Lord Joseph comes by turns to him and waves */ const J = this.realm.hero; if (J && act === 0 && Math.hypot(J.x - x, J.y - y) < .95) { a = Math.atan2(J.x - x, J.y - y); act = 11; ph = t * 1.6 + p.id; } const o = V0.look(p); who = who === "bather" ? bather(o.who) : o.who; k = o.k; col = this.clothOf(p, o); V.hits.push([p, x, h, y, k]); } else who = who === "bather" ? bather(passer(sd < .4 ? "woman" : "man", sd)) : passer(who, sd); const A = [x, h, y, a], b = [act, ph, sd, act===33 ? K : size * k * (.94 + .1 * sd)], C = [...col, 0]; T.push(T.crew(who), A, b, C); if (gear) for (const g of gear) T.push(T.crew(g), A, b, C); T.push(T.under, [x, h, y, .095 * big * k], [.3, 0, 0, 0]); n++; };
    if (V.directArrival) {
      drawOpeningConvoy(this,T,size,big,t,put,shown);
      this.n=n;
      return;
    }
    for (const kind of ["folk", "guard"]) { const l = B[kind].list, A = l.A, Q = l.B; for (let e = 0; e < l.n * (kind === "folk" ? 3 : 1); e++) { const i = Math.floor(e / (kind === "folk" ? 3 : 1)), q = i * 4, more = e - i * (kind === "folk" ? 3 : 1), sd = more ? fr(Q[q + 1] + more * .3719) : Q[q + 1]; /* close up there are three for each one seen from afar */ if (kind === "folk" && fr(sd * 91.7) > awake) continue; const x0 = A[q], y0 = A[q + 1], dx = A[q + 2] - x0, dy = A[q + 3] - y0, len = Math.hypot(dx, dy) || .1, u = t * Q[q + 3] / Math.max(len, .1) + sd * 7; let k = fr(u * .5) * 2; const back = k >= 1 ? -1 : 1; if (back < 0) k = 2 - k; const ux = dx / len * back, uy = dy / len * back, side = (fr(sd * 13) - .5) * .5 * (kind === "folk" ? 1 : .5), x = x0 + dx * k - uy * side, y = y0 + dy * k + ux * side, h = Q[q]; if (!shown(V.project(x, h, y))) continue; let man = null; if (V0 && this.owner(x0, y0) === "joseph") { if (kind === "guard") continue; man = this.part(`f${x0 * 4 | 0},${y0 * 4 | 0},${more}`, () => true); if (!man) continue; } const s2 = fr(sd * 57.3), a = Math.atan2(ux, uy), ph = k * len * 26 * back;
      if (kind === "guard") put("spear", x, y, h, a, 1, ph, sd, LIVERY[this.owner(x, y)] || LIVERY.grok, ["spearg", "shield"]); else { const who = s2 < .40 ? "man" : s2 < .72 ? "woman" : s2 < .84 ? "farmer" : s2 < .96 ? "bearded" : "mage", load = who !== "woman" && who !== "mage" && fr(sd * 31.1) < .13; put(who, x, y, h, a, load ? 6 : 1, ph, sd, CLOTH[Math.floor(fr(sd * 23.9) * CLOTH.length)], load ? [fr(sd * 77) < .5 ? "carrysack" : "carrylog"] : null, fr(sd * 19.3) < .09 ? .66 : 1, man); } } }
    if (this.seen !== V.gathered) { this.seen = V.gathered; this.look(); }
    const quick = night > .6, rising = (V.news || []).filter((v) => V.time < v.t0 + v.len + .4); for (const [x, h, y, a, act, who, gear, sd, place] of this.spots) { if(V0 && (place==="forge"||place==="mine") && this.owner(x,y)==="joseph")continue; let man = null; const guard = who === "spear" && act === 0; if (rising.length && rising.some((v) => Math.abs(x - v.x) < v.w / 2 && Math.abs(y - v.z) < v.d / 2) || V.cuts && V.cuts.some((v) => Math.abs(x - v.x) < v.w / 2 && Math.abs(y - v.z) < v.d / 2)) continue; if (quick && !guard && who !== "man") continue; if (!dry && !guard && (act === 0 || act === 11)) continue; /* nobody stands about and talks in the rain */ if (!shown(V.project(x, h, y))) continue; if (V0 && this.owner(x, y) === "joseph") { const at = (p) => p.w && p.w !== "crew" && V0.block(p.w)?.type === place, sex = who === "woman"; man = ["spear", "sword", "bow", "knight"].includes(who) ? this.part(`s${x * 8 | 0},${y * 8 | 0}`, (p) => p.m === -1) : this.part(`s${x * 8 | 0},${y * 8 | 0}`, (p) => at(p) && !!p.s === sex, at, ...(MEET.has(place) ? [(p) => idle(p) && !!p.s === sex, grown] : [idle])); if (!man) continue; } if(act===27){
      const second=man?this.part("pull"+x+","+y,p=>p.w&&V0.block(p.w)?.type==="lumber",idle):undefined;
      if(second!==null)workBench(T,put,x-.230*Math.sin(a),h,y-.230*Math.cos(a),a,t,sd,[second,man]);
      else put(who,x,y,h,a,0,t,sd,CLOTH[0],null,1,man);
      continue;
    } let c = act, ph = t * (act === 3 ? 3.3 : act === 4 ? 6.5 : act === 5 ? 2.4 : 2.1) + sd * 40; if (act === 7) { const q = fr(t / 1.5 + sd * 3); c = q < .62 ? 7 : 0; ph = q / .62; } else if (act === 8) { const q = fr(t / 3.1 + sd * 5); c = q < .55 ? 8 : 0; ph = q / .55; } else if (act === 11) { const q = fr(t / 7 + sd); c = q < .45 ? 11 : 0; } const col = ["sword", "spear", "bow", "knight"].includes(who) ? LIVERY[this.owner(x, y)] || LIVERY.grok : CLOTH[Math.floor(fr(sd * 23.9 + x * 3.7) * CLOTH.length)]; put(who, x, y, h, a, c, ph, sd, col, gear, 1, man && man.m !== -1 ? man : null); if (man && man.m === -1) V.hits.push([man, x, h, y, 1]); }
    if (this.realm && this.realm.fields && z > 12) fieldwork(this, T, t, size, big, night, put, shown);
    bucketline(this, T, t, size, big, night, put, shown); /* first: whoever carries water does nothing else */ resting(this, T, t, size, big, night, put, shown); holding(this, T, t, size, big, night, put, shown); befriending(this, T, t, size, big, night, put, shown); wildlife(this, T, t, size, big, night, put, shown); felling(this, T, t, size, big, night, put, shown); smithing(this, T, t, size, big, night, put, shown); sawing(this, T, t, size, big, night, put, shown); quarryWork(this,T,put,shown); mineWork(this,T,put,shown,night); spinning(this, T, t, size, big, night, put, shown); brewing(this, T, t, size, big, night, put, shown); evening(this, T, t, size, big, night, put, shown); courting(this, T, t, size, big, night, put, shown); conjuring(this, T, t, size, big, night, put, shown); for (const f of [firing, burning, blowing, hewing, dyeing, healing, coopering, joining, playing, watching, bathing, mourning, hawking, hounding, churning, smoking, boiling, chasing, writing]) f(this, T, t, size, big, night, put, shown); keeping(this, T, t, size, big, night, put, shown); twisting(this, T, t, size, big, night, put, shown); if (this.peek) this.peek.draw(this, T, t, size, big, night, put);
    if (z >= 16) animals(this, T, t, size, big, night, shown);
    /* what grazes on the pastures: near by they are real animals, from far off the small ones in scene.js */
    for (const k of ["sheep", "cow"]) { const l = B[k].list, A = l.A, Q = l.B; for (const m of B[k].meshes) m.visible = z < 16 && l.n > 0; if (z >= 16) for (let i = 0; i < l.n; i++) { const q = i * 4, sd = Q[q + 1], x = (A[q] + A[q + 2]) / 2, y = (A[q + 1] + A[q + 3]) / 2; if (!shown(V.project(x, Q[q], y), 40)) continue; for (let j = 0; j < (k === "sheep" ? 2 : 1); j++) { const s1 = fr(sd + j * .381), w = strolls(x, y, 1.1, s1, t, .25 + .5 * night); beast(T, V, this.L, k === "cow" ? s1 < .7 ? "cow" : "goat" : s1 < .12 ? "ram" : s1 < .3 ? "goat" : "sheep", w.x, w.y, w.a, w.act, w.ph, s1, size * (j ? .84 : 1)); } } }
    /* his own people, carrying what they make to the stores and going about */
    if (this.realm) { const R = this.realm, T0 = R.w.town(); if (this.town0 !== T0 || this.folk0 !== (R.folk >> 2)) { this.town0 = T0; this.folk0 = R.folk >> 2; this.due = this.trips ? t + 1.2 : t; } if (this.due !== undefined && (t >= this.due || t < this.due - 2)) { this.due = undefined; this.trips = errands(T0, (x, y) => { const k = R.look(x, y); return k === 0 || k === 4; }, Math.max(3, Math.min(40, Math.round(R.folk * .6))), R.looseStone ? R.looseStone.people : 0); /* what is made is really carried now (haul.js); only the visits are still by the clock */ if (R.haul && !R.instant) this.trips = this.trips.filter((e) => !e.load || e.gather); } if (night < .85) for (const [i, e] of (this.trips || []).entries()) { if (fr(e.sd * 41.3) > awake) continue; const man = e.load ? this.part("t" + i, (p) => p.w === e.b, idle) : this.part("t" + i, (p) => p.h === e.b && !p.w, (p) => p.h === e.b, (p) => !p.w); if (man === null) continue; const w = whereabouts(e, t), h = this.L.heightAt(w.x, w.y) + .02; if (!shown(V.project(w.x, h, w.y))) continue; const s2 = fr(e.sd * 57.3), who = e.load ? s2 < .5 ? "man" : s2 < .75 ? "bearded" : "farmer" : s2 < .5 ? "woman" : s2 < .8 ? "man" : "farmer"; put(who, w.x, w.y, h, Math.atan2(w.dx, w.dy), w.going ? w.full ? 6 : 1 : 0, w.going ? w.walked * 26 : t, e.sd, CLOTH[Math.floor(fr(e.sd * 23.9) * CLOTH.length)], w.full ? [e.load] : null, !e.load && fr(e.sd * 19.3) < .18 ? .66 : 1, man || null); } }
    /* active opening refugee convoy in 3D, or founded camp at chosen clearing (exact 9 settlers, 3 wagons) */
    const drewOpening = drawOpeningConvoy(this, T, size, big, t, put, shown);
    const campAt = CAMP.campOrigin(this.realm?.opening);
    if (!drewOpening && V.camp && shown(V.project(campAt[0], this.L.heightAt(campAt[0], campAt[1]), campAt[1]), 260)) { const H = (x, y) => this.L.heightAt(x, y), [cx, cy] = campAt, k = big; for (const [x, y, a] of CAMP.WAGONS) { const X = cx + x, Y = cy + y, h = H(X, Y); T.push(T.kit("wagon"), [X, h, Y, a], [0, .5, 0, k]); T.push(T.under, [X, h, Y, .30 * k], [.42, 0, 0, 0]); }
      CAMP.HORSES.forEach(([x, y, a], i) => { const X = cx + x, Y = cy + y, h = H(X, Y); T.push(T.crew("horse"), [X, h, Y, a], [12, t * .8 + i * 9, fr(i * .37 + .1), size * .97], [[.2, .1, .05], [.11, .06, .035], [.30, .24, .17], [.16, .07, .035]][i % 4].concat(0)); T.push(T.under, [X, h, Y, .15 * k], [.4, 0, 0, 0]); });
      CAMP.FOLK.forEach(([x, y, a, act, who, gear, s = 1], i) => { const sd = fr(i * .377 + .13), X = cx + x, Y = cy + y; let c = act, ph = t * (act === 3 ? 3.3 : 2.2) + sd * 40; if (act === 11) { const q = fr(t / 6 + sd); c = q < .4 ? 11 : 0; } put(who, X, Y, H(X, Y), a, c, ph, sd, CLOTH[(i * 5 + 2) % CLOTH.length], gear, s); }); }
    /* where he has just built: dust round the foot as it goes up, and builders who finish off and leave */
    for (const v of V.news || []) { const u = V.time - v.t0, k = u / v.len; if (u < 0) continue; const m = v.big > 1 ? Math.min(26, 10 + v.w * 3) : 8; if (u < v.len + 1.1) for (let i = 0; i < m; i++) { const q = fr(i * .618), a = (i + .5) / m * 4, e = Math.floor(a), f = (a - e - .5), X = (e === 0 ? f : e === 1 ? .5 : e === 2 ? -f : -.5) * v.w, Y = (e === 0 ? -.5 : e === 1 ? f : e === 2 ? .5 : -f) * v.d, c = fr(u * .7 + q), out = 1 + c * .22 + .04; T.push(T.under, [v.x + X * out, v.y + .04 + c * .26, v.z + Y * out, (.24 + .42 * c) * (v.big > 1 ? 1.2 : .8)], [0, -.95 * (1 - c) * Math.min(1, c * 6) * Math.min(1, (v.len + 1.1 - u) / 1.1), 0, 0]); }
      const crew = v.big > 1 ? Math.min(5, 2 + (v.w >> 1)) : 1; if (z > 15) for (let i = 0; i < crew; i++) { const sd = fr(v.x * .37 + i * .271), a = -.45 + (i + .5) / crew * 2.5, sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), X = v.x + Math.sin(a) * sq * (v.w / 2 + .17), Y = v.z + Math.cos(a) * sq * (v.d / 2 + .17), off = clamp(u - v.len - 3 - i * .5, 0, 9), go = off > 0; put(i % 2 ? "bearded" : "man", X + Math.sin(a) * off * .5, Y + Math.cos(a) * off * .5, v.y, go ? a : a + PI, go ? 1 : 4, go ? off * 13 : t * 6.4 + sd * 40, sd, CLOTH[(i * 3 + 1) % CLOTH.length], go ? null : ["hammer"]); } void k; }
    this.n = n;
  }
}

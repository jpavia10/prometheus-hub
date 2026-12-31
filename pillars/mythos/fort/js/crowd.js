import { mineWork } from "./minework.js";
import { quarryWork } from "./quarrykit.js";
import { BENCH,workBench } from "./bench.js";
/* The people of every town, seen close: they walk the streets, stand guard on the walls and work where the work is. Joseph's soldiers are in
   army.js; these are only for the eye. Nobody is simulated: where each one should be comes from the clock and from what the town is doing (realm.js), worked out afresh in every picture.
   How he gets there from where he was a moment ago is gait.js: put() keeps everybody on his feet, whichever workshop asks for him. */
import { passer } from "./neighbors.js"; import { bather } from "./bathers.js"; import { fieldwork, beast, strolls } from "./farmhands.js"; import { animals } from "./pets.js"; import { wildlife } from "./wild.js"; import { felling } from "./fellers.js"; import { sawing } from "./trades.js"; import { spinning } from "./cloth.js"; import { brewing, evening } from "./cellar.js"; import { smithing } from "./smith.js"; import { firing } from "./kiln.js"; import { bucketline } from "./fires.js"; import { coopering } from "./cooper.js"; import { joining } from "./joiner.js"; import { playing } from "./gaming.js"; import { watching } from "./firehouse.js"; import { bathing } from "./bathhouse.js"; import { mourning } from "./graveyard.js"; import { hawking } from "./falconry.js"; import { hounding } from "./kennels.js"; import { churning } from "./dairy.js"; import { smoking } from "./smokehouse.js"; import { boiling } from "./saltworks.js"; import { chasing } from "./goldsmith.js"; import { writing } from "./scriptorium.js"; import { burning } from "./limekiln.js"; import { blowing } from "./glassworks.js"; import { hewing } from "./masonry.js"; import { dyeing } from "./dyehouse.js"; import { healing } from "./apothecary.js"; import { conjuring } from "./magery.js"; import { twisting } from "./ropery.js"; import { courting } from "./vices.js"; import { holding } from "./court.js"; import { befriending } from "./peace.js"; import { resting } from "./graves.js"; import { keeping } from "./husbandry.js"; import { LIVERY } from "./journeys.js"; import * as CAMP from "./camp.js"; import { errands, whereabouts, setOut, doorOf } from "./errands.js"; import { plotOf } from "./pieces.js"; import { NAMES, PLOT, hash2 } from "./land.js"; import { person, follow, fade, grown, told, phase, stroll } from "./gait.js"; import { TYPES, isBuilding } from "./pieces.js";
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
/* how a load is carried: along the shoulder, on the back, or in both arms (army-gl.js: 41, 42, 6) */
const HOLD = new Map(), hold = (g) => { let a = HOLD.get(g); if (a === undefined) HOLD.set(g, a = /^carry(log|beam|plank|hemp|ladder)/.test(g) ? 41 : /^carry(sack|coal|keg|sand|barrels)/.test(g) ? 42 : 6); return a; };
/* The small figures that are drawn from far off stand aside while people are seen close. They are put on another layer as well as hidden: whenever the scene is gathered afresh it shows them again (scene.js, commit), and then for one
   picture there was a cone without a head in every street */
const aloof = (b, far) => { for (const m of b.meshes) { m.visible = far && b.list.n > 0; if (m.layers) m.layers.set(far ? 0 : 1); } };
/* who wears a gown or a robe down to the feet: it has cloth that hangs from the hips (bone 13, army-gl.js) */
const GOWN = new Map(), gowned = (T, who) => { let g = GOWN.get(who); if (g !== undefined) return g; const b = T.crew(who), m = b && b.src && b.src.m; if (!m) return false; g = false; for (let i = 0; i < m.length; i += 4) if (m[i] === 13) { g = true; break; } GOWN.set(who, g); return g; };
const NAMED = /^(court|peace|rest)/, ANY = () => true, IDLE = 5, LOOK = .4;
export class Crowd {
  constructor(S, L) {
    this.S = S; this.L = L; this.spots = []; this.seen = null; this.walks = []; /* everybody who is on the picture, as he was last drawn (gait.js): a person by himself, somebody without a name by the place he has */ this.who = new Map(); this.frame = 0; this.put = this.put.bind(this);
    this.o = { n: 0, dt: 0, calm: false, tall: .24, load: 0, old: 0, open: (x0, y0, x1, y1) => this.clear(x0, y0, x1, y1), high: (x, y) => this.L.heightAt(x, y) + .02 }; this.A = [0, 0, 0, 0]; this.B = [0, 0, 0, 0]; this.C = [0, 0, 0, 0]; this.D = [0, 0, 0, 0]; this.E = [.3, 0, 0, 0]; this.P = {}; /* who is still at a building that has just gone up */ this.teams = new WeakMap();
  }
  /* Nobody in Joseph's town is an extra: every figure is one of his people (villagers.js). A part to play goes to the one it suits best, and he keeps it for as long as it is
     played. likes: who it suits, best first. Nobody left for it, and it isn't played: null. Not his town: undefined */
  part(role, ...likes) {
    const V=this.realm && this.realm.people;
    if(!V)return undefined;
    const now=this.S?.time ?? 0;
    if(this.cast===undefined || this.castOf!==V.stamp){
      const old=this.cast, jobs=this.castJobs, asked=this.asked;
      this.castOf=V.stamp;
      this.cast=new Map();
      this.asked=new Map();
      this.none=new Map();
      this.free=new Set(V.L.filter(p=>p.m<=0 && V.age(p)>=4));
      // A villager is the same object after a job change. An old part must
      // not keep the woodcutter from appearing at the mill after a transfer.
      this.castJobs=new Map();
      for(const p of this.free)this.castJobs.set(p,p.w);
      if(old)for(const [r,p] of old){
        if(!this.free.has(p) || jobs?.get(p)!==p.w)continue;
        this.cast.set(r,p);
        this.asked.set(r,asked?.get(r) ?? now);
        this.free.delete(p);
        this.kept=true;
      }
    }
    // A part nobody has asked for in a while is not on the picture. Whoever
    // had it is free for one that is. Looked through once a second.
    if(!(Math.abs(now-this.swept)<1))this.release(now,IDLE);
    const had=this.cast.get(role);
    if(had){this.asked.set(role,now);return had;}
    // Nobody suited a moment ago. Asking all of them again in every picture costs more than drawing them.
    const no=this.none.get(role);
    if(no!==undefined && now>0 && now>=no && now-no<LOOK)return null;
    for(let again=0;again<2;again++){
      for(const f of likes){
        // Whoever is still seen on his way off is not taken for something else:
        // he would be gone here in the middle of the street and turn up there.
        // He is free when he is through the door. Those who are called for by
        // name (the court, the peace, a grave) come all the same.
        for(const p of this.free)if(f(p)){
          if(this.who.has(p) && !NAMED.test(role))continue;
          this.free.delete(p);
          this.cast.set(role,p);
          this.asked.set(role,now);
          return p;
        }
      }
      // Nobody left. When the view has gone elsewhere most of them still have a
      // part at the place he has just turned away from.
      if(again || Math.abs(now-this.looked)<LOOK)break;
      this.looked=now;
      this.release(now,this.leapt ? 0 : LOOK);
      this.leapt=false;
    }
    this.none.set(role,now);
    return null;
  }
  release(now,idle){
    const back=now<this.swept;
    this.swept=now;
    for(const [r,p] of this.cast){
      const at=this.asked.get(r);
      if(back || at===undefined || at>now){this.asked.set(r,now);continue;}
      if(now-at>idle){this.cast.delete(r);this.asked.delete(r);if(this.castJobs.has(p))this.free.add(p);}
    }
    this.none.clear();
  }
  owner(x, y) { const p = plotOf(this.L.plots, x, y); return p ? p.owner : "joseph"; }
  /* what colour somebody wears: rare cloth, dyed cloth or homespun */
  clothOf(p, o = this.realm.people.look(p)) { return rare(this.realm.traders, p) || (this.realm.comforts && this.realm.comforts.wears(p)) ? rare(this.realm.traders, p) || (this.realm.comforts.bright(p) ? VIVID : DYED)[o.coat % DYED.length] : CLOTH[o.coat % CLOTH.length]; }
  /* nothing in the way between two places that are near each other */
  /* out: he may be at work inside, under a roof that is open to the yard, and gets out of there first */
  clear(x0, y0, x1, y1, out = false) { const R = this.realm; if (!R || !R.look) return false; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .2) || 1; for (let i = 0; i <= n; i++) { const k = R.look(Math.floor(x0 + (x1 - x0) * i / n), Math.floor(y0 + (y1 - y0) * i / n)); if (k !== 0 && k !== 4) { if (!out || i * .2 > 1.3) return false; } else out = false; } return true; }

  /* The doors of his town, by the tile they open onto: worked out when it changes. Whoever has nothing more to do goes in at one that is near, and whoever is wanted comes out of one, so nobody is suddenly there or suddenly gone */
  doorways(town) { const R = this.realm, open = (x, y) => { const k = R.look(x, y); return k === 0 || k === 4; }, D = this.doors = new Map(); for (const b of town) { const T = TYPES[b.type]; if (!T || T.link || !isBuilding(b.type)) continue; const p = doorOf(b, open); if (p) D.set(Math.floor(p[0]) * 8192 + Math.floor(p[1]), p); } }
  doorBy(x, y, far) { const D = this.doors; if (!D) return null; let b = null, d = far; const X = Math.floor(x), Y = Math.floor(y), n = Math.ceil(far); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const p = D.get((X + i) * 8192 + Y + j); if (!p) continue; const e = Math.hypot(p[0] - x, p[1] - y); if (e < d && this.clear(x, y, p[0], p[1], true)) { d = e; b = p; } } return b; }

  /* ---------- one person ---------- */
  /* before anybody is drawn in a picture. sites.js draws his carriers before the town draws the rest, so whoever comes first says it; the second time in one picture it does nothing */
  begin(T, K, big) {
    if (this.open === this.frame) return; this.open = this.frame; const V = this.S, c = V.cam, w = this.was, o = this.o, dt = w ? V.time - w.t : -1; this.T = T; this.K = K; this.big = big; this.size = K * big; this.t = V.U.uTime.value;
    /* when the view itself has leapt, or time has, nobody is on his way from anywhere: they are where they are */ o.calm = dt >= 0 && dt < .4 && Math.abs(c.x - w.x) + Math.abs(c.y - w.y) < 4 && c.z < w.z * 1.35 && w.z < c.z * 1.35;
    /* he is moving the picture: whoever comes into it was there before */ this.moving = !w || c.x !== w.x || c.y !== w.y || c.z !== w.z; o.dt = o.calm ? dt : 0; o.n = this.frame; if (!o.calm) { this.who.clear(); this.leapt = true; this.looked = -9; } if (w) { w.t = V.time; w.x = c.x; w.y = c.y; w.z = c.z; } else this.was = { t: V.time, x: c.x, y: c.y, z: c.z };
  }
  /* who: which figure; x, y, h, a: where, how high, which way; act, ph: what he does and how far through it (army-gl.js); sd: his own number; k: his size; p: which of his people it is; key: whoever has no name is known by this from one
     picture to the next. Without either he is drawn as he is told */
  put(who, x, y, h, a, act, ph, sd, col, gear, k = 1, p = null, key = p) {
    const V = this.S, R = this.realm, t = this.t, f = this.o; let q = null, C = col;
    if (key) { q = this.who.get(key); if (!q) this.who.set(key, q = person(p ? fr(p.id * .6180339887 + .137) : fr(sd * 7.13 + .37))); else if (q.seen === this.frame) return; /* nobody is in two places */ }
    if (p) { /* one too many: he weaves on his way home */ if (act === 1 && R.comforts && R.comforts.tipsy(p)) { const w = Math.sin(t * 1.3 + p.id), e = .09 * w; x += Math.cos(a) * e; y -= Math.sin(a) * e; a += .42 * Math.cos(t * 1.3 + p.id); }
      /* whoever stands about when Lord Joseph comes by turns to him and waves */ const J = R.hero; if (J && act === 0 && Math.hypot(J.x - x, J.y - y) < .95) { a = Math.atan2(J.x - x, J.y - y); act = 11; ph = t * 1.6 + p.id; }
      /* how he looks does not change from one picture to the next */ const V0 = R.people; if (!q.look || q.stamp !== V0.stamp || !(Math.abs(t - q.at) < 3)) { q.look = V0.look(p); q.col = this.clothOf(p, q.look); q.old = V0.age(p) > 60 ? 1 : 0; q.stamp = V0.stamp; q.at = t; }
      const o = q.look; who = who === "bather" ? bather(o.who) : o.who; k = o.k; C = q.col; sd = q.seed; }
    else who = who === "bather" ? bather(passer(sd < .4 ? "woman" : "man", sd)) : passer(who, sd);
    const s = act === 33 ? this.K : this.size * k * (.94 + .1 * sd); let e = 1;
    if (q) { if (!gear) { if (act === 0) act = 40; } else if (act === 6) act = hold(gear[0]); else if (act === 5 && gear[0] === "hoe") act = 43;
      f.tall = .92 * s; f.gown = gowned(this.T, who); f.load = act === 6 || act > 40 && act < 43 ? 1 : 0; f.old = q.old || 0; if (q.seen < 0) this.enter(x, y, h); else if (q.bye !== undefined) { q.bye = undefined; q.way = 0; q.tx = q.x; q.ty = q.y; } follow(q, x, y, h, a, act, ph, gear, f); f.from = null; f.there = false; q.who = who; q.col = C; q.k = k; q.s = s; q.sd = sd; q.mark = p; e = grown(q); if (e < .02) return; }
    this.figure(q, who, x, y, h, a, act, ph, sd, s * e, C, gear, k * e); if (p) V.hits.push([p, q.x, q.h, q.y, k]); this.n++;
  }
  figure(q, who, x, y, h, a, act, ph, sd, s, col, gear, k) {
    const T = this.T, A = this.A, B = this.B, C = this.C, D = this.D; if (q) { x = q.x; y = q.y; h = q.h; a = q.a; act = told(q); ph = phase(q); gear = q.gear; } A[0] = x; A[1] = h; A[2] = y; A[3] = a; B[0] = act; B[1] = ph; B[2] = sd; B[3] = s; C[0] = col[0]; C[1] = col[1]; C[2] = col[2]; D[0] = x; D[1] = h; D[2] = y; D[3] = .095 * this.big * k;
    T.push(T.crew(who), A, B, C); if (gear) for (const g of gear) T.push(T.crew(g), A, B, C); T.push(T.under, D, this.E);
  }
  /* somebody who was not on the picture until now: at its edge, or while it is moved, he is simply there; in the middle of it he comes out of a door near by if there is one */
  enter(x, y, h) { const o = this.o, V = this.S; o.from = null; o.there = false; if (!o.calm || !(o.dt > 0)) return; const p = V.project(x, h, y), m = 8; if (p[0] < m || p[1] < m || p[0] > V.w - m || p[1] > V.h - m) { o.there = true; return; } if (!this.moving) o.from = this.doorBy(x, y, 3); }
  /* After everybody: whoever was on the picture a moment ago and has nothing to do on it now. He finishes, stands a breath, and goes in at the nearest door; where there is none he steps aside, waits a while to be wanted again, and is gone. Nobody is cut off in the
     middle of it */
  leave(shown) {
    const o = this.o, V = this.S; for (const [key, q] of this.who) { if (q.seen === this.frame) continue; if (!(o.dt > 0) || !shown(V.project(q.x, q.h, q.y))) { this.who.delete(key); continue; }
      if (q.bye === undefined) { q.stay = .25 + .5 * q.seed; q.linger = 0; q.bye = q.vis < .5 || q.way === 2 ? null : this.doorBy(q.x, q.y, 7) || this.aside(q); if (!q.bye) q.stay = 0; if (q.way !== 2) q.way = 0; }
      const to = q.bye, wait = (q.stay -= o.dt) > 0; let on = true; o.tall = .92 * q.s; o.gown = gowned(this.T, q.who); o.load = 0; o.old = q.old || 0; o.pace = .5; o.amble = true;
      if (wait) follow(q, q.x, q.y, q.h, q.a, 40, q.last, null, o); else if (to && (q.way === 1 || q.tx !== to[0] || q.ty !== to[1])) { if (q.way !== 1) { q.tx = to[0]; q.ty = to[1]; q.way = 1; } follow(q, to[0], to[1], this.L.heightAt(to[0], to[1]) + .02, q.a, 1, q.ph, null, o); } else if ((q.linger -= o.dt) > 0) follow(q, q.x, q.y, q.h, q.a, 40, q.last, null, o); else on = fade(q, o.dt);
      o.pace = 0; o.amble = false; if (!on) { this.who.delete(key); continue; } q.seen = this.frame; const e = grown(q); if (e < .02) continue; this.figure(q, q.who, 0, 0, 0, 0, 0, 0, q.sd, q.s * e, q.col, null, q.k * e); /* and he can still be tapped */ if (q.mark && this.castJobs && this.castJobs.has(q.mark)) V.hits.push([q.mark, q.x, q.h, q.y, q.k]); }
    this.frame++;
  }

  /* no door near by: a few steps out of the way, wherever there is room */
  aside(q) { q.linger = 4 + 4 * q.seed; for (let i = 0; i < 5; i++) { const a = (q.seed + i * .2) * 2 * PI, d = 1.1 - .12 * i, x = q.x + Math.sin(a) * d, y = q.y + Math.cos(a) * d; if (this.clear(q.x, q.y, x, y, true)) return [x, y]; } return null; }

  /* ---------- where everybody is ---------- */
  /* who works where, over what is on the screen: only when the view has moved. A place that was there before stays the same one, and so does whoever has it */
  look() {
    const V = this.S, L = this.L, c = V.cam, was = this.spotAt || new Map(), at = this.spotAt = new Map(), all = this.spots = [], o = { push: (s) => { let k = "s" + (s[0] * 8 | 0) + "," + (s[2] * 8 | 0); while (at.has(k)) k += "'"; const old = was.get(k); if (old && old[8] === s[8]) { for (let i = 0; i < s.length; i++) old[i] = s[i]; s = old; } s[9] = k; at.set(k, s); all.push(s); } }; if (c.z < 19) return;
    for (const [k, b] of V.batches) { if (!k.startsWith("big_") || !b.list.n) continue; const crew = WORK[k.slice(4, k.indexOf(":"))]; if (!crew) continue; const A = b.list.A; for (let i = 0; i < b.list.n; i++) { const q = i * 4, x = A[q], y = A[q + 1], z = A[q + 2], a = A[q + 3], C = Math.cos(a), D = Math.sin(a); crew.forEach((w, j) => { const sd = hash2(x * 2 | 0, z * 2 | 0, 90 + j); o.push([x + C * w[0] + D * w[1], y + .027, z - D * w[0] + C * w[1], a + w[2], w[3], w[4], w.slice(5), sd, k.slice(4, k.indexOf(":"))]); }); } }
    const hw = V.hw * 1.05, hd = V.hd * 1.1, R = V.right, F = V.fwd, r = hw + hd; for (const p of L.plots) { const x0 = Math.max(p.x0, Math.floor(c.x - r)), x1 = Math.min(p.x0 + PLOT - 1, Math.ceil(c.x + r)), y0 = Math.max(p.y0, Math.floor(c.y - r)), y1 = Math.min(p.y0 + PLOT - 1, Math.ceil(c.y + r)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = p.type[(y - p.y0) * PLOT + x - p.x0]; if (!t) continue; const f = FIELD[NAMES[t - 1]]; if (!f) continue; if (NAMES[t - 1] === "farm" && p.owner === "joseph" && this.realm && this.realm.fields) continue; /* fieldwork, farmhands.js */ const s = hash2(x, y, 88); if (s > f[0]) continue; const a = (x - c.x) * R[0] + (y - c.y) * R[2], b = (x - c.x) * F[0] + (y - c.y) * F[2]; if (Math.abs(a) > hw || Math.abs(b) > hd + 2) continue; if (p.part && p.part[(y - p.y0) * PLOT + x - p.x0]) continue; if(t===QUARRY && p.owner==="joseph" && this.realm?.quarries)continue; const tight = t === QUARRY, X = x + (tight ? .06 : .25 + .5 * hash2(x, y, 86)), Y = y + (tight ? .94 : .25 + .5 * hash2(x, y, 87)); const a0 = hash2(x, y, 85) * 2 * PI, h = L.heightAt(X, Y); o.push([X, h, Y, a0, f[1], f[2], f.slice(3), s / f[0], NAMES[t - 1]]); if (t === PLAZA) { const n = s / f[0] < .35 ? 2 : 1; for (let k = 0; k < n; k++) { const b = a0 + (n > 1 ? (k ? .75 : -.75) : 0), r = .2; /* someone to talk to, face to face */ o.push([X + Math.sin(b) * r, h, Y + Math.cos(b) * r, b + PI, k || s / f[0] > .7 ? 11 : 0, k ? "farmer" : "man", [], fr(s / f[0] + .31 + k * .27), "plaza"]); } } } }
  }
  /* who goes up and down the streets, three for each one seen from afar, and who goes round on the walls */
  streets() {
    const V = this.S, was = this.walkAt || new Map(), at = this.walkAt = new Map(), all = this.walks = [], mine = !!(this.realm && this.realm.people);
    for (const kind of ["folk", "guard"]) { const folk = kind === "folk", l = V.B[kind].list, A = l.A, Q = l.B; for (let e = 0; e < l.n * (folk ? 3 : 1); e++) {
      const i = folk ? Math.floor(e / 3) : e, q = i * 4, more = folk ? e - i * 3 : 0, x0 = A[q], y0 = A[q + 1]; let key = `${folk ? "f" : "g"}${x0.toFixed(2)},${y0.toFixed(2)},${A[q + 2].toFixed(2)},${A[q + 3].toFixed(2)},${more}`; while (at.has(key)) key += "'"; const old = was.get(key); if (old) { at.set(key, old); all.push(old); continue; }
      const owner = this.owner(x0, y0), own = mine && owner === "joseph"; if (own && !folk) continue; /* his own guards are soldiers (army.js) */
      const sd = more ? fr(Q[q + 1] + more * .3719) : Q[q + 1], dx = A[q + 2] - x0, dy = A[q + 3] - y0, len = Math.hypot(dx, dy) || .1, s2 = fr(sd * 57.3), fig = !folk ? "spear" : s2 < .40 ? "man" : s2 < .72 ? "woman" : s2 < .84 ? "farmer" : s2 < .96 ? "bearded" : "mage", load = folk && fig !== "woman" && fig !== "mage" && fr(sd * 31.1) < .13;
      const w = { key, x0, y0, ux: dx / len, uy: dy / len, len, h: Q[q], sd, own, fig, load, side: (fr(sd * 13) - .5) * .5 * (folk ? 1 : .5), /* at a stroll, and everybody at his own */ pace: Q[q + 3] * (folk ? .74 : .8) * (.88 + .24 * fr(sd * 41.3)), rest: folk ? .5 + 4.5 * fr(sd * 67.1) ** 2 : 1.5, off: fr(sd * 3.7), wake: folk ? fr(sd * 91.7) : 0, out: undefined, far: 0,
        gear: folk ? load ? [fr(sd * 77) < .5 ? "carrysack" : "carrylog"] : null : ["spearg", "shield"], col: folk ? CLOTH[Math.floor(fr(sd * 23.9) * CLOTH.length)] : LIVERY[owner] || LIVERY.grok, k: folk && fr(sd * 19.3) < .09 ? .66 : 1 };
      /* the slow ones are the old ones */ if (own) { const V0 = this.realm.people; w.likes = w.pace < .29 && !load ? (p) => V0.age(p) > 58 : (p) => { const a = V0.age(p); return a <= 58 && (!load || a >= 14); }; }
      at.set(key, w); all.push(w);
    } }
  }
  /* the town has changed: whoever still has the same way to go stays on it, whoever is new to it sets out from his own door, and whoever has no reason to go any more walks home before he stops */
  going(fresh, now) {
    const had = new Map((this.trips || []).map((e) => [e.key, e])), first = !this.trips, seen = new Set(), out = []; for (const e of fresh) { let k = `t${e.b}|${e.load || ""}|${e.sd.toFixed(4)}|${e.len.toFixed(2)}`; while (seen.has(k)) k += "'"; seen.add(k); const old = had.get(k); if (old) { had.delete(k); old.last = false; out.push(old); } else { e.key = k; out.push(first ? e : setOut(e, now)); } }
    for (const e of had.values()) if (e.pts.every((p, i) => !i || this.clear(e.pts[i - 1][0], e.pts[i - 1][1], p[0], p[1]))) { e.last = true; out.push(e); } return out;
  }
  draw(T, K, big) {
    const V = this.S, z = V.cam.z, on = z > NEAR, B = V.B; for (const k of ["folk", "guard"]) aloof(B[k], !on); if (!on) { this.n = 0; this.who.clear(); this.was = null; this.frame++; return; }
    this.begin(T, K, big); this.n = 0; const t = this.t, put = this.put, o = this.o, night = clamp(V.sky?.glow ?? 0, 0, 1), rain = V.storm ? V.storm.rain : 0, dry = rain < .35, awake = (1 - .72 * night) * (1 - .66 * rain), /* most of them stay in when it pours */ shown = (p, r = 0) => p[0] > -14 - r && p[1] > -14 - r && p[0] < V.w + 14 + r && p[1] < V.h + 26 + r, size = K * big, V0 = this.realm && this.realm.people, grown = (p) => V0.age(p) >= 14, idle = (p) => !p.w && grown(p);
    if (this.seen !== V.gathered) { this.seen = V.gathered; this.look(); this.streets(); }
    /* evening comes slowly, and then whoever is out goes to the end of his street first; when it is suddenly another hour they are where they would be */ const swift = !o.calm || Math.abs(awake - (this.awake ?? awake)) > .1; this.awake = awake;
    for (const w of this.walks) { const up = w.wake <= awake; if (!up && w.out === false) continue; /* nowhere near the picture a moment ago, and the picture has not moved: not looked at again for a sixth of a second */ if (w.far > this.frame && !this.moving && !swift) continue; const P = stroll(w, V.time, this.P); if (w.out === undefined || swift || w.out !== up && (P.rest || !up && !dry)) w.out = up; if (!w.out) continue; const p = V.project(P.x, w.h, P.y); if (!shown(p)) { w.far = shown(p, 40) ? 0 : this.frame + 10; continue; } let man = null; if (w.own) { man = this.part(w.key, w.likes, ANY); if (!man) continue; }
      put(w.fig, P.x, P.y, w.h, P.a, w.load ? 6 : P.going ? 1 : 0, P.walked * 26, w.sd, w.col, w.gear, w.k, man, man || w); }
    const quick = night > .6, rising = (V.news || []).filter((v) => V.time < v.t0 + v.len + .4); for (const s of this.spots) { const [x, h, y, a, act, who, gear, sd, place, role] = s; if(V0 && (place==="forge"||place==="mine") && this.owner(x,y)==="joseph")continue; let man = null; const guard = who === "spear" && act === 0; if (rising.length && rising.some((v) => Math.abs(x - v.x) < v.w / 2 && Math.abs(y - v.z) < v.d / 2) || V.cuts && V.cuts.some((v) => Math.abs(x - v.x) < v.w / 2 && Math.abs(y - v.z) < v.d / 2)) continue; if (quick && !guard && who !== "man") continue; if (!dry && !guard && (act === 0 || act === 11)) continue; /* nobody stands about and talks in the rain */ if (!shown(V.project(x, h, y))) continue; if (V0 && this.owner(x, y) === "joseph") { const at = (p) => p.w && p.w !== "crew" && V0.block(p.w)?.type === place, sex = who === "woman"; man = ["spear", "sword", "bow", "knight"].includes(who) ? this.part(role, (p) => p.m === -1) : this.part(role, (p) => at(p) && !!p.s === sex, at, ...(MEET.has(place) ? [(p) => idle(p) && !!p.s === sex, grown] : [idle])); if (!man) continue; } if(act===27){
      const second=man?this.part("pull"+x+","+y,p=>p.w&&V0.block(p.w)?.type==="lumber",idle):undefined;
      if(second!==null)workBench(T,put,x-.230*Math.sin(a),h,y-.230*Math.cos(a),a,t,sd,[second,man]);
      else put(who,x,y,h,a,0,t,sd,CLOTH[0],null,1,man);
      continue;
    } let c = act, ph = t * (act === 3 ? 3.3 : act === 4 ? 6.5 : act === 5 ? 2.4 : 2.1) + sd * 40; if (act === 7) { const q = fr(t / 1.5 + sd * 3); c = q < .62 ? 7 : 0; ph = q / .62; } else if (act === 8) { const q = fr(t / 3.1 + sd * 5); c = q < .55 ? 8 : 0; ph = q / .55; } else if (act === 11) { const q = fr(t / 7 + sd); c = q < .45 ? 11 : 0; } const col = ["sword", "spear", "bow", "knight"].includes(who) ? LIVERY[this.owner(x, y)] || LIVERY.grok : CLOTH[Math.floor(fr(sd * 23.9 + x * 3.7) * CLOTH.length)]; put(who, x, y, h, a, c, ph, sd, col, gear.length ? gear : null, 1, man && man.m !== -1 ? man : null, man && man.m !== -1 ? man : s); if (man && man.m === -1) V.hits.push([man, x, h, y, 1]); }
    if (this.realm && this.realm.fields && z > 12) fieldwork(this, T, t, size, big, night, put, shown);
    bucketline(this, T, t, size, big, night, put, shown); /* first: whoever carries water does nothing else */ resting(this, T, t, size, big, night, put, shown); holding(this, T, t, size, big, night, put, shown); befriending(this, T, t, size, big, night, put, shown); wildlife(this, T, t, size, big, night, put, shown); felling(this, T, t, size, big, night, put, shown); smithing(this, T, t, size, big, night, put, shown); sawing(this, T, t, size, big, night, put, shown); quarryWork(this,T,put,shown); mineWork(this,T,put,shown,night); spinning(this, T, t, size, big, night, put, shown); brewing(this, T, t, size, big, night, put, shown); evening(this, T, t, size, big, night, put, shown); courting(this, T, t, size, big, night, put, shown); conjuring(this, T, t, size, big, night, put, shown); for (const f of [firing, burning, blowing, hewing, dyeing, healing, coopering, joining, playing, watching, bathing, mourning, hawking, hounding, churning, smoking, boiling, chasing, writing]) f(this, T, t, size, big, night, put, shown); keeping(this, T, t, size, big, night, put, shown); twisting(this, T, t, size, big, night, put, shown); if (this.peek) this.peek.draw(this, T, t, size, big, night, put);
    if (z >= 16) animals(this, T, t, size, big, night, shown);
    /* what grazes on the pastures: near by they are real animals, from far off the small ones in scene.js */
    for (const k of ["sheep", "cow"]) { const l = B[k].list, A = l.A, Q = l.B; aloof(B[k], z < 16); if (z >= 16) for (let i = 0; i < l.n; i++) { const q = i * 4, sd = Q[q + 1], x = (A[q] + A[q + 2]) / 2, y = (A[q + 1] + A[q + 3]) / 2; if (!shown(V.project(x, Q[q], y), 40)) continue; for (let j = 0; j < (k === "sheep" ? 2 : 1); j++) { const s1 = fr(sd + j * .381), w = strolls(x, y, 1.1, s1, t, .25 + .5 * night); beast(T, V, this.L, k === "cow" ? s1 < .7 ? "cow" : "goat" : s1 < .12 ? "ram" : s1 < .3 ? "goat" : "sheep", w.x, w.y, w.a, w.act, w.ph, s1, size * (j ? .84 : 1)); } } }
    /* his own people, carrying what they make to the stores and going about */
    if (this.realm) { const R = this.realm, T0 = R.w.town(), now = V.time; if (this.town0 !== T0 || this.folk0 !== (R.folk >> 2)) { this.town0 = T0; this.folk0 = R.folk >> 2; this.stale = true; this.due = this.trips ? t + 1.2 : t; } if (this.due !== undefined && (t >= this.due || t < this.due - 2)) { this.due = undefined; if (this.stale) { this.stale = false; this.doorways(T0); } const fresh = errands(T0, (x, y) => { const k = R.look(x, y); return k === 0 || k === 4; }, Math.max(3, Math.min(40, Math.round(R.folk * .6)))); /* what is made is really carried now (haul.js); only the visits are still by the clock */ this.trips = this.going(R.haul && !R.instant ? fresh.filter((e) => !e.load) : fresh, now); }
      let gone = false; for (const e of this.trips || []) { const w = whereabouts(e, now), up = night < .85 && fr(e.sd * 41.3) <= awake, inside = w.home && (w.seen < .5 || !e.door); /* whoever is out goes home first, and only at home does he stay in, or stop going at all */ if (inside && e.last) { e.gone = gone = true; continue; } if (e.out === undefined || swift || inside) e.out = up; if (!e.out || w.seen < .5) continue;
        const h = this.L.heightAt(w.x, w.y) + .02; if (!shown(V.project(w.x, h, w.y))) continue; const man = e.load ? this.part(e.key, (p) => p.w === e.b, idle) : this.part(e.key, (p) => p.h === e.b && !p.w, (p) => p.h === e.b, (p) => !p.w); if (man === null) continue; const s2 = fr(e.sd * 57.3), who = e.load ? s2 < .5 ? "man" : s2 < .75 ? "bearded" : "farmer" : s2 < .5 ? "woman" : s2 < .8 ? "man" : "farmer";
        put(who, w.x, w.y, h, Math.atan2(w.dx, w.dy), w.full ? 6 : w.going ? 1 : 0, w.going ? w.walked * 26 : t, e.sd, CLOTH[Math.floor(fr(e.sd * 23.9) * CLOTH.length)], w.full ? [e.load] : null, !e.load && fr(e.sd * 19.3) < .18 ? .66 : 1, man || null, man || e); }
      if (gone) this.trips = this.trips.filter((e) => !e.gone); }
    /* the settlers by the crossroads (camp.js), until they have a home */
    if (V.camp && shown(V.project(CAMP.AT[0], this.L.heightAt(...CAMP.AT), CAMP.AT[1]), 260)) { const H = (x, y) => this.L.heightAt(x, y), [cx, cy] = CAMP.AT, k = big; for (const [x, y, a] of CAMP.WAGONS) { const X = cx + x, Y = cy + y, h = H(X, Y); T.push(T.kit("wagon"), [X, h, Y, a], [0, .5, 0, k]); T.push(T.under, [X, h, Y, .30 * k], [.42, 0, 0, 0]); }
      CAMP.HORSES.forEach(([x, y, a], i) => { const X = cx + x, Y = cy + y, h = H(X, Y); T.push(T.crew("horse"), [X, h, Y, a], [12, t * .8 + i * 9, fr(i * .37 + .1), size * .97], [[.2, .1, .05], [.11, .06, .035], [.30, .24, .17], [.16, .07, .035]][i % 4].concat(0)); T.push(T.under, [X, h, Y, .15 * k], [.4, 0, 0, 0]); });
      CAMP.FOLK.forEach(([x, y, a, act, who, gear, s = 1], i) => { if (night > .6 && i > 9) return; const sd = fr(i * .377 + .13), X = cx + x, Y = cy + y; let c = act, ph = t * (act === 3 ? 3.3 : 2.2) + sd * 40; if (act === 11) { const q = fr(t / 6 + sd); c = q < .4 ? 11 : 0; } put(who, X, Y, H(X, Y), a, c, ph, sd, who === "spear" ? LIVERY.joseph : CLOTH[(i * 5 + 2) % CLOTH.length], gear, s, null, 1000 + i); });
      if (night < .7) for (const [n, [x0, y0, x1, y1, sd]] of CAMP.WALKS.entries()) { const L = Math.hypot(x1 - x0, y1 - y0), p = fr(t * .055 / L * 2 + sd) * 2, home = p > 1, q = clamp((home ? 2 - p : p) * 1.16, 0, 1), rest = q >= 1, dx = (x1 - x0) / L * (home ? -1 : 1), dy = (y1 - y0) / L * (home ? -1 : 1), X = cx + x0 + (x1 - x0) * q, Y = cy + y0 + (y1 - y0) * q; put(sd < .5 ? "man" : "farmer", X, Y, H(X, Y), Math.atan2(dx, dy), rest ? 3 : home ? 6 : 1, rest ? t * 3.3 : q * L * 26, sd, CLOTH[Math.floor(sd * 7)], rest ? ["axe"] : home ? ["carrylog"] : null, 1, null, 2000 + n); } }
    /* where he has just built: dust round the foot as it goes up, and builders who finish off and leave */
    for (const v of V.news || []) { const u = V.time - v.t0, k = u / v.len; if (u < 0) continue; const m = v.big > 1 ? Math.min(26, 10 + v.w * 3) : 8; if (u < v.len + 1.1) for (let i = 0; i < m; i++) { const q = fr(i * .618), a = (i + .5) / m * 4, e = Math.floor(a), f = (a - e - .5), X = (e === 0 ? f : e === 1 ? .5 : e === 2 ? -f : -.5) * v.w, Y = (e === 0 ? -.5 : e === 1 ? f : e === 2 ? .5 : -f) * v.d, c = fr(u * .7 + q), out = 1 + c * .22 + .04; T.push(T.under, [v.x + X * out, v.y + .04 + c * .26, v.z + Y * out, (.24 + .42 * c) * (v.big > 1 ? 1.2 : .8)], [0, -.95 * (1 - c) * Math.min(1, c * 6) * Math.min(1, (v.len + 1.1 - u) / 1.1), 0, 0]); }
      const crew = v.big > 1 ? Math.min(5, 2 + (v.w >> 1)) : 1; let team = this.teams.get(v); if (!team) this.teams.set(v, team = Array.from({ length: crew }, () => ({}))); if (z > 15) for (let i = 0; i < crew; i++) { const sd = fr(v.x * .37 + i * .271), a = -.45 + (i + .5) / crew * 2.5, sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), X = v.x + Math.sin(a) * sq * (v.w / 2 + .17), Y = v.z + Math.cos(a) * sq * (v.d / 2 + .17), off = clamp(u - v.len - 3 - i * .5, 0, 9), go = off > 0; put(i % 2 ? "bearded" : "man", X + Math.sin(a) * off * .5, Y + Math.cos(a) * off * .5, v.y, go ? a : a + PI, go ? 1 : 4, go ? off * 13 : t * 6.4 + sd * 40, sd, CLOTH[(i * 3 + 1) % CLOTH.length], go ? null : ["hammer"], 1, null, team[i]); } void k; }
    this.leave(shown);
  }
}

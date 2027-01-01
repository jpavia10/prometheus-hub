import { cropShares, addCrops } from "./fields.js";
/* Everything is carried (Joseph, 23 Dec 2026: "I want all resources used in all construction and upgrades to require transport visually from the source to
   the destination" · "accurate in visual representation between what is required and what we see transported and staged").
   What he pays for is promised to the site and lies in the stores until someone comes for it. People carry it on their shoulders and carts bring the heavy
   loads, along ground they can really cross. It counts at the site when it is set down there, and the builders can only use what has come. What is saved from
   a building that comes down lies in a heap and is carried home the same way. No drawing here: sites.js shows each of them where this says they are.
   A town without this (a test, an old page) builds as before. */
import { sequence } from "./raising.js";
import { effectiveBuilding, returnCargo, storeGoods } from "./inventory.js";
import { ALL, WOOD, WARE, USE, sum } from "./goods.js"; import { ASFOOD } from "./trades.js"; import { HOLDS, MAKES } from "./realm.js"; import { yardOf, bare } from "./plan.js"; import { footFor, homely, plainPlan } from "./pieces.js";
export const MAN = 20, BACK = 40, CART = 160, LIE = 560, HEAVY_CART = 12, HEAVY_HAND = 10; /* what a man and a cart can take, and how much may lie at one site before they wait with the rest */
export const HEAVY = new Set(["stone", "logs", "beams", "planks", "iron", "barrels"]);
/* Joseph hand-carry caps (fort117): literal per-good maximum a foot porter can carry; 0 = cart-only; carts haul the rest */
export const HAND_CAP = Object.freeze({
  stone: 2, beams: 0, logs: 0, planks: 4, gold: 200,
  firewood: 6, iron: 2, food: 10, bread: 10, grain: 10, flour: 10,
  tools: 2, cloth: 2, clothes: 2, barrels: 0, water: 2, blankets: 2,
});
export const handCap = (g) => (Object.prototype.hasOwnProperty.call(HAND_CAP, g) ? HAND_CAP[g] : MAN);
export const needsCart = (left) => { for (const k in left) if (left[k] > .01 && left[k] > handCap(k)) return true; return false; };
const PACE = 1.15, WHEEL = 1.05, TOW = .62, hyp = Math.hypot, res = (g) => (WOOD.includes(g) ? "wood" : g);
// Used by both the carrier and the estimate on the selected building.
// Only the current leg and surface are known, so never quote an entire tour.
export function haulSpeed(R,h){
  const road=R.w?.paved?.(h.x,h.y);
  const pace=h.cart
    ? WHEEL*(R.kit?.carts>0?1.12:1)*(road?1.7:1-.3*(R.mud||0))
    : PACE*(road?1.35:1)*(R.comforts?.stride?.()??1);
  return pace * ((h.st==="carry" || h.st==="back") ? .92 : 1.12);
}
/* how much has been used at progress p, good by good, in the order a crew uses them */
export function used(need = {}, p, job) { const o = {}; let n = sum(need) * Math.max(0, Math.min(1, (p - .04) / .96)); for (const g of sequence(job)) if (need[g]) { const k = Math.min(need[g], n); o[g] = k; n -= k; } return o; }
/* the ground a job stands on, as yardOf wants it */
export function boxOf(w, b) { if (w.tiles) { const L = w.tiles, x0 = Math.min(...L.map((q) => q.x)), y0 = Math.min(...L.map((q) => q.y)), W = Math.max(...L.map((q) => q.x)) - x0 + 1, D = Math.max(...L.map((q) => q.y)) - y0 + 1, on = new Set(L.map((q) => q.x - x0 + "," + (q.y - y0))); return { plan: Array.from({ length: D }, (_, j) => Array.from({ length: W }, (_, i) => (on.has(i + "," + j) ? 1 : 0)).join("")).join("/"), face: 0, x0, y0 }; } const f = b.foot || footFor(b.type, b.rotation || 0), x0 = b.x - (f ? f[0] : 0), y0 = b.y - (f ? f[1] : 0); return { plan: f && f[5] || (homely(b.type) ? plainPlan(b.type) : Array(f ? f[3] : 1).fill("1".repeat(f ? f[2] : 1)).join("/")), face: f ? f[4] : b.rotation || 0, x0, y0 }; }

/* what kind of food comes from where; a field says for itself (fields.js) */
export const KIND = { orchard: "fruit", pasture: "mutton", beehive: "honey", dock: "fish", hunter: "venison", greenhouse: "greens", sty: "ham", coop: "eggs" };
export class Haul {
  constructor(R, save) { this.R = R; this.hands = []; this.heaps = []; this.n = 0; this.ways = new Map(); this.plus = 0; /* his caravans being loaded at the end of the road (ventures.js) */ this.loads = {}; R.haul = this; if (R.slots) R.places(); for (const h of save && Array.isArray(save) ? save : []) if (h && [h[0], h[1]].every(Number.isFinite) && h[2]) { const g = {}; for (const k of ALL) if (h[2][k] > 0) g[k] = +h[2][k]; if (sum(g)) {
      const p=this.heap(h[0], h[1], g);
      if(p && g.food && h[3]) addCrops(p.kinds ??= {},h[3],g.food);
    } } /* he has been away since that was written */ if (save && R.gone > 6e4) this.settle(); }
  /* ---- how many carry ---- whoever has no work, and always two; a cart from the start and one more for each level of warehouse */
  porters() { return this.R.free ? 16 : Math.max(2, Math.min(24, 2 + Math.floor((this.R.spare || 0) * .85))); }
  carts() { let n = 1; for (const b0 of this.R.w.town()) { const b = effectiveBuilding(this.R, b0); if (b && b.type === "warehouse") n += b.level || 1; } return this.R.free ? Math.max(5, n) : Math.min(9, n); }
  free(x, y) { return bare(this.R.w.name(x, y)); }
  yard(id, w, b) { if (!w.yard) { const y = yardOf(boxOf(w, b), (x, z) => this.free(x, z) && this.R.open(this.R.q(x, z), 0)); w.yard = [y.x, y.y, y.a, y.b]; } return w.yard; }
  /* where a good is kept: the nearest store that holds it, else the place that makes it, else where the settlers left their wagons */
  depot(g, x, y, storageOnly=false) { const R = this.R, r = ASFOOD[g] ? "food" : WARE[g] ? "wood" : res(g), T = R.w.town(); let best = null, bd = 1e9; for (const of of storageOnly ? [HOLDS] : [HOLDS, MAKES]) { for (const b0 of T) { const b = effectiveBuilding(R, b0); if (!b || !of[b.type] || !of[b.type][r]) continue; const d = hyp(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } } if (best) break; } if (best) { const [a, c] = MAKES[best.type] && !best.foot ? [best.x + .5, best.y + .5] : R.door(best); return [a, c, best.id]; } const c = this.R.w.camp || R.centre() || [x + 4, y + 4]; return [c[0], c[1], ""]; }
  /* the way there, once for everyone who goes; there and back are the same way */
  way(a, b) { const v = this.R.ver || 0; if (this.wayv !== v) { this.wayv = v; this.ways.clear(); } const k = [a[0], a[1], b[0], b[1]].map((n) => Math.round(n * 2)).join(), r = this.ways.get(k); if (r) return r; const back = this.ways.get([b[0], b[1], a[0], a[1]].map((n) => Math.round(n * 2)).join()); let P; if (back) P = back.P.slice().reverse(); else { const L = this.R.route(a[0], a[1], b[0], b[1], 0, 0, 0); P = [[a[0], a[1]], ...(L || []).map((p) => [p[0], p[1]])]; const e = P[P.length - 1]; if (hyp(e[0] - b[0], e[1] - b[1]) > .05) P.push([b[0], b[1]]); /* walled in: they find a gap, nobody waits for ever */ } const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const o = { P, D, L: D[D.length - 1] }; if (this.ways.size > 400) this.ways.clear(); this.ways.set(k, o); return o; }

  /* ---- a site's goods ---- */
  /* what it takes, out of what was just paid; and nothing has come yet */
  bill(w, goods) { const pool = this.R.spent, need = {}; if (!pool) Object.assign(need, goods); else { let miss = 0; for (const g in goods) { const k = Math.min(goods[g], pool[g] || 0); if (k > 0) { need[g] = k; pool[g] -= k; } if (WOOD.includes(g)) miss += goods[g] - k; } for (const g of WOOD) { const k = Math.min(miss, pool[g] || 0); if (k > 0) { need[g] = (need[g] || 0) + k; pool[g] -= k; miss -= k; w.hewn = (w.hewn || 0) + k; } } } w.need = need; w.got = {}; }
  combineDrops(drops) { const o = {}; for (const d of drops || []) for (const g in d.load) o[g] = (o[g] || 0) + d.load[g]; return o; }
  coming(id) { const o = {}; for (const h of this.hands) { if (h.drops && h.drops.length) { for (const d of h.drops) if (d.id === id) for (const g in d.load) o[g] = (o[g] || 0) + d.load[g]; } else if (h.w === id && h.load) for (const g in h.load) o[g] = (o[g] || 0) + h.load[g]; } return o; }
  /* what is still in the stores for it */
  left(id, w) { const c = this.coming(id), o = {}, N = w.won ? w.ord || {} : w.need; /* for the Beacon only what has been set aside for it so far (wonder.js) */ for (const g in N) { const n = N[g] - (w.got[g] || 0) - (c[g] || 0); if (n > .01) o[g] = n; } return o; }
  lies(w) { if (!w.need) return {}; if (w.won) { /* the masons use a little of everything */ const all = sum(w.need), n = sum(w.got), k = n > 0 ? 1 - Math.min(1, w.t / w.T * all / n) : 0, o = {}; for (const g in w.got) if (w.got[g] * k > .01) o[g] = w.got[g] * k; return o; } const u = used(w.need, w.t / w.T,w), o = {}; for (const g in w.got) { const n = w.got[g] - (u[g] || 0); if (n > .01) o[g] = n; } return o; }
  /* how far the work can go with what has come: the first of each good they need runs out where it runs out */
  reach(w) { const all = sum(w.need || {}); if (!all) return 1; let n = 0; if (w.won) { for (const g in w.need) n += Math.min(w.need[g], w.got[g] || 0); return n >= all - .5 ? 1 : n / all; } for (const g of sequence(w)) { const k = w.need[g]; if (!k) continue; const have = w.got[g] || 0; n += Math.min(have, k); if (have < k - .01) break; } return n >= all - .01 ? 1 : .04 + .96 * n / all; }
  /* worth going to: something is there, or nearly there */
  started(id, w) { return !sum(w.need || {}) || sum(w.got) > 0 || this.hands.some((h) => h.w === id && h.st === "carry" && h.path && h.path.L - h.s < 9); }
  heap(x, y, goods) { if (!(sum(goods)>0)) return null; let h = this.heaps.find((q) => hyp(q.x - x, q.y - y) < .3); if (!h) this.heaps.push(h = { id: "h" + ++this.n, x, y, goods: {} }); for (const g in goods) h.goods[g] = (h.goods[g] || 0) + goods[g]; return h; }
  /* he called it off: what never left the stores is his again at once, and what had come is carried home */
  drop(id, w, b) { if (!w.need) return; for (const h of this.hands) { if (h.st === "go" || h.st === "load") { if (h.drops && h.drops.length) { const idx = h.drops.findIndex((d) => d.id === id); if (idx >= 0) { h.drops.splice(idx, 1); if (!h.drops.length) this.rest(h); else { h.w = h.drops[0].id; h.load = this.combineDrops(h.drops); } } } else if (h.w === id) this.rest(h); } } const back = this.left(id, w); if (!this.R.free) storeGoods(this.R, back, { mode: "keep" }); const y = this.yard(id, w, b); this.heap(y[0], y[1], this.lies(w)); const u = used(w.need, w.t / w.T,w), rest = {}; for (const g in w.got) { const n = Math.min(w.got[g], w.won ? 0 /* what the masons have set stays set */ : u[g] || 0); if (n > .01) rest[g] = n; } this.heap(y[0], y[1], rest); for (const h of this.hands) { if (h.drops && h.drops.length && (h.st === "carry" || h.st === "drop")) { const idx = h.drops.findIndex((d) => d.id === id); if (idx >= 0) { const wasFirst = idx === 0; h.drops.splice(idx, 1); if (!h.drops.length) this.home(h); else if (wasFirst) { const nx = h.drops[0]; h.w = nx.id; this.go(h, "carry", nx.yard[0], nx.yard[1]); } } } else if (h.w === id) this.home(h); } }

  /* ---- the carriers ---- */
  rest(h) { h.harvestFrom=null; h.cropLoad=null; h.kind=null; if (h.cart) h.of = null; h.st = "idle"; h.why = null; h.yard = null; h.w = null; h.drops = null; h.from = null; h.load = null; h.path = null; h.t = 0; }
  go(h, st, x, y) { h.st = st; h.path = this.way([h.x, h.y], [x, y]); h.s = 0; h.t = 0; }
  home(h) { const g = Object.keys(h.load || {})[0]; if (!g) return this.rest(h); const d = this.depot(g, h.x, h.y, !!h.harvestFrom); h.w = null; h.drops = null; h.from = null; h.store = d[2]; this.go(h, "back", d[0], d[1]); }
  /* he is given something to fetch: first what the first job in line needs, in the order it is used; then whatever lies about */
  // fort123 multi-drop. The last chance to fill unused bed space is when
  // the loader closes the tailgate. Other carriers already own their loads.
  fillRoute(h, ordered) {
    if (!h.drops?.length || !h.from) return;
    let room=CART-sum(h.load);
    if(room<=.01)return;
    const seen=new Set(h.drops.map(d=>d.id)), extra=[];
    for(const [id,w] of ordered||this.order()){
      if(room<=.01)break;
      if(seen.has(id)||!w.need||w.held||w.load||w.src)continue;
      const b=this.R.about(id,w);
      if(!b)continue;
      const left=this.left(id,w);
      if(!sum(left))continue;
      let space=LIE-sum(this.lies(w))-sum(this.coming(id));
      if(space<=.01)continue;
      const yard=this.yard(id,w,b), load={};
      for(const g of sequence(w)){
        if(!(left[g]>.01))continue;
        const from=this.depot(g,yard[0],yard[1]);
        if(hyp(from[0]-h.from[0],from[1]-h.from[1])>.5)continue;
        const amount=Math.min(room,space,left[g]);
        load[g]=amount;space-=amount;room-=amount;
        if(room<=.01||space<=.01)break;
      }
      if(sum(load)>.01)extra.push({id,load,yard});
    }
    if(!extra.length)return;
    const route=[h.drops[0]], rest=h.drops.slice(1).concat(extra);
    while(rest.length){
      const [x,y]=route.at(-1).yard;
      let best=0,dist=Infinity;
      for(const [i,d] of rest.entries()){
        const gap=hyp(d.yard[0]-x,d.yard[1]-y);
        if(gap<dist){dist=gap;best=i;}
      }
      route.push(rest.splice(best,1)[0]);
    }
    h.drops=route;h.load=this.combineDrops(route);
  }
  pick(h) {
    const R = this.R, byHand = (g, amt) => { const c = handCap(g); return c > 0 && amt > .01 && amt <= c; };
    let cap = h.cart ? CART : MAN; const ordered = this.order(); for (const [id, w] of ordered) { if (!w.need || w.held || w.won) continue; const b = w.load ? w : R.about(id, w); /* gold weighs little for what it is worth */ cap = w.load && w.need.gold ? (h.cart ? 2000 : HAND_CAP.gold) : h.cart ? CART : MAN; if (!b) continue; const left = this.left(id, w), n = sum(left), cartJob = needsCart(left); if (!n || h.cart && !cartJob && n < MAN * 3) continue; const space = w.load ? cap : LIE - sum(this.lies(w)) - sum(this.coming(id)); if (space <= .01) continue; const keys = w.load ? [...USE, ...Object.keys(left).filter((k) => !USE.includes(k))] : sequence(w); const y = this.yard(id, w, b), first = keys.find((g) => left[g] > .01 && (h.cart || byHand(g, left[g]))); if (!first) continue; const from = w.src || this.depot(first, y[0], y[1]), load = {}; /* carts take literal heavy/bulk loads up to CART; foot porters obey per-good HAND_CAP */ let room = Math.min(space, h.cart ? cap : Math.min(cap, handCap(first))); for (const g of keys) { if (!(left[g] > .01) || room <= 0) continue; if (!h.cart && !byHand(g, left[g])) continue; if (g !== first && !w.src) { const d = this.depot(g, y[0], y[1]); if (d[0] !== from[0] || d[1] !== from[1]) continue; } const k = Math.min(room, left[g]); load[g] = k; room -= k; if (!h.cart) break; } if (!sum(load)) continue;
      // A long stream of household refills must not monopolize the only wagon.
      if (h.cart && (!w.load || w.homeId)) this.homeTurn = !w.homeId;
      if(h.cart)this.outboundRuns=Math.min(2,(this.outboundRuns||0)+1);
      h.from = from; h.w = id; h.load = load;
      h.drops = h.cart && !w.load && !w.src ? [{ id, load: { ...load }, yard: y }] : null;
      if (h.drops && sum(load)<CART) this.fillRoute(h,ordered);
      if (hyp(h.x - from[0], h.y - from[1]) < .35) { h.st = "load"; h.t = h.cart ? 2.4 : 1.1; } else this.go(h, "go", from[0], from[1]); return true; }
    cap = h.cart ? CART : MAN; for (const p of this.heaps) { const left = { ...p.goods }; for (const q of this.hands) if (q.heap === p.id && !q.of && q.load && q.st !== "back") for (const g in q.load) left[g] -= q.load[g]; const fits = (k) => R.free || (R.res[res(k)] || 0) < (R.cap && R.cap[res(k)] != null ? R.cap[res(k)] : Infinity); const cartJob = needsCart(left), g = USE.find((k) => left[k] > .01 && fits(k) && (h.cart || byHand(k, left[k]))); if (!g || h.cart && !cartJob && sum(left) < MAN * 2) continue; const load = {}; let room = h.cart ? cap : Math.min(cap, handCap(g)); for (const k of USE) { if (!(left[k] > .01) || !fits(k) || room <= 0) continue; if (!h.cart && !byHand(k, left[k])) continue; const n = Math.min(room, left[k]); load[k] = n; room -= n; if (!h.cart) break; } if (!sum(load)) continue; h.heap = p.id; h.load = load; this.go(h, "take", p.x, p.y); return true; } /* and when there is nothing else to do, the Beacon */ return R.wonder ? R.wonder.pick(h) : false;
  }
  /* the people of a workplace bring what they made to the nearest store, by themselves: one of them, and more when it piles up */
  staff(overdue = false) {
    const Y = this.R.yards;
    if (!Y || this.R.instant) return;
    // Let the longest-waiting workplace claim the next free cart. A modest
    // surplus goes by hand. A single last piece must eventually move too.
    for (const y of [...Y.values()].sort((a,b)=>(b.old||0)-(a.old||0))) {
      if (overdue && (y.old||0)<30) continue;
      const n = sum(y.goods);
      if (!overdue) y.old = n < 1 ? 0 : (y.old || 0) + .4;
      if (n < MAN && y.old < 12 && !(n >= 4 && y.old >= 6)) continue;
      const left = { ...y.goods };
      let on = 0;
      for (const h of this.hands) {
        if ((h.of === y.k || h.yard === y.k) && h.st !== "idle") on++;
        if (h.yard === y.k && h.load) for (const g in h.load) left[g] = (left[g] || 0) - h.load[g];
      }
      if (on >= 4) continue;
      const ready = USE.filter(k=>left[k]>=1 && (this.R.free || k==="food" || (this.R.res?.[res(k)]||0) < (this.R.cap?.[res(k)] ?? Infinity)));
      if (!ready.length) continue;
      // A full timber store leaves winter fuel as the only movable stack.
      // A succession of small porter reservations used to reset its age and
      // occupy every pickup slot before a cart could return. Keep one berth
      // open while a cart-sized run waits behind a blocked product.
      const relief = ready.some(k=>left[k]>=MAN) &&
        USE.some(k=>left[k]>=1 && !ready.includes(k));
      let h;
      if (ready.some(k=>!handCap(k) || left[k]>=MAN)) {
        if (!this.hands.some(q=>q.cart)) this.crew();
        h = this.hands.find(q=>q.cart && !q.of && q.st==="idle");
      }
      // The reserved run is for a cart. The ordinary pass below still
      // dispatches porters, including at the oldest yard.
      if (!h && (overdue || relief && on>=3)) continue;
      const g = h ? ready.find(k=>!handCap(k)) || ready[0] : ready.find(k=>handCap(k)>0);
      if (!g) continue;
      if (!h) {
        h = this.hands.find(q=>q.of===y.k && q.st==="idle");
        if (!h) this.hands.push(h = {id:++this.n,cart:false,of:y.k,x:y.x,y:y.y,a:0,st:"idle",w:null,load:null,t:0,s:0,walked:0});
      }
      h.load = { [g]: Math.min(h.cart ? BACK : handCap(g), left[g]) };
      // A sawmill ships beams and planks from the same door to the same store.
      if (h.cart && WOOD.includes(g)) for (const k of WOOD) {
        const room = BACK - sum(h.load);
        if (k!==g && left[k]>=1 && room>.01) h.load[k] = Math.min(room,left[k]);
      }
      if(h.cart)this.outboundRuns=0;
      h.yard = h.of = y.k;
      if (h.cart || !relief) y.old = 0;
      this.go(h,"take",y.x,y.y);
      if (overdue) return;
    }
  }
  /* the jobs, the ones he wants first at the front, then as they were given */
  order() {
    const jobs = Object.entries(this.R.works);
    const all = [...jobs,...Object.entries(this.loads)];
    // For a single wagon, spread partial loads across equally urgent foundations.
    // With two or more wagons the first already travels while the second is loading.
    const own = jobs.filter(([,w])=>!w.won), spread = own.length>=3 && this.carts()===1 && own.every(([,w])=>w.k==="up" && !w.src);
    // Keep serving the original head until supplied, without holding every other
    // foundation behind one site. Normal priority and pause controls still win.
    if (!spread) this.lead = null;
    else this.lead ||= own[0][0];
    return all.map(([id,w],i)=>{
      /* the Beacon takes what is over, so everything else goes first (wonder.js) */ const priority = w.won ? -1 : w.pri || (w.homeId ? (this.homeTurn ? .5 : -.5) : w.load ? .5 : 0);
      const progress = spread && id!==this.lead && w.k==="up" && w.need && !w.src
        ? (sum(w.got) + sum(this.coming(id))) / (sum(w.need)||1) : 0;
      return {id,w,i,priority,progress};
    }).sort((a,b)=>b.priority-a.priority || a.progress-b.progress || a.i-b.i).map(({id,w})=>[id,w]);
  }
  crew() { for (const [cart, want] of [[false, this.porters()], [true, this.carts()]]) { let n = 0; for (const h of this.hands) if (h.cart === cart && (!h.of || h.cart)) n++; const c = this.R.w.camp || this.R.centre() || [0, 0]; for (; n < want; n++) this.hands.push({ id: ++this.n, cart, x: c[0], y: c[1], a: 0, bx: c[0], by: c[1] - TOW, st: "idle", w: null, load: null, t: 99, s: 0, walked: 0 }); if (n > want) { const spare = this.hands.filter((h) => h.cart === cart && !h.of && h.st === "idle").slice(0, n - want); this.hands = this.hands.filter((h) => !spare.includes(h)); } } }
  step(dt) {
    const R = this.R; this.look = (this.look || 0) - dt; if (this.look <= 0) { this.look = .32; if (Object.keys(R.works).length || Object.keys(this.loads).length || this.heaps.length || this.hands.some((h) => h.st !== "idle")) this.crew(); else if (this.hands.length && this.hands.every((h) => h.of || h.t > 6)) this.hands = this.hands.filter((h) => h.of);
      // Three or more distant yards can all age past 30 seconds during a
      // single round trip. Unconditional first refusal then blocks every
      // paid order, including beams that cannot be carried by hand. Give a
      // waiting yard the next cart after two outbound trips. Unclaimed carts
      // still take ordinary pickups on this very pass.
      if (this.outboundRuns>=2 && this.hands.some(h=>h.cart && !h.of && h.st==="idle"))
        this.staff(true);
      /* fort123: dispatch idle carts and porters in parallel instead of throttling to 1 per tick */ for (const cart of [true, false]) for (const h of this.hands) if (h.cart === cart && !h.of && h.st === "idle") this.pick(h); this.staff(); if (this.hands.some((h) => h.of && h.st === "idle" && h.t > 30)) this.hands = this.hands.filter((h) => !(h.of && h.st === "idle" && h.t > 30)); }
    for (const h of this.hands) { if (h.st === "idle") { h.t += dt; continue; } const w = h.w ? R.works[h.w] || this.loads[h.w] : null; if (h.w && !w) { if (h.drops && h.drops.length) { h.drops = h.drops.filter((d) => R.works[d.id] || this.loads[d.id]); if (h.drops.length) { const nx = h.drops[0]; h.w = nx.id; if (h.st === "carry" || h.st === "drop") this.go(h, "carry", nx.yard[0], nx.yard[1]); else h.load = this.combineDrops(h.drops); continue; } } h.st === "carry" || h.st === "drop" ? this.home(h) : this.rest(h); continue; }
      if (h.st === "load" || h.st === "drop" || h.st === "lift" || h.st === "put") { h.t -= dt; if (h.t > 0) continue; if (h.st === "load") { this.fillRoute(h); const y = this.yard(h.w, w, w.load ? w : R.about(h.w, w)); this.go(h, "carry", y[0], y[1]); } else if (h.st === "drop") { const d = h.drops && h.drops.length ? h.drops.shift() : { id: h.w, load: { ...h.load } }, delivered = d.load || {}; for (const g in delivered) { w.got[g] = (w.got[g] || 0) + delivered[g]; if (h.load && h.load[g] !== undefined) { h.load[g] -= delivered[g]; if (h.load[g] <= .01) delete h.load[g]; } } R.say("brought", { id: d.id, load: delivered, x: h.x, y: h.y }); let next = null; while (h.drops && h.drops.length) { const cand = h.drops[0]; if (R.works[cand.id] || this.loads[cand.id]) { next = cand; break; } h.drops.shift(); } if (next) { h.w = next.id; this.go(h, "carry", next.yard[0], next.yard[1]); } else if (h.load && sum(h.load) > .01) this.home(h); else this.rest(h); } else if (h.st === "lift") { const p = h.yard ? R.yards && R.yards.get(h.yard) : this.heaps.find((q) => q.id === h.heap); /* where it is from, for the account (account.js) */ h.why = h.yard ? p && p.b && "make:" + p.b.type : p && p.why; h.harvestFrom = p?.kinds ? h.yard : null; h.heap = null; h.yard = null; if (!p) { this.rest(h); continue; } for (const g in h.load) { const n = Math.min(h.load[g], p.goods[g] || 0); h.load[g] = n; p.goods[g] = (p.goods[g] || 0) - n; if (p.goods[g] < .01) delete p.goods[g]; if (n <= 0) delete h.load[g]; } h.kind = null; h.cropLoad = null;
        if (h.load.food) {
          if (p.kinds) {
            h.cropLoad = cropShares(p.kinds,h.load.food,true);
            h.kind = Object.keys(h.cropLoad)[0] || null;
          } else h.kind = p.b && KIND[p.b.type] || null;
        }
        if (!p.make && !sum(p.goods)) this.heaps = this.heaps.filter((q) => q !== p); this.home(h); } else { const B = R.books, was = B && B.why; if (B) B.why = h.why || "back"; if (!R.free) {
          const accepted=this.receive(h.load,h.cropLoad,h.kind,h.x,h.y);
          if (sum(accepted)>0) R.say("stored", { load:accepted, x:h.x, y:h.y });
        }
        if (B) B.why = was;
        this.rest(h);
      } continue; }
      /* on the way */ const P = h.path, v = haulSpeed(R, h); h.s += v * dt; h.walked += v * dt; let i = h.i && h.i < P.D.length && P.D[h.i - 1] <= h.s ? h.i : 1; while (i < P.D.length - 1 && P.D[i] < h.s) i++; h.i = i; const a = P.P[i - 1] || P.P[0], b = P.P[i] || a, d = P.D[i] - P.D[i - 1] || 1, k = Math.max(0, Math.min(1, (h.s - P.D[i - 1]) / d)); h.x = a[0] + (b[0] - a[0]) * k; h.y = a[1] + (b[1] - a[1]) * k; if (b !== a && hyp(b[0] - a[0], b[1] - a[1]) > .01) h.a = Math.atan2(b[0] - a[0], b[1] - a[1]); if (h.cart) { const dx = h.x - h.bx, dy = h.y - h.by, d = hyp(dx, dy); if (d > TOW) { h.bx += dx / d * (d - TOW); h.by += dy / d * (d - TOW); } } if (h.s < P.L) continue; h.i = 0;
      if (h.st === "go") { h.st = "load"; h.t = h.cart ? 2.4 : 1.1; } else if (h.st === "carry") { h.st = "drop"; h.t = h.cart ? 2 : .8; } else if (h.st === "take") { h.st = "lift"; h.t = h.cart ? 2.4 : 1; } else if (h.st === "back") { h.st = "put"; h.t = h.cart ? 2 : .8; } }
  }
  /* what really lies in the stores: his to spend, and what is promised and not yet fetched */
  kept() { const o = {}; for (const g of ALL) o[g] = this.R.res[g]; for (const [id, w] of [...Object.entries(this.R.works), ...Object.entries(this.loads)]) { if (!w.need || w.src || this.R.free) continue; const l = this.left(id, w); for (const g in l) o[g] += l[g]; for (const h of this.hands) { if (h.st !== "go" && h.st !== "load") continue; if (h.drops && h.drops.length) { for (const d of h.drops) if (d.id === id) for (const g in d.load) o[g] += d.load[g]; } else if (h.w === id && h.load) for (const g in h.load) o[g] += h.load[g]; } } return o; }
  /* he was away: whatever was promised has come, and every heap is home */
  settle() { this.gather(); }
  /* and no store ends up holding more than it can, unless it did before */
  fit(was) { const R = this.R, p = R.res, top = (g) => Math.max(R.cap[g] ?? 1e9, was[g] || 0), w = p.wood; if (w > top("wood")) { const k = top("wood") / w; for (const g of WOOD) p[g] *= k; } for (const g of ALL) if (!WOOD.includes(g) && p[g] > top(g)) { if (g === "food" && R.even) { R.pantry(); R.even(p.food - top("food")); } p[g] = top(g); } }
  // Keep labels with only the fraction accepted at this stop. A returning
  // mixed load at a full store must never turn into a single kind of food.
  receive(goods, kinds, kind, x, y) {
    const R=this.R;
    const {accepted,overflow}=storeGoods(R,goods);
    if(accepted.food && R.shelve){
      if(kinds){
        const labels=cropShares(kinds,accepted.food,true);
        for(const [k,n] of Object.entries(labels))R.shelve(k,n);
      }else if(kind)R.shelve(kind,accepted.food);
    }
    if(sum(overflow)>0){
      if(overflow.food && kind && !kinds && R.swap){
        R.swap(kind,overflow.food);
        delete overflow.food;
      }
      const p=this.heap(x,y,overflow);
      if(p && overflow.food && kinds)addCrops(p.kinds??={},kinds,overflow.food);
    }
    return accepted;
  }
  gather() {
    const R=this.R;
    for (const id in this.loads) this.loads[id].got = { ...this.loads[id].need };
    for (const id in R.works) { const w = R.works[id]; if (w.need && !w.held) w.got = { ...(w.won ? w.ord : w.need) }; }
    const old=this.heaps;
    this.heaps=[];
    for(const p of old){
      if(R.free)continue;
      const {accepted,overflow}=storeGoods(R,p.goods);
      if(accepted.food && p.kinds){
        const got=cropShares(p.kinds,accepted.food,true);
        for(const [k,n] of Object.entries(got))R.shelve?.(k,n);
      }
      if(sum(overflow)>0)this.heaps.push({...p,goods:overflow});
    }
    if(!R.free)for(const h of this.hands){
      const cargo=returnCargo(h);
      if(cargo)this.receive(cargo,h.cropLoad,h.kind,h.x,h.y);
    }
    this.hands=[];
    if(R.yards)for(const y of R.yards.values()){
      const {accepted,overflow:rem}=storeGoods(R,y.goods);
      if(accepted.food && R.shelve){
        if(y.kinds){
          const got=cropShares(y.kinds,accepted.food,true);
          for(const [k,n] of Object.entries(got))R.shelve(k,n);
        }else if(KIND[y.b.type])R.shelve(KIND[y.b.type],accepted.food);
      }
      if(rem.food && !y.kinds && KIND[y.b.type] && R.swap){
        R.swap(KIND[y.b.type],rem.food);
        delete rem.food;
      }
      y.goods = rem;
      if(y.kinds&&!rem.food)y.kinds={};
    }
  }
  /* what is on someone's back is written down where it came from */
  save() {
    const round=n=>Math.round(n*100)/100;
    const goods=o=>Object.fromEntries(Object.entries(o).filter(([,n])=>n>.01).map(([k,n])=>[k,round(n)]));
    const row=(h,o,kinds)=>{
      const record=[round(h.x),round(h.y),goods(o)];
      // Optional fourth element. A legacy heap is still [x,y,goods].
      if(o.food && kinds)record.push(goods(cropShares(kinds,o.food)));
      return record;
    };
    const L=this.heaps.map(h=>row(h,h.goods,h.kinds));
    for(const h of this.hands){
      const cargo=returnCargo(h);
      if(cargo)L.push(row(h,cargo,h.cropLoad));
    }
    return L;
  }
}

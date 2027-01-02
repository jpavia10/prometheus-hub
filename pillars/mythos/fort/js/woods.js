/* The woods, tree by tree (Joseph, 23 Dec 2026: "you might have to add a little bit more depth to the forestry ... it's a big aspect of these type of games"). Before, no tree was ever cut: timber appeared at
   the lumber camp. Every tree has its place, kind and size from the land itself, always the same; what is written down is only which were felled, and when, and which stumps have been planted again. A stump
   stands for a while, then something grows: by itself slowly, sooner where a forester has set a sapling. A year here is a week. No drawing in this file: flora.js photographs them, scene.js sets them out. */
/* gangs a lumber camp sends out, and foresters a forester's house does, by level */
export const GANGS = (l) => (l > 4 ? 4 : l > 2 ? 2 : 1), SETTERS = (l) => (l > 4 ? 3 : l > 2 ? 2 : 1), /* and how far they will walk to a stump, in tiles */ ROAMS = (l) => 34 + 14 * l;
export const WILD = 40, STEP = 1.55, ROWS = Math.ceil(WILD / STEP), DAY = 864e5, STUMP = .6 * DAY, SELF = 24 * DAY, SET = 9 * DAY, REACH = 74; const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, hash2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; } /* as in land.js, which asks this file for his groves */, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const keyOf = (cx, cy, i, j) => ((cx + 400) * 1000 + cy + 400) * 1000 + j * ROWS + i, expKeyOf = (cx, cy, slot) => -(((cx + 400) * 1000 + cy + 400) * 1000 + (slot % 1000)), cellAt = (key) => { const q = Math.floor(Math.abs(key) / 1000); return [Math.floor(q / 1000) - 400, q % 1000 - 400]; };
/* woods of his own, within a walk of the crossroads: nine of them, no two alike. at: his middle. How thick the wood is at x, y: 0 to 1 */
export function groves(at) { const G = Array.from({ length: 9 }, (_, k) => { const a = k * .698 + (hash2(k, 3, 71) - .5) * .42, r = 36 + hash2(k, 5, 72) * 30 + (k % 3) * 6; return { x: at[0] + Math.cos(a) * r, y: at[1] + Math.sin(a) * r, r: 9.5 + 7.5 * hash2(k, 7, 73), q: .72 + .56 * hash2(k, 9, 74), t: hash2(k, 11, 75) * 3.1 }; }); return Object.assign((x, y) => { let v = 0; for (const g of G) { const dx = x - g.x, dy = y - g.y; if (Math.abs(dx) > 26 || Math.abs(dy) > 26) continue; const c = Math.cos(g.t), s = Math.sin(g.t), u = (dx * c + dy * s) * g.q, w = (dy * c - dx * s) / g.q, A = Math.atan2(w, u), d = hyp(u, w) / (g.r * (1 + .16 * Math.sin(A * 3 + g.x) + .09 * Math.sin(A * 5 + g.y))); v = Math.max(v, .92 * (1 - sm(.62, 1.06, d))); } return v; }, { list: G }); }
/* the trees and the boulders of one square of forty by forty. land: { forestAt, heightAt, plotAt, tile }; roadAt(x, y): tiles to a road. Never on or beside a piece, a road or water */
/* extra grounding embed on slopes so downhill trunk edges never hover (fort122) */
export const treeSink = (land, x, y, s = 1) => { const r = Math.min(.22, .05 * s); const dh = Math.max(Math.abs(land.heightAt(x + r, y) - land.heightAt(x - r, y)), Math.abs(land.heightAt(x, y + r) - land.heightAt(x, y - r))) * .5; return .04 + Math.min(.18, dh); };
export function treesIn(land, cx, cy, roadAt) {
  const x0 = cx * WILD, y0 = cy * WILD, trees = [], rocks = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < ROWS; i++) {
    const gx = cx * ROWS + i, gy = cy * ROWS + j, x = x0 + (i + hash2(gx, gy, 1)) * STEP, y = y0 + (j + hash2(gx, gy, 2)) * STEP, f = land.forestAt(x, y), lone = hash2(gx, gy, 9) < .009, edge = f + (hash2(gx >> 1, gy >> 1, 5) - .5) * .5; if (land.campMeadow?.(x,y)) continue;
    // Exposed clusters belong to the same cell and LOD as the trees.
    // Skip open sea and work sites, leave the landing clear for cargo.
    const shingle=land.world?.valley && f<.3 && hash2(gx>>1,gy>>1,76)<.38
      && hash2(gx,gy,77)<.55 && (x-2502)**2+(y-2718)**2>90;
    if (edge < .30 && !lone && !shingle) continue;
    const h = land.heightAt(x, y);
    if(shingle && h> -1.41 && h<.32 && roadAt(x,y)>3.4 && !land.tile(Math.floor(x),Math.floor(y))){
      const size=.54+1.86*hash2(gx,gy,72)**2;
      rocks.push([x,h-.07*size,y,hash2(gx,gy,73)*6.28,size,1+Math.floor(hash2(gx,gy,74)*5)]);
      continue;
    }
    if ((edge < .30 && !lone) || h < -.75 || h > 112 || roadAt(x, y) < 3.4) continue;
    const tx = Math.floor(x), ty = Math.floor(y), own = land.grove && land.grove(x, y) > .05, m = own ? 2 : 1; if (land.plotAt(tx, ty)) { let busy = false; for (let v = -m; v <= m && !busy; v++) for (let u = -m; u <= m; u++) if (land.tile(tx + u, ty + v)) { busy = true; break; } if (busy) continue; }
    if (lone && edge < .30 && hash2(gx, gy, 14) < .3) { rocks.push([x, h - .02, y, hash2(gx, gy, 15) * 6.28, .5 + .8 * hash2(gx, gy, 16), 1 + Math.floor(hash2(gx, gy, 17) * 5)]); continue; }
    const sp = hash2(gx, gy, 3), zone = hash2(Math.floor(x / 110), Math.floor(y / 110), 6) * .5 + hash2(Math.floor(x / 37), Math.floor(y / 37), 7) * .3; let k = h > 34 + sp * 26 || zone > .55 ? (sp < .9 ? "pine" : "birch") : sp < .60 ? "oak" : sp < .75 ? "birch" : sp < .86 ? "pine" : sp < .93 ? "poplar" : "shrub"; if (lone && edge < .30 && sp > .45) k = "shrub"; if (h < .1 && sp > .5) k = "willow"; /* ash among the birches and poplars and on damp ground, and here and there a yew under the oaks (homework FD-16). An old giant now and then, and a tree with bees in it: nobody takes an axe to those */ { const u = hash2(gx, gy, 18); if ((k === "birch" || k === "poplar") && u < .52 || k === "willow" && u > .80) k = "ash"; else if (k === "oak" && u < .06) k = "yew"; else if (k === "oak" && u < .24) k = "beech"; else if (k === "pine" && u < .26) k = "cedar"; } const old = k === "oak" && hash2(gx, gy, 19) < .018, bees = !old && k === "oak" && hash2(gx, gy, 20) < .014;
    const s = (k === "shrub" ? 1.15 : k === "cedar" ? 2.85 : k === "pine" ? 2.7 : k === "beech" ? 2.55 : k === "poplar" ? 2.5 : k === "ash" ? 2.6 : k === "yew" ? 1.9 : 2.35) * (old ? 1.46 + .26 * hash2(gx, gy, 4) : .78 + .5 * hash2(gx, gy, 4)); trees.push({ key: keyOf(cx, cy, i, j), x, y, h: h - treeSink(land, x, y, s), s, k, ...(old ? { old: 1 } : bees ? { bees: 1 } : {}), rank: hash2(gx, gy, 8), sd: hash2(gx, gy, 12), a: hash2(gx, gy, 10), b: hash2(gx, gy, 13) }); }
  trees.sort((p, q) => p.rank - q.rank); return { trees, rocks };
}
/* what a trunk of this size makes, in the count of the stores: what is stacked is what fell */
export const logsOf = (t) => (t.k === "shrub" ? 0 : Math.max(20, Math.round(t.s * (t.g === undefined ? 1 : t.g) * (t.k === "cedar" ? 28 : t.k === "oak" ? 27 : t.k === "beech" ? 25 : t.k === "pine" || t.k === "ash" ? 24 : 21) / 10) * 10));
export const TREE = { oak: "an oak", pine: "a pine", birch: "a birch", poplar: "a poplar", willow: "a willow", ash: "an ash", yew: "a yew", beech: "a beech", cedar: "a cedar", shrub: "a bush" };
const siteId=(x,y)=>Math.floor(y)*5000+Math.floor(x);
export class Woods {
  constructor(land, roadAt, save, at, now = Date.now()) {
    this.land = land; this.at = at; this.roadAt = roadAt; this.cells = new Map(); this.ver = 0; /* squares to be drawn again */ this.news = []; this.cut = new Map(); this.expanded = new Map(); this.expSeq = 0;
    this.orders=new Map();
    this.seedRound=0;
    this.lastGrowth=now;
    this.cleared=new Set();
    if (typeof save === "string") {
      const [cutPart, expPart, cleared, orders] = save.split("|");
      if(cleared)for(const token of cleared.split(",")){
        const id=parseInt(token,36);
        if(Number.isSafeInteger(id)&&id>=0&&id<25000000)this.cleared.add(id);
      }
      if(orders)for(const entry of orders.split(",").slice(0,50)){
        const [key,x,y]=entry.split(":").map(Number);
        if(!Number.isSafeInteger(key)||!(x>=0&&x<5000&&y>=0&&y<5000))continue;
        const task=key===1000000000+siteId(x,y)?"plant":"clear";
        this.orders.set(key,{task,key,x,y});
      }
      if (cutPart) for (const e of cutPart.split(",")) { const [k, t, p] = e.split(".").map((v) => parseInt(v, 36)); if (Number.isFinite(k) && Number.isFinite(t)) this.cut.set(k, { t: t * 6e4, p: Number.isFinite(p) && p ? p * 6e4 : 0 }); }
      if (expPart) for (const e of expPart.split(",")) {
        const parts = e.split("."); if (parts.length < 5) continue;
        const k = parseInt(parts[0], 36), x = parseInt(parts[1], 36) / 10, y = parseInt(parts[2], 36) / 10, born = parseInt(parts[3], 36) * 6e4, kind = parts[4], s = parts[5] ? parseInt(parts[5], 36) / 100 : 2.3;
        if (!Number.isFinite(k) || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(born) || !TREE[kind]) continue;
        const h = this.land.heightAt(x, y) - treeSink(this.land, x, y, s);
        const sd = hash2(Math.round(x * 10), Math.round(y * 10), 41);
        this.expanded.set(k, { key: k, x, y, h, s, k: kind, born, planted:parts[6]==="p", rank: hash2(Math.round(x * 10), Math.round(y * 10), 42), sd, a: hash2(Math.round(x * 10), Math.round(y * 10), 43), b: hash2(Math.round(x * 10), Math.round(y * 10), 44) });
        this.expSeq = Math.max(this.expSeq, (Math.abs(k) % 1000) + 1);
      }
    }
    this.tidy(now);
  }
  /* he has built somewhere: which trees are in the way has to be looked at again */
  look(x, y) { if (x === undefined) this.cells.clear(); else { const cx = Math.floor(x / WILD), cy = Math.floor(y / WILD); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.cells.delete((cx + i + 400) * 1000 + cy + j + 400); for (const [k, t] of this.expanded) if (Math.abs(t.x - x) < 2.6 && Math.abs(t.y - y) < 2.6) this.expanded.delete(k); } this.ver++; }
  // Include partial edge cells. Work at the harbour must also reach the renderer.
  mine(cx,cy) {
    const [x,y]=this.at||[0,0],p=this.land.plotAt(x,y);
    const reach=(p?.radius||160)+WILD/2;
    return !this.at || (Math.abs((cx+.5)*WILD-x)<=reach&&Math.abs((cy+.5)*WILD-y)<=reach);
  }
  cell(cx, cy) {
    const k = (cx + 400) * 1000 + cy + 400;
    let c = this.cells.get(k);
    if (!c) {
      if (this.cells.size > 400) this.cells.clear();
      c = treesIn(this.land, cx, cy, this.roadAt);
      if (this.expanded.size) {
        let added = false;
        for (const t of this.expanded.values()) {
          const [tx, ty] = cellAt(t.key);
          if (tx === cx && ty === cy) { c.trees.push(t); added = true; }
        }
        if (added) c.trees.sort((p,q)=>Number(!!q.planted)-Number(!!p.planted)||p.rank-q.rank);
      }
      if(this.cleared.size)c.trees=c.trees.filter(t=>!this.cleared.has(siteId(t.x,t.y)));
      this.cells.set(k, c);
    }
    return c;
  }
  /* the trees with bees in them round a place, for the eye */ hum(x, y) { const o = [], cx = Math.floor(x / WILD), cy = Math.floor(y / WILD); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = this.cell(cx + i, cy + j); if (!c.hum) c.hum = c.trees.filter((t) => t.bees); for (const t of c.hum) o.push(t); } return o; }
  /* how far it has grown: 1 is a whole tree, 0 a stump */
  grown(key, now = Date.now()) { const c = this.cut.get(key); if (c) return this.age(c, now); const e = this.expanded.get(key); if (e && e.born) { const v = (now - e.born) / SELF; return v <= 0 ? .18 : v >= 1 ? 1 : .18 + .82 * Math.pow(v, .8); } return 1; }
  age(c, now) { const v = c.p ? (now - c.p) / SET : (now - c.t - STUMP) / SELF; return v < 0 ? 0 : v >= 1 ? 1 : .12 + .88 * Math.pow(v, .8); }
  tidy(now = Date.now()) { for (const [k, c] of this.cut) if (this.age(c, now) >= 1) this.mature(k); }
  // An expanded tree may be cut, then replanted on the faster forester
  // clock. Retiring that cut must not put it back on its old seedling clock.
  mature(key){
    if(!this.cut.delete(key))return false;
    const t=this.expanded.get(key);
    if(t)t.born=0;
    return true;
  }
  /* the trees within r of a place, nearest first, each with how far off it is (d) and how grown (g) */
  near(x, y, r, now = Date.now(), all) { const o = []; for (let j = Math.floor((y - r) / WILD); j <= Math.floor((y + r) / WILD); j++) for (let i = Math.floor((x - r) / WILD); i <= Math.floor((x + r) / WILD); i++) for (const t of this.cell(i, j).trees) { const d = hyp(t.x - x, t.y - y); if (d > r) continue; const g = this.grown(t.key, now); if (all || g > 0) o.push({ ...t, d, g }); } return o.sort((a, b) => a.d - b.d); }
  /* worth an axe: grown enough, and not a bush, an old giant or a tree with bees in it. A yew is never large */
  fit(t) { return t.k !== "shrub" && !t.old && !t.bees && t.g * t.s > (t.k === "yew" ? 1.35 : 1.7); }
  /* the next one to go. want: a kind they look out for, if one of it stands not much farther off than the nearest (timber.js) */
  choose(x, y, taken, now = Date.now(), want = null, aside = 18) { const a = this.pick(x, y, taken, now); if (!want || !a || a.k === want) return a; const L = this.near(x, y, Math.min(REACH, a.d + aside), now); let best = null, bs = 1e9; for (const t of L) { if (t.k !== want || !this.fit(t) || taken && taken.has(t.key)) continue; const v = t.d - 2.2 * t.s * t.g; if (v < bs) { bs = v; best = t; } } return best || a; }
  /* near by, and rather a big one. taken: spoken for already */
  pick(x, y, taken, now = Date.now()) { for (const r of [16, 30, 48, REACH]) { let best = null, bs = 1e9; const L = this.near(x, y, r + 5, now); for (const t of L) { if (t.d > r || !this.fit(t) || taken && taken.has(t.key)) continue; let v = t.d - 2.2 * t.s * t.g; if (v > bs) continue; /* from the open side in, where there is room for it to fall and he can see them at it: not one with others standing in front of it */ for (const q of L) { const u = q.x - t.x + q.y - t.y; if (u > .6 && u < 6.4 && Math.abs(q.x - t.x - q.y + t.y) < 3.2 && q.g > .5) v += 3; } if (v < bs) { bs = v; best = t; } } if (best) return best; } return null; }
  fell(key, now = Date.now()) { this.cut.set(key, { t: now, p: 0 }); this.ver++; this.news.push(cellAt(key)); }
  plant(key, now = Date.now()) { const c = this.cut.get(key); if (!c || c.p) return false; c.p = now; this.ver++; this.news.push(cellAt(key)); return true; }
  /* the mages woke it (spells.js): it is a whole tree again, there and then */
  wake(key) { if (!this.mature(key)) return false; if (this.born) this.born.add(key); this.ver++; this.news.push(cellAt(key)); return true; }
  /* the nearest stump with nothing set beside it */
  stump(x, y, taken, r = REACH) { let best = null, bd = r; for (const [k, c] of this.cut) { if (c.p || this.orders.has(k) || taken && taken.has(k)) continue; const t = this.tree(k); if (!t) continue; const d = hyp(t.x - x, t.y - y); if (d < bd) { bd = d; best = { ...t, d }; } } return best; }
  tree(key) { const [i, j] = cellAt(key); return this.cell(i, j).trees.find((t) => t.key === key) || null; }
  /* for the card of a camp: how many stand within its reach, how many are coming on, and how far the nearest is */
  count(x, y, r = REACH, now = Date.now()) { let stand = 0, young = 0, stumps = 0, first = 0; const kinds = {}; for (const t of this.near(x, y, r, now, true)) { if (t.k === "shrub") continue; if (this.fit(t)) { stand++; kinds[t.k] = (kinds[t.k] || 0) + 1; if (!first) first = t.d; } else if (t.g > 0 && t.g < 1) young++; else if (!t.g) stumps++; } return { stand, young, stumps, first, kinds }; }
  // The forester visits a marked site before any change to the world.
  // A tile marked clear never sprouts, even if its original cell is rebuilt.
  allowed(x,y) {
    const u=Math.floor(x),v=Math.floor(y);
    if(!this.land.plotAt(u,v)||this.cleared.has(siteId(x,y))||this.roadAt(x,y)<3.6)return false;
    const h=this.land.heightAt(x,y);
    if(h<-.5||h>112||this.land.campMeadow?.(x,y))return false;
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(this.land.tile(u+i,v+j))return false;
    // Search both sides of a cell seam. A reserved place is also occupied.
    for(const t of this.orders.values())if(hyp(t.x-x,t.y-y)<STEP)return false;
    return !this.near(x,y,STEP,0,true).length;
  }
  markGrove(x,y,gate,reach) {
    if(hyp(x-gate[0],y-gate[1])>reach||!this.allowed(x,y))return 0;
    let count=0;
    for(const [dx,dy] of [[0,0],[-2.2,-.6],[.4,-2],[2.2,.3],[-.9,2.3]]){
      const u=+(x+dx).toFixed(1),v=+(y+dy).toFixed(1);
      if(this.orders.size>=50||hyp(u-gate[0],v-gate[1])>reach||!this.allowed(u,v))continue;
      const key=1000000000+siteId(u,v);
      this.orders.set(key,{task:"plant",key,x:u,y:v});
      count++;
    }
    return count;
  }
  markStump(key,now=Date.now()) {
    const t=this.tree(key);
    if(!t||!this.cut.has(key)||this.grown(key,now)>=.5||this.orders.has(key)||this.orders.size>=50)return false;
    this.orders.set(key,{task:"clear",key,x:t.x,y:t.y});
    return true;
  }
  nextOrder(gate,taken,reach) {
    for(const t of this.orders.values()){
      if(taken?.has(t.key)||hyp(t.x-gate[0],t.y-gate[1])>reach)continue;
      return t;
    }
    return null;
  }
  finishOrder(t,now) {
    const q=this.orders.get(t.key);
    if(!q)return !t.task && this.plant(t.key,now);
    this.orders.delete(t.key);
    const {x,y,key}=q,cx=Math.floor(x/WILD),cy=Math.floor(y/WILD);
    if(q.task==="clear"){
      if(!this.cut.has(key)||this.grown(key,now)>=.5||!this.tree(key))return false;
      this.cut.delete(key);
      this.expanded.delete(key);
      this.cleared.add(siteId(x,y));
      this.cells.delete((cx+400)*1000+cy+400);
      this.ver++;
      this.news.push([cx,cy]);
      return true;
    }
    // Recheck after walking. A player may have built a road in the meantime.
    if(!this.allowed(x,y))return false;
    const species=["oak","birch","pine","beech","ash"][Math.floor(hash2(key,1,81)*5)];
    return !!this.sprout(x,y,species,2.05+hash2(key,2,87)*.7,now,true);
  }
  sprout(x,y,kind,size,born,planted=false) {
    const cx=Math.floor(x/WILD),cy=Math.floor(y/WILD);
    let key;
    for(let n=0;n<1000;n++){
      const id=expKeyOf(cx,cy,this.expSeq++);
      if(!this.expanded.has(id)&&!this.cut.has(id)&&!this.orders.has(id)){key=id;break;}
    }
    if(key===undefined)return null;
    const s=+size.toFixed(2),u=Math.round(x*10),v=Math.round(y*10);
    const t={key,x,y,h:this.land.heightAt(x,y)-treeSink(this.land,x,y,s),s,k:kind,born,planted,
      sd:hash2(u,v,41),rank:hash2(u,v,42),a:hash2(u,v,43),b:hash2(u,v,44)};
    this.expanded.set(key,t);
    this.cells.delete((cx+400)*1000+cy+400);
    this.ver++;
    this.news.push([cx,cy]);
    return t;
  }
  // Keep a long-running session in step with reload. A cached cell only
  // needs rebuilding when growth crosses a visible size or stump boundary.
  refreshGrowth(now){
    const last=this.lastGrowth;
    if(now<=last)return;
    this.lastGrowth=now;
    const dirty=new Set();
    const check=key=>{
      const before=this.grown(key,last),after=this.grown(key,now);
      if(Math.floor(before*100)!==Math.floor(after*100))
        dirty.add(Math.floor(Math.abs(key)/1000));
    };
    for(const key of this.cut.keys())check(key);
    for(const key of this.expanded.keys())if(!this.cut.has(key))check(key);
    for(const cell of dirty)this.news.push(cellAt(cell*1000));
    if(dirty.size)this.ver++;
    this.tidy(now);
  }
  /* living forest expansion: mature unharvested trees drop seeds at grove edges that grow into saplings and render in wildWood() */
  expand(now = Date.now(), maxNew = 2, radius = 92) {
    this.refreshGrowth(now);
    if(!this.at || maxNew<=0)return [];
    // Manual planting never consumes the budget for wild seedlings.
    let budget=320;
    for(const t of this.expanded.values())if(!t.planted)budget--;
    if(budget<=0)return [];
    const [x,y]=this.at,pool=[];
    // Sampling parents needs neither distance sorting nor a cloned
    // per-tree record. A mature forest can have thousands in range.
    for(let j=Math.floor((y-radius)/WILD);j<=Math.floor((y+radius)/WILD);j++){
      for(let i=Math.floor((x-radius)/WILD);i<=Math.floor((x+radius)/WILD);i++){
        for(const t of this.cell(i,j).trees){
          if(t.k==="shrub"||(t.x-x)**2+(t.y-y)**2>radius*radius||this.cut.has(t.key))continue;
          if(!t.born||this.grown(t.key,now)>=.85)pool.push(t);
        }
      }
    }
    if (!pool.length) return [];
    // Rotate the sample even after a miss. Using only the number of
    // successful sprouts would retry the same blocked parents forever.
    const created=[],round=++this.seedRound,tries=Math.min(256,pool.length);
    const start=Math.floor(hash2(round,this.expSeq,94)*pool.length);
    for(let i=0;i<tries&&created.length<Math.min(maxNew,budget);i++){
      const parent=pool[(start+Math.floor(i*pool.length/tries))%pool.length];
      const ang=hash2(parent.key,round,80+this.expSeq)*Math.PI*2;
      const dist=2.1+hash2(parent.key,round,90+this.expSeq)*2.1;
      const nx = +(parent.x + Math.cos(ang) * dist).toFixed(1), ny = +(parent.y + Math.sin(ang) * dist).toFixed(1);
      if(!this.allowed(nx,ny))continue;
      const s=parent.s*(.88+.22*hash2(Math.floor(nx),Math.floor(ny),51+this.expSeq));
      const tree=this.sprout(nx,ny,parent.k,s,now);
      if(tree)created.push(tree);
    }
    return created;
  }
  save() {
    const o = []; /* what is just being woken is as good as grown */
    for (const [k, c] of [...this.cut].filter(([k]) => !(this.waking && this.waking.has(k))).slice(-2400)) o.push(`${k.toString(36)}.${Math.round(c.t / 6e4).toString(36)}${c.p ? "." + Math.round(c.p / 6e4).toString(36) : ""}`);
    if (!this.expanded.size && !this.cleared.size && !this.orders.size) return o.join(",");
    const ex = [];
    for (const t of this.expanded.values()) ex.push(`${t.key.toString(36)}.${Math.round(t.x * 10).toString(36)}.${Math.round(t.y * 10).toString(36)}.${Math.round(this.waking?.has(t.key) ? 0 : t.born / 6e4).toString(36)}.${t.k}.${Math.round(t.s * 100).toString(36)}${t.planted?".p":""}`);
    const parts=[o.join(","),ex.join(",")];
    if(this.cleared.size||this.orders.size){
      parts.push([...this.cleared].map(k=>k.toString(36)).join(","));
      if(this.orders.size)parts.push([...this.orders.values()].map(t=>[t.key,t.x,t.y].join(":")).join(","));
    }
    return parts.join("|");
  }
}

import { roomForOutput } from "./production.js";
// A stand-alone field model can run without a town or a bounded yard.
const fieldRoom = y => y?.capacity>0 ? roomForOutput(y) : Infinity;
/* The fields (Joseph, 22 Dec 2026: "you build a plot and then you select what crop you want there", "like 5 different stages of growth", they cut it and "you could see it
   disappear", "also the option for a barren field", soil that tires). Tiles of field that touch are one field. It is ploughed, sown, grows, is reaped and carried home, and then
   it is ploughed again; nobody has to be told. What grew there about the year 1300, and what it did to the soil. No drawing here: crops.js shows it, crowd.js the people.
   A field: { id, tiles, crop: what is on it, want: what he chose, turn: it changes crops by itself, ph: plough | sow | grow | reap | rest, t: how far that is, soil: 0 to 1, was: what the ground looked like before } */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, K = (x, y) => x + "," + y;
/* grow: minutes from seed to ripe. get: food from one tile of rich soil. soil: what a harvest takes or gives. poor: how much of it still comes from worn-out soil */
export const CROPS = {
  wheat: { name: "Wheat", say: "The best bread. It wants rich soil and takes the most out of it.", grow: 11, get: 17.5, soil: -.30, poor: .30 },
  rye: { name: "Rye", say: "Dark bread. It grows where wheat won't.", grow: 9, get: 12, soil: -.16, poor: .62 },
  barley: { name: "Barley", say: "Ripe early. Porridge in a bad year, ale in a good one.", grow: 8, get: 11.8, soil: -.22, poor: .42 },
  oats: { name: "Oats", say: "The quickest corn, for porridge and for horses.", grow: 7, get: 10.4, soil: -.20, poor: .50 },
  beans: { name: "Beans", say: "Less to eat, but they give back to the soil.", grow: 6, get: 7.6, soil: .22, poor: .60 },
  greens: { name: "Greens", say: "Cabbages, leeks and onions for the pot.", grow: 7, get: 11.6, soil: -.24, poor: .36 },
  hemp: { name: "Hemp", say: "Taller than a man. The stalks are for cloth, the ripe tops for smoking.", grow: 9, get: 0, soil: -.12, poor: .55, ware: { hemp: 9, tops: 3 } },
  flax: { name: "Flax", say: "Blue flowers for a week in summer. Pulled up by the roots, soaked, and spun into linen thread.", grow: 7, get: 0, soil: -.14, poor: .60, ware: { flax: 8 } },
  rest: { name: "Rest", say: "Nothing is sown. Sheep graze it, and it grows rich again.", grow: 6, get: 0, soil: .5, poor: 0 },
};
/* seconds for one tile, one pair of hands, and how many go out to it */
export const TAKES = { plough: 3.2, sow: 1.5, reap: 2.8 }, SEND = { plough: (n) => 1 + (n > 45) + (n > 110), sow: (n) => 1 + (n > 30) + (n > 80), reap: (n) => clamp(Math.ceil(n / 6), 1, 7) };
export const STAGES = ["Just up", "Green", "Tall", "In ear", "Ripe"], STAGE = (crop, s) => (crop === "hemp" ? ["Just up", "First fans", "Shoulder high", "In bud", "Ripe, and it smells"] : crop === "flax" ? ["Just up", "Green", "Knee high", "In flower", "Ripe, and golden"] : STAGES)[s];
/* the bare ground: turned, sown, green under a crop, thick green, gold, cut, and grown over */
export const GROUND = { turned: 0, sown: 1, thin: 2, green: 3, gold: 4, stubble: 5, rest: 6 };
/* tiles that touch are one field */
export function patches(tiles) { const left = new Map(tiles.map((t) => [K(t[0], t[1]), t])), out = []; while (left.size) { const [k0, t0] = left.entries().next().value, Q = [t0], P = []; left.delete(k0); while (Q.length) { const t = Q.pop(); P.push(t); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = K(t[0] + a, t[1] + b), n = left.get(k); if (n) { left.delete(k); Q.push(n); } } } P.sort((a, b) => a[1] - b[1] || a[0] - b[0]); out.push(P); } return out; }
/* the order it is worked in, n abreast: up one strip and down the next, with a turn at each end. dir 0: the furrows run along x, 1: along y. Each step: where the line of them is, and which tiles it does */
export function strips(tiles, dir, n) {
  const rows = [...new Set(tiles.map((t) => t[1 - dir]))].sort((a, b) => a - b), at = new Map(rows.map((r, i) => [r, i])), B = []; for (const t of tiles) { const b = Math.floor(at.get(t[1 - dir]) / n); (B[b] = B[b] || new Map()); const a = t[dir]; if (!B[b].has(a)) B[b].set(a, []); B[b].get(a).push(t); }
  const S = []; let sum = 0, last = null; B.forEach((m, b) => { const s = b % 2 ? -1 : 1, A = [...m.keys()].sort((p, q) => (p - q) * s), R = rows.slice(b * n, b * n + n); if (last) { S.push({ turn: 1, at: sum, w: .9, s, R, from: last, a: A[0] }); sum += .9; } for (const a of A) { const T = m.get(a); S.push({ at: sum, w: T.length, s, R, a, T }); sum += T.length; } last = { R, a: A[A.length - 1], s }; }); return { S, W: sum };
}

export class Fields {
  constructor(R, save) { this.R = R; this.L = []; this.of = new Map(); this.kept = new Map(); if (Array.isArray(save)) for (const q of save) if (Array.isArray(q) && typeof q[0] === "string" && CROPS[q[1]]) this.kept.set(q[0], q); this.fresh = !!save; R.fields = this; this.look(); }
  /* which tiles are fields now, and which field each belongs to. A field that grew, shrank or fell in two is still the field it was */
  look() {
    const T = this.R.w.town().filter((b) => b.type === "farm").map((b) => [b.x, b.y, b.level || 1, b]), sig = T.map((t) => t.slice(0, 3).join()).join(";"); if (sig === this.sig) return; this.sig = sig; const old = this.of, used = new Set(), L = []; this.of = new Map();
    for (const P of patches(T).sort((a, b) => b.length - a.length)) {
      const n = new Map(); let rec = null; for (const t of P) { const k = K(t[0], t[1]), o = old.get(k); if (o) n.set(o, (n.get(o) || 0) + 1); if (!rec && this.kept.has(k)) rec = this.kept.get(k); } const from = [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; let f;
      if (from) { f = used.has(from) ? { ...from } : from; if (f.ph === "plough" || f.ph === "sow" || f.ph === "reap") f.t *= P.length / from.tiles.length; } else if (rec) { const [, crop, want, turn, ph, t, soil, was, last] = rec; f = { crop, want: CROPS[want] ? want : "wheat", turn: !!turn, ph: TAKES[ph] || ph === "grow" || ph === "rest" ? ph : "plough", t: +t || 0, soil: clamp(+soil || 0, 0, 1), was: was | 0, last: CROPS[last] ? last : "" }; }
      else { const h = Math.abs(Math.sin(P[0][0] * 12.9898 + P[0][1] * 78.233) * 43758.5453) % 1, old1 = !this.fresh; /* fields that stood before there were crops are in the middle of their year; a new one starts with the plough */ f = { crop: old1 ? ["wheat", "rye", "barley", "beans", "oats"][Math.floor(h * 5)] : "wheat", want: "wheat", turn: true, ph: old1 ? "grow" : "plough", t: old1 ? h * 5 : 0, soil: .8, was: GROUND.rest, last: "" }; if (old1) f.want = CROPS[f.crop].soil < 0 ? f.crop : "wheat"; }
      const xs = P.map((t) => t[0]), ys = P.map((t) => t[1]), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...ys) - Math.min(...ys); f.tiles = P; f.b = P[0][3]; f.id = K(P[0][0], P[0][1]); f.dir = d > w ? 1 : 0; f.x0 = Math.min(...xs); f.y0 = Math.min(...ys); f.w = w + 1; f.d = d + 1; f.lv = P.reduce((a, t) => a + t[2], 0) / P.length; f.plan = null; used.add(f); L.push(f); for (const t of P) this.of.set(K(t[0], t[1]), f);
    }
    this.fresh = true; this.kept.clear(); this.L = L; this.ver = (this.ver || 0) + 1;
  }
  at(x, y) { return this.of.get(K(x, y)) || null; }
  /* the shape of it, as a plan (plan.js), for the line of lime round it */
  shape(f) { const g = Array.from({ length: f.d }, () => new Array(f.w).fill(0)); for (const [x, y] of f.tiles) g[y - f.y0][x - f.x0] = 1; return g.map((r) => r.join("")).join("/"); }
  crew(f) { return TAKES[f.ph] ? SEND[f.ph](f.tiles.length) : 0; }
  plan(f) { const n = this.crew(f); if (!n) return null; const k = f.ph + n + f.dir; if (!f.plan || f.plan.k !== k) f.plan = { k, n, ...strips(f.tiles, f.dir, n) }; return f.plan; }
  /* the step they are at, and how much of it is done */
  now(f) { const p = this.plan(f); if (!p) return null; if (f.i === undefined || !p.S[f.i] || p.S[f.i].at > f.t) f.i = 0; while (f.i < p.S.length - 1 && p.S[f.i].at + p.S[f.i].w <= f.t) f.i++; const s = p.S[f.i]; return { p, s, i: f.i, k: clamp((f.t - s.at) / s.w, 0, 1) }; }
  /* is that tile done in this round of work: 0, 1, or between while they are at it */
  done(f, t) { const n = this.now(f); if (!n) return 0; if (!f.plan.rank) { f.plan.rank = new Map(); f.plan.S.forEach((s, i) => { if (s.T) for (const q of s.T) f.plan.rank.set(K(q[0], q[1]), i); }); } const i = f.plan.rank.get(K(t[0], t[1])); return i < n.i ? 1 : i > n.i ? 0 : n.k; }
  stage(f) { return f.ph === "grow" ? Math.min(4, Math.floor(f.t / CROPS[f.crop].grow * 5)) : f.ph === "reap" ? 4 : -1; }
  ground(f, t) { const G = GROUND; if (f.ph === "rest") return G.rest; const leafy = f.crop === "beans" || f.crop === "greens" || f.crop === "hemp"; if (f.ph === "grow") return f.crop === "greens" ? this.stage(f) ? G.thin : G.sown : [G.sown, G.thin, G.green, G.green, leafy ? G.green : G.gold][this.stage(f)]; const d = this.done(f, t) >= 1; return f.ph === "plough" ? d ? G.turned : f.was : f.ph === "sow" ? d ? G.sown : G.turned : d ? leafy ? G.sown : G.stubble : f.crop === "greens" ? G.thin : leafy ? G.green : G.gold; }
  /* food from one tile, at this soil */
  yield(f, soil = f.soil, crop = f.crop) { const c = CROPS[crop]; return c.get * (c.poor + (1 - c.poor) * soil) * (1 + .25 * (f.lv - 1)); }
  /* what comes after this harvest: his crop, then beans to mend the soil; and when it is worn out it rests */
  after(f) { if (!f.turn || f.want === "rest") return f.want; if (f.soil < .4) return "rest"; return CROPS[f.want].soil < 0 && f.crop === f.want ? "beans" : f.want; }
  /* one round of a crop, from plough to stubble, in minutes */
  round(f, crop = f.crop) { const n = f.tiles.length, k = Math.max(.25, this.R.work || 0); return CROPS[crop].grow + (crop === "rest" ? 0 : ["plough", "sow", "reap"].reduce((a, p) => a + n * TAKES[p] / SEND[p](n), 0) / 60 / k); }
  /* food a minute from a whole field, taken over the years it will go through; so the number on top doesn't jump about */
  rate(f) { const key = [f.want, f.turn ? 1 : f.soil.toFixed(1), f.tiles.length, f.lv.toFixed(1), (this.R.work || 0).toFixed(1)].join(); if (f.rk === key) return f.rv; const q = { ...f, crop: f.want, soil: f.turn ? .8 : f.soil }; let food = 0, min = 0; for (let i = 0; i < (f.turn ? 14 : 1); i++) { food += this.yield(q) * q.tiles.length; min += this.round(q); q.soil = clamp(q.soil + CROPS[q.crop].soil, 0, 1); q.crop = this.after(q); } f.rk = key; f.rv = food / min; return f.rv; }
  /* how long until the next food, and how much it will be. null: none from this one */
  next(f) { if (f.crop === "rest") return null; const n = f.tiles.length, k = Math.max(.25, this.R.work || 0), left = (p, t) => { const m = SEND[p](n); return Math.max(0, (n - t) * TAKES[p] / m / 60 / k); }, c = CROPS[f.crop], o = ["plough", "sow", "grow", "reap"].indexOf(f.ph); const mins = (o < 1 ? left("plough", f.t) : 0) + (o < 2 ? left("sow", o === 1 ? f.t : 0) : 0) + (o < 3 ? c.grow - (o === 2 ? f.t : 0) : 0); return { mins, food: Math.round(this.yield(f) * n) }; }
  /* he chooses. If hardly anything has come up it is done at once, or else after the harvest; and he can have it ploughed in */
  choose(f, crop, now) { f.want = crop; f.rk = null; if (f.crop === crop) return true; const young = f.ph === "plough" || f.ph === "sow" || f.ph === "rest" || f.ph === "grow" && f.t < CROPS[f.crop].grow * .1; if (!young && !now) return false; this.start(f, crop); return true; }
  start(f, crop) { const g = f.ph === "plough" ? f.was : f.ph === "sow" ? GROUND.turned : this.ground(f, f.tiles[0]); if (crop === "rest") { f.crop = crop; f.ph = "rest"; f.t = 0; f.was = GROUND.rest; } else if (f.ph === "plough" || f.ph === "sow") { f.crop = crop; } else { f.crop = crop; f.was = g; f.ph = "plough"; f.t = 0; } f.i = 0; f.plan = null; }
  /* where its harvest is stacked: the tile nearest a store */
  yard(f) { const v = this.R.ver || 0; if (f.yd && f.yv === v && f.yn === f.tiles.length) return f.yd; const H = this.R.haul, m = f.tiles[f.tiles.length >> 1], d = H ? H.depot(CROPS[f.crop].ware ? Object.keys(CROPS[f.crop].ware)[0] : "food", m[0] + .5, m[1] + .5, true) : [m[0], m[1]]; let best = m, bd = 1e9; for (const t of f.tiles) { const q = Math.hypot(t[0] + .5 - d[0], t[1] + .5 - d[1]); if (q < bd) { bd = q; best = t; } } f.yv = v; f.yn = f.tiles.length; f.yd = [best[0] + .5, best[1] + .5]; return f.yd; }
  /* true when winter frost halts outdoor sowing, ploughing, and crop growth */
  isWinter() { const c = this.R.hearths ? this.R.hearths.chill() : (this.R.chill || 0); return c >= .85; }
  seasonStatus() {
    const winter = this.isWinter(), dormantFields = this.L.filter((f) => f.dormant).length;
    return { winter, dormantFields, activeFields: this.L.length - dormantFields, greenhouses: (this.R.has && this.R.has.greenhouse) || 0, storedFood: Math.round((this.R.res && this.R.res.food) || 0) };
  }
  /* secs of the town's time. A tile that is reaped is food at the edge of the field */
  step(secs, one) {
    const k = Math.max(.25, Math.min(1, this.R.work || 0)), winter = this.isWinter(); for (const f of one ? [one] : this.L) {
      if (winter && f.ph !== "reap" && f.ph !== "rest") { f.dormant = true; continue; }
      f.dormant = false; const n = f.tiles.length; if (f.ph === "grow" || f.ph === "rest") { /* rain brings it on by a third */ f.t += secs / 60 * (f.ph === "grow" && !this.quiet ? 1 + .34 * (this.R.rain || 0) : 1); if (f.t < CROPS[f.crop].grow) continue; if (f.ph === "grow") { f.ph = "reap"; f.t = 0; f.i = 0; f.plan = null; if (!this.quiet) this.R.say("ripe", { x: f.tiles[0][0], y: f.tiles[0][1], crop: f.crop }); } else { f.soil = clamp(f.soil + CROPS.rest.soil, 0, 1); f.crop = f.want === "rest" ? "rest" : f.want; if (f.want === "rest") { f.t = 0; continue; } f.was = GROUND.rest; f.ph = "plough"; f.t = 0; f.i = 0; f.plan = null; } continue; }
      const p=this.plan(f), t0=f.t;
      let next=Math.min(p.W,t0+secs*k*p.n/TAKES[f.ph]);
      if(f.ph==="reap" && !this.quiet && !this.R.instant){
        // Leave the uncut part of the strip standing while the rack is full.
        const y=this.R.yards?.get("field|"+f.id), ware=CROPS[f.crop].ware;
        const per=ware ? Object.values(this.wares(f)).reduce((a,b)=>a+b,0) : this.yield(f);
        if(y && per>0) next=Math.min(next,t0+fieldRoom(y)*p.W/(n*per));
        const tiles=(next-t0)*n/p.W;
        if(ware)this.bale(f,tiles);else this.pile(f,tiles*per);
      }
      f.t=next; if (f.t < p.W - 1e-6) continue; f.t = 0; f.i = 0; f.plan = null;
      if (f.ph === "plough") f.ph = "sow"; else if (f.ph === "sow") f.ph = "grow"; else { const got = Math.round(CROPS[f.crop].ware ? Object.values(this.wares(f))[0] * n : this.yield(f) * n); f.last = f.crop; f.soil = clamp(f.soil + CROPS[f.crop].soil, 0, 1); const c = this.after(f); if (!this.quiet) this.R.say("reaped", { x: f.tiles[0][0], y: f.tiles[0][1], crop: f.crop, n: got }); f.crop = c; f.was = GROUND.stubble; f.ph = c === "rest" ? "rest" : "plough"; } }
  }
  /* what is cut is stacked at the edge of the field, by kind, until somebody carries it home (realm.js, places; haul.js) */
  pile(f, n) { const y = this.R.yards && this.R.yards.get("field|" + f.id); if (this.R.instant || !(n > 0) || !y) return; y.goods.food = (y.goods.food || 0) + n; y.kinds[f.crop] = (y.kinds[f.crop] || 0) + n; }
  /* what an absence brought in, shared among the crops the field goes through as it turns, and not all called by what happens to stand there now */
  share(f) { const q = { ...f, crop: f.want, soil: f.turn ? .8 : f.soil }, o = {}; let all = 0; for (let i = 0; i < (f.turn ? 14 : 1); i++) { const n = this.yield(q); if (n > 0) { o[q.crop] = (o[q.crop] || 0) + n; all += n; } q.soil = clamp(q.soil + CROPS[q.crop].soil, 0, 1); q.crop = this.after(q); } for (const k in o) o[k] /= all; return o; }
  heap(f, n) { const y = this.R.yards && this.R.yards.get("field|" + f.id); if (this.R.instant || !(n > 0) || !y) return; n=Math.min(n,fieldRoom(y)); const S = this.share(f); for (const k in S) { y.goods.food = (y.goods.food || 0) + n * S[k]; y.kinds[k] = (y.kinds[k] || 0) + n * S[k]; } }
  /* what is not for eating: so much of each from one tile, at this soil */
  wares(f) { const c = CROPS[f.crop], k = (c.poor + (1 - c.poor) * f.soil) * (1 + .25 * (f.lv - 1)), o = {}; for (const g in c.ware) o[g] = c.ware[g] * k; return o; }
  bale(f, tiles) { const y = this.R.yards && this.R.yards.get("field|" + f.id); if (this.R.instant || !(tiles > 0) || !y) return; const w = this.wares(f); tiles=Math.min(tiles,fieldRoom(y)/Object.values(w).reduce((a,b)=>a+b,0)); for (const g in w) y.goods[g] = (y.goods[g] || 0) + w[g] * tiles; }
  /* while he was away: they worked on, and what was brought in is counted at the town's half pace (realm.js, away). Nothing is lost and nothing rots */
  away(mins) { for (const f of this.L) { if (CROPS[f.want].ware && f.crop === f.want) this.bale(f, f.tiles.length * mins / this.round(f) * .8); else this.heap(f, this.rate(f) * mins); let m = mins; for (let i = 0; i < 40 && m > 0; i++) { const all = f.ph === "grow" || f.ph === "rest" ? CROPS[f.crop].grow - f.t : (this.plan(f).W - f.t) * TAKES[f.ph] / this.crew(f) / 60 / Math.max(.25, this.R.work || 0); if (all > m) { f.t += f.ph === "grow" || f.ph === "rest" ? m : m * 60 * Math.max(.25, this.R.work || 0) * this.crew(f) / TAKES[f.ph]; break; } m -= all; this.quiet = true; this.step(all * 60 + .01, f); this.quiet = false; } } }
  save() { const r = (v) => Math.round(v * 1000) / 1000; return this.L.map((f) => [f.id, f.crop, f.want, f.turn ? 1 : 0, f.ph, r(f.t), r(f.soil), f.was, f.last || ""]); }
}

// Only actual edible crops may label a mixed field load. Cap all labels
// against the one food quantity, including on older or damaged saves.
export function cropShares(kinds, amount, take = false) {
  let left = Number.isFinite(amount) ? amount : 0;
  const picked = {};
  if (!kinds || !(left > 0)) return picked;
  for (const k of Object.keys(kinds).sort((a,b) => kinds[b]-kinds[a])) {
    if (!Object.hasOwn(CROPS,k) || !CROPS[k].get || !Number.isFinite(kinds[k])) continue;
    const q = Math.min(left, kinds[k]);
    if (!(q > 0)) continue;
    picked[k] = q;
    left -= q;
    if (take) {
      kinds[k] -= q;
      if (kinds[k] < 1e-8) delete kinds[k];
    }
    if (left <= 0) break;
  }
  return picked;
}

export function addCrops(to, kinds, amount) {
  for (const [k,q] of Object.entries(cropShares(kinds,amount))) to[k]=(to[k]||0)+q;
}

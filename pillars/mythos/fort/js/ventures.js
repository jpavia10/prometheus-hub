/* Caravans Joseph sends himself (23 Dec 2026: escorts "aren't mandatory, but if you're sending out 10,000 gold, maybe you'll want to add them, because something could happen. But generally speaking, I'm sending 100 wood,
   low risk, so probably I'm not going to send one with that. But there needs to be some sort of incentive").
   Three reasons to send one: sell what he has, buy what they make, or give gold so their town grows and its tribute with it for good. It is loaded at the end of his road by his own carriers (haul.js), goes the real
   road in real time, trades, and comes home. What bandits make of it follows from what is on it and who walks beside it. Beaten bandits leave what they had, a guard learns from every fight, and a road they were
   beaten on is quiet for two days, which its town thanks him for. Nobody dies out there: a guard who is hurt comes home to the healer. No drawing here; caravan.js shows them. */
import { sum, GOODS, WOOD } from "./goods.js"; import { PACE, HOLD, UNLOAD, GAP, EVERY } from "./journeys.js"; import { U, WORTH } from "./realm.js"; import { BETTER, gradeOf, learn } from "./veterans.js";
/* gold on one cart; how long a fight lasts and a stay in their town; how long a road stays quiet; and how fast a town gets over having had too much of something */
export const PURSE = 2000, FIGHT = 45e3, STAY = 9e4, QUIET = 48 * 3600e3, FADE = 36 * 3600e3, KINDS = ["sell", "buy", "give"], SELLS = ["wood", "stone", "iron", "food"];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, made = (due, r) => (r === "wood" ? WOOD.reduce((a, g) => a + (due[g] || 0), 0) : due[r] || 0), heavy = (g) => (g === "gold" ? HOLD / PURSE : 1);
/* what one of them is worth beside a cart: a bandit is 1 */
const raw = (k) => Math.sqrt(k.dmg / k.cd * k.hp * (1 + k.arm * .15)), ONE = raw(U.raider); export const might = (u, xp = 0) => (U[u].art ? .15 : raw(U[u]) / ONE) * BETTER[gradeOf(xp)];
export const strength = (men) => men.reduce((a, m) => a + might(m.u, m.xp) * clamp(.3 + .7 * m.hp / m.max, .3, 1), 0);
/* ---- the danger ---- the chance that they try it, how many they are, and how likely they are to be beaten. worth: in gold; S: the guards' strength */
export const danger = (worth, S = 0, quiet = false) => { const w = Math.pow(Math.max(0, worth) / (1 + .35 * S), 1.3), k = Math.pow(400, 1.3); return .9 * w / (w + k) * (quiet ? .35 : 1); };
export const band = (worth) => clamp(Math.round(2 + Math.sqrt(worth) / 9), 2, 12), beaten = (S, n) => { const x = Math.pow(S / n, 3); return S <= 0 ? 0 : x / (x + .6); };
/* what a cart can take */ export const carts = (goods) => Math.ceil(GOODS.reduce((a, g) => a + (goods[g] || 0) * heavy(g), 0) / HOLD - .001);
export function pack(goods, n = 0) { const L = []; let c = null, room = 0; for (const g of GOODS) { let k = goods[g] || 0; while (k > .5) { if (room < .5) { L.push(c = {}); room = HOLD; } const m = Math.min(k, room / heavy(g)); c[g] = Math.round((c[g] || 0) + m); room -= m * heavy(g); k -= m; } } while (L.length < n) L.push({}); return L; }
/* gold a town has had, to how much more it sends: 500 a quarter more, 10,000 a little over twice as much */
export const growth = (given = 0) => 1 + .25 * Math.log2(1 + given / 500);
const slim = (m) => [m.id, m.u, Math.round(m.hp * 10) / 10, m.max, Math.round((m.xp || 0) * 100) / 100, m.band | 0, m.sd, Math.round((m.hx ?? m.x) * 100) / 100, Math.round((m.hy ?? m.y) * 100) / 100];
const fat = (a) => (Array.isArray(a) && U[a[1]] && !U[a[1]].foe && a.every((v, i) => i === 1 || Number.isFinite(v)) ? { id: a[0], u: a[1], hp: clamp(a[2], 1, a[3]), max: a[3], xp: a[4], band: a[5], sd: a[6], hx: a[7], hy: a[8], side: 0, away: 1 } : null);
/* those who were out when he last looked: they still eat, and nobody mourns them */ export const abroad = (save) => Object.values(save && save.runs || {}).flatMap((r) => (Array.isArray(r.far) ? r.far.map(fat).filter(Boolean) : []));
const neat = (o) => { const q = {}; for (const g of GOODS) if (o && +o[g] > 0) q[g] = Math.round(+o[g] * 100) / 100; return q; };

export class Ventures {
  /* o: { quay(owner) → [x, y], landed(cart, i, town), rnd } */
  constructor(J, R, o, save, now = Date.now()) {
    this.J = J; this.R = R; Object.assign(this, { quay: () => [0, 0], landed: () => {}, rnd: Math.random }, o); this.runs = {}; this.given = {}; this.sold = {}; this.calm = {}; this.news = []; this.n = 0; R.far = []; const S = save && typeof save === "object" ? save : {};
    for (const t of J.towns) { const q = t.owner; if (S.given && S.given[q] > 0) this.given[q] = +S.given[q]; if (S.calm && S.calm[q] > now) this.calm[q] = +S.calm[q]; if (S.sold && S.sold[q] && typeof S.sold[q] === "object") { const e = this.sold[q] = {}; for (const r of SELLS) if (Array.isArray(S.sold[q][r]) && S.sold[q][r].every(Number.isFinite)) e[r] = S.sold[q][r].slice(0, 2); } const r = S.runs && S.runs[q]; if (r && KINDS.includes(r.kind) && ["load", "go"].includes(r.st)) this.runs[q] = this.wake(q, r); this.tell(t); } this.muster();
  }
  wake(owner, r) { const v = { owner, kind: r.kind, st: r.st, want: neat(r.want), out: neat(r.out), back: neat(r.back), men: (r.men || []).filter(Number.isInteger), far: (r.far || []).map(fat).filter(Boolean), at: +r.at || 0, extra: +r.extra || 0, off: r.off | 0, k: r.k | 0, worth: +r.worth || 0, hit: r.hit && Number.isFinite(r.hit.f) ? { ...r.hit } : null, did: r.did && typeof r.did === "object" ? { ...r.did } : {}, sum: r.sum && typeof r.sum === "object" ? r.sum : {} }; if (v.st === "load") this.order(v, neat(r.got)); return v; }
  /* a town that was given gold sends more, and one more tenth while its road is quiet */
  tell(t) { t.more = growth(this.given[t.owner]) * (this.calm[t.owner] > Date.now() ? 1.1 : 1); }
  town(owner) { return this.J.towns.find((t) => t.owner === owner); }
  muster() { this.R.far = Object.values(this.runs).flatMap((r) => r.far); }

  /* ---- prices ---- in gold for one. They pay well for what they lack and little for what they make; the more they have had of it lately, the less */
  had(owner, r, now = Date.now()) { const e = this.sold[owner] && this.sold[owner][r]; return e ? e[0] * Math.pow(.5, Math.max(0, now - e[1]) / FADE) : 0; }
  pays(owner, r, n = 0, now) { const t = this.town(owner), a = this.had(owner, r, now); return WORTH[r] * (1.9 - .7 * Math.min(1, made(t.due, r) / 200)) / (1 + (a + n / 2) / 1600); }
  asks(owner, r) { const m = made(this.town(owner).due, r); return m ? WORTH[r] * (1.12 - .24 * Math.min(1, m / 200)) : 0; }
  /* what comes of it, before he decides. goods: { wood, stone, iron, food } to sell or to buy, or { gold } to give. men: soldiers */
  offer(owner, kind, goods, men = [], now = Date.now()) {
    const t = this.town(owner), G = Object.fromEntries(Object.entries(goods).filter(([, n]) => n > 0)); let get = {}, cost = {}, worth = 0, n = 0; if (kind === "give") { cost = { gold: G.gold || 0 }; worth = cost.gold; n = carts(cost); } else if (kind === "buy") { let g = 0; for (const r in G) if (r !== "gold") { const a = this.asks(owner, r); if (a) { get[r] = G[r]; g += G[r] * a; } } worth = Math.ceil(g); cost = worth ? { gold: worth } : {}; n = Math.max(carts(get.wood ? { ...get, logs: get.wood } : get), carts(cost)); } else { for (const r in G) if (r !== "gold") { cost[r] = G[r]; worth += G[r] * this.pays(owner, r, G[r], now); } worth = Math.floor(worth); get = worth ? { gold: worth } : {}; n = Math.max(1, Math.ceil(sum(cost) / HOLD - .001)); }
    const S = strength(men), quiet = this.calm[owner] > now || this.R.lull > this.R.t || !!this.R.pact && this.R.pact.still(), p = this.R.peace ? 0 : danger(worth, S, quiet), b = band(worth), win = beaten(S, b), more = growth((this.given[owner] || 0) + (kind === "give" ? worth : 0)); return { owner, kind, cost, get, worth, carts: worth ? Math.max(1, n) : 0, p, band: b, win, risk: p * (1 - win), take: Math.round(worth * (men.length ? .25 : .34)), quiet, now: growth(this.given[owner]), more, ms: 2 * this.long(owner, n) + STAY + n * UNLOAD };
  }
  len(owner, n) { return Math.max(8, this.town(owner).far - (n + 2) * GAP); }
  long(owner, n) { return this.len(owner, n) / PACE * 1e3; }

  /* ---- sending one ---- returns what stood in the way, or nothing */
  send(owner, kind, goods, ids = [], now = Date.now()) {
    const R = this.R, t = this.town(owner); if (!t) return "Nobody there to send it to."; if (R.free) return "While you build without limits there is nothing to trade for."; if (this.runs[owner]) return `You already have a caravan with ${t.name}.`; const men = ids.map((i) => R.by(i)).filter((m) => m && !m.side && m.hp > 0 && !m.inn), o = this.offer(owner, kind, goods, men, now); if (!o.worth) return "Put something on the carts first."; const s = R.short(o.cost); if (s) return `You need ${s.n.toLocaleString("en-US")} more ${s.r}.`;
    if (!R.pay(o.cost)) return "Your stores don't hold that."; const want = neat(R.spent || o.cost); const v = this.runs[owner] = { owner, kind, st: "load", want, out: {}, back: {}, men: men.map((m) => m.id), far: [], at: 0, extra: 0, off: 0, k: ++this.n, worth: o.worth, hit: null, did: {}, sum: { ...(kind === "buy" ? { get: { ...o.get } } : {}) } }; this.order(v, {}); const q = this.quay(owner); men.forEach((m, i) => { m.hx = m.x; m.hy = m.y; m.beat = null; m.post = null; R.go && R.go(m, q[0] + .5 - (i % 3) * .4, q[1] + .5 + Math.floor(i / 3) * .4); }); R.deeds = (R.deeds || 0) + 1; return "";
  }
  /* what is to be fetched to the end of the road: the carriers see it as one more place that needs things (haul.js) */
  order(v, got) { const H = this.R.haul, q = this.quay(v.owner); if (!H) return; H.loads["v:" + v.owner] = { load: 1, need: { ...v.want }, got: { ...got }, yard: [q[0], q[1], 0, 0], t: 0, T: 1, x: q[0], y: q[1] }; v.wait = 0; }
  job(v) { const H = this.R.haul; return H && H.loads["v:" + v.owner]; }
  /* called off while it is still being loaded: everything goes back */
  stop(owner) { const v = this.runs[owner], H = this.R.haul; if (!v || v.st !== "load") return false; if (H) { const w = this.job(v); H.drop("v:" + owner, w); delete H.loads["v:" + owner]; } for (const i of v.men) { const m = this.R.by(i); if (m && m.hx !== undefined && this.R.go) this.R.go(m, m.hx, m.hy); } delete this.runs[owner]; return true; }
  /* off they go */
  leave(v, now) {
    const R = this.R, H = R.haul; if (H) delete H.loads["v:" + v.owner]; v.out = { ...v.want }; v.far = []; for (const i of v.men) { const m = R.by(i); if (!m || m.hp <= 0 || m.inn) continue; v.far.push(fat(slim(m))); } const gone = new Set(v.far.map((m) => m.id)); R.men = R.men.filter((m) => !gone.has(m.id)); v.men = []; v.st = "go"; v.at = now; this.muster(); const S = strength(v.far), n = band(v.worth), p = R.peace ? 0 : danger(v.worth, S, this.calm[v.owner] > now || R.lull > R.t || !!R.pact && R.pact.still()), L = this.long(v.owner, this.size(v));
    if (this.rnd() < p) { const won = this.rnd() < beaten(S, n), home = v.kind !== "give" && this.rnd() < .5; v.hit = { f: .3 + this.rnd() * .45, home: home ? 1 : 0, n, won: won ? 1 : 0, S: Math.round(S * 100) / 100 }; } /* it doesn't come home into the middle of their tribute being unloaded there */ const r = this.J.runs[v.owner], end = () => now + 2 * L + (v.hit ? FIGHT : 0) + STAY + v.extra, mine = this.size(v) * UNLOAD + 3e4; for (let g = 0; r && g < 4; g++) { const at = r.at + Math.max(0, Math.round((end() - r.at) / EVERY)) * EVERY, busy = 12 * UNLOAD + 6e4; if (end() + mine > at - 4e4 && end() < at + busy) v.extra += at + busy - end(); else break; } this.news.push({ type: "left", owner: v.owner });
  }
  size(v) { return Math.max(1, v.st === "load" ? carts(v.want) : v.did.size || 0, v.kind === "buy" ? carts(this.goods(v.sum.get)) : 0, carts(v.want)); }
  goods(o = {}) { const q = { ...o }; if (q.wood) { q.logs = (q.logs || 0) + q.wood; delete q.wood; } return q; }
  /* the hours of a journey that has set out */
  times(v) { const L = this.long(v.owner, this.size(v)), h = v.hit, out = h && !h.home, there = v.at + L + (out ? FIGHT : 0), leave = there + STAY + v.extra, home = leave + L + (h && h.home ? FIGHT : 0), fight = !h ? 0 : h.home ? leave + (1 - h.f) * L : v.at + h.f * L; return { L, there, leave, home, fight, end: home + Math.max(1, carts(this.goods(v.back))) * UNLOAD }; }
  rob(o, k) { const lost = {}; for (const g in o) { const n = Math.floor(o[g] * k); if (n > 0) { lost[g] = n; o[g] -= n; } } return lost; }
  /* how it went, once it is over */
  settle(v, now) {
    const h = v.hit; v.did.fought = 1; const cargo = h.home ? v.back : v.out, healer = v.far.some((m) => U[m.u].art) ? .5 : 1; h.hurt = 0; for (const m of v.far) { const k = (h.won ? .34 * h.n / Math.max(.5, h.S) : .62) * (.5 + this.rnd()) * healer; if (k > .04) { m.hp = Math.max(m.max * .15, m.hp - m.max * clamp(k, 0, .85)); if (m.hp < m.max * .7) h.hurt++; } if (learn(m, 1)) h.better = (h.better || 0) + 1; }
    if (h.won) { h.loot = { iron: h.n * 12, gold: Math.round(h.n * 7 + v.worth * .05) }; if (h.home) for (const g in h.loot) v.back[g] = (v.back[g] || 0) + h.loot[g]; this.calm[v.owner] = now + QUIET; const t = this.town(v.owner); this.tell(t); } else { h.lost = this.rob(cargo, v.far.length ? .25 : .34); if (this.R.lair && !(this.R.pact && this.R.pact.still())) this.R.lair.add(h.lost); } this.news.push({ type: h.won ? "beaten" : "robbed", owner: v.owner, hit: h });
  }
  /* they are in the town: what was brought changes hands */
  deal(v, now) { v.did.dealt = 1; const o = v.owner, t = this.town(o); v.did.size = this.size(v); if (v.kind === "sell") { let g = 0; const part = {}; for (const k in v.out) { const r = WOOD.includes(k) ? "wood" : k; part[r] = (part[r] || 0) + v.out[k]; } for (const r in part) { g += part[r] * this.pays(o, r, part[r], now); const e = this.sold[o] = this.sold[o] || {}; e[r] = [this.had(o, r, now) + part[r], now]; } v.back = { gold: Math.floor(g) }; } else if (v.kind === "buy") { const k = Math.min(1, (v.out.gold || 0) / Math.max(1, v.worth)), q = this.goods(v.sum.get); v.back = {}; for (const g in q) v.back[g] = Math.floor(q[g] * k); } else { this.given[o] = (this.given[o] || 0) + (v.out.gold || 0); this.tell(t); v.sum.gave = v.out.gold || 0; v.sum.more = growth(this.given[o]); v.back = {}; } if (v.hit && v.hit.won && !v.hit.home) for (const g in v.hit.loot) v.back[g] = (v.back[g] || 0) + v.hit.loot[g]; v.out = {}; this.news.push({ type: "dealt", owner: o, kind: v.kind }); }
  tick(now = Date.now(), away = false) {
    for (const t of this.J.towns) if (this.calm[t.owner] && this.calm[t.owner] < now) { delete this.calm[t.owner]; this.tell(t); } for (const v of Object.values(this.runs)) {
      if (v.st === "load") { const w = this.job(v), full = !w || this.R.instant || GOODS.every((g) => (w.got[g] || 0) >= (w.need[g] || 0) - .01); if (!full) { v.wait = 0; continue; } const q = this.quay(v.owner), men = v.men.map((i) => this.R.by(i)).filter((m) => m && m.hp > 0 && !m.inn); v.wait = v.wait || now; if (!away && men.some((m) => Math.hypot(m.x - q[0], m.y - q[1]) > 3) && now - v.wait < 9e4) continue; this.leave(v, now); continue; }
      const T = this.times(v), h = v.hit; if (h && !v.did.met && now >= T.fight) { v.did.met = 1; if (now < T.fight + FIGHT) this.news.push({ type: "met", owner: v.owner, hit: h }); } if (h && !h.home && !v.did.fought && now >= T.fight + FIGHT) this.settle(v, T.fight + FIGHT); if (!v.did.dealt && now >= T.there + STAY / 2) this.deal(v, T.there + STAY / 2); if (h && h.home && v.did.dealt && !v.did.fought && now >= T.fight + FIGHT) this.settle(v, T.fight + FIGHT); if (!v.did.dealt || h && !v.did.fought || now < T.home) continue;
      const L = pack(this.goods(v.back)), due = Math.min(L.length, Math.floor((now - T.home) / UNLOAD)); while (v.off < due) { const c = L[v.off++]; this.landed(c, v.off - 1, this.town(v.owner), away || now - T.home > L.length * UNLOAD + 6e4); } if (v.off < L.length) continue; this.home(v, away);
    }
  }
  /* back where he was standing when he was called */
  home(v, away) { const R = this.R, q = this.quay(v.owner); delete this.runs[v.owner]; this.muster(); v.far.forEach((m, i) => { const k = U[m.u]; m = { ...m, away: undefined, x: q[0] + .3 * (i % 3), y: q[1] + .3 * Math.floor(i / 3), yaw: 0, st: "stand", ph: 0, v: k.v, path: null, pi: 0, cd: .5, aim: 0, up: 0 }; m.px = m.x; m.py = m.y; if (away) { m.x = m.hx; m.y = m.hy; } R.men.push(m); if (!away && R.go && Number.isFinite(m.hx)) R.go(m, m.hx, m.hy); }); R.idx = null; this.news.push({ type: "home", owner: v.owner, run: v, away }); }
  /* where they are now, as journeys.js tells it: st "load", "go", "met", "there", "home", "unload"; s from the end of his road to the first cart; full: what is on them is to be seen */
  list(now = Date.now()) {
    return Object.values(this.runs).map((v) => { const t = this.town(v.owner), n = this.size(v), o = { key: "mine:" + v.owner, mine: true, owner: v.owner, name: t.name, kind: v.kind, k: v.k, off: v.off, guards: v.far, run: v, full: true }; if (v.st === "load") { const w = this.job(v); return { ...o, st: "load", s: 0, way: -1, carts: pack(w ? w.got : {}, n), planned: this.goods(v.want), part: w ? sum(w.got) / Math.max(1, sum(w.need)) : 1, left: 0 }; }
      const T = this.times(v), D = this.len(v.owner, n), h = v.hit, goods = v.did.dealt ? v.back : v.out, L = pack(this.goods(goods), n); if (h && !v.did.fought && now >= T.fight && now < T.fight + FIGHT) { const s = h.f * D; return { ...o, st: "met", s, way: h.home ? 1 : -1, carts: L, fight: { t: (now - T.fight) / FIGHT, n: h.n, won: h.won }, left: T.home - now }; } const over = (leg) => (h && !!h.home === leg && now >= T.fight + FIGHT ? FIGHT : 0);
      if (now < T.there) return { ...o, st: "go", s: clamp((now - v.at - over(false)) / 1e3 * PACE, 0, D), way: -1, carts: L, left: T.there - now }; if (now < T.leave) return { ...o, st: "there", s: D, way: now < T.there + STAY / 2 ? -1 : 1, carts: L, left: T.home - now }; if (now < T.home) return { ...o, st: "home", s: clamp(D - (now - T.leave - over(true)) / 1e3 * PACE, 0, D), way: 1, carts: L, left: T.home - now }; return { ...o, st: "unload", s: 0, way: 1, carts: L, part: (now - T.home) / UNLOAD % 1, left: 0 }; });
  }
  save() { const o = { n: this.n, given: this.given, calm: this.calm, sold: this.sold, runs: {} }; for (const k in this.runs) { const v = this.runs[k], w = this.job(v); o.runs[k] = { ...v, wait: undefined, far: v.far.map(slim), ...(v.st === "load" && w ? { got: neat(w.got) } : {}) }; } return o; }
}
/* the danger in words he can act on */
export function warns(o, guarded) {
  if (!o.worth) return ""; if (o.p < .03) return "Too small for bandits to bother with."; const t = o.p > .6 ? "Bandits will very likely try it." : `Bandits try a load like this about 1 time in ${Math.max(2, Math.round(1 / o.p))}.`; return `${t} ${!guarded ? `With nobody beside it, they would take about ${o.take.toLocaleString("en-US")} gold's worth.` : o.win > .9 ? "Your guards should beat them easily." : o.win > .65 ? "Your guards should beat them." : o.win > .4 ? "Against your guards it could go either way." : "They would be too many for your guards."}`;
}

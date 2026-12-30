/* The three traders who come to him (Joseph, 23 Dec 2026: "One that comes from the east ... another one that comes from the south, and another one that comes from like the northwest. Like one can be like a Viking vibe, one can be
   like a African vibe" and "I'm gonna host them, you know, like welcome, you know, free food"). They really come: along the road, into the town, to his caravanserai if he has one and to a camp of their own outside if he hasn't.
   They bring what can't be made here and want what their own country lacks. Fed and housed well they stay longer, come oftener, ask less and pay more, and now and then one of them asks to stay for good.
   Only rules here, and no drawing: guests.js shows them, bazaar.js is the table he bargains at. Where they are comes from the clock, and if he was away they wait for him. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, h1 = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, HOUR = 3600e3, MIN = 6e4;
/* what comes only from far away. per: how much ten people use in an hour. joy: what it is worth to them. Everything here does something */
export const RARE = {
  silk: { call: "silk", from: "From the East, by the Silk Road.", to: "Fine clothes for feast days. It lifts everyone who sees it.", price: 9, per: .5, joy: 1.5 },
  spice: { call: "spice", from: "Pepper and cinnamon, from the East.", to: "Good food out of plain food, and less of it is wasted.", price: 6, per: .8, joy: 1 },
  tea: { call: "tea", from: "From the East, pressed in bricks.", to: "Clears heads in the morning, after smoke or drink.", price: 4, per: 1, joy: .8 },
  porcelain: { call: "porcelain", from: "From the East, packed in straw.", to: "On every good table, until it breaks.", price: 8, per: .25, joy: 1 },
  indigo: { call: "indigo cloth", from: "From Mali, dyed ten times over.", to: "Your people wear it, and it shows.", price: 6, per: .5, joy: 1.2 },
  kola: { call: "kola nuts", from: "From the forests south of Mali.", to: "Chewed at work: people wake up and get more done. They sleep a little worse.", price: 4, per: 1.2, joy: 2.5 },
  ivory: { call: "ivory", from: "From Mali.", to: "Carved into combs, chessmen and saints.", price: 12, per: .15, joy: 1 },
  books: { call: "books", from: "Written by hand, at your scriptorium or in Timbuktu.", to: "Read at your library or school. Without one they gather dust.", price: 14, per: .12, joy: 2.5, needs: ["library", "school"] },
  furs: { call: "furs", from: "From the North, by longship.", to: "Nobody in furs is cold in winter.", price: 7, per: .4, joy: .8 },
  amber: { call: "amber", from: "From the shores of the North.", to: "Worn, and burned for its scent.", price: 9, per: .2, joy: 1 },
};
/* sells: [good, about how much, how rare it is: 0 always, up to 1 only for a friend]. buys: [good, what they pay for one] */
export const FOLK3 = {
  east: { name: "the East", from: "the Silk Road", dir: [1, 0], heads: 6, beasts: ["bactrian", 5], who: ["Temür Bakshi", "Altan Sorghan", "Chen Baozhong", "Rustam of Samarkand", "Li Shunde", "Qutlugh Buqa"], sells: [["spice", 40, 0], ["tea", 50, 0], ["silk", 30, 0], ["porcelain", 24, .45], ["leaf", 40, .35]], buys: [["cloth", 3.2], ["silver", 9], ["furs", 10], ["amber", 13], ["wool", 1.4], ["ivory", 16], ["jewels", 34], ["books", 15]], dry: 0, craft: ["a papermaker", "papermaker", "Your library makes books of its own now."], hello: "A long road, and a good fire at the end of it.", feast: "They say in Samarkand that a full guest is an honest one." },
  south: { name: "the South", from: "the empire of Mali", dir: [0, 1], heads: 6, beasts: ["camel", 6], who: ["Bakary Kouyaté", "Kanku Traoré", "Ibrahim of Timbuktu", "Fodé Sissoko", "Awa Diabaté", "Mamadou of Djenné"], sells: [["indigo", 36, 0], ["kola", 50, 0], ["salt", 80, 0], ["ivory", 14, .4], ["books", 12, .3]], buys: [["cloth", 3.4], ["arms", 12], ["saddles", 22], ["tools", 7], ["silk", 13], ["leather", 3.2], ["jewels", 36]], dry: 1, craft: ["a goldsmith", "goldsmith", "Your bank strikes half as many coins again from the same silver."], hello: "Peace on this house, and on the one who built it.", feast: "The Mansa himself would sit down to this." },
  north: { name: "the Northwest", from: "the North, by longship", dir: [-.7, -.7], heads: 7, beasts: ["horse", 3], who: ["Hallvard Tryggvason", "Sigrun Ketilsdottir", "Eirik Oddsson", "Gunnhild the Tall", "Thorstein Hrafnsson", "Asa Bjarnadottir"], sells: [["furs", 40, 0], ["amber", 20, 0], ["iron", 200, 0], ["honey", 60, .2], ["ivory", 8, .5]], buys: [["wine", 4.2], ["beer", 2.6], ["mead", 3.2], ["cloth", 3], ["spice", 9.5], ["silk", 13.5], ["silver", 8.5], ["jewels", 32], ["books", 13]], dry: 0, craft: ["a shipbuilder", "shipbuilder", "Your docks bring in half as much fish again."], hello: "You keep a warm hall. We noticed it from the water.", feast: "Now this is a table a man could die at." },
};
export const PEOPLES = Object.keys(FOLK3), HOST = ["Bread and water", "A good table", "A feast"], EVERY = 17 * HOUR, WALK = .55, /* how they ride, tiles a second */ LINGER = 20 * MIN;
/* what one minute of being hosted takes from his stores, for so many heads. dry: they don't drink */
export const fare = (host, heads, dry) => { const o = { food: heads * [.10, .22, .40][host] }; if (host && !dry) o.drink = heads * [0, .03, .08][host]; if (host > 1) o.candles = .12; return o; };
export class Traders {
  /* far(who): tiles they ride on his side of the horizon. news: what he should hear */
  constructor(R, save, far = () => 220, now = Date.now()) {
    this.R = R; R.traders = this; this.far = far; this.news = []; this.host = 1; this.runs = {}; this.friend = {}; this.crafts = {}; this.glow = {}; const S = save && typeof save === "object" ? save : {}; if ([0, 1, 2].includes(S.h)) this.host = S.h; for (const w of PEOPLES) { const f = S.f && S.f[w]; this.friend[w] = Number.isFinite(f) ? clamp(f, 0, 1) : 0; if (S.c && typeof S.c[w] === "string") this.crafts[w] = S.c[w].slice(0, 60); }
    for (const g in RARE) this.glow[g] = S.g && Number.isFinite(S.g[g]) ? clamp(S.g[g], 0, 1) : 0;
    PEOPLES.forEach((w, i) => { const q = S.r && S.r[w], ok = q && Number.isFinite(q.at) && Math.abs(q.at - now) < 9e10 && Number.isInteger(q.k); this.runs[w] = ok ? { at: q.at, k: q.k, until: Number.isFinite(q.u) ? q.u : 0, mood: Number.isFinite(q.m) ? clamp(q.m, 0, 1) : .4, sells: tidy(q.s), wants: tidy(q.w), purse: Number.isFinite(q.p) ? clamp(q.p, 0, 99999) : 0, st: ["road", "here", "gone"].includes(q.st) ? q.st : "road", dealt: q.d ? 1 : 0, camp: q.o ? 1 : 0 } : this.plan(w, now + [9 * MIN, 95 * MIN, 5 * HOUR][i], 1); });
    /* what was used up while he was away goes by the same rule as the rest (realm.js, absent) */ this.last = Number.isFinite(S.t) && S.t > 0 ? Math.min(S.t, now) : now; this.tick(now, true);
  }
  serai() { const L = (this.R.w ? this.R.w.town() : []).filter((b) => b.type === "serai" && !(this.R.works && this.R.works[b.id] && this.R.works[b.id].k === "up")); return L.sort((a, b) => (b.level || 1) - (a.level || 1))[0] || null; }
  name(w) { return FOLK3[w].who[this.runs[w].k % FOLK3[w].who.length]; }
  plan(w, at, k) { return { at, k, until: 0, mood: .4, sells: {}, wants: {}, purse: 0, st: "road", dealt: 0, camp: 0 }; }
  long(w) { return this.far(w) / WALK * 1e3; }
  /* they are here: what they have brought and what they'd take home */
  arrive(w, now, away) {
    const r = this.runs[w], F = FOLK3[w], b = this.serai(), f = this.friend[w], rnd = (n) => h1(r.k * 17.3 + w.length * 5.1 + n); r.st = "here"; r.camp = b ? 0 : 1; r.mood = clamp(.30 + (b ? .14 + .03 * (b.level || 1) : 0) + f * .2, 0, 1); r.until = Math.max(r.at, away ? 0 : now) + (b ? 75 : 30) * MIN; const n = 1 + (b ? .1 * (b.level || 1) : 0) + f * .4;
    r.sells = {}; F.sells.forEach(([g, q, rare], i) => { if (rare > .25 + f * .5 + (b ? .06 * (b.level || 1) : 0) && rnd(i) < rare + .25) return; r.sells[g] = Math.max(1, Math.round(q * n * (.7 + .6 * rnd(i + 9)))); }); r.wants = {}; F.buys.forEach(([g], i) => { if (rnd(i + 20) < .72) r.wants[g] = Math.round(40 * n * (.5 + rnd(i + 30))); }); r.purse = Math.round((350 + 500 * rnd(40)) * n); this.news.push({ type: "came", who: w, camp: r.camp, away });
  }
  /* what they ask for one of a thing, and what they give for one. Better the better they are looked after */
  asks(w, g) { const r = this.runs[w], base = RARE[g] ? RARE[g].price : { salt: 3, leaf: 4, iron: 1.1, honey: 1.6 }[g] || 3; return Math.max(.1, Math.round(base * (1.22 - .42 * r.mood) * 10) / 10); }
  pays(w, g) { const r = this.runs[w], q = FOLK3[w].buys.find((k) => k[0] === g); return q ? Math.round(q[1] * (.82 + .36 * r.mood) * 10) / 10 : 0; }
  /* he buys n of g from them (n > 0), or sells them n of it (n < 0). Returns why not, or "" when it is done */
  deal(w, g, n, has, give, take) {
    const r = this.runs[w], R = this.R; if (r.st !== "here") return "They have gone."; if (n > 0) { if ((r.sells[g] || 0) < n) return "They have no more of it."; const c = Math.ceil(this.asks(w, g) * n); if (R.res.gold < c) return `That comes to ${c} gold. You have ${Math.floor(R.res.gold)}.`; R.res.gold -= c; r.purse += c; r.sells[g] -= n; if (!r.sells[g]) delete r.sells[g]; give(g, n); } else { n = -n; if ((r.wants[g] || 0) < n) return "They want no more of it."; if (has(g) < n) return "You haven't got that many."; const c = Math.floor(this.pays(w, g) * n); if (r.purse < c) return `They have only ${r.purse} gold left.`; if (R.cap && R.res.gold + c > Math.max(R.cap.gold, R.res.gold)) return R.res.gold >= R.cap.gold ? "Your treasury is full. Spend some first, or build a bank." : `That would be ${c} gold, and your treasury has room for ${Math.floor(R.cap.gold - R.res.gold)}.`; take(g, n); r.purse -= c; R.res.gold += c; r.wants[g] -= n; if (!r.wants[g]) delete r.wants[g]; }
    r.dealt = 1; r.mood = clamp(r.mood + .02, 0, 1); return "";
  }
  /* m minutes of hosting whoever is here */
  serve(m) {
    const R = this.R, p = R.res; for (const w of PEOPLES) { const r = this.runs[w]; if (r.st !== "here" || R.free) continue; const F = FOLK3[w], b = this.serai(); if (!b) { r.fed = 0; continue; } const o = fare(this.host, F.heads, F.dry), eat = o.food * m, ate = Math.min(Math.max(0, p.food - 20), eat); p.food -= ate; let good = eat > 0 ? ate / eat : 1; if (o.drink) { let left = o.drink * m; const want = left; for (const g of ["wine", "beer", "mead", "cider"]) { const q = Math.min(p[g] || 0, left); if (q > 0) { p[g] -= q; left -= q; } } good *= .6 + .4 * (1 - left / want); } if (o.candles) p.candles = Math.max(0, (p.candles || 0) - o.candles * m);
      const top = clamp([.42, .72, .95][this.host] * good + .02 * (b.level || 1) + this.friend[w] * .12, 0, 1); r.fed = good; r.mood += clamp(top - r.mood, -.02 * m, .035 * m); if (r.mood > .6) r.until += m * MIN * .35; }
  }
  /* what has been bought is used up, a little at a time, and while there is some it does what it does */
  use(m) { const R = this.R, p = R.res, heads = (R.folk || 0) / 10; if (R.free) return; for (const g in RARE) { const k = RARE[g], can = !k.needs || k.needs.some((t) => R.has && R.has[t]), need = can ? heads * k.per * m / 60 : 0, got = Math.min(p[g] || 0, need); p[g] = (p[g] || 0) - got; this.glow[g] += ((need > 0 && got > need * .5 ? 1 : 0) - this.glow[g]) * Math.min(1, m / 5); }
    /* a papermaker who stayed, and somewhere to write */ if (this.crafts.east && R.has && R.has.library && (p.books || 0) < 40) p.books = (p.books || 0) + m / 6; }
  on(g) { return this.glow[g] > .5; }
  joy() { let n = 0; for (const g in RARE) if (this.on(g)) n += RARE[g].joy; return n; }
  key() { return Object.keys(RARE).map((g) => (this.on(g) ? 1 : 0)).join(""); }
  tick(now = Date.now(), away = false) {
    const R = this.R, was = this.key(), m = clamp((now - this.last) / MIN, 0, away ? 480 : 2), gone = now - this.last; this.last = now; if (!away) this.serve(m); this.use(away ? m * .5 : m);
    for (const w of PEOPLES) { let r = this.runs[w], guard = 0; while (guard++ < 6) {
      if (r.st === "road") { if (now < r.at) break; this.arrive(w, now, away); /* they came while he was out, and waited */ if (away && r.until < now + LINGER) { if (now - r.at < 9 * HOUR) { r.until = now + LINGER; this.news.push({ type: "waited", who: w }); } else { r.until = r.at + HOUR; } } }
      if (r.st === "here") { const reach = !away && typeof R.eventActionReachable === "function" ? R.eventActionReachable("traders", r) : true; if (reach === true || reach === "open") r.seenReachable = true; if (now < r.until) break; if (!away && (reach === "open" || (!reach && !r.seenReachable))) { r.until = now + 60e3; break; } this.leave(w, now); r = this.runs[w]; }
      if (r.st === "gone") { if (now < r.until + this.long(w)) break; r = this.runs[w] = this.plan(w, r.until + EVERY * (1 - .4 * this.friend[w]) + this.long(w), r.k + 1); if (r.at < now - 9 * HOUR) r.at = now + (20 + 90 * h1(r.k + w.length)) * MIN; }
    } } void gone; if (this.key() !== was && R.census) R.census();
  }
  leave(w) {
    const r = this.runs[w], F = FOLK3[w], b = this.serai(); r.st = "gone"; const good = r.mood >= .62; this.friend[w] = clamp(this.friend[w] + (good ? .16 : r.mood < .4 ? -.08 : .04) + (r.dealt ? .04 : 0), 0, 1); let stays = null; if (b && !this.crafts[w] && r.mood >= .72 && this.friend[w] >= .3 && h1(r.k * 3.3 + w.length) < .6) { stays = F.who[(r.k + 3) % F.who.length]; this.crafts[w] = stays; if (this.R.census) this.R.census(); } this.news.push({ type: "left", who: w, mood: r.mood, stays });
  }
  /* where each of them is. s: tiles still to go to the end of the road at his land, or how far they have gone from it */
  list(now = Date.now()) { return PEOPLES.map((w) => { const r = this.runs[w], L = this.far(w), o = { who: w, k: r.k, name: this.name(w), mood: r.mood, camp: r.camp, left: r.until - now }; if (r.st === "here") return { ...o, st: "here", s: 0 }; if (r.st === "gone") { const s = (now - r.until) / 1e3 * WALK; return s < L ? { ...o, st: "go", s } : { ...o, st: "away", s: L }; } const s = (r.at - now) / 1e3 * WALK; return { ...o, st: s < L ? "come" : "away", s: Math.min(L, Math.max(0, s)), left: r.at - now }; }); }
  here() { return this.list().filter((q) => q.st === "here"); }
  /* a minute before he can see it: for a proof, or for whoever can't wait */
  call(w, now = Date.now()) { this.runs[w].st = "road"; this.runs[w].at = now; this.tick(now); }
  feels(w) { const m = this.runs[w].mood; return m > .85 ? "They have never been better looked after." : m > .65 ? "They are very comfortable." : m > .45 ? "They are content." : "They have known better inns."; }
  save() { const r = (v) => Math.round(v * 1000) / 1000, o = { t: Math.round(this.last), h: this.host, f: {}, c: this.crafts, g: {}, r: {} }; for (const w of PEOPLES) { const q = this.runs[w]; o.f[w] = r(this.friend[w]); o.r[w] = { at: Math.round(q.at), k: q.k, u: Math.round(q.until), m: r(q.mood), s: q.sells, w: q.wants, p: q.purse, st: q.st, d: q.dealt, o: q.camp }; } for (const g in RARE) if (this.glow[g] > .01) o.g[g] = r(this.glow[g]); return o; }
}
function tidy(o) { const q = {}; if (o && typeof o === "object") for (const g in o) if (/^[a-z]+$/.test(g) && Number.isFinite(+o[g]) && +o[g] > 0) q[g] = Math.min(9999, Math.round(+o[g])); return q; }

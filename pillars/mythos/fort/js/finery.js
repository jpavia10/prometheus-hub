/* Fine things (homework FD-12). The goldsmith's rings go to whoever is married: four pairs out of one casket, one pair a minute, and they are worn until death parts them. What is over waits for the traders, who pay well
   for it. His strongroom holds more gold, and robbers find half as much. The scriptorium's books teach people to read, slowly, as long as there is a school or a library to read them in; clerks who can read bring in more
   gold. When the books are gone it is forgotten again, slower still. Nothing here needs him. No drawing (goldsmith.js, scriptorium.js). */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const PAIRS = 4, /* pairs to a casket */ VOWS = 1, /* of them a minute */ LEARN = 150, FORGET = 900, /* minutes */ CLERKS = { townhall: .20, bank: .20, embassy: .15, market: .10 }, VAULT = [0, 0, 0, 0, 400, 900], /* more gold in the strongroom, by level */ LOCKED = .5, PLEASED = { rings: 1.6, letters: 1.2 }, READERS = .6; /* of all who are grown, at most */
export class Finery {
  constructor(R, save) { this.R = R; R.finery = this; this.rings = 0; this.letters = 0; if (save && typeof save === "object") { if (Number.isFinite(save.r)) this.rings = clamp(save.r, 0, 9999); if (Number.isFinite(save.l)) this.letters = clamp(save.l, 0, 1); } }
  /* how many pairs are married */ pairs() { const V = this.R.people; return V ? V.L.reduce((a, p) => a + (p.wed ? 1 : 0), 0) >> 1 : Math.round((this.R.folk || 0) * .3); }
  share() { const n = this.pairs(); return n ? clamp(this.rings / n, 0, 1) : 0; }
  /* are there books, and somewhere to read them */ taught() { const h = this.R.has || {}; return (h.school || h.library) && ((this.R.res.books || 0) >= .5 || !!(this.R.traders && this.R.traders.on("books"))); }
  second() { const R = this.R; if (R.free) return; const now = Date.now(), m = clamp((now - (this.at || now)) / 6e4, 0, 2); this.at = now; const was = this.key(); this.pass(m); if (this.key() !== was) R.census(); }
  key() { return Math.round(this.share() * 10) + "|" + Math.round(this.letters * 10); }
  /* so many minutes */
  pass(m) {
    const p = this.R.res, n = this.pairs(); if (this.rings > n) this.rings = n; const k = Math.min(n - this.rings, VOWS * m, (p.jewels || 0) * PAIRS); if (k > 0) { this.rings += k; p.jewels = Math.max(0, p.jewels - k / PAIRS); if (p.jewels < .01) p.jewels = 0; }
    this.letters = clamp(this.letters + (this.taught() ? m / LEARN : -m / FORGET), 0, 1);
  }
  away(mins) { this.at = Date.now(); if (this.R.free) return; for (let left = Math.min(mins, 720); left > 0; left -= 10) this.pass(Math.min(10, left)); }
  /* how much of each is worth making */ wants(g) { const n = this.pairs(); return g === "jewels" ? 8 + Math.ceil(Math.max(0, n - this.rings) / PAIRS) : 10 + Math.round((this.R.folk || 0) / 12); }
  /* what a desk brings in with people at it who can read and reckon */ clerks(type) { return 1 + (CLERKS[type] || 0) * this.letters; }
  /* the best strongroom in town */ level() { return (this.R.w ? this.R.w.town() : []).reduce((a, b) => (b.type === "goldsmith" && !(this.R.works && this.R.works[b.id] && this.R.works[b.id].k === "up") ? Math.max(a, b.level || 1) : a), 0); }
  /* of the gold a robber lays his hands on, how much he gets away with */ loses() { return this.level() > 3 ? LOCKED : 1; }
  joy() { return PLEASED.rings * this.share() + PLEASED.letters * this.letters; }
  /* the same people every time; both of a pair, or neither */ wears(p) { return !!p.wed && (Math.min(p.id, p.wed) * 37 + 11) % 100 < this.share() * 100; }
  reads(p) { return (p.id * 53 + p.q * 7) % 100 < this.letters * READERS * 100; }
  needs(p) { const h = this.R.has || {}, L = [], V = this.R.people; if (p.wed && (h.goldsmith || this.rings > 1)) { const v = this.wears(p); L.push({ k: "Ring", w: .3, v: v ? 1 : .6, t: v ? "Wears a ring your goldsmith made." : "Has no ring yet.", d: "The goldsmith makes them from silver and coins." }); } if (V && V.age(p) >= 14 && this.reads(p)) L.push({ k: "Letters", w: .2, v: 1, t: "Can read, and write a letter.", d: "" }); return L; }
  /* for their cards */
  say(b) {
    const n = this.pairs(), k = Math.min(n, Math.round(this.rings)); if (b.type === "goldsmith") return `${n ? `${k} of ${n} couples wear his rings.` : "Nobody here is married yet."}${(b.level || 1) > 3 ? " Robbers can't open the strongroom, so they get away with half as much gold." : " From level 4 he has a strongroom that robbers can't open."}`;
    const h = this.R.has || {}, w = Math.round(this.letters * READERS * 100); if (!h.school && !h.library) return "Build a school or a library, and your people learn to read from these books."; return w < 1 ? "Nobody can read yet. It takes them an evening or two." : `${w} in a hundred of your people can read. The clerks in your town hall and your bank bring in ${Math.round(CLERKS.bank * this.letters * 100)} percent more gold for it.`;
  }
  save() { const r = (v) => Math.round(v * 100) / 100; return { r: r(this.rings), l: r(this.letters) }; }
}

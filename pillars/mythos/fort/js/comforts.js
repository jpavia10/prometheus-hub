/* What people wear, what they smoke and what they drink (Joseph, 23 Dec 2026: "make like tunics and stuff like that, like clothes ... in RimWorld they call it smoke leaf, and you can just smoke it"; and of the vices: each lifts the mood
   at a price). Only rules here; what is seen of it is in cloth.js. A set of clothes lasts a day of the clock, which is about seven weeks of the game. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const WEAR = 1440, /* minutes a set lasts */ PIPE = [0, .30, .62], /* how many of the grown-ups smoke, by what he allows */ BOWL = 1 / 60, /* leaf a minute for each of them */ SMOKE = ["Not at all", "Now and then", "Every evening"], /* and the tavern: how many drink, a mug each quarter of an hour, and what a mug brings him */ CUP = [0, .45, .85], MUG = 1 / 14, PAYS = .15, DRINK = ["Nobody", "An evening mug", "As they like"], DRINKS = ["beer", "cider", "mead", "wine"];
export class Comforts {
  constructor(R, save) { this.R = R; R.comforts = this; this.dressed = 0; this.worn = 0; this.smoke = 1; this.ash = 0; this.lit = 0; this.known = false; this.drink = 1; this.merry = 0; if (save && typeof save === "object") { const n = (v, b) => Number.isFinite(v) ? clamp(v, 0, b) : 0; this.dressed = n(save.d, 2000); this.worn = n(save.w, 1); this.smoke = Math.round(Number.isFinite(save.s) ? clamp(save.s, 0, 2) : 1); this.lit = n(save.l, 1); this.known = !!save.k; this.drink = Math.round(Number.isFinite(save.b) ? clamp(save.b, 0, 2) : 1); this.merry = n(save.m, 1); } }
  heads() { const V = this.R.people; return V ? V.L.length : Math.round(this.R.folk || 0); }
  grown() { const V = this.R.people; return V ? V.L.filter((p) => V.age(p) >= 16).length : Math.round((this.R.folk || 0) * .75); }
  /* so many minutes go by: clothes wear through, new ones are put on, pipes are filled */
  pass(m) {
    const R = this.R, p = R.res, all = this.heads(); if (R.has && R.has.tailor || p.clothes >= 1) this.known = true; if (this.dressed > all) { p.clothes += this.dressed - all; this.dressed = all; }
    this.worn += this.dressed * m / WEAR; while (this.worn >= 1 && this.dressed > 0) { this.worn--; this.dressed--; } if (this.dressed <= 0) this.worn = 0; const put = Math.min(Math.floor(p.clothes), all - this.dressed); if (put > 0) { p.clothes -= put; this.dressed += put; }
    const want = this.grown() * PIPE[this.smoke] * BOWL * m; if (want > 0) { const got = Math.min(p.leaf, want); p.leaf -= got; this.lit += ((got > want * .5 ? 1 : 0) - this.lit) * Math.min(1, m / 4); } else this.lit += (0 - this.lit) * Math.min(1, m / 4);
    /* they drink a little of everything there is */ const cups = this.pub() ? this.grown() * CUP[this.drink] * MUG * m : 0; if (cups > 0) { let left = cups; const L = DRINKS.filter((g) => p[g] > 0).sort((a, b) => p[a] - p[b]); L.forEach((g, i) => { const q = Math.min(p[g], left / (L.length - i)); p[g] -= q; left -= q; }); const got = cups - left; p.gold = Math.min(Math.max(p.gold, R.cap ? R.cap.gold : 1e9), p.gold + got * PAYS); this.merry += ((got > cups * .5 ? 1 : 0) - this.merry) * Math.min(1, m / 4); } else this.merry += (0 - this.merry) * Math.min(1, m / 4);
  }
  pub() { const h = this.R.has || {}; return !!(h.tavern || h.inn); }
  /* how many kinds there are to choose from */ choice() { return DRINKS.filter((g) => this.R.res[g] >= 5).length; }
  second() { if (this.R.free) return; this.at = this.at || Date.now(); const now = Date.now(), m = clamp((now - this.at) / 6e4, 0, 2); this.at = now; const was = this.key(); this.pass(m); if (this.key() !== was) this.R.census(); }
  key() { return Math.round(this.share() * 10) + "|" + (this.lit > .5 ? 1 : 0) + "|" + (this.merry > .5 ? 1 : 0) + "|" + (this.R.cold ? 1 : 0) + "|" + this.morning(); }
  away(mins) { const R = this.R; this.at = Date.now(); if (R.free) return; for (let left = mins; left > 0; left -= 30) this.pass(Math.min(30, left)); }
  share() { const n = this.heads(); return n ? Math.min(1, this.dressed / n) : 0; }
  morning() { const h = this.R.hour; return h !== undefined && h >= 5 && h < 11 ? 1 : 0; }
  /* how much more gets done, in percent: warm hands work better; after an evening of smoke the morning goes slowly */
  joy() { if (!this.known && this.lit < .5 && this.merry < .5) return 0; const s = this.share(); return (this.known ? s * 4 - (this.R.cold ? (1 - s) * 5 : 0) : 0) - (this.lit > .5 && this.morning() ? [0, 2, 6][this.smoke] : 0) - (this.merry > .5 && this.morning() ? [0, 1.5, 7][this.drink] : 0); }
  /* is this one dressed in new cloth; does this one smoke. The same people every time */
  wears(p) { const V = this.R.people; if (!V || !this.dressed) return false; if (this.rankOf !== V.stamp) { this.rankOf = V.stamp; this.rank = new Map(V.L.map((q, i) => [q.id, i])); } return (this.rank.get(p.id) ?? 1e9) < this.dressed; }
<<<<<<< HEAD
  smokes(p) { return this.lit > .5 && this.R.people.age(p) >= 16 && (p.id * 37 + p.q * 11) % 100 < PIPE[this.smoke] * 100; }
  drinks(p) { const V = this.R.people; return !!V && this.merry > .5 && V.age(p) >= 16 && (p.id * 53 + p.q * 17) % 100 < CUP[this.drink] * 100; }
  /* and who has had too much tonight: only when he lets them drink as they like */ tipsy(p) { const h = this.R.hour; return this.drink === 2 && (h >= 20 || h < 3) && this.drinks(p) && (p.id * 29 + p.q * 7) % 100 < 38; }
=======
  /* (the people are still being called to mind when a saved town opens: R.people comes a moment later) */ smokes(p) { const V = this.R.people; return !!V && this.lit > .5 && V.age(p) >= 16 && (p.id * 37 + p.q * 11) % 100 < PIPE[this.smoke] * 100; }
>>>>>>> claude/fort-hemp
  /* for the list of what somebody needs (villagers.js) */
  needs(p) { const L = [], w = this.wears(p); if (this.known) L.push({ k: "Clothes", w: this.R.cold ? 1.3 : .8, v: w ? 1 : this.R.cold ? 0 : .5, t: w ? "Wears good new cloth." : this.R.cold ? "Cold, in worn-out clothes." : "Wears old clothes, patched and patched again.", d: "Hemp, a weaver and a tailor make new ones." }); if (this.smokes(p)) L.push({ k: "Pipe", w: .7, v: 1, t: this.smoke === 2 ? "A pipe of smokeleaf every evening. Mornings come slowly." : "A pipe of smokeleaf now and then.", d: "" }); if (this.drinks(p)) { const n = this.choice(); L.push({ k: "Tavern", w: .8, v: 1, t: `${n > 1 ? "Good company at the tavern, and a choice of what to drink." : "A mug at the tavern of an evening."}${this.drink === 2 && (p.id * 29 + p.q * 7) % 100 < 38 ? " Often one too many." : ""}`, d: "" }); } return L; }
  say() { const n = this.heads(), m = this.grown(); return { clothes: `${this.dressed} of ${n} people wear new clothes.`, smoke: this.lit > .5 ? `About ${Math.round(m * PIPE[this.smoke])} of them smoke of an evening.` : this.smoke ? "There is no leaf to smoke." : "Nobody smokes; you don't allow it." }; }
  told() { const n = Math.round(this.grown() * CUP[this.drink]), c = this.choice(); return !this.drink ? "The tavern pours nothing; you don't allow it." : !this.pub() ? "There is no tavern to drink at." : this.merry > .5 ? `About ${n} people come to the tavern of an evening${c > 1 ? `, with ${c} drinks to choose from` : ""}.` : "The casks are empty."; }
  save() { return { b: this.drink, m: Math.round(this.merry * 100) / 100, d: this.dressed, w: Math.round(this.worn * 1000) / 1000, s: this.smoke, l: Math.round(this.lit * 100) / 100, k: this.known ? 1 : 0 }; }
}

/* What keeps and what doesn't (homework FD-11). Milk is for the children, and what they leave turns sour, so the dairy makes cheese of it. Fish and meat out of the smoke keep until they are eaten: in the cold a quarter of
   what the town eats comes off those rails, so the granary lasts longer; and when the granary is empty they are eaten before anybody goes hungry, and the cheese after them. Nothing here needs him. No drawing
   (dairy.js, smokehouse.js, saltworks.js). */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const WORTH = { smoked: 1.5, cheese: 1.5 }, /* how much fresh food one of it stands for */ WINTER = .25, /* of all that is eaten in the cold comes from the smoke */ WEDGE = .08, /* and this much is cheese, all year */ CUPFUL = 1 / 20, /* milk a minute for each child */ SOUR = 1 / 90, /* of the milk that stands, a minute */ CHILD = 14, GLAD = { milk: 1, cheese: 1, smoked: 1 }, KEEP = 6; /* minutes of eating the granary keeps back from the smokehouse */
export class Cellars {
  constructor(R, save) { this.R = R; R.cellars = this; this.milky = 0; this.cheesy = 0; this.hung = 0; this.ate = 0; if (save && typeof save === "object") { const n = (v) => (Number.isFinite(v) ? clamp(v, 0, 1) : 0); this.milky = n(save.m); this.cheesy = n(save.c); this.hung = n(save.s); } }
  heads() { const R = this.R; return R.people ? R.people.L.length : R.folk || 0; }
  children() { const V = this.R.people; return V ? V.L.filter((p) => V.age(p) < CHILD).length : Math.round((this.R.folk || 0) * .2); }
  winter() { return (this.R.chill || 0) > .1 || !!this.R.cold; }
  /* what the whole town eats in a minute (realm.js says it whenever it counts) */ eats(n) { this.ate = Math.max(0, n); return 1 - this.share(); }
  /* how much of that is not taken from the granary */ share() { return (this.hung > .5 && this.winter() ? WINTER : 0) + (this.cheesy > .5 ? WEDGE : 0); }
  second() { const R = this.R; if (R.free) return; const now = Date.now(), m = clamp((now - (this.at || now)) / 6e4, 0, 2); this.at = now; const was = this.key(); this.pass(m); if (this.key() !== was) R.census(); }
  key() { return [this.milky, this.cheesy, this.hung].map((v) => (v > .5 ? 1 : 0)).join("") + (this.winter() ? "c" : "") + Math.round(this.milky * 4); }
  /* so many minutes at table. t: 0 to 1, whether there has been enough of it lately */
  pass(m) {
    const p = this.R.res, near = (k, on) => { this[k] = clamp(this[k] + ((on ? 1 : 0) - this[k]) * Math.min(1, m / 4), 0, 1); }, eat = (g, n) => { const q = Math.min(p[g] || 0, n); p[g] = (p[g] || 0) - q; return q; };
    { const n = this.children() * CUPFUL * m, q = eat("milk", n); near("milky", n > 0 && q > n * .5); p.milk = Math.max(0, (p.milk || 0) * (1 - Math.min(1, SOUR * m))); if (p.milk < .02) p.milk = 0; }
    { const n = this.ate * WEDGE / WORTH.cheese * m, q = eat("cheese", n); near("cheesy", n > 0 && q > n * .5); }
    if (this.winter()) { const n = this.ate * WINTER / WORTH.smoked * m, q = eat("smoked", n); near("hung", n > 0 && q > n * .5); } else near("hung", (p.smoked || 0) >= 10);
  }
  /* the granary is empty and n food is missing: what hangs there is eaten. True when that was enough */
  feed(n) { const p = this.R.res; if (!(n > 0)) return (p.smoked || 0) + (p.cheese || 0) > .5; for (const g of ["smoked", "cheese"]) { const q = Math.min(p[g] || 0, n / WORTH[g]); if (q > 0) { p[g] -= q; n -= q * WORTH[g]; } } return n < 1e-6; }
  /* how long that would do, in minutes */ lasts() { const p = this.R.res; return this.ate > 0 ? ((p.smoked || 0) * WORTH.smoked + (p.cheese || 0) * WORTH.cheese) / this.ate : 0; }
  /* may the smokehouse take fish and meat, or is it needed on the tables now */ spare() { return (this.R.res.food || 0) > this.ate * KEEP + 14; }
  /* how much of each is worth making: enough for the rails, and no more */ wants(g) { const n = this.heads(); return g === "smoked" ? 60 + Math.round(n * .8) : g === "cheese" ? 30 + Math.round(n * .4) : 24 + Math.round(this.children() * .5); }
  away(mins) { this.at = Date.now(); if (this.R.free) return; for (let left = Math.min(mins, 720); left > 0; left -= 10) this.pass(Math.min(10, left)); }
  /* more than one thing to eat (realm.js counts the kinds) */ kinds() { return (this.cheesy > .5 ? 1 : 0) + (this.hung > .5 && this.winter() ? 1 : 0); }
  joy() { return GLAD.milk * this.milky + (this.cheesy > .5 ? GLAD.cheese : 0) + (this.hung > .5 && this.winter() ? GLAD.smoked : 0); }
  /* the same children every time */ drinks(p) { return (p.id * 43 + p.q * 19) % 100 < this.milky * 100; }
  needs(p) { const R = this.R, h = R.has || {}, L = [], kid = R.people && R.people.age(p) < CHILD; if (kid && (h.dairy || this.milky > .3)) { const v = this.drinks(p); L.push({ k: "Milk", w: .6, v: v ? 1 : .5, t: v ? "Has a cup of milk every morning." : "Would like a cup of milk.", d: "Pastures give more of it, and the dairy keeps goats." }); } if (!kid && this.cheesy > .5) L.push({ k: "Cheese", w: .4, v: 1, t: "Cheese with the bread.", d: "" }); if (!kid && this.winter() && (h.smokehouse || this.hung > .5)) L.push({ k: "Winter store", w: .6, v: this.hung > .5 ? 1 : .5, t: this.hung > .5 ? "Smoked fish and ham, whatever the weather does." : "Nothing hangs in the smoke for the winter.", d: "A smokehouse wants fish or meat, a little salt and firewood." }); return L; }
  /* for their cards */
  say(b) {
    const p = this.R.res, n = Math.round(this.lasts()), kids = this.children(), k = Math.round(kids * this.milky); if (b.type === "dairy") return `${kids ? `${k} of ${kids} children have milk every morning. ` : ""}${this.cheesy > .5 ? "There is cheese on every table." : "There is not enough cheese for every table yet."}`;
    if (b.type === "smokehouse") return (p.smoked || 0) + (p.cheese || 0) < 1 ? "Nothing hangs there for a bad day yet." : `${this.winter() ? "A quarter of what your people eat now comes from the smoke. " : ""}If the granary were empty tomorrow, smoked food and cheese would last ${n < 2 ? "a minute or two" : `${n} minutes`}.`;
    return this.R.comforts && this.R.comforts.salty > .5 ? "Every table has its salt." : "There is not enough salt for every table yet.";
  }
  save() { const r = (v) => Math.round(v * 100) / 100; return { m: r(this.milky), c: r(this.cheesy), s: r(this.hung) }; }
}

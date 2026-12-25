/* Hot water (homework FD-10). The bathhouse was only good for company; now it has a fire that somebody feeds with wood he carries there (trades.js), and while that burns his people bathe, by turns.
   Who is clean gets more done, more so in winter, and stays in better health. When the fire goes out nothing bad happens at once: they are as they were after a day. No drawing here (bathhouse.js). */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const SEATS = 40, /* people a bathhouse of level 1 can wash in turn; a higher one as much more as any workshop does */ TURN = 6, /* minutes until everybody has had one */ LASTS = 24, /* minutes it lasts without a fire */ GLAD = [4, 6], /* what it gives, in percent, and in the cold */ WELL = 4; /* and how much healthier they are at best */
export class Baths {
  constructor(R, save) { this.R = R; R.baths = this; this.clean = 0; this.heat = 0; if (save && typeof save === "object") { if (Number.isFinite(save.c)) this.clean = clamp(save.c, 0, 1); if (Number.isFinite(save.h)) this.heat = clamp(save.h, 0, 1); } }
  yards() { const R = this.R, o = []; if (R.yards) for (const y of R.yards.values()) if (y.b.type === "bathhouse") o.push(y); return o; }
  /* how many can wash where a fire burns, with the hands there are */
  places() { const T = this.R.trades; return T ? this.yards().reduce((a, y) => a + (y.run ? SEATS * Math.max(0, T.pace(y)) : 0), 0) : 0; }
  heads() { const R = this.R; return R.people ? R.people.L.length : R.folk || 0; }
  /* 0 to 1: how warm the water is, for whoever draws it */ hot() { return this.R.free || this.R.peace && !this.R.trades ? 1 : this.heat; }
  second() { if (this.R.free) return; const now = Date.now(), m = clamp((now - (this.at || now)) / 6e4, 0, 2); this.at = now; const was = this.key(); this.pass(m); if (this.key() !== was) this.R.census(); }
  pass(m) { const on = this.yards().some((y) => y.run), n = this.heads(), to = on && n ? Math.min(1, this.places() / n) : 0; this.heat = clamp(this.heat + (on ? m * 2 : -m), 0, 1); if (to > this.clean) this.clean = Math.min(to, this.clean + m / TURN); else this.clean = Math.max(to, this.clean - m / LASTS); }
  key() { return Math.round(this.clean * 10) + (this.R.cold ? "c" : ""); }
  away(mins) { const R = this.R; this.at = Date.now(); if (R.free) return; const Y = this.yards(), has = Y.length && (R.res.firewood || 0) + (R.res.logs || 0) > 40, to = has && this.heads() ? Math.min(1, Y.reduce((a, y) => a + SEATS * (R.trades ? R.trades.pace(y) : 0), 0) / this.heads()) : 0; this.clean = to > this.clean ? Math.min(to, this.clean + mins / TURN) : Math.max(to, this.clean - mins / LASTS); }
  /* always the same ones, so nobody is clean and dirty by turns */ washed(p) { return (p.id * 47 + p.q * 11) % 100 < this.clean * 100; }
  joy() { return GLAD[this.R.cold ? 1 : 0] * this.clean; }
  /* how much further up their health can go */ health() { return WELL * this.clean; }
  needs(p) { if (!(this.R.has && this.R.has.bathhouse)) return []; const w = this.washed(p); return [{ k: "Bath", w: .5, v: w ? 1 : .55, t: w ? "Washed in hot water, and feels it." : this.heat > .3 ? "Waits for a turn at the bathhouse." : "The water at the bathhouse is cold.", d: "Firewood keeps the water hot. A higher level has room for more." }]; }
  /* for the card */ say() { const n = this.heads(), c = Math.round(n * this.clean); return !n ? "" : c < 1 ? "Nobody has bathed lately." : `${c} of your ${n} people ${c === 1 ? "has" : "have"} bathed lately.`; }
  save() { const r = (v) => Math.round(v * 1000) / 1000; return { c: r(this.clean), h: r(this.heat) }; }
}

/* Hawks and hounds (homework FD-10): what they are good for. A hawk sees farther than any man, so by day raiders are noticed sooner; hounds smell them in the dark. With hounds the hunters bring home more, and the
   hounds want feeding: somebody carries grain to them (trades.js). No drawing here (falconry.js, kennels.js). */
const best = (L) => Math.max(0, ...L);
export const MORE_GAME = [0, .15, .25, .35, .45, .60], /* how much more a hunter brings, by the kennels' level */ SEEN = [0, 90, 105, 120, 135, 150], /* seconds ahead of them: by day the hawks, at night the hounds. Without either it is 60 */ FULLUP = 4; /* minutes a hound works on one meal */
export const PACKS = [0, 3, 4, 5, 7, 9];
export class Hunt {
  constructor(R, save) { this.R = R; R.hunt = this; this.fed = save && Number.isFinite(save.f) ? Math.max(0, Math.min(FULLUP, save.f)) : FULLUP; }
  /* the best of them that has people at work, 0 when there is none */
  level(type) { const R = this.R, w = R.work ?? 1; return !(w > 0) ? 0 : best((R.slots || []).filter((s) => s.b.type === type && !(R.stopped && R.stopped[s.b.id])).map((s) => s.b.level || 1)); }
  hawks() { return this.level("falconry"); } hounds() { return this.fed > 0 ? this.level("kennels") : 0; }
  night() { const h = this.R.hour ?? 12; return h < 6 || h >= 20; }
  /* how much more the hunters bring */ help() { return 1 + MORE_GAME[this.hounds()]; }
  /* who sees them first, and how many seconds ahead */ watch() { const n = this.night(), l = n ? this.hounds() : this.hawks(); return l ? { by: n ? "hounds" : "hawks", in: SEEN[l] } : { by: "", in: 60 }; }
  second() { const R = this.R; if (R.free) return; const now = Date.now(), m = Math.max(0, Math.min(2, (now - (this.at || now)) / 6e4)); this.at = now; const was = this.fed > 0; this.pass(m); if (was !== this.fed > 0) R.census(); }
  eats() { const R = this.R; return !!(R.yards && [...R.yards.values()].some((y) => y.b.type === "kennels" && y.run)); }
  pass(m) { this.fed = this.eats() ? FULLUP : Math.max(0, this.fed - m); }
  away(mins) { this.at = Date.now(); if (!this.R.free) this.fed = (this.R.res.food || 0) > 20 ? FULLUP : Math.max(0, this.fed - mins); }
  /* for their cards */
  say(b) { const l = b.level || 1, pc = (v) => Math.round(v * 100), m = Math.round(SEEN[l] / 15) * 15; if (b.type === "falconry") return this.hawks() ? `By day the hawks see raiders ${m} seconds before they come.` : "Without a falconer the hawks stay in the dark."; return !this.level("kennels") ? "Nobody is there to take the hounds out." : this.hounds() ? `${PACKS[l]} hounds. The hunters bring home ${pc(MORE_GAME[this.hounds()])}% more, and at night the hounds smell raiders ${m} seconds before they come.` : "The hounds are hungry, and lie in their straw."; }
  save() { return { f: Math.round(this.fed * 100) / 100 }; }
}

/* The raiders' chief has a name (approved by Joseph, 23 Dec 2026: "a bandit chief with a name who remembers him, comes back smarter, or offers to ride for him"; his face seen and approved on the 24th). He is the same man
   every time. When a raid goes badly he gets away if he can, and he remembers what beat him: against arrows and towers his men bring big shields the next time, against horses long spears, against swords more bows. Beaten three times
   and still alive, he comes alone, without his axe, and asks to ride for Lord Joseph instead. If he is killed he is dead; after a while another man, with another name, finds the raiders leaderless. No drawing here. */
import { forecourt } from "./hero.js"; const hyp = Math.hypot; export const NAMES = ["Osric Vane", "Hamo Rusk", "Corvin Thale", "Joram Skerry", "Wat Blackmere", "Aldous Crane", "Ivo Harrow", "Rafe Tarrant"], ENOUGH = 3, WAGE = 150;
/* what beat him, how his men come next time, and what it does (realm.js, hurt and raids) */
export const LESSON = { arrows: { did: "your arrows broke them", now: "now they carry big shields", k: .68 }, horse: { did: "your riders ran them down", now: "now they carry long spears", k: .68 }, blades: { did: "your swords beat them hand to hand", now: "now half of them carry bows", k: 1 }, magic: { did: "lightning fell on them", now: "now they keep well apart", k: .6 } };
export class Nemesis {
  constructor(R, save) { this.R = R; R.foe = this; this.i = Math.floor(R.rnd() * NAMES.length); this.st = "out"; this.lost = 0; this.met = 0; this.won = 0; this.saw = {}; this.trick = ""; this.back = 0; this.guest = null; if (save && typeof save === "object") { this.i = Math.abs(save.i | 0) % NAMES.length; if (["out", "offer", "sworn", "gone"].includes(save.st)) this.st = save.st; this.lost = save.lost | 0; this.met = save.met | 0; this.won = save.won | 0; this.trick = LESSON[save.trick] ? save.trick : ""; this.back = +save.back || 0; } if (this.st === "sworn" && !R.men.some((m) => m.u === "captain" && m.hp > 0)) this.st = "gone"; if (this.st !== "sworn") R.men = R.men.filter((m) => m.u !== "captain"); }
  get name() { return NAMES[this.i]; }
  man() { return this.R.men.find((m) => m.u === "chief" && m.hp > 0 && !m.lair) || null; }
  /* does he lead this raid */
  rides(n) { if (this.st === "gone" && this.R.t >= this.back) { this.i = (this.i + 1 + Math.floor(this.R.rnd() * (NAMES.length - 1))) % NAMES.length; this.st = "out"; this.lost = this.met = this.won = 0; this.saw = {}; this.trick = ""; } return this.st === "out" && n >= 3 && (n % 3 === 0 || this.met > 0 && n % 2 === 0); }
  /* his old companions stay at home once he has gone over */
  fewer() { return this.st === "sworn" ? .7 : 1; }
  /* what is said when they are seen */
  word(n) { const l = LESSON[this.trick]; return this.met > 1 ? `${this.name} is back, with ${n - 1} more. ${l ? `Last time ${l.did}; ${l.now}.` : this.won ? "Last time he got what he came for." : ""}`.trim() : `${n} raiders are coming, and a man called ${this.name} leads them.`; }
  /* a blow against one of a raid: what is it he will remember, and what does he already know */
  blow(e, d, by, kind, magic) { if (!e.raid) return d; /* a man who runs is hard to hit */ if (e.boss) d *= .45; const k = magic ? "magic" : !by || kind && kind.shot ? "arrows" : kind && kind.horse ? "horse" : "blades"; this.saw[k] = (this.saw[k] || 0) + d; return this.led && this.trick === k ? d * LESSON[k].k : d; }
  start(led) { this.led = led ? 1 : 0; this.saw = {}; if (led) this.met++; }
  /* once a second */
  second() {
    const R = this.R, m = this.man(), g = R.siege; if (m && g && !m.leave && (m.hp < m.max * .55 || g.down >= g.n * .5 && g.n > 2)) { m.leave = 1; m.boss = 1; m.busy = 0; m.aim = 0; m.keen = null; m.act = null; m.blow = null; m.path = null; m.v *= 1.45; m.asked = 0; R.prowl(m); R.say("chiefruns", { m, name: this.name }); }
    if (this.st === "offer") { const q = this.guest; if (!q && R.t >= this.back && !g && R.hero && !R.free) { const s = this.edge(), p = this.gate(); if (s) { /* he can only be in one place */ R.men = R.men.filter((m) => !(m.lair && m.u === "chief")); this.guest = R.man("captain", 0, s[0], s[1]); this.guest.asks = 1; R.go(this.guest, p[0], p[1]); R.say("offer", { m: this.guest, name: this.name }); } else this.back = R.t + 60; } else if (q && q.st === "stand" && !this.told) { this.told = 1; q.eyes = Math.PI / 4; const h = R.hero; if (h && !(h.m.lead > 0)) { const b = R.beside(q.x + .5, q.y + .45, h.m); if (b) h.goal = [1, `Hearing what ${this.name} has to say`, b[0], b[1], Math.atan2(q.x - b[0], q.y - b[1]), 11], h.doing = "Going to see who is at the door", h.pose = 0, h.m.keen = null, R.go(h.m, b[0], b[1]); } } }
    if (this.st === "sworn" && !R.men.some((q) => q.u === "captain" && q.hp > 0)) { this.st = "gone"; this.back = R.t + 3600; R.say("captainfell", { name: this.name }); }
  }
  /* before Lord Joseph's own door */ gate() { return forecourt(this.R, .8); }
  edge() { const R = this.R, C = R.centre(); if (!C) return null; let far = 0; for (const b of R.w.town()) far = Math.max(far, hyp(b.x - C[0], b.y - C[1])); for (let i = 0; i < 40; i++) { const a = R.rnd() * 6.28, d = far + 8, x = C[0] + Math.cos(a) * d, y = C[1] + Math.sin(a) * d, q = R.q(x, y); if (q >= 0 && R.map()[q] === 0 && R.route(x, y, C[0], C[1], 0, 0, 0)) return [x, y]; } return R.beside(C[0], C[1], {}); }
  /* a raid is over. ran: he got away */
  hear(type, e) {
    if (type === "died" && e.m && e.m.u === "chief" && !e.m.fled && this.st === "out") { this.st = "gone"; this.back = this.R.t + 5400; this.fell = 1; this.R.say("chiefdead", { name: this.name, x: e.m.x, y: e.m.y }); return; }
    if (type === "over" && this.led) { this.led = 0; if (this.st !== "out") return; if (e.won) { this.lost++; let k = "", v = 0; for (const s in this.saw) if (this.saw[s] > v) { v = this.saw[s]; k = s; } this.trick = k; if (this.lost >= ENOUGH) { this.st = "offer"; this.back = this.R.t + 150; } } else this.won++; }
  }
  /* what Lord Joseph answers */
  answer(yes) { const R = this.R, q = this.guest; this.guest = null; this.told = 0; if (this.st !== "offer") return ""; if (yes) { if (!R.free && R.res.gold < WAGE) { this.guest = q; return "gold"; } if (!R.free) R.res.gold -= WAGE; this.st = "sworn"; if (q) { q.asks = 0; q.band = 0; } R.say("sworn", { name: this.name, m: q }); R.census(); } else { this.st = "out"; this.lost = 1; if (q) { const s = this.edge() || [q.x, q.y]; q.asks = 0; q.goes = 1; R.go(q, s[0], s[1], 0, () => { R.men = R.men.filter((m) => m !== q); }); } R.say("refused", { name: this.name }); } return ""; }
  save() { return { i: this.i, st: this.st, lost: this.lost, met: this.met, won: this.won, trick: this.trick, back: Math.round(this.back) }; }
}

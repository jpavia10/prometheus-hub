/* Winter, and what keeps it out of doors (Joseph, 24 Dec 2026: "Firewood byproduct from cutting timber or also explicitly selected for faster gains"). The seasons go round with the town's own year, which is a week of
   his. When it is cold every hearth burns wood, and a house without any is a cold house. Firewood comes from the woods with the timber, as the branches of every tree that is felled, or a camp is told to split whole trees
   for it. Only rules here, for the tests: the gangs are in fellers.js, the wood itself in firewood.js. */
import { yearAt, YEAR } from "./villagers.js";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* the year begins in the snow, on New Year's Day, as years do */
export const TURNS = [[0, "winter"], [.17, "spring"], [.42, "summer"], [.67, "autumn"], [.92, "winter"]], NAMES = ["spring", "summer", "autumn", "winter"];
/* Joseph, 2 Jan 2027: "The game should always start early spring." A town founded from fort242 on anchors its year at its founding, just inside
   spring, so summer comes about 1.7 days later and its first winter about 5.2 days out. Towns saved before that carry no anchor and keep the
   old shared clock exactly, so no standing town's season jumps. */
export const EARLY_SPRING = .18;
const part = (now, anchor) => { const y = Number.isFinite(anchor) ? (now - anchor) / YEAR + EARLY_SPRING : yearAt(now); return y - Math.floor(y); };
export const seasonAt = (now, anchor) => { const f = part(now, anchor); let s = "winter"; for (const [k, n] of TURNS) if (f >= k) s = n; return s; };
/* when it next turns, and into what */
export function nextTurn(now, anchor) { const f = part(now, anchor), t = TURNS.find(([k]) => k > f) || [1.17, "spring"]; return { s: t[1], at: now + (t[0] - f) * YEAR }; }
/* how long until winter, in minutes; nothing while it is winter */
export function untilWinter(now, anchor) { if (seasonAt(now, anchor) === "winter") return 0; return (.92 - part(now, anchor)) * YEAR / 6e4; }
/* how cold it is, 0 to 1: weights are spring, summer, autumn, winter, as the sky has them */
export const chillOf = (w) => (w ? clamp(w[3] + .3 * (w[0] + w[2]), 0, 1) : 0), CHILL = { spring: .3, summer: 0, autumn: .3, winter: 1 };
/* branches: how much firewood comes with so much timber. SPLIT: how much a whole tree gives that is split where it lies. BURN: what one hearth takes in a minute of winter. GATHER: what somebody without work picks up */
export const BRANCHES = .32, SPLIT = 2.5, BURN = .4, GATHER = .25, FRAIL = 66, CUTS = ["Mostly timber", "Half and half", "Firewood only"];
/* of a camp's trees, how many go home as timber */ export const SHARE = [1, .5, 0];
export class Hearths {
  /* save is null only for a brand-new town, which stamps its spring anchor now; a saved town restores its anchor, and one saved before
     anchors existed (or no save handed over at all) keeps the old shared clock */
  constructor(R, save) { this.R = R; R.hearths = this; this.warm = 1; this.cut = new Map(); this.known = false; this.told = 0; this.turns = false; this.springAt = save === null ? Date.now() : save && typeof save === "object" && Number.isFinite(save.s) ? save.s : null; if (save && typeof save === "object") { if (Number.isFinite(save.w)) this.warm = clamp(save.w, 0, 1); this.known = !!save.k; if (save.c && typeof save.c === "object" && !Array.isArray(save.c)) for (const id of Object.keys(save.c).slice(0, 200)) if (save.c[id] === 1 || save.c[id] === 2) this.cut.set(id, save.c[id]); } }
  /* ---- the camps ---- */
  mode(b) { return this.cut.get(b.id) || 0; } set(b, m) { m ? this.cut.set(b.id, m) : this.cut.delete(b.id); this.known = true; this.R.census(); }
  timber(b) { return SHARE[this.mode(b)]; }
  /* what its trees go for just now, with the stores as they are */ now(b) { const m = this.mode(b), T = this.full("timber"); return m === 0 ? (T && this.known ? 0 : 1) : m === 2 ? 0 : T ? 0 : this.full("firewood") ? 1 : .5; } wood(b) { const s = this.now(b); return s * BRANCHES + (1 - s) * SPLIT; } gives(y) { return y && y.fells ? y.fells * this.wood(y.b) : 0; }
  full(g) { const R = this.R; return !R.free && !!R.cap && (R.res[g === "timber" ? "wood" : "firewood"] || 0) >= (R.cap[g === "timber" ? "wood" : "firewood"] || 1e9); }
  /* what the next tree is for: "timber", "split", or nothing while there is enough of what this camp is for. A camp that is told to cut timber goes over to firewood by itself while the stores can hold no more timber */
  next(b, turn = 0) { const m = this.mode(b), T = !this.full("timber"), F = !this.full("firewood"); if (m === 0) return T ? "timber" : F && this.known ? "split" : null; if (m === 2) return F ? "split" : null; return T && F ? (turn % 2 ? "split" : "timber") : T ? "timber" : F ? "split" : null; }
  /* for the camp's card */ tells(b) { const y = this.R.yards && this.R.yards.get(b.id), f = Math.round(this.gives(y)), m = this.mode(b); return `${m < 2 && this.now(b) === 0 ? "The stores can hold no more timber, so every tree is split for the hearths." : m === 2 ? "Every tree is split for the hearths." : m === 1 ? "One tree for timber, the next for the hearths." : "The branches come home as firewood."}${f ? ` About ${f} firewood a minute.` : ""}`; }
  /* what all the camps bring in a minute */
  income() { const R = this.R; let n = 0; if (R.yards) for (const y of R.yards.values()) n += this.gives(y); return n; }
  /* and what those pick up who have no work: there is only so much lying about */ gather() { return Math.min(12, this.R.spare || 0) * GATHER; }
  /* ---- the hearths ---- */
  tables() { const K = this.R.comforts; return K ? K.tables() : Math.ceil((this.R.folk || 0) / 4); }
  chill(now) { return this.turns && now !== undefined ? CHILL[seasonAt(now, this.springAt)] : this.R.chill || 0; }
  /* what is burnt in a minute, this cold */ burns(c = this.chill()) { const K = this.R.comforts; return this.tables() * BURN * c * (K && K.panes ? 1 - .3 * K.panes() : 1); } /* glass keeps the wind out */
  /* so many minutes go by. Awake, the wood comes in with the oxen; away, it comes in and burns at the same half pace as the rest of the town */
  pass(m, c = this.chill(), pace = 1, come = 0) {
    const R = this.R, p = R.res, room = Math.max(p.firewood || 0, R.cap && R.cap.firewood || 0), need = this.burns(c) * m * pace;
    const fromHome = R.homes ? R.homes.consume("firewood", need) : { taken: 0, remain: need };
    const rem = fromHome.remain, had = (p.firewood || 0) + this.gather() * m * pace, took = clamp(rem + room - had, 0, come * m * pace), have = had + took; if (have >= 1 || fromHome.taken >= 1) this.known = true;
    const gotTown = Math.min(have, rem), got = fromHome.taken + gotTown, k = need > 0 ? got / need : 1; p.firewood = Math.min(room, have - gotTown); this.warm += (k - this.warm) * Math.min(1, m / 3); return took;
  }
  second() { const R = this.R, now = Date.now(); this.at = this.at || now; const m = clamp((now - this.at) / 6e4, 0, 2); this.at = now; if (R.free) { this.warm = 1; return; } const was = this.key(); this.pass(m); if (this.key() !== was) R.census(); }
  away(mins, now = Date.now()) { this.at = Date.now(); if (this.R.free) return; const come = this.income(); let took = 0; for (let left = mins; left > 0; left -= 10) { const m = Math.min(10, left); took += this.pass(m, this.chill(now - left * 6e4), .5, come); }
    /* and as many trees are down as that took, over what the timber left lying about */ if (this.R.fellers) this.R.fellers.burn(mins, took, now); }
  key() { return (this.R.chill >= .9 ? 2 : this.R.chill > .1 ? 1 : 0) + "|" + Math.round(this.warm * 5); }
  /* how much smoke there is over the roofs */ smoke() { const c = this.R.free ? 0 : this.R.chill || 0; return 1 + c * (this.warm * 1.15 - .75); }
  /* is it cold indoors */ cold() { return !this.R.free && (this.R.chill || 0) > .1 && this.warm < .5; }
  /* cold hands and stiff backs in winter; a good fire to come home to */
  joy() { const c = this.R.free ? 0 : this.R.chill || 0; return c > .1 ? c * (this.warm * 8 - 6) : 0; }
  /* how well the best of them can be: nobody dies of it, but a cold house wears them down */ top() { return this.cold() && this.R.chill >= .9 ? FRAIL : 100; }
  needs() { const c = this.R.chill || 0; if (this.R.free || c <= .1) return []; const w = this.warm, hard = c >= .9; return [{ k: "Warmth", w: hard ? 2 : .8, v: w >= .8 ? 1 : w >= .5 ? .6 : hard ? 0 : .4, t: w >= .8 ? "A good fire on the hearth." : w >= .5 ? "A small fire, and wood counted out by the stick." : "No firewood, and the house is cold.", d: "Woodcutters bring firewood home with the timber. Tell a lumber camp to cut more of it." }]; }
  /* how long the wood lasts, for the page of the stores and for his counsel: minutes of winter */ lasts() { const b = this.burns(1), c = this.income() + this.gather(); return b <= c ? Infinity : (this.R.res.firewood || 0) / (b - c); }
  say(now = Date.now()) {
    const c = this.R.chill || 0, need = Math.ceil(this.burns(1)), come = Math.round(this.income() + this.gather()), n = (v) => v.toLocaleString("en-US"), much = `In winter your hearths burn ${n(need)} a minute, and about ${n(come)} come in.`;
    const at = !this.turns || seasonAt(now, this.springAt) === "winter" ? "" : ` Winter is ${span(untilWinter(now, this.springAt))} away.`; return (c > .1 ? this.warm >= .8 ? "Every hearth has a fire. " : this.warm >= .5 ? "The fires are small. " : "The hearths are cold. " : "") + much + at + (come < need ? " Tell a lumber camp to cut more firewood." : "");
  }
  save() { return { w: Math.round(this.warm * 100) / 100, k: this.known ? 1 : 0, c: Object.fromEntries(this.cut), ...(this.springAt ? { s: this.springAt } : {}) }; }
}
/* minutes, in words */
export const span = (m) => { const h = m / 60; return h >= 40 ? `${Math.round(h / 24)} days` : h >= 20 ? "a day" : h >= 1.5 ? `${Math.round(h)} hours` : h >= .75 ? "an hour" : `${Math.max(1, Math.round(m))} minutes`; };
/* what is said when the season turns */
export const SAID = { spring: "Spring. The snow is going, and the first leaves are out.", summer: "Summer. The days are long.", autumn: "Autumn. The leaves are turning, and winter comes next.", winter: "Winter. Every hearth burns wood now." };

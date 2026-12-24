/* Lord Joseph's own life (23 Dec 2026: "Whenever I boot into the game, it should always zoom in to wherever he is. So it encourages development of a living world with depth"). He is one of the men on the land (realm.js),
   so he walks, fights and can be sent like any of them, but he counts as nobody's soldier, eats nobody's bread and cannot be killed: when he is worn down he falls back and gets his breath. Left alone he goes about his
   day: the building sites and the workshops by day, his fields, his soldiers, the tavern in the evening, a fire at night. His hood goes up in the rain. */
import { TYPES } from "./pieces.js"; const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const REST = 45, OWN = 60; /* seconds he stays out of a fight when he is worn down, and seconds after he has done as he was told until he goes his own way again */
const HOME = ["keep", "manor", "townhall", "inn", "townhouse", "house", "cottage", "roundhouse"], WORK = { smithy: "Watching the smith at the anvil", forge: "Watching iron run at the forge", sawmill: "Watching the saw pit", weaver: "Looking over the weaver's new cloth", tailor: "Being measured for a new tunic", curing: "Looking over the hemp as it dries", winery: "Tasting this year's grapes at the press house", brewery: "Tasting what the brewer has on", bakery: "Getting bread while it's hot", windmill: "Listening to the mill turn", watermill: "Listening to the mill wheel", charcoal: "Seeing how the charcoal comes on", lumber: "With the woodcutters", mine: "Asking the miners what they found", forester: "Looking at the young trees", hunter: "Hearing what the hunters saw", market: "Going round the market", healer: "Visiting the wounded", school: "Listening to the children read", library: "Reading in the library's yard", stable: "With the horses", barracks: "Watching his soldiers drill", range: "Watching the archers", dock: "Looking out at the boats", workshop: "Talking plans with the builders", chapel: "At the chapel" };
export class Hero {
  constructor(R) { this.R = R; R.hero = this; this.doing = ""; this.wait = 0; this.stay = 0; this.last = ""; this.own = 0; this.find(); }
  /* there is always one of him */
  find() { const R = this.R; let m = R.men.find((q) => q.u === "lord"); if (!m) { const h = this.home(), c = h ? this.spot(h, 1.1) : R.w.camp || (R.w.plot && R.w.plot.center) || [2500, 2500]; m = R.man("lord", 0, c[0] + (h ? 0 : .8), c[1] + (h ? 0 : .8)); } this.m = m; m.stroll = 1; return m; }
  home() { const T = this.R.w.town(); for (const t of HOME) { const L = T.filter((b) => b.type === t && !(this.R.works[b.id] && this.R.works[b.id].k === "up")); if (L.length) return L.sort((a, b) => (b.level || 1) - (a.level || 1))[0]; } return null; }
  /* a place to stand by a building: outside its door, a little to one side */
  spot(b, side = 0) { const d = this.R.door(b), c = b.foot ? [b.x - b.foot[0] + b.foot[2] / 2, b.y - b.foot[1] + b.foot[3] / 2] : [b.x + .5, b.y + .5], a = Math.atan2(d[0] - c[0], d[1] - c[1]); return [d[0] + Math.cos(a) * side + Math.sin(a) * .25, d[1] - Math.sin(a) * side + Math.cos(a) * .25, Math.atan2(c[0] - d[0], c[1] - d[1])]; }
  get x() { return this.m.rx ?? this.m.x; } get y() { return this.m.ry ?? this.m.y; }
  get hood() { return (this.R.rain || 0) > .12; }
  body() { return this.hood ? "lordhood" : "lord"; }
  /* his sword is in his hand when there is somebody to use it on */
  gear() { const m = this.m; return m.st === "hunt" || m.act ? ["longswordg"] : []; }
  foes(r = 40) { const m = this.m; let b = null, bd = r; for (const o of this.R.men) if (o.side && !o.lair && o.hp > 0) { const d = hyp(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; b = o; } } return b; }
  /* what he might do now: [weight, words, x, y, way he faces, how he stands] */
  ideas(h) {
    const R = this.R, T = R.w.town(), o = [], rain = this.hood, night = h >= 22.5 || h < 5.5, eve = h >= 17.5 && h < 22.5, add = (w, t, p, s) => { if (p && w > 0) o.push([w * (t === this.last ? .08 : 1), t, p[0], p[1], p[2], s || 0]); };
    const done = (b) => !(R.works[b.id] && R.works[b.id].k === "up"), tavern = T.find((b) => b.type === "tavern" && done(b)), fire = T.find((b) => ["campfire", "brazier", "watchfire"].includes(b.type) && done(b));
    if (night) { if (fire) add(6, "Sitting up by the fire", [fire.x + .5, fire.y + 1.25, Math.PI], 10); const H = this.home(); if (H) add(4, "Looking at the stars from his own door", this.spot(H, .5).slice(0, 2).concat(0), 0); if (!H && R.w.camp) add(8, "By the settlers' fire", [R.w.camp[0], R.w.camp[1] + .8, Math.PI], 10); for (const b of T) if ((b.type === "gate" || b.type === "tower") && done(b)) { add(1.5, "Doing the rounds with the night watch", this.spot(b, .4)); break; } if (o.length) return o; }
    if (eve && tavern) add(rain ? 2 : 7, R.comforts && R.comforts.merry > .5 ? "Having a mug at the tavern with everyone" : "At the tavern, hearing the news", (() => { const s = this.spot(tavern, -.6); return [s[0], s[1], s[2]]; })(), 11);
    for (const id in R.works) { const w = R.works[id], b = R.about && w.k !== "up" ? R.about(id, w) : T.find((q) => q.id === id); if (b && !b.tiles && b.type) { add(eve ? 1 : 5, `Looking over the new ${((TYPES[b.type] || {}).label || b.type).toLowerCase()}`, this.spot(b, .9), 0); break; } }
    for (const b of T) if (WORK[b.type] && done(b)) add(eve ? .5 : 1.4, WORK[b.type], this.spot(b, .55), b.type === "market" || b.type === "tavern" ? 11 : 0);
    if (R.fields && !rain) for (const f of R.fields.L.slice(0, 4)) { const p = R.fields.yard(f), c = f.tiles[f.tiles.length >> 1]; add(eve ? .6 : 1.6, `Walking his ${f.crop === "rest" ? "resting land" : `${f.crop} field`}`, [p[0], p[1], Math.atan2(c[0] + .5 - p[0], c[1] + .5 - p[1])]); }
    const men = R.mine().filter((m) => m.st === "stand" && !m.inn && !m.up); if (men.length > 1 && !eve) { const m = men[Math.floor(R.rnd() * men.length)]; add(2.2, "Talking with his soldiers", [m.x + .55, m.y + .35, Math.atan2(-.55, -.35)], 11); }
    for (const b of T) if (["rosegarden", "pergola", "fountain", "statue", "bench"].includes(b.type) && done(b) && !rain) { add(eve ? 2 : 1, b.type === "bench" ? "Sitting a while" : `In the ${b.type === "rosegarden" ? "rose garden" : b.type === "pergola" ? "shade of the pergola" : b.type === "fountain" ? "square by the fountain" : "square"}`, this.spot(b, .3), 0); break; }
    { const H = T.filter((b) => ["house", "cottage", "townhouse", "roundhouse"].includes(b.type) && done(b)); if (H.length) add(rain ? .4 : 1.6, ["Walking round the town", "Asking after a family", "On his rounds"][Math.floor(R.rnd() * 3)], this.spot(H[Math.floor(R.rnd() * H.length)], .3), 11); }
    if (!o.length) { const c = R.w.camp || [this.m.x, this.m.y]; add(1, "Looking over his land", [c[0] + (R.rnd() - .5) * 9, c[1] + (R.rnd() - .5) * 9, R.rnd() * 6.28]); add(1, "With his people at the camp", [c[0] + .9, c[1] + .5, -2.2], 11); } return o;
  }
  /* once in a while, not every frame */
  step(dt) {
    const R = this.R; if (!R.men.includes(this.m)) this.find(); const m = this.m; if (m.spent > 0) { m.spent -= dt; m.hp = Math.min(m.max, m.hp + m.max * dt / REST); if (m.spent <= 0) this.doing = ""; } else if (m.hp < m.max && m.st !== "hunt") m.hp = Math.min(m.max, m.hp + 5 * dt); this.wait -= dt; if (this.wait > 0) return; this.wait = .5; if (m.st === "hunt" || m.act) { this.doing = "Fighting beside his men"; this.pose = 0; this.stay = 3; return; }
    if (m.lead > 0) { if (m.st === "stand") m.lead -= .5; this.doing = m.st === "stand" ? "Where you sent him" : "On his way where you sent him"; this.pose = 0; m.stroll = 0; if (m.lead > 0) return; this.stay = 0; }
    if (!(m.spent > 0)) { const e = this.foes(); if (e && !R.peace) { m.stroll = 0; this.doing = "Going to meet the raiders"; this.pose = 0; if (m.st === "stand" || hyp((m.gx || 0) - e.x, (m.gy || 0) - e.y) > 4) { R.go(m, e.x, e.y); m.keen = [e.x, e.y]; } return; } }
    m.stroll = m.spent > 0 ? 0 : 1; if (m.st !== "stand") return; if (this.goal) { const g = this.goal; this.goal = null; if (g[4] !== undefined) m.eyes = g[4]; this.pose = g[5]; this.doing = g[1]; this.stay = 28 + R.rnd() * 40; return; } this.stay -= .5; if (this.stay > 0) return;
    const L = this.ideas(R.hour ?? 12); let s = 0; for (const q of L) s += q[0]; let r = R.rnd() * s; const g = L.find((q) => (r -= q[0]) <= 0) || L[L.length - 1]; if (!g) return; this.pose = 0; this.last = g[1]; this.goal = g; this.doing = g[1]; if (hyp(g[2] - m.x, g[3] - m.y) < .4) return; m.keen = null; R.go(m, g[2], g[3]); this.tries = 0;
  }
  /* worn down: he doesn't die */
  fallBack() { const m = this.m; m.hp = 1; m.spent = REST; m.aim = 0; m.keen = null; m.lead = 0; m.blow = null; const h = this.home(), c = h ? this.spot(h) : this.R.w.camp || [m.x, m.y]; this.doing = "Getting his breath back"; this.pose = 0; this.goal = null; this.stay = 0; this.R.go(m, c[0], c[1]); this.R.say("winded", { m }); }
  /* he was told to go somewhere */
  sent() { this.m.lead = OWN; this.goal = null; this.pose = 0; this.m.stroll = 0; }
}

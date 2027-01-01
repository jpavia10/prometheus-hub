/* What is heard, and where from. Every place of work has its own sounds, recorded (audio/fort/CREDITS.md; Muse found the second set, FM-3): hammers and bellows at the smithy, a loom, a chisel, pigs, hens, the stones of a mill.
   Nothing plays that isn't there: the nearest one in view sets how loud each is, and the night, an idle shop and distance quieten it. No sound is made here; sound.js does that. */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* single strokes and calls. [what, how loud beside the others, 1: also at night] */
export const STROKES = {
  lumber: [["axe", 1]], sawmill: [["wood", .7]], workshop: [["wood", 1]], quarry: [["pick", 1], ["chisel", .8]], mine: [["iron", 1], ["ox", .5]], forge: [["bellows", 1], ["iron", .7]], smithy: [["anvil", 1], ["bellows", .6], ["quench", .5]], farm: [["dig", 1]], orchard: [["leaf", 1]], vineyard: [["leaf", 1]],
  pasture: [["sheep", 1], ["goat", .8], ["cow", .8]], sty: [["pig", 1]], coop: [["hens", 1]], ropewalk: [["ox", .4]], bowyer: [["wood", .5]], masonry: [["chisel", 1]], /* the masons, the treadwheel and the oxen at the Beacon, while it is being built */ beacon: [["chisel", 1], ["wood", .7], ["pick", .5], ["ox", .4]], weaver: [["loom", 1]], stable: [["donkey", .7], ["hoof", .6]], forester: [["dig", .7]], kennels: [["dog", 1]], dairy: [["wood", .3]], saltworks: [["dig", .4]], smokehouse: [["wood", .4]], goldsmith: [["iron", .30], ["bellows", .35]], scriptorium: [["leaf", .35]], graveyard: [["dig", .3]],
};
/* what goes on and on. night: how much of it is left at night */
export const HUMS = { windmill: ["mill", .7, .2], watermill: ["mill", 1, .3], tavern: ["tavern", 1, 1], inn: ["tavern", .5, .7], redlantern: ["tavern", .45, 1], market: ["market", 1, 0], forge: ["fire", .8, .4], charcoal: ["fire", 1, 1], kiln: ["fire", .8, .5], limekiln: ["fire", .9, .7], glassworks: ["fire", .9, .7], smokehouse: ["fire", .5, .5], saltworks: ["fire", .8, .6], goldsmith: ["fire", .5, .5], gaming: ["tavern", .8, 1], smithy: ["fire", .4, .1], bathhouse: ["fire", .5, .3] };
/* how lively a tavern and a market are at that hour */
const LIVELY = { tavern: (h) => (h < 2 ? 1 - h / 2 : .15 + .85 * ease(15.5, 19, h)), market: (h) => ease(6.5, 9, h) * (1 - ease(16.5, 19, h)) };
/* town: his pieces; busy: who has people at work, or null for all of them; more: { dogs: [[x, y]], hens: [[x, y]], beasts: [[kind, x, y]], carts: how many are in view }.
   view: { x, y, z: how close, w, h }. Gives { work: [[what, how loud]], hums: { mill, tavern, market, fire, cart } } */
export function heard(town, busy, view, hour, more = {}) {
  const work = new Map(), hums = { mill: 0, tavern: 0, market: 0, fire: 0, cart: 0 }, day = hour > 6 && hour < 20 ? 1 : .12, up = clamp((view.z - 13) / 30, 0, 1); if (up <= 0) return { work: [], hums };
  const near = (x, y) => clamp(.85 - Math.hypot(x - view.x, y - view.y) * view.z / Math.max(view.w, view.h), 0, 1) * up, put = (k, v) => { if (v > (work.get(k) || .01)) work.set(k, v); };
  for (const b of town) { const S = STROKES[b.type], H = HUMS[b.type]; if (!S && !H) continue; const f = b.foot || [0, 0, 1, 1], v = near(b.x - f[0] + f[2] / 2, b.y - f[1] + f[3] / 2); if (v <= 0) continue; const on = !busy || busy(b);
    if (S && on) for (const [k, q] of S) put(k, v * q * .42 * day); if (H && (on || b.type === "tavern" || b.type === "inn" || b.type === "redlantern" || b.type === "gaming" || b.type === "market")) { const [k, q, n] = H; hums[k] = Math.max(hums[k], v * q * (LIVELY[k] ? LIVELY[k](hour) * (k === "market" ? 1 : n) : day > .5 ? 1 : n)); } }
  for (const [x, y] of more.dogs || []) put("dog", near(x, y) * .30 * (day > .5 ? 1 : .8)); for (const [x, y] of more.hens || []) put("hens", near(x, y) * .26 * day); for (const [k, x, y] of more.beasts || []) put(k, near(x, y) * .40 * (day > .5 ? 1 : .3)); if (more.blaze) hums.fire = Math.max(hums.fire, near(more.blaze[0], more.blaze[1]) * more.blaze[2]); hums.cart = clamp((more.carts || 0) / 3, 0, 1) * up * .8; return { work: [...work], hums };
}

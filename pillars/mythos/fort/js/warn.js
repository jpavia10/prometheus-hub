/* What the game tells him, and where (Joseph's homework FD-23: "The raid warning sits behind the goal button and "See it" can't be tapped").
   Three things that each have a place of their own, so that none lies behind another:
     - a strip right under the stores for what can't wait: raiders, a fire, food that runs out, cold homes. It is read off the town as it is, not off messages, so it follows what happens instead of piling up: raiders seen, on their way, at the gate,
       robbing, getting away, beaten. The gravest shows, with how many more there are. It stays until it is over or he puts it away (Watch, Strip)
     - everything else is a line above whatever is open at the bottom. One after the other, the same one not twice in a minute, and small news makes way for greater (Queue, Voice)
     - raiders out of sight: a mark that keeps clear of all of it (markAt)
   The first half knows nothing of the page and is for the tests. */
import { TYPES } from "./pieces.js"; import { toward } from "./lair.js"; import { say, Cap, many } from "./foreman.js"; import { FIVE, holds } from "./account.js"; import { winterFoodForecast } from "./ledger.js";
export function raidOutcome(e) {
  const got = list(e.took || {}), ran = Math.max(0,e.ran ?? e.n-e.down), lost = e.lost?.length || 0;
  const theft = got ? (ran ? ", and "+say(ran)+" got away with "+got : ". Supplies lost · "+got) : ". No supplies were lost";
  const loss = lost ? " You lost "+say(lost)+(lost===1?" defender.":" defenders.") : "";
  return (e.won ? "You beat the raid. " : "The raid is over. ")+Cap(say(e.down))+" of "+say(e.n)+" fell"+theft+"."+loss;
}
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, big = (n) => Math.round(n).toLocaleString("en-US");
/* so many seconds away, in words that don't change with every second */
export const off = (s) => (s < 25 ? "almost here" : s < 50 ? "less than a minute off" : s < 90 ? "about a minute off" : `about ${say(Math.round(s / 60))} minutes off`);
/* minutes of a store, no finer than it can be known */ const mins = (m) => (m < 1.5 ? "about a minute" : m < 11 ? `about ${say(Math.round(m))} minutes` : `about ${Math.round(m / 5) * 5} minutes`);
const list = (o) => { const L = Object.entries(o).filter(([, n]) => n >= 1).map(([g, n]) => `${big(Math.floor(n))} ${g}`); return L.length > 1 ? `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}` : L[0] || ""; };

/* ---------- raiders ---------- */
/* how far somebody still has to walk */ export const left = (m) => { const P = m.path; if (!P || !P.length) return 0; let x = m.x, y = m.y, n = 0; for (let i = m.pi || 0; i < P.length; i++) { n += hyp(P[i][0] - x, P[i][1] - y); x = P[i][0]; y = P[i][1]; } return n; };
const FOUND = { hawks: "Your hawks have gone up over raiders", hounds: "Your hounds have scented raiders", lantern: "A guest at the Red Lantern talked. Raiders are coming" };
/* the raid as it stands, or nothing. by: who saw them first. rank: how grave it is beside the other warnings; stage: how far it has got, and one he has put away comes back at the next */

/* Live active raider target so "See it" / "Show me" tracks moving raiders instead of stale spawn points (PR44 #26) */
export function liveRaiderTarget(R, fallback = null) {
  const L = (R && Array.isArray(R.men) ? R.men : []).filter((m) => m && m.side === 1 && !m.lair && m.hp > 0 && !m.asks && !m.goes);
  if (!L.length) return fallback;
  const C = (R.centre && R.centre()) || [L[0].x, L[0].y];
  const m = L.slice().sort((a, b) => hyp(a.x - C[0], a.y - C[1]) - hyp(b.x - C[0], b.y - C[1]))[0];
  return { x: Number.isFinite(m.rx) ? m.rx : m.x, y: Number.isFinite(m.ry) ? m.ry : m.y, m };
}

export function raidOf(R, by = "") {
  const L = R.men.filter((m) => m.side === 1 && !m.lair && m.hp > 0 && !m.asks && !m.goes), men = R.mine ? R.mine().length : 0;
  if (!L.length) { /* seen, and not here yet */ if (!R.raid || !R.raid.said || R.siege || R.peace) return null; const s = R.raid.at - R.t; return s > 0 && s < 1e4 ? { k: "raid", id: "raid" + (R.raid.n + 1), at: "seen", rank: 75, stage: 0, tone: "bad", icon: "raid", text: `${FOUND[by] || "Your scouts have seen raiders"}, ${off(s + 40)}.`, act: men ? ["Your soldiers", "army"] : null } : null; }
  const C = R.centre && R.centre() || [L[0].x, L[0].y], n = L.length, chief = L.find((m) => m.u === "chief"), sort = L.some((m) => m.far) ? "stranger" : "raider", name = chief && R.foe && R.foe.name, them = name ? n > 1 ? `${Cap(name)} and ${many(n - 1, sort)}` : Cap(name) : Cap(many(n, sort)), are = n === 1 ? "is" : "are";
  const flee = L.filter((m) => m.leave), rob = L.filter((m) => m.busy > 0), gate = L.filter((m) => m.act === "swing" && !m.aim && !m.busy), war = L.filter((m) => m.aim && m.st === "hunt"), took = {}; for (const m of flee) for (const r in m.took || {}) took[r] = (took[r] || 0) + m.took[r]; const has = list(took), near = L.slice().sort((a, b) => hyp(a.x - C[0], a.y - C[1]) - hyp(b.x - C[0], b.y - C[1]))[0], x = L.reduce((a, m) => a + m.x / n, 0) - C[0], y = L.reduce((a, m) => a + m.y / n, 0) - C[1];
  const o = { k: "raid", id: "raid" + R.raid.n, tone: "bad", icon: "raid", act: ["See it", "see"], go: near }, all = R.siege && R.siege.n > n ? R.siege.n : 0, still = all ? `${Cap(say(n))} of ${say(all)} ${sort}s ${are} left` : "";
  if (rob.length) return { ...o, at: "in", rank: 95, stage: 4, go: rob[0], text: `${Cap(sort)}s are in your stores${has ? `, and have ${has} already` : ""}.` };
  if (gate.length) return { ...o, at: "gate", rank: 92, stage: 3, go: gate[0], text: `${them} ${are} breaking down your gate.` };
  if (war.length) return { ...o, at: "fight", rank: 91, stage: 2, go: war[0], text: still ? `${still}, and still fighting.` : `${them} ${are} fighting ${men ? "your soldiers" : "your people"}.` };
  if (flee.length && flee.length === n) return { ...o, at: "leave", rank: 86, stage: 4, go: flee[0], text: has ? `${n === 1 ? `One ${sort} is` : `${Cap(sort)}s are`} getting away with ${has}.` : `The last of the ${sort}s ${n === 1 ? "is" : "are"} running.` };
  const open = R.forced && Object.values(R.forced).some((t) => t > R.t), go = L.filter((m) => !m.leave), s = Math.min(...go.map((m) => (m.path ? left(m) : hyp(m.x - C[0], m.y - C[1]) * 1.2) / (m.v || .9))); if (open) return { ...o, at: "forced", rank: 93, stage: 3, text: `${them} ${n === 1 ? "has" : "have"} forced your gate.` };
  return { ...o, at: "come", rank: s < 60 ? 85 : 80, stage: 1, text: `${them} ${are} coming from the ${toward(x, y)}, ${off(s)}.` };
}
/* ---------- fire ---------- */
export function fireOf(R) { const F = R.fires, f = F && F.on; if (!f) return null; const what = (TYPES[f.b.type] ? TYPES[f.b.type].label : f.b.type).toLowerCase(), who = F.about ? F.about(f.b).replace(/^It's on fire! ?/, "") : ""; return { k: "fire", id: "fire" + F.seen, at: f.bell ? "bell" : "new", rank: f.bell ? 70 : 90, stage: 0, tone: "bad", icon: "fire", text: `Fire at the ${what}. ${who}`.trim(), act: f.bell ? ["See it", "fire"] : ["Ring the bell", "fire"] }; }
/* ---------- the larder and the hearths ---------- */
export const LOW = 45, CLEAR = 58; /* real minutes: it is said under the one and taken back over the other, so that it doesn't come and go */
export function foodOf(R, was = false) {
  if (R.free || !R.any || !(R.folk > 0)) return null;
  const go = ["Sow more fields", "fields"];
  const wf = winterFoodForecast(R);
  const etaNote = wf.caravan ? ` Fastest food caravan (${wf.caravan.town}): ~${wf.caravan.roundTripMin} min round trip.` : "";
  if (R.hungry) return { k: "food", id: "food", at: "none", rank: 62, stage: 1, tone: "warn", icon: "food", text: `Your people have nothing to eat, so work goes at half speed.${etaNote}`, act: go };
  const d = -(R.rate.food || 0);
  if (d >= (was ? .1 : .5)) {
    const m = R.res.food / d + (R.cellars && R.cellars.lasts ? R.cellars.lasts() : 0);
    if (m < (was ? CLEAR : LOW)) {
      const showWinter = !!(wf.isWinter || wf.winterSoon || wf.caravan);
      const daysPart = showWinter && Number.isFinite(wf.projectedDays) ? ` (~${wf.daysStr})` : "";
      return { k: "food", id: "food", at: "low", rank: m < 10 ? 55 : 30, stage: m < 10 ? 1 : 0, tone: "warn", icon: "food", text: `Food runs out in ${mins(m)}${daysPart}. Your people eat ${big(Math.max(1, d))} a minute more than comes in.${etaNote}`, projectedDays: wf.projectedDays, caravan: wf.caravan, act: go };
    }
  }
  if ((wf.isWinter || wf.winterSoon) && wf.warn && Number.isFinite(wf.projectedDays)) {
    return { k: "food", id: "food", at: "winter", rank: wf.critical ? 52 : 32, stage: wf.critical ? 1 : 0, tone: "warn", icon: "food", text: `${wf.headline} at current consumption.${etaNote}`, act: go };
  }
  return null;
}
export function coldOf(R, was = false) {
  const H = R.hearths; if (!H || R.free || !(R.chill > .1) || !(R.folk > 6)) return null; const go = R.has && R.has.lumber ? ["Cut firewood", "camp"] : ["Cut firewood", "wood"], o = { k: "cold", id: "cold", tone: "warn", icon: "cold", act: go }; if (H.cold()) return { ...o, at: "cold", rank: 50, stage: 1, text: "Your people's homes are cold. There is no firewood left." };
  const d = H.burns() - H.income() - H.gather(); if (!(d > .2)) return null; const m = (R.res.firewood || 0) / d; return m < (was ? 28 : 20) ? { ...o, at: "low", rank: m < 6 ? 48 : 28, stage: 0, text: `Firewood runs out in ${mins(m)}, and then the homes go cold.` } : null;
}
export function capHaltOf(R) {
  if (!R || R.free || !R.cap || !R.res) return null;
  for (const r of ["stone", "wood", "food"]) {
    const cap = Number(R.cap[r]) || 0;
    const val = Number(R.res[r]) || 0;
    if (!(cap > 0) || val < cap * 0.99) continue;
    const rate = (R.rate && Number(R.rate[r])) || 0;
    const made = (R.made && Number(R.made[r])) || 0;
    const netMade = r === "food" ? made - (Number(R.eaten) || 0) : made;
    if (!(rate > 0.05 || netMade > 0.05)) continue;
    const build = r === "food" ? ["Build granary", "granary"] : ["Build warehouse", "warehouse"];
    const label = r === "food" ? "Food" : r === "wood" ? "Wood" : "Stone";
    return {
      k: "cap_" + r, id: "cap:" + r, at: "full", tone: "warn", icon: r === "food" ? "food" : "store",
      rank: 22, stage: 0, act: build,
      text: `${label} storage is full (${Math.floor(val)}/${Math.floor(cap)}) — production is halted until you expand storage.`,
    };
  }
  return null;
}
export function builderBottleneckOf(R) {
  if (!R || R.free) return null;
  const queued = R.works ? Object.keys(R.works).length : 0;
  const crewN = Number(R.crew) || 2;
  if (crewN <= 2 && queued >= crewN + 2) {
    return {
      k: "builders", id: "builders", at: "queue", tone: "warn", icon: "build",
      rank: 20, stage: 0, act: ["Build workshop", "workshop"],
      text: `${queued} build sites are queued with only ${crewN} builders — build a Workshop to add builders.`,
    };
  }
  return null;
}

/* ---------- which of them shows ---------- */
export class Watch {
  constructor() { this.by = ""; this.off = new Map(); this.done = []; this.was = {}; this.turn = 0; this.key = ""; this.tale = null; }
  /* what the realm says as it happens. Returns true when the strip tells it, so that nobody says it a second time */
  hear(e, now) {
    if (e.type === "scouts") { this.by = e.by || ""; return true; } if (e.type === "raid") { this.tale = e.word ? { t: e.word, until: now + 9000 } : null; return false; } if (["robbed", "forced", "fire", "hungry"].includes(e.type)) return true;
    if (e.type === "over") { this.ends({ k: "raid", tone: e.won ? "good" : "warn", icon: e.won ? "done" : "raid", act: ["Report", "report"], text: raidOutcome(e) }); return true; }
    if (e.type === "fireout") { this.ends({ k: "fire", tone: "good", icon: "done", text: `The fire at the ${(TYPES[e.b.type] ? TYPES[e.b.type].label : e.b.type).toLowerCase()} is out. It will be mended in ${e.mins < 2 ? "a minute" : `${say(e.mins)} minutes`}.` }); return true; } return false;
  }
  /* how it ended: it shows for ten seconds, once nothing graver is in the way */
  ends(o) { this.done = this.done.filter((d) => d.k !== o.k); this.done.push({ ...o, id: "end:" + o.k, at: "end", rank: 45, stage: 0, act: o.act || null, end: 1, left: 10000 }); }
  /* everything there is, the gravest first, without what he has put away. Something he has put away comes back only when it has become worse */
  list(R, now) {
    const L = [raidOf(R, this.by), fireOf(R), foodOf(R, this.was.food), coldOf(R, this.was.cold), capHaltOf(R), builderBottleneckOf(R)].filter(Boolean); this.was = Object.fromEntries(L.map((w) => [w.k, true])); if (!L.some((w) => w.k === "raid")) this.tale = null; if (this.tale) { const w = L.find((w) => w.k === "raid"); if (now > this.tale.until || w.at !== "come") this.tale = null; else w.text = this.tale.t; }
    for (const id of [...this.off.keys()]) if (!L.some((w) => w.id === id)) this.off.delete(id); const dt = Math.min(1000, Math.max(0, now - (this.now || now))); this.now = now; const out = [...L.filter((w) => !(this.off.get(w.id) >= w.stage)), ...this.done.filter((d) => !L.some((w) => w.k === d.k))].sort((a, b) => b.rank - a.rank); const top = out[this.at(out)]; if (top && top.end) { const d = this.done.find((q) => q.k === top.k); d.left -= dt; if (d.left <= 0) { this.done = this.done.filter((q) => q !== d); return out.filter((q) => q !== top); } } return out;
  }
  at(L) { /* a new one, or one that has become worse, comes to the front by itself */ const key = L.length ? L[0].id + L[0].stage : ""; if (key !== this.key) { this.key = key; this.turn = 0; } return L.length ? this.turn % L.length : 0; }
  look(R, now) { const L = this.list(R, now), i = this.at(L); return { show: L[i] || null, more: Math.max(0, L.length - 1) }; }
  next() { this.turn++; }
  away(w) { if (w.end) this.done = this.done.filter((d) => d.k !== w.k); else this.off.set(w.id, w.stage); this.turn = 0; }
}

/* ---------- one line after the other ---------- */
export const AGAIN = 60000, MOST = 4; /* the same one not twice within a minute, and no more than four waiting */
/* how long it must be there to be read */ export const least = (t) => clamp(String(t).length * 45, 1800, 4200);
/* rank: 3 an answer to something he has just done, which shows at once; 2 news he'd be sorry to miss; 1 news; 0 small news */
export class Queue {
  constructor() { this.on = null; this.L = []; this.told = new Map(); }
  /* returns false when it isn't taken */
  add(m, now) {
    if (!m.t) return false; if (m.rank < 3) { if (now - (this.told.get(m.t) ?? -1e9) < AGAIN || this.L.some((q) => q.t === m.t) || this.on && this.on.t === m.t) return false; }
    if (m.rank === 3) { const c = this.on; /* news that he hasn't had time to read comes back afterwards */ if (c && c.rank > 0 && c.rank < 3 && now - c.from < least(c.t)) { this.told.delete(c.t); this.L.unshift(c); } this.show(m, now); return true; }
    this.L.push({ ...m, came: now }); this.L.sort((a, b) => b.rank - a.rank || a.came - b.came); if (this.L.some((q) => q.rank > 1)) this.L = this.L.filter((q) => q.rank > 0); while (this.L.length > MOST) this.L.pop(); this.next(now); return this.L.some((q) => q.t === m.t) || !!this.on && this.on.t === m.t;
  }
  show(m, now) { this.on = { ...m, from: now, until: now + m.ms }; this.told.set(m.t, now); if (this.told.size > 60) for (const [k, t] of this.told) if (now - t > AGAIN) this.told.delete(k); }
  /* goes on to the next when this one has had its time. Returns when to look again, or 0 */
  next(now) { const c = this.on; if (c) { const end = this.L.length ? Math.min(c.until, c.from + least(c.t)) : c.until; if (now < end) return end; this.on = null; } this.L = this.L.filter((q) => now - (q.came || now) < (q.rank > 1 ? 90000 : 25000)); /* while he is setting something down, news waits */ if (this.L.length && this.hold && this.hold()) return now + 500; const m = this.L.shift(); if (m) this.show(m, now); return this.on ? this.next(now) : 0; }
  /* he has opened something else: an old answer and small news go, the rest stays. An answer to the very tap that opened it stays too */ hush(now) { const c = this.on; if (c && (c.rank === 3 || c.rank === 0) && now - c.from > 500) this.on = null; }
}

/* ---------- where things lie ---------- boxes: { left, top, right, bottom }, as the page measures them */
const hits = (b, x0, y0, x1, y1) => x1 > b.left && x0 < b.right && y1 > b.top && y0 < b.bottom;
/* a line of w by h: over whatever is open at the bottom, and where there is no room left over that, along the very top. low: what is open at the bottom; high: what hangs at the top. Returns { at, up } */
export function roost(w,h,W,H,low=[],high=[],placing=false){
  const safeTop=10, safeBot=14;
  const x0=Math.max(0,(W-w)/2), x1=Math.min(W,(W+w)/2);
  const horiz=b=>b && Number.isFinite(b.left) && Number.isFinite(b.right) && (b.right-b.left)>1 && b.right>x0 && b.left<x1;
  const lowTops=low.filter(b=>horiz(b) && Number.isFinite(b.top) && (b.bottom===undefined || (b.bottom-b.top)>1 && b.bottom>0)).map(b=>b.top).filter(t=>t>safeTop && t<=H);
  const highBots=high.filter(b=>horiz(b) && Number.isFinite(b.bottom) && (b.top===undefined || (b.bottom-b.top)>1 && b.top<H)).map(b=>b.bottom).filter(bt=>bt>=0 && bt<H-safeBot);
  const floor=Math.min(H-safeBot, ...lowTops);
  const roof=Math.max(safeTop, ...highBots);
  const maxUp=Math.max(safeBot, Math.round(H-safeTop-h));
  const clampUp=u=>clamp(Math.round(u), safeBot, maxUp);
  if(floor-10-h<roof+6) return {at:"top",up:0};
  // On phones a tall tray puts news directly on the tile at the
  // centre of the map. Keep the message and its dismiss link reachable.
  if(placing && floor-10-h<H/2+46 && floor-10>H/2-46){
    if(roof+8+h>H/2-46 || roof+8+h>H-safeBot) return {at:"top",up:0};
    return {at:"above",up:clampUp(H-roof-8-h)};
  }
  const up=clampUp(H-floor+10);
  if(H-up-h<safeTop) return {at:"top",up:0};
  return {at:"above",up};
}
/* the mark for raiders he can't see. p: where they are on the screen, or off it; r: half its size. It goes from the open middle towards them until something is in its way, and turns towards them: [x, y, angle] */
export function markAt(p, W, H, boxes = [], r = 31) {
  const free = (x, y) => !boxes.some((b) => hits(b, x - r, y - r, x + r, y + r)), mid = boxes.filter((b) => b.right > W / 2 - r && b.left < W / 2 + r), y0 = Math.max(r, ...mid.filter((b) => (b.top + b.bottom) / 2 < H / 2 && b.top < H * .4).map((b) => b.bottom)), y1 = Math.min(H - r, ...mid.filter((b) => (b.top + b.bottom) / 2 >= H / 2).map((b) => b.top)), cx = W / 2, cy = y1 > y0 ? (y0 + y1) / 2 : H / 2, dx = p[0] - cx, dy = p[1] - cy, d = hyp(dx, dy) || 1;
  const m = r + 3, k = Math.min(1 - Math.min(.9, 44 / d), dx ? ((dx > 0 ? W - m : m) - cx) / dx : 1e9, dy ? ((dy > 0 ? H - m : m) - cy) / dy : 1e9); let x = cx, y = cy, ok = false; for (let t = 0; t <= k * d; t += 5) { const X = cx + dx / d * t, Y = cy + dy / d * t; if (free(X, Y)) { x = X; y = Y; ok = true; } else if (ok) break; }
  if (!ok) { /* the middle is taken as well: the nearest place that isn't */ let bd = 1e9; for (let Y = m; Y <= H - m; Y += 10) for (let X = m; X <= W - m; X += 10) { const e = hyp(X - cx - dx * k, Y - cy - dy * k); if (e < bd && free(X, Y)) { bd = e; x = X; y = Y; } } }
  return [x, y, Math.atan2(p[0] - x, y - p[1])];
}

/* ====================== on the page ====================== */
const ICONS = { raid: "M12 3l7 2.500v5.500c0 5-3 8-7 10-4-2-7-5-7-10V5.500zM9 9l6 6M15 9l-6 6", fire: "M12 21c-4 0-6.500-2.600-6.500-6 0-4 3.500-5.500 4-10 3 1.500 4.500 4 4.500 6.500 1-.5 1.500-1.500 1.700-2.700 1.800 1.700 2.800 3.900 2.800 6.200 0 3.400-2.500 6-6.500 6z", food: "M12 21V9M12 9c-3 0-4-2-4-5 3 0 4 2 4 5zm0 0c3 0 4-2 4-5-3 0-4 2-4 5zM12 15c-3 0-4-2-4-5 3 0 4 2 4 5zm0 0c3 0 4-2 4-5-3 0-4 2-4 5z", cold: "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500", done: "M12 3l7 2.500v5.500c0 5-3 8-7 10-4-2-7-5-7-10V5.500zM8.500 11.500l2.500 2.500 4.500-5", store: "M4 10l8-5 8 5v9H4v-9zm4 9v-5h8v5", build: "M14.5 5.5l4 4-9 9-4-4 9-9zM7 7l3 3" }, svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/* the topmost page that is open over the town, if one is. Whatever isn't in it can't be seen or tapped */
const over = () => { const L = document.querySelectorAll("dialog[open]"); return L[L.length - 1] || null; };
export class Voice {
  /* o: { $, el, boxes: () => [[selector, box]], test } */
  constructor(o) { Object.assign(this, o); this.Q = new Queue(); this.about = ""; this.mute = false; this.touched = -1e9; this.log = []; this._seq = 0; for (const t of ["pointerdown", "pointerup", "keydown"]) addEventListener(t, () => { this.touched = performance.now(); }, true); if (typeof addEventListener === "function") { addEventListener("resize", () => this.perch()); if (typeof visualViewport !== "undefined" && visualViewport) visualViewport.addEventListener("resize", () => this.perch()); } }
  /* a line from anywhere in the game. What he has just asked for is answered at once; what happens by itself waits its turn, the greater before the smaller. How long somebody wanted it to be there says how great it is */
  say(t, ms = 5500, label, fn, keep) { if (this.mute || !t) return; const now = performance.now(), hasAct = typeof fn === "function" && !!label, mine = !!keep || this.test || !this.about && now - this.touched < 1200, showMs = this.test ? ms : Math.max(ms, 5000), effMs = !this.test && hasAct ? Math.max(showMs, 8000) : showMs, id = ++this._seq, entry = { id, at: Date.now(), text: String(t), label: label || "", category: this.about || "general", hasAction: hasAct, fn: hasAct ? fn : null, acted: false, dismissed: false, reachable: false }; this.log.push(entry); if (this.log.length > 60) this.log.shift(); const m = { id, entry, t, ms: effMs, label, fn, keep: !!keep, rank: mine ? 3 : hasAct || ms >= 8000 ? 2 : ms >= 4000 ? 1 : 0 }; if (this.Q.add(m, now)) this.tick(); }
  history(limit = 30) { return this.log.slice(-limit).reverse().map(({ fn, ...rest }) => rest); }
  save(limit = 30) {
    return this.log.slice(-limit).map(({ fn, ...rest }) => ({
      id: rest.id,
      text: typeof rest.text === "string" ? rest.text : "",
      category: rest.category || "info",
      label: rest.label || "",
      hasAction: !!rest.hasAction,
      acted: !!rest.acted,
      dismissed: !!rest.dismissed,
      reachable: rest.reachable !== false,
      at: Number.isFinite(rest.at) ? rest.at : Date.now(),
    }));
  }
  restore(entries) {
    if (!Array.isArray(entries) || !entries.length) return;
    const seen = new Set(this.log.map((e) => e.id));
    for (const raw of entries.slice(-40)) {
      if (!raw || typeof raw.text !== "string" || !raw.text) continue;
      const id = Number.isFinite(raw.id) ? raw.id : (typeof raw.id === "string" && raw.id ? raw.id : ++this._seq);
      if (seen.has(id)) continue;
      seen.add(id);
      if (Number.isFinite(id)) this._seq = Math.max(this._seq, id);
      this.log.push({
        id,
        text: raw.text,
        category: raw.category || "info",
        label: raw.label || "",
        hasAction: !!raw.hasAction,
        acted: !!raw.acted,
        dismissed: !!raw.dismissed,
        reachable: raw.reachable !== false,
        at: Number.isFinite(raw.at) ? raw.at : Date.now(),
        fn: null,
      });
    }
    if (this.log.length > 40) this.log.splice(0, this.log.length - 40);
  }
  pendingActions() { return this.log.filter((e) => e.hasAction && !e.acted).slice(-10).reverse(); }
  triggerEvent(id) { const e = this.log.find((q) => q.id === id); if (!e || e.acted || !e.fn) return false; e.acted = true; e.fn(); return true; }
  /* while f runs, whatever is said is news about this */ tell(k, f, mute = false) { const was = [this.about, this.mute]; this.about = k; this.mute = mute; try { return f(); } finally { [this.about, this.mute] = was; } }
  tick() { const e = this.$("#toast"), Q = this.Q, now = performance.now(); if (Q.on && Q.on === this.up && !e.classList.contains("on")) Q.on = null; /* somebody took it off the screen */ const at = Q.next(now); clearTimeout(this.T); if (Q.on !== this.up) { this.up = Q.on; if (!Q.on) { e.classList.remove("on", "keep"); e.replaceChildren(); e.onclick = null; e.dataset.at = ""; if (typeof document !== "undefined" && e.parentNode && e.parentNode !== document.body && !over()) document.body.append(e); } else { const m = Q.on; const dismiss = () => { if (m.entry && !m.entry.acted) m.entry.dismissed = true; e.classList.remove("on", "keep"); this.tick(); }; e.onclick = (ev) => { if (!ev.target || !ev.target.closest || !ev.target.closest("button")) dismiss(); }; e.replaceChildren(this.el("span", { class: "msg" }, m.t), ...(m.label ? [this.el("button", { type: "button", class: "go", onclick: (ev) => { ev.stopPropagation(); if (m.entry) m.entry.acted = true; dismiss(); m.fn(); } }, m.label), this.el("button", { type: "button", class: "x", "aria-label": "Dismiss", onclick: (ev) => { ev.stopPropagation(); dismiss(); } }, "×")] : [])); e.classList.toggle("keep", !!m.keep); e.classList.add("on"); this.perch(); } } if (at) this.T = setTimeout(() => this.tick(), Math.max(60, at - now)); }
  hush() { this.Q.hush(this.test ? 1e15 : performance.now()); this.tick(); requestAnimationFrame(() => this.perch()); }
  /* it finds its place anew whenever something opens or closes under it */
  perch() {
    const e = this.$("#toast"); if (!e) return;
    const d = over(), home = d || document.body;
    if (e.parentNode !== home || (!d && e.nextElementSibling)) home.append(e);
    if (!e.classList.contains("on")) return;
    if (d) { e.dataset.at = "page"; this._markReachable(e); return; }
    const B = this.boxes(true).filter(([k]) => k !== "#toast.on");
    /* Its width depends on where it stands, and where it stands on what its width reaches. Measured where it happened to be, it found room below when it was above and above when it was below, four times a second (Joseph, 31 Dec 2026: "the notification is flashing from top to bottom repeatedly").
       So it is always measured as it lies at the bottom, and it looks for a place again only when the line is another one or something has opened, closed or moved */
    const key = (this.up && this.up.id || "") + "|" + innerWidth + "x" + innerHeight + "|" + (document.body.dataset.mode || "") + "|" + B.map(([k, b]) => k + [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v / 4)).join()).join(";");
    if (this.nest && this.nest.key === key && this.nest.at === e.dataset.at) { this._markReachable(e); return; }
    e.dataset.at = "above"; const size = e.getBoundingClientRect(), r = { width: size.width, height: e.offsetHeight || size.height };
    if (!r.width) { e.dataset.at = ""; if (typeof requestAnimationFrame === "function" && !this._raf) { this._raf = true; requestAnimationFrame(() => { this._raf = false; this.perch(); }); } return; }
    const low = B.filter(([k]) => ["#card", "#tray", "#dock", "#army"].includes(k)).map((b) => b[1]);
    const high = B.filter(([k]) => ["#warn", "#stores", "#store-pop", "#pills", "#goal", "#works", "#alarm", "#storm", "#top", "#saved"].includes(k)).map((b) => b[1]);
    const find = (L) => roost(r.width, r.height, innerWidth, innerHeight, L, high, document.body.dataset.mode === "build");
    /* the buttons at the side are in its way only where it would lie on them: they end far above the bottom */ let q = find(low); const side = B.find(([k]) => k === "#side"); if (side && q.at === "above" && hits(side[1], (innerWidth - r.width) / 2, innerHeight - q.up - r.height, (innerWidth + r.width) / 2, innerHeight - q.up)) q = find([...low, side[1]]);
    if (e.dataset.at !== q.at) e.dataset.at = q.at;
    const up = q.at === "above" ? q.up + "px" : "";
    if (e.style.getPropertyValue("--up") !== up) e.style.setProperty("--up", up);
    const after = e.getBoundingClientRect();
    if (after.height > 0 && (after.bottom > innerHeight - 4 || after.top < 4)) {
      e.dataset.at = "top";
      e.style.setProperty("--up", "");
    }
    this.nest = { key, at: e.dataset.at }; this._markReachable(e);
  }
  _markReachable(e) {
    if (!this.up || !this.up.entry || !this.up.entry.hasAction) return;
    if (this.isActionReachable()) this.up.entry.reachable = true;
  }
  isActionReachable(kind = "") {
    if (typeof document === "undefined") return true;
    const card = this.$("#card");
    if (kind === "court" && card && !card.hidden && card.querySelector && card.querySelector(".judge")) return "open";
    const dlg = over();
    if (kind === "traders" && dlg && dlg.dataset && dlg.dataset.k === "bazaar") return "open";
    if ((kind === "court" || kind === "traders") && dlg && dlg.dataset && dlg.dataset.k === "town-news") return "open";
    const e = this.$("#toast");
    if (!e || !e.classList.contains("on")) return false;
    if (kind && this.up) {
      const cat = (this.up.entry && this.up.entry.category) || "";
      const lbl = this.up.label || "";
      if (kind === "court" && cat !== "court" && !/^Hear (them|him|her)$/i.test(lbl)) return false;
      if (kind === "traders" && cat !== "tell" && !/^Meet them$/i.test(lbl)) return false;
    }
    const btn = e.querySelector && e.querySelector("button.go");
    if (!btn) return false;
    const r = btn.getBoundingClientRect();
    const W = typeof innerWidth === "number" ? innerWidth : 9999;
    const H = typeof innerHeight === "number" ? innerHeight : 9999;
    if (!(r.width >= 20 && r.height >= 20 && r.left >= 0 && r.top >= 0 && r.right <= W && r.bottom <= H)) return false;
    if (typeof document.elementFromPoint === "function") {
      const cx = Math.min(W - 1, Math.max(0, r.left + r.width / 2));
      const cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || (hit !== btn && !btn.contains(hit))) return false;
    }
    return true;
  }
}
export class Strip {
  /* o: { C, $, el, voice, goTo, does: { name: (w) => … }, leave: () => out of the street, test } */
  constructor(o) {
    Object.assign(this, o); const { $, el } = this, C = this.C; this.W = new Watch(); this.shown = null; this.low = 0; this.quiet = !!o.test; /* the proofs ask for it when they want it */
    /* what hangs under the stores is one column now, so nothing in it can lie over anything else in it */ this.pills = el("div", { id: "pills" }); $("#stores").after(this.pills); this.pills.append(...["#goal", "#works", "#alarm", "#storm"].map((q) => $(q)).filter(Boolean));
    this.text = el("p", { role: "alert" }); this.sign = el("i"); this.go = el("button", { type: "button", class: "act go", onclick: () => this.act() }); this.more = el("button", { type: "button", class: "more", onclick: () => { this.W.next(); this.frame(true); } }); this.x = el("button", { type: "button", class: "ib x", "aria-label": "Put this away", onclick: () => { const w = this.shown; if (w) this.W.away(w); this.frame(true); $("#stores").focus({ preventScroll: true }); } }); this.x.innerHTML = svg("M6 6l12 12M18 6L6 18");
    this.box = el("section", { id: "warn", "aria-label": "Warning", hidden: true }, this.sign, this.text, el("div", { class: "do" }, this.go, this.more, this.x)); $("#stores").after(this.box);
    /* what the realm says is heard here first. What the strip tells isn't said again, and everything else is news */ const V = this.voice, hear = C.heard; C.heard = (e) => { const told = !this.quiet && this.W.hear(e, performance.now()); V.tell(e.type, () => hear.call(C, e), told); if (told) this.frame(true); }; for (const [q, m] of [[C, "tribute"], [C, "welcome"], [C.folk, "news"], [C.bazaar, "tell"]]) if (q && q[m]) { const f = q[m]; q[m] = (...a) => V.tell(m, () => f.apply(q, a)); }
  }
  act() { const w = this.shown; if (!w || !w.act) return; if (this.leave) this.leave(); const d = over(); if (d) d.close(); const f = this.does[w.act[1]]; if (f) f(w); else if (this.C && typeof this.C.next === 'function') this.C.next({ id: w.act[1] }); this.frame(true); }
  /* four times a second is enough */
  frame(now) {
    const t = performance.now(); if (!now && t - (this.t || 0) < 240) return; this.t = t; if (this.live) this.live(); if (this.quiet) { this.voice.tick(); this.voice.perch(); return; } const { show: w, more } = this.W.look(this.C.R, t), b = this.box, d = over(), body = document.body;
    if (b.parentNode !== (d || body)) { if (!d) this.$("#stores").after(b); else if (d.querySelector(":scope>header")) d.querySelector(":scope>header").after(b); else d.append(b); }
    if (w) { if (b.dataset.k !== w.k) b.dataset.k = w.k; if (b.dataset.tone !== w.tone) b.dataset.tone = w.tone; if (this.pic !== w.icon) { this.pic = w.icon; this.sign.innerHTML = svg(ICONS[w.icon]); } if (this.text.textContent !== w.text) this.text.textContent = w.text; const g = w.act ? w.act[0] : "", m = more ? `and ${more} more` : ""; if (this.go.textContent !== g) this.go.textContent = g; this.go.hidden = !g; if (this.more.textContent !== m) { this.more.textContent = m; this.more.setAttribute("aria-label", more ? `${Cap(say(more))} more ${more === 1 ? "warning" : "warnings"}. Show the next` : ""); } this.more.hidden = !m; }
    if (w && (!this.shown || w.id !== this.shown.id) && !w.end && navigator.vibrate) navigator.vibrate(w.rank > 70 ? [30, 60, 30] : 14); this.shown = w; if (b.hidden === !!w) b.hidden = !w; const k = w ? w.k : ""; if ((body.dataset.warn || "") !== k) k ? body.dataset.warn = k : delete body.dataset.warn; this.room(); this.brim(); this.voice.tick(); this.voice.perch();
  }
  /* a store that has just become full is said once, with what would hold more. Not again before it has been well under it */
  brim() { const R = this.C.R, was = this.full = this.full || {}; if (R.free || !R.any) return; for (const r of FIVE) { const on = R.res[r] >= R.cap[r] * .999; if (on && was[r] === false) this.voice.tell("full", () => this.voice.say(`Your ${r === "gold" ? "treasury" : r + " store"} is full. ${holds(R, r)}`, 4200, "Your stores", () => this.C.ledger())); if (on || was[r] === undefined) was[r] = on; else if (R.res[r] < R.cap[r] * .9) was[r] = false; } }
  /* how far down the strip reaches: a tall card stops under it. And when a card is so tall that it reaches the line of pills, they step aside */
  room() { const body = document.body, r = this.shown && !over() ? this.box.getBoundingClientRect() : null; this.low = r && r.height ? Math.round(r.bottom + 8) : 0; this.wide = this.low ? r.right : 0; const v = this.low ? this.low + "px" : ""; if (this.v !== v) { this.v = v; v ? body.style.setProperty("--warned", v) : body.style.removeProperty("--warned"); } const c = this.$("#card"), p = this.pills.getBoundingClientRect(), q = !c.hidden && c.getBoundingClientRect(), tall = !!q && q.height > 0 && p.height > 0 && hits(q, p.left, p.top, p.right, p.bottom - 1); if (tall !== !!body.dataset.tall) tall ? body.dataset.tall = "1" : delete body.dataset.tall; }
}

/* The Beacon (homework FD-35; Joseph, 24 Dec 2026: "build the Beacon: All ten stages, with costs, rules, words, sounds, tests and a FORT-1 step. Every load is carried, and it takes several real weeks" ·
   "Give it one use: at night, raiders are seen when the light passes over them").
   It is built out of what the town can spare. Nothing is paid ahead: a carrier who has nothing else to do looks what the masons need most, and takes a load of it if the stores hold more than the town keeps for itself. So it never
   stands in the way of another building, of a workshop or of supper. Builders who are wanted somewhere else go there first and come back afterwards.
   What a stage takes, how far it is and what has come stand in realm.works like any other job (won: 1), so that the site, the builders and the carriers are seen the way they always are. The difference: need is the whole stage,
   ord is what has left the stores for it so far, got what has been set down there.
   No drawing here: beacon.js is the building, lantern.js the light. */
import { sum, CALL, USE, WOOD } from "./goods.js"; import { handCap } from "./haul.js";
/* what a man on foot may bring: small things by the load, of anything else no more than the last few pieces, as everywhere (haul.js, HAND_CAP). Squared blocks are stone too: they come on a cart */
const onFoot = (g, left) => { const c = handCap(g); return c >= MAN && g !== "ashlar" || c > 0 && left <= c; };
export const LAST = 10, wonder = (type) => type === "beacon", /* how high a piece can go */ topOf = (type) => (wonder(type) ? LAST : 5);
export const MAN = 20, CART = 160, /* what a man and a cart take (haul.js) */ HEAP = 1920, /* what may lie beside the site: twelve cartloads */ LEAN = 320, /* and what lies there when he comes back from somewhere: two, so that the carts roll while he is looking */ GANG = 4, /* so many find room on the scaffold */ ONFOOT = 2, CARTS = 2; /* no more than this are on the way to it at once, so that the streets stay clear and a cart is there for whoever else needs one */
/* the ten stages. name: on the card. now: what they are doing. did: what the town's book says when it stands. talk: what people say meanwhile. goods: what goes into it */
const S = (name, now, did, talk, goods) => ({ name, now, did, talk, goods });
export const STAGES = [null,
  S("The footing", "The masons have pegged out eight sides with cords and are digging down to firm ground.", "The masons pegged out eight sides on the grass, dug down to firm ground and laid the first stones of the Beacon.", ["They're digging a hole you could lose the chapel in, my lord.", "Eight sides, my lord. I counted the pegs."], { stone: 9600, logs: 2400, beams: 900, planks: 900, lime: 800, iron: 120, tools: 40, rope: 60 }),
  S("The terrace", "The terrace is going up on all eight sides, and a star of winds is being laid in the pavement.", "The terrace of the Beacon was finished, with a star of winds laid in its pavement.", ["The children play on the star of winds. Everybody wants to be the north, my lord.", "You can stand on it already and see over the roofs."], { stone: 12000, ashlar: 2400, brick: 900, lime: 1500, logs: 1000, beams: 1200, planks: 700, iron: 160, tools: 40, rope: 100 }),
  S("The ramp", "The arches of the ramp are being turned, one after the other, and the great foot rises behind them.", "The last arch of the ramp was closed, and the way up to the Beacon's foot was open.", ["An ox walked up that ramp, my lord. He looked surprised himself.", "They pulled the wood out from under the arches and it stood. I held my breath."], { stone: 9000, ashlar: 4200, brick: 900, lime: 1600, beams: 2400, planks: 1200, iron: 240, tools: 60, rope: 100 }),
  S("The door", "The door is being hung under its arch, and two lions are being cut for the ramp.", "The door of the Beacon was hung, and two stone lions lay down on either side of the ramp.", ["Have you seen the lions, my lord? One of them looks like the baker.", "My cousin forged a hinge for that door. One hinge, a whole week."], { stone: 9400, ashlar: 4800, lime: 1500, beams: 1800, planks: 1400, iron: 900, charcoal: 200, tools: 60, rope: 80 }),
  S("The great foot", "The great foot is being closed at the top, and inside it the ring of the white tower begins.", "The great foot of the Beacon was closed, with a walk all round it, and the white tower was begun.", ["You can walk all round the top now. I went twice.", "That's the foot, they say. Only the foot!"], { stone: 11000, ashlar: 4800, brick: 800, lime: 1700, beams: 1800, planks: 900, iron: 240, tools: 60, rope: 100 }),
  S("The stair", "The white tower is climbing, and the stair winds round it, step by step.", "The stair went all the way round the white tower, and its top step lay higher than any roof.", ["I went up the stair and had to sit down, my lord. What a view.", "White stone, all of it. It hurts your eyes at noon."], { stone: 7600, ashlar: 7400, logs: 900, lime: 1600, beams: 2200, planks: 1100, iron: 260, tools: 80, rope: 140 }),
  S("The horn blowers", "Four horn blowers are being cast in bronze for the corners of the walk, and the tower goes on up.", "Four horn blowers of bronze were set on the corners of the Beacon, one for every wind.", ["Four men of bronze, my lord, and not one of them asks for wages.", "They poured the third one twice. We don't talk about it."], { stone: 6800, ashlar: 7200, lime: 1400, beams: 2000, planks: 1000, iron: 1800, charcoal: 500, tools: 80, rope: 160, gold: 200 }),
  S("The gallery", "The gallery is being set on its corbels, and lamps are being hung all along the stair.", "The gallery of the Beacon was finished, and in the evening the lamps were lit all the way up the stair.", ["They lit the stair last night. It looked like a road into the sky.", "The keepers have a house up there now. Nobody will knock on their door by accident."], { stone: 6600, ashlar: 7800, lime: 1500, beams: 2600, planks: 1700, rooftile: 400, glass: 120, iron: 600, tools: 80, rope: 160 }),
  S("The fire", "Eight posts are going up for the lantern, with the bowl for the fire in the middle.", "The first fire burned on top of the Beacon, and everybody stood outside and looked up.", ["I can see to milk by it, my lord. In the middle of the night!", "Wood goes up on a rope all day. That fire eats better than I do."], { stone: 3000, ashlar: 4800, logs: 1200, lime: 800, beams: 6400, planks: 2800, iron: 2200, charcoal: 500, firewood: 600, tools: 80, rope: 240 }),
  S("The golden dome", "The dome is being closed with planks and covered in gold leaf, and the mirrors are being polished.", "The Beacon was finished. Its mirrors turned for the first time, and the light went over the whole land.", ["When the light comes by I wave, my lord. I know it's silly.", "Nobody creeps up on us any more. Not with that."], { ashlar: 2400, lime: 600, beams: 3200, planks: 5600, iron: 2600, charcoal: 600, glass: 60, cloth: 40, gold: 2400, tools: 100, rope: 240 })];
/* seconds of work with four builders in the scaffold. A town works on for up to eight hours each time he is away, at half pace: about ten full hours in a real day, so a stage is between two and three of them */
export const secsOf = (l) => 56000 + 1.55 * sum(STAGES[l].goods);
/* who makes what the masons ask for, and what they take when nobody in town does: [instead, how much of it for one] */
export const MAKER = { ashlar: ["masonry", 1], brick: ["kiln", 1], rooftile: ["kiln", 3], lime: ["limekiln", 1], rope: ["ropewalk", 1], tools: ["smithy", 1], glass: ["glassworks", 1], charcoal: ["charcoal", 1], cloth: ["weaver", 1], iron: ["mine", 1], firewood: ["lumber", 1] };
export const INSTEAD = { ashlar: ["stone", 1.5], brick: ["stone", 1], rooftile: ["planks", 1], lime: ["stone", 2], rope: ["logs", 2], tools: ["iron", 4], glass: ["planks", 2], charcoal: ["logs", 2], cloth: ["planks", 2], iron: ["beams", 3], firewood: ["logs", 1] };
/* what the town keeps of each before the Beacon gets any. Of wood, stone, iron and gold it is a third of what the stores hold; the rest is counted out */
export const KEEPS = { ashlar: 90, brick: 70, rooftile: 60, lime: 60, rope: 60, tools: 12, glass: 14, charcoal: 90, cloth: 60 }; const PART = { logs: .4, beams: .35, planks: .25 }, /* a workshop makes this much more than usual while the masons want it */ MORE = 300;
/* the fire: what the bowl holds, how much it burns in a minute, and when somebody is sent for more */
export const BOWL = 240, BURNS = 8, LOW = 120, BRING = 80;
/* the light. h: how high the fire is above the ground, until the model says so itself */
export const TURN = 40, REACH = 90, FULL = 60, HALF = 4.5 * Math.PI / 180, SOFT = 1.6 * Math.PI / 180, HIGH = 13.5; const TAU = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
/* raiders in the dark: they set out this many seconds before the raid, creep, and stay seen this long after the light has gone on. The light shows them and no more: how many come, how strong they are and how far anybody shoots is not the Beacon's business */
export const AHEAD = 240, CREEP = .10, SEEN = 7, /* so little light is enough to be seen by */ GLIMPSE = .15;
/* where the arm points, and whether a spot lies in one of the two. The same sums as lantern.js, without its shadows */
export const angle = (t) => (t / TURN * TAU) % TAU;
export function plain(o, x, y, t) { const dx = x - o.x, dy = y - o.y, d = hyp(dx, dy); if (d > REACH || !(o.on > 0)) return 0; if (d < 1) return o.on; let a = Math.abs(Math.atan2(dx, dy) - angle(t)) % Math.PI; a = Math.min(a, Math.PI - a); return o.on * (1 - smooth((a - HALF + SOFT) / (2 * SOFT))) * (1 - smooth((d - FULL) / (REACH - FULL))); }
/* from dusk to dawn, a little at a time */
export const dark = (h) => (h >= 12 ? smooth((h - 19.3) / 1.1) : 1 - smooth((h - 5.3) / 1.1));
const big = (n) => Math.round(n).toLocaleString("en-US"), WORDS = "no one two three four five six seven eight nine ten eleven twelve".split(" "), say = (n) => WORDS[n] || big(n), Cap = (s) => s[0].toUpperCase() + s.slice(1), and = (L) => (L.length > 1 ? `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}` : L[0] || "");
const SIDES = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"]; export const sideOf = (x, y) => SIDES[(Math.round(Math.atan2(y, x) / Math.PI * 4) + 8) % 8];
export class Wonder {
  constructor(R, save) { this.R = R; R.wonder = this; this.bowl = save && save.bowl > 0 ? Math.min(BOWL, +save.bowl) : 0; this.loads = save && save.loads > 0 ? +save.loads : 0; this.off = !!(save && save.off); this.dry = 0; this.lent = {}; this.sw = 0; this.fire = HIGH; /* main.js: lift(b, l) puts the next stage on the land */ this.lift = null; }
  save() { const p = this.wood(); return { bowl: Math.round((this.bowl + (p ? sum(p.need) : 0)) * 10) / 10, loads: Math.round(this.loads * 10) / 10, ...(this.off ? { off: 1 } : {}) }; }
  /* the one there is, and the work on it */
  get b() { const T = this.R.w.town(); if (T !== this.T) { this.T = T; this.own = T.find((b) => wonder(b.type)) || null; } return this.own; }
  get id() { return this.b ? this.b.id : ""; } get w() { const b = this.b, w = b && this.R.works[b.id]; return w && w.won ? w : null; }
  /* how many stages stand */
  stage() { const b = this.b, w = b && this.R.works[b.id]; return !b ? 0 : w && w.k === "up" ? 0 : w && w.k === "grow" && w.was ? w.was.level || 1 : b.level || 1; }

  /* ---- a stage is begun ---- (realm.js, job) */
  begin(w, b, k) {
    if (k === "down") { /* very little of a tower that comes down can be used again */ const o = {}, l = w.was ? w.was.level || 1 : b.level || 1; for (let i = 1; i <= l; i++) { const G = STAGES[i].goods; o.stone = (o.stone || 0) + ((G.stone || 0) + (G.ashlar || 0)) * .05; o.beams = (o.beams || 0) + (G.beams || 0) * .05; o.iron = (o.iron || 0) + (G.iron || 0) * .1; } w.salv = Object.fromEntries(Object.entries(o).map(([g, n]) => [g, Math.floor(n / 10) * 10]).filter((e) => e[1])); w.T = 420; const H = this.R.haul; if (H && H.loads.beacon) { H.drop("beacon", H.loads.beacon); delete H.loads.beacon; } return w; }
    const l = clamp(b.level || 1, 1, LAST); Object.assign(w, { won: 1, need: { ...STAGES[l].goods }, got: {}, ord: {}, T: this.R.free ? 420 : secsOf(l), pri: 0, men: 0 }); delete w.hewn; if (this.off) w.held = 1; this.dry = 0; if (this.R.free) { w.ord = { ...w.need }; w.got = { ...w.need }; } else this.fit(w); return w;
  }
  /* a workshop that could make it, good enough for it */
  makes(g) { const m = MAKER[g]; if (!m) return true; const R = this.R; return R.w.town().some((b) => b.type === m[0] && (b.level || 1) >= m[1] && !(R.works[b.id] && R.works[b.id].k === "up") && !(R.stopped && R.stopped[b.id])); }
  /* what nobody here makes and nobody has brought: the masons do it another way, with more of what there is. all: this one, however it is; most: only so much of it */
  fit(w, all = "", most = 1e9) { for (const g of Object.keys(w.need)) { const n = Math.min(most, w.need[g] - (w.ord[g] || 0)), I = INSTEAD[g]; if (!I || !(n >= .5) || g !== all && (all || this.makes(g) || this.spare(g) >= MAN)) continue; w.need[g] -= n; if (w.need[g] < .5) delete w.need[g]; const m = Math.round(n * I[1]); w.need[I[0]] = (w.need[I[0]] || 0) + m; if (I[0] === "iron" && !all && !this.makes("iron")) this.fit(w); } return w; }

  /* ---- what the town can spare ---- */
  /* the floor: what stays in the stores whatever the masons say */
  floor(g) { const R = this.R, c = R.cap || {}; if (WOOD.includes(g)) return (c.wood || 0) / 3 * PART[g]; if (g === "firewood") return Math.max(160, (c.firewood || 0) * (R.chill > .1 ? .5 : .2)); if (g === "stone" || g === "iron" || g === "gold") return (c[g] || 0) / 3; return KEEPS[g] ?? (c[g] || 180) / 3; }
  spare(g) { const R = this.R, p = R.res, r = WOOD.includes(g) ? "wood" : g; if (R.free) return 1e9; if (this.lent[r] > R.t) return 0; const n = (p[g] || 0) - this.floor(g); return Math.max(0, r === "wood" ? Math.min(n, p.wood - (R.cap.wood || 0) / 3) : n); }
  /* he wanted something else and there wasn't enough for it: the Beacon leaves that good alone for five minutes */
  yield(r) { this.lent[r] = this.R.t + 300; }
  /* how much more of a good the workshops should make than they would for the town alone (trades.js) */
  asks(g) { const w = this.w; if (!w || w.held || !w.need[g]) return 0; return Math.min(MORE, Math.max(0, w.need[g] - (w.ord[g] || 0))); }
  /* the next load: of all that is still wanted and can be spared, whatever the masons are most behind with */
  next(w, min = MAN, foot = false) { let best = "", low = 9; for (const g of USE) { const n = w.need[g]; if (!n) continue; const o = w.ord[g] || 0, left = n - o; if (foot && !onFoot(g, left)) continue; if (left < .5 || o / n >= low || this.spare(g) < Math.min(left, min)) continue; best = g; low = o / n; } return best; }
  take(w, g, n) { const R = this.R, go = () => { if (!R.free) R.res[g] -= n; }; R.books ? R.books.as("beacon", go) : go(); w.ord[g] = (w.ord[g] || 0) + n; this.loads += n / CART; this.dry = 0; }
  /* ---- somebody has nothing to do ---- (haul.js, pick) */
  pick(h) {
    const R = this.R, H = R.haul, w = this.w, b = this.b; if (!w || w.held || !H) return false; if (H.hands.filter((q) => q.w === b.id && !q.of && !!q.cart === !!h.cart).length >= (h.cart ? CARTS : ONFOOT)) return false; const room = HEAP - sum(H.lies(w)) - sum(H.coming(b.id)), cap = Math.min(h.cart ? CART : MAN, room); if (cap < MAN) return false;
    const had = H.left(b.id, w); let g = USE.find((k) => had[k] > .01 && (h.cart || onFoot(k, had[k]))), n = 0; if (g) n = Math.min(cap, had[g], h.cart ? CART : handCap(g)); else { g = this.next(w, MAN, !h.cart); if (!g) return false; n = Math.min(cap, w.need[g] - (w.ord[g] || 0), this.spare(g)); if (n < w.need[g] - (w.ord[g] || 0)) n = Math.floor(n / 10) * 10; if (n < .5 || h.cart && n < MAN * 2 && this.spare(g) < CART && this.next(w, CART)) return false; this.take(w, g, n); }
    const y = H.yard(b.id, w, b), from = H.depot(g, y[0], y[1]); h.w = b.id; h.load = { [g]: n }; h.from = from; if (hyp(h.x - from[0], h.y - from[1]) < .35) { h.st = "load"; h.t = h.cart ? 2.4 : 1.1; } else H.go(h, "go", from[0], from[1]); return true;
  }

  /* ---- time ---- */
  /* how fast it goes with so many at it */
  pace(n) { return Math.pow(clamp(n, 1, GANG) / GANG, .8); }
  second() {
    const R = this.R, b = this.b; if (!b) return; const w = this.w, n = Math.floor(R.t); if (w && !w.held && !R.free) { if (n % 30 === 0) this.fit(w); /* everything but one thing has come, and that isn't to be had: after a quarter of an hour they find another way for a load of it */ if (!this.next(w) && w.wait) { this.dry++; if (this.dry > 900) { this.dry = 600; const g = this.lacks(w).find((k) => INSTEAD[k]); if (g) this.fit(w, g, CART); } } }
    if (!R.works[b.id] && b.id !== this.gone && this.stage() < LAST && this.lift && !R.instant && R.haul) this.lift(b, this.stage() + 1); this.feed(1 / 60);
  }
  /* while he was away: the same work at half pace, load by load, out of what was made in that time. The last stone of a stage waits for him */
  away(mins) {
    const R = this.R, H = R.haul, b = this.b, w = this.w; if (!b || R.free) return; if (w && !w.held && H) { this.fit(w); let left = mins * 30 * this.pace(R.crew || 2); while (left > 1) { const k = Math.min(left, 300), all = sum(w.need), T = w.T, aim = Math.min(all, (w.t + k) / T * all + LEAN); left -= k; for (let i = 0; i < 40 && sum(w.ord) < aim - .5; i++) { const g = this.next(w); if (!g) break; this.take(w, g, Math.min(CART, w.need[g] - (w.ord[g] || 0), this.spare(g))); } w.got = { ...w.ord }; const t = Math.max(w.t, Math.min(T - 1, H.reach(w) * T, w.t + k)); if (t - w.t < k * .2 && !this.next(w)) { this.dry += k; if (this.dry > 900) { this.dry = 600; const g = this.lacks(w).find((v) => INSTEAD[v]); if (g) this.fit(w, g, CART); } } w.t = t; } }
    /* four parts in ten of the time were night */ this.feed(mins * .5 * .42, true);
  }
  /* a stage stands (realm.js, raise) */
  stood(b, k) { if (k === "down") { this.gone = b.id; this.bowl = this.loads = 0; this.off = false; return; } if (k !== "up" && k !== "grow") return; const l = clamp(b.level || 1, 1, LAST); this.R.say("stage", { b, l, x: b.x, y: b.y }); }
  /* he stops it, or lets it go on; and it stays that way through the stages */
  hold(v) { this.off = !!v; const w = this.w; if (w) w.held = v ? 1 : 0; }

  /* ---- the fire ---- it burns from dusk to dawn, from the ninth stage on. Wood is carried to it like anything else */
  wood() { const H = this.R.haul; return H && H.loads.beacon || null; }
  burning() { return this.stage() >= 9 && (this.bowl > 0 || !!this.R.free); }
  feed(mins, gone = false) {
    const R = this.R, H = R.haul, b = this.b; if (this.stage() < 9 || R.free) return; const on = gone ? 1 : dark(R.hour ?? 12) > .02 ? 1 : 0; const p = this.wood(); if (p && sum(p.got) >= sum(p.need) - .01) { this.bowl += sum(p.need); delete H.loads.beacon; }
    /* what can be spared: firewood first, and logs when there is none */ const fuel = () => ["firewood", "logs"].find((g) => this.spare(g) >= BRING), get = (g) => { const go = () => { R.res[g] -= BRING; }; R.books ? R.books.as("beacon", go) : go(); };
    if (gone) { let want = mins * BURNS; while (want > 0) { if (this.bowl < LOW) { const g = fuel(); if (g) { get(g); this.bowl += BRING; } } if (this.bowl <= 0) break; const n = Math.min(want, this.bowl, BRING); this.bowl -= n; want -= n; } return; }
    this.bowl = Math.max(0, this.bowl - mins * BURNS * on); if (this.bowl > LOW || this.wood() || !H) return; const g = fuel(); if (!g) return; get(g); const d = R.door(b); H.loads.beacon = { load: 1, need: { [g]: BRING }, got: {}, yard: [d[0], d[1], 0, 1], t: 0, T: 1, x: Math.floor(d[0]), y: Math.floor(d[1]) };
  }

  /* ---- the light ---- */
  middle() { const b = this.b, f = b.foot || [6, 6, 13, 13]; return [b.x - f[0] + f[2] / 2, b.y - f[1] + f[3] / 2]; }
  /* how bright it is now, 0 to 1; only the finished one has mirrors, and only by night */
  on() { return this.stage() >= LAST && this.burning() ? dark(this.R.hour ?? 12) : 0; }
  /* for lantern.js: where a fire burns between its mirrors. When night falls it knows by itself */
  lamps() { if (this.stage() < LAST || !this.burning()) return []; const [x, y] = this.middle(); return [{ x, y, h: this.fire, on: 1 }]; }
  /* is this spot in the light just now: as he sees it, with everything that stands in its way, when there is a picture (R.lantern), and otherwise by the plain sums */
  hits(x, y, t = this.R.t) { const on = this.on(); if (!(on > 0)) return 0; const L = this.R.lantern; if (L && L.hits) return L.hits(x, y); const [a, c] = this.middle(); return plain({ x: a, y: c, on }, x, y, t); }
  step(dt) { this.sw += dt; if (this.sw < .2) return; this.sw = 0; const R = this.R; if (!this.b || this.stage() < LAST) return; if (!(this.on() > .2)) return; this.sweep(); }
  /* five times a second: who is in the light */
  sweep() {
    const R = this.R, L = R.men.filter((m) => m.side && m.raid && !m.lair && m.hp > 0); if (!L.length) { this.ahead(); return; }
    let any = null; for (const m of L) if (!m.leave && this.hits(m.x, m.y) > GLIMPSE) { m.lit = R.t + SEEN; any = any || m; } /* one that creeps and is struck at runs, and so do the rest */ if (L.some((m) => m.creep > R.t && (m.aim || m.hp < m.max))) for (const m of L) m.creep = 0;
    if (any && R.raid.lit !== any.raid) { R.raid.lit = any.raid; this.catch(L, any); }
  }
  catch(L, m) { const R = this.R, C = R.centre() || this.middle(), n = L.filter((q) => !q.leave).length; for (const q of L) if (!q.leave && hyp(q.x - m.x, q.y - m.y) < 6) q.lit = R.t + SEEN; this.last = { n, side: sideOf(m.x - C[0], m.y - C[1]), t: R.t }; R.say("caught", { n, x: m.x, y: m.y, side: this.last.side, text: caught(n, this.last.side) }); }
  /* a raid that hasn't come yet: for the last four minutes they creep along their road without a torch. If the light passes over them they are there, and everybody knows it */
  ahead() {
    const R = this.R, Q = R.raid; if (R.peace || R.free && !R.army) return; const left = Q.at - R.t; if (left > AHEAD || left < 4) return; const C = R.centre(); if (!C || C[2] < 12) return; if (!Q.plan || Q.plan.n !== Q.n + 1) { const at = R.raidRoad(C); Q.plan = { n: Q.n + 1, at, ver: R.ver || 0 }; } if (!Q.plan.at) return; const p = this.behind(Q.plan.at, C, left * CREEP); if (this.hits(p[0], p[1]) > GLIMPSE) { R.raidNow(C, p, left); R.raid.lit = R.raid.n; const L = R.men.filter((m) => m.raid === R.raid.n && m.hp > 0); if (L.length) this.catch(L, L[0]); }
  }
  /* where they are when they still have s tiles to creep: back along the way they come, or straight away from the town */
  behind(at, C, s) { const R = this.R, w = at.way; if (w && w.length > 1) { const P = [...w].reverse(); let k = s; for (let i = 0; i < P.length - 1; i++) { const d = hyp(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d >= k) return [P[i][0] + (P[i + 1][0] - P[i][0]) * k / (d || 1), P[i][1] + (P[i + 1][1] - P[i][1]) * k / (d || 1)]; k -= d; } return P[P.length - 1].slice(0, 2); } const d = hyp(at[0] - C[0], at[1] - C[1]) || 1; for (let k = s; k > 0; k -= 2) { const x = at[0] + (at[0] - C[0]) / d * k, y = at[1] + (at[1] - C[1]) / d * k, q = R.q(x, y); if (q >= 0 && R.map()[q] === 0) return [x, y]; } return at.slice(0, 2); }
  /* can his archers and towers see this one better than usual */ static lit(m, t) { return m.lit > t; }

  /* ---- in words ---- */
  /* what is still missing and can't be had just now, the greatest part first */
  lacks(w = this.w) { return Object.keys(w.need).filter((g) => w.need[g] - (w.ord[g] || 0) > .5 && this.spare(g) < Math.min(MAN, w.need[g] - (w.ord[g] || 0))).sort((a, b) => (w.need[b] - (w.ord[b] || 0)) - (w.need[a] - (w.ord[a] || 0))); }
  /* the works, for the card, the badge and the page of everything being built: { k, badge, line, more } (foreman.js) */
  words(w = this.w) {
    const R = this.R, H = R.haul, l = clamp(this.b.level || 1, 1, LAST), Q = STAGES[l], pct = Math.floor(clamp(w.t / w.T, 0, 1) * 100), ready = !!H && H.reach(w) >= 1, lack = this.lacks(w), next = this.next(w); if (w.held) return { k: "held", badge: "Stopped", line: "You have stopped the work.", more: "What was built stands as it is, and what was brought lies ready.", pct };
    const team = w.hands > 0 && !(w.eta > 0) ? `${Cap(say(w.hands))} ${w.hands === 1 ? "builder is" : "builders are"} at it.` : w.hands > 0 ? `${Cap(say(w.hands))} ${w.hands === 1 ? "builder is" : "builders are"} on the way.` : "The builders are needed somewhere else, and come back when they are done there.";
    if (!next && !ready && (w.wait || !w.hands) && lack.length) { const g = lack[0]; return { k: "short", badge: `Waits for ${CALL[g]}`, line: `The work waits for ${CALL[g]}.`, more: this.why(g), pct }; }
    if (!sum(w.got) && !w.hands) return { k: "load", badge: "Waits for a load", line: Q.now, more: "The builders start when the first load is there.", pct }; if (!w.hands) return { k: "line", badge: "Builders elsewhere", line: Q.now, more: team, pct };
    return { k: "work", badge: `${pct}%`, line: Q.now, more: `${team}${ready ? " Everything they need has come." : lack.length && lack.length <= 3 ? ` There is no ${and(lack.slice(0, 2).map((g) => CALL[g]))} to spare just now, so they go on with the rest.` : ""}`, pct };
  }
  /* for the page of what feeds what (chainmap.js) */
  wants(g) { const w = this.w, n = w && w.need[g] ? w.need[g] - (w.ord[g] || 0) : 0; return n >= 1 ? `The masons at the Beacon want ${big(n)} more for this stage, and get what your town can spare.` : ""; }
  why(g) { const r = WOOD.includes(g) ? "wood" : g; if (this.lent[r] > this.R.t) return `You needed ${CALL[r] || r} for something else, so the Beacon leaves it alone for a while.`; const n = Math.round(this.floor(g)); if (r === "gold") return `Your town keeps ${big(n)} gold for itself and gives the Beacon what is over. A market and a tavern bring more.`; if (this.makes(g) || r === "wood" || r === "stone") return `Your town keeps ${big(n)} of it for itself, and gives the Beacon what is over.${r === "stone" ? " A quarry brings more." : r === "wood" ? " A lumber camp brings more." : ""}`; return "Nobody in your town makes it."; }
  /* how much of the whole has been carried there so far, in cartloads */
  count() { return Math.round(this.loads); }
  /* about how many real days this stage still takes, if he looks in a few times a day */
  days(w = this.w) { const f = 1 - w.t / w.T, d = f * w.T / this.pace(this.R.crew || 2) / 36000; return d < .4 ? "Less than half a day to go" : d < .8 ? "About half a day to go" : d < 1.4 ? "About a day to go" : `About ${say(Math.round(d))} days to go`; }
  /* the light, on its card */
  light() { const R = this.R, l = this.stage(); if (l < 9) return ""; const h = R.hour ?? 12, night = dark(h) > .02; if (!this.burning()) return `The fire is out. It burns wood, and your town has none to spare${R.chill > .1 ? " while the homes need it" : ""}.`; if (l < LAST) return night ? "The fire is burning. Without its mirrors it only shows where the town lies." : "The fire is lit at dusk."; const L = this.last; return night ? (L && R.t - L.t < 90 ? `${caught(L.n, L.side)}.` : "The light is going round. It sees raiders on every road, as far as ninety tiles out.") : "At dusk the fire is lit and the mirrors turn. At night no raider comes near without being seen."; }
  /* what somebody in the street says about it, or nothing */
  talk(id, hour) { const l = this.stage(), w = this.w, L = w ? STAGES[clamp(this.b.level || 1, 1, LAST)].talk : l ? STAGES[l].talk : null; return L && (id * 5 + Math.floor(hour / 2)) % 4 === 0 ? L[Math.floor((id + hour / 2) / 4) % L.length] : ""; }
}
export const caught = (n, side) => `The Beacon has caught ${n === 1 ? "a man" : `${say(n)} men`} on the ${side} road`;

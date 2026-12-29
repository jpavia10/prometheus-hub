/* What the game tells him, and why (js/warn.js, js/account.js, js/foreman.js; homework FD-23): which warning shows, one line of news after the other, the account of the stores, and one voice for the builders. */
import { test } from "node:test"; import assert from "node:assert/strict";
const J = "../../pillars/mythos/fort/js/", { Watch, Queue, raidOf, foodOf, fireOf, coldOf, off, roost, markAt, AGAIN, least, left } = await import(J + "warn.js"), { Account, named, fullSay, holds } = await import(J + "account.js"), F = await import(J + "foreman.js"), { Realm, START } = await import(J + "realm.js"), { Haul } = await import(J + "haul.js"), { Trades } = await import(J + "trades.js"), { footFor } = await import(J + "pieces.js");

/* a flat country with a town in it, as in mythos-fort-realm.test.mjs */
const plot = { x0: 0, y0: 0 }, B = (type, x, y, level = 1) => ({ id: `${type}${x}-${y}`, type, x, y, rotation: 0, level, ...(footFor(type, 0) ? { foot: footFor(type, 0) } : {}) });
function land(list, o = {}) { const at = new Map(); let T = [...list]; const put = (b) => { const f = b.foot || [0, 0, 1, 1]; for (let j = 0; j < f[3]; j++) for (let i = 0; i < f[2]; i++) at.set(`${b.x - f[0] + i},${b.y - f[1] + j}`, b.type); }; T.forEach(put); const w = { plot, town: () => T, name: (x, y) => at.get(`${Math.floor(x)},${Math.floor(y)}`) || null, get: () => [], stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, wet: () => false, steep: () => false, climb: () => 0, camp: [300, 300], ...o }; w.add = (b) => { T = [...T, b]; put(b); }; return w; }
const town = () => [B("warehouse", 300, 300), B("granary", 306, 300), B("market", 312, 300), B("lumber", 300, 308), B("sawmill", 308, 308), ...Array.from({ length: 8 }, (_, i) => B("house", 300 + i * 3, 316)), ...Array.from({ length: 10 }, (_, i) => B("quarry", 320 + i % 5, 306 + (i / 5 | 0)))];
const realm = (list = town(), save) => { const R = new Realm(land(list), save); new Haul(R); new Trades(R); R.raid.at = 1e9; R.census(); return R; };

/* ---------- warnings ---------- */
const W0 = (o = {}) => ({ t: 0, men: [], raid: { at: 1e9, n: 0, said: 0 }, siege: null, forced: {}, any: true, folk: 20, rate: { food: 3 }, res: { food: 500, firewood: 0 }, has: {}, chill: 0, mine: () => o.army || [], centre: () => [300, 300, 20], ...o }), foe = (x, y, o = {}) => ({ side: 1, u: "raider", hp: 70, x, y, v: 1, st: "move", ...o });
test("a raid is followed from the first word of it to the last: seen, coming, at the gate, robbing, getting away", () => {
  const R = W0({ raid: { at: 95, n: 2, said: 1 }, army: [1] }); let w = raidOf(R, "hawks"); assert.match(w.text, /^Your hawks have gone up over raiders, about two minutes off\.$/); assert.deepEqual([w.id, w.at, w.act[0]], ["raid3", "seen", "Your soldiers"]); assert.equal(raidOf({ ...R, mine: () => [] }).act, null, "nobody to call");
  Object.assign(R, { raid: { at: 900, n: 3, said: 0 }, siege: { n: 9, down: 0, took: {} }, men: Array.from({ length: 9 }, (_, i) => foe(300 + i * .1, 180, { path: [[300, 300]], pi: 0 })) }); w = raidOf(R); assert.equal(w.text, "Nine raiders are coming from the north, about two minutes off."); assert.equal(w.id, "raid3", "the same raid, so what he put away stays away"); assert.equal(w.act[1], "see");
  R.men[0].act = "swing"; assert.match(raidOf(R).text, /breaking down your gate/); R.men[0].act = null; R.forced = { 7: 50 }; assert.match(raidOf(R).text, /have forced your gate/); R.forced = {}; R.men[1].aim = 4; R.men[1].st = "hunt"; assert.match(raidOf(R).text, /fighting your soldiers/); const at = raidOf(R).rank; R.men[2].busy = 2; w = raidOf(R); assert.match(w.text, /^Raiders are in your stores/); assert.ok(w.rank > at, "robbing is graver than fighting");
  R.men = [foe(300, 250, { leave: 1, took: { food: 40, gold: 12, wood: 0 } })]; assert.equal(raidOf(R).text, "One raider is getting away with 40 food and 12 gold."); R.men = [foe(1, 1, { lair: 1 })]; R.siege = null; assert.equal(raidOf(R), null, "who sits in the camp is no raid"); R.men = [foe(300, 250, { hp: 0 })]; assert.equal(raidOf(R), null);
  R.men = [foe(300, 420, { u: "chief", path: [[300, 300]] }), foe(300, 420, { path: [[300, 300]] })]; R.foe = { name: "Rurik" }; assert.match(raidOf(R).text, /^Rurik and one raider are coming from the south/);
});
test("how far off is said in words that don't change every second", () => { assert.deepEqual([5, 40, 70, 100, 200].map(off), ["almost here", "less than a minute off", "about a minute off", "about two minutes off", "about three minutes off"]); assert.ok(new Set(Array.from({ length: 180 }, (_, i) => off(i))).size <= 6); assert.equal(left({ x: 0, y: 0, pi: 1, path: [[9, 9], [3, 4], [3, 8]] }), 9); });
test("food is said under three quarters of an hour and taken back only when it is well over", () => {
  const R = W0({ rate: { food: -10 }, res: { food: 460 } }); assert.equal(foodOf(R), null); R.res.food = 440; assert.match(foodOf(R).text, /^Food runs out in about 45 minutes\. Your people eat 10 a minute more than comes in\.$/); R.res.food = 500; assert.equal(foodOf(R), null); assert.ok(foodOf(R, true), "it doesn't come and go"); R.res.food = 600; assert.equal(foodOf(R, true), null); R.hungry = true; assert.match(foodOf(R).text, /nothing to eat/); assert.equal(foodOf({ ...R, free: true }), null);
  const H = { cold: () => false, burns: () => 6, income: () => 1, gather: () => 1 }, C = W0({ chill: 1, hearths: H, res: { food: 500, firewood: 40 }, has: { lumber: 1 } }); assert.match(coldOf(C).text, /^Firewood runs out in about ten minutes, and then the homes go cold\.$/); H.cold = () => true; assert.match(coldOf(C).text, /homes are cold/); C.chill = 0; assert.equal(coldOf(C), null, "nobody burns wood in summer");
});
test("the gravest shows, with how many more there are; what he puts away stays away until it is worse", () => {
  const f = { b: { type: "bakery" }, bell: false }, R = W0({ fires: { on: f, seen: 1, about: () => "It's on fire! People are running for water." }, rate: { food: -10 }, res: { food: 200 }, raid: { at: 900, n: 1 }, men: [foe(300, 0, { path: [[300, 300]] })] }), W = new Watch(); let q = W.look(R, 0); assert.equal(q.show.k, "fire"); assert.equal(q.show.text, "Fire at the bakery. People are running for water."); assert.equal(q.show.act[0], "Ring the bell"); assert.equal(q.more, 2);
  f.bell = true; assert.equal(W.look(R, 300).show.k, "raid", "with the bell rung the raiders are the graver"); W.next(); assert.equal(W.look(R, 600).show.k, "fire", "he can turn to the next"); W.away(W.look(R, 900).show); q = W.look(R, 1200); assert.deepEqual([q.show.k, q.more], ["raid", 1]); W.away(q.show); q = W.look(R, 1500); assert.deepEqual([q.show.k, q.more], ["food", 0]); R.men[0].act = "swing"; q = W.look(R, 1800); assert.equal(q.show.at, "gate", "it has become worse, so it is back"); W.away(q.show); W.away(W.look(R, 2100).show); assert.equal(W.look(R, 2400).show, null);
  R.men = []; W.look(R, 2700); R.raid.n = 2; R.men = [foe(300, 0, { path: [[300, 300]] })]; assert.equal(W.look(R, 3000).show.id, "raid2", "the next raid is another matter");
});
test("how it ended is told in the same place, for ten seconds, and only when nothing graver is in the way", () => {
  const W = new Watch(), R = W0({ raid: { at: 900, n: 1 }, men: [foe(300, 0, { path: [[300, 300]] })] }); assert.equal(W.hear({ type: "raid", n: 5 }, 0), true); assert.equal(W.hear({ type: "robbed" }, 0), true, "the strip says so"); assert.equal(W.hear({ type: "goal", L: [] }, 0), false); W.look(R, 0); W.hear({ type: "over", won: true, n: 5, down: 4, took: { food: 30, gold: 0 } }, 100); assert.equal(W.look(R, 300).show.at, "come", "one is still running about"); R.men = []; const s = W.look(R, 600).show; assert.equal(s.text, "You beat the raid. Four of five fell, and one got away with 30 food."); assert.equal(s.tone, "good"); let t = 600; while (W.look(R, t).show && t < 60000) t += 250; assert.ok(t > 9000 && t < 12500, String(t));
  W.hear({ type: "raid", n: 3, word: "Rurik is back, with two more." }, t); R.men = [foe(300, 0, { path: [[300, 300]] })]; assert.match(W.look(R, t + 200).show.text, /^Rurik is back/); assert.match(W.look(R, t + 9400).show.text, /coming from the north/); assert.equal(fireOf(R), null);
});

/* ---------- news ---------- */
const news = (t, rank = 1, ms = 5000) => ({ t, rank, ms });
test("news comes one after the other, the same not twice in a minute, and small news makes way for greater", () => {
  const Q = new Queue(); assert.ok(Q.add(news("A cart is here."), 0)); assert.ok(Q.add(news("Traders have come."), 100)); assert.equal(Q.on.t, "A cart is here.", "the second doesn't push the first away"); assert.equal(Q.add(news("Traders have come."), 200), false, "it waits already"); Q.next(least("A cart is here.") - 1); assert.equal(Q.on.t, "A cart is here."); Q.next(least("A cart is here.") + 1); assert.equal(Q.on.t, "Traders have come."); assert.equal(Q.next(9999), 0); assert.equal(Q.on, null); assert.equal(Q.add(news("Traders have come."), 20000), false); assert.ok(Q.add(news("Traders have come."), AGAIN + 9000));
  const P = new Queue(); P.add(news("Something shows."), 0); P.add(news("Two people moved in.", 0, 3000), 10); P.add(news("One tree has come up.", 0, 3000), 20); P.add(news("The peace is over.", 2, 8000), 30); assert.deepEqual(P.L.map((m) => m.t), ["The peace is over."]); let shown = [], last = ""; for (let t = 30; t < 30000; t += 100) { P.next(t); if (P.on && P.on.t !== last) shown.push(t); last = P.on ? P.on.t : ""; } for (let i = 1; i < shown.length; i++) assert.ok(shown[i] - shown[i - 1] >= 1000);
});
test("an answer to a tap shows at once, and what it pushed aside comes back", () => {
  const Q = new Queue(); Q.add(news("The camp has moved.", 2, 9000), 0); Q.add(news("You need 40 more wood.", 3, 4000), 300); assert.equal(Q.on.t, "You need 40 more wood."); Q.add(news("You need 40 more wood.", 3, 4000), 900); assert.equal(Q.on.from, 900, "a second tap is answered as well"); Q.next(900 + least("You need 40 more wood.") + 1); assert.equal(Q.on.t, "The camp has moved."); Q.hush(9000); assert.ok(Q.on, "opening a card leaves it"); Q.add(news("Marked out.", 3), 20000); Q.hush(20100); assert.ok(Q.on, "the answer to this very tap"); Q.hush(21000); assert.equal(Q.on, null);
  const H = new Queue(); H.hold = () => true; H.add(news("Somebody moved in."), 0); assert.equal(H.on, null, "not while he is setting a building down"); H.add(news("No room there.", 3), 10); assert.equal(H.on.t, "No room there."); H.hold = () => false; H.next(9000); assert.equal(H.on.t, "Somebody moved in."); for (let i = 0; i < 20; i++) H.add(news("n" + i), 9001); assert.ok(H.L.length <= 4);
});

/* ---------- where it lies ---------- a phone of 384 by 832, as fort.css lays it out */
const box = (left, top, right, bottom) => ({ left, top, right, bottom }), PHONE = [box(10, 66, 278, 110), box(10, 114, 278, 241), box(286, 10, 374, 98), box(286, 102, 374, 146), box(328, 154, 374, 316), box(0, 764, 384, 832)], clear = ([x, y], L, r = 31) => L.every((b) => x + r <= b.left || x - r >= b.right || y + r <= b.top || y - r >= b.bottom);
test("a line of news stands over what is open at the bottom, and along the top when there is no room", () => { const dock = PHONE[5], high = PHONE.slice(0, 2); assert.deepEqual(roost(340, 62, 384, 832, [dock], high), { at: "above", up: 78 }); assert.deepEqual(roost(340, 62, 384, 832, [dock, box(10, 420, 374, 752)], high), { at: "above", up: 422 }); assert.equal(roost(340, 62, 384, 832, [dock, box(10, 262, 374, 752)], high).at, "top"); assert.deepEqual(roost(440, 44, 1440, 900, [box(410, 818, 1030, 886), box(966, 300, 1366, 800)], []), { at: "above", up: 92 }, "beside a card it needn't climb over it"); });
test("the mark for raiders out of sight is clear of everything, on the way to them, and turned towards them", () => {
  for (const L of [PHONE, [...PHONE, box(10, 300, 374, 752)], [...PHONE, box(0, 520, 384, 764)], [box(10, 66, 500, 110), box(1262, 10, 1430, 178), box(410, 818, 1030, 886), box(966, 300, 1366, 800)]]) { const [W, H] = L.length === 4 ? [1440, 900] : [384, 832]; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, p = [W / 2 + Math.cos(a) * 2000, H / 2 + Math.sin(a) * 2000], m = markAt(p, W, H, L); assert.ok(clear(m, L) && m[0] >= 31 && m[1] >= 31 && m[0] <= W - 31 && m[1] <= H - 31, `${L.length} ${i} ${m}`); const w = Math.atan2(p[0] - m[0], m[1] - p[1]); assert.ok(Math.abs(w - m[2]) < 1e-9); } }
  const m = markAt([192, -900], 384, 832, PHONE); assert.ok(m[1] > 241 && m[1] < 300, "right under the strip, not across the screen: " + m); assert.ok(markAt([200, 600], 384, 832, [...PHONE, box(10, 560, 374, 752)])[1] < 560, "behind a card they are out of sight too");
});

/* ---------- the account ---------- */
test("the account adds up to what each store really did, over an hour of a town at work, and changes nothing in it", () => {
  const go = (listen) => { const R = realm(); Object.assign(R.res, { wood: 900, stone: 700, food: 400, iron: 300, gold: 300 }); const A = listen ? new Account(R) : null, from = { ...R.res, wood: R.res.wood }, sums = { wood: 0, stone: 0, food: 0, iron: 0, gold: 0 }; if (A) { const put = A.put; A.put = function (r, k, d) { sums[r] += d; return put.call(this, r, k, d); }; }
    for (let i = 0; i < 9000; i++) { if (i === 600) { const b = B("inn", 330, 316); R.w.add(b); const c = R.toward(b, null); const f = () => R.pay(c, 1, null); A ? A.as("build:inn", f) : f(); R.job(b, "up"); } if (i === 1500) R.trade("stone", -1); if (i === 1600) R.trade("food", 1); if (i === 2000) R.refund({ stone: 40 }, 1); if (i === 5000) R.res.food = 3; if (i === 7000) R.res.food = 600; R.step(.1); R.events.splice(0); } return { R, A, from, sums }; };
  const a = go(true), b = go(false); for (const g in b.R.res) assert.equal(a.R.res[g], b.R.res[g], g + " is the same to the last digit with somebody listening"); assert.equal(JSON.stringify(a.R.save(1)), JSON.stringify(b.R.save(1)), "and so is the save"); for (const r in a.sums) assert.ok(Math.abs(a.sums[r] - (a.R.res[r] - a.from[r])) < 1e-6, `${r}: ${a.sums[r]} for ${a.R.res[r] - a.from[r]}`);
  const R = a.R, A = a.A; assert.equal(A.B.length <= 10, true); assert.ok(A.list("gold").some(([k, n]) => k === "make:market" && n > 0), "the market's gold is the market's"); assert.ok(A.list("food").some(([k, n]) => k === "eat" && n < 0));
});
test("each reason has its name while it happens", () => {
  const R = realm(); Object.assign(R.res, { wood: 4000, stone: 1500, food: 400, iron: 300, gold: 300 }); const A = new Account(R), b = B("inn", 330, 316); R.w.add(b); A.as("build:inn", () => R.pay(R.toward(b, null), 1, null)); R.job(b, "up"); R.trade("stone", -1); for (let i = 0; i < 1200; i++) { R.step(.1); R.events.splice(0); } const of = (r) => new Map(A.list(r)); assert.ok(of("stone").get("build:inn") <= -160); assert.equal(of("stone").get("trade"), -200); assert.ok(of("stone").get("make:quarry") > 20, "carried in by the stonecutters"); assert.ok(of("wood").get("use:sawmill") < 0 && of("wood").get("make:sawmill") > 0, "the sawmill takes timber and gives planks"); assert.ok(of("wood").get("make:lumber") > 0);
  const said = A.told("stone"); assert.ok(said.length <= 3 && said.some(([t]) => t === "building the inn") && said.some(([t]) => t === "the quarry"), JSON.stringify(said)); assert.ok(Math.abs(said[0][1]) >= Math.abs(said[said.length - 1][1]), "the greatest first"); assert.equal(named("make:bakery", true, { has: { bakery: 2 } }), "the bakeries"); assert.equal(named("raid"), "raiders"); for (const t of ["farm", "lumber", "glassworks", "hunter"]) assert.doesNotMatch(named("make:" + t, true, { has: { [t]: 3 } }), /undefined|ss$/);
});
test("with nothing built, wood and stone still come in, and it says why; gold does not", () => { const R = realm([B("road", 300, 300)]), A = new Account(R); assert.equal(R.res.gold, START.gold); for (let i = 0; i < 1200; i++) { R.step(.1); R.events.splice(0); } assert.deepEqual(A.told("stone").map((q) => q[0]), ["gathered by people with no trade"]); assert.ok(A.told("wood")[0][1] > 5); assert.deepEqual(A.told("gold"), []); assert.equal(R.res.gold, START.gold); });
test("a full store says what happens to the rest, and what would hold more", () => { const R = realm(); R.res.stone = R.cap.stone; assert.match(fullSay(R, "stone"), /^Full, so nobody cuts any more\. The next level of the warehouse holds 2,880 more\.$/); assert.equal(fullSay(R, "iron"), ""); assert.match(holds(R, "gold"), /^A bank would hold 2,000 more\.$/); const before = R.res.stone; for (let i = 0; i < 600; i++) R.step(.1); assert.ok(R.res.stone <= before + 1e-6 || R.res.stone <= R.cap.stone + 1e-6); });
test("while he was away is one line, and it begins afresh after it", () => { const R = realm(), A = new Account(R); for (let i = 0; i < 400; i++) R.step(.1); R.absent(Date.now() - 60 * 6e4); assert.deepEqual([...new Set(A.B.flatMap((b) => Object.values(b.m).flatMap((m) => [...m.keys()])))], ["away"]); });

/* ---------- the builders ---------- */
const site = (R, type, x, y, o = {}) => { const b = B(type, x, y); R.w.add(b); R.pay(R.toward(b, null), 1, null); R.job(b, "up"); Object.assign(R.works[b.id], o); return b.id; };
test("one sentence for the builders, whatever they are doing", () => {
  const R = realm(); Object.assign(R.res, { wood: 6000, stone: 6000, gold: 900 }); assert.equal(R.crew, 2); assert.equal(F.crewSay(R), "Both builders are free."); assert.deepEqual(F.crew(R).free, 2); const inn = site(R, "inn", 330, 316); assert.match(F.crewSay(R), /^Both builders are free\. They start as soon as the first load is there\.$/); assert.match(F.given(R, 1), /^Marked out\. Your carriers bring the first load, and then the builders start\.$/);
  Object.assign(R.works[inn], { hands: 2, eta: 3 }); assert.equal(F.crewSay(R), "Both builders are on the way to the inn."); R.works[inn].eta = 0; assert.equal(F.crewSay(R), "Both builders are at the inn."); R.works[inn].wait = true; assert.match(F.crewSay(R), /^Both builders are at the inn, waiting for \w+\.$/); R.works[inn].wait = false; const w = site(R, "well", 340, 330); assert.equal(F.given(R, 1), "Both builders are at the inn. This is next in line. A workshop brings more builders.");
  R.crew = 5; assert.equal(F.crewSay(R), "Two builders are at the inn, and three are free."); Object.assign(R.works[w], { hands: 1, eta: 0 }); assert.equal(F.crewSay(R), "Two builders are at the inn, one at the well, and two are free."); R.crew = 3; assert.equal(F.crewSay(R), "Two builders are at the inn and one at the well."); R.works[inn].hands = 0; R.works[w].hands = 3; assert.equal(F.crewSay(R), "All three builders are at the well."); for (const id in R.works) Object.assign(R.works[id], { hands: 0, held: 1 }); assert.equal(F.crewSay(R), "All three builders are free, because everything is set aside."); R.free = true; assert.equal(F.crewSay(R), "As many builders as it takes."); assert.equal(F.given(R, 1), "");
});
test("the badge, the line under the stores and the page say the same thing, and a time only when it can be known", () => {
  const R = realm(); Object.assign(R.res, { wood: 6000, stone: 6000, gold: 900 }); const id = site(R, "inn", 330, 316), kinds = new Set(); let timed = 0; for (let i = 0; i < 6000 && R.works[id]; i++) { R.step(.1); R.events.splice(0); if (!R.works[id] || i % 7) continue; const s = F.stateOf(R, id), line = F.worksLine(R); kinds.add(s.k); assert.ok(s.line && s.badge && !/undefined|NaN/.test(s.line + s.more + s.badge + line), JSON.stringify(s)); assert.ok(line.toLowerCase().includes(s.badge.toLowerCase()), `${line} / ${s.badge}`); if (s.k === "load" || s.k === "short") { assert.match(s.line, /^Waiting for [\d,]+ /); assert.ok(s.line.includes(s.badge.replace("Waits for ", ""))); } if (/work left/.test(s.more)) { timed++; assert.equal(R.haul.reach(R.works[id]), 1, "nothing is missing any more"); assert.ok(s.left > 0); } else assert.equal(s.left, 0); }
  assert.equal(R.works[id], undefined, "it was built"); for (const k of ["load", "work"]) assert.ok(kinds.has(k), [...kinds].join()); assert.ok(timed > 0); const a = site(R, "well", 340, 330), b = site(R, "inn", 340, 340); R.works[a].held = 1; assert.equal(F.stateOf(R, a).badge, "Set aside"); assert.equal(F.worksLine(R), "2 being built, all waiting"); Object.assign(R.works[b], { hands: 2, eta: 0, wait: false, got: { ...R.works[b].need } }); assert.equal(F.worksLine(R), "2 being built, 1 waiting"); R.works[a].held = 0; R.works[a].got = { ...R.works[a].need }; assert.match(F.stateOf(R, a).line, /^Waiting its turn\. Both builders are at the inn\.$/);
});
test("beds are counted, and it says who sleeps where and what to build", () => {
  const P = (n, out) => Array.from({ length: n }, (_, i) => ({ h: i < out ? null : "x" })), R = (beds, n, out) => ({ beds, people: { L: P(n, out) } }); assert.equal(F.bedsLine(R(20, 14, 0)), "Beds 14 of 20"); assert.equal(F.bedsSay(R(20, 14, 0)), "Everyone has a bed at home, and there is room for six more."); assert.equal(F.bedsSay(R(20, 20, 6)), "Six sleep in the settlers' camp. Two more houses give them a roof."); assert.equal(F.bedsLine(R(20, 26, 12)), "20 beds for 26 people"); assert.equal(F.bedsSay(R(20, 26, 12)), "Six sleep in the settlers' camp, and six have to lie down by the fire. Four more houses give them a roof."); assert.equal(F.bedsSay(R(9, 9, 1)), "One sleeps in the settlers' camp. One more house gives them a roof.");
});

test("fort98: goal and works pills stay visible below #warn via #pills top offset during raids/warnings instead of display:none", async () => {
  const fs = await import("node:fs");
  const css = fs.readFileSync("pillars/mythos/fort/fort.css", "utf8");
  assert.doesNotMatch(css, /body\[data-warn\]\s*:is\(#goal,#works\)/);
  assert.match(css, /body\[data-warn\]\s*#pills\{top:var\(--warned/);
  assert.match(css, /body\[data-warn=fire\]\s*#alarm\{display:none\}/);
});

test("fort99: toasts default to 5.5s (5s floor) and linked toasts include an explicit Dismiss button that does not trigger the link", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync("pillars/mythos/fort/js/warn.js", "utf8");
  assert.match(src, /say\(t, ms = 5500, label, fn, keep\)/);
  assert.match(src, /showMs = this\.test \? ms : Math\.max\(ms, 5000\)/);
  assert.match(src, /"aria-label": "Dismiss"/);
  assert.match(src, /ev\.stopPropagation\(\); dismiss\(\);/);
  assert.match(src, /!ev\.target\.closest\("button"\)\) dismiss\(\)/);
});

test("fort107: toast sits at z-index 30 above tray/card, flex-aligns reachable 44x44 Dismiss x, and appends last in body", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../../pillars/mythos/fort/fort.css", import.meta.url), "utf8");
  const js = readFileSync(new URL("../../pillars/mythos/fort/js/warn.js", import.meta.url), "utf8");
  assert.match(css, /#toast\{z-index:30\}/);
  assert.match(css, /#toast button\.x\{[^}]*min-width:44px;min-height:44px/);
  assert.match(js, /home\.append\(e\)/);
});

test('placement on a phone keeps the centre tile clear of a live announcement',()=>{
  const tray=[{left:0,right:384,top:467}],status=[{left:8,right:334,bottom:221}];
  const old=roost(256,60,384,832,tray,status);
  assert.ok(832-old.up>426&&832-old.up-60<426);
  const q=roost(256,60,384,832,tray,status,true);
  assert.equal(q.at,'above');assert.ok(832-q.up<370&&832-q.up-60>221);
  assert.equal(roost(256,150,384,832,tray,status,true).at,'top');
});

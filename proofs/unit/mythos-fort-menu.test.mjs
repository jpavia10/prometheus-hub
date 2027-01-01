/* The build menu's rules and words (menu.js): which group a thing is in, what it is for, what it costs in words, how long until he can pay, what a bigger one costs, and how it is looked for. FD-23 */
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const J = "../../pillars/mythos/fort/js/", { GROUPS, groupOf, PURPOSE, forWhat, groundOf, bigSay, ownSay, priceOf, woodSay, about, pinch, dearer, priceTag, said, tugSay, indexOf, find, apart } = await import(J + "menu.js"), { TYPES, isBuilding, FOOT } = await import(J + "pieces.js"), { Realm, costOf, RES } = await import(J + "realm.js"), { goodsOf } = await import(J + "goods.js"), { steps } = await import(J + "chainmap.js"), { YARD } = await import(J + "plan.js");
const src = (f) => readFileSync(new URL(J + f, import.meta.url), "utf8"), town = (o = {}) => ({ free: false, res: { wood: 100, stone: 100, food: 100, iron: 0, gold: 0 }, rate: { wood: 10, stone: 2, food: 5, iron: 0, gold: 0 }, cap: { wood: 3600, stone: 3600, food: 700, iron: 1200, gold: 900 }, has: {}, worth: Realm.prototype.worth, ...o });
test("every piece there is stands in exactly one group, and no group has more than thirteen", () => {
  const L = GROUPS.flatMap((g) => g.list); assert.deepEqual([...L].sort(), Object.keys(TYPES).sort()); assert.equal(new Set(L).size, L.length); for (const g of GROUPS) { assert.ok(g.list.length <= 13, `${g.name} has ${g.list.length}`); assert.ok(g.name.length <= 9 && !g.name.includes(" "), g.name); assert.ok(g.say && /^M/.test(g.d)); for (const t of g.list) assert.equal(groupOf(t), g.id); }
  /* where he looked for them (Muse, FM-5) */ for (const [t, g] of [["tavern", "pleasure"], ["inn", "pleasure"], ["smithy", "crafts"], ["market", "trade"], ["barracks", "defense"], ["house", "homes"], ["bakery", "food"], ["lumber", "materials"]]) assert.equal(groupOf(t), g, t);
});
test("everything his goals ask for can be found in the menu", () => { const m = /const NEXT = (\{.*?\});\n/s.exec(src("main.js"))[1], all = [...m.matchAll(/"@?([a-z]+)"/g)].map((q) => q[1]); assert.ok(all.length > 30); for (const t of all) assert.ok(TYPES[t] && GROUPS.some((g) => g.list.includes(t)), t); });
test("each thing says in one short sentence or two what it is for", () => {
  for (const t in TYPES) { const s = forWhat(t); assert.ok(s.length > 8 && s.length <= 80, `${t}: ${s.length} ${s}`); assert.match(s, /^[A-Z0-9].*\.$/, t); assert.doesNotMatch(s, /undefined|NaN|[!–—]|\bcolour/, t); } for (const t in PURPOSE) assert.ok(TYPES[t], t);
  assert.match(forWhat("house"), /^Three people/); assert.match(forWhat("granary"), /900 more food/); assert.match(forWhat("warehouse"), /3,600 more wood and stone, and 1,600 more iron/); assert.match(forWhat("workshop"), /^Two more builders/); assert.match(forWhat("keep"), /20 people/);
});
test("how much ground, and a word of warning when it is a lot", () => { assert.equal(groundOf("house"), "1 tile"); assert.equal(groundOf("barracks"), "4 by 3 tiles"); assert.match(bigSay("barracks"), /as much ground as 12 small houses/); assert.match(bigSay("keep"), /49/); for (const t of ["house", "market", "ropewalk"]) assert.equal(bigSay(t), ""); for (const t in FOOT) assert.equal(!!bigSay(t), FOOT[t][0] * FOOT[t][1] >= 12, t); });
test("what he has of it is counted in its own way", () => { assert.equal(ownSay("tavern", 0), ""); assert.equal(ownSay("tavern", 2), "2 built"); assert.equal(ownSay("farm", 1), "1 tile"); assert.equal(ownSay("wall", 120), "120 tiles"); assert.equal(ownSay("farm", 1240), "1.2k tiles"); assert.equal(ownSay("pine", 3), "3 planted"); assert.equal(ownSay("gate", 1), "1 built"); });
test("a price in short is what the bar at the top will lose", () => {
  assert.deepEqual(priceOf("house").map((p) => p.say), ["144 wood", "60 stone"]); assert.deepEqual(priceOf("road"), []); assert.deepEqual(priceOf("keep").map((p) => p.say), ["1,520 wood", "3,280 stone", "160 iron", "220 gold"]);
  for (const t in TYPES) { const c = costOf(t, 1) || {}; for (const p of priceOf(t)) { assert.ok(RES.includes(p.r)); assert.equal(p.n, c[p.r]); } }
});
test("beams and planks are told as the wood they are", () => {
  const house = goodsOf(costOf("house", 1), "house", 1); assert.deepEqual([house.logs, house.beams, house.planks], [29, 94, 21]); assert.equal(woodSay(house), "144 wood in all: a sawyer cuts timber into beams and planks."); assert.equal(woodSay(goodsOf(costOf("barracks", 1), "barracks", 1)), "795 wood in all: a sawyer cuts timber into beams."); assert.equal(woodSay({ logs: 20 }), ""); assert.equal(woodSay({ stone: 20 }), ""); assert.equal(woodSay(null), "");
});
test("how long until he can pay, or what has to be built first", () => {
  assert.equal(pinch(town(), { wood: 100, stone: 40 }), null); assert.equal(pinch(town({ free: true }), { wood: 1e6 }), null); assert.equal(pinch(town(), null), null);
  const a = pinch(town(), { wood: 220, stone: 104 }); assert.deepEqual(a.miss, [{ r: "wood", n: 120 }, { r: "stone", n: 4 }]); assert.equal(a.mins, 12); assert.equal(a.say, "You need 120 more wood and 4 more stone. At this rate that takes about 10 minutes. A lumber camp brings wood faster.");
  assert.equal(pinch(town({ has: { lumber: 1 } }), { wood: 220 }).say, "You need 120 more wood. At this rate that takes about 10 minutes."); assert.equal(pinch(town(), { wood: 105 }).say, "You need 5 more wood. It takes less than a minute.");
  /* nothing coming in */ const b = pinch(town(), { wood: 50, iron: 40, gold: 20 }); assert.equal(b.mins, Infinity); assert.equal(b.say, "You need 40 more iron and 20 more gold. No iron or gold is coming in: build a mine and a market."); assert.match(pinch(town({ has: { mine: 1 } }), { iron: 40 }).say, /nobody is free to bring it\. More homes/); assert.match(pinch(town({ has: { farm: 9 }, rate: { food: -2 } }), { food: 200 }).say, /Your people eat all that comes in/);
  /* more than the stores can hold */ const c = pinch(town(), { stone: 4000 }); assert.equal(c.mins, Infinity); assert.match(c.say, /Your stores hold only 3,600 stone\. A warehouse makes room for more\.$/);
  assert.deepEqual([.4, 1.2, 7.4, 23, 88, 150, 1300].map(about), ["less than a minute", "about a minute", "about 7 minutes", "about 25 minutes", "about 90 minutes", "about three hours", "more than a day"]);
});
test("a bigger one says how many times the price it is, before he builds it", () => {
  const R = town(), k = (t, p, q) => dearer(R, t, 1, p, q); assert.equal(k("house", "1"), 1); assert.ok(Math.abs(k("house", "11") - 2.12) < .02); assert.ok(k("house", "100/111") > 4.6 && k("house", "100/111") < 4.8); assert.equal(priceTag(k("house", "100/111")), "4.7 × price"); assert.equal(priceTag(1), "1 × price"); assert.equal(priceTag(12.4), "12 × price"); assert.equal(said(1), ""); assert.equal(said(2.12), "2.1 times the price of the plain one.");
  assert.equal(tugSay(R, "house", 1, "1"), "One tile wider, it is 2.1 times the price."); assert.match(tugSay(R, "barracks", 1, "cccc/cccc/cccc", 1), /^One tile wider, it is 1\.3 times/); assert.equal(tugSay(R, "barracks", 1, "cccc/cccc/cccc", YARD), "With a drill yard, it costs hardly more."); assert.equal(tugSay({ ...R, free: true }, "house", 1, "1"), "");
  /* and it is the price he then pays */ const c = R.worth({ type: "house", level: 1, foot: [0, 0, 2, 1, 0, "11"] }), p = costOf("house", 1); assert.ok(Math.abs(c.wood / p.wood - k("house", "11")) < .02);
});
test("looking for something finds it, wherever it is and whatever he calls it", () => {
  for (const [I, n] of [[indexOf(), "without the page of goods"], [indexOf(steps()), "with it"]]) { const first = (q) => find(q, I).hits[0], has = (q, t) => assert.ok(find(q, I).hits.includes(t), `${q} finds ${t}, ${n}`);
    for (const [q, t] of [["bla", "smithy"], ["tav", "tavern"], ["Lodge", "hunter"], ["market", "market"], ["inn", "inn"], ["hunter's lodge", "hunter"], ["bread", "bakery"], ["where is the pub", "tavern"], ["barr", "barracks"], ["rope", "ropewalk"]]) assert.equal(first(q), t, `${q}, ${n}`); has("beer", "tavern"); has("beer", "brewery"); has("sword", "smithy"); has("sword", "barracks"); has("sleep", "house"); has("sleep", "inn"); has("light", "lantern"); }
  const I = indexOf(steps()); for (const t in TYPES) assert.equal(find(TYPES[t].label, I).hits.includes(t), true, t); /* a good leads to who makes it */ for (const s of steps()) if (TYPES[s.at]) for (const g in s.out) if (!["food", "gold"].includes(g) && s.at !== "farm") assert.ok(I.find((d) => d.t === s.at).makes.length, `${g} ${s.at}`);
  assert.deepEqual(find("", I), { hits: [], near: [] }); assert.deepEqual(find("  ", I), { hits: [], near: [] });
});
test("a slip of the finger still offers the nearest", () => { const I = indexOf(steps()); for (const [q, t] of [["tavrn", "tavern"], ["blcksmith", "smithy"], ["barraks", "barracks"], ["markte", "market"], ["libary", "library"], ["potery", "kiln"]]) { const r = find(q, I); assert.deepEqual(r.hits, [], q); assert.equal(r.near[0], t, q); assert.ok(r.near.length <= 4); } assert.deepEqual(find("xyzzyq", I), { hits: [], near: [] }); assert.equal(apart("tavern", "tavern"), 0); assert.equal(apart("tavern", "tavrn"), 1); assert.equal(apart("market", "markte"), 1); });
test("the page uses it: the old list of kinds is gone, prices on buttons name their goods, and nothing in the menu is under 12 px or a control under 44", () => {
  const m = src("main.js"), css = readFileSync(new URL(J + "../fort.css", import.meta.url), "utf8"), mine = css.slice(css.indexOf("/* FD-23, 24 Dec: the build menu")); assert.doesNotMatch(m, /\bCATS\b/); assert.match(m, /names: true/); assert.match(m, /pinch\(C\.R, owes\)/); assert.ok(mine.length > 3000); for (const [, n] of mine.matchAll(/font(?:-size)?:[^;}]*?([\d.]+)px/g)) assert.ok(+n >= 12, n); assert.match(mine, /#tray\.menu\{[^}]*height:min\(300px,42dvh\)/); for (const w of ["min-height:52px", "height:48px", "width:44px;height:44px"]) assert.ok(mine.includes(w), w); assert.ok(isBuilding("tavern"));
});

test("fort95: search updates list aria-label and labels each hit with its true group instead of stale active tab", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync("pillars/mythos/fort/js/menu.js", "utf8");
  assert.match(src, /this\.list\.setAttribute\("aria-label", q \? `Search results for \$\{q\}` : "Search"\)/);
  assert.match(src, /const grpName = this\.seek \? \(GROUPS\.find\(\(g\) => g\.id === groupOf\(t\)\) \|\| \{\}\)\.name \|\| "" : ""/);
  // Verify bakery belongs to Food, never Defense
  assert.equal(groupOf("bakery"), "food");
  assert.equal(GROUPS.find((g) => g.id === groupOf("bakery")).name, "Food");
});

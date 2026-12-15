/* Mythos R25 trade: a place or a codex entry can sell and buy goods priced in the world's own numbers and items. There
   is no built-in currency: "Coin", "Lamp oil" and "Favours" below are this fixture's own fields. A trade is the party's
   own action, checked by the engine (where the party is, what it can pay, what the market deals in, what it has left),
   named in the story, and recorded like any change, so it previews, undoes, replays, branches and verifies. Prices move
   only by shifts the author wrote; stock refills only on the schedule the author set. A world without a market gains
   nothing and plays as before. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const TABLE = readFileSync(new URL("../../pillars/mythos/table.js", import.meta.url), "utf8");
const CSS = readFileSync(new URL("../../pillars/mythos/table.css", import.meta.url), "utf8");
const T0 = "2026-12-15T12:00:00.000Z";
let tick = 0;
const now = () => new Date(Date.parse(T0) + ++tick * 60000).toISOString();

function defineAll(w, changes) {
  for (const c of changes) { const r = M.define(w, w.rev, c, { now: now() }); assert.ok(r.ok, `${c.op}: ${r.error}`); w = r.world; }
  return w;
}
const turn = (w, action) => {
  const p = M.step(w, action);
  assert.ok(p.ok, `${action}: ${(p.errors || []).join(" | ")}`);
  const r = M.commit(w, w.rev, p, { now: now() });
  assert.ok(r.ok, r.error);
  return { w: r.world, p, entry: r.entry };
};
const refused = (w, action) => { const p = M.step(w, action); assert.ok(!p.ok, `${action} should be refused`); return p.errors.join(" | "); };
const edit = (w, path, raw) => { const r = M.commit(w, w.rev, M.proposeEdit(w, path, raw), { now: now() }); assert.ok(r.ok, r.error); return r.world; };
const beats = (p, kind) => p.story.filter((b) => b.kind === kind).map((b) => b.text);
const ch = (p) => Object.fromEntries(p.changes.map((c) => [c.field, [c.from, c.to]]));
const coin = (w) => w.values.coin;

/* Lamplight: a market town on a canal. The Market sells lamp oil and buys pages of the old ledger; Oska, a merchant
   of the codex, keeps a stall on the Old Pier and deals only in favours. Everything priced is the world's own. */
function lamplight({ shift = true } = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-lamplight", name: "Lamplight", seed: 11, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 50, default: 5 }, { label: "Lamp oil", type: "int", min: 0, max: 6, default: 0 },
      { label: "Favours", type: "int", min: 0, max: 9, default: 1 }, { label: "Mood", type: "string", default: "calm" }],
    characters: [{ id: "c-ona", name: "Ona" }] }).world;
  w = defineAll(w, [
    { op: "addPlace", item: { id: "p-market", name: "Market", text: "Stalls under oilcloth." } },
    { op: "addPlace", item: { id: "p-pier", name: "Old Pier", links: ["Market"] } },
    { op: "addPlace", item: { id: "p-gate", name: "Gate", links: ["Market", "Old Pier"] } },
    { op: "addItem", item: { id: "it-page", name: "Ledger page", qty: 1 } },
    { op: "addItem", item: { id: "it-lantern", name: "Lantern", qty: 0 } },
    { op: "addKind", kind: { id: "k-merchant", label: "Merchant" } },
    { op: "addEntity", entity: { id: "en-oska", kind: "Merchant", name: "Oska", place: "Old Pier" } },
    { op: "addStanding", item: { id: "sd-market", who: "Market", min: -3, max: 3, deeds: [{ on: "arriving at Market", by: 1 }] } },
    { op: "addMarket", item: { id: "mk-market", who: "Market", text: "Lamps swing in the wind.",
      goods: "sells Lamp oil for 2 Coin, stock 2\nbuys Ledger page for 3 Coin", restock: "every 4 turns",
      ...(shift ? { prices: "buying price -1 when Market standing >= 2" } : {}) } },
    { op: "addMarket", item: { id: "mk-oska", who: "Oska", goods: [{ side: "sells", what: "Lantern", price: 1, in: "Favours", stock: 1 }], restock: "on rest" } },
  ]);
  return edit(w, "at", "Gate");
}
const blank = () => { tick = 0; return M.createWorld({ id: "w-blank", name: "Nothing Yet", seed: 3, now: T0 }).world; };

test("a world without a market gains nothing: no verbs, no offers, no brief, and buy keeps its old meaning", () => {
  const w = blank();
  assert.ok(!M.manifest(w, REG).verbs.some((v) => /^(?:buy|sell|trade)\b/.test(v.form)));
  assert.ok(!("trade" in M.modelBrief(w, REG)));
  assert.deepEqual(M.tradeHere(w), []);
  assert.equal(M.readTrade(w, "buy Lamp oil"), null);
  /* a world with items but no market: "buy the Lantern" is still the item grammar it always was */
  let x = defineAll(w, [{ op: "addItem", item: { id: "it-l", name: "Lantern", qty: 0 } }]);
  const p = M.step(x, "buy the Lantern");
  assert.ok(p.ok, p.errors.join());
  assert.deepEqual(ch(p)["item.it-l"], [0, 1]);
  assert.equal(beats(p, "trade").length, 0);
  assert.ok(!M.suggestActions(x, 20).some((s) => s.kind === "buy" || s.kind === "sell"));
  /* adding a market and removing it again leaves the very same state (and digest) behind */
  const withCoin = defineAll(x, [{ op: "addPlace", item: { id: "p-s", name: "Stall" } }, { op: "addField", field: { label: "Coin", type: "int", default: 0 } }]);
  const traded = defineAll(withCoin, [{ op: "addMarket", item: { id: "mk-s", who: "Stall", goods: "sells Lantern for 2 Coin" } }]);
  assert.notEqual(M.digest(traded), M.digest(withCoin));
  const gone = defineAll(traded, [{ op: "removeMarket", id: "mk-s" }]);
  assert.equal(M.digest(gone), M.digest(withCoin));
  assert.ok(!("markets" in gone));
});

test("an author writes goods in the world's own things; the sheet's lines round-trip and bad ones are refused", () => {
  const w = lamplight();
  const mk = w.markets.find((m) => m.id === "mk-market");
  assert.deepEqual(mk.goods.map(({ id, ...g }) => g), [
    { what: "lamp_oil", side: "offers", price: 2, in: "coin", stock: 2, max: 2 },
    { what: "item.it-page", side: "wants", price: 3, in: "coin" }]);
  assert.equal(M.goodsLines(w, mk), "sells Lamp oil for 2 Coin, stock 2\nbuys Ledger page for 3 Coin");
  assert.equal(M.priceLines(w, mk), "buying price -1 when Market standing >= 2");
  assert.deepEqual(M.readGoodsLines(w, M.goodsLines(w, mk)).goods, mk.goods.map(({ id, max, ...g }) => g));
  assert.deepEqual(M.readPriceLines(w, "Lamp oil price +2 when at Market\nselling price -1 if Mood is grim").prices,
    [{ by: 2, when: "at Market", what: "lamp_oil" }, { by: -1, when: "Mood is grim", side: "wants" }]);
  assert.match(M.readGoodsLines(w, "sells Moonwine for 2 Coin").error, /no number or item called "Moonwine"/);
  assert.match(M.readGoodsLines(w, "sells Lamp oil for 2 Pearls").error, /"Pearls" to price it in/);
  assert.match(M.readGoodsLines(w, "Lamp oil, two coins").error, /sells Lamp oil for 2 Coin/);
  const bad = (item) => { const r = M.define(w, w.rev, { op: "addMarket", item }, { now: now() }); assert.ok(!r.ok); return r.error; };
  assert.match(bad({ who: "Gate", goods: "sells Mood for 2 Coin" }), /no number or item called "Mood"/); /* text isn't countable */
  assert.match(bad({ who: "Gate", goods: "sells Coin for 2 Coin" }), /can't trade Coin for itself/);
  assert.match(bad({ who: "Market", goods: "sells Favours for 2 Coin" }), /Market keeps two markets/);
  assert.match(bad({ who: "Nowhere", goods: "sells Favours for 2 Coin" }), /no place or codex entry called "Nowhere"/);
  assert.match(bad({ who: "Gate", goods: "" }), /1 to 12 goods/);
  assert.match(bad({ who: "Gate", goods: "sells Favours for 2 Coin", restock: "every blue moon" }), /Gate's trade/);
  assert.match(bad({ who: "Gate", goods: "sells Favours for 2 Coin", prices: "price -1 when Nobody standing >= 2" }), /Gate's trade/);
  /* redefining keeps each good's id and what it has left (within its new limit) */
  const old = mk.goods[0];
  let x = turn(turn(w, "go to Market").w, "buy Lamp oil").w;
  x = defineAll(x, [{ op: "updateMarket", id: "mk-market", item: { goods: "sells Lamp oil for 3 Coin, stock 5\nbuys Ledger page for 3 Coin" } }]);
  const now1 = x.markets.find((m) => m.id === "mk-market").goods[0];
  assert.deepEqual({ id: now1.id, stock: now1.stock, max: now1.max, price: now1.price }, { id: old.id, stock: 1, max: 5, price: 3 });
});

test("buying at the market: the engine checks it, names it, and nothing changes until it is confirmed", () => {
  let w = lamplight({ shift: false });
  assert.match(refused(w, "buy Lamp oil"), /There's no one to trade with here/);
  assert.match(refused(w, "buy Lamp oil at Market"), /The party isn't at Market/);
  w = turn(w, "go to Market").w;
  const rev = w.rev, d0 = M.digest(w);
  const p = M.step(w, "buy Lamp oil at the Market");
  assert.ok(p.ok, p.errors.join());
  assert.equal(w.rev, rev); assert.equal(M.digest(w), d0); /* a preview only */
  const good = w.markets[0].goods[0].id;
  assert.deepEqual(ch(p), { coin: [5, 3], lamp_oil: [0, 1], ["stock." + good]: [2, 1] });
  assert.deepEqual(beats(p, "trade"), ["Bought Lamp oil at Market for 2 Coin. Market has 1 left."]);
  w = M.commit(w, w.rev, p, { now: now() }).world;
  assert.equal(coin(w), 3);
  /* refusals give reasons */
  assert.match(refused(w, "buy 2 Lamp oil"), /Market has only 1 Lamp oil left/);
  assert.match(refused(w, "buy the Ledger page"), /Market doesn't sell Ledger page \(it buys it\)/);
  assert.match(refused(w, "buy Moonwine"), /nothing called "Moonwine"/);
  assert.match(refused(w, "buy Lamp oil at Gate"), /Gate doesn't trade/);
  assert.match(refused(w, "buy Lamp oil at Atlantis"), /no place or codex entry called "Atlantis"/);
  assert.match(refused(w, "buy the Lantern from Oska"), /Oska trades at Old Pier, and the party isn't there/);
  assert.match(refused(w, "in 2 turns: buy Lamp oil"), /can't be foretold/);
  assert.match(refused(w, "roll d20 vs 1 then buy Lamp oil"), /can't be foretold or left to a roll/);
  w = turn(w, "buy Lamp oil").w; /* the last one */
  assert.match(refused(w, "buy Lamp oil"), /Market has no Lamp oil left/);
  /* can't afford: Coin is the world's own field, with no built-in purse behind it */
  assert.equal(coin(w), 1); /* 5, less two Lamp oil at 2 */
  const poor = edit(w, "stock." + good, "2");
  assert.match(refused(poor, "buy Lamp oil"), /Lamp oil costs 2 Coin at Market, and the party has 1/);
  /* a limit on what the party receives holds too */
  const full = edit(edit(edit(w, "lamp_oil", "6"), "stock." + good, "2"), "coin", "5");
  assert.match(refused(full, "buy Lamp oil"), /Lamp oil can't go above 6/);
  /* a trade waits while an event waits for an answer */
  const ev = defineAll(w, [{ op: "addEvent", item: { id: "ev-crier", title: "The crier", chance: 100, choices: [{ label: "Listen" }, { label: "Walk on" }] } }]);
  const asked = turn(ev, "fact: The bells ring").w;
  assert.ok(asked.marks.pending);
  assert.match(refused(asked, "sell the Ledger page"), /First answer "The crier"/);
});

test("selling and bartering: what changes hands is checked both ways, and an amount must be the market's price", () => {
  let w = turn(lamplight(), "go to Market").w;
  const p = M.step(w, "sell the Ledger page");
  assert.ok(p.ok, p.errors.join());
  assert.deepEqual(ch(p), { "item.it-page": [1, 0], coin: [5, 8] });
  assert.deepEqual(beats(p, "trade"), ["Sold the Ledger page at Market for 3 Coin."]);
  w = M.commit(w, w.rev, p, { now: now() }).world;
  assert.match(refused(w, "sell the Ledger page"), /The party has no Ledger page to sell/);
  assert.match(refused(w, "sell Lamp oil"), /Market doesn't buy Lamp oil \(it sells it\)/);
  /* the same deal named by what changes hands */
  assert.match(refused(w, "trade 3 Coin for Lamp oil"), /Market asks 2 Coin for Lamp oil/);
  const b = M.step(w, "trade 2 Coin for Lamp oil");
  assert.ok(b.ok, b.errors.join());
  assert.deepEqual([ch(b).coin, ch(b).lamp_oil], [[8, 6], [0, 1]]);
  assert.match(refused(w, "trade 2 Favours for Lamp oil"), /Market doesn't trade Favours for Lamp oil/);
  const back = edit(w, "item.it-page", "1");
  assert.match(refused(back, "trade the Ledger page for 4 Coin"), /Market pays 3 Coin for Ledger page/);
  assert.ok(M.step(back, "trade the Ledger page for 3 Coin").ok);
  /* a codex merchant trades where it is, in favours, and a bought item goes into the pack */
  w = turn(w, "go to Old Pier").w;
  const l = M.step(w, "buy the Lantern from Oska");
  assert.ok(l.ok, l.errors.join());
  assert.deepEqual([ch(l).favours, ch(l)["item.it-lantern"]], [[1, 0], [0, 1]]);
  assert.deepEqual(beats(l, "trade"), ["Bought the Lantern from Oska for 1 Favours. Oska has 0 left."]);
  w = M.commit(w, w.rev, l, { now: now() }).world;
  assert.equal(M.whereIs(w, w.items.find((x) => x.id === "it-lantern")), "the party");
});

test("prices shift only by the author's own lines, and the beat names why", () => {
  /* without a price line, a high standing changes nothing */
  let plain = lamplight({ shift: false });
  for (const a of ["go to Market", "go to Gate", "go to Market"]) plain = turn(plain, a).w;
  assert.equal(plain.standings[0].value, 2);
  /* turn 4 is also the market's "every 4 turns" restock, which comes after the trade */
  assert.deepEqual(beats(M.step(plain, "buy Lamp oil"), "trade"), ["Bought Lamp oil at Market for 2 Coin. Market has 1 left.", "Market restocks: Lamp oil (2)."]);
  /* with "buying price -1 when Market standing >= 2", the same standing makes it cheaper, and the story says why */
  let w = lamplight();
  w = turn(w, "go to Market").w;
  assert.equal(M.tradeHere(w)[0].goods[0].price, 2);
  for (const a of ["go to Gate", "go to Market"]) w = turn(w, a).w;
  const here = M.tradeHere(w)[0].goods;
  assert.deepEqual(here.map((g) => [g.what, g.price, g.base, g.why]), [["Lamp oil", 1, 2, ["1 less while Market standing >= 2"]], ["Ledger page", 3, 3, []]]);
  const p = M.step(w, "buy 2 Lamp oil");
  assert.deepEqual(beats(p, "trade"), ["Bought 2 Lamp oil at Market for 2 Coin (usually 2 Coin each: 1 less while Market standing >= 2). Market has 0 left.", "Market restocks: Lamp oil (2)."]);
  assert.deepEqual(ch(p).coin, [5, 3]);
  /* "buying" shifts leave what the market pays alone */
  assert.deepEqual(ch(M.step(w, "sell the Ledger page")).coin, [5, 8]);
  /* the player can't move a standing or a price by saying so */
  assert.match(refused(w, "Market standing +3"), /follows what the party does/);
  assert.ok(!M.step(w, "Market Lamp oil for sale = 9").ok);
});

test("stock refills on the author's schedule (every N turns, on rest), named, and a rest restock makes rest a verb", () => {
  let w = turn(lamplight({ shift: false }), "go to Market").w; /* turn 1 */
  const good = w.markets[0].goods[0].id;
  w = turn(w, "buy 2 Lamp oil").w; /* turn 2 */
  assert.equal(w.markets[0].goods[0].stock, 0);
  w = turn(w, "fact: The canal freezes").w; /* turn 3 */
  const p = M.step(w, "fact: Snow on the stalls"); /* turn 4: every 4 turns */
  assert.deepEqual(beats(p, "trade"), ["Market restocks: Lamp oil (2)."]);
  assert.deepEqual(ch(p)["stock." + good], [0, 2]);
  /* Oska restocks on rest; a world whose market answers a rest offers rest */
  assert.ok(M.manifest(w, REG).verbs.some((v) => v.form === "rest"));
  w = turn(w, "go to Old Pier").w;
  w = turn(w, "buy the Lantern from Oska").w;
  assert.match(refused(edit(w, "favours", "3"), "buy the Lantern"), /Oska has no Lantern left/);
  const r = M.step(w, "rest");
  assert.ok(r.ok, r.errors.join());
  assert.deepEqual(beats(r, "trade"), ["Oska restocks: Lantern (1)."]);
  assert.deepEqual(beats(r, "rest"), ["The party rests at Old Pier."]);
});

test("trades undo, replay, branch and verify like any change; a hand edit of stock is recorded and bounded", () => {
  const start = lamplight();
  let w = start;
  for (const a of ["go to Market", "buy Lamp oil", "sell the Ledger page", "go to Gate", "go to Market", "buy Lamp oil", "fact: Rain"]) w = turn(w, a).w;
  assert.deepEqual(M.verifyHistory(w), []);
  assert.ok(M.validateWorld(w).ok);
  /* replay from the start reproduces every record hash */
  const again = M.replay(start, w.log, {});
  assert.ok(again.ok, again.error);
  assert.equal(M.digest(again.world), M.digest(w));
  assert.equal(again.world.log.at(-1).hash, w.log.at(-1).hash);
  /* undo the last trade turn: Coin, Lamp oil and the stock all come back */
  const bought = w.log.findLast((e) => e.kind === "turn" && e.action === "buy Lamp oil");
  let u = M.undo(w, w.rev, { now: now() }); assert.ok(u.ok, u.error);
  u = M.undo(u.world, u.world.rev, { now: now() }); assert.ok(u.ok, u.error);
  assert.equal(M.digest(u.world), bought.digestBefore);
  assert.deepEqual(M.verifyHistory(u.world), []);
  /* stateAt and branch from just after the first purchase */
  const first = w.log.find((e) => e.kind === "turn" && e.action === "buy Lamp oil");
  const s = M.stateAt(w, first.rev);
  assert.ok(s.ok, s.error);
  assert.equal(s.state.values.coin, 3);
  assert.equal(s.state.markets[0].goods[0].stock, 1);
  const b = M.branch(w, first.rev, { now: now() });
  assert.ok(b.ok, b.error);
  assert.equal(M.digest(b.world), first.digestAfter);
  const alt = turn(b.world, "buy Lamp oil");
  assert.deepEqual(beats(alt.p, "trade"), ["Bought Lamp oil at Market for 2 Coin. Market has 0 left."]);
  /* an author may correct stock by hand, within the good's own limit, and undo it */
  const good = w.markets[0].goods[0].id;
  const e = M.proposeEdit(w, "stock." + good, "2");
  assert.ok(e.ok, e.errors.join());
  assert.equal(e.changes[0].label, "Market Lamp oil for sale");
  assert.match(M.proposeEdit(w, "stock." + good, "9").errors[0], /can't go above 2/);
  /* a damaged record is refused when the world is read */
  const broken = JSON.parse(JSON.stringify(w));
  broken.markets[0].goods[0].stock = 7;
  assert.ok(!M.validateWorld(broken).ok);
  const stray = JSON.parse(JSON.stringify(w));
  stray.markets[0].goods[0].what = "item.it-nothing";
  assert.ok(!M.validateWorld(stray).ok);
});

test("nothing a market depends on can be removed first", () => {
  const w = lamplight();
  const no = (change, re) => { const r = M.define(w, w.rev, change, { now: now() }); assert.ok(!r.ok, change.op); assert.match(r.error, re); };
  no({ op: "removePlace", id: "p-market" }, /Market holds a standing|Market keeps a market/);
  no({ op: "removeEntity", id: "en-oska" }, /Oska keeps a market/);
  no({ op: "removeField", id: "coin" }, /Market trades in Coin/);
  no({ op: "removeField", id: "favours" }, /Oska trades in Favours/);
  no({ op: "removeItem", id: "it-page" }, /Market trades in Ledger page/);
  const off = defineAll(w, [{ op: "removeMarket", id: "mk-oska" }]);
  assert.ok(M.define(off, off.rev, { op: "removeEntity", id: "en-oska" }, { now: now() }).ok);
});

test("the storyteller is offered trade only where it exists, and only what the engine would take", () => {
  let w = turn(lamplight(), "go to Market").w;
  const man = M.manifest(w, REG), forms = man.verbs.map((v) => v.form);
  for (const f of ["buy [N] <Good> [at <Market>]", "sell [N] <Good> [at <Market>]", "trade N <Thing> for <Good> [at <Market>]"]) assert.ok(forms.includes(f), f);
  for (const a of ["buy Lamp oil at Market", "sell the Ledger page", "trade 2 Coin for Lamp oil"]) assert.ok(M.step(w, a).ok, a);
  assert.ok(man.cannot.some((c) => /prices and stock are the market's own/.test(c)));
  assert.deepEqual(M.modelBrief(w, REG).grammar, forms);
  assert.deepEqual(M.modelBrief(w, REG).trade, [
    { who: "Market", at: "Market", here: true, sells: [{ what: "Lamp oil", price: "2 Coin", left: 2 }], buys: [{ what: "Ledger page", price: "3 Coin" }],
      restocks: "every 4 turns", prices: ["buying price -1 when Market standing >= 2"] },
    { who: "Oska", at: "Old Pier", here: false, sells: [{ what: "Lantern", price: "1 Favours", left: 1 }], buys: [], restocks: "on rest" }]);
  const sug = M.suggestActions(w, 20).filter((s) => s.kind === "buy" || s.kind === "sell");
  assert.deepEqual(sug, [{ label: "Buy Lamp oil", action: "buy Lamp oil at Market", kind: "buy", price: "2 Coin" },
    { label: "Sell Ledger page", action: "sell Ledger page at Market", kind: "sell", price: "3 Coin" }]);
  for (const s of sug) assert.ok(M.step(w, s.action).ok, s.action);
  /* a deal the party can't make isn't suggested, but the table's panel still shows it with the reason */
  const broke = edit(w, "coin", "0");
  assert.ok(!M.suggestActions(broke, 20).some((s) => s.kind === "buy"));
  assert.match(M.tradeHere(broke)[0].goods[0].reason, /costs 2 Coin at Market, and the party has 0/);
  /* away from any market, nothing to buy or sell is offered */
  const away = turn(w, "go to Gate").w;
  assert.deepEqual(M.tradeHere(away), []);
  assert.ok(!M.suggestActions(away, 20).some((s) => s.kind === "buy" || s.kind === "sell"));
  /* a model may propose a trade as an effect; a trade told as narration is set aside */
  const ok = M.fromSuggestion(w, { narration: "Ona haggles over the oil.", effects: ["buy Lamp oil"] }, REG);
  assert.ok(ok.ok, (ok.errors || []).join());
  assert.deepEqual(beats(ok.proposal, "trade"), ["Bought Lamp oil at Market for 2 Coin. Market has 1 left."]);
  assert.match(M.fromSuggestion(w, { narration: "buy Lamp oil" }, REG).errors[0], /set aside/);
  assert.match(M.fromSuggestion(w, { effects: ["buy Moonwine"] }, REG).errors[0], /Moonwine/);
});

test("the table labels trade beats, shows a market panel that previews through data-go, and respects reduced motion", () => {
  const map = /const BEAT = \{([\s\S]*?)\};/.exec(TABLE);
  assert.ok(map);
  for (const kind of M.BEATS) assert.match(map[1], new RegExp(`\\b${kind}: "`), `a label for ${kind} beats`);
  const view = /function marketView\(marks\) \{([\s\S]*?)\n  \}\n/.exec(TABLE);
  assert.ok(view, "marketView");
  assert.match(view[1], /E\.tradeHere/);
  assert.match(view[1], /"data-go": g\.action/);
  assert.match(TABLE, /kind: "Market", title: "Add trade to a place"/);
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{ \.lt-good\.lt-gain, \.lt-good\.lt-loss \{ transition: none; \} \}/);
});

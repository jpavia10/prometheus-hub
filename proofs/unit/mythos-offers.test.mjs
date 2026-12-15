/* Mythos R28: the offline storyteller offers trades and promises. In a world with a market, a person in the scene is
   offered Buy and Sell for what the market where the party stands deals in, the party can pay for and has in stock, at
   the price the engine computes. In a world with kinds of promise, they are offered a promise of one of those kinds to
   someone or somewhere present, written in the engine's own promise grammar. Every offer is previewed by the engine
   before it is offered, the loom passes a told trade or promise to the engine as it is, and a world without markets or
   kinds of promise is offered none of it. Synthetic fixtures only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const M = require("../../pillars/mythos/table-engine.js");
const T = require("../../pillars/mythos/table-teller.js");
const REG = JSON.parse(readFileSync(new URL("../../pillars/mythos/capabilities.json", import.meta.url), "utf8"));
const T0 = "2026-12-15T15:00:00.000Z";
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
  return r.world;
};
const edit = (w, path, raw) => { const r = M.commit(w, w.rev, M.proposeEdit(w, path, raw), { now: now() }); assert.ok(r.ok, r.error); return r.world; };
const NEW = ["buy", "sell", "promise"];
const fresh = (list) => list.filter((o) => NEW.includes(o.kind));

/* Brine Market: a canal town. The Market sells rope and buys ledger pages for the party's own Coin; Oska, a merchant of
   the codex, stands at the Market too and deals in favours. Two kinds of promise: a plain Word, and an Oath sworn
   before the Market, whose standing answers it. */
function brine({ kinds = true, market = true } = {}) {
  tick = 0;
  let w = M.createWorld({ id: "w-brine", name: "Brine Market", seed: 5, now: T0,
    fields: [{ label: "Coin", type: "int", min: 0, max: 20, default: 5 }, { label: "Favours", type: "int", min: 0, max: 9, default: 0 }],
    characters: [{ id: "c-mara", name: "Mara" }, { id: "c-sefa", name: "Sefa" }] }).world;
  w = defineAll(w, [
    ...["Wits", "Grit", "Heart"].map((label) => ({ op: "addStat", stat: { label, type: "int", min: 0, max: 10, default: 3 } })),
    { op: "addPlace", item: { id: "p-quay", name: "Quay" } },
    { op: "addPlace", item: { id: "p-market", name: "Market", links: ["Quay"] } },
    { op: "addItem", item: { id: "it-rope", name: "Rope", qty: 0 } },
    { op: "addItem", item: { id: "it-page", name: "Ledger page", qty: 1 } },
    { op: "addRelation", item: { id: "rl-ms", a: "Mara", b: "Sefa", label: "Trust", value: 1, min: -5, max: 5 } },
    { op: "addStanding", item: { id: "sd-market", who: "Market", min: -3, max: 3 } },
    { op: "addKind", kind: { id: "k-merchant", label: "Merchant" } },
    { op: "addEntity", entity: { id: "en-oska", kind: "Merchant", name: "Oska", place: "Market" } },
    { op: "addKnowledge", item: { id: "kn-tide", name: "the tide tables" } },
  ]);
  if (market) w = defineAll(w, [
    { op: "addMarket", item: { id: "mk-market", who: "Market", goods: "sells Rope for 2 Coin, stock 2\nbuys Ledger page for 3 Coin" } },
    { op: "addMarket", item: { id: "mk-oska", who: "Oska", goods: "sells Rope for 4 Favours, stock 1" } },
  ]);
  if (kinds) w = defineAll(w, [
    { op: "addPromiseKind", item: { id: "pk-word", name: "Word", kept: "{by} and {to} Trust +1", broken: "{by} and {to} Trust -2" } },
    { op: "addPromiseKind", item: { id: "pk-oath", name: "Oath", kept: "Market standing +1", broken: "Market standing -2", text: "Sworn before the Market." } },
  ]);
  return edit(w, "at", "Market");
}

/** Every offer, for every person, goes through the loom, the engine's reading and a commit; the world itself is untouched. */
function playsEveryOffer(w, max = 6) {
  const before = M.digest(w);
  let seen = 0;
  for (const c of w.characters) for (const o of T.offers(w, c.id, max)) {
    if (NEW.includes(o.kind)) { const p = M.step(w, o.intent); assert.ok(p.ok, `${o.intent}: ${(p.errors || []).join(" | ")}`); seen++; }
    const s = T.loom(w, o.intent);
    assert.ok(!s.error, `${o.intent}: ${s.error}`);
    const t = T.tell(w, REG, s);
    assert.ok(t.ok && t.proposal.ok, `${o.intent}: ${(t.errors || []).join(" | ")}`);
    const r = M.commit(w, w.rev, t.proposal, { now: now() });
    assert.ok(r.ok, `${o.intent}: ${r.error}`);
    assert.ok(M.validateWorld(r.world).ok);
  }
  assert.equal(M.digest(w), before, "offers and previews leave the world as it was");
  return seen;
}

test("at a market, Buy and Sell are offered at the engine's price, and every offered action previews ok", () => {
  const w = brine();
  const o = fresh(T.offers(w, "c-mara", 6));
  const trades = o.filter((x) => x.kind !== "promise");
  assert.deepEqual(trades.map((x) => [x.label, x.intent, x.kind]), [
    ["Buy Rope for 2 Coin", "buy Rope at Market", "buy"],
    ["Sell Ledger page for 3 Coin", "sell Ledger page at Market", "sell"]]);
  assert.match(trades[0].why, /Market sells Rope for 2 Coin, 2 left; the party has 5 Coin/);
  /* the price on the offer is the one the engine's market panel shows */
  const here = M.tradeHere(w).find((m) => m.id === "mk-market").goods;
  assert.equal(here[0].price, 2); assert.equal(here[0].in, "Coin");
  /* Oska's rope costs favours the party doesn't have: not offered (the panel still shows why) */
  assert.ok(!o.some((x) => /Oska/.test(x.intent)));
  assert.match(M.tradeHere(w).find((m) => m.id === "mk-oska").goods[0].reason, /Favours/);
  assert.ok(playsEveryOffer(w) >= 3);
});

test("the loom passes a told trade to the engine as it is, or gives the engine's reason", () => {
  const w = brine();
  const s = T.loom(w, "buy Rope at Market");
  assert.deepEqual(s.effects, ["buy Rope at Market"]);
  assert.equal(s.narration, "The party buys Rope at Market.");
  assert.ok(s.why.some((x) => /^Bought the Rope at Market for 2 Coin\. Market has 1 left\.$/.test(x)), s.why.join(" | "));
  const t = T.tell(w, REG, s);
  assert.ok(t.ok, (t.errors || []).join());
  const r = M.commit(w, w.rev, t.proposal, { now: now() });
  assert.ok(r.ok, r.error);
  assert.equal(r.world.values.coin, 3);
  assert.equal(r.world.items.find((x) => x.id === "it-rope").qty, 1);
  /* refused deals keep the engine's own words */
  assert.match(T.loom(edit(w, "coin", "1"), "buy Rope at Market").error, /costs 2 Coin at Market, and the party has 1/);
  assert.match(T.loom(w, "buy Rope from Oska").error, /Favours/);
  assert.match(T.loom(w, "buy Moonwine").error, /Moonwine/);
});

test("only what applies now: no trade away from a market, when the party can't pay, or when stock is gone", () => {
  const w = brine();
  const away = turn(w, "go to Quay");
  assert.ok(!fresh(T.offers(away, "c-mara", 6)).some((x) => x.kind === "buy" || x.kind === "sell"));
  const broke = edit(w, "coin", "1");
  assert.ok(!T.offers(broke, "c-mara", 6).some((x) => x.kind === "buy"));
  assert.ok(T.offers(broke, "c-mara", 6).some((x) => x.kind === "sell"), "selling still pays");
  const sold = edit(edit(w, "stock." + w.markets[0].goods[0].id, "0"), "coin", "9");
  assert.ok(!T.offers(sold, "c-mara", 6).some((x) => x.kind === "buy"));
  playsEveryOffer(away); playsEveryOffer(broke); playsEveryOffer(sold);
});

test("a promise of the world's own kind is offered to someone present, in the engine's exact promise words", () => {
  const w = brine();
  const p = T.offers(w, "c-mara", 6).filter((x) => x.kind === "promise");
  assert.ok(p.length >= 1);
  assert.equal(p[0].label, "Promise Sefa the Ledger page");
  assert.equal(p[0].intent, "Mara promises Sefa to bring the Ledger page within 3 turns as Word");
  assert.match(p[0].why, /^As Word: kept once Sefa has Ledger page, broken if 3 turns pass without it\.$/);
  for (const o of p) {
    const v = M.readPromise(w, o.intent);
    assert.ok(v && !v.error, o.intent);
    assert.ok(w.promiseKinds.some((k) => k.id === v.kind));
    const present = [...w.characters.filter((c) => c.id !== "c-mara").map((c) => c.id), w.marks.at, ...w.entities.filter((e) => e.place === w.marks.at).map((e) => e.id)];
    assert.ok(present.includes(v.to), `${o.intent} is made to someone present`);
  }
  /* the loom gives it to the engine as it is */
  const s = T.loom(w, p[0].intent);
  assert.deepEqual(s.effects, [p[0].intent]);
  assert.equal(s.narration, "Mara gives Sefa their word.");
  playsEveryOffer(w);
  /* once Mara owes Sefa a promise, she isn't offered a second one to Sefa */
  const owed = turn(w, p[0].intent);
  assert.ok(!T.offers(owed, "c-mara", 6).some((x) => x.kind === "promise" && /promises Sefa/.test(x.intent)));
  playsEveryOffer(owed);
  /* a promise to come somewhere is a promise, not a journey */
  const come = T.loom(w, "Mara promises Sefa to come to Quay within 2 turns as Word");
  assert.deepEqual(come.effects, ["Mara promises Sefa to come to Quay within 2 turns as Word"]);
});

test("with one kind there is no 'as'; a goal that already holds or can't be checked isn't offered", () => {
  let w = brine({ market: false });
  w = defineAll(w, [{ op: "removePromiseKind", id: "pk-oath" }]);
  const p = T.offers(w, "c-mara", 6).filter((x) => x.kind === "promise");
  assert.equal(p[0].intent, "Mara promises Sefa to bring the Ledger page within 3 turns");
  /* Sefa already holds the page: the offer moves on to something that doesn't hold yet */
  const held = turn(w, "give the Ledger page to Sefa");
  const q = T.offers(held, "c-mara", 6).filter((x) => x.kind === "promise");
  assert.ok(q.length && q.every((x) => !/Ledger page/.test(x.intent) || !/promises Sefa/.test(x.intent)), q.map((x) => x.intent).join(" | "));
  playsEveryOffer(w); playsEveryOffer(held);
});

test("a person's own offers come first, and one trade and one promise still fit within the table's four", () => {
  const w = brine();
  const four = T.offers(w, "c-mara");
  assert.equal(four.length, 4);
  assert.equal(four[0].label, "Comfort Sefa", "the bond still leads");
  assert.ok(four.some((x) => x.kind === "buy"));
  assert.ok(four.some((x) => x.kind === "promise"));
  assert.ok(T.offers(w, "c-mara", 2).length === 2);
});

test("a blank world, or one without markets or kinds of promise, is offered none of it, and stays as it was", () => {
  const blank = M.createWorld({ id: "w-blank", name: "Nothing Yet", seed: 3, now: T0 }).world;
  assert.deepEqual(T.offers(blank, "c-any"), []);
  const people = M.createWorld({ id: "w-people", name: "People", seed: 3, now: T0, characters: [{ id: "c-a", name: "Ash" }, { id: "c-b", name: "Bree" }] }).world;
  assert.deepEqual(fresh(T.offers(people, "c-a", 9)), []);
  const plain = brine({ kinds: false, market: false });
  assert.deepEqual(fresh(T.offers(plain, "c-mara", 9)), []);
  assert.deepEqual(fresh(T.offers(brine({ kinds: false }), "c-mara", 9)).map((x) => x.kind), ["buy", "sell"]);
  assert.deepEqual(fresh(T.offers(brine({ market: false }), "c-mara", 9)).map((x) => x.kind), ["promise", "promise"]);
  /* without a market "buy" and "promise" stay the story's own words: the loom doesn't hand them to the engine as they are */
  for (const words of ["buy Rope at Market", "Mara promises Sefa to bring the Ledger page within 3 turns"]) {
    const s = T.loom(plain, words);
    assert.ok(!s.error);
    assert.notDeepEqual(s.effects, [words]);
  }
  /* the prompt speaks of markets only where there are some */
  assert.doesNotMatch(T.prompt(plain, REG, "look around"), /This world has markets/);
  assert.match(T.prompt(brine(), REG, "look around"), /This world has markets/);
  playsEveryOffer(plain);
});

test("nothing is offered while an event waits", () => {
  let w = brine();
  w = defineAll(w, [{ op: "addEvent", item: { id: "ev-gull", title: "A gull", text: "It wants the rope.", chance: 100, choices: [{ label: "Shoo it", then: "fact: The gull left" }] } }]);
  w = turn(w, "fact: The wind turns");
  assert.equal(w.marks.pending, "ev-gull");
  assert.deepEqual(T.offers(w, "c-mara", 9), []);
  assert.match(T.loom(w, "buy Rope at Market").error, /waiting for an answer/);
});

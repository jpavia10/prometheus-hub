/* Gold that leaves the treasury says why (Sebastian, 31 Dec 2026: "gold drained silently during the opening with no visible cause"). It was payday: the town said so, and nothing on the page listened */
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { Realm } from "../../pillars/mythos/fort/js/realm.js"; import { Account } from "../../pillars/mythos/fort/js/account.js"; import { computeTreasuryView, paydaySay } from "../../pillars/mythos/fort/js/treasury-view.js"; import { FOOT, footFor } from "../../pillars/mythos/fort/js/pieces.js";
let n = 0; const B = (type, x, y) => ({ id: "b" + n++, owner: "joseph", type, x, y, rotation: 0, level: 1, ...(FOOT[type] ? { foot: footFor(type, 0) } : {}) });
const town = (...L) => { const R = new Realm({ list: L, plot: { x0: 2125, y0: 2125 }, town: () => L, name: () => "", stack: () => 0, steps: () => 0, get: () => [], h: () => 0, top: () => 0, climb: () => 0, wet: () => false, steep: () => false }); R.opening.markEstablished(); R.census(); new Account(R); R.raid.at = 1e9; return R; };
test("on payday the gold that goes is the gold that is told: in the notice, in the book and in the treasury", () => {
  const R = town(...["lumber", "house", "house", "house", "farm"].map((t, i) => B(t, 2490 + i * 6, 2500))), told = []; Object.assign(R.res, { food: 600, wood: 300, stone: 200, gold: 150 }); const say = R.say.bind(R); R.say = (k, o) => { if (k === "batched_payday") told.push({ ...o, before: gold }); return say(k, o); };
  let gold = 150; for (let i = 0; i < 9 * 60 * 2 && !told.length; i++) { gold = R.res.gold; R.step(.5); }
  assert.equal(told.length, 1, "nobody was paid in nine minutes"); const e = told[0]; assert.ok(e.wagesPaid > 0 && e.people > 0);
  assert.equal(Math.round(e.before - R.res.gold), Math.round(e.net)); assert.equal(e.net, e.wagesPaid - e.backToTreasury);
  assert.match(paydaySay(e), new RegExp(`^Payday: ${e.wagesPaid} gold in wages for ${e.people} people`));
  assert.deepEqual(R.books.told("gold").map(([t, v]) => [t, v]), [["wages on payday", -Math.round(e.net)]]);
  const row = computeTreasuryView(R).upkeepSources.find((u) => u.key === "wages"); assert.ok(row && row.perMin > 0); const V = computeTreasuryView(R); assert.ok(V.netPerMin < 0 && V.horizons[1].tag !== "Steady", "a town that pays wages and earns nothing is not steady"); assert.match(row.note, /gold for \d+ people, next in \d+ min/);
});
test("when there isn't enough he hears what is owed", () => {
  assert.equal(paydaySay({ wagesPaid: 12, cycleUnpaid: 20, people: 8 }), "Payday: 12 gold paid, but 20 is still owed, and people are unhappy about it.");
  assert.equal(paydaySay({ wagesPaid: 0, cycleUnpaid: 32, people: 8 }), "Payday: no gold for wages. You owe 32, and people are unhappy about it."); assert.equal(paydaySay({ wagesPaid: 0, people: 0 }), "");
});
test("the page listens for payday, and says when the last soldier he paid for is trained", () => { const army = readFileSync(new URL("../../pillars/mythos/fort/js/army.js", import.meta.url), "utf8"); assert.match(army, /e\.type === "batched_payday"/); assert.match(army, /is trained and has gone to/); });

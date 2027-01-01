import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs"; import { Realm } from "../../pillars/mythos/fort/js/realm.js"; import { footFor } from "../../pillars/mythos/fort/js/pieces.js";
import { beds, bedsLine, bedsSay } from "../../pillars/mythos/fort/js/foreman.js";

const mkRealm = (totalBeds, n, out) => ({
  beds: totalBeds,
  people: {
    L: Array.from({ length: n }, (_, i) => ({ h: i < out ? null : "house_1" })),
  },
});

test("bedsLine distinguishes home beds from camp spots when people are unhoused", () => {
  const R = mkRealm(9, 9, 6);
  const b = beds(R);
  assert.equal(b.homes, 3);
  assert.equal(b.camp, 6);
  assert.equal(bedsLine(R), "3 home beds for 9 people (6 in camp)");
  assert.notEqual(bedsLine(R), "Beds 9 of 9");
});

test("bedsLine uses singular 'bed' when only 1 home bed exists", () => {
  const R = mkRealm(7, 7, 6);
  assert.equal(bedsLine(R), "1 home bed for 7 people (6 in camp)");
});

test("bedsLine preserves standard formats when everyone is housed or over capacity", () => {
  assert.equal(bedsLine(mkRealm(20, 14, 0)), "Beds 14 of 20");
  assert.equal(bedsLine(mkRealm(20, 26, 12)), "20 beds for 26 people");
});

/* Sebastian, 31 Dec: "after three homes stand, beds still read 9". The camp was always counted as six beds, whatever the town said */
test("the camp's beds are the town's own count: none at home before a house stands, and one fewer in the tents for each bed at home", () => {
  let n = 0; const B = (type, x, y) => ({ id: "b" + n++, owner: "joseph", type, x, y, rotation: 0, level: 1, foot: footFor(type, 0) }), L = [];
  const R = new Realm({ list: L, plot: { x0: 2125, y0: 2125 }, town: () => L, name: () => "", stack: () => 0, steps: () => 0, get: () => [], h: () => 0, top: () => 0, climb: () => 0, wet: () => false, steep: () => false });
  R.opening.markEstablished(); R.opening.established = false; /* as it is when his own camp has just been set up */
  R.census(); assert.equal(bedsLine(R), "0 home beds for 9 people (9 in camp)"); assert.match(bedsSay(R), /^Nine sleep in the settlers' camp\./);
  for (const [homes, camp] of [[2, 7], [4, 5], [6, 3]]) { L.push(B("cottage", 2500 + L.length * 3, 2500)); R.census(); assert.equal(bedsLine(R), `${homes} home beds for 9 people (${camp} in camp)`); }
});

/* Sebastian, 31 Dec: 'Floor dialog "null"'. replaceChildren(null) writes the word on the page */
test("the card for a plan never hands the page a bare null, with the floors open or shut", () => {
  const card = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8").split("\n").find((l) => l.includes("[shapeRow(),"));
  assert.ok(card.includes("shapeRow(), ...(floorMode ? [] : ["), "what isn't shown must be left out, not null");
});

import test from "node:test";
import assert from "node:assert/strict";

const { Command } = await import("../../pillars/mythos/fort/js/army.js");

function makeEl() {
  return (tag, attrs = {}, ...kids) => {
    const node = { tag, attrs: { ...attrs }, style: { setProperty() {} }, kids: kids.flat().filter((k) => k != null && k !== false) };
    node.text = () => node.kids.map((k) => (typeof k === "string" || typeof k === "number" ? String(k) : k.text())).join("");
    return node;
  };
}

function makeFakeCommand(R) {
  const calls = { sheets: [], kept: 0, counted: 0 };
  const fake = Object.create(Command.prototype);
  fake.el = makeEl();
  fake.R = R;
  fake.faces = { good: (g) => ({ tag: "i", attrs: { "data-g": g }, kids: [], text: () => "" }) };
  fake.keep = () => { calls.kept++; };
  fake.count = () => { calls.counted++; };
  fake.sheet = (k, title, ...body) => { calls.sheets.push({ k, title, body }); };
  return { fake, calls };
}

test("Stores ledger places Rules and habit toggles above What your people make, Beds and hands, and How it works", () => {
  const R = {
    res: { wood: 400, stone: 300, food: 200, iron: 50, gold: 120, logs: 200, beams: 100, planks: 100, leaf: 12, beer: 10, cloth: 8 },
    cap: { wood: 3600, stone: 3600, food: 700, iron: 1200, gold: 900, leaf: 200, beer: 200, cloth: 200 },
    rate: { wood: 10, stone: 5, food: 4, iron: 1, gold: 2 },
    has: { brewery: 1, winery: 0, redlantern: 1, gaming: 1 },
    comforts: {
      known: true, smoke: 1, drink: 1, night: 0, dice: 2,
      say: () => ({ clothes: "People wear wool.", smoke: "Smokeleaf is grown." }),
      told: () => "The tavern is open.",
      called: () => "The Red Lantern is open.",
      wagers: () => "Dice roll at night."
    },
    peace: false,
    free: false,
    men: [{ side: 1 }, { side: 0 }],
    people: { L: [{ id: 1 }] },
    want: 4, folk: 6, spare: 2, work: 1, beds: 10, camp: 0, crew: 2, works: {},
    prices: () => null,
    goal: () => ({ say: "Build a market", gift: { gold: 20 } }),
    census() { this.censused = (this.censused || 0) + 1; },
    fair: 0
  };
  const { fake, calls } = makeFakeCommand(R);
  fake.ledger();
  assert.equal(calls.sheets.length, 1);
  const headings = calls.sheets[0].body.filter((n) => n.tag === "h3").map((n) => n.text());
  const iRules = headings.indexOf("Rules");
  const iSmoke = headings.indexOf("Smokeleaf");
  const iTavern = headings.indexOf("The tavern");
  const iMade = headings.indexOf("What your people make");
  const iBeds = headings.indexOf("Beds and hands");
  const iHow = headings.indexOf("How it works");
  assert.ok(iRules >= 0 && iSmoke > iRules && iTavern > iRules, `expected Rules+habits present: ${headings.join(", ")}`);
  assert.ok(iRules < iMade && iTavern < iMade, `expected Rules+habits before wares: ${headings.join(", ")}`);
  assert.ok(iMade < iBeds && iBeds < iHow, `expected wares -> Beds -> How it works: ${headings.join(", ")}`);

  // Click-path check: toggling Raiders flips R.peace, clears raiders, and refreshes ledger cleanly
  const raidersBtn = calls.sheets[0].body.find((n) => n.tag === "button" && n.text().includes("Raiders"));
  assert.ok(raidersBtn, "Raiders toggle button missing");
  raidersBtn.attrs.onclick();
  assert.equal(R.peace, true);
  assert.equal(R.men.length, 1, "raiders cleared when peace enabled");
  assert.equal(calls.kept, 1);
  assert.equal(calls.sheets.length, 2);
});

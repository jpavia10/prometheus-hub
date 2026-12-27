/* fort119: Home storage — per-home caps, consumption from home first, cart/hand replenishment, card/ledger visibility, and safe save migration. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../pillars/mythos/fort/js/haul.js";
import { Hearths } from "../../pillars/mythos/fort/js/winter.js";
import { Comforts } from "../../pillars/mythos/fort/js/comforts.js";
import { HomeStores, HOME_GOODS, HOME_CAPS, homeCapFor } from "../../pillars/mythos/fort/js/homestores.js";
import { homesRow, homeCardBlock } from "../../pillars/mythos/fort/js/ledger.js";
import { footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";

let nn = 0;
const B = (type, x, y, o = {}) => {
  const f = footFor(type, o.rotation || 0);
  return { id: "hs" + ++nn, type, x, y, rotation: 0, level: 1, ...(f ? { foot: f } : {}), ...o };
};

function world(list) {
  const w = {
    plot: { x0: 2125, y0: 2125 },
    list,
    camp: [2504.6, 2502.6],
    town: () => w.list,
    name: (x, y) => {
      x = Math.floor(x);
      y = Math.floor(y);
      let t = null;
      for (const b of w.list) if (tilesOf(b).some(([a, c]) => a === x && c === y)) t = b.type;
      return t;
    },
    get: (x, y) => w.list.filter((b) => tilesOf(b).some(([a, c]) => a === x && c === y)),
    bigAt: () => null,
    stack: () => 1,
    steps: () => 0,
    h: () => 0,
    top: () => 1,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };
  return w;
}

function makeEl(tag, attrs = {}, ...kids) {
  return { tag, attrs, children: kids.flat().filter((k) => k != null && k !== false) };
}
function textOf(node) {
  if (!node) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  return (node.children || []).map(textOf).join(" ");
}

test("fort119: every home stores all 6 goods with per-home level-scaled caps; town BASE.food stays 700", () => {
  const r0 = new Realm(world([]), null, 1e12); r0.census(); assert.equal(r0.cap.food, 700, "Joseph economy ruling preserved: base food cap remains 700");
  const h1 = B("house", 2500, 2500, { level: 1 });
  const h2 = B("manor", 2505, 2500, { level: 2 });
  const c1 = homeCapFor(h1), c2 = homeCapFor(h2);
  for (const g of HOME_GOODS) {
    assert.equal(c1[g], HOME_CAPS.house[g], `house L1 cap for ${g}`);
    assert.ok(c2[g] > HOME_CAPS.manor[g], `manor L2 cap for ${g} scales above L1`);
  }
});

test("fort119: food, firewood, and spare clothes consume from homes first before town stores", () => {
  const house = B("house", 2500, 2500);
  const w = world([B("warehouse", 2510, 2500), house]);
  const r = new Realm(w, null, 1e12);
  r.raid.at = 1e9;
  const hearths = new Hearths(r, null);
  const comforts = new Comforts(r, null);
  const homes = new HomeStores(r, null); // seeds house at 50% cap
  r.census();

  // 1. Food: home has 12 food, town has 200 food; eating 4 food draws from home first
  r.res.food = 200;
  r.rate.food = -r.eaten;
  const foodBeforeTown = r.res.food;
  const foodBeforeHome = homes.get(house).food;
  r.gain(1); // 1 minute of consumption
  const eaten = r.eaten;
  assert.ok(eaten > 0, "town eats food");
  assert.ok(homes.get(house).food < foodBeforeHome, "home food decreased");
  assert.ok(Math.abs(r.res.food - foodBeforeTown) < 0.05, "town food spared while home had food");

  // 2. Firewood: cold winter burn draws from home firewood first
  r.chill = 1.0;
  r.res.firewood = 100;
  const fwBeforeTown = r.res.firewood;
  const fwBeforeHome = homes.get(house).firewood;
  hearths.pass(1, 1.0, 1, 0);
  assert.ok(homes.get(house).firewood < fwBeforeHome, "home firewood burned first");
  assert.ok(r.res.firewood >= fwBeforeTown, "town firewood not deducted while home hearth had wood");

  // 3. Spare clothes: dressing people draws from home spare clothes first
  r.res.clothes = 20;
  comforts.dressed = 0;
  const clBeforeHome = homes.get(house).clothes;
  assert.ok(clBeforeHome >= 2, "home starts with spare clothes");
  comforts.pass(0.1);
  assert.ok(homes.get(house).clothes < clBeforeHome, "home spare clothes used first");
  assert.ok(r.res.clothes > 20 - comforts.heads(), "town clothes spared by home spare clothes");
});

test("fort119: low home storage dispatches real haul cart/hand replenishment jobs", () => {
  const house = B("house", 2500, 2510);
  const well = B("well", 2508, 2505);
  const w = world([B("warehouse", 2512, 2500), house, well]);
  const r = new Realm(w, null, 1e12);
  r.raid.at = 1e9;
  const haul = new Haul(r, null);
  const homes = new HomeStores(r, null);
  r.res.food = 200;
  r.res.firewood = 200;
  r.res.clothes = 50;
  r.res.tools = 50;
  r.res.cloth = 50;

  // Empty the home completely -> triggers cart replenishment (food 24, firewood 18 > HAND_CAP)
  const st = homes.get(house);
  for (const g of HOME_GOODS) st[g] = 0;
  const queued = homes.replenish();
  assert.equal(queued, 1, "queued 1 home replenishment job");
  assert.ok(haul.loads["home:" + house.id], "real haul.loads entry created");

  let sawCart = false;
  for (let i = 0; i < 1200; i++) {
    r.step(0.1);
    for (const q of haul.hands) {
      if (q.w === "home:" + house.id && q.cart && q.load) sawCart = true;
    }
    if (!haul.loads["home:" + house.id]) break;
  }

  assert.equal(sawCart, true, "bulk home replenishment dispatched a cart");
  assert.equal(haul.loads["home:" + house.id], undefined, "replenishment job completed and cleared");
  assert.ok(homes.get(house).food >= 20, `home food replenished, got ${homes.get(house).food}`);
  assert.ok(homes.get(house).firewood >= 15, `home firewood replenished, got ${homes.get(house).firewood}`);
  assert.ok(homes.get(house).water >= 6, `home water replenished, got ${homes.get(house).water}`);
});

test("fort119: ledger homesRow and homeCardBlock render home storage clearly", () => {
  const house = B("house", 2500, 2500);
  const w = world([house]);
  const r = new Realm(w, null, 1e12);
  const homes = new HomeStores(r, null);

  const ledgerNodes = homesRow(makeEl, r);
  const ledgerText = ledgerNodes.map(textOf).join(" ");
  assert.ok(ledgerText.includes("Home storage"), "ledger includes Home storage heading");
  assert.ok(ledgerText.includes("Food") && ledgerText.includes("Firewood") && ledgerText.includes("Spare clothes"), "ledger lists core goods");
  assert.ok(ledgerText.includes("Water") && ledgerText.includes("Tools") && ledgerText.includes("Blankets"), "ledger lists inferred goods");

  const cardNodes = homeCardBlock(makeEl, homes, house);
  const cardText = cardNodes.map(textOf).join(" ");
  assert.ok(cardText.includes("12/24") && cardText.includes("9/18"), `home card shows have/cap values, got: ${cardText}`);
});

test("fort119: safe save migration for old saves without homes and exact round-trip for new saves", () => {
  const house = B("house", 2500, 2500);
  const w = world([house]);
  const r1 = new Realm(w, null, 1e12);
  // 1. Old save without `homes` field
  const oldSave = r1.save();
  assert.equal(oldSave.homes, undefined, "old save has no homes key");
  const homes1 = new HomeStores(r1, oldSave.homes);
  assert.equal(homes1.migrated, true, "flagged as migrated from old save");
  assert.equal(homes1.get(house).food, 12, "old save migrated with 50% household buffer");

  // 2. Modify stock and round-trip save -> restore
  homes1.get(house).food = 19;
  homes1.get(house).firewood = 7;
  homes1.get(house).blankets = 3;
  const newSave = r1.save();
  assert.ok(newSave.homes && newSave.homes.byId[house.id], "new save includes homes.byId");

  const r2 = new Realm(w, newSave, 1e12);
  const homes2 = new HomeStores(r2, newSave.homes);
  assert.equal(homes2.migrated, false, "new save restored without migration");
  assert.equal(homes2.get(house).food, 19);
  assert.equal(homes2.get(house).firewood, 7);
  assert.equal(homes2.get(house).blankets, 3);
});

test("each garden tile yields one pantry food per day, including across saves and time away",async()=>{
 const {DAY}=await import("../../pillars/mythos/fort/js/hours.js");
 const house=B("house",2500,2500,{foot:[0,0,2,2,0,"1g/gg"]});
 const R=new Realm(world([house]));const H=new HomeStores(R);
 H.get(house).food=3;
 const food=R.res.food;
 H.pass(DAY/120);assert.equal(H.get(house).food,3);
 const next=new HomeStores(R,H.save());next.away(DAY/120);
 assert.equal(next.get(house).food,6);
 next.get(house).food=23;next.away(DAY/60);
 assert.equal(next.get(house).food,24);assert.equal(R.res.food,food);assert.equal(R.cap.food,700);
 next.get(house).food=21;
 R.haul={loads:{["home:"+house.id]:{homeId:house.id,need:{food:3},got:{}}}};
 next.pass(DAY/60);assert.equal(next.get(house).food,21);
 house.foot[5]="10/11";next.pass(DAY/60);assert.equal(next.get(house).food,21);
});

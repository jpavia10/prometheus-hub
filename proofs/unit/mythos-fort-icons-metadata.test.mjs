/* fort120: Wireable metadata & icons (no geometry/economy changes) — HOME_ICONS SVG paths, CALL metadata for water/blankets, and menu search aliases. */
import test from "node:test";
import assert from "node:assert/strict";
import { Realm } from "../../pillars/mythos/fort/js/realm.js";
import { CALL } from "../../pillars/mythos/fort/js/goods.js";
import { HomeStores, HOME_GOODS, HOME_ICONS, HOME_CAPS } from "../../pillars/mythos/fort/js/homestores.js";
import { homeCardBlock } from "../../pillars/mythos/fort/js/ledger.js";
import { indexOf, find } from "../../pillars/mythos/fort/js/menu.js";

function makeEl(tag, attrs = {}, ...kids) {
  return { tag, attrs, children: kids.flat().filter((k) => k != null && k !== false) };
}
function findTags(node, tag, out = []) {
  if (!node || typeof node !== "object") return out;
  if (node.tag === tag) out.push(node);
  for (const ch of node.children || []) findTags(ch, tag, out);
  return out;
}

test("fort120: HOME_ICONS covers all 6 HOME_GOODS and renders inline SVGs in homeCardBlock", () => {
  for (const g of HOME_GOODS) {
    assert.equal(typeof HOME_ICONS[g], "string", `HOME_ICONS.${g} exists`);
    assert.ok(HOME_ICONS[g].startsWith("M"), `HOME_ICONS.${g} is a valid SVG path`);
  }
  const house = { id: "h1", type: "house", x: 2500, y: 2500, level: 1 };
  const r = new Realm({ plot: { x0: 2125, y0: 2125 }, town: () => [house], name: () => null, get: () => [], bigAt: () => null, stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, climb: () => 0, wet: () => false, steep: () => false }, null, 1e12);
  const homes = new HomeStores(r, null);
  const nodes = homeCardBlock(makeEl, homes, house);
  const svgs = nodes.flatMap((n) => findTags(n, "svg"));
  assert.equal(svgs.length, HOME_GOODS.length, "renders one SVG icon per home-storage good");
});

test("fort120: CALL metadata covers water and blankets without changing HOME_CAPS or town food cap", () => {
  assert.equal(CALL.water, "water");
  assert.equal(CALL.blankets, "blankets");
  assert.equal(HOME_CAPS.house.food, 24, "HOME_CAPS unchanged while awaiting Joseph sign-off");
});

test("fort120: menu search resolves cart/wagon, pantry, blankets, and bucket metadata aliases", () => {
  const idx = indexOf();
  assert.ok(find("cart", idx).hits.includes("warehouse"), "searching 'cart' finds warehouse");
  assert.ok(find("pantry", idx).hits.includes("house"), "searching 'pantry' finds house");
  assert.ok(find("blankets", idx).hits.includes("weaver"), "searching 'blankets' finds weaver");
  assert.ok(find("bucket", idx).hits.includes("well"), "searching 'bucket' finds well");
});

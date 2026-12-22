// Ambrosia's book (21 Dec 2026): every dish is whole, its steps and its list agree at any size, temperatures are the USDA's, a drawing exists
// for each, the shopping list adds up, and the cupboard finds what it should.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const need = createRequire(import.meta.url), R = need("../../pillars/ambrosia/recipes.js"), B = need("../../pillars/ambrosia/cookbook.js"), ink = fs.readFileSync(new URL("../../pillars/ambrosia/ink.js", import.meta.url), "utf8");

test("thirty-four whole dishes, each with its own drawing", () => {
  assert.equal(B.DISHES.length, 34); assert.equal(new Set(B.DISHES.map((d) => d.id)).size, 34);
  for (const d of B.DISHES) {
    assert.match(d.id, /^[a-z]+$/); assert.ok(new RegExp(`\\b${d.id}\\(H\\)`).test(ink), d.id + " has no drawing"); assert.ok(d.title && d.short && d.why && d.on.length, d.id);
    assert.ok(d.serves >= 2 && d.steps.length >= 3 && d.ing.length >= 4 && d.h <= d.t, d.id);
    for (const [k, q, u] of d.ing) { assert.ok(B.ING[k], `${d.id}: ${k}`); assert.ok(q > 0 && q < 100, `${d.id}: ${k} ${q}`); assert.ok(["", "cup", "tbsp", "tsp", "lb", "oz", "can", "clove", "slice", "pinch"].includes(u), `${d.id}: ${u}`); }
  }
  for (const s of ["quick", "kids", "cold", "bake", "breakfast", "snack", "show"]) assert.ok(B.DISHES.filter((d) => d.on.includes(s)).length >= 4, s);
});
test("steps write their amounts in at any size, and nothing on the list goes unused", () => {
  for (const d of B.DISHES) for (const n of [1, d.serves, d.serves * 3]) { const st = B.steps(R, d, n), all = st.map((s) => s.text).join(" "); assert.ok(!/[{}]|undefined|NaN|null/.test(all), d.id); assert.ok(st.every((s) => s.text.length < 330), d.id);
    if (n === d.serves) { const used = new Set(st.flatMap((s) => s.uses)); d.ing.forEach(([k], i) => { const word = B.ING[k][0].split(" ").pop().replace(/s$/, ""), loose = { chickenthighs: "chicken", wholechicken: "chicken", porkshoulder: "pork", bread: "bread|slice", cookingoil: "oil", oil: "oil", corntortillas: "tortilla", cidervinegar: "vinegar", salmon: "salmon" }[k] || word; assert.ok(used.has(i) || new RegExp(loose, "i").test(all), `${d.id}: ${k} is bought and never used`); }); } }
  assert.match(B.steps(R, B.byId("pancakes"), 8)[0].text, /4 cups all-purpose flour/); assert.match(B.steps(R, B.byId("cinnamonrolls"), 12)[3].text, /4 tbsp butter/);
});
test("safe temperatures are the USDA's, and a dish with poultry, mince or fish names its own", () => {
  assert.deepEqual({ ...B.SAFE }, { poultry: 165, leftovers: 165, ground: 160, eggs: 160, fish: 145, whole: 145 });
  const must = { chickenbreast: 165, chickenthighs: 165, wholechicken: 165, groundbeef: 160, salmon: 145 };
  for (const d of B.DISHES) for (const [k, t] of Object.entries(must)) if (d.ing.some((i) => i[0] === k)) assert.ok(d.steps.some((s) => s.includes(t + "°F")), `${d.id}: ${t}°F`);
  assert.match(B.SEE.temps.url, /^https:\/\/www\.fsis\.usda\.gov\//); assert.match(B.SEE.altitude.url, /^https:\/\/extension\.colostate\.edu\//); for (const d of B.DISHES) if (d.bake) assert.ok(d.alt, d.id + " bakes without a word about height");
});
test("a dish becomes one of his recipes whole, and its timers are read from its steps", () => {
  for (const d of B.DISHES) { const r = R.recipe({ ...B.asRecipe(R, d), id: undefined }); assert.ok(!r.error, d.id); assert.equal(r.recipe.steps.length, d.steps.length); }
  const t = B.asRecipe(R, B.byId("stew")).steps.flatMap((s) => R.timers(s)); assert.ok(t.some((x) => x.seconds === 5400) && t.length >= 4);
});
test("the shopping list adds up across dishes and his own recipes", () => {
  const list = [{ title: "a", lines: B.linesOf(R, B.byId("stew")) }, { title: "b", lines: B.linesOf(R, B.byId("chili"), 4) }, { title: "mine", lines: ["2 onions, chopped", "1 cup flour", "8 oz ground beef", "3 figs"].map(R.parseLine) }], all = B.shopping(R, list).flatMap((a) => a.items), of = (k) => all.find((i) => i.key === k);
  assert.equal(of("onion").amount, "5"); assert.deepEqual(of("onion").for, ["a", "b", "mine"]); assert.equal(of("flour").amount, "1¼ cups"); assert.equal(of("groundbeef").amount, "1½ lb"); assert.equal(of("kidneybeans").amount, "2 cans"); assert.equal(of("~figs").name, "figs"); assert.ok(!of("water")); assert.equal(new Set(all.map((i) => i.key)).size, all.length);
  assert.equal(B.shopping(R, [{ title: "x", lines: B.linesOf(R, B.byId("lemonchicken"), 5) }]).flatMap((a) => a.items).find((i) => i.key === "lemon").amount, "2");
});
test("the cupboard finds the dish that uses it all, and the book opens at the meal the clock suggests", () => {
  assert.equal(B.canMake(["egg", "potatoes"])[0].d.id, "hash"); assert.ok(B.canMake(["beans", "tortillas"]).slice(0, 2).every((x) => x.all)); assert.deepEqual(B.canMake([]), []);
  for (const [id, , ks] of B.CUPBOARD) { assert.ok(ks.every((k) => B.ING[k]), id); assert.ok(B.canMake([id]).length, id); assert.ok(ink.includes(`c_${id}(H)`), id); }
  assert.ok(B.order(7, 11, 5)[0].on.includes("breakfast")); const eve = B.order(18, 11, 5)[0]; assert.ok(eve.on.includes("cold") && eve.t <= 75); assert.ok(B.order(18, 6, 5)[0].on.includes("quick")); assert.equal(new Set(B.order(12, 3, 9).map((d) => d.id)).size, 34);
});

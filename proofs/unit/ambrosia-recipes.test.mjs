// Ambrosia · Kitchen (V4.2): the recipes behind "keep original recipe quantities, scale a copy and follow the steps in cooking mode".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const R = createRequire(import.meta.url)("../../pillars/ambrosia/recipes.js");
const soda = () => R.recipe({ id: "r1", title: "Soda bread", serves: 4, ingredients: "2 1/2 cups flour\n1 tsp baking soda\n1½ cups buttermilk\n200 g butter\n3 eggs\na pinch of salt\n1-2 cloves garlic", steps: "1. Heat the oven to 200 °C.\n2. Mix.\n3. Bake for 25-30 minutes, then rest 10 min." }).recipe;

test("ingredient lines read into quantity, unit and the rest; lines without a quantity stay words", () => {
  const cases = [["2 1/2 cups plain flour, sifted", 2.5, "cup", "plain flour, sifted"], ["1½ tsp salt", 1.5, "tsp", "salt"], ["200 g butter", 200, "g", "butter"], ["3 eggs", 3, "", "eggs"],
    ["2 tbsp. olive oil", 2, "tbsp", "olive oil"], ["4 fl oz milk", 4, "fl oz", "milk"], ["0,5 l stock", 0.5, "l", "stock"], ["½ cup of sugar", 0.5, "cup", "sugar"], ["2 Tbsp honey", 2, "tbsp", "honey"]];
  for (const [line, q, u, item] of cases) { const p = R.parseLine(line); assert.deepEqual([p.qty, p.unit, p.item], [q, u, item], line); }
  assert.deepEqual(R.parseLine("1-2 cloves garlic").qty, [1, 2]);
  assert.equal(R.parseLine("a pinch of salt").qty, null);
  assert.equal(R.parseLine("Salt to taste").item, "Salt to taste");
});

test("quantities show as kitchen fractions for cups and spoons and sensible numbers for weights", () => {
  assert.equal(R.show(R.parseLine("2 1/2 cups flour")), "2½ cups flour");
  assert.equal(R.fmtQty(0.33, "cup"), "⅓");
  assert.equal(R.fmtQty(1.99, "tsp"), "2");
  assert.equal(R.fmtQty(0.01, "tsp"), "⅛");
  assert.equal(R.fmtQty(333.3, "g"), "335");
  assert.equal(R.fmtQty(12.4, "g"), "12");
  assert.equal(R.show({ qty: 1, unit: "cup", item: "rice" }), "1 cup rice");
});

test("a recipe keeps its lines exactly as written and needs a title, ingredients and steps", () => {
  const r = soda();
  assert.equal(r.ingredients[0], "2 1/2 cups flour");
  assert.equal(r.steps[0], "Heat the oven to 200 °C.");       // list numbering is not part of the step
  assert.match(R.recipe({ title: "", ingredients: "x", steps: "y" }).error, /title/);
  assert.match(R.recipe({ title: "x", ingredients: "", steps: "y" }).error, /ingredients/);
  assert.match(R.recipe({ title: "x", ingredients: "y", steps: "" }).error, /steps/);
});

test("scaling makes a new copy that names its original; the original is untouched", () => {
  const r = soda(), before = JSON.stringify(r);
  const s = R.scale(r, { serves: 6 });
  assert.equal(JSON.stringify(r), before);
  assert.notEqual(s.copy.id, r.id);
  assert.deepEqual([s.copy.title, s.copy.serves, s.copy.scaledFrom, s.copy.factor, s.factor], ["Soda bread (for 6)", 6, "r1", 1.5, 1.5]);
  assert.deepEqual(s.copy.ingredients, ["3¾ cups flour", "1½ tsp baking soda", "2¼ cups buttermilk", "300 g butter", "4½ eggs", "a pinch of salt", "1½–3 cloves garlic"]);
  assert.deepEqual(s.copy.steps, r.steps);
  const again = R.scale(s.copy, { factor: 2 });                // a copy of a copy still names the first original
  assert.deepEqual([again.copy.scaledFrom, again.copy.factor], ["r1", 3]);
  assert.match(R.scale(r, { factor: 0 }).error, /Scale/);
  assert.match(R.scale({ ...r, serves: null }, { serves: 6 }).error, /Scale/);
});

test("timers are read from the times a step mentions; a range uses its lower end", () => {
  assert.deepEqual(R.timers("Bake for 25-30 minutes, then rest 10 min."), [{ label: "25-30 minutes", seconds: 1500 }, { label: "10 min", seconds: 600 }]);
  assert.deepEqual(R.timers("Prove for 1 hour"), [{ label: "1 hour", seconds: 3600 }]);
  assert.deepEqual(R.timers("Mix well"), []);
  assert.equal(R.clock(1500), "25:00");
  assert.equal(R.clock(3725), "1:02:05");
});

test("import adds recipes by id, never replaces, and refuses a damaged file whole", () => {
  const r = soda(), env = R.envelope([r]);
  assert.deepEqual(R.plan([], env).add.map((x) => x.id), ["r1"]);
  assert.deepEqual(R.plan([r], env).add, []);
  assert.match(R.plan([], { ...env, recipes: [{ id: "x", title: "t", ingredients: "not a list", steps: [] }] }).error, /complete/);
  assert.match(R.plan([], { schema: "x" }).error, /isn't/);
});

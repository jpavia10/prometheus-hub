# Ambrosia · Kitchen

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/ambrosia/`.

**First workflow:** keep original recipe quantities, scale a copy and follow the steps in cooking mode.

- **Recipes** (`#recipes`, `#recipe=<id>`): title, serves, ingredients and steps one per line (kept exactly as written), source,
  notes. Each card says whether it is an original or a scaled copy.
- **Scale a copy** (`#scale`): by servings (when the recipe says how many it serves) or by a factor; half, ×2, ×3 or any number.
  Each line is read into a quantity (whole numbers, decimals, 1 1/2, ½, ranges like 1-2), a unit (cups, spoons, grams, litres,
  ounces, pounds, cloves, cans, pinches…) and the rest; the preview shows each original line beside its scaled one, in kitchen
  fractions for cups and spoons and rounded weights. "Keep this copy" saves a new recipe that names its original and factor;
  the original is not touched. Lines without a quantity ("a pinch of salt") stay as written.
- **Cooking mode** (`#cook`): one step at a time in large type; ← → or swipe; timers offered for each time a step mentions
  ("Bake for 25-30 minutes" → a 25-minute timer) that keep running between steps and chime when done; the ingredients to tick;
  the screen kept awake (Wake Lock). The step, ticks and timers are saved, so a reload or a visit comes back to the same step.
- Export and import: `ambrosia-recipes/1`, adds by id, never replaces.

Room (the bread oven): the cookbook `#recipes`, the oven `#cook`, the bread board `#scale`.

Files: `recipes.js` (pure, `proofs/unit/ambrosia-recipes.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the bread
oven), `pillar.json`. Journey walk: `tools/review/ambrosia_journey.mjs`.

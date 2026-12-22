# Ambrosia · Kitchen

Permanent address: `pillars/ambrosia/`. A place since 21 Dec 2026 (`docs/architecture/PLACE.md`).

**What it is.** The painted recipe book on the counter is real. Drag a page to turn from dish to dish; tap to open one. The main button
cooks the dish that is showing, or goes back to the step you were on.

- **The book** (`cookbook.js`): 34 dishes written for this kitchen, each with its own pencil drawing (`ink.js`), sized for as many people as you
  like (`#dish=<id>`). Amounts are written into the steps at the size chosen. Baking is mixed for about 4,600 ft. The dishes come from
  ordinary kitchen ratios and have not been cooked from this page yet; safe temperatures are the USDA's published ones, from general
  knowledge, with the chart linked (the page could not be opened when this was written).
- **Cooking** (`#cook`): one step to a screen; timers read from the step, several at once, kept as the moment they end so a phone that slept is
  still right, with a bell and a buzz; the screen kept awake; the same step after a reload. A running timer stays in sight when you leave the stove.
- **Shopping list** (`#shopping`): the dishes you choose, by aisle, the same thing from two dishes added up; ticks, extras, send.
- **What's in the cupboard**: pick two or three things on the shelf; the next shelf says what they make.
- **Your recipes** (`#recipes`, `#recipe=<id>`, `#new`, `#scale`): title, serves, ingredients and steps kept exactly as written; a scaled copy
  names its original, which never changes. Export and import: `ambrosia-recipes/1`, adds by id, never replaces.

Records: `prometheus.ambrosia.recipes`, `.cooking`, `.shopping`, `.sizes`, `.made`. City room: cookbook `#recipes`, oven `#cook`, bread board `#scale`.

Files: `recipes.js` (reading and scaling lines; `proofs/unit/ambrosia-recipes.test.mjs`), `cookbook.js` (dishes, shopping, cupboard;
`proofs/unit/ambrosia-cookbook.test.mjs`), `ink.js`, `app.js`, `shelf.js`, `stage.js`, `app.css`, `page-l.webp`, `page-r.webp`, `stem.webp`
(the painted pages laid flat with the sketches lifted off, and the lemon's stalk that lies over them). Walk: `tools/review/ambrosia_journey.mjs`.

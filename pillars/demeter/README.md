# Demeter · Garden

Permanent address: `pillars/demeter/`. A place since 21 Dec 2026 (`docs/architecture/PLACE.md`).

**What it is.** The painted bed is alive: drag over it and it rains there, the soil darkens and dries, the lavender leans from a finger, the
seedlings grow a little while you stay, and the tree's light moves. The main button is the one garden job that matters this week, or a
planting that is ready, or a bed that is thirsty.

- **When to plant** (`almanac.js`): 52 plants with windows in weeks from the frost, spacing, depth, days, sun, water, and what deer do.
  `#grow=<id>` is a plant's page: what to do with it today, its year against the frost, and "I've put it in" or "Plan it for…".
- **Frost** (`#frost`): no published frost date for Frazier Park could be checked, so the dates are worked out from NOAA's 1991-2020 average
  freezing nights a month at Sandberg (13.6 miles, 4,510 ft; the numbers in `pillars/aether/climate-data.js`), with two weeks added at each
  end for low ground. That margin is a guess on the careful side. His own dates win. The growing advice is general guidance.
- **The year's work** (`#month=<1-12>`, `#job=<id>`): about five jobs a month for a garden with snow, each with its steps and the plants it is about.
- **Your beds** (`#bed`, `#bed=<id>`), **record a planting** (`#plant`), **log care** (`#care`): as before: what grows, when it was last
  watered and fed, when it should be ready, a dated history, undo. Export and import: `demeter-garden/1`, adds by id, never replaces.

Records: `prometheus.demeter.beds`, `.plantings`, `.care`, `.frost`, `.jobs`. City room: herb bed `#bed`, water course `#care`, potting bench `#plant`.

Files: `garden.js` (the ledger; `proofs/unit/demeter-garden.test.mjs`), `almanac.js` (`proofs/unit/demeter-almanac.test.mjs`), `botany.js` (the
drawings), `app.js`, `shelf.js`, `stage.js`, `bed.webp` (which painted leaves can move, where the soil is), `app.css`. `?today=2027-06-20` shows
another day. Walk: `tools/review/demeter_journey.mjs`.

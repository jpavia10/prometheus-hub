# Demeter · Garden

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/demeter/`.

**First workflow:** open a bed, record a planting and view its dated care history.

- **Beds** (`#bed`, `#bed=<id>`): name, where, light, soil, size, notes. A bed's page shows what is growing (with "ready about"
  dates when days to harvest are known), when it was last watered and fed, and its history in date order: plantings, care,
  harvests and clearings. "Watered today" in one tap.
- **Record a planting** (`#plant`): the bed, the plant and variety, how (seed, seedlings, cuttings, bulbs, division), the date,
  how many, days to harvest, a note. Later: harvested or cleared (with undo).
- **Log care** (`#care`): watered, fed, mulched, pruned, weeded, a pest or disease, harvested, a note; for the whole bed or one
  planting; how much; the date. Remove an entry with undo.
- Export and import: `demeter-garden/1`, adds by id, never replaces; an entry for a bed the file doesn't have is refused.

Room (the hillside nursery): the herb bed `#bed`, the water course `#care`, the potting bench `#plant`.

Files: `garden.js` (pure, `proofs/unit/demeter-garden.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the raised bed),
`pillar.json`. Journey walk: `tools/review/demeter_journey.mjs`.

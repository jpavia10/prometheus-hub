# Archimedes · Workshop

Route `pillars/archimedes/`. Opens as a place (`docs/architecture/PLACE.md`).

- **The painted screw.** Drag along it and the blades follow your finger; let go and it runs on, slows under the water and rolls back a
  little. Water comes out below the trough and falls into the pool, which ripples. Stop and it drips. The card counts what you lifted, from
  the bucket of the screw as it is set on the bench (`models.js`).
- **Twelve models**, full screen (`#play=<id>`): tackle, balance, gears, screw, row, throw, pendulum, moon, waves, crown, float, waterclock.
  One question each, live results, and why it works. The last one you played and its settings are kept (`prometheus.archimedes.play`).
- **The bench** (`#screw`, `#balance`, `#trials`): the screw (Rorres 2000) and the balance measured closely, trials recorded, two compared,
  reset with undo, export and import (`archimedes-trials/1`). The full-screen screw and balance share the bench's settings.

Files: `paint.js` (moves a piece of the painting: WebGL, the living painting's own arithmetic; without WebGL the painting is still),
`stage.js` (the screw), `screw_m.webp` (what moves, the end disc, the pool) and `screw_w.webp` (each blade's step to the next, where water
runs), `physics.js` (pure; its sources are at the top), `play.js` (the models, loaded when first opened), `shelf.js`, `models.js`, `app.js`.
`thumbs/` are the models' own drawings at 480 x 270: call `make()` on a model in `ARCHIMEDES_PLAY.list`, `size()`, `step()`, `draw()`.
Tests: `proofs/unit/archimedes-*.test.mjs`; walk: `tools/review/archimedes_journey.mjs`.

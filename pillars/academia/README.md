# Academia · Practice

Route `pillars/academia/`. Opens as a place (`docs/architecture/PLACE.md`).

- **The painted bridge.** A sitting is one bridge: each question you get right lays a piece, from the piers towards the crown. One you miss
  comes round again before the end. When the last is right the crown closes and a stone ball rolls across; after that, take the ball and
  roll it yourself: the arch gives under it and lifts on the far side. The pieces are the painting's own (`stage.js`, `bridge_m.webp`);
  behind them is the terrace with no bridge (`bare.webp`).
- **Seventeen lessons** (`lessons/`), 328 questions, three of them for the children. `#lesson=<id>` opens one, `#today` opens what is due and
  then something new. Facts that could be wrong carry their source at the top of the lesson's file. Stars are drawn from their positions.
- **When it comes back** (`review.js`, pure): SM-2 as published by Wozniak in 1990. A day missed costs nothing. Kept in
  `prometheus.academia.review`; the sitting in progress is `prometheus.academia.sitting`, saved after every answer.
- **Your own exercises** (`#practise`, `#make`, `#missed`, `#list`): a passage marked in Calliope, clipped in Athenaeum or pasted becomes words
  to recall (`practice.js`). The sources are read and never changed. Export and Import (`academia-practice/1`) carry the lessons' memory too.

A new lesson: add `lessons/<id>.js` (copy a short one), its line in `lessons/index.js` with the number of questions, a cover in `thumbs/`
(480 x 270) and its id on a shelf in `shelf.js`. A question is `[kind, key, question, answer, others or reason, reason, picture]`.

Files: `paint.js` (moves a piece of the painting), `stage.js`, `shelf.js`, `learn.js` (the lesson over the painting) and `pictures.js` (both loaded when
a lesson is opened), `slate.webp` (the painting's own slate, straightened and wiped), `practice.js`, `app.js`.
Tests: `proofs/unit/academia-*.test.mjs`; walk: `tools/review/academia_journey.mjs`.

# Aesthetica · Gallery

Live since 17 Dec 2026; a place since 21 Dec 2026 (`docs/architecture/PLACE.md`). Permanent address: `pillars/aesthetica/`.

**What you can do**

- **The floor.** Draw a finger over the painted peacock and its stones lift, tip and drop back. Tap or flick and the floor is laid
  again as another painting, twelve in all. The main button steps into the painting on the floor, or takes you back to where you stopped.
- **Ten rooms, 51 paintings,** all from this hub: a day in the city, people who make things, rooms with a view, seasons, water,
  weather, gardens, machines, after dark, one light. Whole first; pinch, double-tap or drag to go close; swipe to the next. Each has
  things to look at: tap one and you are taken to it. "Let it play" does the walk by itself. "Its colours" shows six colours, copies
  the one you tap and shows where it lives. "Hang it in yours" puts a copy in your own exhibition.
- **Your own exhibitions** (below, unchanged):

- **The collection** (`#open`): JPEG, PNG, WebP, GIF or AVIF from this device (SVG is refused: it can carry script). Each picture
  and a 480 px thumbnail stay in this browser (IndexedDB `prometheus-aesthetica`, by fingerprint), never uploaded. A wall label
  per work: title, maker, year, medium, caption.
- **Exhibitions** (`#sequence`): titled, with a statement; hang works from this device or from the collection, set the order
  (↑ ↓), take one down with undo, "Walk from here". Several exhibitions; the one you were in opens next time.
- **The walk** (`#walk`): one work at a time on a dark wall under a spotlight, its label below (I hides it), ← → or swipe,
  Home and End, Esc to leave; full screen on a phone. Where the walk stopped is kept for each exhibition, so "Continue the walk
  at …" reopens it at the same work, after a reload or a visit.
- Export and import: `aesthetica-exhibitions/1` carries exhibitions and wall labels, never pictures; imported works wait for
  their files and hang in place when the same file is opened.

Room (the tessera workshop): the peacock `#walk`, the pigment study `#open`, the loom `#sequence`.

The place: `shows.js` (the rooms and every line, written while looking at each painting), `walk.js` (the full-screen walk), `shelf.js`,
`stage.js` (the floor), `floor/` (the stones; `floor/make.py` cuts and lays them), `thumbs/` (`thumbs/make.py`).
Where the walk stopped: `prometheus.aesthetica.stroll`. Proof: `proofs/unit/aesthetica-gallery.test.mjs`.

Files: `exhibit.js` (pure, `proofs/unit/aesthetica-exhibit.test.mjs`), `app.js`, `app.css`, `pillar.json`. Journey walk: `tools/review/aesthetica_journey.mjs` (synthetic pictures made with ffmpeg).

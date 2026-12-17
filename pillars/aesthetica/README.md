# Aesthetica · Gallery

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/aesthetica/`.

**First workflow:** sequence a local exhibition, walk it full screen and reopen the saved order.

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

Files: `exhibit.js` (pure, `proofs/unit/aesthetica-exhibit.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the mosaic
wall), `pillar.json`. Journey walk: `tools/review/aesthetica_journey.mjs` (synthetic pictures made with ffmpeg).

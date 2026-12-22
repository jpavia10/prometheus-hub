# Iris · Atelier

**Live since 17 Dec 2026; a place since 21 Dec 2026** (`docs/architecture/PLACE.md`). Route `pillars/iris/`.

**What you can do**

- **The easel.** Draw a finger across the canvas to go from one version of a view to the other. Touch a dab of paint on the ledge and
  the next pair is brushed on; eight pairs. The main button shows it large, or takes you back to the last one.
- **Fifteen pairs** on the shelves, all from this hub's paintings: seasons, hours, weather, and four ways a painter checks a picture
  (no colour, squinting, a mirror, only the lamps). Large: wipe, fade or a slow turn; two fingers go close; tap a line to see what it means.
- **Paint with your finger.** Wet paint on a weave: colours mix where they meet, the brush runs dry, Smear pushes. Ten paints from the
  studio or from any of fourteen paintings, or the painting itself (your strokes, its colours). Several fingers at once; a pen presses.
  Kept on this device, saved to the phone as a PNG.
- **Your own two.** Two pictures from the phone, side by side at once, then the workbench if you want to keep a decision.

**The workbench** (unchanged)

- The bench: open version A and version B (PNG, JPEG, WebP, GIF or AVIF; SVG is refused because it can carry script).
  Both sit in one frame at the same zoom and pan; Wipe (drag the line or ←/→), Flip (tap or Space) and Difference.
  Wheel, pinch, +/− and 0 zoom; F, D, W switch the view.
- Provenance read from each file: name, type, size, pixel size, SHA-256 and date; and what you add: tool or model, prompt
  or source, author, note.
- The decision: keep A, B, both or neither, and why (required for A or B). Recorded on this device with both versions'
  provenance and fingerprints and a small thumbnail; exported as `iris-decision/1`. The pictures are never stored.
  "Check the files" opens two files later and says whether they are the ones a decision names.
- The city: in the harbor painter's loft the landscape opens `#compare`, the oil studies `#decisions`, the projection
  lantern `#open`.

Code: `bench.js` (pure, `proofs/unit/iris-bench.test.mjs`), `app.js`, `app.css`. The place: `pairs.js` (pairs and what to look at),
`stage.js` (the easel), `view.js` (large), `paint-model.js` (pure: the paint) and `paint.js`, `shelf.js`, `easel/make.py` (the dabs, cut
from the painted palette), `thumbs/make.py`. Proof: `proofs/unit/iris-studio.test.mjs`. No network beyond the hub's own files, no account.
Keys: `prometheus.iris.decisions`, `.last`, `.canvases`; canvases in IndexedDB `prometheus-iris`.

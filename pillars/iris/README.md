# Iris · Atelier

**Live since 17 Dec 2026 (V4.2).** Route `pillars/iris/`, promoted from its placeholder at the same address.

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

Code: `bench.js` (pure model, `proofs/unit/iris-bench.test.mjs`), `app.js`, `app.css`, `stage.js`. No network, no account.
Not yet: video and sound versions (C1 names them for Iris), publishing an approved asset to the media library.

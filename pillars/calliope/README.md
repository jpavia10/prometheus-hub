# Calliope · Reading Room

**Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS CHECK-2).** Route `pillars/calliope/`, the first reserved
destination promoted to a working room.

- Open a plain-text, Markdown or HTML file from this device (or paste a passage). The original bytes are kept in this
  browser's IndexedDB (`prometheus-calliope`), keyed by SHA-256; the same file opened twice is one text.
- Read it in its own lit column: type size, line spacing, width, serif or sans, and Night, Lamplight or Paper light.
- Tap a paragraph to mark it (with an optional note) or take it to Athenaeum's capture form (kept there by hand).
- Your place is saved as you read (block and fraction, so it survives a change of type) and on leaving the page;
  Resume brings back the same line. Contents and `[` `]` jump by heading; `b` marks the passage; Esc closes.
- Athenaeum's shelf is read and never changed (`From Athenaeum`); "Open my copy" links your file to the shelf entry.
- Export writes one file with the originals, places and marks; Import previews first, adds new texts by fingerprint and
  never replaces anything already here.
- The city: the poet's loggia's lectern book opens `#read` (resume), the Muse opens `#marks`, the moored boat `#open`.

Code: `reader.js` (pure model, `proofs/unit/calliope-reader.test.mjs`), `app.js`, `app.css`. No network, no account.
Not yet: EPUB, audiobooks and narrated stories (C1 names them for Calliope; each needs its own first workflow).

# Calliope · Reading Room

**Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS CHECK-2).** Route `pillars/calliope/`, the first reserved
destination promoted to a working room.

**A place since 21 Dec 2026** ([the layout](../../docs/architecture/PLACE.md)). The painted book on the lectern is the front door
(`stage.js`): its left page is a book's title plate, its right page the words you would read next. Drag a page to turn to another book,
tap to open. The shelves (`shelf.js`) hold seventeen public-domain books, each fetched the first time it is opened and then kept on this
device with its place and marks. `tools/library/books.py` prepares them; `library/index.js` lists source, translator and fingerprint.
**Listen** reads any text aloud with the device's own voice, a sentence at a time, lit as it goes: pace, voice, and a stop at the end of
the chapter or after a while. The screen stays awake. A phone may still pause the voice when locked.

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
Not yet: EPUB files, and recorded narration.

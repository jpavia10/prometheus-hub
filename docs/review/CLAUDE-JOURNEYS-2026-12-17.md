<!-- doc-status: current; normative: no -->
# FX-20261216-CLAUDE-JOURNEYS · handoff, 17 Dec 2026

Claude's delivery notes for the V4.2 journeys offer (sender and reviewer: Astra). What each increment changed, what
was actually exercised, and what is still open. "Implemented", "merged", "deployed", "exercised" and "owner accepted"
are kept apart: nothing here is owner-accepted yet.

## 1 · Mythos: from the archive to the table (CHECK-1)

- **Commit:** `4e8b2ea3` (merged on main as `6d5e2377`). Cache stamp `-archive1`. Pages build for `6d5e2377`: success.
- **Route:** `pillars/mythos/` (Lore wall → *Use in the table*; footer *Open private archive* → *Use as a draft*; table
  chronicle chip → back to the source). Direct entry `pillars/mythos/#table` unchanged.
- **What changed:** a Lore entry or any record in a private archive file (prompt, transcript, any collection with an id
  and words) becomes the Living Table's draft without importing anything (`draft.js`, key `prometheus.mythos.draft`).
  The confirmed turn keeps an optional `source` (origin, id, title, file, SHA-256 of the record's full text) under its
  record hash; the engine accepts no other keys and refuses the whole turn on a bad source. The chip on the turn opens
  the Lore entry, or asks for the archive file again and compares the fingerprint.
- **Exercised** (`tools/review/mythos_archive_journey.mjs`, local server, 390×844 with reduced motion and 1440×900):
  lore entry → draft → preview → confirm → chip → Lore wall (entry highlighted) → reload → chip still there → archive
  transcript → draft (Lore records unchanged) → turn → chip → file chosen again → "Its words are exactly the ones the
  turn was drafted from" → branch from turn 1 → play → undo → reload. The original world's saved bytes were identical
  before and after; 0 page errors.
- **Proofs:** `proofs/unit/mythos-archive-draft.test.mjs` (8): unknown fields kept, duplicate ids refused, stale and
  repeated turns refused before anything is written, damaged and malformed drafts left untouched, failed writes leave
  the old bytes, the eight historic engines' saves still verify and take a sourced turn.
- **Not done:** `capabilities.json` cue separation (DELIVERY item 1, last sentences) was not changed in this increment;
  the change history is the existing Map & history panel plus the source chip, not a new view.

## 2 · Calliope: the reading room (CHECK-2) — first placeholder promoted

- **Route:** `pillars/calliope/` (same permanent address; the placeholder page is replaced in place). Cache stamp
  `-calliope1`. Room actions in the poet's loggia: the illuminated book `#read` (resume), the Muse `#marks`, the moored
  boat `#open`.
- **What it does:** open a plain-text, Markdown or HTML file (or paste a passage); the original bytes are kept in
  IndexedDB by SHA-256. Read in a lit column with size, line spacing, width, serif/sans and Night/Lamplight/Paper.
  Tap a paragraph (or press `b`) to mark it, with an optional note; take a passage to Athenaeum's capture form (kept
  there by hand). The place is saved as block + fraction, so it survives a type change; Resume returns to the same
  line. Athenaeum's shelf is read and never changed. Export/Import carries the originals, places and marks; import
  previews, adds by fingerprint and never replaces.
- **Promotion reconciled together:** `pillars.json` (live, `private_local`, capability), `deck/pillars.js`,
  `deck/core/reach.js`, `kit/kit.js` (finder, icon, living painting), `kit/records.js` (regenerated),
  `city-atlas/atlas.json` (route set, placeholder route removed), `city-atlas/interiors/registry.mjs` (three actions),
  `art/realm/places.json` (the chapel with the green waterfall), `art/worlds/world_calliope*` (a portrait crop of the
  published 8192×4096 Calliope interior, SHA-256 verified against `kit/media/manifest.json`, depth and light estimated
  by `tools/art/worlds.py prep`; nothing generated), `docs/pillars/proposed.json` (entry moved to the registry and
  listed under `promoted`), `sw.js`. Count proofs updated to the new identities: city-atlas 30 routes, city-finder
  28 apps / 12 placeholders, proposals 30 live + 12 proposed.
- **Exercised** (`tools/review/calliope_journey.mjs`, local server, 390×844 reduced motion and 1440×900): empty desk →
  open a synthetic Markdown file → type larger ×2, Lamplight → `]` `]` to chapter 2 → tap-mark and `b`-mark → Escape →
  the desk's Continue card (chapter, %, minutes left) → reload → Resume: same block (phone b 18, desktop b 19) and the
  type and light kept → the loggia (`?room=calliope&object=1`) → *Open Calliope* → `#read` opens at the same block →
  close stays on the desk → *The loggia* link returns to the room with the illuminated book selected → Marks → *Go to
  the passage* → offline after one visit: the room loads from the worker and the text from IndexedDB, Resume works.
  No sideways scroll. Page errors: none from Calliope (the room page's three 404s are its media pack, served on Pages
  but not by a local server).
- **Defects found by the walk and fixed before publishing:** clicks inside the reader were caught by the face/light
  handler (the reader element carries `data-face`); resumed places drifted 2-3 paragraphs because `content-visibility`
  estimated unrendered heights; closing a book reached from the loggia jumped back to the room; the passage toolbar
  shrank to a column on the phone.
- **Proofs:** `proofs/unit/calliope-reader.test.mjs` (8). Unit suite 995/995; registry 28/28 complete manifests.
- **Not done:** EPUB, audiobooks and narrated stories (C1 places them in Calliope; each needs its own first workflow);
  physical-device check; owner acceptance.

## Next

Athenaeum's Question Desk comparison and the Kin branch journey (DELIVERY item 3), then the next reserved destination
in order (Iris).

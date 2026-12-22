# Chronicle · Life story

Live since 17 Dec 2026; a place since 21 Dec 2026 (`docs/architecture/PLACE.md`). Permanent address: `pillars/chronicle/`.

**What you can do**

- **The windows.** Touch one and its light falls across the book: "Before you", "Your life", "Still to come". Move your finger and the
  light moves behind the glass. Drag a page to turn it; tap the book to read. The main button carries on with the draft you left, or opens the page showing.
- **The pages** are records that already exist here, read where they live and linked, never copied: 45 chapters of 7 family stories, 9 faces
  (Kin), 19 trips with your photos (Odyssey), dates on this device's calendar, and this day in other years (photos, family, the Athenaeum's history).
- **Write something down.** One tap on a question starts a private memory with a small nudge. One line is enough.

**Your own memories** (unchanged, private)

- **Write** (`#write`): title, when, where, who was there, what you remember. "When" can be a day (1998-06-14), a month
  (1998-06 or June 1998), a year, about a year (about 1998: two years either side), a decade (the 1990s) or a span (1996-1999);
  the page says how it understood it. The memory saves as a draft while you write and is kept when it has a title, a when this
  page understands and some words. Other drafts wait below. Remove or discard with undo.
- **Attach a source** (`#attach`): search the records already on this device in every other pillar (documents, family records,
  ideas, photos' saved copies, passages, devices, recipes…) through the kit's record resolver (`kit/records.js`); a memory keeps
  only the reference (`records/doc/abc`) and shows its current title with a link, or "No longer on this device".
- **Find by period** (`#periods`, `#memory=<id>`): decades with how many memories touch each, then years, then the memories that
  overlap that period, oldest first; words narrow it.
- **Private:** the memory collection is declared `visibility: private`; no search, no events, nothing published. Export asks
  first.
- Export and import: `chronicle-memories/1`, adds by id, never replaces.

Room (the stair of hours): the story book `#write`, the keepsake chest `#attach`, the three skies `#periods`.

The place: `links/index.js` (written by `links/make.cjs`: titles, dates and addresses of the records above, 63 KB; run it after Kin, Odyssey or
the world history change), `reader.js` (the reading page; loads a record's own file when it is opened), `shelf.js`, `stage.js`.
Proof: `proofs/unit/chronicle-story.test.mjs` fails when a link and its record disagree, or a living person appears among the dates.

Files: `memories.js` (pure, `proofs/unit/chronicle-memories.test.mjs`), `app.js`, `app.css`, `pillar.json`. Journey walk: `tools/review/chronicle_journey.mjs`.

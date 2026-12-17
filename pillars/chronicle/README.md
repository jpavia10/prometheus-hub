# Chronicle · Life story

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/chronicle/`.

**First workflow:** draft a private dated memory, attach an existing source and find it by period.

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

Files: `memories.js` (pure, `proofs/unit/chronicle-memories.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the stair of
hours), `pillar.json`. Journey walk: `tools/review/chronicle_journey.mjs`.

# Artemis · Sanctuary

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/artemis/`.

**First workflow:** choose a companion, record a care event and revisit its private timeline.

- **Companions** (`#companions`): name, kind, breed, born (a date, a month or a year), microchip, vet, notes. Choosing one is
  remembered.
- **Record care** (`#care`): a walk, a meal, a vet visit, a vaccine, a medicine, grooming, a weighing (weight in kg), play or a
  note, with a detail and, for vet visits, vaccines and medicines, when the next one is due.
- **Timeline** (`#timeline`): the chosen companion's care, newest first, month by month; its age; its latest weight and how it
  changed; what is due and what is overdue (a later one of the same kind clears it). Remove an entry with undo.
- **Private:** kept only in this browser; the manifest declares no search and no events, so nothing reaches the hub's search
  or another pillar. Export asks first and the file is yours to keep private.
- Export and import: `artemis-companions/1`, adds by id, never replaces.

Room (the stable courtyard; the animals in the painting are fictional): the courtyard dog `#companions`, the stable door
`#timeline`, the grooming station `#care`.

Files: `companions.js` (pure, `proofs/unit/artemis-companions.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: paw prints),
`pillar.json`. Journey walk: `tools/review/artemis_journey.mjs`.

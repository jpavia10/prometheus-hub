# Artemis · Animals

Permanent address: `pillars/artemis/`. A place since 22 Dec 2026 (`docs/architecture/PLACE.md`).

**What it is.** The painted dog in the archway is alive: it breathes and blinks, its head and ears follow a finger, it leans into a stroke with its
tail going, and it watches the ball you throw. The main button is today's animal to look for, or something your own animal is due.

- **Field guide** (`wild.js`, `#wild=<id>`): 39 animals of the San Emigdio Mountains, Mount Pinos and the Tejon country, each with an
  ink-and-wash drawing (`wildink.js`), how to know it, where and when to look, and what to do if you meet it. General natural history written
  from memory; each page says it was not checked against the official page and links it.
- **"I saw one"** keeps the day in one tap, then a place and a note. **What you've seen** is `#seen`.
- **What was that?** (`#find`): size, color, place and hour, best guesses first.
- **Good to have ready** (`#list=<id>`): before the vet, the bag by the door, hot days, foxtails, snow, wild neighbors. No doses, no diagnosis.
- **Your animals** (`#companions`, `#care`, `#timeline`): as before, with one-tap walk, meal, play and grooming. Due and overdue come to the main button.
- **Private:** kept only on this device; the manifest declares no search and no events. Export asks first; it now carries sightings too.
  Export and import: `artemis-companions/1`, adds by id, never replaces.

Records: `prometheus.artemis.companions`, `.care`, `.current`, `.sightings`, `.lists`. City room: courtyard dog `#companions`, stable door
`#timeline`, grooming station `#care`.

Files: `companions.js` (`proofs/unit/artemis-companions.test.mjs`), `wild.js` (`proofs/unit/artemis-wild.test.mjs`), `wildink.js`, `app.js`, `shelf.js`,
`stage.js`, `app.css`, and the dog in five pieces of the painting over a yard painted in behind it: `dog-body.webp`, `dog-head.webp`,
`dog-ear.webp`, `dog-tail.webp`, `yard.webp`. Walk: `tools/review/artemis_journey.mjs`.

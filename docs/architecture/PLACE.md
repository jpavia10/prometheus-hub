# A pillar that opens as a place (`kit/place.js`, `kit/place.css`)

21 December 2026, Claude. Built first in Calliope (`pillars/calliope/`), then in the other twelve pillars promoted on 17 December.

**The idea.** The object in a pillar's painting is the thing you use. Calliope's painted book turns its pages. Nothing is boxed under the
painting, nothing counts zeros, and there is something worth doing before a single record of the owner's exists.

| Part | Rule |
|---|---|
| The painting | Whole and clear on the first screen. The scene draws **exactly on** the painted object through `S.at(u, v)`, so it stays put while the picture breathes and leans. |
| The scene | Answers a finger at once. Drags, taps and holds do something real to that object, and it changes what the main button offers. |
| The next thing | One gold button. It remembers where he was; with no history it offers the best thing to start with. |
| The shelves | Stocked with real, usable things on day one. Every item opens something in one tap. Never "nothing here yet". |
| Your things | The pillar's existing `#app`: every tool, tab, hash route, storage key, import and export as it was. |

**Words.** Short, plain, second person. Say what a thing is for. No mythology needed to understand a label, no feature names, no counts of
nothing, no notes about how it was built. A row title is a reason to look ("Got a few minutes?"), not a category name.

**Look.** The city's: night navy `--p-ground`, cream `--p-cream`, gold `--p-gold`, a serif for names. No hexagons, glow rails, letter-spaced
capitals or glass boxes. Text at least 13 px on a phone, tap targets at least 44 px.

**Truth.** Nothing sampled is passed off as the owner's. What is general says so; what is his is read from his records and never copied or
changed. Facts that can be wrong (dates, doses, temperatures, distances) carry a source in the file that holds them.

**Weight.** The first screen must not wait for the shelves' content: load books, audio, films and large pictures when they are asked for.
A scene costs under about 6 ms a frame on a phone; draw static parts once to an offscreen canvas. `S.still` (reduced motion, `?still=1`)
must show a complete, good-looking picture and still answer a tap.

**Page.** Parts in this order, so nothing jumps as it loads: hero, the `data-stage-slot` section, `data-place-now`, `data-place-shelves`,
`<main id="app">`. The inline `html,body{background:#05070e}` stays (dark before any stylesheet, TRANS-1). Scripts: kit, bus, stage, place, then the pillar's own. `proofs/unit/stage-slot.test.mjs` checks it.

# Decision log, 12 Dec 2026 (Claude, acting chief architect and integrator)

Commissioned by Joseph on 12 Dec 2026 ("Prometheus: acting chief architect and integration commission"). Each decision says
what, why, and where it lives. Anything marked "his" waits for Joseph.

| # | Decision | Why | Where |
|---|---|---|---|
| D1 | ChatGPT's C1 pillar list accepted with corrections, not as delivered | Its tests pass, but 18 hue clashes, every proposal downgraded to standard protection by its own build script, Kin and Hermes missing from the protected list, Odyssey placed in the homestead | docs/pillars/C1-DECISIONS.md |
| D2 | 41 destinations plus Iris Atelier (make and approve generated images, video and sound, with provenance) | Joseph wants AI-made transitions and media; something has to own the files and where they came from | docs/pillars/proposed.json |
| D3 | Entertainment is a lens, not a pillar; video-making is Creator Mode; planetarium, friends, podcasts, languages are wings | Avoid buildings that duplicate an owner | docs/pillars/C1-DECISIONS.md |
| D4 | No pillar retired; proposals stay "proposed" until Joseph promotes them | His rule | tools/registry/baseline.json |
| D5 | Fixed counts (29, 27, 2) removed; a reviewed baseline guards protections and needs his approval to retire anything | The Hub must grow without code edits, and protections must not weaken silently | tools/registry/validate.mjs, baseline.json |
| D6 | One experience registry: an owner keeps the only copy, others borrow a view by versioned reference | No duplicate databases; private pillars stay private | kit/experience/, docs/architecture/EXPERIENCES-AND-MEDIA.md |
| D7 | Media: content-addressed, immutable, segmented, never blocks navigation, unmetered-only prefetch | Keep the app light and offline-friendly | kit/media/ |
| D8 | The ten shared capabilities are tracked honestly: two partly live, the rest design only | Do not confuse activity with progress | docs/architecture/CAPABILITIES.md |
| D9 | Aetherium built as a WebGL2 HDR engine on a preview branch, not merged | Visual work goes to Joseph as screenshots and a preview first | branch lab/aetherium |
| D10 | Town contract: 7 districts, 42 places, reserved plots, expansion zones, underground and water | "Not forty-one buildings on a background" | docs/town/town-contract.v1.json, docs/town/ASTRA-TOWN-BRIEF.md |
| D11 | Every live destination must have a town spot; an unplaced one waits on the shore | New pillars would otherwise stack on the spire | tools/registry/validate.mjs, deck/views/realm.js |
| D12 | tools/registry/sync.mjs must not be run | It rewrites pillars.json from an old template and drops notes | this log |

## His decisions (with my recommendation)

1. **Which proposed pillars become real.** I suggest starting with Dionysia (cinema), Orpheus (music) and Iris (media), since
   the transitions and the entertainment wish need them.
2. **Paid image or video generation** for the town and transitions (Nano Banana Pro, Grok Imagine). Nothing is spent until he says.
3. **Where large media lives.** I suggest a separate free GitHub Pages repository for media only.
4. **Aetherium**: whether it replaces the deck's sky once he has seen the preview.

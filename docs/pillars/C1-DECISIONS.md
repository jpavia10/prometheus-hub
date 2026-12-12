# C1 pillar decisions (12 Dec 2026)

Integrator: Claude (acting chief architect, commissioned by Joseph 12 Dec 2026). Inputs: ChatGPT's C1 preflight
(`hub_chatgpt_C1-preflight_20261212-1758.zip`, sha256 `fac13698…ec43`) and foundation (`…foundation_20261212.zip`,
sha256 `b22715f4…dcf5`). No peer review from Gemini, Grok, Muse or Neon had arrived when this was decided; their
replies are reconciled when they land (see "Open" below).

## Verified
- Preflight tests: 11 of 11 pass. Foundation tests: 17 of 17 pass.
- Preflight on the real registry (main `fe11675`, pillars.json blob `d3be8fc`): 29 existing + 12 proposed = 41, 7 districts. Holds.
- Defects found: 12 of 12 proposed hues sit within 6 degrees of an existing place (18 clashes, e.g. Chronicle 340 = Kin 340,
  Academia 215 = Fleet 215); every proposal reused another pillar's icon; the foundation's `build.py` regenerates an older
  list with every protection set to `standard`, which would silently drop `private_local` on 10 pillars. The corrected list
  is `docs/pillars/proposed.json`; the stale generator is not used.

## Accepted (41 + 1)
All twelve of ChatGPT's additions are accepted as pillars, with these changes:

| Pillar | Decision |
|---|---|
| Dionysia Cinema | Pillar. Also the front door of the Entertainment lens. |
| Orpheus Music Hall | Pillar. Piano stays the practice pillar; Orpheus is listening. |
| Daedalus Workshop | Pillar. |
| Chronicle | Pillar, shown as "Chronicle · Life Story". Athenaeum's world-history tab is also called Chronicle: rename that tab "Timeline" when Athenaeum is next touched (C6). |
| Demeter Conservatory, Ambrosia Kitchen, Artemis Sanctuary | Pillars in Hearth Hills. |
| Academia Academy | Pillar. Languages are a wing of Academia, not a pillar. |
| Archimedes Experimentarium | Pillar, and the canonical owner of simulation experiences other pillars borrow. |
| Aesthetica Gallery | Pillar; runs Exhibition Mode's main hall. |
| Elysium Retreat | Pillar; the full-screen home of Aetherium (no scores, no tasks). |
| Calliope Reading Room | Pillar. Reads Athenaeum's shelf, never copies it; no data moves without Joseph. Podcasts and audiobooks live here. |
| **Iris Atelier (added by Claude)** | Pillar. Generated and pregenerated media (transitions, images, film, sound) needs one owner for prompts, variants, approvals and provenance; a shared capability cannot own records. Private generations stay local; approved public assets are published to the media library (docs/architecture/MEDIA.md). |

## Not pillars
- **Entertainment**: a discovery lens across Dionysia, Orpheus, Games, Calliope and Mythos, not a building. Reserved room: the east plateau in the town contract.
- **Video making**: Creator Mode inside Dionysia and Iris.
- **Planetarium**: a wing of Observatory. **Friends**: a wing of Kin. **Podcasts**: Calliope.
- **Outdoor recreation (trails, hikes)**: Odyssey's trails plus the town's trail network; revisit as "Pan · Trailhead" only if Joseph asks for it.

## Rules kept
- No existing pillar retired or paused. Fleet stays paused; Money stays paused inside Midas.
- Titan and Midas stay link-only and external. Kin, Hermes, Privacy, Atlas, Aegis, Quartermaster keep `private_local`.
- Proposals are not live: nothing in the app reads `docs/pillars/proposed.json`. Promotion = a built shell plus entries in
  `deck/pillars.js` and `pillars.json`, which the validator then checks like any other pillar (no count to edit).

## Open
- Peer reviews of C1 (Gemini, Grok, Muse, Neon): none received by 12 Dec 2026 19:30 PT.
- New icons for the 13 proposals are drawn on the `lab/pillars-c1` branch, not yet on main.

## Peer reviews reconciled (12 Dec, 19:10 to 19:25 UTC drops: Muse, Gemini, Grok)

All three read ChatGPT's R2 list. None asked to retire a live pillar. What changed, and what did not:

**Accepted**
- Muse: register a proposed pillar only when its signature experience exists. This was already the rule here (the 13 stay in
  docs/pillars/proposed.json, outside pillars.json); it is now explicit. Suggested build order: Dionysia, Orpheus, Iris, then
  Ambrosia and Chronicle.
- Muse: Chronicle keeps no dates of its own; dates come from the records it references. Enforce in code when it is built.
- Muse: the ten capabilities are four engines (time, scenario, discovery, presentation) behind ten modes. Recorded in
  docs/architecture/CAPABILITIES.md as the build plan.
- Muse and Gemini: a finder that reaches any place in two taps from a cold start, and a phone layout of one district per screen.
  Both go to Astra's town brief.
- Gemini: building exteriors show only ambient cues (light, smoke, motion), never names, balances, photos or health.

**Turned into places or experiences, not pillars** (each owns nothing new, so none needs a pillar's records or protections)
- Grok's Hypogeum (the Undercroft): the Agora's underground layer and the spine for long transitions. The town contract already
  has catacombs and vaults; this names and orders them.
- Grok's Speculum (the Mirror Town): an alternate skin of the town that reuses the same place map. An experience owned by the Hub.
- Grok's Long Canvas: a landmark (the clock tower) and an experience, not a destination.
- Grok's Labyrinthos: a wing of Ludus. Megethos (the scale shaft): a wing of Observatory. The Cabinet of the Never-Was: a wing
  of Aesthetica, always labelled fictional, never touching Titan's records.
- Gemini's Morpheus Pavilion: the home of Aetherium, placed at Elysium's edge. Gemini's Pygmalion Atelier: folded into Iris
  Atelier, which already owns making and approving generated images, video and sound.
- Grok's Oneiros (a film generated each night): a wing of Dionysia, held until Joseph approves a generator and its cost. It reads
  only a fixed list of harmless motif tags, never records.

**Still open (his call or later evidence)**
- Elysium: Muse and Gemini both say it is a mode or the town's wilderness edge rather than a building. It stays proposed, owning
  only saved scenes.
- Aesthetica against Exhibition Mode (Muse: one owner). Stays proposed; decide when Exhibition Mode is built.
- Academia and Archimedes: weakest cases (Muse). Stay proposed, last in the order.
- Muse found that Selling's signature brief would post realized net to the money bus (only Midas may). The brief must be
  corrected before Selling's signature is built.

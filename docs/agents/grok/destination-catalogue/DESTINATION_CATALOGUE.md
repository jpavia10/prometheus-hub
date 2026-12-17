<!-- doc-status: proposal for review; companion to V4.1, not a competing specification; generated from destination-catalogue.v1.json -->
# Destination design catalogue (companion to V4.1)

Author: Grok, 14 Dec 2026. Status: **proposal for independent review**; no part of it is approved, merged or implemented.

This is the P5 design language for all **42 destinations** and **9 districts**, indexed by the stable pillar IDs of Prometheus Renaissance Master Implementation Manual V4.1 (Drive 1TJDOG0GKyEusABk77h1j8s3sEoubl2Bk, SHA-256 32693e0d89ce6d35012d4a4352f5ece1247c58987d51957e8929a96f8e99b88c). V4.1 stays the master specification: this catalogue only adds candidate experiential identities (the Dec 14 commission P5 asks for one distinct identity per destination; V4.1 §8.2 supplies the district motifs used here). It nominates nothing and authorises nothing (V4.1 "How to use", authority 1).

- Machine-readable source: `destination-catalogue.v1.json` (schema: `destination-catalogue.schema.json`). Check it with `node docs/agents/grok/destination-catalogue/validate.mjs`.
- Roster source: `city-atlas/atlas.json` (42 pillar IDs in nine districts) cross-checked with the V4.1 §9.1 locator table. Order is the V4.1 canonical city order.
- Design contract: cool midnight ground, pearl type, **no neon**, Outfit font. Every accent below is a muted replacement for the accent token only (V4.1 §3.1).
- Not in scope: Hub desk, retired Money, paused Fleet Command (no entries). No currencies, login rewards, scores, streaks or collectibles anywhere.

## Three experiential levels

- **Direct**: No transition. Immediate application navigation. Always available, always the default for deep links, Finder and Work mode.
- **Expressive**: Brief, polished arrival (about 0.6 to 1.4 seconds) using the entry transition description reduced to its essential gesture; skippable at any frame.
- **Immersive**: Full authored journey, only when Joseph explicitly chooses to explore; skippable at any frame.

Every entry transition names a *style family* (V4.1 §8.2 district motifs) and, for Titan, Athenaeum and Foundry, a *pilot style reference* to the separate branch `grok/transition-system`. This catalogue describes those only as styles; it implements none of them.

## Boundaries in force

- **titan**: Protected-Gateway. Never read, embed, preview or probe the app or collection.
- **midas**: Protected-Gateway. No financial state of any kind appears in scene.
- **kin**: Genealogy records off-limits. No person, photograph, source or lineage claim anywhere in scene.
- **fleet**: Paused. Not a destination; no entry exists and none is implied.
- **money**: Retired, redirected. Not a destination.
- **privateRooms**: Private threshold and locked rooms always neutral (V4.1 §8.1).

## The nine style families

| Family | District | Motif |
|---|---|---|
| celestial-lens | sanctum | Sanctum: lens, aperture and night-instrument framing (V4.1 §8.2 district motifs). |
| library-portico | acropolis | Acropolis: portico, pediment and mosaic framing. |
| council-threshold | civic-forum | Civic Forum: formal threshold, occlusion and a stone hush; private rooms visually neutral. |
| warm-house-light | hearth-district | Hearth District: lamplight that spills from a doorway into the viewer. |
| clock-courier | agora | Agora: clock and courier movement, rhythmic and lateral. |
| stone-arch | old-town | Old Town: arch, courtyard and shadow. |
| curtain-stage | theatre | Theatre District: curtain, beam and stage reveal. |
| forge-workbench | foundry-quarter | Foundry Quarter: workbench, mechanism and heat, sparks used sparingly. |
| water-gangway | harbor | Harbor: water, gangway, fog and navigation light. |

## The 42 destinations at a glance

Each row is the headline only; the JSON holds all nine fields (emotional character, architectural threshold, entry transition, signature visual, signature sound, environmental interaction, application transition, return experience, reduced-motion alternative) plus boundaries.

### Sanctum (sanctum, family: celestial-lens)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 01 | `observatory` Observatory | B / Private-Local | Patient, unhurried attention | A hairline meridian of pearl light that crosses the floor, bends over the threshold and aims at the sun or moon position computed for the scene's own fictional latitude (never the owner's location) | mechanism, discovery (crank / brass / iris) |
| 02 | `aether` Aether | B / Private-Local | Meteorological awe tempered by calm | An armillary whose five rings are glass layers | inspect-object, discovery (tilt / glass / lift) |
| 03 | `elysium` Retreat | C / Public | Unburdened stillness | A black-glass pool that holds the exact inverse of the temple | poi, reward-visual (dwell / water / dissolve) |

### Acropolis (acropolis, family: library-portico)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 04 | `athenaeum` Athenaeum | A / Private-Local | Reverent curiosity | A page of a public-domain illuminated manuscript catches raking light so its gold leaf flashes and its marginal drolleries step out of the vellum | examine, secret-passage, narrative (nudge / paper / swing) |
| 05 | `academia` Learning | C / Private-Local | Encouraging effort | Chalk geometry that completes itself | poi, narrative (tap / chalk / draw) |
| 06 | `archimedes` Science | C / Private-Local | Delight in causality | A transparent gear train whose water line, cams and paddle shadows are all rendered as real lines of motion with no decorative rotation | mechanism (lift / water / slide) |
| 07 | `aesthetica` Design | C / Private-Local | Discerning delight | Mosaic tesserae with a nacre sheen, so each tile shifts hue by view angle in pearl-to-bone tones, never saturated | inspect-object, discovery, reward-visual (align / ceramic / fold) |

### Civic Forum (civic-forum, family: council-threshold)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 08 | `polis` Polis | B / Private-Local | Sober fairness | Stone columns whose shadows fall across the council floor as a sundial of public hours | poi, narrative (tap / fabric / part) |
| 09 | `records` Records | B / Private-Local | Orderly reassurance | A pneumatic tube system whose canisters carry a single sealed pearl-grey folder at a time along brass pipes overhead | mechanism, poi (pull / paper / slide) |
| 10 | `privacy` Privacy | B / Private-Local | Calm vigilance | A frosted-glass pane in the gate that clears only where the visitor is touching it, making the courtyard a place you reveal on your own terms | door (hold / glass / clear) |
| 11 | `continuity` Continuity | A / Encrypted-Vault | Solemn tenderness | A relay of small lanterns passed hand to hand along an arcade | mechanism (pull / rope / lift) |
| 12 | `aegis` Aegis | B / Private-Local | Guarded assurance | Rings of bronze engraved with interlocking geometric tracery | mechanism, reward-visual (turn / bronze / swing) |

### Hearth District (hearth-district, family: warm-house-light)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 13 | `hearth` Hearth | A / Private-Local | Homecoming | Lit windows that reveal generic room silhouettes only (a table, a chair, a stair), never real rooms or rooms of the owner's home | poi, door (tap / light / spill) |
| 14 | `garage` Garage | B / Private-Local | Tinkerer's anticipation | A cloth-draped machine on a turntable that the light slowly reveals | inspect-object, poi (pull / fabric / unveil) |
| 15 | `bastion` Bastion | B / Private-Local | Steadfast readiness | A beacon brazier on the roof whose light is a low, steady amber (never flashing) and a wall of labelled generic shelves and rope coils | mechanism, poi (lift / oak / swing) |
| 16 | `demeter` Garden | C / Private-Local | Slow patience | Terraces whose plants move in true breeze, with a specific hidden bud that only opens if the visitor lingers for a few seconds | discovery, reward-visual (dwell / leaf / bloom) |
| 17 | `ambrosia` Kitchen | C / Private-Local | Appetite and comfort | A brick oven whose mouth glows deep amber (muted), a crust scored in a specific, readable pattern, steam curling as pearl smoke | inspect-object, mechanism (rotate / bread / steam) |
| 18 | `artemis` Animals | C / Private-Local | Quiet affection | Cold morning light with breath mist and hay motes | poi, narrative (tap / lantern / dissolve) |

### Agora (agora, family: clock-courier)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 19 | `kairos` Kairos | A / Private-Local | Gentle urgency | A clock face you can see through | mechanism, reward-visual (nudge / brass / part) |
| 20 | `hermes` Hermes | B / Private-Local | Brisk discretion | Rows of pigeonholes with wax-sealed folders, all unreadable and perfectly aligned, and one brass winged heel fixed above the desk | door, poi (unbuckle / leather / fan) |
| 21 | `presence` Sylade | B / Public | Composed, public-facing confidence | A rostrum lit by a single pool of light with an audience rendered as abstract draped shapes | narrative, poi (step / light / turn) |
| 22 | `selling` Marketplace | B / Private-Local | Lively fairness | A brass balance whose pans cast slightly different caustics on the awning when they sway, and a rainbow of dyed canvas bolts in muted pigments | mechanism, secret-passage (level / brass / drop) |

### Old Town (old-town, family: stone-arch)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 23 | `kin` Kin | A / Private-Local | Kinship warmth | A long stone table with empty place settings and a tree's shadow on the courtyard wall, drawn as an abstract branching shadow, never as an actual family tree | poi, discovery (brush / shadow / part) |
| 24 | `chronicle` Life story | C / Private-Local | Reflective gravity | A carved cross-section of a tree whose rings are slowly visible as growth lines | examine, secret-passage (rub / wood / open) |
| 25 | `apollo` Apollo | B / Private-Local | Restorative warmth | A sun-disc mosaic lying beneath warm pool water, seen only when the steam clears, the water light bending its rays across the columns | discovery, reward-visual (wipe / steam / clear) |
| 26 | `argus` Argus | B / Private-Local | Watchful curiosity | Easels bearing abstract synthetic portraits (never real faces) | examine, secret-passage (tilt / paint / iris) |

### Theatre District (theatre, family: curtain-stage)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 27 | `dionysia` Cinema | C / Private-Local | The hush before the lights | A projector beam full of drifting dust motes in which shadow-puppet silhouettes cross, cast on the back wall of a stage | mechanism, discovery (lever / velvet / rise) |
| 28 | `orpheus` Music | C / Private-Local | Longing and consolation | A harp whose strings are drawn as pearl rays of light | examine, mechanism (pluck / string / part) |
| 29 | `calliope` Reading | C / Private-Local | Hushed absorption | Moving canal reflections rippling across a painted coffered ceiling and a long reading table | secret-passage, poi (pull / book / swing) |
| 30 | `games` Games | B / Private-Local | Playful tension | A board of mosaic tiles in cool stone and slate, with a giant carved piece whose shadow slides across the squares like a sundial | mechanism, discovery (slide / stone / fold) |
| 31 | `mythos` Mythos | A / Private-Local | Awe and possibility | Star cloths with hand-stitched fictional constellations and a loom shuttle crossing them | narrative, discovery (tug / fabric / lift) |
| 32 | `piano` Piano | B / Private-Local | Intimate concentration | A piano's inner action drawn in slow motion | inspect-object, mechanism (press / felt / rise) |

### Foundry Quarter (foundry-quarter, family: forge-workbench)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 33 | `foundry` Foundry | A / Private-Local | Creative momentum | A half-built hull drawn with its lofting lines still visible on the slipway floor, as if the diagram is trying to stand up out of the drawing | mechanism, poi (knock / timber / rise) |
| 34 | `forge` Forge | A / Private-Local | Disciplined heat | An unfinished blade with a folded steel pattern and a tempering colour line travelling along its edge in straw, bronze and blue-grey tones | examine, reward-visual (strike / steel / flash) |
| 35 | `daedalus` Technology | C / Private-Local | Tinkerer's glee | A wall of clockwork automata with exposed escapements and a pair of wax-and-wood wings hung on the far wall | mechanism, discovery (align / brass / unfold) |
| 36 | `atlas` Atlas | B / Private-Local | Steady dependability | A canvas shade lit from behind so woven threads read as a faint grid and a wall calendar of unmarked days that looks the same every visit | poi, discovery (pull / canvas / lift) |
| 37 | `iris` Atelier | C / Private-Local | Colour-drunk concentration | A prism on the windowsill disperses pearl light into restrained bands of dusty rose, ochre and slate (no saturated colour) that sweep across paired canvases | examine, reward-visual (sweep / glass / wipe) |

### Harbor (harbor, family: water-gangway)

| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |
|---|---|---|---|---|---|
| 38 | `titan` Titan | G / Protected-Gateway | Quiet reverence for craft and time | A neutral, generated coin relief whose engraved inscription is abstract | examine, discovery (rotate / metal / roll) |
| 39 | `midas` Midas | G / Protected-Gateway | Measured calm | Three arches whose shadows pass across the floor and meet in one line only at a particular angle of light | poi, door (tilt / stone / align) |
| 40 | `icarus` Icarus | B / Private-Local | Vigilant humility | A signal lantern with brass shutters that cast a rotating fan of pearl light over the harbor | mechanism, reward-visual (crank / brass / fan) |
| 41 | `odyssey` Odyssey | A / Private-Local | Departure longing | A gilded rail along the bow with a chart table holding an inked sea chart of an invented sea | narrative, discovery (cast / rope / unfurl) |
| 42 | `quartermaster` Quartermaster | B / Private-Local | Orderly plenty | Stacked crates stencilled with generic marks, chalk tallies on a beam, and a hoist rope with a block-and-tackle mechanism | mechanism, secret-passage (haul / rope / swing) |

## Worked example: all nine fields for one destination

**Observatory (`observatory`)**

- Emotional character: Patient, unhurried attention: the held breath of someone waiting for something to cross the sky.
- Architectural threshold: Split bronze doors under the ribbed copper dome; the dome's observing slit and the door seam share one meridian line.
- Entry transition (celestial-lens): Camera climbs the west steps while the dome rotates until its slit sits exactly over the door seam; the doors then iris apart like a telescope shutter and the viewport is taken through the aperture.
- Signature visual: A hairline meridian of pearl light that crosses the floor, bends over the threshold and aims at the sun or moon position computed for the scene's own fictional latitude (never the owner's location).
- Signature sound: Brass-bearing rumble of a dome turning, then near silence; one sustained string harmonic whose pitch drifts very slowly as the lens 'focuses'.
- Environmental interaction: Turn a hand crank at the base to rotate the dome slit. When the slit aligns with a faint star, a pearl constellation line resolves and its label (from a public star catalogue, cited in the caption) appears; the crank is also a keyboard-operable slider.
- Application transition: The aperture widens to the full viewport and the app header develops out of it like a photographic plate coming up in the tray.
- Return experience: The iris closes, the dome stays parked at the last angle the visitor chose, and the meridian line is still drawn on the exterior steps.
- Reduced-motion alternative: Dome pre-parked on the door seam; a 150 ms crossfade through the open aperture to the app; meridian rendered as a static line; crank replaced by a labelled slider.

## Relationship to V4.1 and other agents

- Every entry cites V4.1 §9.1 (ledger row), §9.2 (brief), §8 (district table), §8.2 (motif grammar) and §3.1 (tokens) in its `v41.refs`.
- Navigation, finder and routes stay with ChatGPT; the shared atmosphere runtime with Carbon; lighting, masks and depth with Neon; Mythos R1 with Claude Duet; independent acceptance with Muse. Nothing here asks them to change. Interior art direction still waits for G3 creative approval and the Athenaeum pilot (V4.1 C1).
- Scene text is design copy, not product copy. Any narrative that appears in a future scene must be sourced or labelled fictional. Scenes never read, imply or are driven by private records (V4.1 §8.2).
- Reduced motion, save-data and scene-free modes always resolve to a still with a short crossfade and a plain list or button equivalent for every interaction.

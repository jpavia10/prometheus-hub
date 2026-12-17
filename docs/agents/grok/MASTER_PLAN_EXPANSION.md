<!-- doc-status: proposal for review; challenges and extends V4.1; not an approved specification -->
# Master-plan expansion (commission section 16)

Author: Grok, 14 Dec 2026. Status: **proposal for independent review.** Each item names what V4.1 leaves open, the owner value, technical implications, dependencies and acceptance requirements. None is nominated; V4.1's rule applies: a candidate is not an obligation. All stay local-first with no recurring cost, and none reads private records.

## 1. Familiarity decay for transitions (not in V4.1)
- **Gap.** V4.1 section 8.2 and the commission require skip and a Direct level, and 11.4 budgets skip latency, but nothing stops a polished transition from becoming a tax on the fifth visit of a workday.
- **Owner value.** Joseph sees the full journey the first times, then it quietly shortens by itself, with no settings to fiddle with.
- **Technical.** A pure function from a local presentation counter per route (times seen, last seen) to a level cap: Immersive, then Expressive, then Direct. The counter holds no content, is resettable, excluded from exports and never shared. Explicit user choice always wins.
- **Dependencies.** Transition descriptor from `grok/transition-system`; the normative mode table (V4.1 section 4.2: Work caps at off or quiet).
- **Acceptance.** Table-driven test of the function; reset control; negative canary showing the counter never changes with record content; reduced motion and save-data still win; skip stays at or under 250 ms.

## 2. Return traces: presentation-only memory of a visit (not in V4.1)
- **Gap.** V4.1 requires back to restore camera and selected object "when practical" but designs no *return experience*. The catalogue gives every destination one (dome left at the visitor's angle, shelf left ajar), which needs somewhere to live.
- **Owner value.** The city feels lived in: places remember being visited, without remembering anything about the owner's life.
- **Technical.** A tiny per-destination presentation record (a few numbers such as an angle or a latch state), written only by scene interactions, never by apps, never indexed, expiring.
- **Dependencies.** Scene adapter and lock behaviour (private thresholds stay neutral).
- **Acceptance.** Same trace regardless of record content (canary); not in backups, search or events; one-control reset; works with the scene disabled; no trace for Protected-Gateway, Kin or Continuity.

## 3. Interaction primitives as an interior-hotspot extension
- **Gap.** The P3 hotspot is `{id, label, actionId, anchor, focus, fallback}` but there is no vocabulary for what the hotspot *does* or how pillars differ.
- **Owner value.** Exploration is rewarding without scores, and pillars do not feel identical (see INTERACTION_VOCABULARY.md and the trigger, medium and reveal rule).
- **Technical.** Add optional `primitive`, `reveal`, `textEquivalent` and `reducedMotion` fields to the hotspot; no new engine.
- **Dependencies.** ChatGPT's scene adapter and navigation; G3 creative approval.
- **Acceptance.** 100% parity between scene hotspots and the semantic list; targets of 44 px or more at 390×844 and 844×390; input p95 at or under 250 ms (emulated, then on a real device); reduced-motion form for each; no excluded mechanics.

## 4. Transition levels as a user setting that maps onto V4.1 modes
- **Gap.** V4.1 has Explore, Work and Rest modes and a precedence table, but no separate Direct, Expressive and Immersive axis for transitions.
- **Owner value.** One clear control for how much ceremony he wants right now.
- **Technical.** Add a transition-level row to the normative mode table: Work caps at Direct or Expressive, Rest and Explore allow Immersive only on explicit choice.
- **Dependencies.** Mode table owner (Claude/Duet), Carbon's runtime.
- **Acceptance.** A test per table row including reduced motion, save-data and Work+Immersive conflicts.

## 5. Generated-media provenance that admits what a tool does not disclose
- **Gap.** V4.1's asset lifecycle lists author or tool, licence and generation method. My earlier Dec 12 assets came from generation tools that report no model identity, and the generator's audio had no documented source.
- **Owner value.** Rights stay honest and auditable, and nothing undocumented ships.
- **Technical.** Record `toolDisclosed: false` with the prompt, date, native pixel size and a `derivative` flag, plus an `audioProvenance` field; a pack manifest check fails on missing fields or an undocumented audio track (strip it by default).
- **Dependencies.** Media-pack manifests in the three media repositories; Muse's review.
- **Acceptance.** A manifest validator in CI; no clip without hash, dimensions, duration and audio status; upscaled art cannot be labelled native.

## 6. Eyes-free city: sound landmarks for the scene-free mode
- **Gap.** V4.1 has a scene-free accessibility mode but no non-visual sense of place.
- **Owner value.** The same identity (sonic and textual) for low-vision use, on a loud ultrawide or in the car.
- **Technical.** Reuse the catalogue's per-destination signature sound as short optional earcons for the finder, synthesized with Web Audio (no licensing).
- **Dependencies.** Audio-focus lease; the mute is absolute and nothing autoplays.
- **Acceptance.** Loudness ceiling; default off; every earcon has a text label; no sound while another media plays.

## 7. Peripheral wings for the 3440×1440 display
- **Gap.** V4.1 section 3.1 constrains prose width on ultrawide but does not say how art should use the extra width.
- **Owner value.** The 45-inch OLED shows more of the world, not the same picture stretched.
- **Technical.** Optional wing plates (architecture continuing left and right of the main plate), clipped at the stage, never holding controls. The passage demo shows the idea with procedural decor.
- **Dependencies.** Neon (plates, depth), `prometheus-media-worlds` for any raster.
- **Acceptance.** No control or required information in wings; same anchors as the base plate; budget counted against the pack cap.

## 8. Shared input-latency probe in the evidence tier
- **Gap.** V4.1 section 11.2 and 11.4 set budgets but not one reproducible method for input latency.
- **Technical.** The 12-line probe used in the labs (event timestamp to next frame) plus `tests/measure.py` as a reference harness.
- **Acceptance.** Reported with profile, throttle, event count, p50, p95 and max; always labelled emulated until a physical device pass.

## Deficiencies I am documenting in my own earlier work
- My Dec 12 Oneiros concept (the Dream Cinema) proposed using "pillars you visited" as motifs. V4.1 section 8.2 forbids scenes shaped by private-app use, so that motif source is **withdrawn**; only clock, season, weather and public tags would be allowed.
- The Speculum and Hypogeum proposals were never reviewed for the nominated-scope rules and should not be treated as plans.
- The Dec 12 stills (1280×720) and 15-second clips are drafts, not production masters.

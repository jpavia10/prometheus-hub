# Fort Scale Brief — Astra Lead (2026-12-30)

## Why this exists

Joseph's direction, 2026-12-30 18:06–18:08 PST. This is a dramatic, system-level change, not a polish pass. Astra leads the scale/proportion verdict because the question is architectural: buildings, NPCs, tiles, orientation, and layout as one system. Duet implements interior navigability inside Astra's scale ruling; Claude owns animation finish and performance; Neon does not take geometry. Sebastian integrates, verifies, and files findings. Joseph accepts on his Galaxy after close/reopen.

## Joseph — verbatim

> "You need to start adding visual criticism and analyzing things like I would like have a higher level of standard so if animation looks cheesy or lazy or if you see any frames where the person is jumpy or something like that or a building seems off in some sort of proportion or it's lacking texture and depth stuff like that. We need to add more detailed layers of criticism"

> "And we need to figure out if we need to alter some in some way we could alter the scale whether that is increasing the size of buildings or the orientation or layout or scale or something of a building or or the NPCs themselves or the tiles or a combination just tweaking even if it means needing to redo a whole building for example because if we need to redo the whole building it's just an opportunity to improve also. It may be a temporary setback but the reason I bring this up is because when first person was inadvertently added to the game it increased the level of complexity for the development of each building. If I just have an isometric it's a lot easier. But I'm going in and actually bring a NPC that I control and move it makes it so that it needs to feel like entering a game and world of, I mean entering an inn on World of Warcraft basically."

> "So you realize that that is pretty dramatic change and that may require Astra to lead but I need this this detailed understanding conveyed to them I don't want it to be lazily drawn up. If you need to I don't know how you're doing this but if you are in any way feeling like you're not capable some of my quotes should be relayed verbatim."

Earlier same day, 14:54–14:57 PST (substance, from Joseph's voice message): first-person is laggy, controls not smooth, doors open unintuitively, interiors cluttered and tight, stairwells blocked by furniture so he cannot tell if he can go upstairs; buildings were built before interiors, so ceiling heights and room proportions were never designed for furniture scale or a walking person. Joseph prefers construction progress, staged resources, production chains, and management over interiors — a preference, not praise for their current state. Interiors will not be backtracked, but they must earn their way.

## The standard

Entering a building must feel like entering an inn in World of Warcraft: generous doorway, ceiling height that reads as architecture rather than a lid, room readable at a glance, furniture scaled to the people using it, clear path to stairs and service points, no clutter fighting movement. Isometric forgave proportions that walking inside exposes; first-person raised the bar for every building whether it was planned or not.

## What Astra must decide (lead verdict, not a menu)

1. **The scale system.** One ruling covering tile size, NPC height/footprint, door width/height, ceiling heights by building class, stair width/run, furniture scale, and building footprint/orientation rules. State the numbers, the ratios, and what current values they replace. If a combination change is right (e.g. buildings up, NPCs unchanged, tiles unchanged), say so and prove it with one rebuilt exemplar before fleet-wide rollout.
2. **Per-building verdicts.** Every building type classified: keep / tweak (named change) / redo (named reason). A redo is an opportunity to improve, explicitly authorized by Joseph — do not defend a building because it exists. Prioritize inn/tavern, cottage, keep, mage tower, chapel, barracks, bank, workshops.
3. **Exemplar first.** Rebuild one building (recommend the inn/tavern, Joseph's own reference) to the new scale end-to-end — exterior, entry, interior, stairs, furniture, NPCs inside — with before/after captures at eye level and isometric, plus entry-path frame times. Joseph judges the exemplar before the fleet redoes the catalog.
4. **Animation/visual criticism layer.** Cheesy or lazy animation, jumpy/popping frames, proportion errors, flat texture, missing depth, washed/crushed lighting — named building, named animation, screenshot evidence. This layer is now standing practice in every playtest interim and every visual PR review.
5. **Collision map.** What Duet's interiors work must pause, keep, or rework under the new scale; what Claude's animation work assumes about NPC/building scale; save/plate compatibility; performance budget impact of larger buildings (draw distance, shadows, LOD).

## Constraints

- No economy/raid/simulation constants changed by scale work without Joseph's approval.
- Saves and 512 Argus plates preserved; if footprint changes threaten saves, propose migration, don't break silently.
- Phone-first evidence: 390×844 captures, eye-level and isometric, entry path timed.
- Astra chooses his own work per Joseph's standing direction — this brief is guidance and a named dependency, relayed because Joseph directed that the understanding be conveyed in detail, with his quotes verbatim. The scale verdict is requested, not assigned as a package; but Duet's interior work and Claude's animation finish both wait on it, which Astra should weigh.

## Ledger entry (file under Joseph — Direct feedback, 2026-12-30)

Visual criticism layer + scale system: Joseph directed higher-standard visual criticism (cheesy/lazy animation, jumpy frames, proportion, texture/depth) and a scale audit across buildings/NPCs/tiles/orientation/layout, explicitly authorizing whole-building redos as improvement opportunities. First-person entry must feel like entering a WoW inn. Astra to lead the scale verdict; exemplar rebuild before catalog rollout. Status: outstanding, awaiting Astra ruling. Implementation ≠ owner acceptance; Joseph accepts on Galaxy after close/reopen.

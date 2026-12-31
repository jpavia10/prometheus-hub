# Astra — Map Redesign Addendum (2026-12-31)

## Purpose and attribution

This addendum corrects an omission in Astra's development report and in the
sequence implied by `astra-updated-direction-20261231.md`: **the map redesign
is foundational work, not a later cosmetic improvement**. Redesigning
buildings before resolving the map and unified world scale risks substantial
rework.

Attribution is explicit throughout:

- **Joseph** means Joseph's direct feedback, decisions, or tentative direction,
  with qualifiers preserved.
- **Astra proposal** means Astra's proposed interpretation and development
  order. It is not a claim that Astra has recovered every map requirement
  Joseph gave other agents, and it is not Joseph approval of every detail.
- **Sebastian filing note** means integration/acceptance framing added so the
  work can be checked. It does not turn a proposal into a Joseph decision.

Astra must reconcile this addendum with the feedback ledger and the updated
direction brief before implementing. Astra also stated that he will not
preserve the current map architecture merely because considerable resources
have already been invested in it.

## Revised development order — Astra proposal

| Priority | Work |
| --- | --- |
| P0 | Startup and integration repairs |
| P1 | Map and terrain redesign |
| P1 | Unified world scale |
| P1 | Lord Joseph model |
| P1 | Exemplar inn and architectural standards |
| P2 | Building family redevelopment |
| P2 | Physical economy and transportation |
| P2 | Integration of Neon's systems |
| P3 | Environmental polish |

Sebastian filing note: the startup crash repaired by PR #376 does not by
itself prove every integration regression is closed. P0 remains the gate
before treating the redesigned world as playable. Map/terrain and unified
scale move ahead of the exemplar inn; the inn then proves the architectural
standard inside the resolved world rather than forcing the world to fit an
isolated building.

## Joseph — direct map, forest, and ground feedback

Joseph opened a fresh Fort during the 2026-12-30 voice harvest and gave the
following direction. Status remains outstanding/assigned until implemented,
verified live, and accepted by Joseph on device.

### The current map

- Joseph, verbatim: **"The map itself is bad."**
- The whole map needs to be redone.
- Ground textures need more variety; the current ground is a repeating
  pattern.
- The replacement needs some procedural-generation aspect, but **not
  regenerated every time**. Joseph's substance was a one-time
  procedurally generated/authored map treatment.
- It needs to be well optimized.

### Trees and living forest

- Trees are lazily placed with no visible variety. A tree-variety system was
  built, but species cannot be told apart visually.
- Joseph does not want trees static in "one little blob," with "like five
  blobs."
- He wants a better mechanic along the lines of Age of Empires II, but a
  little better: forest expands, and if it is not harvested it keeps
  expanding and expanding.
- The player may need to clear trees out of the way before building.
- Building over a tree becomes an idle/clearing task in this order:
  1. cut the tree down;
  2. harvest it;
  3. remove the stump in addition;
  4. gain the resources;
  5. somebody moves the resources out of the way;
  6. only then construction proceeds, stages materials, and moves on.
- A tree must exist for wood to exist; regrowth matters. No forest rates,
  radii, species yields, or encroachment constants were approved in this
  feedback. Any such numbers remain provisional until Joseph tunes or accepts
  them.

### Unified scale

- Joseph's scale ruling allows altering building size, orientation, layout,
  NPCs, tiles, or a combination of them.
- Redoing a whole building is an opportunity to improve it.
- First-person play increased the complexity: proportions that isometric
  view forgives are exposed at eye level.
- Entering an inn should feel like entering an inn in World of Warcraft.
- Astra may lead the scale work, but the detailed understanding must be
  conveyed rather than lazily drawn.

Sebastian filing note: those rulings make terrain, roads, resource deposits,
buildings, people, doors, ceilings, stairs, furniture, wagons, and Lord
Joseph one scale system. A building-only scale verdict that leaves the map's
tile/terrain proportions untouched does not satisfy the addendum.

## Joseph — opening, validated clearings, and wagon paths

Joseph approved the hybrid founding model:

- Joseph decided: **"Hybrid."**
- The player chooses the camp founding site before unloading.
- Choice is constrained to validated clearings/terrain.
- The game shows the camp footprint, temporary staging, wagon parking, rough
  site advantages, and a suggested default.
- Once confirmed, wagons path to the chosen site, unload there, and visibly
  build the camp.
- Terrain validation must prevent impossible terrain, inadequate expansion
  room, and soft-locks.

Map-redesign implications that must be designed together, not patched later:

- Founding clearings are real places in the generated/authored geography,
  with believable approaches for wagons and room for camp, staging, parking,
  lumber camp, sawmill, and the three starting houses.
- Wagon paths must read as physical travel over terrain and emerging roads,
  not teleporting, sliding through obstacles, or unloading from nowhere.
- Site advantages and disadvantages should come from geography — water,
  forest, stone, slope, defensibility, expansion room, and transport access —
  without turning the choice into a spreadsheet detached from the visible
  place.
- The opening proof remains: choose clearing, wagons arrive, unload, build
  camp, lumber camp, sawmill, three houses, with every person and resource
  visibly accounted for.

## Joseph — one player map, other lands, and edge arrivals

Joseph's map-architecture direction was explicitly tentative; preserve the
"could/maybe" framing rather than presenting it as a locked implementation
spec.

- It may be a cooler game if focused on one player map. The AIs/other rulers
  are not removed, but zooming out should not simply reveal their towns on
  the same map.
- Each other land could have its own different map, all built on one engine.
  Joseph's example was clicking to visit another land, zooming out with a
  transition, then zooming into that land's map.
- When redoing the map, keep the AI/other-lands layer: good code was written,
  it can be kept, and the game can pivot toward using it. Do not discard that
  code in the map redo.
- The player's map could be single-player. That allows more things arriving
  from the side/edges of the map: a boat at a harbor, something coming from
  the mountains, or something coming from the forest.
- With the map adjusted, the scale of the play space could be a little
  bigger.
- Not spawning all six AI bases at the same time is good for optimization.
- Inter-map mechanics could be implemented and maybe more; visiting another
  land is not necessarily look-only. Trade, tribute, diplomacy, raids,
  rallying/donating troops, caravans, expeditions, and resource sinks remain
  tentative systems to reconcile with the physical no-pop-in law.

## Astra proposal — what the map redesign must resolve

Astra proposed moving the map redesign ahead of the exemplar inn and
addressing the following as one foundational package:

1. **World scale** — consistent proportions between terrain, buildings,
   people, roads, and resource deposits.
2. **Geography** — believable mountains, valleys, forests, rivers, and
   natural elevation changes.
3. **Terrain generation** — organic landscapes rather than an obviously
   artificial collection of tiles.
4. **Settlement development** — geography that meaningfully influences where
   and how the player builds.
5. **Resource distribution** — natural extraction sites connected to physical
   transportation networks.
6. **Exploration** — a world that looks convincing both from overhead and
   while walking as Lord Joseph.
7. **Rendering** — scalable terrain detail, vegetation, shadows, and draw
   distances suitable for Joseph's Galaxy S24 Ultra.
8. **Existing saves** — determine whether migration is worthwhile or whether
   the redesigned world warrants a fresh start.

Astra explicitly had not recovered Joseph's complete map-specific feedback
when making this proposal. The list above is therefore a starting scope to
reconcile against Joseph's recorded feedback, not a substitute for it.

## Design constraints carried into the redesign

### Geography must affect play

- Mountains, valleys, rivers, forests, slopes, coast/harbor, and clearings
  should create real settlement choices: defense, water, food, timber,
  stone, trade access, flood/fire risk, expansion room, and travel time.
- Resource deposits belong in believable places and connect through visible
  extraction, staging, hauling, roads, bridges, and transport. Geography
  cannot be a decorative skin over abstract income.
- Roads should emerge from use and terrain: desire paths first, then improved
  routes where carts and people actually travel. River crossings, passes,
  forest edges, and harbor approaches need physical meaning.
- Forest is a living system, not scenery blobs: species must read visually,
  unharvested forest expands, harvesting creates stumps/clearings, regrowth
  changes future choices, and encroachment pressure on roads/farms/town edges
  needs an explicit, provisional tuning model.

### Overhead and first-person must agree

- The same place must convince from the isometric/overhead view and while
  walking as Lord Joseph. Terrain that only works as colored tiles from
  above, or only as a first-person diorama, fails.
- Elevation, tree canopy, riverbanks, road cuts, building plots, walls, and
  resource sites need consistent silhouettes, collision/pathing meaning, and
  scale at both camera heights.
- The exemplar inn is downstream of this agreement: its footprint, door,
  ceiling, stairs, furniture, yard, street frontage, and approach road must
  fit the unified world scale.

### Authored/procedural, persistent, and performant

- Joseph asked for a procedural aspect without regenerating the map every
  load. The redesign should state plainly what is authored, what is
  procedurally generated once, what seed/version data persists, and what can
  change during play.
- A saved town must reopen as the same place. Forest growth, clearing,
  roads, extraction, and construction may change it through visible causes;
  terrain must not silently reroll.
- Performance is a design constraint from the start on Joseph's S24 Ultra:
  terrain detail, vegetation density, shadows, draw distance, LOD, fog, and
  minimap rendering need budgets and worst-5% frame evidence. Headline fps
  and desktop/test-browser numbers are not Joseph-phone proof.
- Optimization is a budget for a better world, not an excuse to keep lazy
  placement, repeating ground, indistinguishable species, or flat terrain.

### Legacy saves: archive, migrate, or fresh start

The redesign must make an explicit legacy decision before implementation
locks the new world format:

- Archive old towns as legacy snapshots/read-only history where preserving
  them matters.
- Migrate only where the mapping is sensible and verifiable.
- Version the new schema.
- Flag incompatible saves explicitly.
- Never silently corrupt, reset, or strand a town.
- Do not contort the redesigned map/scale merely to preserve every old tile
  if Joseph chooses a fresh-start world; equally, do not discard Joseph's
  towns by default without presenting the tradeoff and getting his ruling.

## Acceptance evidence for the map package

A map-redesign PR/report is not accepted on code reading, unit tests, or a
single beauty screenshot. It needs:

- Before/after captures at phone width, overhead and eye-level, including
  founding clearing, forest edge, river/mountain/valley geography, resource
  site, road/transport route, and settlement edge.
- A scale sheet tying terrain/tile size to NPC height, wagon size, road
  width, tree size, building footprint, door/ceiling/stair dimensions, and
  resource-deposit size.
- A founding-site proof: validated clearings, suggested default, wagon path,
  unloading/staging/parking space, expansion room, and soft-lock checks.
- A forest proof: distinguishable species, expansion, harvesting, stump
  removal, resource movement, clearing before construction, and regrowth.
- A persistence proof: save/reload returns the same authored/generated world
  and player-caused changes; no terrain reroll.
- A legacy-save statement: archive/migrate/fresh-start recommendation,
  schema version, incompatibility behavior, and what Joseph must decide.
- Performance evidence on the actual play path: worst-5% frame times,
  draw/vegetation/shadow budgets, and a clear label separating test-rig
  numbers from Joseph's Galaxy results.
- Named visual criticism with screenshot evidence: repeating texture,
  artificial tile edges, lazy vegetation placement, flat lighting/fog,
  proportion errors, pathing through terrain, and minimap truth.
- Provisional constants listed and flagged, especially forest growth,
  encroachment, species yields, clearing radius, terrain/resource density,
  draw distance, and LOD thresholds.

Implementation is not verification, and verification is not owner acceptance.
Joseph's device/play acceptance remains the final gate.

## Source files

- `docs/agents/handoffs/fort-feedback-ledger-20261229.md` — Joseph direct
  feedback separate from Sebastian findings.
- `docs/agents/handoffs/astra-updated-direction-20261231.md` — full updated
  Fort direction brief this addendum amends.
- `docs/agents/handoffs/fort-scale-brief-20261230.md` — original scale brief.
- `docs/agents/handoffs/neon-full-scope-engineering-prompt-20261230.md` —
  Neon engineering scope and design locks.
- `docs/agents/handoffs/claude-scale-facts-20261230.md` — scale measurements.

## Relay

Astra — read `docs/agents/handoffs/astra-map-redesign-addendum-20261231.md`
on main together with the updated direction brief and feedback ledger before
redesigning buildings. Map/terrain and unified world scale are P1 ahead of
the exemplar inn. Separate Joseph's recorded feedback from your proposal,
reconcile the complete map notes before implementing, and bring back tangible
changes with overhead and eye-level screenshots, scale numbers, persistence
and legacy-save decisions, tests, worst-5% frame evidence, and remaining
defects.

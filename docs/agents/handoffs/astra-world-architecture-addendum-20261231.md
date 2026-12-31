# Astra — World Architecture Proposal Addendum (2026-12-31)

## Purpose and attribution

This addendum files Astra's proposed world architecture for Fort. It is a
**design proposal, not completed implementation and not a Joseph ruling**.
It must be read beside:

- `docs/agents/handoffs/fort-feedback-ledger-20261229.md`, especially
  Joseph's 2026-12-30 voice-harvest entries on AI towns, inter-map mechanics,
  influence, generic computer rulers, and the no-pop-in core law;
- `docs/agents/handoffs/astra-updated-direction-20261231.md`; and
- the Astra map-redesign addendum work, which moves map/terrain and unified
  world scale ahead of the exemplar inn.

Attribution is explicit throughout:

- **Joseph — Dec 30 decisions/direction** means Joseph's recorded words and
  qualifiers. Tentative "could/maybe" framing stays tentative.
- **Astra proposal — Dec 31** means Astra's recommended architecture. It does
  not become Joseph-approved merely because parts of it develop Joseph's
  earlier direction.
- **Sebastian filing note** means integration, conflict, and acceptance
  framing added so the proposal can be checked. It does not turn a proposal
  into a decision.

## Joseph — Dec 30 decisions and tentative direction

Joseph was already rethinking the original multi-AI map experiment during the
2026-12-30 voice harvest. The recorded direction was:

- Fort might be a cooler game focused on one player map. The other AIs/rulers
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
  bigger. Not spawning all six AI bases at the same time is good for
  optimization.
- Inter-map mechanics could be implemented and maybe more; visiting another
  land is not necessarily look-only. Joseph named trade, tribute, diplomacy,
  raids, rallying/donating troops, caravans, expeditions, research
  expeditions, resource sinks, and non-lethal population outlets as
  possibilities/examples, with qualifiers intact.
- Influence over other lands is part of becoming more powerful than the
  oppressor/king/regime. Asked whether influence mainly means alliances,
  trade dominance, prestige, tribute/vassalage, or different responses from
  each land, Joseph said: "Probably a combination." Exact mechanics remain
  tentative.
- Neighboring lands should be generic computer-AI rulers/opponents built into
  the game, not dependent on Joseph's personal fleet AIs. Joseph clarified:
  "Can we make it so that the AI isn't just one of my AIs and it's like we're
  building it to where it's like just AI? Computer you know?"
- Fleet AI names may stay temporarily as Easter-egg alter egos for the first
  computer rulers because the fleet AIs are contributing and can all have a
  place. More lands can be added later. Ruler personalities were deferred,
  not made a current priority.
- No-pop-in core law: resources cannot pop out of thin air. They come from
  extraction, production, or an off-map-to-map arrival animation such as a
  caravan. Joseph later locked the extension: no invisible income; gold,
  research, and population also need visible origins.

Status: outstanding/assigned. Joseph's architecture direction was explicitly
tentative in places; do not present the implementation shape below as already
locked by Joseph.

## Astra proposal — Dec 31

Astra proposes that Fort move away from the original multi-AI experiment
toward a proper single-player medieval fantasy strategy game with an
immersive, explorable settlement. Astra's framing is that this fundamentally
changes the world architecture and is a better direction for Fort as a game.

### 1. Your land is your world

- The playable 3D map should be dedicated to Joseph's territory.
- Other kingdoms should not occupy sections of the local map.
- That gives more creative freedom over terrain, settlement expansion,
  agriculture, natural resources, defensive geography, and exploration.

### 2. Independent computer-controlled kingdoms

- Other factions become traditional computer-controlled opponents and allies,
  governed by local game logic rather than external AI models or APIs.
- Each kingdom should have its own treasury, resources, military strength,
  population, political personality, diplomatic relationships, and strategic
  ambitions.
- They should develop independently, even when Joseph is not interacting
  with them.
- Their behavior should be influenced by economic conditions, relationships,
  military opportunities, and historical events.
- No API costs, internet dependency, or external AI requirements.

### 3. Two interconnected map layers

| Local map | Strategic world map |
| --- | --- |
| Fully rendered 3D terrain | Illustrated regional geography |
| Physical buildings and citizens | Independent kingdoms |
| Construction and production | Diplomacy and politics |
| Walking and exploration | Trade routes and travel |
| Physical battles | Military campaigns |
| Detailed resource management | International economy |

Astra's point is that the strategic world can be simulated efficiently
without rendering every foreign kingdom in 3D, leaving more processing power
for Joseph's own territory.

### 4. Animated connections beyond the map

The edge of the playable map should feel like a connection to a larger world,
not an invisible barrier.

| Event | Physical animation |
| --- | --- |
| Export | Workers load wagons that travel off-map |
| Import | Caravans arrive and unload at warehouses |
| Diplomacy | Mounted envoys arrive at the town hall |
| Immigration | Refugee families walk into the territory |
| Enemy raid | Scouts, infantry, and cavalry emerge from distant roads |
| Military expedition | The assembled army marches out of the territory |
| Returning expedition | Surviving soldiers return with supplies, prisoners, or spoils |
| Religious pilgrimage | Groups of travelers arrive at religious buildings |

Travel should take meaningful time. Goods should not teleport, and armies
should not simply disappear from the simulation when they leave the local
land.

### 5. Development consequences proposed by Astra

| System | Astra direction |
| --- | --- |
| Local terrain | Substantial redesign |
| External AI/API faction architecture | Replace |
| Computer-controlled kingdoms | Develop |
| Strategic world map | Develop |
| Off-map transportation | Develop shared engine |
| Trade and diplomacy | Connect to computer-controlled factions |
| Raids and warfare | Adapt to geopolitical simulation |
| Neon NPC and civic systems | Retain and integrate |
| Physical inventory and construction | Retain and improve |
| Walking and interiors | Retain and improve |

Astra's creative recommendation is a combination of Manor Lords, Stronghold,
Anno, and Crusader Kings, with the additional ability to physically inhabit
the settlement Joseph built. Those are reference points for feel and systems,
not assets, names, or mechanics to copy.

Astra explicitly stated this is a revised design direction, not completed
implementation. The number of kingdoms, world size, geography, and campaign
mechanics remain open design decisions. Astra would treat the external-AI
architecture as superseded and evaluate existing map work against this vision.

## Sebastian filing notes — agreements, tensions, and gates

### Where Astra develops Joseph's direction

- A dedicated single-player local map develops Joseph's Dec 30 rethink away
  from zooming out to other towns on the same map.
- Generic computer-controlled kingdoms develop Joseph's clarification that
  neighboring rulers should be built-in computer AI, not his personal fleet
  AIs.
- Animated edge arrivals and meaningful travel time develop Joseph's
  boat/harbor/mountains/forest examples and satisfy the no-pop-in law better
  than abstract transfers.
- Retaining Neon NPC/civic systems, physical inventory/construction, and
  Duet walking/interiors preserves useful infrastructure while the world
  architecture changes around it.

### Tensions Joseph still has to rule on

1. **Visit separate 3D maps vs strategic layer only.** Joseph's Dec 30
   example included clicking to visit another land's own map with a
   zoom-out/zoom-in transition. Astra now proposes an illustrated strategic
   world map and no need to render every foreign kingdom in 3D. Those can
   coexist in stages, but they are not the same commitment. Joseph has not
   yet ruled that foreign-land 3D visits are abandoned.
2. **Keep/pivot AI-layer code vs replace external architecture.** Joseph said
   to keep the AI/other-lands layer because good code can pivot. Astra says
   replace external AI/API faction architecture. The safe reading is: replace
   dependence on external models/APIs and same-map AI towns; audit and reuse
   local simulation, diplomacy, trade, raid, and save code where it serves
   computer kingdoms. Do not delete working systems merely to prove the pivot.
3. **Fleet alter egos.** Joseph allowed fleet names temporarily as Easter
   eggs and said all contributing fleet AIs can have a place. Astra's generic
   kingdoms should not silently erase that option; nor should Easter eggs
   become a requirement that foreign rulers depend on fleet availability.
4. **Influence mechanics.** Joseph said "probably a combination." Astra's
   diplomacy/trade/military/geopolitical systems are a proposed combination,
   not approved formulas, thresholds, personalities, or campaign rules.
5. **Open scope.** Kingdom count, world size, geography, campaign mechanics,
   save migration/fresh-start treatment, and how much foreign simulation runs
   while Joseph is local remain open. Any numbers introduced before Joseph
   rules are provisional and must be flagged in the provisional registry.

### Implementation gates if Joseph adopts the proposal

- Map/terrain redesign and unified world scale come before building-family
  redevelopment and the exemplar inn, per Astra's map addendum.
- The local map must prove the opening vertical slice first: validated
  clearing choice, wagons arrive by a physical route, unload, build camp,
  lumber camp, sawmill, three houses, every person/resource accounted for.
- Off-map transport is one shared engine, not one-off animations: departure,
  travel time, risk/interruption, arrival, unloading/loading, return, and
  ledger/origin accounting must agree for trade, envoys, immigrants, raids,
  expeditions, and pilgrims.
- Strategic simulation must be deterministic enough to save/reload, cheap
  enough for Joseph's Galaxy S24 Ultra, and honest about absence: foreign
  kingdoms may develop off-screen, but goods, armies, envoys, and people
  entering Joseph's land still arrive physically.
- Existing saves need an explicit archive/migrate/fresh-start decision before
  terrain replacement destroys or silently corrupts a town Joseph cares
  about. Legacy towns may be archived read-only rather than forcing the new
  world to contort around them.
- Acceptance evidence owed: phone screenshots/video of local map, strategic
  map, and at least one full off-map round trip; worst-5% frame times on
  device or clearly labelled modelled evidence; save/reload proof; Joseph
  device/play acceptance. Implementation is not verification, and
  verification is not owner acceptance.

## Status

- Astra proposal filed for Joseph ruling and fleet reconciliation.
- Joseph Dec 30 direction remains the authority where it is explicit;
  tentative items remain tentative.
- No kingdom count, world size, geography, campaign mechanic, personality
  roster, influence formula, or travel-time constant is approved by this
  addendum.
- Docs-only filing: no deploy stamp or service-worker cache claim is made by
  this addendum. Stamp sequencing remains with the code PRs that change the
  shipped game.

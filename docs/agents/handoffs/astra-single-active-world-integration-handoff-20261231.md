# Astra integration handoff — single-active-world first · 2026-12-31

## Authority and attribution

Joseph adopted the fundamental world-architecture correction and rounds 1–3
decisions 1–38 as recorded in
`docs/agents/handoffs/FLEET CONTEXT - 2026-12-31 - read me.md` on
2026-12-31 21:28 PST, after Sebastian explicitly flagged the nine
AI-inspired founding heroes and ChatGPT/Astra standing documentation
authority. Classification: adoption act **J-DIRECT**; recorded content
**J-ADOPTED:ChatGPT**. Do not quote ChatGPT's paraphrases as Joseph's exact
words. Preserve provisional/unsettled qualifiers in the brief.

Astra owns the complete world-architecture replacement and map redevelopment
when usage resets. Sebastian coordinates, reconciles, playtests, and guards
quality. Joseph is final creative and acceptance authority. Claude continues
cinematic/main-menu/opening work; Astra may adapt or completely replace that
opening where the new world requires it.

## First engineering deliverable: single-active-world foundation

Build this before further terrain rendering or map polish:

1. **World-state model.** One persistent campaign state containing Joseph's
   home territory and each foreign kingdom as separate territory records:
   identity, ruler/culture, geography reference, settlements/buildings,
   population/households, inventories/treasury, military, diplomacy,
   journeys, chronicle, and versioned save/migration metadata.
2. **One rendered territory.** Exactly one territory's geometry, vegetation,
   characters, animations, and effects are loaded/rendered at a time.
   Visiting a foreign kingdom unloads Joseph's rendered world, loads the
   destination, permits exploration through established camera/movement
   systems, and restores Joseph's persistent world correctly on return.
3. **Lightweight inactive simulation.** Inactive home/foreign territories
   continue economy, population, construction, diplomacy, military, and
   journey decisions without rendering. Home continues while Joseph is
   abroad, with important notifications and return; existing offline
   destructive-event protections remain.
4. **Traditional computer civilizations.** Autonomous local game AI only:
   no external AI assistants, APIs, subscriptions, or human-generated
   instructions. Decisions emerge from rules, resources, personalities,
   culture, and strategic conditions.
5. **Physical journeys.** Shared journey system for caravans, merchant ships,
   envoys, refugees/migrants/pilgrims, scouts, raiders, and expeditions:
   departure, meaningful travel duration, persistent cargo/people/armies,
   arrival, loading/unloading. Nothing materializes at destination.
6. **Legacy retirement.** Normal fresh game loads only Joseph's territory.
   Remove actual-AI territories/settlements/markers/roads/runtime from the
   active default. Archive historical work/saves where appropriate; legacy
   compatibility must not dictate the new architecture. Optional kingdoms
   mode does not satisfy this commission.
7. **Persistence and recovery.** Campaign slots, autosaves/manual milestones,
   portable backups, separate sandbox, versioned migration preserving
   originals, reconstruction blueprints, and no silent corruption/erasure.
8. **Measured performance.** Phone-first evidence: load/unload times, frame
   worst-5%, memory/geometry counts, inactive-sim cost, and before/after
   comparisons. Performance improvement must be measured, not assumed.

## Then: masterpiece home map

After the foundation proves out, rebuild Joseph's territory as one
deliberately authored masterpiece map, not a procedural-generation exercise:
secluded clearing/paradise in dense natural forest; expansive southwestern
coastline and western sunset horizon; navigable maritime routes and harbor;
river for mills; lake-like southwest water for harbor/fishing/trade within
the adopted diagonal-coast direction; mountains/valleys/watersheds; fertile
land and meaningful deposits; organic corridors/passes; room for villages,
outposts, fortifications, and wonders; cohesive strategic-to-first-person
scale. Forestry: cut trees leave persistent stumps, stump removal prevents
automatic regrowth there, manual replanting elsewhere, natural sapling
spread, states persist across saves/visits.

## Founding and systems to preserve/adapt

Preserve nonconflicting Joseph direction: nine refugees/founding heroes,
physical wagon arrival/unloading into temporary stockpile, real-time camp
construction, lumber camp → sawmill → three homes, no invisible resource
creation, progression concealment, flashing-notification fix, and the
0/10 arrival/camp verdict as a blocking acceptance problem. Reuse valuable
construction, population, inventory, economic, military, interior, civic,
portrait, and presentation systems; adapt them to the new state model rather
than preserving obsolete map assumptions.

Nine founding heroes are adopted as recorded, with AI-inspired examples
provisional only. They are playable founders/cameos, not AI territories,
rulers, or external agents. Exact roster, specialties, switching, and
institution assignments remain design choices within the brief's qualifiers.

## Open-PR disposition

- **Retain/adapt:** #464 Duet sun/moon; #463 Claude title/film; #462 Claude
  flashing/carrier-truth fixes; #457 Claude cottage; #137 Astra
  Cinema/Athenaeum draft (hub work, Joseph phone acceptance owed).
- **Adapt, do not merge stale:** #378 Beacon raid-approach hooks; revalidate
  against new raid/journey/world architecture.
- **Retire/superseded:** #310 old Beacon (landed via #428/fort205); #279
  Gemini Cycles 35–44 stale PR (later cycles landed; re-audit any valuable
  fix fresh rather than merging wholesale).

## Acceptance gate

Not complete until a normal fresh game shows only Joseph's territory; no
actual-AI territory exists; no foreign geometry renders while home; foreign
civilizations develop independently; foreign territories are visitable and
explorable; return restores home; land/sea journeys work physically; terrain
is visually convincing; performance is measured; and Joseph personally
reviews the playable experience on his phone. Merged, tested, or documented
is not owner acceptance.

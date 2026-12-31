# Neon coding-completion prompt — rendered/playable first, portraits last (2026-12-31)

Joseph direction: portraits saved for end; finish coding requirements first. PR10–12 catalog/schema integrated as slots, not portraits. Do not render NPC portraits until coding completion below is verified.

Neon — continue aggressively, incremental PRs for Sebastian check/merge, screenshots + worst-frame on visual/UI, provisional constants flagged only. Contract modules do not count as done; rendered/playable/wired/persisted does.

## Priority 1 — playable opening + camp truth
- Reconcile three populations into one truth: baseCampBeds=6 visible camp settlers, opening pop 9, camp.js drawn folk/tents/wagons. Named settlers with assignment/origin shown in UI; no phantom production.
- Playable founding: player chooses validated clearing on map, wagons path/unload/build camp in real time (no Advance +15s button-step), lumber camp → sawmill → three houses objectives live.
- Established saves do not get refugee HUD. Opening state persists across save/reload.

## Priority 2 — kill phantom economy
- Remove invented hh_camp_elders/wrk_camp_feller, on-demand payday, instant +12 Trade Envoy. Gold/population/research only via visible physical events (Core Law). Envoy = named person, cost, travel time, return.
- Persist live systems (economy/influence/ratings/opening) in save; version/migrate explicitly.

## Priority 3 — playtest defects (fort180 ledger)
- Fresh start/reload black-void terrain; quality auto-drop.
- Enclosure counting: definition shown, missing segments highlighted, gate replaces wall tile, road-through-gate guidance.
- Raiders outcome readable; spearmen not on roofs; patrols not through buildings.
- Invisible toasts blocking controls; Walk-as-Lord hang.
- Storage-cap halt/discard legibility; default placement inside wall, doors to market; minimap blank; hauling opacity; dawn readability; oversized fire sprite.

## Priority 4 — UI wiring truth
- Splash fires on real first-build unlocks during play, non-pausing. Dropdown geometry verified phone 390x844, no overlap.
- Sheets: no stale-Realm/dead taps after new town; NPC roster pagination + re-render on manifest load + escaped HTML; wonders/civic real state not hardcoded; sandbox isolation demonstrated (separate save, no live mutation).
- Integration audit CLI: negative probes (broken inputs must fail), verify own buttons/hooks/sheets, inspector families/baseline/delta, pop9/camp/hand-cap checks. No tautologies.

## Priority 5 — visual redo queue
Wall/gate/stairs scale+placement, inn WoW scale, quarry, market, lumber camp, warehouse, house hierarchy, NPC animation/pathing, terrain/fog/minimap, placement ghosts. Forest species variety + living expansion rendered.

## Last — NPC portraits
Only after above: Batch 001 40x5 real portraits (Alden style approved 2026-12-31; clothing/background variety; species silhouettes), full metadata schema (family/skills/fears/desires/relationships/role/voice/structured appearance/dims/hash/QA), Argus lazy index, never-reuse IDs, guardrails incl. child/teen modest + no real-person likeness. Then batches 002–013.

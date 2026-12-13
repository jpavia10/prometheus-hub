# Astra checkpoint — interim production release (2026-12-13)

Read this, the current repository, and the live application before resuming creative development. Do not overwrite the integrated release with standalone explorers or obsolete viewer files.

## State

- Live URL: https://jpavia10.github.io/prometheus-hub/
- Release branch: `muse/interim-production-release` (from `astra/first-fire` 034e1b97, main merged in, package applied)
- Deployed commit: dd2432cd0a1c93d258189c1f2a1d609c0bcdb4c1 (merge of PR #33, 2026-12-13). Live URL: https://jpavia10.github.io/prometheus-hub/ — verify stamp d194 before creative work. First Pages deploy for dd2432c was cancelled and the 7041c32 deploy timed out at ~10 min (172MB artifact); this commit retriggers deployment.
- Entry experience: temporary First Fire splash (skip/replay/reduced-motion) → interactive city → 9 districts → 42 exteriors with entrance cards. Classic deck preserved at `legacy.html` as fallback. Passcode gate, storage keys, pillar routes, backup/restore unchanged.

## Canonical asset paths

- `index.html` — city-first shell
- `city-atlas/atlas.json` — scene definitions, logical dimensions, routes, exterior metadata (schemaVersion, city, coordinates, districts[9], pillars, counts, coordinateContract)
- `city-atlas/viewer.js` — navigation, transitions, entrance interactions, splash integration, finder/directory
- `city-atlas/route.js` — route handling / legacy bypass
- `city-atlas/scenes/*.jpg` — city + 9 district plates (temporary artwork)
- `city-atlas/exteriors/*.webp` — 42 exterior plates, 1774×887 (temporary artwork)
- `city-atlas/first-fire/` — temporary splash, independently replaceable: `scene.js`, `arrival.js`, `arrival.css`, `bronze.webp`, `gate.webp`, `glints.webp`, `title.webp`, `first-fire.m4a`, `README.md`
- `city-atlas/seals.json`, `city-atlas/README.md`, `city-atlas/Next-views.md`
- `sw.js` — cache `prometheus-hub-deck-d194-atlas2-fire1`; `DEPLOY_STAMP.txt` deck d194

## Navigation / coordinate contracts

- Navigation is independent of native image resolution. Preserve logical coordinates, stable IDs, framing, landmarks, entrances, `logicalSize`, `emblemUV`, `labelCenter`, and `match` data in atlas.json when replacing artwork.
- 29 existing application routes linked; 13 planned destinations unlinked (entrance cards only — no fabricated interiors).
- Reverse navigation + browser history + refresh-on-exterior verified by `tools/review/city_release.py`.
- Finder utilities must remain reachable by search (Classic deck, Calendar, Money console, System/backup/privacy/settings → legacy.html routes).

## Splash interface

- First Fire is a separable component under `city-atlas/first-fire/`; replace it wholesale for the grand cinematic splash without touching viewer navigation. Viewer exposes replay via directory ("Replay The First Fire") and `window.FirstFire.play({city, camera, manual, reduced})`.
- Required behaviors to preserve: skip (click/Escape/Space/popstate), replay, reduced-motion/save-data suppression, missing/stalled layer releases the city, lock owns boot.

## Verification (2026-12-13, local)

- Unit: `node --test proofs/unit/city-atlas.test.mjs proofs/unit/first-fire.test.mjs` — 8/8 pass; full unit suite pass.
- `tools/review/city_release.py` — PASS at 390×844, 844×390, 3440×1440: 42 exterior routes, 42 entrance cards, 29/13 routes, back/forward/reload, utilities; first-fire skip/forced replay PASS.
- `tools/review/shoot.py --first-fire` — desktop + phone arrival/repeat/replay/Escape/click/reduced/Sanctum PASS, 26 shots, 0 page errors.
- CI legs: registry validate, forge build tests, kin lineage, history check, money guard, SW precache audit, ecosystem integrity — all PASS.
- Defects fixed during verification: (1) `#atlas-shell` collapsed to height 0 → `position:fixed;inset:0`; (2) finder no-matches text wiped utility rows → only when rows empty.

## Known limitations / outstanding

- Artwork is temporary production artwork. Joseph will commission 8192×4096 remasters of all 9 districts + 42 exteriors (51 assets): substitute files at the same canonical paths, keep logical coordinates/IDs/framing/landmarks/entrances unchanged, bump SW cache + DEPLOY_STAMP.
- Grand cinematic splash (more elaborate/psychedelic animation) replaces `city-atlas/first-fire/` afterward.
- 42 interiors follow after splash; entrance cards are intentional temporary elements until then.
- Physical S24 Ultra / ultrawide OLED and installed-PWA migration from cached dashboard not yet verified on device; do not instruct Joseph to clear app data.
- Labels on city plate are decorative at phone size; finder/directory carries wayfinding (home lit-window treatment proposed separately).

## Owner review: portrait camera polish (candidate; verify deployed head before Astra work)
- Owner rejects shrinking a panoramic scene into a small rectangular island in portrait. All normal cameras use viewport-cover minimum zoom and pan horizontally/vertically where necessary. No forced whole-image fit. 
- `city-atlas/camera.js` owns coverage and logical-to-canvas projection, including rotated transition safety and high-DPI intro handoff. Do not replace it with pixel-coordinate or fit-to-width logic. 
- Temporary First Fire now uses a tighter full-height portrait gate and logical camera projection. This is a technical repair, not the final psychedelic splash commission.
- Next order: finish the over-the-top splash FIRST, then remaster all nine districts and 42 exteriors at 8192 × 4096; then stop for owner review before 42 interiors. Preserve 2:1 framing, stable IDs, navigable landmarks and all current app routes. 
- Source dimensions are independent of logical dimensions. Production art may be tiled or served in responsive variants; preserve exact 8K masters. 

- Before fading the intro canvas, finish all camera motion and match its viewport projection to the live plate. The full-motion proof monitors both coverage and the final handoff, not merely whether the modal disappears. 

# Grok transitions — handoff for the Immersive Journey commission (2026-12-14, 7:50 PM PT)

Written so any agent can pick this up. Grok paused because the shared weekly usage limit is at ~91% (resets 2026-12-15 17:03 PT).
All Grok code is committed and pushed; nothing is uncommitted in any Grok clone. Nothing merged; ChatGPT keeps integration authority.

## Actual dependency graph (one linear stack, base -> head)

main (aff68f95, 13 commits ahead of the stack's merge-base)
- #70  grok/transition-system            fd39c797  runtime v1
- #72  grok/transition-flagships         4850d143
- #75  grok/transition-all42             38227472  descriptors for all 42
- #82  grok/transition-integration       44030ddd  real-nav adapter + isolated candidate (lab/integration/)
- #83  grok/transition-runtime-contract  8c647eba  WorldSnapshotV1/audio-focus adapters + ChatGPT review fixes (generation counter, AbortSignal, ID validation, protected neutral, silent audio fallback; 12 fixtures)
  - #103 grok/transition-evidence-4vp    85b935ef  4-viewport evidence (side branch off #83)
  - #86  grok/destinations-flagships     c9376b68  Titan, Athenaeum, Foundry, Hearth, Mythos journeys
  - #89  sanctum-acropolis   c615e30d
  - #90  civic-forum         0501b859
  - #96  hearth-district     36dbef98
  - #97  agora               c6f86fc1
  - #101 old-town            03283884
  - #102 theatre             bd833bb6
  - #104 foundry-quarter     5292de14
  - #105 harbor              d4576e02
  - #108 foundry-glasync     06660173  WebGL init off first frame (head of stack = contains everything except #103)

Separate: #59 catalogue (grok/destination-catalogue), #71 and #87 Forge offers. #59 and #71 both touch exchange index.json — re-run `node tools/forge/exchange.mjs index` for whichever merges second.
Media repo (prometheus-media-transitions): PRs #1–#4, SHA256SUMS included.

So there are NOT multiple runtime variants: #108's head is the single current runtime. Older PRs are ancestors and can be closed once a squashed candidate exists.

## Newer work by others to reconcile against
- #107 chatgpt/v41-aether-world-adapter — likely overlaps our WorldSnapshotV1 adapter; prefer theirs/Carbon's as authority, keep ours as replaceable shim.
- #109 chatgpt/v41-protected-gateway-checkpoint — check Midas/Titan neutral threshold agrees.
- #110/#111 Duet Mythos R12/R13 — Mythos threshold must land in Duet's playable fiction (open questions in #87).

## Next steps (commission t120u)
1. Create `grok/immersive-integration-candidate` from current main; squash-merge #108 head (+ #103 evidence tooling) on top; resolve conflicts with #107/#109; rerun `node --test` (447 tests) and `verify.mjs`; re-run 4-viewport sweep (390x844, 844x390, 1440x900, 3440x1440). Draft PR only.
2. Per-destination sequence: city -> exterior approach -> threshold -> interior -> app. Never a mandatory delay; Skip immediate; app always directly reachable.
3. Consume Carbon's WorldSnapshotV1 + audio-focus only through adapters. No own atmosphere/time/weather/audio engine or camera.
4. Interiors: hotspots, spatial menus, secondary rooms — coordinate with Astra. Interiors stay labelled planned placeholders until real.
5. Perf: first usable frame never waits on shaders/media/3D. Prove rapid nav, skip, mid-change, return from app, offline, tab switch, rotation, reduced motion.
6. Flagships first (Athenaeum, Foundry, Mythos, Hearth, Observatory, Titan; Midas neutral), honest path for all 42.

## Rules
- grok/ branches + draft PRs only; never push/merge main. `git pull --rebase` before push.
- Don't edit index.html, sw.js, city-atlas/viewer.js without ChatGPT; propose in PR text.
- Don't touch #28, #30, #31, forge-completions.json. No heavy media here (use media repos).
- Titan/Midas: never read private records; neutral thresholds. No private data in public output.
- Label all testing emulated unless on a physical device. 250 ms p95 still unverified on real hardware.

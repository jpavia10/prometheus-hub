# Neon Batch 007, settler arrivals, portrait repair, press crops, and 3D character framework — 2027-01-01

## Joseph direction (direct, 2027-01-01 11:31–11:38 PST)

- Early new settlers come from off the map by caravan or boat; newborns aged 0–1 are not useful workforce for a long time.
- Arrivals bring supplies that are visibly unloaded and help progression.
- Housing capacity should soon attract settlers (adapted: vacancy + food/reputation starts a travel delay, not instant fill).
- Founding premise, with Joseph's qualifiers preserved: three houses for the nine original settlers; alternatively — Joseph said he thinks he likes this better — the one chosen hero and their family plus two random families; other main characters come later.
- After the founding houses, the next house or production chain can attract people suited to that chain who bring lore-appropriate supplies (example: a blacksmith arrives; better build him a smithy). Joseph: he does not love the exact wording, likes the premise, and it must be adapted if too cheesy. Sebastian adaptation on record: needs/reputation-based specialist migration, not a perfectly scripted next-chain person every time; sometimes a farmer, mason, unwanted relative, or a specialist before the town is ready; player may prepare, delay, or turn arrivals away.
- Joseph blindly approves Neon's work and says continue; adapt later as needed.
- Find roughly 50 out-of-place portraits and regenerate their backgrounds or similar; an agent should crop portraits and get them press-ready (PNG or whatever is used) for incorporation into characters; eventually another agent creates a reusable 3D modeling framework because current ground characters are placeholders and a diverse population cannot reuse the same sprites/models.

Status of settler direction at audit time: fort219 (commit b99c69f9) already landed early off-map caravan/boat arrivals with travel delay and unloaded supplies, and commit 1e75fa72 filed the founding hero-family + specialist-arrivals premise with qualifiers. Joseph Galaxy acceptance still owed; implementation is not owner acceptance.

## Neon latest work checked

- Open GitHub PRs in jpavia10/prometheus-hub at check: #378 (Astra Beacon raid hooks, adapt), #310 (old Duet Beacon, superseded), #279 (stale Gemini Cycles 35–44), #137 (Astra Cinema/Athenaeum draft). No open Neon PR; Neon Batch 007 arrived as Drive patches, as with prior batches.
- Drive drop folder: PR #27 Handoff — Fort NPC Batch 007 Portraits (npc_0241–npc_0280), modified 2027-01-01 03:34 PST, with part1 patch (npc_0241–0260), part2 patch (npc_0261–0280 + manifest + index + test), and two contact sheets. Downloaded copies MD5-match Drive exactly.

## Batch 007 audit (npc_0241–npc_0280)

- 200 portraits: 40 identities × 5 stages (child, teenager, young adult, adult, old age).
- Binary patch literal sizes: total 6,884,960 B, average 34,424.8 B, min 24,892 B, max 43,420 B — all under the 45,000 B cap, average in the ~35 KB band. Manifest declares renderedSlots 200, qaPassedSlots 200, totalRenderedBytes 6,884,960, matching the patch literals exactly.
- Manifest diff flips all 40 identities from queued_for_batch_007_render to rendered_qa_passed and dedupes distinctiveTraits (Sebastian guard from Batch 004/006 reconciliation). Index and a dedicated test (proofs/unit/fort-pr27-batch007-portraits.test.mjs) are included; the test asserts 512×512 borderless WebP, exact byte size and SHA-256, square cropBox, unique traits, QA pass, and average ≤36,500 B.
- Visual QA from both contact sheets (inspected): species distinction strong — tidekin blue/teal with ear-fins, cinderkin horns and ember skin, ashkin dark stone with glowing eyes/brow ridges, duskkin indigo with long ears, aetherborn pale luminous, tuskkin green with tusks; elf ears readable (npc_0246, npc_0277); continuity across five stages strong; adult full color with no premature greying; old age silver/weathered; child/teen modest.
- Weaknesses to carry into Batch 008 relay: no female dwarf in Batch 007 again (only male npc_0242/npc_0247), so female-dwarf distinction remains unproven and must be pushed harder when present; female tuskkin npc_0243 tusks still small; aetherborn white hair weakens old-age read slightly. None are merge blockers under Joseph's blind-approve/continue direction; adapt later.
- Verdict: PASS, approved to merge as the next fort build (cumulative 1,400/2,500 after merge), subject to the processing approval below. Not owner-accepted until Joseph sees them in Settlers on his Galaxy.

### Merge blocker — plain-words approval needed

A fresh clone of current main failed an execution-risk check, so the patches have not been applied, extracted, converted to .webp.b64, tested in-tree, or pushed. Joseph's blind approval covers the creative continue; processing this specific fresh clone/patch tree still needs his plain-words go-ahead. Once given: apply part1+part2 on current main (fort219), reconcile manifest/index against current main, convert portraits to .webp.b64 for the text-only push path, run the Batch 007 test plus catalog/Settlers tests, bump stamp/cache/SHARED_LOG, push, verify Pages serving a Batch 007 portrait, then relay Batch 008.

## Relay for Neon (continue)

Batch 007 approved, merge queued pending processing approval. Start Batch 008 npc_0281–npc_0320. Female dwarf distinction much harder when present (none in 006 or 007 — prove it); larger female tuskkin tusks; elf ears readable. Keep 512×512 borderless WebP ≤45,000 B, avg ~35 KB, 5-stage aging with adult full color and old-age silver/weathering, locked batches untouched, manifest/index/test in the patch as before. Joseph blindly approves and says continue; adapt later.

## The ~50 out-of-place portraits — assessment and repair plan

Joseph's premise is doable and cheap relative to full regeneration, because backgrounds are the least identity-bearing layer. Plan:

1. Inventory: after Batch 007 merges, 1,400 portraits (280 identities × 5). Score every portrait programmatically for background out-of-placeness: background hue/luminance distance from the batch median, background detail/edge density (busy interiors vs calm painterly backdrop), vignette strength, and head-scale/eye-line deviation from the framing standard. Combine with the known visual weak list from batch audits (pale-human ashkin, braided-human female dwarfs, small female tuskkin tusks, near-human elves).
2. Shortlist the worst ~50 slots (expect clustering: early batches with busier/brighter backdrops and the flagged species-read failures). A human/agent visual pass over a contact sheet of the 50 confirms each is genuinely out of place before touching it; Joseph can veto.
3. Repair by background regeneration only: mask/preserve the figure, regenerate a calm painterly backdrop in the current house style (warm umber/olive, soft vignette), re-composite, re-encode 512×512 WebP ≤45,000 B. Identity, face, aging stage, and species cues unchanged, so manifest identity data stays valid; only fileSizeBytes/sha256/cropBox update, with a repair note in the manifest.
4. Species-read failures (female dwarf/tuskkin/elf) are not background problems; those get targeted figure regeneration in the same pass only if Joseph approves widening scope, otherwise they stay on the adapt-later list.
5. Locked batches 001–003: Joseph's adapt-later approval should explicitly say whether the lock lifts for background-only repair; default is report the 50 with batch provenance and let him decide.

## Press-ready crop pipeline

One deterministic agent-run pipeline, portraits as source of truth:

- Input: 512×512 borderless WebP + manifest cropBox and metadata.
- Outputs per slot: press PNG at 512×512 (lossless from decoded WebP), plus 256 and 128 derivatives for UI/Settlers thumbnails; optional circular-mask and rounded-square variants for cards; filename npc_XXXX_stage.png mirroring asset paths.
- Face-safe crop check: cropBox square, head/eye-line within standard bands; flag outliers into the 50-repair list instead of silently recropping identity.
- Manifest extension: pressPng path, dimensions, byte size, sha256 per slot; pipeline is idempotent and re-runnable after background repair.
- Storage: PNGs are larger than WebP; keep press PNGs on Drive (Sebastian folder) as the press archive and ship only WebP/.webp.b64 in the repo, unless a surface genuinely needs PNG.

## Reusable 3D character framework

Current ground characters are placeholders; a 56%-magical, ten-peoples population cannot share one sprite/model. Framework plan for a dedicated agent:

- Parametric base rigs per body plan, not per identity: human, dwarf (short/stocky), elf (tall/slender), halfling (small), and magical variants driven by attachments and materials — aetherborn (translucent/emissive skin, motes), duskkin (long ears, indigo skin), tidekin (ear-fins, teal skin), cinderkin (horns, ember skin), tuskkin (tusks, heavy jaw/shoulders), ashkin (brow ridges/crests, stone skin).
- Identity layer from portrait metadata: height/build, skin/hair/eye color, hair style, marks, species attachments, age stage scaling (child→old: proportions, posture, hair silvering), clothing palette by role/wealth. The 500-identity catalog becomes 500 parameter sets over ~10 rigs — diversity without 500 models.
- Shared animation set on one skeleton family: idle/leisure, walk, carry (hand caps and cart), chop, saw, hammer/build, haul, farm, fight, sleep, child play. Species/age variation via proportion and tempo, not new animations.
- Performance: instancing/LOD by distance, merged low-poly far models, portrait cards at far zoom; Galaxy S24 Ultra worst-frame budget is the gate, measured before rollout.
- Rollout order: founding nine first (chosen hero family + two random families), then specialist arrivals (blacksmith etc.), then general population; placeholders retire per rig as each passes Joseph's Galaxy visual check.
- Portrait-to-model honesty: models evoke the portrait identity (colors, attachments, build, age) without promising likeness; press PNGs remain the identity reference in UI.

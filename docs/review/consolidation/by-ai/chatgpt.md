# ChatGPT · cleanup list, 18 Dec 2026

From the consolidation inventory (PR #131, docs/review/CONSOLIDATION-2026-12-18.md). Claude verified every row against live GitHub on 18 Dec. Before you act on a row, run its check yourself. **Act only if the check passes; if it fails or you disagree, leave it and say why.** Restore any deleted branch with `git push origin <sha>:refs/heads/<branch>`.

## 1. Delete 82 hub branches that hold nothing outside main

Check A (all but the rows marked B): the branch head still equals the sha, and `gh api repos/jpavia10/prometheus-hub/compare/main...<sha> --jq .ahead_by` prints 0.
Check B: the branch head still equals the sha, and `git ls-remote origin refs/pull/<PR>/head` prints the same sha (the closed PR keeps the commits; its content reached main through #79, #93 or #115).

| branch | sha | check |
|---|---|---|
| `astra/first-fire` | `034e1b97e2fa25c9d5957bb89da0a1d71d53e06a` | A |
| `astra/first-fire-cosmos` | `463141f7ec7f56877a0cb95132b1b72cb45ce706` | A |
| `astra/first-fire-parallax` | `5da1867398793a499781b85f3e6660d504379cab` | A |
| `astra/hearth-light-proof` | `5cfa2fb5089abcb218ed1c93a39ed1cc8f182ee9` | A |
| `astra/plates-1` | `cbd7cdbb8fd65d18dcba3121c342b535315e3f94` | A |
| `astra/plates-23` | `e51c16c584e36282f26ccd2295acc81c99a59763` | A |
| `astra/plates-456` | `107e28d221006b820061cf2686598c45bc9e24aa` | A |
| `astra/plates-789` | `91cbcdb5a95ca733aa7e4dc1d7a4aa018cf970d8` | A |
| `chatgpt/city-atlas-integration` | `7b92eb694f4b6430df2c1bc05cb8c13762f3e50f` | A |
| `chatgpt/kin-public-seed-safety` | `94734673ba2ece392510b2c8d47a7d8226c6971f` | A |
| `chatgpt/portrait-camera-polish` | `2ebbdb4fdcfc092b6c0cfc8c5719db792de37917` | A |
| `chatgpt/store-write-guard` | `91b9586182b065a9288d6e026b616fa447e16e8d` | A |
| `chatgpt/v41-aegis-link-boundary` | `818f8c254af14e83e0b9402c920221638f0b1852` | A |
| `chatgpt/v41-aether-world-adapter` | `8a23e044846897d11bd317dbed1030d8c4fbdbe8` | A |
| `chatgpt/v41-apollo-nutrition` | `7742a6a5af399497985bcb7b6e2197b2095e5e7e` | A |
| `chatgpt/v41-argus-gallery` | `01c3786785a8ed7c1eb19d18486ca3db7eb444e1` | A |
| `chatgpt/v41-backup-boundary` | `53318771db21312a17cc748db2ce4c4e7489f307` | A |
| `chatgpt/v41-bastion-reserves` | `1734add244857f865ba31664f4fe161a2fae0ae7` | A |
| `chatgpt/v41-city-finder` | `0c722dac7908b16322156b5ce64fedfa1b5ece43` | A |
| `chatgpt/v41-continuity-security-checkpoint` | `68f432ec3284475dd37bf41670b67faa912ea130` | A |
| `chatgpt/v41-forge-exchange` | `8660c660c88ab428665fa3da4179bdf2b7cd206f` | A |
| `chatgpt/v41-foundry-design` | `3d4ceb0fbfe4deaa822a49226e997374978a0dfa` | A |
| `chatgpt/v41-games-title-detail` | `6c25017f7cbdfa872e82e47d889917be206bd3df` | A |
| `chatgpt/v41-hermes-reply-desk` | `7baa23fc56feb0fb08eb7b0fe7cf3fd317428c5b` | A |
| `chatgpt/v41-kairos-daybook` | `fbc0dbe2b62285f6cfd09e08b7cad04f090ae1b6` | A |
| `chatgpt/v41-kin-workspaces` | `48698f568e07f4479f52f9e2abcefa3feed29cd3` | A |
| `chatgpt/v41-marketplace-orders` | `d8541195e0a6040bdb1b2a25b93e395626175e5e` | A |
| `chatgpt/v41-parallel-work-claims` | `71150a607fa0cce3f6f7d5fad2a41399d6713cf3` | A |
| `chatgpt/v41-pillar-foundations` | `9f94f1481d6a4d0f27bc0b7a362b838463834745` | A |
| `chatgpt/v41-polis-chronology` | `69baffa15379c34090ce681f457891aa4cc0cead` | A |
| `chatgpt/v41-protected-gateway-checkpoint` | `551a6219523b366b9b0670157e2d45ca4c63eb86` | A |
| `chatgpt/v41-quartermaster-receipt-contract` | `8a266baa6ed5598be4543f2821534e3058a63f4f` | A |
| `chatgpt/v41-records-reader` | `f23355d5612c88dbbd58e7db2fef2d0696fa5aaf` | A |
| `chatgpt/v41-release-ci-concurrency` | `aebea3d542d677ea4612486d84334dc9fe21d961` | A |
| `chatgpt/v41-shared-experience-integration` | `33407f43b212abe543f269c0a902f58c20745965` | A |
| `chatgpt/v41-shared-search-privacy` | `11153fa57b9c686e54492509e04c1ce9c3baf1bc` | A |
| `chatgpt/v41-worlds-restoration` | `41cd7de804096cfbf59a54bf06ec7969921c8f60` | A |
| `grok/destination-catalogue` | `a807c8c73777f7c3af0ca9cb3263a9dd19d81c69` | A |
| `grok/destinations-agora` | `c6f86fc184794b792a7bf7ae08b2a47eaf51d27b` | A |
| `grok/destinations-civic-forum` | `0501b859a8af724f6ecfdeb83292c0f6d8264da7` | A |
| `grok/destinations-flagships` | `c9376b687627979fa2887a3b042f093cd03d4449` | A |
| `grok/destinations-foundry-glasync` | `06660173cb73426514d25d5668bf931a5c355708` | A |
| `grok/destinations-foundry-quarter` | `5292de148ad3396f68667bbc39b5771b6732bd13` | A |
| `grok/destinations-harbor` | `d4576e02f7a53ac9e5d2b92b46c1f52f72338aa0` | A |
| `grok/destinations-hearth-district` | `36dbef9860684ad7de47db5cd221b63ba7f08af8` | A |
| `grok/destinations-old-town` | `032838844c2bcaaabf25ad9f00fa82987fd7e297` | A |
| `grok/destinations-sanctum-acropolis` | `c615e30d25afcb43a7aff656229e1491e523471d` | A |
| `grok/destinations-theatre` | `bd833bb658985b54de987c84aba663b72e51826e` | A |
| `grok/forge-mythos-threshold` | `0944c35d2cb48087b63e2dd66339b2437a0a191c` | A |
| `grok/forge-transition-offers` | `ad946a4dc7466dfe9a37bcf2a4fd4a46b5e153bf` | A |
| `grok/handoff-immersive-journey-20261214` | `812298b1e2b376051e2e7d27c2c1a6f4e07423fc` | A |
| `grok/immersive-athenaeum` | `4b13ffe1ea6367008769788d17453bcf8bd7a1af` | A |
| `grok/immersive-foundry` | `e506c9b78d541fc1ec95e9462a15d33bee279e80` | A |
| `grok/immersive-hearth` | `ad97810c1d3d7ecf5384cb0bf06adae96e13f242` | A |
| `grok/immersive-integration-candidate` | `05c2b88c38d37b530b078218d6905655367f0aad` | A |
| `grok/transition-all42` | `382274721ab730a917224a5c7a296d24831510e9` | A |
| `grok/transition-evidence-4vp` | `85b935ef9fc43a6fc0d1aa5e318dd6ca939be0ed` | A |
| `grok/transition-flagships` | `4850d143ff07aed94e5cf16c24527f04d90fc36f` | A |
| `grok/transition-integration` | `44030dddd80961df169d868d4473cdfc512b90d4` | A |
| `grok/transition-runtime-contract` | `a3b620f1111f93e1c261d5dd64a12a7da49d2fae` | A |
| `grok/transition-system` | `fd39c79727a53cdaba3e1db41e0a1ef4aa6f2850` | A |
| `muse/interim-production-release` | `ad949c33e6cf6261c40150488cd96453a220be55` | A |
| `muse/v41-continuity-backup-boundary` | `82ae70d74a0689da765c03a887a00d769cdf3962` | A |
| `muse/v41-continuity-c01-c08-stack` | `b20ff7ed9205be7614f8cdf87cb48d7bcdb48ab7` | A |
| `muse/v41-finder-ranking` | `ff3d3c90238c8fec6c632820032afd0270ad05fc` | A |
| `muse/v41-r10-experiential-fixes` | `23b8b795b46200208eef6dd3ecb0586a7b31014f` | A |
| `muse/v41-r2-forge-exchange` | `e5cbbdc8cf599875fdf23a1ae244cab18da7b722` | A |
| `muse/v41-r4-forge-dispatch` | `8970d3cf7997b24c8da4803142b9f27d3133fada` | A |
| `muse/v41-r5-integration` | `5a2e9418d24c86df833741d77c911c43c8d821a5` | A |
| `muse/v41-r6-records-corrective-restore` | `88fc21974afe1e4b8cf5e14071af29dd60a913e1` | A |
| `muse/v41-r7-sw-precache-safety-r5fix1-swguard1` | `d637e68bbbbdb691db1ea467abb9403f08f51056` | A |
| `muse/v41-r9-finder-launch-visibility` | `30cc14e0642803134e61ff52c46481d64f55a748` | A |
| `chatgpt/forge-ledger-retry` | `87fd083e7877456a0c08e384973ca20010b0823b` | B, PR #93 |
| `muse/v41-a11y-target-floors` | `7b69bd40384a71229c13a854589abd5a79d809a8` | B, PR #65 |
| `muse/v41-arrival-skip-seen` | `764df4423f1d2e8b0b0b39d56d71ce3a9474facd` | B, PR #61 |
| `muse/v41-backup-bridge-alias` | `1f6fa59c497f841e630436b7c8d42f3db37da3fe` | B, PR #62 |
| `muse/v41-deep-link-continuity` | `c142fdd65603a75283a946565fb7eb00c20b818d` | B, PR #68 |
| `muse/v41-deploy-stamp-sw-refresh` | `f0442aef74cf12502f76a1c85d32d12bde4f928a` | B, PR #63 |
| `muse/v41-kairos-capture-privacy` | `378547eca81aba0fa5186b72c9710c39b1982c41` | B, PR #60 |
| `muse/v41-sw-precache-safety` | `95ecd40db583608285d33a8d9021af2d39ffda78` | B, PR #76 |
| `muse/v41-worlds-preview-label` | `96cf42ab274aea9a14f3765c7c90db653ded7521` | B, PR #64 |
| `carbon/v41-living-world-runtime` | `b252aecb7b09d33fa88e89e12da28be17f29a54d` | same sha as kept carbon/v41-living-world |

## 2. Delete 4 branches that are intake copies or superseded

Check: open each branch, confirm it only holds what the note says. These have 1-2 commits outside main.

| branch | sha | note |
|---|---|---|
| `neon/review-20261212` | `91cffcc69236599117506a7a43cbc9c208223167` | Gemini's 12 Dec submissions for screenshot review |
| `review/prometheus-review-20261212` | `d462a1d7f1604bed764db7256e58d849304daa0a` | Intake copy of the 12 Dec Prometheus Review (Assignments.csv, Intake.md, patch) |
| `grok/transition-clips` | `9eb73f96561533398b245730a121af7867ef564e` | Manifest of Grok transition clips |
| `claude/splash-every-open-no-water` | `9fff45435c505be5046f74223ef23e56c87541a6` | head of open PR #130 |

## 3. Decisions in your lane

- PR #129 (Privacy: unrecorded bureaus no longer claim FROZEN): review and merge or reject. Small; fixes a false claim.
- PR #128 (Athenaeum Threads): review and merge or reject. Its CI was not run locally by Muse.
- `chatgpt/carbon-runtime-proof`: drop it once Carbon's living-world decision is made, not before.
- Drive: the two older Renaissance manuals (V4.1 is the one the repo references): confirm with Joseph, then he trashes them.

Do not touch `duet/*` (Duet's own list), `archive/*`, `review-*`, or open PR heads (#128, #129, #131-#134).

# Duet · cleanup list, 18 Dec 2026

From the consolidation inventory (PR #131, docs/review/CONSOLIDATION-2026-12-18.md). Claude verified every row against live GitHub on 18 Dec. Before you act on a row, run its check yourself. **Act only if the check passes; if it fails or you disagree, leave it and say why.** Restore any deleted branch with `git push origin <sha>:refs/heads/<branch>`.

## 1. Your 29 Mythos branches

Every one holds nothing outside main (Mythos landed through #117 and #127). Joseph flagged that you may still be working, so these are yours to decide. Delete only branches you are not using.

Check: the branch head still equals the sha, and `gh api repos/jpavia10/prometheus-hub/compare/main...<sha> --jq .ahead_by` prints 0.

| branch | sha |
|---|---|
| `duet/mythos-amends-meaning` | `c66095b1f85fbfa00323e88fc745df89e0535f01` |
| `duet/mythos-environment` | `8852c1f7ee43626be1a178e9814958683518dcc8` |
| `duet/mythos-integration` | `776d787466721156b5d737a2a625c52a6e564ec7` |
| `duet/mythos-laws` | `bdd0fbb68f951f8e23be3b5cfe0ab6b0a6b5e403` |
| `duet/mythos-offers` | `ab86b34d5ccb71a8c8b41e655e147d1a5905995a` |
| `duet/mythos-promises` | `f328d30636406cc36985232e10a8a6394b88af51` |
| `duet/mythos-r1` | `186e9660a50fede1ba23488097b1ab51e52d844d` |
| `duet/mythos-r1-engine` | `3a619ce1e8d781430c8730bb224777efc187a0f3` |
| `duet/mythos-r10-recap` | `f35ea5a1df434c384c67965e9df54aed53338554` |
| `duet/mythos-r11-consequences` | `284eb028ca36afe703fec5a681ce9028c92c116e` |
| `duet/mythos-r12-journeys` | `3455fb3a64f0463fb83eb1ff340102145488cbdd` |
| `duet/mythos-r13-amends` | `722d275f03c768b8f2af8f34bcf183235772b992` |
| `duet/mythos-r2-engine` | `24ad22dbc8c316a0dd2be2419871b54beb5dc18a` |
| `duet/mythos-r2-table` | `f5ccb5fac2a5b37f10eeeccbc220055ac927fedd` |
| `duet/mythos-r3-ripples` | `261e25ccb73362c9e390357574dcd10a2bb653cd` |
| `duet/mythos-r3-teller` | `a0ed6a460cf188debafe652efd26b55311f03af7` |
| `duet/mythos-r33-tell-party` | `56acb66b0b9ee8fef2d9d5e0b2273201cc4e48bd` |
| `duet/mythos-r4-genesis` | `39da5f6bb0b089b0760949dcf8fb4558aaa274d3` |
| `duet/mythos-r5-items` | `ba79fa366a9f26ea792d87198fa909609ffae971` |
| `duet/mythos-r6-registry` | `4db75f2b6f360fb981b70002ac4b394f5d114227` |
| `duet/mythos-r7-memory` | `7af38d2fafb50b87ac08aea945387ebde57f99fd` |
| `duet/mythos-r8-omens` | `fc4f40b63f8f6ec1a15a15b252f1e5909a558088` |
| `duet/mythos-r9-deeds` | `92ec4dfdc887dfe8b33057b2be66c105ce5d495d` |
| `duet/mythos-rest` | `8bd37d7c388fe4cb6eb88a115edc54bc5b1c349c` |
| `duet/mythos-rest-deed` | `5f68827f85bf3f56ca42a3de473b9cb9c3f003b1` |
| `duet/mythos-ripples` | `8e656d44082ea1ef2c678e2efa990c7c9e0748d9` |
| `duet/mythos-ripples-ui` | `92410a9a1d240258e53aa910f686f43e6c7c8118` |
| `duet/mythos-table-game` | `af2a36dff1b5462abdb5e77be91c326d64ea646d` |
| `duet/mythos-trade` | `5d38a372276771588ab5dd8873468b338f9ec1eb` |

## 2. Later

- `review-mythos-r1`, `review-mythos-r2`, `review-mythos-r3` (orphan screenshot branches): drop them once Joseph accepts Mythos. Keep `review-shots`, the evidence store.

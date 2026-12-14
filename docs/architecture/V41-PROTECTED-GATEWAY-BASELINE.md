# Titan and Midas — protected gateway baseline (HOLD)

R1 packages 38-TITAN-01 and 39-MIDAS-01, partial Hub-only source evidence. Baseline reviewed `93770bcd31b6ef08b0c8337a2ccf5bf35464b120`. No protected domain store, collection, ledger, account, private document or separate application repository was opened. No internal change, no real data migration, no new domain adapter.

## Route inventory

| Hub path | Baseline behavior | Review |
|---|---|---|
| city-atlas/atlas.json | titan -> https://jpavia10.github.io/titan-reliquary/; midas -> https://jpavia10.github.io/midas-ledger/ | exact declared routes; neutral exterior assets; independent visual acceptance still open |
| city-atlas/finder.js | protected route table accepts only exact same two external URLs; money search alias maps to Midas | source-confirmed; synthetic navigation proof submitted |
| deck/pillars.js | both protected apps declared external links | correct targets, no authorization inferred from host |
| pillars/money/index.html | old route retained with HTML refresh and visible fallback to https://jpavia10.github.io/midas-ledger/#/debt | correct source target, not an internal ledger probe |
| pillars.json | active registry marks Money paused, while legacy capabilities list labels old Money path live | inconsistent legacy declaration; actual path is redirect. Inventory callers before changing generated registry |
| pillars/aegis/app.js | separate Midas link; deductible comparison says cash floor unknown | earlier unauthorized summary read no longer present in reviewed app blob |

Classic Titan and internal new/Classic choice remain in owner app; Hub does not invent a Classic route. Declared link review is not a claim of external availability or owner authentication. GitHub Pages project paths may share a browser origin; policy is cooperating-code only.

## Important boundary findings

1. **Argus legacy album and rotating stage automatically fetch Titan's coin index and photo-cutout manifest, render metadata/photos/counts, and accept a query-string source override.** These are incompatible with link-only V4.1. Corrective work is isolated on Argus PR #78: fixed link only, no automatic request, explicit protected-labelled local rows hidden and retained, new direct gallery lookups refuse those rows, legacy stage no longer fetches the collection. Synthetic tests submitted; not yet merged. Existing archival corpus file and historical local copies are not erased. This correction is not a guarantee that all legacy unlabeled copies or nested metadata are excluded from shared backup/search.
2. Both Hub backup adapters (kit/bus.js and deck/core/reach.js, Muse #79) exclude several protected namespaces before value reads and scrub some embedded bridge/bus structures. Their patterns are not proof of coverage for every historical alias, arbitrary nested data, or protected-labelled photo rows in legacy Argus mirrors/IDB. Review both paths with synthetic fixtures; do not enumerate real protected stores or copy their data. Existing comment describing Midas as a separate origin is not a reliable security boundary.
3. Existing Forge broad regression references a Titan contributor-score document. This is not a collection record; whether its explicitly public collaborator metadata is separately authorized must be resolved with owner policy rather than silently generalizing gateway permission. Audit Hub-side callers only. Do not fetch the document as part of this baseline.
4. Legacy Money capability metadata is stale, despite the current redirect. Do not reactivate Money or recreate Midas calculations. Review actual consumers and correct declaration only in a separate bounded change.
5. No release assertion of zero protected access until the synthetic browser journey and full backup/search/record/event/transition matrix pass. Actual protected contents and same-origin authentication remain out of scope.

## Synthetic acceptance journey

Fixture: protected key names populated with synthetic canary values using the test's native storage setter in a disposable origin; track get/set/remove on those names after setup. Navigate actual Finder to Titan and Midas through exact approved links, intercept at network boundary with a synthetic neutral page, return to same Hub URL, verify no non-navigation requests to protected paths and no protected key reads/writes. Test legacy Money direct redirect to approved debt URL with the same interception. No actual external protected application runs or records are loaded. This is route proof, not an exhaustive security scan (property access, service-worker caches, all backup/restore, all legacy utilities, real physical devices remain separate).

Current decision: **partial baseline; HOLD full gateway acceptance** until actual tests, correction PR #78 and shared-surface verification are complete. No new production changes authorized by this document.

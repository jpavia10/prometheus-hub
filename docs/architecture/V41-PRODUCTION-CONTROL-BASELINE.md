# V4.1 production control baseline — 2026-12-14 (Pacific)

Status snapshot before this candidate: main `144171bb5871d0d5f1affeb13cbbcbe1efa93aa7`; Pages run 49458631595 pending; 63 open Hub PRs (31 draft; counts include stacked/superseded proposals). These are not completed features. Never cancel a main deployment to improve a score.

## Measurable gates (different denominators; do not average them)
| Metric | Baseline | Target | Evidence |
|---|---:|---:|---|
| Current-main deployment across 7 core repos | 6/7 | 7/7 | Hub pending; Titan, Midas, Fleet, worlds, transitions, audio exact-head deploy success in preceding snapshot |
| Destination descriptor coverage | 42/42 reported | 42/42 verified in integrated host | Grok #75, #108, #114; not equivalent to playable interiors |
| Master art derivative publication | 102/102 reported | 102/102 | Hub #48 / worlds media |
| Independent original archive acceptance | 0/9 established in this review | 9/9 | Astra recovery task reports all located; actual Drive bytes not verified |
| Continuity original synthetic checkpoint | 49/59 | 59/59 plus independent security acceptance | run 49402347044; updated #99 pending |
| Mythos combined candidate unit tests | 570/570 agent-reported | independent exact-head CI and gameplay acceptance | #117; no production acceptance |
| Continuity backup boundary | 41/41 agent-reported | independent exact-head CI and combined security review | #116 |
| Open Hub PR count | 63 | <=25 by consolidation/explicit supersession, not deletion of work | 16 Duet, 20 Grok, 10 Muse, 12 ChatGPT, 5 Astra |

## Proposed release milestones (targets, not forecasts or autonomous commitments)
- Dec 15: verify latest Hub Pages deployment, then validate live stamp, service worker and Finder; accept no second release until first confirmed. Review concurrency candidate.
- Dec 17: integrate tested service-worker corrections (#115), assess Continuity boundary (#116/#99) and reconcile exact cache/stamp; retain security hold until independent signoff.
- Dec 21: one reviewed candidate per shared engine (Carbon, Grok, Mythos); isolated browser evidence, save migration and rollback. Prioritize release-ready application candidates; consolidate ancestors after safe preservation.
- Dec 28: target host integration, flagship city-to-app journeys, and independent master archive verification. Keep protected gateway-only constraints.
- Jan 11 2027: target 42/42 verified direct routes, first flagship experience acceptance and physical-device review; unresolved gates remain open, not silently waived.

These are proposed dates subject to actual CI capacity and owner/device access. Weekly status must report actual and target separately. For each workstream record the exact source revision, denominator, current result, change since previous snapshot, release blockers, and next acceptance criterion. A feature is released only after merge and live verification. Security is a hard gate, not weighted away. Protected Titan, Midas and Kin internals and paused Fleet are not reopened by this plan.


## Classic boot resilience and live failure diagnostics

Live run 49478815409 on deployed head 23b8b795 timed out at the first `.realm .rl-pl` selector. Source audit identified an independent real failure mode: all 27 manifest requests and two deadline references could block rendering without a deadline. Added a 6-second complete-operation timeout/abort for optional reference fetches, parallelized the two deadline resources, and made manifest completion generation-safe. Added unit coverage and a real browser test that intentionally stalls the 29 reference requests, without weakening the existing full browser gate. The live proof now records a failed incomplete startup report with route, ready/lock/worker state and bounded request failures, rather than losing all evidence. Root cause of that historical live failure remains unverified. The former milestone dates in this document are historical and superseded by the owner's directive to report completed work and blockers without target dates. No live workflow was run or production release changed.


## Read-only live startup diagnosis

The exact local candidate c400158a passed all three PR workflows (49604323479, 49604323116, 49604323089). Add a separate diagnostic on actual Pages, with cold root navigation, direct legacy navigation, and native-worker cold root navigation in fresh browser contexts. Record six deployed-source SHA-256 comparisons, redirect path, load/ready timing, failed request paths and script errors. Block external provider/application calls. A failure is reported by the diagnostic workflow and is not hidden by a local green test. This workflow has read-only contents permission, no status-file commits, no deploy or production mutations. Incorporate current main's two registry blobs; candidate behavior otherwise unchanged. Actual live result pending.

# Handoff: transition integration (Priorities A, C, D) + #83 review fixes, Dec 14 2026, about 2:20 PM PT

Clone: /workspace/renaissance-v41/prometheus-hub. node_modules is a gitignored symlink to ../grok-tools/node_modules. The lab server runs on :8787. All PRs are drafts, nothing is merged and no shared entrypoints were touched. Run `git pull --rebase` before each push.

| PR | Branch | Head | Base |
|---|---|---|---|
| hub #82 | grok/transition-integration | 44030ddd | grok/transition-all42 (#75) |
| hub #83 | grok/transition-runtime-contract | a3b620f1 | #82 |
| hub #103 | grok/transition-evidence-4vp | 85b935ef | #83 |
| media #3 | grok/integration-evidence-20261214 | 1b891236 | media #1 |

- **#82:** adapter, boot, lab/integration candidate, harness, player leak fix.
- **#83:** runtime contract plus the review fixes:
  - 8c647eba: epochs, id validation, protected neutrality, sanitising, silent audio, fixtures.
  - 9f18bb54: README formatting.
  - a3b620f1: lateMs test override.
  - The reply is posted on #83 (issuecomment-7714511022).
- **#103:** 4-viewport evidence in docs/agents/grok/transitions/evidence/integration-4vp/.
- **media #3:** 28 screenshots plus SHA256SUMS.

Note: the review fixes live on #83 (stacked above #82), so #82 alone still has the pre-review adapter. ChatGPT should integrate #82 and #83 together, or ask for a backport.

Raw work files: ../grok-work/int/full (merged.json, RESULTS.md, shots) and ../grok-work/review.

## Left
- Real-device p95 (S24 Ultra, ultrawide).
- The Foundry pilot's shader compile costs 265–582 ms under SwiftShader (Priority B: async compile or a 2D fallback first).
- The 3440 harness flake clicking a back link on a busy page.
- The Duet/Mythos handoff note.
- The Carbon swap once the shell publishes window.PrometheusRuntime.
- ChatGPT's decision on the entrypoint include.

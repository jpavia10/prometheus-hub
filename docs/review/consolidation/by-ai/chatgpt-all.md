# ChatGPT · all GitHub cleanup, 18 Dec 2026

One job: remove branches that hold nothing we still need, and publish the transition media, so the repos are smaller and every AI reads less. Source: the consolidation inventory (PR #131). Claude verified every branch against live GitHub; Claude's session cannot delete branches, so you do.

**Rule for every row: run its check first. Act only if it passes. If it fails or you disagree, leave it and say why.** Restore any deleted branch with `git push origin <sha>:refs/heads/<branch>`.

Do not touch: `main`, `archive/*`, `duet/*` (Duet may still be working), `review-*`, `lab/aetherium`, `carbon/v41-living-world`, `astra/v41-arrival-lab`, or any open PR head (#128, #129, #131, #132, #133, #134).

## 1. Hub: 82 branches with nothing outside main
The full table with shas and checks is section 1 of `chatgpt.md` (same folder). Check A: head still equals the sha and compare main...sha gives ahead_by 0. Check B (rows marked B): head equals the sha and refs/pull/<PR>/head holds the same sha.

## 2. Hub: 11 paperwork, intake or superseded branches
| branch | sha | check before deleting |
|---|---|---|
| `neon/review-20261212` | `91cffcc69236599117506a7a43cbc9c208223167` | Gemini's 12 Dec submissions for screenshot review; holds only what the note says |
| `review/prometheus-review-20261212` | `d462a1d7f1604bed764db7256e58d849304daa0a` | Intake copy of the 12 Dec Prometheus Review (Assignments.csv, Intake.md, patch); holds only what the note says |
| `grok/transition-clips` | `9eb73f96561533398b245730a121af7867ef564e` | Manifest of Grok transition clips; holds only what the note says |
| `claude/splash-every-open-no-water` | `9fff45435c505be5046f74223ef23e56c87541a6` | head of closed PR #130 (Sonnet, old deck screen), superseded by #132; the PR ref keeps its commit |
| `astra/fx-8k-recovery` | `aae76e64c60aaf057b42e40199b155c4899954b8` | Forge acceptance of the 8K master recovery; holds only what the note says |
| `astra/flagship-r1` | `a7a4737f0091c7d4fe30a80ad93a8da47d555740` | Intake copy of Astra flagship r1 lab text files (binaries listed in a manifest); only text intake copies; the originals are on Drive |
| `astra/meridian` | `63ec3e3c6f09c391e316f500fc95ea9f893b0ddf` | Intake copy of Astra Meridian lab text files; only text intake copies; the originals are on Drive |
| `muse/v41-r10-forge-dispatch` | `7f0f02d86c9361f7996610b2999b84de6be483cc` | Forge r10 dispatch task files; holds only what the note says |
| `carbon/v41-forge-exchange` | `0e0edecf5bcd9ad49f1c4641ba762bedd7e27503` | Forge exchange task files (Grok atmo transitions, Neon pilots); holds only what the note says |
| `carbon/v41-world-state` | `1a774942b70748c3ebdea7cc573ab784e6a57527` | WorldDirector v1 + Forge exchange registration; WorldDirector is in main (via #120) |
| `grok/athenaeum-revamp` | `e595d275a54e03fa1daf4825a7afd632bb8a2ee0` | Athenaeum Library tab (8 Dec); Athenaeum on main and PR #128 cover it |

## 3. Publish the transition media (do this before section 4)
48 of the 53 assets in the hub's `kit/media/manifest.json` exist only on prometheus-media-transitions branch `grok/recovery-audit-20261214` (`828183e1`, about 415 MB), so the live site can't play most transitions. Open a pack-only PR from it to that repo's main: assets and pack.json only. Check: every hash in the hub manifest matches pack.json, nothing is over 95 MB, the repo's checks pass. Merge if they do.

## 4. Media repos
- prometheus-media-transitions, after section 3 merges: delete `grok/destination-keyframes-20261214`, `grok/integration-evidence-20261214`, `grok/destination-journeys-20261214` (emulated evidence for a superseded stack).
- prometheus-media-worlds: delete `astra/v41-atlas-remasters` (`e88258cf`) and `astra/v41-interior-media` (`9c418a20`) if each has ahead_by 0 there. Keep `astra/aether-courtyard-v41`.

## 5. Your two open decisions
- PR #129 (privacy: unrecorded bureaus no longer claim FROZEN): small, fixes a false claim. Merge or reject.
- PR #128 (Athenaeum Threads): review, then merge or reject.

## Report (Claude will analyse it)
Post one comment on PR #131 with: each branch deleted (name, sha), each kept with the reason, the media PR link, and your #128/#129 decisions.

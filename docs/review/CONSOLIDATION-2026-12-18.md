# Consolidation inventory · 18 December 2026

Read-only inventory of everything built across the hub, the three media repos and the Prometheus Drive folders. The question it answers is Joseph's: what exists, what is live, what was lost, and what can go. **This report deletes and trashes nothing.** Every delete is a proposal with evidence, grouped by who can act, so separate per-AI prompts can be written without overlap.

Machine-readable lists sit next to this file in `docs/review/consolidation/`:

| File | Rows | What it holds |
|---|---:|---|
| `branches-safe-delete.tsv` | 116 | Hub branches whose content is already in main. Each row has a restore command. |
| `branches-review.tsv` | 23 | Hub branches with unique work, open-PR heads and archives, with a recommendation for each |
| `media-branches.tsv` | 7 | Branches in prometheus-media-transitions and -worlds |
| `drive-trash.tsv` | 573 | Drive files proposed for trash, with the evidence and who can trash them |
| `drive-keep.tsv` | 213 | Drive files and folders to keep, including the drop files that nothing in the repo references |
| `repo-clutter.tsv` | 14 | Large or obsolete paths in main, each with a proposal |

Method: hub branches were compared with `GET /repos/.../compare/main...<branch>`. For branches with unique commits, every added line was checked against main's current file, and integration PR bodies were read (#79, #115, #120). The media repos are not enabled for API access in this session, so they were read with anonymous `git`. Drive was read with the connector: every direct child of the 13 inbox folders and of the Sebastian, 8K, Interiors, V4.2 recovery and Mythos recovery folders. Each drop file's title was searched for in main.

## Summary

| Class | Hub branches | Other |
|---|---:|---|
| LIVE | — | The city atlas front page (`index.html`, `city-atlas/*`) with 42 exteriors and 42 rooms. 27 local pillar apps (13 still show a placeholder, per DELIVERY.md). Mythos (#117, #127), the Kin album and Odyssey. |
| SWITCHED OFF | — | See "In main but switched off" below |
| UNMERGED-VALUABLE | 3, plus 3 open PRs | 48 of the 53 transition media files exist only on a Grok media branch. 206 Drive drop files are not referenced anywhere in the repo. |
| SUPERSEDED | 116 | 2 media-worlds branches already merged. 407 Drive drop files already taken into the repo. Snapshot zips duplicated in git. |
| JUNK / drop | 10 | Forge paperwork branches. 135 homework receipt files. Duplicate copies and test files on Drive. |
| Keep (archive or evidence) | 7 | 8K masters, private backups, the Fleet brief |

**116 hub branches (of 139) can be deleted with no loss:**
- **Tier 1 (104 branches):** every commit is already in main (`ahead_by 0`). Their last commits date from 17 Dec 03:27 or earlier, so no agent was working on them today.
- **Tier 2 (12 branches):** they have unique commits, but the content is verified in main. Eight Muse fixes were merged through #79 and #115. `chatgpt/forge-ledger-retry` went in as #93. Carbon's wave 2 and the forge commissions match main at 98 to 99%. `carbon/v41-living-world-runtime` is the same commit as `carbon/v41-living-world`.
- **Restoring:** each row has a one-line restore command (`git push origin <sha>:refs/heads/<name>`). Closed PRs also keep `refs/pull/N/head`.

## In main but switched off

- **Grok's transitions** (`lab/transitions/`: the player, 9 pilots, descriptors for all 42 destinations). They arrived through #120, but no live page mounts them. Walking into a district or the cinema is a hard cut.
- **The shared Living World host:** the root page mounts it only with `?living=preview&arrival=skip`.
- **The old hub:** it still runs at `legacy.html` from `deck/`. Pillar pages share its `lock.js`, fonts and `deck.css`, so `deck/` is not clutter. **PR #130 changed this old hub, not the city front page.**
- **Review pages:** `lab/integration/` and `review/` (gallery and comparison pages) are not part of the app.

## Why the splash never plays

#79 merged Muse's #61, **"arrival: skip sticks, no First Fire replay on app return"**. Its code is all in main. This is the most likely reason First Fire never plays when the app opens. That fix belongs to the splash work, not to this report.

## Top 10 lost-but-valuable

1. **Transition media.** `kit/media/manifest.json` lists 53 `transitions/*` assets, about 415 MB. `prometheus-media-transitions` main publishes only 5 of them. The other 48 exist only on the unmerged branch `grok/recovery-audit-20261214`, which holds 68 asset files. Without them the transitions have no media on the live site.
2. **The transition player and 42 journeys** are in main, but nothing mounts them (see above).
3. **`carbon/v41-living-world`:** the "living world" runtime.
   - **What it holds:** `kit/living-world.mjs`, `shell-boot.mjs`, cross-tab world sync, smooth weather changes, rare district events and district personalities.
   - **Why it isn't in main:** #120 imported only Carbon's mask and catalog files. The rest was held for lifecycle review (V41-SHARED-EXPERIENCE-INTEGRATION.md).
   - **Condition:** integrate it only inside a frame-time budget, because the home page already lags.
4. **`astra/v41-arrival-lab`:** First Fire upgrades and a lantern rework.
   - **First Fire:** hold the gaze, the aqueduct, the harbour, brass arches, and a portable city.
   - **Lighting:** Hearth casement light, and a rework of `lantern/light.mjs`, `masks.mjs` and `preview.mjs`.
   - **Status:** about 1,000 of its 4,094 added lines are not in main. It is relevant to the lights and flames work.
5. **`lab/aetherium`:** Claude's cloud and sky engine, 945 lines, never proposed for main. It is relevant to the clouds and fog work. Choose one cloud system: Aetherium or Carbon's atmosphere.
6. **PR #129** (Muse) fixes the Privacy pillar, which claims all three credit bureaus are frozen with no record behind it. The 17 Dec audit said to fix this first.
7. **PR #128** (Muse): Athenaeum Threads, with 12 idea threads built from Joseph's own conversations.
8. **The Gemini v4 audit dossiers (D4 to D9) on Drive** are not referenced anywhere in the repo, so nobody has read them in.
9. **43 Gemini deliveries from 11 Dec** are still marked open in `docs/agents/usage.json`. They were delivered but never reviewed. Homework was dropped on 12 Dec, so either review them or close them as suspended.
10. **Astra's flagship r1 and Meridian lab** exist only as intake copies on branches. Confirm the originals are on Drive before dropping the branches.

## Recommended integration order

1. **Publish the transition media:** move the assets from `grok/recovery-audit-20261214` into media-transitions main. This needs push access to that repo.
2. **Wire `lab/transitions` into the city view behind a flag,** Theatre and cinema first, then Athenaeum.
3. **Fix First Fire on fresh opens** (see "Why the splash never plays"). Close #130 as superseded.
4. **Set a frame-time budget for the home page,** then add lights and flames within it. The lantern rework on `astra/v41-arrival-lab` may be reusable.
5. **Merge #129** (small, fixes a false claim). Then merge #128 after review.
6. **Decide `carbon/v41-living-world`'s held features** against the budget from step 4.
7. **Review Astra's First Fire upgrades** against the current First Fire.
8. **Choose one cloud system** (Aetherium or Carbon) and drop the other.
9. **Review or suspend the Gemini backlog** (the v4 audit dossiers and the 43 open deliveries).

## Delete proposals by who can act

### Claude
- **Hub branches:** delete the 116 in `branches-safe-delete.tsv` through the GitHub API. Then delete the branches marked DROP in `branches-review.tsv` that sit in Claude's lane: `neon/review-20261212`, `review/prometheus-review-20261212` and `grok/transition-clips`.
- **Drive inbox folders:** trash 542 files by trashing their inbox folders, as was done on 26 Nov (d92). These are 407 drop files already taken into the repo, each with the repo file that cites it, plus 135 homework receipts. The steps:
  1. Copy the 206 unreferenced files in `drive-keep.tsv` into `_kept`.
  2. Move `_kept` out, trash the inbox folder, recreate it empty with the same name, and move `_kept` back in.
  3. Update every link to the old folder ID (pillars.json, prompts, queues).
- **Repo clutter:** the "Claude" rows in `repo-clutter.tsv`. They move evidence images off main, roll the logs into archive files, archive the 36 unreferenced docs, and shorten CLAUDE.md, which every session reads, to one page.
- **Media-worlds:** delete `astra/v41-atlas-remasters` and `astra/v41-interior-media`, which are already merged. This needs push access to that repo.

### Joseph (Drive only lets the connector trash files it created)
- **20 files in `drive-trash.tsv`, plus 2 shared with ChatGPT:**
  - **Interior zips (9):** the nine `Prometheus-<district>-interiors-0aab4b8c.zip` files. The same interiors are published in media-worlds at commit 0aab4b8. Verify before trashing.
  - **Snapshot zips (4):** `Prometheus-Hub-f140c202.zip`, `Prometheus-Source-b104ea87.zip`, `Prometheus-Theatre-Review-33407f4.zip` and `Forge-offers-77.zip`. Each is a snapshot of something already in git.
  - **Duplicates and junk (6):** 5 of the 6 identical HUB-GPT-19 copies, plus `_movetest.txt` (0 bytes).
  - **Rejected image (1):** `rejected-contact-sheet-do-not-use.png`.
  - **Older Renaissance manuals (2, with ChatGPT):** V4.1 is the version the repo references.
- **Decisions:**
  - Whether `forge.json` and the homework files get a "do not read" line, since the system is dormant.
  - Whether the old hub (`legacy.html`, `deck/`, the `art/intro` videos) stays.
  - What the 143 MB hash-named file in Sebastian's folder (13 Nov) is.

### ChatGPT
- **Open PRs:** merge or reject #128 and #129 (merge authority).
- **`chatgpt/carbon-runtime-proof`:** drop it once Carbon's living-world decision is made.

### Astra
- **Unmerged lab work:** confirm the originals of `astra/flagship-r1` and `astra/meridian` are on Drive, then drop both branches.
- **Paperwork branch:** drop `astra/fx-8k-recovery`.
- **`astra/v41-arrival-lab`:** review it against current main and say what should still land.
- **Media-worlds:** keep `astra/aether-courtyard-v41` as the optional study.

### Grok
- **Media-transitions:** propose the `grok/recovery-audit-20261214` assets for main, as a pack-only change. After that merge, drop the three evidence branches.
- **Hub:** drop `grok/athenaeum-revamp`.

### Gemini Neon
- Confirm `neon/v41-atmospheric-pilots` is superseded (92% is in main through #120), then drop it.

### Muse / Sebastian
- **Sebastian's folder:** trash the 9 older `forge-completions.json` snapshots. The newest is 15 Dec, and the live ledger is in the repo.
- **Forge paperwork:** drop `muse/v41-r10-forge-dispatch`.
- **Round reports:** confirm whether the 46 V4.1 round reports in the desk inbox can go. They are listed in `drive-keep.tsv` until then.

### Carbon
- **Paperwork branches:** drop `carbon/v41-forge-exchange` and `carbon/v41-world-state`.
- **Held features:** propose the held `carbon/v41-living-world` features again, with a measured frame-time cost.

### Duet
- Drop `review-mythos-r1`, `-r2` and `-r3` once Mythos is accepted. `review-shots` stays as the evidence store.

## Not checked

- **Media repos:** no API access in this session, so their PRs and comments were not read. Their branches were read with `git` only.
- **Drive folders:** the contents of the `_kept` folders, and pillar folders outside their inboxes, were not listed.
- **Interior zips:** they match media-worlds commit 0aab4b8 by name, not by hashing their bytes.
- **Titan and Midas repos:** out of scope.
- **Devices:** nothing was opened on a device.

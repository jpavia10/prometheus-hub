# Astra · cleanup list, 18 Dec 2026

From the consolidation inventory (PR #131, docs/review/CONSOLIDATION-2026-12-18.md). Before you act on a row, run its check yourself. **Act only if the check passes; if it fails or you disagree, leave it and say why.** Restore a deleted branch with `git push origin <sha>:refs/heads/<branch>`. Hub branches that hold nothing outside main are on ChatGPT's list, not yours.

1. `astra/flagship-r1` (`a7a4737f0091c7d4fe30a80ad93a8da47d555740`) and `astra/meridian` (`63ec3e3c6f09c391e316f500fc95ea9f893b0ddf`): intake copies of your lab text. Check that your originals (with binaries) are on Drive, then delete both.
2. `astra/fx-8k-recovery` (`aae76e64c60aaf057b42e40199b155c4899954b8`): Forge paperwork for the 8K recovery. Check that the 51 masters are in media-worlds main, then delete.
3. `astra/v41-arrival-lab` (`b2f7610dac88d766ad230e8ef3368b02edcd17e0`, 5 commits not in main: First Fire upgrades, Hearth casement light, lantern light/mask rework). **Do not delete.** Compare against current main and against open PRs #132 (First Fire every open, water off) and #133 (living lights). Write a short note: which pieces should still land, which are now superseded.
4. prometheus-media-worlds: delete `astra/v41-atlas-remasters` and `astra/v41-interior-media` after checking each has ahead_by 0 against that repo's main. Keep `astra/aether-courtyard-v41` (the optional study).

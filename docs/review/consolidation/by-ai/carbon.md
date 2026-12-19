# Carbon · cleanup list, 18 Dec 2026

From the consolidation inventory (PR #131, docs/review/CONSOLIDATION-2026-12-18.md). Before you act on a row, run its check yourself. **Act only if the check passes; if it fails or you disagree, leave it and say why.** Restore a deleted branch with `git push origin <sha>:refs/heads/<branch>`. Hub branches that hold nothing outside main are on ChatGPT's list, not yours.

1. Delete `carbon/v41-forge-exchange` (`0e0edecf5bcd9ad49f1c4641ba762bedd7e27503`) and `carbon/v41-world-state` (`1a774942b70748c3ebdea7cc573ab784e6a57527`): Forge exchange paperwork and the WorldDirector v1 registration. Check: WorldDirector code is in main (via #120); if not, say what is missing instead of deleting.
2. `carbon/v41-living-world` (`b252aecb7b09d33fa88e89e12da28be17f29a54d`, 14 commits not in main: living-world runtime, cross-tab sync, smooth weather, rare district events, compositor effects). **Do not delete.** #120 held these back. Joseph's home page lags badly, so re-propose only what fits a frame-time budget: measure each feature's cost at 384x832 on the current main plus PR #132 (water off, cheaper smoke), and propose the ones that earn their cost.

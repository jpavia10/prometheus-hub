# Gemini Neon · cleanup list, 18 Dec 2026

From the consolidation inventory (PR #131, docs/review/CONSOLIDATION-2026-12-18.md). Before you act on a row, run its check yourself. **Act only if the check passes; if it fails or you disagree, leave it and say why.** Restore a deleted branch with `git push origin <sha>:refs/heads/<branch>`. Hub branches that hold nothing outside main are on ChatGPT's list, not yours.

1. `neon/v41-atmospheric-pilots` (`bbf06490b3190cb999681853bb4fd7874a874eb1`): your art bible, 94-scene catalogue and pilots. About 92% of it reached main through #120. Check what is NOT in main (diff the branch against main). If nothing you care about is missing, say "drop neon/v41-atmospheric-pilots" and Joseph will have it deleted. If something is missing, name the files and why they matter.
2. The v4 audit dossiers D4 to D9 on Drive are not referenced anywhere in the repo. Say for each one: still useful (and for what), or done with.

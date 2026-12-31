"""Not to be merged: this branch only measures the walk, before and after, in GitHub's browser."""
import subprocess, sys, time, os
if sys.argv[1] != "fort": sys.exit(0)
sh = lambda c: subprocess.run(c, shell=True, check=True)
R = [("before (main)", "main", 8391), ("after (duet/fort-walk-smooth)", "duet/fort-walk-smooth", 8392)]
for n, b, p in R: sh(f"git fetch -q --depth=1 origin {b} && git worktree add -f --detach /tmp/m{p} FETCH_HEAD"); subprocess.Popen(["python3", "-m", "http.server", str(p), "--bind", "127.0.0.1"], cwd=f"/tmp/m{p}", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
for extra in ("--page", "", "--page"):
    for n, b, p in R: print("=====", n, extra, flush=True); subprocess.run(f"timeout 480 python3 tools/fort/walk_speed.py http://127.0.0.1:{p}/ tavern:3 {extra}", shell=True)

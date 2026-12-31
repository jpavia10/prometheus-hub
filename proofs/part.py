"""Not to be merged: this branch only measures, in GitHub's browser."""
import subprocess, sys, time
if sys.argv[1] != "fort": sys.exit(0)
sh = lambda c: subprocess.run(c, shell=True, check=True)
for name, ref, port in (("before", "duet/fort-small-rooms", 8393), ("after", "duet/fort-plan-page", 8394)):
    sh(f"git fetch -q --depth=1 origin {ref} && git worktree add -f --detach /tmp/{name} FETCH_HEAD && cd /tmp/{name} && git log --oneline -1")
    subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=f"/tmp/{name}", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
for name, port in (("before", 8393), ("after", 8394)): subprocess.run(f"timeout 200 python3 tools/fort/shoot_plan.py {name} http://127.0.0.1:{port}/", shell=True)

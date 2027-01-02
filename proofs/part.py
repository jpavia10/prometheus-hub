"""Not to be merged: this branch only measures, in GitHub's browser."""
import subprocess, sys, time
if sys.argv[1] not in ("fort", "rest"): sys.exit(0)
sh = lambda c: subprocess.run(c, shell=True, check=True)
for name, ref, port in (("before", "main", 8393), ("after", "duet/fort-sun-moon-settings", 8394), ("camp", "duet/fort-arrival", 8395)):
    sh(f"git fetch -q --depth=1 origin {ref} && git worktree add -f --detach /tmp/{name} FETCH_HEAD && cd /tmp/{name} && git log --oneline -1")
    subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=f"/tmp/{name}", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
if sys.argv[1] == "fort": subprocess.run("timeout 1200 python3 tools/fort/shoot_arrival.py before http://127.0.0.1:8393/", shell=True)
else: subprocess.run("timeout 1200 python3 tools/fort/shoot_arrival.py after http://127.0.0.1:8395/", shell=True)

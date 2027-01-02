"""Not to be merged: this branch only measures, in GitHub's browser."""
import subprocess, sys, time
if sys.argv[1] not in ("fort", "rest"): sys.exit(0)
sh = lambda c: subprocess.run(c, shell=True, check=True)
for name, ref, port in (("before", "main", 8393), ("after", "duet/fort-sun-moon-settings", 8394), ("camp", "duet/fort-arrival", 8395)):
    sh(f"git fetch -q --depth=1 origin {ref} && git worktree add -f --detach /tmp/{name} FETCH_HEAD && cd /tmp/{name} && git log --oneline -1")
    subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=f"/tmp/{name}", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
if sys.argv[1] == "fort":
    for size in ("384 832", "1280 720"):
        for name, port in (("before", 8393), ("after", 8394)): subprocess.run(f"timeout 420 python3 tools/fort/shoot_switch.py {name} http://127.0.0.1:{port}/ {size}", shell=True)
else: subprocess.run("timeout 1500 python3 tools/fort/play_camp.py after http://127.0.0.1:8395/", shell=True)

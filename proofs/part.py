"""Not to be merged: this branch only measures, in GitHub's browser."""
import subprocess, sys, time
if sys.argv[1] != "fort": sys.exit(0)
sh = lambda c: subprocess.run(c, shell=True, check=True)
sh("git fetch -q origin +refs/heads/main:refs/remotes/origin/main +refs/heads/duet/fort-controls:refs/remotes/origin/duet/fort-controls")
for name, ref, port in (("main", "origin/main", 8393), ("ours", "origin/duet/fort-controls", 8394)):
    sh(f"git worktree add -f --detach /tmp/{name} {ref} && cd /tmp/{name} && git log --oneline -1")
    subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=f"/tmp/{name}", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
for name, port in (("main", 8393), ("ours", 8394)): subprocess.run(f"timeout 150 python3 tools/fort/shoot_opening.py {name} http://127.0.0.1:{port}/", shell=True)
for size in ("384 832", "1280 720"):
    for name, port in (("main", 8393), ("ours", 8394)): subprocess.run(f"timeout 240 python3 tools/fort/enter_walk.py {name} http://127.0.0.1:{port}/ {size}", shell=True)

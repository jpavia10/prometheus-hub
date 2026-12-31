"""Not to be merged: this branch only measures, in GitHub's browser."""
import subprocess, sys, time
if sys.argv[1] != "fort": sys.exit(0)
sh = lambda c: subprocess.run(c, shell=True, check=True)
sh("git fetch -q --depth=1 origin duet/fort-furniture && git worktree add -f --detach /tmp/m8393 FETCH_HEAD"); subprocess.Popen(["python3", "-m", "http.server", "8393", "--bind", "127.0.0.1"], cwd="/tmp/m8393", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
subprocess.run("timeout 300 python3 tools/fort/shoot_furniture.py http://127.0.0.1:8393/", shell=True)

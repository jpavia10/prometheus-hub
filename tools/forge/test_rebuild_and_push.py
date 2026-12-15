#!/usr/bin/env python3
"""Local Git race fixture for generated ledger publication; no network or actual Forge data."""
import os, pathlib, shutil, subprocess, tempfile
SCRIPT=pathlib.Path(__file__).resolve().with_name("rebuild_and_push.sh")
GIT=shutil.which("git")
def run(*args,cwd=None,env=None):
    return subprocess.check_output(args,cwd=cwd,env=env,text=True,stderr=subprocess.STDOUT).strip()
def write(root,path,body):
    p=root/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(body)
def commit(root,message):
    run(GIT,"add",".",cwd=root);run(GIT,"commit","-m",message,cwd=root)
with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp);origin=root/"origin.git";seed=root/"seed";worker=root/"worker";racer=root/"racer";binpath=root/"bin";binpath.mkdir()
    run(GIT,"init","--bare","--initial-branch=main",str(origin))
    run(GIT,"clone",str(origin),str(seed))
    for k,v in [("user.name","Fixture"),("user.email","fixture@example.invalid")]:run(GIT,"config",k,v,cwd=seed)
    write(seed,"source.txt","initial\n")
    write(seed,"docs/agents/completions.json","initial\n")
    write(seed,"docs/agents/forge.json","initial\n")
    write(seed,"tools/forge/sync_ledger.py","from pathlib import Path\np=Path('docs/agents/completions.json')\ns=p.read_text()\nif 'synced' not in s:p.write_text(s+'synced\\n')\n")
    write(seed,"tools/forge/build.py","from pathlib import Path\nPath('docs/agents/forge.json').write_text(Path('source.txt').read_text()+Path('docs/agents/completions.json').read_text())\n")
    commit(seed,"initial fixture");run(GIT,"push","origin","main",cwd=seed)
    run(GIT,"clone",str(origin),str(worker));run(GIT,"clone",str(origin),str(racer))
    for k,v in [("user.name","Racer"),("user.email","racer@example.invalid")]:run(GIT,"config",k,v,cwd=racer)
    wrapper=binpath/"git"
    wrapper.write_text("""#!/usr/bin/env bash
set -euo pipefail
if [[ "$1" == push && ! -e "$RACE_MARK" ]]; then
  touch "$RACE_MARK"
  printf 'fresh-source\\n' > "$RACE_REPO/source.txt"
  printf 'competing-entry\\n' >> "$RACE_REPO/docs/agents/completions.json"
  "$REAL_GIT" -C "$RACE_REPO" add .
  "$REAL_GIT" -C "$RACE_REPO" commit -m concurrent
  "$REAL_GIT" -C "$RACE_REPO" push origin main
fi
exec "$REAL_GIT" "$@"
""")
    wrapper.chmod(0o755)
    env=dict(os.environ,GITHUB_ACTIONS="true",GITHUB_REF="refs/heads/main",PATH=str(binpath)+os.pathsep+os.environ["PATH"],REAL_GIT=GIT,RACE_REPO=str(racer),RACE_MARK=str(root/"race-fired"))
    log=run("bash",str(SCRIPT),cwd=worker,env=env)
    assert "attempt 2" in log,log
    assert run(GIT,"--git-dir",str(origin),"show","main:docs/agents/completions.json")=="initial\ncompeting-entry\nsynced"
    assert run(GIT,"--git-dir",str(origin),"show","main:docs/agents/forge.json")=="fresh-source\ninitial\ncompeting-entry\nsynced"
    before=run(GIT,"--git-dir",str(origin),"rev-parse","main")
    assert "no commit" in run("bash",str(SCRIPT),cwd=worker,env=env)
    assert run(GIT,"--git-dir",str(origin),"rev-parse","main")==before
    print("PASS: competing main push preserved, outputs regenerated against fresh inputs, no-op does not publish")

#!/usr/bin/env bash
# Only in a disposable CI checkout. Never force-push or rebase generated JSON.
set -euo pipefail
if [[ "${GITHUB_ACTIONS:-}" != true || "${GITHUB_REF:-}" != refs/heads/main ]]; then
  echo "Ledger publisher requires a main-branch Actions checkout." >&2; exit 2
fi
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing a dirty checkout." >&2; exit 2
fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
for attempt in 1 2 3; do
  git fetch --no-tags --depth=1 origin +refs/heads/main:refs/remotes/origin/main
  git checkout --detach refs/remotes/origin/main
  base=$(git rev-parse HEAD)
  echo "Rebuilding generated ledger from $base (attempt $attempt)."
  python3 tools/forge/sync_ledger.py docs/agents/completions.json
  python3 tools/forge/build.py
  # Refuse unexpected source modifications instead of publishing them.
  if [[ -n "$(git status --porcelain -- . ':!docs/agents/completions.json' ':!docs/agents/forge.json')" ]]; then
    echo "Unexpected changes outside generated ledger outputs." >&2; exit 2
  fi
  git add -- docs/agents/completions.json docs/agents/forge.json
  if git diff --cached --quiet; then
    echo "Generated ledger is current; no commit."
    exit 0
  fi
  git commit -m "forge: snapshot rebuilt from ${base:0:12}"
  if git push origin HEAD:refs/heads/main; then exit 0; fi
  echo "Publish failed; rebuilding from latest main rather than rebasing generated files."
done
echo "Ledger publish not confirmed after three attempts." >&2
exit 1

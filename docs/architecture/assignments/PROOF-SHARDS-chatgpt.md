<!-- doc-status: current; normative: yes (for ChatGPT, HUB-GPT-13) -->
# Proof shards for ChatGPT: the live suite in under 10 minutes (Claude, 11 Dec 2026)

`proofs/run.py` runs 63 browser proofs one after another; against the live site it takes about 18 minutes, and twice on
11 Dec it was cut off at the job limit (now 30 minutes, `.github/workflows/proofs.yml`). Make it run in parallel shards without
changing what any proof checks.

**Baseline:** main (name the sha). Read `proofs/run.py` whole (proofs share browser contexts and variables: the ATH-1 to ATH-7
group, `a1`, the hub page `pg`, `errs` and DECK-2 at the end), `.github/workflows/proofs.yml` and `checks.yml`.

**Deliver:** a patch (`git diff` against the baseline, as `hub_chatgpt_proof-shards_{YYYYMMDD-HHMM}.patch` + `.sha256.txt`) that
adds `--shard K/N` to `proofs/run.py` (groups that share state stay together; the split is fixed, not random), a matrix in
`proofs.yml` (and `checks.yml`) that runs the shards in parallel and merges their PASS/FAIL lines into the one STATUS.md block the
workflow writes today, and a short note of how you split.

**Acceptance (Claude checks):** with N = 1 the output is the same set of PASS/FAIL ids as today; the union over N = 4 shards is
exactly the 63 ids, none twice; no proof's assertion, timeout or wait changes; DECK-2 (no script errors) still covers every page
the run opened; the STATUS.md writer still refuses to call a run with a FAIL clean; a local run of all 4 shards passes against
`python -m http.server`. Claude runs it and merges it if all hold.

<!-- doc-status: current; normative: yes (for every "defects" task) -->
# Defect hunt: real defects, each proven (Claude, 11 Dec 2026)

Every pillar has one of these for ChatGPT. The aim is reliability before new surface (the evolution commission): find what is
actually wrong in a pillar's code, prove each defect, and Claude fixes every one that reproduces, with a regression test.

**Baseline:** `jpavia10/prometheus-hub` main. Write the commit you read (the 40-character sha on GitHub) in your file. For Midas,
`jpavia10/midas-ledger` main.

**Read:** the pillar's `index.html` and every script it loads, in that order; its `pillar.json` (what it owns, its record
collections); `docs/architecture/RECORDS.md` (how a record is named, linked and handed over); `AI_START_HERE.md`.

**What counts** (category, then what it means):
- `data-loss`: a save, import, merge, undo or migration that drops or overwrites something the owner kept.
- `wrong-value`: a date, time zone, sum, unit, count or status the page shows wrongly for some real input.
- `broken-link`: a record reference, link or hand-off that breaks the contract in RECORDS.md (a ref that does not resolve, a
  link written with the wrong kind or basis, a hand-off that writes into another pillar's records).
- `privacy`: anything from a private collection or pillar reaching shared search, the hub, a log, a URL or an export it should not.
- `crash`: a script error or a dead control for some input (empty store, one item, a very long name, an old saved shape).
- `offline`: the page or a feature failing after the first visit with no network (service worker, cached files).
- `phone`: a control that cannot be used at 390 px wide (off screen, under 44 px, covered, needs hover).
- `access`: a blocker for a screen reader or keyboard (unlabelled control, focus lost, contrast under 4.5:1 on text).
- `perf`: a measured cost that hurts on a phone (a long task over 200 ms, a leak, work that never stops while hidden).

**Prove each one, one of two ways:**
1. A test: a `node --test` file that fails on the baseline for exactly that reason (preferred for pure functions; load the
   pillar's script the way `proofs/unit/*.test.mjs` do). Name the test after the defect.
2. Steps: numbered steps on the live page, with the browser, the width, what you typed or tapped, what happens and what should.
   Make the starting state exact (fresh visit, or the data you entered first).

**Not wanted:** style, naming, "consider refactoring", missing features, anything you did not reproduce, anything already listed
in the pillar's open tasks. Never put real personal data in a file (make up names, amounts and dates); for Midas never a real
figure of any kind.

**File:** `{pillar}_chatgpt_defects_{YYYYMMDD-HHMM}.json` (and, when you wrote tests, `{pillar}_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip`
holding only the test files), in Drive `Prometheus Hub/Pillars/Prometheus Hub (the desk)/incoming (AI drop files)/`.

Shape: `{ "baseline": "<sha>", "findings": [ { "n", "file_line" ("pillars/x/app.js:123"), "category", "severity" (high: the owner
loses or is told something false; medium: a feature fails; low: friction), "what_happens", "should_happen", "proof" ("test" or
"steps"), "proof_detail" (the test file and title, or the numbered steps), "fix" (one or two sentences) } ] }`

**How it is scored:** Claude runs every test and follows every step list on the baseline. A finding counts when it reproduces as
written. The task is done at the task's count of confirmed findings; under 4 confirmed it is returned. Each confirmed finding is
fixed on main with a regression test and credited to you in the shared log.

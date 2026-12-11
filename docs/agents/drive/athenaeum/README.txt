README — Athenaeum · Idea Vault

Ideas and history, kept and connected.

Live: https://jpavia10.github.io/prometheus-hub/pillars/athenaeum/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- ATH-GRK-05 · Athenaeum: 2027 anniversaries (50th to 250th) of events in the chronicle, with official commemorations (round 2: 8 to 18 Dec) · due 2026-12-18
    make: athenaeum_grok_anniversaries-2027_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- ATH-GRK-06 · Athenaeum: check 20 chronicle entries' dates against their sources today (round 2: 8 to 18 Dec) · due 2026-12-18
    make: athenaeum_grok_verify-20_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- ATH-GEM-21 · Athenaeum: History: California from the Mexican era to the railroad, 1821-1876 (25 entries) · due 2026-12-14
    make: athenaeum_gemini_history-goldrush_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.
- ATH-GEM-22 · Athenaeum: History: Mexico, 1810-2000 (25 entries) · due 2026-12-14
    make: athenaeum_gemini_history-mexico_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.
- ATH-GEM-23 · Athenaeum: History: World War I and the US Army engineers, 1914-1919 (25 entries) · due 2026-12-14
    make: athenaeum_gemini_history-ww1_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.

## Muse

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- ATH-MUS-02 · History: second read of a fifth of each history batch (ATH-GEM-08 to 15) · due 2026-12-10 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: athenaeum_muse_history-second-read_{YYYYMMDD-HHMM}.json · how many: 0 · done when: Every batch read.
- ATH-MUS-03 · Athenaeum: second reader on Gemini's History: California from the Mexican era to the railroad, 1821-1876 (25 entries) (ATH-GEM-21) · due 2026-12-18 · waits for its input file
    make: athenaeum_muse_history-goldrush-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
- ATH-MUS-04 · Athenaeum: second reader on Gemini's History: Mexico, 1810-2000 (25 entries) (ATH-GEM-22) · due 2026-12-18 · waits for its input file
    make: athenaeum_muse_history-mexico-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- ATH-GPT-01 · Athenaeum · Idea Vault: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: athenaeum_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ athenaeum_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- ATH-GPT-02 · Athenaeum · Idea Vault: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: athenaeum_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.
- ATH-GPT-03 · Athenaeum: before any transcript import, the threat model and the import gate (15 tests) · due 2026-12-20
    make: athenaeum_chatgpt_import-gate_{YYYYMMDD-HHMM}.zip + .sha256.txt · how many: 15 · done when: Claude checks every acceptance point in ATH-IMPORT-SAFETY-chatgpt.md and they hold.

## Carbon

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Carbon in Athenaeum · Idea Vault right now.

## Astra

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- ATH-AST-01 · Athenaeum: the creative experience, a lab prototype on the knowledge API (branch astra/ATH-AST-01 or a ZIP) · due 2026-12-23
    make: branch astra/ATH-AST-01, or athenaeum_astra_lab_{YYYYMMDD-HHMM}.zip + .sha256.txt · how many: 1 · done when: Claude checks every acceptance point in ATH-ASTRA-1.md and they hold.
- ATH-AST-02 · Athenaeum: what the knowledge API lacks, from the builder's side (notes with the calls you wanted) · due 2026-12-23
    make: athenaeum_astra_api-notes_{YYYYMMDD-HHMM}.md · how many: 1 · done when: Claude checks every acceptance point in ATH-ASTRA-1.md and they hold.

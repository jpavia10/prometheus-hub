README — Athenaeum · Idea Vault

Ideas and history, kept and connected.

Live: https://jpavia10.github.io/prometheus-hub/pillars/athenaeum/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- ATH-GRK-03 · Athenaeum: check 20 chronicle entries' dates against their sources today · due 2026-12-18
    make: athenaeum_grok_verify-20_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- ATH-GRK-04 · Athenaeum: 2027 anniversaries (50th to 250th) of events in the chronicle, with official commemorations · due 2026-12-18
    make: athenaeum_grok_anniversaries-2027_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-07 07:04 UTC · 5 open in this pillar.


- ATH-GEM-19 · History: the Mountain communities (Frazier Park, Lebec, Lake of the Woods, Pine Mountain Club, Fort Tejon), 1850-2025 · due 2026-12-13
    make: athenaeum_gemini_history-mountain_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 entries in the schema exactly.
- ATH-GEM-20 · History: the Philippines under Spain, 1521-1898 · due 2026-12-13
    make: athenaeum_gemini_history-spanish-philippines_{YYYYMMDD-HHMM}.json · how many: 20 · done when: 20 entries in the schema exactly.
- ATH-GEM-21 · Athenaeum: History: California from the Mexican era to the railroad, 1821-1876 (25 entries) · due 2026-12-14
    make: athenaeum_gemini_history-goldrush_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.
- ATH-GEM-22 · Athenaeum: History: Mexico, 1810-2000 (25 entries) · due 2026-12-14
    make: athenaeum_gemini_history-mexico_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.
- ATH-GEM-23 · Athenaeum: History: World War I and the US Army engineers, 1914-1919 (25 entries) · due 2026-12-14
    make: athenaeum_gemini_history-ww1_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.

## Muse

Updated 2026-12-07 07:04 UTC · 3 open in this pillar.


- ATH-MUS-02 · History: second read of a fifth of each history batch (ATH-GEM-08 to 15) · due 2026-12-10 · waits for its input file
    make: athenaeum_muse_history-second-read_{YYYYMMDD-HHMM}.json · how many: 0 · done when: Every batch read.
- ATH-MUS-03 · Athenaeum: second reader on Gemini's History: California from the Mexican era to the railroad, 1821-1876 (25 entries) (ATH-GEM-21) · due 2026-12-18 · waits for its input file
    make: athenaeum_muse_history-goldrush-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.
- ATH-MUS-04 · Athenaeum: second reader on Gemini's History: Mexico, 1810-2000 (25 entries) (ATH-GEM-22) · due 2026-12-18 · waits for its input file
    make: athenaeum_muse_history-mexico-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

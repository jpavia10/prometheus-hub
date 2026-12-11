README — Polis · Civic & Legal Watch

CA & Kern policy tracking, ballot measures, HOA/permit rules & consumer protections.

Live: https://jpavia10.github.io/prometheus-hub/pillars/polis/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- POL-GRK-06 · Polis: Board of Supervisors and Planning Commission items posted in the last 30 days that touch the mountain communities (round 2: 8 to 18 Dec) · due 2026-12-18
    make: polis_grok_agendas-30d_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- POL-GRK-07 · Polis: re-check 12 of the Kern rules Polis shows against the county code today (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: polis_grok_rules-check_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-11 15:26 UTC · 5 open in this pillar.


- POL-GEM-12 · Polis: the Kern County Board of Supervisors' 2027 meetings and how to speak at one · due 2026-12-13
    make: polis_gemini_board-2027_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows from the county's pages.
- POL-GEM-13 · Polis: California laws taking effect 1 Jan 2027 that touch a homeowner, a driver or a parent · due 2026-12-14
    make: polis_gemini_ca-laws-2027_{YYYYMMDD-HHMM}.json · how many: 25 · done when: 25 rows, each from the page that publishes it.
- POL-GEM-14 · Polis: the certified November 2026 results for Kern County and the state measures · due 2026-12-14
    make: polis_gemini_nov-results_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- POL-GEM-15 · Polis: California's consumer laws on auto-renewals, junk fees and cancelling online (AG, statutes) · due 2026-12-14
    make: polis_gemini_junk-fees_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- POL-GEM-11 · Polis: Kern County Board of Supervisors items from Dec 2026 to Jan 2027 that touch the mountain communities · due 2027-01-20
    make: polis_gemini_board-2_{YYYYMMDD-HHMM}.json · how many: 0 · done when: Every item.

## Muse

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- POL-MUS-04 · Polis: Audit '2027 election dates for Kern County voters' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: polis_muse_r9-elections-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- POL-MUS-06 · Polis · Civic & Legal Watch: the signature-experience brief Carbon will build from · due 2026-12-18
    make: polis_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- POL-MUS-05 · Polis: second reader on Gemini's California laws taking effect 1 Jan 2027 that touch a homeowner, a driver or a parent (POL-GEM-13) · due 2026-12-18 · waits for its input file
    make: polis_muse_ca-laws-2027-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- POL-GPT-01 · Polis · Civic & Legal Watch: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: polis_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ polis_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- POL-GPT-02 · Polis · Civic & Legal Watch: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: polis_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Carbon in Polis · Civic & Legal Watch right now.

## Astra

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Astra in Polis · Civic & Legal Watch right now.

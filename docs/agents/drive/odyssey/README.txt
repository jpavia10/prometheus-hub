README — Odyssey · Trips & Away Mode

Trips, and what the house needs while away.

Live: https://jpavia10.github.io/prometheus-hub/pillars/odyssey/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- ODY-GRK-05 · Odyssey: travel advisories and entry changes in the last 30 days for the Philippines, Mexico, the EU and the UK (round 2: 8 to 18 Dec) · due 2026-12-18
    make: odyssey_grok_advisories_{YYYYMMDD-HHMM}.json · how many: 8 · done when: 8 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- ODY-GRK-06 · Odyssey: What changed in 'Entering Europe and the UK on a US passport from 2027' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: odyssey_grok_r9-europe-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-11 15:26 UTC · 4 open in this pillar.


- ODY-GEM-32 · Odyssey: entering the Philippines on a US passport in 2027 · due 2026-12-13
    make: odyssey_gemini_philippines-entry_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows from official pages.
- ODY-GEM-33 · Odyssey: entering Mexico by air on a US passport in 2027 (FMM, customs, duty-free limits) · due 2026-12-14
    make: odyssey_gemini_mexico-entry_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- ODY-GEM-34 · Odyssey: the 10 California State Parks nearest Frazier Park: fees, hours and reservations · due 2026-12-14
    make: odyssey_gemini_state-parks_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it.
- ODY-GEM-35 · Odyssey: away mode: USPS Hold Mail, package holds and Informed Delivery rules · due 2026-12-14
    make: odyssey_gemini_away-mail_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it.

## Muse

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- ODY-MUS-04 · Odyssey: Audit 'National parks in 2027: passes and reservations' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: odyssey_muse_r7-parks27-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- ODY-MUS-06 · Odyssey · Trips & Away Mode: the signature-experience brief Carbon will build from · due 2026-12-18
    make: odyssey_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- ODY-MUS-05 · Odyssey: second reader on Gemini's entering Mexico by air on a US passport in 2027 (FMM, customs, duty-free limits) (ODY-GEM-33) · due 2026-12-18 · waits for its input file
    make: odyssey_muse_mexico-entry-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- ODY-GPT-01 · Odyssey · Trips & Away Mode: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: odyssey_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ odyssey_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- ODY-GPT-02 · Odyssey · Trips & Away Mode: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: odyssey_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Carbon in Odyssey · Trips & Away Mode right now.

## Astra

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Astra in Odyssey · Trips & Away Mode right now.

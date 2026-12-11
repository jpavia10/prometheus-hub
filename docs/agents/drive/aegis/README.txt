README — Aegis · Insurance & Cover

Insurance: every policy, what it costs and when it renews, claims, warranties, and whether the cover is enough.

Live: https://jpavia10.github.io/prometheus-hub/pillars/aegis/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live · PRIVATE: made-up data or public research only

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- AEG-GRK-03 · Aegis: California Department of Insurance news in the last 30 days: rate filings, FAIR Plan and the Sustainable Insurance Strategy (round 2: 8 to 18 Dec) · due 2026-12-18
    make: aegis_grok_cdi-news_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- AEG-GRK-04 · Aegis: What changed in 'The California FAIR Plan' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: aegis_grok_r9-fair-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-11 15:26 UTC · 5 open in this pillar.


- AEG-GEM-07 · Aegis: the 'Safer from Wildfires' discounts and the steps that earn them · due 2026-12-13
    make: aegis_gemini_wildfire-discounts_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows from the Department of Insurance.
- AEG-GEM-08 · Aegis: motorcycle insurance in California (the MT-07) · due 2026-12-13
    make: aegis_gemini_motorcycle_{YYYYMMDD-HHMM}.json · how many: 6 · done when: 6 rows from the DMV and CDI.
- AEG-GEM-09 · Aegis: Covered California 2027: open enrollment dates, the metal tiers and out-of-pocket maximums · due 2026-12-14
    make: aegis_gemini_covered-ca_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- AEG-GEM-10 · Aegis: umbrella insurance in California: what it covers and the usual underlying limits (CDI, III) · due 2026-12-14
    make: aegis_gemini_umbrella_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it.
- AEG-GEM-11 · Aegis: life insurance in California: term vs whole, the free-look period and the CDI's consumer guide · due 2026-12-14
    make: aegis_gemini_life_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it.

## Muse

Updated 2026-12-11 15:26 UTC · 3 open in this pillar.


- AEG-MUS-02 · Aegis: Audit 'Earthquake insurance (CEA)' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: aegis_muse_r9-quake-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- AEG-MUS-01 · Aegis: second reader on Gemini's California homeowners insurance facts · due 2026-12-12 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: aegis_muse_ca-homeowners-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 12 rows read against their pages.
- AEG-MUS-03 · Aegis: second reader on Gemini's Covered California 2027: open enrollment dates, the metal tiers and out-of-pocket maximums (AEG-GEM-09) · due 2026-12-18 · waits for its input file
    make: aegis_muse_covered-ca-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 15:26 UTC · 2 open in this pillar.


- AEG-GPT-01 · Aegis · Insurance & Cover: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: aegis_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ aegis_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- AEG-GPT-02 · Aegis · Insurance & Cover: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: aegis_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Carbon in Aegis · Insurance & Cover right now.

## Astra

Updated 2026-12-11 15:26 UTC · 0 open in this pillar.


No homework for Astra in Aegis · Insurance & Cover right now.

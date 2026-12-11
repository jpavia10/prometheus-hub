README — Aether · Atmospheric & Field Lab

Weather, wildfire/AQI, solar & lunar ephemeris, and mountain pass readiness.

Live: https://jpavia10.github.io/prometheus-hub/pillars/aether/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 22:08 UTC · 2 open in this pillar.


- AET-GRK-06 · Aether: I-5 Grapevine closures and SCE shut-offs in the last 30 days for the record (round 2: 8 to 18 Dec) · due 2026-12-18
    make: aether_grok_closures-30d_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- AET-GRK-07 · Aether: the 12 sensors Aether reads: live or offline today, and their last reading time (round 2: 8 to 18 Dec) · due 2026-12-18
    make: aether_grok_sensors_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-11 22:08 UTC · 3 open in this pillar.


- AET-GEM-22 · Aether: snow at Frazier Park by month (NOAA normals and records) · due 2026-12-13
    make: aether_gemini_snow-normals_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 months from one named station.
- AET-GEM-26 · Aether: NOAA climate normals (1991-2020) for the station nearest Frazier Park: temperature, snow, freeze dates · due 2026-12-18
    make: aether_gemini_normals_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- AET-GEM-27 · Aether: lightning and summer thunderstorms in the Kern mountains: NWS safety guidance and the monsoon season · due 2026-12-18
    make: aether_gemini_lightning_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from the page that publishes it (fewer true rows beat filler).

## Muse

Updated 2026-12-11 22:08 UTC · 3 open in this pillar.


- AET-MUS-05 · Aether: Audit 'Snow at the nearest stations, winter by winter' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: aether_muse_r7-snow-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- AET-MUS-07 · Aether · Atmospheric & Field Lab: the signature-experience brief Carbon will build from · due 2026-12-18 · DELIVERED 2026-12-11, waiting for its check (do not redo)
    make: aether_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- AET-MUS-06 · Aether: second reader on Gemini's wind at Tejon Pass: NWS wind advisory criteria for the I-5 corridor and the windiest months on record (AET-GEM-23) · due 2026-12-18 · DELIVERED 2026-12-11, waiting for its check (do not redo)
    make: aether_muse_wind-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 22:08 UTC · 2 open in this pillar.


- AET-GPT-01 · Aether · Atmospheric & Field Lab: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: aether_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ aether_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- AET-GPT-02 · Aether · Atmospheric & Field Lab: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: aether_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 22:08 UTC · 0 open in this pillar.


No homework for Carbon in Aether · Atmospheric & Field Lab right now.

## Astra

Updated 2026-12-11 22:08 UTC · 0 open in this pillar.


No homework for Astra in Aether · Atmospheric & Field Lab right now.

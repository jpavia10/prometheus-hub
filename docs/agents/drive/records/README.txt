README — Records · Paper Killer

Paper turned into findable records.

Live: https://jpavia10.github.io/prometheus-hub/pillars/records/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-11 22:08 UTC · 2 open in this pillar.


- REC-GRK-06 · Records: DMV, IRS and State Department notices in the last 30 days that change a renewal or filing step Records shows (round 2: 8 to 18 Dec) · due 2026-12-18
    make: records_grok_changes_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- REC-GRK-07 · Records: What changed in 'California DMV renewal rules' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: records_grok_r6-dmv-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-11 22:08 UTC · 3 open in this pillar.


- REC-GEM-19 · Records: ordering California birth, marriage and death certificates: CDPH and the Kern County Recorder (fees, forms, sworn statement) · due 2026-12-18
    make: records_gemini_vital-records_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- REC-GEM-20 · Records: transferring a vehicle title in California (REG 227, REG 262, fees, the 10-day notice) · due 2026-12-18
    make: records_gemini_title-transfer_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).
- REC-GEM-21 · Records: how long to keep tax and house records (IRS and California FTB) · due 2026-12-18
    make: records_gemini_keep-records_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it (fewer true rows beat filler).

## Muse

Updated 2026-12-11 22:08 UTC · 3 open in this pillar.


- REC-MUS-04 · Records: Audit 'Passport renewal rules' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: records_muse_r7-passport-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- REC-MUS-06 · Records · Paper Killer: the signature-experience brief Carbon will build from · due 2026-12-18 · DELIVERED 2026-12-11, waiting for its check (do not redo)
    make: records_muse_signature-brief_{YYYYMMDD-HHMM}.md · how many: 1 · done when: A brief Claude can hand to Carbon without a question.
- REC-MUS-05 · Records: second reader on Gemini's California REAL ID in 2027: the documents DMV accepts (REC-GEM-13) · due 2026-12-18 · DELIVERED 2026-12-11, waiting for its check (do not redo)
    make: records_muse_real-id-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

## ChatGPT

Updated 2026-12-11 22:08 UTC · 2 open in this pillar.


- REC-GPT-01 · Records · Paper Killer: find real defects in its code, each one proven (6 confirmed) · due 2026-12-18
    make: records_chatgpt_defects_{YYYYMMDD-HHMM}.json (+ records_chatgpt_defects-tests_{YYYYMMDD-HHMM}.zip when you wrote tests) · how many: 6 · done when: 6 findings that Claude reproduces on the baseline you name.
- REC-GPT-02 · Records · Paper Killer: phone walk-through, 10 findings with exact steps · due 2026-12-18
    make: records_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 findings, 6 of them reproduced by Claude at 390 px.

## Carbon

Updated 2026-12-11 22:08 UTC · 0 open in this pillar.


No homework for Carbon in Records · Paper Killer right now.

## Astra

Updated 2026-12-11 22:08 UTC · 0 open in this pillar.


No homework for Astra in Records · Paper Killer right now.

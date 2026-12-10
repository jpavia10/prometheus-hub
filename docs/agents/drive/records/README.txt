README — Records · Paper Killer

Paper turned into findable records.

Live: https://jpavia10.github.io/prometheus-hub/pillars/records/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-10 15:59 UTC · 2 open in this pillar.


- REC-GRK-06 · Records: DMV, IRS and State Department notices in the last 30 days that change a renewal or filing step Records shows (round 2: 8 to 18 Dec) · due 2026-12-18
    make: records_grok_changes_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).
- REC-GRK-07 · Records: What changed in 'California DMV renewal rules' against today's pages (round 2: the rows you did not read on 7 Dec) · due 2026-12-18
    make: records_grok_r6-dmv-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.

## Gemini

Updated 2026-12-10 15:59 UTC · 3 open in this pillar.


- REC-GEM-16 · Records: renewing a US passport in 2027: by mail (DS-82), online, fees and processing times (travel.state.gov) · due 2026-12-17
    make: records_gemini_passport_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- REC-GEM-17 · Records: smog check and registration for the 2025 Sorento Hybrid and the 2021 MT-07 (DMV and BAR) · due 2026-12-17
    make: records_gemini_smog-registration_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- REC-GEM-18 · Records: Kern County property tax for a homeowner: the homeowners' exemption (BOE-266), supplemental bills, installments and the Prop 19 transfer rules · due 2026-12-17
    make: records_gemini_property-tax_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.

## Muse

Updated 2026-12-10 15:59 UTC · 2 open in this pillar.


- REC-MUS-04 · Records: Audit 'Passport renewal rules' against today's pages · due 2026-12-14 · DELIVERED 2026-12-08, waiting for its check (do not redo)
    make: records_muse_r7-passport-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- REC-MUS-05 · Records: second reader on Gemini's California REAL ID in 2027: the documents DMV accepts (REC-GEM-13) · due 2026-12-18 · waits for its input file
    make: records_muse_real-id-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

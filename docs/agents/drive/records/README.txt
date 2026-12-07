README — Records · Paper Killer

Paper turned into findable records.

Live: https://jpavia10.github.io/prometheus-hub/pillars/records/ · Code and rules: https://github.com/jpavia10/prometheus-hub · State: live

Rules for every pillar: https://github.com/jpavia10/prometheus-hub/blob/main/AI_START_HERE.md. Save what you make in this folder's 'incoming (AI drop files)' under the exact name your task gives. Each AI's section below lists its homework here; the full instructions for each task are in that AI's own doc 'Prometheus Hub/{AI folder}/HOMEWORK — {Name} (every pillar)'.

## Grok

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- REC-GRK-04 · Records: What changed in 'California DMV renewal rules' against today's pages · due 2026-12-18
    make: records_grok_r6-dmv-check_{YYYYMMDD-HHMM}.md · how many: 12 · done when: 12 rows read against their pages today.
- REC-GRK-05 · Records: DMV, IRS and State Department notices in the last 30 days that change a renewal or filing step Records shows · due 2026-12-18
    make: records_grok_changes_{YYYYMMDD-HHMM}.json · how many: 10 · done when: 10 rows, each from a page or an official account you opened today (or fewer, with 'none found' and where you looked).

## Gemini

Updated 2026-12-07 07:04 UTC · 3 open in this pillar.


- REC-GEM-13 · Records: California REAL ID in 2027: the documents DMV accepts · due 2026-12-14
    make: records_gemini_real-id_{YYYYMMDD-HHMM}.json · how many: 15 · done when: 15 rows, each from the page that publishes it.
- REC-GEM-14 · Records: Social Security: replacement card, the my Social Security account and the earnings record · due 2026-12-14
    make: records_gemini_ssa_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.
- REC-GEM-15 · Records: Kern County Recorder: copies of deeds and recorded documents, fees for 2026 · due 2026-12-14
    make: records_gemini_kern-recorder_{YYYYMMDD-HHMM}.json · how many: 12 · done when: 12 rows, each from the page that publishes it.

## Muse

Updated 2026-12-07 07:04 UTC · 2 open in this pillar.


- REC-MUS-04 · Records: Audit 'Passport renewal rules' against today's pages · due 2026-12-14
    make: records_muse_r7-passport-check_{YYYYMMDD-HHMM}.md · how many: 15 · done when: 15 rows read against their pages today.
- REC-MUS-05 · Records: second reader on Gemini's California REAL ID in 2027: the documents DMV accepts (REC-GEM-13) · due 2026-12-18 · waits for its input file
    make: records_muse_real-id-check_{YYYYMMDD-HHMM}.md · how many: None · done when: 10 rows read against their pages.

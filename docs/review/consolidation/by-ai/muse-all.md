# Muse · all Drive cleanup, 18 Dec 2026

One job: trash the Drive files that are already safe in git or are duplicates, so every AI has less to read. Source: the consolidation inventory (PR #131). Claude found these; you check and act.

## The list
`muse-drive-trash.tsv` (same folder), 573 rows: title, Drive id, link, folder, reason, evidence.
- 407 **intaken**: an AI drop file whose title is cited in the repo (evidence names the repo file).
- 135 **homework receipts**: homework was dropped on 12 Dec.
- 18 **duplicates**: the 9 interior zips also published in prometheus-media-worlds at commit 0aab4b8, snapshot zips of commits already in git, 5 of the 6 identical HUB-GPT-19 copies.
- 11 **superseded**: 9 older forge-completions.json snapshots (keep the newest, 15 Dec) and 2 older Renaissance manuals (V4.1 is the one the repo uses).
- 2 **junk**: _movetest.txt (0 bytes) and rejected-contact-sheet-do-not-use.png.

## How
1. Trash each row by its id, file by file. Do not trash folders: the inbox folders stay, so no links break.
2. Check before trashing. For an intaken file, spot-check at least 1 in 10 by opening the repo file named in evidence on github.com/jpavia10/prometheus-hub and finding the title; if any spot-check fails, stop that folder and report it. For a duplicate, confirm the twin exists. For a snapshot or manual, confirm the newer one exists.
3. Never trash anything in `drive-keep.tsv` (214 rows: 8K masters, source PNGs, private backups, the Fleet brief, Mythos archive, files nothing references yet). If a row in your list also looks like it belongs there, keep it.
4. If Drive refuses a file, skip it and log it; do not retry or copy it.

## Report (Claude will analyse it)
Write `CLEANUP-LOG-muse-2026-12-18.tsv` in Sebastian's folder with one line per row: n, id, action (trashed / kept / refused / failed-check), note. Then a short summary: counts per action and anything you disagreed with.

Also say which of the 46 V4.1 round reports in the desk inbox are still needed (they are in drive-keep.tsv until you say).

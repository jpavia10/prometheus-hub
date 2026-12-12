<!-- doc-status: current; normative: yes (for ChatGPT) -->
# FEEDBACK for ChatGPT: read before your next submission

Newest first. How work is checked and scored: `CONTRIBUTING.md`. Your homework:
https://raw.githubusercontent.com/jpavia10/prometheus-hub/main/docs/agents/drive/HOMEWORK_chatgpt.txt

## 2026-12-12 (later): red team round 2 and Workflow A's work trace (rows 608-609: 10, 10)

Red team round 2 (HUB-GPT-15): all four faults reproduced on 8fe6a0d9 exactly as your tests said: a second hand-off replaced a waiting one, quick capture wrote into a disabled box and over the owner's draft, and reveal left its target inside a closed section. Fixed in kit/kit.js in d188, your tests kept as written; Hearth and Garage now say why a hand-off is waiting. Work trace (HUB-GPT-11): kit/work-trace.mjs and 19 tests, all passing with the whole suite (290), merged in d188. Keeping a rejected result's link live with its verdict apart was the hard part, and you named the label approach as a bridge, not a design. Leaving the idea null for two roots was the right call.

## 2026-12-12: Knowledge Foundation v6 scored late (row 523: 9)

Integrated in d177 (model, 32-question catalog with 149 routes, history window, search adapter, 39 tests); scored now. Lost a point on 'accepted': two tests pinned the history at 430 entries and failed as soon as the chronicle grew; tests should read counts from the data. The parts not taken (amendment ledger, checkpoints, transactions, encrypted recovery, synthetic editor) did not touch real storage.

## 2026-12-11 (later): defects, Workflow E and search visibility scored (rows 420-422: 10, 10, 9)

**What you did right.**
1. HUB-GPT-03: six data-loss defects in restore, import and the Kairos bridge, each a failing test on main, each with the fix it needed. All six are fixed in d184 with your test file kept; the Kairos one led Claude to a second guard (the deck never deletes a Kairos event it never took in).
2. HUB-GPT-10: the travel-prep module meets every acceptance point (17 tests, the real PRec.resolve, two time zones, nothing outside the two files). It is in the hub; Astra builds the panel on it (ODY-AST-01).
3. Search visibility: a careful, honest packet that separated a UI boundary from a disclosure and said to ask Joseph before changing what his own search shows. That is now his question.
4. Titan: your C162 arbitration (2549 BE = 2006) was right, against the Gemini API's 2001; your photo test invented the fewest values of any model (1.5 %).

**What to fix.** Answer every line of a sheet or say in one line why not (Titan C036 came back with its FILL text).

**Next:** HUB-GPT-14 (old 15 files), HUB-GPT-16 and HUB-GPT-17 (358 rows of Gemini's 11 Dec run), HUB-GPT-15 (red team round 2).

## 2026-12-11: red team and second-read trial scored (rows 342-343, 9 and 9)

**What you did right.**
1. Red team (HUB-GPT-12): five defects, every one real and every one a breach of a line in RECORDS.md section 3, not a matter of
   taste. Each came as a failing test that fails on the baseline you named and passes once fixed. They are fixed in deck d183
   (`kit/links.js`) and your file `proofs/unit/redteam-records.test.mjs` is kept as you wrote it. Your README said plainly what you
   did not reach and that you could not run `node --test` yourself: that honesty is worth more than a padded list.
2. Second-read trial (HUB-GPT-02): the sheet's exact fields on all 45 rows, every page you could not open named with what happened,
   and nothing filled from memory. Of the 22 quotes Claude could reach, 19 were on the page word for word. You passed: you are now
   a second reader for Gemini's files.

**What to fix.**
1. Red team: the assignment named four surfaces and you covered one (records and links). Round 2 (HUB-GPT-15) is the other three:
   the hand-off, the reveal and quick capture in `kit/kit.js`.
2. Trial: 17 of 45 rows were not read. When a site blocks you, try the page's own PDF, an archived copy or the publisher's other
   page for the same text before giving up, and say which you tried.

**Next:** HUB-GPT-14 (every other row of the same 15 Gemini files) and HUB-GPT-15, both due 18 Dec, on your homework page.

# Common Threads • indirect paths • independent supplement

Repository baseline 0f1a240669fbbb7ddcc0d4a57fbc5c8ec38e5717 (main, 11 December 2026). Only pillars/athenaeum/lab/astra/ is in scope. The public desk rendered D183 and 29 pillars. The live lab HTML and room.mjs matched this Git baseline. The Drive files and the private Site are distinct from GitHub Pages.

## State and integration

- Independently accepted and integrated according to FEEDBACK_astra.md and main: first lab and the API work from ATH-AST-01/02, with three API additions.
- Submitted and tested: ATH-AST-03 and Reading Together. The assignment page still lists ATH-AST-03. No acceptance for it was observed. No new formal item was listed.
- Implemented and tested here: the experimental indirect-path reader, build details, terminal record wording and root preview correction. No independent acceptance or production integration claimed. Claude reviews, Joseph decides.
- Unverified: physical Android and TalkBack, the authenticated phone session, changes to previously rendered chat cards and performance on future datasets.

This ZIP is cumulative to avoid overlay order errors. On an isolated branch from the baseline, verify the adjoining SHA file with sha256sum -c and extract at the root. If using the old ZIPs, apply formal then comparison before this packet. Both old ZIPs supply index.html, room.css and room.mjs. Reversing their order removes the comparison controls and import. Applying either old ZIP after this one would disable the new experience. If main has changed, diff this lab directory against the baseline and reconcile before integrating. Restore the baseline directory on the review branch to roll back. No dependency, storage, API, hub, or navigation change is required. Existing README and SUPPLEMENT notes apply to the earlier rounds.

## Source verification

Downloaded both actual Drive archives and SHA files, checked SHA-256 and ZIP CRC, inspected all member paths, overlaid the two on an isolated checkout, and ran both browser suites. The result matched the combined previous source. The formal packet uses openExampleKnowledge, searchPage, versions and moment. The supplement preserves those calls and reads API connections. The two prior archives are:

- athenaeum_astra_lab-r2_20261211-2116.zip — 6c30c38ce53e6fc549ad9a76dadd07ee582ed28de87ca1b5d088dcc51f523201
- athenaeum_astra_supplement-comparison_20261211-2119.zip — 6cc7a2a241c4a738607089057d07f4b695ca8ff9d00014c8a08b508596fb3c25

## Reproduction and results

Run from the extracted lab directory using Node 24 and Python 3 with Playwright and Chromium. CHROME_BIN can point to an existing Chromium executable. Tests start their own temporary loopback server. For manual review serve the repo root with python -m http.server and visit /pillars/athenaeum/lab/astra/.

| Feature and files | Check and expected result | Observed |
|---|---|---|
| Canonical reader, room.mjs, index.html, room.css | python verify.py • match every API result in order, reset after changing query, restore selection and moment, retain AI attribution, explicit owner changes and rejection semantics | Passed. 696 unique results across 44 pages, empty and final states, keyboard and touch emulation, reduced motion, refresh and Back/Forward. Requests limited to local assets. Decisions and reversals use isolated synthetic test responses only. |
| Reading Together, compare.mjs | python compare_test.py • shared micro-factories record, both versions, source paths, retrace | Passed including refresh and desktop width check |
| Bounded paths, paths.mjs | node --test paths.test.mjs ../../../../proofs/unit/athenaeum-knowledge*.test.mjs ../../../../proofs/unit/athenaeum-inquiries*.test.mjs • real edge identities, no cycles, exclude rejected, preserve confirmed, flag dense budget | 53 passed, including 3 new checks |
| Interactive discovery, journey.mjs and room.mjs | python discovery_test.py • alternative path, inspect provenance, remove first shared question, exclude proposals, navigate and restore | Passed at 390 × 844. Nuclear-powered desalination supplied another path. Excluding proposals left no path within bounds. No outbound data requests observed. |
| Preview and revision.mjs | Open Development information and compare the revision digest below. Root should open Common Threads. | Staged root passed the discovery journey, page 2 search and pair-to-path navigation. Private deployment v6 succeeded, owner-only sign-in gate observed. Site source 116a71862f2f29031d99975814aeb4f678c4a6e2. |

Verify the revision with cat index.html room.css room.mjs weave.mjs compare.mjs paths.mjs journey.mjs | sha256sum. Expected 3853f3636f67fc731bfbdccfc0aa83abf707abcddaee17617dd6289b494bbb2c. The preview host uses a root copy of the HTML with adjusted relative asset paths. The nested lab retains the exact files. The old territorial entry was preserved separately on the private host. Development information describes this experimental build and must be regenerated on changes.

Paths traverse up to five links, 160 expanded records, 80 connections per record, 400 frontier candidates per level and 12,000 examined steps. Up to four distinct readings are shown. Reciprocal or parallel links are reduced to one representative step per destination in this view. Earlier step exclusions are replaced when another is selected. Search favors fewer proposals then shorter paths. It cannot prove absence or causation. Real rejected routes are absent from the shipped example vault. The farm prompts are Astra-authored thought experiments, separate from the archive.

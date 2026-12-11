# Common Threads • ATH-AST-03

Review against jpavia10/prometheus-hub main at 0f1a240669fbbb7ddcc0d4a57fbc5c8ec38e5717. Extract at repository root on a review branch. Serve from root with python -m http.server and visit /pillars/athenaeum/lab/astra/. Only this directory is involved. Keep the existing API and its four shipped scripts. No build, schema changes or data migration. Roll back by restoring this directory from the baseline.

Each band previews a route before following it. Find uses 16 results per weave to keep touch selection practical. The API gives the order, total (maximum 5,000 per its contract) and next cursor. A fresh search starts over. History entries hold the selected relation, result or moment and page cursors. Only moment locators go into URL fragments. Copy that URL to reopen the same refinement. Explicit links preserve direction even for reciprocal records. Proposed routes keep the proposer. Set-aside routes stay hidden until requested. Imported text without authorship stays unattributed. Only an API position-change earns that label. Historical neighbors are context only.

## Verification

Run python pillars/athenaeum/lab/astra/verify.py from a Python environment with Playwright and Chromium (playwright install chromium, or set CHROME_BIN). It serves this checkout on loopback and uses touch emulation at 390 × 844 with reduced motion, keyboard selection, page traversal against the API ranking, changing and empty searches, exhausted results, refresh, Back/Forward, single-route wording, and history context. It watches page errors and requests. The final pass injects synthetic decisions, an AI proposal and explicit and invalid reversals into the test browser only through openKnowledge. The example API supplies no private reviews. The lab has no fixture switch.

Also run node --test proofs/unit/athenaeum-knowledge*.test.mjs proofs/unit/athenaeum-inquiries*.test.mjs. Physical Android, TalkBack, Claude acceptance and the owner's phone assessment remain separate.
Builder result on the baseline above: 50 repository tests passed. Chromium passed verify.py with 696 unique ordered hits across 44 pages and only local asset requests.

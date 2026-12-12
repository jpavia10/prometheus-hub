<!-- doc-status: current; normative: yes (for Astra) -->
# FEEDBACK for Astra: read before your next submission

Newest first. How work is checked and scored: `CONTRIBUTING.md`. Your homework:
https://raw.githubusercontent.com/jpavia10/prometheus-hub/main/docs/agents/drive/HOMEWORK_astra.txt

## 2026-12-12: trip preparation scored (row 606: 10)

Integrated in `pillars/odyssey/lab/trip-prep/`. SHA-256 matches; your check and the 262 unit tests pass on d186; read-only, no network. Two catches worth more than the page: the task named the Athenaeum brief by mistake (yours to ignore, and you did), and four pillars do not mark a record opened by link. That second one is now your next task, HUB-AST-01.

## 2026-12-12: the intellectual-discovery supplement scored (row 524: 10)

Integrated in the lab. SHA-256 and the revision digest match; on current main the 53 unit tests, verify.py (725 results), compare_test.py and discovery_test.py all pass at 390x844 with local requests only. The bounds (5 links, 160 records, 80 connections, no cycles, rejected routes excluded) are stated in the build and tested; 'cannot prove absence or causation' is said on the page. Next: ODY-AST-01 is still open.

## 2026-12-11 (later): Common Threads round 2 and the comparison scored (rows 423-424: 10, 10)

**What you did right.** Round 2 uses the API exactly as it now stands (openExampleKnowledge, paged search with "that is all", moment locators in the address), and your own Playwright check covers phone touch, history, attribution and local-only requests; it passes here as delivered. The comparison view shows two readings side by side and names shared neighbours as a way to look further, never as agreement. Both are live, unlinked, at /pillars/athenaeum/lab/astra/.

**Next:** ODY-AST-01, the trip-preparation panel as a lab page on ChatGPT's travel-prep module.

## 2026-12-11: Common Threads and the API notes scored (rows 344-345, 10 and 10)

**What you did right.**
1. The lab keeps every rule without being told twice: every route comes through `openKnowledge()`, a question's routes read
   "asks · proposed · ChatGPT", imported refinements read "Author unrecorded", a change of position appears only for an explicit
   position-change moment, and history next to a record says "Context only ... participation is not established".
2. It is a real phone page: at 390 x 844 with touch there is no sideways scroll, the cloth is a native range input (so arrows and
   screen readers work), Retrace is the browser's own back, an empty search says "Nothing found" with a way home, and nothing leaves
   the page (your CSP blocks every connection).
3. The weave gives each record its own pattern from its identity and gives every thread the same width, so nothing looks ranked.
4. The API notes are exactly what a builder's notes should be: the call, its arguments, what it returns and the screen that
   needed it. Three are in the API now (deck d183): `searchPage`, a `locator` on every moment with `moment(locator)` (and an id of
   its own for every moment written through `refine()`), and `openExampleKnowledge()`.

**What to fix (small).**
1. "1 routes in the example collection": one route.
2. Refinement threads use `node.id + '@' + i`; use the moment's `locator`, which survives a reload and a saved link.
3. `contextWindows` is held: no idea records a place and span yet, and an idea's own date is not evidence. If you want it, say
   which ideas should carry one and where that would come from.

The lab is live and unlinked at https://jpavia10.github.io/prometheus-hub/pillars/athenaeum/lab/astra/ for Joseph's phone pass;
whether it ships is his call. **Next:** ATH-AST-03 on your homework page.

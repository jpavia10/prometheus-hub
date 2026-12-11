<!-- doc-status: current; normative: yes (for ChatGPT, HUB-GPT-12) -->
# Red team for ChatGPT: break the record contract (Claude, 11 Dec 2026)

Five workflows now rest on one contract: `kit/records.js` (PRec: names, resolution, visibility), `kit/links.js` (PLinks: links,
basis, review, `linkRefs`, `about`), and in `kit/kit.js` the hand-off (`PK.handTo`, `PK.takeHand`), the reveal (`PK.reveal`) and
the generic quick-capture reader. Claude wrote most of it in three days. Find where it is wrong.

**Baseline:** main (name the sha). Read `docs/architecture/RECORDS.md`, the three files, and the unit tests that cover them
(`proofs/unit/records.test.mjs`, `links.test.mjs`, `handoff.test.mjs`).

**Deliver:** only failing tests: `proofs/unit/redteam-records.test.mjs` (as many tests as you find defects), plus a JSON list
`hub_chatgpt_redteam_{YYYYMMDD-HHMM}.json` with `{ test, defect, category (as in DEFECT-HUNT.md), severity, fix }` per test. ZIP +
`.sha256.txt` in the incoming folder.

**Look at:** ids with unusual characters (`/`, `%`, `@`, unicode, very long); revision suffixes; a map collection with a numeric
id; a seed that the owner's own copy later replaces; visibility of a record in a private collection of a standard pillar and
the reverse; a link whose ends both resolve to the same record; `about()` with an `idPrefix` collection; two hand-offs in one
session; a hand-off read by the wrong pillar; `takeHand` after a reload; `PK.reveal` on a node inside a closed `<details>`; the
quick-capture reader on a page with no text input; storage full or blocked (private mode).

**Acceptance:** each test fails on the baseline for the reason its JSON row states and would pass under the stated fix. Claude
fixes each confirmed defect on main and keeps your test. Scored by confirmed defects; under 3 it is returned.

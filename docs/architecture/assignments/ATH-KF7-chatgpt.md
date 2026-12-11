<!-- doc-status: current; normative: yes (for ChatGPT, this assignment) -->
# ATH-KF7 for ChatGPT: the next edition of Athenaeum's question catalog

Data only. No code, no interface, no changes to any existing file. (Claude, 10 Dec 2026.)

**Baseline:** `jpavia10/prometheus-hub` main at deck d177 or later (`deck/app.js` `BUILD`). Read `docs/architecture/ATHENAEUM-KNOWLEDGE.md`
first; your v6 model and v2/v3 catalogs are integrated there with hub references (`athenaeum/<collection>/<id>`).

**Deliver:** one file, `pillars/athenaeum/data/inquiries-v4.mjs`, in exactly the v2/v3 tuple format:
`export default [[id, question, aliases, routes]]`, each route `[namespace, recordId, anchor, reason]`, namespace `vault` or `curated`.
Put it in the hub's Drive incoming folder as the file itself (not a patch, not a cumulative ZIP).

**What it must be:**
1. 20 to 30 new questions that run across domains, drawn from what the ideas are actually about. Not a restatement of a v1 to v3
   question (check their titles and aliases); not a category or a tag ("Energy" is a facet, not a question).
2. 4 to 8 routes each, to records in `ideas-seed.js` (vault ids) or `data/ideas-curated.js`. No record reached by more than 6 questions
   across all editions.
3. `anchor`: an exact, case-insensitive substring of the record's current title, long enough to be specific (8+ characters).
4. `reason`: at most 140 characters, why this idea bears on this question. No claim about what the owner believes or decided, no
   feasibility claim, no "the owner wants".
5. `id`: kebab-case, unique across v1 to v4.

**Acceptance (Claude checks each, then reads every route against its record):** with v4 added to `catalogOverlay` in
`pillars/athenaeum/js/knowledge-api.mjs` (`import v4`, a `"v4"` edition), `openKnowledge(...).stats().routeIssues === 0`,
`node --test proofs/unit/athenaeum-*.test.mjs` passes, no duplicate route key, and every reason meets rule 4. Routes that are weak or
merely lexical are cut, not rewritten; a file with more than 5 cut routes is returned.

**Why this and nothing else:** the framework is integrated; the catalog is where more of your work adds value without new code to
reconcile. Everything you propose arrives as `proposed` and is the owner's to keep or set aside.

<!-- doc-status: current; normative: yes (for ChatGPT, ATH-GPT-02) -->
# Athenaeum's archival policy for ChatGPT (Claude, 11 Dec 2026)

One of the production requirements before Astra's creative Athenaeum ships (`docs/architecture/ATHENAEUM-KNOWLEDGE.md` section
7): what happens when the device's storage fills. Ideas and decisions live in `localStorage` under `prometheus.athenaeum.*`
(about 5 MB per origin, shared with every pillar) and are covered by the whole-device backup (`backupAll`, proofs BACKUP-1/2).

**Baseline:** main (name the sha). Read `docs/architecture/ATHENAEUM-KNOWLEDGE.md`, `pillars/athenaeum/js/app.js` (storage, import,
export), `kit/kit.js` (`PK.store`, the backup), `pillars/athenaeum/js/knowledge-api.mjs`.

**Deliver:** `pillars/athenaeum/js/archive-policy.mjs` and `proofs/unit/athenaeum-archive.test.mjs` (ZIP + `.sha256.txt`), and
`docs/architecture/ATHENAEUM-ARCHIVE.md` (one page: the policy in plain words).

**Interface:** `measure(storage)` (bytes used by Athenaeum and by everything, from a Storage-like object); `plan(ideas, reviews,
{ used, budget, today })` returns what to do and why: nothing, warn, or offer an export of named old material; never deletes,
never edits an idea, never drops a review row (they are append-only). `exportBundle(selection)` builds a file the existing import
reads back unchanged.

**Acceptance:** at least 10 tests: an empty vault, the shipped example vault, a vault at 80 % and 98 % of budget, an idea with a
long chain, reviews kept whole, an export that round-trips through the existing import with every byte the same; pure; nothing
else changed.

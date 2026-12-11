<!-- doc-status: current; normative: yes -->
# Athenaeum's knowledge layer

What any Athenaeum experience builds on, the present library and Astra's future one alike (Claude, 10 Dec 2026; from ChatGPT's
Knowledge Foundation v6, reviewed and integrated in deck d177). Code: `pillars/athenaeum/js/knowledge-api.mjs` (the API),
`knowledge.mjs` (the model), `knowledge-inquiries.mjs` + `data/inquiries-v1..v3.mjs` (the question catalog), `kit/knowledge-context.mjs`
(history around a place and time). Tests: `proofs/unit/athenaeum-knowledge*.test.mjs`, `athenaeum-inquiries*.test.mjs`.
The hub-wide record contract it follows: `docs/architecture/RECORDS.md`.

## 1. What it holds and who owns it

| Collection | Reference | Where | Owner | Visibility |
|---|---|---|---|---|
| Ideas (the vault) | `athenaeum/idea/<id>` | `prometheus.athenaeum.ideas` on the device | the owner | private |
| Curated library | `athenaeum/curated/<id>` | `data/ideas-curated.js` (short paraphrases, never message text) | read-only | standard |
| Research packs | `athenaeum/research/<id>` | `data/ideas-realworld.js` (prior art and feasibility, with sources) | read-only | standard |
| World history | `athenaeum/history/<id>` | `data/world-history.json` (canonical, sourced, built by `tools/history/build.py`) | read-only | standard |
| Questions | `athenaeum/inquiry/<id>` | `data/inquiries-v1..v3.mjs` (editorial, proposed by ChatGPT) | read-only | standard |
| Route decisions | `athenaeum/review/<id>` | `prometheus.athenaeum.reviews` on the device, append-only | the owner | private |

The layer stores nothing of its own and keeps no second copy: it reads these and projects them (`openKnowledge`).

## 2. Relations

Every relation has a type, a status and provenance `{ source, actor, basis }`.

- Types: `explicit-link` (the curated library's own links), `prior-art` (a research pack about an idea), `asks`, `about` and
  `applies-principle` (a question route), `refines`, `supports`, `challenges`, `context-for`, `same-as` (two records are one idea).
- Status: `recorded` (stated in the data), `proposed` (an editorial suggestion, here ChatGPT's), `confirmed` or `rejected` (the
  owner's decision).
- An association is not evidence. A question route says an idea bears on a question, nothing more; similar ideas (`related()`) are
  suggestions and never become relations by themselves; `same-as` applies only with the owner's approval.

## 3. Decisions on routes

- The owner keeps a route (`confirmed`), sets it aside (`rejected`) or returns it to `proposed`. Each is a new row in `reviews`; no
  row is edited or deleted, so an undo is a later decision and the full history stays.
- A decision applies only from the status it was made against (a stale or repeated one is kept as history, with the reason).
- Each row records the idea's title when it was made. If the title has changed since, the decision is kept as history and the
  route returns to `proposed` until reviewed again (the evidence it was made against no longer reads the same).
- A set-aside route is left out of discovery and connections and stays on record (`connections(ref, { includeRejected: true })`).
- "Owner" means a decision made in Athenaeum on this device. It is not authentication; there is one user per device.

## 4. Versions of an idea

`versions(ref)` is the idea's origin and every refinement after it, in order, each with its date and who made it where recorded.
A later refinement is a refinement: nothing infers that the owner changed his mind, and the original is never overwritten.

**Who wrote it** (since 11 Dec 2026). Every idea and refinement written from now on says who wrote it in `by`: `owner` (refinements
made before said `you`, read the same), or a named AI, `ai:<agent>[:<model>]` (for example `ai:astra` or `ai:gemini-api:<model>`).
An AI's idea keeps `origin: "ai"` and Athenaeum shows it as "Proposed by <AI>", and on its page "not by you"; an AI's refinement is
labelled with its name. Nothing written by an AI is ever shown as the owner's. Before this, an idea with no source read as "Typed by
you" whoever wrote it.

**A change of mind** is its own kind: a chain entry with `kind: "position-change"` (optionally `supersedes: "origin"` or
`"chain[N]"`), which `versions()` reports as `type: "position-change"`. Only the owner records one (the refine form's "This changes my
mind"); the same mark from anyone else reads as a refinement. What was thought before stays exactly as it was kept.

## 5. The API

`openKnowledge({ vault, curated, history, research, reviews })` returns (nothing in it stores; the three write calls only shape a row):

| Call | Returns |
|---|---|
| `stats()` | nodes, relations, ideas, questions, routes, routes no longer pointing at a real record, decisions |
| `get(ref)` | `{ id, collection, sourceId, title, record }` |
| `search(q, { limit, include })` | ranked records by recorded fields and question routes; dates and categories never decide identity |
| `searchPage(q, { limit, include, cursor })` | `{ hits, total, nextCursor }`: the same ranking a page at a time; `nextCursor` is null once exhausted; order fixed for one snapshot (Astra, ATH-AST-02) |
| `connections(ref, { includeRejected })` | every relation touching a record, with type, status and provenance |
| `related(ref, { limit })` | unlinked ideas sharing tags or rare terms (suggestions) |
| `versions(ref)` | origin and refinements, each with a `locator` (`<ref>#origin`, `#chain[N]`: a chain is only appended to, so N stays) and, when written through `refine()`, its own `id` |
| `moment(locator)` | one moment by `<ref>#origin`, `#chain[N]` or `#<moment id>`, or null (Astra, ATH-AST-02) |
| `questions()` | each question with its routes: relation id, idea, reason, proposer, effective status |
| `facets()` | recorded tags and themes as ways in |
| `historyFor({ regions, from, to, includeWorld, limit })` | canonical history entries around a place and span (nearness is not participation) |
| `reviews()` | every decision, applied or kept as history, with why |
| `review(relationId, status, reason)` | the row to append; the app stores it (`S.add("reviews", row)`) |
| `capture(fields, { by })` | a new idea, checked and shaped (title, body, tags, why, status); the app stores it (`S.add("ideas", row)`) |
| `refine(ref, text, { by, kind, supersedes })` | `{ idea, entry }`: a refinement, or the owner's change of position, for the app to append to that idea's chain |

`openExampleKnowledge()` opens the same surface on the shipped example data only (`ideas-seed.js`, `data/ideas-curated.js`,
`data/world-history.js`, `data/ideas-realworld.js`, loaded as scripts first), so a prototype never binds a person's vault by accident.
Astra's fourth ask, `contextWindows(ideaRef)` (a documented place and span for an idea), waits for recorded data: no idea records a
setting yet, and an idea's own date is not historical evidence, so the API offers nothing it would have to guess.

## 6. Storage, recovery, privacy

Ideas and decisions live in the device's storage under `prometheus.athenaeum.*` and are covered by the whole-device backup and its
verified restore (`backupAll`, proofs BACKUP-1 and BACKUP-2). No new storage engine is added. Ideas and decisions are private: they
never go into a repository file, a fixture, a log, a screenshot or an AI context packet without the owner's say. The shipped
`ideas-seed.js` is example notes only, so a developer (Astra included) works against real structure with no private text.

## 7. For Astra: what is ready and what is not

Ready for a creative implementation: stable identities that resolve across the hub; one relationship model with provenance and the
owner's decisions; one discovery interface (search, questions, facets, connections, related, history); version history; a safe
decision operation (append-only, stale-checked, drift-aware); a working development setup (the app runs from `python -m http.server`,
the example vault holds no private text, unit tests run with `node --test`); the privacy boundary above; since 11 Dec 2026, writing
through the API with who wrote it (`capture`, `refine`) and an explicit change of position (section 4). Nothing small remains before
a creative build starts.

Needed before a production release, separately: an archival policy for when the device's storage fills (the vault is small today);
an independent security review before private transcripts are ever imported; real-phone testing of the finished experience.

## 8. What was taken from Knowledge Foundation v6

| v6 component | Decision | Why |
|---|---|---|
| `knowledge.mjs` (model) | taken | lossless projection, honest provenance, strict owner-decision rules; identities switched to hub references |
| `knowledge-inquiries.mjs`, `inquiries-v1..v3` | taken | 32 meaningful questions, 149 routes, each anchored to a record title and dropped (not guessed) when the title changes |
| `knowledge-reader.mjs` | kept, thinned | its search adapter (deep links into the present app) now composes the catalog through the API's `catalogOverlay`: one composition |
| `kit/knowledge-context.mjs` | taken | stricter, validated history window; Kin keeps `kit/history.js` unchanged |
| relation-review events with evidence snapshots | idea taken, rebuilt | as an append-only `reviews` collection on real storage, with a title snapshot |
| amendment ledger, repository checkpoints, transactions, encrypted recovery | not taken | not connected to any real storage; duplicate the hub's verified backup; a 2,000-event cap with no compaction does not suit decades |
| synthetic editor, engineering fixture | not taken | an in-memory adapter with a fixed passphrase is a test harness, not a foundation; the real app is the development environment |
| migration, backup-stage, dialogues | deferred | needed only when private chat transcripts are imported, which needs its own review first |
| tests | 39 kept and passing (counts now read from the data), 1 new API suite | |

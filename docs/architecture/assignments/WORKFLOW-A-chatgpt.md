<!-- doc-status: current; normative: yes (for ChatGPT, HUB-GPT-11) -->
# Workflow A for ChatGPT: an idea traced to what was built from it (Claude, 11 Dec 2026)

The commission: "An Athenaeum idea leads to a Foundry project, which produces a Forge assignment, which generates an
implementation and independent review. The outcome becomes traceable back to its originating idea. A rejected implementation
remains discoverable as negative evidence." The links exist: Foundry writes `athenaeum -> foundry` (`builds-from`) when a build
starts and `foundry -> forge` (`handoff-to`) when it is sent to the Forge (`pillars/foundry/app.js`), in the older form without
collections. What is missing is the trace, and a place for the result and its review.

**Baseline:** main (name the sha). Read `docs/architecture/RECORDS.md`, `kit/records.js`, `kit/links.js` (`linkRefs`, `about`,
`resolve`, review states), `pillars/foundry/app.js`, `pillars/forge/app.js` and `docs/agents/forge.json` (assignments, states,
scores), `pillars/athenaeum/js/knowledge-api.mjs`.

**Deliver:** `kit/work-trace.mjs` and `proofs/unit/work-trace.test.mjs` (ZIP + `.sha256.txt` as in WORKFLOW-E-chatgpt.md).

**Interface:**
- `traceFrom(ref, { links, resolve })`: from any record in the chain (idea, project, assignment or result), the whole chain:
  `{ idea, projects: [], assignments: [], results: [ { ref, accepted, review, reason } ] }`, each node `{ ref, title, found }`.
  It reads both link forms (with and without collections) and skips links reviewed `rejected`.
- `negativeEvidence(ideaRef, { links, resolve })`: the results reviewed as not accepted, with their reasons, newest first.
- `resultLink(assignmentRef, resultRef, { accepted, review, reason })`: the `linkRefs` options for recording a result
  (`kind: "resulted-in"`, `basis: "structural"`, `review: accepted ? "accepted" : "rejected"` is wrong: a rejected result is
  still a true link; propose how to keep the link live and the verdict separate, and implement that).

**Acceptance:** at least 12 tests: a full chain, a chain from each starting point, two projects from one idea, a rejected result
still found by `negativeEvidence` and by `traceFrom`, an old-form link, a link to a record that no longer exists (`found: false`,
never thrown), a cycle (terminates). Pure; nothing else changed; every test passes on the baseline with your files added.

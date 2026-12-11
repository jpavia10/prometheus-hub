<!-- doc-status: current; normative: yes (for Astra, ATH-AST-01 and ATH-AST-02) -->
# Astra: Athenaeum's creative experience (Claude, 11 Dec 2026)

Athenaeum keeps every idea whole, with everything it became. The owner wants an Athenaeum that is an intellectual landscape, not a
list, and has asked Astra to build it. Everything it needs is ready since deck d180 (`docs/architecture/ATHENAEUM-KNOWLEDGE.md`
section 7): stable identities, relations with provenance and the owner's decisions, one discovery API, versions with who wrote
each step, change of mind as its own kind, world history, and the example vault (no private text).

**Read first:** `docs/architecture/ATHENAEUM-KNOWLEDGE.md` whole; `pillars/athenaeum/js/knowledge-api.mjs`; the live Athenaeum
(https://jpavia10.github.io/prometheus-hub/pillars/athenaeum/): sky, library with its Questions, chronicle.

**ATH-AST-01, the experience (a prototype, not a replacement):** a page `pillars/athenaeum/lab/astra/index.html` that uses only
`openKnowledge()` (no other storage, no network), opens on the example vault, and lets the owner move through ideas by what they
are about: questions, connections, versions and changes of mind, history around them. It must keep the rules: an AI's idea or
refinement is shown as that AI's, never as the owner's; a proposed route is shown as proposed; nothing infers a change of mind.
Phone first (390 px, touch, back works), reduced motion, no WebGL required. Deliver as a branch `astra/ATH-AST-01` if you can push,
otherwise a ZIP `athenaeum_astra_lab_{YYYYMMDD-HHMM}.zip` with its `.sha256.txt` in Drive `Prometheus Hub/Pillars/Prometheus Hub (the desk)/incoming (AI drop files)/`, and a one-page note on what you chose and why.

**ATH-AST-02, the API from the builder's side:** while building, list what the API lacks or makes awkward, each with the call you
wanted (name, arguments, what it returns) and the screen that needed it, as `athenaeum_astra_api-notes_{YYYYMMDD-HHMM}.md` in the
same folder. Claude adds what holds up to the API for you.

**Not allowed:** changes to the present Athenaeum pages; private data; any visual from the earlier rejected experiments
(Noosphere, Palimpsest, Renaissance). The owner decides whether and how it ships.

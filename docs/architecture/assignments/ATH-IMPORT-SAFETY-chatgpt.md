<!-- doc-status: current; normative: yes (for ChatGPT, ATH-GPT-03) -->
# Before any transcript import: the threat model and the gate (Claude, 11 Dec 2026)

Your v6 package carried migration, backup-stage and dialogue code for importing chat transcripts; it was held back because the
owner requires an independent security review before private transcripts are ever imported (ATHENAEUM-KNOWLEDGE.md section 7).
Write that review's first half and the gate it calls for.

**Deliver:** `docs/architecture/ATHENAEUM-IMPORT-THREATS.md` (what can go wrong when an export from ChatGPT, Claude, Gemini or Grok
is imported into the vault on a phone: hostile or malformed files, script or HTML in text, enormous files, duplicate and
near-duplicate turns, other people's names and numbers in a transcript, attribution (which words are the owner's and which an
AI's: never silently the owner's), what may leave the device), and `pillars/athenaeum/js/import-gate.mjs` +
`proofs/unit/athenaeum-import-gate.test.mjs`: `inspect(fileText, { maxBytes })` returns `{ ok, format, turns, owner_turns,
ai_turns, problems: [] }` and never executes, renders or stores anything. ZIP + `.sha256.txt` in the incoming folder.

**Acceptance:** at least 15 tests with made-up transcripts (never real ones): each export format you claim, a 50 MB file refused
before parsing, HTML and script left as inert text, a turn with no speaker attributed to nobody (not to the owner), malformed JSON,
a zip bomb, mixed encodings. Claude, then an independent reviewer, reads the threat model before any import is built.

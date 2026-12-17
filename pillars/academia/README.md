# Academia · Practice

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/academia/`.

**First workflow:** turn a cited passage into a practice exercise, attempt it and resume missed items.

- **Make an exercise.** Choose a passage you marked in Calliope (`prometheus.calliope.marks`, titles from its shelf), a clipping
  from Athenaeum's question desk (`prometheus.athenaeum.desk`), or paste one with its source. Tap the words to recall
  ("Suggest words" picks numbers, names and long content words, never two neighbours). The exercise keeps its citation.
- **Practise.** The passage with blanks; Enter moves to the next blank and checks at the last. Right answers ignore case, accents
  and punctuation. Each check is saved as an attempt, and the session (queue and position) is saved after every check, so a
  reload or a later visit resumes on the same exercise.
- **Missed words.** A word stays missed until a later attempt answers it right. "Practise the missed ones" builds a session of
  only those words, oldest exercise first.
- **Exercises.** Each with known / missed / new counts, "Open the source" (Calliope's marks or Athenaeum's question desk) and
  remove with undo (its attempts go and come back with it).
- Export and import: `academia-practice/1`. Import adds new exercises and attempts by id and never replaces what is here.

Room (the bridge lesson): the span `#practise`, the sketch `#make`, the fresco `#missed`.

Files: `practice.js` (pure model, `proofs/unit/academia-practice.test.mjs`), `app.js`, `app.css`, `stage.js` (signature:
the arch of learned words), `pillar.json`. Journey walk: `tools/review/academia_journey.mjs`.

Storage: `prometheus.academia.exercises`, `.attempts`, `.session` in this browser only. Sources are read, never written.

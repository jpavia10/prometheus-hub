# Dionysia · Theatre

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/dionysia/`.

**A place since 21 Dec 2026** ([the layout](../../docs/architecture/PLACE.md)). Films play on the painted stage's own curtain (`stage.js`):
the cloth stirs under a finger, the house lights go down, the picture's light falls on the boards; one tap fills the screen.

- **Ready to watch** (`films.js`): silent comedies, the first animations, early science fiction and horror, the Blender Studio's free films
  and NASA's own film of Apollo 11, kept by Wikimedia Commons and fetched only when chosen, plus this hub's opening. Each remembers where
  you stopped (`prometheus.dionysia.films`). Proof FILMS-1 asks for every address.
- **His own videos**, as first shipped, below.

**First workflow:** curate a program, play an owner-selected local clip and recover the playhead.

- **Open videos** (`#open`): MP4, WebM or MOV from this device. Each is kept in this browser (IndexedDB `prometheus-dionysia`)
  and never uploaded; it is known by a fingerprint (SHA-256 of its first and last megabyte with its size), so opening the same
  file again is recognised. A poster frame and the duration are read once when it is added.
- **The program** (`#program`): the clips in your order (↑ ↓), each with an editable title and a note, how far you have watched,
  "Play from m:ss", and remove with undo (the video itself is deleted only when the undo has passed).
- **The screen** (`#screen`): the clip you last watched opens at the moment you left it ("Resumed at m:ss", or start from the
  beginning). The playhead is saved every second while playing, on pause, on a seek and when the page hides. At the end of a
  clip the next one in the program starts.
- Export and import: `dionysia-program/1` carries the clips' titles, notes, order and places, never the videos. Imported clips
  wait for their files; opening the same file on that device brings each back with its note and place.

Room (the velvet circle): the silver screen `#screen`, the projector `#open`, the theatre masks `#program`.

Files: `program.js` (pure, `proofs/unit/dionysia-program.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the velvet
circle), `pillar.json`. Journey walk: `tools/review/dionysia_journey.mjs` (two synthetic test clips made with ffmpeg).

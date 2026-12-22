# Orpheus · Music room

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/orpheus/`.

**A place since 21 Dec 2026** ([the layout](../../docs/architecture/PLACE.md)). The painted harp is a real one (`stage.js`): its thirty
painted strings, C2 to D6, answer a finger or a sweep, and move when the harp plays by itself.

- **Play it**: thirteen tunes from before 1929 (`tunes.js`, tested bar by bar; accompaniments this harp's own, and named so), with pace,
  what comes after, and a fade-out timer. It remembers where the music stopped.
- **Play it yourself**: the next string is lit; touch it and the harp fills in the rest up to the one after.
- **To fall asleep to**: three kinds of music with no end, made as it goes, fading out by itself after half an hour unless told otherwise.
- The sound (`harp.js`) is worked out from each string's partials, no recordings; the room around it is `audio/ir/hall`.

**His own music, as first shipped:** arrange a listening queue, play local audio and return to the selected track.

- **Open music** (`#open`): MP3, M4A, AAC, OGG, Opus, WAV or FLAC from this device. Each file is kept in this browser
  (IndexedDB `prometheus-orpheus`) and never uploaded, known by a fingerprint (SHA-256 of its first and last megabyte with its
  size). Title and artist come from the MP3's ID3 tags when it has them, otherwise from "Artist - Title" in the file name.
- **The queue** (`#queue`): your order (↑ ↓), "Next" puts a track right after the one playing, remove with undo (the file is
  deleted only after the undo passes). Tap a track to choose it.
- **Listening** (`#play`): play and pause, previous and next, a seek bar, repeat (off, the queue, this track), and up next.
  The selected track and the moment in it are saved every second while playing, on pause, seek and page hide, and come back
  after a reload or a visit ("Back at m:ss"). Lock-screen and headset controls through the Media Session API. Playback takes
  the hub's shared "media" audio focus (`kit/audio-focus.mjs`), so Elysium's ambience ducks under it.
- Export and import: `orpheus-queue/1` carries titles, artists, order and the selected track, never the audio; imported tracks
  wait for their files.

Room (the harp terrace): the harp `#play`, the lute `#open`, the river `#queue`.

Files: `queue.js` (pure, `proofs/unit/orpheus-queue.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the harp),
`pillar.json`. Journey walk: `tools/review/orpheus_journey.mjs` (three synthetic tones made with ffmpeg).

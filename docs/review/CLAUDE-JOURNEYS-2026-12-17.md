<!-- doc-status: current; normative: no -->
# FX-20261216-CLAUDE-JOURNEYS · handoff, 17 Dec 2026

Claude's delivery notes for the V4.2 journeys offer (sender and reviewer: Astra). What each increment changed, what
was actually exercised, and what is still open. "Implemented", "merged", "deployed", "exercised" and "owner accepted"
are kept apart: nothing here is owner-accepted yet.

## 1 · Mythos: from the archive to the table (CHECK-1)

- **Commit:** `4e8b2ea3` (merged on main as `6d5e2377`). Cache stamp `-archive1`. Pages build for `6d5e2377`: success.
- **Route:** `pillars/mythos/` (Lore wall → *Use in the table*; footer *Open private archive* → *Use as a draft*; table
  chronicle chip → back to the source). Direct entry `pillars/mythos/#table` unchanged.
- **What changed:** a Lore entry or any record in a private archive file (prompt, transcript, any collection with an id
  and words) becomes the Living Table's draft without importing anything (`draft.js`, key `prometheus.mythos.draft`).
  The confirmed turn keeps an optional `source` (origin, id, title, file, SHA-256 of the record's full text) under its
  record hash; the engine accepts no other keys and refuses the whole turn on a bad source. The chip on the turn opens
  the Lore entry, or asks for the archive file again and compares the fingerprint.
- **Exercised** (`tools/review/mythos_archive_journey.mjs`, local server, 390×844 with reduced motion and 1440×900):
  lore entry → draft → preview → confirm → chip → Lore wall (entry highlighted) → reload → chip still there → archive
  transcript → draft (Lore records unchanged) → turn → chip → file chosen again → "Its words are exactly the ones the
  turn was drafted from" → branch from turn 1 → play → undo → reload. The original world's saved bytes were identical
  before and after; 0 page errors.
- **Proofs:** `proofs/unit/mythos-archive-draft.test.mjs` (8): unknown fields kept, duplicate ids refused, stale and
  repeated turns refused before anything is written, damaged and malformed drafts left untouched, failed writes leave
  the old bytes, the eight historic engines' saves still verify and take a sourced turn.
- **Not done:** `capabilities.json` cue separation (DELIVERY item 1, last sentences) was not changed in this increment;
  the change history is the existing Map & history panel plus the source chip, not a new view.

## 2 · Calliope: the reading room (CHECK-2) — first placeholder promoted

- **Route:** `pillars/calliope/` (same permanent address; the placeholder page is replaced in place). Cache stamp
  `-calliope1`. Room actions in the poet's loggia: the illuminated book `#read` (resume), the Muse `#marks`, the moored
  boat `#open`.
- **What it does:** open a plain-text, Markdown or HTML file (or paste a passage); the original bytes are kept in
  IndexedDB by SHA-256. Read in a lit column with size, line spacing, width, serif/sans and Night/Lamplight/Paper.
  Tap a paragraph (or press `b`) to mark it, with an optional note; take a passage to Athenaeum's capture form (kept
  there by hand). The place is saved as block + fraction, so it survives a type change; Resume returns to the same
  line. Athenaeum's shelf is read and never changed. Export/Import carries the originals, places and marks; import
  previews, adds by fingerprint and never replaces.
- **Promotion reconciled together:** `pillars.json` (live, `private_local`, capability), `deck/pillars.js`,
  `deck/core/reach.js`, `kit/kit.js` (finder, icon, living painting), `kit/records.js` (regenerated),
  `city-atlas/atlas.json` (route set, placeholder route removed), `city-atlas/interiors/registry.mjs` (three actions),
  `art/realm/places.json` (the chapel with the green waterfall), `art/worlds/world_calliope*` (a portrait crop of the
  published 8192×4096 Calliope interior, SHA-256 verified against `kit/media/manifest.json`, depth and light estimated
  by `tools/art/worlds.py prep`; nothing generated), `docs/pillars/proposed.json` (entry moved to the registry and
  listed under `promoted`), `sw.js`. Count proofs updated to the new identities: city-atlas 30 routes, city-finder
  28 apps / 12 placeholders, proposals 30 live + 12 proposed.
- **Exercised** (`tools/review/calliope_journey.mjs`, local server, 390×844 reduced motion and 1440×900): empty desk →
  open a synthetic Markdown file → type larger ×2, Lamplight → `]` `]` to chapter 2 → tap-mark and `b`-mark → Escape →
  the desk's Continue card (chapter, %, minutes left) → reload → Resume: same block (phone b 18, desktop b 19) and the
  type and light kept → the loggia (`?room=calliope&object=1`) → *Open Calliope* → `#read` opens at the same block →
  close stays on the desk → *The loggia* link returns to the room with the illuminated book selected → Marks → *Go to
  the passage* → offline after one visit: the room loads from the worker and the text from IndexedDB, Resume works.
  No sideways scroll. Page errors: none from Calliope (the room page's three 404s are its media pack, served on Pages
  but not by a local server).
- **Defects found by the walk and fixed before publishing:** clicks inside the reader were caught by the face/light
  handler (the reader element carries `data-face`); resumed places drifted 2-3 paragraphs because `content-visibility`
  estimated unrendered heights; closing a book reached from the loggia jumped back to the room; the passage toolbar
  shrank to a column on the phone.
- **Proofs:** `proofs/unit/calliope-reader.test.mjs` (8). Unit suite 995/995; registry 28/28 complete manifests.
- **Not done:** EPUB, audiobooks and narrated stories (C1 places them in Calliope; each needs its own first workflow);
  physical-device check; owner acceptance.

## 3 · Athenaeum's Question Desk and Kin (DELIVERY item 3)

- **Commit:** `0ffa0b33` (merged as `b24f7105`). Browser proofs 65/65 on that commit (frozen worktree, local server).
- **Question Desk:** the investigation (question, reading, pin, clippings and notes) is saved on this device while
  Prometheus is unlocked and reopens where it was (flushed on page hide); two clippings compare side by side with their
  citations and the path between their ideas; each opens in its source with the words highlighted; a changed or missing
  source is labelled, never rewritten. Fixed: the pages' Clip passage button was dark on dark.
- **Kin:** "Follow <name> through the records": one evidenced event at a time with date, place then and now, conclusion,
  every citation with its classification and the conflict it belongs to; the journey map lights the step's place; ←/→.
  From the tree, "Back to the family of …" returns to the branch you started from, also after a reload (tab memory only).
- **Exercised** (`tools/review/desk_kin_journey.mjs`, 390×844 and 1440×900): two clippings with a note → compare →
  open in context → reload → same reading, both clippings and the note back; family F-pavia → Francis Joseph → follow
  (4 records, 1 source on step 2, map dot lit) → in the tree → back to the family → reload → same family. 0 page errors.

## 4 · Iris: the comparison bench (second placeholder promoted)

- **Route:** `pillars/iris/`. Wipe, flip and difference at one shared zoom; provenance from the file and from the owner;
  a decision with a reason, recorded by fingerprint and exported; "Check the files" later. Promoted with
  `tools/registry/promote.py`.
- **Exercised** (`tools/review/iris_journey.mjs`, two synthetic pictures, 390×844 and 1440×900): the loft's landscape →
  `#compare` → open A and B → provenance typed → wipe by drag (50→30%) and keys (→42%) → zoom 2.25× on both layers →
  flip → difference → a reason is required → record and export (no picture in the file) → Decisions → Check the files
  opened the other way round ("These are the two files, opened the other way round") → reload. 0 page errors.
- **Not done:** video and sound versions; publishing an approved asset to the media library.

## 5 · Academia: practice from a cited passage (third placeholder promoted)

- **Route:** `pillars/academia/`. Choose a passage you marked in Calliope, a clipping from Athenaeum's question desk, or one
  you paste with its source; tap the words to recall (or "Suggest words"); practise with blanks (Enter moves on and checks at
  the last; case, accents and punctuation are forgiven); every check is saved as an attempt and the session after every
  check, so a reload resumes on the same exercise. A word stays missed until a later attempt gets it right; "Practise the
  missed ones" asks only those. Each exercise keeps its citation and opens its source. Calliope's and Athenaeum's storage is
  read, never written. Room: the span `#practise`, the sketch `#make`, the fresco `#missed`. Signature: an arch whose stones
  are the words learned; missed ones wait on the centring.
- **Exercised** (`tools/review/academia_journey.mjs`, synthetic passages, 390×844 with touch and reduced motion, 1366×900):
  the sketch → `#make` → the Calliope mark (citation: title, chapter, paragraph) → words adjusted by tap → save → keyboard
  practice, one wrong → a typed exercise with its source → "Practise everything" → reload at 2 of 2 → resumed at 2 of 2 →
  the fresco → `#missed` (focused, in view) → both missed words cleared → list: open source, remove, undo (attempts back) →
  export `academia-practice/1` → Calliope and Athenaeum keys byte-identical → offline reload. 0 page errors.
- **Not done:** spaced scheduling (what is due when), other exercise kinds (question and answer, order the steps).

## 6 · Archimedes: the workshop (fourth placeholder promoted)

- **Route:** `pillars/archimedes/`. Two working models. The screw: an ideal Archimedes screw whose bucket volume is
  integrated from its helix geometry (after Rorres 2000); flow, lift, power to lift and the flow at every inclination from 10°
  to 60°; no bucket once pitch × tan(angle) reaches 2π × shaft radius. The balance: a 2 m beam on a movable pivot with a load,
  an effort and its own mass; torque, which way it tips, the effort that would balance it, a spring-scale reading and the tilt
  for 3 s after release; the load, effort and pivot can be dragged on the beam. Record trials, compare two (curves overlaid,
  each trial marked on its curve, the settings that changed, the differences), set a model back to a trial, reset with undo.
  Room: the screw `#screw`, the outflow `#trials`, the balance `#balance`. Every number is the model's.
- **Exercised** (`tools/review/archimedes_journey.mjs`, 390×844 with touch and reduced motion, 1366×900): the screw → flow
  2,146.6 L/min at 30° → record → inclination raised to 40° with arrow keys → 1,361.5 L/min → record → reload (40° and the
  pair kept) → the outflow → compared (only "Inclination · changed", flow −785.1) → reset 30, undo 40, reset → the balance →
  pivot dragged 0.8 → 0.6 m: left side down → right side down, torque −1.96 → 15.7 N·m → record two, compare → set the
  screw back to "Forty degrees" → remove and undo → export `archimedes-trials/1` → offline reload. 0 page errors.
- **Not done:** a third model; measuring a real machine (the models are ideal: no leakage, no friction).

## 7 · Elysium: the retreat (fifth placeholder promoted)

- **Route:** `pillars/elysium/`. Twelve quiet painted places drawn live (`view.js`, WebGL: drift and breath, depth parallax by
  pointer or tilt, glowing lamps, mist; Still / Gentle / Drifting, each effect can be switched off; reduced motion starts
  Still). Twelve field-recording loops (`audio/town`, CC0 / Pixabay) in four mixes or your own; sound only from a tap or a key,
  under the hub's shared ambience focus, fading when the tab hides. "Just the view" hides everything (full screen on a phone);
  a tap or any key brings it back, and if the sound was on, the first tap lets it in. Kept places: a view with its motion and
  mix under a name. No score, timer, streak or count anywhere. Room: the lamp `#rest`, the water `#sound`, the garden `#views`.
- **Exercised** (`tools/review/elysium_journey.mjs`, 390×844 with touch and reduced motion, 1366×900): the garden → `#views`
  (phone starts Still) → "Dawn over the valley", Drifting, mist off (painting drawn: mean 86-92, detail 53-58) → the water →
  `#sound` → "By the water" (river, lapping, birds loaded; audio running) → river raised by keys ("your own mix") → keep
  "Morning water" → Just the view (canvas fills the screen at both corners) → Esc (controls back, focus on the button, sound
  still on) → the lamp → `#rest` arrives quiet with "Tap to let the sound in" → reload stays quiet → first tap: sound, still
  quiet → second tap: controls → another view and mix → the kept place restores both → forget and undo → sound off → offline
  reload draws the painting. 0 page errors.
- **Fixed while walking:** moving the pointer while the view sat in a hidden tab divided by zero and froze the painting into
  one flat colour; the walk now measures the painting's detail.
- **Not done:** new recordings (it uses the town's twelve loops); a sleep timer was left out on purpose (no timing).

## 8 · Dionysia: the theatre (sixth placeholder promoted)

- **Route:** `pillars/dionysia/`. Open MP4, WebM or MOV files from this device; each stays in this browser (IndexedDB, by a
  fingerprint of its first and last megabyte and its size) and is never uploaded. The program: your order (↑ ↓), editable titles,
  a note per clip, how far each has been watched, remove with undo (the video is deleted only after the undo passes). The
  screen resumes the clip you last watched at the moment you left it (saved every second while playing, on pause, seek and
  page hide); the end of a clip starts the next. Export `dionysia-program/1` carries titles, notes, order and places, never a
  video; imported clips wait for their files and come back when the same file is opened. Room: the silver screen `#screen`,
  the projector `#open`, the theatre masks `#program`.
- **Exercised** (`tools/review/dionysia_journey.mjs`, two synthetic test clips made with ffmpeg, `testsrc2` 40 s and
  `smptebars` 25 s, VP9/Opus; 390×844 with touch and reduced motion, 1366×900): the projector → `#open` (Add focused) → two
  files (posters and durations read) → test card moved first, a note on the reel → play the reel, seek to 21 s, pause (22.2 s)
  → reload: the reel at 22.2 s, "Resumed at 0:22" → the town → the silver screen → the reel at 22.2 s → Start from the
  beginning (0) → the end of the reel starts the test card, the reel marked watched → remove and undo (both videos still
  stored) → export (834 bytes, no video) → offline reload resumes at 9 s. 0 page errors.
- **Fixed while walking:** a new clip was put in the order twice.
- **Not done:** subtitles, chapters, trimming a clip; sharing a program between people.

## 9 · Orpheus: the music room (seventh placeholder promoted)

- **Route:** `pillars/orpheus/`. Open MP3, M4A, AAC, OGG, Opus, WAV or FLAC from this device; each stays in this browser
  (IndexedDB, by fingerprint), never uploaded; title and artist from ID3 tags, else from "Artist - Title" in the name. The
  queue: order (↑ ↓), "Next" after the playing track, remove with undo. Listening: play and pause, previous and next, seek,
  repeat (off, the queue, this track), up next; the selected track and its moment come back after a reload or a visit; Media
  Session lock-screen controls; plays under the shared "media" focus so Elysium's ambience ducks. Export `orpheus-queue/1`
  never carries audio. Room: the harp `#play`, the lute `#open`, the river `#queue`.
- **Exercised** (`tools/review/orpheus_journey.mjs`, three synthetic tones made with ffmpeg: an MP3 with ID3 title and
  artist, an OGG named "Low Bell - Evening Tone", an M4A; 390×844 with touch and reduced motion, 1366×900): the lute →
  `#open` (Add focused) → three files ("Test Choir · Morning Tone", "Low Bell · Evening Tone", "night-tone") → move, choose
  Morning Tone (plays; media focus taken), Evening Tone next → seek 14.2 s, pause at 15.3 s → reload: Morning Tone at 15.3 s,
  "Back at 0:15" → the town → the harp → the same track and moment, Play focused → next, previous, the end plays the next →
  repeat this track replays it → remove and undo → export (942 bytes, no audio) → offline reload. 0 page errors.
- **Not done:** reading tags other than ID3 (M4A, FLAC, OGG names come from the file name); gapless playback; a library view
  by artist or album.

## 10 · Aesthetica: the gallery (eighth placeholder promoted)

- **Route:** `pillars/aesthetica/`. Pictures (JPEG, PNG, WebP, GIF, AVIF; SVG refused) opened from this device stay in this
  browser with a thumbnail (IndexedDB, by fingerprint), never uploaded; each has a wall label (title, maker, year, medium,
  caption). Exhibitions: titled, with a statement, works hung from this device or the collection, ordered (↑ ↓), taken down
  with undo. The walk: one work at a time on a dark wall with its label (I hides it), ← → or swipe, Home/End, Esc; full screen
  on a phone; where it stopped is kept per exhibition ("Continue the walk at …"). Export `aesthetica-exhibitions/1` carries
  exhibitions and labels, never pictures. Room: the peacock `#walk`, the pigment study `#open`, the loom `#sequence`.
- **Exercised** (`tools/review/aesthetica_journey.mjs`, four synthetic pictures from ffmpeg and an SVG with a script;
  390×844 with touch and reduced motion, 1366×900): the pigment study → `#open` (Add focused) → four added, the SVG refused →
  a wall label saved → exhibition named "Water and Pattern", three hung, one moved → the walk from 1 of 3, next by swipe or
  key, label hidden and shown, Esc → reload: same order, "Continue the walk at “shell-study” (2 of 3)" → the town → the
  peacock → the walk reopens at 2 of 3 → End → a second exhibition → back → take down and undo → export (1,651 bytes, no
  pictures) → offline: the walk opens with its picture. 0 page errors, no stray "null".
- **Fixed while walking:** "Hang from the collection" folded shut after each picture; an exhibition not yet walked started
  its first walk mid-way after a reorder; the label plaque showed "null" for missing fields. The same null mistake was found
  in Archimedes' comparison (live) and Orpheus' empty queue and fixed in `e8ec56d3`; every walk now checks for it.
- **Not done:** rooms with more than one work on a wall; zoom inside the walk.

## 11 · Daedalus: the workshop (ninth placeholder promoted)

- **Route:** `pillars/daedalus/`. Devices with make, model, serial, place, purchase and warranty; a dossier that adds up
  the age, warranty state, the version it runs and the last service, with its history newest first; services (set up,
  update with its version, repair, battery, reset, warranty claim, check, note) logged against a device; retire (history kept,
  "Retired" logged) and bring back ("Back in use" logged); find any device by every word of a search across name, make, model,
  serial and place, retired ones too. No credentials: any field naming a password, PIN, Wi-Fi key, API key, token or recovery
  code with a value, a private key, an access key or a long unbroken token is refused with the reason; imports pass the
  same check. Export `daedalus-ledger/1`. Room: the mechanical bird `#devices`, the mill gearing `#service`, the parts tray
  `#history`.
- **Exercised** (`tools/review/daedalus_journey.mjs`, 390×844 with touch and reduced motion, 1366×900): the mechanical bird
  → add "Hall router" with a note holding "wifi password: hunter22" → refused with the reason → saved without it (the
  password is nowhere in storage) → the mill gearing → an update without its version refused → update 1.1.4 and a repair →
  dossier: runs 1.1.4, last service the update, age and warranty ended → retire → the device list empties → the parts tray
  lists it as retired → "2231 77" finds it → brought back with its 3 events → reload on its dossier → remove and undo an
  event → export (no password) → offline reload. 0 page errors.
- **Fixed while walking:** retiring counted as the last service.
- **Not done:** attaching a receipt or manual (Records holds documents); reminders for checks.

## 12 · Ambrosia: the kitchen (tenth placeholder promoted)

- **Route:** `pillars/ambrosia/`. Recipes kept exactly as written (title, serves, ingredients and steps one per line, source,
  notes). Scale a copy by servings or a factor: each line is read into quantity (whole, decimal, 1 1/2, ½, ranges), unit and
  the rest, shown beside its original, in kitchen fractions for cups and spoons and rounded weights; "Keep this copy" saves a
  new recipe naming its original and factor; the original is untouched. Cooking mode: one step at a time in large type, ← →
  or swipe, timers offered for each time a step names (lower end of a range), still running across steps and chiming when
  done, the ingredients to tick, the screen kept awake; step, ticks and timers survive a reload or a visit. Room: the cookbook
  `#recipes`, the oven `#cook`, the bread board `#scale`.
- **Exercised** (`tools/review/ambrosia_journey.mjs`, 390×844 with touch and reduced motion, 1366×900): the cookbook → write
  "Soda bread" for 4 → the bread board → serves 6 → preview 3¾ cups flour, 1½ tsp soda, 2¼ cups buttermilk, 300 g butter, a
  pinch of salt unchanged → keep the copy → the original's lines identical → cook the copy → to step 3 by swipe or keys →
  tick the flour → start the 25-minute timer → reload → the town → the oven → step 3, flour ticked, timer still counting →
  finish (cooking cleared) → remove and undo → export → offline. 0 page errors.
- **Not done:** unit conversion (cups to grams needs each ingredient's density); a shopping list (Quartermaster holds lists).

## 13 · Demeter: the garden (eleventh placeholder promoted)

- **Route:** `pillars/demeter/`. Beds (where, light, soil, size); plantings (plant, variety, how, date, how many, days to
  harvest; later harvested or cleared, with undo); care (watered, fed, mulched, pruned, weeded, pest, harvested, note) for a
  bed or one planting. A bed's page: what is growing with "ready about" dates, last watered and fed, and the history in date
  order; "Watered today" in one tap. Export `demeter-garden/1`. Room: the herb bed `#bed`, the water course `#care`, the potting
  bench `#plant`.
- **Exercised** (`tools/review/demeter_journey.mjs`, 390×844 with touch and reduced motion, 1366×900): the herb bed → add
  "Herb bed" → the potting bench → Basil (Genovese), 6 seedlings ten days ago, 60 days to harvest → the water course → fed the
  basil three days ago (1 can), watered the bed two days ago → the bed: last watered 2 days ago, fed, Basil ready in 50 days,
  history in date order → watered today → harvested and undone → remove an entry and undo → reload on the bed → export →
  offline. 0 page errors.
- **Not done:** a calendar of sowing times; photos of the bed (Argus holds photographs).

## 14 · Artemis: the sanctuary (twelfth placeholder promoted)

- **Route:** `pillars/artemis/`. Companions (name, kind, breed, born as a date, month or year, microchip, vet); care (walk,
  meal, vet visit, vaccine, medicine, grooming, weighing, play, note; next due date for vet, vaccine and medicine). The chosen
  companion is remembered; its timeline is newest first by month with its age, latest weight and change, and what is due or
  overdue (a later one of the same kind clears it). Private: no search, no events, nothing published; export asks first.
  Room: the courtyard dog `#companions`, the stable door `#timeline`, the grooming station `#care`.
- **Exercised** (`tools/review/artemis_journey.mjs`, 390×844 with touch and reduced motion, 1366×900): the courtyard dog →
  add Fern (dog, 2021) and Moss (cat, 2018) → choose Fern → the grooming station → weighed 17.2 kg two months ago, rabies
  vaccine with its next date, weighed 18.4 kg, a walk → timeline: three months, age 5 years, +1.2 kg, vaccine due → the stable
  door → Fern → switch to Moss → reload keeps Moss → back to Fern → remove and undo → no other storage holds Fern's name →
  export after the prompt → offline. 0 page errors.
- **Not done:** reminders (no notifications without the owner's say); photographs (Argus).

## 15 · Chronicle: the life story (thirteenth and last placeholder promoted)

- **Route:** `pillars/chronicle/`. A memory: title, when, where, who was there, what you remember, and sources. "When" may be a
  day, a month ("June 1998"), a year, about a year (two years either side), a decade or a span, and becomes a range of days so a
  memory is found by any period it overlaps. The memory being written autosaves as a draft (an untouched draft is not kept);
  keeping it needs a title, a when the page understands and the text. A source is a record reference into any other pillar
  (`kit/records.js`): the picker lists the records already on the device, the memory stores only the reference, and the read view
  resolves it to the record's title and pillar when shown ("No longer on this device" if it is gone). Find by period: decades,
  then years, and words. Private: no search, no events, nothing published; export asks first. Room: the story book `#write`, the
  keepsake chest `#attach`, the three skies `#periods`.
- **Exercised** (`tools/review/chronicle_journey.mjs`, 390×844 with touch and reduced motion, 1366×900), with a synthetic device in
  Daedalus and a synthetic person in Kin on the device: the story book → "june 1998" read as June 1998 (1998-06-01 to 06-30) →
  reload keeps the draft → the keepsake chest → both records offered and attached as `daedalus/device/d-walk` and
  `kin/person/p-walk` → kept → read view links both to their pillars → "last summer" refused with the formats to try, then
  "about 1994" and "2003" kept → the three skies → 1990s · 2 and 2000s · 1 → 1990s by keyboard → years 1992-1996 and 1998 →
  1998 shows only the bike, 1995 only the bread → the word "saddle" finds the bike → reload keeps the read view → remove and undo
  → no other storage holds the text and the sources stay references → export after the prompt → offline. 0 page errors.
- **Not done:** photographs inside a memory (Argus records can be attached as sources); a printed life-story book.

## 16 · Existing applications: the first task-level pass (every room object of the 29 older apps)

- **Probe** (`tools/review/existing_apps_probe.mjs`, 390×844 with touch and reduced motion, empty storage): for each of the 57 room
  objects that name an action in the five DELIVERY groups, open the room, take the object, record where it lands, whether the
  action is on the page, visible and in view (or its tab chosen), stray `null`/`NaN`, sideways scroll and page errors; choose
  another section and reload; go back and check the room still has the same object chosen. The 6 look-only objects (no action:
  Polis' rostrum, Records' book press and others) are listed, not opened.
- **First failures, all fixed and re-probed (57 of 57 pass):**
  1. *Missing data shown as `null`:* Quartermaster's "Agora Mailer Gap" on a device with no counted mailers. It now reads
     "Not counted" with how to count them (`pillars/quartermaster/app.js`).
  2. *No way back to the room from the page:* none of the 29 older apps offered one (the 13 new ones did); an installed app on a
     phone has no Back button. The kit now adds the room's own name (for example "The hour keeper") to the top bar when a page
     is opened from its room, linking back with the same object chosen; pages that name their own keep theirs (`kit/kit.js`).
  3. *A picked section lost on reload (17 of 29 apps):* in the 13 pillars on the kit's generated sections the room's arrival
     hash won over the section picked by hand; a hand pick now drops that hash from the address (Back still returns to the
     arrival). Aether, Polis and Continuity did not remember their own tabs at all: a picked tab is now an entry in the address
     (`#pass`, `#rules`, `#checklist`), so reload keeps it and Back steps back to it. Foundry put drawing 01 back on the table
     after a reload: the drawing on the table is now kept by its idea's id for the tab's session (session storage: looking still writes nothing to
     the device, FOUNDRY-2).
- **Live proofs:** four `proofs-live` runs failed today on "37 levels expected, 39 drawn": each checked out one commit while the
  next push deployed under it. The live run now reads the registry the site serves (`proofs/run.py`), and a newer deployment
  cancels a live run still testing an older one (`.github/workflows/proofs.yml`, concurrency group). A slow step in the Athenaeum proofs
  ended one live run outright (25 proofs never ran); that block now reports its unfinished proofs as failures and the run goes on. MENU-2
  read the crest mid-fade on two slow live runs (its 0.6 s fade starts when the painting lands); it now waits for the fade, up to
  6 s, and still fails if the crest never steps back. TOWN-4 read the waterfall before its panner existed on one CI run
  (pan 0 instead of -0.9); it now waits for the panner as well, with the same check.
- **Not done yet:** each group's deeper action with synthetic data (a forecast interval, a draft, a service entry, a reserve
  scenario, an order, a stock history; protected operations in Privacy, Aegis and Continuity by synthetic negative tests).

## 17 · Astra's feature proofs, re-run on the merged code

Astra's 23 feature workflows run only on pull requests, so none had run on main after the 16 Dec merges and today's changes.
All 30 of their browser scripts were run against current main (and two workflows can now be started on main by hand):
- **26 passed unchanged:** Aether, Apollo, Argus, Bastion, Continuity, Foundry, Games, Hermes, Kairos, Kin, Polis, the protected
  gateway, Quartermaster (workshop and inbox), Records, Marketplace orders, Mythos R2 and R3, the three interior lifecycle
  scripts, the theatre masks and the live startup diagnostic.
- **City Finder and the Question Desk** asserted the world before today: a placeholder Academia, and a desk that starts fresh
  after a reload. Both now assert the V4.2 truth (no placeholder left; the investigation resumes, Back to paths reaches the
  routes, the lock still clears the page) and pass at every size they test.
- **The world proofs found one real defect from the 16 Dec 8K change** (0fefd877): with Save-Data on, a room still downloaded its
  8192 px frame (2.4 MB) before its low-quality picture. `fullFrame` now withholds full frames on Save-Data, metered and 2G/3G
  links, so every caller (rooms, the comparison, the city) uses its smaller verified picture (`city-atlas/restoration.mjs`).
- **The world proofs themselves predated the 8K artwork:** the workflow pinned a media commit without the full frames, and
  living_media and living_city_offline expected 1280/1774 px pictures and no media on the city. They now pin e6bf462 (the 94
  full frames) and assert the 8K design: every room on its 8192 px frame, a refused frame falls back size by size, full frames
  in their own cache capped at eight, a corrupt cached frame deleted and replaced by the verified high size, and the city
  fetching exactly its own full frame. With that fixture living_media, living_city_offline, theatre_masks and mythos_table pass.

## 18 · Mythos: fictional facts kept apart from presentation cues (DELIVERY item 1, last sentences)

- `pillars/mythos/capabilities.json` version 3 (and its page mirror `capabilities.js`): every cue parameter names its role:
  presentation, story (banner text, offered moves: shown, never facts) or reference (`map.focus.place`, must name a place the
  world holds). `table-engine.js` `resolveCues` checks references against the world `present()` and `fromSuggestion()` now pass
  in: a storyteller's invented place is dropped with a reason. Notes in `pillars/mythos/docs/INTEGRATION.md`.
- **Proofs:** `proofs/unit/mythos-cue-separation.test.mjs` (4): the roles; unsupported cues (unknown, unplayable, an unheld place)
  dropped with a reason and the world byte-identical; a storyteller's answer whose banner and invented place never enter the
  world on commit; a turn previewed, committed and presented with no storyteller and no provider (inference optional). The
  registry test now requires a role for every parameter. All 316 Mythos unit proofs and the R2 and R3 browser journeys pass.

## 19 · Existing applications: each group's real task, from the room, with synthetic data (DELIVERY item 5)

Walks `tools/review/tasks_group1.mjs` to `tasks_group5.mjs` (shared helpers `tasks_common.mjs`), phone 390×844 with touch and
reduced motion and desktop 1366×900, every third-party host blocked. Each app is entered from its room object, does its task,
cancels where it offers to, reloads, and returns by the page's own room link with the same object chosen.

- **Group 1** (Observatory, Aether, Kairos, Hermes, Polis, Records): a subject charted, a filtered signal view, a failed forecast
  fetch, a day's commitment (draft cancelled, then kept), a message on the board, a hearing note, a registered document.
  First failures, fixed: Observatory lost its signal filter on reload (kept for the tab now) and dropped a subject with no undo
  (Undo in the toast now); Aether's sizing form could never be submitted with its defaults (the battery field's 2048 Wh was not
  a valid step of 64 from 200, so nothing was saved; any whole Wh now). Aether says "Set a location" with no place and, when the
  fetch fails, "local baseline preserved" with the stored reading untouched.
- **Group 2** (Hearth, Garage, Bastion, Apollo, Argus): a room inspected, a service logged (a future date asks first; cancelling
  logs nothing), a scenario item reviewed and kept, a meal drafted, cleared, then confirmed, a photo ingested. Argus stores a
  synthetic photo carrying camera and GPS metadata without either, and nothing leaves the device.
- **Group 3** (Sylade, Marketplace, Games, Piano, Foundry, Forge): Sylade is profile only (no forms, no private keys written,
  nothing off the device, direct route works); an order staged, listed and sold with each confirmation cancelled first; a
  title's direct link opens its detail; a practice session; a build with its way to the design; an assignment handed out and
  found again.
- **Group 4** (Atlas, Icarus, Odyssey, Quartermaster): a dated entry; a journal entry (no control on the page can trade and nothing
  leaves the device); an itinerary; a stock recount cancelled, then kept with its before, after and reason in the history. The
  receipt workshop stays a simulation: `tools/review/quartermaster_workshop.py` passes (preview and discard, partial receipt,
  replay, cancel, item isolation, no storage writes).
- **Group 5** (Privacy, Aegis, Continuity), synthetic negative tests only: no secret field in the account inventory; a stale second
  tab never overwrites a policy; the vault is sealed (its words never stored in the clear), a wrong passphrase and a damaged file
  are refused with nothing changed, and its stale-write guard holds. No synthetic secret appears in any console line.
- **Result:** 29 apps × 2 devices, all passing, locally and against the live site at 1c0bb7bc (18 Dec, 48 of 48 walk results;
  the Icarus walk counts only what the journal itself sends, not the room's public artwork). Every room link returns to the same object.
- **Known, not fixed: an abandoned page-to-page transition.** On desktop, going back from an app to its room makes Chromium report
  "Transition was aborted ... ViewTransition opt-in disabled" as a page error: the apps opt into cross-document transitions
  (`kit/prometheus.css`), the room does not, and the browser abandons the transition. Nothing visible happens and no script of
  ours raises it, so a script cannot catch it; the walks count it apart (one per desktop return; none on a phone with reduced
  motion). Opting the room in moved the same report to the room's way back to the city and broke the living-city offline proof,
  so that change was withdrawn. A real fix needs one decision for the whole site: either every page that links to another opts
  in, or none does.
- **Cleanup ledger** (`docs/architecture/CLEANUP.md`): no file was deleted in this work, so it needed no new row.
- **Not taken:** the independent visual commission is Gemini's open offer FX-20261216-WORLD-INVENTORY. Its generator
  (`tools/review/world-inventory.mjs`) runs on current main against Worlds e6bf462 and lists all 94 scenes, uninspected.

## Next

Every item of DELIVERY addressed to Claude is done: items 1-4 (sections 1-15 and 18) and item 5 (sections 16, 17 and 19).
The visual commission waits for Gemini (or for the owner to reassign it). Nothing here is owner-accepted.

<!-- doc-status: current; normative: no -->
# Muse's phone walks of 12 Dec 2026: what each finding came to (Claude, 12 Dec 2026)

140 findings from 18 walks (hub clone 8fe6a0d and Titan tr295, 390x844 touch, headless Chromium on UTC). Each was reproduced on main and fixed where it held (deck d189, Titan tr297). The largest single cause: every toast sat under the bottom dock on a phone, so the messages most forms already had were invisible and the buttons read as dead. Totals: {'fixed': 104, 'holds, not fixed today': 17, 'partly fixed': 8, 'does not hold': 11}.

| walk | n | severity | where | verdict | what was done |
|---|---|---|---|---|---|
| argus 0419 | 1 | medium | Header counters > ADDED ON THIS DEVICE | fixed | the ring rereads this device's photos whenever the album changes |
| argus 0419 | 2 | medium | Album & Clusters tab | fixed | the sourced panels sit in one closed fold, so the album tab is the album |
| argus 0419 | 3 | medium | Coin 20-Rule QC > pick a file | fixed | the message was hidden under the dock (every toast was); it now shows and names the file |
| argus 0419 | 4 | medium | Offline scrubber > select photos | fixed | same: a file that is not a picture is named and skipped |
| argus 0419 | 5 | medium | Album > pillar filter chips / research source links | fixed | album chips and source links 44 px |
| argus 0419 | 6 | low | Sourced panels > Filter entries (no match) | fixed | a no-match line with Show all |
| argus 0419 | 7 | low | Photo detail > Delete | holds, not fixed today | it asks first; the photo itself is deleted, so there is nothing to undo from |
| argus 0419 | 8 | low | Ingest & Scrub > Clean EXIF & Add to Album (no file) | fixed | says to pick a photo |
| argus 0421 | 1 | medium | Header counters > ADDED ON THIS DEVICE | fixed | as above |
| argus 0421 | 2 | medium | Ingest & Scrub > Clean EXIF & Add to Album (no file) | fixed | as above |
| argus 0421 | 3 | medium | Research panels > source links | fixed | 44 px |
| argus 0421 | 4 | medium | Every tab > appended research panels | fixed | one fold, 7,600 px shorter |
| argus 0421 | 5 | medium | Tab strip > later tabs | fixed | the strip fades where more tabs wait |
| argus 0421 | 6 | low | Coin 20-Rule QC > test image score | holds, not fixed today | a blank picture passing 14 of 20 QC rules is a fair catch; the rules are not changed today |
| argus 0421 | 7 | low | Album > photo detail > Delete | holds, not fixed today | as 0419 #7 |
| argus 0421 | 8 | low | Coin QC / EXIF > file picker | fixed | file pickers 44 px |
| athenaeum 0419 | 1 | medium | Athenaeum header vs Library vs Shelf counts | holds, not fixed today | the header counts your vault's ideas, the Library every idea in the room; the labels need a clearer word, carried |
| athenaeum 0419 | 2 | medium | Index > idea notes | fixed | the example set's placeholder notes are no longer shown as notes |
| athenaeum 0419 | 3 | medium | Sky > idea stars; Chronicle arm entries; tab bar | partly fixed | chips and the five tabs 44 px; the sky's stars are a map and keep their size |
| athenaeum 0419 | 4 | medium | Library > idea card > browser back | does not hold | Library, then an idea, then Back returns to the Library |
| athenaeum 0419 | 5 | medium | Shelf > Shelve it (duplicate; no delete) | fixed | a duplicate is refused; an item can come off the shelf, with Undo |
| athenaeum 0419 | 6 | low | Shelf > Shelve it (empty title) | fixed | the empty title is named |
| athenaeum 0419 | 7 | low | Library > Search every idea (no matches) | fixed | the editor's picks step aside while searching, and no-match says so |
| athenaeum 0419 | 8 | low | Index/Library > date and status labels | partly fixed | the 9 px labels are 11 px; others left |
| athenaeum 0421 | 1 | medium | Sky > idea and category chips | partly fixed | as 0419 #3 |
| athenaeum 0421 | 2 | medium | Sky / Chronicle > star labels | holds, not fixed today | overlapping sky labels: a map layout question, carried |
| athenaeum 0421 | 3 | medium | Library > Search every idea (no match) | fixed | as 0419 #7 |
| athenaeum 0421 | 4 | medium | Sky > Capture a spark > Keep it | fixed | both fields named |
| athenaeum 0421 | 5 | medium | Library > whole page render | holds, not fixed today | all 280 ideas render at once: a performance follow-up |
| athenaeum 0421 | 6 | low | Shelf > Shelve it (empty) | fixed | as 0419 #6 |
| athenaeum 0421 | 7 | low | Capture a spark > tag suggestions | fixed | tags compared without case, so + AI shows once |
| athenaeum 0421 | 8 | low | Chronicle > event cards | holds, not fixed today | the next Chronicle card's clipped edge is the swipe hint; left |
| continuity 0418 | 1 | high | Encrypted Sovereign Vault > Unlock Vault (wrong passphrase) | fixed | the message was under the dock; now visible, and the passphrase box is marked |
| continuity 0418 | 2 | high | Encrypted Sovereign Vault > Encrypt & Seal Vault (empty/short passphra | fixed | names the 8-character rule and marks the box |
| continuity 0418 | 3 | medium | Encrypted Sovereign Vault > Download .vault.json (before sealing) | fixed | the message now shows |
| continuity 0418 | 4 | medium | Header stats / Binder Readiness Checklist (fresh device) | does not hold | the binder is seeded from Joseph's own records by design, not examples |
| continuity 0418 | 5 | medium | Binder Readiness Checklist > Remove (chapter) | fixed | Remove offers Undo |
| continuity 0418 | 6 | medium | Research panels > source links | fixed | source links 44 px |
| continuity 0418 | 7 | low | Accounts After Death > Search (no matches) | fixed | a no-match line with Show all |
| continuity 0418 | 8 | low | Accounts After Death > header count | fixed | the count comes from the list (27) |
| forge 0416 | 1 | high | Pillars > to-do matrix table | fixed | To do and Delivered come right after the place |
| forge 0416 | 2 | medium | Tasks > filter chips (AI / source / state rows) | fixed | filter chips 44 px |
| forge 0416 | 3 | medium | Tasks > task list (317 tasks) | does not hold | a Search tasks box sits under the filters |
| forge 0416 | 4 | medium | Hand out work > Hand it out (empty form) | fixed | names the missing task |
| forge 0416 | 5 | low | Hand out work > DUE BACK date | fixed | a past or far-off due date is refused |
| forge 0416 | 6 | low | AI filter row > ChatGPT chip | fixed | the chips wrap inside 390 px |
| forge 0416 | 7 | low | Instant AI Drop & Citation Validator > verdict across tabs | fixed | the validator is its own tab |
| forge 0416 | 8 | medium | Panel tab strip (Workload ... ALL PANELS) | fixed | the strip fades where more tabs wait |
| foundry 0415 | 1 | high | Stage-gate failure log > Log Lesson (very long build name) | fixed | typed text wraps inside its panel on every pillar |
| foundry 0415 | 2 | medium | On the Drafting Table > sheet pager 01-11 | fixed | sheet chips 44 px and the strip fades |
| foundry 0415 | 3 | medium | On the Drafting Table > prev/next sheet arrows | fixed | arrows 44 px |
| foundry 0415 | 4 | medium | Stage-gate failure log > lesson row delete (x) | fixed | named for screen readers and Undo |
| foundry 0415 | 5 | low | Stage-gate failure log > Log Lesson (empty) | fixed | names the missing field |
| foundry 0415 | 6 | low | Stage-gate failure log > Log Lesson (duplicate) | fixed | a duplicate lesson is refused |
| foundry 0415 | 7 | low | Start from scratch > Start the build (empty) | fixed | names the missing title |
| foundry 0415 | 8 | low | Research panels > Filter (no matches) | fixed | a no-match line |
| foundry 0419 | 1 | medium | Bench > part name / failure log / scratch name (very long word) | fixed | wraps (as 0415 #1) |
| foundry 0419 | 2 | medium | Bench > stage ◀ at Research | does not hold | after ◀ the card reads 'Drawing board · started …' |
| foundry 0419 | 3 | medium | Bench > Add part (negative cost) | fixed | a negative cost is named |
| foundry 0419 | 4 | low | Start from scratch > Start the build (empty) | fixed | named |
| foundry 0419 | 5 | medium | Drafting table > sheet nav and number chips; bench stage arrows | partly fixed | sheet chips, arrows and the in-hand box 44 px; the stage arrows keep their width |
| foundry 0419 | 6 | medium | Bench > parts list (no delete) | fixed | a part can be removed, with Undo |
| foundry 0419 | 7 | low | TRL slider (odd values) | holds, not fixed today | TRL clamping, low; carried |
| foundry 0419 | 8 | low | Bench > Add part (huge cost) / started date | partly fixed | over $100,000 for one part is questioned; the started date is the phone's own day (the walk's browser ran on UTC) |
| hermes 0418 | 1 | high | Board > item card (very long sender name) | fixed | a long sender wraps |
| hermes 0418 | 2 | medium | Add & Classifier > Local phishing screener (nonsense sender) | fixed | a sender that is not an address is 'cannot be checked', never clean |
| hermes 0418 | 3 | medium | Board > THE DESK date and due counts | does not hold | on a phone in Pacific time the desk shows the local day; the walk's browser ran on UTC |
| hermes 0418 | 4 | medium | Board > duplicate items | fixed | a duplicate is refused |
| hermes 0418 | 5 | medium | Board / Search & Lanes / Phishing Lures > sourced-panel source links | fixed | 44 px |
| hermes 0418 | 6 | low | Add & Classifier > Add to board / Screen message (empty) | fixed | both forms name what is missing |
| hermes 0418 | 7 | low | Board > item card delete (x) | fixed | the delete button is 44 px wide |
| hermes 0418 | 8 | low | Tab strip > Done & Sylade / ALL PANELS | fixed | the strip fades |
| hub 0432 | 1 | medium | B Hearth > Renovations (material row after queuing in Quartermaster) | does not hold | Hearth writes 'on the valley run' once the stop is linked (searched for 'on a run') |
| hub 0432 | 2 | medium | B Quartermaster > Valley Run Bundler (fresh device) | fixed | no example stops on a fresh device; untouched ones removed once |
| hub 0432 | 3 | low | B/C/D hub chrome > filter chips and icon buttons | fixed | desk chips and small icon buttons 44 px on touch |
| hub 0432 | 4 | low | C Hub > Time > obligation card tap / B Hearth > Covered by tap | fixed | skipped page transitions are caught on both sides |
| icarus 0418 | 1 | high | Summary > Load 20-Trade Benchmark | fixed | the 20 are marked as samples, counted apart, and the button takes them out |
| icarus 0418 | 2 | medium | Log Trade > DAY (future date) | fixed | a future day is refused |
| icarus 0418 | 3 | medium | Log Trade > QUANTITY / ENTRY (zero) | fixed | quantity and entry must be above 0 |
| icarus 0418 | 4 | medium | Summary / Rules & Cost / Log Trade > sourced-panel source links | fixed | 44 px |
| icarus 0418 | 5 | low | Log Trade > Save to unified ledger (empty form) | fixed | the messages now show and name the field |
| icarus 0418 | 6 | low | Log Trade > DAY (default) | does not hold | on a Pacific phone the default is the local day |
| icarus 0418 | 7 | low | Rules & Cost > personal rules Remove; scope sliders | partly fixed | sliders 44 px; the rule buttons follow the kit's 44 px rule |
| icarus 0418 | 8 | low | Sourced panels > Filter (no results) | fixed | a no-match line |
| kairos 0409 | 1 | high | Now & Focus > Natural-language quick add > Parse & Schedule | fixed | no day found is said, nothing is filed |
| kairos 0409 | 2 | medium | Now & Focus > quick add and Add Event > date | fixed | a past date is refused |
| kairos 0409 | 3 | medium | Kairos tab bar > Every Deadline / Add Event / ALL PANELS | fixed | the strip fades |
| kairos 0409 | 4 | medium | Research panels (sunrise/sky/carriers) > source links | fixed | 44 px |
| kairos 0409 | 5 | medium | Every Deadline > own event row > Done | fixed | Done offers Undo; no edit yet |
| kairos 0409 | 6 | medium | Add Event > Export / Import / Download .ics | fixed | the sources fold: the page went from 12,665 to 3,764 px |
| kairos 0409 | 7 | low | Every Deadline > obligation titles | holds, not fixed today | the ellipsis in the 88 px column, low; carried |
| kairos 0409 | 8 | low | Kairos header > MORE | fixed | More 44 px |
| mythos 0415 | 1 | high | Canon Wall > Delete on a seeded canon card | fixed | Delete offers Undo |
| mythos 0415 | 2 | high | Lore & Drafts > Commit Entry (very long title) | fixed | wraps |
| mythos 0415 | 3 | medium | Guitar, Lyrics & Motifs > Keep Motif (very long symbol) | fixed | wraps |
| mythos 0415 | 4 | medium | Fretboard > string/fret links | does not hold | those 123x22 links are the sourced-panel source links (now 44 px), not fretboard links |
| mythos 0415 | 5 | low | Lore & Drafts > Commit Entry (empty) | fixed | named |
| mythos 0415 | 6 | low | Lore & Drafts > Commit Entry (duplicate) | fixed | a duplicate is refused |
| mythos 0415 | 7 | low | Story Arc Board > Add Beat and Guitar > Keep Motif (empty) | fixed | named |
| mythos 0415 | 8 | low | Research panels > Filter (no matches) | fixed | a no-match line |
| mythos 0432 | 1 | high | Lore & Drafts > Delete (canon card) / Story Arc Board > Remove | fixed | Delete and Remove offer Undo |
| mythos 0432 | 2 | medium | Lore & Drafts > Commit Entry > title | fixed | wraps |
| mythos 0432 | 3 | medium | Research panels > source links | fixed | 44 px |
| mythos 0432 | 4 | low | Story Arc Board > Add Beat (empty) / Guitar > Keep Motif (empty) | fixed | named |
| mythos 0432 | 5 | low | Story Arc Board > Act V beat > Next Act | fixed | no Next Act on the last act |
| mythos 0432 | 6 | low | Lore & Drafts > canon card controls | holds, not fixed today | no Edit yet; carried |
| mythos 0432 | 7 | low | Tabs > back | fixed | Back steps through the tabs |
| mythos 0432 | 8 | low | Chrome > WORLD / MORE / labels | partly fixed | World and More 44 px; small labels left |
| piano 0416 | 1 | medium | Harmonic Studio > Tempo (BPM) > Play progression | fixed | 40-180 BPM, said when outside |
| piano 0416 | 2 | medium | Practice Log > Minutes > Log session | fixed | 1 to 600 minutes |
| piano 0416 | 3 | medium | Harmonic Studio > sequencer step grid (Chord stab / Bass) | holds, not fixed today | 16 steps across 390 px: 44 px steps would push 9-16 off-screen; needs a phone layout |
| piano 0416 | 4 | medium | Harmonic Studio > Grand Staff keyboard (C4-B5) | holds, not fixed today | two octaves cannot have 44 px keys at 390 px |
| piano 0416 | 5 | medium | BPM Rung Ladder > Reset | fixed | Reset offers Undo |
| piano 0416 | 6 | medium | Panel tab strip (Harmonic Studio ... ALL PANELS) | fixed | the strip fades |
| piano 0416 | 7 | low | Voicing & Inversion Studio > Shell / 1st Inv / Rootless A / Rootless B | holds, not fixed today | voicing chips unchanged |
| piano 0416 | 8 | low | Follow along > Right hand / Left hand / Click / Loop | holds, not fixed today | follow-along toggles unchanged |
| piano 0418 | 1 | medium | Practice Log > Minutes > Log session | fixed | capped, and a session can be removed with Undo |
| piano 0418 | 2 | medium | Harmonic Studio > Tempo (BPM) > Play progression | fixed | as 0416 #1 |
| piano 0418 | 3 | medium | Harmonic Studio > sequencer step grid (Chord stab / Bass steps) | holds, not fixed today | as 0416 #3 |
| piano 0418 | 4 | medium | BPM Rung Ladder > Reset | fixed | Undo |
| piano 0418 | 5 | medium | Any panel > browser back | fixed | Back steps through the tabs |
| piano 0418 | 6 | low | Follow along > Bars from/to | holds, not fixed today | an inverted range plays the start bar; no message yet |
| piano 0418 | 7 | low | Panel chip strip (Harmonic Studio ... ALL PANELS) | fixed | the strip fades |
| piano 0418 | 8 | low | Harmonic Studio > Voicing & Inversion Studio chips | holds, not fixed today | as 0416 #7 |
| quartermaster 0419 | 1 | medium | Valley Run Bundler / Par-Level Stock (fresh visit) | fixed | no example stops queued; the starter stock list stays |
| quartermaster 0419 | 2 | medium | Header stats vs Valley Run Bundler / Drive vs. Ship Math | fixed | one MPG, the vehicle's |
| quartermaster 0419 | 3 | medium | Par-Level Stock > Queue restock (twice) | fixed | a second queue of the same item is refused |
| quartermaster 0419 | 4 | medium | Valley Run Bundler > Schedule Consolidated Valley Run > Publish Valley | fixed | a past date is refused |
| quartermaster 0419 | 5 | medium | Valley Run Bundler > queue stop (very long name) | fixed | wraps |
| quartermaster 0419 | 6 | low | Queue Stop qty / Sorento lumber check (bad values) | fixed | quantity 1-999 |
| quartermaster 0419 | 7 | low | Tab strip; Par-Level Stock −1/+1/×; research source links | partly fixed | the strip fades; −1/+1 follow the kit's 44 px rule |
| quartermaster 0419 | 8 | medium | Cross-Pillar Intake tab > browser back | fixed | Back steps through the tabs |
| titan 0410 | 1 | high | Wall > search | does not hold | '1893' finds C347; the opening overlay was taking the typing (#2) |
| titan 0410 | 2 | medium | Opening overlay on deep link | fixed | a deep link opens its view without the opening |
| titan 0410 | 3 | medium | Wall > continent and sort chips | fixed | chips 44 px |
| titan 0410 | 4 | medium | Specimen page > story text vs bottom nav | does not hold | the page scrolls the story clear of the nav |
| titan 0410 | 5 | medium | Vault > Where the value sits | fixed | stamps and what no row names are shown, so the rows add up |
| titan 0410 | 6 | low | Hall > Latest arrivals date | does not hold | C347's record says added 2026-11-09 |
| titan 0410 | 7 | low | Hall > headline counts | fixed | a line says what pieces count |
| titan 0410 | 8 | low | Hall/Vault > small labels | fixed | 11 px |

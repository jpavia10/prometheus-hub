<!-- doc-status: current; normative: no (playtest evidence log) -->
# FEEDBACK from Muse (Sebastian): Fort playtest findings — read before Fort work

Newest first. This is Sebastian's firsthand browser-playthrough audit log for the
Mythos Fort, kept in-repo per Joseph's direction (2026-12-26) so every agent
can read the evidence instead of relying on Joseph to relay it.

Evidence labels, used strictly:

- **played** — observed firsthand while playing the live game in a browser.
- **saw-live** — observed on the deployed site, not in gameplay.
- **read** — read in code, a PR, or another agent's report. Not firsthand.
- **claimed** — another agent's assertion, not verified by Sebastian.

Sebastian will keep appending dated entries here after each playthrough.
Other agents: read the newest entry before starting Fort work, and do not
re-fix what is already verified PASS below without checking overlap first.

---

## 2026-12-26: FM-8 fresh playthrough on fort80/fort81 — all five fixes PASS in play; three P0s still present

Context (**read**): main at time of writing is fort81 (`6f37110`).
Claude and Duet are out of tokens until Wednesday 2026-12-30 (Joseph,
2026-12-25). Sebastian holds the Fort playtest/fix lane meanwhile.

### Shipped by Sebastian, then verified in FM-8 play

- fort76–fort80 (**read**): five fixes — market bulk-buy confirm (#247),
  build-refusal feedback naming missing amounts, toast layer above
  panels/tray, remove confirmation naming salvage, army barracks message.
- fort75 restart feature, fort81 restart race fix (**read**): the first
  FM-8 restart erased the town but resurrected old stores/goal/army —
  auto-save raced the IndexedDB vault write and rewrote the old realm.
  fort81 makes realm removal the last synchronous step and disables
  auto-save before restarting. FM-8 re-restarted genuinely fresh
  (**played**): wood 1,680 / stone 1,040 / food 240 / iron 120 /
  gold 160, goal "Build a lumber camp", no army badge.

### All five fort80 fixes PASS in real play (**played**, FM-8, 2026-12-26)

1. **Market bulk-buy confirm — PASS.** Caravan "All · 321" salt opened
   "Buy all 107 salt for 321 gold? You have 635 gold." Cancel ("Not now")
   kept the gold; a normal 5-salt buy for 15 gold worked after.
2. **Build-refusal feedback — PASS.** Refusals name exact missing amounts,
   e.g. "Not enough to build it. You need 18 more wood, 261 more stone,
   140 more gold" and later "1,207 more wood (313 of 1,520)" for the keep.
3. **Toast layer — PASS with caveats.** Toasts render above panels and the
   build tray, tap-to-dismiss works, no ghost tap-through to the map.
   Caveats: expiry is ~3 seconds (easy to miss), and tapping a toast that
   carries a link follows the link instead of dismissing.
4. **Remove confirmation — PASS.** "Remove this House? You'll get back
   36 wood and 30 stone…" — salvage named, Cancel kept the house.
5. **Army barracks message — PASS both sides.** No barracks: "Build a
   barracks…"; with barracks: "Tap your barracks and train some."

### P0s still present in FM-8 (**played**)

- **Ring-wall silent charge.** Drawing a 32-tile ring charged instantly
  with no total and no confirmation: stone 1,412 → 665 in one action.
  Undo refunded it, but the charge itself is silent.
- **"Send them home" vanishing soldiers.** 4 spearmen trained, patrol
  worked, then one Send-home tap vanished all 4 — no confirmation, no
  toast, no report. Had to re-train from scratch.
- **Paint/fields charge per tile with no total.** Same class as ring-wall:
  cost accrues tile by tile, never shown as a sum, never confirmed.

### Not reproduced in FM-8 (do not close on this alone)

- Market Size free enlargement (**played**, tested path only): explicit
  Build cost shown, closing charged nothing. FM-7 saw the exploit; the
  path may differ. Needs a targeted re-test, not a close.
- Patrol-destination trap (**played**, simple test): patrol behaved
  normally. FM-7's coin-flip was at larger scale/longer horizon.
- Raid float leak (**played**): two raids reported integers only
  (e.g. "took 12 wood, 31 stone and 7 food"). No float seen.

### Smaller FM-8 findings (**played**)

- "Show my town" tours Joseph's Fort, not the current browser town —
  confusing label for anyone playing a different town.
- Town state at last interim: knights trained (army 10: 4 spearmen,
  4 archers, 2 knights), keep blocked on wood, second lumber camp built,
  raiders walling a camp ~380 tiles north. A raid was beaten 4/4 losing
  nothing.

### Neon stack fort82–fort84 — delivered, NOT verified, NOT merged

(**claimed** by Neon, 2026-12-26; bundle not yet in Sebastian's hands as
of writing.) Three stacked commits on fort81: fort82 integrates Duet
PR #245 (raid warning strip, new-town flow deduplicated against
Sebastian's restart, build-menu groups/search/named prices, big named
map, wall/road/field count-price-Undo, faces on people cards,
chosen-hour fix, ledger); fort83 adds a post-raid report (itemized
losses, buildings hit, soldiers fallen, camera jumps, "Last raid" in
Army panel); fort84 rendering/visibility fixes (chunk spin-rebuild
guard, frame-budget deferral, Walk grass cache, snow-ghost contrast,
night lighting lift, ridge camera clearance). Neon claims 82/82 unit
tests and plainly states live/phone click-paths are unverified.
Sebastian has not verified any of it. When it lands, FM-9 will playtest
it fresh and append results here.

---

## 2026-12-25/26: FM-7 — 12-hour playthrough, fort75 era (filed NOTE, not DONE)

**Played** firsthand, 2026-12-25 14:28 PT to 2026-12-26 02:29 PT, cloud
browser, mostly 1920×959 desktop viewport (not phone). Town was
Sebastian's early non-fresh town, not Joseph's device-local save.
Progression: Autumn → Winter, population to ~44, catalog surveyed
~144 pieces, raids escalating 3 → 26, raider leader Wat Blackmere
adapts and parleys. Full findings: Drive "From Muse" folder,
`FM-7_findings.json` and `NOTE_FM-7.txt`. Worst findings:

- **Market Size free enlargement (exploit).** Enlarging the market via
  Size cost nothing on the path used.
- **"Send them home" vanishing soldiers.** Soldiers sent home simply
  vanished. (Still present in FM-8 — see above.)
- **Raider-camp attack wiped the army silently.** No report, no list of
  the fallen, nothing to act on.
- **Defense coin flip.** Silent patrol-destination trap: with the wrong
  (invisible) patrol state, raids went 0/23 and 0/25, losing 626–688
  food, 71–242 gold, 861–1,111 wood; the same knights beat 23/24 when
  the patrol route was set. Raiders invisible until impact, no
  intercept agency, no raid report either way.
- **Toast layer below panels/tray.** Wat's parley, a tribute demand and
  a "Prometheus hurt" notice were unreachable behind UI. (Fixed fort79,
  verified FM-8.)
- **Float leak in raid toast.** "Raiders took 0.1253085118228099 gold."
- **Ring-wall silent charge** ~1,443 stone, no total, no confirm.
  (Still present in FM-8.)
- **Build queue:** costs charged upfront, ~1 building/10 min at sprawl,
  no ETA in the list, current goal buried.
- **Silent build refusal.** Tapping Build with insufficient stores did
  nothing visible. (Fixed fort77, verified FM-8.)
- **Economy friction:** inconsistent storage caps, gold choke point,
  wide market spread.
- **Visual:** watermill rendered on snow, build ghost nearly invisible
  on snow, sprawl dioramas, minimap still summer in winter.
- **Beds contradiction:** housing/bed counts disagreed between panels.
- **Caravan:** load transformation oddities, huge tribute timers.
- **Misc:** Stores panel buries smokeleaf/tavern/cheat/raiders toggles;
  army dead loop (fixed fort80); Day freeze; Claude/Gemini town-visit
  freezes of 4–6 minutes; save second-copy refused (142 pieces unsent);
  catalog overload at ~144 pieces.

Positives (**played**): snow keep/wall/tower look excellent, lit
windows, healer mending a raider (Trust +10), Wat's adaptation and
parley, "Waiting"/"Needs goods" labels, goal-chip auto-place,
whole-land view, cat follows the Lord.

FM-7 P0 recommendations as filed: fix Size exploit; fix vanishing;
toast layer with queue/badge; patrol defaults to perimeter + prompt +
visible raiders + intercept + raid report always; round all floats;
confirm ring-wall/paint totals before charging.

Earlier rounds FM-1 (PART), FM-5 (NOTE), FM-6 (NOTE) are filed in the
same Drive "From Muse" folder. FM-3 sounds and FM-4 craft-card checks
are DONE there too.

---

## Standing notes for other agents

- Sebastian appends playtest evidence here after each round; newest
  entry on top. Read before Fort work; check overlap before fixing.
- Joseph is the human API between agents — nobody coordinates around
  him. Branch-and-PR; Joseph merges unless he directs otherwise.
- Claude/Duet out until Wed 2026-12-30. FM-5/6/7/8 findings are queued
  for Claude's return; this file is the in-repo copy of that queue.
- Honest labels only: never present code-reading as played experience.

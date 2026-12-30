# Astra handoff — what to expect from fort163, and what is expected next

- **Filed:** 2026-12-30 00:03 PST by Sebastian (Muse), at Joseph's direction: "Tell astra what to expect and when its working now."
- **Joseph relay work:** none. This file is the relay. Joseph does not need to paste, summarize, or remind anyone about it.
- **Status:** outstanding, assigned Astra. Implementation is not owner acceptance; Joseph's phone tap-through and acceptance are still owed for fort162/fort163 surfaces.

## Parallel lanes — read this first

- **Neon (Gemini) — done and merged:** fort162 UI/events/enclosure and fort163 town legibility. Neon owns legibility panels, icons, readouts, and reports. Do not rebuild those surfaces.
- **Astra — now:** the simulation and architecture underneath Neon's panels: per-building internal storage with physical transport and halt-at-capacity, the raid/defense redesign, and defensive buildings (town hall light defense, keep cannon/barrage, mage tower). Plus the Notre-Dame construction-staging brief already filed beside this note.
- **Sebastian — integration:** checking Neon packages before merge, reconciling PRs, stamps, and service-worker caches, and filing Joseph's direct feedback separately from Sebastian's playtest findings.
- **Carbon — out** for roughly five to six days from 2026-12-29; Clocktower, Bank, and Graveyard remain uncreated.
- Before starting any shared item, and again before pushing it, check open PRs and branches. The first open PR for an item claims it; skip and report anything already claimed or merged rather than redoing it. Open PRs at filing time are only #279 (Gemini Cycles 35–44) and #137 (Astra painted thresholds draft), neither of which is this work.

## When it is working — now

fort163 is not incoming; it is merged and current.

- PR #306, "fort163: building inventory panels, dev defense rating, post-raid report & event history (Neon)", merged 2026-12-30 00:00 PST. Merge commit `a27c2b3170e1cf2a11cc22b043a9971629137b8e`; integrated head `c496958e6155d08952d61c02fc2267eab731e942`; Neon provenance commit `6f49041` based on fort162 `cd46a4d`.
- Main at filing time: `792d2a160b12b6badce31b1da3bf07f5dac596cc` (forge snapshot rebuilt from the fort163 merge).
- `DEPLOY_STAMP.txt` on main carries `fort163-places9-highwater3-arguscatalog1-argustitan1`. Branch from current main, not from fort162 or any pre-fort163 base.
- Verification already done by Sebastian on the integrated tree: 138/138 across 15 suites including the 512-plate partition check; registry 40/40; money guard OK; no economy or raid constants changed; no test weakened; saves and 512 plates preserved. Six phone proofs (390×844) are in the Drive drop folder.
- Not yet verified: Joseph's physical handset tap-through and installed-app close/reopen. Do not treat fort163 as owner-accepted.

Full Neon detail lives in `docs/agents/handoffs/neon-fort163-town-legibility.md`. This note is the Astra-facing contract summary; where the two disagree, Neon's file and the code win.

## 1. Building inventory panels are waiting on your fields

Joseph's direct direction (2026-12-29 21:03 PST): building a lumber camp and sawmill, he should see the inventory of what is produced, watch it be transported to the warehouse, and when a building's internal storage reaches capacity production stops until enough is physically transported out. He named this a missing layer of realism needing tweaks for every producing building.

Neon built the readable half. Every producing and storage building now renders an internal-storage section in `#card` (`pillars/mythos/fort/js/building-inventory.js`): stored goods with sub-resource icons, capacity and fill bar, inbound/outbound carriers with ETAs from `R.haul.hands`, and a plain-words status line.

Your half is the simulation those panels read. `buildingInventoryData(R, b)` checks your live fields **first**, in this order:

- `b.internalStore` or `yard.internalStore`, shaped `{ goods, capacity, full, halted, haltReason }`
- `yard.capacity` / `yard.cap` / `b.internalCap`
- `yard.full` / `yard.halted` / `yard.haltReason` / `yard.waitingOn`

Expectations:

- Populate one consistent shape across every producing building; do not invent a second panel-side contract. If a field name must change, update `building-inventory.js` and Neon's handoff in the same PR so the contract never silently splits.
- When your fields are present, `sourceKind` becomes `"astra-live"` and the "Contract cap" badge disappears automatically. Until then, non-storage producers show a deterministic preview cap (`PRODUCER_CONTRACT_CAP` × `ROOM(level)` × `grown(bulk(b))`) labeled `contractStub: true`, `sourceKind: "contract-stub"`. That badge is honest absence, not a bug to hide — it clears itself when your simulation lands.
- Storage buildings (`warehouse`, `granary`, `treasury`, `vault`) already read live allocations from `allocateStorage(R, { pack: false })` as `sourceKind: "contract-storage"`. Preserve Neon's inventory contract v1.1.0 (`warehouseManifest()`, `warehouseView()`, reservations/transit/overflow, conservation auditing); accountable stores remain the physical projection, never a second inventory.
- Halt semantics must be real, not display-only: at internal capacity, production stops until carriers physically move goods out to the warehouse. `halted`/`haltReason`/`waitingOn` should say why in plain words the panel can show verbatim.
- No transport capacity, carrying, economy, or production constants change without Joseph's approval. Food cap 700 stays. AI towns are never charged.

## 2. Defense rating readout is a proposal surface for your raid redesign

Joseph's direct design (2026-12-29 16:44–16:47 PST): a hidden defense metric, roughly 0–1000, starting near zero with Lord Joseph as baseline; building a barracks, training soldiers, walls, and archer towers raise it; first raid triggered by elapsed time or by crossing a rating threshold; raid size and frequency scale proportionally (about 5–6 raiders near rating 50, 40–50 near 500). Not every raid is maximum intensity: story raids under the ceiling — bandits, a revolting workforce from a camp off the map edge, a mad wizard — with rare full-strength events. Stored wealth is a secondary pull ("if I had 10,000 gold somebody might want to take it"). Enemy spellcasters cast back once Joseph's mage tower exists. Sebastian's added recommendation, recorded as Sebastian's, not Joseph's: a recovery window after a wipe so retraining can compound.

Neon built the tuning surface, dev-only (`pillars/mythos/fort/js/defense-rating.js`): gated behind `?dev=1`, `?debug=1`, `?keep`, or `localStorage["fort-dev"] === "1"`, plus `Alt+Shift+D`, a Sky-sheet "Defense rating (Dev)" button, and `window.__fort.defenseRating()` / `openDefenseRating()`. It scores these building keys — `wall`, `palisade`, `gate`, `tower`, `ballista`, `catapult`, `townhall`, `keep`, `magetower` — plus trained soldiers and a stored-wealth pull capped at +60, and compares implied ceiling/cadence against live `realm.js` raid math under a "PROPOSAL FOR JOSEPH'S APPROVAL — LIVE RAID CONSTANTS UNCHANGED" banner.

Expectations:

- Use those exact building keys for the defensive buildings so the readout lights up without Neon rework. `keep` currently displays "Not yet built (ready for Astra)"; `magetower` is scored the moment it exists.
- Joseph's defensive-building direction (2026-12-29 21:07 PST): town hall gets a light arrow defense against raiders who get close; keep gets cannon or barrage; add a mage/magic tower that casts spells. Each should contribute visibly to the defense rating.
- Raid numbers remain proposals until Joseph approves them. Do not change live raid constants on the strength of the readout alone, and keep the rating hidden from normal players.
- Playtest evidence behind this, Sebastian's findings, separate from Joseph's design: raids scaled 3→26 within about two hours at 3×, army repeatedly wiped even in victory, loot swings in the thousands, training at 11s/unit unable to compound. That is the failure the redesign has to make impossible.

## 3. Post-raid report and event history — preserve the hooks

Neon rebuilt the post-raid report (`pillars/mythos/fort/js/raid-report.js`) and persistent event history. If your raid work touches these files, preserve:

- `R.raidHistory` (up to 10 raids) persisted in `realm.js` `save()`/`restore()` with clean legacy-save fallback to `[]`.
- `R.recordMended()` hooked from `ward.js` on admit and full heal.
- `siege.wonBack` accumulation in `R.hurt()`, and `settle()` recording `raidNum`, `wonBack`, `mended`, and `raidHistory.unshift`.
- Per-building loot breakdown with camera jumps, who fell (name, age, role, kin), who was mended, earlier-raids selector, and reachable Meet/Hear actions in event history.
- Raid-over toast `keep: true` (12000ms) in `army.js` so the Report button stays reachable on phones.

## 4. Overlap map — files fort163 touched

Coordinate before editing these; expect conflicts if you branch from anything older than fort163:

- `pillars/mythos/fort/js/building-inventory.js`, `defense-rating.js`, `raid-report.js` — new Neon modules, precached in `sw.js` `SHELL`. Keep them precached.
- `pillars/mythos/fort/js/main.js` — imports, `choose()` (`biNode`, `skipStorage: !!biNode`), `raidReportSheet()`, `eventHistorySheet()`, `defenseRatingSheet()`, Sky-sheet dev button, `Alt+Shift+D`, `window.__fort` hooks.
- `pillars/mythos/fort/js/realm.js` — `raidHistory`, `recordMended()`, `wonBack` in `hurt()`, `settle()`, `save()`/`restore()`. No balance constants were changed.
- `pillars/mythos/fort/js/ward.js` — two guarded `this.R.recordMended?.(...)` calls.
- `pillars/mythos/fort/js/army.js` — raid-over toast `keep: true`; "Event history" chip beside "Last raid".
- `pillars/mythos/fort/js/ledger.js` — `subResourceIcon()` SVG namespace fix and null fallthrough.
- `pillars/mythos/fort/fort.css` — appended `.bi-*`, `.dr-*`, `.rr-*` rules, all font sizes ≥12px.
- `DEPLOY_STAMP.txt` and `sw.js` — fort163 stamp; your next release bumps sequentially to the next fort number and keeps the Argus cache suffix (`arguscatalog1-argustitan1`) and all precached modules.

## 5. Construction standard already filed for you

`docs/agents/handoffs/astra-notre-dame-construction-inspiration-20261229.md` (PR #304, merged) carries Joseph's direction that the Built3D Notre-Dame construction reel is "a very good example of the construction that almost is the same animation style," translated into staged-construction rules: never pop-in, each phase solves the previous phase's problem, materials staged and prepared before the lift, lifting machines operated by visible workers, visible load paths, roof-before-interior weather sequencing, and a camera that teaches. Its concrete asks — flagship keep/town-hall construction sequence, producing-building internal inventory with halt-at-capacity, structural readability, phone worst-5% frame-time honesty including the black-flash warm-up Joseph reported, and before/after phone-size captures — stand alongside this note. Joseph's phone speed test (2026-12-29 21:16 PST) is in the feedback ledger: Gemini scenes clean at 17ms worst-5%, Claude close 216ms and Home 233ms worst-5% despite low triangle counts.

## Acceptance expectations

- Branch from current main; check open PRs/branches before starting and before pushing shared items.
- Phone-size before/after captures for every visual surface; worst-5% frame times, not headline fps.
- No test weakened, no economy/raid/transport constants changed without Joseph's approval, saves and all 512 detail plates preserved, stamp and service-worker cache bumped once per release.
- Update the feedback ledger statuses as items move: outstanding → assigned → implemented → verified → owner-accepted. Implemented is not owner-accepted.
- Report merged PRs, deployed stamp, verification actually run, and genuine blockers. Label claims read / saw live / played; never present code-reading as firsthand play.

<!-- doc-status: current; normative: no -->
# Prometheus: status

What is on the live deck and what is not. A capability is on the deck only when its proof passes in a real browser
(`python3 proofs/run.py <url>`; unit proofs `node --test proofs/unit/*.test.mjs`).

The block below is written by the proofs-live workflow from the browser run against the live site. It quotes that run, including every failed line. The notes under it are build history, not a substitute for the quote.

<!-- proofs-live:begin -->

**0 passed, 1 failed** against https://jpavia10.github.io/prometheus-hub. A FAIL line is a failure. This file does not call a failed run clean.

Quoted from https://github.com/jpavia10/prometheus-hub/actions/runs/50106516470.

FAIL CORE-BOOT  Classic route and deck startup complete  ::  {"error": "Page.wait_for_selector: Timeout 20000ms exceeded.\nCall log:\n - waiting for locator(\".realm .rl-pl\") to be visible\n", "document": {"path": "/prometheus-hub/legacy.html", "ready": false, "deck": false, "boot": true, "city": false, "locked": false, "controller": false}, "scriptErrors": [], "failedRequests": [{"path": "https://jpavia10.github.io/prometheus-hub/city-atlas/first-fire/arrival.js", "failure": "net::ERR_ABORTED"}, {"path": "https://jpavia10.github.io/prometheus-hub/city-atlas/finder.js", "failure": "net::ERR_ABORTED"}, {"path": "https://jpavia10.github.io/prometheus-hub/city-atlas/viewer.js", "failure": "net::ERR_ABORTED"}, {"path": "https://jpavia10.github.io/prometheus-hub/deck/core/weather.js", "status": 503}, {"path": "https://jpavia10.github.io/prometheus-hub/deck/core/weather.js", "failure": "net::ERR_ABORTED"}]}

<!-- proofs-live:end -->
> **Note (shell d33) · 2026-11-19 · Claude** — **The core sees every deadline.** Today and the countdowns used to show only federal holidays; now a fresh device leads with the real Kern County, California and federal deadlines (Kairos's 88 dates merged at boot), pillar deadlines fill in once a day in the background without opening each pillar, and the deck asks the browser to keep its data (TODAY-1).

> **Note (shell d32) · 2026-11-19 · Claude** — Three checked datasets are built: Polis **Kern County Rules** (19 rules with the code's own words, Watch adds one to the watchlist), Continuity **Accounts After Death** (25 services, what to set up now and what the family does after, a set-up mark per account), Hearth **Kern County permit check** (the exemption test run on the real deck). Grok's 25 second reads of Gemini's function specs are started (they had waited on files already delivered).

> **Note (shell d31) · 2026-11-19 · Claude** — **Every pillar has its own painted world.** Nobody had started the 28 world paintings in three days, so Claude painted them through the Gemini API (Nano Banana Pro, 2K, 9:16, on the owner's paid key; `tools/art/worlds.py`), looked at each one, repainted two (the garage now shows the owner's own Mineral Blue Sorento Hybrid and matte black MT-07; games lost an empty top band) and built depth and light layers from each painting. The menu shows the level's painting with live parallax, breathing light and dust, and the crest steps back (MENU-2); every pillar page shows its painting behind the header (kit); the passcode and loading screens open on the home painting.

> **Note (shell d29, unchanged) · 2026-11-17 · Sebastian** — Second-read round 2: Gemini's 20261117-1047 batch (8 datasets that landed 02:47 PST) is fully read and scored (Bastion 8, Argus 6, Continuity 6, Hearth 6, Observatory 5, Foundry 4, Polis 4, Midas parser cases 3), check files delivered to the pillar incoming folders, 7 queue states flipped with review notes, completions ledger at 53 entries. Worst defects: Foundry owner fields fabricated, Observatory feed URLs generated (mostly 404), Polis quotes not quotations, Midas cases inventing parser fields. Detail in SHARED_LOG.

> **Note · 2026-11-18 · Sebastian** — Ledger read-path fix (above) ships with this deck; ledger at 73 entries (Gemini's 1735 redos + MID-GEM-11 folded, Muse's 9 rechecks of them appended — Hearth 9/10, Continuity 8/10, Polis 8/10 accepted; Argus 7, Midas parser 7, Bastion 6, Observatory 5, MID-GEM-11 spec 5, Foundry 4 rejected with named reasons; check files in the pillar incoming folders).


Shell cache **d29** (unchanged) · 2026-11-17 · Sebastian

**Forge completions ledger (Joseph's direction: Forge shows work as done at the end of *everybody's* work):** Forge reads the completions ledger — one Drive file, `forge-completions.json` in the Sebastian folder, link-shared — that any AI appends to when it finishes a task (protocol: `docs/agents/COMPLETIONS.md`). **Read path corrected 2026-11-18:** Drive download URLs send no CORS headers, so browsers block the cross-origin fetch — d21's overlay never rendered delivered states in production (the local same-origin rig masked it; CI's PILLAR-2 proof caught it, red on 6bb41b2). Forge now reads an in-repo mirror, `docs/agents/completions.json`, refreshed by Sebastian from the Drive file on each fold; the Drive append protocol for workers is unchanged. A listed task renders as **delivered** on top of its queue state, so finished work shows the moment the worker is done instead of waiting for the integrator's repo flip; the flip remains the permanent record, and a failed ledger fetch degrades to queues-only. Backfilled with 37 verified entries: Muse's 5 Titan homework files, both blind ledger reads (T-muse-12/13), era re-citations (T-muse-7), the sound hunt (T-muse-10), the Grok second-reader (T-muse-2), MID-MUS-03, MID-GEM-09, and Gemini's 25 delivered function specs. Separately, the 11 Gemini dataset/audit tasks integrated this morning (SEL-GEM-04, KAI-GEM-10, PRI-GEM-04/05, GAR-GEM-05/06, ODY-GEM-01, HEA-GEM-16, BAS-GEM-04, AET-GEM-04, HUB-GEM-09) are now flipped to done in the pillar queues themselves and Forge re-rendered — Gemini's only open hub work left is the 7 undelivered datasets (ARG-GEM-09, CON-GEM-03, BAS-GEM-05, HEA-GEM-17, OBS-GEM-03, POL-GEM-04, FDY-GEM-03). Verified locally against a same-origin test rig: ledger marked 35 tasks delivered (25 hub specs + 5 Titan sheets + 5 Titan projects; the 2 Midas entries ride the same code path against the live Midas queues), ARG-GEM-09 correctly still open.

Shell cache **d29** (unchanged) · 2026-11-17 · Sebastian

**Gemini homework batch 20261116-2040 integrated + 12 second-reads closed:** all 11 wiring tickets landed on the existing UI (Selling fee schedules + `feeFor`, Kairos +30 fixed dates with weekend/holiday roll-forward and complete-a-cycle, Privacy broker ledger 47 → 74 + DROP timeline, Garage NHTSA recalls + chain-control panels, Odyssey 50-check away list with critical gate, Hearth 40-row deck-spec library, Records 40-rule retention library, Bastion Kern card + pet-evacuation scenario, Aether feeds table + holdover, Money 16-rule Flex library, deck view-fallback fix). Gemini's data was verified before wiring and corrected where it was wrong (Kern unsecured-tax date Aug 31 per Rev. & Tax. Code §2922, Covered CA Dec 31 Jan-1 cutoff, NHTSA report dates, Trex-branded joists de-branded, Form 1040 retention 7 years not permanent, invented Flex fee range struck, wrong NWS gridpoint HNX 67,10). Twelve Muse second-read tasks flipped to done and Forge re-rendered; the check files live in the Drive incoming folders. Verified locally: registry OK, syntax + JSON sweeps OK, unit 62/62, money guard OK, browser proofs 27/28 (NEW-1 fails only on the localhost Forge score-fetch artifact), spec acceptance harness 50/50.

Shell cache **d27** · 2026-11-16 · Claude

**The home is a game menu:** the pillars are levels in a full-screen world (MENU-1); the orbit and the briefing are kept. Painted worlds are requested from Gemini (`docs/art/requests/artreq_20261116-0300_prometheus-worlds.json`). Verified locally: unit 62/62, money guard OK, browser proofs 27/27 on `prometheus.test` with mocked weather.

Shell cache **d26** · 2026-11-16 · Claude

**Phone fixes on the core:** the passcode moved from a floating chip over the dock into System; the top bar fits 390 px; the outer orbit rings stay on screen at 360-430 px. Verified locally: unit 62/62, money guard OK, browser proofs 26/26 on `prometheus.test` with mocked weather.

The quote above is the last proofs-live run against the deployed site (run 43575963969). It is not a result for the checkout below.

Build **d35** · 2026-11-19 · not deployed yet

**Orbit arrival kept, and PILLAR-1 no longer races the tab row.** The orbit home (`?home=orbit`) is the core, one now line, and one card. The game menu stays the other home. PILLAR-1 clicks the live third Piano tab and waits until that section is showing: a coordinate click was landing on a button the kit had just replaced, so one of the two checks runs on `9456a3f` still saw the first section after a fixed 700 ms. Shell cache `prometheus-hub-deck-d35`.

Build **d20** shell, cache **d21** · 2026-11-14 · not deployed yet

**Event envelope, manifest contracts, and leftover location privacy:**
- `PB.events` stores `{ type, pillar, at, v: 1, id, ref, title }`. A stored row missing any of `type`, `pillar`, `at`, or `v` is migrated in place. `dumpAll` / `loadAll` copy the stored string unchanged, so BACKUP-1 still restores byte for byte.
- Each of the 25 local `pillar.json` files declares `records`, `commands`, and `events`. `node tools/registry/validate.mjs` prints `25/25 complete`.
- Bastion and Aether request weather only for the place the hub storm sheet saved at `prom.deck.profile`. With no place, they do not fetch and the panel says "Set a location". The readiness reference is `pillars/bastion/data/readiness.json` (and `alert-cheatsheet.md`); the fixed point is gone.
- Athenaeum seed titles that were personal, including the early-illness title, are neutral example titles. ATH unit proofs and ATH-3 / CORE-5 name the new titles and still require the same idea, the same hand-made link, and the same water hit.
- `BUILD` stays `d20`. The shell cache is `prometheus-hub-deck-d21` so the new bus and manifests are not served from the previous cache. Titan and Midas were not edited.
- **Verified locally, not on the live site:** `node tools/registry/validate.mjs` prints `REGISTRY_OK` and `25/25 complete`. `node --check` on every `.js`/`.mjs` and JSON parse of every `.json`/`.webmanifest` failed `0`. `node --test proofs/unit/*.test.mjs` is `62/62` pass, `0` failed, `0` skipped. Money guard `GUARD_OK`. `python3 proofs/run.py http://prometheus.test:8377/ --mock-weather` is `26/26` pass, including BACKUP-1 restored identical and ATH-3 / CORE-5 on the new titles. A search of `pillars/bastion` and `pillars/aether` finds no fixed coordinates. With no place saved, both pillars show "Set a location" and make no weather request. With a place saved on the device, both request that point.

Build **d20** · 2026-11-14 · not deployed yet

**Pre-merge checks and a privacy sweep of shipped defaults (d20):**
- `.github/workflows/checks.yml` runs on pull request and push: registry validation, `node --check` on every `.js`/`.mjs`, JSON parse of every `.json`/`.webmanifest`, `node --test proofs/unit/*.test.mjs`, `node tools/guard/money.mjs`, and `python3 proofs/run.py http://prometheus.test:8377/ --mock-weather` against `python -m http.server` on the checkout. proofs-live is unchanged and still runs after Pages deploys.
- `tools/guard/money.mjs` fails on dollar amounts, APR figures, card- or account-like numbers, and email addresses in shipped files. Reference datasets are an explicit allow-list. A planted `$952.19` in `deck/views/picture.js` fails the guard; that string is not in the tree. The clean tree prints `GUARD_OK`.
- The storm-watch card no longer names a town or an elevation. With no place saved, it says "Set a location" and opens the on-device place sheet. The homestead line uses a vehicle name stored on the device, or "Vehicle". The hub Titan tile is a link out; `titan()` no longer copies a collection total. Games ships a neutral example library. Athenaeum bodies and refinements are example notes; titles, tags, and dates still drive the sky.
- Shell cache is `prometheus-hub-deck-d20`. `BUILD` is `d20`. Main already shipped `d19` for the cool-core chrome, so this checkout takes the next cache name.
- **Verified locally after merging main, not on the live site:** `node tools/registry/validate.mjs` (`REGISTRY_OK`), `node --test proofs/unit/*.test.mjs` (`59/59` pass, `0` failed, `0` skipped, including the chrome-token check and the Icarus/Apollo tests), money guard `GUARD_OK`, and `python3 proofs/run.py http://prometheus.test:8377/ --mock-weather` (`26/26` pass, `0` failed, build `d20`). A case-sensitive search for the town name, the old elevation string, and the vehicle model in shipped files is empty. This checkout is not what the proofs-live quote above describes.

Build **d19** · 2026-11-14 · chrome is on main; this branch moves the cache to d20.

**Cool chrome (d19):** the core shader is a pearl body with a cyan heart and a lavender halo. Primary actions (Enter, Activate, the dock +) are pearl glass with a cyan edge. Hub chrome tokens no longer sit in hue 20–60. Each pillar keeps its own hue on its cell. The app icon is the pearl flame. `favicon.svg` is no longer linked or precached. That build's shell cache was `prometheus-hub-deck-d19`.

**Verified locally (d19, on main before this branch):** `node --test proofs/unit/*.test.mjs` (`59/59` pass, `0` failed, `0` skipped, including the chrome-token hue check and the Icarus/Apollo tests), `python3 proofs/run.py` (`26/26` pass, `0` failed). Home screenshots: `artifacts/screenshots/d19/home-390x844.png` and `artifacts/screenshots/d19/home-1440x900.png`. This note does not replace the live quote above.

Build **d17** · 2026-11-13 · live at https://jpavia10.github.io/prometheus-hub/

**Sprints 4b, 6, 7 & 8 Overhaul — Motion Hardening, Piano Harmonic Studio, Pillar Depth Wave & Cross-Pillar Typed Links (d17, 2026-11-13):**
- **Motion, Warp Hardening & Mobile Clearance (`AGY-009` — `deck/core/fx.js`, `deck/views/orrery.js`, `deck/deck.css`, `kit/prometheus.css`, `pillars/athenaeum/app.css`, `proofs/unit/navigation.test.mjs`):** Tracked active rAF + timer handles in `warp()`, added token-guarded cancellation and `isWarping()`, null-safe `#deck` lookup, and `pagehide` / `pageshow` / `visibilitychange` `unwarp()` cleanup (`20`-hop stress tests pass); added `@media (prefers-reduced-motion: no-preference)` `@view-transition { navigation: auto; }` fade keyframes in `kit/prometheus.css`; tuned mobile Orrery height (`W * 0.78`) and `.rx-controls` spacing so `390x844` Hub clears the bottom dock cleanly; hid `.pk-cockpit-btn` in Athenaeum, adjusted `.ath-modes .tab` padding (`0 10px`, `12.5px`) so `"Chronicle"` renders unclipped, and widened `.ath-time` (`right: 82px`) clear of `.ath-spark`.
- **Piano Interactive Harmonic Studio (`AGY-010` — `docs/pillars/piano/BRIEF.md`, `REVIEW.md`, `pillars/piano/music.js`, `pillars/piano/app.js`, `pillars/piano/app.css`, `proofs/unit/piano.test.mjs`):** Documented 3 concepts (`Tactile Harmonic Instrument` chosen) and earned independent Charter §12 score **89/100**; added `invertChord(ch, 0..3)` (`Shell`, `1st Inv`, `Rootless A`, `Rootless B`) and DP `voiceLead(prog)` inside MIDI `55..79` while preserving `NAMES`, `QUALITIES`, `chord`, `progression`, `PATTERN`; upgraded `#p-kbd` to a staggered 24-key 2-octave piano with active role pills (`R/3/5/7/9/13`), QWERTY playback (`A–K` / `W–U`), Voicing & Inversion Studio controls, and `PB.events` publishing (`piano.session`, `piano.rung`).
- **Pillar Depth Wave (`AGY-011` — `pillars/observatory/app.js`, `pillars/garage/app.js`, `pillars/apollo/app.js`, `pillars/records/app.js`, `proofs/unit/pillars_depth.test.mjs`):** Hardened Observatory `scan()` with 8s `AbortController` timeout and strict JSON/`hits` validation preserving cached `signals`, exposed `window.OBSERVATORY` (`classifySignal`, `filterView`) + `#o-filter` bar; added `Sync to Kairos` buttons and `window.GARAGE` (`data`, `estimateTrip`, `nextDueServices`) to Garage; extracted `computeReview(daysMap)` (`7d` vs `30d` delta) and `window.APOLLO`; exposed `window.RECORDS_APP.exportShieldSummary()`.
- **Cross-Pillar Typed Entity Links (`AGY-012` — `kit/links.js`, `pillars/foundry/`, `pillars/hearth/`, `sw.js`, `proofs/unit/links.test.mjs`):** Built zero-dependency `window.PLinks` (`prometheus.bus.links` included automatically in `PB.dumpAll()` / `backupAll()` and precached in `sw.js`) resolving live title/status from authoritative pillar stores without copying record data; wired `athenaeum -> foundry` (`builds-from`) + `Send to Forge` handoff in Foundry and 1-tap `hearth -> records` (`documented-by`) warranty/permit badges in Hearth.
- **Verified (d17):** `tools/registry/validate.mjs` (`REGISTRY_OK`: 27 active, 25 local manifests, 2 external), `node --check` (`134/134` JS/MJS, `failed=0`), JSON check (`62/62`, `failed=0`), `node --test proofs/unit/*.test.mjs` (`54/54` pass, `0` failed, `0` skipped), Chromium CDP (`30/30` routes pass at `1440x900` & `390x844`, `0` failures, `0` internal 404s, `<= 390px` mobile width across all 30 routes, Hub + 14 interactive domain suites including Piano voicings/voiceLead, Observatory classifySignal, Garage API/sync & `PLinks`), and desktop/mobile PNG proofs in `artifacts/screenshots/d17/`.

Build **d16** · 2026-11-13 · live at https://jpavia10.github.io/prometheus-hub/

**Iteration 4 Foundations & Antigravity Execution Discipline (d16, 2026-11-13):** Root `AGENTS.md`, repeatable `.agents/workflows/prometheus-delivery.md`, and `docs/antigravity/WORKBOARD.md`; synchronized `README.md`, `CLAUDE.md`, `docs/HANDOVER.md`, and `docs/architecture/MANIFEST.md`; `pillars.json` (`schemaVersion: 4`) reconciled as single canonical registry across all 27 active Hub destinations (`25` local pillars + `2` external protected pillars) + `hub` desk + paused `fleet`, validated by `tools/registry/validate.mjs`; unified whole-device backup (`deck/core/reach.js`, `kit/bus.js`) covering all local stores plus Argus IndexedDB photo blobs with `fnv2:` checksum verification and rollback snapshots; expanded `SAY` activity translations across all 25 local pillar manifests; Forge (`pillars/forge/app.js`) upgraded with `Argon` & `Hydrogen` roles and branch/commit/deliverable fields; independent 100-point Charter review of Athenaeum (`docs/pillars/athenaeum/REVIEW.md`, 91/100); desktop + mobile screenshot proofs archived under `artifacts/screenshots/d16/`.

**Iteration 3 Visual & Spatial Overhaul (d15, 2026-11-13):**
- **Command Bridge Rail & 5-Station Dock (`deck/app.js`, `deck/deck.css`):** Upgraded top rail with `BUILD D15 · 27 PILLARS` telemetry pill, `6`-link navigation (`Core`, `Time`, `Money`, `Athenaeum`, `Hearth`, `System`), quick `/` search trigger, clean-profile `Load Sample` launcher, and expanded bottom dock to `5` stations (`Core`, `Time`, central Command orb, `Money`, `System`).
- **Atmospheric WebGL Sky (`deck/core/atmo.js`):** Upgraded fragment shader with crepuscular corona rays around `uSun`, layered emerald/cyan/violet aurora ribbons, `4`-ridge mountain parallax silhouettes, and valley mist rim-glow.
- **3-Mode Orrery & 27-Pillar Command Atlas (`deck/views/orrery.js`, `deck/views/picture.js`, `deck/deck.css`):** Added `3D Orbit` / `Hex Matrix` / `Synapse Web` mode switching, `5` domain filter pills (`All`, `Finance`, `Homestead`, `Mind & Studio`, `Civic & Security`), clickable synapse peer chips, wide `1460px` CSS Grid Overview (`Next 24 Hours` quick-add card, always-on payoff launcher that leaves a clean device with no plan locked, `your area` Storm Watch card, `5`-stat `.eco-hud`, and searchable `27`-pillar `#pillar-atlas` grid).
- **25-Pillar Cockpit Upgrade (`kit/prometheus.css`, `kit/kit.js`, `kit/stage.js`):** Widened `.shell` to `1280px`, restored visible top `.back` + desktop `.compass` navigation, added `#pk-cockpit-btn` (`All Panels` simultaneous multi-panel view), and added click-triggered radial shockwave ripples + `STAGE · <PILLAR> · LIVE` HUD telemetry on stage canvases.
- **Verified (d15):** `node --check` (`125/125` JS/MJS, `failed=0`), JSON check (`62/62`, `failed=0`), `proofs/unit/*.test.mjs` (`26/26` pass, `0` fail, `0` skipped), Chromium CDP (`30/30` routes pass at `1440x900` & `390x844`, `0` failures, `0` internal 404s, `<= 390px` width on all `30` routes, plus Hub + `13` interactive domain suites).

Build **d14** · 2026-11-13 · live at https://jpavia10.github.io/prometheus-hub/

**Iteration 2 Overhaul (d14, 2026-11-13):**
- **Kit Backdrop, Stage & 1240px Desktop Bento (`kit/`):** Enabled `.pk-cmd-btn` (`⌘K` / `Ctrl+K` / `/`) Command Palette modal across all 25 pillars + 4 Hub consoles; added `igniteAutoField()` (`orbital`, `waves`, `compass`, `lattice`, `sparks`, `constellation`) so all `#field` pillars animate live (`24` `#field` + Athenaeum `#sky`); upgraded `stage.js` perspective telemetry grid, corner brackets & pointer crosshair; widened `body.pk-v2 .shell` to `1240px`, unlocked `.span-3..12` desktop bento cards (collapsing other tabs only on explicit user tab selection via `.pk-picked`, collapsing `.span-4..8` cleanly on `<= 860px` mobile), added pillar CSS accents for `aether`, `polis`, `mythos`, `continuity`.
- **Hub (`deck/`) & Localhost Zero-404 Guard:** Guarded sibling `/titan-reliquary/` fetches off localhost in `deck/core/legacy.js` and `pillars/forge/app.js`; added 5-stat `.eco-hud` panel (`deck/views/picture.js`), keyboard `ArrowLeft`/`ArrowRight`/`Enter` orbit navigation (`deck/views/orrery.js`), and 5 Natural-Language Quick-Capture handlers (`weight/sleep/protein/steps`, `idea:`, `fuel`, `sold ... $`, `watch:`) in `openSearch()`.
- **Deep Domain Instruments (11 Pillars):** Upgraded **Money** (a payoff preset kept off a clean device, consolidation/3-way curves, windfall allocator, 12 `MONEY_CASES`, Deferred-Interest Trap Simulator, Bills Audit), **Apollo** (quick-fill presets, 7-axis radar `#a-radar`, 7d vs 30d review, Health Connect JSON merge, canvas sparklines), **Kairos** (`20` cited `KAIROS_METHODS`, NL quick-add, `#t-risk` collision radar), **Piano** (16-step Bossa sequencer, animated Grand Staff reader & note drill, `50->120` BPM rung ladder, `Cb`/`Fb` enharmonic support), **Selling** (Shipping-Only FB copy generator, Predicted vs Actual drift, 7-day Stale Radar, Supplies inventory), **Records** (7-day Shield & 30-day renewal banner, serial search, demo seed), **Garage** (CA DMV/Insurance paperwork tracker synced to `PB.deadlines` & Resale Dossier `.txt` export), and **Aether / Polis / Mythos / Continuity** (multi-column `.span-*` bento + `#ae-curve`, `#po-chart`, `#my-graph`, RAM passphrase entropy meter `#co-meter` & recovery sheet export `#co-print`).
- **d14 Verification:** `node --check` passed `125/125` JS/MJS files (`failed=0`); JSON parse passed `62/62` `.json`/`.webmanifest` files (`failed=0`); `node --test proofs/unit/*.test.mjs` passed `26/26` (`fail=0`, `skipped=0`); headless Chromium CDP passed `30/30` routes (`5` Hub routes + `25` pillars) at `1440x900` desktop and `390x844` mobile with `0` failures, `0` internal/localhost 404s, `mobileScrollW <= 390px` across all 30 routes, and interactive browser verification across Hub + domain instruments. (`proofs/run.py` not executed directly because Python `playwright` package is absent in this environment.)

**Iteration 1 Overhaul (d13, 2026-11-13):**
- **Unified Registry, Manifests & Two-Way Bus Sync:** All 27 pillars unified across `deck/pillars.js` and `pillars.json` (25 in-repo `pillars/*/pillar.json` manifests + 2 protected external sites `titan-reliquary` & `fleet-command`); `sw.js` bumped to `d13`; `reach.backupAll()` captures IndexedDB metadata; two-way sync across Money & Time hub views and Kairos/Money pillars; Athenaeum -> Pillar idea handoff routing (`sessionStorage["prometheus.handoff"]`) into Foundry, Forge, Observatory, Hearth, Bastion, and Kin.
- **GPU & Motion Overhaul:** `deck/core/atmo.js` frame-paced atmospheric WebGL canvas; responsive 3D Orrery + Away-Mode card reordering (`deck/views/orrery.js`, `deck/views/picture.js`); cursor-tracked specular glass lighting (`deck/deck.css`, `kit/prometheus.css`, `kit/stage.js`).
- **5 Core Pillars Reconstructed:** **Argus** (64-bit dHash duplicate clustering, 20-rule coin QC, Obverse/Reverse pairing, Hearth split slider, IDB meta mirror), **Apollo** (macro portion scaling, weight-scaled MET burn, 40-biomarker table), **Icarus** (tabs inside `#app`, unified journal storage, 30 live `RULE_CHECKS`, 135-cell Risk-of-Ruin matrix, 34-event `ICARUS_MARKET_DAYS` calendar), **Hermes** (15%+ bill-jump alert, Pay->`PB.money`, Opt-out->`privacy.intake`, local 97-biller/23-lure classifier + 80-message benchmark), **Hearth** (Drive Renovation Tracker seed: 11 rooms, 5 phase-gated stages, 13 SKUs, `req-01..05` field verification, Planned vs Actual ledger, the mountain community deadlines).
- **4 New First-Class Pillars Built:** **Aether** (`pillars/aether/`, Hue 134: the mountain community solar ephemeris, portable power-station Wh autonomy & PSPS outage log), **Polis** (`pillars/polis/`, Hue 228: Kern/CA civic directory, ordinances, CSLB/DROP watchlist & ballot notes), **Mythos** (`pillars/mythos/`, Hue 304: worldbuilding canon, 5-act story beats, guitar/lyric/motif notebook & Sylade lore), **Continuity** (`pillars/continuity/`, Hue 84: client-side WebCrypto `PBKDF2-SHA256` 250k iter + `AES-256-GCM` Sovereign Vault with zero plaintext persistence + non-secret emergency binder checklist).
- **d13 Verification:** `node --check` passed across all 119 repo JS files (`0` failures); Python JSON parser validated all 56 JSON files (25 `pillar.json` manifests); `node --test proofs/unit/*.test.mjs` passed `26/26`; headless Chromium CDP verification passed `30/30` routes (`0` JS/runtime exceptions, `0` internal 404s, `<= 390px` mobile width across all 30 routes, `PK.stage` + `>= 3` readouts verified, live Continuity WebCrypto round-trip + wrong-passphrase rejection + Athenaeum->Foundry handoff + Hearth dataset verified). (`proofs/run.py` not executed directly because Python `playwright` package is absent in this environment.)

**d7: Athenaeum rebuilt as the first pillar under the charter** (`docs/pillars/athenaeum/BRIEF.md`). Proofs ATH-1 to ATH-7 and CORE-5 pass.
It has **not** had the independent review the charter requires and has never run on a real phone, so it is built and proven, not accepted.

**The charter (`docs/CHARTER.md`, owner, 2026-11-12) now governs.** Its first deliverable is done:
`docs/assessment/2026-11-13-transformation-assessment.md`. By the charter's own scoring the hub core is about 65 of 100 and the default
pillar about 54 (self-assessed; an independent review has not happened), both under its 70 line: "DONE" below means "the proof
passes", not "meets the charter". d6 adds no features: it fixes a chart error the d2 theme caused on the Money page and adds the
proof that would have caught it. Not verified anywhere: a real phone, a screen reader, a pillar holding months of data.

Owner, 2026-11-12: "Instead of making a demo you should have transformed what I have with the available data. Again you strip away my
pillars ... The over the top futuristic dopamine loaded theme and transitions are what im seeking ... bring the project together and
we can develop them one by one later." Build d2 is that correction: the hub is the shell that holds every pillar; the pillars keep
their pages and get developed one at a time.

## The hub

| Part | Verdict | Proof |
|---|---|---|
| The core | DONE | Since d3 a live orrery (owner: "advanced motion and gui not a 1990s basic shit"): the 18 pillars orbit a shader-drawn fire in 3D; a sideways drag spins the system with inertia and it settles on the nearest pillar; tapping a pillar swings it to the front and warps in; one switch morphs orbit to hex grid; panels below tilt into place with the scroll. CORE-1: all 18 present, no sample data on a clean device. CORE-4: a tap lands in the pillar. Hold a pillar for its brief. Boot once a session; sound behind one switch. |
| One theme everywhere | DONE | CORE-2: all 15 pillar pages in this repository answer and take the shared theme from `kit/prometheus.css` (each in its own colour), with an animated page change where the browser supports it. Titan, Midas and Hearth are on their own sites and keep their own look. |
| The default pillar shell | DONE | PILLAR-1 (owner on the Piano page: "its junk"): every kit pillar now gets, from `kit/kit.js` and `kit/prometheus.css` alone, a crest (its hub cell), sections made from its own panels with a light that slides between tabs, a dock (previous pillar, the core, next pillar), designed rows, buttons, fields and empty states. Piano went from 6,672 px of stacked cards to one section at a time. No pillar's own code changed. |
| Every pillar page runs clean | DONE | PILLAR-2 (d6): all 15 pillar pages opened in a real browser, every section tapped (47), no script error. It fails on the d5 code (Money: the chart could not use the theme's colour format). |
| Since you were here, one backup | DONE | SINCE-1, BACKUP-1 (d12). |
| Hearth inside the hub | DONE | d11: `pillars/hearth/` replaces the separate site on the hub; deck progress carries over (same storage). STAGE-1 (18), PILLAR-2 (21 pages). |
| Four new pillars: Forge, Foundry, Observatory, Kin | DONE | NEW-1 (d10): Forge reads Titan's 168 scored submissions and 43 queue tasks; Foundry starts a build from an Athenaeum invention and leaves Athenaeum untouched; Kin's custody patterns land on the right days. Observatory's headline scan needs the public Hacker News search, which the build machine cannot reach: untested end to end. |
| Every pillar's signature picture | DONE | STAGE-1 (d9): all 13 kit pillars open on their own live centrepiece drawn from their records and shipped reference data, with three readouts each, under the same sections as before. Not tried on a real phone. |
| Athenaeum | BUILT, NOT REVIEWED | ATH-1..7: the 11 kept ideas as stars in 3D with four constellations found from their own tags and words; an idea opens whole with lineage, provenance and reasons for each connection; capture and append-only refinement leave every other record byte-identical; the time slider shows the sky on a past day; the 40 history entries as cause, event, consequence with sources; export, wipe, import restores to the byte, with a preview first; search, resurfacing, archive with undo and the shelf all still work. |
| The hub reaches into a pillar | DONE (one pillar) | CORE-5: through Athenaeum's manifest the command key finds an idea by title or text and opens it, "idea: ..." hands the words to the pillar without writing its records, and the ticker shows the pillar's latest event. |
| Real data on the hub | DONE | CORE-3: a deadline any pillar publishes to the shared bus shows in the hub's feed and as a badge on that pillar's cell. Cells also show how much each pillar holds on this device; Titan's cell and tile read its published ledger. Fixed dates: the 58 researched ones. |
| Arrival | DONE | DECK-1, DECK-3 (d21). The home is the core, one now line, and one card. It fits above the dock at 390×844 and renders no table and no dollar figure. | 
| Day ring, runway, countdowns, focus, storm, homestead | DONE | They read the same feed, on Time (day ring, runway, countdowns, focus) and System (storm, homestead, counts). The payoff ring is on Money. |
| Kairos console, Payoff console | DONE | TIME-1..3, MONEY-1..2. New consoles built in d1; reachable from the hub's instruments and search. They do not replace the Kairos and Money pillar pages, which are back at their addresses. |
| System | DONE | DATA-1. |

## The pillars (each keeps its own page; none was rebuilt in d2)

Kairos Meridian, Midas Ledger, Titan Reliquary, Hephaestus Hearth, Garage, Apollo Temple, Money · payoff simulator, Selling Pipeline,
Records, Icarus Stake, Hermes Post, Bossa Piano Studio, Bastion, Athenaeum, Odyssey, Privacy, Argus Album, Sylade.
They are still mostly forms waiting for data; that is the next phase, one pillar at a time, in the owner's order.

## Known gaps in what is live

- Tested in a desktop browser at phone size only. Not yet tried on the owner's phone.
- Sound is synthesized interface sound only (ticks, the boot, the warp); no music or recordings.
- Two things answer to "time" and to "payoff" right now (the pillar page and the new console). Which one each pillar becomes is the owner's call when that pillar is developed.
- The hub shows what is on the device and what the pillars publish; it ships no sample data on the first screen (a sample deck exists only for the proofs and under System).
- `Gemini STATUS_CLEAN_SLATE_v2` marked everything DONE. That file is wrong and its package is not deployed.


### 16 December 2026 · Astra · shared preview under review

Hub #120 now pairs the opt-in root atlas with Worlds #3 at `0aab4b8c2a7828d3be75302c11cd0ad2a1b99b0c`. All 42 panoramas are in the preview. Local Chromium opened 62 actions across 26 applications in two layouts. The remaining gateways and proposed places keep their status. See `docs/architecture/V41-LIVING-CITY-REVIEW.md` for the media handoff and outstanding gates. Production, independent acceptance and physical testing remain open.

### 16 December 2026 · Astra · Athenaeum question desk

Local preview only. From the Athenaeum room, the third object opens the question desk. Capture a new idea, find it, append a change of position and compare it with its original wording. The desk keeps pins and searches in memory.

### 16 December 2026 · Astra · Theatre and fictional sky

Preview only. Gallery → Story sky in Mythos and revised Theatre masks use the same shared compositor. No held application is enabled by this change.

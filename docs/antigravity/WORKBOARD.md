<!-- doc-status: historical; normative: no (superseded 12 Dec 2026 by docs/strategy/DESIGN-FIRST.md and docs/agents/queues.json; kept as a record) -->
# Prometheus Hub — Antigravity Workboard (Argon + Hydrogen)

> 30 Dec 2026 · [Harbor arrival, seven-day password screen and separate Kin and Fort invitations](../architecture/HUB-ACCESS.md). Verified in local Chromium, including offline Fort reload. Published source remains public.

> 28 Dec 2026 · Historical cross-reference for [Fort 148](../agents/prompts/fort148-quarry.md), PR #271. The Fort 147 timber release and new stone yard have separate delivery checks.

> 27 Dec 2026 · Historical cross-reference for [Fort 146](../agents/prompts/fort146-handoff.md), PR #269. Sebastian owns the release check after the Fort 145 production baseline.

> 27 Dec 2026 · Historical cross-reference to [Fort construction and warehouse verification](../agents/prompts/fort-next.md), PR #267. Review evidence is in the PR.

> 21 Dec 2026 · [Atlas flight checks](../../tools/review/atlas_flights.py) exercise both directions, the final camera and browser Back. See the [browser report](../../tools/review/painted/README.md) for scope and limitations.

> 21 Dec 2026 · [Room entry regression checks](../../tools/review/interior_handoff.py) accompany the painted atlas. This board remains historical.

> 20 Dec 2026 · Historical cross-reference to the [painted atlas rollout](../../tools/review/painted/README.md). Current assignments remain in the queues.

> **Historical (12 Dec 2026).** This board no longer assigns work. Current work: `docs/agents/queues.json` (rendered as each AI's QUEUE and HOMEWORK pages) under `docs/strategy/DESIGN-FIRST.md`.

Tracks concrete engineering assignments across Sprints 0–9. Historical queues in `HOMEWORK.md` and `docs/agents/` remain intact as historical records.

| Task ID | Sprint | Title | Owner | Status | Dependencies | Acceptance Criteria | Evidence / Commit |
|---|---|---|---|---|---|---|---|
| `AGY-001` | Sprint 0 | Create `AGENTS.md`, `.agents/workflows/prometheus-delivery.md`, and `WORKBOARD.md` | Argon / Hydrogen | DONE | `docs/CHARTER.md` | Project instructions, repeatable 6-stage workflow, and structured workboard committed on repo | Build `d16` |
| `AGY-002` | Sprint 0 | Synchronize stale docs (`README.md`, `CLAUDE.md`, `docs/HANDOVER.md`, `docs/architecture/MANIFEST.md`) | Hydrogen | DONE | `AGY-001` | Zero references to removed `npm run build`/`esbuild`; `27` destinations & `25` manifests documented | Build `d16` |
| `AGY-003` | Sprint 1 | Make `pillars.json` (`schemaVersion: 4`) the single canonical registry across all `27` active + `2` meta/paused entries | Hydrogen | DONE | `AGY-001` | Every `deck/pillars.js`, `kit/kit.js`, and `reach.js` entry reconciled; `games` added to `capabilities`; `fleet` paused | `proofs/unit/registry.test.mjs` |
| `AGY-004` | Sprint 1 | Add automated validator `tools/registry/validate.mjs` & unit suite | Hydrogen | DONE | `AGY-003` | Detects duplicate IDs, missing routes, active `fleet`, external leak into local manifests, and broken schemas (`25/25` manifests) | `node tools/registry/validate.mjs` |
| `AGY-005` | Sprint 2 | Expand shared event log labels (`SAY`) across all active pillars & add `Argon`/`Hydrogen` roles to Forge | Hydrogen | DONE | `AGY-003` | All `25` local pillar events map cleanly in `reach.js`; `pillars/forge/app.js` supports `Argon` & `Hydrogen` + commit/branch tracking | `pillars/forge/app.js`, CDP check |
| `AGY-006` | Sprint 3 | Unify whole-device backup (`deck/core/reach.js` + `kit/bus.js`) including Argus IndexedDB photo blobs + rollback | Hydrogen | DONE | `AGY-003` | `backupAll()` & `PB.dumpAll()` preserve `prometheus.*` + Argus IDB photo blobs (`blobDataUrl`), verify checksum, save rollback, exclude `titan`/`midas` | `proofs/unit/backup.test.mjs` |
| `AGY-007` | Sprint 5 | Independent Charter 100-point review & mobile/desktop acceptance of **Athenaeum** | Argon | DONE | `AGY-004`, `AGY-006` | Recorded review in `docs/pillars/athenaeum/REVIEW.md` with desktop/mobile screenshots + code/data integrity verification | `docs/pillars/athenaeum/REVIEW.md`, `artifacts/screenshots/d16/` |
| `AGY-008` | Sprint 4 | Capture full visual screenshot suite across Hub, Athenaeum, Piano, Money, and Forge (`1440x900` & `390x844`) | Hydrogen | DONE | `AGY-004` | PNGs saved under `artifacts/screenshots/d16/` via real Chromium CDP with `0` exceptions and `<=390px` mobile width | `artifacts/screenshots/d16/*.png` |
| `AGY-009` | Sprint 4 | Diagnose and eliminate page transition / View Transition race drops between Hub warp & pillar navigation | Hydrogen | DONE | `AGY-008` | Stress test fast back/forward & rapid pillar switches across 20 hops with `0` skipped transitions | Build `d17` (`proofs/unit/navigation.test.mjs`, `deck/core/fx.js`, `artifacts/screenshots/d17/`) |
| `AGY-010` | Sprint 6 | Elevate **Piano** (`pillars/piano/`) interactive harmonic studio: playable touch/desktop multi-octave keyboard + chord voicing engine + independent review | Argon / Hydrogen | DONE | `AGY-007` | 3 concepts documented, playable chord shapes, inversion visualizer, practice persistence, independent score >= 85/100 | Build `d17` (`docs/pillars/piano/BRIEF.md`, `REVIEW.md` 89/100, `proofs/unit/piano.test.mjs`) |
| `AGY-011` | Sprint 7 | Pillar depth wave (`kairos`, `garage`, `apollo`, `records`, `observatory` network-error end-to-end tests) | Hydrogen | DONE | `AGY-006` | Per-pillar briefs, end-to-end tests incl. malformed/offline states, mobile compositions | Build `d17` (`proofs/unit/pillars_depth.test.mjs`, CDP checks) |
| `AGY-012` | Sprint 8 | Cross-pillar typed links (`Garage -> Kairos/Money`, `Hearth -> Records`, `Athenaeum -> Foundry/Forge`) | Argon / Hydrogen | DONE | `AGY-006`, `AGY-011` | Stable ID references without duplicating authoritative pillar records | Build `d17` (`kit/links.js`, `proofs/unit/links.test.mjs`) |
| `AGY-013` | Sprint 9 | Cool the hub chrome: pearl/cyan core, no amber chrome tokens, pearl-flame app icon | Hydrogen | DONE | `AGY-009` | Token test fails on hub chrome hue 20–60; home screenshots at `390x844` and `1440x900`; unit and browser proofs pass | Build `d19` (`proofs/unit/chrome-tokens.test.mjs`, `artifacts/screenshots/d19/`) |
| `AGY-014` | Sprint 9 | Pre-merge `checks.yml`, money/contact guard, and removal of shipped place, vehicle, and collection-total defaults | Hydrogen | DONE | `AGY-004`, `AGY-013` | `checks.yml` green on the pull request; guard fails on a planted `$952.19` in a view and passes on the clean tree; case-sensitive search of shipped files finds no town name, the old elevation string, or vehicle model; unit proofs and browser proofs pass locally after merging main | Build `d20` (`.github/workflows/checks.yml`, `tools/guard/money.mjs`) |
| `AGY-015` | Sprint 9 | Event envelope, manifest records/commands/events, and the leftover location privacy | Hydrogen | DONE | `AGY-014` | `validate.mjs` prints `25/25 complete`; every bus event has `{type, pillar, at, v}` with a migration that leaves backup bytes unchanged; Bastion and Aether fetch only the device place and show `Set a location` when it is empty; readiness file has a neutral name and no fixed coordinates; Athenaeum personal titles, including the early-illness title, are example titles and the sky proofs name those titles | `kit/bus.js`, `tools/registry/validate.mjs`, `proofs/unit/events.test.mjs` |
| `AGY-021` | Sprint 9 | Arrival view: core, one now line, one card; dashboard instruments move to Time, Money, and System | Hydrogen | DONE | `AGY-013`, `AGY-014` | Phone orbit home at 390×844 fits above the dock; DECK-1 describes the new arrival; a proof fails if the orbit home renders a table or a dollar figure; the game menu stays the other home | `deck/views/picture.js`, `deck/views/time.js`, `deck/views/system.js` |
| `AGY-016` | Sprint 10 | Offline precache + Update ready chip (PR #28) | Hydrogen | WAITS ON OWNER | `AGY-014` | Claude merged it into the 2026-11-16 main locally (259 urls, 28/28 proofs) but merging into main needs Joseph's go. Do not rebuild it on main; if he approves, Claude lands it | open PR 28 |
| `AGY-017` | Sprint 10 | Make PILLAR-1 deterministic: Piano's section tap intermittently shows the same section twice | Hydrogen | READY | — | Root cause named in the commit (a page or a proof race), fixed without a longer sleep; PILLAR-1 passes 20 runs in a row locally (`python3 proofs/run.py http://prometheus.test:8377/ --mock-weather`), and every other proof still passes | seen 2026-11-16: one fail, then 26/26 |
| `AGY-018` | Sprint 10 | Homework renderer in the pre-merge checks | Hydrogen | READY | — | `python3 tools/kit/render.py --check` passes in a hub-only checkout (it fails today: 8 generated files stale since 2026-11-10, Argon and Hydrogen pages never committed). The renderer never writes into Titan or Midas; pillars whose repo is not checked out keep their last rendered pages. Add the check to `checks.yml`; regenerate and commit only hub files | `docs/agents/drive/*.txt`, `HOMEWORK.md`, `data/board.json`, `data/deadlines.json` |
| `AGY-019` | Sprint 10 | Phone performance budget for the core | Argon / Hydrogen | READY | — | Measured at 390x844 with Chrome 4x CPU throttle, before and after, numbers in `STATUS.md`: first orrery frame ≤ 2.5 s, no long task over 200 ms after it, idle orbit ≤ 8 ms a frame, page weight on first load stated. Nothing removed from the core to get there (owner: never hide or drop a pillar or feature) | — |
| `AGY-020` | Sprint 10 | Phone-width proof: no page wider than the screen, nothing under the dock at rest | Hydrogen | READY | — | New browser proof at 360, 390 and 430 px on the core and all 25 local pillars: `scrollWidth` equals the screen width (tab strips may scroll inside themselves) and no button sits under the fixed dock on first paint. Must fail on the 2026-11-15 build (passcode chip over the dock) and pass today | Claude fixed the chip, the top bar and the orbit edge on 2026-11-16 |


### 16 December 2026 · Astra · shared preview under review

Hub #120 now pairs the opt-in root atlas with Worlds #3 at `0aab4b8c2a7828d3be75302c11cd0ad2a1b99b0c`. All 42 panoramas are in the preview. Local Chromium opened 62 actions across 26 applications in two layouts. The remaining gateways and proposed places keep their status. See `docs/architecture/V41-LIVING-CITY-REVIEW.md` for the media handoff and outstanding gates. Production, independent acceptance and physical testing remain open.

### 16 December 2026 · Astra · Athenaeum question desk

Under review in #120. Repeat tools/review/question_desk.py in a clean profile. Local runs passed the installed-worker offline round trip and the online reading and revision workflow at 390, 844, 1440 and 3440 px. Physical and independent review remain open.

### 16 December 2026 · Astra · Theatre and fictional sky

Open for integration and independent art review. See docs/architecture/V41-LIVING-CITY-REVIEW.md for the pinned R33 fixture and Theatre pixel checks. The local suite passed 586 unit tests. Verify the exact submitted revision and live media before release.

### 20 December 2026 · Branch cross-reference

[Astra IV pilot evidence](../../tools/review/painted/README.md) belongs to draft #137. This historical board assigns no new work.

## 2026-12-29 · Astra warehouse review
The [branch handoff](../agents/handoffs/astra-warehouse.md) covers bay inspection and freight accounting after #298. Muse owns release verification.

## 2026-12-29 · Dispatch cross-reference

[Site reports and a regression test for cart starvation](../agents/handoffs/astra-dispatch.md). Integration stays with Muse.

## 2026-12-29 · Connected quarry cross-reference

[Connected works and evidence](../agents/handoffs/astra-quarries.md) after #300. See [session handoff guidance](../agents/prompts/fort-next.md) for direct owner feedback and separate playtest reports.

## 2026-12-29 · Cart returns and woodcutters

[Warehouse, reload and blocked-yard checks](../agents/handoffs/astra-cart-returns.md). Muse integrates after #300 and #301.

## 2026-12-30 · Fort 164

[Reopen live requests and preserve the court record](../agents/handoffs/astra-town-news.md). Sebastian to integrate and verify.

## 2026-12-30 · Fort 165 candidate

[Verify the warehouse trip from a full rack](../agents/handoffs/astra-producer-storage.md). Includes #308.

## 2026-12-30 · Astra · Fort 167 candidate

[Civic defenses and opt-in raid trial](../agents/handoffs/astra-raid-trial.md) build on #309. Sebastian integrates. Raid tuning pending Joseph’s approval.

# Prometheus Mythos Fort — Carbon & Neon Residential Architecture Recovery Manifest

- **Owner:** Joseph Pavia
- **Orchestrator:** Carbon
- **Production Agent:** Neon
- **Integration & Production Owner:** Muse
- **Repository:** https://github.com/jpavia10/prometheus-hub
- **Production:** https://jpavia10.github.io/prometheus-hub/
- **Development Branch:** `carbon/fort-residential-architecture`
- **Base Commit (`main`):** `935640b15828ca2b338bfe2cb84b9afd7d17bab3`
- **Last Updated (UTC):** 2026-12-29T00:00:00Z
- **Scope:** Residential and complementary hospitality architecture in Mythos Fort (`pillars/mythos/fort/js/`), built strictly with existing Fort rendering, construction decomposition (`Crafted` / `site.js`), interior room registration (`B.room`), and grade rules. Shared engine/simulation/persistence files (`build.js`, `scene.js`, `site.js`, `crafted.js`, `realm.js`, `store.js`, `pieces.js`, `grades.js`, `plan.js`) and all 512 SVG plates in `pillars/mythos/fort/art/detail/` remain untouched.

## Status Vocabulary

- `Not started` — Defined in queue; no branch edits begun.
- `In progress` — Active bounded package under development or verification.
- `Partial work published` — Incomplete but recoverable state pushed to the development branch with continuation instructions.
- `Implementation published` — Code pushed to GitHub; runtime/visual verification still pending.
- `Locally verified` — Syntax, unit tests, `bare.mjs`, and/or headless Chromium checks passed locally.
- `Ready for integration` — Verified locally and pushed to GitHub with evidence; ready for Muse review/merge.
- `Integrated` — Merged into `main`.
- `Production verified` — Verified live on GitHub Pages.

## Bounded Package Summary

| Package ID | Building ID(s) | Grades | Status | Latest Commit | Notes |
| --- | --- | --- | --- | --- | --- |
| `CF-ARCH-01` | `roundhouse` | `1, 3, 5` (renders `1..5`) | Ready for integration | `86a1cb7` | Replaces 2-line stub in `models.js`; closes `inside.js` interior gap; day + night WebGL verified |
| `CF-ARCH-02` | `cottage`, `house` | `1, 2, 3, 4, 5` | Ready for integration | `a3bea94` | Upgrades `homes.js` + `cottages.js`; syncs `MODELS.{cottage,house,townhouse}`; day + night WebGL verified |
| `CF-ARCH-03` | `manor` | `1, 2, 3, 4, 5` | Ready for integration | `5fd70eb` | Dedicated `manor.js` replacing `BIG.manor` / `MODELS.manor` 3x3 silhouette; day + night WebGL verified |
| `CF-ARCH-04` | `tavern`, `inn` | `1, 3, 5` (renders `1..5`) | Not started | _none_ | Recommended next package after `CF-ARCH-03` |

---

## Package Details

### `CF-ARCH-01` — `roundhouse` Complete Building Family

- **Package Identifier:** `CF-ARCH-01`
- **Building ID and Upgrade Grade:** `roundhouse` — supported steps `[1, 3, 5]` (transitional grades `2, 4` also supported cleanly for legacy saves)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/roundhouse.js` (created)
  - `pillars/mythos/fort/js/models.js` (imported `ROUNDHOUSE`, delegated `MODELS.roundhouse` via `...ROUNDHOUSE,`)
  - `proofs/unit/mythos-fort-residential-arch.test.mjs` (created)
- **Runtime Asset Paths:** Pure procedural geometry via existing Fort WebGL material atlas (`art/surfaces.webp`, `art/relief.webp`); zero new texture files required.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/roundhouse-lv1.svg`
  - `pillars/mythos/fort/art/detail/roundhouse-lv3.svg`
  - `pillars/mythos/fort/art/detail/roundhouse-lv5.svg`
- **GitHub Commit SHA:** `86a1cb7d71612a3b8cc7841e2b2ecb818b81a861` (`86a1cb7`)
- **Branch and Pull Request Links:**
  - Branch: https://github.com/jpavia10/prometheus-hub/tree/carbon/fort-residential-architecture
  - Commit: https://github.com/jpavia10/prometheus-hub/commit/86a1cb7d71612a3b8cc7841e2b2ecb818b81a861
  - PR: _not yet opened_
- **Dependencies:** Existing `build.js`, `models.js`, `lamps.js`, `inside.js` (`inside.js:106` already defines `roundhouse` interior furniture rules), `crafted.js`/`site.js`. Zero shared-system changes.
- **Integration Instructions:** Review `pillars/mythos/fort/js/roundhouse.js` and `models.js` diff, confirm `mythos-fort-residential-arch.test.mjs` + `bare.mjs` + WebGL captures in `artifacts/screenshots/fort-residential/cf-arch-01/`, then cherry-pick or merge into `main`. Preserve all 512 SVGs untouched.
- **Tests Actually Performed:**
  - `node --check pillars/mythos/fort/js/roundhouse.js pillars/mythos/fort/js/models.js proofs/unit/mythos-fort-residential-arch.test.mjs` — PASS.
  - `node --test proofs/unit/mythos-fort-residential-arch.test.mjs` — PASS (`2/2`, 1.24s):
    - `l=1`: tris `[1485, 604, 118]`, `maxXZ=0.4320`, `bare=0`, `degen=0`, `smokes=1`, `lights=1`, `floors=1`, `Crafted` 100% preserved (`shown=3.443/3.443`).
    - `l=2`: tris `[1949, 678, 118]`, `maxXZ=0.4440`, `bare=0`, `degen=0`, `smokes=1`, `lights=1`, `floors=1`, `Crafted` 100% preserved.
    - `l=3`: tris `[2117, 783, 224]`, `maxXZ=0.4570`, `bare=0`, `degen=0`, `smokes=1`, `lights=3`, `floors=1`, `Crafted` 100% preserved.
    - `l=4`: tris `[2512, 934, 224]`, `maxXZ=0.4570`, `bare=0`, `degen=0`, `smokes=1`, `lights=3`, `floors=1`, `Crafted` 100% preserved.
    - `l=5`: tris `[4264, 1450, 293]`, `maxXZ=0.4580`, `bare=0`, `degen=0`, `smokes=1`, `lights=5`, `flames=2`, `floors=2`, `Crafted` 100% preserved.
  - `node tools/fort/bare.mjs 0.01` — PASS (`roundhouse bare: NONE`).
  - Live headless Chromium WebGL (`1440x900`, SwiftShader) — `ERRORS: 0`, visually inspected gameplay lineup, close-ups of lv 1/3/5, rotations, and placement preview ghost + card.
- **Screenshots or Recordings:**
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-lineup-gameplay.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-lineup-mid.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-lv1-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-lv3-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-lv5-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-lv5-rotations.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/roundhouse-placement-preview.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-01/manifest.json`
- **Known Defects:**
  - Night lighting (`hour=21.5`) was not captured in dark sky because the live Fort clock resets `S.hour` inside `draw()` unless set via URL/UI button (`#when`); night emissive `win` IDs and brazier flames/lights are wired and tested statically, pending Muse runtime night visual confirmation.
  - Grade 5 slate roof reads slightly greener/more ribbed than the darker charcoal slate in `roundhouse-lv5.svg` due to prominent verdigris copper seam ribs.
  - Mobile (`390x844`) capture and mid-construction animation video were not yet run; frame rate on physical mobile hardware was not measured.
- **Remaining Work:** None for code/geometry; Muse may verify night sky render, mobile viewport, and merge `86a1cb7`.
- **Continuation Instructions:** To verify night sky rendering, load `pillars/mythos/fort/?keep=1&crew=1&hour=21.5` (or click `#when` -> Night) and inspect glowing leaded windows + brazier flames on Grade 5. To tweak Grade 5 roof tone, adjust the rib color/width in `buildGrandHall` inside `pillars/mythos/fort/js/roundhouse.js`.

---

### `CF-ARCH-02` — `cottage` & `house` Vernacular Sizable Residential Upgrades

- **Package Identifier:** `CF-ARCH-02`
- **Building ID and Upgrade Grade:** `cottage` and `house` — grades `[1, 2, 3, 4, 5]` (sizable `SIZED` plans rendered via `homes.js`; `townhouse` `MODELS` delegation synced)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/cottages.js` (created)
  - `pillars/mythos/fort/js/homes.js` (updated)
  - `pillars/mythos/fort/js/models.js` (synced `MODELS.cottage`, `MODELS.house`, `MODELS.townhouse` to delegate to `home(...)`)
  - `proofs/unit/mythos-fort-residential-arch.test.mjs` (extended)
- **Runtime Asset Paths:** Pure procedural geometry via existing Fort WebGL material atlas (`art/surfaces.webp`, `art/relief.webp`); zero new texture files required.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/cottage-lv1.svg` .. `cottage-lv5.svg`
  - `pillars/mythos/fort/art/detail/house-lv1.svg` .. `house-lv5.svg`
- **GitHub Commit SHA:** `a3bea945eb03e7bd822a053c7a7a21ba5721dd89` (`a3bea94`)
- **Branch and Pull Request Links:**
  - Branch: https://github.com/jpavia10/prometheus-hub/tree/carbon/fort-residential-architecture
  - Commit: https://github.com/jpavia10/prometheus-hub/commit/a3bea945eb03e7bd822a053c7a7a21ba5721dd89
  - PR: _not yet opened_
- **Dependencies:** Follows `CF-ARCH-01` (`86a1cb7`). Preserves `cob` construction on `cottage` lv 3, stone ground-floor `lay` on `house` lv 4, wattle/stakes on `house` lv 2, `EARNS` rules, and `l=1` smoke counts. Zero shared-system changes.
- **Integration Instructions:** Review `cottages.js`, `homes.js`, and `models.js` diff; confirm `mythos-fort-residential-arch.test.mjs`, `mythos-fort-homes.test.mjs`, `mythos-fort-builders.test.mjs`, `mythos-fort-inside.test.mjs`, `bare.mjs`, and captures under `artifacts/screenshots/fort-residential/cf-arch-02/`.
- **Tests Actually Performed:**
  - `node --check pillars/mythos/fort/js/cottages.js pillars/mythos/fort/js/homes.js pillars/mythos/fort/js/models.js proofs/unit/mythos-fort-residential-arch.test.mjs` — PASS.
  - `node tools/fort/bare.mjs 0.01 | grep -E "house|cottage|townhouse"` — PASS (`ZERO_BARE`).
  - `node --test proofs/unit/mythos-fort-homes.test.mjs proofs/unit/mythos-fort-builders.test.mjs proofs/unit/mythos-fort-inside.test.mjs` — PASS (`33/33`, 56.2s).
  - `node --test proofs/unit/mythos-fort-residential-arch.test.mjs` — PASS (`3/3`, 1.69s):
    - `cottage` 1-tile LOD 0/1/2: `[2811/216/102, 3107/224/108, 4251/407/160, 4251/407/160, 5093/453/160]`, `maxXZ <= 0.4933`.
    - `house` 1-tile LOD 0/1/2: `[2986/466/140, 3505/474/140, 4081/633/180, 3836/455/200, 4929/525/200]`, `maxXZ <= 0.4933`.
    - `townhouse` 1-tile LOD 0/1/2: `[4468/874/228, 5133/860/228, 4896/957/228, 4643/749/248, 5734/507/256]`, `maxXZ <= 0.4970`.
  - Live headless Chromium WebGL (`1440x900`, SwiftShader) — `ERRORS: 0`, visually inspected gameplay lineup, close-ups of `cottage` lv 1/3/5 and `house` lv 1/3/5, plus L/T-shaped multi-tile homes.
- **Screenshots or Recordings:**
  - `artifacts/screenshots/fort-residential/cf-arch-02/cottage-house-lineup-gameplay.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/cottage-house-mid.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/cottage-lv1-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/cottage-lv3-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/cottage-lv5-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/house-lv1-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/house-lv3-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/house-lv5-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/shaped-homes-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-02/manifest.json`
- **Known Defects:**
  - Night sky capture for `CF-ARCH-02` alone rendered in daylight (`2 pm`) and was renamed honestly to `cottage-house-mid.webp`; dark-sky night glow across residential families will be captured via fresh `?hour=21.5` page load in `CF-ARCH-03`.
  - Mobile (`390x844`) capture and device frame rate were not measured.
- **Remaining Work:** None for code/geometry; Muse may verify night/mobile views and merge `a3bea94`.
- **Continuation Instructions:** Start `CF-ARCH-03` (`manor`). Remember `scene.js` routes `SIZED` buildings through `home(...)` in `homes.js`, and `MODELS.{cottage,house,townhouse}` now delegate to the same function.

---

### `CF-ARCH-03` — `manor` Complete Advanced Residential Family

- **Package Identifier:** `CF-ARCH-03`
- **Building ID and Upgrade Grade:** `manor` — grades `[1, 2, 3, 4, 5]` (`FOOT.manor = [3, 3]`, plus `MODELS.manor` `.32`-scale legacy delegation)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/manor.js` (created)
  - `pillars/mythos/fort/js/models.js` (imported `./manor.js`, removed legacy inline `manor` stub, delegated `MODELS.manor` at `.32` scale)
  - `proofs/unit/mythos-fort-residential-arch.test.mjs` (extended)
- **Runtime Asset Paths:** Pure procedural geometry via existing Fort WebGL material atlas (`art/surfaces.webp`, `art/relief.webp`); zero new texture files required.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/manor-lv1.svg` .. `manor-lv5.svg`
- **GitHub Commit SHA:** `5fd70eba055b56a5f437bc165d7990d0ca3f58ef` (`5fd70eb`)
- **Branch and Pull Request Links:**
  - Branch: https://github.com/jpavia10/prometheus-hub/tree/carbon/fort-residential-architecture
  - Commit: https://github.com/jpavia10/prometheus-hub/commit/5fd70eba055b56a5f437bc165d7990d0ca3f58ef
  - PR: _not yet opened_
- **Dependencies:** Follows `CF-ARCH-02` (`a3bea94`). Zero shared-system changes.
- **Integration Instructions:** Review `pillars/mythos/fort/js/manor.js` and `models.js` diff; confirm `mythos-fort-residential-arch.test.mjs`, `mythos-fort-inside.test.mjs`, `mythos-fort-builders.test.mjs`, `bare.mjs`, and captures under `artifacts/screenshots/fort-residential/cf-arch-03/`.
- **Tests Actually Performed:**
  - `node --check pillars/mythos/fort/js/manor.js pillars/mythos/fort/js/models.js proofs/unit/mythos-fort-residential-arch.test.mjs` — PASS.
  - `node tools/fort/bare.mjs 0.01 | grep -i manor` — PASS (`manor bare: NONE`).
  - `node --test proofs/unit/mythos-fort-inside.test.mjs proofs/unit/mythos-fort-builders.test.mjs` — PASS (`20/20`, 0 failures).
  - `node --test proofs/unit/mythos-fort-residential-arch.test.mjs` — PASS (`4/4`, 2.51s):
    - `lv1`: LOD0 `4567`, LOD1 `1780`, LOD2 `378`, `maxXZ=1.465`, legacy `maxXZ=0.4688`, `floors=2`, `smokes=1`, `lights=1`, `bare=0`.
    - `lv2`: LOD0 `5716`, LOD1 `1749`, LOD2 `425`, `maxXZ=1.460`, legacy `maxXZ=0.4672`, `floors=2`, `smokes=2`, `lights=7`, `bare=0`.
    - `lv3`: LOD0 `7707`, LOD1 `2785`, LOD2 `608`, `maxXZ=1.470`, legacy `maxXZ=0.4704`, `floors=3`, `smokes=2`, `lights=4`, `bare=0`, `Crafted plot`: `seen1=100353/100353`, `T/4=120993`, `cues=72`, `badRoof=0`.
    - `lv4`: LOD0 `8709`, LOD1 `3343`, LOD2 `378`, `maxXZ=1.470`, legacy `maxXZ=0.4704`, `floors=3`, `smokes=4`, `lights=4`, `bare=0`.
    - `lv5`: LOD0 `11897`, LOD1 `4439`, LOD2 `375`, `maxXZ=1.460`, legacy `maxXZ=0.4672`, `floors=3`, `smokes=2`, `lights=5`, `bare=0`.
  - Live headless Chromium WebGL (`1440x900`, SwiftShader) — `ERRORS: 0`, visually inspected gameplay lineup (`manor` lv 1–5), front close-ups of all 5 grades, rear view of lv 5, AND dark-sky night shot (`10:00 pm` via `#when` -> `Night`) showing `roundhouse` lv 5, `cottage` lv 5, `house` lv 5, `manor` lv 3 & lv 5 illuminated together.
- **Screenshots or Recordings:**
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-all-gameplay.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-lv1-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-lv2-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-lv3-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-lv4-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-lv5-closeup.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/manor-lv5-rear.webp`
  - `artifacts/screenshots/fort-residential/cf-arch-03/residential-night-glow.webp` (also closes night-sky visual check for `CF-ARCH-01` and `CF-ARCH-02`)
  - `artifacts/screenshots/fort-residential/cf-arch-03/manifest.json`
- **Known Defects:**
  - `manor-lv5-rear.webp` shows a plain rear (`-z`) limestone main-block facade without rear windows (unlike Grades 2 and 4). Recommended polish if desired: add rear window bays and string-course trim to `buildGrade5` in `manor.js`.
  - `manor-lv4-closeup.webp` renders high-contrast mottled masonry blocks from the `M.ASHLAR` Poly Haven atlas layer, reading slightly busier/speckled than Grade 3's warm ashlar tone.
  - Mobile (`390x844`) capture, active video recording, and physical device frame rate were not measured.
- **Remaining Work:** None required for integration; optional rear-window polish on Grade 5 or material smoothing on Grade 4 noted above.
- **Continuation Instructions:** Ready for Muse review/merge on branch `carbon/fort-residential-architecture`. Recommended next package is `CF-ARCH-04` (`tavern` & `inn`).

---

### `CF-ARCH-04` — `tavern` & `inn` Hospitality Family (Optional Follow-On)

- **Package Identifier:** `CF-ARCH-04`
- **Building ID and Upgrade Grade:** `tavern` and `inn` — supported steps `[1, 3, 5]` (`FOOT.tavern = [2, 2]`, `FOOT.inn = [2, 2]`)
- **Exact Status:** `Not started`
- **Source File Paths:** `pillars/mythos/fort/js/hostelry.js` (planned), `pillars/mythos/fort/js/models.js` (planned)
- **Runtime Asset Paths:** Existing Fort procedural atlas.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/tavern-lv1.svg`, `tavern-lv3.svg`, `tavern-lv5.svg`
  - `pillars/mythos/fort/art/detail/inn-lv1.svg`, `inn-lv3.svg`, `inn-lv5.svg`
- **GitHub Commit SHA:** _none_
- **Branch and Pull Request Links:** Branch `carbon/fort-residential-architecture`; PR _none_
- **Dependencies:** Wait for `CF-ARCH-03` to be committed and pushed.
- **Integration Instructions:** _TBD._
- **Tests Actually Performed:** None yet.
- **Screenshots or Recordings:** _none_
- **Known Defects:** Current `BIG.tavern` and `BIG.inn` use minimal `big.js` hall templates.
- **Remaining Work:** Entire package.
- **Continuation Instructions:** Begin only if session resources comfortably permit after `CF-ARCH-03` is published; otherwise pick up in the next commission run.

---

## Civic Architecture Lane (`CF-CIVIC-01..09`) — One Building per Branch/PR

> **Operating rule:** Each building ships on its own branch `carbon/fort-civic-<id>` off freshly fetched `origin/main` without touching `DEPLOY_STAMP.txt`, `sw.js` `CACHE`, `big.js`, or any of the 512 detail SVGs. Leave stamp bumps to Muse's integration merge commit.

### `CF-CIVIC-01` — `townhall` (`5×4`, Grades 1..5)

- **Package Identifier:** `CF-CIVIC-01`
- **Building ID and Upgrade Grade:** `townhall` — canonical steps `[1, 2, 3, 4, 5]` (`FOOT.townhall = [5, 4]`)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/townhall.js` (new dedicated module overriding `BIG.townhall`, exporting `TOWNHALL` and `townhall`)
  - `pillars/mythos/fort/js/models.js` (imports `./townhall.js` and delegates `MODELS.townhall` -> scaled `BIG.townhall` at `0.19`)
  - `tools/fort/check_delivery.py` (adds `"townhall"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-townhall.test.mjs` (new building regression test)
- **Runtime Asset Paths:** Existing Fort procedural atlas; zero new external textures.
- **Original Artwork References (unchanged):**
  - `pillars/mythos/fort/art/detail/townhall-lv1.svg` through `townhall-lv5.svg`
- **GitHub Commit SHA:** _recorded on branch `carbon/fort-civic-townhall`_
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-townhall` off `origin/main` (`7290e1c`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `lamps.js`, `wonderkit.js`, `gaming.js`. Zero changes to `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or economy/capacity/save schemas. Muse should add `fort/js/townhall.js` to `sw.js` `SHELL` (if offline precaching is desired) and bump `DEPLOY_STAMP.txt` / `sw.js` `CACHE` in the merge release commit.
- **Triangle Metrics (LOD 0 / LOD 1 / LOD 2):**
  - L1: `4,337 / 1,485 / 364` | L2: `6,749 / 2,189 / 372` | L3: `8,092 / 2,888 / 536` | L4: `10,762 / 4,180 / 442` | L5: `12,724 / 5,460 / 665`
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs` — `REGISTRY_OK` (`40/40 complete`)
  - `node tools/fort/bare.mjs 0.01` — zero `townhall` bare surfaces (only 3 unrelated pre-existing `0.023–0.024` entries: `outstakes:5`, `hunter:5`, `stall:3`)
  - `node --check pillars/mythos/fort/js/townhall.js pillars/mythos/fort/js/models.js` — passed
  - `python3 -m py_compile tools/fort/check_delivery.py` — passed
  - `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` — `1015/1015` passed, `0` failed, `0` skipped
  - Confirmed `bare = 0`, `badN = 0`, `loose = 0`, `|x| <= 2.44`, `|z| <= 1.94`, `B.clocks` active on L2–L5, `WORK.townhall` clearance `0` hits, `insideOf` 2/3 floors valid, `Crafted` + `plot()` rafter-before-roof construction conservation.
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`):**
  - `artifacts/screenshots/fort-civic/townhall/townhall-lineup.webp`
  - `artifacts/screenshots/fort-civic/townhall/townhall-lv1.webp` .. `townhall-lv5.webp`
  - `artifacts/screenshots/fort-civic/townhall/townhall-construction.webp` (48% active rafters + masonry + builders' camp, `0` errors)
  - `artifacts/screenshots/fort-civic/townhall/townhall-night.webp` (`Summer 10 pm` dark-sky night glow)
- **Known Defects:** None blocking; mobile (`390×844`) capture not performed in this run.
- **Remaining Work:** Muse review/merge + `sw.js`/`DEPLOY_STAMP.txt` release bump.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-02` (`school`, `3×2`, `carbon/fort-civic-school`).

<!-- School CF-CIVIC-02 lines merged at fort152 integration -->
### `CF-CIVIC-02` — `school` (`3×2`, Grades 1..5; canonical steps `[1, 3, 5]`)
- **Package Identifier:** `CF-CIVIC-02`
- **Building ID and Upgrade Grade:** `school` — canonical steps `[1, 3, 5]` (all grades `1..5` implemented, `FOOT.school = [3, 2]`)
  - `pillars/mythos/fort/js/school.js` (new dedicated module overriding `BIG.school`, exporting `SCHOOL` and `school`)
  - `pillars/mythos/fort/js/models.js` (imports `./school.js` and delegates `MODELS.school` -> scaled `BIG.school` at `0.32`)
  - `tools/fort/check_delivery.py` (adds `"school"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-school.test.mjs` (new building regression test)
  - `pillars/mythos/fort/art/detail/school-lv1.svg`, `school-lv3.svg`, `school-lv5.svg`
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-school` off `origin/main` (`965361c`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `lamps.js`, `wonderkit.js`, `gaming.js`. Zero changes to `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any of the 512 detail SVGs.
  - L1: `3,333 / 1,625 / 401` | L2: `5,014 / 2,256 / 668` | L3: `6,504 / 3,939 / 544` | L4: `8,841 / 4,657 / 672` | L5: `12,986 / 4,124 / 790`
- **Fixes Applied During Carbon Verification:**
  - Connected `bell()` clapper bar to bell crown apex (`y + r * 1.46`), raised L1 bell-cote bell to `y = 0.232` / pull-rope to `0.24`, and added `bottom: 1` to the overhanging L4 sundial slab so `looseCount === 0` across all 5 grades.
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/school/school-lineup.webp`
  - `artifacts/screenshots/fort-civic/school/school-lv1.webp`, `school-lv3.webp`, `school-lv5.webp`
  - `artifacts/screenshots/fort-civic/school/school-construction.webp` (48% active brick wings + framing)
  - `artifacts/screenshots/fort-civic/school/school-night.webp` (`Summer 10 pm` dark-sky night glow)
- **Known Defects:** None blocking.
- **Remaining Work:** Muse review/merge + `sw.js` `SHELL` entry (`./pillars/mythos/fort/js/school.js`) & `DEPLOY_STAMP.txt` / `CACHE` bump.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-03` (`healer`, `2×2`, `carbon/fort-civic-healer`).

---

### `CF-CIVIC-03` — `healer` (`2×2`, Grades 1..5; canonical steps `[1, 3, 5]`)

- **Package Identifier:** `CF-CIVIC-03`
- **Building ID and Upgrade Grade:** `healer` — canonical steps `[1, 3, 5]` (all grades `1..5` implemented, `FOOT.healer = [2, 2]`)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/healer.js` (new dedicated module overriding `BIG.healer`, exporting `HEALER` and `healer`)
  - `pillars/mythos/fort/js/models.js` (imports `./healer.js` and delegates `MODELS.healer` -> scaled `BIG.healer` at `0.46`)
  - `tools/fort/check_delivery.py` (adds `"healer"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-healer.test.mjs` (new building regression test)
- **Runtime Asset Paths:** Existing Fort procedural atlas; zero new external textures.
- **Original Artwork References (unchanged):**
  - `pillars/mythos/fort/art/detail/healer-lv1.svg`, `healer-lv3.svg`, `healer-lv5.svg`
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-healer` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `lamps.js`, `wonderkit.js`, `gaming.js`. Zero changes to `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any of the 512 detail SVGs.
- **Triangle Metrics (LOD 0 / LOD 1 / LOD 2):**
  - L1: `3,116 / 1,536 / 354` | L2: `4,066 / 2,001 / 466` | L3: `6,579 / 3,408 / 645` | L4: `7,914 / 3,874 / 718` | L5: `9,765 / 5,511 / 781`
- **Fixes Applied During Carbon Verification:**
  - Enriched `healerL4` with loggia benches, climbing wall ivy, carved marble courtyard balustrades, and SE herb hand-cart (all clear of `WORK.healer`) for strict monotonic growth across all three LODs (`6,579 < 7,914 < 9,765`).
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs`, `node tools/fort/bare.mjs 0.01` (zero `healer` bare surfaces), `node --check`, `py_compile`, and `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` (`1027/1027` passed, `0` failed, `0` skipped).
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/healer/healer-lineup.webp`
  - `artifacts/screenshots/fort-civic/healer/healer-lv1.webp`, `healer-lv3.webp`, `healer-lv5.webp`
  - `artifacts/screenshots/fort-civic/healer/healer-construction.webp` (48% active masonry + scaffolding)
  - `artifacts/screenshots/fort-civic/healer/healer-night.webp` (`Summer 10 pm` dark-sky night glow)
- **Known Defects:** None blocking.
- **Remaining Work:** Muse review/merge + `sw.js` `SHELL` entry (`./pillars/mythos/fort/js/healer.js`) & `DEPLOY_STAMP.txt` / `CACHE` bump.
- **Continuation Instructions:** Tier A complete (`townhall`, `school`, `healer`). Begin Tier B with `CF-CIVIC-04` (`chapel`, `pillars/mythos/fort/js/minster.js`, `carbon/fort-civic-chapel`).
### `CF-CIVIC-04` — `chapel` (`3×2`, `pillars/mythos/fort/js/minster.js`)

- **Package Identifier:** `CF-CIVIC-04`
- **Building ID and Upgrade Grade:** `chapel` — canonical steps `[1, 3, 5]` (all grades `1..5` elevated, `FOOT.chapel = [3, 2]`)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/minster.js` (additive `B.fine` LOD 0 craft; preserves `{ light, pin, portal, porch, flying }`, `ROOMS.chapel`, and `WORK.chapel`)
  - `pillars/mythos/fort/js/models.js` (delegates `MODELS.chapel` -> scaled `BIG.chapel` at `0.32`, removing stale 1-tile stub preview)
  - `tools/fort/check_delivery.py` (adds `"minster"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-chapel.test.mjs` (new building regression test)
- **Original Artwork References (unchanged):**
  - `pillars/mythos/fort/art/detail/chapel-lv1.svg`, `chapel-lv3.svg`, `chapel-lv5.svg`
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-chapel` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** Zero changes to `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any of the 512 detail SVGs.
- **Triangle Metrics (LOD 0 / LOD 1 / LOD 2 — zero LOD 1/2 growth):**
  - L1: `5,639 / 435 / 79` | L2: `5,816 / 504 / 78` | L3: `8,705 / 582 / 93` | L4: `10,803 / 657 / 93` | L5: `12,738 / 685 / 93`
- **Elevations Applied (`B.fine` LOD 0 only):**
  - L1–L2: wooden churchyard rain trough (`chapel-lv1` plate)
  - L3–L5: gabled roofed lych-gate shelter across the south stone piers (`chapel-lv3` plate) + warm sanctuary lantern sconces mounted at `y = 0.245..0.288` flanking the south porch (clear of `WORK.chapel` at `r = 0.05`)
  - L4–L5: wrought-iron / gilded nave ridge cresting + delicate slate-and-gilt crossing flèche on L5 (`chapel-lv5` plate)
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs`, `node tools/fort/bare.mjs 0.01`, `node --check`, `py_compile`, and `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` (`1026/1026` passed, `0` failed, `0` skipped).
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/chapel/chapel-lineup.webp`, `chapel-lv1.webp`, `chapel-lv3.webp`, `chapel-lv5.webp`, `chapel-construction.webp` (48%), `chapel-night.webp` (`Summer 10 pm`).
- **Known Defects:** None blocking.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-05` (`library`, `pillars/mythos/fort/js/bookhouse.js`, `carbon/fort-civic-library`).
### `CF-CIVIC-05` — `library` (`3×3`, Grades 1..5; `bookhouse.js`)
- **Package Identifier:** `CF-CIVIC-05`
- **Building ID and Upgrade Grade:** `library` — all grades `1..5` supported (`FOOT.library = [3, 3]`)
- **Exact Status:** Ready for integration (PR open on `carbon/fort-civic-library`; pending Muse merge).
- **Source File Paths:**
  - `pillars/mythos/fort/js/bookhouse.js` (added `B.fine`-only LOD 0 craft: L3–L5 carved gilded book-crest plaque flush on the stone porch gable + twin glowing bronze terrace fire braziers with `B.flame` at `[±0.76, TY, 0.58]` clear of `WORK.library`; L3–L4 SE sundial/globe pedestal; L1–L2 timber book-crate beside front porch steps)
  - `pillars/mythos/fort/js/models.js` (delegates `MODELS.library` -> scaled `BIG.library` at `0.32`)
  - `tools/fort/check_delivery.py` (adds `"bookhouse"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-library.test.mjs` (new building regression test)
- **Original Artwork References:** `pillars/mythos/fort/art/detail/library-lv1.svg`, `library-lv3.svg`, `library-lv5.svg` (all 512 SVGs untouched)
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-library` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `models.js`. Zero changes to `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any detail SVGs.
- **Triangle Counts (LOD 0 / 1 / 2 — zero LOD 1/2 growth):**
  - L1: `5,683 / 479 / 80` | L2: `7,022 / 663 / 124` | L3: `8,131 / 651 / 104` | L4: `9,570 / 740 / 104` | L5: `13,878 / 1,088 / 180`
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs` — `REGISTRY_OK` (`40/40 complete`)
  - `node tools/fort/bare.mjs 0.01` — zero `library` / `bookhouse` bare surfaces
  - `node --check pillars/mythos/fort/js/bookhouse.js pillars/mythos/fort/js/models.js` & `python3 -m py_compile tools/fort/check_delivery.py` — passed
  - `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` — `1026/1026` passed, `0` failed, `0` skipped
  - Confirmed `MODELS.library` matches `BIG.library`, `bare < 0.01`, `loose === 0`, `WORK.library` clearance `<3` hits, `insideOf` floors >= 1, strict monotonic LOD 0 triangle growth.
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/library/library-lineup.webp`
  - `artifacts/screenshots/fort-civic/library/library-lv1.webp`, `library-lv3.webp`, `library-lv5.webp`
  - `artifacts/screenshots/fort-civic/library/library-construction.webp` (48% active octagonal walls + porch rafters)
  - `artifacts/screenshots/fort-civic/library/library-night.webp` (`Summer 10 pm` dark-sky night glow with terrace braziers)
- **Known Defects:** None blocking.
- **Remaining Work:** Muse review/merge + `DEPLOY_STAMP.txt` / `sw.js` `CACHE` bump.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-06` (`apothecary`, `3×3`, `carbon/fort-civic-apothecary`).
### `CF-CIVIC-06` — `apothecary` (`3×3`, Grades 1..5; `apothecary.js`)
- **Package Identifier:** `CF-CIVIC-06`
- **Building ID and Upgrade Grade:** `apothecary` — all grades `1..5` supported (`FOOT.apothecary = [3, 3]`)
- **Exact Status:** Ready for integration (PR open on `carbon/fort-civic-apothecary`; pending Muse merge).
- **Source File Paths:**
  - `pillars/mythos/fort/js/apothecary.js` (added `B.fine`-only LOD 0 craft: L3–L5 wrought-iron scroll bracket + hanging gilded mortar-and-pestle guild sign above doorway + twin glowing brass doorway sconces; L3–L4 copper front-eave gutter/downspout + ground herb planter box; L1–L2 wooden window-ledge potion shelf + timber downspout to rain barrel)
  - `tools/fort/check_delivery.py` (adds `"apothecary"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-apothecary.test.mjs` (new building regression test)
- **Original Artwork References:** `pillars/mythos/fort/art/detail/apothecary-lv1.svg`, `apothecary-lv3.svg`, `apothecary-lv5.svg` (all 512 SVGs untouched)
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-apothecary` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `models.js` (`MODELS.apothecary` already delegated). Zero changes to `models.js`, `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any detail SVGs.
- **Triangle Counts (LOD 0 / 1 / 2 — zero LOD 1/2 growth):**
  - L1: `5,172 / 1,904 / 194` | L2: `7,913 / 3,318 / 392` | L3: `9,050 / 3,788 / 438` | L4: `11,824 / 5,244 / 476` | L5: `13,925 / 6,343 / 810`
- **Tests Actually Performed:**
  - `node --test proofs/unit/mythos-fort-civic-apothecary.test.mjs proofs/unit/mythos-fort-workshops.test.mjs` — `10/10` passed (`>84%` voxel overlap, `<3` worker collisions, `PHYSICK, healing, PHYSIC, PHYSICGEAR` preserved, `loose === 0`, `bare < 0.01`, `insideOf` valid)
  - `node tools/registry/validate.mjs` — `REGISTRY_OK` (`40/40 complete`)
  - `node tools/fort/bare.mjs 0.01` — zero `apothecary` bare surfaces
  - `node --check pillars/mythos/fort/js/apothecary.js` & `python3 -m py_compile tools/fort/check_delivery.py` — passed
  - `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` — `1026/1026` passed, `0` failed, `0` skipped
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/apothecary/apothecary-lineup.webp`
  - `artifacts/screenshots/fort-civic/apothecary/apothecary-lv1.webp`, `apothecary-lv3.webp`, `apothecary-lv5.webp`
  - `artifacts/screenshots/fort-civic/apothecary/apothecary-construction.webp` (48% active rafters + drying porch frame + low wall)
  - `artifacts/screenshots/fort-civic/apothecary/apothecary-night.webp` (`Summer 10 pm` dark-sky night glow with sconces & alembic furnace)
- **Known Defects:** None blocking.
- **Remaining Work:** Muse review/merge + `DEPLOY_STAMP.txt` / `sw.js` `CACHE` bump.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-07` (`scriptorium`, `3×3`, `carbon/fort-civic-scriptorium`).
### `CF-CIVIC-07` — `scriptorium` (`3×3`, Grades 1..5; `scriptorium.js`)
- **Package Identifier:** `CF-CIVIC-07`
- **Building ID and Upgrade Grade:** `scriptorium` — all grades `1..5` supported (`FOOT.scriptorium = [3, 3]`)
- **Exact Status:** Ready for integration (PR open on `carbon/fort-civic-scriptorium`; pending Muse merge).
- **Source File Paths:**
  - `pillars/mythos/fort/js/scriptorium.js` (added `B.fine`-only LOD 0 craft: warm glowing brass doorway lantern sconce on all levels; L3–L5 carved gilded open-codex portal crest plaque flush above stone portal; L3–L4 wrought-iron bracket hanging blue-and-gold illuminated-codex guild sign + stone-base outdoor folio lectern; L1–L2 timber doorway lectern + parchment-scroll crate)
  - `tools/fort/check_delivery.py` (adds `"scriptorium"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-scriptorium.test.mjs` (new building regression test)
- **Original Artwork References:** `pillars/mythos/fort/art/detail/scriptorium-lv1.svg`, `scriptorium-lv3.svg`, `scriptorium-lv5.svg` (all 512 SVGs untouched)
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-scriptorium` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `models.js` (`MODELS.scriptorium` already delegated). Zero changes to `models.js`, `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any detail SVGs.
- **Triangle Counts (LOD 0 / 1 / 2 — zero LOD 1/2 growth):**
  - L1: `5,153 / 2,150 / 318` | L2: `5,266 / 2,528 / 374` | L3: `7,282 / 3,630 / 523` | L4: `8,980 / 4,432 / 617` | L5: `13,978 / 5,981 / 769`
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs` — `REGISTRY_OK` (`40/40 complete`)
  - `node tools/fort/bare.mjs 0.01` — zero `scriptorium` bare surfaces
  - `node --check pillars/mythos/fort/js/scriptorium.js` & `python3 -m py_compile tools/fort/check_delivery.py` — passed
  - `node --test proofs/unit/mythos-fort-civic-scriptorium.test.mjs proofs/unit/mythos-fort-workshops.test.mjs` — `10/10` passed (`>84%` voxel overlap, `<3` worker collisions, `SCRIPTORIA, writing, SCRIBEGEAR` preserved)
  - `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` — `1026/1026` passed, `0` failed, `0` skipped
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/scriptorium/scriptorium-lineup.webp`
  - `artifacts/screenshots/fort-civic/scriptorium/scriptorium-lv1.webp`, `scriptorium-lv3.webp`, `scriptorium-lv5.webp`
  - `artifacts/screenshots/fort-civic/scriptorium/scriptorium-construction.webp` (48% active stone walls + scaffold)
  - `artifacts/screenshots/fort-civic/scriptorium/scriptorium-night.webp` (`Summer 10 pm` dark-sky night glow)
- **Known Defects:** None blocking.
- **Remaining Work:** Muse review/merge + `DEPLOY_STAMP.txt` / `sw.js` `CACHE` bump.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-08` (`bathhouse`, `3×3`, `carbon/fort-civic-bathhouse`).
### `CF-CIVIC-08` — `bathhouse` (`3×3`, Grades 1..5; `bathhouse.js`)
- **Package Identifier:** `CF-CIVIC-08`
- **Building ID and Upgrade Grade:** `bathhouse` — all grades `1..5` supported (`FOOT.bathhouse = [3, 3]`)
- **Exact Status:** Ready for integration (PR open on `carbon/fort-civic-bathhouse`; pending Muse merge).
- **Source File Paths:**
  - `pillars/mythos/fort/js/bathhouse.js` (added 100% `B.fine`-gated LOD 0 craft: L1–L2 hanging warm brass gable lantern + wall-mounted timber towel shelf with folded linen stacks; L3–L5 carved limestone & gilded lion-head water-spout medallion relief above portal + wrought-iron scroll bracket hanging copper ewer-and-basin guild sign + glowing brass west doorway sconce; L5 twin carved stone corner fire-braziers with `B.flame` at `[x - .19, .020, zf + .38]` and `[x + .32, .020, zf + .38]` clear of `bathing()` paths)
  - `tools/fort/check_delivery.py` (adds `"bathhouse"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-bathhouse.test.mjs` (new building regression test)
- **Original Artwork References:** `pillars/mythos/fort/art/detail/bathhouse-lv1.svg`, `bathhouse-lv3.svg`, `bathhouse-lv5.svg` (all 512 SVGs untouched)
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-bathhouse` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `models.js` (`MODELS.bathhouse` already delegated). Zero changes to `models.js`, `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, any detail SVGs, or line 103 (`/const sit = .*"bather"\)/`).
- **Triangle Counts (LOD 0 / 1 / 2 — zero LOD 1/2 growth, L5 LOD 2 preserved at `860/900`):**
  - L1: `5,279 / 1,603 / 270` | L2: `5,538 / 1,743 / 394` | L3: `6,486 / 2,100 / 429` | L4: `7,731 / 2,730 / 731` | L5: `11,544 / 3,666 / 860`
- **Voxel Continuity (0.06m vs origin/main baseline):**
  - `L1->L2: 87.2%` (base `87.0%`) | `L2->L3: 70.9%` (base `70.7%`) | `L3->L4: 89.5%` (base `89.6%`) | `L4->L5: 90.3%` (base `89.9%`)
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs` — `REGISTRY_OK` (`40/40 complete`)
  - `node tools/fort/bare.mjs 0.01` — zero `bathhouse` bare surfaces
  - `node --check pillars/mythos/fort/js/bathhouse.js` & `python3 -m py_compile tools/fort/check_delivery.py` — passed
  - `node --test proofs/unit/mythos-fort-civic-bathhouse.test.mjs proofs/unit/mythos-fort-bathers.test.mjs proofs/unit/mythos-fort-yards.test.mjs proofs/unit/mythos-fort-inside.test.mjs` — `29/29` passed (zero hits along front doorway & L5 brazier pass-by corridors)
  - `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` — `1026/1026` passed, `0` failed, `0` skipped
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/bathhouse/bathhouse-lineup.webp`
  - `artifacts/screenshots/fort-civic/bathhouse/bathhouse-lv1.webp`, `bathhouse-lv3.webp`, `bathhouse-lv5.webp`
  - `artifacts/screenshots/fort-civic/bathhouse/bathhouse-construction.webp` (48% active stone walls + boiler block)
  - `artifacts/screenshots/fort-civic/bathhouse/bathhouse-night.webp` (`Summer 10 pm` dark-sky night glow with porch braziers & furnace)
- **Known Defects:** None blocking (pre-existing origin/main `TUBS[2]`/`TROUGH` mesh overlaps unchanged).
- **Remaining Work:** Muse review/merge + `DEPLOY_STAMP.txt` / `sw.js` `CACHE` bump.
- **Continuation Instructions:** Next building in lane is `CF-CIVIC-09` (`firehouse`, `3×3`, `carbon/fort-civic-firehouse`).
### `CF-CIVIC-09` — `firehouse` (`3×3`, Grades 1..5; `firehouse.js`)
- **Package Identifier:** `CF-CIVIC-09`
- **Building ID and Upgrade Grade:** `firehouse` — all grades `1..5` supported (`FOOT.firehouse = [3, 3]`)
- **Exact Status:** Ready for integration (PR open on `carbon/fort-civic-firehouse`; pending Muse merge).
- **Source File Paths:**
  - `pillars/mythos/fort/js/firehouse.js` (added 100% `B.fine`-gated LOD 0 craft: L1–L2 front-eave timber rain-gutter + wall-mounted crimson-handled fireman's axe + brass spigot on first water butt; L3–L5 carved crimson-and-brass fire-watch crest shield on front spandrel + twin glowing red-amber watch lanterns on wrought-iron brackets clear of leaning ladder + grounded timber fire-hose reel stand beside west wall; L5 brass-and-crimson yard standpipe hydrant at `[.24, .022, .34]` + glowing iron watch-cresset beacon brazier with `B.flame` mounted flush on front belfry parapet)
  - `tools/fort/check_delivery.py` (adds `"firehouse"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-firehouse.test.mjs` (new building regression test)
- **Original Artwork References:** `pillars/mythos/fort/art/detail/firehouse-lv1.svg`, `firehouse-lv3.svg`, `firehouse-lv5.svg` (all 512 SVGs untouched)
- **Branch and Pull Request Links:** Branch `carbon/fort-civic-firehouse` off `origin/main` (`50cc878`); PR opened immediately after push.
- **Dependencies:** `build.js`, `big.js`, `models.js` (`MODELS.firehouse` already delegated). Zero changes to `models.js`, `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any detail SVGs.
- **Triangle Counts (LOD 0 / 1 / 2 — zero LOD 1/2 growth):**
  - L1: `6,155 / 2,280 / 397` | L2: `7,772 / 2,932 / 529` | L3: `10,535 / 4,044 / 651` | L4: `11,767 / 4,128 / 649` | L5: `12,427 / 4,417 / 697`
- **Tests Actually Performed:**
  - `node tools/registry/validate.mjs` — `REGISTRY_OK` (`40/40 complete`)
  - `node tools/fort/bare.mjs 0.01` — zero `firehouse` bare surfaces
  - `node --check pillars/mythos/fort/js/firehouse.js` & `python3 -m py_compile tools/fort/check_delivery.py` — passed
  - `node --test proofs/unit/mythos-fort-civic-firehouse.test.mjs proofs/unit/mythos-fort-houses.test.mjs` — `14/14` passed (`FIRERIG, FIREGEAR, watching, cartAt`, `I.floors === (l > 2 ? 2 : 1)`, `>84%` voxel overlap, `<3` worker collisions)
  - `node --test proofs/unit/mythos-fort*.test.mjs proofs/unit/expedition-integrity.test.mjs proofs/unit/kin-resilience.test.mjs` — `1026/1026` passed, `0` failed, `0` skipped
- **Screenshots (real headless Chromium WebGL, `1440×900`, `.webp`, `0` errors):**
  - `artifacts/screenshots/fort-civic/firehouse/firehouse-lineup.webp`
  - `artifacts/screenshots/fort-civic/firehouse/firehouse-lv1.webp`, `firehouse-lv3.webp`, `firehouse-lv5.webp`
  - `artifacts/screenshots/fort-civic/firehouse/firehouse-construction.webp` (48% active open-shed framing + joists)
  - `artifacts/screenshots/fort-civic/firehouse/firehouse-night.webp` (`Summer 10 pm` dark-sky night glow with belfry watch-cresset & watch lanterns)
- **Known Defects:** None blocking.
- **Remaining Work:** Muse review/merge + `DEPLOY_STAMP.txt` / `sw.js` `CACHE` bump.
- **Continuation Instructions:** All 9 civic architecture lane packages (`CF-CIVIC-01..09`) are published!
### `CF-CIVIC-10` — `theater` (`5×5`, Grades 1..5; canonical steps `[1, 3, 5]`)
- **Package Identifier:** `CF-CIVIC-10`
- **Building ID and Upgrade Grade:** `theater` — canonical steps `[1, 3, 5]` (all grades `1..5` implemented, `FOOT.theater = [5, 5]`)
- **Exact Status:** `Ready for integration`
- **Source File Paths:**
  - `pillars/mythos/fort/js/theater.js` (new dedicated module overriding `BIG.theater`)
  - `pillars/mythos/fort/js/models.js` (imports `./theater.js` and delegates `MODELS.theater` -> scaled `BIG.theater` at `0.19`)
  - `tools/fort/check_delivery.py` (adds `"theater"` to `verify()` stem allowlist)
  - `proofs/unit/mythos-fort-civic-theater.test.mjs` (new building regression proof)
- **Original Artwork References (unchanged):**
  - `pillars/mythos/fort/art/detail/theater-lv1.svg`, `theater-lv3.svg`, `theater-lv5.svg`
- **Branch:** `carbon/fort-civic-theater` off `origin/main` (`44f14ec`)
- **Triangle Metrics (LOD 0 / LOD 1 / LOD 2):**
  - L1: `2,941 / 1,425 / 544` | L2: `3,569 / 1,789 / 834` | L3: `4,101 / 1,444 / 800` | L4: `4,304 / 1,693 / 856` | L5: `5,827 / 1,743 / 809`
- **Tests Actually Performed:**
  - Full `node --test proofs/unit/mythos-fort*.test.mjs` — `1019/1019` passed (`0` failures, `0` skipped) prior to L5 `M.GLASS` polish; `mythos-fort-civic-theater.test.mjs` (`3/3`), `validate.mjs`, `bare.mjs 0.01`, `node --check`, and `py_compile` all green after final edit.
- **Screenshots (real headless Chromium WebGL, `0` errors, `phoneScrollW = 390`):**
  - Desktop Day (`1440×900`): `theater-lineup.webp`, `theater-lv1.webp`, `theater-lv3.webp`, `theater-lv5.webp`, `theater-construction.webp`
  - Desktop Night (`1440×900`, `Summer 10 pm`): `theater-night.webp`
  - Phone Day (`390×844`, DPR 2): `theater-phone-day.webp`
  - Phone Night (`390×844`, DPR 2, `Summer 10 pm`): `theater-phone-night.webp`
- **Mechanical & Functional Highlights:**
  - Backdrop roller-winch with spoked handwheel & pulley sheaves (L1–L2), cantilevered stage-hoist cranes with counterweight blocks & trapdoor windlass (L3–L4), and exposed brass fly-rigging capstans (L5); `WORK.theater` actors clear on open pit/forecourt (`y <= 0.052`); `B.room` 1-floor / 2-floor cutaway interior; `Crafted` / `site.js` staged construction verified.
- **Dependencies & Merge Notes:** Zero changes to `DEPLOY_STAMP.txt`, `sw.js`, `big.js`, or any of the 512 detail SVGs. Muse may add `fort/js/theater.js` to `sw.js` `SHELL` and bump release stamp on merge.


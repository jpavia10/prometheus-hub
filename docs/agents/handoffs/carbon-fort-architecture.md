# Prometheus Mythos Fort — Carbon & Neon Residential Architecture Recovery Manifest

- **Owner:** Joseph Pavia
- **Orchestrator:** Carbon
- **Production Agent:** Neon
- **Integration & Production Owner:** Muse
- **Repository:** https://github.com/jpavia10/prometheus-hub
- **Production:** https://jpavia10.github.io/prometheus-hub/
- **Development Branch:** `carbon/fort-residential-architecture`
- **Base Commit (`main`):** `935640b15828ca2b338bfe2cb84b9afd7d17bab3`
- **Last Updated (UTC):** 2026-12-28T23:21:00Z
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
| `CF-ARCH-01` | `roundhouse` | `1, 3, 5` (renders `1..5`) | In progress | _pending_ | Replaces 2-line stub in `models.js`; closes `inside.js` interior gap |
| `CF-ARCH-02` | `cottage`, `house` | `1, 2, 3, 4, 5` | Not started | _none_ | Upgrades `homes.js` (where `SIZED` homes actually render) + helper `cottages.js` |
| `CF-ARCH-03` | `manor` | `1, 2, 3, 4, 5` | Not started | _none_ | Dedicated `manor.js` replacing `BIG.manor` / `MODELS.manor` 3x3 silhouette |
| `CF-ARCH-04` | `tavern`, `inn` | `1, 3, 5` (renders `1..5`) | Not started | _none_ | Optional follow-on hospitality package after `CF-ARCH-03` is published |

---

## Package Details

### `CF-ARCH-01` — `roundhouse` Complete Building Family

- **Package Identifier:** `CF-ARCH-01`
- **Building ID and Upgrade Grade:** `roundhouse` — supported steps `[1, 3, 5]` (transitional grades `2, 4` also supported cleanly for legacy saves)
- **Exact Status:** `In progress`
- **Source File Paths:**
  - `pillars/mythos/fort/js/roundhouse.js` (to create)
  - `pillars/mythos/fort/js/models.js` (import & delegate `MODELS.roundhouse`)
  - `proofs/unit/mythos-fort-residential-arch.test.mjs` (to create)
- **Runtime Asset Paths:** Pure procedural geometry via existing Fort WebGL material atlas (`art/surfaces.webp`, `art/relief.webp`); zero new texture files required.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/roundhouse-lv1.svg`
  - `pillars/mythos/fort/art/detail/roundhouse-lv3.svg`
  - `pillars/mythos/fort/art/detail/roundhouse-lv5.svg`
- **GitHub Commit SHA:** _pending first implementation commit_
- **Branch and Pull Request Links:**
  - Branch: https://github.com/jpavia10/prometheus-hub/tree/carbon/fort-residential-architecture
  - PR: _not yet opened_
- **Dependencies:** Existing `build.js`, `models.js`, `frame.js`/`gaming.js` (optional), `inside.js` (`inside.js:106` already defines `roundhouse` interior furniture rules), `crafted.js`/`site.js`. Zero shared-system changes.
- **Integration Instructions:** Review `pillars/mythos/fort/js/roundhouse.js` and `models.js` diff, confirm `mythos-fort-residential-arch.test.mjs` + `bare.mjs` + WebGL screenshots, then cherry-pick or merge into `main` without touching protected files.
- **Tests Actually Performed:** Baseline before edits: `node tools/registry/validate.mjs` passed (`40/40 complete`); `node --test proofs/unit/mythos-fort-homes.test.mjs proofs/unit/mythos-fort-inside.test.mjs proofs/unit/mythos-fort-builders.test.mjs` passed (`33/33`).
- **Screenshots or Recordings:** _pending (`artifacts/screenshots/fort-residential/cf-arch-01/`)_
- **Known Defects:** Baseline `roundhouse` stub lacks `B.room(...)` interior registration (`fort-art-architecture-inventory.md` lists `roundhouse` as missing interior layout), lacks pitched dormers, timber porch, clerestory tier, and yard props.
- **Remaining Work:** Implement `roundhouse.js`, wire into `models.js`, add unit tests, verify `bare.mjs` & `Crafted`/`site.js` decomposition, capture WebGL screenshots, commit and push.
- **Continuation Instructions:** Read `pillars/mythos/fort/art/detail/roundhouse-lv{1,3,5}.svg`, implement `ROUNDHOUSE.roundhouse(B, l)` inside `|x|, |z| <= 0.47` with explicit materials (`M.*`), LOD 0/1/2 gating (`<= 5000 / 1600 / 350` tris), and `B.room(...)`, then run `node --test proofs/unit/mythos-fort-residential-arch.test.mjs` and `node tools/fort/bare.mjs`.

---

### `CF-ARCH-02` — `cottage` & `house` Vernacular Sizable Residential Upgrades

- **Package Identifier:** `CF-ARCH-02`
- **Building ID and Upgrade Grade:** `cottage` and `house` — grades `[1, 2, 3, 4, 5]` (sizable `SIZED` plans rendered via `homes.js`)
- **Exact Status:** `Not started`
- **Source File Paths:**
  - `pillars/mythos/fort/js/cottages.js` (planned)
  - `pillars/mythos/fort/js/homes.js` (planned)
  - `pillars/mythos/fort/js/models.js` (planned sync of `MODELS.cottage`, `MODELS.house`, `MODELS.townhouse` to delegate to `home(...)`)
- **Runtime Asset Paths:** Existing Fort procedural atlas; zero new image assets required.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/cottage-lv1.svg` .. `cottage-lv5.svg`
  - `pillars/mythos/fort/art/detail/house-lv1.svg` .. `house-lv5.svg`
- **GitHub Commit SHA:** _none_
- **Branch and Pull Request Links:** Branch `carbon/fort-residential-architecture`; PR _none_
- **Dependencies:** Wait for `CF-ARCH-01` to be committed and pushed. Preserve `cob` construction for `cottage` lv 3, stone ground-floor `lay` for `house` lv 4, wattle/stakes for `house` lv 2, `EARNS` rules, and `l=1` smoke counts.
- **Integration Instructions:** _TBD upon implementation._
- **Tests Actually Performed:** Baseline tests only (`mythos-fort-homes`, `mythos-fort-inside`, `mythos-fort-builders`).
- **Screenshots or Recordings:** _none_
- **Known Defects:** `homes.js` currently renders minimal thatch ridges without crossed hazel spars, lacks gable chimney breasts on 1-tile homes, lacks entrance canopy hoods/rose arches, and lacks oriel bay windows on upper grades.
- **Remaining Work:** All implementation and verification after `CF-ARCH-01`.
- **Continuation Instructions:** Begin only after `CF-ARCH-01` is pushed and marked verified/ready in this manifest. Remember `scene.js` routes `SIZED` buildings through `home(...)` in `homes.js`, NOT `MODELS`.

---

### `CF-ARCH-03` — `manor` Complete Advanced Residential Family

- **Package Identifier:** `CF-ARCH-03`
- **Building ID and Upgrade Grade:** `manor` — grades `[1, 2, 3, 4, 5]` (`FOOT.manor = [3, 3]`)
- **Exact Status:** `Not started`
- **Source File Paths:**
  - `pillars/mythos/fort/js/manor.js` (planned)
  - `pillars/mythos/fort/js/models.js` (planned `import "./manor.js"` and `MODELS.manor` delegation at `.32` scale)
- **Runtime Asset Paths:** Existing Fort procedural atlas; zero new image assets required.
- **Original Artwork References:**
  - `pillars/mythos/fort/art/detail/manor-lv1.svg` .. `manor-lv5.svg`
- **GitHub Commit SHA:** _none_
- **Branch and Pull Request Links:** Branch `carbon/fort-residential-architecture`; PR _none_
- **Dependencies:** Wait for `CF-ARCH-02` to be committed and pushed. Must preserve `B.rooms` registration (`floors >= 2`) and `Crafted` decomposition (`seen(j, 1.0) === o.p.length / 3`).
- **Integration Instructions:** _TBD upon implementation._
- **Tests Actually Performed:** Baseline tests only.
- **Screenshots or Recordings:** _none_
- **Known Defects:** Existing `BIG.manor` (`big.js:92-97`) shares one static massing with minor wing/portico toggles across grades 1–5; lacks grade-distinct L-hall cart shelter & kitchen garden (lv 1), octagonal stair turret & pergola fountain court (lv 3), and twin-spire arcaded château (lv 5).
- **Remaining Work:** All implementation and verification after `CF-ARCH-02`.
- **Continuation Instructions:** Begin only after `CF-ARCH-02` is pushed and updated in this manifest. Envelope strictly inside `[-1.48, 1.48]`, budgets `LOD 0 <= 14000`, `LOD 1 <= 6500`, `LOD 2 <= 900`.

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

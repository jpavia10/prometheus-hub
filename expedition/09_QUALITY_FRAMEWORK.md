# Prometheus Quality Framework (Work Package 5)
**Date:** 2026-12-02 | **Executable Scorer:** `node tools/audit/quality-score.mjs` → `expedition/09_QUALITY_SCORES.json`

## 1. Philosophy
Scores are **strictly evidence-based** (0–10 per dimension, equal weight). A visually polished pillar with missing offline assets or zero unit tests is penalized automatically; a simple, reliable utility with clean tests and full offline coverage scores appropriately.

## 2. Twelve Evaluation Dimensions & Evidence Signals
| # | Dimension | Measured Signals |
|---|---|---|
| 1 | Functional Completeness | Non-trivial code depth, cockpit or custom engine presence, manifest completeness |
| 2 | Data Integrity | Zero JSON parse errors, `pillar.json` schema parity, structured dataset presence |
| 3 | Architectural Quality | `kit.js`/`bus.js`/cockpit reuse, modular file size without monolith bloat |
| 4 | Usability & Accessibility | `aria-*` attribute density + shared `kit/prometheus.css` accessible tokens |
| 5 | Visual & Stage Quality | `kit/stage.js` integration + consistent `kit.js` visual chrome |
| 6 | Performance & Payload | Total on-disk asset weight (`<150KB` = 9, `<500KB` = 7.5, `<2MB` = 6, `>2MB` = 4.5) |
| 7 | Reliability & Error Handling | `try/catch` protection minus penalty for silent empty `catch (_) {}` blocks |
| 8 | Security & Privacy | Client-side encryption (`midas-ledger`), private-flag handling, zero-leakage contracts |
| 9 | Offline Readiness | Exact ratio of HTML-loaded + fetched code assets present in `sw.js` `SHELL` |
| 10 | Documentation | `pillar.json` mission/commands + inline Markdown docs |
| 11 | Testing | Matched automated tests in `proofs/unit/*.test.mjs` (`0` tests = `1.0/10`) |
| 12 | Integration Maturity | Active `PB` bus usage + `PLinks` cross-pillar linking + Hub integration |

## 3. Measured Ecosystem Progression (Baseline → WP3/WP4)
- **Before WP1 (`55aa960`)**: 31 active destinations, mean **`7.97 / 10`** (6 pillars at `1.0/10` testing; 22/28 pillars missing offline SW assets).
- **After WP1 (`71cc61c`)**: mean **`8.16 / 10`** (`114 → 0` static SW omissions).
- **After WP3/WP4 (current)**: mean **`8.25 / 10`** (`145` unit tests, **0 zero-test local pillars**, `418` SW `SHELL` entries, `0` missing static or dynamic assets).
- **Top 5 Currently**: `hearth` (`8.98`), `piano` (`8.81`), `money` (`8.69`), `kairos` (`8.64`), `observatory` (`8.64`).
- **Lowest 5 Currently**: `titan` (`7.13`, integration=`2`), `midas` (`7.21`, integration=`2`), `hub` (`7.50`, large payload), `presence` (`7.52`), `selling` (`7.98`).

## 4. Known Blind Spots & Confidence Levels
- **High Confidence**: Monorepo static structure, JSON integrity, SW precache completeness, unit test coverage, backup key parity.
- **Blind Spots Requiring Runtime Playwright Pass (WP6)**: Mobile touch ergonomics (`390×844`), live Three.js FPS on mobile GPUs, color contrast under real CSS variables, and live offline reload behavior after SW activation.

# Test Results — Work Package 1 (`2026-12-02`)
Branch: `expedition/gemini-20261202` (branched from `55aa960`)

| Check | Command | Before WP1 | After WP1 | Status |
|---|---|---|---|---|
| Registry Validator | `node tools/registry/validate.mjs` | 28/28 complete | 28/28 complete | PASS |
| Money & Contact Guard | `node tools/guard/money.mjs` | GUARD_OK | GUARD_OK | PASS |
| Full Unit Test Suite | `node --experimental-default-type=module --test proofs/unit/*.test.mjs` | 130/130 pass | **134/134 pass** | PASS |
| SW Precache Completeness | `node tools/audit/sw-precache-audit.mjs` | **114 missing** (FAIL) | **0 missing** (416 SHELL) | PASS |
| Ecosystem Integrity Scanner | `node tools/audit/ecosystem-integrity.mjs` | **4 unbacked keys, 114 SW gaps** (FAIL) | **0 unbacked, 0 SW gaps, 0 JSON errors, 0 Hearth overlaps** | PASS |
| Quality Framework Scorer | `node tools/audit/quality-score.mjs` | 31 dests, mean **7.97/10** | 31 dests, mean **8.16/10** | PASS |

### Work Package 2 Verification Delta (`2026-12-02`)
| Check | Before WP2 | After WP2 | Status |
|---|---|---|---|
| Dynamic `fetch()` SW Precache | **2 missing** (`bastion/data/readiness.json`, `selling/data/fees-nov2026.json`) | **0 missing** (`SHELL`: 418, `11/11` dynamic fetches cached) | PASS |
| Full Unit Test Suite | 134/134 pass | **135/135 pass** | PASS |
| Data-Quality Auditor | None | 12 core datasets scored (mean **94.3/100**, 0 dupes) | PASS |

### Work Packages 3–5 Verification Delta (`2026-12-02`)
| Check | Before WP3–5 | After WP3–5 | Status |
|---|---|---|---|
| Full Unit Test Suite | 135/135 pass | **145/145 pass** (0 failures) | PASS |
| Zero-Test Local Pillars | 6 pillars untested | **0 pillars untested** (28/28 covered) | PASS |
| `pillar.json` Schema Parity (`reads`) | 24/28 | **28/28** | PASS |
| SW Precache `SHELL` | 418 entries | **421 entries** (includes 3 new `kit/` modules, 0 missing) | PASS |
| Quality Framework Mean | 8.16 / 10 | **8.25 / 10** across 31 active destinations | PASS |

### Work Package 6 — Live Chromium 156 Runtime Verification (`2026-12-03`)
| Check | Scope | Result | Status |
|---|---|---|---|
| Chromium 156 CDP Desktop (`1440×900`) | 29/29 local pages | 0 exceptions, 0 console errors, 0 HTTP 4xx/5xx, 0 overflow, 0 broken imgs | PASS |
| Chromium 156 CDP Mobile (`390×844`) | 29/29 local pages | 0 exceptions, 0 console errors, 0 HTTP 4xx/5xx, 0 overflow, 0 broken imgs | PASS |
| Expedition JS/MJS Syntax (`node --check`) | All 11 added/modified JS/MJS files | 0 syntax errors | PASS |
| Live SW Offline Reload (HTTP container) | `localhost` / `127.0.0.1` | `navigator.serviceWorker` unavailable on plain HTTP in container (verify on HTTPS post-merge) | NOTED |

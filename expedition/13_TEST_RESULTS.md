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

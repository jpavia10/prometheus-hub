# Prometheus Ecosystem Data-Quality Report (Work Package 2)
**Date:** 2026-12-02 | **Tool:** `tools/audit/data-quality-audit.mjs` & `expedition/scripts/deep_data_intelligence.py`

## 1. Scoring Methodology (Deterministic, 0–100 Scale)
Every canonical JSON dataset starts at **100** with objective deductions:
- **Duplicate IDs**: `-5` per duplicate ID (cap `-25`).
- **Invalid Date Strings**: `-4` per malformed ISO date (cap `-20`).
- **Past-Due / Expired Entries (`< 2026-12-02`)**: `-2` per overdue row in active deadline/offer sets (cap `-20`).
- **Metadata Staleness (`> 14 days old`)**: `-3` per week beyond 14 days (cap `-15`).

## 2. Measured Dataset Quality Table (12 Core Datasets — Mean: 94.3/100)
| Dataset | Rows | Metadata Date | Stale/Overdue | Dupes | DQ Score | Measured Findings |
|---|---:|---|---:|---:|---:|---|
| `pillars.json` | 32 | `2026-11-13` (19d) | 0 | 0 | **94** | `updated` is 19 days stale; `hearth.repo` points to legacy repo; `presence` vs `sylade` mismatch |
| `data/deadlines.json` | 71 | `2026-12-02` | 2 overdue | 0 | **96** | 2 past-due AI tasks (`<2026-12-02`); 100% AI queue items (0 user deadlines) |
| `data/board.json` | 32 | `2026-12-02` | 0 | 0 | **100** | Clean & current |
| `deck/data/offers.json` | 22 promos / 23 hardship | `2026-11-10` (22d) | 0 | 0 | **91** | `as_of` is 22d old; individual promo rows lack `expires`/`asOf` fields; 2 `hardship_missing` |
| `deck/data/titan-bridge.json` | 3 actions | `2026-11-29` | 0 | 0 | **100** | Static snapshot (`tr282`); not live-synced from Titan |
| `deck/data/fixed-dates.json` | 58 | — | 0 | 0 | **100** | Clean |
| `deck/data/issuers.json` | 25 | — | 0 | 0 | **100** | Clean |
| `deck/data/payoff-cases.json` | 12 | — | 0 | 0 | **100** | Clean |
| `pillars/hearth/data/house-config.json` | 19 rooms | — | 0 | 0 | **100** | 0 overlaps, 25/25 valid photo files, 0 MEP room-ref errors; 6 explicit `missingPhotos` |
| `pillars/bastion/data/readiness.json` | 5 hazards | `2026-11-10` (22d) | 0 | 0 | **91** | `asOf` 22d old; **was missing from `sw.js` SHELL (fixed in WP2)** |
| `pillars/selling/data/fees-nov2026.json` | — | `2026-11-10` (22d) | 0 | 0 | **91** | `asOf` 22d old; **was missing from `sw.js` SHELL (fixed in WP2)**; flags `calc.js` 10% fee default vs actual 13.6% eBay fee |
| `pillars/athenaeum/data/cause-event-consequence.json` | 59 | — | 0 | 0 | **100** | Clean |

## 3. High-Impact Data Integrity Defects Found in WP2
1. **Dynamic `fetch()` Offline Blind Spot — FIXED ON BRANCH (`IMP-06`)**: `pillars/bastion/data/readiness.json` and `pillars/selling/data/fees-nov2026.json` are dynamically fetched by their pillar `app.js` files and were absent from `sw.js` `SHELL`. Upgraded `tools/audit/sw-precache-audit.mjs` to v2 (static HTML + dynamic `fetch()`) and synced both files into `sw.js` (`SHELL`: `416 → 418`).
2. **Pervasive Silent Error Swallowing (`catch (_) {}`)**: Across the entire monorepo, **54.3% of `try/catch` blocks in `hub/deck` (`57/105`)**, **53.5% in `kit/` (`23/43`)**, **75.0% in `kin/` (`18/24`)**, **55.6% in `argus/` (`5/9`)**, and **43.8% in `hearth/` (`7/16`)** silently swallow exceptions. Storage quota errors (`QuotaExceededError`) and corrupted JSON reads vanish without diagnostic logging.
3. **Hardcoded Default Fee Discrepancy (`pillars/selling/calc.js`)**: `pillars/selling/data/fees-nov2026.json` explicitly warns in `app_hint` that `selling/calc.js` defaults to `feePct = 10%`, understating eBay's actual `13.6% + $0.30/$0.40` final value fee (which includes buyer-paid shipping).
4. **Unreconstructable Binary Backups (`prometheus-argus`)**: `PB.dumpAll()` exports only `prometheus.argus.idbMeta` JSON metadata; actual photo blobs in `prometheus-argus` IndexedDB are not included in backup files.
5. **Offer Expiration Blindness (`deck/data/offers.json`)**: None of the 22 balance-transfer/0% APR promo rows carry row-level `expires` or `verified_at` dates, preventing automated expiry alerts.

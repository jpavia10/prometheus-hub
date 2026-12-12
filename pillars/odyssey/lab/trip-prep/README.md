# ODY-AST-01 • Odyssey trip preparation

Baseline jpavia10/prometheus-hub 8fe6a0d9a51f8591eac2a82f82e70173eb0e9b4e, D186. Extract on a review branch at repository root. Serve over localhost and open /pillars/odyssey/lab/trip-prep/ on the same origin as Odyssey. The only changes are in this new directory. Remove that directory to roll back. No build, data migration or bundled trip fixture.

The picker reads Odyssey trip IDs and displays the title resolved by PRec. The list, grouping keys, reasons, dates and statuses come from travelPrep with parsed localStorage reads, PRec.resolve and the local civil date. Navigation uses fragment-only trip selection and canonical #rec= links under the registered same-site routes. The panel reads again on return. No write operations, network calls or new bus publications. Source pillars have their own behavior after navigation.

Run node --test proofs/unit/*.test.mjs at repo root. Run python pillars/odyssey/lab/trip-prep/verify.py with Python Playwright and Chromium, optionally setting CHROME_BIN to an installed executable and PHONE_PROOF to a screenshot path. Test data lives only in disposable browser contexts.

Builder verification on Chrome at 390 × 844 with touch and reduced motion emulated
- Expected no trips or an ended trip to show Nothing to prepare, bad dates to report unavailable and the train trip to drop vehicle and cold gear. Passed.
- Expected five kinds, one deduplicated calendar record, armed status, safe ID escaping, Tab focus, history, refresh, no overflow, only local assets and no storage mutations. Passed.
- Tapped all five links, checked exact addresses and resolution, loaded the owning apps and came back. All passed. Garage highlighted its service. Kairos, Bastion, Quartermaster and Odyssey showed no .pk-hit marker at load. Destination-side reveal support needs separate integration review.
- 262 repository tests passed, including 17 travel-prep cases. Physical Android and Claude acceptance pending.

The generated queue footer refers to the old Athenaeum brief. This follows the Odyssey-specific instructions and limits the change to the Odyssey lab.

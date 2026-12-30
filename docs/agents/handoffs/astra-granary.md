# Fort granary and warehouse • Muse and Neon

Start from main 5077a79. [PR 281](https://github.com/jpavia10/prometheus-hub/pull/281) contains the complete change. Preserve the existing Look inside and Watch construction flows and concurrent card edits. Integrate the branch and publish with the next normal Fort cache revision. Verify a fresh load and an existing save before reporting live.

Select Granary → Look inside → Stock by bay. The Grade 4 and 5 gallery is now a usable loft. The dry skids, receiving floor and loft partition the same units. The last tray or sack can be partial. On the captured Grade 5, 60 + 244 + 324 = 628 units across eight foods. Build a warehouse, draw grain for milling, then watch the counts after pickup. Flour and cellar wares have their own warehouse positions.

[Desktop before](../../../artifacts/screenshots/fort-granary/before-1440-inside.webp) · [After](../../../artifacts/screenshots/fort-granary/1440-inside.webp) · [Loft](../../../artifacts/screenshots/fort-granary/1440-loft.webp) · [Count](../../../artifacts/screenshots/fort-granary/1440-stock.webp)

[Phone before](../../../artifacts/screenshots/fort-granary/before-390-inside.webp) · [After](../../../artifacts/screenshots/fort-granary/390-inside.webp) · [Loft](../../../artifacts/screenshots/fort-granary/390-loft.webp) · [Count](../../../artifacts/screenshots/fort-granary/390-stock.webp)

Local Chromium captures use a disposable town seeded with 628 food and a Grade 5 granary. Phone captures use a 390×844 viewport. Device frame rate was not measured. Run node --test proofs/unit/mythos-fort-provisions.test.mjs for the independent simulation test, including 250 seconds of normal town steps with fields, mill, warehouse, bakery and granary.

## Accounting boundary

Neon can change receipt or capacity enforcement independently. Stockyard.townStores reads Haul.kept once per projection. It includes paid orders awaiting collection and excludes freight already collected, production piles, reserved batches and household cupboards. Provisions.provisionPlan uses the current census ceiling, old upgrade grade, room multiplier and custom footprint. It apportions whole units in town order. The base ration can use warehouse shelves without adding food capacity. An oversized extension can have an explicit bulk reserve. Excess never silently grows the racks.

The save records common town balances. The derived shares can move when the store mix changes. They do not establish the building where a historical delivery occurred. Fractional remnants, missing varieties and reservations cannot acquire invented provenance. No recipes, save format, trade routes, production simulation or illustrated plates changed.

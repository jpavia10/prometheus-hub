# Fort 158 · Warehouse and deliveries

Based on main 116c8c9 after Muse integrated Neon 1.1.0 in #298. Keep the warehouse buildings and upgrade levels. **Look inside** opens the whole floor. **Food**, **Tools** and **Wares** move the camera to the individual bays. The lane colors and brass marks repeat on the racks and thresholds. A sieve, balance and winding frame distinguish the rooms when supplies run out. The counter fittings are permanent. The stock on the racks comes from the town.

**Stock by bay** shows physical quantities, capacity, bulk reserve and active trips. **Town deliveries** separates paid orders, freight, building sites, workplaces, dropped goods and available stock. Refresh updates the snapshot. An order held in the store already counts towards that building’s stock. The goods on a departing wagon leave it only once.

| View | Phone 390 × 844 | Desktop 1440 × 900 |
| --- | --- | --- |
| Before | [Phone](../../../artifacts/screenshots/fort158/390-before-inside.webp) | [Desktop](../../../artifacts/screenshots/fort158/1440-before-inside.webp) |
| Ground floor | [Phone](../../../artifacts/screenshots/fort158/390-inside.webp) | [Desktop](../../../artifacts/screenshots/fort158/1440-inside.webp) |
| Tool bay | [Phone](../../../artifacts/screenshots/fort158/390-tools.webp) | [Desktop](../../../artifacts/screenshots/fort158/1440-tools.webp) |
| Capacity | [Phone](../../../artifacts/screenshots/fort158/390-stock.webp) | [Desktop](../../../artifacts/screenshots/fort158/1440-stock.webp) |
| Cargo | [Phone](../../../artifacts/screenshots/fort158/390-transit.webp) | [Desktop](../../../artifacts/screenshots/fort158/1440-transit.webp) |
| Granary | [Phone](../../../artifacts/screenshots/fort158/390-granary.webp) | [Desktop](../../../artifacts/screenshots/fort158/1440-granary.webp) |

## Verification and limits

In isolated Chromium towns with seeded stores, a paid house dispatched 60 stone, 30 logs, 78 beams and 12 planks. Both viewports matched actual loads to the audit and dispatch manifest. Checked floor changes, all three bays, the selected location’s iron instances, stock meter values, granary inspection, read-only refresh and reload of the pantry, grapes and wine. Mobile used touch emulation and the mesh worker. The baseline uses synchronous geometry. Neither measures device performance.

Run `python3 tools/fort/check_warehouse.py http://127.0.0.1:8000 --out /tmp/bays` against a served checkout. Use `--before` against 116c8c9. The local unit run passed 2,463 tests. Registry, syntax, JSON, precache and local delivery passed, including 82 release files and 512 distinct 640 × 480 plates. The full production navigation sweep and on-device performance remain for integration.

### Four-house benchmark

Run `node tools/fort/queue146.mjs`. Each cell gives seconds simulated until the fourth house first receives supplies and until all four are finished.

| Offset, spacing, level | Camp only | One warehouse |
| --- | --- | --- |
| −6, 8 · 3 · 1 | 93.9 / 128.5 | 48.3 / 73.7 |
| 5, 5 · 2 · 1 | 65.1 / 93.9 | 46.2 / 70.1 |
| −10, 15 · 4 · 1 | 143.8 / 194.2 | 72.1 / 107.0 |
| −4, 5 · 3 · 2 | 94.6 / 174.1 | 65.9 / 101.5 |
| 5, 8 · 3 · 2 | 105.8 / 220.7 | 105.8 / 150.3 |

These compare the two layouts on this branch. In the last layout the fourth foundation still waits just as long. No freight speed, cart capacity, price or production rate changes.

## Muse integration

Preserve Neon’s commodity registry and connected sites. The game supplies real haul hands with depot IDs. Synthetic jobs remain compatible. Reading an allocation no longer calls the mutating pantry. Mixed overflow retains its labels. Active production shares remaining space. Market transactions now refuse a partial lot when the quoted proceeds or goods cannot fit. The treasury cannot consume a full load in exchange for a clipped payment. Automatic market income still warrants its own playtest.

Check the current release stamp and keep Argus, all civic modules and all three Neon packages. Full [feedback review](fort-feedback-20261229.md) covers open playtest checks. No private saves used.

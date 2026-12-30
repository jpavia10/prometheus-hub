# Fort 159 · Cart dispatch and site deliveries

Base is f2fd230 after the warehouse merge in #299. Muse owns release and integration. Retain the current cache prefix, Argus identity and all previous Fort features.

## What to try

Pay for a house, then open its work card. The rightmost column includes paid goods still waiting at the stores, even when the driver has already been assigned. The next column shows goods the driver has actually collected. Each carrier row names the load for this job alone, how many earlier drops remain and, for the current destination, an approximate time at current speed. The estimate changes with boots, roads, cart upgrades and mud. An unloading timer measures the remaining handoff. Builder counts honor a manual staffing request.

| Step | Touch, 390 × 844 | Desktop, 1440 × 900 |
| --- | --- | --- |
| Loading | [Phone](../../../artifacts/screenshots/fort159/390-site-load.webp) | [Desktop](../../../artifacts/screenshots/fort159/1440-site-load.webp) |
| Carrying | [Phone](../../../artifacts/screenshots/fort159/390-site-carry.webp) | [Desktop](../../../artifacts/screenshots/fort159/1440-site-carry.webp) |
| Unloading | [Phone](../../../artifacts/screenshots/fort159/390-site-drop.webp) | [Desktop](../../../artifacts/screenshots/fort159/1440-site-drop.webp) |

Reproduce with `python3 tools/fort/check_warehouse.py http://127.0.0.1:8000 --site --out /tmp/fort159`. In a seeded town the house received two assigned carts. The first carried 60 stone, 30 timber and 70 beams. The second carried 8 beams and 12 planks. Inspecting the card preserved stock. The separate multi-stop test checks the second site's share during loading, travel and a drop at the first site.

## One wagon under load

The Fort browser checks on #298 and #299 stalled on the house and four walls. On a fresh one-cart test with three distant yards, the original dispatcher gave each returning cart to another overdue pickup. The second trip for the house could wait indefinitely. Now an overdue yard has first claim after two outbound cart loads. Unclaimed carts and hand porters still take work immediately. No new wagons, prices, capacities or speed multipliers.

The regression test originally timed out at 600 simulated seconds. The new dispatcher delivers all 180 units and also services a yard. The five ordinary four-house layouts from the [warehouse handoff](astra-warehouse.md) retain their previous fourth-foundation and completion times. Keep the full FORT-1 browser test intact. Check that it actually builds the house and all four wall tiles, then moves the house and clears the jobs.

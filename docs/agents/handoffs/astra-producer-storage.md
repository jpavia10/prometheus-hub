# Fort 165 · From a producer to the warehouse

Sebastian can integrate this branch over Fort 163 and the [Fort 164 town news changes](astra-town-news.md). The parent history includes #308. Keep a single copy of each change, the latest stamp and the matching service worker shell. This work is ready for integration and still needs Joseph's installed-app playtest.

## What to try

Select a lumber camp or a sawmill. Keep the inventory on screen. The bar reports finished goods. Ingredients, reserved pickups and actual loads are separate. A reservation leaves the stock in place. A lift frees the rack. Only a completed delivery credits the warehouse. Try closing the game before pickup and while a mill is partway through a cut.

| Sawmill stage | Beams in the mill | On the departing cart | Beams credited at the warehouse | Mill |
| --- | ---: | ---: | ---: | --- |
| [Full rack](../../../artifacts/screenshots/fort165/390-full.webp) | 260 | 0 | 0 | Waiting, keeps its 40 timber |
| Cart loading | 260 | 0 | 0 | Waiting |
| [First lift](../../../artifacts/screenshots/fort165/390-pickup.webp) | 220 | 40 | 0 | Sawing again |
| First delivery | 180 | 40 on the second cart | 40 | Next cut under way |

[Fort 163 phone](../../../artifacts/screenshots/fort165/390-before.webp) · [Desktop full](../../../artifacts/screenshots/fort165/1440-full.webp) · [Desktop pickup](../../../artifacts/screenshots/fort165/1440-pickup.webp)

## Scope and safeguards

- All 47 physical producer types expose the existing inventory fields. Raw yards keep 420 units and workshop racks keep 260. The preview figures in Fort 163 were never production rules. Fiscal income and services have no physical output rack.
- Connected field tiles and pit faces use their existing collection points. Counting each tile as a separate rack would duplicate stock. An uncollected harvest stops the cut at the corresponding point in the strip. A mill without a bakery sends its food allowance through the same pickup path.
- The existing winter exception still permits one relief load of the other product at a blocked woodpile. Ordinary crews reserve the whole tree first. No changes to hand or cart limits, base storage, prices or yields.
- Legacy save totals remain readable. New receipts move available stock back to its yard and restore paid trays and batches. A dropped building releases its inputs once. Offline time still uses the game's existing bulk settlement model. Carriers in a reopened trip leave recoverable cargo rather than resuming an exact pose.

## Evidence

The new unit tests cover all 47 types, shared quarry stock, next-batch headroom, two reloads, demolition, farm varieties, sawing, fibre, tree reservations and mill food. The local suite passed 2,512 tests with no skips before the final change to suppress offscreen panel refreshes. The final browser exercise passed at 390×844 and 1440×900, both with zero recorded errors. It places buildings and seeds stock, then runs the game's haulers and workshop logic and reads the open card. Run `python3 tools/fort/check_producer_storage.py http://127.0.0.1:8000/ --out /tmp/fort-stores`. An isolated route smoke test opened 45 local routes at each width.

Frame sampling used the same 390×844 sawmill scenario, four warm-ups, 40 simulation and draw submissions, and synchronous one-pixel WebGL readback. The slowest two frames form the worst 5% mean. Software rendering is not representative of a phone GPU. Recheck the installed build on Joseph's phone.

| 40-frame run | Submit p95 | Submit worst 5% mean | With readback p95 | With readback worst 5% mean |
| --- | ---: | ---: | ---: | ---: |
| Fort 163, repeat | 71.9 ms | 110.8 ms | 809.1 ms | 927.3 ms |
| Fort 165, final | 63.5 ms | 97.5 ms | 732.2 ms | 763.2 ms |

An earlier attempt refreshed hidden panels and replaced icons for fractional ETA changes. Its worst 5% submission mean was 126.1 ms against 98.9 ms in that comparison. The final version skips hidden sections and compares the displayed ETA. These short measurements vary substantially. They do not establish a speedup on hardware.

### Winter follow-up

The GitHub Fort run stalled while waiting for a splitter. A local four-crew case reproduced the problem at 419 blocked logs. Waiting for exactly 420 made a whole tree impossible to admit. The exception now checks the incoming tree as well, still allowing just one load of the other product. A second regression checks that this load stays outside on reload. Repeat FORT-1 on the revised commit.

A second pass found a different bottleneck. Four porters, each booking six
units of firewood, could keep the last berth occupied and reset the cart
queue on every pickup while timber was blocked. The full Fort scenario
timed out after 600 simulated seconds. A large movable load beside blocked
stock now keeps one of the four spaces open for the next available cart
and retains its place in the queue. A cart still takes 40 units and the
other three porters keep their normal trips. The added dispatch regression
failed before this change. All 42 targeted tests passed afterward. In the
browser replay a cart reserved 40 and the crew reached the split animation
after 151.3 simulated seconds. Verify again in an established winter town.

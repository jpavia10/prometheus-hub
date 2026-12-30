# Fort 161 · Canceled loads and blocked winter pickups

Muse integrates after [site deliveries](https://github.com/jpavia10/prometheus-hub/pull/300) and [connected quarries](https://github.com/jpavia10/prometheus-hub/pull/301). Preserve the previous release notes, the Argus suffix and the service worker identity matching the final stamp. Verify again if rebasing or squashing.

## Warehouse and cart recovery

The [stock and delivery review](fort-feedback-20261229.md) calls for a full-store, cancellation and reload check. I reproduced a loss by paying 48 stone for two walls, canceling one stop after pickup and reopening the game before the second delivery. The save contained the surviving work order but had no record of the other 24 stone still on the wagon. Collecting all cargo at once had the same problem.

| Point in the trip | Spendable | Outstanding order | Returning or on the ground | At the remaining wall | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Start | 400 | 0 | 0 | 0 | 400 |
| Cancel after loading | 352 | 24 | 24 | 0 | 400 |
| Previous version after reload | 352 | 24 | 0 | 0 | 376 |
| Candidate after reload | 352 | 24 | 24 | 0 | 400 |
| Candidate after both deliveries | 376 | 0 | 0 | 24 | 400 |

The [shared inventory rules](../../fort/SHARED_INVENTORY_CONTRACT.md) now explain the split. Saved works already cover active orders. The canceled portion uses the existing heap record at the carrier’s position. If there is no room at the store, the physical overflow waits for pickup. No new save fields, pricing, carry limits or stock capacity changes. There is no reliable way to infer the missing quantity in a save that has already lost it.

Use **What is being built → Inspect hauling** to compare the remaining wall with the return. Then use **Warehouse → Look inside → Stock by bay**. The receiving location is projected from the last stop until the cart starts home. Tap **Town deliveries** to see the combined load once.

| View | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Hauling | [48 to deliver](../../../artifacts/screenshots/fort161/390-before-hauling.webp) | [24 each](../../../artifacts/screenshots/fort161/390-hauling.webp) | [Before](../../../artifacts/screenshots/fort161/1440-before-hauling.webp) | [After](../../../artifacts/screenshots/fort161/1440-hauling.webp) |
| Stock by bay | [Missing return](../../../artifacts/screenshots/fort161/390-before-stock.webp) | [Return listed](../../../artifacts/screenshots/fort161/390-stock.webp) | [Before](../../../artifacts/screenshots/fort161/1440-before-stock.webp) | [After](../../../artifacts/screenshots/fort161/1440-stock.webp) |
| Winter camp | [Waiting](../../../artifacts/screenshots/fort161/390-before-fuel.webp) | [Splitting](../../../artifacts/screenshots/fort161/390-fuel.webp) | [Before](../../../artifacts/screenshots/fort161/1440-before-fuel.webp) | [After](../../../artifacts/screenshots/fort161/1440-fuel.webp) |

## Winter camp

One local campaign run stalled in the firewood step. A separate controlled test confirmed a failure when wood storage is full and logs alone block the landing. At 7,200 of 7,200 wood, 425 logs at the camp and no firewood, switching to **Firewood only** used to leave the crew idle for all 420 simulated seconds. The new dispatcher admits a single tree of the other product. While a crew is out or that product is waiting, the other crews wait. Neither product starts if both stores are full.

Try **Firewood only → Watch work → Follow crew**. Match what the crew does with the landing count and the delivery into storage. Check a second camp with four crews and no pickup. Expect one tree until the first load is collected. The reverse case of a full firewood store with no place for bundles should still allow timber.

## Reproduction

Serve the checkout and pass its root URL to these commands. Use the same scripts with `--before` against the parent of this branch, [5f2226b](https://github.com/jpavia10/prometheus-hub/commit/5f2226b3cbf6417f66d3674477fd53b0a276ce42). The scripts use isolated Chromium profiles at 390 × 844 and 1440 × 900. The phone run uses the worker path. The fixtures seed supplies and buildings. The cart test uses paid construction, the normal cancellation button and a page reload. It advances hauling alone to exclude passive income. The lumber test advances the woodcutters and haulers together to exclude unrelated consumption.

```sh
python3 tools/fort/check_cart_recovery.py http://127.0.0.1:8000/ --out /tmp/returns
python3 tools/fort/check_winter_pickup.py http://127.0.0.1:8000/ --out /tmp/fuel
node --test proofs/unit/mythos-fort-cart-batching.test.mjs proofs/unit/mythos-fort-winter.test.mjs
```

Run the complete Fort campaign on the integrated build. On a disposable copy of an older town, cancel during loading, on the road and at the first stop. Compare the sums after two reloads. Repeat with a full store, free space, and confirm one pickup. Check the usable phone viewport on a physical device.

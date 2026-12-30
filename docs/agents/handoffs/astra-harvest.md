# Fort 154 · Following the harvest

This package follows [the mill and bakery changes in PR 283](https://github.com/jpavia10/prometheus-hub/pull/283). Keep the release cache revision and harvest.js entry together when integrating with the civic packages.

Select a farm tile and choose **Watch work**. **Field** frames the whole plot. **Rows** follows the actual plough, sowing or harvest lane, including the turn at the end of a strip. **Harvest** shows the crop at the pickup point. **Follow** waits for a porter or cart to collect a load and follows it to the store. Turn changes the angle. Back to map restores the previous camera.

## Gameplay captures

| View | 390 × 844 | 1440 × 900 |
| --- | --- | --- |
| Before, at harvest | [Phone](../../../artifacts/screenshots/fort154/390-before.webp) | [Desktop](../../../artifacts/screenshots/fort154/1440-before.webp) |
| Following the cut | [Phone](../../../artifacts/screenshots/fort154/390-rows.webp) | [Desktop](../../../artifacts/screenshots/fort154/1440-rows.webp) |
| Awaiting pickup | [Phone](../../../artifacts/screenshots/fort154/390-harvest.webp) | [Desktop](../../../artifacts/screenshots/fort154/1440-harvest.webp) |
| Porter to granary | [Phone](../../../artifacts/screenshots/fort154/390-follow.webp) | [Desktop](../../../artifacts/screenshots/fort154/1440-follow.webp) |

[Plough](../../../artifacts/screenshots/fort154/390-plough.webp) · [Sow](../../../artifacts/screenshots/fort154/390-sow.webp) · [Ripe](../../../artifacts/screenshots/fort154/390-ripe.webp) · [Mixed stock](../../../artifacts/screenshots/fort154/390-mixed-harvest.webp) · [Loaded cart](../../../artifacts/screenshots/fort154/390-mixed-follow.webp)

These are software Chromium captures from isolated towns. The regular fixture advances the field clock until the selected phase. The mixed fixture seeds the pickup point with 19 wheat, 11 rye and 10 oats. The simulation assigns a carrier, collects the load and delivers the three quantities to the granary. No physical handset performance measurement.

## Storage and delivery

The field yard owns the entire cut until pickup. The skids show up to 96 bundles of ten units or less, including partial bundles. The readout includes any reserve. Under one whole unit stays in the simulation. Fields without a suitable store use the camp. Mixed food carries a breakdown capped by the food quantity. Uncollected stock retains its kinds in the saved larder. In-transit heaps can have an optional fourth item for the crop breakdown. Three-item saves remain readable. No new recipe, capacity, type of crop or growth rule.

Run `node --test proofs/unit/mythos-fort-harvest.test.mjs` and `python tools/fort/check_harvest.py http://localhost:8000/ --out /tmp/harvest` from a served checkout. Review farm tiles with a granary, with only the camp, and after a saved trip.

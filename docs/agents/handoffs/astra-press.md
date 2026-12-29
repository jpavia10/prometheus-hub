# Fort · Vineyard to Press House

Select a finished Press House and choose **Watch work**. **Yard** shows the whole site. **Press** follows the loaded basket, screw, platen and draining juice. **Stock** shows grapes on hand, grapes in use, cargo in transit and wine ready to collect. The tuns under the roof are cellar fixtures. The smaller casks on the stones are finished stock.

| Gameplay view | Phone, 390 × 844 | Desktop, 1440 × 900 |
| --- | --- | --- |
| Previous press, seeded grapes | [Phone](../../../artifacts/screenshots/fort155/390-before.webp) | [Desktop](../../../artifacts/screenshots/fort155/1440-before.webp) |
| Yard supplied by the vineyard | [Phone](../../../artifacts/screenshots/fort155/390-yard.webp) | [Desktop](../../../artifacts/screenshots/fort155/1440-yard.webp) |
| Press in motion | [Phone](../../../artifacts/screenshots/fort155/390-work.webp) | [Desktop](../../../artifacts/screenshots/fort155/1440-work.webp) |
| First cask | [Phone](../../../artifacts/screenshots/fort155/390-stock.webp) | [Desktop](../../../artifacts/screenshots/fort155/1440-stock.webp) |

The Chromium test starts with a 16-tile vineyard, a granary, a Press House, no grapes and no wine. Ordinary production, haulers and porters supply a 14-grape batch that yields 9 wine. The phone fixture uses a quarter turn and a lower upgrade than the desktop fixture. Software rendering and touch emulation do not measure physical phone performance.

The active batch supplies the animation clock. During a pause, the plate stays in place and the stream stops. A reload returns paid ingredients and tray contents to inventory under the existing save rules. It does not resume the animation at a saved frame. The readout reports whole units. Up to 24 collection casks are drawn directly, with excess credited to the normal pile. Press workers come from adults assigned to the site and can be away carrying goods.

## Integration

Apply after [#283](https://github.com/jpavia10/prometheus-hub/pull/283) and [#293](https://github.com/jpavia10/prometheus-hub/pull/293). Keep the presshouse.js offline entry and delivery check. Reconcile the candidate fort155 cache revision with current main, including the Argus restoration and any subsequent Fort packages. Retain the existing grist, harvest and civic registrations.

Run from a served checkout with a disposable Chromium profile.

- `node --test proofs/unit/mythos-fort-press.test.mjs proofs/unit/mythos-fort-grist.test.mjs proofs/unit/mythos-fort.test.mjs`
- `python3 tools/fort/check_press.py http://localhost:8000/ --out /tmp/press`

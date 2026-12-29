# Fort 153 · From mill to bakery

[PR 283](https://github.com/jpavia10/prometheus-hub/pull/283) builds on Fort 152. Select an operating mill, choose **Watch work** and open **Stones**. The windmill uses the upper floor and the watermill uses the ground floor. At the bakery choose **Oven**. Pause during a batch, turn the camera, resume and open **Stock**. Back to map restores the prior camera. The same mill gear appears under **Look inside**.

## Captured gameplay

Local Chromium at 390 × 844 with touch and 1440 × 900 with a mouse. The before views use Fort 152. The bakery there has no oven camera. The disposable town starts with buildings and supplies. Staff, input trips and jobs run through the game. Shots show selected moments in a paid batch. They establish appearance at those sizes, without measuring device frame rate.

| Building | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Windmill | [152](../../../artifacts/screenshots/fort153/windmill-390-before.webp) | [153](../../../artifacts/screenshots/fort153/windmill-390.webp) | [152](../../../artifacts/screenshots/fort153/windmill-1440-before.webp) | [153](../../../artifacts/screenshots/fort153/windmill-1440.webp) |
| Watermill | [152](../../../artifacts/screenshots/fort153/watermill-390-before.webp) | [153](../../../artifacts/screenshots/fort153/watermill-390.webp) | [152](../../../artifacts/screenshots/fort153/watermill-1440-before.webp) | [153](../../../artifacts/screenshots/fort153/watermill-1440.webp) |
| Bakery | [152](../../../artifacts/screenshots/fort153/bakery-390-before.webp) | [153](../../../artifacts/screenshots/fort153/bakery-390.webp) | [152](../../../artifacts/screenshots/fort153/bakery-1440-before.webp) | [153](../../../artifacts/screenshots/fort153/bakery-1440.webp) |

[Turned watermill](../../../artifacts/screenshots/fort153/watermill-turn.webp) · [Flour awaiting pickup](../../../artifacts/screenshots/fort153/watermill-stock.webp) · [Bread counter](../../../artifacts/screenshots/fort153/bakery-stock.webp) · [Coarse batch without a mill](../../../artifacts/screenshots/fort153/bakery-coarse.webp)

## For integration and simulation work

The same job powers production, the mechanism and the readout. Only paid inputs appear in use. Inbound requires a loaded porter. Remaining output over the landing or counter limit stays in the existing pickup pile. The work control uses the town's pause action. The in-memory yard retains the paid job when paused and refunds it once if demolished.

Trades tracks the kinds taken from the larder on the porter, tray and paid job, separate from harvested produce. The existing save consolidates unfinished production back into town stock. It preserves the ingredient varieties recorded at pickup. Work progress still resets on reload. Old saves cannot recover variety information already lost. Recipes, grade mapping and 512 illustration files are unchanged.

Run `node --test proofs/unit/mythos-fort-grist.test.mjs` and `python tools/fort/check_grist.py http://localhost:8000/ --out /tmp/grist` from a served checkout. Check the normal playtest route in a fresh profile and with a retained town when publishing. The cache revision and both new modules are included.

<!-- doc-status: current; normative: no -->
# Fort 148 • The stone yard

Sebastian, start at the current tip of `astra/fort148-quarry` in jpavia10/prometheus-hub. Each commit is a recovery point. The parent of this series is `24e14dadf14576fad64e206c106817110fe39a5b` after [#270](https://github.com/jpavia10/prometheus-hub/pull/270). Sebastian owns merge and live acceptance. Keep user saves, published towns, rates, costs and storage limits intact.

## 1. Close the Fort 147 issues

The [merge run](https://github.com/jpavia10/prometheus-hub/actions/runs/52243593331) had three failed jobs. The two Fort fixes are independent of quarry work.

- The new Watch work label used 11 and 10 px. Both are now 12 px. Menu and timber tests passed locally (22). Distant mill meshes stay within 900 triangles. New tests cover both yard variants at five saved grades and all three detail settings.
- The twelve-building browser proof expected the decorative lumber camp in Joseph’s town. It now requires the working lumber yard, just as the granary uses its own yard. Original count, grade, visible-instance, floor, training, movement and reload checks remain. The barracks test allows the renderer to present the placement view before timing the touch.
- The other browser job reported missing Forge trends on the merge snapshot. That snapshot held zero score rows. Main has since rebuilt the snapshot with 204 rows. No Forge or Titan data edited here.

A local result cannot establish deployment. After integration run the delivery check on a checkout matching the deployed revision. Use disposable browser storage for gameplay tests.

## 2. Read quarry production

`stonework.js` listens to actual credited stone. Each active painted tile receives its own share of the animation according to its output, even when it shares a carrier pickup point with higher grades. The existing yard is the sole owner of the goods. A visual cut represents two, three or four units by stage. Taking stone away never rewinds the machine. No new save fields or changes to rates. Three tests passed in `proofs/unit/mythos-fort-quarry.test.mjs`, including 3,003 sampled positions over three paths. This checkpoint adds the motion calculations. The visible structures follow separately.

## 3. Paid upgrades and the working quarry

Tap one of Joseph's finished quarry tiles, then **Watch work**. Use **Skids** on the splitting floor or **Hoist** at higher levels, **Turn** to see the side of the wheel and **Back to map** to return. Upgrade the selected tile twice using the regular supply and construction queue. The saved grades are 1 → 3 → 5. The main town view and Watch work share the same machine. The shop preview uses a single assembled machine. Staff demand is shown per two tiles.

On a disposable 390 × 844 touch town the first bill was 30 timber, 18 beams, 12 planks. The second was 60 timber, 36 beams, 24 planks. Both builds finished with ordinary simulation steps and both changed the actual output. Local effective rates in that town were 8.7, 20.1 and 34.9 stone/min. Rates depend on town conditions. Five quarry tests cover real receipts, shared pickup, capacity, travel, mesh and cable alignment. Live validation is still required after merge.

## 4. Touch proof, production controls and delivery

The first touch run reproduced a stale rate. Pause updated the card while the machine still gained stone until the next census. The control now reassigns work immediately. The last stopped quarry retains its stock for the haulers. The sixth unit test checks that a pause cannot move goods into storage and that a demolished yard still clears. All three levels passed the repeat Chromium test. It verified both debits, a nonzero build time, the correct moving parts, a side turn, Back to map, Escape, the original camera, the same notice element, unchanged inventory during inspection, pause, resume and 44 px controls. The close view of the top grade starts facing its wheel.

- [13.6 second quarry film](../../../artifacts/screenshots/fort148/quarry.mp4). Actual WebGL captures from three disposable plots. Each shows one cut advanced using the existing stone receipts. The film uses controlled time and camera angles. The paid upgrades were exercised separately.
- [Upgrade bill](../../../artifacts/screenshots/fort148/card-1.jpg), [skids](../../../artifacts/screenshots/fort148/stage-1.jpg), [gantry](../../../artifacts/screenshots/fort148/stage-2.jpg), [crane](../../../artifacts/screenshots/fort148/stage-3.jpg), [desktop](../../../artifacts/screenshots/fort148/desktop.jpg).
- Local Chromium, 390 × 844 touch and 1440 × 900 desktop layout. The fixture seeds one tile and materials in a fresh context, then taps the real buttons. It advances the game clock for both builds. The desktop check covers the crane. No claim about device frame rate.
- In a concurrent recording run, the first goal tap also timed out, so it has the same 90 s allowance as startup. The longer Fort regression previously timed out waiting for the barracks button under software rendering. The test now requires two successive matching hit tests over a visible enabled control, taps the screen there and verifies that a barracks appears at the intended coordinates before training anyone. Keep every later assertion.

From the PR checkout, with a local server on 8373 and Playwright Chromium installed, run the following commands. The delivery test needs Pillow.

```sh
node --test proofs/unit/mythos-fort-{quarry,menu,milldrive,woods,inspection146}.test.mjs
python3 tools/fort/check_quarry.py http://127.0.0.1:8373/ --desktop --shots /tmp/fort148
python3 tools/fort/check_delivery.py http://127.0.0.1:8373/
python3 proofs/part.py fort http://127.0.0.1:8373/ --mock-weather
```

Sebastian, verify the current PR tip and required checks. Resolve any red check from its first failing action, retain the real taps and rerun on the corrected revision. Merge once green. Wait for Pages and verify from a matching checkout.

```sh
python3 tools/fort/check_delivery.py https://jpavia10.github.io/prometheus-hub/
python3 tools/fort/check_quarry.py https://jpavia10.github.io/prometheus-hub/ --desktop
```

114 selected unit checks passed locally across timber, hauling, stores, menus, saves, workshops and quarry work. The 147 live baseline matched its 32 checked release files and 512 distinct WebPs. The 148 checkout checks 37 release files and the same 512 images. Also visit the ordinary Mythos → Fort door, select an owned quarry, watch a cut, turn, return and confirm the timber close-ups still work. Record the merge commit, deployment stamp and checks separately in the release report. A local result alone is insufficient for a live claim.

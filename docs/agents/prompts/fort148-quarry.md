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

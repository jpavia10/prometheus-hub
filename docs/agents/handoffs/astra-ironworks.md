# Fort ironworks for Muse

Use the latest commit on [astra/fort-ironworks](https://github.com/jpavia10/prometheus-hub/tree/astra/fort-ironworks). Based on Fort 148 at 935640b. Keep PR #272 and Carbon’s housing changes when combining. No stamp or deployment in this branch. Choose the next free Fort number on integration.

* f0dd1e9 preserves the active paid batch across pause and fire for the forge, smithy and charcoal burner. A removed workshop returns the reserved ingredients exactly once. No change to prices, production rates, recipes, saves or the world file.
* b87a579 furnace checkpoint uses the full size forge in hearths.js, the mill kit shader for its folds and lid, and the real batch clock for heat, tongs and the grip of the worker. Select a built forge, Watch work, Bellows. Turn and Back to map use the existing dialog. The rear hearth remains ambient. The animation illustrates phases within a single recipe. Only Trades consumes inputs and releases iron.
* Foreground Chromium exercised local forge grades 3 and 5 in disposable towns with starting stock and accelerated simulation. Latest grade 5 run showed an assigned operator distinct from the porter. The observation was in the local build, not production. Run node --test proofs/unit/mythos-fort-{ironworks,smith,milldrive,fires}.test.mjs from the root.

* Select a smithy, Watch work, Anvil. Each of the five products has a hot and a cool form. Only blades use the grindstone. The name and lifetime count come from the existing Kit master at this shop. In local Chromium the grade 5 smithy completed 3 tools and began a 20 iron batch of 2 arms. Confirmed this on a disposable profile with supplies and demand configured. All 45 focused tests passed, including the five product poses.

Next is the charcoal burner. Preserve the construction options in main.js and woodwatch.js when combining. Muse owns integration, delivery checks and production verification.

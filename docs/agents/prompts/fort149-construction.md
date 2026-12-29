<!-- doc-status: current; normative: no -->
# Fort 149 · Watch crews raise the yards

Sebastian integrated PR #272 from `706ab510730ac5f96a6c461f230c1600fb861730` (base main `935640b15828ca2b338bfe2cb84b9afd7d17bab3`). The lumber camp, sawmill and warehouse raise actual load-bearing timbers on the existing paid construction clock. Watch construction follows the site, the assigned delivery or the hoist and returns to the exact prior camera. No prices, rates, town data, save format or economy constants changed. `astra/fort-ironworks` was left with Astra; Carbon's residential packages are reviewed separately.

## Evidence (local, disposable towns)

- `node --test proofs/unit/mythos-fort-yard-raising.test.mjs` — 9/9 pass, including warehouse lift stopped at 20 of 120 beams, sawmill two-pit upgrade, set-aside/save/reload, call-off refund, delivery camera.
- `python3 tools/fort/check_construction.py http://127.0.0.1:8377/ --shots artifacts/screenshots/fort149` — exit 0. Warehouse paid 180 logs/120 beams/100 planks/120 stone, hoist waited at 20/120 beams, delivery cart resumed, full delivery received. Sawmill paid build and paid twin-pit upgrade (308 logs/359 beams/358 planks/100 stone) both finished. Lumber camp finished. Camera return and set-aside/resume asserted in-script. Screenshots are local evidence (binary, not pushed through the text-only connector).
- Delivery check now covers `crafted`, `foreman`, `raising`, `site`, `storehouse` and `woodyard` in addition to the fort148 set, plus all 512 illustrations.
- Stamp/service worker: `fort149-places9-highwater3`.

## FORGE-3

Run 52384358518: `checks`, `atlas-browser` and `browser-proofs (fort)` passed; `browser-proofs (rest)` failed on FORGE-3 zero trend canvases. The test is preserved unchanged. Rerun on the integrated head determines whether it reproduces; see the PR checks for the verdict. Prior fort148 handoff recorded the same failure class from a zero-score-row Forge snapshot, later rebuilt on main.

## Live verification

After merge, verify from a checkout matching the deployed revision:

```sh
python3 tools/fort/check_delivery.py https://jpavia10.github.io/prometheus-hub/
python3 tools/fort/check_construction.py https://jpavia10.github.io/prometheus-hub/
```

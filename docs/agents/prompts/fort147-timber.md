<!-- doc-status: current; normative: no -->
# Fort 147 • The first timber yard

Sebastian can recover this work from `astra/fort147-timber` in jpavia10/prometheus-hub. Start at the tip. The first parent before this series is `6a25a7ef3684b0896e11eec634707e91d9afeded`, following #269. Each commit is a checkpoint. Use the commit subjects and the table below to pick complete pieces in order. Preserve personal saves, town files, prices, capacity and production rates. Sebastian owns integration and production verification.

| Checkpoint | Status and dependencies |
|---|---|
| Browser proof | Independent test change. The merged [Fort 146 job](https://github.com/jpavia10/prometheus-hub/actions/runs/52208454668/job/161446386696) completed the crew test and timed out on the barracks placement tap. Reframe after the cross-town crew fixture, check the real button, then tap exposed tiles in the correct barracks to inspect and move. Assertions retained. Full rerun pending. |
| First playable loop | Next up are a working camp and sawmill, three selectable grades each, using the existing tree crews, yards, trade batches and deliveries. |

Run `python3 proofs/part.py fort http://127.0.0.1:8000/ --mock-weather` with the checkout served from its root. Use fresh browser storage. Never infer a production pass from a branch screenshot.

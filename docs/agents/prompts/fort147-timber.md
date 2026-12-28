<!-- doc-status: current; normative: no -->
# Fort 147 • The first timber yard

Sebastian can recover this work from `astra/fort147-timber` in jpavia10/prometheus-hub. Start at the tip. The first parent before this series is `6a25a7ef3684b0896e11eec634707e91d9afeded`, following #269. Each commit is a checkpoint. Use the commit subjects and the table below to pick complete pieces in order. Preserve personal saves, town files, prices, capacity and production rates. Sebastian owns integration and production verification.

| Checkpoint | Status and dependencies |
|---|---|
| Browser proof | Independent test change. The merged [Fort 146 job](https://github.com/jpavia10/prometheus-hub/actions/runs/52208454668/job/161446386696) completed the crew test and timed out on the barracks placement tap. Reframe after the cross-town crew fixture, check the real button, then tap exposed tiles in the correct barracks to inspect and move. Assertions retained. FORT-1 and DECK-2 passed locally on 146 with this correction. |
| Mill architecture and motion | Independently usable on Fort 146. Player model `big_sawmillyard` has a thatched hand pit, twin pits with a drying loft, then a masonry bed and wheeled frame saw. `millhouse.js` builds it. `milldrive.js` aligns the mechanism with the site and solves each stroke. `milliron.js` supplies the shared moving meshes. `trades.js` reads each real batch and input/output stocks. The existing decorative town models are separate. |
| Pending timber | Standalone correction to Fort 146. The previous census dropped a mill's 40 paid logs on pause. The mill now keeps its batch when a work slot is unavailable. Removing the mill returns remaining tray contents plus the unfinished inputs once. Both regressions passed in `mythos-fort-woods.test.mjs`. |
| Lumber landing | Depends on the mill's rotation and plot helpers. Rough skids become a windlass and then a braced gantry. `woodlanding.js` draws each returning load, cables and its own log species. `fellers.js` keeps the original stacking and payment event. The bench stops without wood or labor. Close-up stock replaces the generic pile by the door. |
| Watch work | Depends on the mill and landing. Inspect your finished building and tap **Watch work**. Select **Saw** for a close view or **Mill** to see the full building. At camp use **Yard**, **Follow crew** or individual crew numbers. **Turn** changes the side. **Back to map** or Escape restores the card, camera and shared notifications. `woodwatch.js` only reads the simulation. |

Production 146 matched 19 release files and 512 distinct 640 × 480 WebPs against the checkout at the base. Local tests passed for the bench, estate, woods and timber (46) and the four new drive tests. Chromium drew all three upgraded mill designs with controlled stock. All six building views opened and restored the original camera, stock, selection and toast in mobile Chromium. Final framing and the full suite are under review. Test the drive with `node --test proofs/unit/mythos-fort-milldrive.test.mjs`. Raw logs, beams and planks are drawn as bounded bundles. Exact balances stay in the ledger.

Run `python3 proofs/part.py fort http://127.0.0.1:8000/ --mock-weather` with the checkout served from its root. Use fresh browser storage. Never infer a production pass from a branch screenshot.

### Real-time mill sequence

[Watch the frame saw](../../../artifacts/screenshots/fort147/frame-saw.mp4). This is the game canvas in Chromium with a controlled mill and camera. The tray started with 80 logs. The trade engine took 40 and produced 20 beams and 20 planks, bringing the two output stacks from 12 to 32 each. The camera recorded the engine at fixed intervals of 1/18 simulated second with full staff at the highest grade. Playback does not measure hardware frame rate. The existing water supply is visual. No river restriction or free resources were added.


In a controlled full-staff Chromium town I advanced the forestry crews until the first crew came back with oak, then sampled the game every 1/16 simulated second. The yard had 60 logs. It still had 60 at 2.5625 s with the load on its two lines. After the stack step it had 110 logs and the incoming load and lines cleared. I subsequently removed the extra visual pile by the door. The stock display is a sample when the rack fills. For the receipt assertions and the rotation checks run the drive test above.

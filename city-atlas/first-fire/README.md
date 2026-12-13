# The First Fire · Cosmos

One stolen spark contains an entire city. It burns in the Titan’s hand, vanishes into his eye and becomes the impossible architecture inside it. Forty-two pieces of that world break apart to expose the bronze flame on the gate. At the threshold, the actual skyline takes over.

## Running it

Open the Hub root with `?arrival=play`. Unlock normally. Use the speaker for the score, Skip or Escape to leave, or Space away from the sound control. Use D → Replay The First Fire from the city. Use `?arrival=skip` for direct entry. Hash routes, legacy utilities, the passcode and restored district routes still take precedence.

| Time | Direction and sound |
| --- | --- |
| 0–3.21 s | The open hand. Inclined orbital filaments condense into an ember. The pitch bands close in and collapse. |
| 3.21–6.68 s | Pressure wave, marble and cold fragments. Two pitches pan to the opening eyes. Follow the hot one. |
| 6.68–9.34 s | Nested aqueducts counter-rotate around nine lights. Red banners unwind to a rising arpeggio. |
| 9.34–11.05 s | The last exposure splits into 42 fragments. Glass gives way to a low bronze strike. |
| 11.05–18 s | Two hinged leaves swing into the chamber. Cross the sill as the bells resolve. Pan toward the visitor’s actual camera and settle before the dissolve. |

The rendering is real-time Canvas 2D. Three generated art plates, projected trajectories, clipped apertures, rotating shells and perspective-scaled textured shards create an illusion of depth. The gate keeps the earlier pinhole projection. These are fixed camera paths and layered illustrations. There is no freely navigable 3D reconstruction or streamed movie. The only clock is elapsed time. The optional original stereo AAC score combines pitched oscillators, filtered noise, synthesized bells and convolution, including the original gate theme. It follows the playback position even if enabled partway through.

## Integration

- Keep the live atlas, its camera and the lock boot path. The current viewer calls FirstFire.prepare after unlock, FirstFire.play with the decoded city and camera getter and the same API on manual replay. The final projection uses AtlasCamera.canvasCity with logical and backing pixel sizes. The city is already mounted beneath the dialog.
- The only new persistent state is the local completion or explicit skip bit `prometheus.atlas.firstFire.v2`. It gives v1 visitors one new first viewing. The previous bit and existing sound preference are preserved. No external services, dependencies, telemetry or new routes.
- Reduced motion and data saving suppress automatic playback. Manual replay with reduced motion decodes only the four gate layers and shows a silent still. Turning on reduced motion exits the film. Skip works even while decoding. History, page hide and missing artwork release the modal. Decode timeout is 4.6 seconds. Playback watchdog is 22 seconds.
- The shell includes the three new WebPs alongside the earlier silent assets. Audio loads only on request or if the visitor already enabled town sound. The new track has a different URL to avoid stale audio in the long-lived media cache.
- Nominal render budgets remain 2.4 MP on narrow screens and 5.3 MP elsewhere. Sustained slow frames lower resolution. Fracture uses one temporary backing canvas. Full-resolution plates and 42 clipped draws make this the most expensive transition. Check an actual phone for heat and frame pacing before claiming device performance.

## Review

Run `node --test proofs/unit/*.test.mjs` and `python3 tools/review/shoot.py --site . --out /tmp/fire --label cosmos --first-fire` in a Chromium Playwright environment. Inspect the manifest and the phone and desktop shots. This branch opts into that review on push. Check the motion with `tools/review/city_camera.py` during integration. Verify Skip during loading, muted or blocked audio, replay from an off-centre camera, the static gate and focus on the city. Leave app storage intact.

The release changes scene.js, arrival.js, this file, origin.webp, titan.webp, world.webp, cosmos.m4a, the cache and stamp, the lifecycle tests and the visual review hooks. Arrival CSS, the four gate textures and the previous score are retained. Atlas imagery, navigation and coordinates are outside this change.

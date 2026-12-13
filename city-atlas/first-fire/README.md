# Prometheus · The First Fire

The flame above the city is the key to the gate. Its shape is cast across the joint in two bronze leaves. A spark catches at the foot of the flame, travels through the laurel and finds four points on an astronomical ring. The two halves part. The first building in sight is the Civic Forum, followed by the harbor and the Acropolis. The last frame gives the camera back to the visitor.

## Direction and timing

| Seconds | Movement and sound |
| --- | --- |
| 0–2.5 | Fire catches in the casting. A high metal partial gives way to the lower bell. |
| 2.5–4.9 | Pull back to the full vaulted gate. Compass points answer the spark. The name settles over the steps. |
| 4.9–7.6 | A slit of light widens. Two projected bronze leaves swing into the passage and uncover the Forum. |
| 7.6–10.8 | Advance over the sill. The chord opens, the shoreline recedes and the atlas controls appear. |

This is a real-time 2.5D scene. A pinhole projection changes the position, depth, foreshortening and edge thickness of the hinged leaves. The chamber and city are photographic-style plates. Highlights, torchlight, airborne embers and the reflection on the sill are composited in Canvas 2D. The architecture is fixed. The atlas camera supplies the actual city image, scale and center through the final dissolve. There is no separate city render or streamed intro movie.

## Running it

Serve the Hub root over HTTP, e.g. with `python3 -m http.server 8080`. Open `index.html` in a new browser profile. The normal passcode gate runs first. Artwork preparation begins on unlock. Playback waits for the atlas city to decode. On exit focus returns to the city, including its pan and zoom if this is a replay. Use the city directory (D) → **Replay The First Fire**. The classic deck, hash links and shortcuts keep their original routing.

- **Skip** works immediately. Escape and Space also skip. The sound button uses Space to toggle sound when focused.
- **First impression** runs once per browser origin. Only a completion or explicit skip writes the local bit `prometheus.atlas.firstFire.v1`. A private profile, clearing site data or unavailable storage can lead to another first visit.
- **Sound** starts off unless the existing town sound preference is enabled and playback is permitted. The small speaker controls this intro. Autoplay refusal leaves the user in control. Music is original stereo synthesis from an ember transient, a beating bronze bell, bowed harmonics, moving filtered noise and a room tail. No samples or external calls.
- **Reduced motion** and data saver bypass automatic animation. Under reduced motion, manual replay shows the still gate with an Enter city action. Changing the OS motion preference to reduce during playback exits immediately.
- **Review** with `?arrival=play` or `?arrival=skip`. Hashes and old dashboard parameters such as `?now` retain priority. Resuming a district bypasses the entrance.
- **Fallback** goes directly to the usable city when a required layer or renderer fails. A stalled asset is given 4.6 seconds. An animation watchdog, focus restoration, visibility and history handlers prevent a stranded overlay. A missing city still uses the atlas's existing classic-deck fallback.
- **Budget** is 2.4 million draw pixels on narrow screens and 5.3 million elsewhere, with backing resolution reduced after sustained slow frames. Portrait holds the seal inside the viewport. Extreme wides extend the shadowed returns. The offline shell includes the silent entrance, with audio optional.

## Integration boundary

Built against city atlas commit `7b92eb694f4b6430df2c1bc05cb8c13762f3e50f` on `chatgpt/city-atlas-integration`. Keep `city-atlas/first-fire/` intact. The three application changes add the scripts, CSS and boot treatment in `index.html`, connect unlock, post-decode playback and directory replay in `city-atlas/viewer.js`, and version the shell and precache its required assets in `sw.js`. No changes to the lock, old deck, atlas data, pillar registry, scenes or exterior slots.

If an exterior-enabled viewer lands first, retain it. Keep its door handlers and history state. Port the three calls to `FirstFire.prepare`, `FirstFire.play` after decode on the city route, and manual `FirstFire.play` in the city directory. Pass the live city image and a getter for the current view, in native 2896 × 1448 coordinates. Restore any district or exterior route before deciding on playback. Reconcile the worker cache name with the latest build. Do not replace the viewer with an older copy.

## Proofs

Run `node --test proofs/unit/first-fire.test.mjs proofs/unit/city-atlas.test.mjs` for route and lifecycle checks. With Python Playwright and Chromium installed, run `python3 tools/review/shoot.py --site . --out /tmp/first-fire --label first-fire --first-fire` and inspect the manifest for errors. The normal branch review enables those extra shots only on `astra/first-fire`. It uses a fixed browser date because injecting the legacy clock query would open the old deck. The checks cover the full arrival, repeat visit, keyboard skip, button skip, reduced motion still, and a trip into Sanctum and back at the two review sizes.

## Files

- `scene.js` draws the time-dependent scene. `arrival.js` controls playback, audio, fallback and focus. `arrival.css` isolates the dialog.
- `bronze.webp` and `gate.webp` are original generated material and architectural plates. `glints.webp` isolates reflective metal. `title.webp` uses Cormorant Garamond in a fixed lockup. `first-fire.m4a` is the original score.
- `proofs/unit/first-fire.test.mjs`, `tools/review/first_fire.py` and the opt-in hook in `tools/review/shoot.py` provide review coverage.

## Camera contract (portrait polish)
The shell loads `city-atlas/camera.js` before `scene.js`. `FirstFire.play` still receives the live city image and a getter for the CSS logical camera. Arrival adds `cssW` / `cssH` to the per-frame target; `AtlasCamera.canvasCity` maps that camera into canvas backing pixels at the actual render scale, independently of the native artwork resolution. Settle the camera before fading the intro over the atlas. The final portion of the temporary intro uses exactly the same framed city as the interactive viewer. The owner requests a future grand replacement; preserve the contract, not these particular gate assets.

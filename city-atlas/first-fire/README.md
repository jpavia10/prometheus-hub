# The First Fire

The standard 18-second arrival uses the original hand, marble face, eye, harbor, bronze doors and city artwork. A moving ember crosses the sea, catches the sail and meets the matching flame on the doors. The animation never requests the old ring or bridge paintings. The original source files remain available for archival reference.

| Time | Shot |
|---|---|
| 0–3.21 s | The star rises over the hand. |
| 3.21–6.30 s | The camera approaches the eye. The harbor appears inside it. |
| 6.30–9.68 s | Light skims the water and the bow of the ship. The laurel and flame fill the frame. |
| 9.68–18 s | The bronze seal lights up, the doors open and the camera settles onto the city. |

The locked entrance uses the city painting while the application stays closed. Skip, Escape, media failure and the natural finish all release to the [password screen](../../docs/architecture/HUB-ACCESS.md). On an unlocked visit the live camera and the final film frame align as before. Reduced motion and Save-Data skip automatic animation. Manual replay uses a still under either preference.

Use `?arrival=play` to request the animation or `?arrival=skip` to skip it. Tap the speaker for optional sound. Press D and choose Replay The First Fire to replay after entering the city. Run `python3 tools/review/city_camera.py http://127.0.0.1:8377/` against a checkout for the camera test.

## The film (opt-in, draft)

`?splash=film` plays a generated film in place of the painted arrival on that device until `?splash=classic`. The film block at the top of `arrival.js` (kept in that file so the page makes no extra request) holds the flag and file list, and `playFilm()` plays one `<video>` over the live city, muted until a tap on the film or the speaker (browsers block sound before a touch; if sound was on last time it tries again and falls back to muted), with Skip, Escape and Space, and fades the city in over the last 0.9 s. Reduced motion, Data Saver and 2G/3G keep the classic arrival, so those paths never download the film. If the film shows nothing for 6 s, or stalls for 4 s, it hands over to the city.

Files: `art/intro/first-fire-film-9x16.{av1.webm,mp4,jpg}` (the service worker never caches `art/intro/`; the browser streams them). Build them from the generated clips with `tools/media/first-fire-film.sh OUT clip1 clip2 clip3`: dissolves between clips, matched loudness (-16 LUFS), AV1 at 1080x1920 capped at 2.8 Mb/s, H.264 at 720x1280 with the same cap, a poster under 200 KB. Then set `duration` and `version` in that block and drop `placeholder`. Shots and timings: `python3 tools/review/first_fire_film.py --site . --out OUT --classic` (or the first-fire-film workflow).

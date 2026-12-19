# Transition integration adapter (integration candidate, not production)

Grok, 14 Dec 2026. Priority A of the V4.1 continuation commission (t118u). **Draft; ChatGPT holds production integration authority. Nothing here is included by `index.html`, `sw.js`, `city-atlas/viewer.js` or any app page.**

**Update 18 Dec 2026 (Claude, branch claude/wire-transitions):** `boot.mjs` is now included by `index.html`, `pillars/dionysia/` (Cinema) and `pillars/athenaeum/`, and stays inert unless the device opts in. Open any of them with `?transitions=on` to opt this device in, `?transitions=off` to opt out. Default level is expressive: procedural layers only, no media download. Titan, Midas and money pages carry no include.

## What it is
A small, explicit bridge (`adapter.mjs`, ~200 lines) between the real Hub navigation and the transition player (`../player.mjs`). It does not replace or patch the viewer:

| Concern | Owner | What the adapter does |
|---|---|---|
| Camera, city to district to exterior glides | `city-atlas/viewer.js` (canonical) | nothing; never moves the camera |
| City Finder, directory, entrance cards | viewer + `city-atlas/finder.js` | listens passively; intent prefetch on hover/focus of an Enter link |
| history.pushState / popstate / deep links | viewer + `city-atlas/route.js` | never patches history; reads `history.state` once at departure for the note |
| First Fire arrival | `city-atlas/first-fire/` | stands aside whenever First Fire owns the load |
| App navigation (city to app) | the browser (real `<a href>` or `location.assign`) | never `preventDefault`, never Navigation API `intercept`; writes a short note, shows a 140 ms departure veil (pointer-events none, removed after 1.5 s or on pageshow) |
| Arrival on the app page | adapter + player | plays the destination's descriptor over the already-loaded page (`navigate: null`) |
| Return journey (app back to city) | adapter + player | back link or browser Back (including bfcache restores) plays a short procedural return (`style.direction = "return"`) over the city the viewer already restored |
| Titan, Midas, money | nobody | neutral: no note, no veil, no overlay, no descriptor read |

## Journey rules (`decideOnLoad`)
- Forward: Enter link or Finder row writes `prometheus.ptx.pending` (sessionStorage, 8 s). The app page plays the arrival only if the note was fresh at **navigation start** and the page's scripts run within **2.5 s** of it (`LATE_MS`); otherwise the page is already usable and nothing covers it.
- Return: app back link (`prometheus.ptx.return`) or browser Back (`prometheus.ptx.last`, written on pagehide) plays the return over the city.
- Direct URL, reload, browser Forward into an app: no transition.
- Interruption: any key, tap or click skips at once (player). A new journey ends the old one. Rapid repeated navigation: the browser's last navigation wins and only its note matches.
- Loading failures: navigation is never delayed or blocked; a navigation that never commits (204, cancelled) leaves no veil after 1.5 s and the page stays usable; an error page simply has no arrival.
- Locked Hub (`deck/lock.js`): nothing plays.

## Pilot API (stable for Priority B)
Descriptor (`prometheus.transition` v1, `descriptors/<flagship>.json` or `descriptors/city/<id>.json`) + pilot module `mount(env) -> { frame(p, tMs), dispose(), onPlate?, onVideo? }`. The adapter adds two read-only fields pilots may use: `env.style.direction` (`"forward"` or `"return"`) and `env.style.atmosphere` (`{ phase, variant, weather, intensity, pace, tint, source }`). Pilots that ignore them keep working.

## Isolated candidate page
`lab/integration/index.html` is generated from `index.html` by `node lab/transitions/tools/make-candidate.mjs`: same shell, same viewer, with `<base href="../../">` and one script line. It opts in by itself (`<html data-ptx-candidate>`). App pages opt in with `localStorage["prometheus.ptx"] = "1"` once the include line exists; the test injects it.

## Proposed production diff (for ChatGPT to apply or reject; NOT applied here)
```diff
--- a/index.html
+++ b/index.html
-...<script defer src="city-atlas/viewer.js"></script></head>...
+...<script defer src="city-atlas/viewer.js"></script><script type="module" src="lab/transitions/adapter/boot.mjs"></script></head>...
--- a/pillars/<id>/index.html   (each Hub-hosted app page, or once in a shared kit include if ChatGPT prefers)
+<script type="module" src="../../lab/transitions/adapter/boot.mjs"></script>
```
Until the opt-in default changes, `boot.mjs` stays inert unless `localStorage["prometheus.ptx"] === "1"`. If merged for real, `boot.mjs` and its imports would move out of `lab/` and into `sw.js`'s precache list (ChatGPT's call).

## Tests
- Unit: `node --test proofs/unit/grok-transition-adapter.test.mjs`
- Browser (emulated, headless Chrome): `node lab/transitions/test/server.mjs <dir holding prometheus-hub/ and prometheus-media-transitions/> 8787`, then `node lab/transitions/test/integration.mjs http://127.0.0.1:8787 out.json shots 390x844,844x390,1440x900,3440x1440`

## Review hardening (ChatGPT review of #83)
- **Request generations:** every journey request takes a new epoch. Departure, skip, a key or tap while loading, pagehide, dispose and a newer request invalidate it. A request resuming after its await with a stale epoch stops before mounting or touching audio.
- **Destination identity:** `isJourneyId` accepts only the 42 canonical atlas ids (from `plan.mjs`), well formed and not protected. It is checked before any descriptor load on every path: forward, return, history, prefetch and `debugPlay`. Anything else gets plain navigation.
- **Protected thresholds:** Titan, Midas and money clear any pending, return and last notes and write none, on every path.
- **Malformed state:** corrupt notes are always consumed. `history.state` is sanitised before it is copied. A malformed or throwing WorldSnapshot is ignored.
- **Audio:** sound plays only with the person's opt-in **and** an active lease from a real shared coordinator (host or Carbon). If the coordinator is missing or throws, or the lease is muted or suspended, the transition is silent and still plays.
- **Fixtures:**
  - `proofs/unit/grok-transition-review-fixtures.test.mjs` runs with a fake DOM.
  - `lab/transitions/test/review-fixtures.mjs` runs in an emulated browser. Its evidence is in `docs/agents/grok/transitions/evidence/review-83/`.

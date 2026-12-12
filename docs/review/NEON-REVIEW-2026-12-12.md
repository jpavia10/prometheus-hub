# Gemini (Neon) creative work, 12 Dec 2026: independent review

Reviewed by Claude as acting chief architect (owner commission of 12 Dec, section 8). Nothing here is on main or in the
Hub: the four packages sit unchanged on branch `neon/review-20261212` at **e6b09f5** (byte-for-byte copies, SHA-256 in
`review/neon-20261212/SOURCE.md`), so the visual-review workflow could open them in a real browser.

## Evidence

- Screenshots, desktop 1440x900 and phone 390x844, Chromium with software WebGL: review-shots branch,
  `sets/neon-gemini-20261212-20261212-1937/after/` (commit e6b09f5). All 8 loaded, **0 page errors**.
- Interaction tests (clicks, taps and keys before the shot, new in `tools/review/shoot.py`):
  `sets/neon-play-*/after/` (commit 91cffcc, routes `tools/review/routes-neon-20261212-play.json`), set `neon-play-20261212-1948`.
  Reproduced on both devices: the studio's Throw Everything plus a lightning tap, hiding its interface, the rotunda's
  Mythos lens and oculus camera, and a Dionysia play in the transitions player (crossfade with light overlays). One
  step failed on both devices: the portal's realm button `[data-realm='3']` timed out (the wells taps after it ran).
- Code read in full for network calls: the only one is the rotunda reading its own `./scene-manifest.json`; three.js is
  vendored. No keys, no tracking, no paid calls. Sound starts only on a tap in both pieces that have it.

## Verdicts

| Piece | Verdict | Why |
|---|---|---|
| Chromatic portal instrument ("Aether-Loom") | **Strongest. Keep as a reference for the Aetherium portal layer.** | A genuinely psychedelic liquid shader, 60 fps on desktop even in software GL, four realms, taps spawn gravity wells. On a phone the control panel covers the lower half; it needs the hide-by-default treatment. |
| Atmosphere studio ("Living Sky & Spectacle") | **Do not adopt; superseded by Aetherium.** | 18 toggles and "Throw Everything" work, but the look is generic: god rays read as flat straight streaks, rain as grey dashes, and the "Frazier Park Rainy Evening" preset has nothing of Frazier Park. 21 fps on desktop. The panel fills about 60% of a phone screen. More effects, not more art. |
| Reusable rotunda (Three.js) | **Useful architecture, not shippable art.** | The idea is right (one canonical scene, three lenses for Athenaeum, Calliope and Mythos, director cameras, a manifest). The model is low-poly with flat lighting and the panel covers most of a phone. Keep the manifest shape for the shared-scene capability; the art needs Astra. |
| Cinematic transitions (6 keyframes + player) | **Good stills, overstated delivery.** | The keyframes are handsome Mediterranean architecture and the player has skip and reduced motion. But they are **1920x1080, not the 2720x1530** the manifest and the page claim; the **Veo Athenaeum clip it describes was not delivered**; and the style is not the town's (the existing realm painting, Frazier Park). Per-file SHA-256 in its manifest all match. |

## What this means for Astra

- The portal shader and the rotunda manifest are worth handing to Astra as references, not as code to merge.
- No Gemini asset goes into the town or a pillar until it matches the realm painting's style and the claims are corrected.
- Gemini's next round should: state real resolutions, deliver or drop the Veo clip, hide control panels by default on
  phones, and paint from the town contract (`docs/town/town-contract.v1.json`), not a generic Mediterranean town.

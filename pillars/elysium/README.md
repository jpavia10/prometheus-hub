# Elysium · Retreat

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/elysium/`.

**First workflow:** choose a quiet view, control sound and motion, hide the UI and restore it, without a score.

- **The view** (`#views`): twelve painted places (the hub's world paintings with their depth and lights maps), drawn live by
  `view.js` (WebGL): a slow drift and breath, depth parallax by pointer or tilt, lamps that glow, mist on the far planes. Motion:
  Still, Gentle or Drifting; parallax, lamps and mist each switch off. A device that asks for reduced motion starts Still.
- **Sound** (`#sound`): twelve field-recording loops from `audio/town` (water, garden, night, weather; CC0 and the Pixabay
  licence, see its CREDITS.md), four mixes or your own, a volume. Sound starts only from a tap or a key, fades when the tab is
  hidden, and takes the hub's shared ambience focus (`kit/audio-focus.mjs`), so music or practice elsewhere ducks it.
- **Just the view** (`#rest`): the painting fills the screen and everything else is gone (full screen on a phone); the pointer
  hides when still. A tap or any key brings the controls back; if the sound was on before, the first tap lets it back in.
  A reload keeps a quiet view quiet (this tab only).
- **Your places:** keep the view, its motion and the sound mix under a name and come back to it with one tap; forget with undo.
- Nothing is scored, timed or counted: no session length, no streak, no reminders.

Room (the still garden): the lamp `#rest`, the water `#sound`, the garden `#views`.

Files: `retreat.js` (pure settings, `proofs/unit/elysium-retreat.test.mjs`), `view.js` (the renderer), `app.js`, `app.css`,
`stage.js` (signature: the reflecting basin), `pillar.json`. Journey walk: `tools/review/elysium_journey.mjs`.
Storage: `prometheus.elysium.prefs` and `.places` in this browser; `prometheus.elysium.quiet` in this tab's session.

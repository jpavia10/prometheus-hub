# Living lights review evidence (18 Dec 2026)

Headless Chrome on a server, drawing the real `site-motion.mjs` over each exterior painting (`frame.html`). Emulated: not a phone.

- `exterior-lamps-1..4.jpg`: every exterior lantern, lamp and far light: the painting before, then the dimmest and brightest of 14 live frames.
- `exterior-fires.jpg`: the ten painted fires that carry a live flame: before, then three frames about 200 ms apart.

Drawing cost per frame (all lights of one exterior, measured in that browser): 0.01 to 0.08 ms. The flame field still refreshes
at most 15 times a second and off-screen lights are skipped.

Rooms were not drawn here: their lamps run through the compositor with the room's media pack, which needs the Worlds origin.
The room changes are covered by `proofs/unit/living-lights.test.mjs`.

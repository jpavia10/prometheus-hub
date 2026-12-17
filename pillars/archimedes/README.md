# Archimedes · Workshop

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/archimedes/`.

**First workflow:** adjust a physical model, measure its response, compare two trials and reset.

- **The screw** (`#screw`): an ideal Archimedes screw. Inclination, outer radius, shaft ratio, pitch, blades, length and speed.
  The bucket each channel holds is integrated numerically from the helix geometry (water below the lower pass over the shaft,
  after Rorres 2000); flow = blades × bucket × turns per second, lift = length × sin(angle), power = ρ g Q H. No bucket forms
  once pitch × tan(angle) reaches 2π × shaft radius. The response is the flow at every inclination from 10° to 60°.
  The usual top speed 50 / D^(2/3) rpm is reported, not enforced.
- **The balance** (`#balance`): a 2 m beam on a movable pivot, a load and an effort hanging along it, the beam's own mass at its
  middle. Torque at level, which way it tips, the effort that would balance it where it hangs, the force a spring scale there
  would read, the arm ratio, and the tilt for three seconds after release (rigid beam, light damping, stops at 15°). Drag the
  load, the effort or the pivot, or use the sliders and arrow keys.
- **Trials** (`#trials`): record a trial (its settings, what the model did and its response curve); pick two of the same model
  and see their curves overlaid, the settings that changed and the differences; set a model back to any trial; remove with undo.
- **Reset the model** returns it to its starting settings, with undo. The bench (each model's settings and the two trials being
  compared) is kept, so a reload comes back to the same place.
- Export and import: `archimedes-trials/1`; import adds new trials by id and never replaces.

Every number is the model's, not a measurement of a real machine.

Files: `models.js` (pure, `proofs/unit/archimedes-models.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the lifting
mill), `pillar.json`. Journey walk: `tools/review/archimedes_journey.mjs`. Storage: `prometheus.archimedes.trials` and `.bench`.

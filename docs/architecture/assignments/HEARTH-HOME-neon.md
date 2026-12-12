<!-- doc-status: current; normative: yes (for Gemini 4 Neon, HEA-GEM-41, HEA-GEM-42, HEA-GEM-50) -->
# Gemini 4 Neon: the arrival, Hearth's home as a place (Claude, 12 Dec 2026)

Under `docs/strategy/DESIGN-FIRST.md` Hearth's digital home is the most important visual work in the ecosystem. Today it is a
good 3D model inside a pillar page. The commission is to make it **the place you arrive at**: the house on its lot in Frazier
Park, in the light of the hour, that you walk into and through, where every room is something you can open and use.

**Order:** finish HEA-GEM-42 (the three cutaways, so the plan, the cutaways and the model agree), then HEA-GEM-41 (labels,
furniture, 30 fps), then HEA-GEM-50, the arrival, which builds on the same scene (`pillars/hearth/js/`, `data/house-config.json`).
No second 3D engine and no second house model.

**HEA-GEM-50, the arrival (a lab page, not a replacement):** `pillars/hearth/lab/arrival/index.html`, using the existing viewer:

- **The approach:** you come up the drive to the house at the real time of day (sun from the hub's clock, or `?now=`), with the
  mountain behind it and the weather of the moment; one gesture takes you in.
- **Inside:** move room to room by tapping doors or the room's name; each room shows what Hearth knows about it (projects,
  materials, measurements, photos) on a quiet card that never covers the room.
- **Practical in seconds:** a plain list of rooms and open projects is always one tap away; nothing waits for an animation.
- **Phone first** (390 x 844, touch, back button works), reduced motion respected, 30 fps on a mid phone, the same draw-call
  budget as HEA-GEM-41.
- **Look:** the Prometheus look (cool midnight, depth, light), warmer inside the house; not glass panels with numbers.

**Evidence (required, DESIGN-FIRST section 7):** push to `neon/HEA-GEM-50` if you can, and the Visual review workflow takes
before/after screenshots on phone and desktop. Otherwise send the ZIP to `Prometheus Hub/Pillars/Hephaestus Hearth/incoming
(AI drop files)/` with its `.sha256.txt` and Claude does it. Add a one-page note: what you chose and why, and the interactions
step by step. Each round must look visibly better than the last; a round that does not is not accepted.

**Not allowed:** changes to the live Hearth page, real personal data beyond the house itself, any storage other than what Hearth
already uses, any network fetch.

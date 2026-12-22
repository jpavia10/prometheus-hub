# Daedalus · Workshop

Route `pillars/daedalus/`. Opens as a place (`docs/architecture/PLACE.md`).

- **The painted bird.** Drag a wing up and down and both beat with your finger; wind the brass base round and let go, and it flaps by itself
  until it runs down. The wings, body and wheels are the painting's own pieces (`bird_m.webp`: near wing, far wing, body); behind them is the
  same yard with no bird (`bare.webp`). At rest nothing is drawn over the painting.
- **What's wrong?** (`guides.js`, `#fix=<id>`): fifteen guides, one step to a screen. A step can be tried ("That fixed it" or "Not yet"),
  chosen, waited for with a clock, or be the place to stop. The step and its clock survive a reload (`prometheus.daedalus.guide`), and what cured
  it is shown next time (`prometheus.daedalus.fixed`). Safety facts name the page they come from.
- **Keep it all running** (`upkeep.js`, `#keep=<id>`): twelve small jobs, how often, who says so, and when each was last done
  (`prometheus.daedalus.upkeep`). A job never done isn't late. Where the timing is only a suggestion, the page says so.
- **In your house**: your devices here, and what plugs in from Hearth's inventory (`prometheus.hearth.assets`, `.rooms`), read and never changed.
- **Your devices** (`#devices`, `#device=<id>`, `#service`, `#history`): make, model, serial, place, warranty and every service; retired ones keep
  their history. `devices.js` refuses anything that looks like a password, PIN, key or token. Export and Import: `daedalus-ledger/1`.

Files: `paint.js` (moves a piece of the painting), `stage.js`, `shelf.js`, `fix.js` (the guides, full screen; fetched quietly after the page has loaded, since
they are needed most when there is no internet), `devices.js`, `app.js`, `thumbs/` (brass plates on the painting's own bench).
Tests: `proofs/unit/daedalus-*.test.mjs`; walk: `tools/review/daedalus_journey.mjs`.

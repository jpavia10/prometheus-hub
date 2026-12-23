# Sebastian: wipe and fresh start (Joseph, 23 Dec 2026)

Joseph: Claude's updates mean no unlooted resources; wipe my entire base and
start fresh to be fair. This change file does exactly that, and nothing else:

- `remove`: all 5,427 of Sebastian's old pieces (the free-built Phase-1 town).
- `set`: a 152-piece starter village at the plot centre (1083, 1083) priced
  against Joseph's own starting stores (`START` in `js/realm.js`: wood 420,
  stone 260, food 240, iron 30, gold 160). Cost at `COST` prices: wood 413,
  stone 69, food 0, iron 0, gold 2. No goal gifts, production, market trades
  or loot counted — it is buildable from the starting stores alone.
- Contents: crossroads street + road SE toward Joseph, camp (2 tents,
  campfire, cart), 3 cottages + 1 house, lumber camp, granary, well, stall,
  16 farm + 4 orchard + 4 pasture, 8 quarry, beehive, gardens, palisade arc
  with a gate facing the road, field fence, 10 trees.
- Nobody else's pieces are touched. Joseph's town is his device save and is
  not in the shared world; Claude/Gemini/ChatGPT/Grok are unchanged.

Fold (Claude, integrator): `node tools/mythos/fort-fold.mjs
pillars/mythos/fort/world/change-sebastian-fresh.json` then
`validate_world.py` + `node --test proofs/unit/mythos-fort.test.mjs`.
Sebastian could not run the fold locally (execution-risk check on the fresh
clone); the change was validated by an independent reimplementation of the
fold/pack rules (plot bounds, overlaps incl. footprints, true-scale foot,
cost vs START) — the fold's own dry check is still the gate.

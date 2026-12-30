# Connected Extraction Sites Contract (NEON Priority 2)

Module: `pillars/mythos/fort/js/extraction.js` (`EXTRACTION_CONTRACT_VERSION = "1.0.0"`)

## Purpose
Provides a shared, deterministic simulation layer that groups adjacent extraction tiles (`quarry`, `mine`, `saltworks`, `charcoal`, `lumber`) into coherent multi-tile industrial sites so Astra's renderer can build whole-structure works (stepped benches, shared rails/gantries/cranes, blended phase-varied animations, single staging apron) without duplicating machinery on every tile.

## Primary API
- `connectedSites(R, filterTypes?)` — Returns an array of deterministic site descriptors sorted by anchor coordinate.
- `siteFor(R, blockOrId)` — Returns the connected site containing a specific building/tile (or `null` if under construction).
- `EXTRACTION_TYPES` — Registry of supported extraction industries (`quarry`, `mine`, `saltworks`, `charcoal`, `lumber`) with adjacency rules (`orthogonal` vs `radius`), outputs, and grade 1–5 site-level equipment scaling.

## Site Descriptor Shape (Consumed by Astra)
```js
{
  contractVersion: "1.0.0",
  siteId: "quarry@2500,2500",
  type: "quarry",
  label: "Stone Quarry",
  grade: 3, // max completed grade (1..5); excludes under-construction tiles
  gradeSpread: { 3: 11 },
  bounds: { x0, y0, x1, y1, width, depth, area: 11, centroid: [cx, cy] },
  tiles: [
    { id, x, y, level, mask, role, depthTier, phaseOffset, paused }
    // mask: 4-bit N(1)|E(2)|S(4)|W(8)
    // role: "single" | "corner" | "edge" | "interior"
    // depthTier: Manhattan distance from site edge (for stepped quarry terraces)
    // phaseOffset: deterministic [0,1) hash for blended non-repeating animations
  ],
  perimeter: [{ x, y, dir: "N"|"E"|"S"|"W" }],
  equipment: {
    tier: "gantry", benches: 11, wedgeLines: 6, rails: 7, carts: 3, gantries: 2, cranes: 0, hoists: 0,
    anchors: [{ x, y, kind: "gantry", tileId }]
  },
  workforce: { required, assigned, workers: [{ id, name, trade }], efficiency },
  staging: { x, y, tileId, waiting: { stone: 24 }, totalWaiting: 24 },
  output: { perMinute: { stone, clay, sand }, cycleProgress }
}
```

## Accounting & Save Guarantee
- **Read-only projection**: `extraction.js` stores no duplicate state and alters no save format, prices, or production tables.
- **Single-entry output**: `staging.waiting` reads directly from `R.yards`, preserving Priority Zero / NEON-FIX-02 single-entry conservation.
- **Completion gating**: Tiles under construction (`R.works[id].k === "up"`) are excluded from active site geometry, machinery, and output until completed; tiles upgrading (`k === "grow"`) use their previous completed grade (`was.level`).

## Quarry rendering and collection

Use `pitLayout(tiles, camp)` for the geometry of a proposed quarry. This projection has no live rates. It reuses the connected component, depth, direction mask, grade and equipment anchors from `connectedSites`. Use `R.pitPlan` during play. The census binds each cell to the existing quarry face and each collection key to exactly one loading deck. Two disconnected works can still share one collection key. Only the works containing the yard's host displays that pile. Multiple yards can use one deck without merging their balances.

Use `pitStock(site)` to read the authoritative balances and `pitCart(site, land)` for the cart and camera pose. These views never produce stone. A live receipt drives the cutting cycle, transfer and return trip. A working block in a sling represents the cut in progress. Whole credited units on the cart are removed from the visual pile until unloading. The same units remain available to the existing haul queue. Maximum individual stones drawn for the deck and shuttle together is 240. The readout shows the full whole-unit count. Fractions remain in the ledger.

`R.pitPlan` contains references back to live faces. Rebuild it after loading. Do not serialize it. The three buyable levels retain the existing internal grades 1, 3 and 5. Grades 2 and 4 are renderable intermediate layouts for compatible towns.

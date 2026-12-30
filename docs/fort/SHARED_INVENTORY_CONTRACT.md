# Mythos Fort — Shared Physical Inventory Contract (v1.1.0)

**Owner (Authoritative Accounting):** Neon  
**Primary Consumer (Physical Representation, Architecture & Logistics Visualization):** Astra  
**Module:** `pillars/mythos/fort/js/inventory.js`

---

## 1. Division of Ownership

- **Neon** owns authoritative simulation accounting: binding capacities, building completion gating, single-entry resource conservation, overflow preservation, save/offline reconciliation, and per-building allocation math.
- **Astra** owns physical representation: warehouse/granary architecture, interior racks/bins/sacks/crates/barrels, mechanical animations, agricultural visualization, and physical logistics rendering.
- **Rule of Single Truth:** Astra's visualizers read from `allocateStorage(R)`, `inventoryAudit(R)`, `COMMODITIES`, `CONTAINERS`, and `packIntoContainers(id, qty)`. Visualizers must never invent, duplicate, or mutate simulation quantities.

---

## 2. Single-Entry Conservation Invariant

At every simulation tick, save, and offline settle, every resource unit exists in **exactly one** mutually exclusive bucket returned by `inventoryAudit(R)`:

| Bucket | Authoritative Source | Meaning |
|---|---|---|
| `stored` | `R.res[g]` | Available spendable stock in town stores (plus `R.larder` varieties for `food`). |
| `reserved` | `R.haul.left(id, w)` + carriers in `go` / `load` | Paid construction or caravan goods still physically sitting in stores awaiting pickup. (`kept = stored + reserved`.) |
| `inTransit` | `R.haul.hands` (`carry`, `drop`, `back`, `put`) + `R.trades.hands` (`h.n > 0`) | Goods physically on a porter's shoulders or cart bed. |
| `staged` | `R.haul.lies(w)` (`w.got - used`) | Goods delivered to a construction site not yet consumed into the structure. |
| `production` | `y.goods` + `y.tray` + `y.run.need` | Uncollected workplace output, workshop input trays, and active recipe inputs. |
| `heaps` | `R.haul.heaps` | Salvage or dropped overflow piles on the ground awaiting pickup. |

**Conservation Identity:**
```js
total[g] === stored[g] + reserved[g] + inTransit[g] + staged[g] + production[g] + heaps[g]
```

**No Silent Deletion of Existing Stock:**
- Legacy saves or demolition returns that exceed binding capacity are **never silently discarded**.
- Over-capacity stock is exposed in `inventoryAudit(R).overflow` and `allocateStorage(R).overflow`.
- While `R.res[r] >= R.cap[r]`, new inflows are blocked (or dropped to a physical heap when returning from a cancelled haul), while consumption and spending drain `R.res[r]` normally back below `R.cap[r]`.

---

## 3. Building Completion & Capacity Rules

`effectiveBuilding(R, b)` is the single source of truth for whether a building grants capacity, beds, production, carts, or physical storage:

- Completed building (no entry in `R.works[b.id]`): **active** at current `b.level`.
- Upgrading building (`R.works[b.id].k === "grow"`): **active at previous state `wk.was`** until the upgrade finishes.
- New construction and work in progress grant no additional storage. A standing store remains in use while a removal crew travels to it.

`buildingCapacity(b)` returns `{ res, wareCap }` matching `HOLDS[b.type] * ROOM(level) * grown(bulk(b))` and `240 * ROOM(level)` for warehouse wares (`4x` for `firewood`).

---

## 4. Storage Classes, Containers & Commodity Registry

### Storage Classes (`STORAGE_CLASSES`)
- `yard_bulk` — Warehouse outdoor apron & camp open racks (`logs`, `beams`, `planks`, `stone`, `brick`, `ashlar`, `ore`, `coal`, `firewood`).
- `warehouse_dry` — Warehouse sheltered interior (`iron`, tools, arms, textiles, leather, pottery, glass, dyes, salt, etc.).
- `granary_grain` — Granary dry grain bins & sacks (`wheat`, `rye`, `oats`, `barley`, `flour`, `grain`).
- `granary_produce` — Granary produce crates & baskets (`fruit`, `greens`, `beans`, `peas`, `eggs`, `bread`, and future `dried_fruit`, `dates`, `legumes`).
- `granary_preserved` — Granary/cellar racks, barrels & amphorae (`fish`, `venison`, `ham`, `mutton`, `smoked`, `cheese`, `milk`, `honey`, `beer`, `cider`, `mead`, `wine`, `grapes`, and future `oils`).
- `vault` — Strongroom/vault (`gold`, `silver`, `jewels`, `silk`, `saffron`, `incense`, `indigo`, and future `spices`, `luxury_goods`).

### Calibrated Containers (`CONTAINERS`)
- Timber & masonry: `log_rick` (1), `beam_stack` (1), `plank_stack` (1), `stone_block` (1), `brick_stack` (1), `ore_bin` (1)
- Granary & food: `bin` (60), `sack` (20), `crate` (16), `barrel` (24), `amphora` (12), `rack` (10)
- Dry wares & vault: `bale` (12), `chest` (10), `coffer` (100)

`packIntoContainers(id, quantity)` returns `{ id, container, storageClass, unitsPerContainer, quantity, full, remainder, partialFill, totalContainers }`.

### Future Imported Commodities (`IMPORT_TEMPLATES`)
Schema-only inactive descriptors (`active: false`) are pre-registered for `dried_fruit`, `dates`, `legumes`, `oils`, `spices`, `textiles`, and `luxury_goods`. **No trade routes, prices, or commodity availability are invented.** When future trade systems activate a commodity, call `registerCommodity(id, { active: true, ... })`.

---

## 5. Adapter API for Astra (`allocateStorage(R)`)

```js
import { allocateStorage, packIntoContainers, commoditySpec } from "./inventory.js";

const alloc = allocateStorage(R);
// alloc.warehouses -> [{ id, type, level, x, z, up, yaw, capacity, goods, containers }]
// alloc.granaries  -> [{ id, type, level, x, z, up, yaw, capacity, goods, larder, containers }]
// alloc.vaults     -> [{ id, type, level, x, z, up, yaw, capacity, goods, containers }]
// alloc.camp       -> { id: "camp", x, z, goods, larder, containers }
// alloc.overflow   -> { [commodity]: excessUnits }
```

**Integer Partition Guarantee:** For every commodity `g`,
```js
sum(warehouses[i].goods[g] + granaries[i].goods[g] + vaults[i].goods[g]) + camp.goods[g] + (overflow[g] || 0) === Math.floor(kept[g])
```
Granary `larder` varieties (`wheat`, `rye`, `oats`, `barley`, `bread`, `fruit`, `greens`, `fish`, `venison`, `ham`, `mutton`, `honey`, `eggs`, etc.) are partitioned proportionally across completed granaries (and camp when no granary exists) with ready-to-render container counts in `slot.containers[variety]`.

---

## Contract v1.1.0 — Deterministic Warehouse & Bay Manifest (Astra Integration)

Added in `pillars/mythos/fort/js/inventory.js` (`CONTRACT_VERSION = "1.1.0"`):

- **Authoritative Commodity Metadata (`commoditySpec(id)`)**: Every registered commodity (including `RES`, `WOOD`, `WARES`, `LARDER_VARIETIES`, and inactive `IMPORT_TEMPLATES`) now carries:
  - `storageClass`: `yard_bulk` | `warehouse_dry` | `granary_grain` | `granary_produce` | `granary_preserved` | `vault`
  - `container`: calibrated physical container (`log_rick`, `beam_stack`, `plank_stack`, `stone_block`, `brick_stack`, `ore_bin`, `bin`, `sack`, `crate`, `barrel`, `amphora`, `bale`, `rack`, `chest`, `coffer`)
  - `parcelForm`: 1:1 aligned with `provisions.js` (`sack`, `grain`, `tray`, `cool`, `jar`, `wheel`, `cask`, `lock`, `ingots`, `case`, `bale`, or outdoor stack id)
  - `bay`: deterministic interior/apron bay index (`0` provisions, `1` tools/metal/valuables, `2` dry wares/textiles/bulk, `3` outdoor apron/yard)
  - `unitsPerContainer` & `capacityCost` (`0.25` for firewood, `1` default)
- **Per-Building Manifest (`warehouseManifest(R)` / `warehouseView(R, buildingId)`)**:
  - Returns `{ id, type, level, x, z, up, yaw, capacity, stored, larder, reserved, incoming, outgoing, overflow, bays }`.
  - `bays[0..3]` contains deterministically sorted `{ commodity, label, quantity, storageClass, container, parcelForm, bay, unitsPerContainer, fullContainers, partialUnits, totalContainers, capacityCost, capacityUsed }` entries for direct consumption by Astra's shelf/crate/barrel/sack/material-stack renderer.
  - Exposes active `incoming` and `outgoing` transit jobs from `R.haul.jobs`, paid `reserved` goods awaiting pickup, and explicit `overflow` without silently deleting resources.
- **Conservation Verification (`snapshotEconomy(R)` / `verifyConservation(before, after, expectedDelta)`)**:
  - Verifies zero unauthorized creation or disappearance across construction (`pay`), upgrades (`grow`), demolition (`salvage`/`refund`), and `save()`/`restore()` while preserving `logs`/`beams`/`planks`, `larder` varieties, and `WARES` identities.

### Physical display and transfer rules · Fort 158

Use the same integer allocation for the town view, the open building and the stock sheet. Projecting stock must never call `pantry()` or alter an order. The UI shows the whole units placed on racks separately from the loose part of the food total. Shelf parcels use `parcelFor` (usually 10 units, 30 for iron, 100 for coins). The bulk packaging estimates in `packIntoContainers` describe larger transport containers, such as a 60-unit grain bin. They never create inventory.

A warehouse can shelter the base food ration. The camp account already owns that ration. Summing the shelter entry with camp stock would count that ration twice. A keep can hold food as well as construction materials. The timber types share one quota. Orders for goods still in a store appear in its total until a cart or porter collects them. The building share is proportional to capacity, while the carrier's actual route determines the dispatch and receiving location. A paid order has no specific depot until assigned.

In the running game dispatch comes from `haul.hands`, including multi-stop `drops`. The optional `jobs` format remains available for older adapters. A carrier in the load phase still has a reservation. Outbound cargo starts at departure, and returning cargo remains in transit until it reaches the store. The six audit buckets are also available under `snapshotEconomy(R).buckets`. Above-capacity amounts describe existing goods. Never add them again.

A move or removal scheduled with zero elapsed work preserves the old building while the crew is still on its way. A crew already at work disables it. An incomplete legacy job with no clock grants no additional capacity. Accepted and rejected parts of mixed freight keep separate crop labels. A full store can leave a labeled heap for later collection. A market lot requires enough room on both sides before payment.

### Partial route cancellations · Fort 161

A loaded cart can carry a paid order and a return at once. For each commodity, subtract the remaining stops from the physical load. Only the difference is due back. While other deliveries are pending, the manifest lists that amount with `from: "return"` at the depot predicted from the last stop. Once on the way home the cart has an assigned store. A refund takes up incoming capacity and becomes spendable at receipt. Excess waits for pickup.

The save already includes the remaining orders. Save only the return as an ordinary heap at the cart's current position. Restored carriers can pick it up without new save fields. A cancellation during loading releases the selected reservation before departure. It leaves no ground pile.

The lumber landing normally stops accepting new work at its existing threshold. When one store is full, one crew may use the sledge for the other product if none of it is waiting for pickup. The other crews wait. No stored goods are exchanged and the town capacity stays the same.

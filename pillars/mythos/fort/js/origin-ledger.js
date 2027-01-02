/* Resource-Origin & Conservation Ledger (Section 1, Core Laws 1–3).
   Every unit of every good, gold coin batch, research material, and population
   change records:
   - originType (extraction / production / offmap_arrival / starting_wagon / birth / migration_in / trade_exchange / tax_transfer / wage_payday / loot)
   - originRef  (buildingId, personId, eventId)
   - location   (internal_store, yard, carrier, cart, warehouse, household, construction_site, offmap_transit, treasury)
   - sink       (named sink when consumed)
   Conservation invariant: created - consumed === sum(all current locations).
   Any unattributed delta is flagged as a Core Law 2/3 pop-in fault. */

export const LEDGER_SCHEMA_VERSION = 1;

export const VALID_ORIGIN_TYPES = new Set([
  "extraction",
  "production",
  "offmap_arrival",
  "starting_wagon",
  "wagon_dismantle",
  "birth",
  "migration_in",
  "trade_exchange",
  "tax_transfer",
  "wage_payday",
  "loot",
]);

export const VALID_LOCATION_KINDS = new Set([
  "internal_store",
  "yard",
  "carrier",
  "cart",
  "warehouse",
  "household",
  "construction_site",
  "offmap_transit",
  "treasury",
]);

export const VALID_SINKS = new Set([
  "construction",
  "production_input",
  "consumption_food",
  "fuel_burn",
  "research_prototype",
  "trade_export",
  "tribute",
  "gift_out",
  "spoilage",
  "raid_loot",
  "emigration_out",
  "death",
]);

const locKey = (loc) => `${loc.kind}:${loc.id || "main"}`;

export class OriginLedger {
  constructor({ maxHistory = 500 } = {}) {
    this.schemaVersion = LEDGER_SCHEMA_VERSION;
    this.maxHistory = maxHistory;
    this.created = Object.create(null); // commodity -> total created
    this.consumed = Object.create(null); // commodity -> total consumed
    this.locations = Object.create(null); // "kind:id" -> { commodity: qty }
    this.capacities = Object.create(null); // "kind:id" -> { commodity: cap } or { _total: cap }
    this.events = []; // recent physical origin/transfer/consumption events
    this.violations = []; // recorded invariant violations (pop-in, negative location, over-cap)
    this.nextEventId = 1;
  }

  _pushEvent(ev) {
    const entry = { id: this.nextEventId++, ...ev };
    this.events.push(entry);
    if (this.events.length > this.maxHistory) {
      this.events.splice(0, this.events.length - this.maxHistory);
    }
    return entry;
  }

  setCapacity(location, commodity, cap) {
    const lk = locKey(location);
    if (!this.capacities[lk]) this.capacities[lk] = Object.create(null);
    this.capacities[lk][commodity] = cap;
  }

  locationQty(location, commodity) {
    const lk = locKey(location);
    return (this.locations[lk] && this.locations[lk][commodity]) || 0;
  }

  totalHeld(commodity) {
    let sum = 0;
    for (const lk of Object.keys(this.locations)) {
      sum += this.locations[lk][commodity] || 0;
    }
    return sum;
  }

  recordCreation({ commodity, qty, originType, originRef = {}, location, tick = 0 }) {
    if (!commodity || !(qty > 0)) return null;
    if (!VALID_ORIGIN_TYPES.has(originType)) {
      this.violations.push({
        code: "invalid_origin_type",
        commodity,
        qty,
        originType,
        tick,
        message: `Created ${qty} ${commodity} with unrecognized originType "${originType}".`,
      });
    }
    if (!location || !VALID_LOCATION_KINDS.has(location.kind)) {
      this.violations.push({
        code: "invalid_location",
        commodity,
        qty,
        location,
        tick,
        message: `Created ${qty} ${commodity} at unrecognized location.`,
      });
      return null;
    }
    /* Extraction and production MUST name a real worker or building origin (Core Law 1) */
    if ((originType === "extraction" || originType === "production") && !originRef.personId && !originRef.buildingId) {
      this.violations.push({
        code: "unattributed_production",
        commodity,
        qty,
        originType,
        tick,
        message: `Created ${qty} ${commodity} via ${originType} without personId or buildingId.`,
      });
    }

    const lk = locKey(location);
    if (!this.locations[lk]) this.locations[lk] = Object.create(null);
    this.locations[lk][commodity] = (this.locations[lk][commodity] || 0) + qty;
    this.created[commodity] = (this.created[commodity] || 0) + qty;

    const cap = this.capacities[lk]?.[commodity];
    if (typeof cap === "number" && this.locations[lk][commodity] > cap + 1e-6) {
      this.violations.push({
        code: "over_capacity_store",
        commodity,
        location: lk,
        held: this.locations[lk][commodity],
        capacity: cap,
        tick,
        message: `${lk} holds ${this.locations[lk][commodity]} ${commodity}, exceeding capacity ${cap}.`,
      });
    }

    return this._pushEvent({
      kind: "create",
      commodity,
      qty,
      originType,
      originRef,
      location: lk,
      tick,
    });
  }

  recordTransfer({ commodity, qty, fromLocation, toLocation, carrierId = null, tick = 0 }) {
    if (!commodity || !(qty > 0)) return null;
    if (!fromLocation || !VALID_LOCATION_KINDS.has(fromLocation.kind) || !toLocation || !VALID_LOCATION_KINDS.has(toLocation.kind)) {
      this.violations.push({
        code: "invalid_location",
        commodity,
        qty,
        fromLocation,
        toLocation,
        tick,
        message: `Transfer of ${qty} ${commodity} named an unrecognized location.`,
      });
      return null;
    }
    const fk = locKey(fromLocation);
    const tk = locKey(toLocation);
    const avail = (this.locations[fk] && this.locations[fk][commodity]) || 0;
    if (avail + 1e-6 < qty) {
      this.violations.push({
        code: "transfer_underflow",
        commodity,
        qty,
        available: avail,
        fromLocation: fk,
        toLocation: tk,
        tick,
        message: `Transfer of ${qty} ${commodity} from ${fk} exceeds available ${avail}.`,
      });
    }
    /* Move only what physically exists: an underflow is a recorded fault,
       never a source of new goods. */
    const moved = Math.min(qty, avail);
    if (!this.locations[fk]) this.locations[fk] = Object.create(null);
    if (!this.locations[tk]) this.locations[tk] = Object.create(null);
    this.locations[fk][commodity] = avail - moved;
    this.locations[tk][commodity] = (this.locations[tk][commodity] || 0) + moved;

    const cap = this.capacities[tk]?.[commodity];
    if (typeof cap === "number" && this.locations[tk][commodity] > cap + 1e-6) {
      this.violations.push({
        code: "over_capacity_store",
        commodity,
        location: tk,
        held: this.locations[tk][commodity],
        capacity: cap,
        tick,
        message: `${tk} holds ${this.locations[tk][commodity]} ${commodity} after delivery, exceeding capacity ${cap}.`,
      });
    }

    return this._pushEvent({
      kind: "transfer",
      commodity,
      qty: moved,
      requestedQty: qty,
      fromLocation: fk,
      toLocation: tk,
      carrierId,
      tick,
    });
  }

  recordConsumption({ commodity, qty, fromLocation, sink, sinkRef = {}, tick = 0 }) {
    if (!commodity || !(qty > 0)) return null;
    if (!VALID_SINKS.has(sink)) {
      this.violations.push({
        code: "invalid_sink",
        commodity,
        qty,
        sink,
        tick,
        message: `Consumed ${qty} ${commodity} into unrecognized sink "${sink}".`,
      });
    }
    if (!fromLocation || !VALID_LOCATION_KINDS.has(fromLocation.kind)) {
      this.violations.push({
        code: "invalid_location",
        commodity,
        qty,
        fromLocation,
        tick,
        message: `Consumption of ${qty} ${commodity} named an unrecognized location.`,
      });
      return null;
    }
    const fk = locKey(fromLocation);
    const avail = (this.locations[fk] && this.locations[fk][commodity]) || 0;
    if (avail + 1e-6 < qty) {
      this.violations.push({
        code: "consumption_underflow",
        commodity,
        qty,
        available: avail,
        fromLocation: fk,
        sink,
        tick,
        message: `Consumed ${qty} ${commodity} from ${fk} but only ${avail} held.`,
      });
    }
    /* Consume only what physically exists, for the same reason. */
    const consumedQty = Math.min(qty, avail);
    if (!this.locations[fk]) this.locations[fk] = Object.create(null);
    this.locations[fk][commodity] = avail - consumedQty;
    this.consumed[commodity] = (this.consumed[commodity] || 0) + consumedQty;

    return this._pushEvent({
      kind: "consume",
      commodity,
      qty: consumedQty,
      requestedQty: qty,
      fromLocation: fk,
      sink,
      sinkRef,
      tick,
    });
  }

  /* Verify conservation invariant across all tracked commodities (and optional external world totals) */
  checkConservation(externalTotals = null) {
    const leaks = [];
    const allCommodities = new Set([
      ...Object.keys(this.created),
      ...Object.keys(this.consumed),
      ...(externalTotals ? Object.keys(externalTotals) : []),
    ]);

    for (const c of allCommodities) {
      const created = this.created[c] || 0;
      const consumed = this.consumed[c] || 0;
      const expectedHeld = created - consumed;
      const actualHeld = this.totalHeld(c);
      if (Math.abs(expectedHeld - actualHeld) > 1e-4) {
        leaks.push({
          code: "ledger_internal_leak",
          commodity: c,
          expectedHeld: +expectedHeld.toFixed(4),
          actualHeld: +actualHeld.toFixed(4),
          delta: +(actualHeld - expectedHeld).toFixed(4),
        });
      }
      if (externalTotals && typeof externalTotals[c] === "number") {
        const ext = externalTotals[c];
        if (Math.abs(ext - actualHeld) > 1e-4) {
          leaks.push({
            code: ext > actualHeld ? "unattributed_pop_in" : "unattributed_loss",
            commodity: c,
            ledgerHeld: +actualHeld.toFixed(4),
            worldHeld: +ext.toFixed(4),
            delta: +(ext - actualHeld).toFixed(4),
          });
        }
      }
    }

    return {
      ok: leaks.length === 0 && this.violations.length === 0,
      leaks,
      violations: [...this.violations],
    };
  }

  toJSON() {
    return {
      schemaVersion: this.schemaVersion,
      created: { ...this.created },
      consumed: { ...this.consumed },
      locations: structuredClone(this.locations),
      capacities: structuredClone(this.capacities),
      events: this.events.slice(),
      violations: this.violations.slice(),
      nextEventId: this.nextEventId,
    };
  }

  static fromJSON(raw) {
    const L = new OriginLedger();
    if (!raw || typeof raw !== "object") return L;
    L.schemaVersion = raw.schemaVersion || LEDGER_SCHEMA_VERSION;
    Object.assign(L.created, raw.created || {});
    Object.assign(L.consumed, raw.consumed || {});
    for (const [lk, goods] of Object.entries(raw.locations || {})) {
      L.locations[lk] = { ...goods };
    }
    for (const [lk, caps] of Object.entries(raw.capacities || {})) {
      L.capacities[lk] = { ...caps };
    }
    L.events = Array.isArray(raw.events) ? raw.events.slice() : [];
    L.violations = Array.isArray(raw.violations) ? raw.violations.slice() : [];
    L.nextEventId = Number.isFinite(raw.nextEventId) ? raw.nextEventId : L.events.length + 1;
    return L;
  }
}

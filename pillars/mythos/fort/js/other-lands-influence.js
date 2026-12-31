/* Section 10 — Other Lands: Generic Computer AI Rulers, Data-Driven Influence,
   Physical Inter-Map Transfers, Resource Sinks & Non-Lethal Population Outlets.
   CONTRACT-ONLY (Sebastian audit, PR #7): this module is not imported by Realm,
   fort boot, rendering, UI, or save code. Nothing here is visible or playable.
   - Neighboring lands are data personalities + state (not relayed moves from
     external AIs); fleet alter egos are temporary data-driven Easter eggs.
     No ruler builds/trades/fights autonomously yet — there is no AI tick.
   - "Lazy spawning" is only a `spawned` boolean flipped by visitLand(): all
     land state objects are constructed up front, no map is instantiated, no
     zoom transition exists, and no performance claim is measured or made.
   - Influence stages use influence.stage_thresholds from provisional-config.js
     (PROVISIONAL — NOT JOSEPH-APPROVED). Joseph said influence is "probably a
     combination" (tentative); exact channels/thresholds are NOT locked. This
     contract does not enforce a combination: one channel alone can reach
     vassal, actions cost nothing physical, and there is no decay/cooldown.
     Per-channel contributions are tracked so a future combination rule is
     tuning, not a rewrite. Coercion raises resentment/rebellionRisk/
     kingAttentionSpillover counters, but no consequence is wired: rebellion
     never fires and spillover never reaches the KingAttentionMachine.
   - Transfers/outlets append data records to edgeEvents. That is an event
     log, NOT rendered map-edge travel: no carrier, wagon, coordinates, or
     animation exists. Cargo/people do not move in any live world. */

import { getProvisional, PROVISIONAL_STATUS } from "./provisional-config.js";

/* Pure data personality weights — PROVISIONAL in-module table (weights and
   resentment rates are invented proposal values, NOT JOSEPH-APPROVED). */
export const RULER_PERSONALITY_ARCHETYPES = Object.freeze({
  trade_loving: Object.freeze({
    id: "trade_loving",
    label: "Trade-Loving",
    weights: Object.freeze({ trade_dependence: 1.5, prestige: 1.0, aid_protection: 1.1, marriage_diplomacy: 1.0, research_culture: 0.9, military_coercion: 1.3 }),
    coercionResentmentRate: 1.4,
    status: PROVISIONAL_STATUS,
  }),
  military: Object.freeze({
    id: "military",
    label: "Martial",
    weights: Object.freeze({ trade_dependence: 0.8, prestige: 1.2, aid_protection: 1.4, marriage_diplomacy: 0.9, research_culture: 0.7, military_coercion: 1.8 }),
    coercionResentmentRate: 1.2,
    status: PROVISIONAL_STATUS,
  }),
  scholarly: Object.freeze({
    id: "scholarly",
    label: "Scholarly",
    weights: Object.freeze({ trade_dependence: 1.1, prestige: 1.1, aid_protection: 1.0, marriage_diplomacy: 1.0, research_culture: 1.6, military_coercion: 1.1 }),
    coercionResentmentRate: 1.6,
    status: PROVISIONAL_STATUS,
  }),
  cultural: Object.freeze({
    id: "cultural",
    label: "Cultural",
    weights: Object.freeze({ trade_dependence: 1.1, prestige: 1.4, aid_protection: 1.0, marriage_diplomacy: 1.3, research_culture: 1.5, military_coercion: 1.0 }),
    coercionResentmentRate: 1.7,
    status: PROVISIONAL_STATUS,
  }),
  fearful: Object.freeze({
    id: "fearful",
    label: "Cautious & Fearful",
    weights: Object.freeze({ trade_dependence: 1.0, prestige: 0.9, aid_protection: 1.6, marriage_diplomacy: 1.1, research_culture: 0.8, military_coercion: 2.0 }),
    coercionResentmentRate: 1.1,
    status: PROVISIONAL_STATUS,
  }),
  proud: Object.freeze({
    id: "proud",
    label: "Proud",
    weights: Object.freeze({ trade_dependence: 0.9, prestige: 1.5, aid_protection: 0.8, marriage_diplomacy: 1.4, research_culture: 1.2, military_coercion: 0.7 }),
    coercionResentmentRate: 2.0,
    status: PROVISIONAL_STATUS,
  }),
});

/* The six influence channels named in the commission. Joseph: "probably a
   combination" — tentative, not a lock (see header). */
export const INFLUENCE_CHANNELS = Object.freeze([
  "trade_dependence",
  "prestige",
  "aid_protection",
  "marriage_diplomacy",
  "research_culture",
  "military_coercion",
]);

/* Temporary data-driven neighboring lands roster (lazy-spawned, expandable) */
export const DEFAULT_NEIGHBOR_LANDS = Object.freeze([
  Object.freeze({
    id: "land_astra_mark",
    name: "Rivergate March",
    rulerName: "Margrave Astra",
    personalityId: "trade_loving",
    isTemporaryAlterEgo: true,
    travelDays: 3,
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "land_duet_vale",
    name: "Lantern Vale",
    rulerName: "Warden Duet",
    personalityId: "cultural",
    isTemporaryAlterEgo: true,
    travelDays: 4,
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "land_claude_ridge",
    name: "Ironwood Ridge",
    rulerName: "Castellan Claude",
    personalityId: "military",
    isTemporaryAlterEgo: true,
    travelDays: 5,
    status: PROVISIONAL_STATUS,
  }),
  Object.freeze({
    id: "land_glass_spire",
    name: "Glass-Spire Reach",
    rulerName: "The Veiled Visitor (Sebastian)",
    personalityId: "scholarly",
    isTemporaryAlterEgo: true,
    travelDays: 6,
    status: PROVISIONAL_STATUS,
  }),
]);

/* Non-lethal 1300 population outlets — durations are a PROVISIONAL in-module
   table (NOT JOSEPH-APPROVED). Departure/return is event-log only (header). */
export const POPULATION_OUTLET_TYPES = Object.freeze({
  emigration: Object.freeze({ id: "emigration", label: "Family Emigration", mayReturn: false, defaultDurationDays: null, status: PROVISIONAL_STATUS }),
  daughter_outpost: Object.freeze({ id: "daughter_outpost", label: "Daughter Outpost Founding", mayReturn: false, defaultDurationDays: null, status: PROVISIONAL_STATUS }),
  mercenary_expedition: Object.freeze({ id: "mercenary_expedition", label: "Mercenary Expedition", mayReturn: true, defaultDurationDays: 28, status: PROVISIONAL_STATUS }),
  research_expedition: Object.freeze({ id: "research_expedition", label: "Research Expedition", mayReturn: true, defaultDurationDays: 21, status: PROVISIONAL_STATUS }),
  apprenticeship: Object.freeze({ id: "apprenticeship", label: "Guild Apprenticeship Abroad", mayReturn: true, defaultDurationDays: 35, status: PROVISIONAL_STATUS }),
  pilgrimage: Object.freeze({ id: "pilgrimage", label: "Seasonal Pilgrimage", mayReturn: true, defaultDurationDays: 18, status: PROVISIONAL_STATUS }),
});

export function resolveInfluenceStage(points) {
  const thresholds = getProvisional("influence.stage_thresholds");
  const ordered = Object.entries(thresholds).sort((a, b) => a[1] - b[1]);
  let current = ordered[0][0];
  for (const [stage, minPts] of ordered) {
    if (points >= minPts) current = stage;
  }
  return current;
}

export class OtherLandsController {
  constructor({ lands = DEFAULT_NEIGHBOR_LANDS } = {}) {
    this.lands = new Map();
    for (const l of lands) {
      this.lands.set(l.id, {
        ...l,
        spawned: false, // Flag only — no map is instantiated (see header)
        influence: 0,
        influenceByChannel: {},
        stage: resolveInfluenceStage(0),
        resentment: 0,
        rebellionRisk: 0,
        kingAttentionSpillover: 0,
        donatedTroops: 0,
      });
    }
    this.inTransit = []; // Physical caravans, expeditions, envoys, outlets
    this.edgeEvents = []; // Visible map-edge departure/arrival log
    this.sinksTotal = { gold: 0, wood: 0, stone: 0, food: 0, iron: 0 };
  }

  /* Mark a land visited. CONTRACT ONLY: flips the spawned flag; there is no
     map, zoom transition, or rendering behind this yet. */
  visitLand(landId, { day = 0 } = {}) {
    const land = this.lands.get(landId);
    if (!land) return { ok: false, reason: "unknown_land" };
    const firstSpawn = !land.spawned;
    land.spawned = true;
    return { ok: true, land: structuredClone(land), firstSpawn, day };
  }

  /* Apply data-driven influence action (trade, prestige, aid, marriage, research, or coercion) */
  applyInfluenceAction(landId, channel, baseAmount, { day = 0 } = {}) {
    const land = this.lands.get(landId);
    if (!land) return { ok: false, reason: "unknown_land" };
    if (!INFLUENCE_CHANNELS.includes(channel)) {
      return { ok: false, reason: "unknown_influence_channel", channel };
    }
    const amount = Number(baseAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, reason: "invalid_influence_amount" };
    }
    const archetype = RULER_PERSONALITY_ARCHETYPES[land.personalityId] || RULER_PERSONALITY_ARCHETYPES.trade_loving;
    const weight = archetype.weights[channel] ?? 1.0;
    const delta = Math.round(amount * weight * 100) / 100;

    land.influence = Math.round((land.influence + delta) * 100) / 100;
    land.influenceByChannel = land.influenceByChannel || {};
    land.influenceByChannel[channel] =
      Math.round(((land.influenceByChannel[channel] || 0) + delta) * 100) / 100;
    const prevStage = land.stage;
    land.stage = resolveInfluenceStage(land.influence);

    if (channel === "military_coercion") {
      const resDelta = Math.round(delta * archetype.coercionResentmentRate * 100) / 100;
      land.resentment = Math.round((land.resentment + resDelta) * 100) / 100;
      land.rebellionRisk = Math.min(1, Math.round((land.resentment / 100) * 100) / 100);
      land.kingAttentionSpillover = Math.round((land.kingAttentionSpillover + delta * 0.5) * 100) / 100;
    } else {
      land.resentment = Math.max(0, Math.round((land.resentment - delta * 0.15) * 100) / 100);
      land.rebellionRisk = Math.min(1, Math.round((land.resentment / 100) * 100) / 100);
    }

    return {
      ok: true,
      landId,
      channel,
      delta,
      influence: land.influence,
      prevStage,
      stage: land.stage,
      resentment: land.resentment,
      rebellionRisk: land.rebellionRisk,
      kingAttentionSpillover: land.kingAttentionSpillover,
      influenceByChannel: { ...land.influenceByChannel },
      status: PROVISIONAL_STATUS,
      day,
    };
  }

  /* Physical resource sink / inter-map transfer (caravan, gift, tribute, paid research, expedition) */
  dispatchResourceTransfer({
    landId,
    kind = "trade_caravan",
    cargo = {},
    store,
    originLedger = null,
    day = 0,
  } = {}) {
    const land = this.lands.get(landId);
    if (!land) return { ok: false, reason: "unknown_land" };
    if (!store || typeof store !== "object") return { ok: false, reason: "missing_store" };
    if (!cargo || typeof cargo !== "object" || Array.isArray(cargo)) {
      return { ok: false, reason: "invalid_cargo" };
    }
    const entries = Object.entries(cargo);
    if (entries.length === 0) return { ok: false, reason: "empty_cargo" };
    for (const [res, qty] of entries) {
      if (!res || !Number.isFinite(qty) || qty <= 0) {
        return { ok: false, reason: "invalid_cargo_quantity", resource: res, required: qty };
      }
      if ((store[res] || 0) < qty) {
        return { ok: false, reason: "insufficient_resource", resource: res, required: qty };
      }
    }
    /* Ledger preflight is atomic: if a ledger is supplied it must actually
       hold every cargo line at the named location, or nothing moves. The
       delivered code silently skipped the ledger write while still debiting
       the store, so store and ledger diverged with conservation still "ok". */
    const fromLocFor = (res) =>
      res === "gold" ? { kind: "treasury", id: "main" } : { kind: "warehouse", id: "main" };
    if (originLedger) {
      for (const [res, qty] of entries) {
        if (originLedger.locationQty(fromLocFor(res), res) < qty) {
          return { ok: false, reason: "ledger_insufficient_resource", resource: res, required: qty };
        }
      }
    }

    for (const [res, qty] of entries) {
      store[res] -= qty;
      this.sinksTotal[res] = (this.sinksTotal[res] || 0) + qty;
      if (originLedger) {
        originLedger.recordTransfer({
          commodity: res,
          qty,
          fromLocation: fromLocFor(res),
          toLocation: { kind: "offmap_transit", id: landId },
          carrierId: `${kind}:${landId}`,
          tick: day,
        });
      }
    }

    const transitId = `transit_${day}_${this.inTransit.length + 1}`;
    const arrivalDay = day + (land.travelDays || 3);
    const entry = {
      id: transitId,
      type: "resource_transfer",
      kind,
      landId,
      cargo: { ...cargo },
      departedDay: day,
      arrivalDay,
      status: "in_transit",
    };
    this.inTransit.push(entry);
    this.edgeEvents.push({ day, event: "map_edge_departure", transitId, kind, landId, cargo: { ...cargo } });

    return { ok: true, transit: entry };
  }

  /* Non-lethal population outlet: named identities depart visibly at map edge (and may return) */
  dispatchPopulationOutlet({
    outletType,
    landId,
    people = [],
    assignmentRegistry = null,
    day = 0,
  } = {}) {
    const spec = POPULATION_OUTLET_TYPES[outletType];
    if (!spec) return { ok: false, reason: "unknown_outlet_type" };
    if (!this.lands.has(landId)) return { ok: false, reason: "unknown_land" };
    if (!Array.isArray(people) || people.length === 0) return { ok: false, reason: "no_named_people" };
    /* Named identities only: every person needs a stable id and a name, no
       duplicates in one party, and nobody departs twice while already away
       on an unresolved outlet. All checks run before any assignment is
       vacated, so a rejected dispatch changes nothing. */
    const seen = new Set();
    for (const person of people) {
      if (!person?.id || !person?.name) return { ok: false, reason: "unnamed_person" };
      if (seen.has(person.id)) return { ok: false, reason: "duplicate_person", personId: person.id };
      seen.add(person.id);
    }
    for (const item of this.inTransit) {
      if (item.type !== "population_outlet" || item.status !== "departed") continue;
      for (const away of item.people || []) {
        if (seen.has(away.id)) return { ok: false, reason: "person_already_away", personId: away.id };
      }
    }

    /* Vacate any local building assignments cleanly */
    if (assignmentRegistry) {
      for (const p of people) {
        if (p.id && assignmentRegistry.byPerson.has(p.id)) {
          assignmentRegistry.unassignPerson(p.id);
        }
      }
    }

    const transitId = `outlet_${day}_${this.inTransit.length + 1}`;
    const land = this.lands.get(landId);
    const arrivalDay = day + (land.travelDays || 3);
    const returnDay = spec.mayReturn ? day + spec.defaultDurationDays : null;
    const namedIds = people.map((p) => ({ id: p.id, name: p.name || p.id }));

    const entry = {
      id: transitId,
      type: "population_outlet",
      outletType,
      landId,
      people: namedIds,
      departedDay: day,
      arrivalDay,
      returnDay,
      mayReturn: spec.mayReturn,
      status: "departed",
    };
    this.inTransit.push(entry);
    this.edgeEvents.push({
      day,
      event: "map_edge_population_departure",
      transitId,
      outletType,
      landId,
      people: namedIds,
      mayReturn: spec.mayReturn,
    });

    return { ok: true, transit: entry };
  }

  /* Active person IDs currently away on an envoy mission or population outlet */
  getBusyEnvoyIds() {
    const busy = new Set();
    for (const item of this.inTransit) {
      if (item.type === "trade_envoy" && (item.status === "en_route" || item.status === "returning")) {
        if (item.envoy?.id) busy.add(item.envoy.id);
      } else if (item.type === "population_outlet" && item.status === "departed") {
        for (const p of item.people || []) if (p?.id) busy.add(p.id);
      }
    }
    return busy;
  }

  /* Physical trade envoy dispatch (Core Law — Priority 2):
     Named person + real gold cost + outbound travel time -> influence on arrival -> return travel time.
     Never grants instant influence on button press. */
  dispatchTradeEnvoy({
    landId,
    envoy,
    goldCost = 15,
    baseInfluence = 12,
    store,
    originLedger = null,
    assignmentRegistry = null,
    day = 0,
  } = {}) {
    const land = this.lands.get(landId);
    if (!land) return { ok: false, reason: "unknown_land" };
    if (!envoy || !envoy.id || !envoy.name) return { ok: false, reason: "unnamed_envoy" };
    if (this.getBusyEnvoyIds().has(envoy.id)) {
      return { ok: false, reason: "envoy_already_away", personId: envoy.id };
    }
    const cost = Math.max(0, Number(goldCost) || 0);
    if (!store || typeof store !== "object" || (store.gold || 0) < cost) {
      return { ok: false, reason: "insufficient_gold", required: cost };
    }
    let ledgerRecorded = cost === 0;
    if (originLedger && cost > 0) {
      /* Founding gold lands in warehouse/main; payday gold sits in treasury/main. */
      const source = [{ kind: "treasury", id: "main" }, { kind: "warehouse", id: "main" }]
        .find((loc) => originLedger.locationQty(loc, "gold") >= cost);
      if (source) {
        originLedger.recordTransfer({
          commodity: "gold",
          qty: cost,
          fromLocation: source,
          toLocation: { kind: "offmap_transit", id: landId },
          carrierId: `trade_envoy:${envoy.id}:${landId}`,
          tick: day,
        });
        ledgerRecorded = true;
      }
    }
    store.gold -= cost;
    this.sinksTotal.gold = (this.sinksTotal.gold || 0) + cost;

    if (assignmentRegistry && assignmentRegistry.byPerson?.has(envoy.id)) {
      assignmentRegistry.unassignPerson(envoy.id);
    }

    const travelDays = Math.max(1, Number(land.travelDays) || 3);
    const arrivalDay = day + travelDays;
    const returnDay = day + travelDays * 2;
    const transitId = `envoy_${day}_${this.inTransit.length + 1}`;
    const entry = {
      id: transitId,
      type: "trade_envoy",
      landId,
      envoy: { id: envoy.id, name: envoy.name },
      goldCost: cost,
      baseInfluence: Math.max(1, Number(baseInfluence) || 12),
      departedDay: day,
      arrivalDay,
      returnDay,
      status: "en_route",
      ledgerRecorded,
    };
    this.inTransit.push(entry);
    this.edgeEvents.push({
      day,
      event: "map_edge_envoy_departure",
      transitId,
      landId,
      envoy: { ...entry.envoy },
      goldCost: cost,
      ledgerRecorded,
      arrivalDay,
      returnDay,
    });
    return { ok: true, transit: entry };
  }

  /* Advance day: resolve physical arrivals and returning expeditions at map edges */
  advanceDay(currentDay) {
    if (!Number.isFinite(currentDay)) return [];
    const arrived = [];
    for (const item of this.inTransit) {
      if (item.type === "resource_transfer" && item.status === "in_transit" && currentDay >= item.arrivalDay) {
        item.status = "arrived";
        this.edgeEvents.push({
          day: currentDay,
          event: "map_edge_arrival",
          transitId: item.id,
          kind: item.kind,
          landId: item.landId,
          cargo: { ...item.cargo },
        });
        arrived.push(item);
      } else if (
        item.type === "population_outlet" &&
        item.status === "departed" &&
        !item.mayReturn &&
        currentDay >= (item.arrivalDay ?? item.departedDay)
      ) {
        /* Emigrants / daughter-outpost founders arrive at the destination;
           the delivered code left them "departed" forever. */
        item.status = "arrived";
        this.edgeEvents.push({
          day: currentDay,
          event: "map_edge_population_arrival",
          transitId: item.id,
          outletType: item.outletType,
          landId: item.landId,
          people: structuredClone(item.people),
        });
        arrived.push(item);
      } else if (item.type === "population_outlet" && item.status === "departed" && item.mayReturn && currentDay >= item.returnDay) {
        item.status = "returned";
        this.edgeEvents.push({
          day: currentDay,
          event: "map_edge_population_return",
          transitId: item.id,
          outletType: item.outletType,
          landId: item.landId,
          people: structuredClone(item.people),
        });
        arrived.push(item);
      } else if (item.type === "trade_envoy" && item.status === "en_route" && currentDay >= item.arrivalDay) {
        const land = this.lands.get(item.landId);
        if (land) land.spawned = true;
        const infRes = this.applyInfluenceAction(item.landId, "trade_dependence", item.baseInfluence || 12, { day: currentDay });
        item.status = "returning";
        item.influenceGained = infRes?.delta || 0;
        this.edgeEvents.push({
          day: currentDay,
          event: "map_edge_envoy_arrived",
          transitId: item.id,
          landId: item.landId,
          envoy: structuredClone(item.envoy),
          influenceGained: item.influenceGained,
        });
        arrived.push(item);
        if (currentDay >= item.returnDay) {
          item.status = "returned";
          this.edgeEvents.push({
            day: currentDay,
            event: "map_edge_envoy_returned",
            transitId: item.id,
            landId: item.landId,
            envoy: structuredClone(item.envoy),
          });
        }
      } else if (item.type === "trade_envoy" && item.status === "returning" && currentDay >= item.returnDay) {
        item.status = "returned";
        this.edgeEvents.push({
          day: currentDay,
          event: "map_edge_envoy_returned",
          transitId: item.id,
          landId: item.landId,
          envoy: structuredClone(item.envoy),
        });
        arrived.push(item);
      }
    }
    return arrived;
  }

  /* Count lands at alliance / protectorate / vassal for Section 6 long-arc progression */
  countAlliedOrHigher() {
    let count = 0;
    for (const l of this.lands.values()) {
      if (l.stage === "alliance" || l.stage === "protectorate" || l.stage === "vassal") {
        count++;
      }
    }
    return count;
  }

  toJSON() {
    return structuredClone({
      lands: [...this.lands.entries()],
      inTransit: this.inTransit,
      edgeEvents: this.edgeEvents,
      sinksTotal: this.sinksTotal,
    });
  }

  static fromJSON(data) {
    const ctrl = new OtherLandsController({ lands: [] });
    if (Array.isArray(data?.lands)) {
      for (const [k, v] of data.lands) {
        const land = structuredClone(v);
        land.influence = Number.isFinite(land.influence) ? land.influence : 0;
        land.influenceByChannel = land.influenceByChannel || {};
        land.spawned = Boolean(land.spawned);
        /* Stage is derived from influence; never trust a stored stage. */
        land.stage = resolveInfluenceStage(land.influence);
        ctrl.lands.set(k, land);
      }
    }
    if (Array.isArray(data?.inTransit)) ctrl.inTransit = structuredClone(data.inTransit);
    if (Array.isArray(data?.edgeEvents)) ctrl.edgeEvents = structuredClone(data.edgeEvents);
    if (data?.sinksTotal) ctrl.sinksTotal = { ...ctrl.sinksTotal, ...data.sinksTotal };
    return ctrl;
  }
}

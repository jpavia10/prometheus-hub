/* Single auditable config surface for all provisional/proposal values across
   the Mythos Fort full-scope engineering pass (Section 1 & Core Law 8).
   Every invented rate, threshold, weight, cost, capacity, probability, or
   duration MUST live here, marked PROVISIONAL — NOT JOSEPH-APPROVED, with the
   exact Joseph decision it awaits. Nothing here alters any Joseph-locked
   constant (base food cap 700; hand caps stone 2 / beams never / logs never / planks 4 /
   gold 200; carrying capacities). */

export const PROVISIONAL_STATUS = "PROVISIONAL — NOT JOSEPH-APPROVED";

const REGISTRY = Object.freeze({
  /* Section 3 — Opening: Refugee Arrival & Camp Founding */
  "opening.starting_wagons": {
    value: 3,
    unit: "wagons",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on starting wagon count and capacities after playable opening slice",
  },
  "opening.journey": {
    /* speed: of the first wagon, a horse at a walk beside people (they walk 1.1). How far they are seen coming is as far as their track through the woods is long (camp-walkin.js).
       How long unloading and setting up take follows from what is on the wagons and how fast people walk (camp-raising.js): the pace follows from the cart lots below */
    value: Object.freeze({ speed: .85 }),
    unit: "tiles per second",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of the woodland approach and unloading pace",
  },
  "opening.camp_build_seconds": {
    value: 45, /* only where nobody watches (simulations). In the game it takes as long as the nine of them need, camp-raising.js */
    unit: "seconds",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on real-time camp construction pacing",
  },
  "opening.clearing_min_radius": {
    value: 4,
    unit: "tiles",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on minimum validated clearing size for camp + staging + 3 houses",
  },

  "opening.wagon_templates": {
    value: Object.freeze([
      /* Joseph, 1 Jan 2027: do not reduce building costs; start with more refined
         wood vs timber. Exact arithmetic at baseline costs: camp (logs10/beams6/planks16)
         + lumber camp L1 (logs154/beams33/planks33) consume logs164/beams39/planks49,
         leaving beams95/planks114 -- precisely the sawmill L1 refined bill
         (logs171/beams95/planks114, stone40; stone wagon leaves exactly 40 after
         camp8+lumber26). The sawmill logs171 are the lumber camp first work.
         PROVISIONAL amounts/capacity await Joseph playtest. */
      Object.freeze({ kind: "timber_wagon", label: "Timber & Sawn Wood Wagon", presentationNote: "Placeholder wagon model — awaits Claude/Astra 3D wagon asset", capacity: 461, manifest: Object.freeze({ logs: 164, planks: 163, beams: 134 }) }),
      Object.freeze({ kind: "provision_wagon", label: "Provisions & Bedding Wagon", presentationNote: "Placeholder wagon model — awaits Claude/Astra 3D wagon asset", capacity: 432, manifest: Object.freeze({ tools: 12, food: 45, eggs: 15, beans: 15, fruit: 20, honey: 15, meat: 20, cheese: 18, smoked: 18, clothes: 18, cloth: 18, firewood: 20, leaf: 180 }) /* Joseph 1 Jan 2027: original settlers bring a generous smokeleaf supply; existing comforts system (pipe policy, evening morale, slow mornings, curing barn) consumes/trades it, no modern drug framing */ }),
      Object.freeze({ kind: "stone_tool_wagon", label: "Stone & Tools Wagon", presentationNote: "Placeholder wagon model — awaits Claude/Astra 3D wagon asset", capacity: 120, manifest: Object.freeze({ stone: 74, iron: 12, gold: 25 }) }),
    ]),
    unit: "wagon_templates",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph 1 Jan 2027 directed more starting refined wood, costs unchanged: timber load covers camp + lumber L1 + sawmill L1 beams/planks exactly (beams134/planks163); sawmill logs171 come from lumber camp. Stone covers camp, lumber and sawmill exactly. Joseph to playtest loads, wagon capacity 461 and unloading pace. Provision wagon also carries leaf180 generous smokeleaf and a varied table (Joseph 1 Jan 2027): bread45, eggs15, cooked beans15, apples20, honey15, fish/meat20 in the larder (130 food; Joseph 1 Jan 2027: no unrefined wheat/barley — founders have no mill yet, so everything carried is ready to eat), plus cheese18 and smoked fish/meat18 as keeping wares, and spare clothes18 + cloth18 for blankets (Joseph 1 Jan 2027: enough for at least 12 people, carried into each house as it stands; past that, sheep/wool/cloth/tailor); amounts provisional.",
  },
  "opening.camp_cart": {
    /* Logs and beams are cart-only (Joseph hand caps). One handcart, slid on and off, never shouldered.
       capacity: units on the cart for the stockpile-to-store move. */
    value: Object.freeze({ carts: 2, lotLogs: 32, lotBeams: 32, capacity: 90, slideSecPerPiece: .06, pushSpeed: .75 }),
    unit: "cart_lots",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of camp handcart lot size, capacity and pace (handcart capacity was not previously authorized)",
  },
  "opening.camp_pace": {
    value: Object.freeze({ walk: 1.1, laden: 1.05 }),
    unit: "tiles per second",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of camp walking pace",
  },
  "opening.loose_stone_rate": {
    /* Joseph, 1 Jan 2027: struggle for stone until a quarry, starting stone
       NOT raised. Spare folk gather loose stone at this rate (x FINE=4, so
       1.2 stone/min per spare person, up from .18/0.72). It supplements the
       quarry, never replaces it: loose-only to 180 stone still takes
       30-75 min. Exposed in the stone stores breakdown so it is not
       invisible production; visible collectors remain owed. */
    value: 0.30,
    unit: "stone_per_spare_person_per_minute_xFINE",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of loose-stone struggle pace before quarry (fort218)",
  },
  "settlement.arrival": {
    /* Joseph, 1 Jan 2027: early new settlers all come from off the map, by boat
       or caravan, because births are 0-1 years old and useless for a long time;
       arrivals bring supplies that get unloaded and help progression. Housing
       vacancy is the trigger, travel takes time (food surplus and the town's
       good name shorten it, hunger lengthens it), and homes do not fill the
       instant they stand. Amounts PROVISIONAL, await Joseph playtest. */
    value: Object.freeze({ earlyPop: 40, travelSeconds: 60, perAdult: Object.freeze({ food: 20, logs: 24, stone: 8, gold: 3 }), cowFoodPerFolk: 6, cowFoodPerMin: 0.55, cowMeat: 24 }), /* Joseph 1 Jan 2027: later settlers (not the founding nine) may bring a cow when food is tight, to help balance a slow start; she walks in with them, grazes pasture/common, gives milk/food, and can be slaughtered for meat. Amounts provisional. */
    unit: "settler_arrival",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of settler travel delay, early-population birth gate and per-adult arrival supplies (fort219)",
  },
  "raids.first_earliest_seconds": {
    /* Building times grew (fort202) but the first raid clock did not: fresh
       play drew raiders at about eight minutes, pop 9, no soldiers or walls
       taught yet. The first raid waits at least this long whatever the
       defense rating says; Astra's raid numbers themselves are unchanged. */
    value: 1500,
    unit: "seconds",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of first-raid earliest time (25 minutes) against longer building times",
  },
  "opening.wagon_dismantle_yield": {
    value: Object.freeze({ logs: 12, planks: 16, iron: 4 }),
    unit: "materials_per_secondary_wagon",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest of dismantled secondary wagon timber/iron yield (PR #34)",
  },
  "opening.camp_build_cost": {
    value: Object.freeze({ logs: 10, planks: 16, beams: 6, stone: 8 }),
    unit: "materials",
    section: "Section 3",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on camp construction material cost after playable opening slice",
  },

  /* Section 4 — Forest Regrowth & Encroachment */
  "forest.sapling_days": {
    value: 4,
    unit: "game_days",
    section: "Section 4",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on forest regrowth pace (stump -> sapling -> young -> mature)",
  },
  "forest.encroachment_chance_per_season": {
    value: 0.12,
    unit: "probability",
    section: "Section 4",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on forest expansion aggressiveness near roads/farms/town edges",
  },

  "forest.species_yields": {
    value: Object.freeze({
      oak: Object.freeze({ logs: 3, firewood: 2 }),
      pine: Object.freeze({ logs: 2, firewood: 1 }),
      birch: Object.freeze({ logs: 2, firewood: 2 }),
      beech: Object.freeze({ logs: 3, firewood: 2 }),
      cedar: Object.freeze({ logs: 4, firewood: 1 }),
    }),
    unit: "logs_firewood_per_mature_tree",
    section: "Section 4",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on per-species timber/firewood yields after playable forest slice",
  },

  /* Section 6 — Development Rating, Unlocks & King Attention */
  "ratings.dev_weight_wealth": {
    value: 0.02,
    unit: "score_per_gold",
    section: "Section 6",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Sebastian Town Rating weights approved by Joseph 2026-12-31 as provisional; Joseph may change after play",
  },
  "ratings.dev_weight_population": {
    value: 5,
    unit: "score_per_person",
    section: "Section 6",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Sebastian Town Rating weights approved by Joseph 2026-12-31 as provisional; Joseph may change after play",
  },
  "ratings.dev_weight_building": {
    value: 10,
    unit: "score_per_building",
    section: "Section 6",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Sebastian Town Rating weights approved by Joseph 2026-12-31 as provisional; Joseph may change after play",
  },
  "ratings.dev_weight_upgrade": {
    value: 10,
    unit: "score_per_upgrade_level",
    section: "Section 6",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Sebastian Town Rating weights approved by Joseph 2026-12-31 as provisional; Joseph may change after play",
  },
  "ratings.king_attention_min_dev": {
    value: 100,
    unit: "dev_score",
    section: "Section 6",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Sebastian king thresholds (rumors 100, inspectors 300, armed force 800) approved by Joseph 2026-12-31 as provisional; Joseph may change after play",
  },

  /* Section 7 — Oppressor & Satire Guardrails */
  "oppressor.satire_explicitness": {
    value: "subtle_archetype",
    unit: "enum(subtle_archetype|pointed_satire|explicit_parody)",
    section: "Section 7",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph ruling on satire explicitness content dial level",
  },

  /* Section 15 — Progression Display Mode */
  "progression.locked_display_mode": {
    value: "hidden_with_next_hint",
    unit: "enum(hidden|hidden_with_next_hint|silhouette)",
    section: "Section 15",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph ruling: completely hidden vs next-horizon hint vs silhouette/teaser",
  },
  "progression.veil_lift_folk": {
    value: 25,
    unit: "people",
    section: "Section 15",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest lock on town population threshold that lifts the build-menu progression veil (if no townhall yet)",
  },
  "progression.early_clothing_folk": {
    value: 12,
    unit: "people",
    section: "Section 15",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph playtest lock on population threshold (>12) that unveils pasture/weaver/tailor while town is still veiled",
  },

  /* Section 8 — Raids, Garrison & Celestial Judgment */
  "raids.garrison_defense_weight": {
    value: 1.8,
    unit: "weight",
    section: "Section 8",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on proximity vs defensive-quality weighting during villager garrisoning",
  },
  "raids.astra_balance": {
    value: Object.freeze({ firstRating: 45, musterSec: 90, recoverySec: 900, easeSec: 600, ceilingSlope: 0.095, fullStrengthChance: 0.06 }),
    unit: "raid_balance",
    section: "Section 8",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph chose Astra raid numbers over Neon for ordinary play on 2026-12-31 and may change them after he plays",
  },
  "raids.celestial_judgment_cooldown_sec": {
    value: 300,
    unit: "seconds",
    section: "Section 8",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph ruling on Celestial Judgment: Seven Elements initiator, beam effect, and cooldown",
  },

  /* Section 9 — Research & Deep Economy Payday */
  "economy.payday_interval_days": {
    value: 7,
    unit: "game_days",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on batched payday cadence",
  },
  "economy.arrears_morale_penalty": {
    value: 8,
    unit: "morale_points",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on unpaid-wage arrears severity",
  },
  "economy.wage_per_cycle": {
    value: 4,
    unit: "gold_per_worker_cycle",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on provisional wage per payday cycle after playable economy slice",
  },
  "economy.rent_per_cycle": {
    value: 2,
    unit: "gold_per_household_cycle",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on provisional household rent per payday cycle after playable economy slice",
  },
  "economy.household_tax_rate": {
    value: 0.1,
    unit: "fraction_of_household_gold",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on provisional household tax rate after playable economy slice",
  },
  "economy.early_stall_gold_per_min": {
    value: 0.75,
    unit: "gold_per_min_per_stall",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph balance ruling (#14): early market stall gold income vs worker wage_per_cycle (4g)",
  },
  "economy.quarry_stone_per_tile_min": {
    value: 2.4,
    unit: "stone_per_min_per_quarry_tile",
    section: "Section 9",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph balance ruling (#16): 4x4 quarry stone rate (+153 to +340/min with FINE=4) vs early stone demand",
  },
  "influence.envoy_cost_gold": {
    value: 15,
    unit: "gold_per_envoy",
    section: "Section 10",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on provisional trade envoy gold cost after playable other-lands slice",
  },
  "influence.envoy_base_influence": {
    value: 12,
    unit: "influence_points_on_arrival",
    section: "Section 10",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on provisional trade envoy influence on arrival after playable other-lands slice",
  },

  /* Section 10 & 11 — Influence, Non-Lethal Outlets & 1300 Realism Scaling */
  "realism.early_grace_dev_threshold": {
    value: 180,
    unit: "dev_score",
    section: "Section 11",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph approval on early-game forgiving grace threshold for 1300 harsher realities",
  },
  /* PR18 — Living forest expansion (Neon invented, not Joseph-approved) */
  "forest.expansion_cadence_seconds": { value: 180, unit: "seconds", section: "PR18", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on forest expansion cadence/aggressiveness" },
  "forest.expansion_per_tick": { value: 2, unit: "saplings", section: "PR18", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on forest expansion rate" },
  "forest.expansion_away_max": { value: 8, unit: "saplings", section: "PR18", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on offline forest expansion" },
  "forest.expanded_cap": { value: 320, unit: "trees", section: "PR18", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on expanded-tree cap" },
  "forest.beech_yield": { value: 25, unit: "logs_factor", section: "PR18", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on beech timber yield" },
  "forest.cedar_yield": { value: 28, unit: "logs_factor", section: "PR18", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on cedar timber yield" },
  "influence.stage_thresholds": {
    value: Object.freeze({ contact: 0, trade: 20, friendly: 45, alliance: 70, protectorate: 90, vassal: 115 }),
    unit: "influence_points",
    section: "Section 10",
    status: PROVISIONAL_STATUS,
    awaitsDecision: "Joseph lock on inter-land influence progression stages",
  },
  /* PR #404 — Independent kingdoms (provisional campaign tuning) */
  "kingdoms.trade_prices": { value: Object.freeze({ food: 5, wood: 4, iron: 12, stone: 6 }), unit: "gold_per_lot", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on foreign merchant prices after playing opt-in kingdoms" },
  "kingdoms.trade_lot_units": { value: 10, unit: "units_per_lot", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on merchant lot size" },
  "kingdoms.trade_stay_days": { value: 1, unit: "game_days", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on merchant offer stay duration" },
  "kingdoms.trade_transfer_seconds": { value: 12, unit: "seconds", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on cargo unloading transfer time" },
  "kingdoms.starting_endowment": { value: Object.freeze({ food: 85, wood: 28, stone: 25, iron: 16, gold: 60, focus_bonus: 48 }), unit: "stock_units", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on neighbouring kingdom starting endowments" },
  "kingdoms.labour_ratio": { value: 0.62, unit: "share_of_population", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph approval on foreign kingdom labour allocation ratio" },
  "kingdoms.count": { value: 4, unit: "kingdoms", section: "PR404", status: PROVISIONAL_STATUS, awaitsDecision: "Joseph call on neighbouring kingdom count and names" },
});

const overrides = new Map();

export function getProvisional(key) {
  if (!(key in REGISTRY)) {
    throw new Error(`Unknown provisional config key: ${key}`);
  }
  return overrides.has(key) ? overrides.get(key) : REGISTRY[key].value;
}

export function describeProvisional(key) {
  if (!(key in REGISTRY)) return null;
  const entry = REGISTRY[key];
  return {
    key,
    ...entry,
    value: overrides.has(key) ? overrides.get(key) : entry.value,
    overridden: overrides.has(key),
  };
}

export function listProvisional(sectionFilter = null) {
  return Object.keys(REGISTRY)
    .sort()
    .map((k) => describeProvisional(k))
    .filter((e) => !sectionFilter || e.section === sectionFilter);
}

/* Temporarily override provisional values in tests or dev sandbox without mutating REGISTRY */
export function withProvisionalOverrides(map, fn) {
  const prev = new Map();
  for (const [k, v] of Object.entries(map || {})) {
    if (!(k in REGISTRY)) throw new Error(`Unknown provisional config key: ${k}`);
    if (overrides.has(k)) prev.set(k, overrides.get(k));
    overrides.set(k, v);
  }
  try {
    return fn();
  } finally {
    for (const k of Object.keys(map || {})) {
      if (prev.has(k)) overrides.set(k, prev.get(k));
      else overrides.delete(k);
    }
  }
}

/* Audit helper used by inspectors to verify every registered entry is explicitly flagged */
export function auditProvisionalRegistry() {
  const entries = listProvisional();
  const unflagged = entries.filter((e) => e.status !== PROVISIONAL_STATUS || !e.awaitsDecision);
  return {
    count: entries.length,
    unflaggedCount: unflagged.length,
    unflagged: unflagged.map((e) => e.key),
    entries,
  };
}

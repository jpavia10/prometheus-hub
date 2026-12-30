/* Fort163 Deliverable 2 — Hidden Defense Rating & Raid-Tuning Debug Readout.
   Strictly developer-only (behind ?dev=1 / ?debug=1 / ?keep / localStorage["fort-dev"] === "1"
   and window.__fort.defenseRating()).
   Computes a transparent defense rating from standing defenses + stored wealth pull,
   and displays proposed raid ceiling & cadence alongside current live raid math.
   PROPOSAL ONLY — zero live raid constants in realm.js are modified. */

import { tilesOf } from "./pieces.js";
import { limits, FIRST_RATING, MUSTER, RECOVERY, EASE } from "./raid-trial.js";
import { U, SCARE } from "./realm.js";
import { effectiveBuilding } from "./inventory.js";

/* Proposed tuning weights — labeled as proposals for Joseph's approval.
   Live raid behavior in realm.js is untouched. */
export const PROPOSED_WEIGHTS = Object.freeze({
  wallBase: 1.5,          // per stone wall tile, scaled by grade (1..4) and height
  palisadeBase: 0.75,     // per wooden palisade tile, scaled by grade
  gateBase: 4.0,          // per intact gate, scaled by grade
  barracksBase: 12,
  towerBase: 14.0,        // per archer tower, scaled by grade
  ballistaBase: 18.0,     // per ballista battery
  catapultBase: 24.0,     // per catapult battery
  townhallBase: 18.0,     // civic anchor, scaled by grade
  keepBase: 45.0,         // citadel anchor (lights up automatically when Astra lands keep)
  magetowerBase: 32.0,    // arcane defense anchor, scaled by grade
  enclosureBonus: 25.0,   // flat bonus when wallDefense().enclosed is true
  soldierWeight: 10.0,    // base per active trained soldier (scaled by unit power)
  heroWeight: 22.0,       // per combat hero (sylade, prometheus, captain)
  wealthPer100Gold: 2.2,  // secondary pull from liquid gold/silver/jewels/luxuries
  wealthPer100Bulk: 0.35, // secondary pull from wood/stone/food/iron stores
  wealthPullCap: 60.0,    // cap on secondary wealth pull so rich peaceful towns stay tunable
});

const UNIT_TIER = Object.freeze({
  sword: 1.0,
  spear: 1.05,
  bow: 1.1,
  axe: 1.2,
  cross: 1.25,
  pike: 1.2,
  long: 1.35,
  heavy: 1.45,
  guard: 1.5,
  rider: 1.45,
  harch: 1.4,
  knight: 1.8,
  mender: 0.85,
  lamp: 0.9,
});

const COMBAT_HEROES = new Set(["sylade", "prometheus", "captain", "lord"]);

/**
 * Pure read-only defense rating & raid-tuning readout.
 * Never mutates R and never alters live raid constants.
 */
export function computeDefenseRating(R) {
  const town = (R && R.w && typeof R.w.town === "function") ? R.w.town() : [];
  const active = town.map((b) => effectiveBuilding(R, b)).filter(Boolean);

  let barracksCount=0,barracksScore=0;
  let wallTiles = 0, wallScore = 0;
  let palisadeTiles = 0, palisadeScore = 0;
  let gateCount = 0, gateScore = 0;
  let towerCount = 0, towerScore = 0;
  let siegeCount = 0, siegeScore = 0;
  let townhallCount = 0, townhallLevel = 0, townhallScore = 0;
  let keepCount = 0, keepLevel = 0, keepScore = 0;
  let magetowerCount = 0, magetowerLevel = 0, magetowerScore = 0;

  for (const b of active) {
    const lv = Math.max(1, b.level || 1);
    const lvMult = 1 + (lv - 1) * 0.35;
    if (b.type === "wall") {
      wallTiles++;
      wallScore += PROPOSED_WEIGHTS.wallBase * lvMult;
    } else if (b.type === "palisade") {
      palisadeTiles++;
      palisadeScore += PROPOSED_WEIGHTS.palisadeBase * lvMult;
    } else if (b.type === "gate") {
      if(R.forced && R.q && tilesOf(b).some(([x,y])=>R.forced[R.q(x,y)]>R.t))continue;
      gateCount++;
      gateScore += PROPOSED_WEIGHTS.gateBase * lvMult;
    } else if (b.type==="barracks") {
      barracksCount++;
      barracksScore+=PROPOSED_WEIGHTS.barracksBase*lvMult;
    } else if (b.type === "tower" || b.type === "archer") {
      towerCount++;
      towerScore += PROPOSED_WEIGHTS.towerBase * lvMult;
    } else if (b.type === "ballista") {
      siegeCount++;
      siegeScore += PROPOSED_WEIGHTS.ballistaBase * lvMult;
    } else if (b.type === "catapult") {
      siegeCount++;
      siegeScore += PROPOSED_WEIGHTS.catapultBase * lvMult;
    } else if (b.type === "townhall") {
      townhallCount++;
      townhallLevel = Math.max(townhallLevel, lv);
      townhallScore += PROPOSED_WEIGHTS.townhallBase * lvMult;
    } else if (b.type === "keep") {
      keepCount++;
      keepLevel = Math.max(keepLevel, lv);
      keepScore += PROPOSED_WEIGHTS.keepBase * lvMult;
    } else if (b.type === "magetower") {
      magetowerCount++;
      magetowerLevel = Math.max(magetowerLevel, lv);
      magetowerScore += PROPOSED_WEIGHTS.magetowerBase * lvMult;
    }
  }

  // Wall enclosure check (uses fort162 deterministic wallDefense when available)
  let enclosed = false;
  let breachedGates = 0;
  if (R && typeof R.wallDefense === "function") {
    try {
      const wd = R.wallDefense();
      enclosed = Boolean(wd && wd.enclosed);
      breachedGates = Array.isArray(wd?.breachedGates) ? wd.breachedGates.length : Number(wd?.breachedGates)||0;
    } catch (_) { /* ignore */ }
  }
  const enclosureScore = enclosed && breachedGates === 0 ? PROPOSED_WEIGHTS.enclosureBonus : 0;

  // Trained soldiers & combat heroes
  const men = (R && Array.isArray(R.men)) ? R.men : [];
  let soldierCount = 0, soldierScore = 0;
  let heroCount = 0, heroScore = 0;
  for (const m of men) {
    if (!m || m.side || m.inn || m.spent>0 || !(m.hp > 0)) continue;
    const spec = U[m.u];
    if (!spec) continue;
    if (spec.own) {
      if (COMBAT_HEROES.has(m.u)) {
        heroCount++;
        heroScore += m.u==="lord" ? 1 : PROPOSED_WEIGHTS.heroWeight;
      }
      continue;
    }
    soldierCount++;
    const tier = UNIT_TIER[m.u] || 1.0;
    const vetMult = m.xp ? 1 + Math.min(0.4, m.xp * 0.08) : 1;
    soldierScore += PROPOSED_WEIGHTS.soldierWeight * tier * vetMult;
  }

  // Secondary component: Stored wealth pull
  const res = (R && R.res) || {};
  const treasuryValue =
    (res.gold || 0) +
    (res.silver || 0) * 18 +
    (res.jewels || 0) * 45 +
    (res.silk || 0) * 14 +
    (res.spice || 0) * 12;
  const bulkValue =
    (res.wood || 0) +
    (res.stone || 0) +
    (res.food || 0) +
    (res.iron || 0) * 3;
  const rawWealthPull =
    (treasuryValue / 100) * PROPOSED_WEIGHTS.wealthPer100Gold +
    (bulkValue / 100) * PROPOSED_WEIGHTS.wealthPer100Bulk;
  const wealthPull = Math.min(PROPOSED_WEIGHTS.wealthPullCap, Math.round(rawWealthPull * 10) / 10);

  const defenseScore = Math.round((
    wallScore + palisadeScore + gateScore + enclosureScore +
    towerScore + siegeScore + soldierScore + heroScore + barracksScore +
    townhallScore + keepScore + magetowerScore
  ) * 10) / 10;

  const combinedRating = Math.round((defenseScore + wealthPull) * 10) / 10;

  // Proposed raid ceiling & cadence (for Joseph's approval — does NOT change live realm.js raids())
  const tierBand =
    combinedRating < 35 ? "Early / Light" :
    combinedRating < 110 ? "Settlement" :
    combinedRating < 220 ? "Fortified Town" :
    combinedRating < 380 ? "Stronghold" : "Citadel";

  const proposed = limits(defenseScore, wealthPull, R?.t, R?.raid?.recoveryUntil);
  const proposedNoWealth = limits(defenseScore, 0, R?.t, R?.raid?.recoveryUntil);
  const trial = !!R?.raidTrial;

  /* Fort168 D4 — Side-by-side calibration against Astra's fort167 raid-trial numbers.
     PROPOSAL ONLY for Joseph's approval; zero live raid constants changed. */
  const neonModel = (def, wth) => {
    const val = Math.min(1000, Math.max(0, def + wth));
    const ceiling = Math.max(2, Math.round(1 + val * 0.092));
    const minRaiders = Math.max(2, Math.floor(ceiling * 0.30));
    const cadenceMin = Math.round(Math.max(9.5, 22 - 9.5 * val / (val + 260) - wth / 24) * 10) / 10;
    return { ceiling, minRaiders, cadenceMin, chiefLikely: val >= 120 };
  };
  const neonProposal = neonModel(defenseScore, wealthPull);
  const retrainUnitsPerWave = Math.floor((proposed.cadenceMin * 60 / 11) * Math.max(1, barracksCount));
  const wealthCeilingDelta = proposed.ceiling - proposedNoWealth.ceiling;
  const wealthCadenceDelta = Math.round((proposed.cadenceMin - proposedNoWealth.cadenceMin) * 10) / 10;
  const calibration = {
    proposalLabel: "PROPOSAL — CALIBRATION VS ASTRA FORT167 RAID TRIAL (NO LIVE CONSTANTS CHANGED)",
    firstRaidRating: FIRST_RATING,
    musterSec: MUSTER,
    recoveryMin: Math.round(RECOVERY / 60),
    easeMin: Math.round(EASE / 60),
    fullStrengthPct: 6,
    astra: { ...proposed },
    neon: neonProposal,
    deltaCeiling: neonProposal.ceiling - proposed.ceiling,
    deltaCadenceMin: Math.round((neonProposal.cadenceMin - proposed.cadenceMin) * 10) / 10,
    wealthCeilingDelta,
    wealthCadenceDelta,
    retrainUnitsPerWave,
    garrisonSustainable: retrainUnitsPerWave >= proposed.ceiling,
    anchors: [
      { label: "Rating 50", rating: 50, target: "5–6", astra: limits(50, 0), neon: neonModel(50, 0) },
      { label: "Rating 120", rating: 120, target: "Chief", astra: limits(120, 0), neon: neonModel(120, 0) },
      { label: "Rating 500", rating: 500, target: "40–50", astra: limits(500, 0), neon: neonModel(500, 0) },
      { label: "This town", rating: combinedRating, target: tierBand, astra: proposed, neon: neonProposal },
    ],
  };
  // Current live realm.js raid formula (read-only snapshot for side-by-side comparison)
  const buildingCount = active.length;
  const nextRaidNum = ((R && R.raid && R.raid.n) || 0) + 1;
  const liveStrong = R && typeof R.strong === "function" ? R.strong() : Math.min(0.35, wallTiles * SCARE);
  const liveSize = Math.max(2, Math.round(Math.min(26, 2 + nextRaidNum + Math.floor(buildingCount / 60)) * (1 - liveStrong)));
  const liveCadenceRange = "11.0 – 16.0 min";
  const nextRaidInSec = R && R.raid && Number.isFinite(R.raid.at) && Number.isFinite(R.t)
    ? Math.max(0, Math.round(R.raid.at - R.t))
    : null;

  return {
    proposalNotice: trial ? "RAID TRIAL · TAB COPY · PROPOSED BALANCE" : "PROPOSAL FOR JOSEPH'S APPROVAL — LIVE RAID CONSTANTS UNCHANGED",
    defenseScore,
    wealthPull,
    combinedRating,
    tierBand,
    components: [
      { id: "walls", label: "Walls & gates", count: wallTiles + palisadeTiles + gateCount, detail: `${wallTiles} stone · ${palisadeTiles} palisade · ${gateCount} gate${gateCount === 1 ? "" : "s"}${enclosed ? (breachedGates ? ` (${breachedGates} breached)` : " · enclosed +25") : ""}`, score: Math.round((wallScore + palisadeScore + gateScore + enclosureScore) * 10) / 10 },
      { id: "towers", label: "Towers & batteries", count: towerCount + siegeCount, detail: `${towerCount} tower${towerCount === 1 ? "" : "s"} · ${siegeCount} siege`, score: Math.round((towerScore + siegeScore) * 10) / 10 },
      { id: "soldiers", label: "Trained soldiers", count: soldierCount, detail: `${soldierCount} active${heroCount ? ` + ${heroCount} hero${heroCount === 1 ? "" : "es"}` : ""}`, score: Math.round((soldierScore + heroScore) * 10) / 10 },
      { id:"barracks", label:"Barracks", count:barracksCount, detail:barracksCount+" standing", score:Math.round(barracksScore*10)/10 },
      { id: "townhall", label: "Town Hall", count: townhallCount, detail: townhallCount ? `${townhallCount} standing (L${townhallLevel})` : "Not yet built", score: Math.round(townhallScore * 10) / 10 },
      { id: "keep", label: "Keep", count: keepCount, detail: keepCount ? `${keepCount} standing (L${keepLevel})` : "Not yet built", score: Math.round(keepScore * 10) / 10 },
      { id: "magetower", label: "Mage Tower", count: magetowerCount, detail: magetowerCount ? `${magetowerCount} standing (L${magetowerLevel})` : "Not yet built", score: Math.round(magetowerScore * 10) / 10 },
    ],
    wealth: {
      treasuryValue: Math.round(treasuryValue),
      bulkValue: Math.round(bulkValue),
      pull: wealthPull,
      cap: PROPOSED_WEIGHTS.wealthPullCap,
    },
    proposed, neonProposal, calibration, trial,
    live: {
      nextRaidNum,
      size: liveSize,
      wallDeterrencePct: Math.round(liveStrong * 100),
      cadenceRange: liveCadenceRange,
      nextRaidInSec,
      peace: Boolean(R && R.peace),
    },
  };
}

export function isDevMode(loc = typeof location !== "undefined" ? location : null, storage = null) {
  try {
    if (loc && loc.search) {
      const q = new URLSearchParams(loc.search);
      if (q.has("dev") || q.has("debug") || q.has("keep")) return true;
    }
    const st = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (st && st.getItem && st.getItem("fort-dev") === "1") return true;
  } catch (_) { /* ignore */ }
  return false;
}

/**
 * Render the hidden developer defense-rating inspect view inside #sheet.
 */
export function renderDefenseRatingSheet(el, data, { onRefresh, onClose } = {}) {
  const hero = el("div", { class: "dr-hero" },
    el("div", { class: "dr-badge" }, data.proposalNotice),
    el("div", { class: "dr-kpis" },
      el("div", { class: "dr-kpi" }, el("small", {}, "Defense rating"), el("b", {}, String(data.defenseScore))),
      el("div", { class: "dr-kpi" }, el("small", {}, "Wealth pull"), el("b", {}, `+${data.wealthPull}`)),
      el("div", { class: "dr-kpi dr-kpi-hi" }, el("small", {}, "Combined"), el("b", {}, String(data.combinedRating)), el("em", {}, data.tierBand))
    )
  );

  const compRows = data.components.map((c) => el("div", { class: "row dr-row", "data-comp": c.id },
    el("span", {},
      el("b", {}, c.label),
      el("small", {}, c.detail)
    ),
    el("span", { class: "n dr-score" }, c.score > 0 ? `+${c.score}` : "0")
  ));

  const wealthBox = el("div", { class: "row dr-row", "data-comp": "wealth" },
    el("span", {},
      el("b", {}, "Stored wealth (secondary pull)"),
      el("small", {}, `Treasury ~${data.wealth.treasuryValue.toLocaleString("en-US")} · Bulk ~${data.wealth.bulkValue.toLocaleString("en-US")} (cap +${data.wealth.cap})`)
    ),
    el("span", { class: "n dr-score" }, `+${data.wealth.pull}`)
  );

  const cal = data.calibration;
  const deltaCeilStr = cal ? `${cal.deltaCeiling > 0 ? "+" : ""}${cal.deltaCeiling} max` : "";
  const deltaCadStr = cal ? `${cal.deltaCadenceMin > 0 ? "+" : ""}${cal.deltaCadenceMin}m` : "";
  const raidBox = el("div", { class: "dr-compare" },
    el("div", { class: "dr-col" },
      el("small", {}, data.trial ? "ASTRA TRIAL (RUNNING)" : "ASTRA FORT167 TRIAL"),
      el("b", {}, `${data.proposed.minRaiders}–${data.proposed.ceiling} raiders`),
      el("span", {}, `Cadence ~${data.proposed.cadenceMin} min · 6% full`),
      el("span", {}, data.proposed.chiefLikely ? "Chief raids unlocked" : `First raid at ${cal ? cal.firstRaidRating : 45} def`),
      el("span", {}, `Wipe respite ${cal ? cal.recoveryMin : 15}m + ${cal ? cal.easeMin : 10}m ease`)
    ),
    cal ? el("div", { class: "dr-col dr-col-neon" },
      el("small", {}, "NEON PROPOSAL (CALIBRATION)"),
      el("b", {}, `${cal.neon.minRaiders}–${cal.neon.ceiling} raiders`),
      el("span", {}, `Cadence ~${cal.neon.cadenceMin} min (${deltaCeilStr}, ${deltaCadStr})`),
      el("span", {}, `Wealth pull: +${cal.wealthCeilingDelta} max, ${cal.wealthCadenceDelta}m`),
      el("span", {}, `Retrain ~${cal.retrainUnitsPerWave}/wave (${cal.garrisonSustainable ? "sustainable" : "tight"})`)
    ) : null,
    el("div", { class: "dr-col dr-col-live" },
      el("small", {}, "LIVE REALM.JS (STANDARD)"),
      el("b", {}, `${data.live.size} raiders (raid #${data.live.nextRaidNum})`),
      el("span", {}, `Cadence ${data.live.cadenceRange}`),
      el("span", {}, `Wall deterrence -${data.live.wallDeterrencePct}%${data.live.peace ? " · Peace on" : ""}`)
    )
  );

  const benchRows = cal ? el("div", { class: "dr-bench", role: "table", "aria-label": "Defense rating calibration benchmarks" },
    el("div", { class: "dr-brow dr-bhead", role: "row" },
      el("span", { role: "columnheader" }, "Anchor"),
      el("span", { role: "columnheader" }, "Astra trial"),
      el("span", { role: "columnheader" }, "Neon prop."),
      el("span", { role: "columnheader" }, "Target")
    ),
    ...cal.anchors.map((a) => el("div", { class: `dr-brow${a.label === "This town" ? " dr-bcur" : ""}`, role: "row" },
      el("span", { role: "cell" }, el("b", {}, a.label)),
      el("span", { role: "cell" }, `${a.astra.minRaiders}–${a.astra.ceiling} · ${a.astra.cadenceMin}m`),
      el("span", { role: "cell" }, `${a.neon.minRaiders}–${a.neon.ceiling} · ${a.neon.cadenceMin}m`),
      el("span", { role: "cell" }, a.target)
    ))
  ) : null;

  const acts = el("div", { class: "acts" },
    onRefresh ? el("button", { type: "button", class: "act", onclick: onRefresh }, "Refresh reading") : null,
    onClose ? el("button", { type: "button", class: "act go", onclick: onClose }, "Close") : null
  );

  return [
    hero,
    el("h3", {}, "Standing defenses"),
    ...compRows,
    el("h3", {}, "Secondary pull"),
    wealthBox,
    el("h3", {}, "Side-by-side calibration (Proposal)"),
    raidBox,
    ...(benchRows ? [benchRows] : []),
    ...(data.trial ? [el("p",{class:"hint"},data.proposed.recoverySec ?
      "Rebuilding after a wipe · "+Math.ceil(data.proposed.recoverySec/60)+" min protected." :
      "The first raid follows the clock or a defense of 45. Rare attacks reach the ceiling. Trial changes stay in this tab.")] : []),
    acts,
  ];
}

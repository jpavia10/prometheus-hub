/* fort177 D2 — Player-facing Army & Defense Legibility View.
   Read-only projection over live Realm state (R.men, R.queue, R.wallDefense, R.guns,
   R.kit, R.pact, R.lair, R.raid) and computeDefenseRating(R). Zero raid or defense
   constants are changed here; dev-only defenseRatingSheet remains behind isDevMode. */

import { U, TRAINS } from "./realm.js";
import { TYPES } from "./pieces.js";
import { computeDefenseRating } from "./defense-rating.js";

const RECRUIT_MIN = 16;
const RECRUIT_MAX = 49;

const TRAINING_BUILDINGS = Object.keys(TRAINS);

function plural(n, one, many = one + "s") {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

function fmtSec(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem ? `${m}m ${rem}s` : `${m}m`;
}

function fmtMin(min) {
  if (!Number.isFinite(min) || min <= 0) return "Soon";
  if (min < 1) return "Under 1 min";
  if (min < 60) return `~${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const rem = Math.round(min % 60);
  return rem ? `~${h}h ${rem}m` : `~${h}h`;
}

function unitPluralName(u, count) {
  const name = (U[u] && U[u].name) || u;
  if (count === 1) return name;
  if (name.endsWith("man")) return name.slice(0, -3) + "men";
  return name + "s";
}

/**
 * Pure, read-only army & defense snapshot for player legibility.
 * Never mutates R or any simulation constants.
 */
export function computeArmyDefenseView(R) {
  const dr = computeDefenseRating(R);
  const men = Array.isArray(R?.men) ? R.men : [];
  const blocks = R && typeof R.blocks === "function" ? [...R.blocks().values()] : [];
  const works = (R && R.works) || {};
  const liveBlocks = blocks.filter((b) => b && !works[b.id]);

  /* 1. Garrison strength */
  const friendly = men.filter((m) => m && !m.side && m.hp > 0);
  const activeFoes = men.filter((m) => m && m.side === 1 && !m.lair && m.hp > 0).length;
  const heroes = [];
  const unitMap = new Map();
  let totalSoldiers = 0;
  let readySoldiers = 0;
  let woundedSoldiers = 0;
  let inWardCount = 0;
  let onWallCount = 0;
  let patrollingCount = 0;

  for (const m of friendly) {
    const spec = U[m.u] || {};
    const maxHp = Math.max(1, Number(m.max || spec.hp || 100));
    const isHurt = Boolean(m.inn || m.hp < maxHp * 0.9);
    const isHero = Boolean(spec.lord || spec.hero);
    if (isHero) {
      const displayName = spec.lord
        ? "Lord Joseph"
        : (m.u === "captain" && R.foe && R.foe.name ? R.foe.name : spec.name || m.u);
      heroes.push({
        id: m.id,
        unit: m.u,
        name: displayName,
        hp: Math.ceil(m.hp),
        max: Math.ceil(maxHp),
        wounded: isHurt,
        inWard: Boolean(m.inn),
      });
      continue;
    }
    totalSoldiers++;
    if (m.inn) inWardCount++;
    if (isHurt) woundedSoldiers++;
    else readySoldiers++;
    if (m.up) onWallCount++;
    if (m.beat) patrollingCount++;

    const cur = unitMap.get(m.u) || {
      unit: m.u,
      name: spec.name || m.u,
      total: 0,
      ready: 0,
      wounded: 0,
      inWard: 0,
      onWall: 0,
      patrolling: 0,
      ranged: Boolean(spec.shot),
      healer: Boolean(spec.art),
    };
    cur.total++;
    if (isHurt) cur.wounded++;
    else cur.ready++;
    if (m.inn) cur.inWard++;
    if (m.up) cur.onWall++;
    if (m.beat) cur.patrolling++;
    unitMap.set(m.u, cur);
  }

  const units = [...unitMap.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const kitCounts = R?.kit && typeof R.kit.counts === "function" ? R.kit.counts() : null;
  const equipment = {
    known: Boolean(R?.kit?.known || (kitCounts && (kitCounts.armed > 0 || kitCounts.mailed > 0))),
    men: kitCounts ? Number(kitCounts.men || 0) : totalSoldiers,
    armed: kitCounts ? Number(kitCounts.armed || 0) : 0,
    mailed: kitCounts ? Number(kitCounts.mailed || 0) : 0,
  };

  /* 2. Training queue & eligible recruits */
  const queueItems = [];
  const blockById = new Map(liveBlocks.map((b) => [b.id, b]));
  const rawQueue = (R && R.queue) || {};
  for (const [bid, list] of Object.entries(rawQueue)) {
    if (!Array.isArray(list) || !list.length) continue;
    const b = blockById.get(bid);
    const bType = b ? b.type : "barracks";
    const bLabel = (TYPES[bType] && TYPES[bType].label) || "Barracks";
    const lv = b ? (b.level || 1) : 1;
    let cumSec = 0;
    list.forEach((entry, idx) => {
      if (!entry || !entry.u) return;
      const spec = U[entry.u] || {};
      const stepSec = idx === 0
        ? Math.max(0, Number(entry.left) || 0)
        : Math.max(1, Math.round((spec.time || 20) / (1 + 0.25 * (lv - 1))));
      cumSec += stepSec;
      queueItems.push({
        buildingId: bid,
        buildingType: bType,
        buildingLabel: bLabel,
        x: b ? b.x : null,
        y: b ? b.y : null,
        unit: entry.u,
        name: spec.name || entry.u,
        position: idx + 1,
        stepSec: Math.ceil(stepSec),
        etaSec: Math.ceil(cumSec),
        etaText: fmtSec(cumSec),
        active: idx === 0,
      });
    });
  }
  queueItems.sort((a, b) => a.etaSec - b.etaSec || a.position - b.position);

  const trainingFacilities = TRAINING_BUILDINGS.map((t) => {
    const count = liveBlocks.filter((b) => b.type === t).length;
    const queued = queueItems.filter((q) => q.buildingType === t).length;
    return {
      type: t,
      label: (TYPES[t] && TYPES[t].label) || t,
      count,
      queued,
    };
  }).filter((f) => f.count > 0 || f.queued > 0);

  const eligibleRecruits = R?.people && Array.isArray(R.people.L) && typeof R.people.age === "function"
    ? R.people.L.filter((p) => p && !p.m && R.people.age(p) >= RECRUIT_MIN && R.people.age(p) <= RECRUIT_MAX).length
    : null;

  /* 3. Walls, gates & towers coverage */
  let wallDef = null;
  try {
    if (R && typeof R.wallDefense === "function") wallDef = R.wallDefense();
  } catch (_) { wallDef = null; }

  const countType = (t) => liveBlocks.filter((b) => b.type === t).length;
  const walls = countType("wall");
  const palisades = countType("palisade");
  const gates = countType("gate");
  const towers = countType("tower");
  const ballistas = countType("ballista");
  const catapults = countType("catapult");
  const keeps = countType("keep");
  const townhalls = countType("townhall");
  const magetowers = countType("magetower");
  const siegeCount = ballistas + catapults;
  const breachedGates = Number(wallDef?.breachedGates || 0);
  const enclosed = Boolean(wallDef?.enclosed);
  const activeGuns = Array.isArray(R?.guns) ? R.guns.length : (towers + siegeCount);

  let perimeterStatus = "exposed";
  let perimeterLabel = "Open perimeter";
  let perimeterDetail = "";
  if (enclosed && breachedGates === 0) {
    perimeterStatus = "strong";
    perimeterLabel = "Enclosed";
    perimeterDetail = `${plural(walls + palisades, "wall tile")} and ${plural(gates, "gate")} seal the fort${towers + siegeCount ? ` with ${plural(towers + siegeCount, "tower & engine", "towers & engines")} covering approaches` : ""}.`;
  } else if (enclosed && breachedGates > 0) {
    perimeterStatus = "partial";
    perimeterLabel = `${plural(breachedGates, "breached gate")}`;
    perimeterDetail = `The perimeter is walled, but ${plural(breachedGates, "gate is", "gates are")} breached — raiders can push straight through until repaired.`;
  } else if (walls + palisades > 0 || towers + siegeCount > 0 || keeps > 0) {
    perimeterStatus = "partial";
    perimeterLabel = "Partial cover";
    perimeterDetail = `${plural(walls + palisades, "wall tile")} and ${plural(towers + siegeCount, "tower & engine", "towers & engines")} stand, but the ring is not yet closed.`;
  } else {
    perimeterStatus = "exposed";
    perimeterLabel = "Unfortified";
    perimeterDetail = "No walls or defensive towers are standing yet — raiders have a clear path to your stores.";
  }

  const fortifications = {
    enclosed,
    walls,
    palisades,
    gates,
    breachedGates,
    towers,
    ballistas,
    catapults,
    siegeCount,
    activeGuns,
    keeps,
    townhalls,
    magetowers,
    status: perimeterStatus,
    label: perimeterLabel,
    detail: perimeterDetail,
  };

  /* 4. Plain-words raid outlook (translating computeDefenseRating without leaking dev tuning jargon) */
  const peaceOn = Boolean(R?.peace);
  const truceActive = Boolean(R?.pact && typeof R.pact.still === "function" && R.pact.still());
  const lairActive = Boolean(R?.lair && R.lair.on);
  const raidObj = R?.raid || null;
  const rawEtaSec = raidObj && Number.isFinite(raidObj.at) && raidObj.at > 0
    ? Math.max(0, raidObj.at - (R.t || 0))
    : (Number.isFinite(dr?.live?.nextRaidInSec) && dr.live.nextRaidInSec > 0 ? dr.live.nextRaidInSec : null);
  const nextRaidMin = rawEtaSec != null ? rawEtaSec / 60 : null;
  const expectedRaiders = Math.max(1, Math.round(((dr?.proposed?.minRaiders || 2) + (dr?.proposed?.ceiling || dr?.live?.size || 3)) / 2));
  const tierLabel = dr?.tierBand || "Fortified";
  const wealthPull = Math.round(dr?.wealthPull || 0);
  const defScore = Math.round(dr?.defenseScore || 0);

  let raidState = "watching";
  let raidTone = "ok";
  let raidHeadline = "";
  let raidImplication = "";
  let raidAdvice = "";

  if (activeFoes > 0) {
    raidState = "active";
    raidTone = "bad";
    raidHeadline = `Raid underway · ${plural(activeFoes, "raider")} on the field`;
    raidImplication = readySoldiers >= activeFoes
      ? `You have ${plural(readySoldiers, "ready soldier")} to meet ${plural(activeFoes, "raider")}.`
      : `Only ${plural(readySoldiers, "ready soldier")} stand against ${plural(activeFoes, "raider")} — rally heroes and tower fire.`;
    raidAdvice = "Open Army mode to rally soldiers onto the raiders or behind walls.";
  } else if (peaceOn) {
    raidState = "peace";
    raidTone = "ok";
    raidHeadline = "Raiders are turned off";
    raidImplication = "Your town will not be raided while Raiders are switched off in Your stores.";
    raidAdvice = "You can still train guards and build walls at your own pace.";
  } else if (truceActive) {
    raidState = "truce";
    raidTone = "ok";
    raidHeadline = "Truce with the neighboring camp";
    raidImplication = "The camp is at peace with your fort; no raids will launch while trust holds.";
    raidAdvice = "Keep sending what the camp needs or maintain your garrison in case peace breaks.";
  } else {
    const strengthRatio = expectedRaiders > 0 ? (readySoldiers + heroes.length * 1.5 + (enclosed ? 3 : 0) + (towers + siegeCount) * 1.5) / expectedRaiders : 2;
    const wealthNote = wealthPull >= 35
      ? "Full stores and treasure are drawing heavier raiding parties."
      : wealthPull >= 15
        ? "Growing stores add a moderate draw for raiders."
        : "Modest stores keep raid attraction low.";

    if (totalSoldiers === 0 && !enclosed && towers + siegeCount === 0) {
      raidTone = "bad";
      raidHeadline = `Exposed · ~${expectedRaiders || 3} raiders expected`;
      raidImplication = `With no trained soldiers or walls, the next raid (~${expectedRaiders || 3} raiders, ${fmtMin(nextRaidMin)}) will reach your stores unopposed. ${wealthNote}`;
      raidAdvice = trainingFacilities.length
        ? "Train guards at your barracks right away and start closing a palisade or stone wall."
        : "Build a barracks to train guards, and ring your town with a palisade or wall.";
    } else if (breachedGates > 0 || strengthRatio < 0.85) {
      raidTone = "warn";
      raidHeadline = `Under-defended · ~${expectedRaiders} raiders expected`;
      raidImplication = `Defense posture (${tierLabel}) is stretched against an expected party of ~${expectedRaiders} raiders (${fmtMin(nextRaidMin)}). ${wealthNote}`;
      raidAdvice = breachedGates > 0
        ? `Repair ${plural(breachedGates, "breached gate")} first, then train additional soldiers.`
        : woundedSoldiers > 0
          ? `Send ${plural(woundedSoldiers, "wounded soldier")} to the healer and train reinforcements.`
          : "Train more soldiers or add towers to tip the next raid in your favor.";
    } else {
      raidTone = "ok";
      raidHeadline = `Well-defended · ~${expectedRaiders} raiders expected`;
      raidImplication = `Your garrison (${plural(readySoldiers, "ready soldier")}${heroes.length ? ` + ${plural(heroes.length, "hero", "heroes")}` : ""}) and ${enclosed ? "enclosed fortifications" : "defenses"} should hold against ~${expectedRaiders} raiders (${fmtMin(nextRaidMin)}). ${wealthNote}`;
      raidAdvice = !enclosed
        ? "Closing the remaining wall perimeter will further reduce casualties."
        : woundedSoldiers > 0
          ? `${plural(woundedSoldiers, "soldier is", "soldiers are")} recovering — keep a healer's house staffed.`
          : patrollingCount === 0 && totalSoldiers > 0
            ? "Consider setting a perimeter patrol so guards intercept raiders earlier."
            : "Defense posture is solid; keep weapons and armor stocked at the smithy.";
    }
  }

  return {
    garrison: {
      totalSoldiers,
      readySoldiers,
      woundedSoldiers,
      inWardCount,
      onWallCount,
      patrollingCount,
      heroes,
      units,
      equipment,
    },
    training: {
      queue: queueItems,
      totalQueued: queueItems.length,
      facilities: trainingFacilities,
      eligibleRecruits,
    },
    fortifications,
    outlook: {
      state: raidState,
      tone: raidTone,
      headline: raidHeadline,
      implication: raidImplication,
      advice: raidAdvice,
      tier: tierLabel,
      defenseRating: defScore,
      wealthPull,
      expectedRaiders,
      nextRaidMin: nextRaidMin != null ? Math.round(nextRaidMin * 10) / 10 : null,
      nextRaidText: peaceOn ? "Off" : truceActive ? "Truce" : activeFoes > 0 ? "Now" : fmtMin(nextRaidMin),
      lairActive,
      activeFoes,
    },
  };
}

/**
 * Phone-first Army & Defense sheet renderer.
 */
export function renderArmyDefenseSheet(el, data, { onGoTo = null, onOpenArmy = null, onRefresh = null } = {}) {
  const { garrison, training, fortifications, outlook } = data;

  const kpis = el("div", { class: "av-kpis", "data-section": "kpis" },
    el("div", { class: `av-kpi${garrison.readySoldiers === 0 ? " is-warn" : ""}` },
      el("small", {}, "Garrison"),
      el("b", {}, `${garrison.readySoldiers}/${garrison.totalSoldiers}`),
      el("em", {}, garrison.woundedSoldiers ? `${garrison.woundedSoldiers} wounded` : garrison.heroes.length ? `+${garrison.heroes.length} hero${garrison.heroes.length === 1 ? "" : "es"}` : "Ready")
    ),
    el("div", { class: `av-kpi${fortifications.status === "exposed" ? " is-bad" : fortifications.status === "partial" ? " is-warn" : " is-ok"}` },
      el("small", {}, "Perimeter"),
      el("b", {}, fortifications.label),
      el("em", {}, `${fortifications.walls + fortifications.palisades} walls · ${fortifications.towers + fortifications.siegeCount} towers`)
    ),
    el("div", { class: `av-kpi is-${outlook.tone}` },
      el("small", {}, "Next raid"),
      el("b", {}, outlook.nextRaidText),
      el("em", {}, outlook.state === "peace" || outlook.state === "truce" ? outlook.tier : `~${outlook.expectedRaiders} raiders`)
    )
  );

  const outlookCard = el("div", { class: `av-outlook tone-${outlook.tone}`, role: "status", "data-section": "outlook" },
    el("div", { class: "av-outlook-head" },
      el("b", {}, outlook.headline),
      el("span", { class: "av-pill" }, outlook.tier)
    ),
    el("p", { class: "av-body" }, outlook.implication),
    el("p", { class: "av-tip" }, outlook.advice)
  );

  /* Garrison section */
  const unitRows = garrison.units.length
    ? garrison.units.map((u) => {
        const badges = [];
        if (u.ready > 0) badges.push(`${u.ready} ready`);
        if (u.wounded > 0) badges.push(`${u.wounded} hurt${u.inWard ? ` (${u.inWard} ward)` : ""}`);
        if (u.onWall > 0) badges.push(`${u.onWall} on wall`);
        if (u.patrolling > 0) badges.push(`${u.patrolling} patrol`);
        return el("div", { class: "av-row", "data-unit": u.unit },
          el("div", { class: "av-row-main" },
            el("b", {}, `${u.total} ${unitPluralName(u.unit, u.total)}`),
            el("small", {}, badges.join(" · "))
          ),
          el("span", { class: `av-tag${u.wounded > 0 ? " warn" : ""}` }, u.ranged ? "Ranged" : u.healer ? "Healer" : "Melee")
        );
      })
    : [el("p", { class: "av-empty" }, "No trained soldiers serving yet. Tap a barracks, archery range, or stable to train troops.")];

  const heroLine = garrison.heroes.length
    ? el("p", { class: "av-subline", "data-heroes": "1" },
        `Heroes on the field: ${garrison.heroes.map((h) => `${h.name} (${h.hp}/${h.max} HP${h.inWard ? ", ward" : ""})`).join(", ")}.`)
    : null;

  const gearLine = garrison.equipment.known && garrison.equipment.men > 0
    ? el("p", { class: "av-subline", "data-equipment": "1" },
        `Smithy gear: ${garrison.equipment.armed} of ${garrison.equipment.men} armed · ${garrison.equipment.mailed} of ${garrison.equipment.men} armored.`)
    : null;

  const garrisonSection = el("div", { class: "av-sec", "data-section": "garrison" },
    el("h3", {}, "Garrison strength"),
    el("div", { class: "av-list" }, ...unitRows),
    heroLine,
    gearLine
  );

  /* Training queue section */
  const queueRows = training.queue.length
    ? training.queue.map((q) =>
        el("div", { class: `av-row${q.active ? " is-active" : ""}`, "data-queue-unit": q.unit },
          el("div", { class: "av-row-main" },
            el("b", {}, q.name),
            el("small", {}, `${q.buildingLabel} · #${q.position} in queue`)
          ),
          el("div", { class: "av-row-right" },
            el("span", { class: "av-eta" }, q.etaText),
            onGoTo && q.x != null ? el("button", { type: "button", class: "av-go", onclick: () => onGoTo(q.x, q.y) }, "See") : null
          )
        )
      )
    : [el("p", { class: "av-empty" }, training.facilities.length
        ? "Training queues are idle across your military buildings."
        : "No barracks, archery range, or stable built yet.")];

  const recruitNote = training.eligibleRecruits !== null
    ? el("p", { class: "av-subline", "data-recruits": String(training.eligibleRecruits) },
        `Eligible recruits (ages ${RECRUIT_MIN}–${RECRUIT_MAX}): ${training.eligibleRecruits.toLocaleString("en-US")}.`)
    : null;

  const trainingSection = el("div", { class: "av-sec", "data-section": "training" },
    el("h3", {}, `Training queue${training.totalQueued ? ` (${training.totalQueued})` : ""}`),
    el("div", { class: "av-list" }, ...queueRows),
    recruitNote
  );

  /* Fortifications & coverage section */
  const fortCells = [
    ["Stone walls", fortifications.walls],
    ["Palisades", fortifications.palisades],
    ["Gates", fortifications.gates],
    ["Breached gates", fortifications.breachedGates, fortifications.breachedGates > 0 ? "bad" : ""],
    ["Watchtowers", fortifications.towers],
    ["Siege engines", fortifications.siegeCount],
    ["Keep / Town Hall", fortifications.keeps + fortifications.townhalls],
    ["Mage towers", fortifications.magetowers],
  ];

  const fortSection = el("div", { class: "av-sec", "data-section": "fortifications" },
    el("h3", {}, "Walls & tower coverage"),
    el("p", { class: "av-body" }, fortifications.detail),
    el("div", { class: "av-grid" },
      ...fortCells.map(([label, val, tone]) =>
        el("div", { class: `av-cell${tone ? ` is-${tone}` : ""}` },
          el("span", {}, label),
          el("b", {}, Number(val || 0).toLocaleString("en-US"))
        )
      )
    )
  );

  const actions = el("div", { class: "acts av-acts" },
    onOpenArmy ? el("button", { type: "button", class: "act go", onclick: onOpenArmy }, "Command army") : null,
    onRefresh ? el("button", { type: "button", class: "act", onclick: onRefresh }, "Refresh") : null
  );

  return [kpis, outlookCard, garrisonSection, trainingSection, fortSection, actions];
}

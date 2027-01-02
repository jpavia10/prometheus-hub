/* fort177 D3 — Player-facing Treasury Legibility View.
   Read-only projection over live Realm state (R.res.gold, R.cap.gold, R.rate.gold,
   MAKES gold earners, R.comforts, R.finery, R.foe, and R.books recent flows).
   Zero economy, price, or wage constants are changed. */

import { MAKES, HOLDS } from "./realm.js";
import { TYPES } from "./pieces.js";
import { DAY } from "./hours.js";
import { getProvisional } from "./provisional-config.js";

export const DAY_MIN = DAY / 60; /* 25 real minutes per game day, matching ledger.js */

/* Payday in a sentence, for the notice. It used to be taken without a word (Sebastian, 31 Dec 2026: "gold drained silently") */
export function paydaySay(e) {
  const paid = Math.round(e.wagesPaid || 0), back = Math.round(e.backToTreasury || 0), owed = Math.round(e.cycleUnpaid || 0), many = e.people === 1 ? "one person" : `${e.people} people`;
  if (owed > 0) return `Payday: ${paid ? `${fmtGold(paid)} gold paid, but ${fmtGold(owed)} is still owed` : `no gold for wages. You owe ${fmtGold(owed)}`}, and people are unhappy about it.`;
  return paid > 0 ? `Payday: ${fmtGold(paid)} gold in wages for ${many}${back > 0 ? `, ${fmtGold(back)} back in rent and tax` : ""}.` : "";
}

const MORE = (l) => 1 + 0.55 * (Math.max(1, l || 1) - 1);
const grown = (s) => 1 + 0.28 * (Math.max(1, s || 1) - 1);
const bulk = (b) => {
  if (!b || !b.foot) return 1;
  const w = b.foot[2] || 1, d = b.foot[3] || 1;
  return Math.max(1, Math.min(4, Math.sqrt(w * d)));
};

function fmtGold(n) {
  return Math.round(Number(n) || 0).toLocaleString("en-US");
}

function fmtSignedRate(v, unit = "/min") {
  const n = Number(v) || 0;
  if (Math.abs(n) < 0.05) return `0${unit}`;
  const sign = n > 0 ? "+" : "−";
  const abs = Math.abs(n);
  const txt = abs < 10 ? abs.toFixed(1) : Math.round(abs).toLocaleString("en-US");
  return `${sign}${txt}${unit}`;
}

function fmtDays(d) {
  if (!Number.isFinite(d) || d < 0) return "—";
  if (d < 0.1) return "<0.1d";
  if (d < 10) return `${d.toFixed(1)}d`;
  return `${Math.round(d)}d`;
}

/**
 * Pure, read-only treasury & cashflow projection.
 * Never mutates R or any simulation constants.
 */
export function computeTreasuryView(R) {
  const res = (R && R.res) || {};
  const capObj = (R && R.cap) || {};
  const gold = Math.max(0, Math.floor(Number(res.gold) || 0));
  const cap = Math.max(0, Math.floor(Number(capObj.gold) || 0));
  const pct = cap > 0 ? Math.min(100, Math.round((gold / cap) * 100)) : 0;
  const atCap = cap > 0 && gold >= cap;
  const nearCap = !atCap && cap > 0 && gold >= cap * 0.8;

  const blocks = R && typeof R.blocks === "function" ? [...R.blocks().values()] : [];
  const works = (R && R.works) || {};
  const stopped = (R && R.stopped) || {};
  const liveBlocks = blocks.filter((b) => b && !works[b.id]);

  const workMult = Number.isFinite(R?.work) ? Math.max(0, R.work) : 1;
  const joyMult = Number.isFinite(R?.joy) ? Math.max(0, R.joy) : 1;
  const hungryMult = R?.hungry ? 0.5 : 1;
  const effMult = workMult * joyMult * hungryMult;

  const hasMarketStock = Boolean(
    R?.free ||
    (Number(res.wood) || 0) + (Number(res.stone) || 0) + (Number(res.food) || 0) + (Number(res.iron) || 0) > 0
  );

  /* 1. Recurring gold income by building type (mirroring realm.js census) */
  const incomeMap = new Map();
  let buildingGoldPerMin = 0;
  for (const b of liveBlocks) {
    const m = MAKES[b.type];
    if (!m || !m.gold) continue;
    const isPaused = Boolean(stopped[b.id] || (R?.fires && typeof R.fires.shut === "function" && R.fires.shut(b.id)));
    const blockedMarket = b.type === "market" && !hasMarketStock;
    const k = MORE(b.level || 1) * grown(bulk(b));
    const clerkMult = R?.finery && typeof R.finery.clerks === "function" ? R.finery.clerks(b.type) : 1;
    const perMin = (isPaused || blockedMarket) ? 0 : m.gold * k * clerkMult * effMult;
    buildingGoldPerMin += perMin;

    const cur = incomeMap.get(b.type) || {
      key: b.type,
      label: (TYPES[b.type] && TYPES[b.type].label) || b.type,
      count: 0,
      pausedCount: 0,
      perMin: 0,
      note: blockedMarket ? "Waiting on goods in stores" : "",
    };
    cur.count++;
    if (isPaused) cur.pausedCount++;
    cur.perMin += perMin;
    if (blockedMarket && !cur.note) cur.note = "Waiting on goods in stores";
    incomeMap.set(b.type, cur);
  }

  /* 2. Comforts / leisure gold activity (tavern, Red Lantern, gaming house) */
  const K = R?.comforts;
  const leisureNotes = [];
  if (K) {
    if (K.drink > 0 && R?.has?.tavern) leisureNotes.push("Tavern evenings");
    if (K.night > 0 && R?.has?.redlantern) leisureNotes.push("The Red Lantern");
    if (K.dice > 0 && R?.has?.gaming) leisureNotes.push("Dice & cards");
  }

  /* 3. Recent realized inflows & outflows from R.books */
  const recentRaw = R?.books && typeof R.books.told === "function" ? R.books.told("gold", 8) : [];
  const recentMinutes = R?.books && typeof R.books.minutes === "function" ? Math.max(1, R.books.minutes()) : 5;
  const recentInflows = [];
  const recentOutflows = [];
  let recentInTotal = 0;
  let recentOutTotal = 0;
  for (const [label, delta] of recentRaw) {
    const val = Math.round(Number(delta) || 0);
    if (!val) continue;
    if (val > 0) {
      recentInTotal += val;
      recentInflows.push({ label, delta: val, perMin: Math.round((val / recentMinutes) * 10) / 10 });
    } else {
      recentOutTotal += Math.abs(val);
      recentOutflows.push({ label, delta: val, amount: Math.abs(val), perMin: Math.round((Math.abs(val) / recentMinutes) * 10) / 10 });
    }
  }

  /* 4. Recurring upkeep & wages */
  const upkeepSources = [];
  const hasCaptain = Boolean(
    (R?.foe && R.foe.sworn) ||
    (Array.isArray(R?.men) && R.men.some((m) => m && !m.side && m.hp > 0 && m.u === "captain"))
  );
  if (hasCaptain) {
    const capBook = recentOutflows.find((o) => /captain/i.test(o.label));
    const estPerMin = capBook ? capBook.perMin : 0;
    upkeepSources.push({
      key: "captain",
      label: "Captain's wage",
      perMin: estPerMin,
      perDay: Math.round(estPerMin * DAY_MIN),
      note: estPerMin > 0 ? `Recent rate from ledger (${recentMinutes}m window)` : "Paid periodically while the captain serves",
    });
  }
  /* the wages of everyone with work, paid out of this treasury every few days (deep-economy-research.js) */
  const eco = R?.deepEconomy;
  if (eco && eco.workers && eco.workers.size > 0) {
    const every = getProvisional("economy.payday_interval_days"), last = eco.paydayHistory && eco.paydayHistory.at(-1);
    const due = [...eco.workers.values()].reduce((n, w) => n + w.wagePerCycle + w.arrears, 0), left = Math.max(1, (eco.lastPaydayDay || 0) + every - Math.floor((R.t || 0) / 60));
    const cost = last ? last.cyclePaid - last.cycleRents - last.cycleTaxes : due;
    upkeepSources.push({
      key: "wages",
      label: "Wages",
      perMin: Math.round((cost / every) * 10) / 10,
      perDay: Math.round((cost / every) * DAY_MIN),
      note: `${fmtGold(due)} gold for ${eco.workers.size} ${eco.workers.size === 1 ? "person" : "people"}, next in ${left} min`,
    });
  }
  const hasSeraiGuests = Boolean(R?.traders && typeof R.traders.here === "function" && R.traders.here().length > 0);
  if (hasSeraiGuests) {
    upkeepSources.push({
      key: "guests",
      label: "Visiting traders (Serai)",
      perMin: 0,
      perDay: 0,
      note: "Food & hospitality while guests stay",
    });
  }

  const incomeSources = [...incomeMap.values()]
    .map((s) => ({
      ...s,
      perMin: Math.round(s.perMin * 10) / 10,
      perDay: Math.round(s.perMin * DAY_MIN),
    }))
    .sort((a, b) => b.perMin - a.perMin || a.label.localeCompare(b.label));

  const grossIncomePerMin = Math.round(buildingGoldPerMin * 10) / 10;
  const recentDrainPerMin = Math.round((recentOutTotal / recentMinutes) * 10) / 10;
  const liveRateGold = R?.rate && Number.isFinite(R.rate.gold) ? Number(R.rate.gold) : null;
  /* R.rate knows what buildings bring in, not what payday takes out: "Steady" stood here while the wages emptied the chest */ const wages = upkeepSources.find((u) => u.key === "wages")?.perMin || 0;
  const netPerMin = Math.round((liveRateGold !== null ? liveRateGold - wages : (buildingGoldPerMin - recentDrainPerMin)) * 10) / 10;
  const netPerDay = Math.round(netPerMin * DAY_MIN);

  /* 5. Projected balance by day (Day 1, Day 3, Day 7) */
  const horizons = [1, 3, 7].map((day) => {
    const raw = Math.round(gold + netPerDay * day);
    const hitsCap = cap > 0 && raw >= cap;
    const hitsZero = raw <= 0;
    const balance = Math.max(0, cap > 0 ? Math.min(cap, raw) : raw);
    const overflow = hitsCap ? Math.max(0, raw - cap) : 0;
    return {
      day,
      label: `Day ${day}`,
      balance,
      uncapped: raw,
      delta: balance - gold,
      hitsCap,
      hitsZero,
      overflow,
      tag: hitsZero ? "Empty" : hitsCap ? "At cap" : netPerDay > 0 ? "Growing" : netPerDay < 0 ? "Falling" : "Steady",
    };
  });

  /* 6. Runway or days-to-cap verdict */
  let daysToEmpty = Infinity;
  let daysToCap = Infinity;
  let tone = "ok";
  let headline = "";
  let detail = "";
  let advice = "";

  if (atCap && netPerMin > 0.05) {
    tone = "warn";
    headline = `Vaults full · ~${fmtGold(netPerDay)}/day lost`;
    detail = `Gold is at cap (${fmtGold(gold)} / ${fmtGold(cap)}). Ongoing income of ${fmtSignedRate(netPerMin)} spills over until you spend or expand storage.`;
    advice = "Spend coin on trades or upgrades, or build/upgrade a bank to raise vault capacity.";
  } else if (netPerMin < -0.05) {
    daysToEmpty = gold / Math.max(0.1, -netPerDay);
    tone = daysToEmpty <= 2 ? "bad" : "warn";
    headline = `Net drain · ~${fmtDays(daysToEmpty)} runway`;
    detail = `At ${fmtSignedRate(netPerMin)} (${fmtSignedRate(netPerDay, "/day")}), ${fmtGold(gold)} gold will last about ${fmtDays(daysToEmpty)}.`;
    advice = "Pause non-essential spending or build a market, inn, or bank to restore positive cashflow.";
  } else if (netPerMin > 0.05) {
    if (cap > 0 && gold < cap) daysToCap = (cap - gold) / Math.max(0.1, netPerDay);
    tone = nearCap ? "warn" : "ok";
    headline = Number.isFinite(daysToCap) && daysToCap <= 7
      ? `Surplus · vaults fill in ~${fmtDays(daysToCap)}`
      : `Surplus · ${fmtSignedRate(netPerDay, "/day")}`;
    detail = `Treasury is growing at ${fmtSignedRate(netPerMin)} (${fmtSignedRate(netPerDay, "/day")}), currently at ${pct}% of your ${fmtGold(cap)} cap.`;
    advice = nearCap
      ? "Approaching vault cap — build or upgrade a bank, or invest coin in market goods."
      : "Healthy surplus. You can fund training, caravans, or upgrades steadily.";
  } else {
    tone = gold === 0 ? "warn" : "ok";
    headline = gold === 0 ? "Treasury empty · no coin income" : "Treasury steady · 0/min net";
    detail = `Holding ${fmtGold(gold)} of ${fmtGold(cap)} gold with no net inflow right now.`;
    advice = incomeSources.length
      ? "Check whether markets have goods to trade or if earning buildings are paused."
      : "Build a market, tavern, inn, or bank to establish steady coin income.";
  }

  /* 7. Early income explanation, food/gold decline path & payday ledger (PR #42) */
  const isEarlyPhase = incomeSources.length === 0;
  const earlyIncome = {
    isEarlyPhase,
    explanation: isEarlyPhase
      ? "Founding camp has no passive gold buildings yet. Coin comes from building a Market (stocked with goods), Tavern, Inn, or Bank, or trading surplus wood, stone, or food with visiting merchants."
      : `Standing coin income active from ${incomeSources.length} ${incomeSources.length === 1 ? "source" : "sources"} (${fmtSignedRate(grossIncomePerMin)} gross).`,
    nextSteps: isEarlyPhase
      ? [
          "Build a Market once stores hold wood, stone, food, or iron",
          "Build a Tavern or Inn for evening coin",
          "Sell surplus timber, stone, or food to visiting traders",
        ]
      : [],
  };

  const food = Math.max(0, Math.floor(Number(res.food) || 0));
  const foodCap = Math.max(0, Math.floor(Number(capObj.food) || 0));
  const foodNetPerMin = R?.rate && Number.isFinite(R.rate.food)
    ? Math.round(Number(R.rate.food) * 10) / 10
    : 0;
  const foodNetPerDay = Math.round(foodNetPerMin * DAY_MIN);
  const foodDaysToEmpty = foodNetPerMin < -0.05
    ? Math.round((food / Math.max(0.1, -foodNetPerDay)) * 10) / 10
    : Infinity;
  const arrearsTotal = eco ? Math.max(0, Math.round(Number(eco.totals?.wagesArrears) || 0)) : 0;
  const foodDeclining = foodNetPerMin < -0.05 || Boolean(R?.hungry);
  const goldDeclining = netPerMin < -0.05 || arrearsTotal > 0;
  const declineSteps = [];
  if (foodDeclining) {
    declineSteps.push(
      R?.hungry || food === 0
        ? "Food exhausted — hunger halves work speed. Build a farm, fishery, or hunter and pause growth."
        : `Food draining (${fmtSignedRate(foodNetPerDay, "/day")}, ~${fmtDays(foodDaysToEmpty)} runway): expand food production before stores run dry.`
    );
  }
  if (netPerMin < -0.05) {
    declineSteps.push(
      `Gold draining (${fmtSignedRate(netPerDay, "/day")}, ~${fmtDays(daysToEmpty)} runway): build a Market or Tavern, or pause non-essential spending.`
    );
  }
  if (arrearsTotal > 0) {
    declineSteps.push(
      `Wage arrears (${fmtGold(arrearsTotal)}g owed): restoring treasury coin clears arrears on the next payday and lifts the morale penalty.`
    );
  }
  const declineSeverity =
    (foodDeclining && (food === 0 || Boolean(R?.hungry) || (Number.isFinite(foodDaysToEmpty) && foodDaysToEmpty <= 1.5))) ||
    (goldDeclining && (gold === 0 || (Number.isFinite(daysToEmpty) && daysToEmpty <= 1.5)))
      ? "bad"
      : (foodDeclining || goldDeclining ? "warn" : "ok");
  const declinePath = {
    severity: declineSeverity,
    food,
    foodCap,
    foodNetPerMin,
    foodNetPerDay,
    foodDaysToEmpty,
    foodDeclining,
    gold,
    goldNetPerMin: netPerMin,
    goldNetPerDay: netPerDay,
    goldDaysToEmpty: Number.isFinite(daysToEmpty) ? Math.round(daysToEmpty * 10) / 10 : Infinity,
    goldDeclining,
    arrearsTotal,
    steps: declineSteps,
  };

  const paydayInterval = getProvisional("economy.payday_interval_days");
  const rawHistory = eco && Array.isArray(eco.paydayHistory) ? eco.paydayHistory : [];
  const paydayEntries = rawHistory.slice(-5).reverse().map((rec) => {
    const paid = Math.round(Number(rec.cyclePaid) || 0);
    const returned = Math.round((Number(rec.cycleRents) || 0) + (Number(rec.cycleTaxes) || 0));
    const unpaid = Math.round(Number(rec.cycleUnpaid) || 0);
    const arrearsCleared = Math.round(Number(rec.arrearsCleared) || 0);
    const arrearsAfter = Math.round(Number(rec.arrearsTotal) || 0);
    return {
      day: Number(rec.day) || 0,
      paid,
      returned,
      netOut: paid - returned,
      unpaid,
      arrearsCleared,
      arrearsAfter,
      workersPaid: Array.isArray(rec.paymasterStops) ? rec.paymasterStops.length : 0,
      workersUnpaid: Array.isArray(rec.unpaidWorkers) ? rec.unpaidWorkers.length : 0,
    };
  });
  const nextPaydayInMin = eco && eco.workers && eco.workers.size > 0
    ? Math.max(1, (eco.lastPaydayDay || 0) + paydayInterval - Math.floor((R?.t || 0) / 60))
    : null;
  const paydayLedger = {
    entries: paydayEntries,
    arrearsTotal,
    moralePenalty: eco ? Number(eco.moralePenalty) || 0 : 0,
    researchSpeedMultiplier: eco ? Number(eco.researchSpeedMultiplier ?? 1) : 1,
    specialistDepartureRisk: Boolean(eco?.specialistDepartureRisk),
    nextPaydayInMin,
    circulationNote: arrearsTotal > 0
      ? `${fmtGold(arrearsTotal)}g in unpaid wages owed. Wages paid return partly via household rent & tax; clearing arrears restores morale.`
      : "Wages paid to households circulate back to the treasury through rent and tax.",
  };

  /* 8. Vault buildings & precious wares summary */
  const vaultTypes = Object.keys(HOLDS).filter((t) => HOLDS[t] && HOLDS[t].gold);
  const vaults = vaultTypes
    .map((t) => ({ type: t, label: (TYPES[t] && TYPES[t].label) || t, count: liveBlocks.filter((b) => b.type === t).length }))
    .filter((v) => v.count > 0);
  const precious = {
    silver: Math.floor(Number(res.silver) || 0),
    jewels: Math.floor(Number(res.jewels) || 0),
  };

  return {
    gold,
    cap,
    pct,
    atCap,
    nearCap,
    netPerMin,
    netPerDay,
    grossIncomePerMin,
    grossIncomePerDay: Math.round(grossIncomePerMin * DAY_MIN),
    recentMinutes,
    recentInTotal,
    recentOutTotal,
    recentDrainPerMin,
    daysToEmpty: Number.isFinite(daysToEmpty) ? Math.round(daysToEmpty * 10) / 10 : Infinity,
    daysToCap: Number.isFinite(daysToCap) ? Math.round(daysToCap * 10) / 10 : Infinity,
    tone,
    headline,
    detail,
    advice,
    horizons,
    incomeSources,
    leisureNotes,
    upkeepSources,
    recentInflows,
    recentOutflows,
    earlyIncome,
    declinePath,
    paydayLedger,
    vaults,
    precious,
  };
}

/**
 * Phone-first Treasury sheet renderer.
 */
export function renderTreasurySheet(el, data, { onOpenTrade = null, onRefresh = null } = {}) {
  const kpis = el("div", { class: "tr-kpis", "data-section": "kpis" },
    el("div", { class: `tr-kpi${data.atCap ? " is-warn" : ""}` },
      el("small", {}, "Gold on hand"),
      el("b", {}, fmtGold(data.gold)),
      el("em", {}, data.cap ? `of ${fmtGold(data.cap)} (${data.pct}%)` : "No cap")
    ),
    el("div", { class: `tr-kpi${data.netPerMin > 0.05 ? " is-ok" : data.netPerMin < -0.05 ? " is-bad" : ""}` },
      el("small", {}, "Net / min"),
      el("b", {}, fmtSignedRate(data.netPerMin, "")),
      el("em", {}, "coin per minute")
    ),
    el("div", { class: `tr-kpi${data.netPerDay > 0 ? " is-ok" : data.netPerDay < 0 ? " is-bad" : ""}` },
      el("small", {}, "Net / day"),
      el("b", {}, fmtSignedRate(data.netPerDay, "")),
      el("em", {}, `${DAY_MIN}m game day`)
    )
  );

  const barFill = el("i");
  barFill.style.width = `${data.pct}%`;
  const outlookCard = el("div", { class: `tr-outlook tone-${data.tone}`, role: "status", "data-section": "outlook" },
    el("div", { class: "tr-outlook-head" },
      el("b", {}, data.headline),
      el("span", { class: "tr-pill" }, `${data.pct}% full`)
    ),
    el("div", { class: `tr-bar${data.atCap || data.nearCap ? " warn" : ""}` }, barFill),
    el("p", { class: "tr-body" }, data.detail),
    el("p", { class: "tr-tip" }, data.advice)
  );

  /* Projected balance by day */
  const forecastSection = el("div", { class: "tr-sec", "data-section": "forecast" },
    el("h3", {}, "Projected balance by day"),
    el("div", { class: "tr-days" },
      ...data.horizons.map((h) =>
        el("div", { class: `tr-day${h.hitsZero ? " is-bad" : h.hitsCap ? " is-warn" : ""}`, "data-day": String(h.day) },
          el("small", {}, h.label),
          el("b", {}, `${fmtGold(h.balance)}g`),
          el("em", {}, h.hitsCap && h.overflow > 0 ? `Cap (+${fmtGold(h.overflow)} lost)` : h.tag)
        )
      )
    )
  );

  /* Income sources */
  const incomeRows = data.incomeSources.length
    ? data.incomeSources.map((s) =>
        el("div", { class: "tr-row", "data-income": s.key },
          el("div", { class: "tr-row-main" },
            el("b", {}, `${s.count > 1 ? `${s.count} × ` : ""}${s.label}`),
            el("small", {}, s.pausedCount ? `${s.pausedCount} paused` : s.note || `${fmtSignedRate(s.perDay, "/day")}`)
          ),
          el("span", { class: `tr-val${s.perMin > 0 ? " up" : ""}` }, fmtSignedRate(s.perMin))
        )
      )
    : [
        el("p", { class: "tr-empty", "data-early-income": "1" }, data.earlyIncome?.explanation || "No standing gold-earning buildings yet (market, inn, tavern, theater, or bank)."),
      ];

  const recentInBlock = data.recentInflows.length
    ? el("div", { class: "tr-subblock", "data-recent-in": "1" },
        el("span", { class: "tr-subh" }, `Recent inflows (last ${data.recentMinutes}m)`),
        el("div", { class: "tr-chips" },
          ...data.recentInflows.map((q) => el("span", { class: "tr-chip up" }, `+${fmtGold(q.delta)} ${q.label}`))
        )
      )
    : null;

  const leisureNote = data.leisureNotes.length
    ? el("p", { class: "tr-subline" }, `Evening coin also active from: ${data.leisureNotes.join(", ")}.`)
    : null;

  const incomeSection = el("div", { class: "tr-sec", "data-section": "income" },
    el("h3", {}, "Income by source"),
    el("div", { class: "tr-list" }, ...incomeRows),
    leisureNote,
    recentInBlock
  );

  /* Upkeep, wages & drains */
  const upkeepRows = data.upkeepSources.length
    ? data.upkeepSources.map((u) =>
        el("div", { class: "tr-row", "data-upkeep": u.key },
          el("div", { class: "tr-row-main" },
            el("b", {}, u.label),
            el("small", {}, u.note)
          ),
          el("span", { class: `tr-val${u.perMin > 0 ? " down" : ""}` }, u.perMin > 0 ? `−${u.perMin}/min` : "Active")
        )
      )
    : [el("p", { class: "tr-empty" }, "No recurring gold wages or upkeep active.")];

  const recentOutBlock = data.recentOutflows.length
    ? el("div", { class: "tr-subblock", "data-recent-out": "1" },
        el("span", { class: "tr-subh" }, `Recent spending & drains (last ${data.recentMinutes}m)`),
        el("div", { class: "tr-chips" },
          ...data.recentOutflows.map((q) => el("span", { class: "tr-chip down" }, `−${fmtGold(q.amount)} ${q.label}`))
        )
      )
    : null;

  const upkeepSection = el("div", { class: "tr-sec", "data-section": "upkeep" },
    el("h3", {}, "Upkeep, wages & drains"),
    el("div", { class: "tr-list" }, ...upkeepRows),
    recentOutBlock
  );

  /* Vaults & precious reserves */
  const vaultLine = data.vaults.length
    ? `Vaults: ${data.vaults.map((v) => `${v.count > 1 ? `${v.count} × ` : ""}${v.label}`).join(", ")}.`
    : "Using base town strongbox — build a market, town hall, keep, or bank to raise cap.";
  const preciousLine = (data.precious.silver > 0 || data.precious.jewels > 0)
    ? ` Also in vaults: ${[data.precious.silver ? `${fmtGold(data.precious.silver)} silver` : "", data.precious.jewels ? `${fmtGold(data.precious.jewels)} jewels` : ""].filter(Boolean).join(", ")}.`
    : "";

  const vaultNote = el("p", { class: "tr-subline", "data-section": "vaults" }, vaultLine + preciousLine);

  const actions = el("div", { class: "acts tr-acts" },
    onOpenTrade ? el("button", { type: "button", class: "act go", onclick: onOpenTrade }, "Market & trade") : null,
    onRefresh ? el("button", { type: "button", class: "act", onclick: onRefresh }, "Refresh") : null
  );

  /* Food & gold decline path */
  const dp = data.declinePath;
  const declineSection = dp && (dp.foodDeclining || dp.goldDeclining || dp.arrearsTotal > 0)
    ? el("div", { class: `tr-sec tone-${dp.severity}`, "data-section": "decline-path" },
        el("h3", {}, "Food & gold decline path"),
        el("div", { class: "tr-list" },
          ...dp.steps.map((step) => el("p", { class: "tr-body" }, step))
        )
      )
    : null;

  /* Payday ledger & arrears circulation */
  const pl = data.paydayLedger;
  const paydayRows = pl && pl.entries.length
    ? pl.entries.map((e) =>
        el("div", { class: "tr-row", "data-payday": String(e.day) },
          el("div", { class: "tr-row-main" },
            el("b", {}, `Day ${e.day}`),
            el("small", {}, e.unpaid > 0
              ? `Paid ${fmtGold(e.paid)}g · Returned ${fmtGold(e.returned)}g · Unpaid ${fmtGold(e.unpaid)}g`
              : `Paid ${fmtGold(e.paid)}g · Returned ${fmtGold(e.returned)}g${e.arrearsCleared > 0 ? ` · Cleared ${fmtGold(e.arrearsCleared)}g arrears` : ""}`)
          ),
          el("span", { class: `tr-val${e.unpaid > 0 ? " down" : ""}` }, e.unpaid > 0 ? `−${fmtGold(e.unpaid)}g owed` : `−${fmtGold(Math.max(0, e.netOut))}g net`)
        )
      )
    : [el("p", { class: "tr-empty" }, "No paydays recorded yet.")];
  const paydaySection = pl
    ? el("div", { class: "tr-sec", "data-section": "payday-ledger" },
        el("h3", {}, "Payday ledger"),
        el("p", { class: "tr-subline" }, pl.circulationNote),
        el("div", { class: "tr-list" }, ...paydayRows)
      )
    : null;

  return [kpis, outlookCard, declineSection, forecastSection, incomeSection, upkeepSection, paydaySection, vaultNote, actions].filter(Boolean);
}

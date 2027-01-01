/* Market & Trade Legibility (fort175 D1).
   Read-only pricing, spread, price-movement, caravan/tribute schedule, and pre-confirmation trade verdict.
   Does NOT modify any economy, price, or spread constants — reads directly from realm.js / traders.js / journeys.js. */

import { WORTH, LOT, RES } from "./realm.js";
import { CALL, WARE } from "./goods.js";
import { FOLK3, RARE } from "./traders.js";
import { inTime } from "./journeys.js";
import { subResourceIcon } from "./ledger.js";

export const TRADE_GOODS = ["wood", "stone", "food", "iron"];

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");
const fmtDec = (n) => {
  const v = Number(n) || 0;
  if (Math.abs(v) < 0.005) return "0";
  if (Math.abs(v) >= 10) return v.toFixed(1).replace(/\.0$/, "");
  return v.toFixed(2).replace(/0$/, "").replace(/\.$/, "");
};

/* Mirror of realm.js market level formula ONLY for read-only tier comparison (L1..L5)
   using the exported WORTH and LOT constants; live active quotes always come from R.prices(r). */
function tierQuote(r, level) {
  const n = LOT[r] || 50;
  const v = (WORTH[r] || 0.2) * n;
  const l = Math.max(1, Math.min(5, Math.floor(level)));
  const sell = Math.max(1, Math.floor(v * (0.62 + 0.06 * l)));
  const buy = Math.ceil(v * (1.62 - 0.09 * l));
  const spreadGold = Math.max(0, buy - sell);
  const spreadPct = Math.round((spreadGold / Math.max(1, sell)) * 100);
  return { level: l, n, sell, buy, baseValue: v, spreadGold, spreadPct };
}

/* Lightweight session trade log attached to R (in-memory only, zero save-format change). */
export function recordTradeHistory(R, entry) {
  if (!R || !entry) return;
  if (!Array.isArray(R.tradeLog)) R.tradeLog = [];
  R.tradeLog.push({
    at: entry.at || Date.now(),
    source: entry.source || "market",
    who: entry.who || null,
    side: entry.side === "buy" ? "buy" : "sell",
    good: entry.good,
    qty: Number(entry.qty) || 0,
    gold: Number(entry.gold) || 0,
    marketLevel: R.fair || 0,
  });
  if (R.tradeLog.length > 24) R.tradeLog.shift();
}

function goodLabel(g) {
  return (RARE[g] && RARE[g].call) || CALL[g] || g;
}

function baseUnitValue(R, good, source, who) {
  if (WORTH[good]) return WORTH[good];
  if (R && R.traders && who) {
    const ask = typeof R.traders.asks === "function" ? R.traders.asks(who, good) : 0;
    const pay = typeof R.traders.pays === "function" ? R.traders.pays(who, good) : 0;
    if (ask > 0 && pay > 0) return (ask + pay) / 2;
    if (ask > 0) return ask * 0.85;
    if (pay > 0) return pay * 1.15;
  }
  if (RARE[good] && Number.isFinite(RARE[good].v)) return RARE[good].v;
  if (WARE[good] && Number.isFinite(WARE[good].v)) return WARE[good].v;
  return null;
}

/* Plain-words verdict on a proposed trade BEFORE confirming.
   Works for both Market lot trades and Bazaar caravan deals. */
export function evaluateTradeVerdict(R, { side, good, qty, goldTotal, source = "market", who = null } = {}) {
  const isBuy = side === "buy";
  const amount = Math.max(1, Number(qty) || 1);
  const gold = Math.max(0, Number(goldTotal) || 0);
  const unitPrice = gold / amount;
  const goldHave = Math.floor(R?.res?.gold || 0);
  const goldAfter = isBuy ? Math.max(0, goldHave - gold) : goldHave + gold;
  const goldSharePct = goldHave > 0 ? Math.round((gold / goldHave) * 100) : (isBuy && gold > 0 ? 100 : 0);

  const marketLevel = R?.fair || 0;
  const marketQuote = marketLevel > 0 && typeof R?.prices === "function" && TRADE_GOODS.includes(good)
    ? R.prices(good)
    : null;
  const baseUnit = baseUnitValue(R, good, source, who);
  const deltaPct = baseUnit ? Math.round(((unitPrice - baseUnit) / baseUnit) * 100) : null;

  let spreadPct = null;
  if (marketQuote) {
    spreadPct = Math.round(((marketQuote.buy - marketQuote.sell) / Math.max(1, marketQuote.sell)) * 100);
  } else if (source === "bazaar" && R?.traders && who) {
    const ask = typeof R.traders.asks === "function" ? R.traders.asks(who, good) : 0;
    const pay = typeof R.traders.pays === "function" ? R.traders.pays(who, good) : 0;
    if (ask > 0 && pay > 0 && ask >= pay) {
      spreadPct = Math.round(((ask - pay) / Math.max(0.01, pay)) * 100);
    }
  }

  const stock = Math.floor(R?.res?.[good] || 0);
  const capGood = Math.floor(R?.cap?.[good] || 0);
  const rateGood = Number(R?.rate?.[good] || 0);
  const foodRunwayDays = good === "food" && rateGood < 0
    ? stock / Math.max(0.01, -rateGood * 24)
    : null;
  const criticalFood = good === "food" && (R?.hungry || (foodRunwayDays !== null && foodRunwayDays < 3) || stock < 80);

  let tone = "fair";
  let headline = "";
  const reasons = [];

  if (source === "market") {
    if (isBuy) {
      if (criticalFood) {
        tone = marketLevel >= 4 ? "good" : "fair";
        headline = marketLevel >= 4
          ? "Good emergency buy — tight market spread while food is low."
          : `Steep markup (+${Math.max(0, deltaPct || 0)}% over base), but worth it while food is short.`;
      } else if (marketLevel <= 2) {
        tone = "caution";
        headline = `Expensive at Market L${marketLevel} — ${spreadPct}% spread (+${Math.max(0, deltaPct || 0)}% over base).`;
      } else if (marketLevel >= 4) {
        tone = "good";
        headline = `Fair buy — Market L${marketLevel} keeps the spread narrow (${spreadPct}%).`;
      } else {
        tone = "fair";
        headline = `Moderate buy — +${Math.max(0, deltaPct || 0)}% above base value (${spreadPct}% spread).`;
      }
      if (capGood > 0 && stock + amount > capGood) {
        const overflow = Math.round(stock + amount - capGood);
        tone = "poor";
        headline = `Caution — ${fmtInt(overflow)} ${goodLabel(good)} would overflow storage.`;
        reasons.push(`Storage holds ${fmtInt(capGood)} and you already have ${fmtInt(stock)}.`);
      } else if (rateGood > 0 && !criticalFood && marketLevel <= 2) {
        reasons.push(`Your town already produces +${fmtDec(rateGood)}/min of ${goodLabel(good)}.`);
      }
    } else {
      if (criticalFood) {
        tone = "poor";
        headline = "Risky sale — your food stores are already tight or falling.";
        reasons.push(foodRunwayDays !== null
          ? `Only ~${fmtDec(foodRunwayDays)} days of food left at current drain.`
          : "Keep food in reserve until production catches up.");
      } else if (capGood > 0 && stock >= capGood * 0.85) {
        tone = "good";
        headline = `Smart sale — clears near-full ${goodLabel(good)} storage for ${fmtInt(gold)} gold.`;
      } else if (marketLevel <= 2) {
        tone = "caution";
        headline = `Low payout at Market L${marketLevel} — ${Math.abs(Math.min(0, deltaPct || 0))}% below base (${spreadPct}% spread).`;
      } else if (marketLevel >= 4) {
        tone = "good";
        headline = `Good payout — Market L${marketLevel} returns ${100 + Math.min(0, deltaPct || 0)}% of base value.`;
      } else {
        tone = "fair";
        headline = `Reasonable sale — ${Math.abs(Math.min(0, deltaPct || 0))}% below base value (${spreadPct}% spread).`;
      }
    }
    if (marketLevel > 0 && marketLevel < 5 && (tone === "caution" || tone === "poor")) {
      const next = tierQuote(good, marketLevel + 1);
      reasons.push(`Upgrading the Market to L${marketLevel + 1} cuts spread from ${spreadPct}% to ${next.spreadPct}%.`);
    }
  } else {
    /* Bazaar / traveling trader deal */
    const vsMarket = marketQuote
      ? (isBuy
        ? Math.round(((unitPrice - marketQuote.buy / marketQuote.n) / (marketQuote.buy / marketQuote.n)) * 100)
        : Math.round(((unitPrice - marketQuote.sell / marketQuote.n) / (marketQuote.sell / marketQuote.n)) * 100))
      : null;

    if (isBuy) {
      if (vsMarket !== null && vsMarket <= -8) {
        tone = "good";
        headline = `Good deal — ${Math.abs(vsMarket)}% cheaper than your Market.`;
      } else if (vsMarket !== null && vsMarket >= 12) {
        tone = "caution";
        headline = `Costs ${vsMarket}% more than your Market.`;
      } else if (goldSharePct >= 60 && gold >= 50) {
        tone = "caution";
        headline = `Heavy spend — uses ${goldSharePct}% of your gold (${fmtInt(gold)} of ${fmtInt(goldHave)}).`;
      } else {
        const mood = R?.traders?.runs?.[who]?.mood ?? 0.5;
        tone = mood >= 0.7 ? "good" : "fair";
        headline = mood >= 0.7
          ? "Friendly guest rate — hosting them well keeps prices lower."
          : "Standard caravan rate — compare against your gold reserve.";
      }
    } else {
      if (vsMarket !== null && vsMarket >= 8) {
        tone = "good";
        headline = `Strong sale — pays ${vsMarket}% more than your Market.`;
      } else if (vsMarket !== null && vsMarket <= -12) {
        tone = "caution";
        headline = `Pays ${Math.abs(vsMarket)}% less than your Market.`;
      } else if (criticalFood) {
        tone = "poor";
        headline = "Risky sale — your town is short on food.";
      } else {
        tone = "good";
        headline = `Solid caravan sale for ${fmtInt(gold)} gold.`;
      }
    }
    if (vsMarket !== null) {
      reasons.push(`Market rate is ${fmtDec(isBuy ? marketQuote.buy / marketQuote.n : marketQuote.sell / marketQuote.n)} gold/unit vs ${fmtDec(unitPrice)} here.`);
    }
  }

  if (isBuy && gold > goldHave) {
    tone = "poor";
    headline = `Cannot afford — need ${fmtInt(gold - goldHave)} more gold.`;
  } else if (isBuy && goldSharePct >= 50 && !reasons.some((r) => r.includes("gold"))) {
    reasons.push(`Uses ${goldSharePct}% of your gold (${fmtInt(goldHave)} -> ${fmtInt(goldAfter)} gold).`);
  } else if (!isBuy) {
    reasons.push(`Gold rises from ${fmtInt(goldHave)} to ${fmtInt(goldAfter)}.`);
  }

  const unitSummary = `${fmtDec(unitPrice)} gold per ${goodLabel(good)}` +
    (baseUnit ? ` (base ${fmtDec(baseUnit)})` : "") +
    (spreadPct !== null ? ` · ${spreadPct}% spread` : "");

  return {
    side: isBuy ? "buy" : "sell",
    good,
    label: goodLabel(good),
    qty: amount,
    goldTotal: gold,
    unitPrice,
    baseUnit,
    deltaPct,
    spreadPct,
    goldBefore: goldHave,
    goldAfter,
    goldSharePct,
    tone,
    headline,
    detail: [unitSummary + ".", ...reasons].join(" "),
  };
}

/* Compute the full read-only Trade View snapshot. */
export function computeTradeView(R, { journeys = null, now = Date.now() } = {}) {
  const marketLevel = R?.fair || 0;
  const gold = Math.floor(R?.res?.gold || 0);

  const goods = TRADE_GOODS.map((r) => {
    const live = marketLevel > 0 && typeof R?.prices === "function" ? R.prices(r) : null;
    const ref = tierQuote(r, marketLevel || 1);
    const n = live ? live.n : ref.n;
    const sell = live ? live.sell : ref.sell;
    const buy = live ? live.buy : ref.buy;
    const baseValue = (WORTH[r] || 0.2) * n;
    const spreadGold = Math.max(0, buy - sell);
    const spreadPct = Math.round((spreadGold / Math.max(1, sell)) * 100);
    const buyMarkupPct = Math.round(((buy - baseValue) / Math.max(0.01, baseValue)) * 100);
    const sellDiscountPct = Math.round(((baseValue - sell) / Math.max(0.01, baseValue)) * 100);
    const nextTier = marketLevel >= 1 && marketLevel < 5 ? tierQuote(r, marketLevel + 1) : null;
    const stock = Math.floor(R?.res?.[r] || 0);
    const capVal = Math.floor(R?.cap?.[r] || 0);
    const rate = Number(R?.rate?.[r] || 0);

    return {
      good: r,
      label: cap(CALL[r] || r),
      marketBuilt: marketLevel > 0,
      lot: n,
      sell,
      buy,
      unitSell: sell / n,
      unitBuy: buy / n,
      baseValue,
      baseUnit: WORTH[r] || 0,
      spreadGold,
      spreadPct,
      buyMarkupPct,
      sellDiscountPct,
      stock,
      cap: capVal,
      rate,
      nextTier,
      tiers: [1, 2, 3, 4, 5].map((lvl) => tierQuote(r, lvl)),
      buyVerdict: evaluateTradeVerdict(R, { side: "buy", good: r, qty: n, goldTotal: buy, source: "market" }),
      sellVerdict: evaluateTradeVerdict(R, { side: "sell", good: r, qty: n, goldTotal: sell, source: "market" }),
    };
  });

  /* Caravan & tribute schedule */
  const schedule = [];

  if (R?.traders && typeof R.traders.list === "function") {
    for (const q of R.traders.list()) {
      const F = FOLK3[q.who] || { name: q.name || q.who, from: "distant lands" };
      const leftMs = Math.max(0, Number(q.left) || 0);
      const stLabel = q.st === "here"
        ? `In town · leaves ${inTime(leftMs)}`
        : q.st === "come"
          ? `Approaching · arrives ${inTime(leftMs)}`
          : q.st === "go"
            ? "Riding home"
            : `Expected ${inTime(leftMs)}`;
      schedule.push({
        kind: "trader",
        who: q.who,
        name: cap(F.name),
        subtitle: `Foreign caravan · ${F.from}`,
        status: q.st,
        statusLabel: stLabel,
        etaMs: q.st === "here" ? 0 : leftMs,
        etaText: q.st === "here" ? "Here now" : q.st === "go" ? "Departing" : cap(inTime(leftMs)),
        actionable: q.st === "here",
      });
    }
  }

  if (journeys && typeof journeys.list === "function") {
    for (const c of journeys.list()) {
      if (c.kind === "merchant") {
        schedule.push(c);
        continue;
      }
      const leftMs = Math.max(0, Number(c.left ?? c.eta ?? 0));
      const carts = Array.isArray(c.carts) ? c.carts.length : 0;
      const totals = {};
      if (Array.isArray(c.carts)) {
        for (const k of c.carts) for (const g in k) totals[g] = (totals[g] || 0) + k[g];
      }
      const cargo = Object.entries(totals)
        .filter(([, v]) => v > 0)
        .map(([g, v]) => `${fmtInt(v)} ${CALL[g] || g}`)
        .join(", ");
      const stLabel = c.st === "here"
        ? "Unloading at your gate"
        : c.st === "come"
          ? `On the road · arrives ${inTime(leftMs)}`
          : c.st === "home"
            ? "Returning home"
            : `Next tribute ${inTime(leftMs)}`;
      schedule.push({
        kind: "tribute",
        owner: c.owner,
        name: c.name || c.owner,
        subtitle: `Neighbor tribute · ${carts} ${carts === 1 ? "cart" : "carts"}${cargo ? ` (${cargo})` : ""}`,
        status: c.st,
        statusLabel: stLabel,
        etaMs: c.st === "here" ? 0 : leftMs,
        etaText: c.st === "here" ? "Here now" : c.st === "home" ? "Returning" : cap(inTime(leftMs)),
        actionable: false,
      });
    }
  }

  if (R?.pact && R.pact.run) {
    const run = R.pact.run;
    const totalMs = typeof R.pact.long === "function" ? R.pact.long(run) : 0;
    const leftMs = Math.max(0, (run.at || now) + totalMs - now);
    const stLabel = run.st === "load"
      ? "Loading gift cart"
      : run.st === "go"
        ? `En route to camp · ${inTime(leftMs)}`
        : run.st === "there"
          ? "Unloading at camp"
          : `Returning home · ${inTime(leftMs)}`;
    schedule.push({
      kind: "pact",
      name: "Camp gift cart",
      subtitle: "Neighbor camp tribute",
      status: run.st,
      statusLabel: stLabel,
      etaMs: leftMs,
      etaText: run.st === "load" || run.st === "there" ? "Active now" : cap(inTime(leftMs)),
      actionable: false,
    });
  }

  schedule.sort((a, b) => a.etaMs - b.etaMs);

  const recentTrades = Array.isArray(R?.tradeLog)
    ? [...R.tradeLog].reverse().slice(0, 10).map((t) => ({
      ...t,
      label: cap(goodLabel(t.good)),
      unitPrice: t.gold / Math.max(1, t.qty),
    }))
    : [];

  return {
    marketLevel,
    marketBuilt: marketLevel > 0,
    gold,
    spreadPct: goods[0]?.spreadPct ?? 0,
    goods,
    schedule,
    recentTrades,
    tradersHere: schedule.filter((s) => s.kind === "trader" && s.status === "here").length,
  };
}

/* Render a compact verdict box (reused in Trade View AND Bazaar.confirm). */
export function renderVerdictBox(el, verdict) {
  if (!verdict) return null;
  return el("div", { class: `tv-verdict tone-${verdict.tone}`, "data-verdict": verdict.tone },
    el("b", {}, verdict.headline),
    el("p", {}, verdict.detail));
}

/* Render the phone-first Trade View sheet. */
export function renderTradeViewSheet(el, faces, data, opts = {}) {
  const { selectedGood = "food", selectedSide = "buy", onSelect, onTrade, onOpenBazaar, onRefresh } = opts;
  const active = data.goods.find((g) => g.good === selectedGood) || data.goods[0];
  const activeVerdict = selectedSide === "sell" ? active.sellVerdict : active.buyVerdict;

  const nodes = [];

  /* KPI Strip */
  nodes.push(el("div", { class: "tv-kpis" },
    el("div", { class: "tv-kpi" },
      el("span", {}, "Market"),
      el("b", {}, data.marketBuilt ? `Level ${data.marketLevel}` : "None"),
      el("small", {}, data.marketBuilt ? `${data.spreadPct}% spread` : "Build a Market")),
    el("div", { class: "tv-kpi" },
      el("span", {}, "Treasury"),
      el("b", {}, `${fmtInt(data.gold)}g`),
      el("small", {}, "Gold on hand")),
    el("div", { class: "tv-kpi" },
      el("span", {}, "Schedule"),
      el("b", {}, String(data.schedule.length)),
      el("small", {}, data.tradersHere ? `${data.tradersHere} here now` : "Caravans & tribute"))));

  /* Current Prices & Spread */
  nodes.push(el("h3", { class: "tv-h" }, "Current prices & spread"));
  if (!data.marketBuilt) {
    nodes.push(el("p", { class: "tv-note" }, "No Market stands yet. Rates below show Level 1 reference prices once a Market is built."));
  }

  const priceList = el("div", { class: "tv-list" });
  for (const g of data.goods) {
    const ic = subResourceIcon(el, faces, g.good === "wood" ? "logs" : g.good, "tv-ic");
    const isSel = g.good === active.good;
    const rateTxt = g.rate > 0.05 ? `+${fmtDec(g.rate)}/m` : g.rate < -0.05 ? `${fmtDec(g.rate)}/m` : "flat";
    priceList.append(el("div", { class: `tv-row${isSel ? " is-sel" : ""}`, "data-good": g.good },
      el("div", { class: "tv-row-head" },
        el("span", { class: "tv-name" }, ic, el("b", {}, g.label), el("small", {}, `Lot of ${fmtInt(g.lot)}`)),
        el("span", { class: `tv-spread${g.spreadPct >= 90 ? " high" : g.spreadPct <= 45 ? " tight" : ""}` }, `${g.spreadPct}% spread`)),
      el("div", { class: "tv-row-meta" },
        el("span", {}, `Stock ${fmtInt(g.stock)} / ${fmtInt(g.cap)} (${rateTxt})`),
        el("span", {}, `Base ${fmtDec(g.baseUnit)}g/u`)),
      el("div", { class: "tv-row-prices" },
        el("button", {
          type: "button",
          class: `tv-btn${isSel && selectedSide === "sell" ? " active" : ""}`,
          onclick: () => onSelect && onSelect(g.good, "sell"),
        }, el("span", {}, "Sell"), el("b", {}, `${fmtInt(g.sell)}g`), el("small", {}, `${fmtDec(g.unitSell)}g/u`)),
        el("button", {
          type: "button",
          class: `tv-btn${isSel && selectedSide === "buy" ? " active" : ""}`,
          onclick: () => onSelect && onSelect(g.good, "buy"),
        }, el("span", {}, "Buy"), el("b", {}, `${fmtInt(g.buy)}g`), el("small", {}, `${fmtDec(g.unitBuy)}g/u`)))));
  }
  nodes.push(priceList);

  /* Proposed Trade Verdict */
  nodes.push(el("h3", { class: "tv-h" }, `Trade verdict · ${selectedSide === "buy" ? "Buy" : "Sell"} ${fmtInt(active.lot)} ${active.label}`));
  nodes.push(renderVerdictBox(el, activeVerdict));
  if (data.marketBuilt && onTrade) {
    const dir = selectedSide === "buy" ? 1 : -1;
    const costGold = selectedSide === "buy" ? active.buy : active.sell;
    nodes.push(el("div", { class: "acts tv-acts" },
      el("button", {
        type: "button",
        class: "act go",
        onclick: () => onTrade(active.good, dir),
      }, `${selectedSide === "buy" ? "Confirm buy" : "Confirm sell"} (${fmtInt(costGold)} gold)`)));
  }

  /* Price Movement & Spread by Market Level + Recent Trades */
  nodes.push(el("h3", { class: "tv-h" }, `Price history & spread ladder (${active.label})`));
  const ladder = el("div", { class: "tv-ladder" });
  for (const t of active.tiers) {
    const cur = t.level === data.marketLevel;
    ladder.append(el("div", { class: `tv-tier${cur ? " now" : ""}` },
      el("b", {}, `L${t.level}${cur ? " · Now" : ""}`),
      el("span", {}, `Sell ${fmtInt(t.sell)}g · Buy ${fmtInt(t.buy)}g`),
      el("em", {}, `${t.spreadPct}%`)));
  }
  nodes.push(ladder);

  if (data.recentTrades.length) {
    const logList = el("div", { class: "tv-log" });
    for (const t of data.recentTrades.slice(0, 6)) {
      logList.append(el("div", { class: "tv-log-row" },
        el("b", {}, `${t.side === "buy" ? "Bought" : "Sold"} ${fmtInt(t.qty)} ${t.label}`),
        el("span", {}, `${fmtInt(t.gold)}g (${fmtDec(t.unitPrice)}g/u · ${t.source})`)));
    }
    nodes.push(logList);
  } else {
    nodes.push(el("p", { class: "tv-note" }, "No trades logged in this session yet. Completed market and caravan deals appear here with unit prices."));
  }

  /* Caravan & Tribute Schedule */
  nodes.push(el("h3", { class: "tv-h" }, "Caravan & tribute schedule"));
  if (data.schedule.length) {
    const sched = el("div", { class: "tv-sched" });
    for (const s of data.schedule) {
      sched.append(el("div", { class: `tv-sched-row kind-${s.kind}` },
        el("div", {},
          el("b", {}, s.name),
          el("small", {}, s.subtitle),
          el("span", { class: "tv-eta-line" }, s.statusLabel)),
        el("em", { class: `tv-badge st-${s.status}` }, s.etaText)));
    }
    nodes.push(sched);
  } else {
    nodes.push(el("p", { class: "tv-note" }, "No caravans or tribute carts are scheduled right now."));
  }

  /* Footer actions */
  const foot = el("div", { class: "acts tv-acts" });
  if (opts.onOpenAtlas) {
    foot.append(el("button", {type:"button", class:"act", onclick:opts.onOpenAtlas}, "Trade routes"));
  }
  if (onOpenBazaar && data.tradersHere > 0) {
    foot.append(el("button", { type: "button", class: "act go", onclick: onOpenBazaar }, "Meet visiting traders"));
  }
  if (onRefresh) {
    foot.append(el("button", { type: "button", class: "act", onclick: onRefresh }, "Refresh"));
  }
  if (foot.childNodes.length) nodes.push(foot);

  return nodes;
}

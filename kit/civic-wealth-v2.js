/* Prometheus Wealth, Work, Mail, Legal & Sovereign Vault pure engines (Milestone 5).
   Zero hardcoded dollar symbols or APR literals (enforced by tools/guard/money.mjs). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PK_CIVIC_WEALTH = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /** Computes daily interest burn (USD/day and cents/day) and flags promo rate cliffs within 45 days. */
  function dailyInterestBurn(debts, todayIso = "2026-11-29") {
    const rows = Array.isArray(debts) ? debts : [];
    let dailyUsd = 0;
    const cliffs = [];
    const t0 = new Date(todayIso + "T12:00:00").getTime();
    for (const d of rows) {
      if (!d) continue;
      const bal = Math.max(0, Number(d.balance) || 0);
      const rate = Math.max(0, Number(d.apr ?? d.rate) || 0);
      dailyUsd += (bal * (rate / 100)) / 365;
      const exp = d.promoEnds || d.expires || d.cliffDate;
      if (exp && bal > 0) {
        const daysLeft = Math.round((new Date(exp + "T12:00:00").getTime() - t0) / 864e5);
        if (daysLeft >= 0 && daysLeft <= 45) {
          cliffs.push({ name: d.name || "Promo balance", balance: bal, expires: exp, daysLeft });
        }
      }
    }
    return {
      dailyUsd: +dailyUsd.toFixed(2),
      monthlyUsd: +(dailyUsd * 30.4375).toFixed(2),
      centsPerDay: Math.round(dailyUsd * 100),
      cliffs,
    };
  }

  /** Compares net seller proceeds across 4 marketplaces and computes USPS/UPS 166-divisor dimensional weight. */
  function compareMarketplaceFees({ salePrice = 100, buyerShip = 0, actualShip = 9, costBasis = 0, lenIn = 12, widIn = 10, hgtIn = 6, actualLb = 2 } = {}) {
    const p = Math.max(0, Number(salePrice) || 0);
    const bs = Math.max(0, Number(buyerShip) || 0);
    const as = Math.max(0, Number(actualShip) || 0);
    const cb = Math.max(0, Number(costBasis) || 0);
    const gross = p + bs;

    const dimLb = Math.ceil((Math.max(1, +lenIn || 1) * Math.max(1, +widIn || 1) * Math.max(1, +hgtIn || 1)) / 166);
    const billableLb = Math.max(Math.ceil(Math.max(0.1, +actualLb || 0.5)), dimLb);

    const platforms = [
      { id: "ebay", name: "eBay Standard", fee: +(gross * 0.136 + (gross > 10 ? 0.4 : 0.3)).toFixed(2) },
      { id: "mercari", name: "Mercari", fee: +(gross * 0.10).toFixed(2) },
      { id: "poshmark", name: "Poshmark", fee: +(p < 15 ? 2.95 : p * 0.20).toFixed(2) },
      { id: "local", name: "Local Pickup (Cash)", fee: 0 },
    ].map((pl) => {
      const shipOut = pl.id === "local" ? 0 : as;
      const rev = pl.id === "local" ? p : gross;
      const net = +(rev - pl.fee - shipOut - cb).toFixed(2);
      return { ...pl, shipCost: shipOut, net };
    });

    platforms.sort((a, b) => b.net - a.net);
    return { dimLb, billableLb, dimTriggered: dimLb > Math.ceil(+actualLb || 0), platforms, best: platforms[0] };
  }

  /** Computes PTO cap hit period and remaining accrual headroom. */
  function ptoCapForecast({ currentHours = 120, accrualPerPeriod = 6.15, capHours = 160 } = {}) {
    const cur = Math.max(0, Number(currentHours) || 0);
    const acc = Math.max(0, Number(accrualPerPeriod) || 0);
    const cap = Math.max(cur, Number(capHours) || 160);
    const headroom = +(cap - cur).toFixed(2);
    const periodsToCap = acc > 0 ? Math.ceil(headroom / acc) : Infinity;
    return { currentHours: cur, headroomHours: headroom, periodsToCap, nearCap: periodsToCap <= 4 };
  }

  /** Models California FAIR Plan (fire/smoke) + DIC wraparound vs dwelling replacement target. */
  function splitWildfireModel({ replacementNeed = 550000, fairDwelling = 450000, dicLiability = 300000, wildfireDedPct = 2 } = {}) {
    const need = Math.max(0, Number(replacementNeed) || 0);
    const fair = Math.max(0, Number(fairDwelling) || 0);
    const pct = Math.max(0, Math.min(25, Number(wildfireDedPct) || 0));
    const gap = Math.max(0, need - fair);
    const outOfPocketDed = Math.round(fair * (pct / 100));
    return { replacementNeed: need, fairDwelling: fair, dicLiability: Math.max(0, +dicLiability || 0), gap, outOfPocketDed, underinsured: gap > 0 };
  }

  /** Checks 6-month (180d) & 9-month (270d) international passport validity buffers before Printed Expiry. */
  function passportBufferCheck(expiryIso, refIso = "2026-11-29") {
    if (!expiryIso) return { status: "missing", daysLeft: null, safeBoardingUntil: null };
    const expMs = new Date(expiryIso + "T12:00:00").getTime();
    const refMs = new Date(refIso + "T12:00:00").getTime();
    const daysLeft = Math.round((expMs - refMs) / 864e5);
    const safe180 = new Date(expMs - 180 * 864e5).toISOString().slice(0, 10);
    const status = daysLeft < 180 ? "blocked-6mo-rule" : daysLeft < 270 ? "renew-soon-9mo" : "clear";
    return { status, daysLeft, safeBoardingUntil: safe180 };
  }

  /** Post-trade journal discipline metrics: R-multiple expectancy and exact cost of broken rules. */
  function icarusDisciplineMetrics(trades) {
    const rows = (Array.isArray(trades) ? trades : []).filter((t) => t && Number.isFinite(Number(t.pnl)));
    if (!rows.length) return { count: 0, expectancyR: 0, brokenCount: 0, brokenNetPnl: 0, followedNetPnl: 0 };
    let sumR = 0, rCount = 0, brokenCount = 0, brokenNet = 0, followedNet = 0;
    for (const t of rows) {
      const pnl = Number(t.pnl) || 0;
      const risk = Math.abs(Number(t.risk) || Number(t.stopRisk) || 100);
      const rVal = Number.isFinite(Number(t.rMultiple)) ? Number(t.rMultiple) : (risk > 0 ? pnl / risk : 0);
      sumR += rVal; rCount++;
      const followed = t.followed !== false && t.ruleFollowed !== false && !t.brokenRule;
      if (followed) followedNet += pnl;
      else { brokenCount++; brokenNet += pnl; }
    }
    return {
      count: rows.length,
      expectancyR: +(sumR / Math.max(1, rCount)).toFixed(2),
      brokenCount,
      brokenNetPnl: +brokenNet.toFixed(2),
      followedNetPnl: +followedNet.toFixed(2),
    };
  }

  /** Cross-checks sender address/domain against Hermes's 97 verified billers and detects brand-spoof lookalikes. */
  function verifyBillerSender(senderInput, billers) {
    const raw = String(senderInput || "").trim().toLowerCase();
    const m = raw.match(/@([a-z0-9.-]+\.[a-z]{2,})/) || raw.match(/^([a-z0-9.-]+\.[a-z]{2,})$/);
    const dom = m ? m[1] : "";
    const list = Array.isArray(billers) ? billers : [];
    if (!dom) return { status: "no_domain", domain: "", biller: null };

    for (const b of list) {
      const domains = (b.d || []).map((x) => String(x).toLowerCase());
      if (domains.some((d) => dom === d || dom.endsWith("." + d))) {
        return { status: "verified_domain", domain: dom, biller: b.b, phone: b.ph || "", fraudPhone: b.fp || "", neverAsks: b.na || "" };
      }
    }
    for (const b of list) {
      const slug = String(b.b || "").toLowerCase().split(/[ (/]/)[0].replace(/[^a-z0-9]/g, "");
      if (slug.length >= 4 && dom.includes(slug)) {
        return { status: "lookalike_spoof", domain: dom, biller: b.b, officialDomains: b.d || [], fraudPhone: b.fp || b.ph || "" };
      }
    }
    return { status: "unlisted_domain", domain: dom, biller: null };
  }

  /** S24 Ultra hardening score (0-100) and tri-bureau credit freeze / thaw deadline check. */
  function privacyHardeningSummary(checkedMap, totalSettings = 50, bureaus = {}, nowMs = Date.now()) {
    const done = Object.values(checkedMap || {}).filter(Boolean).length;
    const pct = totalSettings > 0 ? Math.round((done / totalSettings) * 100) : 0;
    const openThaws = [];
    for (const name of ["Equifax", "Experian", "TransUnion"]) {
      const st = (bureaus && bureaus[name]) || { state: "frozen" };
      if (st.state === "thawed") {
        const expMs = st.refreezeAt ? new Date(st.refreezeAt).getTime() : nowMs + 48 * 3600e3;
        const hrsLeft = +((expMs - nowMs) / 3600e3).toFixed(1);
        openThaws.push({ bureau: name, hrsLeft, overdue: hrsLeft <= 0 });
      }
    }
    return { done, totalSettings, scorePct: pct, openThaws };
  }

  /** California PRC §4291 mountain WUI defensible-space Zone 0 / Zone 1 / Zone 2 readiness score. */
  function wuiDefensibleSpaceScore(checks = {}) {
    const keys = [
      "z0_ember_free_5ft",
      "z0_gutter_roof_screens",
      "z0_woodpile_30ft_away",
      "z1_lean_clean_30ft",
      "z1_chimney_10ft_limb_clear",
      "z2_mow_4in_100ft",
      "z2_vertical_6ft_ladder_fuel",
      "sign_4in_reflective_address",
    ];
    const done = keys.filter((k) => !!checks[k]).length;
    return { done, total: keys.length, pct: Math.round((done / keys.length) * 100) };
  }

  return {
    dailyInterestBurn,
    compareMarketplaceFees,
    ptoCapForecast,
    splitWildfireModel,
    passportBufferCheck,
    icarusDisciplineMetrics,
    verifyBillerSender,
    privacyHardeningSummary,
    wuiDefensibleSpaceScore,
  };
});

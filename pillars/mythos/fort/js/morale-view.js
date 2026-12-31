/* Faith & morale legibility (fort180).
   Read-only breakdown of town-wide morale, per-household morale, what is
   raising or lowering spirits, and which buildings and events are responsible.
   Zero morale or simulation constants changed. */
import { TYPES } from "./pieces.js";

const DAY = 864e5;
const fmtInt = (n) => Math.round(n || 0).toLocaleString("en-US");
const fmtPts = (n) => `${n >= 0 ? "+" : ""}${Number(n.toFixed(1))}`;

const MORALE_BUILDINGS = [
  { type: "chapel", role: "Faith need (30 tiles) + town cheer" },
  { type: "shrine", role: "Faith need (30 tiles)" },
  { type: "theater", role: "Company need (24 tiles) + town cheer" },
  { type: "bathhouse", role: "Bath & Company needs + clean/warm cheer" },
  { type: "tavern", role: "Company need (24 tiles) + drinks & cheer" },
  { type: "well", role: "Water need (14 tiles) + cheer" },
  { type: "fountain", role: "Water need (14 tiles) + cheer" },
  { type: "statue", role: "Civic pride & town cheer" },
  { type: "library", role: "Learning & +1.5 town cheer" },
  { type: "school", role: "Learning & +1.5 town cheer" },
  { type: "clocktower", role: "Town landmark & cheer" },
  { type: "garden", role: "Beauty & small cheer" },
  { type: "market", role: "Company need (24 tiles) & variety" },
  { type: "inn", role: "Company need (24 tiles)" },
  { type: "plaza", role: "Gathering place & Company need" },
  { type: "gaming", role: "Evening spirits (watch morning hangovers)" },
  { type: "redlantern", role: "Evening spirits (watch health & home friction)" },
];

const NEED_HINT = {
  Food: "Hungry — refill food stores",
  Home: "Unhoused — build more homes",
  Water: "Far from water — place a well or fountain within 14 tiles",
  Health: "Low health — build a Healer or stock medicine",
  Company: "Isolated — place a tavern, theater, bathhouse, or market within 24 tiles",
  Faith: "No worship nearby — place a chapel or shrine within 30 tiles",
  Safety: "Feels exposed — strengthen walls or garrison",
  Table: "Plain diet — add another food kind for variety",
  Bath: "No bathhouse access — build or supply a Bathhouse",
};

function moodBand(pct) {
  if (pct >= 80) return { label: "High spirits", tone: "ok" };
  if (pct >= 65) return { label: "Content", tone: "ok" };
  if (pct >= 50) return { label: "Restless", tone: "warn" };
  return { label: "Low morale", tone: "bad" };
}

export function computeMoraleView(R) {
  const town = R?.w?.town ? R.w.town() : [];
  const works = R?.works || {};
  const V = R?.people || null;
  const list = Array.isArray(V?.L) ? V.L : [];

  /* 1. Town-wide morale metrics */
  const mood = Number.isFinite(V?.mood) ? V.mood : 0.7;
  const moodPct = Math.round(mood * 100);
  const lift = Number.isFinite(V?.lift) ? V.lift : 0.45 * mood - 0.25;
  const joyMult = Number.isFinite(R?.joy) ? R.joy : Math.max(0.8, 1 + lift);
  const joyPctDelta = Math.round((joyMult - 1) * 100);
  const band = moodBand(moodPct);

  /* 2. Responsible buildings */
  const counts = new Map();
  for (const b of town) {
    if (!b || works[b.id]) continue;
    counts.set(b.type, (counts.get(b.type) || 0) + 1);
  }
  const buildings = [];
  for (const meta of MORALE_BUILDINGS) {
    const count = counts.get(meta.type) || 0;
    if (!count) continue;
    buildings.push({
      type: meta.type,
      label: (TYPES[meta.type] && TYPES[meta.type].label) || meta.type,
      count,
      role: meta.role,
    });
  }

  /* 3. Morale by household & unmet need tally */
  const byHome = new Map();
  const unmetTally = new Map();

  for (const p of list) {
    const hid = p.h || "__camp__";
    const hVal = V?.happy ? V.happy(p) : mood;
    const needs = V?.needs ? V.needs(p) : [];
    const lowNeeds = needs.filter((n) => n && Number.isFinite(n.v) && n.v < 0.65).map((n) => n.k);
    for (const k of lowNeeds) unmetTally.set(k, (unmetTally.get(k) || 0) + 1);
    const courtMem = R?.court?.memory ? R.court.memory(p) : "";
    const courtVal = R?.court?.glad ? R.court.glad(p) : 0;

    if (!byHome.has(hid)) byHome.set(hid, []);
    byHome.get(hid).push({
      id: p.id,
      name: V?.name ? V.name(p) : "Villager",
      happy: hVal,
      lowNeeds,
      courtMem,
      courtVal,
    });
  }

  const households = [];
  for (const [hid, members] of byHome.entries()) {
    const isCamp = hid === "__camp__";
    const b = !isCamp && V?.block ? V.block(hid) : null;
    const label = isCamp
      ? "Settlers' camp (unhoused)"
      : b && TYPES[b.type]
        ? TYPES[b.type].label
        : "Household";
    const avgHappy = members.reduce((a, m) => a + m.happy, 0) / Math.max(1, members.length);
    const pct = Math.round(avgHappy * 100);

    const needSet = new Set();
    let topMem = "";
    let topMemVal = 0;
    for (const m of members) {
      for (const k of m.lowNeeds) needSet.add(k);
      if (m.courtMem && Math.abs(m.courtVal) >= Math.abs(topMemVal)) {
        topMem = m.courtMem;
        topMemVal = m.courtVal;
      }
    }
    const missingNeeds = [...needSet];
    const hhBand = moodBand(pct);

    let reason = "All core needs met.";
    if (missingNeeds.length) {
      reason = `Low on ${missingNeeds.slice(0, 3).join(", ")}${missingNeeds.length > 3 ? ` (+${missingNeeds.length - 3})` : ""}.`;
    }
    if (topMem) {
      reason = missingNeeds.length ? `${reason} ${topMem}` : topMem;
    }

    households.push({
      id: hid,
      label,
      isCamp,
      membersCount: members.length,
      memberSample: members.slice(0, 3).map((m) => m.name.split(" ")[0]).join(", ") + (members.length > 3 ? ` +${members.length - 3}` : ""),
      pct,
      tone: hhBand.tone,
      missingNeeds,
      reason,
      coords: b && Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : null,
    });
  }

  /* Lowest-morale households first so problems stand out immediately */
  households.sort((a, b) => a.pct - b.pct || b.membersCount - a.membersCount);

  /* 4. Factors raising vs lowering morale (plain words) */
  const raises = [];
  const lowers = [];

  const foodKinds = R?.kinds ? R.kinds() : 0;
  if (foodKinds >= 2) {
    const pts = Math.min(6, (foodKinds - 1) * 1.2);
    raises.push({ label: "Food variety", effect: `${fmtPts(pts)} cheer`, detail: `${foodKinds} kinds of food on the table.` });
  } else if (list.length > 0) {
    lowers.push({ label: "Plain table", effect: "0 variety bonus", detail: "Only one kind of food — add orchard, fishery, bakery, or mill." });
  }

  const bathJoy = R?.baths?.joy ? R.baths.joy() : 0;
  if (bathJoy > 0) {
    raises.push({ label: "Bathhouse", effect: `${fmtPts(bathJoy)} cheer`, detail: R.baths.say ? R.baths.say() : "Warm, clean baths raise town spirits." });
  }

  const comfJoy = R?.comforts?.joy ? R.comforts.joy() : 0;
  if (comfJoy > 0) {
    raises.push({ label: "Comforts & evenings", effect: `${fmtPts(comfJoy)} cheer`, detail: "Clothes, home goods, tavern, and evening amusements." });
  }
  const cellarJoy = R?.cellars?.joy ? R.cellars.joy() : 0;
  if (cellarJoy > 0) raises.push({ label: "Fine larder", effect: `${fmtPts(cellarJoy)} cheer`, detail: "Cheese, smoked meat, and salted provisions." });
  const fineryJoy = R?.finery?.joy ? R.finery.joy() : 0;
  if (fineryJoy > 0) raises.push({ label: "Finery & books", effect: `${fmtPts(fineryJoy)} cheer`, detail: "Goldsmith and scriptorium craft." });
  const hearthJoy = R?.hearths?.joy ? R.hearths.joy() : 0;
  if (hearthJoy > 0) raises.push({ label: "Warm hearths", effect: `${fmtPts(hearthJoy)} cheer`, detail: "Firewood keeps homes warm." });
  else if (hearthJoy < 0) lowers.push({ label: "Cold homes", effect: `${fmtPts(hearthJoy)} cheer`, detail: "Stock firewood so winter hearths stay lit." });

  const traderJoy = R?.traders?.joy ? R.traders.joy() : 0;
  if (traderJoy > 0) raises.push({ label: "Visiting traders", effect: `${fmtPts(traderJoy)} cheer`, detail: "Foreign merchants at the caravanserai lift spirits." });

  if (buildings.length) {
    const names = buildings.slice(0, 4).map((b) => `${b.count > 1 ? `${b.count}× ` : ""}${b.label}`).join(", ");
    raises.push({ label: "Civic & faith buildings", effect: `${buildings.length} types`, detail: `${names}${buildings.length > 4 ? ` +${buildings.length - 4} more` : ""}.` });
  }

  if (R?.hungry) {
    lowers.push({ label: "Hunger", effect: "Severe drop", detail: "Food stores are empty — hunger heavily drags down every household." });
  }

  for (const [need, count] of [...unmetTally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)) {
    lowers.push({
      label: `Unmet ${need}`,
      effect: `${count} ${count === 1 ? "person" : "people"}`,
      detail: NEED_HINT[need] || `${count} residents lack ${need.toLowerCase()}.`,
    });
  }

  /* Vice morning-hangover warning if set to high (2) */
  const K = R?.comforts;
  if (K) {
    const highVices = [];
    if (K.drink === 2) highVices.push("Tavern");
    if (K.smoke === 2) highVices.push("Smokeleaf");
    if (K.dice === 2) highVices.push("Gaming");
    if (K.night === 2) highVices.push("Red Lantern");
    if (highVices.length) {
      lowers.push({
        label: "Slow mornings",
        effect: "Work drag",
        detail: `${highVices.join(", ")} set to high — boosts evening cheer but slows morning work.`,
      });
    }
  }

  /* 5. Active events, festivals & court memories */
  const events = [];
  const now = R?.court?.now || V?.now || Date.now();
  if (R?.court?.feel && typeof R.court.feel.entries === "function") {
    for (const [key, f] of R.court.feel.entries()) {
      if (!f || (f.till && f.till <= now)) continue;
      const daysLeft = f.till ? Math.max(1, Math.ceil((f.till - now) / DAY)) : 1;
      const pctImpact = Math.round((f.v || 0) * 100);
      events.push({
        key,
        positive: (f.v || 0) >= 0,
        impact: `${pctImpact >= 0 ? "+" : ""}${pctImpact}%`,
        detail: f.t || "Recent court ruling",
        daysLeft: `${daysLeft}d left`,
      });
    }
  }
  if (Array.isArray(R?.court?.owed)) {
    for (const o of R.court.owed) {
      events.push({
        key: `owed:${o.h}:${o.k}`,
        positive: true,
        impact: "Promise",
        detail: `Promised the ${o.name || "town"} family ${o.k.toLowerCase()} nearby.`,
        daysLeft: "Pending",
      });
    }
  }
  events.sort((a, b) => Number(a.positive) - Number(b.positive));

  /* 6. Plain-words verdict */
  let status = `${band.label} (${moodPct}%) — town output ${joyPctDelta >= 0 ? `+${joyPctDelta}%` : `${joyPctDelta}%`}.`;
  let suggestion = "Every household has its core faith, company, and comfort needs covered.";
  if (R?.hungry) {
    suggestion = "Refill food stores first — hunger overrides civic buildings and festivals.";
  } else if (unmetTally.size > 0) {
    const [topNeed, topN] = [...unmetTally.entries()].sort((a, b) => b[1] - a[1])[0];
    suggestion = `Biggest drag: ${topN} ${topN === 1 ? "resident" : "residents"} missing ${topNeed}. ${NEED_HINT[topNeed] || ""}`;
  } else if (!counts.get("chapel") && !counts.get("shrine")) {
    suggestion = "Build a Chapel or Shrine to cover Faith needs across nearby households.";
  } else if (!counts.get("theater") && !counts.get("bathhouse")) {
    suggestion = "Adding a Theater or Bathhouse will further lift town cheer and household morale.";
  }

  return {
    summary: {
      moodPct,
      bandLabel: band.label,
      tone: band.tone,
      joyMult: Number(joyMult.toFixed(2)),
      joyPctDelta,
      householdsTotal: households.length,
      restlessHouseholds: households.filter((h) => h.pct < 65).length,
      buildingsCount: buildings.reduce((a, b) => a + b.count, 0),
      eventsCount: events.length,
    },
    raises,
    lowers,
    buildings,
    events,
    households,
    status,
    suggestion,
  };
}

export function renderMoraleSheet(el, data, { onGoTo, onOpenCensus, onRefresh } = {}) {
  const s = data.summary;
  const nodes = [];

  /* Banner */
  nodes.push(el("div", { class: `mv-banner mv-${s.tone}`, role: "status", "data-morale-status": s.tone },
    el("b", {}, data.status),
    data.suggestion ? el("p", {}, data.suggestion) : null));

  /* 4-KPI Strip */
  nodes.push(el("div", { class: "mv-kpis" },
    el("div", { class: `mv-kpi mv-${s.tone}` },
      el("span", {}, "Mood"),
      el("b", {}, `${s.moodPct}%`),
      el("small", {}, s.bandLabel)),
    el("div", { class: "mv-kpi" },
      el("span", {}, "Output"),
      el("b", {}, `${s.joyPctDelta >= 0 ? "+" : ""}${s.joyPctDelta}%`),
      el("small", {}, `${s.joyMult}× joy`)),
    el("div", { class: `mv-kpi${s.restlessHouseholds > 0 ? " mv-warn" : ""}` },
      el("span", {}, "Restless"),
      el("b", {}, `${fmtInt(s.restlessHouseholds)}/${fmtInt(s.householdsTotal)}`),
      el("small", {}, "households")),
    el("div", { class: "mv-kpi" },
      el("span", {}, "Civic"),
      el("b", {}, fmtInt(s.buildingsCount)),
      el("small", {}, `${s.eventsCount} active ${s.eventsCount === 1 ? "event" : "events"}`))));

  /* Raising vs Lowering */
  nodes.push(el("h3", { class: "mv-h" }, "What is raising & lowering morale"));
  const factors = el("div", { class: "mv-list" });
  for (const r of data.raises.slice(0, 6)) {
    factors.append(el("div", { class: "mv-factor is-up" },
      el("div", { class: "mv-head" }, el("b", {}, r.label), el("span", { class: "mv-pill up" }, r.effect)),
      el("small", {}, r.detail)));
  }
  for (const l of data.lowers.slice(0, 6)) {
    factors.append(el("div", { class: "mv-factor is-down" },
      el("div", { class: "mv-head" }, el("b", {}, l.label), el("span", { class: "mv-pill down" }, l.effect)),
      el("small", {}, l.detail)));
  }
  if (!data.raises.length && !data.lowers.length) {
    factors.append(el("p", { class: "mv-note" }, "No active morale modifiers recorded yet."));
  }
  nodes.push(factors);

  /* Morale by household */
  nodes.push(el("h3", { class: "mv-h" }, `Morale by household (${data.households.length})`));
  if (data.households.length) {
    const hhList = el("div", { class: "mv-list" });
    for (const h of data.households.slice(0, 14)) {
      hhList.append(el("div", { class: `mv-hh tone-${h.tone}`, "data-hh-morale": h.id },
        el("div", { class: "mv-main" },
          el("div", { class: "mv-head" },
            el("b", {}, `${h.label} (${h.membersCount})`),
            el("span", { class: `mv-pill tone-${h.tone}` }, `${h.pct}%`)),
          el("small", { class: "mv-who" }, h.memberSample),
          el("small", {}, h.reason)),
        onGoTo && h.coords
          ? el("button", { type: "button", class: "mv-go", onclick: () => onGoTo(h.coords[0], h.coords[1]) }, "See")
          : null));
    }
    nodes.push(hhList);
  } else {
    nodes.push(el("p", { class: "mv-note" }, "No households yet. Build homes to welcome families."));
  }

  /* Responsible buildings & events */
  nodes.push(el("h3", { class: "mv-h" }, `Buildings & events (${data.buildings.length + data.events.length})`));
  const beList = el("div", { class: "mv-list" });
  for (const e of data.events.slice(0, 6)) {
    beList.append(el("div", { class: `mv-card ${e.positive ? "is-up" : "is-down"}` },
      el("div", { class: "mv-head" },
        el("b", {}, e.positive ? "Festival / ruling" : "Grievance"),
        el("span", { class: `mv-pill ${e.positive ? "up" : "down"}` }, `${e.impact} · ${e.daysLeft}`)),
      el("small", {}, e.detail)));
  }
  for (const b of data.buildings.slice(0, 8)) {
    beList.append(el("div", { class: "mv-card" },
      el("div", { class: "mv-head" },
        el("b", {}, `${b.label}${b.count > 1 ? ` ×${b.count}` : ""}`),
        el("span", {}, "Active")),
      el("small", {}, b.role)));
  }
  if (!data.events.length && !data.buildings.length) {
    beList.append(el("p", { class: "mv-note" }, "No chapel, theater, bathhouse, or civic buildings standing yet."));
  }
  nodes.push(beList);

  /* Actions */
  const acts = el("div", { class: "acts mv-acts" });
  if (onOpenCensus) acts.append(el("button", { type: "button", class: "act", onclick: onOpenCensus }, "Town census"));
  if (onRefresh) acts.append(el("button", { type: "button", class: "act go", onclick: onRefresh }, "Refresh"));
  if (acts.childNodes.length) nodes.push(acts);

  return nodes;
}

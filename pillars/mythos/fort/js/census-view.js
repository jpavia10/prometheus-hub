/* Population & Household Legibility — Town Census (fort175 D2).
   Read-only households with members/ages, bed occupancy vs capacity, workforce allocation by role,
   who is idle and why, and recent life events (marriages, births, deaths). */

import { ADULT, RECRUIT_MIN, RECRUIT_MAX } from "./villagers.js";
import { beds, bedsLine, bedsSay } from "./foreman.js";
import { TYPES } from "./pieces.js";
import { garrisonCounts } from "./garrison-counts.js";

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");
const MESS = new Set(["barracks", "keep"]);
const AGE_GATED = { redlantern: 25, gaming: 21 };

function buildingLabel(type) {
  return (TYPES[type] && TYPES[type].label) || cap(type || "Building");
}

function kinTagFor(V, p) {
  if (p.m > 0) return "Garrison";
  if (p.m < 0) return "In training";
  const age = V.age(p);
  if (age < ADULT) return p.ma || p.pa ? "Child" : "Youth";
  if (p.wed && V.by(p.wed)) return "Married";
  if (V.L.some((q) => q.ma === p.id || q.pa === p.id)) return "Parent";
  return "Single";
}

function idleReasonFor(R, V, p, openAgeGatedOnly) {
  const age = V.age(p);
  if (p.m) return null;
  if (p.w && R.stopped && R.stopped[p.w]) {
    const b = V.block(p.w);
    return {
      key: "paused",
      label: "Workplace paused",
      detail: b ? `${buildingLabel(b.type)} is paused` : "Assigned building is paused",
    };
  }
  if (p.w) return null;
  if (age < 4) {
    return { key: "infant", label: "Too young (infant)", detail: "Under age 4 — cared for at home" };
  }
  if (age < ADULT) {
    return { key: "child", label: `Child (under ${ADULT})`, detail: `Too young for a trade until age ${ADULT}` };
  }
  if (age > 62) {
    return { key: "elder", label: "Elder (light gathering)", detail: "Past prime working age; gathers wood & stone" };
  }
  if (openAgeGatedOnly) {
    return { key: "age_gate", label: "Too young for open slots", detail: "Remaining open slots require age 21–25+" };
  }
  return { key: "no_slot", label: "No open workplace slot", detail: "All workplaces staffed; gathers wood & stone" };
}

/* Compute the full read-only Town Census snapshot. */
export function computeTownCensus(R) {
  const V = R?.people || null;
  const list = V && Array.isArray(V.L) ? V.L : [];
  const bedInfo = beds(R || {});
  const rooms = Array.isArray(R?.rooms) ? R.rooms : [];
  const slots = Array.isArray(R?.slots) ? R.slots : [];

  /* Detect whether any unfilled slots exist only in age-gated buildings */
  const filledByB = new Map();
  for (const p of list) {
    if (p.w && p.w !== "crew") filledByB.set(p.w, (filledByB.get(p.w) || 0) + 1);
  }
  let openRegularSlots = 0;
  let openGatedSlots = 0;
  for (const s of slots) {
    const need = Math.floor(s.n || 0);
    const have = filledByB.get(s.b?.id) || 0;
    const rem = Math.max(0, need - have);
    if (!rem) continue;
    if (AGE_GATED[s.b?.type]) openGatedSlots += rem;
    else openRegularSlots += rem;
  }
  const openAgeGatedOnly = openRegularSlots === 0 && openGatedSlots > 0;

  /* Demographics — garrison reconciled with garrisonCounts(R) */
  const garrison = garrisonCounts(R);
  let civilians = 0, soldiers = 0, inTraining = 0, adults = 0, children = 0, elders = 0, recruitable = 0;
  const couplePairs = new Set();
  const byHome = new Map();
  const roleMap = new Map();
  const idleReasons = new Map();
  let idleTotal = 0;

  for (const p of list) {
    const age = V.age(p);
    const name = V.name(p);
    const role = V.trade(p);
    const kinTag = kinTagFor(V, p);
    const idleInfo = idleReasonFor(R, V, p, openAgeGatedOnly);

    if (p.m > 0) soldiers++;
    else if (p.m < 0) inTraining++;
    else civilians++;

    if (age < ADULT) children++;
    else {
      adults++;
      if (age > 62) elders++;
      if (!p.m && age >= RECRUIT_MIN && age <= RECRUIT_MAX) recruitable++;
    }

    if (p.wed && p.id < p.wed && V.by(p.wed)) {
      couplePairs.add(`${p.id}-${p.wed}`);
    }

    /* Household grouping */
    const hid = p.h || "__camp__";
    if (!byHome.has(hid)) byHome.set(hid, []);
    byHome.get(hid).push({
      id: p.id,
      name,
      age,
      role,
      kinTag,
      isChild: age < ADULT,
      isSoldier: p.m > 0,
      isIdle: !!idleInfo,
      idleLabel: idleInfo ? idleInfo.label : "",
      hp: Math.round(p.hp || 100),
    });

    /* Workforce allocation by role */
    if (p.m > 0) {
      const k = "Soldier";
      const r = roleMap.get(k) || { role: k, count: 0, category: "defense" };
      r.count++;
      roleMap.set(k, r);
    } else if (p.m < 0) {
      const k = "In training";
      const r = roleMap.get(k) || { role: k, count: 0, category: "defense" };
      r.count++;
      roleMap.set(k, r);
    } else if (p.w) {
      const isPaused = !!(R.stopped && R.stopped[p.w]);
      const k = isPaused ? `${role} (paused)` : role;
      const r = roleMap.get(k) || { role: k, count: 0, category: p.w === "crew" ? "builders" : "work", paused: isPaused };
      r.count++;
      roleMap.set(k, r);
    }

    /* Idle grouping */
    if (idleInfo) {
      idleTotal++;
      const g = idleReasons.get(idleInfo.key) || {
        key: idleInfo.key,
        label: idleInfo.label,
        detail: idleInfo.detail,
        count: 0,
        people: [],
      };
      g.count++;
      g.people.push({ id: p.id, name, age, role });
      idleReasons.set(idleInfo.key, g);
    }
  }

  /* Build household list aligned with R.rooms (including vacant homes!) */
  const households = [];
  const seenHomes = new Set();
  for (const r of rooms) {
    const b = r.b;
    if (!b || !b.id) continue;
    seenHomes.add(b.id);
    const members = (byHome.get(b.id) || []).sort((a, b) => b.age - a.age || a.name.localeCompare(b.name));
    households.push({
      id: b.id,
      buildingType: b.type,
      label: buildingLabel(b.type),
      capacity: r.n || 0,
      occupied: members.length,
      vacant: Math.max(0, (r.n || 0) - members.length),
      isBarracks: MESS.has(b.type),
      coords: Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : null,
      members,
    });
  }

  /* Add any home IDs present on villagers that weren't in R.rooms */
  for (const [hid, members] of byHome.entries()) {
    if (hid === "__camp__" || seenHomes.has(hid)) continue;
    const b = V?.block?.(hid);
    households.push({
      id: hid,
      buildingType: b?.type || "house",
      label: b ? buildingLabel(b.type) : "Home",
      capacity: members.length,
      occupied: members.length,
      vacant: 0,
      isBarracks: b ? MESS.has(b.type) : false,
      coords: b && Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : null,
      members: members.sort((a, b) => b.age - a.age),
    });
  }

  /* Unhoused / settlers' camp group */
  const unhoused = byHome.get("__camp__") || [];
  if (unhoused.length) {
    households.unshift({
      id: "__camp__",
      buildingType: "camp",
      label: bedInfo.open > 0 ? "Settlers' camp & open ground" : "Settlers' camp",
      capacity: bedInfo.tents,
      occupied: unhoused.length,
      vacant: Math.max(0, bedInfo.tents - unhoused.length),
      isBarracks: false,
      isCamp: true,
      coords: null,
      members: unhoused.sort((a, b) => b.age - a.age),
    });
  }

  /* Workforce roles sorted by headcount */
  const workforce = [...roleMap.values()].sort((a, b) => b.count - a.count || a.role.localeCompare(b.role));

  /* Idle breakdown sorted by count */
  const idleGroups = [...idleReasons.values()].sort((a, b) => b.count - a.count);

  /* Recent life events from V.log and graves */
  const rawLog = Array.isArray(V?.log) ? [...V.log].reverse().slice(0, 12) : [];
  let birthsCount = 0, deathsCount = 0, arrivalsCount = 0;
  const lifeEvents = rawLog.map(([yr, text]) => {
    let kind = "move";
    if (/was born/i.test(text)) { kind = "birth"; birthsCount++; }
    else if (/died|fell in battle/i.test(text)) { kind = "death"; deathsCount++; }
    else if (/moved in|came by (caravan|boat)/i.test(text)) { kind = "arrival"; arrivalsCount++; }
    return { year: Math.floor(yr), text, kind };
  });
  const totalGraves = Array.isArray(R?.graves?.L) ? R.graves.L.length : 0;

  const want = Math.round(R?.want || 0);
  const folkCount = Math.round(R?.folk || civilians);
  const staffingPct = Math.round(Math.min(1, R?.work ?? 1) * 100);
  const occupancyPct = bedInfo.all > 0 ? Math.round((bedInfo.n / bedInfo.all) * 100) : 0;

  return {
    summary: {
      total: list.length || bedInfo.n,
      civilians,
      soldiers: garrison.totalSoldiers > 0 || (Array.isArray(R?.men) && R.men.length > 0) ? garrison.totalSoldiers : soldiers,
      inTraining: garrison.training > 0 || R?.queue ? garrison.training : inTraining,
      garrison,
      adults,
      children,
      elders,
      recruitable,
      marriedCouples: couplePairs.size,
      moodPct: Math.round((V?.mood ?? 0.7) * 100),
      beds: bedInfo,
      bedsLine: bedsLine(R || {}),
      bedsSay: bedsSay(R || {}),
      occupancyPct,
      want,
      folk: folkCount,
      shortfall: Math.max(0, want - folkCount),
      staffingPct,
      idleTotal,
      totalGraves,
      birthsLogged: birthsCount,
      deathsLogged: deathsCount,
      arrivalsLogged: arrivalsCount,
    },
    households,
    workforce,
    idle: {
      total: idleTotal,
      groups: idleGroups,
    },
    lifeEvents,
  };
}

/* Render the phone-first Town Census sheet. */
export function renderTownCensusSheet(el, data, opts = {}) {
  const { onGoTo, onOpenFolk, onOpenHealth, onOpenMorale, onRefresh } = opts;
  const s = data.summary;
  const b = s.beds;
  const nodes = [];

  /* KPI Strip */
  nodes.push(el("div", { class: "tc-kpis" },
    el("div", { class: "tc-kpi" },
      el("span", {}, "Population"),
      el("b", {}, fmtInt(s.total)),
      el("small", {}, `${s.adults} adult · ${s.children} child`)),
    el("div", { class: `tc-kpi${b.out > 0 ? " warn" : ""}` },
      el("span", {}, "Home beds"),
      el("b", {}, `${fmtInt(Math.max(0, b.n - b.out))}/${fmtInt(b.homes)}`),
      el("small", {}, b.out > 0 ? `${b.out} unhoused` : `${b.all - b.n} spare`)),
    el("div", { class: `tc-kpi${s.shortfall > 0 ? " warn" : ""}` },
      el("span", {}, "Staffing"),
      el("b", {}, `${s.staffingPct}%`),
      el("small", {}, s.shortfall > 0 ? `Short ${s.shortfall} hands` : `${s.want} jobs filled`)),
    el("div", { class: "tc-kpi" },
      el("span", {}, "Idle"),
      el("b", {}, fmtInt(s.idleTotal)),
      el("small", {}, `${s.marriedCouples} ${s.marriedCouples === 1 ? "couple" : "couples"}`))));

  /* Bed occupancy vs capacity */
  nodes.push(el("h3", { class: "tc-h" }, "Beds & housing"));
  const pctFill = Math.min(100, Math.round((b.n / Math.max(1, b.all)) * 100));
  const bar = el("div", { class: `tc-bar${b.out > 0 ? " warn" : ""}` },
    el("i", { style: `width:${pctFill}%` }));
  nodes.push(el("div", { class: "tc-card" },
    el("div", { class: "tc-card-head" },
      el("b", {}, s.bedsLine),
      el("span", {}, `${s.occupancyPct}% of total beds`)),
    bar,
    el("p", { class: "tc-say" }, s.bedsSay || "No residents yet.")));

  /* Workforce allocation by role */
  nodes.push(el("h3", { class: "tc-h" }, "Workforce by role"));
  if (data.workforce.length) {
    const grid = el("div", { class: "tc-roles" });
    for (const w of data.workforce) {
      grid.append(el("div", { class: `tc-role${w.paused ? " is-paused" : ""}` },
        el("span", {}, w.role),
        el("b", {}, fmtInt(w.count))));
    }
    nodes.push(grid);
  } else {
    nodes.push(el("p", { class: "tc-note" }, "No assigned trades yet. Build workplaces to assign hands."));
  }

  /* Who is idle and why */
  nodes.push(el("h3", { class: "tc-h" }, `Idle & unassigned (${fmtInt(data.idle.total)})`));
  if (data.idle.groups.length) {
    const idleList = el("div", { class: "tc-idle-list" });
    for (const g of data.idle.groups) {
      const sample = g.people.slice(0, 5).map((p) => `${p.name} (${p.age})`).join(", ");
      const more = g.people.length > 5 ? ` +${g.people.length - 5} more` : "";
      idleList.append(el("div", { class: `tc-idle-row key-${g.key}` },
        el("div", { class: "tc-idle-head" },
          el("b", {}, g.label),
          el("em", {}, String(g.count))),
        el("small", {}, g.detail),
        el("span", { class: "tc-people-line" }, `${sample}${more}`)));
    }
    nodes.push(idleList);
  } else {
    nodes.push(el("p", { class: "tc-note" }, "Every resident has an active role."));
  }

  /* Households with members and ages */
  nodes.push(el("h3", { class: "tc-h" }, `Households (${data.households.length})`));
  if (data.households.length) {
    const hhList = el("div", { class: "tc-hh-list" });
    for (const h of data.households) {
      const head = el("div", { class: "tc-hh-head" },
        el("div", {},
          el("b", {}, h.label),
          el("small", {}, `${h.occupied} of ${h.capacity} ${h.capacity === 1 ? "bed" : "beds"}${h.vacant ? ` · ${h.vacant} open` : ""}`)),
        h.coords && onGoTo
          ? el("button", { type: "button", class: "tc-go", onclick: () => onGoTo(h.coords[0], h.coords[1]) }, "See")
          : el("span", { class: `tc-pill${h.isCamp ? " warn" : ""}` }, h.isCamp ? "Camp" : h.isBarracks ? "Garrison" : "Home"));

      const membersBox = el("div", { class: "tc-members" });
      if (h.members.length) {
        for (const m of h.members) {
          membersBox.append(el("div", { class: "tc-member" },
            el("b", {}, `${m.name}, ${m.age}`),
            el("span", {}, `${m.role} · ${m.kinTag}`)));
        }
      } else {
        membersBox.append(el("small", { class: "tc-empty" }, "Vacant — ready for new settlers."));
      }

      hhList.append(el("div", { class: `tc-hh${h.isCamp ? " is-camp" : ""}`, "data-home": h.id }, head, membersBox));
    }
    nodes.push(hhList);
  } else {
    nodes.push(el("p", { class: "tc-note" }, "No houses built yet."));
  }

  /* Life events (marriages, births, deaths) */
  nodes.push(el("h3", { class: "tc-h" }, "Families & life events"));
  nodes.push(el("p", { class: "tc-note" },
    `${s.marriedCouples} married ${s.marriedCouples === 1 ? "couple" : "couples"} · ${s.children} ${s.children === 1 ? "child" : "children"} · ${s.totalGraves} ${s.totalGraves === 1 ? "grave" : "graves"} recorded.`));
  if (data.lifeEvents.length) {
    const evList = el("div", { class: "tc-events" });
    for (const ev of data.lifeEvents.slice(0, 8)) {
      evList.append(el("div", { class: `tc-ev kind-${ev.kind}` },
        el("span", { class: "tc-yr" }, String(ev.year)),
        el("span", {}, ev.text)));
    }
    nodes.push(evList);
  }

  /* Footer actions */
  const foot = el("div", { class: "acts tc-acts" });
  if (onOpenHealth) foot.append(el("button", { type: "button", class: "act", onclick: onOpenHealth }, "Health & healers"));
  if (onOpenMorale) foot.append(el("button", { type: "button", class: "act", onclick: onOpenMorale }, "Faith & morale"));
  if (onOpenFolk) foot.append(el("button", { type: "button", class: "act", onclick: onOpenFolk }, "All villagers"));
  if (onRefresh) foot.append(el("button", { type: "button", class: "act go", onclick: onRefresh }, "Refresh"));
  if (foot.childNodes.length) nodes.push(foot);

  return nodes;
}

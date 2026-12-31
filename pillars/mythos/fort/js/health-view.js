/* Health & healer legibility (fort180).
   Read-only diagnosis of wounded soldiers, unwell/sick villagers, healer ward
   capacity, litter teams, medicine stock, apothecary output, bathhouse hygiene
   bonus, and projected recovery times. Zero simulation constants changed. */
import { BEDS, MEND, bedsIn, LAME, HURT } from "./ward.js";
import { TYPES } from "./pieces.js";
import { U } from "./realm.js";

const fmtInt = (n) => Math.round(n || 0).toLocaleString("en-US");
const fmtSec = (s) => {
  const n = Math.max(0, Math.ceil(s || 0));
  if (n < 60) return `${n}s`;
  const m = Math.floor(n / 60), r = n % 60;
  return r ? `${m}m ${r}s` : `${m}m`;
};
const fmtMin = (m) => {
  const n = Math.max(1, Math.ceil(m || 0));
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60), r = n % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
};

function buildingSize(b) {
  if (!b || !Array.isArray(b.foot)) return 1;
  return Math.max(1, Math.min(4, Math.sqrt((b.foot[2] || 1) * (b.foot[3] || 1)) / 2));
}

function soldierName(R, m) {
  const p = R.people?.L?.find((q) => q.m === m.id);
  if (p) return R.people.name(p);
  return (U[m.u] && U[m.u].name) || "Soldier";
}

function villagerCeiling(R, age) {
  const heals = R.heals || 0;
  const bathBonus = R.baths?.health?.() || 0;
  const base = Math.max(40, Math.min(100, 92 + (heals > 0 ? 8 : 0) + bathBonus - Math.max(0, age - 55) * 1.2));
  const hearthTop = R.hearths?.top ? R.hearths.top() : 100;
  return Math.round(Math.min(hearthTop, base));
}

export function computeHealthView(R) {
  const town = R?.w?.town ? R.w.town() : [];
  const works = R?.works || {};
  const ward = R?.ward || null;
  const people = R?.people || null;
  const men = Array.isArray(R?.men) ? R.men : [];
  const res = R?.res || {};
  const cap = R?.cap || {};

  /* 1. Medicine & Apothecary */
  const medicineStock = Math.floor(res.medicine || 0);
  const medicineCap = Math.max(1, Math.floor(cap.medicine || 40));
  const medicineActive = medicineStock > 0;
  const boostMult = medicineActive ? 1.5 : 1;

  const apothecaries = town
    .filter((b) => b && b.type === "apothecary" && !works[b.id])
    .map((b) => {
      const paused = !!(R.stopped && R.stopped[b.id]);
      const statusText = paused
        ? "Paused by player."
        : (R.trades?.say ? R.trades.say(b) : "") ||
          ((res.honey || 0) >= 3 || (res.wine || 0) >= 3
            ? "Brewing 4 medicine from 3 honey or wine."
            : "Waiting on honey or wine.");
      return {
        id: b.id,
        level: b.level || 1,
        paused,
        statusText,
        coords: Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : null,
      };
    });

  /* 2. Bathhouse hygiene & health bonus */
  const bathhouses = town.filter((b) => b && b.type === "bathhouse" && !works[b.id]);
  const bathSeats = R?.baths?.places ? R.baths.places() : bathhouses.length * 40;
  const bathClean = R?.baths ? Math.round((R.baths.clean || 0) * 100) : 0;
  const bathHeat = R?.baths ? Math.round((R.baths.heat || 0) * 100) : 0;
  const bathHealthBonus = R?.baths?.health ? Number(R.baths.health().toFixed(1)) : 0;
  const bathSay = R?.baths?.say ? R.baths.say() : "";

  /* 3. Healer houses, beds & litter teams */
  const healerBuildings = ward?.houses
    ? ward.houses()
    : town.filter((b) => b && b.type === "healer" && !works[b.id]);

  const litterTeams = Array.isArray(ward?.teams) ? ward.teams : [];
  const carriedIds = new Set(litterTeams.map((t) => t.w));

  let bedsTotal = 0;
  let bedsUsed = 0;
  let inboundTotal = 0;
  let healersStaffed = 0;
  let bestMendRate = MEND[1];

  const wards = healerBuildings.map((b) => {
    const lv = Math.max(1, Math.min(BEDS.length - 1, b.level || 1));
    const beds = bedsIn(lv, buildingSize(b));
    const inside = ward?.inside ? ward.inside(b) : men.filter((m) => m.hp > 0 && m.inn === b.id);
    const inbound = men.filter((m) => !m.side && m.hp > 0 && m.sick === b.id && !m.inn);
    const staff = people?.staff ? people.staff(b.id) : [];
    const mendRate = (MEND[lv] || MEND[1]) * boostMult;
    if (mendRate > bestMendRate) bestMendRate = mendRate;

    bedsTotal += beds;
    bedsUsed += inside.length;
    inboundTotal += inbound.length;
    healersStaffed += staff.length;

    return {
      id: b.id,
      label: `${(TYPES.healer && TYPES.healer.label) || "Healer"} Lv ${lv}`,
      level: lv,
      beds,
      used: inside.length,
      free: Math.max(0, beds - inside.length),
      inbound: inbound.length,
      staffCount: staff.length,
      staffNames: staff.map((p) => people.name(p)),
      mendRate: Number(mendRate.toFixed(1)),
      coords: Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : null,
    };
  });

  const fieldHealers = men.filter((m) => !m.side && m.hp > 0 && U[m.u]?.art).length;

  /* 4. Wounded soldiers & unwell/sick villagers */
  const patients = [];
  const wardById = new Map(wards.map((w) => [w.id, w]));

  for (const m of men) {
    if (m.side || m.hp <= 0) continue;
    const maxHp = Math.max(1, m.max || U[m.u]?.hp || 100);
    const ratio = m.hp / maxHp;
    if (ratio >= HURT && !m.inn) continue;

    const pct = Math.round(ratio * 100);
    const severity = ratio < LAME ? "critical" : ratio < 0.7 ? "wounded" : "recovering";
    const severityLabel = severity === "critical" ? "Critical" : severity === "wounded" ? "Wounded" : "Recovering";

    let assignment = "Waiting for treatment";
    let etaText = "No healer built";
    let etaSec = null;

    if (m.inn) {
      const w = wardById.get(m.inn);
      const rate = w ? w.mendRate : MEND[1] * boostMult;
      etaSec = Math.ceil(Math.max(0, maxHp - m.hp) / Math.max(0.1, rate));
      assignment = w ? `In bed (${w.label})` : "In healer bed";
      etaText = `${fmtSec(etaSec)}${medicineActive ? " (meds)" : ""}`;
    } else if (carriedIds.has(m.id)) {
      assignment = "On litter to Healer";
      etaSec = wards.length ? Math.ceil(Math.max(0, maxHp - m.hp) / Math.max(0.1, bestMendRate)) : null;
      etaText = etaSec ? `~${fmtSec(etaSec)} once bedded` : "In transit";
    } else if (m.sick) {
      assignment = "Walking to Healer";
      etaSec = wards.length ? Math.ceil(Math.max(0, maxHp - m.hp) / Math.max(0.1, bestMendRate)) : null;
      etaText = etaSec ? `~${fmtSec(etaSec)} once bedded` : "Walking";
    } else if (wards.length) {
      assignment = bedsUsed >= bedsTotal ? "Waiting — all beds full" : "Waiting for escort/bed";
      etaSec = Math.ceil(Math.max(0, maxHp - m.hp) / Math.max(0.1, bestMendRate));
      etaText = `~${fmtSec(etaSec)} once bedded`;
    }

    patients.push({
      kind: "soldier",
      id: `m:${m.id}`,
      name: soldierName(R, m),
      role: (U[m.u] && U[m.u].name) || "Soldier",
      hp: Math.ceil(m.hp),
      maxHp: Math.ceil(maxHp),
      pct,
      severity,
      severityLabel,
      assignment,
      etaSec,
      etaText,
      needsLitter: ratio < LAME && !m.inn,
      coords: Number.isFinite(m.x) && Number.isFinite(m.y) ? [m.x, m.y] : null,
    });
  }

  const healsCount = R?.heals || wards.length;
  const villagerRecoveryPerMin = R?.hungry ? -7 : 2 + 2 * Math.min(3, healsCount);

  if (people && Array.isArray(people.L)) {
    for (const p of people.L) {
      if (p.m) continue; // soldiers tracked above
      const hp = Number.isFinite(p.hp) ? p.hp : 100;
      if (hp >= 85) continue;
      const age = people.age ? people.age(p) : 30;
      const top = villagerCeiling(R, age);
      const pct = Math.round(hp);
      const severity = hp < 45 ? "critical" : hp < 65 ? "sick" : "weak";
      const severityLabel = severity === "critical" ? "Severe" : severity === "sick" ? "Sick" : "Weak";
      const missing = Math.max(0, top - hp);

      let assignment = "Resting at home";
      let etaText = "At ceiling";
      if (R?.hungry) {
        assignment = "Losing health — town is hungry";
        etaText = "-7 HP/min";
      } else if (missing <= 0) {
        assignment = `At health ceiling (${top}%)`;
        etaText = "Stable";
      } else {
        const medDose = hp < 60 && medicineStock >= 1;
        const effectiveMissing = medDose ? Math.max(0, missing - 25) : missing;
        const mins = effectiveMissing / Math.max(1, villagerRecoveryPerMin);
        assignment = medDose
          ? "Queued for medicine dose (+25 HP)"
          : healsCount > 0
            ? `Tended by town healer (+${villagerRecoveryPerMin} HP/min)`
            : `Natural recovery (+${villagerRecoveryPerMin} HP/min)`;
        etaText = mins <= 0.5 ? "< 1 min (meds)" : `~${fmtMin(mins)} to ${top}%`;
      }

      const pos = people.at ? people.at(p) : null;
      patients.push({
        kind: "villager",
        id: `p:${p.id}`,
        name: people.name ? people.name(p) : "Villager",
        role: (people.trade && people.trade(p)) || `Age ${age}`,
        age,
        hp: Math.round(hp),
        maxHp: top,
        pct,
        severity,
        severityLabel,
        assignment,
        etaText,
        coords: Array.isArray(pos) && pos.length >= 2 ? [pos[0], pos[1]] : null,
      });
    }
  }

  const sevRank = { critical: 0, wounded: 1, sick: 1, weak: 2, recovering: 3 };
  patients.sort((a, b) => (sevRank[a.severity] ?? 9) - (sevRank[b.severity] ?? 9) || a.pct - b.pct);

  const woundedSoldiers = patients.filter((p) => p.kind === "soldier").length;
  const sickVillagers = patients.filter((p) => p.kind === "villager").length;
  const criticalCount = patients.filter((p) => p.severity === "critical").length;

  /* 5. Plain-words verdict */
  let statusTone = "ok";
  let status = "Town is in good health — no wounded or sick patients.";
  let suggestion = wards.length
    ? `${bedsTotal} healer ${bedsTotal === 1 ? "bed" : "beds"} ready${medicineActive ? ` with ${medicineStock} medicine stocked (+50% mend speed)` : ""}.`
    : "Build a Healer to treat wounded soldiers and raise villager health recovery.";

  if (R?.hungry) {
    statusTone = "bad";
    status = `Hunger is draining health (-7 HP/min) across the town.`;
    suggestion = "Refill food stores immediately — villagers cannot recover while the town is hungry.";
  } else if (criticalCount > 0 && wards.length === 0) {
    statusTone = "bad";
    status = `${criticalCount} critical ${criticalCount === 1 ? "patient" : "patients"} with no Healer built.`;
    suggestion = "Build a Healer right away so litter teams can bring in critically wounded soldiers.";
  } else if (patients.length > 0 && bedsUsed >= bedsTotal && woundedSoldiers > bedsTotal) {
    statusTone = "warn";
    status = `Healer beds full (${bedsUsed}/${bedsTotal}) — ${woundedSoldiers - bedsUsed} wounded waiting.`;
    suggestion = "Upgrade your Healer or build another to add beds, and keep medicine stocked for 1.5× faster recovery.";
  } else if (patients.length > 0 && !medicineActive) {
    statusTone = "warn";
    status = `${patients.length} ${patients.length === 1 ? "patient" : "patients"} recovering without medicine.`;
    suggestion = apothecaries.length
      ? "Medicine is empty. Supply honey or wine to your Apothecary for +50% faster ward healing and +25 HP villager doses."
      : "Build an Apothecary (honey or wine → medicine) to speed ward recovery by 50% and dose sick villagers.";
  } else if (patients.length > 0) {
    statusTone = "ok";
    status = `${patients.length} ${patients.length === 1 ? "patient" : "patients"} under care — recovery on track.`;
    suggestion = `Medicine active (${medicineStock}/${medicineCap}, +50% mend speed). Villagers recover at +${villagerRecoveryPerMin} HP/min.`;
  }

  return {
    summary: {
      totalPatients: patients.length,
      woundedSoldiers,
      sickVillagers,
      criticalCount,
      bedsUsed,
      bedsTotal,
      bedsFree: Math.max(0, bedsTotal - bedsUsed),
      inboundTotal,
      litterTeams: litterTeams.length,
      healersStaffed,
      fieldHealers,
      medicineStock,
      medicineCap,
      medicineActive,
      boostLabel: medicineActive ? "1.5× (Medicine)" : "1.0× (No meds)",
      villagerRecoveryPerMin,
      hungry: !!R?.hungry,
    },
    wards,
    apothecaries,
    bathhouse: {
      count: bathhouses.length,
      seats: bathSeats,
      cleanPct: bathClean,
      heatPct: bathHeat,
      healthBonus: bathHealthBonus,
      say: bathSay,
    },
    patients,
    status,
    statusTone,
    suggestion,
  };
}

export function renderHealthSheet(el, data, { onGoTo, onOpenCensus, onRefresh } = {}) {
  const s = data.summary;
  const nodes = [];

  /* Banner */
  nodes.push(el("div", { class: `hv-banner hv-${data.statusTone}`, role: "status", "data-health-status": data.statusTone },
    el("b", {}, data.status),
    data.suggestion ? el("p", {}, data.suggestion) : null));

  /* 4-KPI Strip */
  nodes.push(el("div", { class: "hv-kpis" },
    el("div", { class: `hv-kpi${s.criticalCount > 0 ? " is-bad" : s.totalPatients > 0 ? " is-warn" : ""}` },
      el("span", {}, "Patients"),
      el("b", {}, fmtInt(s.totalPatients)),
      el("small", {}, `${s.woundedSoldiers} sold · ${s.sickVillagers} folk`)),
    el("div", { class: `hv-kpi${s.bedsTotal > 0 && s.bedsUsed >= s.bedsTotal ? " is-warn" : ""}` },
      el("span", {}, "Ward beds"),
      el("b", {}, `${fmtInt(s.bedsUsed)}/${fmtInt(s.bedsTotal)}`),
      el("small", {}, s.litterTeams ? `${s.litterTeams} litter active` : `${s.bedsFree} open`)),
    el("div", { class: `hv-kpi${!s.medicineActive ? " is-warn" : ""}` },
      el("span", {}, "Medicine"),
      el("b", {}, `${fmtInt(s.medicineStock)}/${fmtInt(s.medicineCap)}`),
      el("small", {}, s.medicineActive ? "1.5× mend" : "No boost")),
    el("div", { class: "hv-kpi" },
      el("span", {}, "Recovery"),
      el("b", {}, s.hungry ? "-7/m" : `+${s.villagerRecoveryPerMin}/m`),
      el("small", {}, data.bathhouse.count ? `+${data.bathhouse.healthBonus} bath cap` : "No bathhouse"))));

  /* Patients list */
  nodes.push(el("h3", { class: "hv-h" }, `Wounded & sick (${data.patients.length})`));
  if (data.patients.length) {
    const list = el("div", { class: "hv-list" });
    for (const p of data.patients.slice(0, 16)) {
      list.append(el("div", { class: `hv-row sev-${p.severity}`, "data-patient": p.id },
        el("div", { class: "hv-main" },
          el("div", { class: "hv-head" },
            el("b", {}, p.name),
            el("span", { class: `hv-pill sev-${p.severity}` }, `${p.severityLabel} · ${p.pct}%`)),
          el("small", {}, `${p.role} · ${p.assignment}`),
          el("div", { class: "hv-bar" }, el("i", { style: `width:${Math.max(4, Math.min(100, p.pct))}%` }))),
        el("div", { class: "hv-side" },
          el("b", { class: "hv-eta" }, p.etaText),
          onGoTo && p.coords
            ? el("button", { type: "button", class: "hv-go", onclick: () => onGoTo(p.coords[0], p.coords[1]) }, "See")
            : null)));
    }
    nodes.push(list);
  } else {
    nodes.push(el("p", { class: "hv-note" }, "Every soldier and villager is healthy right now."));
  }

  /* Healers & Ward capacity */
  nodes.push(el("h3", { class: "hv-h" }, `Healers & wards (${data.wards.length})`));
  if (data.wards.length) {
    const wList = el("div", { class: "hv-list" });
    for (const w of data.wards) {
      wList.append(el("div", { class: "hv-card" },
        el("div", { class: "hv-head" },
          el("b", {}, w.label),
          el("span", {}, `${w.used}/${w.beds} beds · ${w.mendRate} HP/s`)),
        el("small", {},
          `${w.staffCount ? `Staff: ${w.staffNames.slice(0, 3).join(", ")}` : "Unstaffed"}${w.inbound ? ` · ${w.inbound} on the way` : ""}`),
        onGoTo && w.coords
          ? el("button", { type: "button", class: "hv-go", onclick: () => onGoTo(w.coords[0], w.coords[1]) }, "See")
          : null));
    }
    nodes.push(wList);
  } else {
    nodes.push(el("p", { class: "hv-note" }, "No Healer built yet. Build one to add ward beds and raise villager health recovery."));
  }

  /* Apothecary & Bathhouse */
  nodes.push(el("h3", { class: "hv-h" }, "Medicine & hygiene"));
  const careBox = el("div", { class: "hv-list" });
  if (data.apothecaries.length) {
    for (const a of data.apothecaries) {
      careBox.append(el("div", { class: "hv-card" },
        el("div", { class: "hv-head" },
          el("b", {}, `Apothecary Lv ${a.level}`),
          el("span", {}, `${s.medicineStock}/${s.medicineCap} jars`)),
        el("small", {}, a.statusText)));
    }
  } else {
    careBox.append(el("div", { class: "hv-card" },
      el("div", { class: "hv-head" }, el("b", {}, "Apothecary"), el("span", {}, "None built")),
      el("small", {}, "Turns honey or wine into medicine (1.5× ward speed & +25 HP villager doses).")));
  }

  careBox.append(el("div", { class: "hv-card" },
    el("div", { class: "hv-head" },
      el("b", {}, data.bathhouse.count ? `Bathhouse (${data.bathhouse.count})` : "Bathhouse"),
      el("span", {}, data.bathhouse.count ? `${data.bathhouse.cleanPct}% clean · +${data.bathhouse.healthBonus} HP cap` : "None built")),
    el("small", {}, data.bathhouse.say || (data.bathhouse.count
      ? `${data.bathhouse.seats} seats · ${data.bathhouse.heatPct}% heated.`
      : "A Bathhouse raises villager health ceilings and adds town cheer."))));
  nodes.push(careBox);

  /* Actions */
  const acts = el("div", { class: "acts hv-acts" });
  if (onOpenCensus) acts.append(el("button", { type: "button", class: "act", onclick: onOpenCensus }, "Town census"));
  if (onRefresh) acts.append(el("button", { type: "button", class: "act go", onclick: onRefresh }, "Refresh"));
  if (acts.childNodes.length) nodes.push(acts);

  return nodes;
}

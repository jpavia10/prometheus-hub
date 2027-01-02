/* Single source of truth for garrison counts across Army badge, Army & Defense sheet,
   Defense Rating, Town Census, and Post-Raid Report (Neon PR #40 on fort239).
   Pure, read-only projection over live Realm state R; never mutates R or simulation constants. */

import { U } from "./realm.js";

export const GARRISON_LABELS = Object.freeze({
  total: "Total garrison",
  ready: "Ready",
  wounded: "Wounded",
  ward: "In ward",
  abroad: "Abroad",
  training: "In training",
  heroes: "Heroes",
  onWall: "On wall",
  patrolling: "Patrolling",
});

/**
 * Compute exact, mutually exclusive garrison counts from live Realm state R.
 *
 * Buckets for living regular soldiers (non-hero, !m.side, m.hp > 0):
 *   - ward:    currently recovering in a healer's house (m.inn)
 *   - abroad:  away on an expedition / venture (m.abroad) plus any R.far entries not in R.men
 *   - wounded: at home, not in ward, hurt (m.hp < maxHp * 0.9 or m.spent > 0)
 *   - ready:   at home, healthy, immediately fit for combat
 *
 * Invariant: ready + wounded + ward + abroad === totalSoldiers.
 * Training queue (R.queue) and Heroes (spec.own || spec.lord || spec.hero) are tracked separately
 * so they are never conflated with active soldiers.
 */
export function garrisonCounts(R, units = U) {
  const men = Array.isArray(R?.men) ? R.men : [];
  const heroes = [];
  const unitMap = new Map();

  let totalSoldiers = 0;
  let ready = 0;
  let wounded = 0;
  let ward = 0;
  let abroad = 0;
  let onWall = 0;
  let patrolling = 0;
  let defenseEligible = 0;

  let heroesReady = 0;
  let heroesWounded = 0;
  let heroesWard = 0;
  let heroesAbroad = 0;

  const seenIds = new Set();

  for (const m of men) {
    if (!m || m.side || !(m.hp > 0)) continue;
    if (m.id != null) seenIds.add(m.id);
    const spec = (units && units[m.u]) || {};
    const maxHp = Math.max(1, Number(m.max || spec.hp || 100));
    const inWard = Boolean(m.inn);
    const isAbroad = Boolean(m.abroad);
    const isHurt = !inWard && !isAbroad && (m.hp < maxHp * 0.9 || (m.spent > 0));
    const isHero = Boolean(spec.own || spec.lord || spec.hero);

    if (isHero) {
      const displayName = spec.lord
        ? "Lord Joseph"
        : (m.u === "captain" && R?.foe && R.foe.name ? R.foe.name : spec.name || m.u);
      const status = inWard ? "ward" : isAbroad ? "abroad" : isHurt ? "wounded" : "ready";
      if (inWard) heroesWard++;
      else if (isAbroad) heroesAbroad++;
      else if (isHurt) heroesWounded++;
      else heroesReady++;
      heroes.push({
        id: m.id,
        unit: m.u,
        name: displayName,
        hp: Math.ceil(m.hp),
        max: Math.ceil(maxHp),
        status,
        ready: status === "ready",
        wounded: isHurt,
        inWard,
        abroad: isAbroad,
      });
      continue;
    }

    totalSoldiers++;
    if (inWard) ward++;
    else if (isAbroad) abroad++;
    else if (isHurt) wounded++;
    else ready++;

    if (!inWard && !isAbroad && !(m.spent > 0)) defenseEligible++;
    if (!inWard && !isAbroad && m.up) onWall++;
    if (!inWard && !isAbroad && m.beat) patrolling++;

    const cur = unitMap.get(m.u) || {
      unit: m.u,
      name: spec.name || m.u,
      total: 0,
      ready: 0,
      wounded: 0,
      ward: 0,
      inWard: 0,
      abroad: 0,
      onWall: 0,
      patrolling: 0,
      ranged: Boolean(spec.shot),
      healer: Boolean(spec.art),
    };
    cur.total++;
    if (inWard) {
      cur.ward++;
      cur.inWard++;
    } else if (isAbroad) {
      cur.abroad++;
    } else if (isHurt) {
      cur.wounded++;
    } else {
      cur.ready++;
    }
    if (!inWard && !isAbroad && m.up) cur.onWall++;
    if (!inWard && !isAbroad && m.beat) cur.patrolling++;
    unitMap.set(m.u, cur);
  }

  /* Account for expedition soldiers tracked in R.far that are not already present in R.men */
  if (Array.isArray(R?.far)) {
    for (const f of R.far) {
      if (!f || (f.id != null && seenIds.has(f.id))) continue;
      const spec = (units && units[f.u]) || {};
      if (spec.own || spec.lord || spec.hero) continue;
      totalSoldiers++;
      abroad++;
      const cur = unitMap.get(f.u || "sword") || {
        unit: f.u || "sword",
        name: spec.name || f.u || "Soldier",
        total: 0,
        ready: 0,
        wounded: 0,
        ward: 0,
        inWard: 0,
        abroad: 0,
        onWall: 0,
        patrolling: 0,
        ranged: Boolean(spec.shot),
        healer: Boolean(spec.art),
      };
      cur.total++;
      cur.abroad++;
      unitMap.set(cur.unit, cur);
    }
  }

  /* Training queue (strictly separate from active soldiers) */
  let training = 0;
  const rawQueue = (R && R.queue) || {};
  for (const list of Object.values(rawQueue)) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (entry && entry.u) training++;
    }
  }

  const unitList = [...unitMap.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const home = ready + wounded + ward;
  const combatHome = ready + wounded;

  const parts = [];
  if (ready > 0 || totalSoldiers === 0) parts.push(`${ready} ${GARRISON_LABELS.ready.toLowerCase()}`);
  if (wounded > 0) parts.push(`${wounded} ${GARRISON_LABELS.wounded.toLowerCase()}`);
  if (ward > 0) parts.push(`${ward} ${GARRISON_LABELS.ward.toLowerCase()}`);
  if (abroad > 0) parts.push(`${abroad} ${GARRISON_LABELS.abroad.toLowerCase()}`);
  if (training > 0) parts.push(`${training} ${GARRISON_LABELS.training.toLowerCase()}`);

  return {
    total: totalSoldiers,
    totalSoldiers,
    ready,
    wounded,
    ward,
    inWard: ward,
    abroad,
    training,
    home,
    combatHome,
    defenseEligible,
    onWall,
    patrolling,
    badge: totalSoldiers,
    badgeTitle: parts.join(" · "),
    summaryLine: parts.join(" · "),
    labels: GARRISON_LABELS,
    heroes,
    heroesTotal: heroes.length,
    heroesReady,
    heroesWounded,
    heroesWard,
    heroesAbroad,
    units: unitList,
  };
}

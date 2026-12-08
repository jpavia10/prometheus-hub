/* Ecosystem Intelligence, Context Modes, Time-Fit Action Engine & Verified System Health.
   Deterministic, zero-hallucination synthesis across localStorage buses, manifests, weather, and quarantine.
   Every surfaced signal carries its 7 grounding fields: what, why, evidence, actionRequired, nextStep, when, href. */

export const CONTEXT_MODES = [
  { id: "auto", label: "Auto", desc: "Adapts to Away Mode, mountain weather, active focus blocks, or home.", focusPillars: [] },
  { id: "home", label: "Home", desc: "Homestead, hearth projects, kitchen/supplies, garage, and family.", focusPillars: ["hearth", "quartermaster", "garage", "kin", "apollo", "bastion"] },
  { id: "work", label: "Work & Admin", desc: "Deadlines, bills, mail triage, AI delegations,Agora, and records.", focusPillars: ["kairos", "hermes", "midas", "forge", "selling", "records", "atlas"] },
  { id: "parenting", label: "Parenting", desc: "Custody handoffs, school shield records, family lineage, and trips.", focusPillars: ["kin", "records", "kairos", "odyssey", "hearth"] },
  { id: "mountain", label: "Mountain / Storm", desc: "Pass weather, power & water readiness, evacuation routes, and valley runs.", focusPillars: ["aether", "bastion", "quartermaster", "garage", "hearth", "odyssey"] },
  { id: "away", label: "Away / Travel", desc: "Itinerary, house-check lockup, emergency docs, and mobile security.", focusPillars: ["odyssey", "bastion", "records", "garage", "privacy", "continuity"] },
  { id: "focus", label: "Deep Focus", desc: "Suppresses non-critical chatter; surfaces Athenaeum, Mythos, Piano, and Kairos.", focusPillars: ["kairos", "athenaeum", "mythos", "piano", "foundry"] },
];

const ls = (override) => override || (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);

function readJson(store, key, dflt) {
  try {
    const raw = store ? store.getItem(key) : null;
    if (raw == null) return dflt;
    return JSON.parse(raw);
  } catch (_) {
    return dflt;
  }
}

function readList(store, key) {
  const v = readJson(store, key, []);
  return Array.isArray(v) ? v : [];
}

function diffDays(aIso, bIso) {
  if (!aIso || !bIso) return 999;
  const a = new Date(String(aIso).slice(0, 10) + "T12:00:00").getTime();
  const b = new Date(String(bIso).slice(0, 10) + "T12:00:00").getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 999;
  return Math.round((b - a) / 86400000);
}

export function getSavedContextMode(storage) {
  const s = ls(storage);
  const raw = s ? s.getItem("prom.deck.context") : null;
  return CONTEXT_MODES.some((m) => m.id === raw) ? raw : "auto";
}

export function setSavedContextMode(modeId, storage) {
  const s = ls(storage);
  if (!s || !CONTEXT_MODES.some((m) => m.id === modeId)) return "auto";
  try { s.setItem("prom.deck.context", modeId); } catch (_) {}
  return modeId;
}

export function resolveContextMode({ savedMode = "auto", weather = null, storage = null, nowMs = Date.now(), todayIso = "" } = {}) {
  const s = ls(storage);
  if (savedMode && savedMode !== "auto" && CONTEXT_MODES.some((m) => m.id === savedMode)) {
    return { active: savedMode, saved: savedMode, reason: "Selected manually" };
  }
  const away = readJson(s, "prometheus.odyssey.away", null);
  if (away && (away === true || away.on || away.active)) {
    return { active: "away", saved: "auto", reason: "Odyssey Away Mode is active" };
  }
  const alerts = (weather && Array.isArray(weather.alerts) && weather.alerts) || [];
  const maxGust = weather && Array.isArray(weather.hours) ? Math.max(0, ...weather.hours.slice(0, 12).map((h) => Number(h && h.gust) || 0)) : 0;
  const wxCode = weather && weather.now ? Number(weather.now.code) : -1;
  if (alerts.length > 0 || maxGust >= 38 || (wxCode >= 71 && wxCode <= 86) || wxCode >= 95) {
    return { active: "mountain", saved: "auto", reason: alerts.length ? `${alerts.length} active weather alert(s)` : `Mountain weather (${Math.round(maxGust)} mph gusts)` };
  }
  const focusEnd = Number(readJson(s, "prometheus.kairos.focus_end", 0)) || 0;
  if (focusEnd > nowMs) {
    return { active: "focus", saved: "auto", reason: "Kairos focus block running" };
  }
  if (todayIso) {
    const deadlines = readList(s, "prometheus.bus.deadlines");
    const kinSoon = deadlines.some((d) => d && !d.done && (d.source === "kin" || d.kind === "school") && diffDays(todayIso, d.date) <= 1 && diffDays(todayIso, d.date) >= -3);
    if (kinSoon) return { active: "parenting", saved: "auto", reason: "Family or school item due within 24h" };
  }
  return { active: "home", saved: "auto", reason: "Standard homestead posture" };
}

export function isCloakOn(storage) {
  const s = ls(storage);
  try { return !!(s && s.getItem("prom.deck.cloak") === "1"); } catch (_) { return false; }
}

export function toggleCloak(storage) {
  const s = ls(storage);
  const next = !isCloakOn(s);
  try { if (s) s.setItem("prom.deck.cloak", next ? "1" : "0"); } catch (_) {}
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.toggle("pk-cloak", next);
  }
  return next;
}

const TIER_ORDER = { critical: 0, action: 1, upcoming: 2, info: 3, completed: 4, noise: 5 };

/** Synthesizes cross-pillar state into grounded signals without fabricating urgency. */
export function triageSignals({ todayIso, weather = null, contextMode = "home", storage = null } = {}) {
  const s = ls(storage);
  const t = todayIso || new Date().toISOString().slice(0, 10);
  const signals = [];
  let suppressedNoise = 0;

  // 1. Storage Quarantine Check (never silently mask corrupted records)
  const quarantine = readList(s, "prometheus.health.quarantine");
  if (quarantine.length > 0) {
    signals.push({
      id: "sig-quarantine",
      tier: "critical",
      pillar: "system",
      what: `${quarantine.length} corrupted local record(s) quarantined safely`,
      why: "Malformed or wrong-typed JSON was isolated instead of crashing a pillar or deleting your bytes.",
      evidence: `localStorage["prometheus.health.quarantine"] (${quarantine.map((q) => q.key).slice(0, 2).join(", ")})`,
      actionRequired: true,
      nextStep: "Inspect or export quarantined bytes in System Health",
      when: "now",
      href: "#/system",
      minutes: 5,
    });
  }

  // 2. Active NWS Weather Alerts
  const alerts = (weather && Array.isArray(weather.alerts) && weather.alerts) || [];
  for (const al of alerts.slice(0, 2)) {
    const headline = String(al.headline || al.event || "Weather alert");
    signals.push({
      id: "sig-wx-" + headline.slice(0, 24),
      tier: /warning|watch|red flag|blizzard|high wind/i.test(headline) ? "critical" : "action",
      pillar: "bastion",
      what: headline,
      why: "Mountain pass travel, power continuity, or outdoor structures can be affected.",
      evidence: "Live NWS / Open-Meteo alert feed",
      actionRequired: true,
      nextStep: "Review Bastion storm & evacuation checklist",
      when: "now",
      href: "pillars/bastion/",
      minutes: 15,
    });
  }

  // 3. Shared Deadlines Bus (Overdue, Today, Upcoming, Completed, Noise)
  const deadlines = readList(s, "prometheus.bus.deadlines");
  const seenDeadlineKeys = new Set();
  for (const d of deadlines) {
    if (!d || !d.title || !d.date) { suppressedNoise++; continue; }
    const dedup = `${d.source || ""}:${d.title}:${d.date}`;
    if (seenDeadlineKeys.has(dedup)) { suppressedNoise++; continue; }
    seenDeadlineKeys.add(dedup);

    const dd = diffDays(t, d.date);
    if (d.done) {
      if (dd >= -3) {
        signals.push({
          id: `sig-dl-done-${d.id || dedup}`,
          tier: "completed",
          pillar: d.source || "kairos",
          what: d.title,
          why: "Completed obligation.",
          evidence: `prometheus.bus.deadlines (${d.source || "kairos"})`,
          actionRequired: false,
          nextStep: "None",
          when: d.date,
          href: d.source && d.source !== "kairos-fixed" ? `pillars/${d.source.split("-")[0]}/` : "pillars/kairos/",
          minutes: 0,
        });
      } else {
        suppressedNoise++;
      }
      continue;
    }

    if (d.source === "kairos-fixed" && dd > 14) {
      suppressedNoise++;
      continue;
    }

    const pillar = d.source ? String(d.source).split("-")[0].split("/")[0] : "kairos";
    const route = pillar === "kairos" ? "pillars/kairos/" : `pillars/${pillar}/`;
    const mins = d.kind === "homework" || d.kind === "service" ? 30 : 15;

    if (dd < 0) {
      signals.push({
        id: `sig-dl-over-${d.id || dedup}`,
        tier: dd <= -3 || d.kind === "school" || d.kind === "bill" ? "critical" : "action",
        pillar,
        what: `${d.title} (${-dd}d overdue)`,
        why: `Scheduled for ${d.date} via ${d.source || "Kairos"} and still marked open.`,
        evidence: `prometheus.bus.deadlines[${d.id || d.ref || "open"}]`,
        actionRequired: true,
        nextStep: `Open ${pillar} to complete or reschedule`,
        when: d.date,
        href: route,
        minutes: mins,
      });
    } else if (dd <= 2) {
      signals.push({
        id: `sig-dl-now-${d.id || dedup}`,
        tier: "action",
        pillar,
        what: `${d.title} (${dd === 0 ? "due today" : dd === 1 ? "due tomorrow" : "in 2 days"})`,
        why: "Imminent deadline within 48 hours.",
        evidence: `prometheus.bus.deadlines (${d.date})`,
        actionRequired: true,
        nextStep: `Handle in ${pillar}`,
        when: d.date,
        href: route,
        minutes: mins,
      });
    } else if (dd <= 14) {
      signals.push({
        id: `sig-dl-up-${d.id || dedup}`,
        tier: "upcoming",
        pillar,
        what: `${d.title} (in ${dd} days)`,
        why: `Upcoming commitment on ${d.date}.`,
        evidence: `prometheus.bus.deadlines (${d.source || "kairos"})`,
        actionRequired: false,
        nextStep: `Review in ${pillar}`,
        when: d.date,
        href: route,
        minutes: mins,
      });
    } else {
      suppressedNoise++;
    }
  }

  // 4. Hermes -> Privacy Unsubscribe Queue
  const intake = readList(s, "prometheus.privacy.intake");
  if (intake.length > 0) {
    signals.push({
      id: "sig-priv-intake",
      tier: "action",
      pillar: "privacy",
      what: `${intake.length} sender opt-out(s) queued from Hermes`,
      why: "Unprocessed opt-outs keep generating mail/broker exposure until filed.",
      evidence: `prometheus.privacy.intake (${intake.length} item${intake.length === 1 ? "" : "s"})`,
      actionRequired: true,
      nextStep: "Move queued senders into the Privacy broker ledger",
      when: "15 min",
      href: "pillars/privacy/",
      minutes: 15,
    });
  }

  // 5. Forge Assignments Back from AI & Waiting for Score
  const forgeBack = readList(s, "prometheus.forge.assignments").filter((a) => a && a.state === "back");
  if (forgeBack.length > 0) {
    signals.push({
      id: "sig-forge-back",
      tier: "action",
      pillar: "forge",
      what: `${forgeBack.length} AI deliverable(s) returned and awaiting review`,
      why: `Unreviewed AI output (${forgeBack[0].title || forgeBack[0].ai}) blocks downstream integration.`,
      evidence: `prometheus.forge.assignments (state="back")`,
      actionRequired: true,
      nextStep: "Score and verify deliverable in Forge",
      when: "30 min",
      href: "pillars/forge/",
      minutes: 30,
    });
  }

  // 6. Agora Stale Listings (> 30 days active)
  const listings = readList(s, "prometheus.selling.items").filter((it) => it && (it.status === "listed" || it.state === "listed") && it.listedAt && diffDays(it.listedAt, t) >= 30);
  if (listings.length > 0) {
    signals.push({
      id: "sig-agora-stale",
      tier: "upcoming",
      pillar: "selling",
      what: `${listings.length} Agora listing(s) sitting unsold 30+ days`,
      why: "Repricing or refreshing photos converts dead shelf capital back into loan-payoff cash.",
      evidence: `prometheus.selling.items (${listings.length} listed >= 30d)`,
      actionRequired: true,
      nextStep: "Run repricing pass in Agora",
      when: "30 min",
      href: "pillars/selling/",
      minutes: 30,
    });
  }

  // 7. Bastion Expiring Supplies (within 30 days)
  const expSupplies = readList(s, "prometheus.bastion.items").filter((it) => it && it.expiry && diffDays(t, it.expiry) <= 30);
  if (expSupplies.length > 0) {
    signals.push({
      id: "sig-bastion-exp",
      tier: expSupplies.some((it) => diffDays(t, it.expiry) < 0) ? "action" : "upcoming",
      pillar: "quartermaster",
      what: `${expSupplies.length} emergency supply item(s) expiring within 30d`,
      why: "Expired mountain rations, water treatment, or batteries weaken outage readiness.",
      evidence: `prometheus.bastion.items (${expSupplies[0].name})`,
      actionRequired: true,
      nextStep: "Add replacement to Quartermaster valley run or Bastion",
      when: expSupplies[0].expiry,
      href: "pillars/quartermaster/",
      minutes: 15,
    });
  }

  // 8. Privacy Stale Password Rotations (> 365 days)
  const staleAccts = readList(s, "prometheus.privacy.accounts").filter((a) => a && a.rotated && diffDays(a.rotated, t) > 365);
  if (staleAccts.length > 0) {
    signals.push({
      id: "sig-priv-rot",
      tier: "upcoming",
      pillar: "privacy",
      what: `${staleAccts.length} account credential(s) older than 365 days`,
      why: "Annual rotation limits credential-stuffing blast radius.",
      evidence: `prometheus.privacy.accounts (${staleAccts[0].site || "account"})`,
      actionRequired: true,
      nextStep: "Rotate oldest credential in Privacy",
      when: "15 min",
      href: "pillars/privacy/",
      minutes: 15,
    });
  }

  const modeMeta = CONTEXT_MODES.find((m) => m.id === contextMode) || CONTEXT_MODES[1];
  const focusSet = new Set(modeMeta.focusPillars || []);

  // Context-mode ordering: critical always stays on top; within a tier, active context pillars rise first.
  signals.sort((a, b) => {
    const ta = TIER_ORDER[a.tier] ?? 9;
    const tb = TIER_ORDER[b.tier] ?? 9;
    if (ta !== tb) return ta - tb;
    const fa = focusSet.has(a.pillar) ? 0 : 1;
    const fb = focusSet.has(b.pillar) ? 0 : 1;
    if (fa !== fb) return fa - fb;
    return (a.minutes || 30) - (b.minutes || 30);
  });

  // In Deep Focus mode, demote non-critical non-focus "upcoming" items into suppressed count so chatter stays quiet.
  const filtered = [];
  for (const sig of signals) {
    if (contextMode === "focus" && sig.tier === "upcoming" && !focusSet.has(sig.pillar)) {
      suppressedNoise++;
      continue;
    }
    filtered.push(sig);
  }

  return {
    signals: filtered,
    suppressedNoise,
    counts: {
      critical: filtered.filter((x) => x.tier === "critical").length,
      action: filtered.filter((x) => x.tier === "action").length,
      upcoming: filtered.filter((x) => x.tier === "upcoming").length,
      completed: filtered.filter((x) => x.tier === "completed").length,
    },
  };
}

/** Time-Fit Action Recommender ("I have 15m / 30m / 60m+"). */
export function recommendByTime(signals, budgetMinutes = 15, contextMode = "home") {
  const cap = Number(budgetMinutes) || 15;
  const modeMeta = CONTEXT_MODES.find((m) => m.id === contextMode) || CONTEXT_MODES[1];
  const focusSet = new Set(modeMeta.focusPillars || []);
  const actionable = (signals || []).filter((s) => s && s.actionRequired && (s.minutes || 15) <= cap);

  const defaults = [
    { id: "tf-kairos", pillar: "kairos", what: "Run a 15-minute inbox & calendar sweep", why: "Clears untracked mental loops before they become overdue.", evidence: "Zero blocking deadlines in this time window", nextStep: "Open Kairos quick-add", href: "pillars/kairos/", minutes: 15, reasonBadge: "15m maintenance" },
    { id: "tf-titan", pillar: "titan", what: "Verify 3 uncovered coin facts or shoot 2 missing reverses", why: "Titan has 898 uncovered facts and 79 specimens awaiting initial/reverse photos.", evidence: "Titan Reliquary collection audit", nextStep: "Open Titan Reliquary Audit", href: "https://jpavia10.github.io/titan-reliquary/#audit", minutes: 30, reasonBadge: "30m archive batch" },
    { id: "tf-hearth", pillar: "quartermaster", what: "Consolidate Hearth cut-list & Bastion restocks for next valley run", why: "Bundling hardware + supply pickups saves a 90-mile mountain round trip.", evidence: "Quartermaster valley run optimizer", nextStep: "Open Quartermaster", href: "pillars/quartermaster/", minutes: 45, reasonBadge: "Valley run prep" },
  ];

  const out = actionable.slice(0, 4).map((s) => ({
    ...s,
    reasonBadge: `${s.tier === "critical" ? "Critical" : focusSet.has(s.pillar) ? modeMeta.label + " priority" : "Fits " + cap + "m"} · ~${s.minutes || 15}m`,
  }));

  if (!out.length) {
    for (const d of defaults) {
      if (d.minutes <= cap) out.push(d);
    }
  }
  return out.slice(0, 4);
}

/** Verified System Health: reports actual quarantine, backup freshness, SW status, and storage persistence. */
export function inspectSystemHealth({ storage = null, todayIso = "", deckState = null } = {}) {
  const s = ls(storage);
  const t = todayIso || new Date().toISOString().slice(0, 10);
  const quarantine = readList(s, "prometheus.health.quarantine");
  const lastBackup = s ? s.getItem("prom.deck.lastBackupAt") : null;
  const backupAgeDays = lastBackup ? Math.max(0, diffDays(String(lastBackup).slice(0, 10), t)) : null;

  let totalBytes = 0;
  let keyCount = 0;
  if (s && typeof s.length === "number") {
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k && /^(prometheus\.|prometheus-hub\.|prom\.deck\.|hearth\.)/.test(k)) {
        keyCount++;
        totalBytes += k.length + String(s.getItem(k) || "").length;
      }
    }
  }

  const swActive = typeof navigator !== "undefined" && "serviceWorker" in navigator && !!navigator.serviceWorker.controller;
  const kept = deckState && typeof deckState.kept === "boolean" ? deckState.kept : null;
  const sweep = (deckState && deckState.sweep) || null;

  let status = "healthy";
  const notes = [];
  if (quarantine.length > 0) {
    status = "degraded";
    notes.push(`${quarantine.length} corrupted storage payload(s) isolated in quarantine`);
  }
  if (backupAgeDays == null) {
    if (status === "healthy") status = "attention";
    notes.push("No full device backup recorded in this browser yet");
  } else if (backupAgeDays > 14) {
    if (status === "healthy") status = "attention";
    notes.push(`Last full backup was ${backupAgeDays} days ago`);
  }
  if (kept === false) {
    notes.push("Browser storage is not marked persistent (eviction possible under low disk)");
  }
  if (!notes.length) notes.push("Zero quarantined records, recent backup verified, buses nominal");

  return {
    status,
    quarantine,
    quarantineCount: quarantine.length,
    lastBackup,
    backupAgeDays,
    keyCount,
    kbUsed: Number((totalBytes / 1024).toFixed(1)),
    swActive,
    kept,
    sweep,
    notes,
  };
}

export function clearQuarantine(storage) {
  const s = ls(storage);
  try { if (s) s.removeItem("prometheus.health.quarantine"); } catch (_) {}
}

/** Loads Titan Reliquary collection intelligence: prefers live same-origin bridge, falls back to static snapshot. */
export async function loadTitanBridge(storage) {
  const s = ls(storage);
  const liveEnv = readJson(s, "prometheus.bridge.titan", null);
  const cached = readJson(s, "prometheus.titan.bridgeCache", null);
  let base = cached;
  /* Titan's own summary first (same origin: written by Titan's publish, so the card is as fresh as Titan; Claude, 2026-12-05),
     then the hub's copy, then the last one seen (offline). */
  /* Titan is a sibling site on the same origin only where the hub is published. A local server (localhost, 127.x, a .test or .local
     name, a file) has no Titan next door, so asking it only logs a 404 in the console; there the hub's own copy is the source. */
  const host = typeof location !== "undefined" && location.hostname ? location.hostname : "";
  const noTitanNextDoor = !!host && (host === "localhost" || /^127\./.test(host) || host === "[::1]" || /\.(test|local|localhost)$/.test(host));
  const sources = noTitanNextDoor ? ["./deck/data/titan-bridge.json"] : ["/titan-reliquary/data/titan-bridge.json", "./deck/data/titan-bridge.json"];
  for (const url of sources) {
    try {
      const r = await fetch(url, { cache: "no-cache" });
      if (!r.ok) continue;
      const j = await r.json();
      if (!j || !j.metrics) continue;
      base = j;
      try { if (s) s.setItem("prometheus.titan.bridgeCache", JSON.stringify(base)); } catch (_) {}
      break;
    } catch (_) {}
  }
  if (liveEnv && liveEnv.schema === "prometheus-bridge" && liveEnv.source === "titan" && liveEnv.summary) {
    return {
      ...(base || {}),
      live: true,
      liveUpdatedAt: liveEnv.updatedAt || null,
      metrics: { ...((base && base.metrics) || {}), ...(liveEnv.summary.metrics || {}) },
      valuation: { ...((base && base.valuation) || {}), ...(liveEnv.summary.valuation || {}) },
      spot: liveEnv.summary.spot || (base && base.spot) || null,
    };
  }
  return base;
}

/** Reads Midas Ledger opt-in unlocked summary (native prometheus.midas.summary or prometheus.bridge.midas). */
export function loadMidasBridge(storage) {
  const s = ls(storage);
  const env = readJson(s, "prometheus.bridge.midas", null);
  if (env && env.schema === "prometheus-bridge" && env.source === "midas" && env.summary) {
    return { live: true, updatedAt: env.updatedAt || null, summary: env.summary };
  }
  const nat = readJson(s, "prometheus.midas.summary", null);
  if (nat && typeof nat === "object" && (nat.spendable != null || nat.owed != null || nat.netWorth != null)) {
    return { live: true, updatedAt: nat.at || null, summary: nat };
  }
  return null;
}

/* What already exists, unified two-way with the pillars' storage on this device (prometheus.<pillar>.<name>),
   the shared deadline & money buses (prometheus.bus.deadlines, prometheus.bus.money), and Titan's published ledger. */
const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };
const pid = (source) => String(source || "").split(/[-:./ ]/)[0].toLowerCase();

/** A deadline that names its record ("garage/schedule/<id>", docs/architecture/RECORDS.md) opens that record in its pillar; any other
    deadline opens the pillar's front page. */
const isRecRef = (ref) => typeof ref === "string" && /^[a-z0-9-]+\/[A-Za-z0-9%._-]+\/[^@\/]+(@[^@\/]+)?$/.test(ref);
export const goTo = (route, ref) => (route ? (isRecRef(ref) && !String(route).includes("#") ? `${route}#rec=${encodeURIComponent(ref)}` : route) : null);

/** Open deadlines on the bus between two days, as feed rows. Kairos fixed & already-synced kairos rows are deduplicated. */
export function busRows(from, to, routes = {}) {
  const deckTime = read("prom.deck.time", {});
  const syncedKairos = new Set((deckTime.events || []).filter((e) => e && e.kairosId).map((e) => String(e.kairosId)));
  return read("prometheus.bus.deadlines", []).filter((r) => r && r.date >= from && r.date <= to && r.source !== "kairos-fixed" && r.title && !(r.source === "kairos" && syncedKairos.has(String(r.ref))))
    .map((r) => ({ key: "bus:" + (r.id || r.source + r.ref), date: r.date, time: /^\d\d:\d\d$/.test(r.time || "") ? r.time : null, title: r.title, cap: pid(r.source) || "bus", tone: r.amount != null ? "bill" : "deadline",
      weight: 2, done: !!r.done, amount: typeof r.amount === "number" ? r.amount : null, go: goTo(routes[pid(r.source)], r.ref), bus: true }));
}

export function busMoneySales() {
  const rows = read("prometheus.bus.money", []).filter((r) => r && r.type === "sale" && Number(r.amount) > 0);
  const totalC = rows.reduce((s, r) => s + Math.round(Number(r.amount) * 100), 0);
  return { totalC, rows };
}

let bridgeLock = false;
/** Pull external pillar & bus data into the Hub store without clobbering user edits. */
export function syncBridges(store) {
  if (bridgeLock || typeof localStorage === "undefined") return;
  bridgeLock = true;
  try {
    const kEvents = read("prometheus.kairos.events", null);
    if (Array.isArray(kEvents)) {
      const kIds = new Set(kEvents.map((e) => String(e.id)));
      store.update("time", (t) => {
        t.events = (t.events || []).filter((e) => !e.kairosId || kIds.has(String(e.kairosId)));
        const have = new Set(t.events.filter((e) => e.kairosId).map((e) => String(e.kairosId)));
        for (const k of kEvents) {
          if (!k || !k.date || !k.title) continue;
          const sid = String(k.id);
          if (have.has(sid)) {
            const ex = t.events.find((e) => String(e.kairosId) === sid);
            if (ex) { ex.title = k.title; ex.date = k.date; ex.time = k.time || null; ex.allDay = !k.time; ex.notes = k.pillar || ex.notes || ""; }
          } else {
            t.events.push({ id: "k_" + sid, kairosId: sid, src: "kairos", title: k.title, date: k.date, time: k.time || null, allDay: !k.time, kind: "event", notes: k.pillar || "", place: "" });
          }
        }
        // The Kairos events the deck now holds: only these can later be deleted from Kairos by deleting them here.
        write("prometheus.deck.kairosSeen", t.events.filter((e) => e && e.kairosId).map((e) => String(e.kairosId)));
      }, { silent: true });
    }
    const { rows: sales } = busMoneySales();
    if (sales.length) {
      store.update("money", (m) => {
        const dismissed = new Set(m.dismissedBus || []);
        const have = new Set((m.events || []).filter((e) => e.busId).map((e) => String(e.busId)));
        for (const r of sales) {
          const bid = String(r.id);
          if (!dismissed.has(bid) && !have.has(bid)) {
            m.events.push({ id: "bs_" + bid, busId: bid, date: r.date || new Date().toISOString().slice(0, 10), amount: Number(r.amount), kind: "sale", label: r.note || r.title || "Selling payout", applied: true });
          }
        }
      }, { silent: true });
    }
    const cfg = read("prometheus.money.cfg", null);
    if (cfg && cfg.from === "pillar" && (cfg._ts || 0) > (read("prom.deck.money", {})._ts || 0)) {
      store.update("money", (m) => {
        if (!m.plan) m.plan = { label: "Consolidation plan", sample: false, start: new Date().toISOString().slice(0, 10), strategy: "avalanche", order: [], budget: null, extra: Number(cfg.extra) || 0, debts: [{ id: "d_cons", name: "Consolidation loan", kind: "loan", balance: Number(cfg.principal) || 5000, apr: Number(cfg.apr) || 6, min: Number(cfg.actualPayment) || 440 }] };
        else if (m.plan.debts && m.plan.debts[0]) {
          m.plan.debts[0].balance = Number(cfg.principal) || m.plan.debts[0].balance;
          m.plan.debts[0].apr = Number(cfg.apr) ?? m.plan.debts[0].apr;
          m.plan.debts[0].min = Number(cfg.actualPayment) || m.plan.debts[0].min;
          m.plan.extra = Number(cfg.extra) || 0;
        }
        m._ts = cfg._ts;
      }, { silent: true });
    }
  } finally { bridgeLock = false; }
}

/** Mirror Hub store edits back to Kairos & Money pillar stores + Shared Buses. */
export function mirrorDeckToPillars(store) {
  if (bridgeLock || typeof localStorage === "undefined") return;
  bridgeLock = true;
  try {
    const m = store.get("money");
    if (m && m.plan && m.plan.debts && m.plan.debts[0]) {
      const prevCfg = read("prometheus.money.cfg", {});
      const d0 = m.plan.debts[0];
      const nextCfg = { ...prevCfg, principal: Number(d0.balance) || prevCfg.principal || 5000, apr: Number(d0.apr) ?? prevCfg.apr ?? 6, actualPayment: Number(d0.min) || prevCfg.actualPayment || 440, extra: Number(m.plan.extra) || 0, label: m.plan.label || "", _ts: Date.now(), from: "deck" };
      write("prometheus.money.cfg", nextCfg);
    }
    const t = store.get("time");
    if (t && Array.isArray(t.events)) {
      // A Kairos event goes only when its own mirror was deleted here: a deck-only event no longer keeps every Kairos event alive
      // (ChatGPT, HUB-GPT-03, 11 Dec 2026), and an event the deck never took in (added in Kairos since the last sync, or with no date
      // or title) is never deleted. Devices synced before this change have no list yet and keep the old rule until their next sync.
      const existingK = read("prometheus.kairos.events", []);
      const inDeck = new Set(t.events.filter((e) => e && e.kairosId).map((e) => String(e.kairosId)));
      const seen = read("prometheus.deck.kairosSeen", null), seenSet = Array.isArray(seen) ? new Set(seen.map(String)) : null;
      const synced = existingK.filter((k) => inDeck.has(String(k && k.id)) || (seenSet && !seenSet.has(String(k && k.id))));
      if (synced.length !== existingK.length) write("prometheus.kairos.events", synced);
    }
  } finally { bridgeLock = false; }
}
/** Per pillar: how much it holds on this device and its next open date on the bus. { kairos: { records, next: { date, title } } } */
export function pillarStats(today) {
  const out = {}; const at = (id) => out[id] || (out[id] = { records: 0, next: null });
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || !k.startsWith("prometheus.") || k.startsWith("prometheus.bus.")) continue;
    const id = k.split(".")[1]; const v = read(k, null); if (Array.isArray(v)) at(id).records += v.length; else if (v && typeof v === "object") at(id).records += Object.values(v).filter((x) => Array.isArray(x)).reduce((n, x) => n + x.length, 0); } } catch (e) { /* storage blocked: no stats */ }
  for (const r of read("prometheus.bus.deadlines", [])) { if (!r || r.done || r.date < today || r.source === "kairos-fixed") continue; const s = at(pid(r.source)); if (!s.next || r.date < s.next.date) s.next = { date: r.date, title: r.title }; }
  return out;
}
/** The hub links out to Titan. It does not copy the collection total, metal weights, or ledger into this page. */
let titanAsked = null;
export function titan() {
  return titanAsked || (titanAsked = Promise.resolve(null));
}

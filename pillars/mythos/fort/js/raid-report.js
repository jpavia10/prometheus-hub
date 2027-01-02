/* Fort163 Deliverable 3 — Complete Post-Raid & Casualty Report + Event History.
   Phone-first, persistent in event history (survives toast expiry and save/reload),
   with full casualty identity (name, age, role, kin), mended defenders,
   looted goods by building, goods won back, and raiders killed vs. escaped. */

import { TYPES } from "./pieces.js";
import { CALL } from "./goods.js";
import { subResourceIcon } from "./ledger.js";
import { garrisonCounts, GARRISON_LABELS } from "./garrison-counts.js";

const titleCase = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const goodName = (g) => titleCase(CALL[g] || g);

function fmtClock(ts) {
  if (!ts || !Number.isFinite(ts)) return "";
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

function normalizeGoods(obj) {
  return Object.entries(obj || {})
    .map(([key, n]) => ({ key, label: goodName(key), amount: Math.floor(Number(n) || 0) }))
    .filter((g) => g.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Normalize a raid report (live or restored from save) into a complete, UI-ready payload.
 */
export function buildRaidReportData(R, rep) {
  if (!rep) return null;
  const total = Math.max(0, Number(rep.n) || 0);
  const killed = Math.max(0, Number(rep.down) || 0);
  const escaped = Math.max(0, rep.ran != null ? Number(rep.ran) : total - killed);
  const gold = Math.max(0, Math.floor(Number(rep.gold) || 0));

  const fell = (Array.isArray(rep.lost) ? rep.lost : []).map((m) => {
    const kinList = Array.isArray(m.kin)
      ? m.kin.map((k) => (typeof k === "string" ? k : `${k.name}${k.rel ? ` (${k.rel})` : ""}`)).filter(Boolean)
      : [];
    return {
      name: m.name || "Defender",
      age: Number.isFinite(m.age) ? m.age : null,
      role: m.role || m.unitName || m.u || "Soldier",
      kin: kinList,
      x: Number.isFinite(m.x) ? m.x : null,
      y: Number.isFinite(m.y) ? m.y : null,
    };
  });

  const mended = (Array.isArray(rep.mended) ? rep.mended : []).map((m) => ({
    name: m.name || "Defender",
    age: Number.isFinite(m.age) ? m.age : null,
    role: m.role || m.unitName || m.u || "Soldier",
    healer: m.healer || "Healer's house",
    status: m.status || "Mended",
    x: Number.isFinite(m.x) ? m.x : null,
    y: Number.isFinite(m.y) ? m.y : null,
  }));

  const looted = (Array.isArray(rep.hit) ? rep.hit : []).map((h) => ({
    id: h.id || "",
    type: h.type || "store",
    label: (TYPES[h.type] && TYPES[h.type].label) || titleCase(h.type || "Store"),
    goods: normalizeGoods(h.took),
    x: Number.isFinite(h.x) ? h.x : null,
    y: Number.isFinite(h.y) ? h.y : null,
  }));

  const netLost = normalizeGoods(rep.took);
  const wonBack = normalizeGoods(rep.wonBack);
  const guidance = rep.guidance || (R && typeof R.recoveryGuidance === "function" ? R.recoveryGuidance() : null);
  const garrison = garrisonCounts(R);

  return {
    story: ({wizard:"Fire mage",revolt:"Camp revolt",bandits:"Bandits"})[rep.story] || "",
    respite: Number.isFinite(rep.recoveryUntil) ? Math.max(0,Math.ceil((rep.recoveryUntil-R.t)/60)) : 0,
    raidNum: rep.raidNum || null,
    won: Boolean(rep.won),
    title: rep.won ? "Raid beaten" : "Raid report",
    at: rep.at || null,
    atText: fmtClock(rep.at),
    total,
    killed,
    escaped,
    gold,
    fell,
    mended,
    looted,
    netLost,
    wonBack,
    from: Array.isArray(rep.from) && rep.from.length >= 2 ? rep.from : null,
    guidance,
    garrison,
  };
}

/**
 * Clear 1-line human-readable raid outcome summary (fort180 playtest readability).
 */
export function formatRaidOutcomeLine(data) {
  if (!data) return "No raid outcome recorded.";
  const killed = data.killed || 0, total = data.total || 0, escaped = data.escaped || 0;
  const fell = Array.isArray(data.fell) ? data.fell.length : 0;
  const lostGoods = Array.isArray(data.netLost) ? data.netLost.reduce((a, g) => a + (g.amount || 0), 0) : 0;
  const verdict = escaped === 0 && lostGoods === 0
    ? "Raid repelled cleanly"
    : killed >= escaped && lostGoods === 0
      ? "Raid driven off"
      : lostGoods > 0
        ? "Raiders escaped with loot"
        : "Raid ended";
  const parts = [
    `${killed} of ${total} raiders killed`,
    escaped > 0 ? `${escaped} escaped` : "none escaped",
    fell > 0 ? `${fell} defender${fell === 1 ? "" : "s"} fell` : "no defenders lost",
    data.gold > 0 ? `${data.gold} gold recovered` : null,
  ].filter(Boolean);
  return `${verdict}: ${parts.join(" · ")}.`;
}

/**
 * Render the phone-first post-raid report inside #sheet.
 */
export function renderRaidReport(el, faces, data, { goTo, close, history = [], onSelectRaid, onOpenEventLog } = {}) {
  if (!data) return [el("p", {}, "No raid report yet.")];
  const outcomeBanner = el("p", { class: "rr-outcome", style: "font-weight:600;color:var(--paper);margin:0 0 8px" }, formatRaidOutcomeLine(data));

  const chips = el("div", { class: "rr-kpis" },
    el("div", { class: "rr-kpi rr-good" }, el("small", {}, "Raiders killed"), el("b", {}, `${data.killed} / ${data.total}`)),
    el("div", { class: `rr-kpi${data.escaped > 0 ? " rr-warn" : ""}` }, el("small", {}, "Escaped"), el("b", {}, String(data.escaped))),
    el("div", { class: `rr-kpi${data.fell.length > 0 ? " rr-bad" : ""}` }, el("small", {}, "Fell"), el("b", {}, String(data.fell.length))),
    el("div", { class: "rr-kpi rr-mend" }, el("small", {}, "Mended"), el("b", {}, String(data.mended.length)))
  );

  const subline = el("p", { class: "rr-sub" },
    [
      data.raidNum ? `Raid #${data.raidNum}` : null,
      data.story || null,
      data.respite ? "Rebuilding · "+data.respite+" min protected" : null,
      data.atText || null,
      data.gold > 0 ? `Bounty: ${data.gold.toLocaleString("en-US")} gold` : null,
    ].filter(Boolean).join(" · ")
  );

  const goodsChips = (list) => el("div", { class: "rr-goods" }, ...list.map((g) =>
    el("span", { class: "rr-gchip" },
      subResourceIcon(el, faces, g.key, "rr-gic"),
      el("b", {}, g.amount.toLocaleString("en-US")),
      ` ${g.label.toLowerCase()}`
    )
  ));

  // 1. Who fell (name, age, role, kin)
  const fellNodes = data.fell.length
    ? data.fell.map((m) => {
        const meta = [
          m.age != null ? `Age ${m.age}` : null,
          m.role,
        ].filter(Boolean).join(" · ");
        const kinLine = m.kin.length ? `Kin: ${m.kin.join(", ")}` : "No recorded kin in town";
        return el("button", {
          type: "button",
          class: "row rr-row",
          disabled: m.x == null || m.y == null,
          onclick: () => { if (goTo && m.x != null) { close && close(); goTo(m.x + 0.5, m.y + 0.5); } },
        },
        el("span", {},
          el("b", {}, m.name),
          el("small", {}, meta),
          el("small", { class: "rr-kin" }, kinLine)
        ),
        m.x != null ? el("em", {}, "See place") : null);
      })
    : [el("p", { class: "rr-empty" }, "None of your defenders fell in this raid.")];

  // 2. Who was mended
  const mendedNodes = data.mended.length
    ? data.mended.map((m) => el("div", { class: "row rr-row rr-row-mend" },
        el("span", {},
          el("b", {}, m.name),
          el("small", {}, [m.age != null ? `Age ${m.age}` : null, m.role, `${m.status} at ${m.healer}`].filter(Boolean).join(" · "))
        )
      ))
    : [el("p", { class: "rr-empty" }, "No wounded defenders required mending.")];

  // 3. What was looted and from where
  const lootNodes = [];
  if (data.looted.length) {
    for (const h of data.looted) {
      lootNodes.push(el("button", {
        type: "button",
        class: "row rr-row",
        disabled: h.x == null || h.y == null,
        onclick: () => { if (goTo && h.x != null) { close && close(); goTo(h.x + 0.5, h.y + 0.5); } },
      },
      el("span", {},
        el("b", {}, h.label),
        h.goods.length ? goodsChips(h.goods) : el("small", {}, "Struck by raiders")
      ),
      h.x != null ? el("em", {}, "See place") : null));
    }
  } else if (data.netLost.length) {
    lootNodes.push(el("div", { class: "row rr-row" },
      el("span", {}, el("b", {}, "Carried off by raiders"), goodsChips(data.netLost))
    ));
  } else {
    lootNodes.push(el("p", { class: "rr-empty" }, "Nothing was looted from your stores."));
  }

  // 4. What was won back
  const wonBackNodes = data.wonBack.length
    ? [el("div", { class: "row rr-row rr-row-good" },
        el("span", {}, el("b", {}, "Recovered from fallen raiders"), goodsChips(data.wonBack))
      )]
    : [el("p", { class: "rr-empty" }, "No stolen goods needed recovery.")];

  // 5. Recovery guidance
  const guidanceNodes = data.guidance && data.guidance.steps && data.guidance.steps.length
    ? [
        el("h3", {}, "Recovery"),
        el("p", { class: "rr-sub" }, data.guidance.summary),
        el("ul", { class: "rr-steps" }, ...data.guidance.steps.map((s) => el("li", {}, s))),
      ]
    : [];

  // 6. Past raids selector (persistent raid history)
  const pastNodes = history.length > 1 && onSelectRaid
    ? [
        el("h3", {}, "Earlier raids"),
        el("div", { class: "rr-hist" }, ...history.slice(0, 6).map((r, i) =>
          el("button", {
            type: "button",
            class: "act",
            "aria-pressed": String(r.at === data.at),
            onclick: () => onSelectRaid(r),
          }, `${r.raidNum ? `#${r.raidNum}` : `Raid ${history.length - i}`} · ${r.won ? "Beaten" : "Over"}`)
        )),
      ]
    : [];

  const acts = el("div", { class: "acts" },
    data.from && goTo ? el("button", { type: "button", class: "act", onclick: () => { close && close(); goTo(data.from[0], data.from[1]); } }, "Where they came from") : null,
    onOpenEventLog ? el("button", { type: "button", class: "act", onclick: onOpenEventLog }, "Event history") : null,
    close ? el("button", { type: "button", class: "act go", onclick: close }, "Close") : null
  );

  const garrisonLine = data.garrison
    ? el("p", { class: "rr-sub rr-garrison", "data-section": "garrison" },
        `${GARRISON_LABELS.total}: ${data.garrison.totalSoldiers} (${data.garrison.summaryLine})`)
    : null;

  return [
    outcomeBanner,
    subline,
    garrisonLine,
    chips,
    el("h3", {}, "Who fell"),
    ...fellNodes,
    el("h3", {}, "Who was mended"),
    ...mendedNodes,
    el("h3", {}, "What was looted & from where"),
    ...lootNodes,
    el("h3", {}, "What was won back"),
    ...wonBackNodes,
    ...guidanceNodes,
    ...pastNodes,
    acts,
  ];
}

/**
 * Render persistent Event History sheet (recent events + persistent raid reports).
 */
export function renderEventHistorySheet(el, { events = [], raids = [], onTriggerEvent, onOpenRaid, onClose } = {}) {
  const raidRows = raids.length
    ? raids.slice(0, 8).map((r, i) => el("button", {
        type: "button",
        class: "row rr-row",
        onclick: () => onOpenRaid && onOpenRaid(r),
      },
      el("span", {},
        el("b", {}, `${r.won ? "Raid beaten" : "Raid report"}${r.raidNum ? ` (#${r.raidNum})` : ` #${raids.length - i}`}`),
        el("small", {}, `${r.down || 0}/${r.n || 0} raiders killed · ${(r.lost || []).length} fell · ${(r.mended || []).length} mended${r.at ? ` · ${fmtClock(r.at)}` : ""}`)
      ),
      el("em", {}, "Open report")))
    : [el("p", { class: "rr-empty" }, "No raids recorded yet.")];

  const eventRows = events.length
    ? events.slice(0, 20).map((ev) => el("div", { class: "row rr-row" },
        el("span", {},
          el("b", {}, ev.text),
          el("small", {}, `${titleCase(ev.category || "town")}${ev.at ? ` · ${fmtClock(ev.at)}` : ""}${ev.acted ? " · Answered" : ""}`)
        ),
        ev.hasAction && !ev.acted && onTriggerEvent
          ? el("button", { type: "button", class: "act go", onclick: () => onTriggerEvent(ev.id) }, ev.label || "Open")
          : null
      ))
    : [el("p", { class: "rr-empty" }, "No recent town events yet.")];

  return [
    el("h3", {}, "Raid reports"),
    ...raidRows,
    el("h3", {}, "Recent town events"),
    ...eventRows,
    el("div", { class: "acts" },
      onClose ? el("button", { type: "button", class: "act go", onclick: onClose }, "Close") : null
    ),
  ];
}

/* Construction Queue Legibility — Queue View (fort175 D3).
   Read-only construction queue transparency built directly on foreman.js (stateOf, constructionReport,
   crew, carriers) without modifying any construction speed, carrier, or cost constants. */

import { stateOf, constructionReport, crew, carriers, crewSay, crewCount, Cap, many, say, soon } from "./foreman.js";
import { TYPES } from "./pieces.js";
import { CALL, sum } from "./goods.js";
import { subResourceIcon, goalText } from "./ledger.js";

const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");

function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (!s) return "—";
  if (s < 20) return "< 20s";
  if (s < 90) return `~${Math.round(s / 5) * 5}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `~${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `~${h}h ${rem}m` : `~${h}h`;
}

function stockForGood(R, g) {
  if (!R || !R.res) return 0;
  if (Number.isFinite(R.res[g])) return Math.floor(R.res[g]);
  return 0;
}

function waitingSummary(R, st, report, materials, deliveries) {
  if (st.k === "held") return "Paused by player (set aside).";
  if (st.k === "line") return `Waiting on builders — ${crewSay(R)}`;
  if (st.k === "walk") {
    return `${Cap(many(report.workers.assigned, "builder"))} walking to site (${soon(report.workers.etaSeconds || 0)}).`;
  }
  const missing = materials.filter((m) => m.remaining > 0.5);
  if (st.k === "load" || st.k === "short") {
    const first = missing[0];
    if (!first) return st.line || "Waiting for next material load.";
    if (deliveries.length > 0) {
      const soonest = deliveries.map((d) => d.etaSeconds).filter(Number.isFinite);
      const etaTxt = soonest.length ? `, first ETA ${formatDuration(Math.min(...soonest))}` : "";
      return `Waiting on ${fmtInt(Math.ceil(first.remaining))} ${first.label} — ${deliveries.length} ${deliveries.length === 1 ? "carrier" : "carriers"} assigned${etaTxt}.`;
    }
    if (first.shortInStore > 0) {
      return `Waiting on ${fmtInt(Math.ceil(first.remaining))} ${first.label} — short in stores (only ${fmtInt(first.inStore)} available).`;
    }
    const c = carriers(R);
    if (c.n > 0 && c.busy >= c.n) {
      return `Waiting on ${fmtInt(Math.ceil(first.remaining))} ${first.label} — in stores, all ${c.n} carriers busy.`;
    }
    return `Waiting on ${fmtInt(Math.ceil(first.remaining))} ${first.label} — queued for pickup from stores.`;
  }
  if (missing.length > 0) {
    return `Building (${st.pct}%) — ${fmtInt(Math.ceil(missing[0].remaining))} ${missing[0].label} still to arrive.`;
  }
  return `Building (${st.pct}%) — all materials staged, ${report.workers.assigned} of ${report.workers.required} builders on site.`;
}

/* Compute the full read-only Construction Queue snapshot. */
export function computeQueueView(R, orderFn) {
  const entries = typeof orderFn === "function"
    ? orderFn()
    : (R?.haul ? R.haul.order().filter(([, w]) => !w.load) : Object.entries(R?.works || {}));

  const c = crew(R || { works: {}, crew: 0 });
  const car = carriers(R || {});
  const headLine = R?.free
    ? crewSay(R)
    : `${crewCount(R)} ${c.jobs ? crewSay(R) : ""}`.trim() +
      (car.n ? ` ${Cap(many(car.n, "carrier"))} and ${car.carts === 1 ? "one cart" : `${say(car.carts)} carts`} fetch what is needed.` : "");

  const sites = entries.map(([id, w], idx) => {
    const b = R.about ? R.about(id, w) : null;
    const type = b?.type || "house";
    const baseLabel = (TYPES[type] && TYPES[type].label) || type;
    const name = w.tiles ? `${baseLabel}, ${w.tiles.length} ${w.tiles.length === 1 ? "tile" : "tiles"}` : baseLabel;
    const st = stateOf(R, id, w);
    const rep = constructionReport(R, id, w);

    const materials = rep.materials.map((m) => {
      const inStore = stockForGood(R, m.good);
      const unallocated = Math.max(0, m.remaining - m.inTransit - m.booked);
      const shortInStore = Math.max(0, Math.ceil(unallocated - inStore));
      const pct = m.required > 0 ? Math.min(100, Math.round((m.delivered / m.required) * 100)) : 100;
      return {
        ...m,
        inStore,
        shortInStore,
        pct,
        stageState: m.remaining <= 0.5
          ? "staged"
          : m.inTransit > 0
            ? "in_transit"
            : m.booked > 0
              ? "booked"
              : shortInStore > 0
                ? "short"
                : "in_store",
      };
    });

    const deliveries = rep.deliveries.map((d) => {
      const loadText = Object.entries(d.load || {})
        .filter(([, n]) => n > 0)
        .map(([g, n]) => `${fmtInt(n)} ${CALL[g] || g}`)
        .join(", ");
      const stText = {
        going_to_store: "Going to store",
        loading: "Loading",
        in_transit: d.stopsAhead > 0 ? `En route (${d.stopsAhead} stop ahead)` : "On the way",
        unloading: "Unloading",
      }[d.state] || d.state;
      return {
        ...d,
        loadText,
        stateLabel: stText,
        etaLabel: Number.isFinite(d.etaSeconds) ? formatDuration(d.etaSeconds) : (d.stopsAhead > 0 ? "After prior stop" : "Pending"),
      };
    });

    const etaSeconds = st.left || st.est || 0;
    const waitingOn = waitingSummary(R, st, rep, materials, deliveries);

    return {
      rank: idx + 1,
      id,
      w,
      b,
      type,
      name,
      coords: b && Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : null,
      status: st.k,
      badge: st.badge,
      pct: st.pct,
      held: !!w.held,
      priority: !!w.pri,
      line: st.line,
      more: st.more,
      waitingOn,
      materials,
      deliveries,
      builders: {
        assigned: rep.workers.assigned,
        required: rep.workers.required,
        walking: rep.workers.walking,
        etaSeconds: rep.workers.etaSeconds,
      },
      etaSeconds,
      etaLabel: st.k === "held" ? "Paused" : st.left ? formatDuration(st.left) : etaSeconds ? `Est. ${formatDuration(etaSeconds)}` : "—",
    };
  });

  const activeCount = sites.filter((s) => s.status === "work" || s.status === "walk").length;
  const heldCount = sites.filter((s) => s.held).length;
  const waitingCount = Math.max(0, sites.length - activeCount - heldCount);

  return {
    goalLine: goalText(R || {}),
    headLine,
    builders: { total: c.n, assigned: c.on, free: c.free, say: crewSay(R || { works: {}, crew: 0 }) },
    carriers: { porters: car.n, carts: car.carts, busy: car.busy },
    counts: { total: sites.length, active: activeCount, waiting: waitingCount, held: heldCount },
    sites,
  };
}

/* Render the phone-first Construction Queue sheet.
   Preserves .row.work[data-id][data-rank], .q-rank, em, two <small>s, i bar, and .hold so worksLive() updates in place! */
export function renderQueueViewSheet(el, faces, data, opts = {}) {
  const { go, first, hold, onOpenCarriers } = opts;
  const nodes = [];

  if (data.goalLine) {
    nodes.push(el("p", { class: "goalsay" }, data.goalLine));
  }

  /* Summary KPI strip */
  nodes.push(el("div", { class: "qv-kpis" },
    el("div", { class: "qv-kpi" },
      el("span", {}, "Sites"),
      el("b", {}, String(data.counts.total)),
      el("small", {}, `${data.counts.active} active · ${data.counts.waiting} waiting`)),
    el("div", { class: "qv-kpi" },
      el("span", {}, "Builders"),
      el("b", {}, `${data.builders.assigned}/${data.builders.total}`),
      el("small", {}, data.builders.free ? `${data.builders.free} free` : "All busy")),
    el("div", { class: "qv-kpi" },
      el("span", {}, "Carriers"),
      el("b", {}, `${data.carriers.busy}/${data.carriers.porters}`),
      el("small", {}, `${data.carriers.carts} ${data.carriers.carts === 1 ? "cart" : "carts"}`))));

  nodes.push(el("p", { class: "crewsay" }, data.headLine));

  if (!data.sites.length) {
    nodes.push(el("p", { class: "qv-empty" }, "Nothing is being built right now."));
    return nodes;
  }

  nodes.push(el("p", { class: "fine" }, "Sites are built in priority order. A workshop brings builders; a warehouse brings carts."));

  for (const s of data.sites) {
    const bar = el("i");
    bar.style.setProperty("--w", `${s.pct}%`);
    const rankCls = "q-rank" + (s.held ? " held" : s.priority ? " pri" : "");

    /* Material staging pills */
    const matsBox = s.materials.length
      ? el("div", { class: "qv-mats", "aria-label": "Material staging" },
        ...s.materials.map((m) => {
          const ic = subResourceIcon(el, faces, m.good, "qv-ic");
          const tag = m.stageState === "staged"
            ? "Ready"
            : m.stageState === "in_transit"
              ? `+${fmtInt(m.inTransit)} en route`
              : m.stageState === "booked"
                ? `+${fmtInt(m.booked)} fetching`
                : m.stageState === "short"
                  ? `Short (${fmtInt(m.inStore)} in store)`
                  : "In store";
          return el("span", { class: `qv-mat st-${m.stageState}`, "data-good": m.good },
            ic,
            el("b", {}, `${fmtInt(m.delivered)}/${fmtInt(m.required)}`),
            el("span", {}, m.label),
            el("em", {}, tag));
        }))
      : null;

    /* Carrier assignments for this site */
    const delivBox = s.deliveries.length
      ? el("div", { class: "qv-delivs" },
        ...s.deliveries.map((d) => el("div", { class: "qv-deliv" },
          el("b", {}, d.carrierType === "cart" ? "Cart" : "Porter"),
          el("span", {}, `${d.stateLabel} · ${d.loadText}`),
          el("em", {}, d.etaLabel))))
      : (s.status === "load" || s.status === "short")
        ? el("div", { class: "qv-delivs empty" }, el("span", {}, "No carrier currently assigned to this site."))
        : null;

    /* Builders & ETA row */
    const metaRow = el("div", { class: "qv-meta" },
      el("span", {}, `Builders: ${s.builders.assigned}/${s.builders.required}`),
      el("span", {}, `Completion: ${s.etaLabel}`));

    const acts = [
      ...(first ? [el("button", {
        type: "button",
        class: "first",
        disabled: s.rank === 1 && !s.held,
        "aria-label": `Do ${s.name} first`,
        onclick: () => first(s.id, s.w),
      }, s.rank === 1 && !s.held ? "First" : "Do first")] : []),
      ...(hold ? [el("button", {
        type: "button",
        class: "hold",
        "aria-pressed": String(s.held),
        "aria-label": `${s.held ? "Resume" : "Pause"} ${s.name}`,
        onclick: () => hold(s.id, s.w),
      }, s.held ? "Resume" : "Pause")] : []),
    ];

    nodes.push(el("div", {
      class: "row work qv-site" + (s.held ? " is-held" : s.priority ? " is-pri" : ""),
      "data-id": s.id,
      "data-rank": String(s.rank),
      "data-status": s.status,
    },
    el("button", { type: "button", class: "go", onclick: () => go && s.b && go(s.b) },
      el("b", {}, el("span", { class: rankCls }, `#${s.rank}`), s.name, el("em", {}, s.badge)),
      bar,
      el("small", {}, s.line),
      el("small", { class: "but" }, s.more),
      el("div", { class: "qv-wait" }, s.waitingOn),
      metaRow,
      matsBox,
      delivBox),
    el("div", { class: "q-acts" }, ...acts)));
  }

  if (onOpenCarriers) {
    nodes.push(el("div", { class: "acts qv-acts" },
      el("button", { type: "button", class: "act", onclick: onOpenCarriers }, "Carriers & delivery queue")));
  }

  return nodes;
}

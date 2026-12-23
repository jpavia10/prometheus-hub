/* Garage reference (2026-11-19): the manuals, NHTSA's bulletins, tires and chain controls, and the mileage
   baseline with the latest gas price, from window.GARAGE_REF (reference-data.js; GAR-GEM-08 to 11).
   "Check live" asks fueleconomy.gov from the phone: it answers GAR-GEM-11's open CORS question and is kept in
   prometheus.garage.epaLive. Nothing here writes to the service or fuel logs. */
(function () {
  const R = window.GARAGE_REF, PK = window.PK; if (!R || !PK || !PK.ref) return;
  const { h, store, money } = PK; const S = store("garage");
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();

  /* round 2 (22 Dec 2026): it lives, closed, at the end of Fuel and miles instead of being a tab of its own */
  function baseline(grid) {
    const home = document.getElementById("g-base-home");
    const panel = home ? h("details.g-more.g-base", null, h("summary", null, "Your MPG next to the EPA rating, and the price of gas"))
      : h("div.glass.lit.span-12.g-base", null, h("h2", null, "Mileage baseline and gas price"));
    panel.append(h("p.sub", null, "The EPA rating for the Sorento Hybrid next to what your fill-ups say, and the latest California price for a full tank."));
    const body = h("div"); panel.append(body); (home || grid).append(panel);
    const ca = R.eia.last4.find((s) => /SCA/.test(s.series_id)), us = R.eia.last4.find((s) => /NUS/.test(s.series_id));
    const tankRow = R.specs.find((r) => /Sorento/.test(r.vehicle) && r.item === "fuel tank capacity");
    const tank = tankRow ? parseFloat(tankRow.value) : null;
    function paint() {
      const fs = window.GARAGE && window.GARAGE.fuelStats ? window.GARAGE.fuelStats(S.list("fuel")) : { mpg: null };
      const live = S.get("epaLive", null);
      const tile = (k, v, s) => h("div.stat-cell", null, h("span.stat-k", null, k), h("b", null, v), s ? h("span.stat-s", null, s) : null);
      const veh = R.epa.vehicles.map((v) => tile(`EPA · ${v.model.replace("Sorento Hybrid ", "")}`, `${v.comb08} MPG`, `${v.city08} city · ${v.highway08} hwy · $${v.fuelCost08.toLocaleString()}/yr`));
      const mine = fs.mpg ? tile("Your fill-ups", `${fs.mpg.toFixed(1)} MPG`, `${R.epa.vehicles.map((v) => `${fs.mpg >= v.comb08 ? "+" : ""}${(fs.mpg - v.comb08).toFixed(1)} vs ${v.drive.split("-")[0]}`).join(" · ")}`)
        : tile("Your fill-ups", "—", "log two fills to compare");
      const latest = ca && ca.values[0], lastUS = us && us.values[0];
      const trend = ca ? ca.values.slice().reverse().map((v, i) => ({ x: i, y: v.value })) : [];
      const cv = h("canvas.g-gas", { "aria-hidden": "true" });
      body.replaceChildren(
        h("div.stat-strip", null, ...veh, mine),
        h("div.g-gas-row", null,
          h("div", null, h("span.stat-k", null, `California regular · week of ${latest ? latest.period : "?"}`), h("b.g-gas-big", null, latest ? `$${latest.value.toFixed(3)}` : "—"),
            h("span.stat-s", null, lastUS ? `U.S. $${lastUS.value.toFixed(3)} · ${tank ? `full ${tank} gal tank ${money(tank * latest.value)}` : ""}` : "")),
          cv),
        h("div.g-live", null,
          h("button.btn.quiet.small", { type: "button", onclick: check }, "Check live"),
          h("span.stat-s", null, live ? live.text : `EIA weekly prices through ${latest ? latest.period : "?"} (EIA release ${ca ? ca.release_date : "?"}); EPA ratings from fueleconomy.gov ids ${R.epa.vehicles.map((v) => v.id).join(" and ")}.`)));
      if (PK.spark && trend.length > 1) try { PK.spark(cv, trend, { color: "#ffb86b" }); } catch (_) { /* spark is decoration */ }
    }
    async function check() {
      const out = body.querySelector(".g-live .stat-s"); out.textContent = "Asking fueleconomy.gov…";
      const v = R.epa.vehicles[0];
      try {
        const r = await fetch(`https://www.fueleconomy.gov/ws/rest/vehicle/${v.id}`, { headers: { Accept: "application/json" } });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const j = await r.json(); const same = Number(j.comb08) === v.comb08 && Number(j.city08) === v.city08 && Number(j.highway08) === v.highway08;
        const text = `fueleconomy.gov answered the phone directly (CORS allowed): id ${v.id} is ${j.city08}/${j.highway08}/${j.comb08} MPG, ${same ? "same as the stored numbers" : "DIFFERENT from the stored numbers"}.`;
        S.set("epaLive", { at: new Date().toISOString(), cors: true, same, text }); out.textContent = text;
      } catch (e) {
        const text = `fueleconomy.gov did not answer this page directly (${e.message}; most likely no CORS header). The stored ratings stay.`;
        S.set("epaLive", { at: new Date().toISOString(), cors: false, text }); out.textContent = text;
      }
    }
    paint(); window.addEventListener("pk:store", (e) => { if (e.detail && e.detail.pillar === "garage" && /fuel/.test(e.detail.k)) paint(); });
  }

  function start() {
    const grid = document.querySelector("#app section.grid"); if (!grid) return;
    baseline(grid);
    /* the manuals, the bulletins and the tires are topics of the one "Look it up" page (with its search), not three more tabs */
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1), veh = (r) => (/Kia/.test(r.vehicle) ? "2025 Sorento Hybrid" : "2021 MT-07");
    const refs = (o) => (window.PK_REFS ? window.PK_REFS(o) : null);
    refs({ id: "g-manuals", title: "From the manuals", intro: "Oil, fluids, capacities, pressures and torques, each with its manual page", rows: R.specs,
      head: (r) => cap(r.item) + " · " + veh(r), sub: (r) => r.value, fields: [["page", "Manual page"]], foot: "19 Nov 2026" });
    refs({ id: "g-bulletins", title: "Service bulletins", intro: "What Kia has told dealers about the 2025 Sorento Hybrid; not recalls, a dealer applies these when the symptom shows", rows: R.tsbs,
      head: (r) => r.symptom, sub: (r) => [r.date, r.bulletin_no, clean(r.component).toLowerCase()].filter(Boolean).join(" · "), fields: [["nhtsa_id", "NHTSA id"]], foot: R.tsb_total && R.tsb_total.date ? R.tsb_total.date.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (m, y, mo, d) => `${+d} ${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[+mo - 1]} ${y}`) : "" });
    refs({ id: "g-tires", title: "Tires and chain controls", intro: "Factory sizes, what each Caltrans chain level means on the Grapevine, and all-weather tires with the snowflake mark", rows: R.tires,
      head: (r) => r.subject + (r.size ? " · " + r.size : ""), sub: (r) => ({ oe: "Factory", caltrans: "Chain controls", replacement: "All-weather" }[r.kind] || r.kind), fields: [["details", "Details"]], foot: "19 Nov 2026" });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

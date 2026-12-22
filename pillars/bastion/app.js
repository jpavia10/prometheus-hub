/* Bastion v2: the mountain community readiness (4,632 ft · CAZ336 · CAZ597 · San Andreas · PG&E PSPS), inventory weights with 25 lb / 30 lb go-bag cap,
   scenario auto-matching against packed items, seasonal mode toggle (Winter Chains/Freeze vs Summer Wildfire/PSPS), and live NWS watch. */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile, field, G } = PK;
  const S = store("bastion");
  const app = $("#app");
  field({ count: 800, at: [0.74, 0.34], scale: 0.22, glyph: (n) => [...G.poly(Math.round(n * 0.7), [[-0.8, 0.6], [0, -0.8], [0.8, 0.6], [-0.8, 0.6]]), ...G.ring(Math.round(n * 0.3), 0.18)] });
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CATS = ["water", "food", "shelter", "warmth", "power", "light", "medical", "tools", "comms", "documents", "other"];
  const LOCS = ["bag", "house", "car"];
  const SCENARIOS = {
    "72-hour bag": ["Water (3L+)", "Filtration or purification", "Food for 3 days", "Shelter / tarp", "Warm layer + rain shell", "Headlamp + batteries", "First aid kit", "Fire kit", "Knife / multitool", "Cash + documents copies", "Phone battery bank", "Meds (7-day buffer)"],
    "Car kit": ["Water (1 gal)", "Blanket", "Jumper pack", "Tire repair + inflator", "Flashlight", "Snacks", "Ice scraper / chains as season needs", "Paper map of the mountain exits"],
    "House shelter-in": ["Water storage filled", "Pantry buffer (2 weeks)", "Propane / heat backup checked", "Flashlights + lantern batteries", "Generator or power station charged", "Pipes / freeze prep done", "Car fueled above half", "Medications buffer"],
    "Red Cross 72-hour baseline": ["Water 1 gal/person/day (3-day evac)", "Food 3-day non-perishable", "Flashlight", "Battery/hand-crank radio (NOAA Weather Radio if possible)", "Extra batteries", "First aid kit", "Medications 7-day + medical items", "Multi-purpose tool", "Sanitation & hygiene", "Copies of personal documents", "Cell phone with chargers", "Family & emergency contact info", "Extra cash", "Emergency blanket", "Map(s) of the area"],
    /* BAS-GEM-04 (2026-11-17): pet evacuation, from Gemini's Kern alerts guide. */
    "Pet evacuation": ["Wolfgang: harness, leash, 3-day food, water bowl", "Cat carriers ×4, labeled", "Petlibro feeders: fresh D-cell backup batteries", "Litter + waste bags (3 days)", "Pet meds + vet record copies", "Recent photo of each pet (ID if separated)"],
  };
  window.BASTION_SCENARIOS = SCENARIOS;

  app.innerHTML = `
    <section class="grid">
      <div class="glass span-6">
        <div class="row-actions" style="justify-content:space-between">
          <h2>Storm watch</h2>
          <button class="btn quiet small" id="b-season-btn" type="button"></button>
        </div>
        <div id="b-wx" class="stat-s">Loading National Weather Service outlook…</div>
      </div>
      <div class="glass span-6">
        <h2>Local Risk Profile (CAZ336 / CAZ597)</h2>
        <div id="b-profile" class="stat-s">Loading the hazard baseline…</div>
        <div id="b-kern" style="margin-top:10px"></div>
      </div>
      <div class="glass span-12">
        <h2>Inventory &amp; 25 lb Go-Bag Weight Cap</h2>
        <div id="b-sum"></div>
        <div id="b-list" style="margin-top:8px"></div>
      </div>
      <div class="glass span-6"><h2>Add an item</h2>
        <form class="form" id="b-form">
          <label class="f wide">Name<input name="name" required maxlength="100"></label>
          <label class="f">Category<select name="category">${CATS.map((c) => `<option>${c}</option>`).join("")}</select></label>
          <label class="f">Location<select name="location">${LOCS.map((l) => `<option>${l}</option>`).join("")}</select></label>
          <label class="f">Qty<input name="qty" type="number" min="1" value="1"></label>
          <label class="f">Weight each (oz)<input name="weightOz" type="number" step="0.1" min="0" value="0"></label>
          <label class="f">Expires<input name="expiry" type="date"></label>
          <button class="btn" type="submit">Add</button>
        </form>
      </div>
      <div class="glass span-6"><h2>Paste-import a list</h2>
        <p class="stat-s">One item per line ("2x Name", "Name x2", "Name — 3"). Imported items land in bag at 0 oz until weighed.</p>
        <textarea class="ta" id="b-paste" aria-label="Paste an inventory list, one item per line" placeholder="2x Water filter&#10;Headlamp&#10;MRE — 4"></textarea>
        <div class="row-actions" style="margin-top:8px"><button class="btn" id="b-import-list" type="button">Import lines</button></div>
      </div>
      <div class="glass span-12"><h2>Scenario checklists · manual review</h2><p class="stat-s">A name match is only a suggestion. Check actual quantities, condition, expiry and availability before relying on a supply. Checkbox totals are not a safety assessment.</p><div id="b-scen"></div></div>
      <div class="glass span-12"><h2>NWS alert types</h2><div id="b-alerts"></div></div>
    </section>`;

  const PB_safe_add = (ds, n) => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  function itemMatchesEntry(items, entry) {
    const tokens = entry.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !["for", "with", "days", "hour", "extra", "your", "that", "half", "area"].includes(w));
    return items.some((it) => {
      const hay = (it.name + " " + it.category).toLowerCase();
      return tokens.some((t) => hay.includes(t));
    });
  }

  function paint() {
    const season = S.get("season", "winter");
    const sb = $("#b-season-btn");
    sb.textContent = season === "winter" ? "Mode: Winter (Snow / Freeze)" : "Mode: Summer (Wildfire / PSPS)";
    sb.onclick = () => { S.set("season", season === "winter" ? "summer" : "winter"); paint(); };

    const list = S.list("items");
    const w = BASTION.totalWeight(list);
    const bagOz = w.byLoc.bag || 0;
    const bagStatus = bagOz > 480 ? `<span class="pill over">OVER 30 LB MAX</span>` : bagOz > 400 ? `<span class="pill soon">Over 25 lb target</span>` : bagOz > 0 ? `<span class="pill">Under 25 lb cap</span>` : "";
    const soon = list.filter((i) => i.expiry && i.expiry <= PB_safe_add(day(), 90));

    const bagTone = bagOz > 480 ? "bad" : bagOz > 400 ? "warn" : "good";
    const bagPct = Math.min(100, (bagOz / 480) * 100);
    $("#b-sum").innerHTML = `<div class="kv total"><span>Total weight (all locations)</span><b>${BASTION.fmtWeight(w.totalOz)}</b></div>`
      + LOCS.map((l) => `<div class="kv"><span>${l}${l === "bag" ? " " + bagStatus : ""}</span><b>${BASTION.fmtWeight(w.byLoc[l] || 0)} · ${list.filter((i) => (i.location || "bag") === l).length} items</b></div>`
        + (l === "bag" && bagOz > 0 ? `<div class="gauge ${bagTone}" role="img" aria-label="Go-bag weight against the 25 lb target and 30 lb maximum"><div class="gauge-fill" style="width:${bagPct}%"></div><i class="gauge-tick" style="left:${(400 / 480) * 100}%"></i><span class="gauge-cap">25 lb target · 30 lb max</span></div>` : "")).join("")
      + (soon.length ? `<div class="kv"><span>Expiring within 90 days</span><b>${soon.length}</b></div>` : "");

    for (const it of list) if (window.PB && it.expiry) PB.deadlines.publish({ title: "Expires: " + it.name, date: it.expiry, source: "bastion", kind: "expiry", ref: it.id });

    $("#b-list").innerHTML = list.length ? "" : `<p class="empty">Nothing inventoried yet.</p>`;
    for (const it of list) {
      const st = !it.expiry ? "" : it.expiry < day() ? `<span class="pill over">expired ${it.expiry}</span>` : it.expiry <= PB_safe_add(day(), 90) ? `<span class="pill soon">expires ${it.expiry}</span>` : `<span class="pill">to ${it.expiry}</span>`;
      const rail = !it.expiry ? "div.kv.plate" : it.expiry < day() ? "div.kv.plate.bad" : it.expiry <= PB_safe_add(day(), 90) ? "div.kv.plate.warn" : "div.kv.plate";
      $("#b-list").append(h(rail, null,
        h("span", null, `${it.name} `, h("span.qty", null, `×${it.qty || 1}`), " ", h("span.stat-s", null, `${it.category} · ${it.location || "bag"} · ${BASTION.fmtWeight((it.weightOz || 0) * (it.qty || 1))}`)),
        h("span", null, h("span", { html: st }), " ", it.expiry ? h("button.btn.quiet.small", { type: "button", onclick: () => restock(it) }, "Restocked") : "", " ", h("button.btn.quiet.small", {
          type: "button",
          onclick: () => {
            const prev = S.list("items"); S.remove("items", it.id);
            if (window.PB) PB.deadlines.unpublish("bastion", it.id); paint();
            toast("Removed", 6000, () => { S.set("items", prev); paint(); });
          },
        }, "Remove"))));
    }

    const checks = S.get("checks", {});
    $("#b-scen").innerHTML = "";
    for (const [name, entries] of Object.entries(SCENARIOS)) {
      const pct = BASTION.readiness(Object.fromEntries(entries.map((e) => [e, !!(checks[name] || {})[e]])));
      const done = entries.filter((e) => (checks[name] || {})[e]).length;
      const state = pct >= 80 ? "ready" : pct >= 40 ? "partial" : "gap";
      const box = h("div.board." + state + (name.startsWith("Red Cross") ? ".baseline" : ""), null,
        h("div.board-head", null,
          h("h3", null, name),
          h("span.board-meta", null,
            h("span.board-state", null, done === entries.length ? "all checked" : done ? "review in progress" : "not checked"),
            h("span.board-count", null, `${done} / ${entries.length} checked`),
            h("span.board-pct", null, `${pct}%`))
        )
      );
      for (const e of entries) {
        const matched = itemMatchesEntry(list, e);
        const seasonal = (season === "winter" && /blanket|freeze|chains|warm/i.test(e)) || (season === "summer" && /water|power|evac|map|generator|radio/i.test(e));
        box.append(h("label.check", null,
          h("input", {
            type: "checkbox",
            ...(checks[name] && checks[name][e] ? { checked: "" } : {}),
            onchange: (ev) => {
              const c = S.get("checks", {}); c[name] = c[name] || {}; c[name][e] = ev.target.checked; S.set("checks", c);
              if (window.PB && PB.events) PB.events.publish({ type: "bastion.readiness", pillar: "bastion", title: `${name}: ${e}` });
              paint();
            },
          }),
          " ", e, " ",
          matched ? h("span.pill", { style: "margin-left:4px" }, "possible inventory match · verify") : null,
          seasonal ? h("span.pill.soon", { style: "margin-left:4px" }, season + " priority") : null
        ));
      }
      $("#b-scen").append(box);
    }
  }

  /* Restocked (22 Dec 2026): an item's date and count could not be changed once added, so a water rotation or a new first-aid kit
     meant removing the item and adding it again, and an expired one stayed red on the list and on the shared calendar until then.
     Restocked takes the new expiry and count in place and moves the calendar date with it. */
  function restock(it) {
    const dialog = h("dialog.b-dialog", { "aria-label": "Restocked" }), status = h("p.stat-s", { role: "status" });
    const exp = h("input", { type: "date", name: "expiry", required: true }), qty = h("input", { type: "number", name: "qty", min: "1", value: String(it.qty || 1) });
    const form = h("form.form", null, h("label.f", null, "New expiry", exp), h("label.f", null, "Count now", qty), h("button.btn", { type: "submit" }, "Save"), h("button.btn.quiet", { type: "button", onclick: () => dialog.close() }, "Cancel"));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(exp.value)) { status.textContent = "Choose the new expiry date."; return; }
      if (exp.value <= day()) { status.textContent = "That date has already passed: check the year."; return; }
      const prev = { expiry: it.expiry || null, qty: it.qty || 1 };
      S.update("items", it.id, { expiry: exp.value, qty: Math.max(1, +qty.value || 1), restocked: [...(Array.isArray(it.restocked) ? it.restocked : []), { was: prev.expiry, at: day() }].slice(-20) });
      dialog.close(); paint();
      toast(`Restocked: ${it.name} to ${exp.value}`, 6000, () => { S.update("items", it.id, prev); paint(); });
    };
    dialog.append(h("h2", null, "Restocked: " + it.name), h("p.stat-s", null, it.expiry ? `Was good to ${it.expiry}.` : ""), status, form);
    document.body.append(dialog); dialog.addEventListener("close", () => dialog.remove(), { once: true }); dialog.showModal(); try { exp.focus(); } catch (_) {}
  }
  window.BASTION_APP = {
    items: () => S.list("items"), checks: () => S.get("checks", {}), season: () => S.get("season", "winter"), restock: (id) => { const it = S.list("items").find((x) => x.id === id); if (it) restock(it); },
  };

  $("#b-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    S.add("items", { name: f.name.value.trim(), category: f.category.value, location: f.location.value, qty: +f.qty.value || 1, weightOz: +f.weightOz.value || 0, expiry: f.expiry.value || null });
    f.reset(); f.qty.value = 1; toast("Added"); paint();
  });
  $("#b-import-list").onclick = () => {
    const rows = BASTION.parseImport($("#b-paste").value);
    if (!rows.length) { toast("Nothing to import"); return; }
    for (const r of rows) S.add("items", { name: r.name, qty: r.qty, category: "other", location: "bag", weightOz: 0, expiry: null });
    $("#b-paste").value = ""; toast(`Imported ${rows.length} items`); paint();
  };
  $("#export").onclick = () => download(`bastion_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };

  if (window.BASTION_ALERTS) {
    $("#b-alerts").innerHTML = window.BASTION_ALERTS.map((a) =>
      `<div class="kv"><span><b>${esc(a.a)}</b><br><span class="stat-s">${esc(a.d)}</span></span>${a.n != null ? `<b>${a.n} recent</b>` : ""}</div>`
    ).join("");
  }

  /* BAS-GEM-04 (2026-11-17): Kern County alert stack, from Gemini's
     bastion_gemini_kern-alerts_20261116-2040.md. The guide's honest core: it does NOT
     know Joseph's Genasys zone — it tells him to look it up. The card therefore links
     the lookup instead of inventing a KCF- code. (Odyssey's checklist carries the
     drop's KCF-114 assertion flagged unconfirmed.) Rendered unconditionally so the
     links survive a readiness.json failure (§H offline behavior). */
  const kernBox = $("#b-kern");
  if (kernBox) kernBox.innerHTML = `<div class="kv"><span><b>ReadyKern</b> — Kern County's emergency alert system (calls, texts, email)</span><a class="stat-s" href="https://www.kerncounty.com/emergency/readykern" target="_blank" rel="noopener">sign up ↗</a></div>
    <div class="kv"><span><b>Genasys Protect</b> — look up your evacuation zone (KCF-…) for your home address and save it here once known</span><a class="stat-s" href="https://protect.genasys.com" target="_blank" rel="noopener">zone lookup ↗</a></div>
    <div class="kv"><span><b>Caltrans QuickMap</b> — live chain control + closures for I-5 Tejon Pass</span><a class="stat-s" href="https://quickmap.dot.ca.gov" target="_blank" rel="noopener">quickmap ↗</a></div>
    <div class="kv"><span><b>SCE PSPS</b> — outage alerts arrive ahead of shutoffs (roughly 48h / 24h / 1–4h notices)</span><a class="stat-s" href="https://www.sce.com/outage-center" target="_blank" rel="noopener">sce ↗</a></div>`;

  fetch("./data/readiness.json").then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return;
    const p = d.place || {};
    const here = (PK.devicePlace && PK.devicePlace()) || null;
    $("#b-profile").innerHTML = `<div class="kv"><span>Location</span><b>${esc(here ? here.label : "Set a location")}</b></div>
      <div class="kv"><span>NWS Zones</span><b>${esc((p.nws && p.nws.forecast_zone) || "CAZ336")} / ${esc((p.nws && p.nws.fire_zone) || "CAZ597")}</b></div>
      ${(d.risk_profile || []).map((r) => { const tone = /^high/i.test(r.level) ? "bad" : /^med/i.test(r.level) ? "warn" : ""; return `<div class="kv risk ${tone}"><span><b>${esc(r.hazard)}</b><br><span class="stat-s">${esc(r.evidence.slice(0, 100))}</span></span><b class="risk-level">${esc(r.level)}</b></div>`; }).join("")}`;
  }).catch(() => {});

  /* The storm check (Claude, 2026-12-07; State Board "a winter-storm readiness check tied to the live weather"): when the next three days of
     the NWS forecast say snow, ice, freezing or a storm, or a winter, wind or flood alert is active, list what to check from the gear and the
     prep lists here, ticked or not. Nothing is stored; it reads the same checks and items as the lists below. */
  const STORM_WORDS = /snow|blizzard|ice|icy|freezing|sleet|thunderstorm|storm|high wind|heavy rain|flood/i;
  const STORM_ALERTS = /winter|blizzard|ice storm|freeze|frost|wind chill|high wind|wind advisory|flood|storm/i;
  const PREP = /chain|scraper|blanket|freeze|pipe|propane|heat|generator|power station|flashlight|lantern|batter|fuel|water|pantry|jumper|warm layer|radio/i;
  function stormCheck(periods, alerts) {
    const hits = periods.filter((p) => STORM_WORDS.test(`${p.shortForecast || ""} ${p.detailedForecast || ""}`));
    const warn = alerts.map((a) => a.properties.event).filter((e) => STORM_ALERTS.test(e || ""));
    if (!hits.length && !warn.length) return `<div class="kv" style="margin-top:8px"><span>Storm check</span><b>No matching storm terms in the displayed forecast or alerts</b></div>`;
    const why = warn.length ? warn.join(", ") : hits.map((p) => `${p.name}: ${p.shortForecast}`).slice(0, 2).join("; ");
    const checks = S.get("checks", {}), rows = [];
    for (const name of ["House shelter-in", "Car kit", "72-hour bag"]) for (const e of SCENARIOS[name] || []) if (PREP.test(e)) rows.push({ what: e, where: name, ok: !!(checks[name] || {})[e] });
    const gear = S.list("items").filter((it) => ["warmth", "light", "power"].includes(it.category));
    const open = rows.filter((r) => !r.ok).length;
    return `<div class="board ${open ? "partial" : "ready"}" style="margin-top:10px"><div class="board-head"><h3>Storm check</h3><span class="board-meta"><span class="board-count">${rows.length - open} / ${rows.length} manually checked</span></span></div>
      <p class="stat-s">${esc(why)}</p>
      ${rows.map((r) => `<div class="kv"><span>${r.ok ? "✓" : "○"} ${esc(r.what)}</span><b class="stat-s">${esc(r.where)}</b></div>`).join("")}
      ${gear.length ? `<p class="stat-s" style="margin-top:6px">Your warmth, light and power gear: ${gear.map((it) => esc(it.name + (it.location ? " (" + it.location + ")" : ""))).join(", ")}</p>` : ""}</div>`;
  }

  (async () => {
    const el = $("#b-wx");
    const place = PK.devicePlace && PK.devicePlace();
    if (!place) { el.textContent = "Set a location"; return; }
    try {
      const point = `${place.lat},${place.lon}`;
      const pt = await (await fetch(`https://api.weather.gov/points/${point}`, { headers: { Accept: "application/geo+json" } })).json();
      const [fc, al] = await Promise.all([
        fetch(pt.properties.forecast, { headers: { Accept: "application/geo+json" } }).then((r) => r.json()),
        fetch(`https://api.weather.gov/alerts/active?point=${point}`, { headers: { Accept: "application/geo+json" } }).then((r) => r.json()),
      ]);
      const periods = (fc.properties.periods || []).slice(0, 4);
      const alerts = al.features || [];
      /* BAS-GEM-04 shared weather cache (2026-11-17): prometheus.shared.wx, 15-minute
         freshness by convention — readers (Hearth's temp check) judge staleness from
         fetchedAt. Written here and by Aether's telemetry fetch. */
      try {
        const p0 = periods[0] || {};
        const windNums = String(p0.windSpeed || "").match(/\d+/g) || [];
        localStorage.setItem("prometheus.shared.wx", JSON.stringify({
          fetchedAt: new Date().toISOString(),
          tempF: typeof p0.temperature === "number" ? p0.temperature : null,
          windMph: windNums.length ? Math.max(...windNums.map(Number)) : null,
          alerts: alerts.map((a) => a.properties.event),
        }));
      } catch (_) {}
      el.innerHTML = (alerts.length ? alerts.map((a) => `<div class="kv"><span><b>${esc(a.properties.event)}</b> — ${esc(a.properties.headline || "")}</span></div>`).join("") : `<div class="kv"><span>Active NWS alerts</span><b>None</b></div>`)
        + periods.map((p) => `<div class="kv"><span>${esc(p.name)}</span><b>${p.temperature}°${p.temperatureUnit} · ${esc(p.shortForecast)}</b></div>`).join("")
        + `<div class="stat-s" style="margin-top:6px">NWS · fetched ${new Date().toLocaleTimeString("en-US")}</div>`
        + stormCheck((fc.properties.periods || []).slice(0, 6), alerts);
    } catch (_) {
      el.textContent = "Weather unavailable right now (offline or unreachable). All offline checklists remain active.";
    }
  })();

  paint();
})();

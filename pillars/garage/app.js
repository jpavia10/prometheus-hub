/* Garage v2: hybrid SUV maintenance + fuel + Money Bus fuel expense publishing + the mountain community Trip Cost Estimator. */
(function () {
  "use strict";
  const { $, h, money, num, day, toast, store, download, pickFile, field, G } = PK;
  const S = store("garage");
  const app = $("#app");
  field({ count: 800, at: [0.74, 0.34], scale: 0.22, glyph: (n) => [...G.ring(Math.round(n * 0.55), 1), ...G.line(Math.round(n * 0.45), -0.7, 0.7, 0.7, -0.7)] });
  /* plain dates (22 Dec 2026, round 2): "Tue 22 Dec", with the year only when it is not this year; the stored value stays ISO */
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pd = (ds) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ds || "")); if (!m) return String(ds || ""); const d = new Date(+m[1], +m[2] - 1, +m[3], 12);
    return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? "" : " " + d.getFullYear()}`; };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const KIA = window.GARAGE_SCHEDULE || null;
  const withIds = (arr) => arr.map((x) => ({ id: Math.random().toString(36).slice(2, 8), ...x }));
  const kiaSet = (which) => KIA ? withIds(which === "normal" ? KIA.garage_services_normal : KIA.garage_services_severe_frazier) : null;

  /* Two vehicles (Sebastian, 2026-11-14): the Sorento keeps the original flat keys, so every
     existing profile is untouched; the MT-07 lives under mt07.* keys with its own factory seed. */
  const MT07 = window.MT07_SCHEDULE || null;
  // The showroom (showroom.js) is a module, so it runs after this file: queue calls until it is ready.
  const g3d = (fn) => (window.G3D ? fn(window.G3D) : window.addEventListener("g3d:ready", () => fn(window.G3D), { once: true }));
  const VEHICLES = [
    { key: "sorento", prefix: "", label: "2025 Sorento Hybrid" },
    { key: "mt07", prefix: "mt07.", label: "2021 Yamaha MT-07" },
  ];
  let forced = null;   // GARAGE.of(key) reads one vehicle without switching the page to it
  const veh = () => forced || VEHICLES.find((v) => v.key === S.get("activeVehicle", "sorento")) || VEHICLES[0];
  const K = (base) => veh().prefix + base;
  /* Spec-plate figures (presentation only): the factory dimensions and power outputs — Sorento 4,815 × 1,900 × 1,695 mm,
     WB 2,815, 227 hp combined; MT-07 2,085 × 795 × 1,095 mm, WB 1,400, 72.4 hp (54 kW). The showroom models
     (models/models.json lengthM) are scaled to the same lengths: if a figure is ever corrected here, correct it there too. */
  const PLATES = {
    sorento: { bay: "Bay 01", power: "1.6L turbo hybrid · 227 hp combined", dims: [["Length", "4,815 mm"], ["Width", "1,900 mm"], ["Height", "1,695 mm"], ["Wheelbase", "2,815 mm"]], src: "Kia factory dimensions · severe mountain schedule on file" },
    mt07: { bay: "Bay 02", power: "689cc CP2 twin · 72.4 hp (54 kW)", dims: [["Length", "2,085 mm"], ["Width", "795 mm"], ["Height", "1,095 mm"], ["Wheelbase", "1,400 mm"]], src: "Yamaha factory dimensions · owner's manual BAT-28199-10" },
  };
  const mt07Set = () => MT07 ? withIds(MT07.services.map((x) => ({ name: x.name, miles: x.miles, months: x.months }))) : null;
  if (!S.get("mt07.services")) { const s = mt07Set(); if (s) S.set("mt07.services", s); }
  if (!S.get("mt07.vehicle")) S.set("mt07.vehicle", { name: "2021 Yamaha MT-07" });

  if (!S.get("services")) S.set("services", kiaSet("severe") || withIds([
    { name: "Engine oil + filter", miles: 5000, months: 6 },
    { name: "Tire rotation", miles: 8000, months: 12 },
    { name: "Cabin air filter", miles: 16000, months: 24 },
    { name: "Engine air filter", miles: 24000, months: 36 },
    { name: "Brake fluid", miles: 48000, months: 48 },
    { name: "Spark plugs", miles: 48000, months: null },
  ]));

  if (KIA && S.get("services") && !S.get("factoryV2")) {
    const FACTORY = [{"name": "Engine oil + filter", "miles": 5000, "months": 6}, {"name": "Tire rotation", "miles": 8000, "months": 12}, {"name": "Cabin (climate control) air filter - replace", "miles": 16000, "months": 24}, {"name": "Engine air filter - replace", "miles": 24000, "months": 36}, {"name": "Brake fluid - replace", "miles": 48000, "months": 48}, {"name": "Spark plugs", "miles": 48000, "months": null}, {"name": "Engine coolant (first at 120k mi / 120 mo, then 24k/24)", "miles": 120000, "months": 120}, {"name": "Inverter coolant HEV (first at 120k mi / 120 mo, then 24k/24)", "miles": 120000, "months": 120}, {"name": "HSG belt - inspect", "miles": 5000, "months": 6}, {"name": "HSG belt - replace", "miles": 30000, "months": 24}, {"name": "Automatic transmission fluid - replace", "miles": 56000, "months": null}, {"name": "Rear differential oil - replace (AWD)", "miles": 72000, "months": null}, {"name": "Transfer case oil - replace (AWD)", "miles": 72000, "months": null}, {"name": "Multi-point inspection (brakes, suspension, steering, drive/prop shaft", "miles": 8000, "months": 12}];
    const ALIAS = {"Engine oil + filter": "Engine oil + filter", "Tire rotation": "Tire rotation", "Cabin air filter": "Cabin (climate control) air filter - replace", "Engine air filter": "Engine air filter - replace", "Brake fluid": "Brake fluid - replace", "Spark plugs": "Spark plugs", "Engine coolant": "Engine coolant (first at 120k mi / 120 mo, then 24k/24)", "Hybrid system / HSG belt inspection": "HSG belt - inspect"};
    const serviced = new Set(S.list("history").map((x) => x.service));
    const byName = Object.fromEntries(FACTORY.map((f) => [f.name, f]));
    const used = new Set();
    const svcs = S.get("services", []).map((it) => {
      const f = byName[ALIAS[it.name] || it.name]; if (!f) return it;
      used.add(f.name);
      return serviced.has(it.name) ? { ...it, miles: f.miles, months: f.months } : { ...it, name: f.name, miles: f.miles, months: f.months };
    });
    for (const f of FACTORY) if (!used.has(f.name) && !svcs.some((x) => x.name === f.name)) svcs.push({ id: Math.random().toString(36).slice(2, 8), ...f });
    S.set("services", svcs); S.set("factoryV2", 1);
  }

  const odo = () => S.get(K("odometer"), 0);
  const vehicleName = () => { const v = S.get(K("vehicle"), null); const n = v && String(v.name || "").trim(); return n || "Vehicle"; };
  /* Record references (docs/architecture/RECORDS.md): each vehicle has its own schedule, service, fill and paperwork collections. A
     logged service points at its schedule item by id, so renaming an interval keeps its history; rows logged before 10 Dec 2026
     carry only the name and still match by it. */
  const coll = (base) => (veh().key === "mt07" ? "mt07-" : "") + base;
  const hit = { ref: null, until: 0 };                                       // the record a link opened, marked for a moment
  const recRef = (base, id) => (window.PRec ? PRec.ref("garage", coll(base), id) : `garage/${coll(base)}/${encodeURIComponent(id)}`);
  // An id counts only while that item is still on the schedule: loading a factory schedule gives every item a new id, and then
  // the name is what ties a service to its item again (as it did before ids).
  const sameItem = (x, it, ids) => (x.scheduleId && ids.has(x.scheduleId) ? x.scheduleId === it.id : x.service === it.name);
  const lastFor = (it) => { const ids = new Set((S.get(K("services"), []) || []).map((s) => s.id));
    return S.list(K("history")).filter((x) => sameItem(x, it, ids)).sort((a, b) => b.date.localeCompare(a.date))[0] || null; };
  /* On load, per vehicle: a row with no schedule id, or with the id of an item no longer on the schedule, gets the id of the one
     item with its name, so a later rename keeps it. A name that matches no item or two items is left alone (never guessed). */
  function tieHistory() {
    for (const pre of ["", "mt07."]) {
      const hist = S.list(pre + "history"), sched = S.get(pre + "services", []) || [], ids = new Set(sched.map((it) => it.id));
      let moved = 0;
      const next = hist.map((x) => { if (x.scheduleId && ids.has(x.scheduleId)) return x; const m = sched.filter((it) => it.name === x.service);
        if (m.length !== 1 || m[0].id === x.scheduleId) return x; moved++; return { ...x, scheduleId: m[0].id }; });
      if (moved) S.set(pre + "history", next);
    }
  }
  tieHistory();

  /* What a service takes, from the owner's manual rows in reference-data.js (window.GARAGE_REF, each with its page and the manual's
     own words). Only what the manual states; what it does not state says so instead of guessing (no part numbers are on file). */
  function needsFor(it) {
    const REF = window.GARAGE_REF || { specs: [] }, bike = veh().key === "mt07", V = bike ? /yamaha/i : /sorento/i, n = String((it && it.name) || "");
    const s = (re) => REF.specs.find((x) => V.test(x.vehicle) && re.test(x.item)) || null;
    let parts = [];
    if (!bike) {
      if (/^engine oil/i.test(n)) parts = [s(/^engine oil spec/), s(/^oil capacity with filter/), "oil filter (part number not on file)"];
      else if (/^engine coolant/i.test(n)) parts = [s(/^coolant type/), s(/^engine coolant capacity/)];
      else if (/^inverter coolant/i.test(n)) parts = [s(/^inverter/)];
      else if (/^brake fluid/i.test(n)) parts = [s(/^brake fluid/), "amount not stated in the manual"];
      else if (/transmission fluid/i.test(n)) parts = [s(/transmission fluid/)];
    } else {
      if (/^engine oil - change/i.test(n)) parts = [s(/^engine oil spec/), s(/^oil capacity without/)];
      else if (/^engine oil filter/i.test(n)) parts = [s(/^oil capacity with filter/), "filter cartridge (part number not on file)"];
      else if (/^coolant - change/i.test(n)) parts = [s(/^coolant capacity/), "coolant type not on file"];
      else if (/^brake fluid/i.test(n)) parts = [s(/^brake fluid/), "amount not stated in the manual"];
      else if (/^spark plugs - replace/i.test(n)) parts = [s(/^spark plug/)];
      else if (/^drive chain/i.test(n)) parts = [s(/chain lubricant/)];
    }
    const rows = parts.filter((x) => x && typeof x === "object");
    if (!rows.length) return null;
    const text = parts.filter(Boolean).map((x) => (typeof x === "string" ? x : x.value)).join(" · ");
    const pages = [...new Set(rows.map((x) => x.page))].join(", ");
    return { text, src: (bike ? "2021 MT-07" : "2025 Sorento Hybrid") + " owner's manual p. " + pages };
  }
  /* One obligation per schedule item on the shared deadline bus, named by its record reference so Kairos and the hub can open the
     exact item. A new due date reopens it; the same date leaves a "done" mark alone. */
  function publishDue(pb, it, date, L) {
    if (!pb || !pb.deadlines || !date) return;
    const all = L || pb.deadlines.list();   // a repaint reads the shared list once and passes it in (it was parsed twice per service)
    const ref = recRef("schedule", it.id), prev = all.find((r) => r.source === "garage" && r.ref === ref);
    if (all.some((r) => r.source === "garage" && r.ref === it.id)) pb.deadlines.unpublish("garage", it.id);   // published before 10 Dec 2026 with the bare id
    const nd = needsFor(it), title = vehicleName() + ": " + it.name;
    /* nothing changed: no write (every paint used to rewrite the whole list once per service, and each write repaints the room) */
    if (prev && prev.date === date && prev.title === title && prev.kind === "service" && (prev.needs || null) === (nd ? nd.text : null) && (prev.needsSrc || null) === (nd ? nd.src : null)) return;
    pb.deadlines.publish({ title, date, source: "garage", kind: "service", ref, ...(nd ? { needs: nd.text, needsSrc: nd.src } : {}), ...(prev && prev.date !== date ? { done: false } : {}) });
  }
  const fallbackAddMonths = (ds, m) => { const d = new Date(ds + "T12:00:00"); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };
  const getGarageMath = () => (typeof window !== "undefined" && window.GARAGE) || (typeof globalThis !== "undefined" && globalThis.GARAGE) || {};
  const getPB = () => (typeof window !== "undefined" && window.PB) || (typeof globalThis !== "undefined" && globalThis.PB) || null;

  function computeNextDueDate(it, st, baseDate) {
    if (st && st.dueDate) return st.dueDate;
    const g = getGarageMath();
    const addMo = g.addMonths || fallbackAddMonths;
    if (it && it.months) return addMo(baseDate, it.months);
    if (st && st.milesLeft != null && st.milesLeft <= 0) return baseDate;
    return null;
  }

  function estimateTrip(milesOrOpts, gasPriceOpt, fuelOpt) {
    const opts = (milesOrOpts && typeof milesOrOpts === "object")
      ? milesOrOpts
      : { miles: milesOrOpts, gasPrice: gasPriceOpt, fuel: fuelOpt };
    const miEl = $("#g-trip-mi"), gasEl = $("#g-gas-price");
    const milesRaw = opts.miles !== undefined ? opts.miles : (miEl ? +miEl.value : 0);
    const gasRaw = opts.gasPrice !== undefined ? opts.gasPrice : (gasEl ? +gasEl.value : 4.65);
    const miles = Math.max(0, Number(milesRaw) || 0);
    const gasPrice = Math.max(0, Number(gasRaw) || 4.65);
    const fuelEntries = Array.isArray(opts.fuel) ? opts.fuel : S.list(K("fuel"));
    const g = getGarageMath();
    const fs = g.fuelStats ? g.fuelStats(fuelEntries) : { mpg: null, costPerMile: null };
    const usedLogged = fs.costPerMile != null && fs.mpg != null;
    const fbMpg = veh().key === "mt07" ? null : 34; // Sorento: hybrid SUV AWD ~34 MPG combined EPA reference when <2 fills logged. MT-07: no honest factory figure — logged fills only.
    const mpg = usedLogged ? fs.mpg : fbMpg;
    const costPerMile = usedLogged ? fs.costPerMile : (mpg ? gasPrice / mpg : null);
    const gallons = mpg > 0 ? miles / mpg : 0;
    const cost = miles * costPerMile;
    return { miles, gasPrice, mpg, costPerMile, gallons, cost: cost || 0, estCost: cost || 0, source: usedLogged ? "logged" : "epa" };
  }

  function nextDueServices(nowOpt) {
    const now = {
      date: (nowOpt && nowOpt.date) || day(),
      odometer: (nowOpt && nowOpt.odometer != null) ? Number(nowOpt.odometer) : odo(),
    };
    const g = getGarageMath();
    const svcs = S.get(K("services"), []);
    const rank = { overdue: 0, "due soon": 1, ok: 2, unknown: 3, done: 4 };
    return svcs.map((it) => {
      const last = lastFor(it);
      const st = g.dueStatus ? g.dueStatus(it, last, now) : { state: "unknown", dueDate: null, dueMiles: null };
      const nextDueDate = computeNextDueDate(it, st, now.date);
      return { id: it.id, name: it.name, miles: it.miles, months: it.months, last, ...st, nextDueDate };
    }).sort((a, b) => {
      const ra = rank[a.state] ?? 4, rb = rank[b.state] ?? 4;
      if (ra !== rb) return ra - rb;
      const da = a.daysLeft ?? 1e9, db = b.daysLeft ?? 1e9;
      if (da !== db) return da - db;
      return (a.milesLeft ?? 1e9) - (b.milesLeft ?? 1e9);
    });
  }

  function data() {
    const g = getGarageMath();
    const fuel = S.list(K("fuel"));
    return {
      odometer: odo(),
      services: S.get(K("services"), []),
      history: S.list(K("history")),
      fuel,
      paperwork: S.list(K("paperwork")),
      fuelStats: g.fuelStats ? g.fuelStats(fuel) : null,
      nextDue: nextDueServices(),
    };
  }

  /* for the painted garage (room.js, 22 Dec 2026): one vehicle's state without switching the page, the active one, and switching */
  /* The painting asks for this on every frame: it is worked out once and kept until something in the garage is saved or the day turns
     (round 2: the room rebuilt both vehicles' schedules sixty times a second, most of the 1.1 s the page was busy as it opened). */
  const ofCache = new Map(); let ofDay = "";
  window.addEventListener("pk:store", (e) => { if (!e.detail || e.detail.pillar === "garage") ofCache.clear(); });
  function of(key) {
    const t = day(); if (t !== ofDay) { ofDay = t; ofCache.clear(); }
    if (ofCache.has(key)) return ofCache.get(key);
    const r = ofNow(key); if (r) ofCache.set(key, r); return r;
  }
  function ofNow(key) {
    const v = VEHICLES.find((x) => x.key === key); if (!v) return null; const was = forced; forced = v;
    try { const d = data(); return { key, label: v.label, name: vehicleName(), odometer: d.odometer, nextDue: d.nextDue, fuelStats: d.fuelStats, fills: d.fuel.length, history: d.history.length, paperwork: d.paperwork }; } finally { forced = was; }
  }
  const active = () => veh().key;
  const choose = (key) => { if (S.get("activeVehicle", "sorento") !== key) { const b = document.querySelector(`#g-vehicles [data-veh="${key}"]`); if (b) b.click(); else S.set("activeVehicle", key); } };
  const GARAGE_API = Object.assign(getGarageMath(), { data, estimateTrip, nextDueServices, of, active, choose, pd });
  if (typeof window !== "undefined") window.GARAGE = GARAGE_API;
  if (typeof globalThis !== "undefined") globalThis.GARAGE = GARAGE_API;

  app.innerHTML = `
    <section class="grid">
      <div class="glass span-12 showroom showroom-hero"><h2>The bay</h2>
        <div class="row-actions" id="g-vehicles"></div>
        <div class="stage-frame"><canvas id="g-3d" aria-label="Interactive 3D model of the active vehicle"></canvas></div>
        <p class="note" id="g-3d-cap" style="margin-top:8px"></p>
        <div id="g-plate"></div>
        <p class="note">Each one keeps its own miles, services, fuel and paperwork on this device.</p>
      </div>
      <div class="glass span-6 g-book"><h2>Log a service</h2>
        <form class="form g-logform" id="g-log">
          <div class="g-pick wide" role="group" aria-label="Which one" id="g-log-veh"></div>
          <label class="f wide">What you did<select name="service" id="g-log-sel"></select></label>
          <label class="f">Date<input name="date" type="date" required></label>
          <label class="f">Odometer (miles)<input name="odometer" type="number" inputmode="numeric" min="0" required placeholder="Miles on the clock"></label>
          <details class="g-more wide"><summary>More: cost, shop, notes</summary>
            <div class="g-more-in">
              <label class="f">Cost $<input name="cost" type="number" inputmode="decimal" step="0.01" min="0"></label>
              <label class="f">Shop<input name="shop" maxlength="60" placeholder="Who did it"></label>
              <label class="f wide">Notes<input name="notes" maxlength="160"></label>
            </div>
          </details>
          <button class="btn g-save" type="submit">Save to the logbook</button>
        </form>
        <div id="g-just" class="g-just" hidden aria-live="polite"></div>
        <h3 class="g-booktitle">Your logbook</h3>
        <div id="g-history"></div>
      </div>

      <div class="glass span-12 board-panel g-due"><h2 id="g-maint-title">What's due</h2>
        <p class="note g-due-lede" id="g-maint-note"></p>
        <div id="g-services"></div>
        <details class="g-more g-sched"><summary>Change the schedule</summary>
        <div id="g-specs" style="margin-bottom:10px"></div>
        ${KIA ? `<div class="row-actions" id="g-kia-btns" style="margin-bottom:10px"><button class="btn quiet small" id="g-kia-severe" type="button">Load Kia severe schedule</button><button class="btn quiet small" id="g-kia-normal" type="button">Load Kia normal schedule</button></div>` : ""}
        <div class="row-actions" id="g-mt07-btns" style="margin-bottom:10px" hidden><button class="btn quiet small" id="g-mt07-load" type="button">Reload Yamaha factory schedule</button></div>
        <form class="form" id="g-addsvc">
          <label class="f wide">New service<input name="name" required maxlength="80"></label>
          <label class="f">Every (miles)<input name="miles" type="number" min="0"></label>
          <label class="f">Every (months)<input name="months" type="number" min="0"></label>
          <button class="btn" type="submit">Add</button>
        </form>
        </details>
        <h3 class="g-subhead" id="g-recalls-title">Recalls and chains</h3>
        <div id="g-recalls"></div><div id="g-chain"></div>
        <div id="g-ops-home"></div>
      </div>

      <div class="glass span-12 g-fuelroom"><h2>Fuel and miles</h2>
        <div id="g-odo-plate"></div>
        <div id="g-fuel-sum"></div>
        <h3 class="g-subhead">Log a fill</h3>
        <form class="form" id="g-fuel">
          <label class="f">Date<input name="date" type="date" required></label>
          <label class="f">Odometer<input name="odometer" type="number" inputmode="numeric" min="0" required placeholder="Miles on the clock"></label>
          <label class="f">Gallons<input name="gallons" type="number" inputmode="decimal" step="0.001" min="0" required></label>
          <label class="f">Total cost $<input name="cost" type="number" inputmode="decimal" step="0.01" min="0" required></label>
          <label class="f wide g-check"><input type="checkbox" name="toBus" checked> Count the cost in your spending</label>
          <button class="btn" type="submit">Add the fill</button>
        </form>
        <div id="g-fills"></div>
        <h3 class="g-subhead">What a drive costs</h3>
        <form class="form" id="g-trip">
          <label class="f">Distance<select id="g-route">
            <option value="84">Round trip · 84 mi</option>
            <option value="116">Round trip · 116 mi</option>
            <option value="28">Round trip · 28 mi</option>
            <option value="custom">Custom round-trip miles</option>
          </select></label>
          <label class="f">Round-trip miles<input id="g-trip-mi" type="number" inputmode="numeric" min="1" value="84"></label>
          <label class="f">Gas price ($ a gallon)<input id="g-gas-price" type="number" inputmode="decimal" step="0.01" min="1" value="4.65"></label>
        </form>
        <div id="g-trip-out"></div>
        <details class="g-more g-odofold"><summary>Set the odometer or its name</summary>
          <form class="form" id="g-odo">
            <label class="f">Current odometer (mi)<input name="odometer" type="number" inputmode="numeric" min="0" step="1"></label>
            <label class="f">Its name<input name="vehicle" maxlength="40" placeholder="Vehicle"></label>
            <label class="f">As of<input name="date" type="date"></label>
            <button class="btn" type="submit">Update</button>
          </form>
        </details>
        <div id="g-base-home"></div>
      </div>

      <div class="glass span-12 g-papers"><h2>Paperwork</h2>
        <p class="sub">Registration, smog, insurance renewal, chain checks: each due date goes on your calendar.</p>
        <div id="g-paper-list"></div>
        <form class="form" id="g-paper-form">
          <label class="f wide">What it is<input name="title" required maxlength="90" placeholder="Registration renewal"></label>
          <label class="f">Due<input name="due" type="date" required></label>
          <label class="f">Type<select name="kind"><option value="dmv">DMV and title</option><option value="insurance">Insurance</option><option value="winter">Mountain and winter</option><option value="warranty">Warranty</option></select></label>
          <button class="btn" type="submit">Track it</button>
        </form>
        <h3 class="g-subhead">For a buyer</h3>
        <p class="sub">Your miles, measured MPG, every service you logged and the recalls, on one page you can hand to a buyer.</p>
        <div class="row-actions"><button class="btn quiet" id="g-dossier-btn" type="button">Save the buyer's summary</button></div>
        <details class="g-more"><summary>See what it says</summary><pre id="g-dossier-preview" class="g-dossier"></pre></details>
      </div>
    </section>`;

  /* the gas price starts at California's latest weekly average on file (EIA), not a made-up figure; he can type today's */
  { const R = window.GARAGE_REF, ca = R && R.eia && (R.eia.last4 || []).find((x) => /SCA/.test(x.series_id)), w = ca && ca.values && ca.values[0], gp = $("#g-gas-price");
    if (w && w.value > 1 && gp) { gp.value = w.value.toFixed(2); const lab = gp.closest("label"); if (lab && lab.firstChild) lab.firstChild.textContent = `Gas price, California week of ${pd(w.period)}`; } }

  function upcomingOdysseyTrips() {
    try {
      const raw = JSON.parse(localStorage.getItem("prometheus.odyssey.trips") || "[]");
      if (!Array.isArray(raw)) return [];
      const t = day();
      return raw.filter((tr) => tr && tr.start && tr.start >= t && tr.car !== false).sort((a, b) => String(a.start).localeCompare(String(b.start)));
    } catch (_) { return []; }
  }

  function paintTrip() {
    const est = estimateTrip();
    const nextTrip = upcomingOdysseyTrips()[0];
    const tripNote = nextTrip ? `<div class="stat-s" style="margin-top:6px">Your next drive in Odyssey: <b>${esc(nextTrip.name || nextTrip.dest)}</b>, ${esc(pd(nextTrip.start))}</div>` : "";
    if (est.mpg == null) { $("#g-trip-out").innerHTML = `<div class="stat-s">Log two fuel fills on the MT-07 to compute its real trip cost — Yamaha publishes no EPA figure to fall back on.</div>${tripNote}`; return; }
    $("#g-trip-out").innerHTML = `<div class="trip-read"><span class="stat-k">Estimated fuel · ${num(est.miles)} mi</span><b class="trip-cost">${money(est.cost)}</b></div>
      <div class="stat-s">${est.source === "logged" ? `At your own ${num(est.mpg, 1)} MPG from your fills (${money(est.costPerMile, 3)} a mile)` : `At the EPA's ${est.mpg} MPG for the Sorento Hybrid and ${money(est.gasPrice)} a gallon (${money(est.costPerMile, 3)} a mile). Log two fills and it uses yours.`}</div>${tripNote}`;
  }

  function paint() {
    const now = { date: day(), odometer: odo() };
    const pb = getPB();
    const g = getGarageMath();
    const vNow = veh();
    g3d((G) => G.setVehicle(vNow.key));
    $("#g-vehicles").innerHTML = VEHICLES.map((v) => `<button class="btn ${v.key === vNow.key ? "" : "quiet"} small" data-veh="${v.key}" type="button">${esc(v.label)}${v.key === vNow.key ? " · active" : ""}</button>`).join("");
    $("#g-vehicles").querySelectorAll("[data-veh]").forEach((b) => (b.onclick = () => { S.set("activeVehicle", b.dataset.veh); paint(); paintPaperworkAndDossier(); }));
    const plate = PLATES[vNow.key] || PLATES.sorento;
    $("#g-plate").innerHTML = `<div class="plate">
      <div class="plate-id"><span class="plate-bay">${plate.bay} · in the bay</span><span class="plate-name">${esc(vNow.label)}</span><span class="plate-power">${esc(plate.power)}</span></div>
      ${plate.dims.map(([k, v]) => `<div class="plate-cell"><span class="plate-k">${k}</span><span class="plate-v">${v}</span></div>`).join("")}
      <div class="plate-cell hot"><span class="plate-k">Odometer</span><span class="plate-v">${num(odo())} mi</span></div>
      <div class="plate-src">${esc(plate.src)}</div>
    </div>`;
    $("#g-odo-plate").innerHTML = `<div class="odo-read"><span class="odo-v">${num(odo())}</span><span class="odo-u">mi on the clock</span></div><div class="odo-name">${esc(vehicleName())} · this device's record</div>`;
    const isBike = vNow.key === "mt07";
    $("#g-maint-note").textContent = isBike
      ? "Soonest first, from Yamaha's chart in the 2021 MT-07 manual (BAT-28199-10). Whichever comes first, the date or the miles. Logging one starts both clocks again."
      : "Soonest first, from Kia's schedule for the Sorento (the severe one for mountain roads, unless you changed it). Whichever comes first, the date or the miles. Logging one starts both clocks again."
    const kb = $("#g-kia-btns"); if (kb) kb.hidden = isBike;
    const mb = $("#g-mt07-btns"); if (mb) mb.hidden = !isBike;
    $("#g-specs").innerHTML = isBike && MT07 ? `<div class="spec-sheet">${MT07.specs.map((s) => { const i = s.indexOf(":"); const k = i > 0 ? s.slice(0, i) : "Spec"; const v = i > 0 ? s.slice(i + 1).trim() : s; return `<div class="spec-row"><span class="spec-k">${esc(k)}</span><span class="spec-v">${esc(v)}</span></div>`; }).join("")}</div>` : "";
    $("#g-odo").odometer.value = odo() || ""; $("#g-odo").date.value = day(); $("#g-odo").vehicle.value = S.get(K("vehicle"), null)?.name || "";
    const svcs = S.get(K("services"), []);
    /* soonest first, so the rows that matter are on top; past the first six the rest fold away (a phone screen or two, not five) */
    const order = new Map(nextDueServices(now).map((d, i) => [d.id, i])), sorted = svcs.slice().sort((x, y) => (order.get(x.id) ?? 1e9) - (order.get(y.id) ?? 1e9));
    const DL = pb && pb.deadlines ? pb.deadlines.list() : null;
    const WORD = { overdue: "overdue", "due soon": "due soon", ok: "on track", unknown: "no record yet", done: "done" };
    const rowOf = (it) => {
      const st = g.dueStatus(it, lastFor(it), now);
      if (st.dueDate && st.state !== "unknown") publishDue(pb, it, st.dueDate, DL);
      const nd = needsFor(it);
      const cls = st.state === "overdue" ? "over" : st.state === "due soon" ? "soon" : "";
      const last = lastFor(it);
      const detail = st.state === "unknown"
        ? "No record of the last one yet. Log it and this says when the next is due."
        : st.state === "done" ? `Done once${last ? " on " + pd(last.date) : ""}; it does not repeat.` : [st.dueDate ? `Due by ${pd(st.dueDate)}` : null, st.dueMiles ? `or at ${num(st.dueMiles)} mi` : null].filter(Boolean).join(" ") + "." + [st.milesLeft != null ? (st.milesLeft <= 0 ? ` ${num(-st.milesLeft)} mi over` : ` ${num(st.milesLeft)} mi to go`) : "", st.daysLeft != null ? (st.daysLeft <= 0 ? `, ${-st.daysLeft} days late` : `, ${st.daysLeft} days left`) : ""].join("") + (last ? ` Last done ${pd(last.date)} at ${num(last.odometer)} mi.` : "");
      const interval = g.isOnce && g.isOnce(it) ? "Once" : (it.miles || it.months) ? `Every ${it.miles ? num(it.miles) + " mi" : ""}${it.miles && it.months ? " or " : ""}${it.months ? it.months + " months" : ""}` : "No interval set";
      return `<div class="kv svc ${cls}" data-rec="${esc(recRef("schedule", it.id))}"><span class="svc-main"><span class="svc-name">${esc(it.name)}</span> <span class="pill ${cls}">${WORD[st.state] || st.state}</span><span class="svc-detail">${detail}</span></span>
        <span class="svc-int">${interval}</span>
        <span class="row-actions"><button class="btn quiet small" data-logit="${esc(it.id)}" type="button">Log it</button><button class="btn quiet small" data-sync="${esc(it.id)}" type="button">Add to calendar</button><button class="btn quiet small" data-edit="${esc(it.id)}" type="button">Change how often</button></span>${nd ? `
        <span class="svc-needs"><b>Needs</b> ${esc(nd.text)} <i>${esc(nd.src)}</i></span>` : ""}</div>`;
    };
    const SHOW = 6, head = sorted.slice(0, SHOW).map(rowOf).join(""), rest = sorted.slice(SHOW);
    $("#g-services").innerHTML = (head + (rest.length ? `<details class="g-more g-rest"><summary>Show the other ${rest.length}</summary>${rest.map(rowOf).join("")}</details>` : "")) || `<p class="empty">No services on the schedule yet. Add one under Change the schedule.</p>`;
    // an item that left the schedule (a factory schedule was loaded, or it was removed) no longer has an obligation
    if (pb && pb.deadlines) { const live = new Set(svcs.map((it) => recRef("schedule", it.id))), pre = "garage/" + coll("schedule") + "/";
      for (const r of pb.deadlines.list()) if (r.source === "garage" && typeof r.ref === "string" && r.ref.startsWith(pre) && !live.has(r.ref)) pb.deadlines.unpublish("garage", r.ref); }

    $("#g-services").querySelectorAll("[data-sync]").forEach((b) => (b.onclick = () => {
      const it = svcs.find((x) => x.id === b.dataset.sync); if (!it) return;
      const st = g.dueStatus(it, lastFor(it), now);
      const nextDueDate = computeNextDueDate(it, st, now.date);
      if (!nextDueDate) {
        toast("No due date yet: log the last one first, or give it a number of months");
        return;
      }
      const title = vehicleName() + ": " + it.name;
      const bus = getPB();
      publishDue(bus, it, nextDueDate);
      if (bus && bus.events) bus.events.publish({ type: "deadline:garage", pillar: "garage", title });
      toast(`On your calendar: ${it.name}, ${pd(nextDueDate)}`);
    }));

    $("#g-services").querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
      const it = svcs.find((x) => x.id === b.dataset.edit); if (!it) return;
      const mi = prompt("Every how many miles? (blank = none)", it.miles || ""); if (mi === null) return;
      const mo = prompt("Every how many months? (blank = none)", it.months || ""); if (mo === null) return;
      it.miles = mi ? +mi : null; it.months = mo ? +mo : null; S.set(K("services"), svcs); paint();
    }));

    $("#g-services").querySelectorAll("[data-logit]").forEach((b) => (b.onclick = () => pickToLog(b.dataset.logit)));

    /* the logbook form: which one (the same switch as the bay), what you did with what's due on top, the date, the miles */
    $("#g-log-veh").innerHTML = VEHICLES.map((v) => `<button type="button" class="g-pick-b" data-pick="${v.key}" aria-pressed="${v.key === vNow.key}">${esc(v.key === "mt07" ? "MT-07" : "Sorento")}</button>`).join("");
    $("#g-log-veh").querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => choose(b.dataset.pick)));
    const sel = $("#g-log-sel"), was = sel.value, ranked = nextDueServices(now);
    const GROUPS = [["Due now", (d) => d.state === "overdue" || d.state === "due soon"], ["Coming up", (d) => d.state === "ok"], ["No record yet", (d) => d.state === "unknown"], ["Done once", (d) => d.state === "done"]];
    sel.innerHTML = GROUPS.map(([lab, f]) => { const L = ranked.filter(f); return L.length ? `<optgroup label="${lab}">${L.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")}</optgroup>` : ""; }).join("");
    /* kept as it was; else what is due, else the oil (the one most often done), never a once-only item by accident */
    if (was && svcs.some((x) => x.id === was)) sel.value = was;
    else { const due = ranked.find((d) => d.state === "overdue" || d.state === "due soon"), oil = ranked.find((d) => /^engine oil/i.test(d.name) && d.state !== "done"); if (due || oil) sel.value = (due || oil).id; }
    const fo = $("#g-log").odometer; if (!fo.value || fo.dataset.auto === fo.value) { fo.value = odo() ? String(odo()) : ""; fo.dataset.auto = fo.value; }
    const hist = S.list(K("history")).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
    /* Each logged service shows the receipt filed for it in Records (a link, read live), or offers to file one there. */
    const receiptOf = (x) => (window.PLinks ? PLinks.forRecord("garage", x.id).filter((l) => l.kind === "receipt" && l.fromId === x.id && l.review !== "rejected").map((l) => PLinks.resolve(l)).filter((r) => r && r.to && r.to.found) : []);
    $("#g-history").innerHTML = hist.map((x) => { const rc = receiptOf(x);
      return `<div class="kv svc-done" data-rec="${esc(recRef("service", x.id))}"><span class="g-h-main"><b class="g-h-what">${esc(x.service)}</b><span class="g-h-when">${esc(pd(x.date))} · ${num(x.odometer)} mi${x.shop ? " · " + esc(x.shop) : ""}</span>${rc.length
        ? `<a class="stat-s svc-receipt" href="../records/#rec=${encodeURIComponent(rc[0].to.ref)}">Receipt: ${esc(rc[0].to.title)} · Records</a>`
        : window.PLinks ? `<button class="btn quiet small" type="button" data-receipt="${esc(x.id)}">File the receipt in Records</button>` : ""}</span>${x.cost ? `<b class="g-h-cost">${money(x.cost)}</b>` : ""}</div>`; }).join("") || `<p class="empty">Nothing logged on this one yet. What you save above lands here.</p>`;
    $("#g-history").querySelectorAll("[data-receipt]").forEach((b) => (b.onclick = () => {
      const x = S.list(K("history")).find((r) => r.id === b.dataset.receipt); if (!x) return;
      const from = recRef("service", x.id);
      if (!PK.handTo("records", "add-doc", { fields: { title: `${vehicleName()} · ${x.service} · ${x.date}`, category: "vehicle", date: x.date, notes: `${num(x.odometer)} mi${x.cost ? " · " + money(x.cost) : ""}` },
        link: { from, kind: "receipt", label: `${vehicleName()}: ${x.service} (${x.date})` }, back: "../garage/#rec=" + encodeURIComponent(from) }, "../records/")) toast(PK.handTo.busy ? `A hand-off to ${PK.handTo.busy} is still waiting: open it there first` : "This browser will not hand the receipt over");
    }));

    const fills = S.list(K("fuel")).sort((a, b) => b.odometer - a.odometer);
    const fs = GARAGE.fuelStats(S.list(K("fuel")));
    $("#g-fuel-sum").innerHTML = fs.mpg
      ? `<div class="stat-strip"><div class="stat-cell"><span class="stat-k">Your MPG</span><b>${num(fs.mpg, 1)} MPG</b></div><div class="stat-cell"><span class="stat-k">A mile costs</span><b>${money(fs.costPerMile, 3)}</b></div><div class="stat-cell"><span class="stat-k">Fuel spend</span><b>${money(fs.totalCost)}</b></div><div class="stat-cell"><span class="stat-k">Miles measured</span><b>${num(fs.miles)} mi</b></div></div>`
      : `<div class="stat-s">Log two fills and this shows your real MPG and what a mile costs.</div>`;
    $("#g-fills").innerHTML = fills.slice(0, 10).map((x) => `<div class="kv"><span>${esc(pd(x.date))} · ${num(x.odometer)} mi · ${num(x.gallons, 2)} gal${x.busLogged ? " · in your spending" : ""}</span><b>${money(x.cost)}</b></div>`).join("") || `<p class="empty">No fills logged yet.</p>`;
    paintTrip();
    // a record opened from a link stays marked through a repaint (the row is rebuilt each paint)
    if (hit.ref && Date.now() < hit.until) { const n = [...document.querySelectorAll("[data-rec]")].find((x) => x.dataset.rec === hit.ref); if (n) n.classList.add("pk-hit"); }    paintJust();
  }

  $("#g-route").addEventListener("change", (e) => { if (e.target.value !== "custom") { $("#g-trip-mi").value = e.target.value; paintTrip(); } });
  $("#g-trip-mi").addEventListener("input", () => { $("#g-route").value = "custom"; paintTrip(); });
  $("#g-gas-price").addEventListener("input", paintTrip);

  const loadKia = (which) => { if (!KIA || !confirm(`Replace the service list with Kia's ${which} schedule? Logged history stays.`)) return; S.set(K("services"), kiaSet(which)); tieHistory(); toast(`Kia ${which} schedule loaded`); paint(); };
  if (KIA) { $("#g-kia-severe").onclick = () => loadKia("severe"); $("#g-kia-normal").onclick = () => loadKia("normal"); }
  const loadMt07 = () => { const s = mt07Set(); if (!s || !confirm("Replace the MT-07 service list with Yamaha's factory schedule? Logged history stays.")) return; S.set("mt07.services", s); tieHistory(); toast("Yamaha factory schedule loaded"); paint(); };
  const lm = $("#g-mt07-load"); if (lm) lm.onclick = loadMt07;

  $("#g-odo").addEventListener("submit", (e) => { e.preventDefault(); S.set(K("odometer"), +e.target.odometer.value || 0); S.set(K("vehicle"), { name: e.target.vehicle.value.trim() }); toast("Odometer updated"); paint(); });
  $("#g-addsvc").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; const svcs = S.get(K("services"), []);
    svcs.push({ id: Math.random().toString(36).slice(2, 8), name: f.name.value.trim(), miles: f.miles.value ? +f.miles.value : null, months: f.months.value ? +f.months.value : null });
    S.set(K("services"), svcs); f.reset(); paint(); });
  /* Log a service (22 Dec 2026, the second room): the row is saved, the odometer moves on, the cost goes to your spending; then the room
     above shows it (the card names it, the vehicle's label says what is next) and one Undo puts back exactly what was there before. */
  let just = null;
  function pickToLog(id) { const f = $("#g-log"); if (id && [...f.service.options].some((o) => o.value === id)) f.service.value = id; if (PK.reveal) PK.reveal(f); else f.scrollIntoView({ block: "start" }); }
  function undoLog() {
    const j = just; if (!j) return false; just = null;
    S.remove(j.pre + "history", j.id);
    if ((+S.get(j.pre + "odometer", 0) || 0) === j.odometer) S.set(j.pre + "odometer", j.prevOdo);
    const pb = getPB();
    if (pb && j.moneyId && pb.money) pb.money.remove(j.moneyId);
    if (pb && pb.deadlines && j.ref) { if (j.deadline) pb.deadlines.publish(j.deadline); else pb.deadlines.unpublish("garage", j.ref); }
    paint(); paintPaperworkAndDossier(); toast("Taken out of the logbook");
    try { window.dispatchEvent(new CustomEvent("garage:logged", { detail: null })); } catch (_) { /* fine */ }
    return true;
  }
  function paintJust() {
    const box = $("#g-just"); if (!box) return;
    if (!just || just.key !== veh().key) { box.hidden = true; box.innerHTML = ""; return; }
    const d = nextDueServices().find((x) => x.id === just.scheduleId) || null, nx = d && d.state !== "unknown" && d.state !== "done" ? [d.dueDate ? "by " + pd(d.dueDate) : null, d.dueMiles ? "at " + num(d.dueMiles) + " mi" : null].filter(Boolean).join(" or ") : "";
    box.hidden = false;
    box.innerHTML = `<p><b>Saved:</b> ${esc(just.service)}, ${esc(pd(just.date))}, ${num(just.odometer)} mi.${nx ? ` Next one ${esc(nx)}.` : d && d.state === "done" ? " It does not repeat." : ""}</p><button class="btn quiet small" type="button" id="g-just-undo">Undo</button>`;
    $("#g-just-undo").onclick = undoLog;
  }
  $("#g-log").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target;
    const it = S.get(K("services"), []).find((x) => x.id === f.service.value) || { id: null, name: f.service.value };
    // Muse's phone walk (HUB-MUS, 11 Dec 2026): a future date moved the obligation silently, and an identical log was taken twice
    const now = new Date(), todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (f.date.value && f.date.value > todayStr && !confirm(`${pd(f.date.value)} is in the future. Log it anyway? The next due date will count from it.`)) return;
    if (S.get(K("history"), []).some((h) => h.service === it.name && h.date === f.date.value && (+h.odometer || 0) === (+f.odometer.value || 0))
        && !confirm(`${it.name} on ${pd(f.date.value)} at ${(+f.odometer.value || 0).toLocaleString()} mi is already logged. Log another?`)) return;
    const pb = getPB(), ref = it.id ? recRef("schedule", it.id) : null, prev = pb && pb.deadlines && ref ? pb.deadlines.list().find((r) => r.source === "garage" && r.ref === ref) || null : null;
    const prevOdo = S.get(K("odometer"), 0), shop = f.shop ? f.shop.value.trim() : "";
    const rec = S.add(K("history"), { service: it.name, ...(it.id ? { scheduleId: it.id } : {}), date: f.date.value, odometer: +f.odometer.value || 0, cost: +f.cost.value || 0, notes: f.notes.value.trim(), ...(shop ? { shop } : {}) });
    if (+f.odometer.value > odo()) S.set(K("odometer"), +f.odometer.value);
    let moneyId = null;
    if (window.PB && +f.cost.value > 0) { const m = PB.money.add({ kind: "service", amount: -Math.abs(+f.cost.value), date: f.date.value, source: "garage", label: vehicleName() + ": " + it.name }); moneyId = m && m.id; }
    just = { key: veh().key, pre: veh().prefix, id: rec && rec.id, scheduleId: it.id, service: it.name, date: f.date.value, odometer: +f.odometer.value || 0, prevOdo, moneyId, ref, deadline: prev ? { ...prev } : null };
    f.cost.value = ""; f.notes.value = ""; if (f.shop) f.shop.value = ""; const mo = f.querySelector("details.g-more"); if (mo) mo.open = false;
    paint(); paintPaperworkAndDossier();   // the room's card above says it is saved, with the one Undo (round 2: no toast over the page as well)
    try { window.dispatchEvent(new CustomEvent("garage:logged", { detail: { key: just.key, id: just.id } })); } catch (_) { /* an old browser */ }
  });
  $("#g-fuel").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target;
    const cost = +f.cost.value || 0;
    const rec = { date: f.date.value, odometer: +f.odometer.value || 0, gallons: +f.gallons.value || 0, cost, busLogged: !!f.toBus.checked };
    S.add(K("fuel"), rec);
    if (+f.odometer.value > odo()) S.set(K("odometer"), +f.odometer.value);
    if (window.PB && rec.busLogged && cost > 0) PB.money.add({ kind: "fuel", amount: -Math.abs(cost), date: f.date.value, source: "garage", label: `${vehicleName()} fuel · ${num(rec.gallons, 1)} gal` });
    f.reset(); f.date.value = day(); toast("Fill logged"); paint(); });

  $("#g-log").date.value = day(); $("#g-fuel").date.value = day();
  GARAGE_API.justLogged = () => (just ? { ...just } : null); GARAGE_API.undoLog = undoLog; GARAGE_API.pickToLog = pickToLog;
  /* publish only what changed: an unchanged deadline is not written again on every repaint */
  const pubIfNew = (rec) => { const p = PB.deadlines.list().find((r) => r.source === rec.source && r.ref === rec.ref); if (p && Object.keys(rec).every((k) => p[k] === rec[k])) return; PB.deadlines.publish(rec); };
  function paintPaperworkAndDossier() {
    const t = day();
    const docs = S.list(K("paperwork"));
    const box = $("#g-paper-list"); if (box) {
      box.innerHTML = "";
      docs.forEach((p) => {
        if (window.PB && p.due) pubIfNew({ title: `${vehicleName()}: ${p.title}`, date: p.due, source: "garage", kind: p.kind || "vehicle", ref: "pap_" + p.id });
        const daysLeft = Math.round((new Date(p.due + "T12:00:00") - new Date(t + "T12:00:00")) / 864e5);
        box.append(h("div.kv", null,
          h("span", null, h("b", { className: daysLeft <= 14 ? "warn" : "" }, p.title), ` · due ${pd(p.due)}, ${daysLeft < 0 ? -daysLeft + " days ago" : daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : "in " + daysLeft + " days"}`),
          h("button.btn.quiet.small", { type: "button", onclick: () => { if (window.PB) PB.deadlines.unpublish("garage", "pap_" + p.id); S.remove(K("paperwork"), p.id); paintPaperworkAndDossier(); } }, "Done")
        ));
      });
      if (!docs.length) box.innerHTML = `<p class="empty">Nothing tracked yet. Add your next registration or insurance renewal below.</p>`;
    }
    /* GAR-GEM-05/06 (2026-11-17): recall tracker + Caltrans chain-control reference.
       Completion state lives in the kit store under "recalls" (localStorage
       prometheus.garage.recalls); open recalls publish to the shared deadlines bus.
       §H: AWD does NOT exempt the Sorento from carrying chains under R-1/R-2 — the
       panel says so in plain text. */
    const vNow = veh();
    const recState = S.get("recalls", {});
    const recFor = (vkey) => (window.GARAGE_RECALLS || []).filter((r) => vkey === "sorento" ? /Sorento/.test(r.vehicle) : /MT-07/.test(r.vehicle));
    const myRecalls = recFor(vNow.key);
    if (window.PB) for (const r of myRecalls) {
      if (r.campaign === "none") continue;
      const done = !!(recState[r.campaign] && recState[r.campaign].done);
      pubIfNew({ title: `Recall ${r.campaign} — ${r.component.split("(")[0].trim()}`, date: r.date, source: "garage-recall", kind: "recall", ref: "recall-" + r.campaign, done });
    }
    const recBox = $("#g-recalls");
    if (recBox) {
      recBox.innerHTML = "";
      if (!myRecalls.length) recBox.innerHTML = `<p class="empty">No recall data for this vehicle.</p>`;
      for (const r of myRecalls) {
        const st = recState[r.campaign] || {};
        const row = h("div.kv.brow", null,
          h("span", null,
            h("b", null, r.campaign === "none" ? "No open recalls" : `Recall ${r.campaign}`),
            ` · ${r.component} `,
            h("a", { href: r.url, target: "_blank", rel: "noopener", class: "stat-s" }, "NHTSA ↗")),
          r.campaign === "none"
            ? h("span.stat-s", null, `checked ${pd(r.date)}`)
            : h("button.btn.quiet.small", { type: "button", onclick: () => { const m = S.get("recalls", {}); m[r.campaign] = { done: !(m[r.campaign] && m[r.campaign].done), date: day() }; S.set("recalls", m); paintPaperworkAndDossier(); paint(); } }, st.done ? `Done ${st.date ? pd(st.date) : ""}` : "Mark it done"));
        recBox.append(row);
        recBox.append(h("p.note", null, `${r.summary} Remedy: ${r.remedy}`));
      }
    }
    const chainBox = $("#g-chain");
    if (chainBox && window.GARAGE_CHAIN) {
      const cc = S.get("chainControl", {});
      chainBox.innerHTML = `<h3 class="subhead">Chains on the Grapevine (I-5, Tejon Pass)</h3>
        <p class="note">Caltrans R-1/R-2: the AWD Sorento may be exempt from <i>mounting</i> chains on snow tires, but it is <b>never exempt from carrying them</b>. R-3: chains on everything, no exceptions. Motorcycles are excluded from chain controls — the MT-07 stays home.</p>
        <label class="check"><input type="checkbox" id="g-chains-carried" ${cc.carried ? "checked" : ""}> Chains/cables for the Sorento are in the vehicle</label>
        <details class="g-more"><summary>The chain rules and past closures</summary>
        ${window.GARAGE_CHAIN.rules.map((r) => `<div class="kv"><span>${esc(r.what)}</span></div>`).join("")}
        <p class="note" style="margin-top:8px">Past closures of the pass:</p>
        ${window.GARAGE_CHAIN.closures.map((c) => `<div class="kv"><span><b>${esc(pd(c.date || ""))}</b> · ${esc(c.what || "")}</span></div>`).join("")}
        </details>`;
      const cb = $("#g-chains-carried");
      if (cb) cb.onchange = () => { const m = S.get("chainControl", {}); m.carried = cb.checked; S.set("chainControl", m); };
    }

    const hist = S.list(K("history")).sort((a, b) => (b.odometer || 0) - (a.odometer || 0));
    const fs = GARAGE.fuelStats(S.list(K("fuel")));
    const dossier = [
      `VEHICLE MAINTENANCE & COMPLIANCE DOSSIER — ${t}`,
      `Vehicle: ${vehicleName()}`,
      `Current Odometer: ${num(odo())} mi`,
      `Verified Fuel Span: ${fs.mpg ? `${num(fs.mpg, 1)} MPG (${money(fs.costPerMile, 3)}/mi over ${num(fs.miles)} mi)` : "Collecting baseline fills"}`,
      `Completed Services (${hist.length}):`,
      ...(hist.length ? hist.map((x) => `  - ${x.date} @ ${num(x.odometer)} mi: ${x.service}${x.shop ? ` at ${x.shop}` : ""}${x.cost ? ` (${money(x.cost)})` : ""}${x.notes ? ` — ${x.notes}` : ""}`) : ["  - No logged services yet"]),
      `Compliance & Paperwork (${docs.length}):`,
      ...(docs.length ? docs.map((d) => `  - [${d.kind}] ${d.title} (due ${d.due})`) : ["  - None active"]),
      `Factory Recalls:`,
      ...recFor(vNow.key).map((r) => r.campaign === "none" ? `  - No open NHTSA campaigns (checked ${r.date})` : `  - ${r.campaign}: ${r.component} — ${recState[r.campaign] && recState[r.campaign].done ? `COMPLETED ${recState[r.campaign].date || ""}` : "OPEN"}`)
    ].join("\n");
    const pre = $("#g-dossier-preview"); if (pre) pre.textContent = dossier;
    return dossier;
  }
  $("#g-paper-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    S.add(K("paperwork"), { title: f.title.value.trim(), due: f.due.value, kind: f.kind.value });
    f.reset(); toast("Paperwork deadline tracked"); paintPaperworkAndDossier();
  });
  $("#g-dossier-btn").onclick = () => download(`vehicle_dossier_${day()}.txt`, paintPaperworkAndDossier());
  paintPaperworkAndDossier();

  $("#export").onclick = () => download(`garage_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); paintPaperworkAndDossier(); } catch (e) { toast(e.message); } };
  g3d((G) => G.attach($("#g-3d"), $("#g-3d-cap")));
  paint();

  /* Opened at a record ("#rec=garage/schedule/<id>", from a Kairos or hub deadline or a link): switch to that vehicle and show it. */
  function openRec() {
    const m = /[#&]rec=([^&]+)/.exec(location.hash); if (!m || !window.PRec) return;
    const q = PRec.parse(decodeURIComponent(m[1])); if (!q || q.pillar !== "garage") return;
    const want = q.collection.startsWith("mt07-") ? "mt07" : "sorento";
    hit.ref = PRec.ref(q.pillar, q.collection, q.id); hit.until = Date.now() + 2600;
    if (S.get("activeVehicle", "sorento") !== want) { S.set("activeVehicle", want); paint(); paintPaperworkAndDossier(); }
    const node = [...document.querySelectorAll("[data-rec]")].find((n) => n.dataset.rec === hit.ref);
    if (node && PK.reveal) PK.reveal(node); else if (!node) toast("That record is not on this device");
    /* the painting and its shelves above can settle a moment later and push the row off the screen: bring it back (22 Dec 2026) */
    if (node && PK.reveal) for (const ms of [600, 1400]) setTimeout(() => { const r = node.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) PK.reveal(node); }, ms);
    setTimeout(() => { hit.ref = null; const n = document.querySelector(".pk-hit[data-rec]"); if (n) n.classList.remove("pk-hit"); }, 2700);
  }
  // after the page has loaded, so late images cannot shift the record out of view or outlast its mark
  // a place page (the painting, its card and shelves above the tools) settles for a moment longer before the row is shown
  const recWait = document.body && document.body.dataset && "place" in document.body.dataset ? 900 : 120;
  if (document.readyState === "complete") setTimeout(openRec, recWait); else window.addEventListener("load", () => setTimeout(openRec, recWait), { once: true });
  window.addEventListener("hashchange", openRec);
})();

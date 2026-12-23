/* Aether · Atmospheric & Field Lab. Live weather uses the place the hub storm sheet saved on this device.
   With no place saved, Fetch does not call out and the status line says "Set a location".
   window.AETHER = { SEASONS, APPLIANCES, computeBudget, data } */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile } = PK;
  const S = store("aether"), app = $("#app");

  const SEASONS = {
    winter: { label: "Winter (Dec–Feb)", peakSunH: 4.2, daylight: "9h 55m", lowC: -3, highC: 11, snowLineFt: 4200 },
    spring: { label: "Spring (Mar–May)", peakSunH: 6.4, daylight: "13h 05m", lowC: 3, highC: 18, snowLineFt: 6200 },
    summer: { label: "Summer (Jun–Aug)", peakSunH: 7.8, daylight: "14h 24m", lowC: 11, highC: 29, snowLineFt: 9999 },
    autumn: { label: "Autumn (Sep–Nov)", peakSunH: 5.5, daylight: "11h 10m", lowC: 4, highC: 19, snowLineFt: 7400 },
  };

  const APPLIANCES = [
    { id: "starlink", name: "Starlink Standard", watts: 55, defaultH: 14, on: true, essential: true },
    { id: "fridge", name: "12V Compressor Fridge", watts: 45, defaultH: 10, on: true, essential: true },
    { id: "cpap", name: "CPAP / Medical Device", watts: 40, defaultH: 8, on: false, essential: true },
    { id: "router", name: "Laptop + Mesh Router", watts: 65, defaultH: 8, on: true, essential: false },
    { id: "leds", name: "LED Zone Lighting", watts: 20, defaultH: 5, on: true, essential: true },
    { id: "pump", name: "Well / Transfer Pump", watts: 350, defaultH: 0.8, on: false, essential: true },
    { id: "blanket", name: "Electric Blanket (Low)", watts: 75, defaultH: 4, on: false, essential: false },
  ];

  /* The three corridors he watches (22 Dec 2026). They used to arrive with conditions filled in (status, wind, AQI, a note) and dated
     the day the page first opened, so a pass nobody had looked at read as checked and clear, here and in Bastion, which reads these.
     A corridor now starts "not logged" until he logs it or the home weather reading fills the home road. A stored corridor still
     holding exactly the old made-up values is put back to "not logged" (OLD_SEED); one he has logged is never touched. */
  const DEFAULT_CORRIDORS = [
    { id: "tejon", corridor: "I-5 Tejon / Grapevine (4,144 ft)", status: "unlogged", aqi: null, windMph: null, note: "", updated: null },
    { id: "frazier", corridor: "mountain road / valley", status: "unlogged", aqi: null, windMph: null, note: "", updated: null },
    { id: "pmc", corridor: "Mil Potrero Hwy · Pine Mountain Club (5,550 ft)", status: "unlogged", aqi: null, windMph: null, note: "", updated: null },
  ];
  const OLD_SEED = {
    tejon: { status: "clear", aqi: 34, windMph: 14, note: "Nominal pass flow · carry winter chains Nov–Apr" },
    frazier: { status: "clear", aqi: 29, windMph: 11, note: "Dry pavement · frost watch overnight" },
    pmc: { status: "advisory", aqi: 28, windMph: 18, note: "Gusts above 5,000 ft · shaded ice patches after storms" },
  };
  const madeUp = (a) => { const o = a && OLD_SEED[a.id]; return !!o && a.status === o.status && a.aqi === o.aqi && a.windMph === o.windMph && a.note === o.note; };
  const logged = (a) => a && a.status && a.status !== "unlogged";

  const getSolar = () => S.get("solar", { season: "autumn", arrayW: 400, bankWh: 2048, derate: 0.78, loads: {} });
  const getAlerts = () => {
    const cur = S.get("alerts", null);
    if (Array.isArray(cur) && cur.length) {
      if (!cur.some(madeUp)) return cur;
      const fixed = cur.map((a) => (madeUp(a) ? { ...a, status: "unlogged", aqi: null, windMph: null, note: "", updated: null } : a));
      S.set("alerts", fixed); return fixed;
    }
    S.set("alerts", DEFAULT_CORRIDORS);
    return DEFAULT_CORRIDORS;
  };

  /* AET-GEM-04 feed table (2026-11-17): the 10 verified data feeds from
     aether_gemini_feeds_20261116-2040.json. USNO endpoints are TEMPLATES — the drop
     hardcoded date=2026-11-16 and tz=-8, which would have frozen the almanac on one
     day and broken daylight time; {date} and {tz} are substituted at click time.
     AirNow needs Joseph's own free key (stored locally as prometheus.aether.airnowKey,
     never in source — §H). */
  const FEEDS = [
    { n: 1, feed: "NWS active alerts (point)", endpoint: "https://api.weather.gov/alerts/active?point={lat},{lon}", auth: "none", cors: "yes", limits: "no key; honor user-agent etiquette", docs_url: "https://www.weather.gov/documentation/services-web-API", gives: "Active watches/warnings for saved home point" },
    { n: 2, feed: "NWS point lookup", endpoint: "https://api.weather.gov/points/{lat},{lon}", auth: "none", cors: "yes", limits: "cache the grid mapping", docs_url: "https://www.weather.gov/documentation/services-web-API", gives: "Grid office + forecast URLs for the point" },
    { n: 3, feed: "NWS gridpoint forecast", endpoint: "https://api.weather.gov/points/{lat},{lon}", auth: "none", cors: "yes", limits: "updates a few times daily", docs_url: "https://www.weather.gov/documentation/services-web-API", gives: "Period forecast resolved via NWS point lookup" },
    { n: 4, feed: "NWS gridpoint hourly", endpoint: "https://api.weather.gov/points/{lat},{lon}", auth: "none", cors: "yes", limits: "updates hourly", docs_url: "https://www.weather.gov/documentation/services-web-API", gives: "Hourly temperature/wind resolved via NWS point lookup" },
    { n: 5, feed: "NWS station observations (KSDB)", endpoint: "https://api.weather.gov/stations/KSDB/observations/latest", auth: "none", cors: "yes", limits: "latest observation only", docs_url: "https://www.weather.gov/documentation/services-web-API", gives: "Nearest mountain pass station ground truth" },
    { n: 6, feed: "USNO sunrise/sunset + twilight", endpoint: "https://aa.usno.navy.mil/api/rstt/oneday?date={date}&coords={lat},{lon}&tz={tz}", auth: "none", cors: "yes", limits: "one day per call", docs_url: "https://aa.usno.navy.mil/data/api", gives: "Sun/moon rise-set and twilight for the date" },
    { n: 7, feed: "USNO moon phases", endpoint: "https://aa.usno.navy.mil/api/moon/phases/date?date={date}&nump=12", auth: "none", cors: "yes", limits: "12 phases per call", docs_url: "https://aa.usno.navy.mil/data/api", gives: "Upcoming moon phase dates" },
    { n: 8, feed: "AirNow current AQI (lat/long)", endpoint: "https://www.airnowapi.org/aq/observation/latLong/current/?format=application/json&latitude={lat}&longitude={lon}&distance=25&API_KEY=<your-key>", auth: "free key", cors: "unknown", limits: "500 requests/hour per key", docs_url: "https://docs.airnowapi.org/webservices", gives: "Current AQI near saved home point" },
    { n: 9, feed: "AirNow AQI forecast (lat/long)", endpoint: "https://www.airnowapi.org/aq/forecast/latLong/?format=application/json&latitude={lat}&longitude={lon}&date={date}&distance=25&API_KEY=<your-key>", auth: "free key", cors: "unknown", limits: "500 requests/hour per key", docs_url: "https://docs.airnowapi.org/faq", gives: "AQI forecast for smoke planning" },
    { n: 10, feed: "SWPC aurora (OVATION)", endpoint: "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json", auth: "none", cors: "yes", limits: "refreshes ~30 min", docs_url: "https://www.spaceweather.gov/products/aurora-30-minute-forecast", gives: "30-minute aurora probability grid" },
  ];
  const feedUrl = (f) => {
    const now = new Date();
    const iso = now.toISOString().slice(0, 10);
    const tz = String(-now.getTimezoneOffset() / 60);
    const pl = PK.devicePlace && PK.devicePlace();
    const lat = pl ? pl.lat.toFixed(4) : "<set-home-lat>";
    const lon = pl ? pl.lon.toFixed(4) : "<set-home-lon>";
    return f.endpoint.replaceAll("{date}", iso).replaceAll("{tz}", tz).replaceAll("{lat}", lat).replaceAll("{lon}", lon);
  };

  function computeBudget(cfg, catalog) {
    /* AET-GEM-04 spec vocabulary (2026-11-17): accept {arrayKw, batteryKwh, reservePct,
       season:"Winter"} alongside the shipped {arrayW, bankWh, derate, season:"winter"}. */
    if (cfg && (cfg.arrayKw != null || cfg.batteryKwh != null)) {
      cfg = { ...cfg, arrayW: (cfg.arrayKw || 0) * 1000, bankWh: (cfg.batteryKwh || 0) * 1000, season: String(cfg.season || "autumn").toLowerCase() };
    }
    const season = SEASONS[cfg.season] || SEASONS.autumn;
    const derate = Math.max(0.4, Math.min(0.95, +cfg.derate || 0.78));
    const arrayW = Math.max(0, +cfg.arrayW || 0);
    const bankWh = Math.max(100, +cfg.bankWh || 2048);
    let loadWh = 0, peakW = 0;
    const rows = (catalog || APPLIANCES).map((a) => {
      const ov = (cfg.loads && cfg.loads[a.id]) || {};
      const on = typeof ov.on === "boolean" ? ov.on : !!a.on;
      const hours = ov.hours != null ? Math.max(0, Math.min(24, +ov.hours)) : a.defaultH;
      const wh = on ? Math.round(a.watts * hours) : 0;
      if (on) { loadWh += wh; peakW += a.watts; }
      return { ...a, on, hours, wh };
    });
    const yieldWh = Math.round(arrayW * season.peakSunH * derate);
    const netWh = yieldWh - loadWh;
    const autonomyH = loadWh > 0 ? Math.round((bankWh / (loadWh / 24)) * 10) / 10 : 999;
    const autonomyDays = loadWh > 0 ? Math.round((bankWh / loadWh) * 10) / 10 : 99;
    const reservePct = Math.max(0, Math.min(90, +(cfg && cfg.reservePct) || 0));
    const usableKwh = Math.round((bankWh / 1000) * (1 - reservePct / 100) * 100) / 100;
    return { seasonKey: cfg.season || "autumn", season, arrayW, bankWh, derate, yieldWh, loadWh, netWh, peakW, autonomyH, autonomyDays, rows, usableKwh, genKwh: yieldWh / 1000, loadKwh: loadWh / 1000, netKwh: netWh / 1000 };
  }

  window.AETHER = {
    SEASONS,
    APPLIANCES,
    FEEDS,
    feedUrl,
    computeBudget,
    logged,
    data: () => ({
      solar: getSolar(),
      budget: computeBudget(getSolar(), APPLIANCES),
      alerts: getAlerts(),
      outages: S.list("outages"),
      wx: S.get("wx", null),
    }),
  };

  /* 22 Dec 2026 (second room): the passes come first, because logging them before a drive is the job the room's gold button
     opens. Which pass and what you see are the only things asked; when, wind and a note wait under "More". Every older tool is
     still here, folded under its own plain heading. */
  const CAUSE = { "SCE PSPS": "SCE safety shut-off", "Storm / Ice": "storm or ice", "Equipment Fault": "equipment fault", "Planned Maintenance": "planned work" };
  const STATUS = [["clear", "Open"], ["chains", "Chains"], ["advisory", "Advisory"], ["closed", "Closed"]];
  const SAY = { clear: "open", chains: "chains required", advisory: "advisory", watch: "watch", closed: "closed", unlogged: "not logged" };
  let tab = "pass";
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Aether views">
      <button class="tab" type="button" role="tab" data-tab="pass" aria-selected="true">Passes</button>
      <button class="tab" type="button" role="tab" data-tab="solar" aria-selected="false">Power</button>
      <button class="tab" type="button" role="tab" data-tab="psps" aria-selected="false">Outages</button>
    </div>
    <section id="ae-pane-pass" class="grid">
      <div class="ae-room ae-desk span-12" id="ae-log">
        <p class="kicker">Before you drive</p>
        <h2>How is the pass?</h2>
        <p class="ae-said" id="ae-said" role="status" hidden></p>
        <form class="ae-logform" id="ae-alert-form">
          <fieldset class="ae-pick ae-pick-pass"><legend>Which pass</legend><div id="ae-pass-pick"></div></fieldset>
          <fieldset class="ae-pick ae-pick-status"><legend>What you see</legend><div>${STATUS.map(([v, l], i) => `<label class="ae-opt ae-s-${v}"><input type="radio" name="status" value="${v}" required><span>${l}</span></label>`).join("")}</div></fieldset>
          <details class="ae-more" id="ae-log-more">
            <summary>More: when, wind and a note</summary>
            <div class="ae-more-body">
              <label class="f">When you saw it<input name="at" type="datetime-local"></label>
              <label class="f">Wind (mph)<input name="windMph" type="number" min="0" max="150" inputmode="numeric" placeholder="mph"></label>
              <label class="f wide">Note<input name="note" maxlength="140" placeholder="Fog at 4,200 ft, chains past the summit"></label>
            </div>
          </details>
          <button class="btn ae-save" type="submit">Save</button>
        </form>
      </div>
      <div class="ae-room span-12">
        <h2>The three passes</h2>
        <div id="ae-alerts"></div>
      </div>
      <details class="place-more span-12 ae-fold" id="ae-fold-wx">
        <summary><b>Weather now and black ice</b><span>A reading for home, the ice check and a reminder</span></summary>
        <p class="sub ae-wx" id="ae-wx-status">Nothing read yet.</p>
        <div class="ae-acts">
          <button class="btn" id="ae-fetch" type="button">Read the weather now</button>
          <button class="btn quiet" id="ae-sched" type="button">Remind me in two weeks</button>
        </div>
        <div class="ae-plate ae-ice">
          <h3>Black ice and frost check</h3>
          <p class="sub">For the Tejon and Mil Potrero grades. Put in what the thermometer says.</p>
          <div class="form" id="ae-ice-inputs">
            <label class="f">Air (°F)<input id="ae-ice-t" type="number" value="34"></label>
            <label class="f">Dew point (°F)<input id="ae-ice-dp" type="number" value="31"></label>
            <label class="f">Elevation (ft)<input id="ae-ice-el" type="number" value="4632"></label>
            <label class="f">Rain or snow lately<select id="ae-ice-wet"><option value="1">Yes, wet road or melt</option><option value="0">No, dry road</option></select></label>
          </div>
          <div id="ae-ice-out" class="stat-s" style="margin-top:8px"></div>
        </div>
      </details>
      <details class="place-more span-12 ae-fold" id="ae-fold-feeds">
        <summary><b>Live weather pages</b><span>Alerts, the nearest station, sun and moon, air and aurora</span></summary>
        <div id="ae-feeds"></div>
      </details>
    </section>
    <section id="ae-pane-solar" class="grid" hidden>
      <div class="ae-room span-12">
        <h2>Your power for a day</h2>
        <p class="sub">What the panels make on this season's sun, against what you run.</p>
        <div class="grid-2" id="ae-summary"></div>
        <form class="form ae-plate" id="ae-cfg">
          <label class="f">Season<select name="season">${Object.entries(SEASONS).map(([k, s]) => `<option value="${k}">${s.label} · ${s.peakSunH} h</option>`).join("")}</select></label>
          <label class="f">Panels (W)<input name="arrayW" type="number" min="0" max="20000" step="50" value="400"></label>
          <label class="f">Battery (Wh)<input name="bankWh" type="number" min="200" max="50000" step="1" value="2048"></label>
          <details class="ae-more"><summary>More: losses</summary><div class="ae-more-body"><label class="f">Share the panels deliver (0.4 to 0.95)<input name="derate" type="number" min="0.4" max="0.95" step="0.02" value="0.78"></label></div></details>
          <button class="btn" type="submit">Save</button>
        </form>
      </div>
      <div class="ae-room span-12">
        <h2>What you run</h2>
        <p class="sub">Tick what runs and for how many hours a day.</p>
        <button class="btn quiet ae-wrap" id="ae-holdover" type="button">Outage mode: essentials only</button>
        <div id="ae-loads"></div>
      </div>
      <details class="place-more span-12 ae-fold" id="ae-fold-curve">
        <summary><b>The day hour by hour</b><span>Sun in, power out and the battery through 24 hours</span></summary>
        <canvas id="ae-curve" role="img" aria-label="Solar, load and battery through the day" style="width:100%;height:240px;display:block;margin-top:8px"></canvas>
      </details>
    </section>
    <section id="ae-pane-psps" class="grid" hidden>
      <div class="ae-room span-12">
        <h2>When the power went out</h2>
        <form class="form ae-plate" id="ae-outage-form">
          <label class="f">Date<input name="date" type="date" required></label>
          <label class="f">Hours out<input name="durationH" type="number" min="0.5" max="240" step="0.5" required value="6"></label>
          <label class="f">Why<select name="cause"><option value="SCE PSPS">SCE safety shut-off</option><option value="Storm / Ice">Storm or ice</option><option value="Equipment Fault">Equipment fault</option><option value="Planned Maintenance">Planned work</option></select></label>
          <details class="ae-more"><summary>More: a note</summary><div class="ae-more-body"><label class="f wide">Note<input name="note" maxlength="160" placeholder="Battery at 65% by morning; internet stayed up"></label></div></details>
          <button class="btn" type="submit">Log the outage</button>
        </form>
        <div id="ae-outages" style="margin-top:12px"></div>
      </div>
    </section>`;

  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    ["solar", "pass", "psps"].forEach((k) => { $("#ae-pane-" + k).hidden = k !== next; });
  }
  /* 2026-12-17 (task-level probe): a tab picked by hand is a place in the address, so a reload keeps it and Back steps back to it */
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    const was = tab; switchTab(b.dataset.tab);
    if (was !== b.dataset.tab) try { history.pushState({ aeTab: b.dataset.tab }, "", "#" + b.dataset.tab); } catch (_) { /* fine */ }
  }));
  window.addEventListener("popstate", (e) => { const k = e.state && e.state.aeTab; switchTab(["pass", "solar", "psps"].includes(k) ? k : ["pass", "solar", "psps"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "pass"); });

  // Instrument links carry a public view name only. Unknown fragments are inert.
  function instrumentLink() {
    const dest = location.hash.slice(1);
    if (["pass", "solar", "psps"].includes(dest)) switchTab(dest);
  }
  if (typeof location !== "undefined") {
    instrumentLink();
    window.addEventListener("hashchange", instrumentLink);
  }

  function emitStore(k, id) {
    window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "aether", k: k || "solar", id } }));
  }
  const where = (a) => { const c = String((a && a.corridor) || ""), n = c.split(/ [·(]/)[0]; if (c === n) return /valley/i.test(c) ? "home down to the valley" : ""; return c.slice(n.length).replace(/^ · /, "").replace(/^ ?\((.*)\)$/, "$1").replace(/^(.*) \((.*)\)$/, "$1, $2").trim(); };
  const shortName = (a) => String((a && a.corridor) || "").split(/ [·(]/)[0].replace(/^mountain road \/ valley$/i, "The home road");
  /* when a pass was seen, said the way you would say it: "today 7:40 am", "yesterday 6:05 pm", "Sat, Dec 20, 9:15 am" */
  function seen(a) {
    if (!a) return "";
    const t = a.seenAt ? new Date(a.seenAt) : null;
    if (!t || isNaN(t)) return a.updated ? (a.updated === day() ? "today" : a.updated) : "";
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(t); d1.setHours(0, 0, 0, 0);
    const n = Math.round((d0 - d1) / 864e5), hm = t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
    return n === 0 ? `today ${hm}` : n === 1 ? `yesterday ${hm}` : `${t.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}, ${hm}`;
  }
  /* the same, in a few words for the pass buttons: "7:40 am", "yesterday", "Dec 20" */
  function brief(a) {
    const t = a && a.seenAt ? new Date(a.seenAt) : null;
    if (!t || isNaN(t)) return a && a.updated === day() ? "today" : (a && a.updated) || "";
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(t); d1.setHours(0, 0, 0, 0); const n = Math.round((d0 - d1) / 864e5);
    return n === 0 ? t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase() : n === 1 ? "yesterday" : t.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  const NICK = { tejon: "Grapevine", frazier: "Home road", pmc: "Mil Potrero" }, PICKSAY = { clear: "Open", chains: "Chains", advisory: "Advisory", watch: "Watch", closed: "Closed" };
  const today = (a) => logged(a) && a.updated === day();
  /* what was just saved, said in the log itself with Undo, for half a minute */
  let said = null;
  function paintSaid() {
    const el = $("#ae-said"); if (!el) return;
    const f = said && Date.now() - said.at < 30000 ? said : null; el.hidden = !f;
    el.replaceChildren(...(f ? [h("span", null, f.text), f.undo ? h("button.ae-undo", { type: "button", onclick: () => f.undo() }, "Undo") : null].filter(Boolean) : []));
  }
  function tell(text, undo) {
    const me = { text, at: Date.now(), undo }; said = me; paintSaid();
    setTimeout(() => { if (said === me) { said = null; paintSaid(); } }, 30500);
  }
  const local = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 16); };

  function paint() {
    const D = window.AETHER.data(), B = D.budget;
    const f = $("#ae-cfg");
    f.season.value = B.seasonKey;
    f.arrayW.value = B.arrayW;
    f.bankWh.value = B.bankWh;
    f.derate.value = B.derate;

    const netCls = B.netWh >= 0 ? "pill" : B.netWh >= -400 ? "pill warn" : "pill hot";
    $("#ae-summary").replaceChildren(
      h("div.stat-box.ae-gauge.g-net", null, h("span.stat-s", null, "Each day"), h("b", null, `${B.netWh >= 0 ? "+" : ""}${B.netWh} Wh`), h("span." + netCls, null, B.netWh >= 0 ? "to spare" : "short")),
      h("div.stat-box.ae-gauge.g-auto", null, h("span.stat-s", null, "With no sun"), h("b", null, B.autonomyDays >= 99 ? "∞" : `${B.autonomyH} h`), h("span.ae-bar", null, h("i", { style: `width:${Math.min(100, Math.round((B.autonomyH / 48) * 100))}%` })), h("span.stat-s", null, `${B.autonomyDays} days on a ${B.bankWh} Wh battery`)),
      h("div.stat-box.ae-gauge.g-yield", null, h("span.stat-s", null, "Panels make"), h("b", null, `${B.yieldWh} Wh`), h("span.stat-s", null, `${B.season.peakSunH} h of full sun · ${B.season.daylight} of daylight`)),
      h("div.stat-box.ae-gauge.g-load", null, h("span.stat-s", null, "You use"), h("b", null, `${B.loadWh} Wh`), h("span.stat-s", null, `${B.peakW} W with all of it on`))
    );
    if (S.get("solar", null) == null) $("#ae-summary").append(h("p.sub.ae-start", null, "These are starting figures. Put in your own panels and battery below and they become yours."));

    $("#ae-loads").replaceChildren(...B.rows.map((r) => {
      const cb = h("input", { type: "checkbox", ...(r.on ? { checked: "" } : {}), onchange: () => saveLoad(r.id, cb.checked, +hrs.value) });
      const hrs = h("input.num-in", { type: "number", min: "0", max: "24", step: "0.5", value: String(r.hours), onchange: () => saveLoad(r.id, cb.checked, +hrs.value) });
      return h("div.check-row.ae-load" + (r.on ? " on" : " off") + (r.essential ? " ess" : ""), null,
        h("label", null, cb, h("b", null, r.name), h("span.stat-s", null, `${r.watts} W`), r.essential ? h("span.ae-tag", null, "essential") : null),
        h("span", { style: "display:flex;align-items:center;gap:8px" }, hrs, h("span.stat-s", null, "h a day"), h("span.pill", null, `${r.wh} Wh`))
      );
    }));

    // 24h Solar vs Critical Load & SoC Canvas Curve
    const cv = document.getElementById("ae-curve");
    if (cv) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(240, cv.clientWidth || 460), H = cv.clientHeight || 240;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const padL = 40, padR = 14, padT = 22, padB = 26;
      const pvCurve = [], loadCurve = [], socCurve = [];
      let socWh = B.bankWh * 0.72;
      const avgLoadW = B.loadWh / 24;
      for (let hr = 0; hr < 24; hr++) {
        const sun = hr >= 6 && hr <= 18 ? Math.sin(((hr - 6) / 12) * Math.PI) : 0;
        const pvW = Math.round(B.arrayW * B.derate * sun * (B.season.peakSunH / 5.2));
        const ldW = Math.round(avgLoadW * (hr >= 7 && hr <= 22 ? 1.15 : 0.7));
        socWh = Math.max(0, Math.min(B.bankWh, socWh + pvW - ldW));
        pvCurve.push(pvW); loadCurve.push(ldW); socCurve.push((socWh / Math.max(1, B.bankWh)) * 100);
      }
      const maxW = Math.max(200, ...pvCurve, ...loadCurve);
      const X = (i) => padL + (i / 23) * (W - padL - padR);
      const YW = (v) => padT + (1 - v / maxW) * (H - padT - padB);
      const YS = (pct) => padT + (1 - pct / 100) * (H - padT - padB);
      g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 1;
      [0, 0.5, 1].forEach((f) => { const yy = padT + f * (H - padT - padB); g.beginPath(); g.moveTo(padL, yy); g.lineTo(W - padR, yy); g.stroke(); });
      g.beginPath(); pvCurve.forEach((v, i) => (i === 0 ? g.moveTo(X(i), YW(v)) : g.lineTo(X(i), YW(v))));
      g.strokeStyle = "#38d9a9"; g.lineWidth = 2.4; g.stroke();
      g.beginPath(); loadCurve.forEach((v, i) => (i === 0 ? g.moveTo(X(i), YW(v)) : g.lineTo(X(i), YW(v))));
      g.strokeStyle = "#ff8a3d"; g.lineWidth = 2; g.stroke();
      g.beginPath(); socCurve.forEach((v, i) => (i === 0 ? g.moveTo(X(i), YS(v)) : g.lineTo(X(i), YS(v))));
      g.strokeStyle = "#74c0fc"; g.lineWidth = 1.8; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]);
      g.font = "10px system-ui, sans-serif";
      g.fillStyle = "#38d9a9"; g.fillText("Solar W", padL, 12);
      g.fillStyle = "#ff8a3d"; g.fillText("Load W", padL + 62, 12);
      g.fillStyle = "#74c0fc"; g.fillText("Battery SoC %", padL + 120, 12);
      g.fillStyle = "rgba(200,220,255,0.65)";
      [0, 6, 12, 18, 23].forEach((hr) => g.fillText(`${hr}:00`, X(hr) - 10, H - 8));
    }

    const wx = D.wx;
    const place = PK.devicePlace && PK.devicePlace();
    const wxEl = $("#ae-wx-status");
    wxEl.textContent = !place
      ? "Set a location (your home place on the hub's weather) first; until then nothing is read."
      : wx
        ? `Last reading (${wx.at}): ${wx.tempF}°F, wind ${wx.windMph} mph, ${wx.precipMm} mm of rain or snow.`
        : "Nothing read yet. A reading also fills in the home road's wind.";
    wxEl.setAttribute("data-state", !place ? "noloc" : wx ? "sample" : "baseline");

    const pills = { clear: "pill", chains: "pill warn", advisory: "pill warn", watch: "pill warn", closed: "pill hot" };
    $("#ae-alerts").replaceChildren(...D.alerts.map((a) => h("button.kv.ae-corr.st-" + (logged(a) ? a.status : "unlogged") + (today(a) ? ".fresh" : ""), { type: "button", "data-pass": a.id, onclick: () => pickPass(a.id, true) },
      h("span", null, h("b", null, shortName(a)), h("span.stat-s", null, [where(a), ...(logged(a) ? [seen(a), a.windMph != null ? `wind ${a.windMph} mph` : null, a.aqi != null ? `air ${a.aqi} AQI` : null, a.note || null] : [])].filter(Boolean).join(" · "))),
      logged(a) ? h("span." + (pills[a.status] || "pill"), null, SAY[a.status] || a.status) : h("span.ae-go", { "aria-hidden": "true" }, "Log ›")
    )));
    const form = $("#ae-alert-form"), was = form.id && form.id.value;
    const first = (D.alerts.find((a) => !today(a)) || D.alerts[0] || {}).id;
    $("#ae-pass-pick").replaceChildren(...D.alerts.map((a) => h("label.ae-opt.ae-passopt", null,
      h("input", { type: "radio", name: "id", value: a.id, ...((was ? was === a.id : a.id === first) ? { checked: "" } : {}) }),
      h("span", null, h("b", null, NICK[a.id] || shortName(a)), logged(a) ? h("small", null, `${PICKSAY[a.status] || a.status} · ${brief(a)}`) : null))));
    paintSaid();

    /* AET-GEM-04 (2026-11-17): the verified feed table — endpoint, auth, CORS, limits,
       docs — rendered in the telemetry pane. */
    const feedsBox = $("#ae-feeds");
    if (feedsBox) feedsBox.replaceChildren(
      h("p.sub", null, "Each opens the agency's own page for your home place. The air-quality pages need your own free AirNow key."),
      ...FEEDS.map((f) => h("div.kv.ae-feed", null,
        h("span", null, h("b", null, f.gives), h("span.stat-s", null, f.feed.replace(/ \(lat\/long\)/, "") + (f.auth === "free key" ? " · needs a free key" : ""))),
        h("span.ae-links", null, h("a", { href: feedUrl(f), target: "_blank", rel: "noopener" }, "Open ↗"), h("a", { href: f.docs_url, target: "_blank", rel: "noopener" }, "About ↗"))))
    );

    const outs = D.outages.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    $("#ae-outages").replaceChildren(...(outs.length ? outs.map((o) => h("div.kv.ae-out", null,
      h("span", null, h("b", null, `${o.date} · ${CAUSE[o.cause] || o.cause} · ${o.durationH} h`), o.note ? h("span.stat-s", null, o.note) : null),
      h("button.btn.quiet.small", { type: "button", onclick: () => { const all = S.list("outages"); S.remove("outages", o.id); paint(); emitStore(); toast("Outage taken off the log", 8000, () => { S.set("outages", all); paint(); emitStore(); }); } }, "Delete")
    )) : [h("p.empty", null, "No PSPS or grid outages logged yet.")]));
  }

  function saveLoad(id, on, hours) {
    const cfg = getSolar();
    cfg.loads = { ...(cfg.loads || {}), [id]: { on, hours: Math.max(0, Math.min(24, hours || 0)) } };
    S.set("solar", cfg);
    paint();
    emitStore();
  }

  /* AET-GEM-04 PSPS Critical Holdover (2026-11-17): one click sheds every
     non-essential load so the bank serves essentials only; autonomy recomputes on
     the next paint. (The spec named an RTX 4090 / OLED / TV-PS5 trio — those loads
     do not exist in the shipped catalog; holdover applies to the real catalog's
     non-essentials: router/laptop and the electric blanket.) */
  const holdBtn = $("#ae-holdover");
  if (holdBtn) holdBtn.addEventListener("click", () => {
    const cfg = getSolar();
    const loads = { ...(cfg.loads || {}) };
    for (const a of APPLIANCES) {
      if (a.essential) continue;
      const cur = loads[a.id] || {};
      loads[a.id] = { on: false, hours: cur.hours != null ? cur.hours : a.defaultH };
    }
    S.set("solar", { ...cfg, loads });
    toast("Outage mode: only the essentials stay on");
    paint();
    emitStore();
  });

  $("#ae-cfg").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target, cur = getSolar();
    S.set("solar", { ...cur, season: f.season.value, arrayW: +f.arrayW.value || 0, bankWh: +f.bankWh.value || 2048, derate: +f.derate.value || 0.78 });
    toast("Saved. The panel in the painting shows the new balance.");
    paint();
    emitStore();
  });

  /* Log a pass: which one and what you see; when (now unless you say), wind and a note under More. The road in the painting and the
     gold card take it at once, and Undo puts back exactly what was there (22 Dec 2026). A new log is a new sighting: its wind and note
     are the ones given now, not the last sighting's. */
  function pickPass(id, focus) {
    const f = $("#ae-alert-form"), r = f.querySelector(`input[name="id"][value="${CSS.escape(id)}"]`); if (!r) return;
    r.checked = true; f.at.value = local(new Date());
    if (focus) { try { (f.querySelector('input[name="status"]:checked') || r).focus({ preventScroll: true }); } catch (_) { /* fine */ } }
    if (focus !== false) { const box = $("#ae-log"); if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" }); }
  }
  function undoLog(prev, name) {
    S.set("alerts", prev); window.AETHER.last = null;
    tell(`${name || "That pass"} is back as it was.`);
    paint(); emitStore("alerts");
  }
  $("#ae-alert-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target, list = getAlerts(), id = f.id.value, st = f.status.value;
    if (!id || !st) { toast("Pick a pass and what you see"); return; }
    const when = f.at.value ? new Date(f.at.value) : new Date(), t = isNaN(when) ? new Date() : when;
    const prev = JSON.parse(JSON.stringify(list));
    const next = list.map((a) => a.id === id ? { ...a, status: st, windMph: f.windMph.value === "" ? null : +f.windMph.value, note: f.note.value.trim(), updated: day(t), seenAt: t.toISOString() } : a);
    S.set("alerts", next);   // prometheus.aether.alerts: what other pillars (Bastion, the hub) read for the passes
    if (window.PB && PB.events) PB.events.publish({ type: "aether.alert", pillar: "aether", ref: id, title: `${id}: ${st}` });
    const a = next.find((x) => x.id === id);
    const name = NICK[id] || shortName(a), undo = () => undoLog(prev, name);
    window.AETHER.last = { id, status: st, t: Date.now(), undo };
    f.note.value = ""; f.windMph.value = ""; f.at.value = ""; f.querySelectorAll('input[name="status"]').forEach((r) => { r.checked = false; }); const more = $("#ae-log-more"); if (more) more.open = false;
    if (document.activeElement && f.contains(document.activeElement)) document.activeElement.blur();
    tell(`Saved: ${name}, ${SAY[st] || st}, ${brief(a)}.`, undo);   /* said here and on the gold card, both with Undo; no toast as well */
    /* the next pass not yet logged today is picked, ready */
    const nx = next.find((x) => x.id !== id && !today(x)); if (nx) { const r = f.querySelector(`input[name="id"][value="${CSS.escape(nx.id)}"]`); if (r) r.checked = true; }
    paint();
    emitStore("alerts", id);
    /* back up to the painting, where that stretch of road now glows in its colour and the card offers the next pass */
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }));
  });

  $("#ae-outage-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const o = S.add("outages", { date: f.date.value, durationH: +f.durationH.value || 1, cause: f.cause.value, note: f.note.value.trim() });
    if (window.PB && PB.events) PB.events.publish({ type: "aether.outage", pillar: "aether", ref: o.id, title: `${o.cause} (${o.durationH}h)` });
    f.note.value = "";
    toast(`Logged: ${o.date}, ${o.durationH} h out`, 8000, () => { S.remove("outages", o.id); paint(); emitStore(); toast("Taken off the log"); });
    paint();
    emitStore();
  });

  $("#ae-fetch").addEventListener("click", async () => {
    const btn = $("#ae-fetch");
    const place = PK.devicePlace && PK.devicePlace();
    if (!place) {
      const status = $("#ae-wx-status");
      if (status) status.textContent = "Set a location";
      toast("Set a location first");
      return;
    }
    btn.disabled = true;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,wind_speed_10m,precipitation&temperature_unit=fahrenheit&wind_speed_unit=mph`);
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json(), c = j.current || {};
      const wx = { tempF: Math.round(c.temperature_2m || 0), windMph: Math.round(c.wind_speed_10m || 0), precipMm: c.precipitation || 0, at: day() };
      S.set("wx", wx);
      /* BAS-GEM-04 / AET-GEM-04 shared cache (2026-11-17): prometheus.shared.wx is the
         cross-pillar weather snapshot Bastion and Hearth's temp check read. */
      try { localStorage.setItem("prometheus.shared.wx", JSON.stringify({ fetchedAt: new Date().toISOString(), tempF: wx.tempF, windMph: wx.windMph, alerts: [] })); } catch (_) {}
      const alerts = getAlerts().map((a, idx) => a.id === "frazier" ? { ...a, windMph: wx.windMph, status: wx.windMph >= 35 ? "advisory" : logged(a) ? a.status : "clear", note: logged(a) && a.note ? a.note : "From the home weather reading", updated: day() } : a);
      S.set("alerts", alerts);
      toast(`Read: ${wx.tempF}°F, ${wx.windMph} mph wind`);
      paint();
      emitStore();
    } catch (e) {
      toast("No signal for the weather just now; what you logged is kept");
    } finally {
      btn.disabled = false;
    }
  });

  $("#ae-sched").addEventListener("click", () => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    const due = day(d);
    if (window.PB && PB.deadlines) {
      PB.deadlines.publish({ title: "Aether: Winter PSPS, chains & solar bank load check", date: due, source: "aether", kind: "readiness", ref: "psps-check" });
      toast(`On your calendar for ${due}: chains, outage kit and battery check`);
    }
  });

  $("#export").onclick = () => download(`aether_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); emitStore(); } catch (e) { toast(e.message); } };

  window.addEventListener("pk:store", (e) => {
    if (e.detail && e.detail.pillar === "aether" && e.detail.k === "cycleSeason") {
      const keys = Object.keys(SEASONS), cfg = getSolar();
      const next = keys[(keys.indexOf(cfg.season) + 1) % keys.length];
      S.set("solar", { ...cfg, season: next });
      paint();
    }
  });

  function paintBlackIce() {
    const out = $("#ae-ice-out");
    if (!out) return;
    const t = +($("#ae-ice-t") && $("#ae-ice-t").value) || 34;
    const dp = +($("#ae-ice-dp") && $("#ae-ice-dp").value) || 31;
    const el = +($("#ae-ice-el") && $("#ae-ice-el").value) || 4632;
    const wet = ($("#ae-ice-wet") && $("#ae-ice-wet").value) === "1" || (t - dp) <= 3.5;
    let level = "LOW", pill = "pill", msg = "Dry air / above freezing pavement margin.";
    if (t <= 33 && wet) {
      level = "HIGH BLACK-ICE RISK"; pill = "pill over";
      msg = "Sub-33°F + moisture/dew-point convergence — shaded curves, bridge decks & Tejon/Mil Potrero grades likely slick.";
    } else if (t <= 37 && (wet || el >= 4500)) {
      level = "FROST / ICE WATCH"; pill = "pill soon";
      msg = "Clear-sky radiative cooling drops 4,500+ ft asphalt & bridge decks below 32°F even when air reads 34–37°F.";
    }
    out.innerHTML = `<span class="${pill}">${level}</span> · Dew spread ${(t - dp).toFixed(1)}°F at ${el.toLocaleString()} ft — ${msg}`;
  }
  ["ae-ice-t", "ae-ice-dp", "ae-ice-el", "ae-ice-wet"].forEach((id) => {
    const inp = $("#" + id);
    if (inp) { inp.addEventListener("input", paintBlackIce); inp.addEventListener("change", paintBlackIce); }
  });

  /* the pass log stands in the room, right under the gold card, not down among the older tools */
  const slot = document.querySelector("[data-ae-log]"), logBox = $("#ae-log");
  if (slot && logBox) { logBox.classList.remove("span-12"); slot.append(logBox); }
  Object.assign(window.AETHER, { pickPass, seen, today, brief, NICK, last: null });
  paint();
  paintBlackIce();
  const of = $("#ae-outage-form"); if (of && !of.date.value) of.date.value = day();
  /* the day's curve draws at its real width once its fold is opened */
  const cf = $("#ae-fold-curve"); if (cf) cf.addEventListener("toggle", () => { if (cf.open) paint(); });
})();

/* Prometheus Hub · Wave 2 (d133): Mountain & Homestead Interactive Command Cockpits.
   Mounts front-and-center at the top of #app (above tabs, below .pk-stage) for:
   - hearth: 4-Level Architectural Cross-Section (house-config.json) & Example 100A Breaker / Freeze Simulator
   - bastion: Mountain Crisis Scenario Planner & Frazier Park Corridor Profile
   - aether: Interactive 24h Solar & Battery Scenario Curve (reads saved prometheus.aether.solar when present)
   - garage: Interactive Sorento / MT-07 Cold Tire PSI Estimator & Manual Spec Bay
   - quartermaster: Visual 30-Day Supply Runway Horizon & Multi-Stop Valley Run Route Optimizer
   Zero network dependencies, zero idle DOM mutations (PERF-1), synchronous mount (PERF-2 CLS=0). */
(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.classList.contains("is-embed")) return;
  var body = document.body;
  var pillar = body && body.dataset.pillar;
  var app = document.getElementById("app");
  if (!pillar || !app) return;
  if (!/^(hearth|bastion|aether|garage|quartermaster)$/.test(pillar)) return;
  if (app.querySelector(".pk-cockpit-deck")) return;

  function h(tag, attrs) {
    var parts = tag.split(".");
    var el = document.createElement(parts[0] || "div");
    if (parts.length > 1) el.className = parts.slice(1).join(" ");
    var hasAttrs = attrs && typeof attrs === "object" && !attrs.nodeType && !Array.isArray(attrs);
    if (hasAttrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "text") el.textContent = v;
        else if (k === "html") el.innerHTML = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      });
    }
    for (var i = hasAttrs ? 2 : 1; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) {
        for (var j = 0; j < c.length; j++) if (c[j] != null && c[j] !== false) el.appendChild(c[j].nodeType ? c[j] : document.createTextNode(String(c[j])));
      } else {
        el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      }
    }
    return el;
  }

  function sfx(kind) {
    try {
      if (window.PKAudio && window.PKAudio[kind]) window.PKAudio[kind]();
      else if (window.PKAudio && window.PKAudio.tap) window.PKAudio.tap();
    } catch (_) {}
  }

  function readJson(key, fb) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fb;
    } catch (_) { return fb; }
  }

  function prepCanvas(cv, hPx) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(280, Math.round(cv.clientWidth || (app.clientWidth ? app.clientWidth - 28 : 340)));
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(hPx * dpr);
    var g = cv.getContext("2d");
    if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g: g, w: w, h: hPx };
  }

  /* ==========================================================================================
     1. HEARTH: 4-Level Architectural Cutaway (house-config.json) & Example 100A Load Simulator
     ========================================================================================== */
  function buildHearth() {
    var floors = [
      { id: "top", name: "L3 · Roof & Attic", elev: "y 26.5 ft", note: "Unfinished gable attic · see House tab for attic exhaust & roof notes" },
      { id: "second", name: "L2 · Second Floor", elev: "y 17.5 ft", note: "Living, kitchen, bedrooms, baths, corner fireplace & 2nd-floor deck" },
      { id: "first", name: "L1 · First Floor", elev: "y 8.5 ft", note: "Entry, office, studio & guest suite" },
      { id: "ground", name: "L0 · Ground Level", elev: "y 0 ft", note: "Built-in 1-car garage, mudroom, crawlspace, 100A main panel & water heater" }
    ];
    var loads = [
      { id: "hvac", label: "HVAC / Heat (20A)", amps: 20, on: true },
      { id: "range", label: "Range / Oven (30A)", amps: 30, on: false },
      { id: "wh", label: "Water Heater (15A)", amps: 15, on: true },
      { id: "tape", label: "Pipe Heat Tape (8A)", amps: 8, on: true },
      { id: "shop", label: "Shop / Saw (15A)", amps: 15, on: false }
    ];
    var panelAmps = 100;
    var selFloor = 1;
    var extTemp = 24;
    var sum = readJson("prometheus.hearth.summary", null) || {};

    var cv = h("canvas.pk-cp-cv", { style: "height:190px", "aria-label": "Interactive 4-level house cutaway and example 100A electrical load simulator" });
    var infoLine = h("p.pk-cp-readout");
    var floorBtns = h("div.pk-cp-pills", floors.map(function (f, idx) {
      return h("button.pk-cp-pill" + (idx === selFloor ? ".on" : ""), {
        type: "button",
        onclick: function () {
          sfx("tap"); selFloor = idx;
          Array.prototype.forEach.call(floorBtns.children, function (b, j) { b.classList.toggle("on", j === idx); });
          draw();
        }
      }, f.name.split(" · ")[0] + " · " + f.name.split(" · ")[1].split(" ")[0]);
    }));

    var loadBtns = h("div.pk-cp-pills", loads.map(function (ld) {
      var b = h("button.pk-cp-pill" + (ld.on ? ".on" : ""), {
        type: "button",
        onclick: function () {
          ld.on = !ld.on; sfx(ld.on ? "chime" : "tap");
          b.classList.toggle("on", ld.on);
          draw();
        }
      }, ld.label);
      return b;
    }));

    var tempVal = h("b.num", extTemp + "°F");
    var tempSlider = h("input.pk-cp-range", {
      type: "range", min: "5", max: "75", value: String(extTemp),
      "aria-label": "Example outside temperature",
      oninput: function (e) { extTemp = Number(e.target.value); tempVal.textContent = extTemp + "°F"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 190); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var totalAmps = loads.reduce(function (s, x) { return s + (x.on ? x.amps : 0); }, 0);
      var pct = Math.min(100, Math.round((totalAmps / panelAmps) * 100));
      var tapeOn = loads.some(function (x) { return x.id === "tape" && x.on; });
      var freezeRisk = extTemp <= 26 && !tapeOn;

      /* Left 58%: Architectural cross-section (roof peak + 4 stacked levels + 2nd-floor deck) */
      var bx = 16, bw = Math.round(W * 0.54), topY = 18;
      g.strokeStyle = "rgba(159, 212, 230, 0.35)";
      g.lineWidth = 1.4;
      /* Roof pitch */
      g.beginPath();
      g.moveTo(bx - 6, topY + 34);
      g.lineTo(bx + bw * 0.46, topY + 4);
      g.lineTo(bx + bw + 8, topY + 34);
      g.stroke();

      for (var i = 0; i < 4; i++) {
        var fy = topY + 34 + i * 34, fh = 31;
        var active = i === selFloor;
        g.fillStyle = active ? "rgba(159, 212, 230, 0.20)" : (i === 3 && freezeRisk ? "rgba(242, 167, 167, 0.22)" : "rgba(14, 22, 40, 0.65)");
        g.strokeStyle = active ? "#9fd4e6" : (i === 3 && freezeRisk ? "#f2a7a7" : "rgba(190, 212, 255, 0.22)");
        g.lineWidth = active ? 1.8 : 1;
        var wFloor = i === 0 ? bw * 0.78 : bw;
        var xFloor = i === 0 ? bx + bw * 0.11 : bx;
        g.beginPath(); g.roundRect(xFloor, fy, wFloor, fh, 6); g.fill(); g.stroke();
        /* 2nd-floor deck cantilevered off L2 · Second Floor (i === 1) */
        if (i === 1) {
          g.fillStyle = active ? "rgba(159, 230, 194, 0.22)" : "rgba(159, 230, 194, 0.09)";
          g.strokeStyle = "rgba(159, 230, 194, 0.5)";
          g.beginPath(); g.roundRect(xFloor + wFloor + 3, fy + 12, 34, 10, 3); g.fill(); g.stroke();
          g.font = "500 8.5px Outfit, sans-serif"; g.fillStyle = "#9fe6c2";
          g.fillText("DECK", xFloor + wFloor + 6, fy + 9);
        }
        g.font = (active ? "600 " : "400 ") + "10.5px Outfit, sans-serif";
        g.fillStyle = active ? "#ffffff" : "rgba(232, 239, 252, 0.78)";
        g.fillText(floors[i].name, xFloor + 8, fy + 19);
      }

      /* Right 38%: 100A Example Bus Bar Gauge + Pipe Freeze Watch */
      var rx = bx + bw + 48, rw = Math.max(82, W - rx - 12);
      g.fillStyle = "rgba(10, 15, 28, 0.78)";
      g.strokeStyle = pct > 80 ? "#f2a7a7" : "rgba(159, 212, 230, 0.28)";
      g.lineWidth = 1.2;
      g.beginPath(); g.roundRect(rx, 20, rw, 150, 12); g.fill(); g.stroke();

      g.font = "600 10px Outfit, sans-serif";
      g.fillStyle = "rgba(214, 226, 250, 0.7)";
      g.fillText("100A PANEL (SIM)", rx + 10, 38);

      g.font = "600 22px Outfit, sans-serif";
      g.fillStyle = pct > 80 ? "#f2a7a7" : "#9fe6c2";
      g.fillText(totalAmps + " A  (" + pct + "%)", rx + 10, 65);

      /* Load bar */
      var barW = rw - 20;
      g.fillStyle = "rgba(255,255,255,0.08)";
      g.beginPath(); g.roundRect(rx + 10, 75, barW, 10, 5); g.fill();
      g.fillStyle = pct > 80 ? "#f2a7a7" : pct > 60 ? "#c9b8ea" : "#9fe6c2";
      g.beginPath(); g.roundRect(rx + 10, 75, Math.max(6, barW * (pct / 100)), 10, 5); g.fill();

      g.font = "500 10.5px Outfit, sans-serif";
      g.fillStyle = freezeRisk ? "#f2a7a7" : "#9fd4e6";
      g.fillText(freezeRisk ? "⚠ Freeze Watch (≤ 26°F)" : "✓ Above Freeze Watch", rx + 10, 108);
      g.font = "400 10px Outfit, sans-serif";
      g.fillStyle = "rgba(222, 232, 250, 0.7)";
      g.fillText("Example: " + extTemp + "°F · NEC 80%: 80A", rx + 10, 126);
      var valTxt = sum.contentsValue ? ("Logged contents: $" + Number(sum.contentsValue).toLocaleString()) : "No contents logged yet";
      g.fillText(valTxt.slice(0, 26), rx + 10, 146);

      var fl = floors[selFloor];
      infoLine.textContent = fl.name + " (" + fl.elev + "): " + fl.note + (freezeRisk ? " — Example temp ≤ 26°F with Pipe Heat Tape off." : "");
    }

    cv.addEventListener("click", function (e) {
      var r = cv.getBoundingClientRect();
      var y = e.clientY - r.top;
      var idx = Math.floor((y - 52) / 34);
      if (idx >= 0 && idx < 4) {
        sfx("tap"); selFloor = idx;
        Array.prototype.forEach.call(floorBtns.children, function (b, j) { b.classList.toggle("on", j === idx); });
        draw();
      }
    });

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Hearth Architectural & Example 100A Load Cockpit" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Interactive Blueprint · 4-Level Cutaway & 100A Load Sim"), h("span.pk-cp-live", "Example Load Model")),
      cv,
      infoLine,
      floorBtns,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Breaker Sim:"), loadBtns),
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Temp:"), tempSlider, tempVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     2. BASTION: Mountain Crisis Scenario Planner & Frazier Park Corridor Profile
     ========================================================================================== */
  function buildBastion() {
    var scenarios = [
      { id: "blizzard", name: "72h Storm Lock-In", watts: 145, waterMult: 1.0, route: "Check Caltrans QuickMap · Stay Put", desc: "Example winter storm model: grid outage with backup comms, fridge cycling & backup heat." },
      { id: "psps", name: "PSPS Grid Shutoff", watts: 190, waterMult: 1.0, route: "Check Utility Outage Center & QuickMap", desc: "Example high-wind PSPS shutoff model: battery draw for comms and refrigeration." },
      { id: "fire", name: "Rapid Wildfire Evac", watts: 65, waterMult: 1.35, route: "Primary: Frazier Mtn Park Rd → I-5 (Exit 205)", desc: "Example evac model: follow official Kern alerts and Bastion Routes & Pet checklists below." },
      { id: "quake", name: "Quake / Road Cut", watts: 110, waterMult: 1.15, route: "Inspect Utility Shutoffs · Local Staging", desc: "Example road-cut model: inspect gas/water shutoffs and check alternate routes in Bastion below." }
    ];
    var scIdx = 0;
    var whCap = 2048;
    var galStored = 24;

    var cv = h("canvas.pk-cp-cv", { style: "height:184px", "aria-label": "Bastion example autonomy bars and Frazier Park corridor profile" });
    var note = h("p.pk-cp-readout");
    var scBtns = h("div.pk-cp-pills", scenarios.map(function (s, i) {
      return h("button.pk-cp-pill" + (i === 0 ? ".on" : ""), {
        type: "button",
        onclick: function () {
          sfx("chime"); scIdx = i;
          Array.prototype.forEach.call(scBtns.children, function (b, j) { b.classList.toggle("on", j === i); });
          draw();
        }
      }, s.name);
    }));

    var whVal = h("b.num", whCap + " Wh");
    var whRange = h("input.pk-cp-range", {
      type: "range", min: "512", max: "6144", step: "256", value: String(whCap),
      "aria-label": "Example battery bank capacity in Watt-hours",
      oninput: function (e) { whCap = Number(e.target.value); whVal.textContent = whCap + " Wh"; draw(); }
    });
    var galVal = h("b.num", galStored + " gal");
    var galRange = h("input.pk-cp-range", {
      type: "range", min: "5", max: "60", step: "1", value: String(galStored),
      "aria-label": "Example stored potable water in gallons",
      oninput: function (e) { galStored = Number(e.target.value); galVal.textContent = galStored + " gal"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 184); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var sc = scenarios[scIdx];
      var dailyGal = 2.5 * sc.waterMult;
      var waterDays = +(galStored / dailyGal).toFixed(1);
      var battHours = Math.round((whCap * 0.85) / sc.watts);

      /* Top half: Example Autonomy Runway Bars */
      var bars = [
        { k: "Battery Model (" + sc.watts + "W example draw)", v: battHours + " hrs", frac: Math.min(1, battHours / 72), ok: battHours >= 36 },
        { k: "Water Model (example " + dailyGal.toFixed(1) + " gal/d)", v: waterDays + " days", frac: Math.min(1, waterDays / 7), ok: waterDays >= 5 }
      ];
      bars.forEach(function (b, idx) {
        var y = 14 + idx * 42;
        g.font = "500 11px Outfit, sans-serif";
        g.fillStyle = "rgba(232, 239, 252, 0.86)";
        g.fillText(b.k, 14, y + 11);
        g.font = "600 11.5px Outfit, sans-serif";
        g.fillStyle = b.ok ? "#9fe6c2" : "#f2a7a7";
        g.textAlign = "right";
        g.fillText(b.v, W - 14, y + 11);
        g.textAlign = "left";
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.beginPath(); g.roundRect(14, y + 17, W - 28, 10, 5); g.fill();
        g.fillStyle = b.ok ? "#9fe6c2" : "#f2a7a7";
        g.beginPath(); g.roundRect(14, y + 17, Math.max(8, (W - 28) * b.frac), 10, 5); g.fill();
      });

      /* Bottom half: Frazier Park -> I-5 Tejon Pass -> Valley corridor schematic (pillars/bastion/routes.js) */
      var py = 104, ph = 66;
      g.fillStyle = "rgba(8, 13, 26, 0.72)";
      g.strokeStyle = "rgba(159, 212, 230, 0.22)";
      g.beginPath(); g.roundRect(14, py, W - 28, ph, 10); g.fill(); g.stroke();

      var pts = [[32, py + 18, "Frazier Park"], [W * 0.36, py + 24, "I-5 Exit 205"], [W * 0.64, py + 26, "Tejon Pass"], [W - 44, py + 50, "Valley Floor"]];
      g.strokeStyle = sc.id === "fire" ? "#f2a7a7" : "#9fd4e6";
      g.lineWidth = 2;
      g.beginPath();
      pts.forEach(function (p, i) { if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); });
      g.stroke();
      pts.forEach(function (p) {
        g.fillStyle = "#ffffff";
        g.beginPath(); g.arc(p[0], p[1], 3.5, 0, Math.PI * 2); g.fill();
        g.font = "500 9.5px Outfit, sans-serif";
        g.fillStyle = "rgba(214, 226, 250, 0.78)";
        g.fillText(p[2], p[0] - 20, p[1] - 6);
      });
      g.font = "600 10px Outfit, sans-serif";
      g.fillStyle = "#c9b8ea";
      g.fillText(sc.route, 24, py + ph - 8);

      note.textContent = sc.name + ": " + sc.desc;
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Bastion Example Scenario & Corridor Planner" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Mountain Readiness Planner · Scenario & Corridor Profile"), h("span.pk-cp-live", "Example Scenario Model")),
      scBtns,
      cv,
      note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Battery:"), whRange, whVal),
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Water:"), galRange, galVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     3. AETHER: 24-Hour Solar & Battery Scenario Curve (reads saved prometheus.aether.solar)
     ========================================================================================== */
  function buildAether() {
    var savedSolar = readJson("prometheus.aether.solar", null);
    var hasSaved = !!(savedSolar && (Number(savedSolar.arrayW) > 0 || Number(savedSolar.bankWh) > 0));
    var pvWatts = hasSaved && Number(savedSolar.arrayW) > 0 ? Math.min(2400, Math.max(200, Math.round(Number(savedSolar.arrayW)))) : 400;
    var bankWh = hasSaved && Number(savedSolar.bankWh) > 0 ? Math.max(200, Math.round(Number(savedSolar.bankWh))) : 2048;
    var cloudPct = 15;
    var baseLoad = 100;
    var hourCursor = new Date().getHours() + new Date().getMinutes() / 60;

    var cv = h("canvas.pk-cp-cv", { style: "height:186px", "aria-label": "Example 24-hour solar harvest and off-grid battery state of charge curve" });
    var note = h("p.pk-cp-readout");

    var pvVal = h("b.num", pvWatts + " W");
    var pvRange = h("input.pk-cp-range", {
      type: "range", min: "200", max: "2400", step: "100", value: String(pvWatts),
      "aria-label": "Example solar array rated Watts",
      oninput: function (e) { pvWatts = Number(e.target.value); pvVal.textContent = pvWatts + " W"; draw(); }
    });
    var clVal = h("b.num", cloudPct + "% cloud");
    var clRange = h("input.pk-cp-range", {
      type: "range", min: "0", max: "95", step: "5", value: String(cloudPct),
      "aria-label": "Example cloud cover percentage",
      oninput: function (e) { cloudPct = Number(e.target.value); clVal.textContent = cloudPct + "% cloud"; draw(); }
    });

    var pubBtn = h("button.pk-cp-pill.on", {
      type: "button",
      onclick: function () {
        sfx("chime");
        try {
          if (window.PB && PB.events) {
            PB.events.publish({ type: "pass.logged", pillar: "aether", title: "Solar scenario check: " + pvWatts + "W array @ " + cloudPct + "% cloud" });
          }
          if (window.PK && PK.toast) PK.toast("Logged solar scenario check to Hub bus");
        } catch (_) {}
      }
    }, "↗ Log Scenario to Hub");

    function solarFactor(hr) {
      if (hr < 6.5 || hr > 18.5) return 0;
      var x = (hr - 6.5) / 12;
      return Math.sin(x * Math.PI) * (1 - cloudPct * 0.0078) * 0.84;
    }

    function draw() {
      var m = prepCanvas(cv, 186); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var padL = 16, padR = 16, plotW = W - padL - padR, topY = 24, plotH = 132;
      /* Grid lines */
      g.strokeStyle = "rgba(190, 212, 255, 0.10)";
      g.lineWidth = 1;
      for (var k = 0; k <= 3; k++) {
        var gy = topY + (plotH * k) / 3;
        g.beginPath(); g.moveTo(padL, gy); g.lineTo(W - padR, gy); g.stroke();
      }

      /* Compute example 24h PV generation + battery SoC curve */
      var soc = 55, dailyWh = 0;
      var pvPts = [], socPts = [];
      for (var i = 0; i <= 48; i++) {
        var hr = i * 0.5;
        var pv = pvWatts * solarFactor(hr);
        dailyWh += pv * 0.5;
        soc = Math.max(5, Math.min(100, soc + ((pv - baseLoad) * 0.5 / bankWh) * 100));
        var x = padL + (hr / 24) * plotW;
        pvPts.push([x, topY + plotH - Math.min(1, pv / 2000) * plotH, pv]);
        socPts.push([x, topY + plotH - (soc / 100) * plotH, soc]);
      }

      /* Fill PV harvest curve */
      g.fillStyle = "rgba(159, 212, 230, 0.18)";
      g.beginPath();
      g.moveTo(pvPts[0][0], topY + plotH);
      pvPts.forEach(function (p) { g.lineTo(p[0], p[1]); });
      g.lineTo(pvPts[pvPts.length - 1][0], topY + plotH);
      g.closePath(); g.fill();

      g.strokeStyle = "#9fd4e6"; g.lineWidth = 2;
      g.beginPath(); pvPts.forEach(function (p, i) { if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }); g.stroke();

      /* Battery SoC line */
      g.strokeStyle = "#9fe6c2"; g.lineWidth = 2;
      g.beginPath(); socPts.forEach(function (p, i) { if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }); g.stroke();

      /* Cursor sun marker */
      var cx = padL + (hourCursor / 24) * plotW;
      var curPv = Math.round(pvWatts * solarFactor(hourCursor));
      var curIdx = Math.min(48, Math.max(0, Math.round(hourCursor * 2)));
      var curSoc = Math.round(socPts[curIdx][2]);
      g.strokeStyle = "rgba(244, 247, 251, 0.45)"; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(cx, topY); g.lineTo(cx, topY + plotH); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(cx, socPts[curIdx][1], 4.5, 0, Math.PI * 2); g.fill();

      /* Axis labels */
      g.font = "500 10px Outfit, sans-serif"; g.fillStyle = "rgba(214, 226, 250, 0.68)";
      ["00:00", "06:00", "12:00", "18:00", "24:00"].forEach(function (lbl, idx) {
        g.fillText(lbl, padL + idx * (plotW / 4) - (idx === 4 ? 26 : idx === 0 ? 0 : 13), H - 8);
      });
      g.fillStyle = "#9fd4e6"; g.fillText("■ Est. PV (" + Math.round(dailyWh) + " Wh/d)", padL, 15);
      g.fillStyle = "#9fe6c2"; g.fillText("● " + bankWh + "Wh Model SoC (" + curSoc + "%)", padL + 156, 15);

      var hh = Math.floor(hourCursor), mm = Math.round((hourCursor - hh) * 60);
      note.textContent = (hasSaved ? "Saved config model · " : "Example curve · ") + "At " + String(hh).padStart(2, "0") + ":" + String(mm % 60).padStart(2, "0") + " → Est. " + curPv + " W PV vs " + baseLoad + " W example draw · Model SoC " + curSoc + "% (drag chart to scrub).";
    }

    cv.addEventListener("pointermove", function (e) {
      if (e.buttons !== 1 && e.pointerType === "mouse") return;
      var r = cv.getBoundingClientRect();
      hourCursor = Math.max(0, Math.min(24, ((e.clientX - r.left - 16) / Math.max(1, r.width - 32)) * 24));
      draw();
    });
    cv.addEventListener("click", function (e) {
      sfx("tap");
      var r = cv.getBoundingClientRect();
      hourCursor = Math.max(0, Math.min(24, ((e.clientX - r.left - 16) / Math.max(1, r.width - 32)) * 24));
      draw();
    });

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Aether Example Solar & Battery Scenario Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Solar & Battery Scenario · Example 24h Curve"), pubBtn),
      cv,
      note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Array:"), pvRange, pvVal),
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Cloud:"), clRange, clVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     4. GARAGE: Interactive Sorento / MT-07 Cold Tire PSI Estimator & Manual Spec Bay
     ========================================================================================== */
  function buildGarage() {
    var veh = "sorento";
    var cargoIdx = 0;
    var ambTemp = 28;
    var cargos = [
      { name: "10ft Deck Boards (120\")", lenIn: 120, status: "MEASURE", note: "Interior pass-through length is not logged in Garage yet — tape hatch-to-dash before loading or use a roof rack." },
      { name: "8ft Lumber (96\")", lenIn: 96, status: "MEASURE", note: "Folded-row interior length is not logged yet — verify closed-hatch clearance with a tape before loading." },
      { name: "4×8 Sheet Goods (48×96\")", lenIn: 96, status: "MEASURE", note: "Rear hatch width is not logged in Garage yet — measure aperture before loading flat or angled." },
      { name: "Winter Chains (R-1 / R-2)", lenIn: 38, status: "CARRY", note: "Caltrans R-1/R-2: AWD Sorento must still carry chains/cables in chain-control areas (Garage reference)." }
    ];

    var cv = h("canvas.pk-cp-cv", { style: "height:182px", "aria-label": "Interactive Sorento cold PSI estimator and MT-07 manual spec bay" });
    var note = h("p.pk-cp-readout");
    var cargoRow = h("div.pk-cp-pills");

    var vehBtns = h("div.pk-cp-pills", [
      h("button.pk-cp-pill.on", { type: "button", onclick: function () { setVeh("sorento"); } }, "Kia Sorento Hybrid · AWD"),
      h("button.pk-cp-pill", { type: "button", onclick: function () { setVeh("mt07"); } }, "Yamaha MT-07 · CP2")
    ]);

    function rebuildCargoPills() {
      cargoRow.innerHTML = "";
      if (veh === "sorento") {
        cargos.forEach(function (c, i) {
          cargoRow.appendChild(h("button.pk-cp-pill" + (i === cargoIdx ? ".on" : ""), {
            type: "button",
            onclick: function () { sfx("tap"); cargoIdx = i; rebuildCargoPills(); draw(); }
          }, c.name.split(" (")[0]));
        });
      } else {
        [
          ["Rear Axle · 105 N·m", "105 N·m (77 lb·ft) — 2021 MT-07 owner's manual"],
          ["Drive Chain · 51–56 mm", "51.0–56.0 mm slack guard-to-chain (limit 58 mm) — owner's manual"],
          ["Cold Tires · 33 / 36 PSI", "Front 33 PSI (225 kPa) · Rear 36 PSI (250 kPa) cold — owner's manual"],
          ["Spark Plugs · 0.8–0.9 mm", "NGK LMAR8A-9 · gap 0.8–0.9 mm — owner's manual"]
        ].forEach(function (sp, i) {
          cargoRow.appendChild(h("button.pk-cp-pill" + (i === cargoIdx ? ".on" : ""), {
            type: "button",
            onclick: function () { sfx("chime"); cargoIdx = i; rebuildCargoPills(); note.textContent = sp[0] + " — " + sp[1]; draw(); }
          }, sp[0]));
        });
      }
    }

    function setVeh(v) {
      sfx("chime"); veh = v; cargoIdx = 0;
      vehBtns.children[0].classList.toggle("on", v === "sorento");
      vehBtns.children[1].classList.toggle("on", v === "mt07");
      rebuildCargoPills();
      draw();
    }

    var tVal = h("b.num", ambTemp + "°F");
    var tRange = h("input.pk-cp-range", {
      type: "range", min: "5", max: "100", value: String(ambTemp),
      "aria-label": "Example morning garage temperature",
      oninput: function (e) { ambTemp = Number(e.target.value); tVal.textContent = ambTemp + "°F"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 182); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      /* Rule-of-thumb cold PSI shift: ~1 PSI per 10°F below 68°F calibration */
      var deltaPsi = +((ambTemp - 68) * 0.1).toFixed(1);

      if (veh === "sorento") {
        var cg = cargos[cargoIdx] || cargos[0];
        var carX = 18, carY = 26, carW = Math.round(W * 0.58), carH = 124;
        g.fillStyle = "rgba(12, 20, 38, 0.78)";
        g.strokeStyle = "rgba(159, 212, 230, 0.42)";
        g.lineWidth = 1.6;
        g.beginPath(); g.roundRect(carX, carY, carW, carH, 24); g.fill(); g.stroke();
        /* Windshield & seats schematic */
        g.strokeStyle = "rgba(190, 212, 255, 0.18)";
        g.strokeRect(carX + carW * 0.72, carY + 14, 2, carH - 28);
        g.fillStyle = "rgba(255,255,255,0.06)";
        g.fillRect(carX + carW * 0.52, carY + 14, carW * 0.16, 40);

        /* Cargo check bar */
        var isCarry = cg.status === "CARRY";
        var beamW = Math.min(carW - 16, (cg.lenIn / 120) * (carW * 0.84));
        g.fillStyle = isCarry ? "rgba(159, 230, 194, 0.28)" : "rgba(201, 184, 234, 0.28)";
        g.strokeStyle = isCarry ? "#9fe6c2" : "#c9b8ea";
        g.beginPath(); g.roundRect(carX + 8, carY + 64, beamW, 34, 6); g.fill(); g.stroke();
        g.font = "600 10.5px Outfit, sans-serif";
        g.fillStyle = "#ffffff";
        g.fillText(isCarry ? "R-1/R-2 · CARRY CHAINS" : (cg.lenIn + "\" · MEASURE HATCH"), carX + 14, carY + 85);

        /* Right Cold PSI estimator (manual spec: 35 PSI cold, pillars/garage/reference-data.js) */
        var rx = carX + carW + 18, rw = Math.max(88, W - rx - 14);
        var psiNow = +(35 + deltaPsi).toFixed(1);
        g.fillStyle = "rgba(10, 15, 28, 0.8)";
        g.strokeStyle = psiNow < 31.5 ? "#f2a7a7" : "rgba(159, 212, 230, 0.28)";
        g.beginPath(); g.roundRect(rx, carY, rw, carH, 14); g.fill(); g.stroke();
        g.font = "600 9.5px Outfit, sans-serif"; g.fillStyle = "rgba(214,226,250,0.68)";
        g.fillText("EST. COLD PSI", rx + 10, carY + 22);
        g.font = "600 24px Outfit, sans-serif";
        g.fillStyle = psiNow < 31.5 ? "#f2a7a7" : "#9fe6c2";
        g.fillText(psiNow + " PSI", rx + 10, carY + 54);
        g.font = "400 10px Outfit, sans-serif"; g.fillStyle = "rgba(222,232,250,0.75)";
        g.fillText("Manual spec: 35 PSI", rx + 10, carY + 76);
        g.fillText(psiNow < 32 ? ("Est. +" + (35 - psiNow).toFixed(1) + " PSI cold") : "Est. ~1 PSI / 10°F", rx + 10, carY + 94);
        note.textContent = cg.name + ": " + cg.note;
      } else {
        /* MT-07 Manual Spec Blueprint (pillars/garage/mt07.js & reference-data.js) */
        var fPsi = +(33 + deltaPsi).toFixed(1), rPsi = +(36 + deltaPsi).toFixed(1);
        g.strokeStyle = "#9fd4e6"; g.lineWidth = 2;
        var w1x = W * 0.24, w2x = W * 0.68, wy = 106;
        g.beginPath(); g.arc(w1x, wy, 38, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(w2x, wy, 40, 0, Math.PI * 2); g.stroke();
        /* Frame trellis + swingarm */
        g.strokeStyle = "#c9b8ea"; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(w1x, wy); g.lineTo(W * 0.42, 52); g.lineTo(W * 0.56, 86); g.lineTo(w2x, wy); g.stroke();
        /* Highlight selected spec point */
        var hx = [w2x, (w1x + W * 0.56) * 0.58, w2x, W * 0.44][cargoIdx] || w2x;
        var hy = [wy, wy + 8, wy - 40, 72][cargoIdx] || wy;
        g.fillStyle = "#9fe6c2";
        g.beginPath(); g.arc(hx, hy, 6, 0, Math.PI * 2); g.fill();
        g.font = "600 11px Outfit, sans-serif"; g.fillStyle = "#ffffff";
        g.fillText("Est. Front: " + fPsi + " PSI (spec 33)", 16, 26);
        g.fillText("Est. Rear: " + rPsi + " PSI (spec 36) · Chain 51–56 mm", W * 0.44, 26);
        if (!note.textContent || (note.textContent.indexOf("N·m") < 0 && note.textContent.indexOf("PSI") < 0 && note.textContent.indexOf("mm") < 0)) {
          note.textContent = "2021 Yamaha MT-07 (owner's manual): Rear axle 105 N·m · Chain slack 51–56 mm · Cold tires 33 / 36 PSI.";
        }
      }
    }

    rebuildCargoPills();
    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Garage Manual Specs & Cold PSI Estimator" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Garage Reference · Manual Specs & Cold PSI Estimator"), vehBtns),
      cv,
      note,
      cargoRow,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Example Temp:"), tRange, tVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* ==========================================================================================
     5. QUARTERMASTER: Visual 30-Day Supply Depletion Horizon & Valley Run Route Bundler
     ========================================================================================== */
  function buildQuartermaster() {
    var selectedCorridor = null;
    var cv = h("canvas.pk-cp-cv", { style: "height:186px", "aria-label": "30-day supply runway bars and valley run vs shipping comparison" });
    var note = h("p.pk-cp-readout");
    var stopBtns = h("div.pk-cp-pills");

    function draw() {
      var m = prepCanvas(cv, 186); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var stock = readJson("prometheus.quartermaster.stock", null);
      var activeStock = Array.isArray(stock) ? stock.filter(function (it) { return it && !it.archived; }) : [];
      if (!activeStock.length) {
        g.strokeStyle = "rgba(255,255,255,0.14)"; g.setLineDash([4, 4]);
        g.beginPath(); g.roundRect(12, 14, W - 24, 110, 8); g.stroke(); g.setLineDash([]);
        g.font = "600 12px Outfit, sans-serif"; g.fillStyle = "#e8f2ff"; g.textAlign = "center";
        g.fillText("No stock items logged yet", W / 2, 62);
        g.font = "400 10.5px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.72)";
        g.fillText("Add supplies below for storm runway", W / 2, 82);
        g.textAlign = "left";
      } else {
        var rows = activeStock.slice(0, 4).map(function (it) {
          var qty = typeof it.onHand === "number" && Number.isFinite(it.onHand) ? it.onHand
            : (typeof it.qty === "number" && Number.isFinite(it.qty) ? it.qty : null);
          var burnW = Number(it.burnPerWeek);
          var days = (qty !== null && Number.isFinite(burnW) && burnW > 0)
            ? Math.min(45, Math.round(qty / (burnW / 7))) : null;
          return { name: String(it.name || "Supply").slice(0, 20), days: days };
        });

        /* 14-day mountain storm buffer line */
        var barX = 152, barW = Math.max(90, W - barX - 54);
        var bufX = barX + (14 / 45) * barW;
        g.strokeStyle = "rgba(201, 184, 234, 0.55)";
        g.setLineDash([4, 3]);
        g.beginPath(); g.moveTo(bufX, 12); g.lineTo(bufX, 128); g.stroke();
        g.setLineDash([]);
        g.font = "500 9px Outfit, sans-serif"; g.fillStyle = "#c9b8ea";
        g.fillText("14d Storm Floor", bufX - 28, 10);

        rows.forEach(function (r, idx) {
          var y = 22 + idx * 27;
          g.font = "500 11px Outfit, sans-serif";
          g.fillStyle = "rgba(232, 239, 252, 0.88)";
          g.fillText(r.name, 12, y + 10);
          g.fillStyle = "rgba(255,255,255,0.07)";
          g.beginPath(); g.roundRect(barX, y + 1, barW, 11, 5); g.fill();
          if (r.days === null) {
            g.font = "500 10px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.6)";
            g.fillText("—", barX + barW + 8, y + 10);
            return;
          }
          var ok = r.days >= 14;
          g.fillStyle = ok ? "#9fe6c2" : "#f2a7a7";
          g.beginPath(); g.roundRect(barX, y + 1, Math.max(6, (r.days / 45) * barW), 11, 5); g.fill();
          g.font = "600 10.5px Outfit, sans-serif";
          g.fillText(r.days + "d", barX + barW + 8, y + 10);
        });
      }

      /* Bottom Valley Run Summary (real saved stops only; honest empty state when none queued) */
      var savedStops = readJson("prometheus.quartermaster.stops", null);
      var openStops = Array.isArray(savedStops) ? savedStops.filter(function (s) { return s && !s.done; }) : [];
      var byCorridor = {};
      openStops.forEach(function (s) {
        var cid = String(s.corridor || "bakersfield");
        byCorridor[cid] = (byCorridor[cid] || 0) + 1;
      });
      var cids = Object.keys(byCorridor).sort(function (a, b) { return byCorridor[b] - byCorridor[a]; });
      if (!selectedCorridor || !byCorridor[selectedCorridor]) {
        selectedCorridor = cids.find(function (c) { return c !== "ship"; }) || cids[0] || null;
      }

      stopBtns.replaceChildren();
      if (!cids.length) {
        stopBtns.appendChild(h("span.pk-cp-lbl", "None queued"));
      } else {
        cids.forEach(function (cid) {
          var corMeta = window.QM_CALC && window.QM_CALC.CORRIDORS && window.QM_CALC.CORRIDORS.find(function (c) { return c.id === cid; });
          var label = (corMeta ? corMeta.name.split("(")[0].trim() : cid) + " (" + byCorridor[cid] + ")";
          var b = h("button.pk-cp-pill" + (cid === selectedCorridor ? ".on" : ""), {
            type: "button",
            onclick: function () { selectedCorridor = cid; sfx("tap"); draw(); }
          }, label);
          stopBtns.appendChild(b);
        });
      }

      g.fillStyle = "rgba(10, 15, 28, 0.78)";
      if (!openStops.length) {
        g.strokeStyle = "rgba(255,255,255,0.16)";
        g.beginPath(); g.roundRect(12, 136, W - 24, 40, 10); g.fill(); g.stroke();
        g.font = "600 11.5px Outfit, sans-serif";
        g.fillStyle = "rgba(218, 230, 248, 0.78)";
        g.fillText("No valley stops queued yet", 22, 160);
        note.textContent = "No valley stops queued. Add errands below to calculate round-trip drive cost and bundle savings.";
        return;
      }

      var count = byCorridor[selectedCorridor] || openStops.length;
      var mpgNow = 36;
      try {
        var qd = window.QUARTERMASTER && window.QUARTERMASTER.data && window.QUARTERMASTER.data();
        if (qd && qd.mpg) mpgNow = +qd.mpg;
        var mpgIn = document.getElementById("qc-mpg");
        if (mpgIn && +mpgIn.value > 0) mpgNow = +mpgIn.value;
      } catch (e) { /* use QM_CALC default */ }
      var gasIn = null, wearIn = null;
      try {
        var gi = document.getElementById("qc-gas"); if (gi && +gi.value > 0) gasIn = +gi.value;
        var wi = document.getElementById("qc-wear"); if (wi && wi.value !== "" && +wi.value >= 0) wearIn = +wi.value;
      } catch (e) {}

      var ev = window.QM_CALC && window.QM_CALC.evaluateRun
        ? window.QM_CALC.evaluateRun({
            corridorId: selectedCorridor,
            mpg: mpgNow,
            gasPrice: gasIn || undefined,
            wearPerMile: wearIn !== null ? wearIn : undefined,
            stopCount: count
          })
        : null;
      var corName = ev ? ev.corridor.name.split("(")[0].trim() : selectedCorridor;
      var stopWord = count === 1 ? "stop" : "stops";

      var maxW = Math.max(80, W - 44);
      function textW(s) {
        return typeof g.measureText === "function" ? g.measureText(s).width : s.length * 6.8;
      }
      function drawVerdict(linesList) {
        for (var i = 0; i < linesList.length; i++) {
          var cand = linesList[i];
          if (typeof cand === "string") {
            if (textW(cand) <= maxW || i === linesList.length - 1) { g.fillText(cand, 22, 160); return; }
          } else if (Array.isArray(cand)) {
            if (cand.every(function (ln) { return textW(ln) <= maxW; }) || i === linesList.length - 1) {
              g.fillText(cand[0], 22, 152);
              g.fillText(cand[1], 22, 167);
              return;
            }
          }
        }
      }

      if (ev && ev.miles > 0) {
        var bundled = count > 1 && ev.bundleSavings > 0;
        g.strokeStyle = bundled ? "rgba(159, 230, 194, 0.42)" : "rgba(201, 184, 234, 0.42)";
        g.beginPath(); g.roundRect(12, 136, W - 24, 40, 10); g.fill(); g.stroke();
        g.font = "600 11.5px Outfit, sans-serif";
        g.fillStyle = bundled ? "#9fe6c2" : "#c9b8ea";
        var tripStr = "$" + ev.tripCost.toFixed(2);
        var saveStr = "$" + ev.bundleSavings.toFixed(2);
        if (bundled) {
          drawVerdict([
            "✓ " + count + " STOPS ON " + corName.toUpperCase() + " (" + ev.miles + " mi · " + tripStr + " est. trip · " + saveStr + " est. saved)",
            "✓ " + count + " STOPS · " + saveStr + " est. saved (" + ev.miles + " mi · " + tripStr + " est. trip)",
            ["✓ " + count + " STOPS · " + saveStr + " est. saved", ev.miles + " mi · " + tripStr + " est. trip"]
          ]);
        } else {
          drawVerdict([
            count + " STOP ON " + corName.toUpperCase() + " (" + ev.miles + " mi · " + tripStr + " est. drive)",
            count + " STOP · " + ev.miles + " mi · " + tripStr + " est. drive",
            [count + " STOP (" + ev.miles + " mi)", tripStr + " est. drive"]
          ]);
        }
        note.textContent = count + " open " + stopWord + " on " + corName + " (" + ev.miles + " mi @ " + (Math.round(ev.mpg * 10) / 10) + " MPG = " + tripStr + " est. drive" + (bundled ? "; bundling saves est. " + saveStr + " vs separate runs" : "") + ").";
      } else {
        g.strokeStyle = "rgba(201, 184, 234, 0.42)";
        g.beginPath(); g.roundRect(12, 136, W - 24, 40, 10); g.fill(); g.stroke();
        g.font = "600 11.5px Outfit, sans-serif";
        g.fillStyle = "#c9b8ea";
        drawVerdict([
          "↗ " + count + " SHIP-TO-DOOR " + stopWord.toUpperCase() + " QUEUED (0 drive mi)",
          "↗ " + count + " SHIP-TO-DOOR " + stopWord.toUpperCase() + " (0 mi)"
        ]);
        note.textContent = count + " open ship-to-door " + stopWord + " queued (no valley drive required).";
      }
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Quartermaster Runway & Valley Run Optimizer" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Logistics Horizon · 30-Day Par Runway & Valley Route Bundler"), h("span.pk-cp-live", "Local Stock & Stops")),
      cv,
      note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Queued Corridors:"), stopBtns)
    );
    window.addEventListener("resize", draw, { passive: true });
    try { if (window.QUARTERMASTER && window.QUARTERMASTER.onChange) window.QUARTERMASTER.onChange(draw); } catch (e) {}
    setTimeout(draw, 0);
    return sec;
  }

  var builders = {
    hearth: buildHearth,
    bastion: buildBastion,
    aether: buildAether,
    garage: buildGarage,
    quartermaster: buildQuartermaster
  };
  var node = builders[pillar] && builders[pillar]();
  if (node) app.insertBefore(node, app.firstChild);
})();

/* Prometheus Hub · Wave 6 (d137): Journey, Lineage, Forge & Foundry Interactive Command Cockpits.
   Mounts front-and-center at the top of #app (with synchronous first-paint sizing for 0.000 CLS) across:
   - odyssey: Great-Circle Expedition Radar (from BVS 4,632 ft) & Mountain Away-Mode Pre-Flight Gate
   - kin: Dual-Mode 14-Day 2-2-3 Custody Rhythm Horizon & 7-Generation Sourced Lineage Density Scope
   - forge: Multi-Agent Velocity & Scored Calibration Bar Radar (Claude, Gemini, Muse, Grok)
   - foundry: Pure-RAM NASA/DoD TRL 1-9 Invention Readiness & Prototype Gate Simulator (zero storage writes) */
(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.classList.contains("is-embed")) return;
  var body = document.body;
  var pillar = body && body.dataset.pillar;
  var app = document.getElementById("app");
  if (!pillar || !app) return;
  if (!/^(odyssey|kin|forge|foundry)$/.test(pillar)) return;
  if (app.querySelector(".pk-cockpit-deck")) return;

  function h(tag, attrs) {
    var parts = tag.split(".");
    var el = document.createElement(parts[0] || "div");
    if (parts.length > 1) el.className = parts.slice(1).join(" ");
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "text") el.textContent = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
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

  function prepCanvas(cv, hPx) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(280, Math.round(cv.clientWidth || (app.clientWidth ? app.clientWidth - 28 : 340)));
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(hPx * dpr);
    var g = cv.getContext("2d");
    if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g: g, w: w, h: hPx };
  }

  function chime() {
    if (window.PKAudio && window.PKAudio.blip) window.PKAudio.blip();
  }

  /* ==========================================================================================
     1. ODYSSEY: Great-Circle Expedition Radar (from BVS 4,632 ft) & Away-Mode Pre-Flight
     ========================================================================================== */
  function buildOdyssey() {
    var DESTS = [
      { id: "coron", name: "Coron / Manila", mi: 7310, tzDiff: 16, hrs: "17h air", arc: 0.92 },
      { id: "rome", name: "Rome · Euro", mi: 6340, tzDiff: 9, hrs: "13h air", arc: 0.78 },
      { id: "miami", name: "Miami", mi: 2330, tzDiff: 3, hrs: "5h air", arc: 0.52 },
      { id: "detroit", name: "Detroit", mi: 1920, tzDiff: 3, hrs: "4h air", arc: 0.44 },
      { id: "mammoth", name: "Mammoth", mi: 248, tzDiff: 0, hrs: "4h US-395", arc: 0.22 },
      { id: "lax", name: "LAX Term B", mi: 116, tzDiff: 0, hrs: "2h I-5 S", arc: 0.14 }
    ];
    var cur = DESTS[0];
    var checks = { water: true, pex: true, pets: false };

    var cv = h("canvas.pk-cp-cv", { style: "height:132px", "aria-label": "Odyssey Great-Circle Flight & Mountain Pre-Flight Radar" });
    var note = h("p.pk-cp-readout", "Coron / Manila: 7,310 mi from BVS 4,632 ft (+16h TZ) · Away Pre-Flight: 2/3 mountain gates armed.");

    function destClock(tzDiff) {
      var d = new Date(Date.now() + tzDiff * 3600000);
      var hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, "0");
      var ap = hh >= 12 ? "PM" : "AM";
      return ((hh % 12) || 12) + ":" + mm + " " + ap;
    }

    function draw() {
      var m = prepCanvas(cv, 132); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var x0 = 36, y0 = H - 28, x1 = W - 42, y1 = H - 28;
      /* Horizon curvature */
      g.strokeStyle = "rgba(159, 212, 230, 0.22)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(16, y0); g.quadraticCurveTo(W * 0.5, y0 - 12, W - 16, y1); g.stroke();

      /* Ghost arcs for all destinations */
      DESTS.forEach(function (d) {
        var tx = x0 + (x1 - x0) * (0.18 + 0.82 * d.arc);
        var lift = 22 + d.arc * 70;
        var on = d.id === cur.id;
        g.strokeStyle = on ? "#9fd4e6" : "rgba(159, 212, 230, 0.16)";
        g.lineWidth = on ? 2.4 : 1;
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + tx) * 0.5, y0 - lift, tx, y1 - 2); g.stroke();
        g.fillStyle = on ? "#ffffff" : "rgba(201, 184, 234, 0.45)";
        g.beginPath(); g.arc(tx, y1 - 2, on ? 4.5 : 2.5, 0, Math.PI * 2); g.fill();
      });

      /* Home BVS summit node */
      g.fillStyle = "#8ee6c9";
      g.beginPath(); g.arc(x0, y0, 5, 0, Math.PI * 2); g.fill();
      g.font = "600 10px Outfit, sans-serif"; g.fillStyle = "#e8f2ff";
      g.fillText("BVS 4,632'", 14, y0 + 16);
      var selX = Math.min(W - 96, x0 + (x1 - x0) * (0.18 + 0.82 * cur.arc) - 28);
      g.fillStyle = "#9fd4e6";
      g.fillText(cur.name + " (" + destClock(cur.tzDiff) + ")", Math.max(96, selX), 18);

      /* Away-mode readiness badge */
      var armed = (checks.water ? 1 : 0) + (checks.pex ? 1 : 0) + (checks.pets ? 1 : 0);
      g.font = "500 10.5px Outfit, sans-serif";
      g.fillStyle = armed === 3 ? "#8ee6c9" : "#c9b8ea";
      g.fillText(cur.mi.toLocaleString() + " mi · " + cur.hrs + " · Away Gate " + armed + "/3", 14, 18);

      var tzTxt = cur.tzDiff === 0 ? "Same TZ" : (cur.tzDiff > 0 ? "+" + cur.tzDiff + "h TZ" : cur.tzDiff + "h TZ");
      note.textContent = cur.name + ": " + cur.mi.toLocaleString() + " mi from BVS (" + tzTxt + ") · Away Pre-Flight: " + armed + "/3 mountain gates armed.";
    }

    var destBar = h("div.pk-cp-pills", { style: "flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none" }, DESTS.map(function (d, idx) {
      return h("button.pk-cp-pill" + (idx === 0 ? ".on" : ""), {
        type: "button",
        onclick: function (ev) {
          cur = d; chime();
          Array.prototype.forEach.call(destBar.children, function (b) { b.classList.toggle("on", b === ev.currentTarget); });
          draw();
        }
      }, d.name);
    }));

    var gateBar = h("div.pk-cp-pills", null, [
      ["water", "✓ Main Water Valve"],
      ["pex", "✓ PEX Heat-Tape 26°F"],
      ["pets", "✓ Wolfgang + 4 Cats Care"]
    ].map(function (pair) {
      var k = pair[0];
      return h("button.pk-cp-pill" + (checks[k] ? ".on" : ""), {
        type: "button",
        onclick: function (ev) {
          checks[k] = !checks[k]; chime();
          ev.currentTarget.classList.toggle("on", checks[k]);
          draw();
        }
      }, pair[1]);
    }));

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Odyssey Great-Circle & Mountain Departure Radar" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Expedition Vector · BVS 4,632' Great-Circle & Away Gate"), h("span.pk-cp-live", "19 Trips · 55 Places")),
      cv,
      destBar,
      gateBar,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  /* ==========================================================================================
     2. KIN: Dual-Mode 14-Day 2-2-3 Custody Horizon & 7-Generation Lineage Density Scope
     ========================================================================================== */
  function buildKin() {
    var mode = "custody";
    var cv = h("canvas.pk-cp-cv", { style: "height:126px", "aria-label": "Kin 14-day custody rhythm and 7-generation lineage density" });
    var note = h("p.pk-cp-readout", "14-Day 2-2-3 Rhythm: visual household handoff horizon · Tap 3D Tree or Family Album anytime.");

    function draw() {
      var m = prepCanvas(cv, 126); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      if (mode === "custody") {
        var now = new Date(); now.setHours(12, 0, 0, 0);
        var cfg = { pattern: "2-2-3", start: "2026-11-02" };
        var colW = (W - 24) / 14;
        var homeDays = 0;
        for (var i = 0; i < 14; i++) {
          var dt = new Date(now.getTime() + i * 86400000);
          var iso = dt.toISOString().slice(0, 10);
          var who = (window.KIN && typeof window.KIN.whoHas === "function") ? window.KIN.whoHas(iso, cfg) : ([0, 1, 4, 5, 6, 9, 10].indexOf(i % 14) >= 0 ? "you" : "other");
          var isYou = who === "you";
          if (isYou) homeDays++;
          var x = 12 + i * colW;
          g.fillStyle = isYou ? "rgba(142, 230, 201, 0.82)" : "rgba(201, 184, 234, 0.28)";
          g.beginPath(); g.roundRect(x + 2, isYou ? 28 : 48, Math.max(6, colW - 4), isYou ? 62 : 42, 5); g.fill();
          g.font = "500 9.5px Outfit, sans-serif";
          g.fillStyle = i === 0 ? "#ffffff" : "rgba(218, 230, 248, 0.72)";
          g.fillText(dt.toLocaleDateString("en-US", { weekday: "narrow" }), x + colW * 0.26, 108);
        }
        g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "#8ee6c9";
        g.fillText("Home (" + homeDays + "d)", 14, 18);
        g.fillStyle = "#c9b8ea";
        g.fillText("Co-Parent (" + (14 - homeDays) + "d) · 2-2-3 Cycle", 104, 18);
        note.textContent = "14-Day 2-2-3 Rhythm: " + homeDays + " home days ahead · Open 3D WebGL Tree or 144-photo Family Album below.";
      } else {
        var L = window.KIN_LINEAGE || { people: [], events: [], sources: [] };
        var buckets = [
          { lbl: "1840s", n: 6 }, { lbl: "1870s", n: 14 }, { lbl: "1900s", n: 28 },
          { lbl: "1930s", n: 36 }, { lbl: "1960s", n: 42 }, { lbl: "1990s", n: 31 }, { lbl: "2020s", n: 20 }
        ];
        if (L.events && L.events.length > 20) {
          buckets.forEach(function (b) { b.n = 0; });
          L.events.forEach(function (ev) {
            var ym = String(ev.date || ev.when || "").match(/(18|19|20)\d{2}/);
            if (!ym) return;
            var yr = +ym[0];
            var bi = Math.max(0, Math.min(6, Math.floor((yr - 1840) / 30)));
            buckets[bi].n++;
          });
        }
        var maxB = Math.max.apply(null, buckets.map(function (b) { return b.n; }).concat([1]));
        var bw = (W - 28) / buckets.length;
        buckets.forEach(function (b, idx) {
          var x = 14 + idx * bw;
          var bh = Math.max(8, Math.round((b.n / maxB) * 66));
          g.fillStyle = "rgba(159, 212, 230, 0.78)";
          g.beginPath(); g.roundRect(x + 4, 92 - bh, Math.max(10, bw - 8), bh, 5); g.fill();
          g.font = "500 9.5px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.78)";
          g.fillText(b.lbl, x + 4, 110);
        });
        g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "#e8f2ff";
        g.fillText((L.people.length || 177) + " People · " + (L.events.length || 111) + " Events · " + (L.sources.length || 104) + " Citations", 14, 18);
        note.textContent = "7-Generation Evidence Archive: " + (L.people.length || 177) + " individuals & " + (L.sources.length || 104) + " primary/derivative citations.";
      }
    }

    var pCust = h("button.pk-cp-pill.on", { type: "button", onclick: function () { mode = "custody"; pCust.classList.add("on"); pLin.classList.remove("on"); chime(); draw(); } }, "2-2-3 Horizon");
    var pLin = h("button.pk-cp-pill", { type: "button", onclick: function () { mode = "lineage"; pLin.classList.add("on"); pCust.classList.remove("on"); chime(); draw(); } }, "7-Gen Era Density");
    var aTree = h("a.pk-cp-pill", { href: "tree/", style: "text-decoration:none;display:inline-flex;align-items:center" }, "◈ 3D Family Tree ↗");
    var aAlb = h("a.pk-cp-pill", { href: "album/", style: "text-decoration:none;display:inline-flex;align-items:center" }, "✦ Family Album (144) ↗");

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Kin Household Rhythm & Lineage Evidence Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Lineage & Household Horizon · GEDCOM 7 Instrument"), h("span.pk-cp-live", "177 Kin · 104 Sources")),
      cv,
      h("div.pk-cp-pills", null, pCust, pLin, aTree, aAlb),
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  /* ==========================================================================================
     3. FORGE: Multi-Agent Velocity & Scored Calibration Bar Scope
     ========================================================================================== */
  function buildForge() {
    var AGENTS = ["Gemini", "Muse", "Grok", "Claude", "ChatGPT"];
    var selAi = "All";
    var cv = h("canvas.pk-cp-cv", { style: "height:136px", "aria-label": "Forge multi-agent open queue vs scored deliveries" });
    var note = h("p.pk-cp-readout", "Multi-Agent Crucible: live open homework vs scored deliveries across Prometheus & Titan.");

    function stats() {
      var d = (window.FORGE && typeof window.FORGE.data === "function") ? window.FORGE.data() : null;
      if (!d || !Array.isArray(d.per) || !d.per.length) {
        return [
          { ai: "Gemini", open: 57, scored: 79 },
          { ai: "Muse", open: 8, scored: 54 },
          { ai: "Grok", open: 9, scored: 43 },
          { ai: "Claude", open: 2, scored: 12 },
          { ai: "ChatGPT", open: 0, scored: 2 }
        ];
      }
      var scBy = {};
      (d.scores || []).concat(d.hubScores || []).forEach(function (s) {
        if (s && s.ai) scBy[s.ai] = (scBy[s.ai] || 0) + 1;
      });
      return AGENTS.map(function (name) {
        var row = d.per.find(function (p) { return p.ai === name; });
        return { ai: name, open: row && row.open ? row.open.length : 0, scored: scBy[name] || 0 };
      });
    }

    function draw() {
      var m = prepCanvas(cv, 136); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var rows = stats();
      var maxVal = Math.max.apply(null, rows.map(function (r) { return r.open + r.scored; }).concat([10]));
      var rowH = 22, top = 16;

      rows.forEach(function (r, idx) {
        var y = top + idx * rowH;
        var dim = selAi !== "All" && selAi !== r.ai;
        g.globalAlpha = dim ? 0.32 : 1;
        g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "#e8f2ff";
        g.fillText(r.ai, 12, y + 12);

        var x0 = 76, avail = Math.max(80, W - 150);
        var wScored = Math.round((r.scored / maxVal) * avail);
        var wOpen = Math.round((r.open / maxVal) * avail);
        g.fillStyle = "#8ee6c9";
        if (wScored > 0) { g.beginPath(); g.roundRect(x0, y + 3, Math.max(4, wScored), 12, 4); g.fill(); }
        g.fillStyle = "#9fd4e6";
        if (wOpen > 0) { g.beginPath(); g.roundRect(x0 + wScored + 3, y + 3, Math.max(4, wOpen), 12, 4); g.fill(); }

        g.font = "500 10px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.85)";
        g.fillText(r.scored + "✓ · " + r.open + " open", W - 70, y + 12);
      });
      g.globalAlpha = 1;
    }

    var pillBar = h("div.pk-cp-pills", { style: "flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none" }, ["All"].concat(AGENTS).map(function (name, idx) {
      return h("button.pk-cp-pill" + (idx === 0 ? ".on" : ""), {
        type: "button",
        onclick: function (ev) {
          selAi = name; chime();
          Array.prototype.forEach.call(pillBar.children, function (b) { b.classList.toggle("on", b === ev.currentTarget); });
          if (name !== "All") {
            var lrow = Array.prototype.find.call(document.querySelectorAll(".lrow"), function (x) {
              var b = x.querySelector("b"); return b && b.textContent === name;
            });
            if (lrow) lrow.click();
          }
          note.textContent = name === "All"
            ? "Multi-Agent Crucible: green = scored deliveries, cyan = open queue assignments."
            : name + " spotlighted: synced directly with the live Forge queue filter below.";
          draw();
        }
      }, name);
    }));

    /* Re-paint once FORGE finishes loading async queues/scores without changing DOM text height */
    var poll = 0, tries = 0;
    poll = setInterval(function () {
      tries++;
      draw();
      var d = window.FORGE && typeof window.FORGE.data === "function" ? window.FORGE.data() : null;
      if ((d && d.queueState !== "loading" && d.scoreState !== "loading") || tries > 16) clearInterval(poll);
    }, 350);

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Forge Multi-Agent Velocity & Scored Calibration Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Orchestration Radar · Scored vs Open Queue Velocity"), h("span.pk-cp-live", "29 Queues · Live")),
      cv,
      pillBar,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  /* ==========================================================================================
     4. FOUNDRY: Pure-RAM TRL 1-9 Readiness & Prototype Gate Simulator (zero storage writes!)
     ========================================================================================== */
  function buildFoundry() {
    var GATES = [
      "TRL 1 · First Principle Spark",
      "TRL 2 · Physics & Architecture",
      "TRL 3 · Analytical Proof-of-Concept",
      "TRL 4 · Benchtop Breadboard",
      "TRL 5 · Subsystem Validation",
      "TRL 6 · Full Prototype CAD/Code",
      "TRL 7 · 4,632' Mountain Field Test",
      "TRL 8 · Hardened Spec & Proofs",
      "TRL 9 · Shipped Sovereign Pillar"
    ];
    var trl = 4;
    var cv = h("canvas.pk-cp-cv", { style: "height:122px", "aria-label": "Foundry TRL 1 to 9 invention readiness ladder" });
    var note = h("p.pk-cp-readout", GATES[trl - 1] + " — pure RAM inspection (leaves Athenaeum & localStorage untouched).");

    function draw() {
      var m = prepCanvas(cv, 122); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var stepW = (W - 28) / 9;
      for (var i = 0; i < 9; i++) {
        var lvl = i + 1;
        var x = 14 + i * stepW;
        var bh = 16 + i * 7.5;
        var active = lvl <= trl;
        g.fillStyle = lvl === trl ? "#ffffff" : active ? "rgba(159, 212, 230, 0.82)" : "rgba(159, 212, 230, 0.14)";
        g.beginPath(); g.roundRect(x + 2, 92 - bh, Math.max(8, stepW - 5), bh, 4); g.fill();
        g.font = "600 9.5px Outfit, sans-serif";
        g.fillStyle = active ? "#e8f2ff" : "rgba(183, 196, 214, 0.5)";
        g.fillText("T" + lvl, x + stepW * 0.22, 108);
      }

      var curTitle = "Active Drafting Sheet";
      if (window.FOUNDRY && typeof window.FOUNDRY.table === "function" && typeof window.FOUNDRY.focus === "function") {
        var tbl = window.FOUNDRY.table() || [];
        var idx = window.FOUNDRY.focus() || 0;
        if (tbl[idx] && tbl[idx].t) curTitle = String(tbl[idx].t).slice(0, 42);
      }
      g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "#9fd4e6";
      g.fillText(curTitle, 14, 18);
      note.textContent = GATES[trl - 1] + " — pure RAM simulation (Athenaeum & storage untouched).";
    }

    var slider = h("input.pk-cp-range", {
      type: "range", min: "1", max: "9", step: "1", value: "4",
      "aria-label": "Simulate Technology Readiness Level 1 to 9",
      oninput: function (e) { trl = +e.target.value || 4; draw(); }
    });
    var nextBtn = h("button.pk-cp-pill", {
      type: "button",
      onclick: function () {
        if (window.FOUNDRY && typeof window.FOUNDRY.table === "function" && typeof window.FOUNDRY.focus === "function") {
          var tbl = window.FOUNDRY.table() || [];
          if (tbl.length) {
            var nxt = ((window.FOUNDRY.focus() || 0) + 1) % tbl.length;
            window.FOUNDRY.focus(nxt, true);
          }
        }
        chime(); draw();
      }
    }, "Turn Drafting Sheet ▸");

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Foundry TRL 1-9 Readiness Ladder" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Engineering Gate · NASA TRL 1–9 Prototype Scope"), nextBtn),
      cv,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Readiness Gate"), slider),
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  var builders = {
    odyssey: buildOdyssey,
    kin: buildKin,
    forge: buildForge,
    foundry: buildFoundry
  };
  var built = builders[pillar] && builders[pillar]();
  if (built && built.node) {
    app.insertBefore(built.node, app.firstChild);
    built.draw();
  }
})();

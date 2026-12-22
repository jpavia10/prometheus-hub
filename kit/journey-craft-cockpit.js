/* Prometheus Hub · Wave 6 (d137): Odyssey, Forge & Foundry Interactive Command Cockpits.
   Mounts front-and-center at the top of #app (with synchronous first-paint sizing for 0.000 CLS) across:
   - odyssey: Route Radar (from pillars/odyssey/odyssey-data.js) & Mountain Away-Mode Pre-Flight Gate
   - forge: Multi-Agent Live Queue vs Scored Calibration Bar Radar (honest empty state before snapshot)
   - foundry: Pure-RAM TRL 1-9 Invention Readiness & Prototype Gate Simulator (zero storage writes) */
(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.classList.contains("is-embed")) return;
  var body = document.body;
  var pillar = body && body.dataset.pillar;
  var app = document.getElementById("app");
  if (!pillar || !app) return;
  if (!/^(odyssey|forge|foundry)$/.test(pillar)) return;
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
     1. ODYSSEY: Route Radar (from ODYSSEY_DATA) & Mountain Away-Mode Pre-Flight Gate
     ========================================================================================== */
  function buildOdyssey() {
    var od = window.ODYSSEY_DATA || null;
    var homeName = (od && od.home && od.home.name) ? String(od.home.name).split(",")[0].trim() : "Frazier Park";
    var rawRoutes = (od && Array.isArray(od.routes)) ? od.routes : [];
    var maxMi = rawRoutes.reduce(function (m, r) { return Math.max(m, Number(r.miles) || 0); }, 100);
    var DESTS = rawRoutes.map(function (r, idx) {
      var mi = Number(r.miles) || 0;
      return {
        id: "route-" + idx,
        name: String(r.dest || "Route " + (idx + 1)),
        mi: mi,
        label: String(r.label || (mi + " mi")),
        arc: maxMi > 0 ? Math.max(0.18, Math.min(0.95, mi / maxMi)) : 0.5
      };
    });
    var cur = DESTS[0] || null;
    var checks = { water: false, freeze: false, care: false };

    var placeCount = (od && Array.isArray(od.places)) ? od.places.length : 0;
    var liveBadge = placeCount
      ? (placeCount + " Places")
      : (homeName + " · Away Gate");

    var cv = h("canvas.pk-cp-cv", { style: "height:132px", "aria-label": "Odyssey Route Radar and Mountain Away-Mode Pre-Flight Gate" });
    var note = h("p.pk-cp-readout", "");

    function draw() {
      var m = prepCanvas(cv, 132); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);

      var x0 = 36, y0 = H - 28, x1 = W - 42, y1 = H - 28;
      /* Horizon curvature */
      g.strokeStyle = "rgba(159, 212, 230, 0.22)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(16, y0); g.quadraticCurveTo(W * 0.5, y0 - 12, W - 16, y1); g.stroke();

      /* Home node */
      g.fillStyle = "#8ee6c9";
      g.beginPath(); g.arc(x0, y0, 5, 0, Math.PI * 2); g.fill();
      g.font = "600 10px Outfit, sans-serif"; g.fillStyle = "#e8f2ff";
      g.fillText(homeName, 14, y0 + 16);

      var armed = (checks.water ? 1 : 0) + (checks.freeze ? 1 : 0) + (checks.care ? 1 : 0);

      if (!DESTS.length || !cur) {
        g.font = "500 10.5px Outfit, sans-serif";
        g.fillStyle = "rgba(218, 230, 248, 0.78)";
        g.fillText("No Odyssey routes loaded · Away Gate " + armed + "/3", 14, 18);
        note.textContent = homeName + " Away Pre-Flight: " + armed + "/3 checks marked. Open Odyssey routes below.";
        return;
      }

      /* Arcs for repo-grounded routes from ODYSSEY_DATA.routes */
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

      var selX = Math.min(W - 110, x0 + (x1 - x0) * (0.18 + 0.82 * cur.arc) - 28);
      g.fillStyle = "#9fd4e6";
      g.fillText(cur.name.slice(0, 24), Math.max(96, selX), 18);

      /* Away-mode readiness badge */
      g.font = "500 10.5px Outfit, sans-serif";
      g.fillStyle = armed === 3 ? "#8ee6c9" : "#c9b8ea";
      g.fillText(cur.mi.toLocaleString() + " mi · Away Gate " + armed + "/3", 14, 18);

      note.textContent = cur.name + " (" + cur.label + ") from " + homeName + " · Away Pre-Flight: " + armed + "/3 checks marked.";
    }

    var destBar = h("div.pk-cp-pills", { style: "flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none" }, DESTS.length ? DESTS.map(function (d, idx) {
      return h("button.pk-cp-pill" + (idx === 0 ? ".on" : ""), {
        type: "button",
        onclick: function (ev) {
          cur = d; chime();
          Array.prototype.forEach.call(destBar.children, function (b) { b.classList.toggle("on", b === ev.currentTarget); });
          draw();
        }
      }, d.name);
    }) : [h("span.pk-cp-lbl", "No routes loaded")]);

    var gateBar = h("div.pk-cp-pills", null, [
      ["water", "Water shutoff checked"],
      ["freeze", "Freeze / HVAC set"],
      ["care", "Home / pet care set"]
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

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Odyssey Route Radar and Mountain Departure Gate" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Route Vector · " + homeName + " & Away Gate"), h("span.pk-cp-live", liveBadge)),
      cv,
      destBar,
      gateBar,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  /* ==========================================================================================
     2. FORGE: Multi-Agent Velocity & Scored Calibration Bar Scope (live snapshot only)
     ========================================================================================== */
  function buildForge() {
    var AGENTS = ["Gemini", "Muse", "Grok", "Claude", "ChatGPT"];
    var selAi = "All";
    var cv = h("canvas.pk-cp-cv", { style: "height:136px", "aria-label": "Forge multi-agent open queue vs scored deliveries" });
    var liveBadge = h("span.pk-cp-live", "Forge Snapshot");
    var note = h("p.pk-cp-readout", "Multi-Agent Crucible: live open queue vs scored deliveries from Forge snapshot.");

    function readForge() {
      var d = (window.FORGE && typeof window.FORGE.data === "function") ? window.FORGE.data() : null;
      if (!d || !Array.isArray(d.per) || !d.per.length || d.queueState === "loading" || d.queueState === "unreachable") {
        return { state: d ? d.queueState : "empty", rows: null, queuesRead: null };
      }
      var scBy = {};
      (d.scores || []).concat(d.hubScores || []).forEach(function (s) {
        if (s && s.ai) scBy[s.ai] = (scBy[s.ai] || 0) + 1;
      });
      var queuesRead = d.snapshot && d.snapshot.sources && d.snapshot.sources.queues && typeof d.snapshot.sources.queues.read === "number"
        ? d.snapshot.sources.queues.read : null;
      return {
        state: "ok",
        queuesRead: queuesRead,
        rows: AGENTS.map(function (name) {
          var row = d.per.find(function (p) { return p.ai === name; });
          return { ai: name, open: row && row.open ? row.open.length : 0, scored: scBy[name] || 0 };
        })
      };
    }

    function draw() {
      var m = prepCanvas(cv, 136); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var info = readForge();

      if (info.queuesRead !== null) {
        liveBadge.textContent = info.queuesRead + " Queues · Live";
      } else if (info.state === "loading") {
        liveBadge.textContent = "Loading Snapshot…";
      } else if (info.state === "unreachable") {
        liveBadge.textContent = "Snapshot Offline";
      } else {
        liveBadge.textContent = "Forge Snapshot";
      }

      if (!info.rows) {
        g.strokeStyle = "rgba(255,255,255,0.14)"; g.setLineDash([4, 4]);
        g.beginPath(); g.roundRect(12, 16, W - 24, H - 32, 8); g.stroke(); g.setLineDash([]);
        g.font = "600 11.5px Outfit, sans-serif"; g.fillStyle = "#e8f2ff"; g.textAlign = "center";
        g.fillText(info.state === "loading" ? "Waiting for Forge snapshot…" : "No live Forge snapshot loaded", W / 2, H / 2 - 4);
        g.font = "400 10px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.72)";
        g.fillText("Counts appear once Forge finishes loading live queues", W / 2, H / 2 + 14);
        g.textAlign = "left";
        return;
      }

      var rows = info.rows;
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
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Orchestration Radar · Scored vs Open Queue Velocity"), liveBadge),
      cv,
      pillBar,
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  /* ==========================================================================================
     3. FOUNDRY: Pure-RAM TRL 1-9 Readiness & Prototype Gate Simulator (zero storage writes!)
     ========================================================================================== */
  function buildFoundry() {
    var GATES = [
      "TRL 1 · First Principle Spark",
      "TRL 2 · Physics & Architecture",
      "TRL 3 · Analytical Proof-of-Concept",
      "TRL 4 · Benchtop Breadboard",
      "TRL 5 · Subsystem Validation",
      "TRL 6 · Full Prototype CAD/Code",
      "TRL 7 · Operational Field Test",
      "TRL 8 · Hardened Spec & Proofs",
      "TRL 9 · Shipped Sovereign Pillar"
    ];
    var trl = 4;
    var cv = h("canvas.pk-cp-cv", { style: "height:122px", "aria-label": "Foundry TRL 1 to 9 invention readiness ladder" });
    var note = h("p.pk-cp-readout", null, GATES[trl - 1]);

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
      note.textContent = GATES[trl - 1] + " · Simulation only. Moving the slider does not change your build.";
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
      h("div.pk-cp-head", null, h("span.pk-cp-kicker", null, "Prototype readiness simulator"), nextBtn),
      cv,
      h("div.pk-cp-row", null, h("span.pk-cp-lbl", null, "Readiness level"), slider),
      note
    );
    window.addEventListener("resize", draw, { passive: true });
    return { node: sec, draw: draw };
  }

  var builders = {
    odyssey: buildOdyssey,
    forge: buildForge,
    foundry: buildFoundry
  };
  var built = builders[pillar] && builders[pillar]();
  if (built && built.node) {
    app.insertBefore(built.node, app.firstChild);
    built.draw();
  }
})();

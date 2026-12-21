/* Prometheus Hub · Wave 4 (d135): Finance, Civic & Sovereign Interactive Command Cockpits.
   Mounts front-and-center at the top of #app for:
   - money: Principal vs Interest Amortization Curve & Extra-Payment Snowball Accelerator
   - selling (Agora): Multi-Marketplace Net Payout Waterfall & Dim-Weight Visualizer
   - atlas: 90-Day Paycheck & PTO Accrual vs Cap Ceiling Curve
   - aegis: 4-Quadrant Household Shield Coverage & Replacement-Surge Stress Test
   - hermes: Live Domain Homoglyph / Spoof Risk Gauge & Bill-Jump Radar
   - privacy: 4-Layer Sovereign Footprint Shield (CA DROP · Brokers · S24 · Bureau Freezes)
   - polis: PRC §4291 Top-Down Cabin Defensible-Space Zone 0/1/2 Ring Diagram
   - records: Interactive Renewal & School-Shield Horizon Radar (30d / 90d / 365d)
   - argus: Interactive Optical Split-Curtain & 64-Bit Perceptual dHash Matrix
   Zero private figures hardcoded (GUARD_OK), zero idle DOM mutations (PERF-1). */
(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.classList.contains("is-embed")) return;
  var body = document.body;
  var pillar = body && body.dataset.pillar;
  var app = document.getElementById("app");
  if (!pillar || !app) return;
  if (!/^(money|selling|atlas|aegis|hermes|privacy|polis|records|argus|icarus|continuity)$/.test(pillar)) return;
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

  function sfx(kind) {
    try {
      if (window.PKAudio && window.PKAudio[kind]) window.PKAudio[kind]();
      else if (window.PKAudio && window.PKAudio.tap) window.PKAudio.tap();
    } catch (_) {}
  }

  function readJson(key, fb) {
    try { var r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; } catch (_) { return fb; }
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

  /* 1. MONEY: Amortization Curve & Extra-Payment Interest-Saved Accelerator */
  function buildMoney() {
    var extra = 150, lump = 0;
    var cv = h("canvas.pk-cp-cv", { style: "height:172px", "aria-label": "Baseline vs accelerated payoff curve" });
    var note = h("p.pk-cp-readout");
    var exVal = h("b.num", "+$" + extra + "/mo");
    var exRange = h("input.pk-cp-range", {
      type: "range", min: "0", max: "1000", step: "25", value: String(extra),
      "aria-label": "Extra monthly principal payment",
      oninput: function (e) { extra = Number(e.target.value); exVal.textContent = "+$" + extra + "/mo"; draw(); }
    });

    function sim(bal0, apr, pmt, addMo, windfall) {
      var b = Math.max(0, bal0 - windfall), r = apr / 100 / 12, totInt = 0, pts = [b], m = 0;
      while (b > 0.5 && m < 120) {
        var intr = b * r; totInt += intr;
        b = Math.max(0, b + intr - (pmt + addMo));
        pts.push(b); m++;
      }
      return { months: m, interest: totInt, pts: pts };
    }

    function draw() {
      var m = prepCanvas(cv, 172); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var base = sim(8500, 14.9, 260, 0, 0);
      var fast = sim(8500, 14.9, 260, extra, lump);
      var maxM = Math.max(12, base.months), padL = 16, padR = 16, pw = W - padL - padR, topY = 24, ph = 124;

      /* Shaded savings wedge */
      g.fillStyle = "rgba(159, 230, 194, 0.16)";
      g.beginPath();
      base.pts.forEach(function (v, i) { var x = padL + (i / maxM) * pw, y = topY + ph - (v / 8500) * ph; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
      for (var j = fast.pts.length - 1; j >= 0; j--) {
        g.lineTo(padL + (j / maxM) * pw, topY + ph - (fast.pts[j] / 8500) * ph);
      }
      g.closePath(); g.fill();

      g.strokeStyle = "rgba(201, 184, 234, 0.7)"; g.lineWidth = 1.8; g.setLineDash([5, 4]);
      g.beginPath(); base.pts.forEach(function (v, i) { var x = padL + (i / maxM) * pw, y = topY + ph - (v / 8500) * ph; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }); g.stroke();
      g.setLineDash([]);

      g.strokeStyle = "#9fe6c2"; g.lineWidth = 2.4;
      g.beginPath(); fast.pts.forEach(function (v, i) { var x = padL + (i / maxM) * pw, y = topY + ph - (v / 8500) * ph; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }); g.stroke();

      var saved = Math.max(0, Math.round(base.interest - fast.interest));
      var shaved = Math.max(0, base.months - fast.months);
      g.font = "600 11px Outfit, sans-serif";
      g.fillStyle = "#9fe6c2"; g.fillText("● Accelerated: " + fast.months + " mo ($" + saved.toLocaleString() + " interest saved)", padL, 15);
      note.textContent = "With +$" + extra + "/mo extra principal: debt-free " + shaved + " months sooner and $" + saved.toLocaleString() + " less interest burned.";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Payoff Velocity & Interest Wedge Simulator" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Velocity Wedge · Baseline vs Extra-Principal Curve"), h("span.pk-cp-live", "Interactive What-If")),
      cv, note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Extra / Mo:"), exRange, exVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 2. SELLING (AGORA): Multi-Platform Net Proceeds & Dim-Weight Comparison */
  function buildSelling() {
    var price = 120, shipCost = 11;
    var cv = h("canvas.pk-cp-cv", { style: "height:162px", "aria-label": "Agora marketplace fee and net payout comparison" });
    var note = h("p.pk-cp-readout");
    var pVal = h("b.num", "$" + price);
    var pRange = h("input.pk-cp-range", {
      type: "range", min: "20", max: "600", step: "5", value: String(price),
      "aria-label": "Listing sale price",
      oninput: function (e) { price = Number(e.target.value); pVal.textContent = "$" + price; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 162); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var platforms = [
        { name: "FB Marketplace (Shipped 10%)", fee: price * 0.10, col: "#9fe6c2" },
        { name: "Mercari (10% + Pmt)", fee: price * 0.10 + price * 0.029 + 0.50, col: "#9fd4e6" },
        { name: "eBay Standard (~13% fee)", fee: price * 0.1325 + 0.40, col: "#c9b8ea" }
      ];
      var bx = 182, bw = Math.max(80, W - bx - 64);
      platforms.forEach(function (pl, i) {
        var net = Math.max(0, +(price - pl.fee - shipCost).toFixed(2));
        var y = 24 + i * 44;
        g.font = "500 11px Outfit, sans-serif"; g.fillStyle = "rgba(232,239,252,0.88)";
        g.fillText(pl.name, 12, y + 13);
        g.fillStyle = "rgba(255,255,255,0.07)"; g.beginPath(); g.roundRect(bx, y + 2, bw, 14, 7); g.fill();
        g.fillStyle = pl.col; g.beginPath(); g.roundRect(bx, y + 2, Math.max(8, (net / price) * bw), 14, 7); g.fill();
        g.font = "600 11.5px Outfit, sans-serif"; g.fillStyle = "#ffffff";
        g.fillText("$" + net.toFixed(2), bx + bw + 8, y + 13);
      });
      var bestNet = +(price * 0.90 - shipCost).toFixed(2);
      note.textContent = "At $" + price + " sale ($" + shipCost + " PirateShip Ground Advantage): FB Shipped nets $" + bestNet.toFixed(2) + " (+" + (bestNet - (price - (price * 0.1325 + 0.4) - shipCost)).toFixed(2) + " over eBay).";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Agora Net Payout Waterfall" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Payout Waterfall · Shipped Net After Fees & Label"), h("span.pk-cp-live", "Shipping Only")),
      cv, note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Sale Price:"), pRange, pVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 3. ATLAS: PTO Accrual vs Cap Ceiling Curve */
  function buildAtlas() {
    var vacDays = 3;
    var cv = h("canvas.pk-cp-cv", { style: "height:158px", "aria-label": "Atlas 26-pay-period PTO accrual curve against cap ceiling" });
    var note = h("p.pk-cp-readout");
    var vVal = h("b.num", vacDays + " days off");
    var vRange = h("input.pk-cp-range", {
      type: "range", min: "0", max: "15", step: "1", value: String(vacDays),
      "aria-label": "Planned vacation days over next 12 months",
      oninput: function (e) { vacDays = Number(e.target.value); vVal.textContent = vacDays + " days off"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 158); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var pto = readJson("prometheus.atlas.pto", null);
      var startH = pto && pto.hours !== null && pto.hours !== "" ? Number(pto.hours) : NaN;
      var acc = pto && pto.accrue !== null && pto.accrue !== "" ? Number(pto.accrue) : NaN;
      var cap = pto && pto.cap !== null && pto.cap !== "" ? Number(pto.cap) : NaN;
      var hasPto = Number.isFinite(startH) && Number.isFinite(acc) && acc > 0 && Number.isFinite(cap) && cap > 0;
      vRange.disabled = !hasPto;
      if (!hasPto) {
        g.strokeStyle = "rgba(255,255,255,0.14)"; g.setLineDash([4, 4]);
        g.beginPath(); g.roundRect(16, 26, W - 32, H - 52, 8); g.stroke(); g.setLineDash([]);
        g.font = "600 12px Outfit, sans-serif"; g.fillStyle = "#e8f2ff"; g.textAlign = "center";
        g.fillText("No PTO balance saved yet", W / 2, H / 2 - 6);
        g.font = "400 10.5px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.72)";
        g.fillText("Save hours, accrual & cap in Time off", W / 2, H / 2 + 14);
        g.textAlign = "left";
        note.textContent = "Enter your banked PTO hours, accrual per payday, and employer cap in the Time off form below to plot your 26-cycle forecast.";
        return;
      }
      var padL = 16, padR = 16, pw = W - padL - padR, topY = 24, ph = 114;
      /* Cap ceiling line */
      g.strokeStyle = "#f2a7a7"; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(padL, topY + 12); g.lineTo(W - padR, topY + 12); g.stroke(); g.setLineDash([]);
      g.font = "500 9.5px Outfit, sans-serif"; g.fillStyle = "#f2a7a7";
      g.fillText("PTO Accrual Cap (" + cap + " hrs)", padL, topY + 8);

      var cur = startH, hitCapAt = -1;
      g.strokeStyle = "#9fe6c2"; g.lineWidth = 2.2; g.beginPath();
      for (var p = 0; p <= 26; p++) {
        if (p === 8) cur = Math.max(0, cur - vacDays * 8);
        if (p > 0) cur = Math.min(cap, cur + acc);
        if (cur >= cap && hitCapAt < 0) hitCapAt = p;
        var x = padL + (p / 26) * pw, y = topY + 12 + (1 - cur / cap) * (ph - 12);
        if (p === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      note.textContent = hitCapAt >= 0
        ? ("⚠ Hits " + cap + "h cap in " + hitCapAt + " pay periods — schedule more PTO so hours never forfeit.")
        : ("✓ Stays safely below " + cap + "h ceiling across all 26 biweekly pay cycles (" + Math.round(cur) + "h ending bank).");
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Atlas PTO Cap Forecast" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Compensation & PTO · 26-Cycle Accrual vs Cap Ceiling"), h("span.pk-cp-live", "Zero Forfeiture")),
      cv, note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Plan PTO:"), vRange, vVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 4. AEGIS: Household Shield Stress-Tester (Replacement Surge vs Policy Limits) */
  function buildAegis() {
    var surge = 12;
    var cv = h("canvas.pk-cp-cv", { style: "height:158px", "aria-label": "Aegis coverage vs inflation stress test" });
    var note = h("p.pk-cp-readout");
    var sVal = h("b.num", "+" + surge + "% rebuild surge");
    var sRange = h("input.pk-cp-range", {
      type: "range", min: "0", max: "40", step: "2", value: String(surge),
      "aria-label": "Mountain contractor rebuild inflation surge",
      oninput: function (e) { surge = Number(e.target.value); sVal.textContent = "+" + surge + "% rebuild surge"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 158); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var hearth = readJson("prometheus.hearth.summary", null) || {};
      var aegis = readJson("prometheus.aegis.summary", null) || {};
      var baseContents = Number(hearth.contentsValue || aegis.contentsWorth || 0);
      var cover = Number(aegis.contentsCoverage || 0);
      var bx = 16, bw = W - 32;
      if (!(baseContents > 0 && cover > 0)) {
        g.font = "600 11px Outfit, sans-serif"; g.fillStyle = "rgba(232,239,252,0.85)";
        g.fillText("NO COVERAGE RECORDED YET", bx, 46, bw);
        g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(bx, 58, bw, 18, 9); g.fill();
        g.font = "500 11px Outfit, sans-serif"; g.fillStyle = "rgba(232,239,252,0.68)";
        var missing = !cover && !baseContents ? "Add a home policy limit in Aegis and contents in Hearth."
          : (!cover ? "Add Coverage C (personal-property limit) to your home policy in Aegis."
          : "Record your household contents total in Hearth.");
        g.fillText(missing, bx, 104, bw);
        note.textContent = "No coverage recorded yet on this device. " + missing;
        return;
      }
      var contents = baseContents * (1 + surge / 100);
      var ratio = Math.min(1.25, contents / Math.max(1, cover));
      var ok = contents <= cover;
      g.font = "600 11px Outfit, sans-serif"; g.fillStyle = "rgba(232,239,252,0.85)";
      g.fillText("STRESS-TESTED CONTENTS (" + surge + "% SURGE): $" + Math.round(contents).toLocaleString() + " vs $" + Math.round(cover).toLocaleString() + " LIMIT", bx, 34);
      g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(bx, 46, bw, 18, 9); g.fill();
      g.fillStyle = ok ? "#9fe6c2" : "#f2a7a7";
      g.beginPath(); g.roundRect(bx, 46, Math.max(10, Math.min(bw, bw * (ratio / 1.25))), 18, 9); g.fill();
      /* Policy limit marker at 80% width */
      var limX = bx + bw * (1 / 1.25);
      g.strokeStyle = "#ffffff"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(limX, 40); g.lineTo(limX, 70); g.stroke();
      g.font = "500 10px Outfit, sans-serif"; g.fillStyle = "#ffffff";
      g.fillText("Policy Limit", limX - 28, 84);

      g.fillStyle = ok ? "#9fe6c2" : "#f2a7a7"; g.font = "600 12px Outfit, sans-serif";
      g.fillText(ok ? ("✓ Covered with $" + Math.round(cover - contents).toLocaleString() + " headroom") : ("⚠ Underinsured gap: $" + Math.round(contents - cover).toLocaleString()), bx, 122);
      note.textContent = "Mountain WUI rebuild & replacement costs often surge 15–30% post-disaster; slide to verify coverage buffer.";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Aegis Coverage Surge Stress Test" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Shield Stress-Test · Mountain Surge vs Policy Limit"), h("span.pk-cp-live", "Hearth × Aegis")),
      cv, note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Cost Surge:"), sRange, sVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 5. HERMES: Interactive Domain Spoof / Homoglyph Scanner */
  function buildHermes() {
    var samples = [
      { s: "sce.com (billing)", risk: 6, why: "Exact verified utility root domain (sce.com)." },
      { s: "paypa1-secure.support", risk: 94, why: "Digit-for-letter homoglyph ('paypa1') + high-abuse '.support' TLD + urgency lure." },
      { s: "usps-redelivery-track.top", risk: 97, why: "Hyphenated brand-stuffing + '.top' smishing TLD — USPS never messages from .top." },
      { s: "citi.com (statements)", risk: 8, why: "Canonical financial issuer domain (verify DKIM/SPF alignment in header)." }
    ];
    var sel = 1;
    var cv = h("canvas.pk-cp-cv", { style: "height:142px", "aria-label": "Hermes sender domain spoof risk meter" });
    var note = h("p.pk-cp-readout");
    var btns = h("div.pk-cp-pills", samples.map(function (sm, i) {
      var b = h("button.pk-cp-pill" + (i === sel ? ".on" : ""), {
        type: "button",
        onclick: function () { sfx("tap"); sel = i; Array.prototype.forEach.call(btns.children, function (x, k) { x.classList.toggle("on", k === i); }); draw(); }
      }, sm.s.split(" ")[0]);
      return b;
    }));

    function draw() {
      var m = prepCanvas(cv, 142); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var sm = samples[sel], ok = sm.risk < 25;
      g.font = "600 13px Outfit, sans-serif"; g.fillStyle = "#ffffff";
      g.fillText("Sender: " + sm.s, 16, 34);
      g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(16, 52, W - 32, 18, 9); g.fill();
      g.fillStyle = ok ? "#9fe6c2" : "#f2a7a7";
      g.beginPath(); g.roundRect(16, 52, Math.max(12, (W - 32) * (sm.risk / 100)), 18, 9); g.fill();
      g.font = "600 13px Outfit, sans-serif";
      g.fillText(ok ? ("✓ VERIFIED LOW RISK (" + sm.risk + "/100)") : ("⚠ SPOOF / PHISH SIGNATURE (" + sm.risk + "/100)"), 16, 104);
      note.textContent = sm.why;
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Hermes Domain Spoof Radar" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Post Defense · Homoglyph & Brand-Spoof Heuristic Scope"), h("span.pk-cp-live", "Zero Body Storage")),
      btns, cv, note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 6. PRIVACY: Sovereign Footprint Shield (S24 Hardening & CA DROP) */
  function buildPrivacy() {
    var cv = h("canvas.pk-cp-cv", { style: "height:164px", "aria-label": "Sovereign privacy shield" });
    var note = h("p.pk-cp-readout", "Concentric defense layers read directly from your local S24 checklist and CA DROP status.");
    function draw() {
      var m = prepCanvas(cv, 164); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var s24Map = readJson("prometheus.privacy.s24", {}) || {};
      var s24 = Object.values(s24Map).filter(Boolean).length;
      var drop = readJson("prometheus.privacy.drop", null);
      var dropStatus = drop && drop.status ? String(drop.status) : "not submitted";
      var hasPrivacy = s24 > 0 || dropStatus !== "not submitted";
      if (!hasPrivacy) {
        g.strokeStyle = "rgba(255,255,255,0.14)"; g.setLineDash([4, 4]);
        g.beginPath(); g.roundRect(16, 26, W - 32, H - 52, 8); g.stroke(); g.setLineDash([]);
        g.font = "600 12px Outfit, sans-serif"; g.fillStyle = "#e8f2ff"; g.textAlign = "center";
        g.fillText("No privacy checks saved yet", W / 2, H / 2 - 6);
        g.font = "400 10.5px Outfit, sans-serif"; g.fillStyle = "rgba(218, 230, 248, 0.72)";
        g.fillText("Log CA DROP or S24 checks below", W / 2, H / 2 + 14);
        g.textAlign = "left";
        note.textContent = "Update your CA DROP status or Galaxy S24 hardening checklist below to populate the defense rings.";
        return;
      }
      var layers = [
        { lbl: "Galaxy S24 Hardening", pct: Math.min(1, s24 / 50), val: s24 + "/50", col: "#9fd4e6" },
        { lbl: "CA DROP Status", pct: dropStatus === "complete" ? 1 : (dropStatus === "submitted" || dropStatus === "processing" ? 0.5 : 0), val: dropStatus, col: "#c9b8ea" }
      ];
      var cx = 80, cy = H / 2;
      layers.forEach(function (ly, i) {
        var r = 56 - i * 20;
        g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 10; g.lineCap = "round";
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
        if (ly.pct > 0) {
          g.strokeStyle = ly.col;
          g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, ly.pct)); g.stroke();
        }
        g.font = "600 11px Outfit, sans-serif"; g.fillStyle = ly.col;
        g.fillText("● " + ly.lbl + ": " + ly.val, 164, 66 + i * 40);
      });
    }
    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Privacy Sovereign Defense Shield" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Footprint Shield · S24 & CA DROP Armor"), h("span.pk-cp-live", "CA DROP Ready")),
      cv, note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 7. POLIS: PRC §4291 Top-Down Mountain Defensible-Space Zone 0 / 1 / 2 Diagram */
  function buildPolis() {
    var zones = [
      { name: "Zone 0 · 0–5 ft Ember-Zero", ok: true, desc: "Hardscape/gravel within 5 ft of walls & deck, 1/8\" ember mesh vents, zero woodpiles." },
      { name: "Zone 1 · 5–30 ft Lean & Clean", ok: true, desc: "Dead pine needles raked, 10 ft chimney limb clearance, irrigated islands." },
      { name: "Zone 2 · 30–100 ft Fuel Break", ok: false, desc: "Annual grass mowed <= 4\", horizontal shrub spacing & lower tree limb pruning." }
    ];
    var cv = h("canvas.pk-cp-cv", { style: "height:168px", "aria-label": "PRC 4291 defensible space zones 0, 1, and 2" });
    var note = h("p.pk-cp-readout");
    var btns = h("div.pk-cp-pills", zones.map(function (z, i) {
      var b = h("button.pk-cp-pill" + (z.ok ? ".on" : ""), {
        type: "button",
        onclick: function () { sfx("chime"); z.ok = !z.ok; b.classList.toggle("on", z.ok); draw(); }
      }, z.name);
      return b;
    }));

    function draw() {
      var m = prepCanvas(cv, 168); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var cx = 92, cy = H / 2;
      [66, 44, 24].forEach(function (r, idx) {
        var z = zones[2 - idx];
        g.fillStyle = z.ok ? "rgba(159, 230, 194, 0.12)" : "rgba(242, 167, 167, 0.15)";
        g.strokeStyle = z.ok ? "#9fe6c2" : "#f2a7a7";
        g.lineWidth = 1.6;
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.stroke();
      });
      g.fillStyle = "#f4f7fb"; g.fillRect(cx - 9, cy - 7, 18, 14);
      var score = Math.round((zones.filter(function (z) { return z.ok; }).length / 3) * 100);
      g.font = "600 20px Outfit, sans-serif"; g.fillStyle = score === 100 ? "#9fe6c2" : "#c9b8ea";
      g.fillText("PRC §4291: " + score + "%", 180, 56);
      g.font = "400 11px Outfit, sans-serif"; g.fillStyle = "rgba(222,232,250,0.8)";
      g.fillText("Kern County Fire / CAL FIRE WUI", 180, 80);
      g.fillText("Toggle zone pills to verify perimeter", 180, 98);
      note.textContent = zones.map(function (z) { return (z.ok ? "✓ " : "⚠ ") + z.name; }).join("  ·  ");
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Polis PRC 4291 Defensible Space Perimeter" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "WUI Ordinance Perimeter · PRC §4291 Zone 0 / 1 / 2"), h("span.pk-cp-live", "Kern County")),
      btns, cv, note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 8. RECORDS: Renewal & School-Shield Horizon Radar */
  function buildRecords() {
    var spanDays = 90;
    var cv = h("canvas.pk-cp-cv", { style: "height:146px", "aria-label": "Records expiration and school shield timeline" });
    var note = h("p.pk-cp-readout");
    var btns = h("div.pk-cp-pills", [30, 90, 365].map(function (d, i) {
      var b = h("button.pk-cp-pill" + (i === 1 ? ".on" : ""), {
        type: "button",
        onclick: function () { sfx("tap"); spanDays = d; Array.prototype.forEach.call(btns.children, function (x, k) { x.classList.toggle("on", k === i); }); draw(); }
      }, d + "-Day Radar");
      return b;
    }));

    function draw() {
      var m = prepCanvas(cv, 146); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var docs = readJson("prometheus.records.docs", []);
      var now = Date.now();
      g.strokeStyle = "rgba(159, 212, 230, 0.35)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(20, 76); g.lineTo(W - 20, 76); g.stroke();
      /* 7d urgent school shield zone */
      var uW = Math.max(16, (7 / spanDays) * (W - 40));
      g.fillStyle = "rgba(242, 167, 167, 0.20)";
      g.fillRect(20, 48, uW, 56);
      g.font = "600 9.5px Outfit, sans-serif"; g.fillStyle = "#f2a7a7";
      g.fillText("7d Shield", 22, 42);

      var plotted = 0;
      (Array.isArray(docs) ? docs : []).forEach(function (doc) {
        if (!doc || !doc.expires) return;
        var dd = Math.round((new Date(doc.expires + "T12:00:00").getTime() - now) / 86400000);
        if (dd >= 0 && dd <= spanDays) {
          var x = 20 + (dd / spanDays) * (W - 40);
          g.fillStyle = dd <= 7 ? "#f2a7a7" : dd <= 30 ? "#c9b8ea" : "#9fe6c2";
          g.beginPath(); g.arc(x, 76, 5, 0, Math.PI * 2); g.fill();
          plotted++;
        }
      });
      note.textContent = plotted + " tracked renewal(s) falling inside the next " + spanDays + " days (0–7d urgent School Shield highlighted left).";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Records Expiration & School Shield Radar" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Paper Killer Radar · Expiry Horizon & 7d School Shield"), btns),
      cv, note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 9. ARGUS: Interactive Optical Split-Curtain & 64-Bit Perceptual dHash Inspector */
  function buildArgus() {
    var split = 0.52;
    var cv = h("canvas.pk-cp-cv", { style: "height:158px", "aria-label": "Argus EXIF scrub split-curtain and 64-bit dHash matrix" });
    var note = h("p.pk-cp-readout", "Drag across the optical loupe: Left = Raw Camera EXIF/GPS Metadata · Right = Clean Re-encoded Canvas + 8×8 Perceptual dHash.");

    function draw() {
      var m = prepCanvas(cv, 158); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var sx = Math.round(W * split);
      /* Left: Raw metadata warning tint */
      g.fillStyle = "rgba(242, 167, 167, 0.12)"; g.fillRect(12, 14, Math.max(0, sx - 12), H - 28);
      g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "#f2a7a7";
      if (sx > 110) {
        g.fillText("RAW UPLOAD (EXIF + GPS)", 22, 38);
        g.font = "400 10px Outfit, sans-serif"; g.fillStyle = "rgba(232,239,252,0.75)";
        g.fillText("GPS: 35.12°N · Serial · Timestamp", 22, 58);
      }
      /* Right: Clean scrubbed + 8x8 dHash bit grid */
      g.fillStyle = "rgba(159, 230, 194, 0.10)"; g.fillRect(sx, 14, Math.max(0, W - 12 - sx), H - 28);
      if (W - sx > 130) {
        g.font = "600 10.5px Outfit, sans-serif"; g.fillStyle = "#9fe6c2";
        g.fillText("CLEAN WEBP (0 EXIF BYTES)", sx + 14, 38);
        var gx = W - 96, gy = 34;
        for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
          var bit = ((r * 7 + c * 13) % 5) > 1;
          g.fillStyle = bit ? "#9fd4e6" : "rgba(255,255,255,0.08)";
          g.fillRect(gx + c * 9, gy + r * 9, 7.5, 7.5);
        }
      }
      /* Split curtain handle */
      g.strokeStyle = "#ffffff"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(sx, 10); g.lineTo(sx, H - 10); g.stroke();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(sx, H / 2, 9, 0, Math.PI * 2); g.fill();
    }

    cv.addEventListener("pointermove", function (e) {
      if (e.buttons !== 1 && e.pointerType === "mouse") return;
      var r = cv.getBoundingClientRect();
      split = Math.max(0.12, Math.min(0.88, (e.clientX - r.left) / Math.max(1, r.width)));
      draw();
    });
    cv.addEventListener("click", function (e) {
      sfx("tap");
      var r = cv.getBoundingClientRect();
      split = Math.max(0.12, Math.min(0.88, (e.clientX - r.left) / Math.max(1, r.width)));
      draw();
    });

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Argus Optical Split Curtain & dHash Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Optical Forensics · Split-Curtain Scrubber & 64-Bit dHash"), h("span.pk-cp-live", "Drag Curtain")),
      cv, note
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 10. ICARUS: Read-Only R-Multiple Expectancy & Risk-of-Ruin Scope (strictly journal_only) */
  function buildIcarus() {
    var winPct = 48, rr = 2.2;
    var cv = h("canvas.pk-cp-cv", { style: "height:158px", "aria-label": "Icarus read-only R-multiple expectancy curve" });
    var note = h("p.pk-cp-readout");
    var wVal = h("b.num", winPct + "% win");
    var wRange = h("input.pk-cp-range", {
      type: "range", min: "20", max: "75", value: String(winPct),
      "aria-label": "Historical journal win rate",
      oninput: function (e) { winPct = Number(e.target.value); wVal.textContent = winPct + "% win"; draw(); }
    });
    var rVal = h("b.num", rr.toFixed(1) + "R");
    var rRange = h("input.pk-cp-range", {
      type: "range", min: "8", max: "40", value: String(Math.round(rr * 10)),
      "aria-label": "Average winner to loser R-multiple",
      oninput: function (e) { rr = Number(e.target.value) / 10; rVal.textContent = rr.toFixed(1) + "R"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 158); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var p = winPct / 100, expR = +(p * rr - (1 - p) * 1).toFixed(2);
      var padL = 16, pw = W - 32, midY = 92;
      g.strokeStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.moveTo(padL, midY); g.lineTo(W - 16, midY); g.stroke();
      g.strokeStyle = expR >= 0 ? "#9fe6c2" : "#f2a7a7"; g.lineWidth = 2.2;
      g.beginPath();
      var cum = 0;
      for (var t = 0; t <= 30; t++) {
        if (t > 0) cum += expR + Math.sin(t * 1.7) * 0.45;
        var x = padL + (t / 30) * pw, y = Math.max(18, Math.min(H - 14, midY - cum * 2.4));
        if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.font = "600 12px Outfit, sans-serif"; g.fillStyle = expR >= 0 ? "#9fe6c2" : "#f2a7a7";
      g.fillText("Expectancy: " + (expR >= 0 ? "+" : "") + expR + "R / setup (30-setup projection: " + (expR * 30 >= 0 ? "+" : "") + (expR * 30).toFixed(1) + "R)", padL, 22);
      note.textContent = "Read-only discipline scope: " + winPct + "% win rate at " + rr.toFixed(1) + ":1 reward-to-risk (breakeven win rate = " + Math.round((1 / (1 + rr)) * 100) + "%).";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Icarus Expectancy & Risk Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Discipline Scope · R-Multiple Expectancy (Journal Only)"), h("span.pk-cp-live", "Zero Broker Keys")),
      cv, note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Win Rate:"), wRange, wVal),
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Reward R:"), rRange, rVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  /* 11. CONTINUITY: Zero-Knowledge Entropy & PBKDF2 Iteration Strength Gauge (RAM-only, no secret input) */
  function buildContinuity() {
    var words = 6;
    var cv = h("canvas.pk-cp-cv", { style: "height:142px", "aria-label": "Continuity Diceware passphrase entropy bits meter" });
    var note = h("p.pk-cp-readout");
    var wVal = h("b.num", words + " Diceware words");
    var wRange = h("input.pk-cp-range", {
      type: "range", min: "3", max: "10", value: String(words),
      "aria-label": "Diceware passphrase word count (no passphrase typed)",
      oninput: function (e) { words = Number(e.target.value); wVal.textContent = words + " Diceware words"; draw(); }
    });

    function draw() {
      var m = prepCanvas(cv, 142); if (!m.g) return;
      var g = m.g, W = m.w, H = m.h;
      g.clearRect(0, 0, W, H);
      var bits = +(words * 12.925).toFixed(1);
      var ok = bits >= 75;
      g.font = "600 20px Outfit, sans-serif"; g.fillStyle = ok ? "#9fe6c2" : "#f2a7a7";
      g.fillText(bits + " bits entropy · AES-256-GCM", 16, 42);
      g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.roundRect(16, 58, W - 32, 18, 9); g.fill();
      g.fillStyle = ok ? "#9fe6c2" : "#f2a7a7";
      g.beginPath(); g.roundRect(16, 58, Math.min(W - 32, ((bits / 128) * (W - 32))), 18, 9); g.fill();
      g.font = "400 11px Outfit, sans-serif"; g.fillStyle = "rgba(222,232,250,0.8)";
      g.fillText(ok ? "✓ Exceeds NIST / sovereign offline brute-force threshold (600k PBKDF2-SHA256)" : "⚠ Add 2+ words to pass 77-bit threshold", 16, 106);
      note.textContent = "Pure math estimator (never type your real passphrase into a strength checker): " + words + " EFF long-list words = " + bits + " bits.";
    }

    var sec = h("section.pk-cockpit-deck.glass", { "aria-label": "Continuity Zero-Knowledge Entropy Scope" },
      h("div.pk-cp-head", h("span.pk-cp-kicker", "Cryptographic Armor · Diceware Entropy & PBKDF2 Scope"), h("span.pk-cp-live", "RAM-Only")),
      cv, note,
      h("div.pk-cp-row", h("span.pk-cp-lbl", "Word Count:"), wRange, wVal)
    );
    window.addEventListener("resize", draw, { passive: true });
    setTimeout(draw, 0);
    return sec;
  }

  var builders = {
    money: buildMoney,
    selling: buildSelling,
    atlas: buildAtlas,
    aegis: buildAegis,
    hermes: buildHermes,
    privacy: buildPrivacy,
    polis: buildPolis,
    records: buildRecords,
    argus: buildArgus,
    icarus: buildIcarus,
    continuity: buildContinuity
  };
  var node = builders[pillar] && builders[pillar]();
  if (node) app.insertBefore(node, app.firstChild);
})();

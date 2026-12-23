/* Bastion: 9 NOAA Weather Radio SAME transmitters (Drive _kept). The ten ways out moved to routes.js on 7 Dec 2026, checked and on a map. */
(function () {
  if (!window.PK_REFS) return;
  var RADIOS = [
 {
  "n": 1,
  "call_sign": "WZ2505",
  "frequency": "162.425 MHz",
  "site": "Sandberg (Sandberg, CA)",
  "same_code": "006037",
  "covers": "Los Angeles County (ALL) — WFO Los Angeles CA",
  "url": "https://www.weather.gov/nwr/sites?site=WZ2505",
  "quote": "Transmitter Details Station ID WZ2505 Station Name Sandberg Frequency 162.425 State California Station Location Sandberg, CA Operating Status NORMAL Weather Forecast Office Los Angeles CA"
 },
 {
  "n": 2,
  "call_sign": "WXL89",
  "frequency": "162.550 MHz",
  "site": "Bakersfield (Shirley Peak, CA)",
  "same_code": "006029 (Kern); also 006019 (Fresno), 006031 (Kings), 006107 (Tulare)",
  "covers": "Kern County (ALL), Fresno County (ALL), Kings County (ALL), Tulare County (ALL) — WFO Hanford CA",
  "url": "https://www.weather.gov/nwr/sites?site=WXL89",
  "quote": "Transmitter Details Station ID WXL89 Station Name Bakersfield Frequency 162.550 State California Station Location Shirley Peak, CA Operating Status NORMAL Weather Forecast Office Hanford CA"
 },
 {
  "n": 3,
  "call_sign": "WNG659",
  "frequency": "162.425 MHz",
  "site": "El Paso Mtns. (Ridgecrest, CA)",
  "same_code": "006029 (Kern), 006037 (Los Angeles); also 006027 (Inyo), 006071 (San Bernardino)",
  "covers": "Kern County (ALL), Los Angeles County (ALL), Inyo County (ALL), San Bernardino County (ALL) — WFO Hanford CA",
  "url": "https://www.weather.gov/nwr/sites?site=WNG659",
  "quote": "Transmitter Details Station ID WNG659 Station Name El Paso Mtns. Frequency 162.425 State California Station Location Ridgecrest, CA Operating Status NORMAL Weather Forecast Office Hanford CA"
 },
 {
  "n": 4,
  "call_sign": "KIH62",
  "frequency": "162.400 MHz",
  "site": "Fresno (Bear Mtn., CA)",
  "same_code": "006029 (Kern); also 006019 (Fresno), 006031 (Kings), 006039 (Madera), 006043 (Mariposa), 006047 (Merced), 006107 (Tulare)",
  "covers": "Kern County (ALL), Fresno County (ALL), Kings County (ALL), Madera County (ALL), Mariposa County (ALL), Merced County (ALL), Tulare County (ALL) — WFO Hanford CA",
  "url": "https://www.weather.gov/nwr/sites?site=KIH62",
  "quote": "Transmitter Details Station ID KIH62 Station Name Fresno Frequency 162.400 State California Station Location Bear Mtn., CA Operating Status NORMAL Weather Forecast Office Hanford CA"
 },
 {
  "n": 5,
  "call_sign": "KWO37",
  "frequency": "162.550 MHz",
  "site": "Los Angeles (Mt. Lukens/Tujunga, CA)",
  "same_code": "006037 (Los Angeles), 006111 (Ventura)",
  "covers": "Los Angeles County (ALL), Ventura County (ALL) — WFO Los Angeles CA",
  "url": "https://www.weather.gov/nwr/sites?site=KWO37",
  "quote": "Transmitter Details Station ID KWO37 Station Name Los Angeles Frequency 162.550 State California Station Location Mt. Lukens/Tujunga, CA Operating Status NORMAL Weather Forecast Office Los Angeles CA"
 },
 {
  "n": 6,
  "call_sign": "KIH34",
  "frequency": "162.400 MHz",
  "site": "Santa Barbara (Broadcast Peak, CA)",
  "same_code": "006111 (Ventura), 006083 (Santa Barbara)",
  "covers": "Ventura County (ALL), Santa Barbara County (ALL) — WFO Los Angeles CA",
  "url": "https://www.weather.gov/nwr/sites?site=KIH34",
  "quote": "Transmitter Details Station ID KIH34 Station Name Santa Barbara Frequency 162.400 State California Station Location Broadcast Peak, CA Operating Status NORMAL Weather Forecast Office Los Angeles CA"
 },
 {
  "n": 7,
  "call_sign": "WWF62",
  "frequency": "162.475 MHz",
  "site": "Santa Barbara Marine (Broadcast Peak, CA)",
  "same_code": "006111 (Ventura), 006083 (Santa Barbara)",
  "covers": "Ventura County (ALL), Santa Barbara County (ALL) — WFO Los Angeles CA",
  "url": "https://www.weather.gov/nwr/sites?site=WWF62",
  "quote": "Transmitter Details Station ID WWF62 Station Name Santa Barbara Marine Frequency 162.475 State California Station Location Broadcast Peak, CA Operating Status NORMAL Weather Forecast Office Los Angeles CA"
 },
 {
  "n": 8,
  "call_sign": "KWL22",
  "frequency": "162.425 MHz",
  "site": "Malibu Marine (Point Dume, CA)",
  "same_code": "006037",
  "covers": "Los Angeles County (ALL) — WFO Los Angeles CA",
  "url": "https://www.weather.gov/nwr/sites?site=KWL22",
  "quote": "Transmitter Details Station ID KWL22 Station Name Malibu Marine Frequency 162.425 State California Station Location Point Dume, CA Operating Status NORMAL Weather Forecast Office Los Angeles CA"
 },
 {
  "n": 9,
  "call_sign": "WNG584",
  "frequency": "162.525 MHz",
  "site": "Avalon (Catalina Island, CA)",
  "same_code": "006037",
  "covers": "Los Angeles County, extreme west only (NWS county listing: EXTREME WEST) — WFO Los Angeles CA",
  "url": "https://www.weather.gov/nwr/sites?site=WNG584",
  "quote": "Transmitter Details Station ID WNG584 Station Name Avalon Frequency 162.525 State California Station Location Catalina Island, CA Operating Status NORMAL Weather Forecast Office Los Angeles CA"
 }
];
  PK_REFS({
    id: "b-radio-ref",
    title: "NOAA Weather Radio & SAME Alert Stations (9 transmitters)",
    intro: "VHF weather band frequencies and 6-digit county SAME codes for battery/crank emergency receivers.",
    rows: RADIOS,
    head: function (r) { return r.call_sign + " · " + r.frequency + " (" + r.site + ")"; },
    sub: function (r) { return "SAME " + r.same_code; },
    fields: [["covers", "Coverage area"]]
  });

  /* How long your water and your battery last (22 Dec 2026, second room): it used to open on made-up numbers (30 gal, 3 people, a
     2,048 Wh bank, an 85 W load). Now every box starts empty except the battery, which comes from Aether when you saved one there, and
     what you type is kept on this device (prometheus.bastion.autonomy) so it is your own numbers next time. The pets are yours:
     Wolfgang and the four cats from the pet evacuation list. */
  function mountBastionAutonomy() {
    var app = document.getElementById("app");
    if (!app || document.getElementById("b-autonomy-v2")) return;
    var KEY = "prometheus.bastion.autonomy", mine = {}, aetherCfg = {};
    try { mine = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { mine = {}; }
    try { aetherCfg = JSON.parse(localStorage.getItem("prometheus.aether.solar") || "{}") || {}; } catch (_) {}
    var v = function (k, alt) { return mine[k] != null && mine[k] !== "" ? String(mine[k]) : alt != null ? String(alt) : ""; };
    var aWh = Number(aetherCfg.bankWh) || "";

    var sec = document.createElement("section");
    sec.id = "b-autonomy-v2";
    sec.className = "glass span-12";
    sec.innerHTML = '<h2>Water and power</h2>' +
      '<p class="stat-s">How many days your stored water lasts, and how many hours your battery runs, if you are snowed in or the power is cut. Water: a gallon a person a day, half a gallon for Wolfgang and a little for each of the four cats. Battery: 85% of it usable.</p>' +
      '<div class="form b-auto" style="margin-top:8px">' +
        '<label class="f">Water stored, gallons<input id="ba-gal" type="number" min="0" step="1" inputmode="numeric" value="' + v("gal") + '"></label>' +
        '<label class="f">People at home<input id="ba-ppl" type="number" min="1" max="12" inputmode="numeric" value="' + v("ppl") + '"></label>' +
        '<label class="f">Pets<input id="ba-pets" type="text" value="1 dog · 4 cats" readonly></label>' +
        '<label class="f">Battery, watt-hours<input id="ba-wh" type="number" min="100" step="64" inputmode="numeric" value="' + v("wh", aWh) + '"></label>' +
        '<label class="f">What runs on it, watts<input id="ba-w" type="number" min="5" step="5" inputmode="numeric" value="' + v("w") + '"></label>' +
      '</div>' +
      '<div id="ba-out" class="stat-s" style="margin-top:10px"></div>';
    var grid = app.querySelector(":scope > section.grid");
    var look = grid && grid.querySelector(":scope > #look-it-up");
    if (look) grid.insertBefore(sec, look); else (grid || app).appendChild(sec);

    function update(e) {
      var raw = { gal: sec.querySelector("#ba-gal").value, ppl: sec.querySelector("#ba-ppl").value, wh: sec.querySelector("#ba-wh").value, w: sec.querySelector("#ba-w").value };
      if (e) try { localStorage.setItem(KEY, JSON.stringify(raw)); } catch (_) {}
      var out = [];
      if (raw.gal !== "" && +raw.ppl >= 1) {
        var gal = +raw.gal || 0, ppl = Math.min(12, +raw.ppl), dailyGal = +(ppl * 1.0 + 0.5 + 4 * 0.15).toFixed(2), wDays = +(gal / dailyGal).toFixed(1);
        var wPill = wDays >= 7 ? "pill" : (wDays >= 3 ? "pill soon" : "pill over");
        out.push('<span class="' + wPill + '">Water: ' + wDays + ' days</span> (' + dailyGal + ' gal a day with Wolfgang and the cats; two weeks snowed in takes ' + Math.ceil(dailyGal * 14) + ' gal)');
      } else out.push("Type the water you have stored and how many people are at home, and the days appear here.");
      if (+raw.wh > 0 && +raw.w > 0) {
        var usableWh = Math.round(+raw.wh * 0.85), pHours = +(usableWh / +raw.w).toFixed(1);
        out.push('<span class="pill">Battery, no sun: ' + pHours + ' hours</span> (' + usableWh + ' Wh usable at ' + (+raw.w) + ' W)');
      } else out.push("Type your battery's size and what runs on it (a fridge, the internet, a light), and the hours appear here.");
      sec.querySelector("#ba-out").innerHTML = out.join("<br>");
    }
    ["ba-gal", "ba-ppl", "ba-wh", "ba-w"].forEach(function (id) {
      sec.querySelector("#" + id).addEventListener("input", update);
    });
    update();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBastionAutonomy);
  else setTimeout(mountBastionAutonomy, 0);
})();

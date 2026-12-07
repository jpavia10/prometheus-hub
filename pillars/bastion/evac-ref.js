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

  /* Household + Pet (Wolfgang + 4 Cats) Potable Water Gallon-Days & LiFePO4 Wh Autonomy Calculator */
  function mountBastionAutonomy() {
    var app = document.getElementById("app");
    if (!app || document.getElementById("b-autonomy-v2")) return;
    var aetherCfg = {};
    try { aetherCfg = JSON.parse(localStorage.getItem("prometheus.aether.solar") || "{}") || {}; } catch (_) {}
    var defWh = Number(aetherCfg.bankWh) || 2048;

    var sec = document.createElement("section");
    sec.id = "b-autonomy-v2";
    sec.className = "glass";
    sec.style.marginTop = "14px";
    sec.innerHTML = '<h2>Household + Pet Water Gallon-Days &amp; Power-Station Runtime</h2>' +
      '<p class="stat-s">Sizes potable water reserves (1 gal/person/day + 0.5 gal Wolfgang + 0.15 gal × 4 cats) and 85% DoD LiFePO4 battery autonomy during extended snow-in or PG&amp;E/SCE PSPS shutoffs.</p>' +
      '<div class="form" style="margin-top:8px">' +
        '<label class="f">Stored Water (gal)<input id="ba-gal" type="number" min="0" step="1" value="30"></label>' +
        '<label class="f">People<input id="ba-ppl" type="number" min="1" max="12" value="3"></label>' +
        '<label class="f">Dogs / Cats<input id="ba-pets" type="text" value="1 dog · 4 cats" readonly></label>' +
        '<label class="f">Battery Bank (Wh)<input id="ba-wh" type="number" min="100" step="64" value="' + defWh + '"></label>' +
        '<label class="f">Critical Load (W avg)<input id="ba-w" type="number" min="5" step="5" value="85"></label>' +
      '</div>' +
      '<div id="ba-out" class="stat-s" style="margin-top:10px"></div>';
    app.appendChild(sec);

    function update() {
      var gal = +sec.querySelector("#ba-gal").value || 0;
      var ppl = Math.max(1, +sec.querySelector("#ba-ppl").value || 3);
      var wh = Math.max(0, +sec.querySelector("#ba-wh").value || 2048);
      var w = Math.max(5, +sec.querySelector("#ba-w").value || 85);
      var dailyGal = +(ppl * 1.0 + 0.5 + 4 * 0.15).toFixed(2);
      var wDays = +(gal / dailyGal).toFixed(1);
      var usableWh = Math.round(wh * 0.85);
      var pHours = +(usableWh / w).toFixed(1);
      var wPill = wDays >= 7 ? "pill" : (wDays >= 3 ? "pill soon" : "pill over");
      sec.querySelector("#ba-out").innerHTML =
        '<span class="' + wPill + '">Water: ' + wDays + ' days</span> (' + dailyGal + ' gal/day incl. Wolfgang &amp; 4 cats; 14-day mountain target = ' + Math.ceil(dailyGal * 14) + ' gal) · ' +
        '<span class="pill">Power (no solar): ' + pHours + ' hrs</span> (' + usableWh + ' Wh usable @ ' + w + 'W continuous Starlink/fridge draw)';
    }
    ["ba-gal", "ba-ppl", "ba-wh", "ba-w"].forEach(function (id) {
      sec.querySelector("#" + id).addEventListener("input", update);
    });
    update();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBastionAutonomy);
  else setTimeout(mountBastionAutonomy, 0);
})();

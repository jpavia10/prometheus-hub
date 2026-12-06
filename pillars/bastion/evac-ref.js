/* Bastion 10 mountain pass evacuation corridors & 9 NOAA Weather Radio SAME transmitters (Drive _kept). */
(function () {
  if (!window.PK_REFS) return;
  var ROUTES = [
 {
  "n": 1,
  "road": "Interstate 5 Northbound (Tejon Pass / Grapevine)",
  "from_to": "Mountain community / Lebec (Exit 205, 4,144 ft) north down Grapevine grade to Bakersfield / San Joaquin Valley (SR-99 split)",
  "closes_for": "Snow and ice on Tejon Pass, dense fog, heavy rain mud/debris flows, wildfires, major commercial truck collisions, and Caltrans pavement/culvert repairs",
  "closures": "2022-08-31 to 2022-09-15 (Route Fire lane/overnight closures south of pass); 2023-02-24 to 2023-02-25 (winter blizzard snow/ice); 2024-06-15 to 2024-06-17 (Post Fire smoke/ramp impacts); 2025-01-22 to 2025-01-23 (Hughes Fire NB I-5 closed north of SR-126 and Grapevine); ongoing 2025–2026 Grapevine culvert & CRCP rehab advisories",
  "alternate": "West via Frazier Mountain Park Rd -> Cuddy Valley Rd -> Mil Potrero Hwy -> Cerro Noroeste Rd -> SR-166 east to I-5/SR-99, or south via I-5 to SR-138 east -> SR-14 north -> SR-58 west to Bakersfield",
  "source_url": "https://dot.ca.gov/caltrans-near-me/district-6/district-6-projects/d6-i5-grapevine-culvert-repair",
  "checked": "2026-11-24",
  "url": "https://dot.ca.gov/caltrans-near-me/district-6/district-6-projects/d6-i5-grapevine-culvert-repair"
 },
 {
  "n": 2,
  "road": "Interstate 5 Southbound (Tejon Pass / Gorman / Castaic)",
  "from_to": "Mountain community / Lebec (Exit 205) south past Gorman and Pyramid Lake to Santa Clarita / Los Angeles",
  "closes_for": "Wildfires along the I-5 corridor (Gorman/Castaic), winter snow and ice at Tejon Pass, high winds, mudslides, and major freeway crashes",
  "closures": "2022-08-31 to 2022-09-15 (Route Fire retaining-wall damage & lane restrictions at Castaic); 2023-02-24 to 2023-02-25 (winter blizzard snow/ice); 2024-06-15 to 2024-06-19 (Post Fire near Gorman/Hungry Valley impacting I-5 south of Gorman); 2025-01-22 to 2025-01-23 (Hughes Fire closures at Castaic/Grapevine)",
  "alternate": "SR-138 east from Gorman to SR-14 south to Santa Clarita/LA; or north on I-5 to SR-58 east -> SR-14 south; or west via Lockwood Valley Rd -> SR-33 south to Ojai/US-101 (when SR-33 is open)",
  "source_url": "https://dot.ca.gov/caltrans-near-me/district-7/district-7-news/d7-news-release-northbound-i5-closed",
  "checked": "2026-11-24",
  "url": "https://dot.ca.gov/caltrans-near-me/district-7/district-7-news/d7-news-release-northbound-i5-closed"
 },
 {
  "n": 3,
  "road": "Frazier Mountain Park Road",
  "from_to": "Lake of the Woods (west) through downtown Mountain community east to Interstate 5 (Exit 205)",
  "closes_for": "Heavy snowfall and black ice, flash flooding and mud/debris runoff along Cuddy Creek, wildfire evacuation controls, and utility/county roadwork",
  "closures": "2023-02-24 to 2023-02-26 (heavy winter storm snow/ice restrictions); 2023-08-20 (Tropical Storm Hilary rain/debris runoff); 2025-12-23 to 2025-12-26 (Kern County Fire excessive rainfall flood advisory for Mountain community)",
  "alternate": "West from Lake of the Woods via Lockwood Valley Rd to SR-33, or west via Cuddy Valley Rd -> Mil Potrero Hwy -> Cerro Noroeste Rd to SR-166",
  "source_url": "https://kerncountyfire.org/17735/weather-event-december-23-26/",
  "checked": "2026-11-24",
  "url": "https://kerncountyfire.org/17735/weather-event-december-23-26/"
 },
 {
  "n": 4,
  "road": "Cuddy Valley Road",
  "from_to": "Lake of the Woods (Frazier Mountain Park Rd / Lockwood Valley Rd Y-junction) west to Pine Mountain Club / Mil Potrero Highway",
  "closes_for": "Heavy snow accumulation, drifting snow, black ice, downed pines, wildfire, and flash-flood debris flows",
  "closures": "2023-02-24 to 2023-02-27 (winter blizzard heavy snow requiring county plowing/chains); 2025-12-23 to 2025-12-26 (Kern County Fire mountain rain/flood weather event)",
  "alternate": "From Pine Mountain Club, west via Mil Potrero Hwy -> Cerro Noroeste Rd to SR-166; from Lake of the Woods, east via Frazier Mountain Park Rd to I-5 or south via Lockwood Valley Rd to SR-33",
  "source_url": "https://www.kernpublicworks.com/services/transportation/road-maintenance/storm-preparation",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/transportation/road-maintenance/storm-preparation"
 },
 {
  "n": 5,
  "road": "Mil Potrero Highway",
  "from_to": "Pine Mountain Club (east end at Cuddy Valley Rd) west through San Emigdio Mesa to Cerro Noroeste Road / Hudson Ranch Road",
  "closes_for": "Heavy snow and ice (5,300–6,000+ ft elevation), rockslides, mudslides, downed trees, and wildfire smoke/flames",
  "closures": "2023-02-24 to 2023-02-27 (winter storm snow/ice); 2025-12-23 to 2025-12-26 (mountain rain/flood event); periodic Kern County Public Works winter storm restrictions",
  "alternate": "East via Cuddy Valley Rd -> Frazier Mountain Park Rd to I-5 (Exit 205), or south from Lake of the Woods via Lockwood Valley Rd to SR-33",
  "source_url": "https://www.kernpublicworks.com/services/transportation/road-maintenance/storm-preparation",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/transportation/road-maintenance/storm-preparation"
 },
 {
  "n": 6,
  "road": "Cerro Noroeste Road (Hudson Ranch Road)",
  "from_to": "Mil Potrero Highway (west of Pine Mountain Club) northwest through Los Padres National Forest to State Route 166 near Maricopa",
  "closes_for": "Deep snow and ice over high-elevation mountain passes, mudslides, rockslides, washouts, and wildfire",
  "closures": "2023-01 to 2023-03 (winter atmospheric river storms, mudslides, and heavy snow closures); 2025-12-23 to 2025-12-26 (mountain storm flood hazard)",
  "alternate": "East via Mil Potrero Hwy -> Cuddy Valley Rd -> Frazier Mountain Park Rd to I-5 north to Bakersfield/SR-166",
  "source_url": "https://www.kernpublicworks.com/services/transportation/road-maintenance",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/transportation/road-maintenance"
 },
 {
  "n": 7,
  "road": "Lockwood Valley Road",
  "from_to": "Lake of the Woods southwest past Chuchupate Ranger Station and Lockwood Valley to State Route 33 (Ventura County)",
  "closes_for": "Winter snow and ice, creek flooding at low-water crossings, mudslides, wildfires, and adjacent Los Padres National Forest closures",
  "closures": "2023-01-10 to 2023-03 (severe winter storm runoff/snow; southern exit via SR-33 cut off until 2023-12-18); 2025-03-27 to 2027-03-26 (adjacent Dry Canyon / Dome Springs forest closure off Lockwood Valley Rd)",
  "alternate": "North/east via Frazier Mountain Park Rd to I-5, or west via Cuddy Valley Rd -> Mil Potrero Hwy -> Cerro Noroeste Rd to SR-166",
  "source_url": "https://www.fs.usda.gov/r05/lospadres/recreation/dome-springs-campground",
  "checked": "2026-11-24",
  "url": "https://www.fs.usda.gov/r05/lospadres/recreation/dome-springs-campground"
 },
 {
  "n": 8,
  "road": "State Route 33 (Southbound via Los Padres National Forest)",
  "from_to": "Lockwood Valley Road / Ozena Fire Station south through Los Padres National Forest to Ojai / Ventura / US-101",
  "closes_for": "Severe mudslides, rockslides, slope/embankment collapses, winter storm washouts, and wildfire",
  "closures": "2023-01-10 to 2023-12-18 (32 miles closed from Matilija Hot Springs Rd to Ozena Fire Station just south of Lockwood Valley Rd due to 2022/2023 winter storm roadway collapses; one-way signalized construction zones continued after reopening)",
  "alternate": "North on SR-33 to SR-166 west (to US-101 Santa Maria) or SR-166 east (to I-5), or return east via Lockwood Valley Rd -> Frazier Mountain Park Rd to I-5",
  "source_url": "https://dot.ca.gov/caltrans-near-me/district-7/district-7-projects/sr-33-emergency-repairs",
  "checked": "2026-11-24",
  "url": "https://dot.ca.gov/caltrans-near-me/district-7/district-7-projects/sr-33-emergency-repairs"
 },
 {
  "n": 9,
  "road": "State Route 166",
  "from_to": "Maricopa / SR-33 & Cerro Noroeste Rd junction east to I-5 (Mettler) or west through Cuyama Valley to US-101 (Santa Maria)",
  "closes_for": "Flooding and mudslides in Cuyama Valley, winter snow/chain controls near mountain sections, major head-on collisions, and Caltrans culvert/bridge rehabilitation",
  "closures": "2023-01 to 2023-03 (winter storm flooding/mudslides); 2024-03 to 2025-11 (Maricopa SR-166 culvert & roadway rehabilitation lane controls); periodic snow/chain controls in winter",
  "alternate": "I-5 north/south via Bakersfield (SR-58 / SR-46) or US-101 via SR-126 from Santa Clarita",
  "source_url": "https://dot.ca.gov/caltrans-near-me/district-6/district-6-projects/06-0x380",
  "checked": "2026-11-24",
  "url": "https://dot.ca.gov/caltrans-near-me/district-6/district-6-projects/06-0x380"
 },
 {
  "n": 10,
  "road": "Lebec Road (I-5 Frontage Corridor)",
  "from_to": "Frazier Mountain Park Rd (Exit 205) north through Lebec to Fort Tejon / I-5 (Exit 207)",
  "closes_for": "Snow and ice, I-5 overflow gridlock during Grapevine closures, flash flooding near Lebec sand station, and CHP traffic metering",
  "closures": "2023-02-24 to 2023-02-25 (winter blizzard snow/ice & I-5 diversion); 2025-12-23 to 2025-12-26 (Kern County Fire flood/sandbag advisory at Exit 207 south end of Lebec Rd)",
  "alternate": "I-5 directly when open, or west via Frazier Mountain Park Rd -> Cuddy Valley Rd -> Mil Potrero Hwy -> Cerro Noroeste Rd",
  "source_url": "https://www.kernpublicworks.com/services/transportation/road-maintenance/sand-locations",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/transportation/road-maintenance/sand-locations"
 }
];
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
    id: "b-routes-ref",
    title: "Mountain Evacuation Corridors & Alternates (10 routes)",
    intro: "Primary and secondary pass egress corridors, closure triggers, and Caltrans / county road status sources.",
    rows: ROUTES,
    head: function (r) { return r.road; },
    sub: function (r) { return r.from_to; },
    fields: [["closes_for", "Closes for"], ["closures", "Check live status"], ["alternate", "Alternate egress"]]
  });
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

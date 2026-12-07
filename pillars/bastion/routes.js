/* Bastion: every way out of Frazier Park, Pine Mountain Club and Lake of the Woods (State Board t-bastion-routes, Joseph 7 Dec 2026:
   "Approve"). From Gemini's routes file (BAS-GEM-15, bastion_gemini_routes_20261124-2030.json), after Muse's second read (HUB-MUS-06,
   7 Dec: both sampled rows cite pages that do not carry their closure dates) and Claude's own read of every cited page (7 Dec):
   - the ten roads, where each one goes and its detour are kept (road geography);
   - a closure date is shown only where the page it cites says it, in that page's words; Gemini's other dates (the Feb 2023 blizzard,
     the Post and Hughes fires, the Dec 2025 storm, the forest closure) are left out until BAS-GEM re-sources them;
   - the Hudson Ranch Road alias and the "4,144 ft" at Exit 205 are dropped (Cerro Noroeste is its own road; 4,144 ft is the pass summit).
   The map is a diagram of how the roads join, not to scale. Tap a road to open its card; open a card to light its road. */
(function () {
  if (!window.PK_REFS) return;
  var QUICKMAP = "https://quickmap.dot.ca.gov/";
  var ROUTES = [
    { n: 1, kind: "i", road: "I-5 north: the Grapevine", from_to: "Frazier Park exit (205) north over Tejon Pass and down the Grapevine to the valley floor and Bakersfield",
      closes_for: "Snow and ice on Tejon Pass, fog, mud and debris after heavy rain, fire, big-rig crashes, Caltrans repairs",
      history: "Caltrans culvert repair in the Tejon Pass (project 06-0W160), post miles 7.5 to 9.0. Its page gives no closure dates.",
      alternate: "West by Frazier Mountain Park Rd, Cuddy Valley Rd, Mil Potrero Hwy and Cerro Noroeste Rd to SR-166, then east to I-5 at the valley floor; or south on I-5 to Gorman, SR-138 east, SR-14 north and SR-58 west to Bakersfield",
      url: "https://dot.ca.gov/caltrans-near-me/district-6/district-6-projects/d6-i5-grapevine-culvert-repair",
      quote: "between post miles 7.5 and 9.0 within the Tejon Pass in Kern County." },
    { n: 2, kind: "i", road: "I-5 south: Gorman and Castaic", from_to: "Frazier Park exit (205) south past Gorman and Pyramid Lake to Castaic, Santa Clarita and Los Angeles",
      closes_for: "Fire along the corridor (Gorman, Castaic), snow and ice at Tejon Pass, wind, mudslides, big crashes",
      history: "Route Fire (began Aug 31, 2022): all northbound lanes at Castaic closed overnight Sep 8 to 9, then every night Sep 11 to 15, 2022, to repair fire-damaged retaining walls. That was the way back up the hill; the page names no southbound closure.",
      alternate: "SR-138 east from Gorman to SR-14 south to Santa Clarita; or west by Lockwood Valley Rd and SR-33 south to Ojai and US-101 when SR-33 is open",
      url: "https://dot.ca.gov/caltrans-near-me/district-7/district-7-news/d7-news-release-northbound-i5-closed",
      quote: "All northbound lanes will be closed each night from Sunday, September 11 to Thursday, September 15." },
    { n: 3, kind: "c", road: "Frazier Mountain Park Road", from_to: "Lake of the Woods east through Frazier Park to I-5 (exit 205)",
      closes_for: "Snow and black ice, flash floods and mud along Cuddy Creek, fire evacuation control, county roadwork",
      history: "None confirmed yet: the Kern County Fire page Gemini cited (a Dec 23 to 26 storm) did not load for Claude.",
      alternate: "From Lake of the Woods, Lockwood Valley Rd south to SR-33, or Cuddy Valley Rd, Mil Potrero Hwy and Cerro Noroeste Rd to SR-166" },
    { n: 4, kind: "c", road: "Cuddy Valley Road", from_to: "Lake of the Woods (the Y with Lockwood Valley Rd) west to Mil Potrero Hwy at Pine Mountain Club",
      closes_for: "Deep and drifting snow, black ice, fallen pines, fire, flash-flood debris",
      history: "None confirmed yet: Kern County Public Works' pages refuse automated readers, so Gemini's dates could not be checked.",
      alternate: "From Pine Mountain Club, Mil Potrero Hwy and Cerro Noroeste Rd to SR-166; from Lake of the Woods, Frazier Mountain Park Rd east to I-5 or Lockwood Valley Rd south to SR-33" },
    { n: 5, kind: "c", road: "Mil Potrero Highway", from_to: "Pine Mountain Club west across San Emigdio Mesa to Cerro Noroeste Rd",
      closes_for: "Snow and ice (5,300 to 6,000 ft and up), rock and mud slides, fallen trees, fire",
      history: "None confirmed yet.",
      alternate: "East by Cuddy Valley Rd and Frazier Mountain Park Rd to I-5, or from Lake of the Woods south by Lockwood Valley Rd to SR-33" },
    { n: 6, kind: "c", road: "Cerro Noroeste Road", from_to: "Mil Potrero Hwy west of Pine Mountain Club, north through Los Padres National Forest to SR-166 near Maricopa",
      closes_for: "Deep snow and ice over the high country, slides, washouts, fire",
      history: "None confirmed yet: the page Gemini cited is the county's contact block (Muse, 7 Dec).",
      alternate: "East by Mil Potrero Hwy, Cuddy Valley Rd and Frazier Mountain Park Rd to I-5" },
    { n: 7, kind: "c", road: "Lockwood Valley Road", from_to: "Lake of the Woods south-west past the Chuchupate ranger station and Lockwood Valley to SR-33",
      closes_for: "Snow and ice, creek flooding at the low crossings, slides, fire, Los Padres forest closures",
      history: "Its way south, SR-33, was closed from the Ozena Fire Station (just south of this road) for most of 2023: see road 8. Gemini's forest-closure dates could not be read (the Forest Service page refused the reader).",
      alternate: "Frazier Mountain Park Rd east to I-5, or Cuddy Valley Rd, Mil Potrero Hwy and Cerro Noroeste Rd to SR-166",
      url: "https://dot.ca.gov/caltrans-near-me/district-7/district-7-projects/sr-33-emergency-repairs",
      quote: "just south of Lockwood Valley Road from January 10 until December 18, 2023." },
    { n: 8, kind: "s", road: "SR-33 south: through the Los Padres", from_to: "Lockwood Valley Rd at Ozena south through the forest to Ojai, Ventura and US-101",
      closes_for: "Mud and rock slides, the road giving way, winter washouts, fire",
      history: "Closed Jan 10 to Dec 18, 2023: about 32 miles, Matilija Hot Springs Rd to the Ozena Fire Station, after the winter storms; repairs went on after it reopened, with one-way signals.",
      alternate: "North on SR-33 to SR-166 (west to US-101 at Santa Maria, east to I-5), or back by Lockwood Valley Rd and Frazier Mountain Park Rd to I-5",
      url: "https://dot.ca.gov/caltrans-near-me/district-7/district-7-projects/sr-33-emergency-repairs",
      quote: "Approximately 32 miles of roadway were closed from Matilija Hot Springs Road to the Ozena Fire Station" },
    { n: 9, kind: "s", road: "SR-166: Maricopa", from_to: "Cerro Noroeste Rd and SR-33 near Maricopa, east to I-5 on the valley floor or west through the Cuyama Valley to US-101 at Santa Maria",
      closes_for: "Floods and mudslides in the Cuyama Valley, snow and chain control on the mountain stretches, head-on crashes, culvert and bridge work",
      history: "Caltrans' Maricopa culvert and roadway rehabilitation, post miles 0.0 to 10.2: 26 culverts at 22 places, planned March 2024 to November 2025. Its page lists no lane closures.",
      alternate: "I-5 through Bakersfield (SR-58, SR-46), or US-101 by SR-126 from Santa Clarita",
      url: "https://dot.ca.gov/caltrans-near-me/district-6/district-6-projects/06-0x380",
      quote: "replacing and extending 26 deteriorated culverts at 22 locations along State Route 166 in Kern County." },
    { n: 10, kind: "c", road: "Lebec Road (beside I-5)", from_to: "Frazier Mountain Park Rd (exit 205) north through Lebec to I-5 at exit 207",
      closes_for: "Snow and ice, overflow traffic when the Grapevine shuts, flash floods, CHP metering",
      history: "None confirmed yet: Kern County Public Works' pages refuse automated readers.",
      alternate: "I-5 itself when it is open, or west by Frazier Mountain Park Rd, Cuddy Valley Rd, Mil Potrero Hwy and Cerro Noroeste Rd" }
  ];

  var p = PK_REFS({
    id: "b-routes-ref",
    title: "Every way out: Frazier Park, Pine Mountain Club, Lake of the Woods",
    intro: "Ten roads off the mountain, where each one goes, what closes it and the detour. A closure date is shown only where the page it cites says it.",
    rows: ROUTES,
    head: function (r) { return r.n + ". " + r.road; },
    sub: function (r) { return r.from_to; },
    fields: [["closes_for", "Can close for"], ["history", "Closures on record"], ["alternate", "Detour"]],
    foot: "Gemini's routes file (BAS-GEM-15), second-read by Muse and checked by Claude on 7 Dec 2026. Before you drive, check the road's live status."
  });
  if (!p) return;

  /* The diagram: each road as a line between the places it joins (x grows east, y grows south). Not to scale. */
  var PLACES = { pmc: [92, 150, "Pine Mountain Club", 94, 168, "middle"], low: [182, 162, "Lake of the Woods", 182, 180, "middle"],
    fp: [232, 150, "Frazier Park", 228, 141, "end"], x205: [282, 150, "Exit 205", 288, 141, "start"], leb: [292, 104, "Lebec", 300, 104, "start"],
    gor: [296, 196, "Gorman", 289, 200, "end"], mch: [38, 126, ""], mar: [38, 44, "Maricopa", 45, 59, "start"], oze: [122, 246, "Ozena", 130, 250, "start"] };
  var LINES = {
    1: [[282, 150], [292, 104], [300, 44], [304, 14]], 10: [[272, 146], [282, 106]], 2: [[282, 150], [296, 196], [314, 286]],
    3: [[182, 162], [232, 150], [282, 150]], 4: [[182, 162], [140, 158], [92, 150]], 5: [[92, 150], [38, 126]], 6: [[38, 126], [38, 44]],
    7: [[182, 162], [150, 210], [122, 246]], 8: [[122, 246], [112, 290]], 9: [[6, 44], [38, 44], [300, 44]]
  };
  var ENDS = [[304, 12, "Bakersfield", "end"], [314, 296, "Castaic · LA", "end"], [112, 300, "Ojai · Ventura", "start"], [4, 36, "Santa Maria", "start"], [354, 226, "SR-14", "end"]];
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function pts(a) { return a.map(function (q) { return q.join(","); }).join(" "); }
  function mid(a) { var i = Math.floor((a.length - 1) / 2), q = a[i], r = a[i + 1]; return [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; }

  var wrap = document.createElement("figure"); wrap.className = "b-ways";
  var svg = s("svg", { viewBox: "0 0 360 300", role: "img", "aria-label": "Diagram of the ten roads off the mountain and where they lead" });
  svg.appendChild(s("polyline", { points: "296,196 352,212", class: "b-way-x" }));          // SR-138 east from Gorman: a detour, not one of the ten
  var cards = p.querySelectorAll("details.pk-ref"), ways = {};
  ROUTES.forEach(function (r, i) {
    var g = s("g", { class: "b-way b-way-" + r.kind, tabindex: "0", role: "button", "aria-label": r.n + ". " + r.road });
    g.appendChild(s("polyline", { points: pts(LINES[r.n]), class: "b-way-hit" }));
    g.appendChild(s("polyline", { points: pts(LINES[r.n]), class: "b-way-line" }));
    var m = mid(LINES[r.n]), c = s("circle", { cx: m[0], cy: m[1], r: 7.5, class: "b-way-dot" }), t = s("text", { x: m[0], y: m[1] + 3, class: "b-way-n" });
    t.textContent = r.n; g.appendChild(c); g.appendChild(t);
    function go() { var d = cards[i]; if (!d) return; d.open = true; light(r.n); d.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
    g.addEventListener("click", go);
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    if (cards[i]) cards[i].addEventListener("toggle", function () { if (cards[i].open) light(r.n); });
    ways[r.n] = g; svg.appendChild(g);
  });
  Object.keys(PLACES).forEach(function (k) {
    var q = PLACES[k]; svg.appendChild(s("circle", { cx: q[0], cy: q[1], r: 3.2, class: "b-way-town" }));
    if (!q[2]) return;
    var t = s("text", { x: q[3], y: q[4], class: "b-way-label", "text-anchor": q[5] }); t.textContent = q[2]; svg.appendChild(t);
  });
  ENDS.forEach(function (e) { var t = s("text", { x: e[0], y: e[1], class: "b-way-end", "text-anchor": e[3] }); t.textContent = e[2]; svg.appendChild(t); });
  function light(n) { Object.keys(ways).forEach(function (k) { ways[k].classList.toggle("on", +k === n); }); }
  wrap.appendChild(svg);
  var cap = document.createElement("figcaption");
  cap.appendChild(document.createTextNode("How the roads join, not to scale: thick lines are I-5, medium the state highways, thin the county roads. Tap a road for its card. Live status: "));
  var a = document.createElement("a"); a.href = QUICKMAP; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Caltrans QuickMap ↗"; cap.appendChild(a);
  cap.appendChild(document.createTextNode(" (state highways), or call 1-800-427-7623."));
  wrap.appendChild(cap);
  p.insertBefore(wrap, p.querySelector(".row") || p.querySelector(".pk-refs-list"));
  window.__bastionRoutes = { rows: ROUTES.length, light: light };
})();

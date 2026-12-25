/* Sourced reference panels (Claude, 2026-11-24, upgraded with live filter): what an AI contributor
   found for a pillar, each row with the page it came from and that page's own words, so any line can be checked in one tap.
   PK_REFS({ title, intro, rows, head, sub, fields }) adds a .glass panel. On a pillar whose sections the kit turns into tabs it joins
   the grid as one more tab; on a pillar with its own tabs it sits under them, so their tabs keep working. Every value is set as text,
   never as markup, and a link is drawn only for an https address. */
(function () {
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function str(v) { return v == null ? "" : String(v); }
  /* On a pillar with its own tabs the panels sit under them, so they used to follow every tab and push the pillar's own tools
     thousands of pixels down (Muse's phone walks, 12 Dec 2026: Argus and Kairos at 10,000-12,000 px). They now sit in one closed
     fold, "Sources behind this pillar", that says how many panels and rows it holds; a link or a reveal opens it (PK.reveal). */
  function place(p) {
    var main = document.querySelector("main"); if (!main) return;
    var grid = main.querySelector(":scope > section.grid"), own = main.querySelector(":scope > .tabs:not(.pk-tabs)");
    if (grid && !own) { grid.appendChild(p); return; }
    var w = main.querySelector(":scope > .pk-refs-after");
    if (!w) {
      w = el("details", "pk-refs-after glass"); var s = el("summary", "pk-refs-fold"); s.appendChild(el("b", null, "Sources behind this pillar")); s.appendChild(el("span", "pill"));
      w.appendChild(s); main.appendChild(w);
    }
    w.appendChild(p);
    var ps = w.querySelectorAll(":scope > .pk-refs"), n = 0; Array.prototype.forEach.call(ps, function (x) { n += x.querySelectorAll(".pk-ref").length; });
    w.querySelector(".pk-refs-fold .pill").textContent = ps.length + (ps.length === 1 ? " panel · " : " panels · ") + n + " sourced rows";
  }
  window.PK_REFS = function (o) {
    if (!o || !o.rows || !o.rows.length) return null;
    var p = el("section", "glass pk-refs"); if (o.id) p.id = o.id;
    p.appendChild(el("h2", null, o.title));
    if (o.intro) p.appendChild(el("p", "sub", o.intro));
    var list = el("div", "pk-refs-list");
    var items = [];
    if (o.rows.length >= 8) {
      var bar = el("div", "row");
      bar.style.marginTop = "8px";
      var inp = document.createElement("input");
      inp.type = "search";
      inp.placeholder = "Filter " + o.rows.length + " sourced entries…";
      inp.setAttribute("aria-label", "Filter " + str(o.title));
      inp.style.flex = "1 1 200px";
      var cnt = el("span", "pill", o.rows.length + " / " + o.rows.length);
      /* nothing matches: say so and offer the way back, never a blank panel (Muse's phone walks, 12 Dec 2026) */
      var none = el("p", "pk-refs-none"); none.hidden = true; none.setAttribute("role", "status");
      var clear = el("button", "btn quiet small", "Show all " + o.rows.length); clear.type = "button";
      clear.addEventListener("click", function () { inp.value = ""; inp.dispatchEvent(new Event("input")); inp.focus(); });
      inp.addEventListener("input", function () {
        var q = inp.value.trim().toLowerCase();
        var shown = 0;
        items.forEach(function (it) {
          var hit = !q || it.hay.indexOf(q) >= 0;
          it.el.hidden = !hit;
          if (hit) shown++;
        });
        cnt.textContent = shown + " / " + o.rows.length;
        none.hidden = shown > 0;
        if (!shown) { none.textContent = "No entry matches \u201c" + inp.value.trim() + "\u201d. "; none.appendChild(clear); }
      });
      bar.appendChild(inp);
      bar.appendChild(cnt);
      p.appendChild(bar);
      p.appendChild(none);
    }
    o.rows.forEach(function (r) {
      var d = el("details", "pk-ref"), s = el("summary"), sub = str(o.sub ? o.sub(r) : "");
      var headTxt = str(o.head(r));
      s.appendChild(el("b", null, headTxt)); if (sub && sub !== "null" && sub !== "undefined") s.appendChild(el("span", null, sub));
      d.appendChild(s);
      var body = el("div", "pk-ref-body");
      var parts = [headTxt, sub];
      (o.fields || []).forEach(function (f) {
        var v = r[f[0]]; if (v == null || v === "") return;
        var valTxt = Array.isArray(v) ? v.join(", ") : str(v);
        parts.push(valTxt);
        var row = el("p"); row.appendChild(el("i", null, f[1] + ": ")); row.appendChild(document.createTextNode(valTxt)); body.appendChild(row);
      });
      if (r.quote) { parts.push(str(r.quote)); body.appendChild(el("blockquote", null, str(r.quote))); }
      if (/^https:\/\//.test(str(r.url))) { var a = el("a", "pk-ref-src", "Open the source ↗"); a.href = r.url; a.target = "_blank"; a.rel = "noopener"; body.appendChild(a); }
      d.appendChild(body); list.appendChild(d);
      items.push({ el: d, hay: parts.join(" ").toLowerCase() });
    });
    p.appendChild(list);
    p.appendChild(el("p", "pk-refs-foot", o.foot || "Sourced reference rows with verbatim citations. Open the primary source before relying on a statutory figure."));
    place(p);
    /* the place pages shelve these panels (22 Dec 2026): a fresh device still has real, sourced things to open */
    (window.PK_REFS_LIST = window.PK_REFS_LIST || []).push({ id: o.id || "", title: str(o.title), intro: str(o.intro), n: o.rows.length, el: p });
    try { dispatchEvent(new Event("pk:refs")); } catch (_) { /* an old browser */ }
    return p;
  };
})();

/* "Look it up" (22 Dec 2026, Joseph's second-room brief: "one calm 'Look it up' page per app with a search box, not a wall"; "Hide notes
   about how it was made ... Keep the source link and date"). On a pillar that opens as a place, every PK_REFS call adds a topic to one
   section instead of a panel of its own: a search box over every answer, then the topics, each closed. A topic's rows are built the first
   time it opens, and a search shows at most 20 answers at a time, so the page stays a few screens long whatever the pillar holds (Garage's
   panels were 52,000 px tall). Notes about who found or scored a row are kept out of what is shown; the date it was checked stays. The
   pillars that keep their own design (mythos, kin, ambrosia, demeter, artemis, continuity, privacy) keep the panels above. */
(function () {
  var b = document.body; if (!b || !b.hasAttribute("data-place") || /\/pillars\/(mythos|kin|ambrosia|demeter|artemis|continuity|privacy)\//.test(location.pathname)) return;
  var full = window.PK_REFS; if (!full) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function str(v) { return v == null ? "" : String(v); }
  var MADE = /\b(Gemini|Claude|Muse|Grok|ChatGPT|Astra|scored|second read|homework|[A-Z]{3}-(GEM|MUS|GPT|CAR|GRK)-\d+|run \d+|r\d{1,2}\b)/i;
  /* keep the sentences that say something about the subject; drop the ones about how the panel was made */
  function plain(t) { t = str(t); if (!MADE.test(t)) return t; return t.split(/(?<=[.;!?])\s+/).filter(function (s) { return !MADE.test(s); }).join(" ").trim(); }
  var MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  function checked(foot) {   // the latest date the foot names ("scored 11 Dec 2026" beats "Gemini, 8 Dec 2026")
    var best = null, m, re = /(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?(?: (\d{4}))?/g, yr = (str(foot).match(/\b(20\d\d)\b/) || [])[1] || "2026";
    while ((m = re.exec(str(foot)))) { var d = new Date(+(m[3] || yr), MON[m[2]], +m[1]); if (!best || d > best) best = d; }
    return best ? best.getDate() + " " + Object.keys(MON)[best.getMonth()] + " " + best.getFullYear() : "";
  }
  var box = null, topics = [], input = null, results = null, count = null, total = 0;
  function rowEl(o, r, topic) {
    var d = el("details", "pk-ref"), s = el("summary"), sub = str(o.sub ? o.sub(r) : "");
    s.appendChild(el("b", null, str(o.head(r)))); if (sub && sub !== "null" && sub !== "undefined") s.appendChild(el("span", null, plain(sub)));
    if (topic) s.appendChild(el("span", "pk-ref-topic", topic)); d.appendChild(s);
    var body = el("div", "pk-ref-body");
    (o.fields || []).forEach(function (f) { var v = r[f[0]]; if (v == null || v === "") return; var row = el("p"); row.appendChild(el("i", null, f[1] + ": ")); row.appendChild(document.createTextNode(Array.isArray(v) ? v.join(", ") : str(v))); body.appendChild(row); });
    if (r.quote) body.appendChild(el("blockquote", null, str(r.quote)));
    if (/^https:\/\//.test(str(r.url))) { var a = el("a", "pk-ref-src", "Open the source ↗"); a.href = r.url; a.target = "_blank"; a.rel = "noopener"; body.appendChild(a); }
    d.appendChild(body); return d;
  }
  function hay(o, r) { var p = [o.head(r), o.sub ? o.sub(r) : "", r.quote]; (o.fields || []).forEach(function (f) { p.push(r[f[0]]); }); return p.join(" ").toLowerCase(); }
  var limit = 20;
  function search() {
    var q = input.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    box.classList.toggle("is-searching", words.length > 0); results.replaceChildren();
    if (!words.length) { count.textContent = ""; return; }
    var hits = [];
    topics.forEach(function (t) { t.o.rows.forEach(function (r, i) { if (!t.hay) t.hay = t.o.rows.map(function (x) { return hay(t.o, x); }); var h = t.hay[i]; if (words.every(function (w) { return h.indexOf(w) >= 0; })) hits.push([t, r]); }); });
    hits.slice(0, limit).forEach(function (x) { results.appendChild(rowEl(x[0].o, x[1], x[0].title)); });
    count.textContent = hits.length ? (hits.length > limit ? "The first " + limit + " of " + hits.length + " answers" : hits.length + (hits.length === 1 ? " answer" : " answers")) : "Nothing matches \u201c" + input.value.trim() + "\u201d. Try fewer words.";
    if (hits.length > limit) { var more = el("button", "btn quiet small", "Show more"); more.type = "button"; more.addEventListener("click", function () { limit += 20; search(); }); results.appendChild(more); }
  }
  function make() {
    box = el("section", "glass pk-lookup"); box.id = "look-it-up";
    box.appendChild(el("h2", null, "Look it up"));
    box.appendChild(el("p", "sub", "Answers from manuals, laws and official pages, each with the page it came from. Search, or open a topic."));
    var lab = el("label", "pk-lookup-q"); input = el("input"); input.type = "search"; input.setAttribute("enterkeyhint", "search"); input.setAttribute("aria-label", "Search the answers"); lab.appendChild(input); box.appendChild(lab);
    count = el("p", "pk-lookup-count"); count.setAttribute("role", "status"); box.appendChild(count);
    results = el("div", "pk-lookup-hits"); box.appendChild(results);
    box.appendChild(el("div", "pk-lookup-topics"));
    var t = 0; input.addEventListener("input", function () { clearTimeout(t); limit = 20; t = setTimeout(search, 160); });
    var main = document.querySelector("main"), grid = main && main.querySelector(":scope > section.grid"), own = main && main.querySelector(":scope > .tabs:not(.pk-tabs)");
    if (grid && !own) grid.appendChild(box); else if (main) main.appendChild(box);
  }
  window.PK_REFS = function (o) {
    if (!o || !o.rows || !o.rows.length) return null;
    if (!box) make();
    var title = plain(o.title) || str(o.title), intro = plain(o.intro), date = checked(o.foot);
    var d = el("details", "pk-topic"); if (o.id) d.id = o.id;
    var s = el("summary"); s.appendChild(el("b", null, title));
    s.appendChild(el("span", null, o.rows.length + (o.rows.length === 1 ? " answer" : " answers") + (intro && intro !== title ? " · " + intro : ""))); d.appendChild(s);
    var list = el("div", "pk-refs-list"); d.appendChild(list);
    var foot = el("p", "pk-refs-foot", (date ? "Checked " + date + ". " : "") + "Open the source before relying on a figure."); d.appendChild(foot);
    d.addEventListener("toggle", function () { if (d.open && !list.firstChild) o.rows.forEach(function (r) { list.appendChild(rowEl(o, r)); }); });
    box.querySelector(".pk-lookup-topics").appendChild(d);
    var tp = { o: o, title: title, el: d }; topics.push(tp); total += o.rows.length;
    input.placeholder = "Search " + total + " answers";
    (window.PK_REFS_LIST = window.PK_REFS_LIST || []).push({ id: o.id || "", title: title, intro: intro, n: o.rows.length, el: d });
    try { dispatchEvent(new Event("pk:refs")); } catch (_) { /* an old browser */ }
    return d;
  };
  window.PK_REFS.full = full;

  /* Loaded when asked for (22 Dec 2026, step 3 of the second-room brief: "load reference data only when it's opened"). A place lists its
     reference files as <script type="text/x-pk-refs" data-src="research-r6.js">, which the browser does not run. They are fetched, in
     order, the first time the "Look it up" section or the shelves come near the screen, the search box is touched, or the address
     names a topic; until then the section shows its search box and says the answers are on their way. */
  function lazyLoad() {
    var tags = Array.prototype.slice.call(document.querySelectorAll('script[type="text/x-pk-refs"][data-src]')); if (!tags.length) return;
    if (!box) make();
    var wait = el("p", "pk-lookup-wait", "Opening the answers…"); box.querySelector(".pk-lookup-topics").appendChild(wait);
    var started = false;
    function go() {
      if (started) return; started = true; if (io) io.disconnect();
      var left = tags.length;
      tags.forEach(function (t) { var sc = document.createElement("script"); sc.src = t.dataset.src; sc.async = false; sc.onload = sc.onerror = function () { if (--left === 0) { wait.remove(); if (input.value.trim()) search(); var h = location.hash.slice(1); if (h) { var n = document.getElementById(h); if (n && window.PK && PK.reveal) PK.reveal(n); } } }; document.body.appendChild(sc); });
    }
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) go(); }, { rootMargin: "500px 0px" }) : null;
    /* the shelves sit near the first screen, so watching them waits for his first scroll or touch: a page left alone does no work (PERF-1) */
    if (io) { io.observe(box); var sh = document.querySelector("[data-place-shelves]"); if (sh) { var arm = function () { removeEventListener("scroll", arm); removeEventListener("pointerdown", arm); if (!started) io.observe(sh); }; addEventListener("scroll", arm, { passive: true }); addEventListener("pointerdown", arm, { passive: true }); } } else go();
    input.addEventListener("focus", go); input.addEventListener("input", go);
    if (location.hash.length > 1 && !document.getElementById(location.hash.slice(1))) go();
    window.PK_REFS.load = go;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lazyLoad); else lazyLoad();
})();

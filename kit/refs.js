/* Sourced reference panels (Claude, 2026-11-24, upgraded with live filter): what an AI contributor
   found for a pillar, each row with the page it came from and that page's own words, so any line can be checked in one tap.
   PK_REFS({ title, intro, rows, head, sub, fields }) adds a .glass panel. On a pillar whose sections the kit turns into tabs it joins
   the grid as one more tab; on a pillar with its own tabs it sits under them, so their tabs keep working. Every value is set as text,
   never as markup, and a link is drawn only for an https address. */
(function () {
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function str(v) { return v == null ? "" : String(v); }
  function place(p) {
    var main = document.querySelector("main"); if (!main) return;
    var grid = main.querySelector(":scope > section.grid"), own = main.querySelector(":scope > .tabs:not(.pk-tabs)");
    if (grid && !own) grid.appendChild(p); else { var w = main.querySelector(":scope > .pk-refs-after"); if (!w) { w = el("div", "pk-refs-after"); main.appendChild(w); } w.appendChild(p); }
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
      inp.addEventListener("input", function () {
        var q = inp.value.trim().toLowerCase();
        var shown = 0;
        items.forEach(function (it) {
          var hit = !q || it.hay.indexOf(q) >= 0;
          it.el.hidden = !hit;
          if (hit) shown++;
        });
        cnt.textContent = shown + " / " + o.rows.length;
      });
      bar.appendChild(inp);
      bar.appendChild(cnt);
      p.appendChild(bar);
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
    place(p); return p;
  };
})();

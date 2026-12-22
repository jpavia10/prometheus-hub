/* Polis · Civic & Legal Watch (Kern County / the mountain community / CA protections). window.POLIS = { DIRECTORY, data } */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile } = PK;
  const S = store("polis"), app = $("#app");

  const DIRECTORY = [
    { id: "kern-bldg", level: "County", agency: "Kern County Building & Safety", scope: "Residential permits, electrical/structural inspections, Hearth rehab compliance", contact: "(661) 862-8650 · kernpublicworks.com" },
    { id: "kern-assessor", level: "County", agency: "Kern County Assessor-Recorder", scope: "Property tax rolls, Prop 19 / exemptions, recorded deeds & parcel maps", contact: "(661) 868-3485 · assessor.kerncounty.com" },
    { id: "kcfd-57", level: "Local", agency: "Kern County Fire Station 57", scope: "PRC 4291 100-ft defensible space inspections & hazard abatement", contact: "(661) 245-3706 · 1420 Mt Pinos Way" },
    { id: "fppud", level: "Local", agency: "local public utility district", scope: "Mountain community water service, meter & boil/conservation advisories", contact: "(661) 245-3734 · 4020 Park Dr" },
    { id: "kern-elections", level: "County", agency: "Kern County Elections & Voter Lookup", scope: "Registration verification, vote-by-mail tracking, local district ballots", contact: "(661) 868-3590 · kernvote.com" },
    { id: "ca-cslb", level: "State", agency: "CA Contractors State License Board (CSLB)", scope: "License bond and workers' comp verification before hiring contractors over 500 dollars", contact: "(800) 321-2752 · cslb.ca.gov" },
    { id: "ca-drop", level: "State", agency: "CA Privacy Protection Agency · DROP", scope: "California Delete Act data-broker mass opt-out compliance watch", contact: "cppa.ca.gov · coordinate with Privacy pillar" },
  ];

  const SEED_WATCHES = [
    { id: "pw-1", jurisdiction: "Local", title: "PRC 4291 100-ft Defensible Space Inspection Window", rule: "Clear dead brush within 30 ft and thin fuels to 100 ft ahead of June inspection", due: "2027-05-15", status: "watching" },
    { id: "pw-2", jurisdiction: "County", title: "Kern County Property Tax Installment Check", rule: "Verify installment schedule in Records pillar (Dec 10 / Apr 10 delinquency cutoffs)", due: "2026-12-10", status: "action-needed" },
    { id: "pw-3", jurisdiction: "State", title: "CSLB Contractor License & Bond Check (Hearth Phase Gate)", rule: "Verify active Class B / C license & workers' comp on cslb.ca.gov before deposits > 10%", due: "", status: "watching" },
  ];

  if (!S.get("seededV1", false) && !S.list("watches").length) {
    S.set("watches", SEED_WATCHES);
    S.set("seededV1", true);
  }

  window.POLIS = {
    DIRECTORY, busFor: (...a) => busFor(...a),
    data: () => ({
      watches: S.list("watches"),
      notes: S.list("notes"),
      directory: DIRECTORY,
    }),
  };

  let tab = "watches";
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Polis views">
      <button class="tab" type="button" role="tab" data-tab="watches" aria-selected="true">Your watches</button>
      <button class="tab" type="button" role="tab" data-tab="rules" aria-selected="false">County rules</button>
      <button class="tab" type="button" role="tab" data-tab="ballot" aria-selected="false">Ballot notes</button>
      <button class="tab" type="button" role="tab" data-tab="dir" aria-selected="false">Who to call</button>
    </div>
    <section id="po-pane-watches" class="grid">
      <div class="glass span-6">
        <h2>Add a watch</h2>
        <form class="form" id="po-wform">
          <label class="f wide">What to watch<input name="title" required maxlength="120" placeholder="A permit, a county rule, a contractor check…"></label>
          <label class="f">Date<input name="due" type="date"></label>
          <details class="po-more wide"><summary>More</summary>
            <label class="f">Who it's with<select name="jurisdiction"><option>Local</option><option>County</option><option>State</option><option>Federal</option></select></label>
            <label class="f wide">What it asks of you<input name="rule" maxlength="200" placeholder="The rule, the inspection item or the deadline"></label>
          </details>
          <button class="btn" type="submit">Watch it</button>
        </form>
      </div>
      <details class="glass lit span-6 po-chartbox" id="po-chartbox">
        <summary><h2>Local to federal, at a glance</h2></summary>
        <p class="sub">How many watches you have at each level, and how many need action.</p>
        <canvas id="po-chart" style="width:100%;height:190px;display:block;margin-top:8px"></canvas>
      </details>
      <div class="glass span-12">
        <h2>Your watchlist</h2>
        <div id="po-plate" class="po-plate"></div>
        <div id="po-watches" style="margin-top:8px"></div>
      </div>
    </section>
    <section id="po-pane-rules" class="grid" hidden>
      <div class="glass span-12">
        <h2>Kern County rules a homeowner runs into</h2>
        <p class="sub">Each rule in the county's own words, with a link to where it says so.</p>
        <label class="f wide" style="display:block;margin:6px 0 10px">Search<input id="po-rq" type="search" placeholder="fence, deck, June 1, dogs, permit…"></label>
        <div id="po-rules"></div>
      </div>
    </section>
    <section id="po-pane-ballot" class="grid" hidden>
      <div class="glass span-12">
        <h2>Your ballot and hearing notebook</h2>
        <p class="sub">Keep what you've checked apart from what you still want to find out.</p>
        <form class="form" id="po-nform">
          <label class="f">Measure / Topic<input name="topic" required maxlength="80" placeholder="Kern Bond, CA Prop, FPPUD Rate Hearing..."></label>
          <label class="f">Classification<select name="kind"><option value="verified-fact">Verified Fact</option><option value="fiscal-impact">Fiscal Impact</option><option value="open-question">Open Question</option></select></label>
          <label class="f wide">Note<input name="text" required maxlength="240" placeholder="Key language, effective date, or fiscal summary"></label>
          <button class="btn" type="submit">Keep note</button>
        </form>
        <p id="po-noteplate" class="po-noteplate"></p>
        <div id="po-notes" style="margin-top:12px"></div>
      </div>
    </section>
    <section id="po-pane-dir" class="grid" hidden>
      <div class="glass span-12">
        <h2>Local, county, and state directory</h2>
        <div id="po-dir"></div>
      </div>
    </section>`;

  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    ["watches", "rules", "ballot", "dir"].forEach((k) => { $("#po-pane-" + k).hidden = k !== next; });
  }
  /* 2026-12-17 (task-level probe): a tab picked by hand is a place in the address, so a reload keeps it and Back steps back to it;
     the room's #po-nform still opens the hearing notebook */
  const TABS = ["watches", "rules", "ballot", "dir"];
  const fromHash = () => { const k = location.hash.slice(1); switchTab(TABS.includes(k) ? k : k === "po-nform" ? "ballot" : "watches"); };
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    const was = tab; switchTab(b.dataset.tab);
    if (was !== b.dataset.tab) try { history.pushState({ poTab: b.dataset.tab }, "", "#" + b.dataset.tab); } catch (_) { /* fine */ }
  }));
  window.addEventListener("popstate", fromHash);
  if (location.hash) fromHash();

  function emitStore() {
    window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "polis", k: "watches" } }));
  }

  const NEXT_STATUS = { watching: "action-needed", "action-needed": "resolved", resolved: "watching" };
  /* What the shared calendar should hold for a watch (22 Dec 2026). A watch cycled to resolved stayed on the shared calendar as an open
     deadline, so Kairos and the hub kept showing it; a resolved one now comes off, and one taken back to watching goes back on if it
     has a date it was published with. */
  function busFor(w, wasPublished) {
    if (!w || !w.due) return wasPublished ? "unpublish" : null;
    if (w.status === "resolved") return wasPublished ? "unpublish" : null;
    return wasPublished ? "publish" : null;
  }
  const publishedRefs = () => new Set((window.PB ? PB.deadlines.list() : []).filter((d) => d.source === "polis").map((d) => d.ref));
  function syncBus(w, was) {
    if (!window.PB) return;
    const act = busFor(w, was);
    if (act === "unpublish") PB.deadlines.unpublish("polis", w.id);
    else if (act === "publish") PB.deadlines.publish({ title: `Polis: ${w.title}`, date: w.due, source: "polis", kind: "civic", ref: w.id });
  }
  /* The room's one verb (22 Dec 2026, second room): change one watch, keep the shared calendar in step, and hand back an Undo that puts the
     whole list back exactly as it was. */
  window.POLIS.save = (id, patch) => {
    const before = S.list("watches"), w = before.find((x) => x && x.id === id); if (!w) return null;
    const was = publishedRefs().has(id) || !!w.published, next = { ...w, ...patch, ...(was ? { published: true } : {}) };
    S.update("watches", id, next); syncBus(next, was); paint(); emitStore();
    return () => { S.set("watches", before); syncBus(w, was); paint(); emitStore(); };
  };
  const PILL = { watching: "pill", "action-needed": "pill hot", resolved: "pill good" };
  const SAY_STATUS = { watching: "watching", "action-needed": "needs action", resolved: "done" };

  function paint() {
    const D = window.POLIS.data();
    const cv = document.getElementById("po-chart");
    if (cv) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(220, cv.clientWidth || 420), H = cv.clientHeight || 190;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const lvls = ["Local", "County", "State", "Federal"];
      const counts = lvls.map((l) => {
        const sub = D.watches.filter((w) => (w.jurisdiction || "Local") === l);
        return { l, total: sub.length, urgent: sub.filter((w) => w.status === "action-needed").length };
      });
      const maxC = Math.max(2, ...counts.map((c) => c.total));
      counts.forEach((c, idx) => {
        const y = 26 + idx * 38, bw = (W - 140) * (c.total / maxC), uw = (W - 140) * (c.urgent / maxC);
        g.font = "12px system-ui, sans-serif"; g.fillStyle = "#eef4ff"; g.fillText(`${c.l} (${c.total})`, 10, y + 14);
        g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(105, y, W - 125, 20);
        g.fillStyle = "#ffd43b"; g.fillRect(105, y, bw, 20);
        if (uw > 0) { g.fillStyle = "#ff6b6b"; g.fillRect(105, y, uw, 20); }
      });
      g.font = "10px system-ui, sans-serif"; g.fillStyle = "#ffd43b"; g.fillText("Total Watched", 105, 14);
      g.fillStyle = "#ff6b6b"; g.fillText("Action Needed", 205, 14);
    }
    const watches = [...D.watches].sort((a, b) => (a.status === "action-needed" ? 0 : 1) - (b.status === "action-needed" ? 0 : 1));
    const actN = D.watches.filter((w) => w.status === "action-needed").length;
    const resN = D.watches.filter((w) => w.status === "resolved").length;
    const today0 = new Date(); today0.setHours(0, 0, 0, 0);
    const dated = D.watches.filter((w) => w.due && w.status !== "resolved")
      .map((w) => ({ w, t: new Date(w.due + "T00:00:00") })).filter((x) => !isNaN(x.t))
      .sort((a, b) => a.t - b.t);
    /* the next date is the next one ahead; a date already past is counted as past, not offered as next (22 Dec 2026) */
    const past = dated.filter((x) => x.t < today0).length, nx = dated.find((x) => x.t >= today0) || null;
    const nxDays = nx ? Math.round((nx.t - today0) / 86400000) : null;
    const nxDist = nx ? (nxDays === 0 ? "TODAY" : `IN ${nxDays}D`) + (past ? ` · ${past} PAST` : "") : past ? `${past} PAST, NONE AHEAD` : "NONE ON FILE";
    $("#po-plate").replaceChildren(
      h("div.po-cell", null, h("span.po-num", null, String(D.watches.length)), h("span.po-lab", null, "On the docket")),
      h("div.po-cell" + (actN ? ".bad" : ""), null, h("span.po-num", null, String(actN)), h("span.po-lab", null, "Action needed")),
      h("div.po-cell", null, h("span.po-num", null, String(resN)), h("span.po-lab", null, "Resolved")),
      h("div.po-cell", null, h("span.po-num.date", null, nx ? nx.w.due : "—"), h("span.po-lab", null, `Next date · ${nxDist}`))
    );
    $("#po-watches").replaceChildren(...(watches.length ? watches.map((w) => h("div.kv.po-wrow.st-" + (w.status || "watching"), null,
      h("span", null, h("b", null, w.title), " ", h("span." + (PILL[w.status] || "pill"), null, SAY_STATUS[w.status] || "watching"), h("br"),
        h("span.stat-s", null, `${w.jurisdiction}${w.due ? " · due " + w.due : ""}${w.rule ? " · " + w.rule : ""}`)),
      h("span", { style: "display:flex;gap:6px;flex-wrap:wrap" },
        h("a.btn.quiet.small", {href:"chronology/?watch="+encodeURIComponent(w.id)}, "History"),
        h("button.btn.quiet.small", { type: "button", onclick: () => { const was = publishedRefs().has(w.id) || !!w.published, next = { ...w, status: NEXT_STATUS[w.status] || "watching" }; S.update("watches", w.id, { status: next.status, ...(was ? { published: true } : {}) }); syncBus(next, was); paint(); emitStore(); } }, "Change state"),
        w.due ? h("button.btn.quiet.small", { type: "button", onclick: () => { if (window.PB) PB.deadlines.publish({ title: `Polis: ${w.title}`, date: w.due, source: "polis", kind: "civic", ref: w.id }); toast("On your calendar now"); } }, "Calendar") : null,
        h("button.btn.quiet.small", { type: "button", onclick: () => { S.remove("watches", w.id); if (window.PB) PB.deadlines.unpublish("polis", w.id); paint(); emitStore(); } }, "Remove"))
    )) : [h("p.empty", null, "Nothing on your watchlist. Add a permit, a rule or a check above.")]));

    const notes = [...D.notes].sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
    const kindLab = [["verified-fact", "Verified fact"], ["fiscal-impact", "Fiscal impact"], ["open-question", "Open question"]];
    $("#po-noteplate").textContent = [`${notes.length} on file`,
      ...kindLab.filter(([k]) => notes.some((n) => n.kind === k)).map(([k, lab]) => `${lab} ${notes.filter((n) => n.kind === k).length}`)].join(" · ");
    $("#po-notes").replaceChildren(...(notes.length ? notes.map((n) => h("div.kv.po-nrow", null,
      h("span", null, h("b", null, n.topic), " ", h("span.pill.nk-" + n.kind, null, ({ "verified-fact": "checked", "fiscal-impact": "money", "open-question": "open question" })[n.kind] || n.kind), h("br"), h("span.stat-s", null, n.text)),
      h("button.btn.quiet.small", { type: "button", onclick: () => { S.remove("notes", n.id); paint(); emitStore(); } }, "Remove")
    )) : [h("p.empty", null, "No notes yet.")]));

    const dirKids = [];
    ["Local", "County", "State", "Federal"].forEach((lv) => {
      const sub = D.directory.filter((d) => d.level === lv);
      if (!sub.length) return;
      dirKids.push(h("div.po-dirhead", null,
        h("span.po-dirname", null, lv),
        h("span.po-dircount", null, `${sub.length} on file`)));
      sub.forEach((d) => dirKids.push(h("div.kv.po-drow", null,
        h("span", null, h("b", null, d.agency), " ", h("span.pill", null, d.level), h("br"), h("span.stat-s", null, `${d.scope} · ${d.contact}`)),
        h("button.btn.quiet.small", { type: "button", onclick: () => {
          S.add("watches", { jurisdiction: d.level, title: `Check ${d.agency}`, rule: d.scope, due: "", status: "watching" });
          toast(`Added ${d.agency} to watchlist`);
          switchTab("watches");
          paint();
          emitStore();
        } }, "Watch")
      )));
    });
    $("#po-dir").replaceChildren(...dirKids);
  }

  /* POL-GEM-04 (2026-11-19): the checked Kern County rules (window.POLIS_KERN_RULES, kern-rules.js), searchable; Watch puts one on the watchlist. */
  function paintRules() {
    const box = $("#po-rules"); if (!box || !window.POLIS_KERN_RULES) return;
    const q = ($("#po-rq").value || "").toLowerCase();
    const all = window.POLIS_KERN_RULES.filter((r) => !q || (r.topic + " " + r.rule + " " + r.code_section + " " + r.quote).toLowerCase().includes(q));
    /* a page of eight, then Show more: the whole list ran to about nine phone screens (22 Dec 2026) */
    const rows = q || paintRules.all ? all : all.slice(0, 8), more = all.length - rows.length;
    box.replaceChildren(h("p.stat-s", null, `${all.length} of ${window.POLIS_KERN_RULES.length} rules`), ...rows.map((r) => h("div.kv.po-drow", null,
      h("span", null, h("b", null, r.topic), " ", h("span.pill", null, r.code_section), h("br"), r.rule, h("br"),
        h("q.stat-s", { style: "display:block;margin:4px 0;font-style:italic" }, r.quote), r.note ? h("span.stat-s", { style: "display:block" }, "Note: " + r.note) : null,
        h("a.stat-s", { href: r.url, target: "_blank", rel: "noopener" }, "source ↗")),
      h("button.btn.quiet.small", { type: "button", onclick: () => {
        S.add("watches", { jurisdiction: "County", title: r.topic, rule: r.rule.slice(0, 200), due: "", status: "watching" });
        toast(`Watching: ${r.topic}`); paint(); emitStore();
      } }, "Watch"))), more > 0 ? h("button.btn.quiet.po-showmore", { type: "button", onclick: () => { paintRules.all = true; paintRules(); } }, `Show ${more} more`) : null);
  }
  if ($("#po-rq")) { $("#po-rq").addEventListener("input", paintRules); paintRules(); }

  $("#po-wform").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const w = S.add("watches", { jurisdiction: f.jurisdiction.value, title: f.title.value.trim(), due: f.due.value, rule: f.rule.value.trim(), status: "watching" });
    if (w.due && window.PB && PB.deadlines) PB.deadlines.publish({ title: `Polis: ${w.title}`, date: w.due, source: "polis", kind: "civic", ref: w.id });
    f.reset();
    toast(w.due ? `Watching “${w.title}”, ${w.due}` : `Watching “${w.title}”`);
    paint();
    emitStore();
  });

  $("#po-nform").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    S.add("notes", { topic: f.topic.value.trim(), kind: f.kind.value, text: f.text.value.trim(), at: day() });
    f.reset();
    toast("Note kept");
    paint();
    emitStore();
  });

  $("#export").onclick = () => download(`polis_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); emitStore(); } catch (e) { toast(e.message); } };

  paint();
  const chartBox = $("#po-chartbox"); if (chartBox) chartBox.addEventListener("toggle", () => { if (chartBox.open) paint(); });

  /* California PRC §4291 Mountain WUI Defensible-Space Self-Audit */
  (function mountPolisWui() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#po-wui-v2")) return;
    const KEY = "prometheus.polis.wuiV1";
    const ITEMS = [
      ["z0_ember", "Zone 0 (0–5 ft): Remove bark mulch, dead leaves & combustible storage against siding/decks"],
      ["z0_vents", "Zone 0 (0–5 ft): Verify 1/8-inch ember-resistant metal mesh on attic, eave & crawlspace vents"],
      ["z0_wood", "Zone 0 (0–5 ft): Stack firewood and spare lumber >= 30 ft uphill/away from house & decks"],
      ["z1_clean", "Zone 1 (5–30 ft): Lean, clean & green — remove dead brush and space shrub islands"],
      ["z1_chimney", "Zone 1 (5–30 ft): Trim tree branches >= 10 ft clear of chimney/stovepipe outlets"],
      ["z2_mow", "Zone 2 (30–100 ft): Cut annual grass <= 4 in height; clear 6 ft vertical ladder fuel under pines"],
      ["signage", "Ingress: High-contrast >= 4-inch reflective street address numbers visible both ways from road"]
    ];
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { return {}; } };
    const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} };
    const sec = h("section.glass", { id: "po-wui-v2", style: "margin-top:14px" });
    host.appendChild(sec);
    function render() {
      const st = read();
      const done = ITEMS.filter(([k]) => !!st[k]).length;
      const pct = Math.round((done / ITEMS.length) * 100);
      sec.innerHTML = `<div class="row-actions" style="justify-content:space-between;align-items:center">
          <h2 style="margin:0">PRC §4291 WUI Defensible-Space Self-Audit</h2>
          <span class="pill${pct < 80 ? " soon" : ""}">${pct}% ready (${done}/${ITEMS.length})</span>
        </div>
        <p class="stat-s" style="margin:6px 0 10px">California Public Resources Code §4291 &amp; Kern County Fire Department inspection items, ahead of the June 1 clearance deadline (Kern County Ordinance Code 8.46, in the Kern County Rules tab).</p>
        <div style="display:grid;gap:6px">${ITEMS.map(([k, l]) => `<label class="check"><input type="checkbox" data-wui="${k}" ${st[k] ? "checked" : ""}> ${l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</label>`).join("")}</div>`;
      sec.querySelectorAll("[data-wui]").forEach((cb) => {
        cb.onchange = () => { const cur = read(); cur[cb.dataset.wui] = cb.checked; write(cur); render(); };
      });
    }
    render();
  })();
})();

/* Demeter · Garden (V4.2): open a bed, record a planting and view its dated care history.
   Beds, plantings and care live in prometheus.demeter.*; a bed's page is its history in date order with what is growing, when
   it was last watered and fed, and when each planting should be ready. Room actions: the herb bed #bed, the water course #care,
   the potting bench #plant. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const G = window.DEMETER_GARDEN;
  const S = store("demeter"), app = $("#app");
  const beds = () => S.list("beds"), plantings = () => S.list("plantings"), cares = () => S.list("care");
  const bedOf = (id) => beds().find((b) => b.id === id);
  const today = () => PK.day();                                    // the day here, not in Greenwich: an evening watering is today
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmtDay = (s) => (s ? new Date(s + "T12:00:00Z").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—");
  const ago = (n) => n == null ? "" : n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Demeter">
      <button class="tab" type="button" role="tab" data-tab="beds" aria-selected="true">Beds</button>
      <button class="tab" type="button" role="tab" data-tab="plant" aria-selected="false">Record a planting</button>
      <button class="tab" type="button" role="tab" data-tab="care" aria-selected="false">Log care</button>
    </div>
    <section id="de-beds" class="de-pane" role="tabpanel" aria-label="Beds"></section>
    <section id="de-plant" class="de-pane" role="tabpanel" aria-label="Record a planting" hidden></section>
    <section id="de-care" class="de-pane" role="tabpanel" aria-label="Log care" hidden></section>`;
  let tab = "beds", open = null, adding = false, forBed = null, forPlanting = null;
  function switchTab(next, keep) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    for (const k of ["beds", "plant", "care"]) $("#de-" + k).hidden = k !== next;
    if (!keep) { const want = next === "beds" && open ? "#bed=" + open : "#" + (next === "beds" ? "beds" : next); if (location.hash !== want) history.replaceState(null, "", want); }
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { if (b.dataset.tab === "beds") open = null; switchTab(b.dataset.tab); }));
  function paint() { if (tab === "beds") paintBeds(); else if (tab === "plant") paintPlant(); else paintCare(); }
  const goBed = (id) => { open = id; adding = false; history.replaceState(null, "", "#bed=" + id); switchTab("beds", true); };

  /* ---------- beds ---------- */
  function bedForm() {
    const f = h("form.glass.de-form", { onsubmit: (e) => { e.preventDefault(); const r = G.bed(Object.fromEntries(new FormData(f).entries())); if (r.error) { toast(r.error); return; } S.set("beds", beds().concat(r.bed)); toast(`“${r.bed.name}” is in the garden.`); goBed(r.bed.id); } },
      h("h2.de-h", null, "Add a bed"),
      h("div.de-fields", null,
        h("label.f", null, "Name", h("input", { name: "name", required: "", maxlength: "80", placeholder: "Herb bed" })),
        h("label.f", null, "Where", h("input", { name: "place", maxlength: "120", placeholder: "By the kitchen door" })),
        h("label.f", null, "Light", h("select", { name: "light" }, h("option", { value: "" }, "—"), ...Object.entries(G.LIGHT).map(([k, v]) => h("option", { value: k }, v)))),
        h("label.f", null, "Soil", h("input", { name: "soil", maxlength: "120", placeholder: "Loam, some clay" })),
        h("label.f", null, "Size", h("input", { name: "size", maxlength: "40", placeholder: "1.2 × 3 m" })),
        h("label.f.wide", null, "Notes", h("textarea.ta", { name: "notes", rows: "2" }))),
      h("div.de-acts", null, h("button.btn", { type: "submit", id: "de-addbed" }, "Add the bed"), h("button.btn.quiet", { type: "button", onclick: () => { adding = false; paint(); } }, "Cancel")));
    return f;
  }
  function paintBeds() {
    const box = $("#de-beds");
    if (open && bedOf(open)) { box.replaceChildren(bedPage(bedOf(open))); return; }
    open = null;
    if (adding) { box.replaceChildren(bedForm()); box.querySelector("input[name=name]").focus(); return; }
    const list = beds(), ps = plantings(), cs = cares(), day = today();
    box.replaceChildren(h("div.glass.de-bar", null, h("p", null, list.length ? `${list.length} bed${list.length === 1 ? "" : "s"}` : "A bed keeps its own history: what went in, when you watered, when it should be ready."), h("button.btn", { type: "button", id: "de-newbed", onclick: () => { adding = true; paint(); } }, "Add a bed")),
      h("ul.de-list", null, ...list.map((b) => { const H = G.history(b, ps, cs, day);
        return h("li", null, h("button.glass.de-card", { type: "button", "data-bed": b.id, onclick: () => goBed(b.id) },
          h("b", null, b.name), h("span.fine", null, [b.place, G.LIGHT[b.light]].filter(Boolean).join(" · ") || " "),
          h("span", null, H.growing.length ? H.growing.map((p) => p.plant).join(", ") : "Nothing growing"),
          h("span.fine", null, H.lastWater ? `Watered ${ago(H.sinceWater)}` : "Not watered yet")));
      })));
  }
  function bedPage(b) {
    const H = G.history(b, plantings(), cares(), today());
    const facts = [["Where", b.place || "—"], ["Light", G.LIGHT[b.light] || "—"], ["Soil", b.soil || "—"], ["Size", b.size || "—"], ["Last watered", H.lastWater ? `${fmtDay(H.lastWater.date)} (${ago(H.sinceWater)})` : "—"], ["Last fed", H.lastFeed ? fmtDay(H.lastFeed.date) : "—"]];
    return h("div.de-bed", null,
      h("div.glass.de-bhead", null,
        h("button.btn.quiet.small", { type: "button", id: "de-back", onclick: () => { open = null; history.replaceState(null, "", "#beds"); paint(); } }, "‹ All beds"),
        h("h2.de-name", null, b.name),
        h("dl.de-facts", null, ...facts.flatMap(([k, v]) => [h("dt", null, k), h("dd", null, v)])),
        b.notes ? h("p.de-notes", null, b.notes) : null,
        h("div.de-acts", null,
          h("button.btn", { type: "button", id: "de-plantbtn", onclick: () => { forBed = b.id; switchTab("plant"); } }, "Record a planting"),
          h("button.btn.quiet", { type: "button", id: "de-carebtn", onclick: () => { forBed = b.id; forPlanting = null; switchTab("care"); } }, "Log care"),
          h("button.btn.quiet", { type: "button", onclick: () => { forBed = b.id; forPlanting = null; quickWater(b); } }, "Watered today"))),
      h("div.glass.de-growing", null, h("h3.de-h", null, "Growing now"),
        H.growing.length ? h("ul.de-plist", null, ...H.growing.map((p) => { const d = H.due.find((x) => x.planting.id === p.id);
          return h("li.de-pl", { "data-planting": p.id }, h("div", null, h("b", null, p.plant + (p.variety ? ` · ${p.variety}` : "")), h("span.fine", null, `${G.METHODS[p.method]} ${fmtDay(p.date)}${p.count ? ` · ${p.count}` : ""}`),
            d ? h("span.de-ready" + (d.inDays <= 0 ? ".now" : ""), null, d.inDays <= 0 ? `Ready since ${fmtDay(d.ready)}` : `Ready about ${fmtDay(d.ready)} (in ${d.inDays} days)`) : null),
            h("div.de-acts", null, h("button.btn.quiet.small", { type: "button", onclick: () => { forBed = b.id; forPlanting = p.id; switchTab("care"); } }, "Care"),
              h("button.btn.quiet.small", { type: "button", onclick: () => endPlanting(p, "harvested") }, "Harvested"),
              h("button.btn.quiet.small", { type: "button", onclick: () => endPlanting(p, "cleared") }, "Cleared"))); }))
          : h("p.fine", null, "Nothing growing. Record a planting to start.")),
      h("div.glass.de-history", null, h("h3.de-h", null, `History · ${H.entries.length} entr${H.entries.length === 1 ? "y" : "ies"}`),
        H.entries.length ? h("ol.de-events", null, ...H.entries.map((e) => h("li.de-ev." + (e.kind === "care" ? e.care.type : e.kind), { "data-entry": e.kind === "care" ? e.care.id : e.planting.id + ":" + e.kind },
          h("span.de-date", null, fmtDay(e.date)),
          h("div.de-evmain", null,
            e.kind === "planted" ? h("b", null, `${G.METHODS[e.planting.method]}: ${e.planting.plant}${e.planting.variety ? ` (${e.planting.variety})` : ""}`)
              : e.kind === "ended" ? h("b", null, `${e.planting.outcome === "harvested" ? "Finished harvesting" : "Cleared"}: ${e.planting.plant}`)
              : h("b", null, `${G.CARE[e.care.type]}${e.planting ? ` · ${e.planting.plant}` : ""}${e.care.amount ? ` · ${e.care.amount}` : ""}`),
            (e.kind === "care" ? e.care.note : e.kind === "planted" ? e.planting.note : "") ? h("p", null, e.kind === "care" ? e.care.note : e.planting.note) : null),
          e.kind === "care" ? h("button.btn.quiet.small", { type: "button", "aria-label": `Remove ${G.CARE[e.care.type]} on ${e.date}`, onclick: () => removeCare(e.care) }, "×") : null)))
          : h("p.fine", null, "No history yet.")));
  }
  function quickWater(b) { const r = G.care({ bed: b.id, date: today(), type: "water" }); S.set("care", cares().concat(r.care)); toast(`Watered “${b.name}”.`); paint(); }
  function endPlanting(p, outcome) {
    const before = plantings();
    S.set("plantings", before.map((x) => (x.id === p.id ? G.end(x, today(), outcome) : x)));
    if (outcome === "harvested") { const r = G.care({ bed: p.bed, planting: p.id, date: today(), type: "harvest" }); S.set("care", cares().concat(r.care)); }
    paint();
    const bar = h("div.de-undo", { role: "status" }, h("span", null, `${outcome === "harvested" ? "Harvested" : "Cleared"} ${p.plant}.`), h("button.btn.small", { type: "button", onclick: () => { S.set("plantings", before); if (outcome === "harvested") S.set("care", cares().filter((c) => !(c.planting === p.id && c.type === "harvest" && c.date === today()))); bar.remove(); paint(); } }, "Undo"));
    document.body.append(bar); setTimeout(() => bar.remove(), 9000);
  }
  function removeCare(c) {
    S.set("care", cares().filter((x) => x.id !== c.id)); paint();
    const bar = h("div.de-undo", { role: "status" }, h("span", null, `Removed ${G.CARE[c.type].toLowerCase()} on ${fmtDay(c.date)}.`), h("button.btn.small", { type: "button", onclick: () => { S.set("care", cares().concat(c)); bar.remove(); paint(); } }, "Undo"));
    document.body.append(bar); setTimeout(() => bar.remove(), 9000);
  }

  /* ---------- record a planting ---------- */
  const needBed = (box, what) => { box.replaceChildren(h("div.glass.de-bar", null, h("p", null, `Add a bed first; then ${what}.`), h("button.btn", { type: "button", onclick: () => { adding = true; open = null; switchTab("beds"); } }, "Add a bed"))); };
  function paintPlant() {
    const box = $("#de-plant"), list = beds(); if (!list.length) { needBed(box, "record what you plant in it"); return; }
    const pick = forBed && bedOf(forBed) ? forBed : list[0].id;
    const f = h("form.glass.de-form", { id: "de-plantform", onsubmit: (e) => { e.preventDefault(); const r = G.planting(Object.fromEntries(new FormData(f).entries())); if (r.error) { toast(r.error); return; } S.set("plantings", plantings().concat(r.planting)); toast(`Planted ${r.planting.plant} in “${bedOf(r.planting.bed).name}”.`); forBed = null; goBed(r.planting.bed); } },
      h("h2.de-h", null, "Record a planting"),
      h("div.de-fields", null,
        h("label.f", null, "Bed", h("select", { name: "bed" }, ...list.map((b) => h("option", { value: b.id, selected: b.id === pick ? "" : null }, b.name)))),
        h("label.f", null, "Plant", h("input", { name: "plant", required: "", maxlength: "80", placeholder: "Basil" })),
        h("label.f", null, "Variety", h("input", { name: "variety", maxlength: "120", placeholder: "Genovese" })),
        h("label.f", null, "How", h("select", { name: "method" }, ...Object.entries(G.METHODS).map(([k, v]) => h("option", { value: k }, v)))),
        h("label.f", null, "Date", h("input", { name: "date", type: "date", required: "", value: today() })),
        h("label.f", null, "How many", h("input", { name: "count", type: "number", min: "0", inputmode: "numeric" })),
        h("label.f", null, "Days to harvest (if known)", h("input", { name: "days", type: "number", min: "0", max: "1000", inputmode: "numeric", placeholder: "60" })),
        h("label.f.wide", null, "Note", h("textarea.ta", { name: "note", rows: "2" }))),
      h("div.de-acts", null, h("button.btn", { type: "submit", id: "de-plantsave" }, "Record it")));
    box.replaceChildren(f);
  }

  /* ---------- log care ---------- */
  function paintCare() {
    const box = $("#de-care"), list = beds(); if (!list.length) { needBed(box, "log what you do for it"); return; }
    const pick = forBed && bedOf(forBed) ? forBed : list[0].id;
    const plSel = h("select", { name: "planting" });
    const fill = (bid) => plSel.replaceChildren(h("option", { value: "" }, "The whole bed"), ...plantings().filter((p) => p.bed === bid && !p.ended).map((p) => h("option", { value: p.id, selected: p.id === forPlanting ? "" : null }, p.plant + (p.variety ? ` · ${p.variety}` : ""))));
    const bedSel = h("select", { name: "bed", onchange: () => fill(bedSel.value) }, ...list.map((b) => h("option", { value: b.id, selected: b.id === pick ? "" : null }, b.name)));
    fill(pick);
    const f = h("form.glass.de-form", { id: "de-careform", onsubmit: (e) => { e.preventDefault(); const r = G.care(Object.fromEntries(new FormData(f).entries())); if (r.error) { toast(r.error); return; } S.set("care", cares().concat(r.care)); toast(`${G.CARE[r.care.type]}: “${bedOf(r.care.bed).name}”.`); forBed = null; forPlanting = null; goBed(r.care.bed); } },
      h("h2.de-h", null, "Log care"),
      h("div.de-fields", null,
        h("label.f", null, "Bed", bedSel), h("label.f", null, "For", plSel),
        h("label.f", null, "What", h("select", { name: "type" }, ...Object.entries(G.CARE).map(([k, v]) => h("option", { value: k }, v)))),
        h("label.f", null, "Date", h("input", { name: "date", type: "date", required: "", value: today() })),
        h("label.f", null, "How much (optional)", h("input", { name: "amount", maxlength: "60", placeholder: "2 cans; a handful" })),
        h("label.f.wide", null, "Note", h("textarea.ta", { name: "note", rows: "2" }))),
      h("div.de-acts", null, h("button.btn", { type: "submit", id: "de-caresave" }, "Log it")));
    box.replaceChildren(f);
  }

  /* ---------- export and import ---------- */
  $("#de-export").addEventListener("click", () => {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(G.envelope(beds(), plantings(), cares()), null, 1)], { type: "application/json" })), download: `demeter-garden-${today()}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#de-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't a Demeter garden file."); return; }
    const p = G.plan({ beds: beds(), plantings: plantings(), care: cares() }, file); if (p.error) { toast(p.error); return; }
    if (!p.beds.length && !p.plantings.length && !p.care.length) { toast("Everything in that file is already here."); return; }
    if (!confirm(`Add ${p.beds.length} beds, ${p.plantings.length} plantings and ${p.care.length} care entries? Nothing here is replaced.`)) return;
    S.set("beds", beds().concat(p.beds)); S.set("plantings", plantings().concat(p.plantings)); S.set("care", cares().concat(p.care)); paint(); toast("Imported.");
  });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash, m = /^#bed=([\w-]+)$/.exec(hsh);
    if (m && bedOf(m[1])) { open = m[1]; switchTab("beds", true); }
    else if (hsh === "#plant") switchTab("plant");
    else if (hsh === "#care") switchTab("care");
    else if (hsh === "#bed") { const b = beds()[0]; if (b) goBed(b.id); else { adding = true; switchTab("beds"); } }
    else if (/^#(grow=|month=|job=|frost)/.test(hsh)) { switchTab("beds", true); return; }      /* a page of the almanac: shelf.js */
    else { open = null; switchTab("beds", !hsh); }
    if (hsh) app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" });
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.de-room", { href: ref.href }, "The hillside nursery"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  window.DEMETER = { beds, plantings, cares, S, goBed, get open() { return open; }, newBed() { adding = true; open = null; switchTab("beds"); app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }, show(id) { goBed(id); app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); } };
  route();
})();

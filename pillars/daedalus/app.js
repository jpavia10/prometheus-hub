/* Daedalus · Workshop (V4.2): inspect a device, associate a service event and recover its history, without credentials.
   Devices and their service events live in prometheus.daedalus.*; a retired device keeps its history and can come back; any
   text that looks like a password, PIN, key or token is refused (devices.js secrets()). Room actions: the mechanical bird
   #devices, the mill gearing #service, the parts tray #history. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const D = window.DAEDALUS_DEVICES;
  const S = store("daedalus"), app = $("#app");
  const devices = () => S.list("devices"), events = () => S.list("events");
  const byId = (id) => devices().find((d) => d.id === id);
  const today = () => new Date().toISOString().slice(0, 10);
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KIND = { phone: "Phone", tablet: "Tablet", laptop: "Laptop", desktop: "Desktop", router: "Router", printer: "Printer", camera: "Camera", tv: "Television", speaker: "Speaker", watch: "Watch", console: "Games console", appliance: "Appliance", other: "Other" };
  const fmtDay = (s) => (s ? new Date(s + "T12:00:00Z").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—");

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Daedalus">
      <button class="tab" type="button" role="tab" data-tab="devices" aria-selected="true">Devices</button>
      <button class="tab" type="button" role="tab" data-tab="service" aria-selected="false">Log a service</button>
      <button class="tab" type="button" role="tab" data-tab="history" aria-selected="false">Find a history</button>
    </div>
    <section id="da-devices" class="da-pane" role="tabpanel" aria-label="Devices"></section>
    <section id="da-service" class="da-pane" role="tabpanel" aria-label="Log a service" hidden></section>
    <section id="da-history" class="da-pane" role="tabpanel" aria-label="Find a history" hidden></section>`;
  let tab = "devices", open = null;   /* the device whose dossier is open */
  function switchTab(next, keepHash) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    for (const k of ["devices", "service", "history"]) $("#da-" + k).hidden = k !== next;
    if (!keepHash) { const want = next === "devices" && open ? "#device=" + open : "#" + next; if (location.hash !== want) history.replaceState(null, "", want); }
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { if (b.dataset.tab === "devices") open = null; switchTab(b.dataset.tab); }));
  function paint() { if (tab === "devices") paintDevices(); else if (tab === "service") paintService(); else paintHistory(); }

  /* ---------- the device form ---------- */
  function deviceForm(d, done) {
    const f = h("form.glass.da-form", { onsubmit: (e) => {
      e.preventDefault();
      const r = D.device(Object.fromEntries(new FormData(f).entries()), d && d.id, d && d.at);
      if (r.error) { toast(r.error); return; }
      if (d && d.retired) r.device.retired = d.retired;
      S.set("devices", d ? devices().map((x) => (x.id === d.id ? r.device : x)) : devices().concat(r.device));
      toast(d ? "Saved." : `“${r.device.name}” added.`); done(r.device);
    } },
      h("h2.da-h", null, d ? `Edit “${d.name}”` : "Add a device"),
      h("div.da-fields", null,
        h("label.f", null, "Name", h("input", { name: "name", required: "", maxlength: String(D.LIMIT.name), value: d ? d.name : "", placeholder: "Hall router" })),
        h("label.f", null, "Kind", h("select", { name: "kind" }, ...D.KINDS.map((k) => h("option", { value: k, selected: (d ? d.kind : addKind) === k ? "" : null }, KIND[k])))),
        h("label.f", null, "Make", h("input", { name: "make", maxlength: "120", value: d ? d.make : "" })),
        h("label.f", null, "Model", h("input", { name: "model", maxlength: "120", value: d ? d.model : "" })),
        h("label.f", null, "Serial number", h("input", { name: "serial", maxlength: "120", value: d ? d.serial : "", autocomplete: "off", spellcheck: "false" })),
        h("label.f", null, "Where it is", h("input", { name: "room", maxlength: "120", value: d ? d.room : "", placeholder: "Study" })),
        h("label.f", null, "Bought", h("input", { name: "bought", type: "date", value: d ? d.bought : "" })),
        h("label.f", null, "Warranty until", h("input", { name: "warranty", type: "date", value: d ? d.warranty : "" })),
        h("label.f.wide", null, "Notes", h("textarea.ta", { name: "notes", rows: "2", maxlength: String(D.LIMIT.notes) }, d ? d.notes : ""))),
      h("p.fine.da-nocred", null, "No passwords, PINs, keys or tokens: text that looks like one is refused. Keep those in your password manager."),
      h("div.da-acts", null, h("button.btn", { type: "submit" }, d ? "Save" : "Add the device"), h("button.btn.quiet", { type: "button", onclick: () => done(null) }, "Cancel")));
    return f;
  }

  /* ---------- devices and a dossier ---------- */
  let adding = false, editing = null, addKind = null, svcWhat = null;
  function paintDevices() {
    const box = $("#da-devices");
    if (open && byId(open)) { box.replaceChildren(dossier(byId(open))); return; }
    open = null;
    if (adding) { box.replaceChildren(deviceForm(null, (d) => { adding = false; addKind = null; if (d) { open = d.id; history.replaceState(null, "", "#device=" + d.id); } paint(); })); box.querySelector("input[name=name]").focus(); return; }
    const live = devices().filter((d) => !d.retired), ev = events();
    box.replaceChildren(h("div.glass.da-bar", null, h("p", null, live.length ? `${live.length} device${live.length === 1 ? "" : "s"} in use` : "Add a device and its whole life is kept here: what it is, where it is, and everything done to it."), h("button.btn", { type: "button", id: "da-add", onclick: () => { adding = true; paint(); } }, "Add a device")),
      h("ul.da-list", null, ...live.map((d) => {
        const H = D.history(d, ev, today());
        return h("li", null, h("button.glass.da-card", { type: "button", "data-device": d.id, onclick: () => { open = d.id; history.replaceState(null, "", "#device=" + d.id); paint(); } },
          h("span.da-kind", null, KIND[d.kind]), h("b", null, d.name), h("span.fine", null, [d.make, d.model].filter(Boolean).join(" ") || "—"),
          h("span.fine", null, H.lastService ? `Last: ${D.TYPES[H.lastService.type].toLowerCase()} ${fmtDay(H.lastService.date)}` : "No service yet"),
          H.warranty ? h("span.da-pill" + (H.warranty.state === "in" ? ".ok" : ""), null, H.warranty.state === "in" ? `Warranty to ${fmtDay(H.warranty.until)}` : "Out of warranty") : null));
      })));
  }
  function dossier(d) {
    if (editing === d.id) return deviceForm(d, () => { editing = null; paint(); });
    const H = D.history(d, events(), today());
    const facts = [["Kind", KIND[d.kind]], ["Make and model", [d.make, d.model].filter(Boolean).join(" ") || "—"], ["Serial", d.serial || "—"], ["Where it is", d.room || "—"],
      ["Bought", d.bought ? `${fmtDay(d.bought)}${H.age ? ` (${H.age})` : ""}` : "—"], ["Warranty", !H.warranty ? "—" : H.warranty.state === "in" ? `until ${fmtDay(H.warranty.until)}` : `ended ${fmtDay(H.warranty.since)}`],
      ["Runs", H.version || "—"], ["Last service", H.lastService ? `${D.TYPES[H.lastService.type]}, ${fmtDay(H.lastService.date)}` : "—"]];
    return h("div.da-dossier", null,
      h("div.glass.da-dhead", null,
        h("button.btn.quiet.small", { type: "button", id: "da-back", onclick: () => { open = null; history.replaceState(null, "", "#devices"); paint(); } }, "‹ All devices"),
        h("h2.da-name", null, d.name, d.retired ? h("span.da-pill", null, `Retired ${fmtDay(d.retired)}`) : null),
        h("dl.da-facts", null, ...facts.flatMap(([k, v]) => [h("dt", null, k), h("dd", null, v)])),
        d.notes ? h("p.da-notes", null, d.notes) : null,
        h("div.da-acts", null,
          h("button.btn", { type: "button", id: "da-log", onclick: () => { svcFor = d.id; switchTab("service"); } }, "Log a service"),
          h("button.btn.quiet", { type: "button", onclick: () => { editing = d.id; paint(); } }, "Edit"),
          d.retired ? h("button.btn.quiet", { type: "button", id: "da-restore", onclick: () => { S.set("devices", devices().map((x) => (x.id === d.id ? D.restore(x) : x))); const r = D.event({ device: d.id, date: today(), type: "note", what: "Back in use" }); if (r.event) S.set("events", events().concat(r.event)); toast(`“${d.name}” is back in use, with its history.`); paint(); } }, "Bring back into use")
            : h("button.btn.quiet", { type: "button", id: "da-retire", onclick: () => retire(d) }, "Retire"))),
      h("div.glass.da-timeline", null, h("h3.da-h", null, `History · ${H.events.length} event${H.events.length === 1 ? "" : "s"}`),
        H.events.length ? h("ol.da-events", null, ...H.events.map((e) => h("li.da-ev", { "data-event": e.id },
          h("span.da-date", null, fmtDay(e.date)), h("span.da-type." + e.type, null, D.TYPES[e.type]),
          h("div.da-evmain", null, h("b", null, e.what), e.version ? h("span.fine", null, `Version ${e.version}`) : null, e.by ? h("span.fine", null, `By ${e.by}`) : null, e.note ? h("p", null, e.note) : null),
          h("button.btn.quiet.small", { type: "button", "aria-label": `Remove ${e.what} on ${e.date}`, onclick: () => removeEvent(e) }, "×"))))
          : h("p.fine", null, "No events yet. Log the first service to start its history.")));
  }
  function retire(d) {
    const day = today();
    S.set("devices", devices().map((x) => (x.id === d.id ? D.retire(x, day) : x)));
    const r = D.event({ device: d.id, date: day, type: "retired", what: "Retired" }); if (r.event) S.set("events", events().concat(r.event));
    toast(`“${d.name}” is retired. Its history stays; find it under Find a history.`); paint();
  }
  function removeEvent(e) {
    S.set("events", events().filter((x) => x.id !== e.id)); paint();
    const bar = h("div.da-undo", { role: "status" }, h("span", null, `Removed “${e.what}”.`), h("button.btn.small", { type: "button", onclick: () => { S.set("events", events().concat(e)); bar.remove(); paint(); } }, "Undo"));
    document.body.append(bar); setTimeout(() => bar.remove(), 9000);
  }

  /* ---------- log a service ---------- */
  let svcFor = null;
  function paintService() {
    const box = $("#da-service"), list = devices().filter((d) => !d.retired);
    if (!list.length) { box.replaceChildren(h("div.glass.da-bar", null, h("p", null, "Add a device first; then its services gather into its history."), h("button.btn", { type: "button", onclick: () => { adding = true; switchTab("devices"); } }, "Add a device"))); return; }
    const pick = svcFor && byId(svcFor) && !byId(svcFor).retired ? svcFor : list[0].id;
    const ver = h("label.f.da-ver", null, "Version it moved to", h("input", { name: "version", maxlength: "40", placeholder: "17.2.1" }));
    const type = h("select", { name: "type", onchange: () => { ver.hidden = type.value !== "update"; } }, ...Object.entries(D.TYPES).filter(([k]) => k !== "retired").map(([k, v]) => h("option", { value: k }, v)));
    const f = h("form.glass.da-form", { id: "da-svc", onsubmit: (e) => {
      e.preventDefault();
      const r = D.event(Object.fromEntries(new FormData(f).entries()));
      if (r.error) { toast(r.error); return; }
      S.set("events", events().concat(r.event)); svcFor = null; svcWhat = null; open = r.event.device;
      toast(`Logged on “${byId(r.event.device).name}”.`); switchTab("devices");
    } },
      h("h2.da-h", null, "Log a service"),
      h("div.da-fields", null,
        h("label.f", null, "Device", h("select", { name: "device", id: "da-svc-device" }, ...list.map((d) => h("option", { value: d.id, selected: d.id === pick ? "" : null }, d.name)))),
        h("label.f", null, "Date", h("input", { name: "date", type: "date", required: "", value: today() })),
        h("label.f", null, "What kind", type), ver,
        h("label.f.wide", null, "What was done", h("input", { name: "what", maxlength: String(D.LIMIT.what), placeholder: "Replaced the battery", value: svcWhat || "" })),
        h("label.f", null, "By", h("input", { name: "by", maxlength: "120", placeholder: "Me, or the shop" })),
        h("label.f.wide", null, "Note", h("textarea.ta", { name: "note", rows: "2", maxlength: String(D.LIMIT.note) }))),
      h("p.fine.da-nocred", null, "No passwords, PINs, keys or tokens: a note that looks like one is refused."),
      h("div.da-acts", null, h("button.btn", { type: "submit", id: "da-svc-save" }, "Log it")));
    ver.hidden = true;
    box.replaceChildren(f);
  }

  /* ---------- find a history (retired devices too) ---------- */
  let query = "";
  function paintHistory() {
    const box = $("#da-history");
    const input = h("input.da-search", { type: "search", id: "da-q", value: query, placeholder: "Name, model, serial or place", "aria-label": "Find a device", autocomplete: "off" });
    const out = h("ul.da-found");
    const run = () => {
      query = input.value; const hits = query.trim() ? D.find(devices(), query) : devices().filter((d) => d.retired);
      out.replaceChildren(...(hits.length ? hits.map((d) => { const H = D.history(d, events(), today());
        return h("li", null, h("button.glass.da-card", { type: "button", "data-device": d.id, onclick: () => { open = d.id; switchTab("devices"); } },
          h("span.da-kind", null, d.retired ? `Retired ${fmtDay(d.retired)}` : KIND[d.kind]), h("b", null, d.name), h("span.fine", null, [d.make, d.model, d.serial && `serial ${d.serial}`].filter(Boolean).join(" · ")), h("span.fine", null, `${H.events.length} event${H.events.length === 1 ? "" : "s"}`))); })
        : [h("li.fine", null, query.trim() ? "Nothing matches. Try part of the serial or the model." : "No retired devices. Search above to find any device's history.")]));
    };
    input.addEventListener("input", run);
    box.replaceChildren(h("div.glass.da-bar", null, h("label.da-searchlab", { for: "da-q" }, "Find a device and its history, retired ones too"), input), out);
    run();
  }

  /* ---------- export and import ---------- */
  $("#da-export").addEventListener("click", () => {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(D.envelope(devices(), events()), null, 1)], { type: "application/json" })), download: `daedalus-ledger-${today()}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#da-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't a Daedalus ledger file."); return; }
    const p = D.plan({ devices: devices(), events: events() }, file);
    if (p.error) { toast(p.error); return; }
    if (!p.addDevices.length && !p.addEvents.length) { toast("Everything in that file is already here."); return; }
    if (!confirm(`Add ${p.addDevices.length} devices and ${p.addEvents.length} events? Nothing already here is replaced.`)) return;
    S.set("devices", devices().concat(p.addDevices)); S.set("events", events().concat(p.addEvents)); paint(); toast("Imported.");
  });

  /* ---------- arriving ---------- */
  let booted = false;
  function route() {
    const hsh = location.hash, m = /^#device=([\w-]+)$/.exec(hsh);
    if (!hsh || /^#(fix|keep)=/.test(hsh)) { if (!booted) { booted = true; switchTab("devices", true); } return; }   /* the painting, or a guide over it (shelf.js) */
    booted = true;
    if (m && byId(m[1])) { open = m[1]; switchTab("devices", true); }
    else if (hsh === "#service") switchTab("service");
    else if (hsh === "#history") { switchTab("history"); const q = $("#da-q"); if (q) q.focus({ preventScroll: true }); }
    else { open = null; switchTab("devices"); }
    if (hsh) app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" });
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.da-room", { href: ref.href }, "The inventor’s mill"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  const toDesk = () => { const el = document.querySelector(".place-desk") || app; el.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); };
  window.DAEDALUS = { devices, events, get open() { return open; },
    addDevice(kind) { addKind = KIND[kind] ? kind : null; adding = true; open = null; switchTab("devices"); toDesk(); },
    logFix(title, how) { svcWhat = (how ? `${title}: ${how.charAt(0).toLowerCase() + how.slice(1)}` : title).slice(0, D.LIMIT.what); switchTab("service"); const t = $('#da-svc select[name="type"]'); if (t) { t.value = "repair"; t.dispatchEvent(new Event("change")); } toDesk(); } };
  route();
})();

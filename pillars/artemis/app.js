/* Artemis · Sanctuary (V4.2): choose a companion, record a care event and revisit its private timeline.
   Companions and their care live in prometheus.artemis.*, private to this browser (no hub search, no publishing). The companion
   you chose is remembered; its timeline is its care newest first by month, with age, weight and what is due or overdue.
   Room actions: the courtyard dog #companions, the stable door #timeline, the grooming station #care. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const A = window.ARTEMIS_COMPANIONS;
  const S = store("artemis"), app = $("#app");
  const companions = () => S.list("companions"), cares = () => S.list("care");
  const byId = (id) => companions().find((c) => c.id === id);
  const today = () => PK.day();                                    // the day here, not in Greenwich: an evening watering is today
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmtDay = (s) => (s ? new Date(s + "T12:00:00Z").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—");
  const fmtMonth = (k) => new Date(k + "-15T12:00:00Z").toLocaleDateString(undefined, { year: "numeric", month: "long" });
  const current = () => { const id = S.get("current", null); return id && byId(id) ? byId(id) : null; };
  const choose = (id) => S.set("current", id);

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Artemis">
      <button class="tab" type="button" role="tab" data-tab="companions" aria-selected="true">Companions</button>
      <button class="tab" type="button" role="tab" data-tab="care" aria-selected="false">Record care</button>
      <button class="tab" type="button" role="tab" data-tab="timeline" aria-selected="false">Timeline</button>
    </div>
    <section id="ar-companions" class="at-pane" role="tabpanel" aria-label="Companions"></section>
    <section id="ar-care" class="at-pane" role="tabpanel" aria-label="Record care" hidden></section>
    <section id="ar-timeline" class="at-pane" role="tabpanel" aria-label="Timeline" hidden></section>`;
  let tab = "companions", adding = false, editing = null, want = null;
  function switchTab(next, quiet) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    for (const k of ["companions", "care", "timeline"]) $("#ar-" + k).hidden = k !== next;
    if (!quiet && location.hash !== "#" + next) history.replaceState(null, "", "#" + next);
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  function paint() { if (tab === "companions") paintCompanions(); else if (tab === "care") paintCare(); else paintTimeline(); }

  /* ---------- companions ---------- */
  function form(c) {
    const f = h("form.glass.at-form", { onsubmit: (e) => {
      e.preventDefault(); const r = A.companion(Object.fromEntries(new FormData(f).entries()), c && c.id); if (r.error) { toast(r.error); return; }
      S.set("companions", c ? companions().map((x) => (x.id === c.id ? { ...r.companion, at: c.at } : x)) : companions().concat(r.companion));
      choose(r.companion.id); adding = false; editing = null; toast(c ? "Saved." : `${r.companion.name} is here.`); switchTab("timeline");
    } },
      h("h2.at-h", null, c ? `Edit ${c.name}` : "Add a companion"),
      h("div.at-fields", null,
        h("label.f", null, "Name", h("input", { name: "name", required: "", maxlength: "60", value: c ? c.name : "" })),
        h("label.f", null, "Kind", h("select", { name: "kind" }, ...Object.entries(A.KINDS).map(([k, v]) => h("option", { value: k, selected: c && c.kind === k ? "" : null }, v)))),
        h("label.f", null, "Breed", h("input", { name: "breed", maxlength: "120", value: c ? c.breed : "" })),
        h("label.f", null, "Born (a date, or just the year)", h("input", { name: "born", maxlength: "10", placeholder: "2019 or 2019-04-12", value: c ? c.born : "" })),
        h("label.f", null, "Microchip", h("input", { name: "chip", maxlength: "40", value: c ? c.chip : "", autocomplete: "off", spellcheck: "false" })),
        h("label.f", null, "Vet", h("input", { name: "vet", maxlength: "120", value: c ? c.vet : "" })),
        h("label.f.wide", null, "Notes", h("textarea.ta", { name: "notes", rows: "2" }, c ? c.notes : ""))),
      h("div.at-acts", null, h("button.btn", { type: "submit", id: "at-save" }, c ? "Save" : "Add"), h("button.btn.quiet", { type: "button", onclick: () => { adding = false; editing = null; paint(); } }, "Cancel")));
    return f;
  }
  function paintCompanions() {
    const box = $("#ar-companions");
    if (adding || editing) { box.replaceChildren(form(editing && byId(editing))); box.querySelector("input[name=name]").focus(); return; }
    const list = companions(), cur = current(), all = cares(), day = today();
    box.replaceChildren(h("div.glass.at-bar", null, h("p", null, list.length ? "Choose a companion to see its timeline or record its care." : "Your own animals go here: what they had done, what is due next, and how they are growing. It all stays on this device."), h("button.btn", { type: "button", id: "at-add", onclick: () => { adding = true; paint(); } }, "Add a companion")),
      h("ul.at-list", null, ...list.map((c) => { const T = A.timeline(c, all, day);
        return h("li", null, h("button.glass.at-card" + (cur && cur.id === c.id ? ".on" : ""), { type: "button", "data-companion": c.id, "aria-pressed": String(!!(cur && cur.id === c.id)), onclick: () => { choose(c.id); switchTab("timeline"); } },
          h("span.at-kind", null, A.KINDS[c.kind] + (c.breed ? ` · ${c.breed}` : "")), h("b", null, c.name),
          h("span.fine", null, [T.age, T.weight && `${T.weight.now} kg`].filter(Boolean).join(" · ") || " "),
          T.overdue.length ? h("span.at-pill.late", null, `${T.overdue.length} overdue`) : T.due.length ? h("span.at-pill", null, `Next: ${A.CARE[T.due[0].type].toLowerCase()} ${fmtDay(T.due[0].due)}`) : null));
      })));
  }

  /* ---------- record care ---------- */
  function paintCare() {
    const box = $("#ar-care"), list = companions();
    if (!list.length) { box.replaceChildren(h("div.glass.at-bar", null, h("p", null, "Add a companion first."), h("button.btn", { type: "button", onclick: () => { adding = true; switchTab("companions"); } }, "Add a companion"))); return; }
    const cur = current() || list[0];
    const dueL = h("label.f", null, "Next one due (optional)", h("input", { name: "due", type: "date" })), wL = h("label.f", null, "Weight (kg)", h("input", { name: "weight", inputmode: "decimal", placeholder: "18.4" }));
    const type = h("select", { name: "type", onchange: () => { dueL.hidden = !A.DUES.has(type.value); wL.hidden = !(type.value === "weight" || type.value === "vet"); } }, ...Object.entries(A.CARE).map(([k, v]) => h("option", { value: k }, v)));
    const f = h("form.glass.at-form", { id: "at-careform", onsubmit: (e) => {
      e.preventDefault(); const r = A.care(Object.fromEntries(new FormData(f).entries())); if (r.error) { toast(r.error); return; }
      S.set("care", cares().concat(r.care)); choose(r.care.companion); toast(`${A.CARE[r.care.type]} for ${byId(r.care.companion).name}.`); switchTab("timeline");
    } },
      h("h2.at-h", null, "Record care"),
      h("div.at-fields", null,
        h("label.f", null, "For", h("select", { name: "companion", id: "at-for" }, ...list.map((c) => h("option", { value: c.id, selected: c.id === cur.id ? "" : null }, c.name)))),
        h("label.f", null, "What", type), h("label.f", null, "Date", h("input", { name: "date", type: "date", required: "", value: today() })),
        h("label.f", null, "Detail (optional)", h("input", { name: "detail", maxlength: "120", placeholder: "Rabies booster; 40 minutes by the river" })), wL, dueL,
        h("label.f.wide", null, "Note", h("textarea.ta", { name: "note", rows: "2" }))),
      h("div.at-acts", null, h("button.btn", { type: "submit", id: "at-caresave" }, "Record it")));
    if (want && A.CARE[want]) type.value = want; want = null; dueL.hidden = !A.DUES.has(type.value); wL.hidden = !(type.value === "weight" || type.value === "vet");
    box.replaceChildren(f);
  }

  /* one tap for the everyday things; the rest open the form with the kind already chosen */
  function quick(id, type) { const c = byId(id); if (!c) return; const r = A.care({ companion: id, date: today(), type }); if (r.error) { toast(r.error); return; } S.set("care", cares().concat(r.care)); paint(); toast(`${A.CARE[type]} for ${c.name}, today.`, 7000, () => { S.set("care", cares().filter((x) => x.id !== r.care.id)); paint(); }); }

  /* ---------- the private timeline ---------- */
  function paintTimeline() {
    const box = $("#ar-timeline"), list = companions(), c = current() || list[0];
    if (!c) { box.replaceChildren(h("div.glass.at-bar", null, h("p", null, "No companions yet."), h("button.btn", { type: "button", onclick: () => { adding = true; switchTab("companions"); } }, "Add a companion"))); return; }
    if (!current()) choose(c.id);
    const T = A.timeline(c, cares(), today());
    const facts = [["Kind", A.KINDS[c.kind] + (c.breed ? ` · ${c.breed}` : "")], ["Age", T.age || "—"], ["Weight", T.weight ? `${T.weight.now} kg on ${fmtDay(T.weight.on)}${T.weight.change != null ? ` (${T.weight.change > 0 ? "+" : ""}${T.weight.change} kg since ${fmtDay(T.weight.since)})` : ""}` : "—"], ["Microchip", c.chip || "—"], ["Vet", c.vet || "—"]];
    box.replaceChildren(
      h("div.glass.at-head", null,
        list.length > 1 ? h("label.at-switch", null, "Companion ", h("select", { id: "at-switch", onchange: (e) => { choose(e.target.value); paint(); } }, ...list.map((x) => h("option", { value: x.id, selected: x.id === c.id ? "" : null }, x.name)))) : null,
        h("h2.at-name", null, c.name, h("span.at-private", { title: "Kept only in this browser; never searched or published by the hub" }, "Private")),
        h("div.at-quick", { role: "group", "aria-label": "Today" }, ...["walk", "feed", "play", "groom"].map((k) => h("button.btn.quiet.small", { type: "button", "data-quick": k, onclick: () => quick(c.id, k) }, A.CARE[k])), ...["weight", "vet", "vaccine"].map((k) => h("button.btn.quiet.small", { type: "button", onclick: () => { want = k; switchTab("care"); } }, `${A.CARE[k]}…`))),
        h("dl.at-facts", null, ...facts.filter((f) => f[1] !== "—").flatMap(([k, v]) => [h("dt", null, k), h("dd", null, v)])),
        T.overdue.length || T.due.length ? h("ul.at-dues", null, ...T.overdue.map((d) => h("li.late", null, `${A.CARE[d.type]} was due ${fmtDay(d.due)}`)), ...T.due.map((d) => h("li", null, `${A.CARE[d.type]} due ${fmtDay(d.due)}`))) : null,
        h("div.at-acts", null, h("button.btn", { type: "button", id: "at-record", onclick: () => switchTab("care") }, `Record care for ${c.name}`), h("button.btn.quiet", { type: "button", onclick: () => { editing = c.id; switchTab("companions"); } }, "Edit"))),
      h("div.glass.at-tl", null, h("h3.at-h", null, `Timeline · ${T.events.length} entr${T.events.length === 1 ? "y" : "ies"}`),
        T.months.length ? h("div.at-months", null, ...T.months.map((m) => h("section.at-month", null, h("h4", null, fmtMonth(m.key)),
          h("ol.at-events", null, ...m.events.map((e) => h("li.at-ev." + e.type, { "data-care": e.id },
            h("span.at-date", null, fmtDay(e.date)), h("div.at-evmain", null, h("b", null, A.CARE[e.type] + (e.detail ? ` · ${e.detail}` : "")),
              e.weight != null ? h("span.fine", null, `${e.weight} kg`) : null, e.due ? h("span.fine", null, `Next due ${fmtDay(e.due)}`) : null, e.note ? h("p", null, e.note) : null),
            h("button.btn.quiet.small", { type: "button", "aria-label": `Remove ${A.CARE[e.type]} on ${e.date}`, onclick: () => removeCare(e) }, "×")))))))
          : h("p.fine", null, `Nothing recorded for ${c.name} yet.`)));
  }
  function removeCare(e) {
    S.set("care", cares().filter((x) => x.id !== e.id)); paint();
    const bar = h("div.at-undo", { role: "status" }, h("span", null, `Removed ${A.CARE[e.type].toLowerCase()} on ${fmtDay(e.date)}.`), h("button.btn.small", { type: "button", onclick: () => { S.set("care", cares().concat(e)); bar.remove(); paint(); } }, "Undo"));
    document.body.append(bar); setTimeout(() => bar.remove(), 9000);
  }

  /* ---------- export and import ---------- */
  $("#at-export").addEventListener("click", () => {
    if (!confirm("The file will hold your companions' private timeline. Keep it somewhere private.")) return;
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ ...A.envelope(companions(), cares()), sightings: S.list("sightings") }, null, 1)], { type: "application/json" })), download: `artemis-${today()}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#at-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Artemis file."); return; }
    const p = A.plan({ companions: companions(), care: cares() }, file); if (p.error) { toast(p.error); return; }
    const W = window.ARTEMIS_WILD, had = new Set(S.list("sightings").map((x) => x.id)), seen = W && Array.isArray(file.sightings) ? file.sightings.map((x) => W.sighting(x || {}).sighting).filter((x) => x && !had.has(x.id)) : [];
    if (!p.companions.length && !p.care.length && !seen.length) { toast("Everything in that file is already here."); return; }
    if (!confirm(`Add ${p.companions.length} companions, ${p.care.length} care entries and ${seen.length} sightings? Nothing here is replaced.`)) return;
    S.set("companions", companions().concat(p.companions)); S.set("care", cares().concat(p.care)); if (seen.length) S.set("sightings", S.list("sightings").concat(seen)); paint(); toast("Imported.");
  });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash;
    if (/^#(wild=|find|seen|list=)/.test(hsh)) { switchTab("companions", true); return; }      /* the field guide: shelf.js */
    switchTab(hsh === "#care" ? "care" : hsh === "#timeline" ? "timeline" : "companions", !hsh);
    if (hsh) app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" });
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.at-room", { href: ref.href }, "The stable courtyard"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  const go = (t) => { switchTab(t); app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); };
  window.ARTEMIS = { companions, cares, current, S, quick, show(id) { choose(id); go("timeline"); }, record(id, type) { if (id) choose(id); want = type || null; go("care"); }, add() { adding = true; editing = null; go("companions"); } };
  route();
})();

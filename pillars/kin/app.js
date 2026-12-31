/* Kin (Claude, 2026-11-13): family logistics. Who has the kids on each day (from a repeating pattern you set), the people, dated things
   (school, activities, appointments, handoffs) published to the shared calendar, and what other pillars already hold: school documents
   from Records and trips marked "kids" in Odyssey (read only). Names stay in this browser. window.KIN = { PATTERNS, whoHas, data }
   Design (Sebastian, 2026-11-14): the warm household register — a featured next-connection card, the fortnight as a quiet
   timeline, and the family as portrait-initial cards grouped by circle. Presentation only: ids, store keys, seed and API unchanged. */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile } = PK;
  const S = store("kin"), app = $("#app");
  const PATTERNS = { "alt-weeks": { label: "Alternating weeks", cycle: [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0] }, "2-2-3": { label: "2-2-3", cycle: [1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0] }, "2-2-5-5": { label: "2-2-5-5", cycle: [1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0] }, "5-2": { label: "Weekdays / weekends", cycle: [1, 1, 1, 1, 1, 0, 0] }, "every-day": { label: "Every day", cycle: [1] } };
  const KINDS = ["school", "activity", "appointment", "handoff", "birthday", "other"];
  const addDays = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return day(x); };
  const diff = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  function whoHas(date, sch) { if (!sch || !PATTERNS[sch.pattern] || !sch.start) return null; const c = PATTERNS[sch.pattern].cycle, k = ((diff(sch.start, date) % c.length) + c.length) % c.length; return c[k] ? "you" : "other"; }
  /* KIN-GEM-05 (2026-11-22): the school calendar you chose (public district calendar, kin/school-calendars.js). */
  function schoolDay(cal, d) {
    if (!cal) return null; const wd = new Date(d + "T12:00:00").getDay(); if (wd === 0 || wd === 6) return null;
    const c = cal.days.find((x) => x.closed && x.from <= d && d <= x.to); if (c) return { closed: true, name: c.name, from: c.from, to: c.to };
    const m = cal.days.find((x) => !x.closed && x.from <= d && d <= x.to); if (m) return { closed: false, name: m.name };
    if (cal.weekly_minimum === "Wednesday" && wd === 3 && cal.first <= d && d <= cal.last) return { closed: false, name: "every Wednesday" };
    return null;
  }
  const other = (key, pid) => { try { return JSON.parse(localStorage.getItem(`prometheus.${pid}.${key}`) || "[]"); } catch (e) { return []; } };
  if (!S.get("peopleSeedV1") && window.KIN_PEOPLE) {
    if (!S.list("people").length) {
      const ids = {};
      for (const p of window.KIN_PEOPLE) ids[p.name] = S.add("people", p).id;
      for (const it of window.KIN_ITEMS || []) S.add("items", { title: it.title, kind: it.kind, who: ids[it.who] || "", date: it.date, time: it.time || "" });
    }
    S.set("peopleSeedV1", 1);
  }
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const nextBirthday = (born, today) => {
    if (typeof born !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(born) || typeof today !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null;
    const bY = +born.slice(0, 4), bMd = born.slice(5);
    const make = (y) => `${y}-${bMd === "02-29" && !isLeap(y) ? "02-28" : bMd}`;
    let y = +today.slice(0, 4), d = make(y);
    if (d < today) { y += 1; d = make(y); }
    const days = diff(today, d);
    return Number.isFinite(days) ? { date: d, days, age: y - bY } : null;
  };
  window.KIN = { PATTERNS, whoHas, nextBirthday, data: () => { const today = new URLSearchParams(location.search).get("today") || day(); return { schoolCal: (window.SCHOOL_CALENDARS || {})[S.get("schoolCal", "")] || null, today, sch: S.get("schedule", null), people: S.list("people"), items: S.list("items"), school: other("docs", "records").filter((d) => d.category === "school"), trips: other("trips", "odyssey").filter((t) => t.kids) }; } };
  app.innerHTML = `
    <section class="grid">
      <div id="kin-household" class="glass lit span-12">
        <h2>The next two weeks</h2>
        <p class="sub">What is coming up, who has the kids, and a list for the next handoff.</p>
        <div class="k-bento">
          <div class="k-bento-main">
            <div id="k-next"></div>
            <h3 class="circle-h">Day by day</h3>
            <div id="k-days"></div>
          </div>
          <div class="k-bento-side">
            <div class="k-subcard">
              <h3 class="k-subh">Add a date</h3>
              <form class="form" id="k-item"><label class="f wide">What<input name="title" required maxlength="120" placeholder="Dentist, soccer, a school form"></label>
                <label class="f">Kind<select name="kind">${KINDS.map((k) => `<option>${k}</option>`).join("")}</select></label><label class="f">For<select name="who"><option value="">everyone</option></select></label>
                <label class="f">Date<input name="date" type="date" required></label><label class="f">Time<input name="time" type="time"></label><button class="btn" type="submit">Add</button></form>
            </div>
            <div class="k-subcard">
              <h3 class="k-subh">Who has the kids, and school days</h3>
              <form class="form" id="k-sch"><label class="f">Pattern<select name="pattern"><option value="">none set</option>${Object.entries(PATTERNS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join("")}</select></label>
                <label class="f">Starting<input name="start" type="date"></label><button class="btn quiet" type="submit">Save pattern</button></form>
              <label class="f k-cal" style="margin-top:10px">School calendar<select id="k-cal"><option value="">none</option>${Object.entries(window.SCHOOL_CALENDARS || {}).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join("")}</select></label>
            </div>
            <div class="k-subcard" id="k-ops-slot"></div>
          </div>
        </div>
      </div>
      <div id="kin-circle" class="glass span-12">
        <h2>The people at home</h2>
        <p class="sub">Everyone you keep here and their birthdays, with school papers from Records and family trips from Odyssey.</p>
        <div id="k-people"></div>
        <div class="k-subcard" style="margin-top:16px">
          <h3 class="k-subh">Add someone</h3>
          <form class="form" id="k-person"><label class="f">Name<input name="name" required maxlength="40"></label><label class="f">Who<select name="role"><option value="kid">kid</option><option value="co-parent">co-parent</option><option value="family">family</option></select></label>
            <label class="f">Birthday<input name="born" type="date"></label><button class="btn quiet" type="submit">Add</button></form>
        </div>
        <h3 class="circle-h" style="margin-top:22px">From Records and Odyssey</h3>
        <div id="k-other"></div>
      </div>
    </section>`;
  let redact = false;
  /* The register's circles: presentation grouping only — a person's role string is never changed, just shelved. */
  const CIRCLES = [
    { key: "household", title: "Household", roles: ["household member", "kid"] },
    { key: "family", title: "Family", roles: ["family", "co-parent"] },
    { key: "school", title: "School & care", roles: ["school contact"] },
    { key: "wider", title: "The wider circle", roles: [] }
  ];
  const circleOf = (role) => CIRCLES.find((c) => c.roles.includes(role)) || CIRCLES[CIRCLES.length - 1];
  const initials = (n) => { const parts = String(n || "").replace(/^(Ms\.|Mr\.|Mrs\.|Dr\.)\s+/i, "").split(/\s+/).filter(Boolean); return parts.slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?"; };
  function paint() {
    const D = window.KIN.data(), name = (id) => (D.people.find((p) => p.id === id) || {}).name || "";
    /* Next connection: the soonest dated thing ahead, drawn from everything Kin can see. */
    const ahead = [];
    for (const i of D.items) if (i.date >= D.today) ahead.push({ date: i.date, time: i.time || "", title: i.title, meta: [i.kind, i.who ? name(i.who) : ""].filter(Boolean).join(" · ") });
    for (const s of D.school) if (s.due && s.due >= D.today) ahead.push({ date: s.due, time: "", title: s.title, meta: "school · from Records" });
    if (D.schoolCal) for (const x of D.schoolCal.days) if (x.closed && x.to >= D.today) ahead.push({ date: x.from < D.today ? D.today : x.from, time: "", title: "No school: " + x.name, meta: (x.from === x.to ? "" : "through " + new Date(x.to + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " · ") + D.schoolCal.name });
    for (const t of D.trips) if ((t.end || t.start) >= D.today) ahead.push({ date: t.start < D.today ? D.today : t.start, time: "", title: t.name || t.dest, meta: "trip · from Odyssey" });
    for (const p of D.people) { const b = nextBirthday(p.born, D.today); if (b) ahead.push({ date: b.date, time: "", title: `${p.name} turns ${b.age}`, meta: "birthday" }); }
    ahead.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || "") < (b.time || "") ? -1 : 1));
    const nx = ahead[0], then = ahead.slice(1, 3), asDate = (dstr) => new Date(dstr + "T12:00:00");
    const rel = (dstr) => { const n = diff(D.today, dstr); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : `in ${n} days`; };
    $("#k-next").replaceChildren(...(nx ? [
      h("div.next-main", null,
        h("div.next-date", null,
          h("span.next-wd", null, asDate(nx.date).toLocaleDateString("en-US", { weekday: "long" })),
          h("span.next-num", null, asDate(nx.date).getDate()),
          h("span.next-my", null, asDate(nx.date).toLocaleDateString("en-US", { month: "long", year: "numeric" }))),
        h("div.next-body", null,
          h("span.next-rel", null, rel(nx.date)),
          h("p.next-title", null, nx.title),
          h("p.next-meta", null, [nx.time, nx.meta].filter(Boolean).join(" · ")))),
      ...(then.length ? [h("div.next-then", null, h("span.next-then-k", null, "Then"), ...then.map((t) => h("span.next-then-it", null, h("b", null, asDate(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })), t.title)))] : [])
    ] : [h("p.empty", null, "Nothing is coming up. Add a date below and it shows here and on the kitchen calendar.")]));
    $("#k-days").replaceChildren(...Array.from({ length: 14 }, (_, n) => { const d = addDays(D.today, n), who = whoHas(d, D.sch), its = D.items.filter((i) => i.date === d), sch = D.school.filter((s) => s.due === d), tr = D.trips.filter((t) => t.start <= d && (t.end || t.start) >= d);
      const bds = D.people.map((p) => ({ p, b: nextBirthday(p.born, D.today) })).filter((x) => x.b && x.b.date === d);
      const sd = schoolDay(D.schoolCal, d);
      if (!who && !its.length && !sch.length && !tr.length && !bds.length && !sd && n > 0) return null;
      const dt = new Date(d + "T12:00:00");
      const evs = [...its.map((i) => ({ kind: i.kind, text: `${i.time ? i.time + " " : ""}${i.title}${i.who ? " (" + name(i.who) + ")" : ""}` })), ...sch.map((s) => ({ kind: "school", text: "School: " + s.title })), ...tr.map((t) => ({ kind: "trip", text: "Trip: " + (t.name || t.dest) })), ...bds.map((x) => ({ kind: "birthday", text: `${x.p.name} turns ${x.b.age}` })), ...(sd ? [{ kind: "school", text: (sd.closed ? "No school: " : "Minimum day: ") + sd.name.replace(/ ?\(Minimum Days?\)$/, "") }] : [])];
      return h("div.day-row" + (n === 0 ? ".today" : ""), null,
        h("div.day-when", null,
          h("span.day-wd", null, n === 0 ? "Today" : n === 1 ? "Tomorrow" : dt.toLocaleDateString("en-US", { weekday: "short" })),
          h("span.day-num", null, dt.getDate()),
          h("span.day-mo", null, dt.toLocaleDateString("en-US", { month: "short" }))),
        h("div.day-what", null, ...(evs.length ? evs.map((e) => h("span.day-ev", null, h("i", { class: "dot k-" + e.kind, "aria-hidden": "true" }), e.text)) : [h("span.day-none", null, "Nothing dated")])),
        who ? h("span.pill" + (who === "you" ? ".hot" : ""), null, who === "you" ? "with you" : "with the other parent") : null); }).filter(Boolean));
    $("#k-item").who.replaceChildren(h("option", { value: "" }, "everyone"), ...D.people.filter((p) => p.role === "kid" || p.role === "household member").map((p) => h("option", { value: p.id }, p.name)));
    $("#k-cal").value = S.get("schoolCal", "") || "";
    const f = $("#k-sch"); if (D.sch) { f.pattern.value = D.sch.pattern || ""; f.start.value = D.sch.start || ""; }
    const groups = CIRCLES.map((c) => ({ c, ps: D.people.filter((p) => circleOf(p.role) === c) })).filter((g) => g.ps.length);
    $("#k-people").replaceChildren(...(groups.length ? groups.flatMap((g) => [
      h("h3.circle-h", null, g.c.title),
      h("div.people-grid", null, ...g.ps.map((p) => { const b = nextBirthday(p.born, D.today); return h("article.person.c-" + g.c.key, null,
        h("div.person-head", null,
          h("span.avatar", { "aria-hidden": "true" }, initials(p.name)),
          h("div.person-id", null, h("b.person-name", null, p.name), h("span.person-role", null, p.role)),
          h("button.btn.quiet.small", { type: "button", onclick: () => { S.remove("people", p.id); paint(); } }, "Remove")),
        p.note ? h("p.person-note", null, p.note) : null,
        b ? h("p.person-bday", null, `Birthday in ${b.days} d · turns ${b.age}`) : null); }))
    ]) : [h("p.empty", null, "Add the people at home below, and their birthdays join the calendar.")]));
    $("#k-other").replaceChildren(...(D.school.length || D.trips.length ? [
      ...D.school.map((s) => h("div.kv", null, h("span", null, h("b", null, s.title), h("br"), h("span.stat-s", null, `Records · school${s.due ? " · due " + s.due : ""}`)), h("a.btn.quiet.small", { href: "../records/" }, "Open Records →"))),
      ...D.trips.map((t) => h("div.kv", null, h("span", null, h("b", null, t.name || t.dest), h("br"), h("span.stat-s", null, `Odyssey · with the kids · ${t.start}${t.end ? " to " + t.end : ""}`)), h("a.btn.quiet.small", { href: "../odyssey/" }, "Open Odyssey →")))
    ] : [
      h("p.empty", null, "School papers kept in Records, and Odyssey trips marked for the kids, show here."),
      h("div.kv", null, h("span.stat-s", null, "Add one:"), h("span", null, h("a.btn.quiet.small", { href: "../records/" }, "Records →"), " ", h("a.btn.quiet.small", { href: "../odyssey/" }, "Odyssey →")))
    ]));
    if (redact && typeof document !== "undefined" && document.querySelectorAll) {
      document.querySelectorAll("#k-people .stat-s, #k-people .person-bday").forEach((el) => { el.style.filter = "blur(6px)"; });
    }
  }
  $("#k-item").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; const title = f.title.value.trim(); if (!title || !f.date.value) return; const it = S.add("items", { title, kind: f.kind.value, who: f.who.value, date: f.date.value, time: f.time.value });
    if (window.PB) PB.deadlines.publish({ title: (it.kind === "school" ? "School: " : "") + it.title, date: it.date, time: it.time || undefined, source: "kin", kind: it.kind, ref: it.id }); f.reset(); toast("Added"); paint(); });
  try {
    const raw = sessionStorage.getItem("prometheus.handoff");
    if (raw) {
      const handoff = JSON.parse(raw);
      if (handoff && handoff.pillar === "kin") {
        sessionStorage.removeItem("prometheus.handoff");
        $("#k-item").title.value = String(handoff.title || "").slice(0, 120);
        toast("Routed from Athenaeum into Kin date planner");
      }
    }
  } catch (e) { /* sessionStorage optional */ }
  $("#k-cal").addEventListener("change", (e) => { S.set("schoolCal", e.target.value || null); toast(e.target.value ? "School calendar on" : "School calendar off"); paint(); });
  $("#k-sch").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; S.set("schedule", f.pattern.value ? { pattern: f.pattern.value, start: f.start.value || day() } : null); toast("Pattern saved"); paint(); });
  $("#k-person").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; const name = f.name.value.trim(); if (!name) return; S.add("people", { name, role: f.role.value, born: f.born.value }); f.reset(); paint(); });
  $("#export").onclick = () => download(`kin_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };
  paint();

  /* what goes in the bag at a handoff, and hiding birthdays while someone looks on */
  (function mountKinOps() {
    const host = $("#k-ops-slot") || $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#k-ops-v2")) return;
    const PACK_KEY = "prometheus.kin.swapPackV1";
    const ITEMS = [
      ["folder", "School folder, signed slips and the reading log"],
      ["comfort", "The favorite stuffed animal and a bedtime book"],
      ["layers", "Warm coat, boots and gloves"],
      ["meds", "Any medicine, hairbrush and toothbrush"],
      ["tech", "Tablet, watch and the charger"]
    ];
    const rd = () => { try { return JSON.parse(localStorage.getItem(PACK_KEY) || "{}") || {}; } catch (_) { return {}; } };
    const wr = (v) => { try { localStorage.setItem(PACK_KEY, JSON.stringify(v)); } catch (_) {} };
    const sec = h("div", { id: "k-ops-v2" });
    host.appendChild(sec);

    function render() {
      const st = rd();
      const done = ITEMS.filter(([k]) => !!st[k]).length;
      sec.innerHTML = `<div class="row-actions" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h3 class="k-subh" style="margin:0">The bag for the next handoff</h3>
          <span class="row-actions"><span class="pill">${done}/${ITEMS.length} packed</span>
          <button type="button" class="btn quiet small" id="k-redact-btn">${redact ? "Show birthdays" : "Hide birthdays"}</button></span>
        </div>
        <p class="stat-s" style="margin:6px 0 10px">Tick things as they go in. Hide birthdays before you show someone this screen.</p>
        <div style="display:grid;gap:6px">${ITEMS.map(([k, l]) => `<label class="check"><input type="checkbox" data-kp="${k}" ${st[k] ? "checked" : ""}> ${l}</label>`).join("")}</div>
        <div style="margin-top:8px"><button type="button" class="btn quiet small" id="k-pack-reset">Empty the bag for next time</button></div>`;
      sec.querySelectorAll("[data-kp]").forEach((cb) => {
        cb.onchange = () => { const c = rd(); c[cb.dataset.kp] = cb.checked; wr(c); render(); };
      });
      sec.querySelector("#k-pack-reset").onclick = () => { wr({}); render(); toast("Ready for next time"); };
      sec.querySelector("#k-redact-btn").onclick = () => {
        redact = !redact;
        document.querySelectorAll("#k-dates .stat-s, #k-people .stat-s, #k-people .person-bday").forEach((el) => { el.style.filter = redact ? "blur(6px)" : ""; });
        render();
      };
    }
    render();
  })();
})();

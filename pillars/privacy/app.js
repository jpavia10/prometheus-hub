/* Privacy: California's delete request with its check-back date + 40-broker ledger + Hermes Opt-Out Intake queue + Account Hygiene (>365d password rotation) + Galaxy S24 Ultra checklist.
   Never stores real credentials, DROP IDs, or private tokens — dates and states only. */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile } = PK;
  const S = store("privacy");
  const app = $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  if (!S.get("brokers")) {
    S.set("brokers", ["Acxiom", "LexisNexis Risk Solutions", "Epsilon", "Experian", "Equifax", "TransUnion", "Whitepages", "BeenVerified", "Spokeo", "PeopleFinders", "TruthFinder", "Intelius"]
      .map((name) => ({ id: Math.random().toString(36).slice(2, 8), name, state: "not started", recheck: null })));
  }
  const STATES = ["not started", "opt-out sent", "confirmed removed", "recheck due"];
  const SAY = { "not started": "not asked", "opt-out sent": "asked", "confirmed removed": "recorded as gone", "recheck due": "look again" };      // the record keeps its own words; these are for reading
  if (!S.get("brokersV2")) {
    const bs = S.get("brokers", []);
    const have = new Set(bs.map((b) => b.name));
    for (const n of ["Spokeo", "AnyWho", "Whitepages", "TruthFinder", "Instant Checkmate", "Intelius", "US Search", "PeopleFinders", "MyLife", "FastPeopleSearch", "SearchPeopleFree", "SmartBackgroundChecks", "USA People Search", "FastBackgroundCheck", "CyberBackgroundChecks", "PeopleSearchNow", "USPhoneBook", "Veripages", "CheckPeople", "InfoTracer", "Social Catfish", "SearchQuarry", "Archives.com", "PropertyRecs", "LocateFamily", "Sync.me", "PeopleWhiz", "FreePeopleDirectory", "Pipl", "PimEyes", "FaceCheck.ID", "Acxiom", "LexisNexis Risk Solutions", "Epsilon", "Experian", "TransUnion", "OptOutPrescreen (credit-bureau prescreen opt-out)", "ZoomInfo", "RocketReach", "Apollo.io"]) {
      if (!have.has(n)) bs.push({ id: Math.random().toString(36).slice(2, 8), name: n, state: "not started", recheck: null });
    }
    S.set("brokers", bs); S.set("brokersV2", 1);
  }

  /* Extras union (Sebastian, 2026-11-14): data/broker-optouts.json's "extras" that are trackable
     opt-out actions (the CA DROP extra is skipped — it is this pillar's headline feature, not a broker). */
  if (!S.get("brokersV3")) {
    const bs = S.get("brokers", []);
    const have = new Set(bs.map((b) => b.name));
    for (const n of ["Clearview AI", "Nuwber", "Cocofinder", "Neighbor.report", "NAI opt-out"]) {
      if (!have.has(n)) bs.push({ id: Math.random().toString(36).slice(2, 8), name: n, state: "not started", recheck: null });
    }
    S.set("brokers", bs); S.set("brokersV3", 1);
  }

  /* PRI-GEM-04 (Sebastian, 2026-11-17): Gemini's 30 additional CPPA-registered brokers
     (privacy_gemini_brokers_20261116-2040.json) as a versioned union — existing states and
     confirmed-removed recheck dates are never touched (§H). Three of the 30 were already
     in the ledger and are skipped by the name check: BeenVerified, Clearview AI, Nuwber. */
  if (!S.get("brokersV4")) {
    const bs = S.get("brokers", []);
    const have = new Set(bs.map((b) => b.name));
    for (const n of ["People Data Labs", "LiveRamp", "The Work Number (Equifax)", "Fideo", "LexisNexis (Professional & Marketing Data)", "Data Axle", "PropertyRadar", "Thomson Reuters CLEAR", "Checksecrets", "USPeopleSearch", "Public Data Check", "Spyfly", "Search Public Records", "Public Information Services", "Private Reports", "PrivateRecords.net", "We Inform (TruthRecord)", "Information.com", "FreePeopleSearch", "TrestleIQ", "IDI (idiCORE)", "FOREWARN", "Seamless.AI", "Lusha", "LeadIQ", "UpLead", "Crunchbase"]) {
      if (!have.has(n)) bs.push({ id: Math.random().toString(36).slice(2, 8), name: n, state: "not started", recheck: null });
    }
    S.set("brokers", bs); S.set("brokersV4", 1);
  }

  const S24_CHECKS = [
    "SIM PIN lock enabled (carrier theft protection)",
    "Private DNS set to encrypted resolver (Quad9 / Cloudflare)",
    "Passkeys enabled on Google, Apple & financial accounts",
    "Google Find My Device offline network enabled",
    "Auto Blocker & USB Restricted Mode ON",
    "RCS end-to-end encryption verified in Messages",
  ];

  const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);

  app.innerHTML = `
    <section class="grid">
      <div class="glass lit span-6 docket"><h2>California’s request</h2><div id="v-drop"></div>
        <form class="form" id="v-drop-form">
          <label class="f">Status<select name="status"><option>not submitted</option><option>submitted</option><option>processing</option><option>complete</option></select></label>
          <label class="f">Submission date<input name="submitted" type="date"></label>
          <label class="f">Last checked<input name="checked" type="date"></label>
          <button class="btn" type="submit">Save</button>
        </form>
        <p class="note">Send it at <a href="https://privacy.ca.gov/drop/" target="_blank" rel="noopener">privacy.ca.gov/drop</a>. Brokers have to collect new requests at least every 45 days, and the state says it can take up to 90 days for your status to change. Never write your DROP ID here; dates and states are all this page keeps.</p>
        <div id="v-drop-timeline"></div>
      </div>

      <div class="glass span-6"><h2>Phone and mail</h2>
        <div id="v-s24"></div>
        <h3 style="margin-top:12px">Senders you asked Mail to stop</h3>
        <div id="v-intake"></div>
      </div>

      <div class="glass span-12"><h2>Your logins</h2><p class="sub">Name each place you sign in, whether it has a second step, and when you last changed the password. Never write the password itself.</p>
        <form class="form" id="v-acct-form">
          <label class="f">Service<input name="service" required maxlength="80"></label>
          <label class="f">Email used<input name="email" maxlength="80"></label>
          <label class="f">Second step<select name="tfa"><option>on</option><option>off</option><option>unknown</option></select></label>
          <label class="f">Password changed<input name="rotated" type="date"></label>
          <label class="f">Status<select name="status"><option>active</option><option>closing</option><option>closed</option></select></label>
          <button class="btn" type="submit">Add</button>
        </form>
        <div id="v-accts" style="margin-top:10px"></div>
      </div>

      <div class="glass span-12"><h2>Everyone on the list</h2><div id="v-plate"></div><label class="f" style="max-width:260px;margin:6px 0">Show<select id="v-bfilter"><option value="">Everyone</option><option value="not started">Not asked</option><option value="opt-out sent">Asked</option><option value="confirmed removed">Recorded as gone</option><option value="recheck due">Look again</option></select></label><div id="v-brokers"></div>
        <form class="form" id="v-broker-form" style="margin-top:10px"><label class="f wide">Add a company<input name="name" required maxlength="80"></label><button class="btn" type="submit">Add</button></form>
      </div>
    </section>`;

  /* 22 Dec 2026: one place changes a broker's state, for the list's button and for the room. "asked" is the day you said you asked, so the
     page can bring it back up; nothing else about the record changes. */
  function setBroker(id, state) {
    const bs = S.get("brokers", []), b = bs.find((x) => x.id === id); if (!b || !STATES.includes(state)) return false;
    b.state = state; if (state === "opt-out sent") b.asked = day();
    if (state === "confirmed removed" && window.PB) {
      b.recheck = PB.addDays(day(), 182);
      PB.deadlines.publish({ title: "Look again: is your name still off " + b.name + "?", date: b.recheck, source: "privacy", kind: "recheck", ref: b.id });
    } else if (state !== "confirmed removed") {
      b.recheck = null;
      if (window.PB && PB.deadlines && PB.deadlines.unpublish) PB.deadlines.unpublish("privacy", b.id);
    }
    S.set("brokers", bs); paint(); return true;
  }
  function getIntake() {
    try { return JSON.parse(localStorage.getItem("prometheus.privacy.intake") || "[]"); } catch (_) { return []; }
  }
  function saveIntake(arr) {
    try { localStorage.setItem("prometheus.privacy.intake", JSON.stringify(arr)); } catch (_) {}
  }

  function paint() {
    const today = day();
    const d = S.get("drop", { status: "not submitted", submitted: "", checked: "" });
    let clockStr = "";
    if (d.status === "complete") { if (window.PB && PB.deadlines.unpublish) PB.deadlines.unpublish("privacy", "ca-drop-45"); }      // recorded as complete: nothing left to look at on that day
    else if (d.submitted && window.PB) {
      const target45 = PB.addDays(d.submitted, 45);
      const rem = daysBetween(today, target45);
      clockStr = `<div class="kv drow"><span>Look again</span><b>${rem >= 0 ? `in ${rem} day${rem === 1 ? "" : "s"} (<span class="mono">${target45}</span>)` : `since <span class="mono">${target45}</span>`}</b></div>`;
      PB.deadlines.publish({ title: "Check California's delete request", date: target45, source: "privacy", kind: "drop", ref: "ca-drop-45" });
    }
    const stampCls = d.status === "complete" ? "stamp ok" : (d.status === "submitted" || d.status === "processing") ? "stamp pend" : "stamp open";
    $("#v-drop").innerHTML = `<div class="kv drow"><span>Status</span><span class="${stampCls}">${esc(d.status)}</span></div>`
      + (d.submitted ? `<div class="kv drow"><span>Submitted</span><b class="mono">${esc(d.submitted)}</b></div>` : "")
      + clockStr
      + (d.checked ? `<div class="kv drow"><span>Last checked</span><b class="mono">${esc(d.checked)}</b></div>` : "");

    const f = $("#v-drop-form");
    f.status.value = d.status; f.submitted.value = d.submitted || ""; f.checked.value = d.checked || "";

    /* PRI-GEM-05 (2026-11-17): the CPPA Delete Act statutory timeline, from
       privacy_gemini_drop-dates_20261116-2040.md (quotes + cppa.ca.gov sources). The
       2026-09-15 status-report date is the 45-day arithmetic consequence of the Aug 1
       pull start, not a date the statute names — it is labeled as inferred in the UI. */
    $("#v-drop-timeline").innerHTML = `<details class="drop-tl"><summary>The law’s own dates</summary><table class="fee-cmp"><thead><tr><th>Date</th><th>Step</th><th>Who</th></tr></thead><tbody>${[
      ["2024-01-01", "Data broker registry administration transfers from the Attorney General to the CPPA", "CPPA"],
      ["2025-11-13", "DROP system regulations approved", "CPPA"],
      ["2026-01-01", "DROP opens: one request reaches every registered broker", "Consumers"],
      ["2026-01-31", "Annual data broker registration deadline", "Brokers"],
      ["2026-08-01", "Brokers must begin pulling DROP requests at least every 45 days", "Brokers"],
      ["2026-09-15", "First 45-day status-report point (inferred: Aug 1 pull + 45 days)", "Brokers"],
      ["2028-01-01", "Triennial compliance audits begin; 6-year record retention applies", "CPPA / Brokers"],
    ].map(([dt, step, who]) => `<tr><td class="mono">${dt}</td><td>${esc(step)}</td><td>${esc(who)}</td></tr>`).join("")}</tbody></table>
    <p class="note">Full quotes and sources: <a href="https://cppa.ca.gov" target="_blank" rel="noopener">cppa.ca.gov</a> · submit at <a href="https://privacy.ca.gov/drop/" target="_blank" rel="noopener">privacy.ca.gov/drop</a></p></details>`;

    // S24 Ultra checklist
    const s24 = S.get("s24", {});
    $("#v-s24").innerHTML = "";
    S24_CHECKS.forEach((c) => {
      $("#v-s24").append(h("label.check", null,
        h("input", { type: "checkbox", ...(s24[c] ? { checked: "" } : {}), onchange: (ev) => { const m = S.get("s24", {}); m[c] = ev.target.checked; S.set("s24", m); } }),
        " ", c
      ));
    });

    // Hermes Intake Queue
    const intake = getIntake();
    $("#v-intake").innerHTML = "";
    if (!intake.length) $("#v-intake").append(h("p.empty", null, "None waiting. When you ask Mail to stop a sender, it shows here."));
    intake.forEach((q) => {
      $("#v-intake").append(h("div.kv", null,
        h("span", null, h("b", null, q.sender), h("span.stat-s", null, ` (${q.box || "mail"})`)),
        h("span", null,
          h("button.btn.quiet.small", {
            type: "button",
            onclick: () => {
              const bs = S.get("brokers", []);
              if (!bs.some((b) => b.name.toLowerCase() === q.sender.toLowerCase())) {
                bs.unshift({ id: Math.random().toString(36).slice(2, 8), name: q.sender, state: "opt-out sent", recheck: window.PB ? PB.addDays(day(), 30) : null });
                S.set("brokers", bs);
              }
              saveIntake(intake.filter((x) => x.id !== q.id));
              toast("Moved to the list"); paint();
            },
          }, "Add to the list"), " ",
          h("button.btn.quiet.small", { type: "button", onclick: () => { saveIntake(intake.filter((x) => x.id !== q.id)); paint(); } }, "Dismiss")
        )
      ));
    });

    // Accounts (>365d rotation stale check)
    const accts = S.list("accounts");
    $("#v-accts").innerHTML = accts.map((a) => {
      const age = a.rotated ? daysBetween(a.rotated, today) : null;
      const stale = a.status === "active" && age != null && age > 365;
      return `<div class="kv arow"><span><b>${esc(a.service)}</b> · ${esc(a.email || "")}${stale ? ' <span class="pill over">Password over a year old</span>' : ""}${a.tfa === "off" ? ' <span class="pill soon">No second step</span>' : ""}</span><b>second step ${esc(a.tfa)} · ${esc(a.status)}</b></div>`;
    }).join("") || `<p class="empty">No logins written down yet.</p>`;

    // Brokers — the exposure plate: counts and scale drawn from the ledger itself, never hard-coded.
    const brokers = S.get("brokers", []);
    const STCLS = { "not started": "st-open", "opt-out sent": "st-sent", "confirmed removed": "st-done", "recheck due": "st-recheck" };
    const counts = {}; for (const s of STATES) counts[s] = brokers.filter((b) => b.state === s).length;
    const routed = brokers.filter((b) => window.BROKER_OPTOUTS && window.BROKER_OPTOUTS[b.name]).length;
    const seg = (s) => counts[s] ? `<span class="seg ${STCLS[s]}" style="flex-grow:${counts[s]}" title="${esc(SAY[s])}: ${counts[s]}"></span>` : "";
    const leg = (s) => `<span class="leg-item"><span class="leg-dot ${STCLS[s]}"></span>${esc(SAY[s])} <b>${counts[s]}</b></span>`;
    $("#v-plate").innerHTML = `<div class="plate">
      <div class="plate-head"><span class="plate-big">${brokers.length}</span><span class="plate-k">companies on the list</span></div>
      <div class="plate-bar">${["not started", "opt-out sent", "recheck due", "confirmed removed"].map(seg).join("")}</div>
      <div class="plate-legend">${["confirmed removed", "opt-out sent", "recheck due", "not started"].filter((s) => counts[s]).map(leg).join("")}</div>
      <p class="plate-sub"><b>${routed}</b> of them have a removal page to open. Once one is recorded as gone, you’re reminded to look again in six months, because names come back.</p>
    </div>`;
    $("#v-brokers").innerHTML = "";
    const bf = ($("#v-bfilter") || {}).value || "";
    for (const b of brokers) {
      if (bf && b.state !== bf) continue;
      $("#v-brokers").append(h("div.kv.brow " + (STCLS[b.state] || "st-open"), null,
        h("span", null, h("b.bname", null, b.name), " ", h("span", { class: "pill " + (STCLS[b.state] || "st-open") }, SAY[b.state] || b.state),
          (window.BROKER_OPTOUTS && window.BROKER_OPTOUTS[b.name]) ? h("a", { href: window.BROKER_OPTOUTS[b.name], target: "_blank", rel: "noopener", class: "stat-s route" }, " removal page ↗") : null,
          b.recheck ? h("span.stat-s.mono", null, ` look again ${b.recheck}`) : null),
        h("button.btn.quiet.small", {
          type: "button",
          onclick: () => {
            setBroker(b.id, STATES[(STATES.indexOf(b.state) + 1) % STATES.length]);
          },
        }, "Next step")
      ));
    }
  }

  $("#v-drop-form").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; S.set("drop", { status: f.status.value, submitted: f.submitted.value, checked: f.checked.value }); toast("Saved"); paint(); });
  $("#v-bfilter").addEventListener("change", () => paint());
  $("#v-broker-form").addEventListener("submit", (e) => { e.preventDefault(); const name = e.target.name.value.trim(); if (!name) return; const bs = S.get("brokers", []); bs.push({ id: Math.random().toString(36).slice(2, 8), name, state: "not started", recheck: null }); S.set("brokers", bs); e.target.reset(); paint(); });
  $("#v-acct-form").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; S.add("accounts", { service: f.service.value.trim(), email: f.email.value.trim(), tfa: f.tfa.value, rotated: f.rotated.value, status: f.status.value }); f.reset(); paint(); });
  $("#export").onclick = () => download(`privacy_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const fl = await pickFile(); if (!fl) return; try { S.load(JSON.parse(await fl.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };
  paint();
  window.PRIVACY = {
    STATES, paint, setBroker,
    data: () => ({ today: day(), drop: S.get("drop", null), brokers: S.get("brokers", []), accounts: S.list("accounts"), phone: S.get("s24", {}), google: S.get("googleDone", {}), freezes: S.get("freezesV1", {}) }),
    setDrop(change) { S.set("drop", { status: "not submitted", submitted: "", checked: "", ...S.get("drop", {}), ...change }); paint(); },
    setPhone(key, on) { if (!S24_CHECKS.includes(key)) return; const m = S.get("s24", {}); m[key] = !!on; S.set("s24", m); paint(); },
    setGoogle(n, on) { const m = S.get("googleDone", {}); if (on) m[n] = day(); else delete m[n]; S.set("googleDone", m); },
    setLogin(id, change) { S.update("accounts", id, change); paint(); },
  };
})();

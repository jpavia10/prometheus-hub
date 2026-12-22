/* Records v3: 7-day School/TK Shield & 30-day renewal alert banner + instant Serial/Model vault search + 1-tap sample Warranty+TK seed + 2026 Deadline Templates. */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile, field, G } = PK;
  const S = store("records");
  const app = $("#app");
  const filesThisPage=new Map(),DOC_KEY="prometheus.records.docs",MAX_FILE=10*1024*1024;
  let selectedAttachment=null, selectionEpoch=0, registering=false;
  function durableDocs(){const raw=localStorage.getItem(DOC_KEY),rows=raw===null?[]:JSON.parse(raw);if(!Array.isArray(rows))throw Error("Catalogue unreadable. Recover or export first; nothing overwritten.");return rows;}
  function saveDocs(rows){if(!S.set("docs",rows)||JSON.stringify(durableDocs())!==JSON.stringify(rows))throw Error("Save could not be verified. Review before retrying.");}
  // Metadata registration does not require a secure origin. getRandomValues is
  // available on HTTP as well; file fingerprinting still requires SubtleCrypto.
  function newDocumentId(rows){
    const ids=new Set(rows.map(r=>r.id));
    for(let i=0;i<8;i++){
      const id=typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
      if(!ids.has(id))return id;
    }
    throw Error("Could not allocate a unique document identifier. Nothing saved.");
  }
  async function describeFile(file){
    if(!file||!file.size||file.size>MAX_FILE)throw Error("Choose a nonempty file up to 10 MiB.");
    const bytes=new Uint8Array(await file.arrayBuffer()),kind=RECORDS.fileKind(file.type,bytes);
    if(!kind)throw Error("Unsupported or mismatched file type. No attachment registered.");
    if(!crypto.subtle)throw Error("File fingerprinting requires a secure browser origin. Metadata registration remains available.");
    const digest=await crypto.subtle.digest("SHA-256",bytes);
    return {file,meta:{name:file.name.slice(0,240),size:file.size,kind,sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join(""),storage:"reselect",visibility:"private-local"}};
  }

  field({ count: 900, at: [0.76, 0.32], scale: 0.24, glyph: (n) => [...G.line(Math.round(n * 0.34), -0.5, -0.7, -0.5, 0.7), ...G.line(Math.round(n * 0.33), 0, -0.7, 0, 0.7), ...G.line(Math.round(n * 0.33), 0.5, -0.7, 0.5, 0.7)] });
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CATS = ["school", "warranty", "vehicle", "home", "financial", "medical", "identity", "other"];
  const addDays = (ds, n) => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  const TEMPLATES_2026 = [
    { title: "IRS Federal Return / Extension (Form 1040 / 4868)", category: "financial", issuer: "IRS", due: "2026-04-15", where: "", notes: "" },
    { title: "CA Franchise Tax Board (Form 540)", category: "financial", issuer: "CA FTB", due: "2026-04-15", where: "", notes: "" },
    { title: "Kern County Property Tax — 1st Installment", category: "home", issuer: "Kern County Treasurer", due: "2026-12-10", where: "", notes: "Late after 5 PM that day" },
    { title: "Registration and title renewal", category: "vehicle", issuer: "DMV", due: "2026-06-30", where: "Glovebox", notes: "" },
    { title: "Violet TK Enrollment / Shot Record Packet", category: "school", issuer: "El Tejon / District", due: "2026-08-01", where: "", notes: "" }
  ];

  const nextOf = (iso, today) => { let d = iso; while (d < today) { const x = new Date(d + "T12:00:00"); x.setFullYear(x.getFullYear() + 1); d = x.toISOString().slice(0, 10); } return d; };
  const getRecordsMath = () => (typeof window !== "undefined" && window.RECORDS) || (typeof globalThis !== "undefined" && globalThis.RECORDS);
  const getPB = () => (typeof window !== "undefined" && window.PB) || (typeof globalThis !== "undefined" && globalThis.PB) || null;

  function exportShieldSummary(todayOpt, docsOpt) {
    const opts = (todayOpt && typeof todayOpt === "object" && !Array.isArray(todayOpt))
      ? todayOpt
      : { today: todayOpt, docs: docsOpt };
    const t = opts.today || day();
    const docs = Array.isArray(opts.docs) ? opts.docs : S.list("docs");
    const recMath = getRecordsMath();
    const overdueItems = [];
    const urgentItems = [];
    const soonItems = [];
    let okCount = 0;
    let noneCount = 0;
    for (const d of docs) {
      const c = recMath.classify(d, t);
      if (c.flag === "overdue") overdueItems.push({ d, c });
      else if (c.flag === "urgent") urgentItems.push({ d, c });
      else if (c.flag === "soon") soonItems.push({ d, c });
      else if (c.flag === "ok") okCount++;
      else noneCount++;
    }
    const byDays = (a, b) => a.c.days - b.c.days;
    overdueItems.sort(byDays);
    urgentItems.sort(byDays);
    soonItems.sort(byDays);
    const fmtItem = ({ d, c }) =>
      `  - ${d.title} [${d.category || "other"}]${d.serial ? ` (#${d.serial})` : ""} — due ${d.due} (${c.days < 0 ? `${Math.abs(c.days)}d overdue` : `${c.days}d`})${d.where ? ` · loc: ${d.where}` : ""}`;
    const lines = [
      `RECORDS SHIELD SUMMARY — ${t}`,
      `Total Documents: ${docs.length}`,
      `Overdue: ${overdueItems.length} | 7-Day School Shield (Urgent): ${urgentItems.length} | 30-Day Renewals: ${soonItems.length}`,
    ];
    if (overdueItems.length) lines.push("OVERDUE:", ...overdueItems.map(fmtItem));
    if (urgentItems.length) lines.push("7-DAY URGENT SCHOOL SHIELD:", ...urgentItems.map(fmtItem));
    if (soonItems.length) lines.push("30-DAY RENEWALS:", ...soonItems.map(fmtItem));
    if (!overdueItems.length && !urgentItems.length && !soonItems.length) {
      lines.push("Status: Clear — no overdue items, 7-day school deadlines, or 30-day renewals.");
    }
    const summary = lines.join("\n");
    return {
      today: t,
      total: docs.length,
      overdue: overdueItems.length,
      urgentSchool: urgentItems.length,
      urgent: urgentItems.length,
      renewals30: soonItems.length,
      soon: soonItems.length,
      within30: urgentItems.length + soonItems.length,
      ok: okCount,
      undated: noneCount,
      counts: {
        overdue: overdueItems.length,
        urgentSchool: urgentItems.length,
        renewals30: soonItems.length,
        within30: urgentItems.length + soonItems.length,
        ok: okCount,
        none: noneCount,
      },
      items: {
        overdue: overdueItems.map(({ d, c }) => ({ ...d, flag: c.flag, days: c.days })),
        urgentSchool: urgentItems.map(({ d, c }) => ({ ...d, flag: c.flag, days: c.days })),
        renewals30: soonItems.map(({ d, c }) => ({ ...d, flag: c.flag, days: c.days })),
      },
      summary,
      text: summary,
    };
  }

  const RECORDS_APP_API = {
    data: () => ({ today: day(), docs: S.list("docs"), shield: exportShieldSummary() }),
    exportShieldSummary, CATS,
    open: (id) => { const d = S.list("docs").find((x) => x.id === id); if (d) openDocument(d); },
    renew: (id) => { const d = S.list("docs").find((x) => x.id === id); if (d) renewDialog(d); },
    renewNow: (id) => renewNow(id),
    unfile: (id) => unfile(id),
    restore: (prev) => restore(prev),
    search: (q) => { const i = $("#r-q"); if (i) { i.value = q || ""; paint(); } },
    nextOf,
  };
  if (typeof window !== "undefined") window.RECORDS_APP = RECORDS_APP_API;
  if (typeof globalThis !== "undefined") globalThis.RECORDS_APP = RECORDS_APP_API;

  /* The second room (22 Dec 2026): what needs you first; filing asks for three things (what it is, its drawer, the date that matters)
     and keeps the rest under More; the register is searched in place; the ready-made dates sit last. Every id the room and the proofs
     use is kept (#r-form, #r-q, #r-list, #r-alerts, #r-tpls, #r-export-shield, #r-preset, #r-source-file). */
  app.innerHTML = `
    <section class="grid">
      <div class="glass lit span-12 docket-panel"><h2>What needs you</h2><div id="r-plate"></div><div id="r-alerts"></div></div>
      <div class="glass span-12 slip-panel"><h2>File a paper</h2>
        <form class="form r-file" id="r-form">
          <label class="f wide">What is it?<input name="title" required maxlength="120" autocomplete="off" placeholder="Car registration, passport, fridge warranty"></label>
          <fieldset class="r-kinds wide"><legend>Which drawer</legend><div class="r-kind-row">${CATS.map((c) => `<label class="r-kind"><input type="radio" name="category" value="${c}"${c === "other" ? " checked" : ""}><span>${c}</span></label>`).join("")}</div></fieldset>
          <label class="f wide">The date that matters<span class="r-hint">When it renews, runs out or is due. Leave it empty if it never does.</span><input name="due" type="date"></label>
          <details class="r-more wide" id="r-more"><summary>More: who issued it, its number, where the original is</summary>
            <div class="form r-more-body">
              <label class="f wide">Where the original is<input name="where" maxlength="160" placeholder="Glovebox, the safe, a folder in Drive"></label>
              <label class="f">Who issued it<input name="issuer" maxlength="80" placeholder="DMV, Samsung, the school"></label>
              <label class="f">Its number<input name="serial" maxlength="60" placeholder="Serial or policy number"></label>
              <label class="f">Date on the paper<input name="date" type="date"></label>
              <label class="f wide">Notes<input name="notes" maxlength="200"></label>
              <label class="f wide">How long to keep it<select id="r-preset"><option value="">No rule</option></select></label>
              <label class="f wide">Check it against the file (optional)<input id="r-source-file" type="file" accept="application/pdf,image/png,image/jpeg,text/plain"></label><p id="r-file-state" class="stat-s wide" role="status">Only the details are kept. The file itself is never stored here.</p>
            </div>
          </details>
          <div class="r-file-acts wide"><button class="btn" type="submit">File it</button></div>
        </form>
      </div>
      <div class="glass span-12 register-panel"><h2>Every paper</h2>
        <form class="form r-find" role="search" onsubmit="return false"><label class="f wide">Find a paper<input id="r-q" type="search" placeholder="A name, a number, a place or a date"></label></form>
        <div class="stat-s" id="r-count"></div>
        <div id="r-list"></div>
      </div>
      <div class="glass span-12 tpl-panel"><h2>Ready-made dates</h2>
        <p class="stat-s">One tap files a date that comes round every year, set for its next turn. Add where you keep the paper afterwards.</p>
        <div class="row-actions" id="r-tpls"></div>
        <div class="row-actions"><button class="btn quiet small" id="r-export-shield" type="button">Download a list of what's due</button></div>
      </div>
    </section>`;

  TEMPLATES_2026.forEach((tpl) => {
    $("#r-tpls").append(h("button.btn.quiet.small", {
      type: "button",
      onclick: () => {
        const due = nextOf(tpl.due, day());   /* a deadline that has passed this year is filed for its next one (22 Dec 2026) */
        if (S.list("docs").some((d) => d.title === tpl.title && d.due === due)) { toast("Already registered"); return; }
        const rec = S.add("docs", { ...tpl, due, date: day() }); paint(); filed(rec && rec.id ? rec : S.list("docs").find((d) => d.title === tpl.title && d.due === due));
      }
    }, "+ " + tpl.title.split("(")[0].trim()));
  });

  $("#r-export-shield").onclick = () => {
    const res = exportShieldSummary();
    download(`records_shield_${res.today}.json`, res);
    toast(`Saved: ${res.overdue} overdue, ${res.urgentSchool} for school this week, ${res.renewals30} within 30 days`);
  };

  let showAll = false;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const niceDate = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? `${MON[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}, ${iso.slice(0, 4)}` : "";
  function paint() {
    const t = day(), docs = S.list("docs"), recMath = getRecordsMath(), pb = getPB();
    const alerts = [];
    const tally = { overdue: 0, urgent: 0, soon: 0 };
    for (const d of docs) {
      if (pb && pb.deadlines && d.due) pb.deadlines.publish({ title: (d.category === "school" ? "School: " : "Renewal: ") + d.title, date: d.due, source: "records", kind: d.category === "school" ? "school" : "renewal", ref: d.id });
      const c = recMath.classify(d, t);
      if (c.flag === "overdue" || c.flag === "urgent" || c.flag === "soon") { alerts.push({ d, c }); tally[c.flag]++; }
    }

    /* The register plate: the office's own counts, read straight off the classifications above. */
    const cell = (n, k, cls) => `<div class="plate-cell ${cls || ""}"><span class="plate-v">${n}</span><span class="plate-k">${k}</span></div>`;
    $("#r-plate").innerHTML = !docs.length ? "" :
      cell(docs.length, "On file") +
      cell(tally.overdue, "Overdue", tally.overdue ? "is-bad" : "") +
      cell(tally.urgent, "School, this week", tally.urgent ? "is-bad" : "") +
      cell(tally.soon, "Within 30 days", tally.soon ? "is-warn" : "");

    /* each paper that needs you, with the two things you do about it right there: renew it (one tap, Undo) or open it */
    const stampFor = (c) => c.flag === "overdue" ? `${-c.days} day${c.days === -1 ? "" : "s"} overdue` : c.flag === "urgent" ? (c.days === 0 ? "School, today" : `School, ${c.days} day${c.days === 1 ? "" : "s"}`) : c.days === 0 ? "Due today" : `In ${c.days} day${c.days === 1 ? "" : "s"}`;
    const al = $("#r-alerts"); al.replaceChildren();
    if (!alerts.length) al.append(h("div.r-clear", null, h("p", null, docs.length ? "Nothing is overdue or due in the next 30 days." : "Nothing filed yet. File a paper with the date that matters and it shows here when it comes close."), h("button.btn.quiet", { type: "button", onclick: () => { const f = $("#r-form"); if (PK.reveal) PK.reveal(f); setTimeout(() => { try { f.elements.title.focus({ preventScroll: true }); } catch (_) {} }, 450); } }, "File a paper")));
    for (const { d, c } of alerts.sort((a, b) => a.c.days - b.c.days)) al.append(h("div.docket-row.f-" + c.flag, null,
      h("span.stamp." + (c.flag === "soon" ? "warn" : "bad"), null, stampFor(c)),
      h("span.docket-main", null, h("b", null, d.title), d.where ? h("span.docket-where", null, " · " + d.where) : ""),
      h("b.docket-due", null, niceDate(d.due)),
      h("span.docket-acts", null,
        h("button.btn.small", { type: "button", onclick: () => renewNow(d.id) }, "I renewed it"),
        h("button.btn.quiet.small", { type: "button", onclick: () => openDocument(d) }, "Open"))));

    const q = ($("#r-q").value || "").toLowerCase();
    const byDue = (a, b) => (a.due || "9999").localeCompare(b.due || "9999") || String(a.title).localeCompare(String(b.title));
    const shown = RECORDS.rankDocs([...docs].sort(byDue),q,d=>window.PLinks?PLinks.forRecord("records",d.id).filter(l=>l.review!=="rejected").map(l=>[l.kind,l.fromId,l.toId].join(" ")):[]);
    $("#r-count").textContent = q.trim() ? `${shown.length} of your ${docs.length} paper${docs.length === 1 ? "" : "s"} match.` : docs.length ? `${docs.length} paper${docs.length === 1 ? "" : "s"} on file, by drawer.` : "";

    /* Folio numbers: an entry's fixed place in the bound register — its position in the
       full register sorted by due date, assigned before any search filter is applied. */
    const folio = new Map([...docs].sort(byDue).map((d, i) => [d.id, i + 1]));
    const pad3 = (n) => String(n).padStart(3, "0");

    const el = $("#r-list"); el.innerHTML = shown.length ? "" : `<p class="empty">${docs.length ? "Nothing matches that." : "Your papers show here, drawer by drawer, once you file one."}</p>`;
    /* a long register stops after a dozen papers with Show all, so the tab stays a few screens long (search shows every match) */
    let room = q.trim() || showAll ? Infinity : 12;
    if (shown.length) el.append(h("div.led-head", null,
      h("span", null, "Folio · Filed"),
      h("span", null, "Document"),
      h("span", null, "Original lives"),
      h("span.led-head-due", null, "Due · Status"),
      h("span", null, "")
    ));
    const extraCats = [...new Set(shown.map((d) => d.category || "other"))].filter((c) => !CATS.includes(c));
    for (const cat of q.trim()?["Search results"]:[...CATS, ...extraCats]) {
      const group = q.trim()?shown:shown.filter((d) => (d.category || "other") === cat);
      if (!group.length || room <= 0) continue;
      el.append(h("div.drawer-h", null,
        h("span.drawer-tab", null, cat),
        h("span.drawer-count", null, `${group.length} on file`)
      ));
      for (const d of group) {
        if (room-- <= 0) break;
        const c = recMath.classify(d, t);
        const stamp = c.flag === "overdue" ? h("span.stamp.bad", null, "Overdue")
          : c.flag === "urgent" ? h("span.stamp.bad", null, "School, this week")
          : c.flag === "soon" ? h("span.stamp.warn", null, "Coming up")
          : c.flag === "none" ? h("span.stamp.dim", null, "No date filed") : "";
        const daysLine = c.flag === "none" ? "no due date"
          : c.days < 0 ? `${Math.abs(c.days)}d overdue`
          : c.days === 0 ? "due today" : `in ${c.days}d`;
        const sub = [d.issuer || "", d.serial ? "#" + d.serial : ""].filter(Boolean).join(" · ");
        const forWhat = window.PLinks ? PLinks.forRecord("records", d.id).filter((l) => l.toPillar === "records" && l.toId === d.id && l.review !== "rejected").map((l) => PLinks.resolve(l)).filter((r) => r && r.from && r.from.found) : [];
        el.append(h("div.led-row.f-" + c.flag, { "data-rec": window.PRec ? PRec.ref("records", "doc", d.id) : "" },
          h("div.led-folio", null,
            h("span.led-no", null, "№ " + pad3(folio.get(d.id) || 0)),
            d.date ? h("span.led-date", null, d.date) : ""
          ),
          h("div.led-main", null,
            h("div.led-title", null, h("b", null, d.title), stamp),
            sub ? h("div.led-sub", null, sub) : "",
            d.attachment?h("div.led-sub",null,filesThisPage.has(d.id)?"File checked on this visit":"Choose the file again to see it here"):"",
            ...forWhat.slice(0, 2).map((r) => h("div.led-sub", null, h("a", { href: `../${r.from.pillar}/#rec=${encodeURIComponent(r.from.ref)}` }, `For: ${r.from.title} · ${r.from.pillar[0].toUpperCase() + r.from.pillar.slice(1)}`))),
            /* REC-GEM-04 (2026-11-17): retention verdict per doc — keep-until label,
               shred eligibility, and the rule's source link. */
            (() => { const ss = recMath.shredStatus ? recMath.shredStatus(d, t) : null; if (!ss || (!ss.rule && !/never shred/i.test(ss.keepUntilLabel))) return "";
              return h("div.led-sub", null, `${ss.canShred ? "Past its keep-for date, check before you shred it. " : ""}${ss.keepUntilLabel}`,
                ss.rule ? h("a", { href: ss.rule.url, target: "_blank", rel: "noopener", class: "stat-s" }, ` ${ss.rule.source} ↗`) : null); })()
          ),
          h("div.led-meta", null,
            h("div.led-loc", null, d.where || "—"),
            h("div.led-due", null,
              h("span.led-due-date", null, d.due || "—"),
              h("span.led-days", null, daysLine)
            ),
            h("button.btn.small", {type:"button",onclick:()=>openDocument(d)}, "Open"),
            d.due ? h("button.btn.quiet.small", { type: "button", onclick: () => renewNow(d.id) }, "I renewed it") : "",
            h("button.btn.quiet.small", { type: "button", onclick: () => { if(!confirm("Remove this catalogue entry? Original files are not deleted."))return;try{const rows=durableDocs();if(rows.filter(x=>x.id===d.id).length!==1||JSON.stringify(rows.find(x=>x.id===d.id))!==JSON.stringify(d))throw Error("Record changed; reopen.");saveDocs(rows.filter(x=>x.id!==d.id));filesThisPage.delete(d.id);if (pb && pb.deadlines) pb.deadlines.unpublish("records", d.id); paint(); toast(`Taken off the list: ${d.title}`,9000,()=>putBack(d));}catch(e){toast(e.message);} } }, "Remove")
          )
        ));
      }
    }
    if (!q.trim() && !showAll && shown.length > 12) el.append(h("button.btn.quiet.r-showall", { type: "button", onclick: () => { showAll = true; paint(); } }, `Show all ${shown.length} papers`));
  }

  /* REC-GEM-04 (2026-11-17): retention preset selector — choosing a rule pre-fills the
     register form with the rule's document class; permanent rules stamp the notes so
     the never-shred class is visible at filing time. */
  const presetSel = $("#r-preset");
  if (presetSel && window.RECORDS_RETENTION) {
    for (const r of window.RECORDS_RETENTION) {
      const o = document.createElement("option");
      o.value = String(r.n); o.textContent = `${r.document} — keep ${r.keep}`;
      presetSel.append(o);
    }
    presetSel.addEventListener("change", () => {
      const r = (window.RECORDS_RETENTION || []).find((x) => String(x.n) === presetSel.value);
      const f = $("#r-form"); if (!r || !f) return;
      f.title.value = r.document;
      f.notes.value = r.keep_years === "permanent" ? "Keep for good, never shred (" + r.source + ")" : `Keep ${r.keep} (${r.source})`;
      toast(`Keep it ${r.keep}`);
    });
  }

  /* A document handed over by another pillar (Garage: "File the receipt in Records"): the form opens filled in, and saving it links
     the new document to the record it belongs to (docs/architecture/RECORDS.md). Nothing is saved until the owner presses Register. */
  let pendingLink = null;
  const hand = PK.takeHand ? PK.takeHand("records", "add-doc") : null;
  if (hand) {
    const f = $("#r-form");
    for (const [k, v] of Object.entries(hand.fields || {})) if (f.elements[k] && v != null) { f.elements[k].value = String(v); if (v !== "" && f.elements[k].closest && f.elements[k].closest("#r-more")) $("#r-more").open = true; }
    const from = hand.link && window.PRec ? PRec.resolve(hand.link.from) : null;
    if (from && from.found) {
      pendingLink = { ...hand.link, back: hand.back || "", title: from.title, pillar: from.pillar };
      const word = { receipt: "receipt", invoice: "invoice", warranty: "warranty" }[hand.link.kind] || "a document";
      f.prepend(h("p.stat-s", { id: "r-for" }, `Filing this keeps it as ${word === "a document" ? word : "the " + word} for ${from.title} (${from.pillar[0].toUpperCase() + from.pillar.slice(1)}).`));
    }
    setTimeout(() => { if (PK.reveal) PK.reveal(f); try { f.elements.title.focus(); } catch (_) {} }, 150);
  }

  /* Renewed (22 Dec 2026): the new due date goes on the record, the old one into its history, and the shared calendar moves with it. */
  function renewDialog(d){
    const t=day(),dialog=h("dialog.r-reader",{"aria-label":"Renewed"}),status=h("p.r-reader-status",{role:"status"}),input=h("input",{type:"date",name:"due",required:true,value:RECORDS.nextDue(d.due,t)});
    const form=h("form.form",null,h("label.f.wide",null,"New due date",input),h("button.btn",{type:"submit"},"Save the new date"),h("button.btn.quiet",{type:"button",onclick:()=>dialog.close()},"Cancel"));
    form.onsubmit=(e)=>{e.preventDefault();try{saveDocs(RECORDS.renew(durableDocs(),d,input.value,t));dialog.close();paint();toast(`Renewed: next due ${input.value}`);}catch(err){status.textContent=err.message;}};
    dialog.append(h("h2",null,"Renewed: "+d.title),h("p.stat-s",null,`Was due ${d.due}. A year on is filled in; change it to the date on the new paper.`),status,form);
    document.body.append(dialog);dialog.addEventListener("close",()=>dialog.remove(),{once:true});dialog.showModal();try{input.focus();}catch(_){}
  }
  function openDocument(d){
    const dialog=h("dialog.r-reader",{"aria-label":"Document reader"});
    const title=h("h2",null,d.title),status=h("p.r-reader-status",{role:"status"}),preview=h("div.r-reader-preview"),meta=h("dl.r-reader-meta"),close=h("button.btn.quiet",{type:"button",onclick:()=>dialog.close()},"Close");
    for(const [name,value] of [["Drawer",d.category],["The date that matters",d.due],["Where the original is",d.where],["Who issued it",d.issuer],["Its number",d.serial],["Date on the paper",d.date],["Notes",d.notes],...(Array.isArray(d.renewals)&&d.renewals.length?[["Renewed",d.renewals.map(r=>`${r.was||"no date"} to ${r.now}`).join("; ")]]:[]),["File check",d.attachment?.sha256]]){meta.append(h("dt",null,name),h("dd",null,value||"Not filed"));}
    const upload=h("input",{type:"file",accept:"application/pdf,image/png,image/jpeg,text/plain","aria-label":"Choose the file again"});upload.disabled=!d.attachment;
    let url=null,epoch=0;
    function clear(){if(url)URL.revokeObjectURL(url);url=null;preview.replaceChildren();}
    async function show(entry){
      const attempt=++epoch;clear();
      if(!entry){status.textContent=d.attachment?"To see the paper here, choose its file again below.":"";return;}
      status.textContent="The file matches. You can see it here until you leave this page.";
      try{
        const kind=entry.meta.kind;
        if(kind==="text"){const text=await entry.file.text();if(attempt===epoch&&dialog.open)preview.append(h("pre",null,text.slice(0,200000)));}
        else if(["png","jpeg"].includes(kind)){url=URL.createObjectURL(entry.file);preview.append(h("img",{src:url,alt:"Selected original document"}));}
        else preview.append(h("p",null,"The file matches. Open it on your phone to read it; it can't be shown here."));
      }catch(e){if(attempt===epoch&&dialog.open){clear();status.textContent="The file matches, but it couldn't be shown. Choose it again to retry.";}}
    }
    upload.onchange=async()=>{
      const attempt=++epoch;clear();status.textContent="Checking the file…";
      try{const e=await describeFile(upload.files[0]);if(attempt!==epoch||!dialog.open)return;if(!RECORDS.sameAttachment(d.attachment,e.meta))throw Error("That isn't the same file that was filed. Nothing changed.");filesThisPage.set(d.id,e);await show(e);}
      catch(e){if(attempt===epoch&&dialog.open){clear();status.textContent=e.message;}}
    };
    const form=h("form.form",null,h("label.f.wide",null,"Title",h("input",{name:"title",value:d.title,required:true,maxlength:120})),h("label.f.wide",null,"Original location",h("input",{name:"where",value:d.where||"",maxlength:160})),h("label.f.wide",null,"Notes",h("textarea",{name:"notes",maxlength:200},d.notes||"")),h("button.btn",{type:"submit"},"Save"));
    form.onsubmit=e=>{e.preventDefault();try{saveDocs(RECORDS.editDoc(durableDocs(),d,Object.fromEntries(new FormData(form))));dialog.close();paint();toast("Saved");}catch(err){status.textContent=err.message;}};
    const acts=h("div.r-reader-acts",null,d.due?h("button.btn",{type:"button",onclick:()=>{dialog.close();renewNow(d.id);}},"I renewed it"):"",close);
    dialog.append(title,status,meta,acts,h("details",null,h("summary",null,"Change the details"),form),d.attachment?h("label.f",null,"Choose the file again to see it",upload):"",preview);document.body.append(dialog);
    dialog.addEventListener("close",()=>{epoch++;clear();dialog.remove();},{once:true});dialog.showModal();close.focus();show(filesThisPage.get(d.id)).catch(e=>{if(dialog.open)status.textContent=e.message;});
  }
  const sourceInput=$("#r-source-file"),sourceStatus=$("#r-file-state");
  sourceInput.onchange=async()=>{const attempt=++selectionEpoch;selectedAttachment=null;const submit=$("#r-form button[type=submit]");submit.disabled=true;sourceStatus.textContent="Checking the file…";try{if(!sourceInput.files.length){sourceStatus.textContent="Only the details are kept. No file chosen.";return;}const entry=await describeFile(sourceInput.files[0]);if(attempt!==selectionEpoch)return;selectedAttachment=entry;sourceStatus.textContent="Ready: "+entry.meta.name+". Only a check of it is kept, not the file. Press File it to save.";}catch(e){if(attempt===selectionEpoch){sourceInput.value="";sourceStatus.textContent=e.message+" Choose another file, or file the paper without one.";}}finally{if(attempt===selectionEpoch)submit.disabled=false;}};

  $("#r-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    if(registering||f.querySelector('button[type=submit]').disabled)return;
    registering=true;let rec;try{
      const rows=durableDocs(),title=f.title.value.trim();if(!title)throw Error("Enter a title.");
      if(selectedAttachment&&rows.some(x=>RECORDS.sameAttachment(x.attachment,selectedAttachment.meta))&&!confirm("That same file is already filed. File it again as a separate paper?"))return;
      rec={id:newDocumentId(rows),at:new Date().toISOString(),title,category:f.category.value||"other",issuer:f.issuer.value.trim(),serial:f.serial.value.trim(),date:f.date.value,due:f.due.value,where:f.where.value.trim(),notes:f.notes.value.trim(),visibility:"private-local",revision:1,...(selectedAttachment?{attachment:selectedAttachment.meta}:{})};
      saveDocs([...rows,rec]);if(selectedAttachment)filesThisPage.set(rec.id,selectedAttachment);
    }catch(err){toast(err.message);return;}finally{registering=false;}
    let linked = "", linkId = null;
    if (pendingLink && window.PLinks && window.PRec) {
      const ln = PLinks.linkRefs(pendingLink.from, PRec.ref("records", "doc", rec.id), { kind: pendingLink.kind || "related", label: pendingLink.label || rec.title, basis: "user" }); linkId = ln && ln.id;
      linked = ` and linked to ${pendingLink.title}`;
      const n = $("#r-for");
      if (n) { n.replaceChildren(`Filed for ${pendingLink.title}. `, pendingLink.back ? h("a", { href: pendingLink.back }, `Back to it in ${pendingLink.pillar[0].toUpperCase() + pendingLink.pillar.slice(1)}`) : ""); n.id = "r-filed"; }
      pendingLink = null;
    }
    f.reset(); const more=$("#r-more"); if(more)more.open=false; selectedAttachment=null;selectionEpoch++;sourceStatus.textContent="Only the details are kept. The file itself is never stored here."; paint(); filed(rec, linkId, linked);
  });

  /* ---------- after a change: the room shows it with Undo (room.js listens for "records:filed" and "records:renewed"); without a room, a toast ---------- */
  function filed(rec, linkId, linked) {
    if (!rec) return;
    const said = { id: rec.id, linkId: linkId || null, shown: false };
    try { dispatchEvent(new CustomEvent("records:filed", { detail: said })); } catch (_) {}
    if (!said.shown) toast(`Filed${linked || ""}: ${rec.title}${rec.due ? ", due " + niceDate(rec.due) : ""}`, 9000, () => unfile(rec.id, linkId));
  }
  /* "I renewed it": one tap moves the date a year on (the old one goes into the paper's history); Change the date and Undo follow */
  function renewNow(id) {
    try {
      const rows = durableDocs(), d = rows.find((x) => x.id === id); if (!d || !d.due) return null;
      const t = day(), next = RECORDS.nextDue(d.due, t); saveDocs(RECORDS.renew(rows, d, next, t)); paint();
      const said = { id, prev: d, shown: false };
      try { dispatchEvent(new CustomEvent("records:renewed", { detail: said })); } catch (_) {}
      if (!said.shown) toast(`Renewed: ${d.title}, next due ${niceDate(next)}`, 9000, () => restore(d));
      return said;
    } catch (e) { toast(e.message); return null; }
  }
  function unfile(id, linkId) {
    try {
      const rows = durableDocs(); if (!rows.some((x) => x.id === id)) return false;
      saveDocs(rows.filter((x) => x.id !== id)); filesThisPage.delete(id);
      const pb = getPB(); if (pb && pb.deadlines) pb.deadlines.unpublish("records", id);
      if (linkId && window.PLinks) PLinks.unlink(linkId);
      paint(); toast("Undone: taken back out"); return true;
    } catch (e) { toast(e.message); return false; }
  }
  /* put a paper back exactly as it was before the last change */
  function restore(prev) {
    try {
      const rows = durableDocs(); if (!prev || !rows.some((x) => x.id === prev.id)) return false;
      saveDocs(rows.map((x) => (x.id === prev.id ? prev : x)));
      const pb = getPB(); if (pb && pb.deadlines) { if (prev.due) pb.deadlines.publish({ title: (prev.category === "school" ? "School: " : "Renewal: ") + prev.title, date: prev.due, source: "records", kind: prev.category === "school" ? "school" : "renewal", ref: prev.id }); else pb.deadlines.unpublish("records", prev.id); }
      paint(); toast("Undone: back as it was"); return true;
    } catch (e) { toast(e.message); return false; }
  }
  function putBack(d) {
    try { const rows = durableDocs(); if (rows.some((x) => x.id === d.id)) return; saveDocs([...rows, d]); paint(); toast("Put back"); } catch (e) { toast(e.message); }
  }
  $("#r-q").addEventListener("input", paint);
  /* Opened at a document ("#rec=records/doc/<id>", from a link in another pillar). */
  function openRec() {
    const m = /[#&]rec=([^&]+)/.exec(location.hash); if (!m || !window.PRec) return;
    const want = decodeURIComponent(m[1]); const node = [...document.querySelectorAll("[data-rec]")].find((n) => n.dataset.rec === want);
    if (node && PK.reveal) PK.reveal(node); else if (!node) toast("That document is not on this device");
    /* the painting and its shelves above can settle a moment later and push the paper off the screen: bring it back (22 Dec 2026) */
    if (node && PK.reveal) for (const ms of [600, 1400]) setTimeout(() => { const r = node.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) PK.reveal(node); }, ms);
  }
  // after the page has loaded, so late images cannot shift the record out of view or outlast its mark
  // a place page (the painting, its card and shelves above the tools) settles for a moment longer before the paper is shown
  const recWait = document.body && document.body.dataset && "place" in document.body.dataset ? 900 : 120;
  if (document.readyState === "complete") setTimeout(openRec, recWait); else window.addEventListener("load", () => setTimeout(openRec, recWait), { once: true });
  window.addEventListener("hashchange", openRec);
  $("#export").onclick = () => download(`records_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };
  paint();

  /* International Passport 6/9-Month Validity Buffer & Shred-Eligible Batcher */
  (function mountRecordsPassportGuard() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#r-pass-v2")) return;
    const sec = h("section.glass", { id: "r-pass-v2", style: "margin-top:14px" });
    host.appendChild(sec);
    function upd() {
      const docs = S.list("docs");
      const pass = docs.filter((d) => /passport/i.test(String(d.title || "") + " " + String(d.category || "")) && (d.expires || d.due)).map((d) => ({ ...d, expires: d.expires || d.due }));   /* the form files the date as due; this read only expires, so a registered passport never showed (22 Dec 2026) */
      const t0 = new Date(day() + "T12:00:00").getTime();
      const rows = pass.map((p) => {
        const left = Math.round((new Date(p.expires + "T12:00:00").getTime() - t0) / 864e5);
        const safe180 = new Date(new Date(p.expires + "T12:00:00").getTime() - 180 * 864e5).toISOString().slice(0, 10);
        const cls = left < 180 ? "pill over" : (left < 270 ? "pill soon" : "pill");
        const st = left < 0 ? "Expired" : left < 180 ? "Under six months left" : (left < 270 ? "Renew soon, under nine months" : "Six months or more left");
        return `<div class="kv"><span><b>${esc(p.title)}</b> · expires ${esc(p.expires)}<br><span class="stat-s">Six months of validity left until ${safe180}</span></span><span class="${cls}">${st}</span></div>`;
      });
      const R = getRecordsMath(), shred = docs.filter((d) => R && R.shredStatus && R.shredStatus(d, day()).canShred);
      sec.innerHTML = `<h2>Passports</h2>
        <p class="stat-s"${rows.length ? "" : " hidden"}>Many countries ask for a passport valid six months past the trip, and Schengen countries for three months past the day you leave, so the date that matters comes before the printed one.</p>
        ${rows.join("") || '<p class="stat-s">File your passport with the day it runs out as the date that matters, and its six-month mark shows here.</p>'}
        ${shred.length ? `<div class="kv" style="margin-top:6px"><span>Papers past their keep-for date (check before you shred them)</span><b>${shred.length}</b></div>` : ""}`;
    }
    upd();
    window.addEventListener("pk:store", upd);
  })();
})();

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
    { title: "IRS Federal Return / Extension (Form 1040 / 4868)", category: "financial", issuer: "IRS", due: "2026-04-15", where: "Drive / Taxes 2026", serial: "1040-2026", notes: "7-day tax shield check" },
    { title: "CA Franchise Tax Board (Form 540)", category: "financial", issuer: "CA FTB", due: "2026-04-15", where: "Drive / Taxes 2026", serial: "540-2026", notes: "State parity deadline" },
    { title: "Kern County Property Tax — 1st Installment", category: "home", issuer: "Kern County Treasurer", due: "2026-12-10", where: "Drive / House", serial: "KERN-PROP-26", notes: "Delinquent after 5 PM" },
    { title: "Registration and title renewal", category: "vehicle", issuer: "DMV", due: "2026-06-30", where: "Glovebox", serial: "VEHICLE-SAMPLE", notes: "Example vehicle record. Replace it with your own." },
    { title: "Violet TK Enrollment / Shot Record Packet", category: "school", issuer: "El Tejon / District", due: "2026-08-01", where: "Binder + Drive", serial: "TK-IMMUN-26", notes: "Flags urgent inside 7 days" }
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
    search: (q) => { const i = $("#r-q"); if (i) { i.value = q || ""; paint(); } },
    nextOf,
  };
  if (typeof window !== "undefined") window.RECORDS_APP = RECORDS_APP_API;
  if (typeof globalThis !== "undefined") globalThis.RECORDS_APP = RECORDS_APP_API;

  app.innerHTML = `
    <section class="grid">
      <div class="glass lit span-12 docket-panel"><h2>Action Docket — Urgent Shield &amp; 30-Day Renewal Radar</h2><div id="r-plate"></div><div id="r-alerts"></div></div>
      <div class="glass span-6 tpl-panel">
        <h2>Deadline templates &amp; shield export</h2>
        <div class="row-actions" id="r-tpls" style="flex-wrap:wrap;gap:6px;margin-top:8px"></div>
        <div class="row-actions" style="margin-top:10px">
          <button class="btn quiet small" id="r-export-shield" type="button">Export Shield Summary</button>
        </div>
      </div>
      <div class="glass span-6 index-panel"><h2>Vault Index — Serial &amp; Title Search</h2>
        <form class="form"><label class="f wide">Search title, serial, issuer, location, date or tags<input id="r-q" type="search" placeholder="Serial, issuer, or place"></label></form>
        <div class="stat-s" id="r-count" style="margin-top:8px"></div>
      </div>
      <div class="glass span-12 slip-panel"><h2>New Entry — Register a Document or Warranty</h2>
        <form class="form" id="r-form">
          <label class="f wide">Title<input name="title" required maxlength="120"></label>
          <label class="f">Category<select name="category">${CATS.map((c) => `<option>${c}</option>`).join("")}</select></label>
          <label class="f">Issuer / Brand<input name="issuer" maxlength="80"></label>
          <label class="f">Serial / Policy #<input name="serial" maxlength="60" placeholder="SN-…, Policy #"></label>
          <label class="f">Document date<input name="date" type="date"></label>
          <label class="f">Renewal / due date<input name="due" type="date"></label>
          <label class="f wide">Original location<input name="where" maxlength="160" placeholder="Drive Sebastian/…, drawer 2…"></label>
          <label class="f wide">Notes<input name="notes" maxlength="200"></label>
          <label class="f wide">Retention preset (REC-GEM-04 — IRS/FTB rules)<select id="r-preset"><option value="">No preset</option></select></label>
          <label class="f wide">Optional source file (fingerprint only)<input id="r-source-file" type="file" accept="application/pdf,image/png,image/jpeg,text/plain"></label><p id="r-file-state" class="stat-s wide" role="status">Metadata only. File bytes are never stored here.</p>
          <button class="btn" type="submit">Register</button>
        </form>
      </div>
      <div class="glass span-12 register-panel"><h2>The Register — Documents &amp; Serials, by Drawer</h2><div id="r-list"></div></div>
    </section>`;

  TEMPLATES_2026.forEach((tpl) => {
    $("#r-tpls").append(h("button.btn.quiet.small", {
      type: "button",
      onclick: () => {
        const due = nextOf(tpl.due, day());   /* a deadline that has passed this year is filed for its next one (22 Dec 2026) */
        if (S.list("docs").some((d) => d.title === tpl.title && d.due === due)) { toast("Already registered"); return; }
        S.add("docs", { ...tpl, due, date: day() }); toast(`Added ${tpl.title}, due ${due}`); paint();
      }
    }, "+ " + tpl.title.split("(")[0].trim()));
  });

  $("#r-export-shield").onclick = () => {
    const res = exportShieldSummary();
    download(`records_shield_${res.today}.json`, res);
    toast(`Shield: ${res.overdue} overdue · ${res.urgentSchool} 7d school · ${res.renewals30} 30d renewals`);
  };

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
    $("#r-plate").innerHTML =
      cell(docs.length, "On file") +
      cell(tally.overdue, "Overdue", tally.overdue ? "is-bad" : "") +
      cell(tally.urgent, "7-day school shield", tally.urgent ? "is-bad" : "") +
      cell(tally.soon, "Renewals ≤ 30 days", tally.soon ? "is-warn" : "");

    const stampFor = (c) => c.flag === "overdue" ? "Overdue" : c.flag === "urgent" ? "School shield" : "Renewal";
    $("#r-alerts").innerHTML = alerts.length
      ? alerts.sort((a, b) => a.c.days - b.c.days).map(({ d, c }) => `<div class="docket-row f-${c.flag}"><span class="stamp ${c.flag === "soon" ? "warn" : "bad"}">${stampFor(c)} · ${c.days}d</span><span class="docket-main"><b>${esc(d.title)}</b>${d.serial ? ` · <code>${esc(d.serial)}</code>` : ""}</span><b class="docket-due">due ${esc(d.due)}</b></div>`).join("")
      : `<p class="empty">No school packets inside 7 days or renewals inside 30 days.</p>`;

    const q = ($("#r-q").value || "").toLowerCase();
    const byDue = (a, b) => (a.due || "9999").localeCompare(b.due || "9999") || String(a.title).localeCompare(String(b.title));
    const shown = RECORDS.rankDocs([...docs].sort(byDue),q,d=>window.PLinks?PLinks.forRecord("records",d.id).filter(l=>l.review!=="rejected").map(l=>[l.kind,l.fromId,l.toId].join(" ")):[]);
    $("#r-count").textContent = `Showing ${shown.length} of ${docs.length} registered documents.`;

    /* Folio numbers: an entry's fixed place in the bound register — its position in the
       full register sorted by due date, assigned before any search filter is applied. */
    const folio = new Map([...docs].sort(byDue).map((d, i) => [d.id, i + 1]));
    const pad3 = (n) => String(n).padStart(3, "0");

    const el = $("#r-list"); el.innerHTML = shown.length ? "" : `<p class="empty">No matching records.</p>`;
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
      if (!group.length) continue;
      el.append(h("div.drawer-h", null,
        h("span.drawer-tab", null, cat),
        h("span.drawer-count", null, `${group.length} on file`)
      ));
      for (const d of group) {
        const c = recMath.classify(d, t);
        const stamp = c.flag === "overdue" ? h("span.stamp.bad", null, "Overdue")
          : c.flag === "urgent" ? h("span.stamp.bad", null, "School shield")
          : c.flag === "soon" ? h("span.stamp.warn", null, "Renewal")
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
            h("div.led-sub",null,d.attachment?(filesThisPage.has(d.id)?"Verified file · this session":"Attachment not on device · reselect source"):"Metadata only · original stays with you"),
            ...forWhat.slice(0, 2).map((r) => h("div.led-sub", null, h("a", { href: `../${r.from.pillar}/#rec=${encodeURIComponent(r.from.ref)}` }, `For: ${r.from.title} · ${r.from.pillar[0].toUpperCase() + r.from.pillar.slice(1)}`))),
            /* REC-GEM-04 (2026-11-17): retention verdict per doc — keep-until label,
               shred eligibility, and the rule's source link. */
            (() => { const ss = recMath.shredStatus ? recMath.shredStatus(d, t) : null; if (!ss) return "";
              return h("div.led-sub", null, `${ss.canShred ? "Review retention before disposal — " : ""}${ss.keepUntilLabel}`,
                ss.rule ? h("a", { href: ss.rule.url, target: "_blank", rel: "noopener", class: "stat-s" }, ` ${ss.rule.source} ↗`) : null); })()
          ),
          h("div.led-meta", null,
            h("div.led-loc", null, d.where || "—"),
            h("div.led-due", null,
              h("span.led-due-date", null, d.due || "—"),
              h("span.led-days", null, daysLine)
            ),
            h("button.btn.small", {type:"button",onclick:()=>openDocument(d)}, "Open document"),
            d.due ? h("button.btn.quiet.small", { type: "button", onclick: () => renewDialog(d) }, "Renewed") : "",
            h("button.btn.quiet.small", { type: "button", onclick: () => { if(!confirm("Remove this catalogue entry? Original files are not deleted."))return;try{const rows=durableDocs();if(rows.filter(x=>x.id===d.id).length!==1||JSON.stringify(rows.find(x=>x.id===d.id))!==JSON.stringify(d))throw Error("Record changed; reopen.");saveDocs(rows.filter(x=>x.id!==d.id));filesThisPage.delete(d.id);if (pb && pb.deadlines) pb.deadlines.unpublish("records", d.id); paint(); toast("Removed metadata");}catch(e){toast(e.message);} } }, "Remove")
          )
        ));
      }
    }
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
      f.notes.value = r.keep_years === "permanent" ? "Retention: PERMANENT (never shred) — " + r.source : `Retention: keep ${r.keep} — ${r.source}`;
      toast(`Preset: keep ${r.keep}`);
    });
  }

  /* A document handed over by another pillar (Garage: "File the receipt in Records"): the form opens filled in, and saving it links
     the new document to the record it belongs to (docs/architecture/RECORDS.md). Nothing is saved until the owner presses Register. */
  let pendingLink = null;
  const hand = PK.takeHand ? PK.takeHand("records", "add-doc") : null;
  if (hand) {
    const f = $("#r-form");
    for (const [k, v] of Object.entries(hand.fields || {})) if (f.elements[k] && v != null) f.elements[k].value = String(v);
    const from = hand.link && window.PRec ? PRec.resolve(hand.link.from) : null;
    if (from && from.found) {
      pendingLink = { ...hand.link, back: hand.back || "", title: from.title, pillar: from.pillar };
      const word = { receipt: "receipt", invoice: "invoice", warranty: "warranty" }[hand.link.kind] || "a document";
      f.prepend(h("p.stat-s", { id: "r-for" }, `Registering this files it as ${word === "a document" ? word : "the " + word} for ${from.title} (${from.pillar[0].toUpperCase() + from.pillar.slice(1)}).`));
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
    for(const [name,value] of [["Reference",window.PRec?PRec.ref("records","doc",d.id):d.id],["Category",d.category],["Issuer",d.issuer],["Document date",d.date],["Renewal",d.due],["Original location",d.where],["Notes",d.notes],["File fingerprint",d.attachment?.sha256]]){meta.append(h("dt",null,name),h("dd",null,value||"Not recorded"));}
    const upload=h("input",{type:"file",accept:"application/pdf,image/png,image/jpeg,text/plain","aria-label":"Reselect original file"});upload.disabled=!d.attachment;
    let url=null,epoch=0;
    function clear(){if(url)URL.revokeObjectURL(url);url=null;preview.replaceChildren();}
    async function show(entry){
      const attempt=++epoch;clear();
      if(!entry){status.textContent=d.attachment?"Attachment unavailable — reselect the matching original. No substitute fetched.":"Metadata only — no attachment registered.";return;}
      status.textContent="Verified source · available for this page session. Original bytes remain yours.";
      try{
        const kind=entry.meta.kind;
        if(kind==="text"){const text=await entry.file.text();if(attempt===epoch&&dialog.open)preview.append(h("pre",null,text.slice(0,200000)));}
        else if(["png","jpeg"].includes(kind)){url=URL.createObjectURL(entry.file);preview.append(h("img",{src:url,alt:"Selected original document"}));}
        else preview.append(h("p",null,"PDF fingerprint verified. Inline PDF page rendering is not implemented in this preview; open the original using your trusted local PDF reader."));
      }catch(e){if(attempt===epoch&&dialog.open){clear();status.textContent="Source fingerprint verified, but preview could not be read. Reselect the original to retry.";}}
    }
    upload.onchange=async()=>{
      const attempt=++epoch;clear();status.textContent="Checking selected source locally…";
      try{const e=await describeFile(upload.files[0]);if(attempt!==epoch||!dialog.open)return;if(!RECORDS.sameAttachment(d.attachment,e.meta))throw Error("File does not match the recorded digest. Original reference unchanged.");filesThisPage.set(d.id,e);await show(e);}
      catch(e){if(attempt===epoch&&dialog.open){clear();status.textContent=e.message;}}
    };
    const form=h("form.form",null,h("label.f.wide",null,"Title",h("input",{name:"title",value:d.title,required:true,maxlength:120})),h("label.f.wide",null,"Original location",h("input",{name:"where",value:d.where||"",maxlength:160})),h("label.f.wide",null,"Notes",h("textarea",{name:"notes",maxlength:200},d.notes||"")),h("button.btn",{type:"submit"},"Save metadata"));
    form.onsubmit=e=>{e.preventDefault();try{saveDocs(RECORDS.editDoc(durableDocs(),d,Object.fromEntries(new FormData(form))));dialog.close();paint();toast("Metadata saved; document reference preserved");}catch(err){status.textContent=err.message;}};
    dialog.append(title,status,meta,h("label.f",null,"Reselect matching source",upload),preview,h("details",null,h("summary",null,"Edit metadata"),form),close);document.body.append(dialog);
    dialog.addEventListener("close",()=>{epoch++;clear();dialog.remove();},{once:true});dialog.showModal();close.focus();show(filesThisPage.get(d.id)).catch(e=>{if(dialog.open)status.textContent=e.message;});
  }
  const sourceInput=$("#r-source-file"),sourceStatus=$("#r-file-state");
  sourceInput.onchange=async()=>{const attempt=++selectionEpoch;selectedAttachment=null;const submit=$("#r-form button[type=submit]");submit.disabled=true;sourceStatus.textContent="Checking source locally…";try{if(!sourceInput.files.length){sourceStatus.textContent="Metadata only. No attachment.";return;}const entry=await describeFile(sourceInput.files[0]);if(attempt!==selectionEpoch)return;selectedAttachment=entry;sourceStatus.textContent="Fingerprint ready: "+entry.meta.name+" · "+entry.meta.kind+" · bytes not retained after leaving this page. Confirm Register to save metadata.";}catch(e){if(attempt===selectionEpoch){sourceInput.value="";sourceStatus.textContent=e.message+" Choose another file or register metadata only.";}}finally{if(attempt===selectionEpoch)submit.disabled=false;}};

  $("#r-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    if(registering||f.querySelector('button[type=submit]').disabled)return;
    registering=true;let rec;try{
      const rows=durableDocs(),title=f.title.value.trim();if(!title)throw Error("Enter a title.");
      if(selectedAttachment&&rows.some(x=>RECORDS.sameAttachment(x.attachment,selectedAttachment.meta))&&!confirm("This fingerprint already exists. Register a distinct catalogue entry anyway?"))return;
      rec={id:newDocumentId(rows),at:new Date().toISOString(),title,category:f.category.value,issuer:f.issuer.value.trim(),serial:f.serial.value.trim(),date:f.date.value,due:f.due.value,where:f.where.value.trim(),notes:f.notes.value.trim(),visibility:"private-local",revision:1,...(selectedAttachment?{attachment:selectedAttachment.meta}:{})};
      saveDocs([...rows,rec]);if(selectedAttachment)filesThisPage.set(rec.id,selectedAttachment);
    }catch(err){toast(err.message);return;}finally{registering=false;}
    let linked = "";
    if (pendingLink && window.PLinks && window.PRec) {
      PLinks.linkRefs(pendingLink.from, PRec.ref("records", "doc", rec.id), { kind: pendingLink.kind || "related", label: pendingLink.label || rec.title, basis: "user" });
      linked = ` and linked to ${pendingLink.title}`;
      const n = $("#r-for");
      if (n) { n.replaceChildren(`Filed for ${pendingLink.title}. `, pendingLink.back ? h("a", { href: pendingLink.back }, `Back to it in ${pendingLink.pillar[0].toUpperCase() + pendingLink.pillar.slice(1)}`) : ""); n.id = "r-filed"; }
      pendingLink = null;
    }
    f.reset(); selectedAttachment=null;selectionEpoch++;sourceStatus.textContent="Metadata only. File bytes are never stored here.";toast("Registered" + linked); paint();
  });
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
      sec.innerHTML = `<h2>Passport validity &amp; papers past their keep date</h2>
        <p class="stat-s">Many countries ask for a passport valid six months past the trip, and Schengen countries for three months past the day you leave, so the date that matters comes before the printed one.</p>
        ${rows.join("") || '<p class="stat-s">Register a document with Passport in its title and its expiry as the due date, and its six-month mark shows here.</p>'}
        <div class="kv" style="margin-top:6px"><span>Papers past their retention date (review before disposal)</span><b>${shred.length}</b></div>`;
    }
    upd();
    window.addEventListener("pk:store", upd);
  })();
})();

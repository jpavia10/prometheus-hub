/* Kairos Meridian v2: unified calendar + 20 cited focus methods + NL event quick-add + Deadline Collision & Holiday Overlap Risk radar. */
(function () {
  "use strict";
  const { $, h, day, toast, need, store, download, pickFile, tabs, field, G } = PK;
  const S = store("kairos");
  const app = $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // V4.1 daybook pure contracts; kept in the existing app for offline parity.
  /* DAYBOOK_CONTRACT_START */
function civilDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T12:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
function civilAdd(s,n){if(!civilDate(s)||!Number.isInteger(n))throw Error("Invalid civil date");const d=new Date(s+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function neutralTitle(row){if(row&&row.source==="kin")return "Family date \u00b7 open in Kin";if(row&&row.source==="odyssey")return "Trip \u00b7 open in Odyssey";return String(row?.title||"Untitled obligation");}
function projectDay(events,deadlines,date){
 if(!civilDate(date))return [];
 const rows=[], own=new Set(), seen=new Set();
 for(const e of events){if(!e||typeof e.id!=="string"||!e.id)continue;own.add(e.id);if(e.date!==date||seen.has("kairos:"+e.id))continue;seen.add("kairos:"+e.id);rows.push({id:e.id,ref:e.id,source:"kairos",title:String(e.title||"Untitled event"),date:e.date,time:typeof e.time==="string"?e.time:"",type:"event",kind:e.pillar||"event"});}
 for(const d of deadlines){if(!d||d.done||d.date!==date||d.source==="kairos"&&own.has(d.ref))continue;const id=d.ref||d.id;if(!id)continue;const key=JSON.stringify([d.source,id]);if(seen.has(key))continue;seen.add(key);rows.push({...d,title:neutralTitle(d),type:d.fixed?"reference":"obligation"});}
 return rows.sort((a,b)=>(a.time||"").localeCompare(b.time||"")||a.title.localeCompare(b.title));
}
function ownerHref(row,records){
 if(!row||row.source==="kairos"||row.source==="kairos-fixed")return "";
 const ref=String(row.ref||"");
 const parsed=records?.parse(ref);
 if(parsed&&/^[a-z0-9-]+$/.test(parsed.pillar)&&records.collection?.(parsed.pillar,parsed.collection))return "../"+parsed.pillar+"/#rec="+encodeURIComponent(ref);
 const source=String(row.source||"").split(/[-:./ ]/)[0];
 return /^[a-z0-9-]+$/.test(source)&&records?.visibility&&records?.collection&&["garage","hearth","records","kin","odyssey","aegis","hermes","bastion","selling","quartermaster","atlas","privacy","apollo","foundry","forge","argus","polis","aether","mythos","piano","games","observatory","athenaeum","continuity","icarus"].includes(source)?"../"+source+"/":"";
}
function validateDraft(d){
 if(!d||typeof d.title!=="string"||!d.title.trim()||d.title.trim().length>100)return "Enter a title (1–100 characters).";
 if(!civilDate(d.date))return "Choose a real calendar date.";
 if(!d.time)return "";
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(d.time))return "Choose a valid 24-hour time.";
 const [y,m,day]=d.date.split("-").map(Number),[hh,mm]=d.time.split(":").map(Number);
 const local=new Date(y,m-1,day,hh,mm,0,0);
 const same=x=>x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===day&&x.getHours()===hh&&x.getMinutes()===mm;
 if(!same(local))return "That local time does not exist (clock change). Choose another time.";
 // Date constructor selects the earlier side of a fold. Detect alternative instants, including half-hour offsets.
 for(let i=15;i<=180;i+=15){if(same(new Date(+local+i*60000))||same(new Date(+local-i*60000)))return "That local time repeats during a clock change. Choose an unambiguous time; explicit offsets are a later calendar-exchange feature.";}
 return "";
}
function parseCapture(raw,today){
 const input=String(raw||"").trim();
 let title=input,kind="event",date="",time="",problem="";
 const prefix=title.match(/^(school|deadline|due|appt)\s*:\s*/i);if(prefix){kind=prefix[1].toLowerCase()==="due"?"deadline":prefix[1].toLowerCase();title=title.slice(prefix[0].length);}
 const tokens=[...title.matchAll(/\b(?:\d{4}-\d{2}-\d{2}|tomorrow|today|tonight|in\s+\d{1,3}\s+days?|(?:next\s+)?(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?))\b/gi)];
 if(tokens.length!==1)problem=tokens.length?"Multiple dates: choose one in the editor.":"No date found: choose a date in the editor.";
 else{const token=tokens[0][0].toLowerCase();if(/^\d{4}-/.test(token)){if(civilDate(token))date=token;else problem="That date does not exist: choose a real calendar date in the editor.";}else if(token==="tomorrow")date=civilAdd(today,1);else if(token==="today")date=today;else if(token==="tonight"){date=today;problem="Tonight is not an exact time. Confirm a time or leave it all-day.";}else if(token.startsWith("in "))date=civilAdd(today,Number(token.match(/\d+/)[0]));else problem="Weekday wording can be ambiguous. Choose the intended date.";title=title.replace(tokens[0][0]," ");}
 const times=[...title.matchAll(/\b(?:\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{1,2}:\d{2})\b/gi)];
 if(times.length>1)problem="Multiple times: choose one in the editor.";
 if(times.length===1){const t=times[0][0].match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);let hour=+t[1],minute=+(t[2]||0);if((t[3]&&(hour<1||hour>12))||(!t[3]&&hour>23)||minute>59)problem="Invalid time: correct it before saving.";else{if(t[3])hour=hour%12+(t[3].toLowerCase()==="pm"?12:0);time=String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0");}title=title.replace(times[0][0]," ");}
 title=title.replace(/\s+/g," ").trim();
 if(!time&&date&&/\s(?:1[0-2]|[1-9])$/.test(title))problem=problem||"A bare hour is ambiguous: add am/pm or set the time in the editor.";
 if(!title)problem=problem?problem+" Add a title.":"Add a title before saving.";
 return {title,date,time,kind,problem};
}
/* The day a focus block counts for is the day it ended, not the day the page next looked (22 Dec 2026): a block left running while
   the phone slept past midnight, or the app was closed, was logged on whatever day it was reopened. */
function focusDay(endMs){const d=new Date(endMs);if(!Number.isFinite(+d))return "";const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());}
  /* DAYBOOK_CONTRACT_END */
  const daybookPreview=new URLSearchParams(location.search).get("daybook")==="preview";
  if(daybookPreview)document.body.classList.add("k-daybook");
  field({ count: 950, at: [0.76, 0.3], scale: 0.24, glyph: (n) => [...G.ring(Math.round(n * 0.72), 0.78), ...G.line(Math.round(n * 0.14), 0, 0, 0, -0.62), ...G.line(Math.round(n * 0.14), 0, 0, 0.45, 0.18)] });

  const METHODS = window.KAIROS_METHODS || [{ id: "pomodoro", name: "Pomodoro (25/5)", work: 25, short: 5, source: "Cirillo (2006)", quote: "25 min work + 5 min rest" }];

  /* KAI-GEM-10 (2026-11-17): cycle completion for the merged deadline ledger. Completing a
     cycle records the roll-forward in localStorage["prometheus.kairos.completedCycles"]
     (ref -> the date the cycle was completed from); the row's effective date advances by
     its own repeats cadence and is business-day adjusted via KICS.effectiveDueDate.
     Custom user events in prometheus.kairos.events are never touched (§H). */
  const CYCLES_KEY = "prometheus.kairos.completedCycles";
  const readCycles = () => { try { return JSON.parse(localStorage.getItem(CYCLES_KEY) || "{}"); } catch (_) { return {}; } };
  const advanceBy = (iso, repeats) => {
    const d = new Date(iso + "T12:00:00");
    if (repeats === "yearly") d.setFullYear(d.getFullYear() + 1);
    else if (repeats === "monthly") d.setMonth(d.getMonth() + 1);
    else if (repeats === "twice a year") d.setMonth(d.getMonth() + 6);
    else if (repeats === "every 2 years") d.setFullYear(d.getFullYear() + 2);
    else if (repeats === "every 5 years") d.setFullYear(d.getFullYear() + 5);
    else return null;
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const fixedRows = () => {
    const cycles = readCycles();
    const out = [];
    for (const f of window.KAIROS_FIXED || []) {
      const ref = f.date + "_" + f.name;
      if (cycles[ref] === "done") continue;
      out.push({ ...f, date: cycles[ref] || f.date, ref });
    }
    return out;
  };
  function completeCycle(ref) {
    const cur = fixedRows().find((f) => f.ref === ref);
    if (!cur) return;
    const raw = advanceBy(cur.date, cur.repeats);
    const next = raw && window.KICS && KICS.effectiveDueDate ? KICS.effectiveDueDate(raw) : raw;
    const cycles = readCycles();
    cycles[ref] = next || "done";
    try { localStorage.setItem(CYCLES_KEY, JSON.stringify(cycles)); } catch (_) {}
    if (window.PB) {
      for (const b of PB.deadlines.list()) if (b.source === "kairos-fixed" && b.ref === ref && b.id) PB.deadlines.setDone(b.id, true);
      if (next) PB.deadlines.publish({ title: cur.name, date: next, source: "kairos-fixed", kind: cur.kind, ref });
    }
    toast(next ? `Cycle complete — next: ${next}` : "Cycle complete");
    paint();
  }

  if (window.PB && window.KAIROS_FIXED) {
    for (const f of fixedRows()) PB.deadlines.publish({ title: f.name, date: f.date, source: "kairos-fixed", kind: f.kind, ref: f.ref });
  }

  app.innerHTML = `
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="t-now" aria-controls="p-now">Now &amp; Focus</button>
      <button class="tab" role="tab" id="t-risk" aria-controls="p-risk">Collisions &amp; Risk</button>
      <button class="tab" role="tab" id="t-week" aria-controls="p-week">Week</button>
      <button class="tab" role="tab" id="t-due" aria-controls="p-due">Every Deadline</button>
      <button class="tab" role="tab" id="t-add" aria-controls="p-add">Add Event</button>
    </div>

    <section id="p-now" role="tabpanel" class="grid">
      <section id="k-daybook" class="span-12" hidden aria-label="Selected day"></section>
      <div class="glass lit span-12 chrono">
        <div class="chrono-now">
          <p class="chrono-eyebrow">Now · <span id="k-hero-dow"></span></p>
          <div class="chrono-date"><span class="chrono-day" id="k-hero-day"></span><span class="chrono-my"><span id="k-hero-month"></span><span id="k-hero-year"></span></span></div>
          <p class="chrono-iso" id="k-hero-iso"></p>
        </div>
        <div class="chrono-next" id="k-hero-next"></div>
      </div>
      <div id="k-capture-panel" class="glass span-12">
        <h2>Natural-Language Quick Add</h2>
        <form class="form" id="k-nl-form">
          <label class="f wide">Type naturally<input id="k-nl" required maxlength="140" placeholder="school: TK packet tomorrow · dentist in 4 days 2pm · DMV renew 2026-11-20"></label>
          <button class="btn" type="submit" id="k-parse">Review event</button>
        </form>
        <form id="k-draft" class="form" hidden aria-label="Confirm interpreted event"><p id="k-draft-message" class="sub wide" role="status"></p><label class="f wide">Title<input name="title" maxlength="100" required></label><label class="f">Date<input name="date" type="date" required></label><label class="f">Time (optional)<input name="time" type="time"></label><p id="k-draft-zone" class="sub wide"></p><button type="submit" class="btn">Confirm event</button><button type="button" class="btn quiet" id="k-draft-cancel">Cancel</button></form>
      </div>
      <div id="k-legacy-today" class="glass lit span-6"><h2>Today · <span id="k-today-label"></span></h2><div id="k-today"></div></div>
      <div id="k-focus-panel" class="glass span-6"><h2>Focus Clock · 20 Cited Methods</h2>
        <label class="f" style="margin-bottom:8px">Protocol<select id="k-method">${METHODS.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("")}</select></label>
        <div id="k-method-cite" class="stat-s" style="margin-bottom:8px"></div>
        <div class="clock-ring" id="k-ring"><div class="stat-v big" id="k-clock">25:00</div></div>
        <div class="stat-s" id="k-clock-s">Ready for your next block</div>
        <div class="row-actions" style="flex-wrap:wrap;gap:6px;margin-top:10px">
          <button class="btn small" id="k-start-method" type="button">Start Method</button>
          <button class="btn quiet small" data-min="25" type="button">25m</button>
          <button class="btn quiet small" data-min="52" type="button">52m</button>
          <button class="btn quiet small" data-min="90" type="button">90m</button>
          <button class="btn quiet small" id="f-stop" type="button">Stop</button>
        </div>
        <div class="stat-s" id="k-focus-stats" style="margin-top:10px"></div>
      </div>
    </section>

    <section id="p-risk" role="tabpanel" class="grid">
      <div class="glass lit span-12"><h2>Deadline Collision &amp; Holiday Overlap Radar</h2>
        <p class="sub">Automatically detects overdue tasks, crowded days (&ge;3 obligations), and deadlines landing on or adjacent to Federal Holidays, Tax Dates, or DST transitions.</p>
        <div id="k-risk-out" style="margin-top:10px"></div>
      </div>
    </section>

    <section id="p-week" role="tabpanel" class="grid"><div class="glass span-12"><h2>Next 14 Days</h2><div id="k-week"></div></div></section>
    <section id="p-due" role="tabpanel" class="grid"><div class="glass span-12"><h2>Every Published Obligation</h2><div id="k-all"></div></div></section>

    <section id="p-add" role="tabpanel" class="grid"><div class="glass span-12"><h2>Add Custom Event</h2>
      <form class="form" id="k-form">
        <label class="f wide">Title<input name="title" required maxlength="100"></label>
        <label class="f">Date<input name="date" type="date" required></label>
        <label class="f">Time<input name="time" type="time"></label>
        <label class="f">Area<input name="pillar" maxlength="30" placeholder="School, Garage, House…"></label>
        <button class="btn" type="submit">Add to calendar</button>
      </form></div></section>`;

  const addDays = civilAdd;
  /* Display only: whole days from a to b, noon-anchored like the engine's own date math. Never feeds a deadline decision. */
  const diffDays = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const readCrossList = (fullKey) => {
    try { const v = JSON.parse(localStorage.getItem(fullKey) || "[]"); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  };
  const allDeadlines = () => {
    const t = day();
    const published = window.PB ? PB.deadlines.list() : [];
    const owned = new Map(S.list("events").filter(e=>e&&typeof e.id==="string").map(e=>[e.id,e]));
    const bus = published.filter((b) => !b.done && b.source !== "kairos-fixed" && !(b.source === "kairos" && b.date < t)).map(b=>{const e=b.source==="kairos"&&owned.get(b.ref);return e?{...b,title:e.title,date:e.date,time:e.time}:{...b,title:neutralTitle(b)};});
    const projected = new Set(published.filter(b=>b.source==="kairos").map(b=>b.ref));
    for(const e of owned.values())if(!projected.has(e.id)&&civilDate(e.date)&&e.date>=t)bus.push({id:e.id,ref:e.id,source:"kairos",title:e.title,date:e.date,time:e.time,kind:"event",localOnly:true});
    const haveRefs = new Set(bus.map((b) => `${b.source}:${b.ref || b.title}`));
    const trips = readCrossList("prometheus.odyssey.trips")
      .filter((tr) => tr && tr.start && tr.start >= t && !haveRefs.has(`odyssey:${tr.id}`) && !haveRefs.has(`odyssey:${tr.name}`))
      .map((tr) => ({ id: "od_" + tr.id, title: "Trip \u00b7 open in Odyssey", date: tr.start, source: "odyssey", kind: "trip", fixed: true }));
    const kinItems = readCrossList("prometheus.kin.items")
      .filter((it) => it && !it.done && it.due && it.due >= t && !haveRefs.has(`kin:${it.id}`))
      .map((it) => ({ id: "kn_" + it.id, title: "Family date \u00b7 open in Kin", date: it.due, source: "kin", kind: "family", fixed: true }));
    const fixed = fixedRows().filter((f) => f.date >= t).map((f) => ({ id: "fx_" + f.date, title: f.name, date: f.date, source: "kairos-fixed", kind: f.kind, fixed: true, penalty: f.penalty, url: f.url, agency: f.agency, repeats: f.repeats, ref: f.ref }));
    return [...bus, ...trips, ...kinItems, ...fixed].sort((a, b) => a.date.localeCompare(b.date));
  };

  function paintMethodInfo() {
    const m = METHODS.find((x) => x.id === $("#k-method").value) || METHODS[0];
    const cyc = Math.round((m.work / (m.work + m.short)) * 100);
    $("#k-method-cite").innerHTML = `<b>${m.work}m</b> work · <b>${m.short}m</b> break — <em>${esc(m.source)}</em><br>"${esc(m.quote)}"<div class="cycle" role="img" aria-label="Cycle: ${m.work} minutes work, ${m.short} minutes break"><span class="cycle-work" style="width:${cyc}%"></span><span class="cycle-break" style="width:${100 - cyc}%"></span></div><div class="cycle-cap"><span>WORK ${m.work}M</span><span>BREAK ${m.short}M</span></div>`;
    if (!fEnd) { $("#k-clock").textContent = `${String(m.work).padStart(2, "0")}:00`; $("#k-clock-s").textContent = m.name; const ring = $("#k-ring"); if (ring) ring.style.setProperty("--p", 1); }
  }

  /* An event of his that never reached the shared deadline list (saved while it was unreadable, or after an import) has no row there
     to mark, so Done did nothing but say "Marked done" (22 Dec 2026). It is published as done instead. */
  function markDone(r) {
    if (!window.PB || !r) return;
    if (r.localOnly && r.source === "kairos") PB.deadlines.publish({ title: "Calendar event", date: r.date, time: r.time || null, source: "kairos", kind: "event", ref: r.ref || r.id, done: true });
    else if (r.id) PB.deadlines.setDone(r.id, true);
  }
  let selectedDay=day();
  function paint() {
    const t = day(), rows = allDeadlines();
    if(daybookPreview)paintDaybook(rows);
    $("#k-today-label").textContent = t;
    const todayRows = rows.filter((r) => r.date === t);
    $("#k-today").innerHTML = todayRows.map((r) => `<div class="kv trow"><span><b>${esc(r.title)}</b> <small class="stat-s">[${r.fixed ? r.kind : r.source}${r.time ? " · " + r.time : ""}]</small></span><b class="today-chip">TODAY</b></div>`).join("")
      || `<p class="empty">Nothing blocking today.</p>`;

    const wkLimit = addDays(t, 14);
    const wk = rows.filter((r) => r.date >= t && r.date <= wkLimit);
    if (wk.length) {
      const byDay = {};
      wk.forEach((r) => { (byDay[r.date] = byDay[r.date] || []).push(r); });
      const cells = [];
      for (let i = 0; i <= 14; i++) {
        const ds = addDays(t, i), dt = new Date(ds + "T12:00:00"), items = byDay[ds] || [];
        cells.push(`<div class="wcell${i === 0 ? " today" : ""}"><p class="wc-dow">${dt.toLocaleDateString("en-US", { weekday: "narrow" })}</p><p class="wc-day">${dt.getDate()}</p><p class="wc-mon">${dt.toLocaleDateString("en-US", { month: "short" })}</p>${items.length ? `<div class="wc-items">${items.slice(0, 2).map((r) => `<span class="wc-i${r.fixed ? " fixed" : ""}">${esc(r.title)}</span>`).join("")}${items.length > 2 ? `<span class="wc-more">+${items.length - 2} more</span>` : ""}</div>` : `<p class="wc-none">·</p>`}</div>`);
      }
      $("#k-week").innerHTML = `<div class="wstrip">${cells.join("")}</div>`;
    } else $("#k-week").innerHTML = `<p class="empty">Clear for 14 days.</p>`;

    const box = $("#k-all"); box.innerHTML = "";
    const rail = h("div.trail", null);
    rows.slice(0, 80).forEach((r) => {
      const dd = diffDays(t, r.date);
      const state = dd < 0 ? "overdue" : dd === 0 ? "today" : dd <= 7 ? "soon" : "ahead";
      const dist = dd < 0 ? `${-dd}d` : dd === 0 ? "0d" : `+${dd}d`;
      const distLabel = dd < 0 ? "OVERDUE" : dd === 0 ? "TODAY" : dd === 1 ? "TOMORROW" : "TO GO";
      rail.append(h("div.trail-row", { "data-state": state },
        h("div.trail-dist", null, h("span.trail-d", null, dist), h("span.trail-dl", null, distLabel)),
        h("span.trail-node", null),
        h("div.trail-main", null,
          h("span.trail-date", null, r.date + (r.time ? " " + r.time : "")),
          h("b.trail-title", null, r.title),
          /* a deadline that names its record opens it in the owning pillar (docs/architecture/RECORDS.md) */
          !r.fixed && r.ref && window.PRec && PRec.parse(String(r.ref)) ? h("a.trail-src", { href: `../${PRec.parse(String(r.ref)).pillar}/#rec=${encodeURIComponent(r.ref)}` }, `${r.source} · open it there`)
            : h("small.trail-src", null, r.fixed ? r.kind : r.source),
          r.needs ? h("small.trail-src", null, `Needs: ${r.needs}`) : null,
          r.penalty ? h("small.trail-pen", null, `Penalty: ${r.penalty} · `, h("a", { href: r.url, target: "_blank", rel: "noopener" }, r.agency || "agency source")) : null),
        r.fixed && r.repeats ? h("button.btn.quiet.small", { type: "button", onclick: () => completeCycle(r.ref) }, "Complete cycle")
          : r.fixed ? h("span.stat-s", null, "ref") : r.source!=="kairos" ? (ownerHref(r,window.PRec)?h("a.btn.quiet.small",{href:ownerHref(r,window.PRec)},"Open owner"):h("span.stat-s",null,"Owner completes")) : h("button.btn.quiet.small", { type: "button", onclick: () => { markDone(r); paint();
            toast("Marked done", 6000, () => { if (window.PB && r.id) PB.deadlines.setDone(r.id, false); paint(); }); } }, "Done")
      ));
    });
    box.append(rail);

    // Collision & Holiday Risk Analysis
    const fixedByDate = new Map();
    for (const fx of (window.KAIROS_FIXED || [])) {
      for (const offset of [-1, 0, 1]) {
        const dt = addDays(fx.date, offset);
        if (!fixedByDate.has(dt)) fixedByDate.set(dt, []);
        fixedByDate.get(dt).push(`${fx.name} (${offset === 0 ? "same day" : offset > 0 ? "day after" : "eve"})`);
      }
    }
    const mine = rows.filter((r) => !r.fixed);
    const byDate = {}; mine.forEach((r) => { byDate[r.date] = (byDate[r.date] || []); byDate[r.date].push(r); });
    const riskCards = [];
    const overdue = (window.PB ? PB.deadlines.overdue(t) : []).filter(o=>o.source!=="kairos-fixed"||!/(holiday|dst)/i.test(o.kind||""));
    /* Muse phone walk F7 (2026-12-11): an overdue row opens the record it came from, like the trail rows above. */
    const overdueHref = (o) => {
      const pr = o.ref && window.PRec ? PRec.parse(String(o.ref)) : null;
      if (pr && pr.pillar) return `../${pr.pillar}/#rec=${encodeURIComponent(o.ref)}`;
      const src = String(o.source || "").split(/[-:./ ]/)[0].toLowerCase();
      return src && src !== "kairos" && /^[a-z0-9-]+$/.test(src) && window.PK_RECORDS && PK_RECORDS.pillars && PK_RECORDS.pillars[src] ? `../${src}/` : "";
    };
    overdue.forEach((o) => { const href = overdueHref(o); riskCards.push(`<div class="kv risk-card risk-overdue"><span><b class="down">OVERDUE</b> · ${o.date} · ${href ? `<a href="${esc(href)}">${esc(o.title)}</a>` : esc(o.title)}</span><b>${href ? `<a href="${esc(href)}">${esc(o.source)} · open it</a>` : esc(o.source)}</b></div>`); });
    Object.entries(byDate).forEach(([dt, list]) => {
      if (list.length >= 3) riskCards.push(`<div class="kv risk-card risk-cluster"><span><b class="warn">CLUSTER (${list.length} items)</b> · ${dt}: ${list.map((x) => esc(x.title)).join(", ")}</span><b>Congestion</b></div>`);
      if (fixedByDate.has(dt)) riskCards.push(`<div class="kv risk-card risk-overlap"><span><b class="warn">HOLIDAY/TAX OVERLAP</b> · ${dt} (${fixedByDate.get(dt)[0]}): ${list.map((x) => esc(x.title)).join(", ")}</span><b>Check hours</b></div>`);
    });
    $("#k-risk-out").innerHTML = riskCards.join("") || `<p class="empty">Zero overdue obligations, clusters (&ge;3/day), or holiday overlaps detected.</p>`;

    // Chronometer hero: today's date as the dial, the next deadline as the countdown readout.
    const d0 = new Date(t + "T12:00:00");
    $("#k-hero-dow").textContent = d0.toLocaleDateString("en-US", { weekday: "long" });
    $("#k-hero-day").textContent = d0.getDate();
    $("#k-hero-month").textContent = d0.toLocaleDateString("en-US", { month: "long" });
    $("#k-hero-year").textContent = d0.getFullYear();
    $("#k-hero-iso").textContent = t;
    const nx = rows.find((r) => r.date >= t);
    const overdueLine = overdue.length ? `<p class="chrono-overdue"><b>${overdue.length} OVERDUE</b> — on the Collisions &amp; Risk tab</p>` : "";
    $("#k-hero-next").innerHTML = nx
      ? `<p class="chrono-next-eyebrow">Next deadline</p><div class="chrono-count">${diffDays(t, nx.date) === 0 ? "TODAY" : diffDays(t, nx.date) === 1 ? "IN 1 DAY" : `IN ${diffDays(t, nx.date)} DAYS`}</div><p class="chrono-next-title"><b>${esc(nx.title)}</b></p><p class="chrono-next-meta">${nx.date} · ${nx.fixed ? esc(nx.kind) : esc(nx.source)}</p>${overdueLine}`
      : `<p class="chrono-next-eyebrow">Next deadline</p><div class="chrono-count">CLEAR</div><p class="chrono-next-meta">Nothing published ahead</p>${overdueLine}`;

    const fs = S.list("focus"), todayM = fs.filter((f) => f.date === t).reduce((s, f) => s + (+f.minutes || 0), 0);
    $("#k-focus-stats").textContent = `Logged today: ${todayM} min · All sessions: ${fs.length}`;
  }

  function paintDaybook(rows){
    const box=$("#k-daybook");box.hidden=false;
    const active=document.activeElement?.dataset?.daybookDate;
    const y=selectedDay, t=day(), dates=Array.from({length:7},(_,i)=>civilAdd(y,i-3));
    const mine=S.list("events"), dayRows=projectDay(mine,rows,y);
    const readable=d=>new Date(d+"T12:00:00").toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
    function choose(d){selectedDay=d;paint();}
    const buttons=h("nav.k-date-rail",{"aria-label":"Seven day navigator"},...dates.map(d=>h("button",{type:"button","data-daybook-date":d,"aria-pressed":String(d===y),"aria-label":readable(d),onclick:()=>choose(d)},h("span",null,new Date(d+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"})),h("b",null,String(Number(d.slice(-2)))),h("small",null,String(projectDay(mine,rows,d).length)+" entries"))));
    const list=h("div.k-agenda",null,...dayRows.map(r=>{
      const url=ownerHref(r,window.PRec);
      return h("article.k-agenda-row",{"data-kind":r.type},h("div.k-time",null,r.time||"All day"),h("div.k-agenda-main",null,h("b",null,r.title),h("small",null,r.type==="event"?"Your calendar":r.type==="reference"?"Reference · "+r.kind:r.source+" · owner-managed")),url?h("a.k-owner",{href:url},"Open owner"):null);
    }));
    const next=rows.find(r=>r.date>=t&&r.source!=="kairos-fixed");
    const capture=h("button.btn",{type:"button",onclick:()=>{$("#k-nl").focus();$("#k-nl").scrollIntoView({block:"center"});}},"＋ Capture");
    const focus=h("button.btn.quiet",{type:"button",onclick:()=>{$("#k-focus-panel").classList.toggle("k-focus-open");if($("#k-focus-panel").classList.contains("k-focus-open"))$("#k-method").focus();}},"Focus");
    box.replaceChildren(h("div.k-daybook-top",null,h("div",null,h("p.k-kicker",null,"KAIROS / DAYBOOK · PREVIEW"),h("h2",null,new Date(y+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})),h("p",null,Intl.DateTimeFormat().resolvedOptions().timeZone+" · civil calendar")),h("div.k-actions",null,capture,focus)),h("div.k-daybook-layout",null,h("div.k-daybook-main",null,h("div.k-date-head",null,h("button.btn.quiet",{type:"button",onclick:()=>choose(civilAdd(y,-1)),"aria-label":"Previous day"},"‹"),h("button.btn.quiet",{type:"button",onclick:()=>choose(t)},"Today"),h("button.btn.quiet",{type:"button",onclick:()=>choose(civilAdd(y,1)),"aria-label":"Next day"},"›")),buttons,h("h3",null,"Day agenda"),dayRows.length?list:h("p.k-empty",null,"Nothing scheduled for this day.")),h("aside.k-daybook-context",null,h("p.k-kicker",null,"AT A GLANCE"),h("strong",null,String(dayRows.length)),h("p",null,"Entries on selected date"),h("h3",null,"Next obligation"),h("p",null,next?next.date+" · "+next.title:"No open obligation ahead"),h("button.btn.quiet",{type:"button",onclick:()=>$("#t-risk").click()},"Inspect collisions"),h("button.btn.quiet",{type:"button",onclick:()=>$("#t-due").click()},"Every deadline"))));
    if(active){const target=[...box.querySelectorAll("[data-daybook-date]")].find(b=>b.dataset.daybookDate===active)||box.querySelector('[aria-pressed="true"]');target?.focus({preventScroll:true});}
  }

  let fEnd = S.get("focus_end", 0), fLen = S.get("focus_len", 25);
  function focusTick() {
    if (!fEnd) { paintMethodInfo(); return; }
    const left = Math.max(0, Math.round((fEnd - Date.now()) / 1000));
    const ring = $("#k-ring"); if (ring) ring.style.setProperty("--p", fLen ? Math.max(0, Math.min(1, left / (fLen * 60))) : 0);
    const m = Math.floor(left / 60), s = left % 60;
    $("#k-clock").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    $("#k-clock-s").textContent = left ? "Focus block active" : "Block finished!";
    if (left === 0 && fEnd) {
      const ended = fEnd; fEnd = 0; S.set("focus_end", 0); S.add("focus", { minutes: fLen, date: focusDay(ended) || day(), method: $("#k-method").value });
      toast(`Focus block complete (+${fLen} min)`); paint();
    }
  }
  function startFocus(mins) {
    fLen = Math.max(1, mins); fEnd = Date.now() + fLen * 60000;
    S.set("focus_len", fLen); S.set("focus_end", fEnd); focusTick();
  }
  setInterval(focusTick, 1000);

  $("#k-method").addEventListener("change", paintMethodInfo);
  $("#k-start-method").onclick = () => { const m = METHODS.find((x) => x.id === $("#k-method").value) || METHODS[0]; startFocus(m.work); toast("Started " + m.name); };
  app.querySelectorAll("[data-min]").forEach((b) => (b.onclick = () => startFocus(+b.dataset.min)));
  $("#f-stop").onclick = () => { fEnd = 0; S.set("focus_end", 0); paintMethodInfo(); toast("Timer cleared"); };

  const draftForm=$("#k-draft");
  let draftKind="event";
  function saveEvent(p,field){
    const err=validateDraft(p);if(err)return need(field,err);
    if(p.date<civilAdd(day(),-1))return need(field,"That date is already past: check the year.");
    let existing;
    try {const raw=localStorage.getItem("prometheus.kairos.events");existing=raw===null?[]:JSON.parse(raw);if(!Array.isArray(existing))throw Error();}catch{return need(field,"Existing calendar data cannot be read. Nothing was overwritten; export or recover first.");}
    const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
    const ev={id,at:new Date().toISOString(),title:p.title.trim(),date:p.date,time:p.time||"",pillar:p.kind||"event",zone:Intl.DateTimeFormat().resolvedOptions().timeZone,visibility:"private-local"};
    if(!S.set("events",[...existing,ev]))return need(field,"Not saved. Your draft remains open.");
    // Neutral pointer only; the title stays with Kairos. Existing owner events untouched.
    if(window.PB){PB.deadlines.publish({title:"Calendar event",date:ev.date,time:ev.time||null,source:"kairos",kind:"event",ref:ev.id});if(PB.events)PB.events.publish({type:"time.event",pillar:"kairos",ref:ev.id,title:"Calendar event"});}
    selectedDay=ev.date;toast("Event saved in Kairos");paint();return true;
  }
  $("#k-nl-form").addEventListener("submit",e=>{
    e.preventDefault();const p=parseCapture($("#k-nl").value,day());draftKind=p.kind;
    draftForm.elements.title.value=p.title;draftForm.elements.date.value=p.date;draftForm.elements.time.value=p.time;
    $("#k-draft-message").textContent=p.problem||"Review the interpreted values before saving.";
    $("#k-draft-zone").textContent="Device civil time · "+Intl.DateTimeFormat().resolvedOptions().timeZone+" · blank time means all-day";
    draftForm.hidden=false;draftForm.elements.title.focus();
  });
  $("#k-draft-cancel").onclick=()=>{draftForm.hidden=true;draftForm.reset();$("#k-nl").focus();};
  draftForm.addEventListener("submit",e=>{
    e.preventDefault();const f=draftForm.elements;
    if(saveEvent({title:f.title.value,date:f.date.value,time:f.time.value,kind:draftKind},f.date)){
      draftForm.hidden=true;draftForm.reset();$("#k-nl").value="";
    }
  });
  $("#k-form").addEventListener("submit",e=>{
    e.preventDefault();const f=e.target;
    if(saveEvent({title:f.title.value,date:f.date.value,time:f.time.value,kind:f.pillar.value.trim()||"event"},f.date))f.reset();
  });
  $("#export").onclick = () => download(`kairos_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };

  /* for the painted clock (room.js, 22 Dec 2026): what is due, the focus block, and the same buttons the page has */
  window.KAIROS = {
    rows: allDeadlines, today: day, diffDays, owner: (r) => ownerHref(r, window.PRec), markDone: (r) => { markDone(r); paint(); },
    overdue: () => (window.PB ? PB.deadlines.overdue(day()) : []).filter((o) => o.source !== "kairos-fixed" || !/(holiday|dst)/i.test(o.kind || "")),
    focus: () => ({ end: fEnd, len: fLen, left: fEnd ? Math.max(0, Math.round((fEnd - Date.now()) / 1000)) : 0, method: (METHODS.find((x) => x.id === $("#k-method").value) || METHODS[0]) }),
    startFocus: () => $("#k-start-method").click(), stopFocus: () => $("#f-stop").click(),
    focusToday: () => S.list("focus").filter((f) => f.date === day()).reduce((s, f) => s + (+f.minutes || 0), 0),
  };
  tabs(app, () => paint());
  if(daybookPreview&&!location.hash&&$("#t-now").getAttribute("aria-selected")!=="true")$("#t-now").click();
  paintMethodInfo(); paint(); focusTick();
})();

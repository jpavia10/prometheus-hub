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

  /* Plain titles (23 Dec 2026, fresh-eyes review): the reference dates keep their official names in the data (and in every saved ref),
     but the page says them the way you would. Display only. */
  const ORD = ["", "first", "second", "third", "fourth"];
  const PLAIN = {
    "Birthday of Martin Luther King, Jr.": "Martin Luther King Jr. Day", "Washington's Birthday": "Presidents' Day",
    "Juneteenth National Independence Day": "Juneteenth", "Juneteenth National Independence Day (Observed)": "Juneteenth, day off",
    "Independence Day (Observed)": "Independence Day, day off", "Christmas Day (Observed)": "Christmas Day, day off", "Veterans Day (Observed)": "Veterans Day, day off",
    "New Year's Day (2028 Observed)": "New Year's Day 2028, day off",
    "US Daylight Saving Time Starts (Spring Forward)": "Clocks go forward an hour", "US Daylight Saving Time Ends (Fall Back)": "Clocks go back an hour",
    "Kern County Secured Property Tax 1st Installment Due": "Kern County property tax, first payment due",
    "Kern County Secured Property Tax 2nd Installment Due": "Kern County property tax, second payment due",
    "Kern County Property Tax 1st Installment Delinquent": "Last day for the first Kern County property tax payment",
    "Kern County Property Tax 2nd Installment Delinquent": "Last day for the second Kern County property tax payment",
    "Kern County Delinquent Tax Roll Transfer": "Unpaid Kern County property tax goes into default",
    "Kern County Unsecured Property Tax Deadline": "Kern County unsecured property tax due",
    "Kern County Regular Assessment Appeal Filing Window": "Last day to appeal your Kern County assessment",
    "Kern County Supplemental Assessment Appeal Deadline": "Last day to appeal a Kern County supplemental assessment",
    "Kern County Supplemental Tax 1st Installment (Nov-Jun Mail)": "Kern County supplemental tax, first payment",
    "Kern County Supplemental Tax 2nd Installment Penalty Rule": "Kern County supplemental tax, second payment",
    "California FTB Individual Income Tax Return & Payment": "File and pay your California income tax",
    "California FTB Extended Tax Return Filing Deadline": "California tax return, extended deadline",
    "California FTB Q3 Estimated Tax Window (0%)": "California estimated tax: no third payment",
    "Federal IRS Individual Income Tax Return (Form 1040)": "File and pay your federal income tax",
    "Federal IRS Extended Return Deadline (Form 4868)": "Federal tax return, extended deadline",
    "CA DMV Annual Vehicle Registration Renewal (1-10 Days Late)": "Car registration: late fees start",
    "CA DMV Vehicle Registration Late Tier 2 (11-30 Days Late)": "Car registration: late fees go up",
    "CA DMV Vehicle Registration Late Tier 3 (31 Days-1 Year)": "Car registration: highest late fees",
    "CA DMV Planned Non-Operation (PNO) Late Filing Cut-Off": "Last day to file a car as not in use",
    "California Driver License Birthday Renewal": "Renew your California driver's license",
    "Covered California Open Enrollment Ends": "Covered California: sign up for February cover",
    "Covered California Annual Open Enrollment Final Deadline": "Covered California: last day to sign up",
    "California Online/Mail Voter Registration Cutoff": "Last day to register to vote online or by mail",
  };
  function plainTitle(name) {
    const s = String(name || ""); if (PLAIN[s]) return PLAIN[s];
    let m = /^(\d{4}) Q([1-4]) Estimated Tax Payment Due$/.exec(s); if (m) return `Federal estimated tax, ${ORD[+m[2]]} payment for ${m[1]}`;
    m = /^(\d{4}) Individual Income Tax Return \(Form 1040\) Filing & Payment Deadline$/.exec(s); if (m) return `File and pay your ${m[1]} federal income tax`;
    m = /^(\d{4}) Individual Income Tax Extended Filing Deadline$/.exec(s); if (m) return `Your ${m[1]} federal tax return, extended deadline`;
    m = /^California FTB Q([1-4]) Estimated Tax Payment \((\d+%)\)$/.exec(s); if (m) return `California estimated tax, ${ORD[+m[1]]} payment (${m[2]})`;
    m = /^Federal IRS Q([1-4]) Estimated Tax Payment \(Form 1040-ES\)$/.exec(s); if (m) return `Federal estimated tax, ${ORD[+m[1]]} payment`;
    return s;
  }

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
  /* Marking one done says what comes next and can be undone exactly (22 Dec 2026, second room): the cycle record and the shared row
     are put back as they were. The next cycle is published open (it used to inherit done from the row it replaced). */
  function completeCycle(ref, quiet) {
    const cur = fixedRows().find((f) => f.ref === ref);
    if (!cur) return;
    const raw = advanceBy(cur.date, cur.repeats);
    const next = raw && window.KICS && KICS.effectiveDueDate ? KICS.effectiveDueDate(raw) : raw;
    const cycles = readCycles(), had = Object.prototype.hasOwnProperty.call(cycles, ref), was = cycles[ref];
    const busWas = window.PB ? PB.deadlines.list().filter((b) => b.source === "kairos-fixed" && b.ref === ref).map((b) => ({ ...b })) : [];
    cycles[ref] = next || "done";
    try { localStorage.setItem(CYCLES_KEY, JSON.stringify(cycles)); } catch (_) {}
    if (window.PB) {
      for (const b of busWas) if (b.id) PB.deadlines.setDone(b.id, true);
      if (next) PB.deadlines.publish({ title: cur.name, date: next, source: "kairos-fixed", kind: cur.kind, ref, done: false });
    }
    paint();
    /* quiet: the room shows what changed and its own Undo, so no toast (23 Dec 2026) */
    const undo = () => {
      const c = readCycles(); if (had) c[ref] = was; else delete c[ref];
      try { localStorage.setItem(CYCLES_KEY, JSON.stringify(c)); } catch (_) {}
      if (window.PB) { PB.deadlines.unpublish("kairos-fixed", ref); for (const b of busWas) PB.deadlines.publish(b); }
      paint();
    };
    if (quiet) return { title: plainTitle(cur.name), next, undo };
    toast(next ? `Done: ${plainTitle(cur.name)}. The next one is ${niceDate(next)}.` : `Done: ${plainTitle(cur.name)}.`, 9000, () => { undo(); toast(`Back as it was: ${plainTitle(cur.name)}, ${niceDate(cur.date)}.`); });
  }

  if (window.PB && window.KAIROS_FIXED) {
    for (const f of fixedRows()) PB.deadlines.publish({ title: f.name, date: f.date, source: "kairos-fixed", kind: f.kind, ref: f.ref });
  }

  app.innerHTML = `
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="t-now" aria-controls="p-now">Now</button>
      <button class="tab" role="tab" id="t-due" aria-controls="p-due">Coming up</button>
      <button class="tab" role="tab" id="t-week" aria-controls="p-week">14 days</button>
      <button class="tab" role="tab" id="t-risk" aria-controls="p-risk">Risks</button>
      <button class="tab" role="tab" id="t-add" aria-controls="p-add">Add</button>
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
        <h2>Add it the way you&rsquo;d say it</h2>
        <form class="form" id="k-nl-form">
          <label class="f wide">What and when<input id="k-nl" required maxlength="140" placeholder="dentist in 4 days 2pm"></label>
          <button class="btn" type="submit" id="k-parse">Check it</button>
        </form>
        <form id="k-draft" class="form" hidden aria-label="Confirm interpreted event"><p id="k-draft-message" class="sub wide" role="status"></p><label class="f wide">Title<input name="title" maxlength="100" required></label><label class="f">Date<input name="date" type="date" required></label><label class="f">Time (optional)<input name="time" type="time"></label><p id="k-draft-zone" class="sub wide"></p><button type="submit" class="btn">Add to your year</button><button type="button" class="btn quiet" id="k-draft-cancel">Cancel</button></form>
      </div>
      <div id="k-legacy-today" class="glass lit span-6"><h2>Today · <span id="k-today-label"></span></h2><div id="k-today"></div></div>
      <div id="k-focus-panel" class="glass span-6"><h2>Focus clock</h2>
        <label class="f" style="margin-bottom:8px">Method<select id="k-method">${METHODS.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("")}</select></label>
        <div id="k-method-cite" class="stat-s" style="margin-bottom:8px"></div>
        <div class="clock-ring" id="k-ring"><div class="stat-v big" id="k-clock">25:00</div></div>
        <div class="stat-s" id="k-clock-s">Ready for your next block</div>
        <div class="row-actions" style="flex-wrap:wrap;gap:6px;margin-top:10px">
          <button class="btn small" id="k-start-method" type="button">Start</button>
          <button class="btn quiet small" data-min="25" type="button">25m</button>
          <button class="btn quiet small" data-min="52" type="button">52m</button>
          <button class="btn quiet small" data-min="90" type="button">90m</button>
          <button class="btn quiet small" id="f-stop" type="button">Stop</button>
        </div>
        <div class="stat-s" id="k-focus-stats" style="margin-top:10px"></div>
      </div>
    </section>

    <section id="p-risk" role="tabpanel" class="grid">
      <div class="glass lit span-12"><h2>What could trip you up</h2>
        <p class="sub">Anything overdue, days with three or more things due, and deadlines on or next to a holiday, a tax date or a clock change.</p>
        <div id="k-risk-out" style="margin-top:10px"></div>
      </div>
    </section>

    <section id="p-week" role="tabpanel" class="grid"><div class="glass span-12"><h2>The next 14 days</h2><div id="k-week"></div></div></section>
    <section id="p-due" role="tabpanel" class="grid"><div class="glass span-12 k-due"><h2>Everything coming up</h2><p class="sub k-due-sub">Yours from every app, then the tax, renewal and holiday dates, nearest first.</p><div id="k-all"></div></div></section>

    <section id="p-add" role="tabpanel" class="grid"><div class="glass span-12"><h2>Add something to your year</h2>
      <form class="form" id="k-form">
        <label class="f wide">What is it<input name="title" required maxlength="100"></label>
        <label class="f wide">When<input name="date" type="date" required></label>
        <details class="k-more wide"><summary>More: a time, what it&rsquo;s for</summary>
          <div class="form"><label class="f">Time<input name="time" type="time"></label>
          <label class="f">What it&rsquo;s for<input name="pillar" maxlength="30" placeholder="School, Garage, House…"></label></div></details>
        <button class="btn wide" type="submit">Add to your year</button>
      </form></div></section>`;

  const addDays = civilAdd;
  /* Display only: whole days from a to b, noon-anchored like the engine's own date math. Never feeds a deadline decision. */
  const diffDays = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const niceDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: iso.slice(0, 4) === day().slice(0, 4) ? undefined : "numeric" });
  const clock12 = (hm) => { const m = /^(\d{1,2}):(\d{2})/.exec(hm || ""); if (!m) return hm || ""; const hr = +m[1]; return `${hr % 12 || 12}:${m[2]} ${hr < 12 ? "AM" : "PM"}`; };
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
    const fixed = fixedRows().filter((f) => f.date >= t).map((f) => ({ id: "fx_" + f.date, title: plainTitle(f.name), date: f.date, source: "kairos-fixed", kind: f.kind, fixed: true, penalty: f.penalty, url: f.url, agency: f.agency, repeats: f.repeats, ref: f.ref }));
    return [...bus, ...trips, ...kinItems, ...fixed].sort((a, b) => a.date.localeCompare(b.date));
  };

  function paintMethodInfo() {
    const m = METHODS.find((x) => x.id === $("#k-method").value) || METHODS[0];
    const cyc = Math.round((m.work / (m.work + m.short)) * 100);
    $("#k-method-cite").innerHTML = `<b>${m.work} min</b> work, then <b>${m.short} min</b> rest<div class="cycle" role="img" aria-label="Cycle: ${m.work} minutes work, ${m.short} minutes break"><span class="cycle-work" style="width:${cyc}%"></span><span class="cycle-break" style="width:${100 - cyc}%"></span></div><div class="cycle-cap"><span>WORK ${m.work}M</span><span>BREAK ${m.short}M</span></div>`;
    if (!fEnd) { $("#k-clock").textContent = `${String(m.work).padStart(2, "0")}:00`; $("#k-clock-s").textContent = m.name; const ring = $("#k-ring"); if (ring) ring.style.setProperty("--p", 1); }
  }

  /* An event of his that never reached the shared deadline list (saved while it was unreadable, or after an import) has no row there
     to mark, so Done did nothing but say "Marked done" (22 Dec 2026). It is published as done instead. */
  function markDone(r) {
    if (!window.PB || !r) return;
    if (r.localOnly && r.source === "kairos") PB.deadlines.publish({ title: "Calendar event", date: r.date, time: r.time || null, source: "kairos", kind: "event", ref: r.ref || r.id, done: true });
    else if (r.id) PB.deadlines.setDone(r.id, true);
  }

  /* ---------- Everything coming up (22 Dec 2026, second room): a list a phone can read ----------
     Each row: the date and how long is left on one line, the title on its own full-width line, where it comes from and what happens
     if it is late under it, then the one thing to do (mark it done, with Undo, or open it where it lives). Months are headed; the
     first 12 rows show, the rest a tap away. The gold button lands on the row it named (KAIROS.land). */
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const NAMES = { selling: "Agora", kairos: "your calendar" };
  const appName = (id) => NAMES[id] || (String(id || "").charAt(0).toUpperCase() + String(id || "").slice(1));
  const srcName = (r) => (r.fixed ? (r.agency || r.kind || "Reference date") : r.source === "kairos" ? "Your calendar" : "From " + appName(String(r.source || "").split(/[-:./ ]/)[0]));
  const rowKey = (r) => String(r.source || "") + ":" + String(r.ref || r.id || r.title + "@" + r.date);
  const STEP = 10;
  let shown = STEP;
  function undoDone(r) {
    if (!window.PB || !r) return;
    const ref = r.ref || r.id, b = PB.deadlines.list().find((x) => (r.id && x.id === r.id) || (x.source === r.source && x.ref === ref));
    if (b) PB.deadlines.setDone(b.id, false);
  }
  function doneWithUndo(r, quiet) {
    markDone(r); paint();
    if (quiet) return { title: r.title, next: null, undo: () => { undoDone(r); paint(); } };
    toast(`Done: ${r.title}.`, 9000, () => { undoDone(r); paint(); toast(`Back on your list: ${r.title}.`); });
  }
  function paintList(rows, t) {
    const box = $("#k-all"); if (!box) return;
    const list = rows.slice(0, 80), out = [];
    let month = "";
    list.forEach((r, i) => {
      const dd = diffDays(t, r.date), m = r.date.slice(0, 7);
      const state = dd < 0 ? "overdue" : dd === 0 ? "today" : dd <= 7 ? "soon" : "ahead";
      const hide = i >= shown;
      if (m !== month) { month = m; const d = new Date(r.date + "T12:00:00"); out.push(h("h3.trail-month", hide ? { hidden: "" } : null, dd < 0 && i === 0 ? "Overdue" : MON[d.getMonth()] + (d.getFullYear() !== new Date(t + "T12:00:00").getFullYear() ? " " + d.getFullYear() : ""))); }
      const rec = !r.fixed && r.ref && window.PRec ? PRec.parse(String(r.ref)) : null;
      const own = r.source !== "kairos" && !r.fixed ? ownerHref(r, window.PRec) : "";
      const act = r.fixed && r.repeats ? h("button.btn.small", { type: "button", onclick: () => completeCycle(r.ref) }, "Mark it done")
        : r.fixed ? null
        : r.source === "kairos" ? h("button.btn.small", { type: "button", onclick: () => doneWithUndo(r) }, "Mark it done")
        : own ? h("a.btn.quiet.small", { href: own }, "Open it in " + appName(String(r.source).split(/[-:./ ]/)[0]))
        : h("small.trail-src", null, "Mark it done in " + appName(String(r.source).split(/[-:./ ]/)[0]));
      out.push(h("div.trail-row", { "data-state": state, "data-key": rowKey(r), "data-kind": r.fixed && !r.repeats ? "reference" : "due", hidden: hide ? "" : null },
        h("div.trail-head", null,
          h("span.trail-date", null, niceDate(r.date) + (r.time ? " · " + clock12(r.time) : "")),
          h("span.trail-d", null, dd < 0 ? `${-dd} day${dd === -1 ? "" : "s"} late` : dd === 0 ? "Today" : dd === 1 ? "Tomorrow" : `In ${dd} days`)),
        h("b.trail-title", null, r.title),
        /* a deadline that names its record opens it in the owning pillar (docs/architecture/RECORDS.md) */
        rec ? h("a.trail-src", { href: `../${rec.pillar}/#rec=${encodeURIComponent(r.ref)}` }, `${srcName(r)} · open it there`)
          : r.fixed && r.url ? h("a.trail-src", { href: r.url, target: "_blank", rel: "noopener" }, srcName(r))
          : h("small.trail-src", null, srcName(r)),
        r.needs ? h("small.trail-src", null, `Needs: ${r.needs}`) : null,
        r.penalty ? h("small.trail-pen", null, h("b", null, "If it's late: "), r.penalty) : null,
        act ? h("div.trail-acts", null, act) : null));
    });
    if (!list.length) out.push(h("p.empty", null, "Nothing coming up."));
    if (list.length > shown) out.push(h("button.btn.quiet.trail-more", { type: "button", onclick: () => { shown += 20; paint(); } }, `Show ${Math.min(20, list.length - shown)} more (${list.length - shown} after these)`));
    box.replaceChildren(h("div.trail", null, ...out));
  }
  /* Land on one row of the list (the gold button's "See every deadline"): open the tab, show enough rows, bring it into view. */
  function land(r) {
    const rows = allDeadlines().slice(0, 80), t = day();
    let i = r ? rows.findIndex((x) => rowKey(x) === rowKey(r)) : -1;
    if (i < 0 && r && r.date) i = rows.findIndex((x) => x.date >= r.date);
    if (i < 0) i = Math.max(0, rows.findIndex((x) => x.date >= t));
    if (i >= shown) shown = Math.ceil((i + 1) / STEP) * STEP;
    const tab = $("#t-due"); if (tab && tab.getAttribute("aria-selected") !== "true") tab.click(); else paint();
    const el = rows[i] ? [...document.querySelectorAll("#k-all .trail-row")].find((n) => n.dataset.key === rowKey(rows[i])) : $("#k-all");
    if (el) { if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "center" }); }
    return el;
  }
  let selectedDay=day();
  function paint() {
    const t = day(), rows = allDeadlines();
    if(daybookPreview)paintDaybook(rows);
    $("#k-today-label").textContent = niceDate(t);
    const todayRows = rows.filter((r) => r.date === t);
    $("#k-today").innerHTML = todayRows.map((r) => `<div class="kv trow"><span><b>${esc(r.title)}</b> <small class="stat-s">${esc(srcName(r))}${r.time ? " · " + clock12(r.time) : ""}</small></span><b class="today-chip">Today</b></div>`).join("")
      || (() => { const nx = rows.find((r) => r.date > t); return `<p class="k-today-none">Nothing due today.${nx ? ` Next: ${esc(nx.title)}, ${diffDays(t, nx.date) === 1 ? "tomorrow" : `in ${diffDays(t, nx.date)} days`}.` : ""}</p>`; })();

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

    paintList(rows, t);

    // Collision & Holiday Risk Analysis
    const fixedByDate = new Map();
    for (const fx of (window.KAIROS_FIXED || [])) {
      for (const offset of [-1, 0, 1]) {
        const dt = addDays(fx.date, offset);
        if (!fixedByDate.has(dt)) fixedByDate.set(dt, []);
        fixedByDate.get(dt).push(`${plainTitle(fx.name)} (${offset === 0 ? "same day" : offset > 0 ? "day after" : "eve"})`);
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
    overdue.forEach((o) => { const href = overdueHref(o), ot = o.source === "kairos-fixed" ? plainTitle(o.title) : o.title, os = o.source === "kairos-fixed" ? "Reference date" : o.source === "kairos" ? "Your calendar" : appName(String(o.source || "").split(/[-:./ ]/)[0]); riskCards.push(`<div class="kv risk-card risk-overdue"><span><b class="down">Overdue</b> · ${niceDate(o.date)} · ${href ? `<a href="${esc(href)}">${esc(ot)}</a>` : esc(ot)}</span><b>${href ? `<a href="${esc(href)}">${esc(os)} · open it</a>` : esc(os)}</b></div>`); });
    Object.entries(byDate).forEach(([dt, list]) => {
      if (list.length >= 3) riskCards.push(`<div class="kv risk-card risk-cluster"><span><b class="warn">${list.length} things due</b> · ${niceDate(dt)}: ${list.map((x) => esc(x.title)).join(", ")}</span><b>A busy day</b></div>`);
      if (fixedByDate.has(dt)) riskCards.push(`<div class="kv risk-card risk-overlap"><span><b class="warn">Near a holiday or tax date</b> · ${niceDate(dt)} (${esc(fixedByDate.get(dt)[0])}): ${list.map((x) => esc(x.title)).join(", ")}</span><b>Check opening hours</b></div>`);
    });
    $("#k-risk-out").innerHTML = riskCards.join("") || `<p class="empty">Nothing overdue, no crowded days, nothing next to a holiday.</p>`;

    // Chronometer hero: today's date as the dial, the next deadline as the countdown readout.
    const d0 = new Date(t + "T12:00:00");
    $("#k-hero-dow").textContent = d0.toLocaleDateString("en-US", { weekday: "long" });
    $("#k-hero-day").textContent = d0.getDate();
    $("#k-hero-month").textContent = d0.toLocaleDateString("en-US", { month: "long" });
    $("#k-hero-year").textContent = d0.getFullYear();
    $("#k-hero-iso").textContent = t;
    const nx = rows.find((r) => r.date >= t);
    const overdueLine = overdue.length ? `<p class="chrono-overdue"><b>${overdue.length} overdue</b>, under Risks</p>` : "";
    $("#k-hero-next").innerHTML = nx
      ? `<p class="chrono-next-eyebrow">Next deadline</p><div class="chrono-count">${diffDays(t, nx.date) === 0 ? "TODAY" : diffDays(t, nx.date) === 1 ? "IN 1 DAY" : `IN ${diffDays(t, nx.date)} DAYS`}</div><p class="chrono-next-title"><b>${esc(nx.title)}</b></p><p class="chrono-next-meta">${nx.date} · ${nx.fixed ? esc(nx.kind) : esc(nx.source)}</p>${overdueLine}`
      : `<p class="chrono-next-eyebrow">Next deadline</p><div class="chrono-count">CLEAR</div><p class="chrono-next-meta">Nothing published ahead</p>${overdueLine}`;

    const fs = S.list("focus"), todayM = fs.filter((f) => f.date === t).reduce((s, f) => s + (+f.minutes || 0), 0);
    $("#k-focus-stats").textContent = `Today: ${todayM} min of focus · ${fs.length} block${fs.length === 1 ? "" : "s"} in all`;
    /* the shared list writes no store event, so a change made here (done, undone, a cycle moved on) tells the room itself */
    try { dispatchEvent(new CustomEvent("kairos:painted")); } catch (_) {}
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
      return h("article.k-agenda-row",{"data-kind":r.type},h("div.k-time",null,r.time||"All day"),h("div.k-agenda-main",null,h("b",null,r.title),h("small",null,r.type==="event"?"Your calendar":r.type==="reference"?"Reference · "+r.kind:"From "+r.source)),url?h("a.k-owner",{href:url},"Open it"):null);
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
    /* the result shows in the room: the clock lights it and the gold card names it (room.js, "kairos:saved"); Undo takes it out again */
    selectedDay=ev.date;paint();
    const said={id:ev.id,shown:false};
    try{dispatchEvent(new CustomEvent("kairos:saved",{detail:said}));}catch(_){}
    if(!said.shown)toast(`Added: ${ev.title}, ${niceDate(ev.date)}${ev.time?" at "+clock12(ev.time):""}.`,9000,()=>removeEvent(ev.id));   // the room shows it with its own Undo
    return true;
  }
  function removeEvent(id){
    const ev=S.list("events").find(e=>e&&e.id===id);if(!ev)return;
    S.set("events",S.list("events").filter(e=>!(e&&e.id===id)));
    if(window.PB)PB.deadlines.unpublish("kairos",id);
    paint();toast(`Taken out: ${ev.title}.`);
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
    rows: allDeadlines, today: day, diffDays, owner: (r) => ownerHref(r, window.PRec), markDone: (r, quiet) => doneWithUndo(r, quiet),
    completeCycle: (r, quiet) => completeCycle(r.ref, quiet), niceDate, land, key: rowKey, removeEvent, srcName,
    overdue: () => (window.PB ? PB.deadlines.overdue(day()) : []).filter((o) => o.source !== "kairos-fixed" || !/(holiday|dst)/i.test(o.kind || "")).map((o) => (o.source === "kairos-fixed" ? { ...o, title: plainTitle(o.title) } : o)),
    plain: plainTitle,
    focus: () => ({ end: fEnd, len: fLen, left: fEnd ? Math.max(0, Math.round((fEnd - Date.now()) / 1000)) : 0, method: (METHODS.find((x) => x.id === $("#k-method").value) || METHODS[0]) }),
    startFocus: () => $("#k-start-method").click(), stopFocus: () => $("#f-stop").click(),
    focusToday: () => S.list("focus").filter((f) => f.date === day()).reduce((s, f) => s + (+f.minutes || 0), 0),
  };
  tabs(app, () => paint());
  if(daybookPreview&&!location.hash&&$("#t-now").getAttribute("aria-selected")!=="true")$("#t-now").click();
  paintMethodInfo(); paint(); focusTick();
})();

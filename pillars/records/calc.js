/* Records urgency logic (Sebastian, 2026-11-10): pure date classification. No DOM.
   School items are urgent at 7 days (a TK deadline inside a week must not be missable);
   everything else flags soon at 30. window.RECORDS = { classify, daysUntil, shredStatus }
   REC-GEM-04 (2026-11-17): classify also accepts Gemini's spec vocabulary
   ({kind, expires}) and then returns the bare flag string, with per-kind windows
   (timekeeper 5d, school 7d, default 30d). shredStatus(doc, today) applies the
   retention rules (window.RECORDS_RETENTION when loaded): property-basis,
   marriage-dissolution, birth-certificate, and active-certification records are
   NEVER "safe to shred" (§H). */
(function () {
  "use strict";
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const isValidIso = (s) => { if (!ISO.test(String(s || ""))) return false; const d = new Date(s + "T12:00:00Z"); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; };
  const addYears = (iso, years) => {
    const [y, mo, day] = String(iso).split("-").map(Number);
    const t = new Date(Date.UTC(y + Number(years), mo - 1, 1));
    const maxDay = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    t.setUTCDate(Math.min(day, maxDay));
    return t.toISOString().slice(0, 10);
  };
  const daysUntil = (date, today) => Math.round((new Date(date + "T12:00:00Z") - new Date(today + "T12:00:00Z")) / 864e5);
  const WINDOWS = { timekeeper: 5, school: 7 };
  function classify(doc, today) {
    const specShape = !!(doc && (doc.expires != null || doc.kind != null) && doc.due == null);
    const due = specShape ? doc.expires : doc && doc.due;
    const kind = specShape ? doc.kind : doc && doc.category;
    if (!due) return specShape ? "none" : { flag: "none", days: null };
    const d = daysUntil(due, today);
    let flag;
    if (d < 0) flag = "overdue";
    else if (kind === "school" && d <= 7) flag = "urgent";
    else if (d <= (WINDOWS[kind] != null ? WINDOWS[kind] : 30)) flag = "soon";
    else flag = "ok";
    return specShape ? flag : { flag, days: d };
  }
  const NEVER_SHRED = /property|basis|closing disclosure|deed|mortgage note|birth certificate|marriage|dissolution|certification/i;
  function matchRule(doc) {
    const rules = (typeof window !== "undefined" && window.RECORDS_RETENTION) || (typeof globalThis !== "undefined" && globalThis.RECORDS_RETENTION) || [];
    const title = String((doc && (doc.title || doc.document)) || "").toLowerCase();
    if (!title) return null;
    let best = null, bestScore = 0;
    for (const r of rules) {
      const words = String(r.document).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3);
      const score = words.filter((w) => title.includes(w)).length;
      if (score > bestScore) { bestScore = score; best = r; }
    }
    return bestScore >= 2 ? best : null;
  }
  function shredStatus(doc, today) {
    const title = String((doc && (doc.title || doc.document)) || "");
    const rule = matchRule(doc);
    if (NEVER_SHRED.test(title) || NEVER_SHRED.test(String((doc && doc.category) || "")) || (rule && rule.keep_years === "permanent")) {
      return { canShred: false, keepUntilLabel: "Keep it for good, never shred it", rule };
    }
    if (!rule) return { canShred: false, keepUntilLabel: "No keep-for rule matches this paper", rule: null };
    if (rule.keep_years == null) return { canShred: false, keepUntilLabel: `Keep: ${rule.keep}`, rule };
    const base = doc && (doc.date || doc.due);
    if (!base || !isValidIso(base)) return { canShred: false, keepUntilLabel: `Keep ${rule.keep_years} years from ${rule.starts_from || "the document date"} (no date filed)`, rule };
    const untilIso = addYears(base, Number(rule.keep_years));
    return { canShred: daysUntil(untilIso, today) < 0, keepUntilLabel: `Keep until ${untilIso} (${rule.keep_years} years from ${rule.starts_from || "the date on the paper"})`, rule };
  }
function rankDocs(docs,q,related=()=>[]){const query=String(q||"").trim().toLowerCase();if(!query)return [...docs];const terms=query.split(/\s+/);return docs.map((d,index)=>{const title=String(d.title||"").toLowerCase(),serial=String(d.serial||"").toLowerCase(),hay=[title,d.issuer,d.serial,d.where,d.category,d.date,d.due,...(Array.isArray(d.tags)?d.tags:[]),...related(d)].join(" ").toLowerCase();return {d,index,score:serial&&serial===query?0:title===query?0:title.startsWith(query)?1:title.includes(query)?2:terms.every(t=>hay.includes(t))?3:Infinity};}).filter(x=>Number.isFinite(x.score)).sort((a,b)=>a.score-b.score||a.index-b.index).map(x=>x.d);}
function fileKind(mime,bytes){const head=bytes.subarray(0,16),starts=(arr)=>arr.every((x,i)=>head[i]===x);if(mime==="application/pdf"&&starts([37,80,68,70,45]))return "pdf";if(mime==="image/png"&&starts([137,80,78,71,13,10,26,10]))return "png";if(mime==="image/jpeg"&&starts([255,216,255]))return "jpeg";if(mime==="text/plain"&&!bytes.includes(0))return "text";return null;}
function sameAttachment(a,b){return !!a&&!!b&&a.sha256===b.sha256&&a.size===b.size&&a.kind===b.kind&&/^[a-f0-9]{64}$/.test(a.sha256);}
function editDoc(rows,original,patch){if(!Array.isArray(rows)||!original||typeof original.id!=="string")throw Error("Unreadable catalogue.");const hits=rows.filter(x=>x?.id===original.id);if(hits.length!==1||JSON.stringify(hits[0])!==JSON.stringify(original))throw Error("Document changed; reopen its current record.");const title=String(patch.title||"").trim();if(!title||title.length>120)throw Error("Enter a title, at most 120 characters.");return rows.map(x=>x.id===original.id?{...x,title,where:String(patch.where||"").slice(0,160),notes:String(patch.notes||"").slice(0,200),visibility:(typeof x.visibility==="string"&&x.visibility?x.visibility:"private-local"),revision:(Number.isSafeInteger(x.revision)&&x.revision>=0?x.revision:0)+1}:x);}
/* Renewing a document (22 Dec 2026). The due date could not be changed once filed: the edit form kept only title, place and notes,
   so a renewed registration stayed "Overdue" for good and the shared calendar kept the old date. renew() moves the due date and
   keeps what it was in the record's own history; nextDue() suggests a year on from the old date (from today if that is still past). */
function nextDue(due,today){if(!isValidIso(due))return "";let n=addYears(due,1);if(today&&isValidIso(today)&&daysUntil(n,today)<0)n=addYears(today,1);return n;}
function renew(rows,original,next,at){if(!Array.isArray(rows)||!original||typeof original.id!=="string")throw Error("Unreadable catalogue.");const hits=rows.filter(x=>x?.id===original.id);if(hits.length!==1||JSON.stringify(hits[0])!==JSON.stringify(original))throw Error("Document changed; reopen its current record.");if(!isValidIso(next))throw Error("Choose the new due date.");if(next===original.due)throw Error("That is the date already on file.");return rows.map(x=>x.id===original.id?{...x,due:next,renewals:[...(Array.isArray(x.renewals)?x.renewals:[]),{was:x.due||"",now:next,at:String(at||"")}].slice(-20),revision:(Number.isSafeInteger(x.revision)&&x.revision>=0?x.revision:0)+1}:x);}
  const R = { classify, daysUntil, shredStatus, rankDocs, fileKind, sameAttachment, editDoc, renew, nextDue };
  if (typeof window !== "undefined") window.RECORDS = R;
  if (typeof globalThis !== "undefined") globalThis.RECORDS = R;
})();

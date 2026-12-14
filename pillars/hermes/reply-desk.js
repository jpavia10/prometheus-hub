/* Hermes V4.1 reply desk: local session only, no provider, persistence or sending.
   The source ledger is never written by this module. */
(function(root){
"use strict";
const KEY="prometheus.hermes.mail";
const CHECKS=["Verify the recipient and context","Answer the outstanding question","Review dates, amounts and commitments","Remove unnecessary sensitive information"];
const TEMPLATES={
 acknowledge:"Hello,\n\nThank you for your message. I have received it and will review the details.\n\n",
 clarify:"Hello,\n\nThank you for the information. Could you clarify the following before I respond further?\n\n",
 next:"Hello,\n\nThank you for your message. I would like to confirm the next step before proceeding.\n\n"
};
const field=(v,n=1000)=>typeof v==="string"?v.slice(0,n):"";
function validateRows(rows){
 if(!Array.isArray(rows)||rows.length>20000||rows.some(x=>!x||typeof x!=="object"||Array.isArray(x)||typeof x.id!=="string"||!x.id)||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error("Correspondence list is unreadable or has duplicate identities.");
 return rows;
}
function readRows(storage){
 try{const raw=storage.getItem(KEY);return validateRows(raw===null?[]:JSON.parse(raw));}
 catch(e){throw Error("Correspondence could not be read safely. No record was changed.");}
}
function snapshot(rows,id){
 validateRows(rows);
 const current=rows.find(r=>r.id===id);if(!current)throw Error("The selected correspondence is no longer available.");
 const explicit=Array.isArray(current.relatedIds)?current.relatedIds.filter(v=>typeof v==="string"&&v!==id):[];
 const supplied=typeof current.threadId==="string"&&current.threadId.trim()?rows.filter(r=>r.id!==id&&r.threadId===current.threadId).map(r=>r.id):[];
 return {id,source:JSON.stringify(current),related:[...new Set([...explicit,...supplied])],manual:[],draft:"",notes:"",checks:CHECKS.map(()=>false)};
}
function stillCurrent(rows,s){
 try{return JSON.stringify(validateRows(rows).find(r=>r.id===s.id))===s.source;}catch{return false;}
}
function relationRows(rows,s){
 validateRows(rows);
 return [...new Set([...s.related,...s.manual])].map(id=>({id,record:rows.find(r=>r.id===id)||null}));
}
function addRelated(rows,s,id){
 validateRows(rows);if(id===s.id||!rows.some(r=>r.id===id)||s.related.includes(id)||s.manual.includes(id))return false;
 s.manual.push(id);return true;
}
function dirty(s){return !!(s&&(s.draft.trim()||s.notes.trim()||s.checks.some(Boolean)||s.manual.length));}
const API={KEY,CHECKS,TEMPLATES,readRows,snapshot,stillCurrent,relationRows,addRelated,dirty};
root.HermesReplyCore=Object.freeze(API);
if(typeof document==="undefined")return;
let dialog=null,session=null,returnFocus=null,reader=null;
const el=(tag,content,cls)=>{const e=document.createElement(tag);if(content!==undefined)e.textContent=content;if(cls)e.className=cls;return e;};
const find=id=>dialog.querySelector("#hrd-"+id);
function ensure(){
 if(dialog)return;
 dialog=el("dialog",undefined,"hrd");
 dialog.id="hermes-reply-desk";dialog.setAttribute("aria-labelledby","hrd-title");
 dialog.innerHTML='<header class="hrd-head"><div><span class="hrd-kicker">Hermes · private correspondence</span><h2 id="hrd-title">The reply desk</h2><p>Prepare your own response. Nothing is sent, saved or shared automatically.</p></div><button type="button" class="btn quiet" id="hrd-close">Close &amp; discard</button></header><div class="hrd-grid"><section class="hrd-context" aria-label="Source context"><h3>Original entry</h3><div id="hrd-origin"></div><h3>Related correspondence</h3><p class="hrd-note">Only supplied thread references or your explicit selections; no inferred conversations.</p><div id="hrd-relations"></div><label>Link another local entry for this session<select id="hrd-select"></select></label><button class="btn quiet" type="button" id="hrd-link">Add to context</button></section><section class="hrd-compose" aria-label="Draft workspace"><h3>Manual reply · unsent</h3><div class="hrd-templates"><button type="button" class="btn quiet small" data-hrd-template="acknowledge">Acknowledge</button><button type="button" class="btn quiet small" data-hrd-template="clarify">Ask for clarification</button><button type="button" class="btn quiet small" data-hrd-template="next">Confirm next step</button></div><label>Draft<textarea id="hrd-draft" rows="9" maxlength="20000" placeholder="Write your response here"></textarea></label><label>Private preparation notes<textarea id="hrd-notes" rows="3" maxlength="10000" placeholder="Questions, facts to confirm, or reminders"></textarea></label><fieldset><legend>Before you copy</legend><div id="hrd-checklist"></div></fieldset><div class="hrd-actions"><button type="button" class="btn" id="hrd-copy">Copy draft only</button><button type="button" class="btn quiet" id="hrd-discard">Discard draft</button></div><p id="hrd-status" role="status" aria-live="polite"></p><p class="hrd-note">Session memory only. Closing or reloading clears the draft and notes. Copying uses your device clipboard; it never sends a message.</p></section></div>';
 document.body.append(dialog);
 find("close").onclick=close;
 find("discard").onclick=()=>{if(!session)return;if(dirty(session)&&!root.confirm("Discard this unsent draft and its notes?"))return;session.draft="";session.notes="";session.checks=CHECKS.map(()=>false);find("draft").value="";find("notes").value="";renderChecks();status("Draft and notes discarded. Original entry unchanged.");};
 dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
 dialog.addEventListener("close",()=>{session=null;reader=null;find("draft").value="";find("notes").value="";find("origin").replaceChildren();find("relations").replaceChildren();find("select").replaceChildren();find("checklist").replaceChildren();status("");if(returnFocus?.isConnected)returnFocus.focus();returnFocus=null;});
 find("draft").addEventListener("input",()=>{if(session)session.draft=find("draft").value;});
 find("notes").addEventListener("input",()=>{if(session)session.notes=find("notes").value;});
 dialog.querySelectorAll("[data-hrd-template]").forEach(b=>b.onclick=()=>{if(!session)return;if(session.draft.trim()&&!root.confirm("Replace the current draft with this generic starter?"))return;session.draft=TEMPLATES[b.dataset.hrdTemplate];find("draft").value=session.draft;find("draft").focus();status("Manual template inserted. Review and edit it before copying.");});
 find("link").onclick=()=>{if(!session)return;try{const rows=reader();if(!stillCurrent(rows,session))return status("The original changed. Close and reopen before adding context.");if(addRelated(rows,session,find("select").value))renderContext(rows);}catch(e){status(e.message);}};
 find("copy").onclick=async()=>{
  if(!session||!session.draft.trim())return status("Write a draft first.");
  const opened=session;try{if(!stillCurrent(reader(),session))return status("Original entry changed or was removed. Copy disabled; reopen the source first.");
    if(!navigator.clipboard||typeof navigator.clipboard.writeText!=="function"){find("draft").focus();find("draft").select();return status("Clipboard unavailable. The draft is selected; copy it manually.");}
    const active=session,draft=active.draft;await navigator.clipboard.writeText(draft);if(session===active)status("Draft copied to your clipboard. No message sent.");
  }catch(_){if(session===opened){find("draft").focus();find("draft").select();status("Clipboard write failed. Copy the selected draft manually.");}}
 };
}
function status(s){find("status").textContent=s;}
function close(){if(!dialog?.open)return;if(dirty(session)&&!root.confirm("Close the desk and discard the unsent draft, notes and session links?"))return;dialog.close();}
function metadata(row){
 const box=el("div",undefined,"hrd-record");
 box.append(el("strong",field(row.from,300)||"Sender unknown"),el("p",field(row.about,500)||"Subject not recorded"),el("small",[field(row.box,120),field(row.at,40),field(row.due,30)?("Due "+field(row.due,30)):"",row.done?"Archived / done":"Open"].filter(Boolean).join(" · ")));
 return box;
}
function renderContext(rows){
 const row=rows.find(r=>r.id===session.id);if(!row)throw Error("Original correspondence no longer exists.");
 find("origin").replaceChildren(metadata(row));
 const rel=find("relations");rel.replaceChildren();
 const links=relationRows(rows,session);
 if(!links.length)rel.append(el("p","No related entries supplied.","hrd-note"));
 for(const item of links){const box=item.record?metadata(item.record):el("p","A supplied related record is unavailable.","hrd-note");
 if(session.manual.includes(item.id)){const b=el("button","Remove from context","btn quiet small");b.type="button";b.onclick=()=>{session.manual=session.manual.filter(id=>id!==item.id);try{renderContext(reader());}catch(e){status(e.message);}};box.append(b);}rel.append(box);}
 const sel=find("select");sel.replaceChildren();
 const excluded=new Set([session.id,...session.related,...session.manual]);
 for(const item of rows.filter(r=>!excluded.has(r.id))){const option=el("option",(field(item.from,100)||"Unknown sender")+" · "+(field(item.about,160)||"No subject"));option.value=item.id;sel.append(option);}
 find("link").disabled=!sel.options.length;
}
function renderChecks(){const list=find("checklist");list.replaceChildren();CHECKS.forEach((check,i)=>{const label=el("label",undefined,"hrd-check"),input=el("input");input.type="checkbox";input.checked=session.checks[i];input.onchange=()=>{session.checks[i]=input.checked;};label.append(input,el("span",check));list.append(label);});}
function open(id,read){
 try{ensure();if(dialog.open)return;const rows=read();session=snapshot(rows,id);reader=read;returnFocus=document.activeElement;renderContext(rows);renderChecks();find("draft").value="";find("notes").value="";status("");dialog.showModal();find("draft").focus();}
 catch(e){session=null;reader=null;if(root.PK?.toast)root.PK.toast(e.message);}
}
root.HermesReplyDesk=Object.freeze({open});
})(globalThis);

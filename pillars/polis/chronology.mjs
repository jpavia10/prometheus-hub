import {KEY,WATCH_KEY,activeWatches,dossier,writer} from "./chronology-core.mjs";
const $=id=>document.getElementById(id),el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const uid=()=>typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
const name={status:"Reported status",introduced:"Introduced",amended:"Amended",passed:"Passed",enacted:"Enacted",effective:"Effective date",blocked:"Blocked"};
const states={proposed:"Proposed",enacted:"Enacted",blocked:"Blocked",unknown:"Unknown",conflict:"Conflicting reports — unresolved"};
let w,s,watch="",prior=null,busy=false,held=false,dirty=false;
try{w=writer(localStorage,navigator.locks);}catch{}
const status=t=>{$("status").textContent=t;};
const read=()=>w?w.read():{ok:false,error:"Local storage unavailable."};
const liveWatch=()=>!!s?.ok&&s.watches.some(r=>r.id===watch);
const missingWatches=()=>s?.ok?[...new Set(s.observations.map(o=>o.watchId))].filter(id=>!s.watches.some(r=>r.id===id)):[];
function mayLeave(){return !busy&&(!dirty||confirm("Discard unsaved source observation?"));}
function button(t,fn){const b=el("button",t);b.type="button";b.onclick=fn;return b;}
function fieldMode(){
 const isStatus=$("event").value==="status";
 $("status-field").hidden=!isStatus;$("value-status").disabled=!isStatus;
 $("date-fields").hidden=isStatus;$("precision").disabled=isStatus;
 $("date-label").hidden=isStatus||$("precision").value==="unknown";
 $("value-date").disabled=$("date-label").hidden;$("value-date").required=!$("value-date").disabled;
}
function edit(o=null){
 prior=o;dirty=false;$("editor").reset();
 $("editor-title").textContent=o?"Correct a specific observation":"Record a source observation";
 for(const k of ["jurisdiction","measure","event"])$(k).disabled=!!o;
 if(o){
  for(const k of ["jurisdiction","measure","event"])$(k).value=o[k];
  if(o.event==="status")$("value-status").value=o.value;
  else{$("precision").value=o.precision;$("value-date").value=o.value??"";}
  $("source-type").value=o.sourceType;$("source-title").value=o.sourceTitle;$("source-url").value=o.url;$("evidence").value=o.evidence;
 }else{
  const g=s?.ok?dossier(s.observations,watch):[];
  if(g.length===1){$("jurisdiction").value=g[0].jurisdiction;$("measure").value=g[0].measure;}
 }
 $("prior").textContent=o?"This correction supersedes "+o.id+" only. Original evidence remains in history.":"No earlier observation will be removed.";
 fieldMode();$("save").disabled=!liveWatch()||!navigator.locks||busy||held;
}
function source(o,canCorrect){
 const a=el("article",undefined,"source"),heading=el("strong",name[o.event]+": "+(o.event==="status"?states[o.value]:o.value??"Unknown"));
 const link=el("a",o.sourceTitle);link.href=o.url;link.target="_blank";link.rel="noopener noreferrer";link.referrerPolicy="no-referrer";
 a.append(heading,el("p",o.evidence),link,el("p","Owner-classified "+o.sourceType+" · checked "+o.checkedAt+" · "+o.reason,"muted"));
 if(o.prior)a.append(el("small","Corrects "+o.prior));
 if(canCorrect&&liveWatch()){const b=button("Correct this observation",()=>{if(mayLeave()){edit(o);$("editor-title").scrollIntoView({block:"nearest"});}});b.disabled=held||busy||!navigator.locks;a.append(el("div",undefined,"actions"));a.lastChild.append(b);}
 return a;
}
function render(){
 const sel=$("watch"),box=$("dossier");sel.replaceChildren(new Option("Select existing watch",""));box.replaceChildren();
 if(!s.ok){$("watch-info").textContent=s.error;$("save").disabled=true;return;}
 const active=activeWatches(s.watches),visible=$("inactive").checked?s.watches:active;
 for(const r of visible)sel.append(new Option((r.title||"Untitled watch")+" · "+(r.jurisdiction||"scope unknown")+(active.includes(r)?"":" · inactive"),r.id));
 const missing=$("inactive").checked?missingWatches():[];
 for(const id of missing)sel.append(new Option("Missing watch · "+id+" (history only)",id));
 if(!visible.some(r=>r.id===watch)&&!missing.includes(watch))watch="";
 sel.value=watch;$("watch-info").textContent=active.length+" active watches · "+(s.watches.length-active.length)+" inactive or unclassified · "+(watch?(liveWatch()?"Original watch kept unchanged":"Original watch missing · read-only source history"):"Select a watch to inspect its source record");
 $("save").disabled=!liveWatch()||!navigator.locks||held||busy;
 const groups=dossier(s.observations,watch);
 if(!groups.length)box.append(el("p",watch?"No sourced chronology is recorded. Effective date and legal status remain unknown.":"Choose a watch to inspect.","muted"));
 for(const g of groups){
  const section=el("section",undefined,"scope");section.append(el("h3",g.measure),el("p",g.jurisdiction,"muted"),el("span",states[g.status],"status-label"),el("p","Reported status only. Current applicability is not established.","muted"));
  const list=el("ol",undefined,"timeline");
  for(const d of g.dates){
   const item=el("li");item.dataset.event=d.event;item.append(el("strong",name[d.event]));
   const value=d.state==="unknown"?"Unknown — no precise date recorded":d.state==="conflict"?"Conflicting reported dates — unresolved":d.values.map(([v,p])=>v+" ("+p+" precision)").join(" · ");
   item.append(el("p",value,d.state==="recorded"?"":"unknown"));
   if(d.state==="conflict")item.append(el("small",d.values.map(([v,p])=>v+" ("+p+")").join(" / ")));
   list.append(item);
  }
  section.append(list,el("h3","Active source observations"));
  for(const o of g.active.slice().reverse())section.append(source(o,true));
  const retired=g.history.filter(o=>!g.active.includes(o));
  if(retired.length){const details=el("details");details.append(el("summary","Earlier source versions ("+retired.length+")"));for(const o of retired.slice().reverse())details.append(source(o,false));section.append(details);}
  box.append(section);
 }
}
function setWatch(next,replace=true){
 watch=next;render();edit();
 if(replace){const u=new URL(location.href);if(watch)u.searchParams.set("watch",watch);else u.searchParams.delete("watch");history.replaceState(null,"",u);}
}
$("watch").onchange=()=>{const next=$("watch").value;if(!mayLeave()){$("watch").value=watch;return;}setWatch(next);};
$("inactive").onchange=()=>{if(!mayLeave()){$("inactive").checked=!$("inactive").checked;return;}setWatch(watch);};
$("refresh").onclick=()=>{if(!mayLeave())return;s=read();setWatch(watch);status("Watch and source records refreshed.");};
$("event").onchange=fieldMode;$("precision").onchange=fieldMode;
$("cancel").onclick=()=>{if(mayLeave())edit();};
$("editor").addEventListener("input",()=>{dirty=true;});$("editor").addEventListener("change",()=>{dirty=true;});
$("editor").onsubmit=async e=>{
 e.preventDefault();if(!w||busy||held||!liveWatch())return;
 const input=id=>$(id).value.trim(),event=input("event"),precision=event==="status"?null:input("precision"),value=event==="status"?input("value-status"):precision==="unknown"?null:input("value-date");
 const cmd={id:uid(),watchId:watch,jurisdiction:input("jurisdiction"),measure:input("measure"),event,value,precision,sourceType:input("source-type"),url:input("source-url"),sourceTitle:input("source-title"),evidence:input("evidence"),reason:input("reason"),checkedAt:new Date().toISOString(),prior:prior?.id??null};
 busy=true;$("save").disabled=true;
 const controls=[...$("editor").querySelectorAll("input,select,textarea,button")].map(x=>[x,x.disabled]);controls.forEach(([x])=>x.disabled=true);
 try{
  const r=await w.apply(s,cmd);if(!r.ok){if(r.code==="uncertain")held=true;status(r.error);return;}
  dirty=false;s=read();render();edit();status("Observation appended and verified. Earlier source history retained.");
 }catch(err){status(err.message);}
 finally{busy=false;render();controls.forEach(([x,disabled])=>{if(x.isConnected)x.disabled=disabled;});for(const k of ["jurisdiction","measure","event"])$(k).disabled=!!prior;fieldMode();$("save").disabled=!liveWatch()||!navigator.locks||held;}
};
window.addEventListener("storage",e=>{if([KEY,WATCH_KEY,null].includes(e.key))status("Source changed in another tab. Editor retained; refresh before saving.");});
window.addEventListener("beforeunload",e=>{if(dirty||busy){e.preventDefault();e.returnValue="";}});
s=read();const target=new URL(location.href).searchParams.get("watch");if(s.ok&&target&&(missingWatches().includes(target)||s.watches.some(r=>r.id===target)&&!activeWatches(s.watches).some(r=>r.id===target)))$("inactive").checked=true;setWatch(target||"",false);

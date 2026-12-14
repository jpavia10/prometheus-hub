/* Title detail / manual progress. The canonical backlog remains the only note store. */
(function(root){
"use strict";
const N=root.LudusNotes,D=root.GAMES_DATA;
if(!N||!D)return;
const $=(id)=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(label,fn)=>{const b=el("button",label,"btn quiet small");b.type="button";b.onclick=fn;return b;};
let dialog=null,ref=null,writer=null,onChange=()=>{},focusBack=null,busy=false;

function state(){return writer?writer.read():{ok:false,error:"Backlog is unavailable on this device.",rows:[]};}
function status(s){$("gd-status").textContent=s;}
function dirty(except=null){return [...dialog.querySelectorAll("textarea")].some(t=>t!==except&&t.value!==t.defaultValue);}
function confirmDiscard(except=null){return !dirty(except)||confirm("Discard other unsaved journal text?");}
function titleHash(){return "#game="+encodeURIComponent(ref);}
function restoreHash(){if(ref)history.replaceState(null,"",location.pathname+location.search+titleHash());}
function requestClose(){if(busy){status("A note is being saved.");return;}if(confirmDiscard())dialog.close();else restoreHash();}
function id(){return typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");}
function ensure(){
 if(dialog)return;
 dialog=el("dialog",undefined,"gd-dialog");dialog.id="gd-title-dialog";dialog.setAttribute("aria-labelledby","gd-title");
 dialog.innerHTML='<header class="gd-hero"><div><p class="gd-kicker">Ludus · title journal</p><h2 id="gd-title"></h2><p id="gd-meta"></p></div><button class="btn quiet" type="button" id="gd-close">Return to library</button></header><div class="gd-layout"><section><h3>Recorded context</h3><p id="gd-context"></p><p class="gd-note" id="gd-quote"></p><h3>Launch</h3><p id="gd-launch">Unavailable: no approved external launcher is recorded. Open your game on its own device.</p><button class="btn quiet small" type="button" id="gd-copy-link">Copy title link</button></section><section><h3>Your notes &amp; progress</h3><div id="gd-notes"></div><form id="gd-add" class="gd-form"><label>New note<textarea id="gd-new" required maxlength="200" rows="2" placeholder="Goal, checkpoint, or next action"></textarea></label><button type="submit" class="btn">Add note</button></form><h3>Attach an existing unlinked note</h3><p class="gd-note">Only your explicit selection links a legacy note to this title. No title matching or automatic migration.</p><label>Unlinked note<select id="gd-legacy"></select></label><button class="btn quiet" type="button" id="gd-attach">Attach selected note</button><p id="gd-status" role="status" aria-live="polite"></p></section></div>';
 document.body.append(dialog);
 $("gd-close").onclick=requestClose;
 dialog.addEventListener("cancel",e=>{e.preventDefault();requestClose();});
 dialog.addEventListener("close",()=>{
  if(dialog.open)return;
  const old=ref;ref=null; $("gd-new").value=""; $("gd-notes").replaceChildren(); $("gd-legacy").replaceChildren();
  if(location.hash==="#game="+encodeURIComponent(old))history.replaceState(null,"",location.pathname+location.search);
  if(focusBack?.isConnected)focusBack.focus();focusBack=null;
 });
 $("gd-copy-link").onclick=async()=>{try{await navigator.clipboard.writeText(location.href);status("Title link copied.");}catch{status("Copy the title link from the address bar.");}};
 $("gd-add").onsubmit=async e=>{e.preventDefault();const s=state();if(!s.ok)return status(s.error);
  const note=$("gd-new").value.trim();if(!note)return;
  if(await write(s,{kind:"add",id:id(),title:N.TITLES[ref],note,at:new Date().toISOString(),gameRef:ref},$("gd-new")))$("gd-new").value="";
 };
 $("gd-attach").onclick=async()=>{const s=state();if(!s.ok)return status(s.error);const r=s.rows.find(x=>x.id===$("gd-legacy").value);
  if(!r||r.gameRef)return status("Select an unlinked note.");
  if(!confirm("Attach this existing note to "+N.TITLES[ref]+"? Its original title and text stay unchanged."))return;
  await write(s,{kind:"attach",id:r.id,gameRef:ref,expectedRow:JSON.stringify(r)});
 };
}
async function write(s,cmd,submitted=null){
 if(busy||!writer||!confirmDiscard(submitted))return false;busy=true;
 const controls=[...dialog.querySelectorAll("button,textarea,select")].map(e=>[e,e.disabled]);controls.forEach(([e])=>e.disabled=true);
 try{const r=await writer.apply(s.raw,cmd);if(!r.ok){status(r.error);return false;}
  onChange();if(dialog.open)render();status("Saved and verified. No other note was changed.");return true;
 }catch(e){status(e.message);return false;}finally{busy=false;controls.forEach(([e,disabled])=>{if(e.isConnected)e.disabled=disabled;});}
}
function render(){
 const s=state(),box=$("gd-notes");box.replaceChildren();
 const select=$("gd-legacy");select.replaceChildren();
 $("gd-add").querySelector("button").disabled=!s.ok||!navigator.locks;
 $("gd-attach").disabled=true;
 if(!s.ok){box.append(el("p",s.error,"gd-note"));return;}
 const rows=s.rows.filter(r=>r.gameRef===ref);
 if(!rows.length)box.append(el("p","No notes explicitly linked to this title yet.","gd-note"));
 for(const row of rows){
  const a=el("article",undefined,"gd-card");
  a.append(el("strong",row.title),el("p",row.note||"No original note"),el("small",row.archived?"Archived":row.progressAt?"Progress recorded "+row.progressAt.slice(0,10):"Manual note"));
  if(row.archived){a.append(button("Restore note",()=>write(s,{kind:"restore",id:row.id,expectedRow:JSON.stringify(row)})));}
  else{
   const form=el("form",undefined,"gd-form");const label=el("label","Manual progress"),input=el("textarea");input.rows=3;input.maxLength=1200;input.defaultValue=typeof row.progress==="string"?row.progress:"";input.value=input.defaultValue;label.append(input);
   const save=el("button","Save progress","btn");save.type="submit";save.disabled=!navigator.locks;
   form.append(label,save);
   form.onsubmit=e=>{e.preventDefault();write(s,{kind:"progress",id:row.id,gameRef:ref,expectedRow:JSON.stringify(row),progress:input.value,at:new Date().toISOString()},input);};
   a.append(form,button("Archive note",()=>{if(confirm("Archive this note? Its original text and progress will be retained."))write(s,{kind:"archive",id:row.id,expectedRow:JSON.stringify(row)});}));
  }
  box.append(a);
 }
 for(const row of s.rows.filter(r=>!r.gameRef&&!r.archived)){const o=el("option",row.title+" · "+String(row.note||"").slice(0,80));o.value=row.id;select.append(o);}
 $("gd-attach").disabled=!select.options.length||!navigator.locks;
}
function open(next,fromHash=false){
 if(!N.validRef(next))return false;
 const g=D.games.find(g=>N.refFor(g.title)===next);if(!g)return false;
 ensure();if(dialog.open){if(busy){restoreHash();status("A note is being saved.");return false;}if(ref===next)return true;if(!confirmDiscard()){restoreHash();return false;}}
 else focusBack=document.activeElement;
 ref=next;
 $("gd-title").textContent=g.title;
 $("gd-meta").textContent=(g.platforms||[]).length?(g.platforms||[]).join(" · ")+" · recorded platform, not verified installation":"Platform not recorded";
 $("gd-context").textContent=g.note||"No recorded title context.";
 $("gd-quote").textContent=g.hisTake?"Recorded owner comment: "+g.hisTake:"No recorded owner comment.";
 $("gd-new").value="";status("");render();
 if(!fromHash)history.replaceState(null,"",location.pathname+location.search+"#game="+encodeURIComponent(next));
 if(!dialog.open)dialog.showModal();$("gd-close").focus();return true;
}
function openHash(){const m=/^#game=([^&]+)$/.exec(location.hash);if(!m){if(dialog?.open)requestClose();return;}try{if(!open(decodeURIComponent(m[1]),true)&&dialog?.open)restoreHash();}catch{if(dialog?.open)restoreHash();}}
root.LudusTitleDesk=Object.freeze({open,connect(fn,sharedWriter){onChange=fn;writer=sharedWriter||null;openHash();window.addEventListener("hashchange",openHash);}});
})(globalThis);

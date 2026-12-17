import {KEY,PROJECT_KEY,latest,writer} from "./design-core.mjs";
const $=id=>document.getElementById(id),el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const btn=(t,fn)=>{const b=el("button",t);b.type="button";b.onclick=fn;return b;};
const uid=()=>typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
let w,s,project="",mode="requirement",editing=null,busy=false,held=false,dirty=false;
try{w=writer(localStorage,navigator.locks);}catch{}
const status=t=>{$("status").textContent=t;};
function doc(){return s?.designs?.find(d=>d.id===project)||{id:project,rev:0,events:[]};}
function current(){return latest(doc().events);}
function mayLeave(){return !busy&&(!dirty||confirm("Discard the unsaved design editor?"));}
function read(){return w?w.read():{ok:false,error:"Local storage unavailable."};}
function selected(id){return [...$(id).querySelectorAll("input:checked")].map(e=>e.value);}
function choices(id,rows,checked=[]){
 const p=$(id);p.replaceChildren();
 if(!rows.length)p.append(el("p","No other eligible requirements yet.","muted"));
 for(const r of rows){const l=el("label"),i=el("input");i.type="checkbox";i.value=r.recordId;i.checked=checked.includes(r.recordId);l.append(i,el("span",r.title+(r.status==="retired"?" · retired":"")));p.append(l);}
}
function toggleFields(){
 for(const [id,show] of [["req-fields",mode==="requirement"],["decision-fields",mode==="decision"]]){
  const box=$(id);box.hidden=!show;
  for(const e of box.querySelectorAll("input,select,textarea"))e.disabled=!show;
 }
 for(const id of ["issue","choice","alternative","reason"])$(id).required=mode==="decision";
}
function editor(kind,e=null){
 mode=kind;editing=e;dirty=false;$("editor").reset();toggleFields();
 const {requirements}=current();
 choices("dep-options",requirements.filter(r=>r.recordId!==e?.recordId&&r.status==="active"),e?.dependsOn||[]);
 choices("ref-options",requirements,e?.refs||[]);
 $("editor-title").textContent=(e?"Revise ":"New ")+(kind==="requirement"?"requirement":"conflict / decision");
 if(e){
  if(kind==="requirement"){for(const k of ["title","type","requirement","acceptance"])$(k).value=e[k];$("req-state").value=e.status;}
  else{for(const k of ["issue","choice","alternative","reason"])$(k).value=e[k];$("decision-state").value=e.status;}
 }
 $("change-reason").value="";
 $("save").disabled=!s?.ok||!project||!navigator.locks||busy||held;
}
function render(){
 const rq=$("requirements"),dc=$("decisions"),deps=$("dependencies"),hist=$("history");
 for(const b of [rq,dc,deps,hist])b.replaceChildren();
 const select=$("project");select.replaceChildren(new Option("Choose a project",""));
 if(!s.ok){$("project-info").textContent=s.error;$("save").disabled=true;$("new-req").disabled=$("new-decision").disabled=$("export").disabled=true;return;}
 for(const p of s.projects.filter(p=>!p.archived)){const o=new Option(p.title||"Unnamed project",p.id);select.append(o);}
 if(!s.projects.some(p=>p.id===project&&!p.archived))project="";
 select.value=project;
 const d=doc(),v=current();
 $("project-info").textContent=project?"Project "+project+" · Design revision "+d.rev+" · Stage remains unchanged":"Select an existing project. No project or design record is created automatically.";
 $("new-req").disabled=$("new-decision").disabled=$("export").disabled=!project;
 $("save").disabled=!project||!navigator.locks||held||busy;
 const byId=new Map(v.requirements.map(r=>[r.recordId,r.title]));
 const label=id=>byId.get(id)||"Missing requirement";
 for(const r of v.requirements){
  const a=el("article",undefined,"row");a.dataset.record=r.recordId;
  a.append(el("h3",r.title),el("small",r.type+" · "+r.status+" · revision "+r.seq),el("p",r.requirement),el("p","Acceptance: "+r.acceptance));
  if(r.dependsOn.length)a.append(el("p","Depends on: "+r.dependsOn.map(label).join(", "),"muted"));
  const b=btn("Revise requirement",()=>{if(mayLeave())editor("requirement",r);});b.disabled=busy||held||!navigator.locks;a.append(b);rq.append(a);
  if(r.status==="active"){
   const edge=el("div",undefined,"row");edge.append(el("strong",r.title),el("p",r.dependsOn.length?"Requires → "+r.dependsOn.map(label).join(" · "):"No recorded dependencies","muted"));deps.append(edge);
  }
 }
 for(const e of v.decisions){
  const a=el("article",undefined,"row");a.dataset.decision=e.recordId;
  a.append(el("h3",e.status==="resolved"?"Resolved decision":"Open / reopened conflict",e.status==="resolved"?"":"conflict"),el("small","Revision "+e.seq+" · "+e.refs.map(label).join(" / ")),el("p",e.issue),el("p","Chosen / proposed: "+e.choice),el("p","Alternative retained: "+e.alternative),el("p","Reason: "+e.reason));
  const b=btn("Revise decision",()=>{if(mayLeave())editor("decision",e);});b.disabled=busy||held||!navigator.locks;a.append(b);dc.append(a);
 }
 for(const [b,t] of [[rq,"No recorded requirements."],[deps,"No active dependencies."],[dc,"No design decisions recorded."]])if(!b.children.length)b.append(el("p",t,"muted"));
 for(const e of d.events.slice().reverse()){
  const a=el("article",undefined,"history");a.append(el("strong","Revision "+e.seq+" · "+(e.kind==="requirement"?e.title:e.status)),el("p",e.changeReason),el("small",e.at+" · "+e.id));
  const detail=el("pre",e.kind==="requirement"?e.requirement+"\nAcceptance: "+e.acceptance+"\nState: "+e.status+"\nDependencies: "+e.dependsOn.join(", "):e.issue+"\nDesign: "+e.choice+"\nAlternative: "+e.alternative+"\nReason: "+e.reason+"\nAffected: "+e.refs.join(", "));a.append(detail);hist.append(a);
 }
}
function setProject(next,replace=true){
 project=next;render();editor("requirement");
 if(replace){const u=new URL(location.href);if(project)u.searchParams.set("project",project);else u.searchParams.delete("project");history.replaceState(null,"",u);}
}
async function save(e){
 e.preventDefault();if(!w||busy||held||!s?.ok||!project)return;
 const input=id=>$(id).value.trim(),cmd={projectId:project,opId:uid(),recordId:editing?.recordId||uid(),kind:mode,prior:editing?.id??null,expectedRev:doc().rev,at:new Date().toISOString(),changeReason:input("change-reason")};
 if(mode==="requirement")Object.assign(cmd,{title:input("title"),type:input("type"),requirement:input("requirement"),acceptance:input("acceptance"),status:input("req-state"),dependsOn:selected("dep-options")});
 else Object.assign(cmd,{refs:selected("ref-options"),issue:input("issue"),choice:input("choice"),alternative:input("alternative"),reason:input("reason"),status:input("decision-state")});
 busy=true;$("save").disabled=true;const controls=[...$("editor").querySelectorAll("input,select,textarea,button")].map(e=>[e,e.disabled]);controls.forEach(([e])=>e.disabled=true);
 try{
  const r=await w.apply(s,cmd);
  if(!r.ok){if(r.code==="uncertain")held=true;status(r.error);return;}
  dirty=false;s=read();render();editor(mode);status("Revision appended and verified. Project stage and other records unchanged.");
 }catch(err){status(err.message);}
 finally{busy=false;render();controls.forEach(([e,disabled])=>{if(e.isConnected)e.disabled=disabled;});toggleFields();$("save").disabled=!s?.ok||!project||!navigator.locks||held;}
}
$("editor").addEventListener("input",()=>{dirty=true;});
$("editor").addEventListener("change",()=>{dirty=true;});
$("editor").onsubmit=save;
$("project").onchange=()=>{const next=$("project").value;if(!mayLeave()){$("project").value=project;return;}setProject(next);};
$("refresh").onclick=()=>{if(!mayLeave())return;s=read();setProject(project);status("Project sources refreshed.");};
$("new-req").onclick=()=>{if(mayLeave())editor("requirement");};
$("new-decision").onclick=()=>{if(mayLeave())editor("decision");};
$("cancel").onclick=()=>{if(mayLeave())editor(mode);};
$("export").onclick=()=>{if(!s?.ok||!project)return;const blob=new Blob([JSON.stringify(doc(),null,2)],{type:"application/json"}),u=URL.createObjectURL(blob),a=el("a");a.href=u;a.download="foundry-design-"+project.replace(/[^a-zA-Z0-9_-]/g,"_")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener("storage",e=>{if([KEY,PROJECT_KEY,null].includes(e.key))status("Source changed in another tab. Current editor retained; refresh before saving.");});
window.addEventListener("beforeunload",e=>{if(dirty||busy){e.preventDefault();e.returnValue="";}});
s=read();const target=new URL(location.href).searchParams.get("project");setProject(target||"",false);

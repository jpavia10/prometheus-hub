/* Foundry-owned design journal. Requirements and decisions append revisions.
   Existing project, idea, parts, stages and Forge data are read-only here. */
export const KEY="prometheus.foundry.designs",PROJECT_KEY="prometheus.foundry.projects";
const LOCK="prometheus:foundry:design:v1",MAX=1000;
const id=v=>typeof v==="string"&&v.length>0&&v.length<=256;
const txt=(v,n)=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=n;
const at=v=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const fail=(error,code="invalid")=>({ok:false,error,code});
const own=(o,k)=>Object.hasOwn(o,k);
function rows(raw,label){
 if(raw===null)return [];
 const a=JSON.parse(raw);if(!Array.isArray(a)||a.some(r=>!r||typeof r!=="object"||Array.isArray(r)||!id(r.id))||new Set(a.map(r=>r.id)).size!==a.length)throw Error(label+" contains malformed or duplicate identities.");
 return a;
}
function requirement(e){return txt(e.title,180)&&txt(e.requirement,1500)&&txt(e.acceptance,1500)&&["requirement","constraint"].includes(e.type)&&["active","retired"].includes(e.status)&&Array.isArray(e.dependsOn)&&e.dependsOn.every(id)&&new Set(e.dependsOn).size===e.dependsOn.length;}
function decision(e){return Array.isArray(e.refs)&&e.refs.length>=2&&e.refs.every(id)&&new Set(e.refs).size===e.refs.length&&txt(e.issue,1500)&&txt(e.choice,1500)&&txt(e.alternative,1500)&&txt(e.reason,2000)&&["open","resolved","reopened"].includes(e.status);}
export function latest(events){
 const req=new Map(),dec=new Map();
 for(const e of events)(e.kind==="requirement"?req:dec).set(e.recordId,e);
 return {requirements:[...req.values()],decisions:[...dec.values()]};
}
function checkGraph(req){
 const active=new Map(req.filter(r=>r.status==="active").map(r=>[r.recordId,r]));
 for(const r of active.values())for(const dep of r.dependsOn)if(dep===r.recordId||!active.has(dep))throw Error("Dependency must point to another active requirement.");
 const stack=new Set(),done=new Set();
 const visit=k=>{if(stack.has(k))throw Error("Dependency cycle: revise the proposed links.");if(done.has(k))return;stack.add(k);for(const d of active.get(k).dependsOn)visit(d);stack.delete(k);done.add(k);};
 for(const k of active.keys())visit(k);
}
function validate(doc){
 if(!id(doc.id)||doc.projectId!==doc.id||doc.schema!==1||!Number.isSafeInteger(doc.rev)||!Array.isArray(doc.events)||doc.events.length!==doc.rev||doc.events.length>MAX)throw Error("Design journal version or revision is invalid.");
 const seen=new Set(),current=new Map(),types=new Map(),rids=new Set();
 for(let i=0;i<doc.events.length;i++){
  const e=doc.events[i];
  if(!e||typeof e!=="object"||!id(e.id)||seen.has(e.id)||!id(e.recordId)||e.seq!==i+1||!at(e.at)||!txt(e.changeReason,1500)||!["requirement","decision"].includes(e.kind))throw Error("Design journal history is malformed.");
  const previous=current.get(e.recordId);
  if(e.prior!==(previous?.id??null)||previous&&previous.kind!==e.kind||types.has(e.recordId)&&types.get(e.recordId)!==e.kind)throw Error("Design revision lineage does not match.");
  if(e.kind==="requirement"){
   if(!requirement(e))throw Error("Requirement is invalid.");
   rids.add(e.recordId);
  }else if(!decision(e)||e.refs.some(r=>!rids.has(r)))throw Error("Decision references are invalid.");
  seen.add(e.id);current.set(e.recordId,e);types.set(e.recordId,e.kind);
  checkGraph([...current.values()].filter(x=>x.kind==="requirement"));
 }
 return doc;
}
export function read(storage){
 try{
  const raw=storage.getItem(KEY),projectRaw=storage.getItem(PROJECT_KEY);
  const projects=rows(projectRaw,"Project collection"),designs=rows(raw,"Design collection").map(validate);
  return {ok:true,raw,projectRaw,projects,designs};
 }catch(e){return fail(e.message||"Design data unreadable; original bytes preserved.","damaged");}
}
export function propose(s,cmd){
 if(!s.ok)return s;
 try{
  if(!cmd||!id(cmd.projectId)||!id(cmd.opId)||!id(cmd.recordId)||!at(cmd.at)||!txt(cmd.changeReason,1500))throw Error("Exact project, revision identity and change reason required.");
  if(!s.projects.some(p=>p.id===cmd.projectId&&!p.archived))throw Error("Original project is missing or archived.");
  const prev=s.designs.find(d=>d.id===cmd.projectId)||{id:cmd.projectId,projectId:cmd.projectId,schema:1,rev:0,events:[]};
  const {requirements,decisions}=latest(prev.events);
  const old=[...requirements,...decisions].find(e=>e.recordId===cmd.recordId);
  const e={id:cmd.opId,recordId:cmd.recordId,kind:cmd.kind,prior:cmd.prior??null,at:cmd.at,changeReason:cmd.changeReason};
  if(cmd.kind==="requirement")Object.assign(e,{title:cmd.title,requirement:cmd.requirement,acceptance:cmd.acceptance,type:cmd.type,status:cmd.status,dependsOn:cmd.dependsOn});
  else if(cmd.kind==="decision")Object.assign(e,{refs:cmd.refs,issue:cmd.issue,choice:cmd.choice,alternative:cmd.alternative,reason:cmd.reason,status:cmd.status});
  else throw Error("Unknown design record type.");
  const replay=prev.events.find(x=>x.id===e.id);
  if(replay){
   const {seq,...oldEvent}=replay;
   if(JSON.stringify(oldEvent)===JSON.stringify(e))return {ok:true,replayed:true,designs:s.designs};
   throw Error("Operation identity reused with different details.");
  }
  if(cmd.expectedRev!==prev.rev||e.prior!==(old?.id??null)||old&&old.kind!==cmd.kind)throw Error("Design changed. Reopen the exact revision.");
  if(prev.rev>=MAX)throw Error("Journal limit reached. Export for review before adding more.");
  if(s.designs.some(d=>d.id!==prev.id&&d.events.some(x=>x.id===e.id)))throw Error("Operation ID already belongs to another project.");
  const doc={...prev,rev:prev.rev+1,events:[...prev.events,{...e,seq:prev.rev+1}]};validate(doc);
  return {ok:true,designs:s.designs.some(d=>d.id===prev.id)?s.designs.map(d=>d.id===prev.id?doc:d):[...s.designs,doc],doc};
 }catch(e){return fail(e.message);}
}
export function writer(storage,locks){
 let held=false;
 return Object.freeze({read:()=>read(storage),async apply(snapshot,cmd){
  if(!locks||typeof locks.request!=="function")return fail("Exclusive writes unavailable. Read-only mode.","lock-unavailable");
  try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
   if(held)return fail("Previous write could not be verified. Reload and inspect.","uncertain");
   const s=read(storage);if(!s.ok)return s;
   if(!snapshot?.ok||snapshot.raw!==s.raw||snapshot.projectRaw!==s.projectRaw)return fail("Project or journal changed. Refresh before editing.","stale");
   const r=propose(s,cmd);if(!r.ok||r.replayed)return r;
   const out=JSON.stringify(r.designs);
   try{
    if(storage.getItem(KEY)!==s.raw||storage.getItem(PROJECT_KEY)!==s.projectRaw)return fail("Source changed before writing.","stale");
    storage.setItem(KEY,out);
    if(storage.getItem(KEY)!==out){held=true;return fail("Write uncertain. Reload before retrying.","uncertain");}
   }catch{held=true;return fail("Write uncertain. Reload before retrying.","uncertain");}
   return r;
  });}catch{return fail("Exclusive write failed. Reload before retrying.","lock-failed");}
 }});
}

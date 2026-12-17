/* Polis: append-only owner-recorded source observations, not a law database.
   Existing watches are read-only. Dates and legal status are separate claims. */
export const KEY="prometheus.polis.chronology",WATCH_KEY="prometheus.polis.watches";
const LOCK="prometheus:polis:chronology:v1",MAX=4000;
export const EVENTS=["status","introduced","amended","passed","enacted","effective","blocked"];
export const STATES=["proposed","enacted","blocked","unknown"];
const id=v=>typeof v==="string"&&v.length>0&&v.length<=256;
const txt=(v,n)=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=n;
const fail=(error,code="invalid")=>({ok:false,error,code});
const cleanDate=(v,p)=>{
 if(p==="unknown")return v===null;
 if(typeof v!=="string")return false;
 if(p==="year")return /^\d{4}$/.test(v)&&v!=="0000";
 if(p==="month")return /^\d{4}-(0[1-9]|1[0-2])$/.test(v)&&!v.startsWith("0000");
 if(p==="day")return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!v.startsWith("0000")&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
 return false;
};
const stamp=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v)&&Number.isFinite(Date.parse(v));
export function sourceUrl(v){
 if(!txt(v,2048))return false;
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname;}catch{return false;}
}
function list(raw,label){
 if(raw===null)return [];
 const a=JSON.parse(raw);
 if(!Array.isArray(a)||a.some(x=>!x||typeof x!=="object"||Array.isArray(x)||!id(x.id))||new Set(a.map(x=>x.id)).size!==a.length)throw Error(label+" contains malformed or duplicate identities.");
 return a;
}
function scope(o){return JSON.stringify([o.watchId,o.jurisdiction,o.measure]);}
function slot(o){return scope(o)+":"+o.event;}
function valid(o){
 return id(o.watchId)&&txt(o.jurisdiction,200)&&txt(o.measure,180)&&EVENTS.includes(o.event)&&
  ["official","reporting","owner-note"].includes(o.sourceType)&&sourceUrl(o.url)&&txt(o.sourceTitle,250)&&txt(o.evidence,1600)&&stamp(o.checkedAt)&&
  (o.prior===null||id(o.prior))&&txt(o.reason,1000)&&
  (o.event==="status"?STATES.includes(o.value)&&o.precision===null:cleanDate(o.value,o.precision));
}
function validate(a){
 if(a.length>MAX)throw Error("Chronology limit reached; export for review.");
 const prior=new Map(),retired=new Set();
 for(const o of a){
  if(!valid(o))throw Error("Malformed source observation; original bytes held.");
  if(o.prior!==null){
   const old=prior.get(o.prior);
   if(!old||retired.has(o.prior)||slot(old)!==slot(o)||Date.parse(o.checkedAt)<Date.parse(old.checkedAt))throw Error("Correction must reference an active observation in the same scope and field.");
   retired.add(o.prior);
  }
  prior.set(o.id,o);
 }
 return retired;
}
export function read(storage){
 try{
  const raw=storage.getItem(KEY),watchRaw=storage.getItem(WATCH_KEY),watches=list(watchRaw,"Watchlist"),observations=list(raw,"Chronology");
  validate(observations);return {ok:true,raw,watchRaw,watches,observations};
 }catch(e){return fail(e.message||"Chronology unreadable; original bytes preserved.","damaged");}
}
export function activeWatches(watches){return watches.filter(w=>!w.archived&&["watching","action-needed"].includes(w.status));}
export function dossier(rows,watchId){
 const relevant=rows.filter(o=>o.watchId===watchId),retired=new Set(relevant.map(o=>o.prior).filter(Boolean)),groups=new Map();
 for(const o of relevant){
  const key=scope(o);
  if(!groups.has(key))groups.set(key,{jurisdiction:o.jurisdiction,measure:o.measure,history:[],active:[]});
  const g=groups.get(key);g.history.push(o);if(!retired.has(o.id))g.active.push(o);
 }
 for(const g of groups.values()){
  const statuses=[...new Set(g.active.filter(o=>o.event==="status").map(o=>o.value))];
  g.status=statuses.length===1?statuses[0]:statuses.length?"conflict":"unknown";
  g.dates=EVENTS.filter(e=>e!=="status").map(event=>{
   const observations=g.active.filter(o=>o.event===event),values=[...new Set(observations.filter(o=>o.precision!=="unknown").map(o=>JSON.stringify([o.value,o.precision])))];
   // More than one amendment or chamber vote may be legitimate.
   const multi=["amended","passed"].includes(event);
   return {event,observations,state:values.length===0?"unknown":values.length>1&&!multi?"conflict":"recorded",values:values.map(v=>JSON.parse(v))};
  });
 }
 return [...groups.values()];
}
export function propose(s,cmd){
 if(!s.ok)return s;
 try{
  if(!cmd||!id(cmd.id))throw Error("Missing observation identity.");
  const o={id:cmd.id,watchId:cmd.watchId,jurisdiction:cmd.jurisdiction,measure:cmd.measure,event:cmd.event,value:cmd.value,precision:cmd.precision,sourceType:cmd.sourceType,url:cmd.url,sourceTitle:cmd.sourceTitle,evidence:cmd.evidence,checkedAt:cmd.checkedAt,prior:cmd.prior??null,reason:cmd.reason};
  if(!valid(o))throw Error("Provide exact scope, date precision, HTTPS source, evidence and reason.");
  const existing=s.observations.find(x=>x.id===o.id);
  if(existing){if(JSON.stringify(existing)===JSON.stringify(o))return {ok:true,replayed:true,observations:s.observations};throw Error("Observation identity reused with different content.");}
  if(!s.watches.some(w=>w.id===o.watchId))throw Error("Original watch no longer exists.");
  const observations=[...s.observations,o];validate(observations);
  return {ok:true,observations};
 }catch(e){return fail(e.message);}
}
export function writer(storage,locks){
 let held=false;
 return Object.freeze({read:()=>read(storage),async apply(snapshot,cmd){
  if(!locks||typeof locks.request!=="function")return fail("Exclusive writes unavailable. Read-only mode.","lock-unavailable");
  try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
   if(held)return fail("Previous write uncertain. Reload and inspect.","uncertain");
   const s=read(storage);if(!s.ok)return s;
   if(!snapshot?.ok||s.raw!==snapshot.raw||s.watchRaw!==snapshot.watchRaw)return fail("Watch or chronology changed; refresh before saving.","stale");
   const r=propose(s,cmd);if(!r.ok||r.replayed)return r;
   const out=JSON.stringify(r.observations);
   try{
    if(storage.getItem(KEY)!==s.raw||storage.getItem(WATCH_KEY)!==s.watchRaw)return fail("Source changed before writing.","stale");
    storage.setItem(KEY,out);if(storage.getItem(KEY)!==out){held=true;return fail("Write uncertain. Reload before retrying.","uncertain");}
   }catch{held=true;return fail("Write uncertain. Reload before retrying.","uncertain");}
   return r;
  });}catch{return fail("Exclusive write failed. Reload before retrying.","lock-failed");}
 }});
}

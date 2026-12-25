/* Ludus title identity & owner backlog. No provider, launcher, telemetry or new store.
   The shipped catalogue has no IDs; this reviewed explicit mapping is frozen rather
   than deriving identity from display title/array position on every load. */
(function(root){
"use strict";
const KEY="prometheus.games.backlog",LOCK="prometheus:games:backlog:v1";
const TITLES=Object.freeze({
 "wow":"World of Warcraft","anno117":"Anno 117: Pax Romana","anno1602":"Anno 1602 A.D.","fortnite":"Fortnite",
 "cities2":"Cities: Skylines II","runescape":"RuneScape","dragonwilds":"RuneScape: Dragonwilds","gta6":"GTA VI","gta5":"GTA V",
 "cities1":"Cities: Skylines","planet-coaster":"Planet Coaster","ai-dungeon":"AI Dungeon","rdr3":"Red Dead Redemption 3",
 "watch-dogs":"Watch Dogs","assassins-creed":"Assassin's Creed","story-engine":"The Story Engine — your own AI fiction"
});
const validRef=ref=>typeof ref==="string"&&Object.hasOwn(TITLES,ref);
const refFor=title=>Object.keys(TITLES).find(k=>TITLES[k]===title)||null;
const str=(v,max)=>typeof v==="string"&&v.length<=max;
const fail=(code,error)=>({ok:false,code,error});
const optional=(r,k,check)=>!Object.hasOwn(r,k)||check(r[k]);
const validRow=r=>r&&typeof r==="object"&&!Array.isArray(r)&&str(r.id,512)&&!!r.id&&str(r.title,1000)&&!!r.title.trim()&&
 optional(r,"note",v=>str(v,20000))&&optional(r,"gameRef",v=>validRef(v))&&optional(r,"progress",v=>str(v,1200))&&
 optional(r,"progressAt",v=>str(v,64)&&Number.isFinite(Date.parse(v)))&&optional(r,"archived",v=>typeof v==="boolean");
function read(storage){
 try{
  const raw=storage.getItem(KEY),rows=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>10000||rows.some(r=>!validRow(r))||new Set(rows.map(r=>r.id)).size!==rows.length)return fail("damaged","Backlog has invalid or duplicate identities. Export and review before editing.");
  return {ok:true,raw,rows};
 }catch{return fail("damaged","Backlog could not be read. Original bytes preserved.");}
}
function propose(rows,cmd){
 try{
  if(!cmd||!str(cmd.id,512)||!cmd.id)throw Error("Missing exact note identity.");
  const i=rows.findIndex(r=>r.id===cmd.id),existing=rows[i];
  if(cmd.kind==="add"){
   if(i>=0)throw Error("Note ID already exists.");
   if(!str(cmd.title,120)||!cmd.title.trim()||!str(cmd.note,200)||!str(cmd.at,64))throw Error("Enter a title and valid note.");
   if(cmd.gameRef!==null&&(!validRef(cmd.gameRef)||TITLES[cmd.gameRef]!==cmd.title))throw Error("Title reference mismatch.");
   return {ok:true,rows:[...rows,{id:cmd.id,title:cmd.title.trim(),note:cmd.note,at:cmd.at,...(cmd.gameRef?{gameRef:cmd.gameRef}:{} )}]};
  }
  if(!existing||JSON.stringify(existing)!==cmd.expectedRow)throw Error("Note changed or was removed. Reopen before editing.");
  let next;
  /* Undo (22 Dec 2026): "remove" takes back a note just added; "revert" puts back the exact row a change replaced. Both need the row
     to be exactly as the change left it, so an undo never touches a note edited since. */
  if(cmd.kind==="remove")return {ok:true,rows:rows.filter((_,k)=>k!==i)};
  if(cmd.kind==="revert"){
   if(!validRow(cmd.row)||cmd.row.id!==existing.id)throw Error("Nothing to undo.");
   const out=rows.slice();out[i]=cmd.row;return {ok:true,rows:out};
  }
  if(cmd.kind==="attach"){
   if(existing.archived||!validRef(cmd.gameRef)||existing.gameRef)throw Error("Only an unlinked note may be explicitly attached.");
   next={...existing,gameRef:cmd.gameRef};
  }else if(cmd.kind==="progress"){
   if(existing.archived||!validRef(cmd.gameRef)||existing.gameRef!==cmd.gameRef||!str(cmd.progress,1200)||!str(cmd.at,64)||!Number.isFinite(Date.parse(cmd.at)))throw Error("Exact title reference and manual progress required.");
   next={...existing,progress:cmd.progress,progressAt:cmd.at};
  }else if(cmd.kind==="archive"||cmd.kind==="restore"){
   next={...existing,archived:cmd.kind==="archive"};
  }else throw Error("Unknown note action.");
  const out=rows.slice();out[i]=next;return {ok:true,rows:out};
 }catch(e){return fail("invalid",e.message);}
}
function writer(storage,locks){
 let held=false;
 async function apply(expectedRaw,cmd){
  if(held)return fail("uncertain","Previous write could not be verified. Reload and inspect before retrying.");
  if(!locks||typeof locks.request!=="function")return fail("lock-unavailable","This browser cannot serialize backlog writes. Read-only mode.");
  try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
   if(held)return fail("uncertain","Previous write could not be verified. Reload and inspect before retrying.");
   const prior=read(storage);if(!prior.ok)return prior;
   if(prior.raw!==expectedRaw)return fail("stale","Backlog changed. Reopen before editing.");
   let next;
   if(cmd.kind==="import"){
    const candidate=read({getItem:()=>JSON.stringify(cmd.rows)});if(!candidate.ok)return candidate;
    // A legacy import may add records, but never replace an existing identity silently.
    const map=new Map(prior.rows.map(r=>[r.id,r]));
    for(const row of candidate.rows){if(map.has(row.id)&&JSON.stringify(map.get(row.id))!==JSON.stringify(row))return fail("conflict","Imported note conflicts with an existing identity; no notes changed.");if(!map.has(row.id))map.set(row.id,row);}
    next={ok:true,rows:[...map.values()]};
   }else next=propose(prior.rows,cmd);
   if(!next.ok)return next;
   const out=JSON.stringify(next.rows);
   try{if(storage.getItem(KEY)!==prior.raw)return fail("stale","Backlog changed before writing.");storage.setItem(KEY,out);if(storage.getItem(KEY)!==out){held=true;return fail("uncertain","Write could not be verified. Reload and inspect before retrying.");}}
   catch{held=true;return fail("uncertain","Write could not be verified. Reload and inspect before retrying.");}
   return {ok:true,rows:next.rows};
  });}catch{return fail("lock-failed","Backlog write failed. Reopen before retrying.");}
 }
 return Object.freeze({read:()=>read(storage),apply});
}
root.LudusNotes=Object.freeze({KEY,TITLES,validRef,refFor,read,propose,writer});
})(globalThis);

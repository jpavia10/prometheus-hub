/* Continuity import-only storage transaction. Exact raw-byte snapshots, no
   plaintext logging, no generic vault import. The caller must authenticate a
   replacement envelope before calling commit. Web Storage has no multi-key
   atomic compare-and-swap; conflicts/readback failures are reported, and only
   bytes we can identify as our writes are rolled back. */
(function(root){
"use strict";
const PREFIX="prometheus.continuity.";
const KEYS=Object.freeze(["sections","legacySetup","binderSeedV1","vaultPrev","vault"]);
const valid=k=>KEYS.includes(k);
function create(storage){
 const get=k=>{if(!valid(k))throw Error("Unknown import key");return storage.getItem(PREFIX+k);};
 function capture(){return Object.freeze(Object.fromEntries(KEYS.map(k=>[k,get(k)])));}
 function commit(before,values){
  const written=[];
  let reason="write",uncertainVault=false,clean=true;
  try{
   if(!before||!values||Object.keys(values).some(k=>!valid(k)))return {ok:false,reason:"invalid",rollbackComplete:true};
   if(KEYS.some(k=>get(k)!==before[k]))return {ok:false,reason:"stale",rollbackComplete:true};
   // Metadata first, recovery copy before the authenticated vault last.
   for(const k of KEYS){
    if(!Object.hasOwn(values,k))continue;
    if(get(k)!==before[k]){reason="stale";throw Error("conflict");}
    const next=JSON.stringify(values[k]);
    if(typeof next!=="string")throw Error("invalid encoding");
    if(next===before[k])continue;
    written.push({k,old:before[k],next});
    storage.setItem(PREFIX+k,next);
    if(get(k)!==next)throw Error("readback");
   }
   for(const {k,next} of written)if(get(k)!==next){reason="stale";throw Error("changed");}
   return {ok:true,rollbackComplete:true};
  }catch{
   for(const {k,old,next} of written.reverse()){
    try{
     const live=get(k);
     if(live===old)continue;
     // If current vault bytes cannot be identified, retain the recovery copy.
     if(k==="vaultPrev"&&uncertainVault){clean=false;continue;}
     if(live!==next){clean=false;if(k==="vault")uncertainVault=true;continue;}
     if(old===null)storage.removeItem(PREFIX+k);else storage.setItem(PREFIX+k,old);
     if(get(k)!==old){clean=false;if(k==="vault")uncertainVault=true;}
    }catch{clean=false;if(k==="vault")uncertainVault=true;}
   }
   return {ok:false,reason,rollbackComplete:clean};
  }
 }
 return Object.freeze({capture,commit});
}
root.ContinuityImportStorage=Object.freeze({create});
})(globalThis);

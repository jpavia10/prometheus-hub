/* Owner-local request identities. A title is never an identity.
   Existing stop rows remain authoritative. No storage or cross-pillar writes here. */
(function(root){
"use strict";
const text=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
function sourceKey(ref,occurrence=""){
 if(!text(ref,512)||! /^(hearth\/material\/|garage\/schedule\/|bastion\/item\/)/.test(ref)||!ref.split("/").slice(2).join("/").length)throw Error("Missing supported source record reference.");
 if(typeof occurrence!=="string"||occurrence.length>100)throw Error("Invalid request occurrence.");
 return JSON.stringify([ref,occurrence]);
}
function proposal(stops,request,id,at){
 try{
  if(!Array.isArray(stops)||stops.some(r=>!r||typeof r!=="object"||!text(r.id,512))||new Set(stops.map(r=>r.id)).size!==stops.length)throw Error("Stop ledger is damaged; nothing changed.");
  if(!request||!text(request.item,1000)||!text(request.store,300)||!text(request.corridor,100)||!text(request.source,30)||!text(id,512)||!text(at,64))throw Error("Incomplete request.");
  if(!text(request.sourceRef,512))throw Error("Missing supported source record reference.");
  if(!request.sourceRef.startsWith(request.source+"/"))throw Error("Source owner mismatch.");
  const requestKey=sourceKey(request.sourceRef,request.occurrence||"");
  if(request.qty!==null&&!(typeof request.qty==="number"&&Number.isFinite(request.qty)&&request.qty>0))throw Error("Quantity must be positive or explicitly unknown.");
  if(request.unit!==null&&!text(request.unit,100))throw Error("Unit must be explicit or unknown.");
  const matches=stops.filter(r=>r.requestKey===requestKey);
  if(matches.length>1)throw Error("Duplicate source requests require review.");
  if(matches.length){
   const old=matches[0];
   if(old.sourceRef!==request.sourceRef||old.source!==request.source)throw Error("Conflicting source identity.");
   if(old.qty!==request.qty||old.unit!==request.unit||old.item!==request.item)return {ok:false,conflict:true,error:"Source details changed. Review the existing stop before adding another."};
   return {ok:true,replayed:true,row:old,rows:stops};
  }
  if(stops.some(r=>r.id===id))throw Error("Stop identity already exists.");
  const row={id,at,item:request.item,corridor:request.corridor,store:request.store,qty:request.qty,unit:request.unit,source:request.source,sourceRef:request.sourceRef,requestKey,done:false};
  return {ok:true,replayed:false,row,rows:[...stops,row]};
 }catch(e){return {ok:false,error:e.message};}
}
root.QM_INBOX=Object.freeze({sourceKey,proposal});
})(globalThis);

/* Hub-side display policy. Never fetch or resolve protected owner apps.
   Explicit legacy labels only; absence of a label is NOT proof of provenance. */
(function(root){
 "use strict";
 const labels=new Set(["titan","titan-reliquary","titan reliquary","midas","midas-ledger","midas ledger"]);
 const isProtectedLabel=v=>typeof v==="string"&&labels.has(v.trim().toLowerCase());
 const allowPhoto=row=>!!row&&!isProtectedLabel(row.pillar);
 const publicCorpus=source=>{
  if(!source||typeof source!=="object"||Array.isArray(source))return null;
  return Object.fromEntries(Object.entries(source).filter(([key])=>!isProtectedLabel(key)));
 };
 root.ArgusPhotoPolicy=Object.freeze({isProtectedLabel,allowPhoto,publicCorpus});
})(globalThis);

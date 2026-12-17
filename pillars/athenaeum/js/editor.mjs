// Use the owning store for writes. A storage wrapper can return a new object
// even after quota denial, so a returned object alone is not a receipt.
import {ref} from "./knowledge.mjs";
import {openKnowledge} from "./knowledge-api.mjs";

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function list(store) {
  const records=store.get("ideas",null);
  if(!Array.isArray(records))throw Error("Your idea list could not be read. Your draft is still here.");
  return records;
}
export function captureIdea(store,K,fields,today){
  const tags=fields.tags.split(",").map(s=>s.trim().toLowerCase().replace(/\s+/g,"-")).filter(Boolean);
  const row=(K||openKnowledge()).capture({...fields,tags},{by:"owner",today});
  // Preserve all tags supported by the native editor, including legacy long lists.
  row.tags=tags;
  const before=list(store);
  const saved=store.add("ideas",row);
  const after=list(store);
  if(!saved.id || before.some(i=>i.id===saved.id) || !after.some(i=>same(i,saved)))
    throw Error("Could not verify the new idea. Check storage before trying again.");
  return saved;
}
export function appendIdea(store,K,original,text,changed,today){
  const before=list(store);
  const i=before.findIndex(v=>v.id===original.id);
  if(i<0||!same(before[i],original)||before.filter(v=>v.id===original.id).length!==1)
    throw Error("This idea changed elsewhere. Keep your draft and reopen the latest version.");
  const {entry}= (K||openKnowledge({vault:[original]})).refine(ref("vault",original.id),text,{
    by:"owner",today,kind:changed?"position-change":"refinement"});
  const next={...before[i],chain:[...before[i].chain,entry],lastResurfaced:today};
  const updated=before.slice();updated[i]=next;
  if(!store.set("ideas",updated)||!list(store).some(v=>same(v,next)))
    throw Error("Could not verify this refinement. Your draft is still here.");
  return next;
}

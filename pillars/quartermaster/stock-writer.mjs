/* Quartermaster receipt persistence pilot — NOT wired to the live app.
   Only a cooperating exclusive lock can serialize writers; import/restore writers
   must be reconciled before enabling. No rollback writes after a failed/mismatched readback.
   All bytes remain in the existing owner stock key. */
import {initializeStock,inspectStock,applyReceipt} from "./receipt-contract.mjs";
import {registerStock,editStock,validateAudit} from "./stock-register.mjs";
const KEY="prometheus.quartermaster.stock";
const LOCK="prometheus:quartermaster:stock:v1";
const fail=(code,error)=>({ok:false,code,error});
function readStock(storage){
  let raw,rows;
  try{raw=storage.getItem(KEY);if(raw===null)return fail("absent","No existing stock ledger. Establish the owner ledger explicitly.");rows=JSON.parse(raw);}
  catch{return fail("unreadable","Stock ledger is unreadable. Nothing will be written.");}
  if(!Array.isArray(rows)||rows.length>10000)return fail("unreadable","Stock ledger is not a supported list.");
  const ids=new Set(),operations=new Set(),observations=new Set();
  try{
    for(const row of rows){
      if(!row||typeof row!=="object"||Array.isArray(row)||typeof row.id!=="string"||!row.id||ids.has(row.id))throw Error("Invalid or duplicate stock identity.");
      ids.add(row.id);for(const e of validateAudit(row)){if(observations.has(e.id))throw Error("Duplicate stock observation across rows.");observations.add(e.id);}
      if(Object.hasOwn(row,"procurement")){
        const {p}=inspectStock(row);
        for(const e of p.events){if(operations.has(e.id))throw Error("Duplicate operation across stock rows.");operations.add(e.id);}
      }
    }
  }catch(e){return fail("damaged",e.message);}
  return {ok:true,raw,rows};
}
function createStockWriter({storage,locks}={}){
  const read=()=>readStock(storage);
  async function transaction(intent){
    if(!locks||typeof locks.request!=="function")return fail("lock-unavailable","Exclusive stock writes are not supported here. No stock changed.");
    if(!intent||typeof intent.stockId!=="string"||(typeof intent.expectedRaw!=="string"&&!(intent.kind==="register"&&intent.expectedRaw===null)))return fail("invalid","An exact stock snapshot and identity are required.");
    try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
      let snapshot=read();if(!snapshot.ok){if(snapshot.code==="absent"&&intent.kind==="register"&&intent.expectedRaw===null)snapshot={ok:true,raw:null,rows:[]};else return snapshot;}
      const index=snapshot.rows.findIndex(r=>r.id===intent.stockId);
      if(index<0&&intent.kind!=="register")return fail("missing","Stock item no longer exists.");
      const row=snapshot.rows[index];
      let result;
      if(intent.kind==="register"){
        if(intent.input?.id!==intent.stockId)return fail("invalid","Stock identity mismatch.");
        result=registerStock(snapshot.rows,intent.input);
      }else if(["adjust","archive","restore"].includes(intent.kind)){
        if(intent.kind==="adjust"&&snapshot.rows.some((r,i)=>i!==index&&r.stockAudit?.some(e=>e.id===intent.input?.id)))return fail("conflict","Observation identity already belongs to another stock row.");
        result=editStock(row,{...intent.input,kind:intent.kind});
        if(result.ok&&result.replayed)return {ok:true,replayed:true};
      }else if(intent.kind==="receipt"){
        if(snapshot.rows.some((r,i)=>i!==index&&r.procurement?.events.some(e=>e.id===intent.command?.id)))return fail("conflict","Operation ID already belongs to a different stock row.");
        result=applyReceipt(row,intent.command,intent.expectedRev);
        if(result.ok&&result.replayed)return {ok:true,replayed:true,revision:result.revision};
      }else if(intent.kind==="initialize"){
        result=initializeStock(row,intent.reconciliation||{});
      }else return fail("invalid","Unknown stock operation.");
      if(snapshot.raw!==intent.expectedRaw)return fail("stale","Stock ledger changed. Reopen current data before saving.");
      if(!result.ok)return fail("invalid",result.error);
      const next=result.rows||snapshot.rows.slice();if(!result.rows)next[index]=result.row;
      const proposed=JSON.stringify(next);
      try{
        if(storage.getItem(KEY)!==snapshot.raw)return fail("stale","Stock ledger changed before writing.");
        storage.setItem(KEY,proposed);
        if(storage.getItem(KEY)!==proposed)return fail("uncertain","Stock write could not be verified. Reload before retrying; no rollback was attempted.");
      }catch{return fail("uncertain","Stock write could not be verified. Reload before retrying; no rollback was attempted.");}
      return {ok:true,replayed:false,revision:result.row.procurement?.rev??null};
    });}catch{return fail("lock-failed","Stock lock or operation failed. Reload before retrying.");}
  }
  async function replaceLegacy(expectedRaw,rows){
    if(!locks||typeof locks.request!=="function")return fail("lock-unavailable","Exclusive stock writes are not supported here.");
    if(expectedRaw!==null&&typeof expectedRaw!=="string")return fail("invalid","Exact prior stock snapshot required.");
    let candidate;
    try{candidate=JSON.stringify(rows);}catch{return fail("invalid","Stock import cannot be serialized.");}
    const checked=readStock({getItem:()=>candidate});
    if(!checked.ok)return checked;
    if(checked.rows.some(r=>Object.hasOwn(r,"procurement")))return fail("unsupported","Procurement journals require the reviewed recovery workflow; legacy import did not change stock.");
    try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
      const snapshot=read();if(!snapshot.ok&&snapshot.code!=="absent")return snapshot;
      if(snapshot.ok&&snapshot.rows.some(r=>Object.hasOwn(r,"procurement")))return fail("unsupported","Existing procurement history cannot be replaced by legacy import.");
      if(storage.getItem(KEY)!==expectedRaw)return fail("stale","Stock changed after import preview. Nothing was replaced.");
      try{storage.setItem(KEY,candidate);if(storage.getItem(KEY)!==candidate)return fail("uncertain","Import readback failed. Reload and inspect; no rollback attempted.");}
      catch{return fail("uncertain","Import write could not be verified. Reload and inspect.");}
      return {ok:true,count:checked.rows.length};
    });}catch{return fail("lock-failed","Stock import could not acquire its lock.");}
  }
  return Object.freeze({read,transaction,replaceLegacy});
}
export {KEY,LOCK,createStockWriter,readStock};

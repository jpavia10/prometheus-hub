/* Owner stock registration/observation. Existing stock rows and IDs are preserved.
   No mutation of linked sources; no coercion of unknown counts into zero. */
const str=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const count=x=>x===null||(typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=100000000);
const known=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=100000000?x:null;
function validateAudit(row){
 if(!Object.hasOwn(row,"stockAudit"))return [];
 const a=row.stockAudit;
 if(!Array.isArray(a)||a.length>500||a.some(e=>!e||!str(e.id,96)||!str(e.at,64)||!str(e.reason,300)||!count(e.before)||!count(e.after)||(e.unit!==null&&!str(e.unit,60)))||new Set(a.map(e=>e.id)).size!==a.length)throw Error("Stock observation history is damaged.");
 if(a.length&&!Object.hasOwn(row,"procurement")&&(row.onHand!==a[a.length-1].after||row.unit!==a[a.length-1].unit))throw Error("Observed stock changed outside its adjustment history. Review before editing.");
 return a;
}
function registerStock(rows,input){
 try{
  if(!input||!str(input.id,96)||!str(input.name,200)||!str(input.category,100)||!str(input.location,200)||!str(input.corridor,100)||!str(input.at,64)||!count(input.onHand)||!count(input.par)||(input.unit!==null&&!str(input.unit,60)))throw Error("Name, category, bin, count, threshold and unit must be valid; unknown count or unit can be left blank.");
  if(rows.some(r=>r.id===input.id))throw Error("Stock identity already exists.");
  const row={id:input.id,name:input.name.trim(),category:input.category,location:input.location.trim(),corridor:input.corridor,onHand:input.onHand,par:input.par,unit:input.unit===null?null:input.unit.trim(),source:"owner-observation",observedAt:input.onHand===null?null:input.at,at:input.at};
  return {ok:true,row,rows:[...rows,row]};
 }catch(e){return {ok:false,error:e.message};}
}
function editStock(row,input){
 try{
  if(!row||!input||!["adjust","archive","restore"].includes(input.kind))throw Error("Invalid stock change.");
  if(input.kind==="archive"||input.kind==="restore"){
   if(Object.hasOwn(row,"procurement"))throw Error("Resolve procurement history before changing the row's archive state.");
   if(!str(input.at,64))throw Error("Missing change timestamp.");
   return {ok:true,row:{...row,archived:input.kind==="archive",archiveChangedAt:input.at}};
  }
  if(row.archived)throw Error("Restore this row before adjusting it.");
  if(Object.hasOwn(row,"procurement"))throw Error("This row has a procurement journal. Use a reconciled journal movement, not a legacy count adjustment.");
  if(!str(input.id,96)||!str(input.at,64)||!str(input.reason,300)||!count(input.count)||(input.unit!==null&&!str(input.unit,60)))throw Error("Enter an observed count or leave it unknown, a unit or unknown, and a reason.");
  const audit=validateAudit(row);
  const unit=input.unit===null?null:input.unit.trim();
  const previous=audit.find(e=>e.id===input.id);
  if(previous){
   if(previous.after!==input.count||previous.reason!==input.reason.trim()||previous.unit!==unit||previous.at!==input.at)throw Error("Observation identity reused with different values.");
   return {ok:true,row,replayed:true};
  }
  if(audit.length>=500)throw Error("Observation history is full. Export for review first.");
  const entry={id:input.id,at:input.at,reason:input.reason.trim(),before:known(row.onHand),after:input.count,unit};
  return {ok:true,row:{...row,onHand:input.count,unit,source:"owner-observation",observedAt:input.count===null?null:input.at,stockAudit:[...audit,entry]}};
 }catch(e){return {ok:false,error:e.message};}
}
export {registerStock,editStock,validateAudit,known};

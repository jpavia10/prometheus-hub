/* Bastion owns planning constraints, Quartermaster owns inventory.
   No stock writes, no procurement, no safety guarantee. */
export const PLAN_KEY="prometheus.bastion.reservePlans",ITEM_KEY="prometheus.bastion.items",STOCK_KEY="prometheus.quartermaster.stock";
const LOCK="prometheus:bastion:reserve-plans:v1",DAY=86400000;
const id=x=>typeof x==="string"&&x.length>0&&x.length<=256;
const quantity=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=1e8;
const unit=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=60;
const stamp=x=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const fail=(error,code="invalid")=>({ok:false,error,code});
function list(raw,label){
 if(raw===null)return [];
 let a;try{a=JSON.parse(raw);}catch{throw Error(label+" could not be read.");}
 if(!Array.isArray(a)||a.some(x=>!x||typeof x!=="object"||Array.isArray(x)||!id(x.id))||new Set(a.map(x=>x.id)).size!==a.length)throw Error(label+" has malformed or duplicate identities.");
 return a;
}
function validPlan(p){
 return p&&id(p.id)&&id(p.itemId)&&id(p.stockId)&&quantity(p.target)&&p.target>0&&unit(p.unit)&&Number.isInteger(p.maxAgeDays)&&p.maxAgeDays>=1&&p.maxAgeDays<=365&&stamp(p.reviewedAt)&&typeof p.archived==="boolean";
}
export function readState(storage){
 try{
  const raw=storage.getItem(PLAN_KEY),itemsRaw=storage.getItem(ITEM_KEY),stockRaw=storage.getItem(STOCK_KEY);
  const plans=list(raw,"Reserve plan"),items=list(itemsRaw,"Bastion items"),stock=list(stockRaw,"Quartermaster stock");
  if(plans.some(p=>!validPlan(p))||new Set(plans.filter(p=>!p.archived).map(p=>p.itemId)).size!==plans.filter(p=>!p.archived).length)throw Error("Reserve requirements need review; no edits allowed.");
  return {ok:true,raw,itemsRaw,stockRaw,plans,items,stock};
 }catch(e){return fail(e.message,"damaged");}
}
export function project(state,now=Date.now()){
 if(!state.ok)return {...state,groups:[],unresolved:[]};
 const groups=new Map(),unresolved=[];
 for(const p of state.plans.filter(p=>!p.archived)){
  const item=state.items.find(x=>x.id===p.itemId),stock=state.stock.find(x=>x.id===p.stockId);
  const row={plan:p,item:item||null,stock:stock||null};
  let reason="";
  if(!item)reason="Original Bastion item missing";
  else if(!stock||stock.archived)reason="Stock missing or archived";
  else if(stock.unit!==p.unit)reason="Units differ or are unknown";
  else if(Object.hasOwn(stock,"procurement"))reason="Journaled stock needs Quartermaster's verified reservation adapter";
  else if(!quantity(stock.onHand))reason="Recorded count unknown";
  else if(stock.source!=="owner-observation"||!stamp(stock.observedAt))reason="Physical observation not verified";
  else if(!Number.isFinite(now)||Date.parse(stock.observedAt)>now||now-Date.parse(stock.observedAt)>p.maxAgeDays*DAY)reason="Physical observation stale or future-dated";
  if(reason){unresolved.push({...row,reason});}
  if(stock&&!stock.archived){
   let g=groups.get(p.stockId);
   if(!g){g={stockId:p.stockId,stock,rows:[],target:0,physical:null,remaining:null,shortfall:null,known:false};groups.set(p.stockId,g);}
   g.rows.push({...row,reason});
  }
 }
 for(const g of groups.values()){
  // If even one mapping is unresolved, do not guess a shared balance.
  if(g.rows.some(r=>r.reason))continue;
  g.target=g.rows.reduce((n,r)=>n+r.plan.target,0);
  if(!quantity(g.target))continue;
  g.physical=g.stock.onHand;g.remaining=Math.max(0,g.physical-g.target);g.shortfall=Math.max(0,g.target-g.physical);g.known=true;
 }
 return {ok:true,groups:[...groups.values()],unresolved};
}
export function propose(state,cmd){
 if(!state.ok)return state;
 try{
  if(!cmd||!id(cmd.id))throw Error("Missing plan identity.");
  const old=state.plans.find(p=>p.id===cmd.id);
  let next;
  if(cmd.kind==="archive"||cmd.kind==="restore"){
   if(!old||JSON.stringify(old)!==cmd.expectedRow)throw Error("Plan changed. Refresh before editing.");
   if(cmd.kind==="restore"&&state.plans.some(p=>p.id!==old.id&&!p.archived&&p.itemId===old.itemId))throw Error("Item already has an active plan.");
   next={...old,archived:cmd.kind==="archive"};
  }else if(cmd.kind==="save"){
   if(!old&&cmd.expectedRow!==undefined)throw Error("Original plan is missing. Refresh before creating a new requirement.");
   if(old&&(JSON.stringify(old)!==cmd.expectedRow||old.archived))throw Error("Plan changed or is archived.");
   const p={id:cmd.id,itemId:cmd.itemId,stockId:cmd.stockId,target:cmd.target,unit:cmd.unit,maxAgeDays:cmd.maxAgeDays,reviewedAt:cmd.reviewedAt,archived:false};
   if(!validPlan(p))throw Error("Enter an exact source, positive target, unit and review interval.");
   if(!state.items.some(r=>r.id===p.itemId))throw Error("Bastion item no longer exists.");
   const stock=state.stock.find(r=>r.id===p.stockId&&!r.archived);
   if(!stock||stock.unit!==p.unit)throw Error("Choose an existing stock row with the exact same recorded unit.");
   if(state.plans.some(r=>r.id!==p.id&&!r.archived&&r.itemId===p.itemId))throw Error("Item already has an active plan.");
   next=p;
  }else throw Error("Unknown plan action.");
  return {ok:true,plans:old?state.plans.map(p=>p.id===old.id?next:p):[...state.plans,next]};
 }catch(e){return fail(e.message);}
}
export function writer(storage,locks){
 return Object.freeze({read:()=>readState(storage),async apply(snapshot,cmd){
  if(!locks||typeof locks.request!=="function")return fail("Exclusive plan writes unavailable. Read-only mode.","lock-unavailable");
  try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
   const s=readState(storage);if(!s.ok)return s;
   if(!snapshot?.ok||s.raw!==snapshot.raw||s.itemsRaw!==snapshot.itemsRaw||s.stockRaw!==snapshot.stockRaw)return fail("Source or plan changed. Refresh and review.","stale");
   const r=propose(s,cmd);if(!r.ok)return r;
   const out=JSON.stringify(r.plans);
   if(storage.getItem(PLAN_KEY)!==s.raw||storage.getItem(ITEM_KEY)!==s.itemsRaw||storage.getItem(STOCK_KEY)!==s.stockRaw)return fail("Source changed before saving. Refresh.","stale");
   try{storage.setItem(PLAN_KEY,out);if(storage.getItem(PLAN_KEY)!==out)return fail("Plan write uncertain. Reload before retrying.","uncertain");}
   catch{return fail("Plan write uncertain. Reload before retrying.","uncertain");}
   return {ok:true,plans:r.plans};
  });}catch{return fail("Plan lock failed. Reload before retrying.","lock-failed");}
 }});
}

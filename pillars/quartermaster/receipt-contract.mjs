/* Quartermaster V4.1 purchase/delivery pilot. Pure owner-stock proposal only.
   Never reads/writes storage, buys goods, mutates stops, or accesses foreign records.
   Whole quantities in explicitly reconciled units; integration must serialize every
   stock writer and save the returned row with verified durable readback. */
function stockCount(n){return Number.isSafeInteger(n)&&n>=0&&n<=100000000;}

function qty(n){return stockCount(n)&&n>0;}

function token(s){return typeof s==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(s);}

function unitName(s){return typeof s==="string"&&/^[a-z][a-z0-9 -]{0,23}$/.test(s);}

function utc(s){return typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().replace(".000","")===s;}

function keys(o,expected){return !!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===expected.length&&expected.every(k=>Object.hasOwn(o,k));}

function canonical(o){if(Array.isArray(o))return "["+o.map(canonical).join(",")+"]";if(o&&typeof o==="object")return "{"+Object.keys(o).sort().map(k=>JSON.stringify(k)+":"+canonical(o[k])).join(",")+"}";return JSON.stringify(o);}

function validateCommand(c){
 if(!keys(c,["id","kind","orderId","quantity","unit","at"]))throw Error("Invalid command envelope.");
 if(!token(c.id)||!token(c.orderId)||!["plan","purchase","receive","return","cancel","reserve","release","consume","consume-reserved"].includes(c.kind)||!unitName(c.unit)||!utc(c.at))throw Error("Invalid command identity, kind, unit or time.");
 if(c.kind==="cancel"?c.quantity!==0:!qty(c.quantity))throw Error("Enter a positive whole quantity (zero only for cancel).");
 return c;
}

function replay(opening,unit,events){
 if(!stockCount(opening)||!unitName(unit)||!Array.isArray(events)||events.length>2000)throw Error("Unrecognized procurement history.");
 let onHand=opening,previousAt="";const orders=new Map(),reservations=new Map(),seen=new Set();
 const reserved=()=>[...reservations.values()].reduce((n,r)=>n+r.remaining,0);
 for(const e of events){
  validateCommand(e);
  if(e.unit!==unit||seen.has(e.id)||e.at<previousAt)throw Error("History has incompatible unit, duplicate operation or reversed time.");
  previousAt=e.at;seen.add(e.id);
  if(e.kind==="reserve"){
   if(orders.has(e.orderId)||reservations.has(e.orderId)||e.quantity>onHand-reserved())throw Error("Reservation exceeds available stock or identity already exists.");
   reservations.set(e.orderId,{id:e.orderId,original:e.quantity,remaining:e.quantity,released:0,consumed:0});continue;
  }
  if(e.kind==="release"||e.kind==="consume-reserved"){
   const r=reservations.get(e.orderId);
   if(!r||e.quantity>r.remaining)throw Error("Movement exceeds remaining reservation.");
   r.remaining-=e.quantity;
   if(e.kind==="release")r.released+=e.quantity;else {r.consumed+=e.quantity;onHand-=e.quantity;}
   continue;
  }
  if(e.kind==="consume"){
   if(orders.has(e.orderId)||reservations.has(e.orderId)||e.quantity>onHand-reserved())throw Error("Consumption exceeds unreserved available stock or identity conflicts.");
   onHand-=e.quantity;continue;
  }
  let o=orders.get(e.orderId);
  if(e.kind==="plan"){
   if(o||reservations.has(e.orderId))throw Error("Order identity already exists.");
   orders.set(e.orderId,{id:e.orderId,planned:e.quantity,purchased:0,received:0,returned:0,cancelled:false});
   continue;
  }
  if(!o)throw Error("No matching order.");
  if(e.kind==="purchase"){
   if(o.cancelled||o.purchased+e.quantity>o.planned)throw Error("Purchase exceeds planned quantity or order is cancelled.");
   o.purchased+=e.quantity;
  }else if(e.kind==="receive"){
   if(o.cancelled||o.received+e.quantity>o.purchased||!stockCount(onHand+e.quantity))throw Error("Receipt exceeds purchased quantity or stock limit.");
   o.received+=e.quantity;onHand+=e.quantity;
  }else if(e.kind==="return"){
   if(e.quantity>o.received-o.returned||e.quantity>onHand-reserved())throw Error("Return exceeds received or unreserved physical stock.");
   o.returned+=e.quantity;onHand-=e.quantity;
  }else if(e.kind==="cancel"){
   if(o.cancelled||o.received===o.planned)throw Error("Order has no cancellable remainder.");
   o.cancelled=true;
  }
 }
 return {onHand,reserved:reserved(),available:onHand-reserved(),reservations:[...reservations.values()],orders:[...orders.values()].map(o=>({...o,stage:o.cancelled?"cancelled remainder":o.received===o.planned?"received":o.received>0?"partial delivery":o.purchased>0?"purchased":"planned"}))};
}

function inspectStock(row){
 if(!row||!token(row.id)||!stockCount(row.onHand))throw Error("Stock count is unknown, fractional or invalid; reconcile it first.");
 const p=row.procurement;
 if(!p||!keys(p,["version","unit","opening","rev","events"])||p.version!==1||!Array.isArray(p.events)||p.rev!==p.events.length)throw Error("Procurement history is absent or unreadable.");
 const projection=replay(p.opening,p.unit,p.events);
 if(row.onHand!==projection.onHand||row.unit!==p.unit)throw Error("Stock changed outside receipt history; reconcile before further receipt or return.");
 return {p,...projection};
}

function initializeStock(row,{unit,confirmedCount,expectedUnchanged}){
 if(!row||!token(row.id)||Object.hasOwn(row,"procurement")||!stockCount(row.onHand)||confirmedCount!==row.onHand||expectedUnchanged!==row.onHand||!unitName(unit)||(row.unit!=null&&row.unit!==unit))return {ok:false,error:"Existing count and unit need explicit reconciliation; no history initialized."};
 return {ok:true,row:{...row,unit,procurement:{version:1,unit,opening:row.onHand,rev:0,events:[]}}};
}

function applyReceipt(row,command,expectedRev){
 try{
  validateCommand(command);const {p}=inspectStock(row);
  const previous=p.events.find(e=>e.id===command.id);
  if(previous){if(canonical(previous)!==canonical(command))throw Error("Operation ID reused with different values.");return {ok:true,replayed:true,row,revision:p.rev};}
  if(!Number.isSafeInteger(expectedRev)||expectedRev!==p.rev)throw Error("Stale stock revision; reopen current record.");
  if(p.events.length>=2000)throw Error("Receipt history is full; export and reconcile before continuing.");
  const event={...command},events=[...p.events,event],next=replay(p.opening,p.unit,events);
  return {ok:true,replayed:false,row:{...row,onHand:next.onHand,procurement:{...p,rev:p.rev+1,events}},revision:p.rev+1,orders:next.orders};
 }catch(e){return {ok:false,error:e.message};}
}

export {initializeStock,inspectStock,applyReceipt};

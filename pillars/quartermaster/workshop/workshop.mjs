import {initializeStock,inspectStock,applyReceipt} from "../receipt-contract.mjs";
import {KEY,createStockWriter} from "../stock-writer.mjs";
const $=id=>document.getElementById(id);
const text=(id,v)=>{$(id).textContent=String(v);};
const initial=()=>JSON.stringify([{id:"demo-mailers",name:"Packing mailers",onHand:8},{id:"demo-tape",name:"Packing tape rolls",onHand:4}].map(row=>initializeStock(row,{unit:"each",confirmedCount:row.onHand,expectedUnchanged:row.onHand}).row));
let raw=initial(),tail=Promise.resolve(),pending=null,last=null,busy=false,serial=0;
const storage={getItem:k=>k===KEY?raw:null,setItem(k,v){if(k!==KEY)throw Error("Unexpected key");raw=v;}};
const locks={request(name,opts,fn){const p=tail.then(fn);tail=p.catch(()=>{});return p;}};
const writer=createStockWriter({storage,locks});
const label={plan:"Plan order",purchase:"Record purchase",receive:"Receive stock",return:"Return stock",cancel:"Cancel remainder",reserve:"Reserve stock",release:"Release reservation",consume:"Consume available stock","consume-reserved":"Consume reserved stock"};
function state(){const snap=writer.read();if(!snap.ok)throw Error(snap.error);const row=snap.rows.find(r=>r.id===$("stock").value);return {snap,row,...inspectStock(row)};}
function node(tag,value,cls){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;}
function render(){
 const {row,p,orders,reserved,available,reservations}=state();text("onhand",row.onHand);text("reserved",reserved);text("available",available);text("revision",p.rev);text("incoming",orders.filter(o=>!o.cancelled).reduce((n,o)=>n+o.purchased-o.received,0));
 const kind=$("kind").value,order=$("order"),old=order.value;
 order.replaceChildren();const standalone=["plan","reserve","consume"].includes(kind),reservationAction=["release","consume-reserved"].includes(kind);const eligible=reservationAction?reservations.filter(r=>r.remaining>0).map(r=>({...r,stage:r.remaining+" remaining"})):orders.filter(o=>kind==="purchase"?!o.cancelled&&o.purchased<o.planned:kind==="receive"?!o.cancelled&&o.received<o.purchased:kind==="return"?o.returned<o.received&&row.onHand>0:kind==="cancel"?!o.cancelled&&o.received!==o.planned:false);
 for(const o of eligible){const e=node("option",o.id+" · "+o.stage);e.value=o.id;order.append(e);}
 if(eligible.some(o=>o.id===old))order.value=old;
 $("order-label").hidden=standalone;order.disabled=standalone||!eligible.length;
 $("qty-label").hidden=kind==="cancel";$("qty").disabled=kind==="cancel";
 $("movement").querySelector("button").disabled=busy||(!standalone&&!eligible.length);
 const list=$("orders");list.replaceChildren();
 if(!orders.length)list.append(node("p","No orders yet. Plan a replenishment to begin.","muted"));
 for(const o of orders){const el=node("div",undefined,"order");el.append(node("b",o.id+" · "+o.stage),node("p","Planned "+o.planned+" · Purchased "+o.purchased+" · Received "+o.received+" · Returned "+o.returned));const track=node("div",undefined,"track"),bar=node("i");bar.style.width=(100*o.received/o.planned)+"%";track.append(bar);el.append(track);list.append(el);}
 const res=$("reservations");res.replaceChildren();if(!reservations.length)res.append(node("p","No reservations recorded.","muted"));for(const r of reservations){const el=node("div",undefined,"order");el.append(node("b",r.id+" · "+r.remaining+" held"),node("p","Originally reserved "+r.original+" · Released "+r.released+" · Consumed "+r.consumed));res.append(el);}
 const events=$("events");events.replaceChildren();if(!p.events.length)events.append(node("p","No movements recorded.","muted"));
 for(const e of [...p.events].reverse()){const el=node("div",undefined,"event");el.append(node("b",label[e.kind]+" · "+e.quantity+" "+e.unit),node("span",e.orderId+" · "+e.at));events.append(el);}
 $("retry").disabled=busy||!last;$("confirm").disabled=busy;$("discard").disabled=busy;$("reset").disabled=busy;$("stock").disabled=busy;$("kind").disabled=busy;order.disabled=busy||standalone||!eligible.length;$("qty").disabled=busy||kind==="cancel";
}
function discard(){pending=null;$("proposal").hidden=true;}
function nextId(prefix){return prefix+"-"+(++serial).toString().padStart(3,"0");}
$("movement").addEventListener("submit",e=>{
 e.preventDefault();if(busy)return;discard();const {snap,row,p}=state();const kind=$("kind").value;
 const command={id:nextId("movement"),kind,orderId:["plan","reserve","consume"].includes(kind)?nextId(kind==="reserve"?"reservation":kind==="consume"?"use":"order"):$("order").value,quantity:kind==="cancel"?0:Number($("qty").value),unit:p.unit,at:new Date().toISOString().replace(/\.\d{3}Z$/,"Z")};
 const result=applyReceipt(row,command,p.rev);if(!result.ok){text("status",result.error);return;}
 pending={kind:"receipt",stockId:row.id,expectedRaw:snap.raw,expectedRev:p.rev,command};
 text("proposal-text",label[kind]+" · "+command.orderId+" · "+command.quantity+" "+p.unit+". Physical count: "+row.onHand+" → "+result.row.onHand+". Available: "+inspectStock(row).available+" → "+inspectStock(result.row).available+". Nothing recorded until Confirm.");
 $("proposal").hidden=false;text("status","Review the proposed movement.");$("confirm").focus();
});
async function commit(intent,retry=false){
 if(busy||!intent)return;busy=true;render();try{const r=await writer.transaction(intent);if(r.ok){last=intent;text("status",r.replayed?"Already recorded. No duplicate stock movement.":"Confirmed. Stock ledger revision "+r.revision+".");discard();}else{text("status",r.error);discard();}}catch(e){text("status","Operation failed. "+e.message);discard();}finally{busy=false;render();}
}
$("confirm").onclick=()=>commit(pending);
$("retry").onclick=()=>commit(last,true);
$("discard").onclick=()=>{discard();text("status","Proposal discarded. Stock unchanged.");$("movement").querySelector("button").focus();};
for(const id of ["stock","kind","order","qty"]){$(id).addEventListener("change",()=>{discard();render();});}
$("qty").addEventListener("input",discard);
$("reset").onclick=()=>{if(busy)return;raw=initial();last=null;serial=0;discard();text("status","Demonstration reset.");render();};
render();

import {PLAN_KEY,ITEM_KEY,STOCK_KEY,writer,project} from "./reserve-core.mjs";
const $=id=>document.getElementById(id);
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
const button=(t,fn)=>{const b=el("button",t);b.type="button";b.onclick=fn;return b;};
let w,s,edit=null,busy=false,uncertain=false;
try{w=writer(localStorage,navigator.locks);}catch{}
const label=(r,fallback)=>String(r?.name||fallback);
const fmt=n=>n===null?"Unknown":Number(n.toFixed(6)).toLocaleString(undefined,{maximumFractionDigits:6});
function status(t){$("form-status").textContent=t;}
function read(){return w?w.read():{ok:false,error:"Local storage unavailable."};}
function options(select,rows,current,empty){
 select.replaceChildren(new Option(empty,""));
 for(const r of rows){const o=new Option(r.label,r.id);select.append(o);}
 if(rows.some(r=>r.id===current))select.value=current;
}
function syncUnit(){const r=s?.stock?.find(x=>x.id===$("stock").value);$("unit").value=typeof r?.unit==="string"?r.unit:"";}
function clear(){
 edit=null;$("plan-form").reset();$("form-title").textContent="Link a reserve requirement";$("unit").value="";render();
}
function metric(t,n){const d=el("div");d.append(el("b",fmt(n)),el("small",t));return d;}
function render(){
 s=read();const gbox=$("groups"),ubox=$("unresolved"),pbox=$("plans");
 gbox.replaceChildren();ubox.replaceChildren();pbox.replaceChildren();
 $("source-status").textContent=s.ok?s.items.length+" existing items · "+s.stock.length+" stock records · "+s.plans.filter(p=>!p.archived).length+" active requirements":s.error;
 const enabled=!!s.ok&&!!navigator.locks&&!busy&&!uncertain;
 $("save").disabled=!enabled;
 if(!s.ok){options($("item"),[],"","Unavailable");options($("stock"),[],"","Unavailable");syncUnit();return;}
 const oldItem=$("item").value,oldStock=$("stock").value;
 options($("item"),s.items.filter(i=>!s.plans.some(p=>!p.archived&&p.itemId===i.id&&p.id!==edit?.id)).map(i=>({id:i.id,label:label(i,"Unnamed item")+" · "+String(i.category||"other")})),oldItem,"Select existing item");
 options($("stock"),s.stock.filter(r=>!r.archived&&typeof r.unit==="string"&&r.unit.trim()).map(r=>({id:r.id,label:label(r,"Unnamed stock")+" · "+r.unit})),oldStock,"Select exact stock row");syncUnit();
 const v=project(s);
 if(!v.groups.length)gbox.append(el("p","No linked reserve requirements. Add an explicit mapping to begin.","muted"));
 for(const g of v.groups){
  const card=el("article",undefined,"group");card.dataset.stock=g.stockId;
  card.append(el("h3",label(g.stock,"Stock row")),el("p","Unit: "+String(g.stock.unit||"unknown")+" · "+g.rows.length+" linked requirement(s)","muted"));
  if(g.known){
   const m=el("div",undefined,"metrics");m.append(metric("Recorded physical",g.physical),metric("Planned reserve",g.target),metric("After plan",g.remaining));card.append(m);
   const meter=el("div",undefined,"meter");meter.setAttribute("role","img");meter.setAttribute("aria-label","Planned reserve "+fmt(g.target)+", remaining "+fmt(g.remaining)+" "+g.stock.unit);
   const left=el("span"),right=el("i");left.style.width=(g.physical?Math.min(g.target/g.physical,1)*100:0)+"%";right.style.flex="1";meter.append(left,right);card.append(meter);
   card.append(el("p",g.shortfall>0?"Planning gap: "+fmt(g.shortfall)+" "+g.stock.unit:"No numerical gap in this plan. Physical readiness is not certified.",g.shortfall>0?"warning":"muted"));
   card.append(el("small","Observed "+g.stock.observedAt+" · planned only, not a stock hold"));
  }else card.append(el("p","Shared balance unknown; resolve the source observations and units before planning.","warning"));
  gbox.append(card);
 }
 for(const r of v.unresolved){const row=el("div",undefined,"row");row.append(el("strong",label(r.item,"Unavailable Bastion item")),el("p",r.reason,"warning"));ubox.append(row);}
 for(const p of s.plans){
  const item=s.items.find(x=>x.id===p.itemId),stock=s.stock.find(x=>x.id===p.stockId),row=el("article",undefined,"row");
  row.dataset.plan=p.id;
  row.append(el("h3",label(item,"Unavailable Bastion item")+(p.archived?" · Archived":"")),el("p","Target "+fmt(p.target)+" "+p.unit+" · "+label(stock,"Missing stock source")),el("small","Category "+String(item?.category||"unknown")+" · Expires "+String(item?.expiry||"not recorded")+" · Source observation "+String(stock?.observedAt||"unknown")));
  const actions=el("div",undefined,"actions");
  if(!p.archived){const b=button("Edit requirement",()=>{edit={...p};$("form-title").textContent="Edit reserve requirement";render();$("item").value=p.itemId;$("stock").value=p.stockId;syncUnit();$("target").value=String(p.target);$("age").value=String(p.maxAgeDays);$("target").focus();});b.disabled=!enabled;actions.append(b);}
  const a=button(p.archived?"Restore":"Archive",()=>save({kind:p.archived?"restore":"archive",id:p.id,expectedRow:JSON.stringify(p)}));a.disabled=!enabled;actions.append(a);row.append(actions);pbox.append(row);
 }
}
async function save(cmd){
 if(busy||uncertain||!w)return;busy=true;$("save").disabled=true;
 const snapshot=s;
 try{const r=await w.apply(snapshot,cmd);if(!r.ok){if(r.code==="uncertain")uncertain=true;status(r.error);return;}status("Requirement saved. No physical inventory changed.");clear();}
 catch(e){status(e.message);}
 finally{busy=false;render();}
}
$("stock").onchange=syncUnit;
$("refresh").onclick=()=>{clear();status("Sources refreshed.");};
$("cancel").onclick=()=>{clear();status("");};
$("plan-form").onsubmit=e=>{e.preventDefault();const id=edit?.id||(typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join(""));save({kind:"save",id,itemId:$("item").value,stockId:$("stock").value,unit:$("unit").value,target:Number($("target").value),maxAgeDays:Number($("age").value),reviewedAt:new Date().toISOString(),expectedRow:edit?JSON.stringify(edit):undefined});};
window.addEventListener("storage",e=>{if([PLAN_KEY,ITEM_KEY,STOCK_KEY,null].includes(e.key)){clear();status("A source changed in another tab. Reopen the editor before saving.");}});
window.addEventListener("pageshow",()=>render());
render();

/* Existing Apollo meal collection, no second journal and no daily-summary writes.
   Plans remain ephemeral until explicit actual portion confirmation. */
(function(root){
"use strict";
const KEY="prometheus.apollo.meals",LOCK="prometheus:apollo:meals:v1";
const fields=["kcal","p","c","f","fib"],num=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1e7;
const text=(v,max)=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=max;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
const fail=(code,error)=>({ok:false,code,error});
const source=(s)=>s&&["manual","reference-food","recipe-draft"].includes(s.kind)&&text(s.label,500)&&((s.kind==="recipe-draft"&&text(s.ref,300))||(s.kind!=="recipe-draft"&&s.ref===null));
const nutrient=v=>v===null||num(v);
function read(storage){
 try{
  const raw=storage.getItem(KEY),rows=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(rows)||rows.some(r=>!r||typeof r!=="object"||Array.isArray(r)||!["string","number"].includes(typeof r.id)||!String(r.id))||new Set(rows.map(r=>String(r.id))).size!==rows.length)throw Error("Malformed or duplicate meal identities.");
  return {ok:true,raw,rows};
 }catch(e){return fail("damaged",e.message);}
}
function item(i){
 if(!i||!text(i.name,500)||!num(i.amount)||i.amount<=0||!text(i.unit,60)||!source(i.source)||!i.nutrition||!fields.every(k=>nutrient(i.nutrition[k])))throw Error("Explicit actual portion, unit and source required; missing nutrients must be unknown.");
 return {name:i.name,amount:i.amount,unit:i.unit,source:{kind:i.source.kind,label:i.source.label,ref:i.source.ref},nutrition:Object.fromEntries(fields.map(k=>[k,i.nutrition[k]]))};
}
function totals(items){
 return Object.fromEntries(fields.map(k=>[k,items.some(i=>!num(i.nutrition[k]))?null:items.reduce((t,i)=>t+i.nutrition[k],0)]));
}
function propose(s,c){
 if(!s.ok)return s;
 try{
  if(!c||c.confirmedActual!==true||!text(c.id,256)||!date(c.date)||!Array.isArray(c.items)||!c.items.length||c.items.length>100)throw Error("Confirm actual consumption and date before saving.");
  const items=c.items.map(item),t=totals(items);
  if(fields.some(k=>t[k]!==null&&!num(t[k])))throw Error("Nutrition total exceeds the supported range.");
  const row={id:c.id,date:c.date,items:items.map(i=>i.name+" ("+i.amount+" "+i.unit+")"),totals:t,actualItems:items,kind:"actual",visibility:"private-local",daySync:"not-added"};
  const old=s.rows.find(r=>String(r.id)===c.id);
  if(old)return JSON.stringify(old)===JSON.stringify(row)?{ok:true,replayed:true,rows:s.rows,row}:fail("conflict","Meal ID already has different content.");
  return {ok:true,rows:[...s.rows,row],row};
 }catch(e){return fail("invalid",e.message);}
}
function summary(rows,day){
 const actual=rows.filter(r=>r.date===day&&r.kind!=="planned"&&r.kind!=="draft"&&!r.archived);
 // Legacy rows are retained as recorded, never retroactively claimed confirmed.
 const confirmed=actual.filter(r=>r.kind==="actual"&&r.daySync==="not-added");
 const legacy=actual.filter(r=>!confirmed.includes(r));
 const out=Object.fromEntries(fields.map(k=>{const known=confirmed.filter(r=>num(r.totals?.[k]));return [k,{known:known.length?known.reduce((a,r)=>a+r.totals[k],0):null,unknown:confirmed.length-known.length}]}));
 return {confirmed:confirmed.length,legacy:legacy.length,totals:out};
}
function writer(storage,locks){
 let held=false;
 return Object.freeze({read:()=>read(storage),async save(snapshot,cmd){
 if(!locks||typeof locks.request!=="function")return fail("lock-unavailable","Exclusive writes unavailable; read-only.");
 try{return await locks.request(LOCK,{mode:"exclusive"},()=>{
  if(held)return fail("uncertain","Previous write uncertain. Reload and inspect.");
  const s=read(storage);if(!s.ok)return s;
  if(!snapshot?.ok||s.raw!==snapshot.raw)return fail("stale","Meal journal changed. Refresh before retrying.");
  const r=propose(s,cmd);if(!r.ok||r.replayed)return r;
  const out=JSON.stringify(r.rows);
  try{if(storage.getItem(KEY)!==s.raw)return fail("stale","Meal journal changed before write.");storage.setItem(KEY,out);if(storage.getItem(KEY)!==out){held=true;return fail("uncertain","Meal write not verified. Reload before retrying.");}}
  catch{held=true;return fail("uncertain","Meal write not verified. Reload before retrying.");}
  return r;
 });}catch{return fail("lock-failed","Exclusive write failed.");}
 }});
}
root.ApolloMealJournal=Object.freeze({KEY,fields,read,propose,summary,writer,totals});
})(globalThis);

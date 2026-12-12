// HUB-GPT-15. Execute the baseline's actual handTo/takeHand, reveal and
// generic reader in a deterministic, synthetic DOM/session-storage harness.
// These are regression tests: failures are expected on the commissioned baseline.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../../kit/kit.js',import.meta.url),'utf8');
const KEY='prometheus.handoff';
function excerpt(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,'test harness: baseline block must exist');return source.slice(a,b);}
function storage(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};}
function handoffs(s){return new Function('sessionStorage','location',excerpt('  function handTo(','  window.PK =')+'return {handTo,takeHand};')(s,{href:''});}
function quick({existing='',disabled=false,special=false}={}){
  const session=storage();const original=JSON.stringify({pillar:'records',text:'Incoming synthetic text'});session.setItem(KEY,original);
  const target={value:existing,disabled,readOnly:false,type:'text',name:'title',closest:()=>null,dispatchEvent:()=>true,focus:()=>{}};
  const start=source.indexOf('/* Universal Quick-Capture Handoff');assert.ok(start>=0);
  const a=source.indexOf('  setTimeout(function () {',start),b=source.lastIndexOf('})();');assert.ok(a>=0&&b>a);
  new Function('setTimeout','body','sessionStorage','pillar','main','tabBtns','secs','window','Event',source.slice(a,b))(
    f=>f(),{hasAttribute:()=>false},session,'records',{querySelector:()=>special?target:null,querySelectorAll:()=>[target]},[],[],{PK:{}},function(){});
  return {value:target.value,pending:session.getItem(KEY),original};
}
test('second handoff cannot silently destroy an outstanding first handoff',()=>{
  const s=storage(),h=handoffs(s);assert.equal(h.handTo('records','receipt',{text:'First synthetic draft'}),true);
  const second=h.handTo('forge','build',{text:'Second synthetic draft'});
  // Either refuse the second operation (with the first still available), or queue both.
  const first=h.takeHand('records','receipt');assert.equal(first?.text,'First synthetic draft','first handoff was lost');
  if(second)assert.equal(h.takeHand('forge','build')?.text,'Second synthetic draft');
});
test('quick capture cannot consume a handoff into disabled preferred input',()=>{
  const q=quick({disabled:true,special:true});assert.equal(q.pending,q.original,'handoff must remain pending if no eligible input exists');assert.equal(q.value,'');
});
test('quick capture cannot silently overwrite a pre-existing unsaved input',()=>{
  const q=quick({existing:'Existing synthetic draft'});assert.equal(q.value,'Existing synthetic draft','existing draft overwritten');assert.equal(q.pending,q.original,'incoming draft must remain available');
});
test('reveal opens closed details containing the destination record',()=>{
  const body={};const details={tagName:'DETAILS',nodeName:'DETAILS',open:false,hidden:false,parentElement:body};
  const node={parentElement:details,id:'target',isConnected:true,classList:{add(){},remove(){},contains(){return false;}},scrollIntoView(){}};
  const win={PK:{},addEventListener(){},removeEventListener(){}};
  new Function('window','document','made','MutationObserver','setTimeout',excerpt('  if (window.PK) window.PK.reveal =','  function show(i, byHand)'))(
    win,{body,querySelector:()=>null},null,function(){this.observe=()=>{};this.disconnect=()=>{};},()=>{});
  assert.equal(win.PK.reveal(node),true);assert.equal(details.open,true,'destination remains hidden in a closed details element');
});

import {openKnowledge} from '../../js/knowledge-api.mjs';
import {weave} from './weave.mjs';

const K=openKnowledge({vault:window.ATHENAEUM_IDEAS,curated:window.ATHENAEUM_CURATED,history:window.PK_HISTORY.entries,research:window.ATHENAEUM_REALWORLD});
const questions=K.questions();
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), dialog=document.querySelector('dialog');
const initial={ref:questions.find(q=>q.title==='What else could existing infrastructure do?')?.id||questions[0].id};
let options=[],index=0,state;
function move(to){
 history.replaceState({...state,index},'');
 history.pushState({...to,depth:(state.depth||0)+1},'');
 render(history.state,true);
}
function para(text){const p=document.createElement('p');p.textContent=text;return p;}
function label(...parts){return parts.filter(Boolean).join(' · ');}
function route(id,title,status,reason){return {id,title,status,reason,to:{ref:id}};}
function choose(i){
 index=Math.max(0,Math.min(options.length-1,i));const o=options[index];
 $('pick').value=index;$('pick').setAttribute('aria-valuetext',o?.title||'No threads');
 $('prev').disabled=index===0;$('next').disabled=index>=options.length-1;
 $('count').textContent=o?'Thread '+(index+1)+' of '+options.length:'No threads';
 $('status').textContent=o?.status||'';$('choice').textContent=o?.title||'Nothing found';
 $('reason').textContent=o?.reason||'Try a shorter phrase, or return to the questions.';
 $('follow').hidden=!o;$('pick').disabled=options.length<2;
 weave(canvas,options.map(x=>x.id),index);
}
function notesFor(node){
 const r=node.record,box=$('notes');box.append(para(node.id));
 for(const key of ['why','next','source','by','check','priorArt','feasibilityWhy','lever'])if(typeof r[key]==='string')box.append(para(key+' · '+r[key]));
 for(const s of [...(r.sources||[]),...(r.realWorld||[])]){box.append(para(label(s.name||s.cite,s.note,s.url)));}
}
function render(s,focus=false){
 state=s||initial;options=[];let title,kind,body='';
 $('notes').replaceChildren();$('source').open=false;$('source').hidden=true;
 if(state.all){
  title='Which question stays with you?';kind='Question collection';
  options=questions.map(q=>route(q.id,q.title,label(q.kind,q.provenance?.actor),q.routes.length+' routes in the example collection.'));
 }else if(state.query){
  kind='Archive search';title=state.query;
  options=K.search(state.query,{limit:80,include:['inquiry','vault','curated','research','history']}).map(h=>{
   const m=h.matches[0];return route(h.id,h.title,label(K.get(h.id)?.collection,m.status,m.provenance?.actor),m.reason);
  });
 }else{
  const node=K.get(state.ref);if(!node){render({all:true});return;}
  title=node.title;kind=node.collection;const r=node.record;
  $('source').hidden=false;notesFor(node);
  const q=questions.find(q=>q.id===node.id);
  if(q){
   kind=label('Editorial question',q.provenance?.actor);body='Move across the weave to compare the routes. Follow the one that interests you.';
   options=q.routes.filter(r=>r.status!=='rejected').map(r=>route(r.id,r.title,label(r.type,r.status,r.provenance?.actor),r.reason));
  }else{
   const versions=K.versions(node.id);const origin=versions[0];
   kind=label(node.collection,r.origin==='ai'?'Proposed by AI':'',origin?.actor||((origin)?'Author unrecorded':''),origin?.source);
   body=origin?.text||r.priorArt||r.text||r.description||'';
   if(versions.length>1){
    const box=$('notes');for(const v of versions.slice(1))box.append(para(label(v.type,v.date,v.actor||'Author unrecorded',v.source,v.supersedes&&'Replaces '+v.supersedes)+' — '+v.text));
   }
   const connectionOptions=K.connections(node.id).map(({other,relation:e})=>route(other,K.get(other).title,label(e.type,e.status,e.provenance?.actor),e.reason||e.provenance?.basis));
   const moments=versions.slice(1).map((v,i)=>({id:node.id+'@'+i,title:v.type==='position-change'?'Recorded change of position':'Refinement '+(i+1),status:label(v.date,v.actor||'Author unrecorded'),reason:v.text,to:{ref:node.id,moment:i+1}}));
   options=[...moments,...connectionOptions];
   if(origin)for(const x of K.related(node.id,{limit:6}))options.push(route(x.id,x.title,'Suggested · vocabulary overlap',label(x.reason,...x.sharedTags,...x.sharedTerms)));
   if(state.moment&&versions[state.moment]){
    const v=versions[state.moment];kind=label(v.type,v.date,v.actor||'Author unrecorded');body=v.text;
    $('notes').prepend(para('Origin · '+(origin.actor||'Author unrecorded')+' — '+origin.text));options=options.filter(o=>o.to.moment!==state.moment);
   }
   if(node.collection==='history'){
    const year=Number(String(r.date).match(/^-?\d+/)?.[0]);
    if(Number.isInteger(year))for(const e of K.historyFor({regions:r.regions||[],from:Math.max(-9999,year-10),to:Math.min(9999,year+10),limit:12}).filter(x=>x.ref!==node.id))options.push(route(e.ref,e.title,'Context only · '+e.date,e.reason+'; participation is not established.'));
   }
   for(const tag of (r.tags||r.themes||[]).slice(0,4))options.push({id:'search:'+tag,title:'Explore “'+tag+'”',status:'Search the shared archive',reason:'Look for this recorded term in ideas, research and world history.',to:{query:tag}});
  }
 }
 $('title').textContent=title;$('body').textContent=body;$('kind').textContent=kind;$('back').disabled=!state.depth;
 $('pick').max=Math.max(1,options.length-1);choose(state.index||0);
 if(focus){$('title').focus({preventScroll:true});window.scrollTo(0,0);}
}
$('pick').oninput=e=>choose(Number(e.target.value));$('prev').onclick=()=>choose(index-1);$('next').onclick=()=>choose(index+1);
$('follow').onclick=()=>{if(options[index])move(options[index].to);};$('back').onclick=()=>history.back();$('home').onclick=()=>move({all:true});
$('find').onclick=()=>{dialog.showModal();$('query').focus();};$('cancel').onclick=()=>dialog.close();
dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const q=$('query').value.trim();dialog.close();move(q?{query:q}:{all:true});};
window.onpopstate=e=>render(e.state||initial,true);
new ResizeObserver(()=>weave(canvas,options.map(x=>x.id),index)).observe(canvas);
render(history.state||initial);

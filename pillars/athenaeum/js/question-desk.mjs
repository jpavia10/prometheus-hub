// The native desk is a reader of openKnowledge. Editors keep ownership of writes.
// Borrow the existing bounded relationship search from Common Threads.
import {weave} from "../lab/astra/weave.mjs";
import { routesBetween } from "../lab/astra/paths.mjs";

export function reading(K,ref,locator=null) {
  const node=K.get(ref);
  if(!node||!["idea","curated"].includes(node.collection))return null;
  const versions=K.versions(ref);
  const index=locator==null?0:versions.findIndex(v=>v.locator===locator);
  const moment=versions[index]&&K.moment(versions[index].locator);
  return moment?{node,versions,index,moment}:null;
}
export function pathsFor(K,q) {
  return (q?.routes||[]).filter(r=>r.status!=="rejected"&&K.get(r.id))
    .map(r=>({...r,key:r.relation}));
}
export function compare(K,a,b,proposals=true) {
  if(a===b)return {same:true,paths:[],limited:false};
  return routesBetween(K,a,b,{proposals});
}
const plain=(x,fallback="")=>typeof x==="string"&&x.trim()?x:fallback;
/* V4.2 (FX-20261216-CLAUDE-JOURNEYS, DELIVERY item 3): an investigation resumes. The question, the reading, the pin and
   the clippings with their notes are saved on this device under DESK_KEY, only while Prometheus is unlocked, and read
   back only then. A saved clipping keeps its source's locator and its exact words; restore() says when the source is
   gone or its words no longer contain the clipping, and never rewrites either. */
export const DESK_KEY="prometheus.athenaeum.desk";
const SAVED=["question","term","route","locator","pin","proposals","screen"];
export function snapshot(state,slips){
  const out={v:1,savedAt:new Date().toISOString()};
  for(const k of SAVED)if(state[k]!==undefined&&state[k]!==null)out[k]=state[k];
  out.slips=slips.map(({id,ref,title,meta,locator,quote,note,at})=>({id,ref,title,meta,locator,quote,note,at}));
  if(Array.isArray(state.pair)&&state.pair.length===2)out.pair=state.pair.slice();
  return out;
}
/* restore(raw, K) -> { state, slips } from a saved string, or null when it can't be read. Unknown keys are ignored. */
export function restore(raw,K){
  let d;try{d=JSON.parse(raw);}catch{return null;}
  if(!d||d.v!==1||typeof d!=="object")return null;
  const str=(x,max=400)=>typeof x==="string"&&x.length<=max?x:null;
  const state={};
  for(const k of ["question","term","route","locator","screen"]){const v=str(d[k],2000);if(v!==null)state[k]=v;}
  if(typeof d.proposals==="boolean")state.proposals=d.proposals;
  if(d.pin&&str(d.pin.ref)&&str(d.pin.locator)&&K.moment(d.pin.locator))state.pin={ref:d.pin.ref,locator:d.pin.locator};
  if(state.locator&&!K.moment(state.locator))delete state.locator;
  if(!["paths","reading"].includes(state.screen))delete state.screen;
  const slips=[];
  for(const x of Array.isArray(d.slips)?d.slips.slice(0,200):[]){
    if(!x||!str(x.id,80)||!str(x.locator,600)||!str(x.quote,20000)||!str(x.title,600))continue;
    if(slips.some(s=>s.id===x.id))continue;
    const m=K.moment(x.locator),text=m&&plain(m.text);
    slips.push({id:x.id,ref:str(x.ref,400)||(m&&x.locator.split("#")[0])||"",title:x.title,meta:str(x.meta,600)||"",locator:x.locator,quote:x.quote,
      note:str(x.note,20000)||"",at:str(x.at,40)||"",state:!m?"gone":text&&text.includes(x.quote)?"ok":"changed"});
  }
  const pair=Array.isArray(d.pair)?d.pair.filter(id=>slips.some(s=>s.id===id)):[];
  state.pair=pair.length===2?pair:[];
  return {state,slips};
}
/* the words of a clipping inside its source, for highlighting in context: [before, quote, after] or null */
export function inContext(K,slip){
  const m=K.moment(slip.locator),text=m&&plain(m.text);
  if(!text)return null;
  const i=text.indexOf(slip.quote);
  return i<0?null:[text.slice(0,i),slip.quote,text.slice(i+slip.quote.length)];
}
const versionName=(v,i)=>i===0?"Original":(v.type==="position-change"?"Changed position ":"Refinement ")+i;
const focus=el=>el?.focus({preventScroll:true});
const init=()=>({question:null,term:"",cursor:null,route:null,locator:null,pin:null,paired:false,
  proposals:true,scroll:0,screen:"paths",pair:[],passages:false,context:null});

export function createDesk({root,h,knowledge,go,permitted,storage=globalThis.localStorage}) {
  let state=init(),K,questions,rows,selected,input,heading,list,reader,hint,pager,subject,timer,saveTimer,loaded=false;
  /* saved only while unlocked, and a failed write never stops reading */
  const save=(now)=>{
    clearTimeout(saveTimer);
    const run=()=>{saveTimer=0;if(!permitted()||!storage)return;try{storage.setItem(DESK_KEY,JSON.stringify(snapshot(state,slips)));}catch{/* reading goes on */}};
    if(now)run();else saveTimer=setTimeout(run,250);
  };
  /* leaving or reloading the page keeps the last change */
  if(typeof addEventListener==="function"){
    addEventListener("pagehide",()=>{if(saveTimer&&!root.hidden){clearTimeout(saveTimer);saveTimer=0;save(true);}});
    addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&saveTimer&&!root.hidden){clearTimeout(saveTimer);saveTimer=0;save(true);}});
  }
  const wide=matchMedia("(min-width:950px)");
  const button=(label,run,cls="")=>h("button"+cls,{type:"button",onclick:()=>{if(permitted())run();}},label);
  const caption=label=>h("small",null,label);
  const title=name=>h("h2",{tabindex:"-1"},name);
  const screen=next=>{
    state.screen=root.dataset.screen=next;
    list.parentElement.inert=!wide.matches&&next!=="paths";
    reader.inert=!wide.matches&&next==="paths";
  };
  wide.addEventListener("change",()=>{if(list&&!root.hidden)screen(state.screen);});
  function mark(){
    const loom=root.querySelector(".qd-weave");
    if(!loom||!rows?.length||loom.clientWidth<1||loom.clientHeight<1)return;
    try{weave(loom,rows.map(r=>r.id),rows.indexOf(selected));}catch{/* Reading works without canvas. */}
  }
  const observe=new ResizeObserver(mark);
  function back(){
    if(state.passages){state.passages=false;paint();focus(reader.querySelector(".qd-pairbtn")||reader.querySelector("h2"));save();return;}
    if(state.paired){
      state.paired=false;paint();focus(reader.querySelector(".qd-compare"));return;
    }
    screen("paths");list.scrollTop=state.scroll;
    focus(list.querySelector('[aria-current="true"]')||input);
    save();
  }
  function choose(row,manual=true){
    if(!row)return;
    if(state.route!==row.key){state.locator=null;state.paired=false;state.context=null;}
    if(manual){
      state.scroll=list.scrollTop;state.paired=false;
      screen("reading");
    }
    state.route=row.key;selected=row;mark();
    Array.from(list.children).forEach((b,i)=>b.setAttribute("aria-current",String(rows[i].key===row.key)));
    paint();
    if(manual)focus(reader.querySelector("h2"));
  }
  function browse(reset=false){
    if(!permitted()||root.hidden)return;
    const q=questions.find(q=>q.id===state.question);
    const term=state.term.trim();
    pager.replaceChildren();
    if(term){
      let result;
      try{result=K.searchPage(term,{limit:20,cursor:state.cursor});}
      catch{state.cursor=null;result=K.searchPage(term,{limit:20});}
      rows=result.hits.map(hit=>{
        const match=hit.matches?.find(m=>m.kind==="inquiry-route")||hit.matches?.[0];
        return {id:hit.id,key:hit.id,title:hit.title,status:K.get(hit.id).collection==="idea"?"Vault":"Curated",
          reason:plain(match?.reason,match?.kind==="inquiry-route"?"Found through a question.":"Matched the local catalog.")};
      });
      heading.textContent=result.total===1?"One matching idea":result.total+" matching ideas";
      const turn=cursor=>{state.cursor=cursor;browse(true);focus(list.firstElementChild);};
      if(state.cursor)pager.append(button("First results",()=>turn(null)));
      if(result.nextCursor)pager.append(button("More results",()=>turn(result.nextCursor)));
    }else{
      heading.textContent=q?.title||"Search your collection";
      rows=pathsFor(K,q);
    }
    hint.textContent=rows.length?(term?"Search results":"Reading paths")+" · "+rows.length:"Nothing found. Try another question or phrase.";
    root.querySelector(".qd-weave").hidden=!rows.length;
    list.replaceChildren(...rows.map((row,i)=>button([
      caption(String(i+1).padStart(2,"0")+"   /   "+row.status),h("span",null,row.title)
    ],()=>choose(row),".qd-route")));
    if(reset){state.route=null;state.scroll=0;state.locator=null;state.paired=false;screen("paths");}
    list.scrollTop=state.scroll;
    const next=rows.find(r=>r.key===state.route)||rows[0];
    if(next)choose(next,false);
    else{selected=null;screen("paths");reader.replaceChildren(title("A blank page"),button("Write an idea",()=>go("new")));}
  }
  const slips=[];
  const slipId=()=>"s"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  function notebook(){
    const shelf=h("section.qd-scraps",{"aria-label":"Reading notes"});
    if(!slips.length)return shelf;
    state.pair=state.pair.filter(id=>slips.some(s=>s.id===id));
    const downloadNotes=()=>{
      const text=slips.map(s=>[s.title,s.meta,s.locator,"",s.quote,"","My notes",s.note].join("\n")).join("\n\n————————\n\n");
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
      link.download="Athenaeum-reading-notes.txt";link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    const two=state.pair.length===2;
    shelf.append(h("h3",null,"Reading notes"),h("div.qd-clipbar",null,
      button("Save notes to file",downloadNotes,".qd-accent.qd-save"),
      two?button("Compare the two passages",()=>{state.passages=true;paint();focus(reader.querySelector("h2"));save();},".qd-accent.qd-pairbtn"):null,
      caption(two?"Two passages chosen.":slips.length>1?"Choose two clippings to compare them side by side.":"Kept on this device with this investigation while Prometheus is unlocked; it reopens where you left it.")));
    for(const slip of slips){
      const note=h("textarea",{"aria-label":"Note on "+slip.title,placeholder:"What connects this passage to your question?"});
      note.value=slip.note;
      note.oninput=()=>{if(permitted()){slip.note=note.value;save();}};
      const chosen=state.pair.includes(slip.id);
      const pick=button(chosen?"Chosen to compare":"Compare",()=>{
        state.pair=chosen?state.pair.filter(id=>id!==slip.id):state.pair.concat(slip.id).slice(-2);
        const next=notebook();reader.querySelector(".qd-scraps").replaceWith(next);
        focus(next.querySelector(`[data-slip="${slip.id}"] .qd-pick`));save();
      },".qd-pick");
      pick.setAttribute("aria-pressed",String(chosen));
      shelf.append(h("section.qd-slip",{"data-slip":slip.id},caption(slip.title),h("blockquote",null,slip.quote),
        slip.state&&slip.state!=="ok"?h("p.qd-warn",null,slip.state==="gone"?"Its source is no longer in your collection. The clipping keeps its words.":"Its source's words have changed since this was clipped. The clipping keeps the words it had."):null,
        h("p",null,slip.meta),caption(slip.locator),note,h("div.qd-clipbar",null,
          slip.state!=="gone"?button("Open in context",()=>openInContext(slip),".qd-ctx"):null,pick,
          button("Remove clipping",()=>{
            if(slip.note&&!confirm("Remove this clipping and its note?"))return;
            slips.splice(slips.indexOf(slip),1);state.pair=state.pair.filter(id=>id!==slip.id);shelf.replaceWith(notebook());save();
          }))));
    }
    return shelf;
  }
  function page({node,moment,versions,index},slot){
    const select=h("select",{"aria-label":slot==="held"?"Pinned version":"Reading version"},
      ...versions.map((v,i)=>h("option",{value:String(i)},versionName(v,i)+(v.date?" · "+v.date:""))));
    select.selectedIndex=index;
    select.onchange=()=>{
      if(!permitted())return;
      const value=versions[select.selectedIndex].locator;
      if(slot==="held")state.pin.locator=value;else state.locator=value;
      paint();focus(reader.querySelector("."+slot+" select"));
    };
    const meta=[moment.actor||"Author unrecorded",moment.date||"Undated",plain(moment.source)].filter(Boolean);
    const tag=slot==="held"?"Pinned reading":node.collection==="idea"?"From your vault":"Curated reading";
    const paper=h("article.qd-page."+slot,null,caption(tag),title(node.title),
      versions.length>1?select:caption("Original"),
      contextBody(moment,slot),
      h("p.qd-credit",null,meta.join(" · ")),moment.supersedes?h("p",null,"Supersedes "+moment.supersedes):null);
    const evidence=h("details",null,h("summary",null,"Source and reference"),h("code",null,moment.locator),
      h("p",null,plain(moment.source,"No source was recorded for this version.")));
    for(const {other,relation} of K.connections(node.id)){
      if(relation.type!=="prior-art"||relation.status==="rejected")continue;
      const source=K.get(other);if(!source)continue;
      evidence.append(h("h3",null,source.title),h("p",null,plain(source.record.priorArt,relation.reason)),caption("Prior art · "+relation.status));
    }
    if(!moment.example&&plain(moment.text)){
      const body=paper.querySelector(".qd-body"),status=caption("Select text for an excerpt, or clip the whole passage.");
      let excerpt="";
      const selectPassage=()=>{
        const selection=getSelection();
        if(selection?.rangeCount&&body.contains(selection.anchorNode)&&body.contains(selection.focusNode))
          excerpt=selection.toString();
      };
      body.addEventListener("pointerup",selectPassage);
      const clip=button("Clip passage",()=>{
        selectPassage();
        const quote=excerpt.trim()&&moment.text.includes(excerpt)?excerpt:moment.text;
        const locator=moment.locator;
        if(!slips.some(s=>s.locator===locator&&s.quote===quote))
          slips.push({id:slipId(),ref:node.id,title:node.title,meta:meta.join(" · "),locator,quote,note:"",at:new Date().toISOString(),state:"ok"});
        save();
        const shelf=notebook();
        reader.querySelector(".qd-scraps").replaceWith(shelf);
        const i=slips.findIndex(s=>s.locator===locator&&s.quote===quote);
        const target=shelf.querySelectorAll("textarea")[i];
        target.focus({preventScroll:true});target.scrollIntoView({block:"center"});
        excerpt="";
      },".qd-clip");
      clip.addEventListener("pointerdown",selectPassage);
      paper.append(h("div.qd-clipbar",null,clip,status));
    }
    paper.append(evidence);
    return paper;
  }
  /* the page's words, with the clipping that opened it marked where it stands */
  function contextBody(moment,slot){
    if(moment.example)return h("p.qd-body",null,"This version has only a sample index entry.");
    const c=slot==="current"&&state.context&&state.context.locator===moment.locator?inContext(K,state.context):null;
    if(!c)return h("p.qd-body",null,plain(moment.text,"No text was recorded for this version."));
    return h("p.qd-body",null,c[0],h("mark.qd-here",{tabindex:"-1"},c[1]),c[2]);
  }
  function openInContext(slip){
    if(!K.moment(slip.locator)){paint();return;}
    const node=K.get(slip.ref)||K.get(slip.locator.split("#")[0]);
    if(!node)return;
    state.passages=false;state.paired=false;state.context={locator:slip.locator,quote:slip.quote};
    const row=(rows||[]).find(r=>r.id===node.id);
    selected=row||{id:node.id,key:node.id,title:node.title,status:node.collection==="idea"?"Vault":"Curated",reason:"Opened from your reading notes."};
    state.route=selected.key;state.locator=slip.locator;
    if(list)Array.from(list.children).forEach((b,i)=>b.setAttribute("aria-current",String(!!rows[i]&&rows[i].key===selected.key)));
    screen("reading");paint();save();
    const here=reader.querySelector(".qd-here");
    if(here){here.scrollIntoView({block:"center"});focus(here);}
  }
  /* two clipped passages side by side, each with its citation and the way into its source */
  function passages(){
    const pair=state.pair.map(id=>slips.find(s=>s.id===id)).filter(Boolean);
    if(pair.length!==2){state.passages=false;return null;}
    const side=(s,i)=>h("article.qd-page.qd-passage",{"data-slip":s.id},caption((i?"Second":"First")+" passage · "+s.title),
      h("blockquote.qd-body",null,s.quote),
      s.state!=="ok"?h("p.qd-warn",null,s.state==="gone"?"Its source is no longer in your collection.":"Its source has changed since it was clipped."):null,
      h("p.qd-credit",null,s.meta),h("details",null,h("summary",null,"Source and reference"),h("code",null,s.locator)),
      s.note?h("p.qd-note",null,s.note):null,
      s.state!=="gone"?button("Open in context",()=>openInContext(s),".qd-ctx"):null);
    const rel=pair[0].ref&&pair[1].ref&&K.get(pair[0].ref)&&K.get(pair[1].ref)?relationship(pair[0].ref,pair[1].ref):h("aside.qd-why",null,h("p",null,"One of these sources is no longer in your collection, so no path between them can be drawn."));
    return [h("nav.qd-actions",{"aria-label":"Comparison tools"},button("Return to reading",back,".qd-back"),
      button("Swap sides",()=>{state.pair.reverse();paint();save();})),h("h2",{tabindex:"-1",class:"qd-sr"},"Two passages compared"),
      h("div.qd-pages",null,...pair.map(side)),rel];
  }
  function relationship(a,b){
    const result=compare(K,a,b,state.proposals);
    if(result.same)return h("aside.qd-why",null,h("h3",null,"One idea, two moments"),"Compare the dates, authors and exact wording of each entry.");
    const toggle=button(state.proposals?"Hide proposals":"Include proposals",()=>{
      state.proposals=!state.proposals;paint();focus(reader.querySelector(".qd-why button"));
    });
    const edges=h("aside.qd-why",null,h("h3",null,"How these readings connect"),toggle);
    if(!result.paths.length)edges.append(h("p",null,"No path found within five steps under this filter."));
    const first=result.paths[0];
    if(first)edges.append(h("ol.qd-path",null,...first.steps.map((step,i)=>{
      const r=step.relation,from=K.get(first.ids[i]).title,to=K.get(step.other).title;
      return h("li",null,h("b",null,from+(step.direction==="incoming"?" ← ":" → ")+to),
        caption([r.type,step.direction,r.status,r.provenance?.actor].filter(Boolean).join(" · ")),
        h("p",null,plain(r.reason,plain(r.provenance?.basis,"No explanation recorded."))));
    })));
    if(result.limited)edges.append(caption("Exploration limit reached. Other paths may exist."));
    return edges;
  }
  function paint(){
    if(!permitted())return;
    if(state.passages){const p=passages();if(p){reader.replaceChildren(...p,notebook());reader.scrollTop=0;save();return;}}
    if(!selected)return;
    const active=reading(K,selected.id,state.locator);
    if(!active){reader.replaceChildren(title("Reading unavailable"),button("Back to paths",back));return;}
    state.locator=active.moment.locator;
    const pin=state.pin&&reading(K,state.pin.ref,state.pin.locator);
    if(!pin){state.pin=null;state.paired=false;}
    const bar=h("nav.qd-actions",{"aria-label":"Reading tools"},button(state.paired?"Return to reading":"Back to paths",back,".qd-back"));
    if(pin){
      if(!state.paired&&pin.moment.locator!==state.locator)
        bar.append(button("Compare",()=>{state.paired=true;paint();focus(reader.querySelector("h2"));},".qd-accent.qd-compare"));
      bar.append(button("Release pin",()=>{state.pin=null;state.paired=false;paint();focus(reader.querySelector(".qd-pin"));},".qd-release"));
    }else bar.append(button("Pin version",()=>{state.pin={ref:active.node.id,locator:state.locator};paint();focus(reader.querySelector(".qd-release"));},".qd-pin"));
    if(!state.paired&&active.node.collection==="idea"&&!active.node.record.archived){
      bar.append(button("Open editor",()=>go("idea/"+encodeURIComponent(active.node.sourceId)),".qd-editor"));
    }
    const pages=h("div.qd-pages",null);
    if(state.paired)pages.append(page(pin,"held"));
    pages.append(page(active,"current"));
    const reason=h("aside.qd-why",null,caption([selected.status,selected.type,selected.provenance?.actor].filter(Boolean).join(" · ")),
      h("h3",null,state.term.trim()?"Why it surfaced":"Why this path matters"),h("p",null,plain(selected.reason,"No explanation recorded.")));
    if(pin&&!state.paired)bar.append(h("span.qd-label",null,"Pinned · "+pin.node.title+" · "+versionName(pin.moment,pin.index)));
    reader.replaceChildren(bar,pages,state.paired?relationship(pin.node.id,active.node.id):reason,notebook());
    reader.scrollTop=0;
    save();
  }
  function show(){
    if(!permitted())return;
    K=knowledge();if(!K)throw Error("Knowledge catalog unavailable");
    questions=K.questions().filter(q=>q.routes.some(r=>r.status!=="rejected"));
    if(!loaded){
      loaded=true;
      let raw=null;try{raw=storage&&storage.getItem(DESK_KEY);}catch{raw=null;}
      const r=raw?restore(raw,K):null;
      if(r){Object.assign(state,r.state);slips.splice(0,slips.length,...r.slips);
        if(state.question&&!questions.some(q=>q.id===state.question))state.question=null;}
    }
    if(!questions.some(q=>q.id===state.question)){
      // Prefer a useful first reading without changing canonical route order.
      const first=questions.find(q=>{
        const paths=pathsFor(K,q);if(paths.length<3)return false;
        const m=K.versions(paths[0].id)[0];return m&&!m.example&&plain(m.text).length>70;
      });
      state.question=(first||questions[0])?.id;
    }
    subject=h("select",{"aria-label":"Choose a question"},h("option",{value:"",disabled:true},"Browse "+questions.length+" questions"),...questions.map((q,i)=>h("option",{value:String(i)},q.title)));
    const updateSubject=()=>{
      subject.selectedIndex=0;
      subject.options[0].text="Browse "+questions.length+" questions";
    };
    updateSubject();
    input=h("input",{type:"search",autocomplete:"off",maxlength:"180",placeholder:"Find an idea or phrase","aria-label":"Search ideas"});
    input.value=state.term;
    subject.onchange=()=>{
      clearTimeout(timer);state.question=questions[Number(subject.value)]?.id;updateSubject();input.value="";state.term="";state.cursor=null;browse(true);
    };
    input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{state.term=input.value;state.cursor=null;browse(true);},160);};
    heading=h("h1");list=h("div.qd-list",{"aria-label":"Reading paths",role:"group"});
    hint=h("p.qd-status",{role:"status"});pager=h("nav.qd-pager",{"aria-label":"Search pages"});
    reader=h("section.qd-reader",{"aria-label":"Reading"});
    const loom=h("canvas.qd-weave",{"aria-hidden":"true"});
    observe.disconnect();observe.observe(loom);
    root.replaceChildren(h("header.qd-top",null,button("← Library",()=>go("library")),
      h("strong",null,"The question desk"),button("New idea",()=>go("new"),".qd-accent")),
      h("div.qd-layout",null,h("section.qd-catalog",null,subject,heading,loom,input,hint,list,pager),reader));
    root.hidden=false;screen(state.screen);browse();
    focus(state.screen==="reading"?reader.querySelector("h2"):subject);
  }
  function hide(clear=false){
    clearTimeout(timer);save(true);clearTimeout(saveTimer);observe.disconnect();root.hidden=true;root.replaceChildren();
    if(clear){state=init();slips.length=0;loaded=false;}   /* locking clears this page; the saved investigation stays for the next unlock */
    K=questions=rows=selected=list=reader=hint=pager=input=subject=heading=null;
  }
  return {show,hide,escape:()=>{if(state.paired||state.screen==="reading")back();else go("library");}};
}

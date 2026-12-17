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
const versionName=(v,i)=>i===0?"Original":(v.type==="position-change"?"Changed position ":"Refinement ")+i;
const focus=el=>el?.focus({preventScroll:true});
const init=()=>({question:null,term:"",cursor:null,route:null,locator:null,pin:null,paired:false,
  proposals:true,scroll:0,screen:"paths"});

export function createDesk({root,h,knowledge,go,permitted}) {
  let state=init(),K,questions,rows,selected,input,heading,list,reader,hint,pager,subject,timer;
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
    if(state.paired){
      state.paired=false;paint();focus(reader.querySelector(".qd-compare"));return;
    }
    screen("paths");list.scrollTop=state.scroll;
    focus(list.querySelector('[aria-current="true"]')||input);
  }
  function choose(row,manual=true){
    if(!row)return;
    if(state.route!==row.key){state.locator=null;state.paired=false;}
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
  function notebook(){
    const shelf=h("section.qd-scraps",{"aria-label":"Reading notes"});
    if(!slips.length)return shelf;
    const downloadNotes=()=>{
      const text=slips.map(s=>[s.title,s.meta,s.locator,"",s.quote,"","My notes",s.note].join("\n")).join("\n\n————————\n\n");
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
      link.download="Athenaeum-reading-notes.txt";link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    shelf.append(h("h3",null,"Reading notes"),h("div.qd-clipbar",null,
      button("Save notes to file",downloadNotes,".qd-accent.qd-save"),
      caption("Kept in this page until you lock, leave or reload. Save a copy to keep them.")));
    for(const slip of slips){
      const note=h("textarea",{"aria-label":"Note on "+slip.title,placeholder:"What connects this passage to your question?"});
      note.value=slip.note;
      note.oninput=()=>{if(permitted())slip.note=note.value;};
      shelf.append(h("section.qd-slip",null,caption(slip.title),h("blockquote",null,slip.quote),
        h("p",null,slip.meta),caption(slip.locator),note,button("Remove clipping",()=>{
          if(slip.note&&!confirm("Remove this clipping and its note from this page?"))return;
          slips.splice(slips.indexOf(slip),1);shelf.replaceWith(notebook());
        })));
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
      h("p.qd-body",null,moment.example?"This version has only a sample index entry.":plain(moment.text,"No text was recorded for this version.")),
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
          slips.push({title:node.title,meta:meta.join(" · "),locator,quote,note:""});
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
    if(!selected||!permitted())return;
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
  }
  function show(){
    if(!permitted())return;
    K=knowledge();if(!K)throw Error("Knowledge catalog unavailable");
    questions=K.questions().filter(q=>q.routes.some(r=>r.status!=="rejected"));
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
    clearTimeout(timer);observe.disconnect();root.hidden=true;root.replaceChildren();
    if(clear){state=init();slips.length=0;}
    K=questions=rows=selected=list=reader=hint=pager=input=subject=heading=null;
  }
  return {show,hide,escape:()=>{if(state.paired||state.screen==="reading")back();else go("library");}};
}

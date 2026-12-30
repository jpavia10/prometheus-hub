// Open the current hearing, visitor or trading party from the town itself.
// No stored callbacks. A past decision or departed guest is never actionable.
import { FOLK3 } from "./traders.js";

const KIND_LABEL = {
  court: "Court hearing",
  offer: "Visitor offer",
  trade: "Trading party",
};

export function newsCount(R) {
  let n=R.court?.on?1:0;
  if(R.foe?.st==="offer" && R.foe.guest)n++;
  const runs=R.traders?.runs;
  for(const who in runs)if(runs[who].st==="here")n++;
  return n;
}

export function pendingNews(R) {
  const list=[], hearing=R.court?.on, chief=R.foe;
  if(hearing)list.push({
    title:hearing.t, label:"Hear the case",kind:"court",
    active:()=>R.court?.on===hearing,
  });
  if(chief?.st==="offer" && chief.guest){
    const visitor=chief.guest;
    list.push({title:chief.name+" has come to offer his service.",label:"Hear him out",kind:"offer",
      active:()=>R.foe?.st==="offer" && R.foe.guest===visitor});
  }
  for(const {who,k} of R.traders?.here() || []){
    const party=R.traders.runs[who];
    list.push({title:"Traders from "+FOLK3[who].name,label:"Meet them",kind:"trade",who,
      active:()=>party===R.traders?.runs[who] && party.k===k && party.st==="here"});
  }
  return list;
}

export function newsBadge(button,R) {
  const n=newsCount(R), count=n?String(n):"";
  if((button.dataset.waiting||"")===count)return;
  if(n){
    button.dataset.waiting=count;
    button.setAttribute("aria-description",n+" waiting in Town news");
  } else {
    delete button.dataset.waiting;
    button.removeAttribute("aria-description");
  }
}

export function townNews({el,C,sheet,clock,back,backLabel="Towns",close,book,eventHistory}) {
  const R=C.R, n=newsCount(R);
  const openEvents=eventHistory || (C && C.eventHistory);
  function show(message=""){
    const entries=pendingNews(R);
    const open=item=>{
      if(!item.active())return show("That request has ended. The list has been updated.");
      close();
      if(item.kind==="court")C.visit.court();
      if(item.kind==="offer")C.visit.offer();
      if(item.kind==="trade")C.bazaar.open(item.who);
    };
    const decisions=R.court?.history||[], stories=R.annals?.L||[];
    const past=decisions.slice(-40).reverse().map(d=>el("article",{class:"news-decision"},
      el("small",{},clock(d.at)+" · "+(d.by==="steward"?"Steward":"Lord Joseph")),
      el("strong",{},d.title),el("span",{},d.choice),el("p",{},d.outcome)));
    const events=stories.slice(-8).reverse().map(e=>el("article",{class:"news-note"},
      el("small",{},clock(e.t)),el("p",{},e.s)));
    const showEventsNav=!!(openEvents && backLabel!=="Event history");
    sheet("town-news","Town news",
      el("div",{class:"news-nav"},
        el("button",{type:"button",onclick:back},"‹ "+backLabel),
        showEventsNav?el("button",{type:"button",class:"news-nav-events",onclick:()=>openEvents()},"Event history"):null,
        el("button",{type:"button",onclick:()=>show()},"Refresh")),
      message?el("p",{role:"status",class:"news-status"},message):null,
      el("h3",{class:"news-head"},
        el("span",{},"Waiting for you"),
        el("span",{class:`news-count${entries.length?" has-wait":""}`,"data-waiting-count":String(entries.length)},
          entries.length===1?"1 waiting":`${entries.length} waiting`)),
      entries.length?entries.map(q=>el("button",{type:"button",class:"news-visit","data-visit":q.kind,onclick:()=>open(q)},
        el("div",{class:"news-visit-body"},
          el("small",{class:"news-kind"},KIND_LABEL[q.kind]||"Waiting"),
          el("strong",{},q.title)),
        el("span",{class:"news-cta"},q.label+" ›"))):el("p",{class:"news-empty"},"No one is waiting."),
      el("h3",{class:"news-head"},
        el("span",{},"Court decisions"),
        past.length?el("span",{class:"news-count"},String(past.length)):null),
      past.length?past:el("p",{class:"news-empty"},"No cases settled yet."),
      el("h3",{},"From the chronicle"),events.length?events:el("p",{class:"news-empty"},"No chronicle entries yet."),
      el("div",{class:"news-actions"},
        el("button",{type:"button",class:"act news-book",onclick:()=>{close();book();}},"Read the chronicle"),
        openEvents?el("button",{type:"button",class:"act news-events",onclick:()=>openEvents()},"Event history"):null));
  }
  const attrs={type:"button",id:"town-news",onclick:()=>show()};
  if(n)attrs["data-waiting"]=String(n);
  return el("button",attrs,
    el("strong",{},"Town news"),
    el("span",{class:n?"news-pill":""},n?n+" waiting ›":"Court and visitors ›"));
}

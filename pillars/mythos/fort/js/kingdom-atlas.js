import { Council, DAY, SIDE } from "./kingdom-council.js";
import { chart, jobs } from "./kingdom-chart.js";
import { LANDING } from "./kingdom-land.js";
import { Eye } from "./eye.js";
import { makeTrade, track, drawMerchants, deliveryAt } from "./kingdom-trade.js";
import { MAP } from "./land.js";

const style=`
body[data-lookout]>:not(#view):not(#westhaven){visibility:hidden!important}
#westhaven{position:fixed;inset:0;margin:0;max-width:none;max-height:none;width:100%;height:100dvh;padding:0;border:0;box-shadow:none;background:transparent;color:#ffeed6;touch-action:none}
#westhaven::backdrop{background:transparent}
#westhaven[open]{display:flex;flex-direction:column;justify-content:space-between;align-items:center;background:linear-gradient(#08162155,transparent 19%,transparent 74%,#0816219c)}
#westhaven button{margin:0 0 max(24px,env(safe-area-inset-bottom));padding:11px 22px;min-height:48px;color:#fff1d9;background:#121c1cdb;border:1px solid #eac178;border-radius:32px;font:16px Georgia,serif}
#westhaven strong{margin-top:max(32px,env(safe-area-inset-top));text-shadow:0 2px 7px #190e08;font:small-caps 25px Georgia,serif;letter-spacing:3px}

#kingdom-atlas{color-scheme:dark;--gold:#dec188;--line:#b6995e69;--dark:#101a1a;position:fixed;inset:0;margin:auto;width:min(1100px,100%);max-width:none;max-height:100dvh;box-sizing:border-box;background:radial-gradient(ellipse at top right,#26332e,#111c1d 65%);color:#f8efdb;border:1px solid var(--line);padding:clamp(14px,2.5vw,32px);font:15px/1.4 system-ui,sans-serif;overflow:auto;text-align:left;overscroll-behavior:contain}
#kingdom-atlas::backdrop{background:#070c0cec}
#kingdom-atlas *{box-sizing:border-box}
#kingdom-atlas header,#kingdom-atlas nav,#kingdom-atlas .k-line{display:flex;align-items:center;gap:8px;justify-content:space-between}
#kingdom-atlas header{border-bottom:1px solid var(--line);padding-bottom:12px;margin-bottom:13px}
#kingdom-atlas h2,#kingdom-atlas h3{margin:0;font:normal clamp(25px,4vw,34px)/1.15 Georgia,serif;color:#fff3dd}
#kingdom-atlas h3{font-size:23px;margin:5px 0 10px}
#kingdom-atlas small{color:var(--gold);font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase}
#kingdom-atlas button,#kingdom-atlas select{min-height:44px;min-width:44px;background:#1e2b29;color:#f5e8cf;box-shadow:none;border:1px solid var(--line);padding:8px 12px;border-radius:5px;font:600 14px/1.35 system-ui;cursor:pointer;touch-action:manipulation;white-space:normal}
#kingdom-atlas button:hover,#kingdom-atlas select:hover{border-color:var(--gold)}
#kingdom-atlas button.k-primary{background:#e1c28c;color:#1d221f}
#kingdom-atlas button:disabled{opacity:.62}
#kingdom-atlas nav{margin-bottom:12px}
#kingdom-atlas select{flex:1;min-width:0;text-align:center;font:normal 21px Georgia,serif}
#kingdom-atlas section{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(305px,1fr);gap:24px;align-items:center}
#kingdom-atlas figure{display:block;margin:0;position:relative;border:1px solid var(--gold);background:var(--dark);isolation:isolate}
#kingdom-atlas canvas{position:static;display:block;width:100%;height:auto;aspect-ratio:1;cursor:crosshair;touch-action:manipulation;pointer-events:auto}
#kingdom-atlas .k-line{font-size:14px;border-bottom:1px solid #fff2;padding:8px 0;gap:4px;font-variant-numeric:tabular-nums}
#kingdom-atlas .k-line span{color:#b5c6bb}
#kingdom-atlas .k-line b{font-weight:600;color:#f4dbab}
#kingdom-atlas .k-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
#kingdom-atlas p{margin:8px 0;color:#d2d9cf;font:15px/1.42 system-ui}
#kingdom-atlas output{display:block;color:#dec188;font:italic 16px/1.4 Georgia,serif;margin:10px 0}
#kingdom-atlas .k-marker{position:absolute;margin:-6px;border:2px solid #321806;background:#ffd166;width:12px;height:12px;transform:rotate(45deg);box-shadow:0 0 0 3px #ffecac75,0 3px 6px #101010;pointer-events:none}
#kingdom-atlas .k-offer{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:14px}
#kingdom-atlas .k-offer button{flex-shrink:0}
#kingdom-atlas .k-offer:empty{display:none}
#kingdom-atlas .k-offer span{color:#f1dcb8}
#kingdom-atlas .k-offer + .k-actions{margin-top:8px}
@media(max-width:750px){#kingdom-atlas:has(.k-offer>*) figure{max-width:min(100%,39dvh)}}
@media(max-width:750px){#kingdom-atlas section{display:block}#kingdom-atlas figure{max-width:min(100%,47dvh);margin:auto}#kingdom-atlas aside{padding-top:14px}#kingdom-atlas .k-line{padding:5px 0}#kingdom-atlas h3{font-size:20px;margin:2px 0 4px}#kingdom-atlas button{padding:7px}#kingdom-atlas header{margin-bottom:10px;padding-bottom:9px}}
`;
function node(tag,text="",cls=""){
  const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;
}
function button(label,run,primary=false){
  const b=node("button",label,primary?"k-primary":"");b.type="button";b.onclick=run;return b;
}
function row(left,middle,right){
  const div=node("div","","k-line"); div.append(node("span",left),node("span",middle),node("b",right));return div;
}
export function installAtlas({W,C,goTo,liveUI,townSheet,setMode,choose,lookout}){
  const R=C.R, council=W.council=new Council(R.otherLands,R.t);
  const trade=makeTrade(council,R);
  C.T.also.merchants=(T,K,big)=>drawMerchants(council,C.T.also,T,K,big,R.t);
  const dialog=node("dialog");dialog.id="kingdom-atlas";dialog.setAttribute("aria-label","Atlas of the kingdoms");
  document.head.append(node("style",style));document.body.append(dialog);
  const head=node("header"), name=node("div"), day=node("small");
  name.append(day,node("h2","Atlas of the realms"));
  head.append(name,button("Close",()=>dialog.close()));
  const nav=node("nav"), select=node("select");
  select.setAttribute("aria-label","Choose a kingdom");
  select.add(new Option("Hearthvale · Home",""));
  for(const {land} of council.realms) select.add(new Option(land.name,land.id));
  const move=d=>{select.selectedIndex=(select.selectedIndex+d+select.length)%select.length;show();};
  const prev=button("‹",()=>move(-1)), next=button("›",()=>move(1));
  prev.ariaLabel="Previous kingdom";next.ariaLabel="Next kingdom";nav.append(prev,select,next);
  const section=node("section"),figure=node("figure"),canvas=node("canvas"),panel=node("aside");
  const readout=node("output"), content=node("div"),actions=node("div","","k-actions");
  const markers=council.realms.map(()=>node("i","","k-marker")),offer=node("div","","k-offer");
  figure.append(canvas,...markers);panel.append(content,readout,offer,actions);section.append(figure,panel);
  dialog.append(head,nav,section);dialog.onclose=()=>C.perch?.();
  const jump=(x,y,z)=>{dialog.close();setMode("look");choose(null);goTo(x,y,z);};
  function dusk(){
    dialog.close();
    const restore=lookout();
    if(!restore) return;
    const sky=node("dialog"); sky.id="westhaven";sky.ariaLabel="Westhaven at sunset";
    const eye=C.S.eye=new Eye(C.S);
    eye.at=[2502,1.22,2717]; eye.yaw=2.44; eye.pitch=.012; eye.fov=54;
    C.S.dirty=C.S.shadowDirty=true;
    sky.append(node("strong","Westhaven"),button("Return to the map",()=>sky.close()));
    document.body.dataset.lookout="";document.body.append(sky);
    let start;
    sky.onpointerdown=e=>{start=[e.clientX,e.clientY,eye.yaw,eye.pitch];};
    sky.onpointermove=e=>{
      if(!start) return;
      eye.yaw=start[2]+(e.clientX-start[0])*.0025;
      eye.pitch=Math.max(-.6,Math.min(.6,start[3]+(e.clientY-start[1])*.0025));
    };
    sky.onpointerup=sky.onpointercancel=()=>{start=null;};
    sky.onclose=()=>{eye.leave();restore();delete document.body.dataset.lookout;
      // Fort attaches its live notification to the frontmost dialog.
      C.perch?.();
      sky.remove();};
    sky.showModal();
  }
  let selected=null,shown=-1,lastOffer="";
  function shipments(){
    const trips=council.realms.map(r=>track(r,R.t));
    trips.forEach((p,i)=>{
      const dot=markers[i],r=council.realms[i];
      dot.hidden=!p || (selected ? !p.foreign || selected!==r : p.foreign);
      if(dot.hidden) return;
      const [x,y]=p.foreign?[(p.x+.5)/SIDE,(p.y+.5)/SIDE]:[p.x/MAP,p.y/MAP];
      dot.style.left=100*Math.max(.022,Math.min(.978,x))+"%";dot.style.top=100*Math.max(.022,Math.min(.978,y))+"%";
    });
    const r=selected||council.realms.find((r,i)=>trips[i]&&!trips[i].foreign&&r.c.convoy.phase==="offering")
      ||council.realms.find((r,i)=>trips[i]&&!trips[i].foreign);
    const q=r?.c.convoy;
    const reason=q?.phase==="offering"?trade.refusal(r):"";
    const key=[r?.land.id,q?.at,q?.phase,reason,r&&trips[council.realms.indexOf(r)]?.foreign].join();
    if(key===lastOffer) return;
    lastOffer=key;offer.replaceChildren();
    if(!q) return;
    const at=track(r,R.t);
    const label=({outbound:"Inbound",offering:"Waiting",unloading:"Unloading",return:"Returning"})[q.phase];
    const cargo=q.units?q.units+" "+q.good:q.paid+" gold";
    offer.append(node("span",(at.sea?"Ship":"Caravan")+" · "+label+" · "+cargo));
    if(!at.foreign) offer.append(button("View",()=>{
      const here=track(r,R.t);
      if(!here || here.foreign) return;
      if(here.sea&&!here.travel){
        const [x,y]=deliveryAt("sea");
        jump((x+here.x)/2,(y+here.y)/2,Math.min(innerWidth/20,40));
      }else jump(here.x,here.y,here.sea?42:65);
    }));
    if(q.phase==="offering"){
      const pay=button(reason||"Buy · "+q.cost+" gold",()=>{
        if(trade.buy(r)){C.keep();C.count();shipments();}
      },true);
      pay.disabled=!!reason;offer.append(pay);
    }
  }
  function facts(){
    shown=Math.floor(R.t/DAY);day.textContent="Day "+(shown+1)+"   ·   Separate save";
    if(!selected) return;
    const {land,c,map}=selected, soldiers=c.soldiers;
    content.replaceChildren(node("small",map.p.capital+" · "+map.p.gate+" route"),node("h3",c.goal),
      row(c.population+" people",soldiers+" soldiers",c.stock.gold+" gold"),
      ...c.sites.map(s=>row(jobs[s.good]+" · "+s.level,s.workers+" working",c.stock[s.good]+" "+s.good)));
  }
  function show(){
    selected=council.realms.find(k=>k.land.id===select.value);
    chart(canvas,W.land,selected); actions.replaceChildren();readout.textContent="";
    if(!selected){
      canvas.ariaLabel="Hearthvale. Tap a location to go there.";
      content.replaceChildren(node("small","Joseph’s territory"),node("h3","From the peaks to Westhaven"),
        node("p","Tap the map to travel. The northern pass and eastern road lead inland. The dotted channel marks the sea approach."));
      actions.append(button("Settlement",()=>jump(2500,2500,26),true),button("Harbour",()=>jump(...LANDING,8)),
        button("Southwest dusk",dusk),button("Town news",()=>{dialog.close();townSheet();}));
    }else{
      const {land,map,c}=selected;
      canvas.ariaLabel=land.name+". Select a work site to inspect it.";
      R.otherLands.visitLand(land.id,{day:Math.floor(R.t/DAY)});
      readout.textContent=land.rulerName+" · "+land.stage;
      actions.append(button("Diplomacy",()=>{dialog.close();liveUI.openInfluenceSheet();}),
        button("Home map",()=>{select.selectedIndex=0;show();}));
    }
    facts();lastOffer="";shipments();
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    if(!selected){jump(x*MAP,y*MAP,4);return;}
    const {map,c}=selected;
    const distance=i=>{const [u,v]=chartPoint(i);return Math.hypot(u-x,v-y);};
    const site=[...c.sites].sort((a,b)=>distance(a.at)-distance(b.at))[0];
    if(distance(map.center)<distance(site.at)) readout.textContent=map.p.capital+" · "+(c.order ? "Expanding "+jobs[c.order.good].toLowerCase()+" with "+c.builders+" builders" : "No works in progress");
    else if(distance(map.port)<distance(site.at)) readout.textContent="Crossing to Hearthvale · "+selected.land.travelDays+" days";
    else readout.textContent=jobs[site.good]+" · "+Math.round(100*map.yieldAt[site.good][site.at])+"% yield · "+(site.good==="food"?"renewable":site.reserve+" remaining");
  };
  const entry=document.querySelector("#towns");
  entry.lastChild.textContent="Atlas";entry.ariaLabel="Atlas";select.onchange=show;
  entry.onclick=()=>{show();dialog.showModal();};
  return ()=>{
    council.advance(R.t);trade.advance(R.t);
    if(dialog.open) shipments();
    if(dialog.open && shown!==Math.floor(R.t/DAY)) facts();
  };
}

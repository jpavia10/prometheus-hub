import { Scene } from "./scene.js";
import { Eye } from "./eye.js";
import { heading, step, outOf, HEAD, RUN } from "./stroll.js";
import { LEVELS, Detail, levelOf, pixels } from "./detail.js";
import { Troops } from "./army.js";
import { isSurface } from "./pieces.js";
import { Traffic } from "./traffic.js";
import { drawTravellers } from "./kingdom-trade.js";
import { inactiveHome } from "./inactive-home.js";
import { territory } from "./kingdom-territory.js";
import { crossing } from "./crossing.js";
import { DAY } from "./hours.js";
import { localXY } from "./kingdom-settlement.js";
import { xy } from "./kingdom-council.js";

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const start={x:2500.5,y:2500.5,z:27,yaw:-.43};
function controls(S,game,el,cv,report){
  const {land,c}=game.destination, L=S.land;
  const headline=el("strong",{},c.settlement.name),status=el("small",{"aria-live":"polite"});
  const button=(text,onclick)=>el("button",{type:"button",onclick},text);
  const pad=el("div",{id:"walking-pad",hidden:true},"Move");
  const keys=new Set(),pointers=new Map();
  let stick=null,joy=[0,0],view=0;
  const sites=["Capital",...c.sites.map(s=>({food:"Fields",wood:"Timber",iron:"Mine",stone:"Quarry"})[s.good]),"Crossing"];
  const free=(x,y)=>{
    const name=L.name(Math.floor(x),Math.floor(y));
    return !!L.plotAt(x,y)&&L.heightAt(x,y)>-.8&&(!name||isSurface(name));
  };
  function overhead(){
    if(!S.eye)return;
    const [x,,y]=S.eye.at;S.eye.leave();
    Object.assign(S.cam,{x,y});pad.hidden=true;walk.textContent="Walk";joy=[0,0];
  }
  const walk=button("Walk",()=>{
    if(S.eye){overhead();return;}
    const p=outOf(S.cam.x,S.cam.y,free);
    if(!p){report("Find open ground first");return;}
    const [x,y]=p,eye=S.eye=new Eye(S);
    eye.at=[x,L.heightAt(x,y)+HEAD,y];eye.pitch=-.045;eye.yaw=S.cam.yaw;
    pad.hidden=false;walk.textContent="Above";S.dirty=true;
  });
  const move=button("Next stop",()=>{
    overhead();view=(view+1)%sites.length;
    if(!view)Object.assign(S.cam,start);
    else{
      const i=c.sites[view-1]?.at??game.destination.map.port;
      const [x,y]=localXY(...xy(i));Object.assign(S.cam,{x,y,z:24});
    }
    headline.textContent=!view?c.settlement.name:sites[view]+" · "+land.name;
  });
  const zoom=scale=>{if(S.eye)S.eye.fov=clamp(S.eye.fov/scale,36,78);else S.cam.z=clamp(S.cam.z*scale,1.1,96);};
  const plus=button("+",()=>zoom(1.5)),minus=button("−",()=>zoom(1/1.5));
  plus.ariaLabel="Zoom in";minus.ariaLabel="Zoom out";
  const home=button("Return home",()=>{overhead();if(!game.voyage.start(land.id))report("Departure unavailable");});
  const capital=button("Capital",()=>{overhead();view=0;headline.textContent=c.settlement.name;Object.assign(S.cam,start);});
  document.body.append(el("header",{id:"visit-head"},el("div",{},headline,status),home),
    el("nav",{id:"visit-tools","aria-label":"Explore"},walk,capital,move,minus,plus),pad);
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick=e.pointerId;pad.onpointermove(e);};
  pad.onpointermove=e=>{
    if(e.pointerId!==stick)return;
    const b=pad.getBoundingClientRect();
    joy=[(e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2];
  };
  pad.onlostpointercapture=()=>{joy=[0,0];stick=null;};
  const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])||1;};
  cv.style.touchAction="none";
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);};
  cv.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const d=pointers.size===2?pinch():0,dx=e.clientX-p[0],dy=e.clientY-p[1];
    p[0]=e.clientX;p[1]=e.clientY;
    if(d)zoom(pinch()/d);
    else if(S.eye){
      S.eye.yaw+=dx*.005;S.eye.pitch=clamp(S.eye.pitch+dy*.005,-1.1,.85);
    }else{
      const a=S.pick(0,0),b=S.pick(dx,dy);
      S.cam.x+=a[0]-b[0];S.cam.y+=a[1]-b[1];
    }
  };
  cv.onlostpointercapture=e=>pointers.delete(e.pointerId);
  cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001));};
  addEventListener("keydown",e=>{if(e.key==="Escape")overhead();keys.add(e.key.toLowerCase());});
  addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
  addEventListener("blur",()=>{keys.clear();joy=[0,0];});
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
  return {status,frame(dt){
    const dx=joy[0]+pressed("d","arrowright")-pressed("a","arrowleft");
    const dy=joy[1]+pressed("w","arrowup")-pressed("s","arrowdown");
    const h=heading(dx,dy,S.eye?S.eye.yaw:S.cam.yaw);
    if(S.eye){
      const [x,,y]=S.eye.at;
      if(h){
        const d=RUN*h[2]*dt,m=step(x,y,h[0]*d,h[1]*d,free);
        if(m)S.eye.at=[x+m[0],L.heightAt(x+m[0],y+m[1])+HEAD,y+m[1]];
      }
    }else{
      const v=dt*450/S.cam.z;
      S.cam.x=clamp(S.cam.x+(h?h[0]*v:0),2168,2830);
      S.cam.y=clamp(S.cam.y+(h?h[1]*v:0),2168,2830);
    }
  }};
}

// Residents use saved household identities. No home crowd, camp, effects
// or player construction tools are attached to the visited settlement.
function residents(S,r,game){
  const {c}=r, L=S.land;
  return {draw(T,K,big){
    if(S.cam.z<5)return;
    for(const [i,p] of c.people.entries()){
      if(p.role==="merchant")continue;
      const worker=c.sites.find(s=>s.good===p.role);
      const [u,v]=worker?localXY(...xy(worker.at)):[2500,2500];
      if(Math.hypot(u-S.cam.x,v-S.cam.y)>Math.max(65,Math.max(S.w,S.h)/S.cam.z))continue;
      const t=game.R.t*.48+i*2.3,l=worker?3:12;
      const d=(t%(4*l)),a=d>2*l?-1:1;
      const along=l-Math.abs(d-2*l),lane=(i%5-2)*.13;
      const x=u+(i%2?along:.5+lane),y=v+(i%2?.5+lane:along);
      const model=p.role==="guard"?"bearded":worker?"farmer":i%2?"woman":"man";
      const scale=K*big*(p.role==="child"?.72:1),yaw=i%2?a*Math.PI/2:a>0?0:Math.PI;
      T.push(T.crew(model),[x,L.heightAt(x,y),y,yaw],[1,t*6,i/100,scale],[.18,.10,.05,0]);
    }
  }};
}

export async function openVisit(o){
  const {store,vault,maker,prefs,cv,el,say,TEST,season,bind}=o;
  const {C,mine,campaign,advance,notices}=await inactiveHome(store,vault,o);
  const r=campaign.destination,W=territory(r),L=W.land;
  W.campaign=campaign;
  say("Entering "+r.land.name+"…",.55);
  L.buildTextures();
  const detail=new Detail(prefs.detail),level=TEST?5:levelOf(prefs.quality,detail.level),lv=LEVELS[level];
  const S=C.S=new Scene(cv,L,{keep:TEST,shadow:lv.shadow,quality:lv.grass});
  S.spans=W.spans();S.detail(lv);S.setSeason(season,true);S.hour=prefs.hour;S.wx=TEST?"dry":prefs.wx;
  S.weatherOn=prefs.falling;S.budget=TEST?0:9;S.hire(maker);S.camp=false;
  const resize=()=>S.resize(innerWidth,innerHeight,pixels(level,devicePixelRatio||1,1));
  resize();addEventListener("resize",resize);
  Object.assign(S.cam,start,campaign.state.visits[r.land.id]?.camera);
  const T=C.T=new Troops(S);
  T.town=residents(S,r,campaign);
  const road=T.also=new Traffic(S,L,W,()=>false);
  road.merchants=(T,K,big)=>drawTravellers(campaign,road,T,K,big,r.land.id);
  S.warm([T.man,T.beast,T.foot]);
  await S.scans(new URL("../",import.meta.url).href,level<2?256:512);
  const report=t=>notices.push(t);
  const ui=controls(S,campaign,el,cv,report);
  const arrive=()=>{Object.assign(S.cam,start);S.view();};
  W.voyage=campaign.voyage=crossing({W,C,mine,report,arrive});
  bind({W,C,S});document.body.dataset.abroad=r.land.id;
  let prev=0,lastSave=0,hiddenAt=0,atDay=r.c.day,stopping=false;
  let grades=r.c.sites.map(s=>s.level).join();
  W.inactiveCost={steps:0,total:0,max:0};
  const persist=()=>{
    if(stopping)return;
    const visit=campaign.state.visits[r.land.id];
    if(visit&&!campaign.passage&&!S.eye)visit.camera={...S.cam};
    C.keep();
  };
  const refresh=(dt=0)=>{
    if(stopping)return;
    if(W.voyage.frame()){stopping=true;return;}
    if(!campaign.passage)ui.frame(dt);
    const order=campaign.state.order;
    const receipt=!order?"":order.phase==="purse"?"No surplus · bringing gold back":
      "Loaded "+order.units+" "+order.good+" · paid "+order.cost+" gold";
    ui.status.textContent=campaign.alert||notices.at(-1)||receipt||r.land.rulerName+" · "+r.c.population+" residents";
    if(atDay!==r.c.day){
      atDay=r.c.day;
      const plot=L.plots[0];
      const next=r.c.sites.map(s=>s.level).join();
      if(grades!==next){
        grades=next;
        W.settle(plot);L.paint(plot,0,0,750,750,false);S.renew();
      }
    }
    S.view();T.draw(null,dt);S.frame(dt);
  };
  W.refresh=refresh;W.simulate=advance;
  function loop(now){
    if(stopping||document.hidden)return;
    const dt=prev?Math.min(.5,(now-prev)/1000):0;prev=now;
    const t=performance.now();advance(dt*W.voyage.speed);
    const cost=performance.now()-t,s=W.inactiveCost;
    s.total+=cost;s.steps++;s.max=Math.max(s.max,cost);
    if(prefs.clock==="slow")S.hour=(S.hour+dt*24/DAY)%24;
    refresh(Math.min(dt,.1));
    if(now-lastSave>10000){persist();lastSave=now;}
    if(!stopping)frame=requestAnimationFrame(loop);
  }
  let frame=0;
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){hiddenAt=Date.now();cancelAnimationFrame(frame);persist();}
    else if(!stopping&&hiddenAt){
      C.R.absent(hiddenAt);hiddenAt=0;prev=0;
      if(!TEST)frame=requestAnimationFrame(loop);
    }
  });
  addEventListener("pagehide",event=>{
    persist();
    if(!event.persisted&&!stopping){
      stopping=true;
      cancelAnimationFrame(frame);
      S.renderer.dispose();S.renderer.forceContextLoss();
    }
  });
  refresh();document.getElementById("boot")?.remove();
  if(!TEST)frame=requestAnimationFrame(loop);
}

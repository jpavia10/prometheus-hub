import { travelPosition } from "./kingdom-trade.js";
import { HOME } from "./campaign-store.js";

// A hard navigation is deliberate. The document owns the entire WebGL
// context, workers, camera listeners and animation callbacks. There is no
// second scene, backdrop, iframe, or dormant render loop to wake on return.
export function crossing({W,C,mine,arrive,report}) {
  const {campaign:game}=W,{S,R}=C;
  let leaving=false,failed=false,fast=false;
  const box=document.createElement("div"),title=document.createElement("strong");
  box.id="crossing";
  const info=document.createElement("span"),time=document.createElement("small");
  const pace=document.createElement("button"),bar=document.createElement("progress");
  pace.type="button";pace.textContent="8×";
  pace.setAttribute("aria-label","Travel at eight times town speed");
  const speed=v=>{
    fast=v;pace.setAttribute("aria-pressed",String(v));
    if(!failed)pace.textContent=v?"1×":"8×";
  };
  speed(false);
  pace.onclick=()=>{
    if(failed){failed=false;speed(false);return;}
    speed(!fast);
  };
  info.append(title,time);box.append(info,pace,bar);document.body.append(box);
  function keep(){
    if(mine.problem||mine.storage.temporary)return false;
    C.keep();return !C.bad;
  }
  function start(id,order=false){
    if(leaving||game.passage)return false;
    if(!game.start(id,S.cam,order))return false;
    if(!keep()){
      if(order)game.trade.refund(game.state);
      game.state.journey=null;game.state.chronicle.pop();game.setTraveller();
      report("Could not save the departure. Make a backup or free space first.");
      return false;
    }
    return true;
  }
  function frame(){
    if(leaving)return true;
    const j=game.passage;
    box.hidden=!j;
    if(!j){game.advance(keep);return false;}
    if(failed)return false;
    const name=j.direction==="out"?game.destination.land.name:"Hearthvale";
    const place=travelPosition(game);
    const cargo=game.state.order?.cargo;
    const load=cargo?Object.entries(cargo).map(([k,n])=>n+" "+k).join(", "):"";
    title.textContent=load?name+" · "+load:name;
    const n=Math.ceil(game.remaining);
    time.textContent=(place.sea?"Under sail":"By road")+" · "+Math.floor(n/60)+"m "+String(n%60).padStart(2,"0")+"s town time";
    bar.max=j.duration;bar.value=j.duration-game.remaining;bar.ariaLabel="Journey to "+name;
    let event;
    try{event=game.advance(keep);}
    catch(e){
      failed=true;speed(false);time.textContent=e.message;pace.textContent="Retry";
      return false;
    }
    if(event==="cross"){
      leaving=true;
      C.keep=()=>{};mine.write=()=>{};
      try{sessionStorage.setItem("fort-crossing-"+mine.storage.slot,JSON.stringify({from:W.index.plots[0].owner,
        at:performance.timeOrigin+performance.now(),fast}));}catch(_){/* speed is optional */}
      S.renderer.dispose();S.renderer.forceContextLoss();
      location.reload();
      return true;
    }
    if(event==="arrived"){
      speed(false);box.hidden=true;
      if(game.active===HOME)Object.assign(S.cam,game.state.home.camera);
      arrive();keep();
    }else if(place.foreign===(game.active!==HOME)){
      // Keep the hero and freight legible on a narrow screen. Ease out
      // during fast forward, where the countryside passes eight times faster.
      const z=place.sea?54:78;
      Object.assign(S.cam,{x:place.x,y:place.y,z:fast?z*.55:z});
    }else if(R.siege){
      time.textContent="Waiting for the battle at home to end";
    }
    return false;
  }
  const token="fort-crossing-"+mine.storage.slot;
  try{
    const from=JSON.parse(sessionStorage.getItem(token));sessionStorage.removeItem(token);
    if(from&&game.passage){
      W.lastCrossing={from:from.from,ms:performance.timeOrigin+performance.now()-from.at};
      speed(!!from.fast);
    }
  }catch(_){/* no transit telemetry */}
  box.hidden=!game.passage;
  return {start,frame,get speed(){return fast&&game.passage&&!R.siege?8:1;}};
}

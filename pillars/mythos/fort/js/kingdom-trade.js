/* Decisions and cargo belong to the issuing kingdom. A load can be in
   foreign stock, on a trip, or in a Fort haul pile. Never two at once.
   The existing influence clock is 60 simulation seconds per day.
   Quantities, prices, stop durations and margins are provisional. */
import { drawColumn } from "./campaign-border.js";
import { DAY, xy } from "./kingdom-council.js";
import { ANCHORAGE, CHANNEL, PASSES } from "./kingdom-land.js";
import { assignWork, localXY } from "./kingdom-settlement.js";
import { along } from "./routes.js";
import { sum, aboard } from "./goods.js";
import { drawKeptWagon } from "./opening-arrival-gl.js";

const PRICE={food:5,wood:4,iron:12,stone:6};
const drop={sea:[2502,2718],north:[2502,2488],east:[2512,2501]};
const count=10, stay=DAY, transfer=12;
const clip=n=>Math.max(0,Math.min(n,1));
const smooth=t=>t*t*(3-2*t);
const shipment=g=>g==="wood"?"logs":g;
function measure(points){
  const d=[0];
  for(let i=1;i<points.length;i++) d.push(d[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  return {p:points,d,L:d.at(-1)};
}
// Keep the same polylines as the roads and their bridge decks.
const paths={north:measure(PASSES[0]),east:measure(PASSES[1]),sea:measure(CHANNEL)};
export const localRoute=gate=>paths[gate];
export const deliveryAt=gate=>drop[gate];
export function makeTrade(council,R){
  for(const [i,{c,map}] of council.realms.entries()){
    map.path=measure(map.trail(map.port).map(xy));
    if(map.channel.length>1)map.seaway=measure(map.channel.map(xy));
    c.ready??=R.t+3+i*11;
  }
  function blocked(realm){
    const [x,y]=drop[realm.map.p.gate];
    return !R.haul || R.haul.heaps.some(h=>Math.hypot(h.x-x,h.y-y)<1 && sum(h.goods)>0)
      || !!R.w?.wet?.(x,y) || !!R.w?.bigAt?.(x,y)
      || (R.w?.name && ["wall","gate","tower"].includes(R.w.name(x,y)));
  }
  function depart(r,now){
    const {c,land,map}=r, {gate,focus}=map.p;
    if(now<c.ready || c.population-c.soldiers<6 || land.resentment>=50 ||
      c.stock.food<Math.ceil(c.population/6)*3 || c.stock[focus]<count+25) return;
    if(council.realms.some(q=>q.map.p.gate===gate&&q.c.convoy)) return;
    const people=c.people.filter(p=>p.role!=="guard"&&p.role!=="child").slice(-2).map(p=>p.id);
    if(people.length<2)return;
    c.stock[focus]-=count;
    const cost=Math.max(1,PRICE[focus]-Math.floor(land.influence/30));
    c.convoy={people,army:[],mode:gate==="sea"?"ship":"caravan",good:focus,units:count,cost,at:now,phase:"outbound",paid:0,days:land.travelDays};
    assignWork(c);
  }
  function advance(now){
    for(const r of council.realms){
      const {land,c,map}=r, q=c.convoy;
      if(!q){depart(r,now);continue;}
      const time=q.days*DAY;
      if(q.phase==="outbound" && now>=q.at+time){
        q.at+=time;q.phase="offering";
      }
      if(q.phase==="offering" && now>=q.at+stay){
        q.at+=stay;q.phase="return";
      }
      if(q.phase==="unloading" && now>=q.at+transfer && !blocked(r)){
        const cargo={[shipment(q.good)]:q.units};
        const [x,y]=drop[map.p.gate];
        const heap=R.haul.heap(x,y,cargo);
        if(!heap) continue;
        R.originLedger?.recordCreation({commodity:shipment(q.good),qty:q.units,originType:"trade_exchange",
          originRef:{landId:land.id,trip:c.journeys},location:{kind:"yard",id:heap.id},tick:now});
        q.units=0;q.phase="return";q.at=now;
        council.controller.applyInfluenceAction(land.id,"trade_dependence",1,{day:Math.floor(now/DAY)});
      }
      if(q.phase==="return" && now>=q.at+time){
        c.stock[q.good]+=q.units; c.stock.gold+=q.paid;
        if(q.tracked) R.originLedger?.recordConsumption({commodity:"gold",qty:q.tracked,
          fromLocation:{kind:"offmap_transit",id:q.trader},sink:"trade_export",sinkRef:{landId:land.id},tick:now});
        c.journeys++; c.ready=now+DAY; c.convoy=null;assignWork(c);
      }
    }
  }
  function refusal(r){
    const q=r.c.convoy;
    if(q?.phase!=="offering" || R.t>=q.at+stay) return "No merchant waiting";
    if(!R.opening?.established && R.opening?.phase!=="camp_complete") return "Found the camp first";
    if(R.free) return "Trade requires a paying town";
    if(blocked(r)) return "Clear the landing";
    if(!(R.res.gold>=q.cost)) return "Need "+q.cost+" gold";
    return "";
  }
  function buy(r){
    if(refusal(r)) return false;
    const q=r.c.convoy;
    // Mirror the existing envoy ledger. Some legacy purses include
    // untracked gold, so never fabricate a batch to transfer it.
    const ledger=R.originLedger;
    q.trader="merchant:"+r.land.id+":"+r.c.journeys;
    q.tracked=0;
    if(ledger) for(const kind of ["treasury","warehouse"]){
      const loc={kind,id:"main"}, qty=Math.min(q.cost-q.tracked,ledger.locationQty(loc,"gold"));
      if(qty>0){
        ledger.recordTransfer({commodity:"gold",qty,fromLocation:loc,
          toLocation:{kind:"offmap_transit",id:q.trader},carrierId:q.trader,tick:R.t});
        q.tracked+=qty;
      }
    }
    R.res.gold-=q.cost;
    q.paid=q.cost;q.phase="unloading";q.at=R.t;
    return true;
  }
  // A trade visit carries a purse out. Spend it only when the travellers
  // actually reach a surplus. Untracked old gold never creates a new batch.
  function quote(r){
    const good=r.map.p.focus;
    return {good,units:count,cost:Math.max(1,PRICE[good]-Math.floor(r.land.influence/30))};
  }
  function pack(r,state){
    const {good,units,cost}=quote(r);
    if(R.free||!(R.res.gold>=cost)||state.order)return false;
    const id="expedition:"+r.land.id+":"+R.t;
    const q=state.order={id,landId:r.land.id,good,units,cost,tracked:[],phase:"purse",cargo:{gold:cost}};
    let left=cost;
    const ledger=R.originLedger;
    if(ledger)for(const kind of ["treasury","warehouse"]){
      const fromLocation={kind,id:"main"},qty=Math.min(left,ledger.locationQty(fromLocation,"gold"));
      if(qty<=0)continue;
      ledger.recordTransfer({commodity:"gold",qty,fromLocation,toLocation:{kind:"offmap_transit",id},carrierId:id,tick:R.t});
      q.tracked.push({kind,qty});left-=qty;
    }
    R.res.gold-=cost;
    return true;
  }
  function refund(state){
    const q=state.order;
    if(q?.phase!=="purse")return;
    for(const {kind,qty} of q.tracked)R.originLedger?.recordTransfer({commodity:"gold",qty,
      fromLocation:{kind:"offmap_transit",id:q.id},toLocation:{kind,id:"main"},carrierId:q.id,tick:R.t});
    R.res.gold+=q.cost;state.order=null;
  }
  function exchange(r,state){
    const q=state.order;
    if(q?.phase!=="purse"||q.landId!==r.land.id)return;
    const {c,land}=r;
    const reserve=q.good==="food"?Math.ceil(c.population/6)*3:10;
    if(c.stock[q.good]<reserve+q.units||land.resentment>=50)return;
    for(const {qty} of q.tracked)R.originLedger?.recordConsumption({commodity:"gold",qty,
      fromLocation:{kind:"offmap_transit",id:q.id},sink:"trade_export",sinkRef:{landId:land.id},tick:R.t});
    c.stock[q.good]-=q.units;c.stock.gold+=q.cost;
    c.chronicle.push({day:c.day,event:"sale",good:q.good,units:q.units,gold:q.cost});
    q.cargo={[shipment(q.good)]:q.units};q.phase="bought";
    council.controller.applyInfluenceAction(land.id,"trade_dependence",1,{day:c.day});
  }
  function unload(r,state){
    const q=state.order;
    if(!q||q.landId!==r.land.id)return;
    if(q.phase==="purse"){refund(state);return;}
    if(q.phase==="bought"){q.phase="landing";q.at=R.t;}
    if(R.t<q.at+transfer||blocked(r))return;
    const heap=R.haul.heap(...drop[r.map.p.gate],{...q.cargo});
    if(!heap)return;
    R.originLedger?.recordCreation({commodity:shipment(q.good),qty:q.units,originType:"trade_exchange",
      originRef:{landId:q.landId,trip:q.id},location:{kind:"yard",id:heap.id},tick:R.t});
    state.chronicle.push({event:"unloaded",landId:q.landId,at:R.t});
    state.order=null;
  }
  return {advance,refusal,buy,quote,pack,refund,exchange,unload};
}

// Trace exactly one continuous trip between the issuing capital, the
// boundary on its own chart, the corresponding Fort edge and the landing.
// The same route runs from a foreign capital (0) through the border (.5)
// to the home landing (1), in either direction. Ships transfer to the road
// at the port. Chart coordinates are projected into only the active scene.
export function position(r,progress,back,goods={},unload=0,travel=true){
  const {map}=r,gate=map.p.gate,sea=gate==="sea",path=paths[gate];
  const sign=back?1:-1;
  if(progress<.5){
    const f=clip(progress*2), sailing=sea&&map.seaway&&f>=.5;
    const route=sailing?map.seaway:map.path;
    const t=sea&&map.seaway?(sailing?2*f-1:1-2*f):1-f;
    const [x,y,dx,dy]=along(route,route.L*t),dir=sailing?-sign:sign;
    return {foreign:true,x,y,dx:dx*dir,dy:dy*dir,sea:!!sailing,back,travel,unload:0,goods,route,s:route.L*t};
  }
  const d=sea?0:12;
  const s=d+(path.L-d)*smooth(2-2*progress),[x,y,dx,dy]=along(path,s);
  const [tx,ty]=drop[gate], [ax,ay]=sea?ANCHORAGE:[x,y];
  return {foreign:false,x,y,dx:dx*sign,dy:dy*sign,sea,back,travel,unload,
    cargo:[ax+(tx-ax)*unload,ay+(ty-ay)*unload],goods,route:path,s};
}
export function track(r,now){
  const q=r.c.convoy;
  if(!q)return null;
  const back=q.phase==="return", travel=back||q.phase==="outbound";
  const leg=travel?clip((now-q.at)/(q.days*DAY)):1;
  return position(r,back?1-leg:leg,back,q.units?{[shipment(q.good)]:q.units}:{gold:q.paid},
    q.phase==="unloading"?clip((now-q.at)/transfer):0,travel);
}
export function projectTrip(p){
  if(!p?.foreign)return p;
  const [x,y]=localXY(p.x,p.y);
  return {...p,x,y,cargo:[x,y]};
}
export function travelPosition(campaign){
  const j=campaign.passage;
  if(!j)return null;
  const t=clip((campaign.R.t-j.at)/j.duration),out=j.direction==="out";
  return projectTrip(position(campaign.destination,out?1-t:t,out,campaign.state.order?.cargo||j.cargo));
}
export function* trafficAt(campaign,active){
  const {R,council}=campaign;
  for(const r of council.realms){
    if(active&&active!==r.land.id)continue;
    const p=track(r,R.t);
    if(p&&p.foreign===!!active)yield projectTrip(p);
  }
  const order=campaign.state.order;
  if(order?.phase==="landing"&&!active)
    yield position(campaign.foreign.get(order.landId),1,false,order.cargo,clip((R.t-order.at)/transfer),false);
  const party=travelPosition(campaign);
  if(party&&party.foreign===!!active)yield {...party,hero:true};
  for(const q of R.otherLands.inTransit){
    const r=campaign.foreign.get(q.landId);
    if(!r||active&&active!==q.landId)continue;
    const days=q.arrivalDay-q.departedDay,now=R.t/DAY;
    if(!(days>0)||now<q.departedDay)continue;
    const out=now<q.arrivalDay;
    if(!out&&(!q.returnDay||now<q.returnDay-days||now>=q.returnDay))continue;
    const t=out?(q.arrivalDay-now)/days:1-(q.returnDay-now)/days;
    const p=position(r,t,out,out?(q.cargo||(q.goldCost?{gold:q.goldCost}:{})):{});
    if(p.foreign===!!active)yield projectTrip(p);
  }
}

// Normal Fort rigs carry the manifest, regardless of which side is visible.
export function drawTravellers(campaign,traffic,T,K,big,active=null){
  const S=traffic.S,z=S.cam.z,now=campaign.R.t;
  if(z<1.7) return;
  if(!active)drawColumn(campaign.R,T,K,big);
  for(const trip of trafficAt(campaign,active)){
    // The camp's own wagon goes along, a little nearer home than they are.
    if(trip.hero&&!trip.sea)drawKeptWagon(campaign.R,traffic,T,trip,K*big,big,!!active);
    const {x,y,dx,dy,sea,travel,unload,cargo,goods}=trip;
    const h=sea ? -1.2 : traffic.deck(x,y)+.01;
    const [px,py]=S.project(x,h,y);
    if(S.eye && Math.hypot(x-S.eye.at[0],y-S.eye.at[2])>64) continue;
    if(!S.eye&&(px< -16*z||px>S.w+16*z||py< -16*z||py>S.h+16*z)) continue;
    traffic.on++;
    const a=Math.atan2(dx,dy), phase=now*4, k=sea?1:big;
    let deck=h+(sea ? .24 : 0);
    if(sea){
      T.push(T.kit("ship"),[x,h+.012*Math.sin(now),y,a],[0,.5,0,1]);
      if(travel && z>5) for(let i=0;i<16;i++) for(const s of [-1,1]){
        const f=i/15,l=.7-f*3,b=s*(.17+.48*f+.04*Math.sin(now*3+i*.45));
        T.push(T.under,[x+l*dx+b*dy,-1.185,y+l*dy-b*dx,.1+.22*f],[0,.55*(1-f),0,0]);
      }
    }else{
      if(travel) traffic.rolling++;
      T.push(T.kit("cart"),[x,h,y,a],[0,.4,0,k]);
      const hx=x+dx*.62*k,hy=y+dy*.62*k;
      T.push(T.crew("horse"),[hx,traffic.deck(hx,hy)+.01,hy,a],[travel?13:12,phase,.5,K*k*.97],[.18,.09,.04,0]);
      T.push(T.crew("farmer"),[x+dy*.26*k,h,y-dx*.26*k,a],[travel?1:0,phase,.4,K*k],[.13,.10,.07,0]);
    }
    if(trip.hero)T.push(T.crew("lord"),[x,h+(sea?.25:.24),y,a],[0,phase,.5,K*k],[.22,.07,.04,0]);
    if(unload>0){
      const [u,v]=cargo,water=sea&&traffic.L.heightAt(u,v)<-1.18;
      deck=water?-1.15:traffic.L.heightAt(u,v)+.02;
      if(water) T.push(T.kit("skiff"),[u,-1.18,v,a],[0,.5,0,1]);
      T.push(T.crew("man"),[u-.14,deck,v+.14,a],[water?5:1,phase,.35,K],[.23,.11,.04,0]);
    }
    for(const [good,u,v,up] of aboard(goods)){
      T.push(T.kit("p_"+good),[cargo[0]+(u*dy+v*dx)*k,deck+up*k,cargo[1]+(-u*dx+v*dy)*k,a],[0,.4,0,k]);
    }
  }
}

// A read-only view for the Market, the town log and the follow camera.
// The ship or wagon on screen and the offer in the atlas share one manifest.
export function merchantAt(r,now){
  const q=r?.c.convoy;
  if(!q)return null;
  const p=track(r,now),owner=r.land.id,mode=q.mode==="ship"?"Ship":"Caravan";
  const {phase}=q,home=!p.foreign;
  const left=Math.max(0,Math.ceil(q.at+({offering:stay,unloading:transfer}[phase]??q.days*DAY)-now));
  const etaText=phase==="offering"?"Here now":phase==="unloading"&&left===0?"Waiting":
    Math.floor(left/60)+"m "+String(left%60).padStart(2,"0")+"s";
  const statusLabel=phase==="outbound"?(home?"Approaching home":"Travelling to the border"):
    phase==="offering"?"For sale · "+q.cost+" gold":phase==="unloading"?
    (left?"Unloading":"Clear the landing"):"Returning to "+r.land.name;
  const subtitle=mode+" · "+Object.entries(p.goods).map(([k,n])=>n+" "+k).join(", ");
  return {kind:"merchant",owner,name:r.land.name,subtitle,status:phase,statusLabel,
    etaText,etaMs:left*1000,actionable:phase==="offering",position:home?p:null};
}

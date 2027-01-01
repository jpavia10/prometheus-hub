/* Decisions and cargo belong to the issuing kingdom. A load can be in
   foreign stock, on a trip, or in a Fort haul pile. Never two at once.
   The existing influence clock is 60 simulation seconds per day.
   Quantities, prices, stop durations and margins are provisional. */
import { DAY, xy } from "./kingdom-council.js";
import { ANCHORAGE, CHANNEL, PASSES } from "./kingdom-land.js";
import { assignWork } from "./kingdom-settlement.js";
import { along } from "./routes.js";
import { sum, aboard } from "./goods.js";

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
  return {advance,refusal,buy};
}

// Trace exactly one continuous trip between the issuing capital, the
// boundary on its own chart, the corresponding Fort edge and the landing.
export function track(r,now){
  const {map,c}=r,q=c.convoy;
  if(!q) return null;
  const gate=map.p.gate, sea=gate==="sea", path=paths[gate];
  const back=q.phase==="return", travel=back||q.phase==="outbound";
  const leg=travel ? clip((now-q.at)/(q.days*DAY)) : 1, progress=back?1-leg:leg;
  const unload=q.phase==="unloading"?clip((now-q.at)/transfer):0;
  if(progress<.5){
    const [x,y]=along(map.path,map.path.L*(1-progress*2));
    return {foreign:true,x,y,back,sea};
  }
  const d=sea?0:12;
  const [x,y,dx,dy]=along(path,d+(path.L-d)*smooth(2-2*progress));
  const sign=back?1:-1, [tx,ty]=drop[gate];
  const [ax,ay]=sea?ANCHORAGE:[x,y];
  return {foreign:false,x,y,dx:dx*sign,dy:dy*sign,sea,back,travel,unload,
    cargo:[ax+(tx-ax)*unload,ay+(ty-ay)*unload], goods:q.units?{[shipment(q.good)]:q.units}:{gold:q.paid}};
}

// Use the normal Fort rigs, carrying the same parcel that can be sold.
export function drawMerchants(council,traffic,T,K,big,now){
  const S=traffic.S,z=S.cam.z;
  if(z<1.7) return;
  for(const r of council.realms){
    const trip=track(r,now);
    if(!trip||trip.foreign) continue;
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

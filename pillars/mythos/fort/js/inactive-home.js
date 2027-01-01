/* Run the same economic, construction, population, defence and offline
   rules while the camera is abroad. This module allocates no renderer,
   materials, scene, workers, UI, terrain meshes, draw batches or textures. */
import { homeland, PASSES } from "./kingdom-land.js";
import { Ramparts } from "./ramparts.js";
import { restoreHome, saveHome } from "./army.js";
import { SAVE } from "./realm.js";
import { Mine } from "./store.js";
import { tilesOf } from "./pieces.js";
import { Traders } from "./traders.js";
import { Campaign } from "./campaign.js";
import { chillOf } from "./winter.js";
import { SEASONS } from "./sky.js";

// Match Land.roads' sampling and quantization without allocating its texture.
export function roadDistance(x,y){
  const k=5000/2048;
  x=(Math.floor(x/k)+.5)*k;y=(Math.floor(y/k)+.5)*k;
  let d=80;
  for(const path of PASSES)for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],dx=path[i][0]-u,dy=path[i][1]-v;
    const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)));
    d=Math.min(d,Math.hypot(x-u-t*dx,y-v-t*dy));
  }
  return (Math.floor(Math.sqrt(d/80)*255)/255)**2*80;
}
export async function inactiveHome(storage,vault,{season,turns,TEST}){
  const W=homeland({simulationOnly:true,geography:storage.geography}), L=W.land, me=L.plots[0];
  const mine=await Mine.open({storage,vault,plot:{...me}});
  mine.merge([]);
  const stacks=new Map(),stackAt=(x,y)=>stacks.get(y*5000+x)||[];
  function update(){
    W.towns.joseph=mine.blocks();W.settle(me);stacks.clear();
    for(const b of W.towns.joseph){
      for(const [x,y] of tilesOf(b)){
        const k=y*5000+x;
        if(!stacks.has(k))stacks.set(k,[]);
        stacks.get(k).push(b);
      }
    }
  }
  update();
  const surface={runs:new Ramparts(L),roadAt:roadDistance,
    camped(lair){this.lair=lair;},
    clearAt(x,y){
      if(L.trailTrees?.(x,y))return 4;
      if(this.lair&&Math.hypot(x-this.lair.x,y-this.lair.y)<6.5)return 0;
      return roadDistance(x,y);
    }};
  const chill=chillOf(SEASONS.map(s=>s===season?1:0));
  const {realm:R,save}=restoreHome({L,W,me,storage,turns,chill,test:TEST,stackAt},surface);
  new Traders(R,save?.traders);
  const campaign=new Campaign(R,storage);
  const notices=[];
  function notify(text){
    if(notices.at(-1)!==text)notices.push(text);
    if(notices.length>8)notices.shift();
  }
  function change(up,del){
    mine.commit({up,del},{silent:true});update();surface.runs.clear();
    R.changed([]);
    R.nav=null;
  }
  function built(e){
    if(e.tiles){
      const up=e.tiles.flatMap(t=>t.up);
      const del=e.tiles.flatMap(t=>t.was).filter(b=>!up.some(u=>u.id===b.id)&&mine.get(b.id)).map(b=>b.id);
      change(up,del);
    }else if(e.k==="down")change([],[e.b.id]);
    else if(e.k==="move"&&e.to){
      const b={...e.b,...e.to,level:e.b.level};
      const free=tilesOf(b).every(([x,y])=>stackAt(x,y).every(s=>s.id===b.id));
      const placed=free?b:e.b;
      change([placed],[]);R.job(placed,"up",{moved:1,hands:R.haul?0:e.hands,src:e.yard});
    }else if(e.b){
      notify("Completed at home · "+e.b.type);
      campaign.note("built:"+e.b.id,"joseph");
    }
  }
  const C={R,keep(){
    try{storage.setItem(SAVE,JSON.stringify(saveHome(R)));this.bad=false;}
    catch(_){this.bad=true;notify("Home save failed. Free space before leaving.");}
  }};
  let previous="";
  function advance(seconds){
    while(seconds>1e-8){
      const part=Math.min(seconds,1.5);
      R.advance(part);
      seconds-=part;
      for(const e of R.events.splice(0)){
        if(e.type==="built")built(e);
        if(e.type==="trained")notify("Training finished at home");
        if(e.type==="firebell")notify("Fire at home");
      }
      if(R.traders?.news)R.traders.news.length=0;
      surface.woods.news.length=0;
      const alert=campaign.alert;
      if(alert&&alert!==previous){notify(alert);campaign.note(alert,"joseph");}
      previous=alert;
    }
  }
  return {C,mine,campaign,advance,notices};
}

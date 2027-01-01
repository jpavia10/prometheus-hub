/* Temporary bridge from a council's existing strategic samples to Fort's
   one Land / World. Home rendering and geography are not used here. No
   independent generator, extra settlement or second copy of its economy. */
import { Land, HN, CELL, MAP, PLOT, WATER } from "./land.js";
import { World } from "./world.js";
import { SIDE, xy } from "./kingdom-council.js";
import { localXY, STRIDE, ORIGIN } from "./kingdom-settlement.js";

export function territory({land:record,map,c}){
  const owner=record.id,blocks=c.settlement.buildings;
  const highways=[map.port,...c.sites.map(s=>s.at)].map(site=>
    map.trail(site).reverse().map(i=>localXY(...xy(i))));
  const index={v:1,version:c.geography,hash:c.geography,map:MAP,roads:[],kingdoms:true,
    plots:[{owner,center:[ORIGIN,ORIGIN],radius:PLOT/2,name:record.name,color:"#dbb77b",count:blocks.length}],
    landforms:[],highways};
  const L=new Land(index);
  const height=L.H=new Float32Array(HN*HN).fill(WATER-5),forest=L.F=new Uint8Array(HN*HN);
  const grid=i=>((i+.5)*CELL-ORIGIN)/STRIDE+48;
  const places=[map.center,...c.sites.map(s=>s.at)].map(xy);
  // The province's 96 x 96 strategic cells are the same ones on its chart.
  // Reserve level pads under its recorded buildings until authored maps land.
  for(let j=0;j<HN;j++){
    const y=grid(j);
    if(y<-.5||y>=SIDE-.5)continue;
    for(let i=0;i<HN;i++){
      const x=grid(i);
      if(x<-.5||x>=SIDE-.5)continue;
      const q=Math.round(y)*SIDE+Math.round(x),k=j*HN+i;
      const pad=places.findIndex(([u,v],a)=>Math.hypot(u-x,v-y)<(a===0?3.6:1));
      if(pad>=0){height[k]=1.25;continue;}
      const h=map.height[q];
      height[k]=h<=0?WATER-4:Math.min(22,.6+8*h);
      forest[k]=Math.round(map.forest[q]*255);
    }
  }
  const W=new World(index,L,{[owner]:blocks});
  W.active=owner;
  return W;
}

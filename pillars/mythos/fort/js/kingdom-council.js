/* Local strategy simulation for the campaign. The controller already
   serializes each land with the town. Save decisions and finite stocks there,
   regenerate the relief from its seed. No actors or network clients here.
   All geography, starting endowments, labour ratios and timing are provisional. */
import { establish, resident, assignWork } from "./kingdom-settlement.js";
import { noise } from "./kingdom-land.js";

export const SIDE=96, DAY=60;
export const PROFILES={
  rivergate:  {seed:81, gate:"sea",   capital:"Cliffmarket", focus:"food",  fertility:.21, wood:.02, ore:0},
  lantern_vale:   {seed:23, gate:"east",  capital:"Linden Hall", focus:"wood",  fertility:.07, wood:.23, ore:.05},
  ironwood:{seed:57, gate:"north", capital:"Stonewatch",  focus:"iron",  fertility:0, wood:.09, ore:.25},
  glass_reach: {seed:46, gate:"sea",   capital:"Stillwater",  focus:"stone", fertility:.05, wood:0, ore:.16}
};
const size=SIDE*SIDE, cap=n=>Math.min(1,Math.max(0,n));
export const xy=i=>[i%SIDE,Math.floor(i/SIDE)];
const center=(SIDE+1)*SIDE/2;
const goods=["food","wood","iron","stone"];
export function province(id) {
  const p=PROFILES[id], {seed,gate}=p;
  const height=new Float32Array(size), forest=new Float32Array(size);
  const yieldAt=Object.fromEntries(goods.map(g=>[g,new Float32Array(size)]));
  for(let i=0;i<size;i++){
    const [x,y]=xy(i), a=x/SIDE, b=y/SIDE;
    const n=(scale,s)=>noise(x/scale,y/scale,seed+s);
    const r=n(27,0)*.48+n(12,1)*.29+n(6,2)*.15+n(2,3)*.08;
    const d=Math.hypot(a-.5,b-.5);
    const coast=id==="rivergate" ? .28-Math.abs(a-.45)*.25-b*.55 :
      id==="glass_reach" ? .34-a*.42-b*.23 : -.12;
    const river=Math.abs(a-(.24+.12*Math.sin(b*6+seed)+.06*Math.sin(b*16+seed)+.06*n(5,7)));
    const h=height[i]=.58*(r-.22)+p.ore*(a+.3-b*.4)-Math.max(coast,0)*1.85
      -Math.max(0,1-river*27)*.36 + Math.max(0,.13-d);
    if(h<=0) continue;
    const trees=forest[i]=cap((n(13,5)*.78+n(4,6)*.22+p.wood-.38)*2.5-h*.48);
    yieldAt.food[i]=cap(.8+p.fertility-.48*trees-Math.abs(h-.12)*1.45+.17*n(9,2));
    yieldAt.wood[i]=trees;
    yieldAt.iron[i]=cap(h*.94+p.ore+.42*n(6,20)-.2);
    yieldAt.stone[i]=cap(h*1.66+.31*n(18,21)-.06);
  }
  // Only open sea connected to a boundary can receive a ship.
  const ocean=new Uint8Array(size), sea=[], seaward=new Int16Array(size).fill(-1);
  for(let i=0;i<size;i++){
    const [x,y]=xy(i);
    if((x===0||y===0||x===SIDE-1||y===SIDE-1)&&height[i]<=0){ocean[i]=1;sea.push(i);}
  }
  for(let j=0;j<sea.length;j++){
    const i=sea[j];
    for(const k of [i-1,i+1,i-SIDE,i+SIDE]){
      if(k<0||k>=size||Math.abs(i%SIDE-k%SIDE)>1||ocean[k]||height[k]>0) continue;
      ocean[k]=1;seaward[k]=i;sea.push(k);
    }
  }
  // A single flood fill makes the capital, works and gate reachable.
  const parent=new Int16Array(size).fill(-1), open=[center];
  parent[center]=center;
  let port=center, best=-Infinity;
  for(let j=0;j<open.length;j++){
    const i=open[j], [x,y]=xy(i);
    let wet=false;
    for(const k of [i-1,i+1,i-SIDE,i+SIDE]){
      if(k<0||k>=size||Math.abs(x-k%SIDE)>1) continue;
      if(height[k]<=0){ if(ocean[k]) wet=true; continue; }
      if(parent[k]<0){parent[k]=i;open.push(k);}
    }
    const score=gate==="sea" ? (wet ? -Math.hypot(x-50,y-13) : -Infinity) :
      gate==="north" ? y-Math.abs(x-50)*.6 : -x-Math.abs(y-46)*.6;
    if(score>best){port=i;best=score;}
  }
  function trail(i){
    const path=[];
    while(i!==center && parent[i]>=0){path.push(i);i=parent[i];}
    return path.concat(center);
  }
  function site(g,occupied){
    let at=-1, best=0;
    for(const i of open){
      const [x,y]=xy(i), d=Math.hypot(x-48,y-48);
      if(d<16 || d>38 || occupied.some(j=>Math.hypot(x-j%SIDE,y-Math.floor(j/SIDE))<16)) continue;
      const score=yieldAt[g][i]*(1-d/150);
      if(score>best){best=score;at=i;}
    }
    return at;
  }
  // Trace the navigable channel from the harbour to the open boundary.
  const channel=[];
  if(gate==="sea"){
    let i=[port-1,port+1,port-SIDE,port+SIDE].find(k=>ocean[k]);
    while(i>=0){channel.push(i);i=seaward[i];}
  }
  return {p,height,forest,ocean,center,port,trail,site,yieldAt,channel};
}
function settle(map,day) {
  const sites=[];
  for(const good of goods){
    const at=map.site(good,sites.map(s=>s.at));
    if(at<0) throw new Error("No accessible "+good+" site");
    sites.push({at,good,level:1,workers:0,reserve:Math.floor(1900*map.yieldAt[good][at])+350});
  }
  const stock={food:85,wood:28,stone:25,iron:16,gold:60};
  stock[map.p.focus]+=48;
  return {version:1,day,stock,sites,population:46+map.p.seed%28,
    soldiers:map.p.gate==="north"?12:4,goal:"Surveying the land",order:null,convoy:null,journeys:0};
}
export const storageLimit=site=>120+60*site.level;

function govern(map,land,c) {
  const {stock:s,sites}=c, martial=land.personalityId==="military";
  const target=Math.ceil(c.population/6);
  const shortage=s.food<target*3;
  const expansion=sites.find(u=>u.good===map.p.focus);
  const mobilize=martial && c.soldiers<Math.floor(c.population*.27);
  const reserve=shortage || s.food<target*5 ? "food" : s.wood<30 ? "wood" : s.stone<24 ? "stone" :
    mobilize ? "iron" : map.p.focus;
  c.goal=shortage ? "Refilling the granaries" : mobilize ? "Training the guard" :
    ({food:map.p.gate==="sea"?"Provisioning the fleet":"Laying in winter grain",wood:"Working the timberlands",stone:"Dressing stone for export",iron:"Stocking the armoury"})[reserve];
  if(!shortage && mobilize && s.iron>=5 && s.gold>=2 && c.population>c.soldiers+1){
    s.iron-=5;s.gold-=2;c.soldiers++;
    c.chronicle.push({day:c.day,event:"enlistment",strength:c.soldiers});
  }
  if(c.population>=8 && !shortage && !c.order && expansion.level<4 && s.wood>=30 && s.stone>=24 && s.gold>=5){
    s.wood-=18;s.stone-=14;s.gold-=5;c.order={good:expansion.good,days:3};
  }
  const adults=c.people.filter(p=>c.day-p.born>=16*365).length;
  let labour=Math.max(0,Math.floor(Math.min(adults,c.population)*.62)-c.soldiers-(c.convoy?.people?.length||0));
  c.builders=0;
  if(c.order && labour>=4 && !shortage){
    labour-=4;c.builders=4;
    if(--c.order.days===0){
      expansion.level++;
      c.settlement.buildings.find(b=>b.site===expansion.good).level=expansion.level;
      c.chronicle.push({day:c.day,event:"expanded",site:expansion.good,level:expansion.level});
      c.order=null;
    }
  }
  const priority=site=>(site.good===reserve?6:0)+(site.good==="food"?4:0)+(site.good===map.p.focus?1:0);
  const queue=[...sites].sort((a,b)=>priority(b)-priority(a));
  for(const site of queue){
    const {good,at,level}=site;
    // Leave space for an unsold shipment coming back.
    const away=c.convoy?.good===good ? c.convoy.units : 0;
    const room=storageLimit(site)-s[good]-away;
    site.workers=room>0 && site.reserve>0 ? Math.min(labour,level*3+(good===reserve?8:good==="food"?6:1)) : 0;
    labour-=site.workers;
    const made=Math.max(0,Math.min(room,site.reserve,Math.floor(site.workers*map.yieldAt[good][at]*1.8)));
    s[good]+=made;
    if(good!=="food") site.reserve-=made;
  }
  c.rations=Math.min(target,s.food); s.food-=c.rations;
  if(c.rations===target && s.food>target*4 && c.day%5===0 && c.population<120) resident(c,land,true);
  assignWork(c);
}

export class Council {
  constructor(controller,now=0){
    this.controller=controller;
    this.realms=[];
    for(const land of controller.lands.values()){
      if(!Object.hasOwn(PROFILES,land.id)) continue;
      const map=province(land.id);
      if(!land.country) land.country=settle(map,Math.floor(now/DAY));
      establish(land.country,land,map,xy);
      this.realms.push({land,map,c:land.country});
    }
  }
  advance(now){
    const day=Math.floor(now/DAY);
    for(const {land,map,c} of this.realms){
      // Limit catch-up per frame and resume at the saved day. No repeated
      // output from loading a map or inspecting a neighbour.
      const until=Math.min(day,c.day+14);
      while(c.day<until){ c.day++; govern(map,land,c); }
    }
  }
}

/* Inventory and local construction loads count individual units. Each rack
   reserves its own footprint. A count change cannot move its neighbours.
   The account keeps any excess, independently of the space in the picture. */
import { placeLots, rackPlan } from "./granary.js";
import { MAT } from "./build.js";
import { coreOf } from "./plan.js";
import { KINDS, sortAt } from "./timber.js";
import { effectiveBuilding, allocateStorage } from "./inventory.js";
import { campYard, mark } from "./camp-stock.js";
import { emptying } from "./camp-moving.js";

const outdoor=5;
const racks = [
  // material, centre X, column pitch, rows deep, layer height, columns, layers, model scale
  ["logs", -1.285, .023, 2, .021, 15, 17, .49],
  ["beams", -.593, .018, 2, .0176, 16, 20, .55],
  ["planks", -.294, .028, 2, .010, 10, 34, 1],
  ["stone", .445, .036, 10, .024, 16, 14, .51],
  ["iron", 1.285, .022, 9, .012, 15, 12, .6],
  // These racks are only used in the open camp.
  ["food", -.89, .046, 9, .036, 19, 6, .59],
  ["gold", -.246, .034, 16, .027, 10, 6, .6],
  ["firewood", .206, .023, 3, .019, 16, 12, 1],
  ["brick", .632, .035, 8, .019, 12, 10, 1],
  ["ashlar", 1.128, .049, 6, .029, 11, 9, 1]
];
// Keep all three .28-wide doorways open. At the right end of the yard
// the old exposed iron stack gives way to four short masonry and ore bins.
// The final two fields give the local depth centre and occupied length.
const apron = [
  ...racks.slice(0,4),
  ["brick",1.192,.035,4,.019,4,11,1,.592,.215],
  ["ashlar",1.378,.049,3,.029,3,8,1,.592,.216],
  ["ore",1.192,.038,6,.027,4,8,1,.849,.241],
  ["coal",1.378,.038,6,.027,4,8,1,.849,.241]
];
export const outside = new Set(apron.map(r=>r[0]));
function rubble(B,c) {
  B.box(0,0,0,.035,.026,.036,{m:MAT.RUBBLE,c,ao:1,taper:.007});
  B.fine(()=>B.box(.004,.022,.003,.015,.006,.016,{m:MAT.RUBBLE,c,ao:.8,taper:.003}));
}
export function sawn(B,w,h,l,c,end) {
  B.box(0,0,0,w,h,l,{m:MAT.BARE,c,ao:1});
  for(const s of [-1,1]) {
    const z=s*(l/2+.0005), q=[[-w/2,.0006,z],[w/2,.0006,z],[w/2,h-.0006,z],[-w/2,h-.0006,z]];
    B.poly(s>0?q:q.reverse(),{m:MAT.BARE,c:end,ao:1});
  }
}
export const yardModels = {
  yard_ore(B) { rubble(B,"#8a5743"); },
  yard_coal(B) { rubble(B,"#403d39"); },
  // Sawn timber one can tell from a block: a hair of air between the pieces, and
  // the pale ends the saw has left. The same in the store, on a cart and at a
  // building site. Logs keep the bark of their tree (traffic.js, timber.js).
  yard_planks(B) { sawn(B,.0262,.0092,.236,"#cdb083","#e4cda6"); },
  yard_firewood(B) { B.box(0,0,0,.022,.018,.131,{c:"#714829",ao:1,taper:.003}); },
  yard_brick(B) { B.box(0,0,0,.034,.018,.05,{c:"#b35936",ao:1,taper:.001}); },
  yard_ashlar(B) { B.box(0,0,0,.048,.028,.071,{c:"#c3bca6",ao:1,taper:.002}); }
};
const measures = new Map([...racks,...apron].map(([g,,pitch,,rise,,,scale]) =>
  [g,{pitch,rise,scale,kit:yardModels["yard_"+g]?"yard_"+g:"p_"+g}]));
export const gauge = g => measures.get(g);
export function depots(R,town=R.w.town()) {
  return town.filter(b=>b.type==="warehouse"&&b.foot&&effectiveBuilding(R,b));
}
export function yardShares(have, houses, camp, weight=b=>b?.level||1, allocated=null) {
  const list=houses.length?houses:camp?[null]:[];
  const total=list.reduce((n,b)=>n+weight(b),0);
  let prev=0;
  const offsets={};
  return list.map((b,i)=>{
    const share=allocated?.[i];
    const end=prev+weight(b), f=b?.foot, k=f?.[5]&&coreOf(f[5]);
    const x=b?b.x-f[0]+(k?k.i+k.w/2:f[2]/2):camp[0];
    const z=b?b.y-f[1]+(k?k.j+k.d/2:f[3]/2):camp[1];
    const bays=[];
    for(const rack of b?apron:racks){
      const [g,,,,,cols,layers]=rack;

      const n=Math.max(0,Math.floor(have[g]||0));
      const offset=share?(offsets[g]||0):Math.floor(n*prev/total);
      const count=share?(share.goods[g]||0):Math.floor(n*end/total)-offset;
      offsets[g]=offset+count;
      if(count)bays.push({g,count,total:n,shown:Math.min(count,cols*rack[3]*layers),offset,rack});
    }
    const inside = {...share?.shelter};
    if(b) for(const [g,v] of Object.entries(share?.goods||have)) {
      if(outside.has(g)||!(v>=1)) continue;
      const n=Math.floor(v);
      const amount=share?n:Math.floor(n*end/total)-Math.floor(n*prev/total);
      if(amount)inside[g]=(inside[g]||0)+amount;
    }
    prev=end;
    return {b,x,z,up:k?.up||0,yaw:(f?.[4]||0)*Math.PI/2,bays,inside,share};
  });
}
export function placeRack(bay,covered,timber,emit) {
  const {g,shown,rack,offset}=bay, [,centre,pitch,depth,rise,cols,,scale]=rack;
  const origin=covered ? (rack[8]??.723) : racks.indexOf(rack)<outdoor ? -.26 : .26;
  // Timber.all also counts the mill tray and loads on the way back.
  // This index covers only logs in the stores, across all warehouse bays.
  const logs=g==="logs"&&timber?(bay.total??timber.all()):0;
  // Build one rick to working height before laying the next. Spreading a
  // partial shipment across the whole apron made the loose goods look tiled.
  const wide=Math.min(5,cols),deep=Math.min(4,depth), first=Math.min(7,rack[6]);
  let i=0;
  for(let lift=0;lift<rack[6];lift+=first)
  for(let across=0;across<cols;across+=wide)
  for(let back=0;back<depth;back+=deep)
  for(let level=lift;level<Math.min(lift+first,rack[6]);level++)
  for(let row=back;row<Math.min(depth,back+deep);row++)
  for(let col=across;col<Math.min(cols,across+wide);col++){
    if(i===shown)return;
    const x=centre+(col-(cols-1)/2)*pitch;
    const z=origin+(row-(depth-1)/2)*(rack[9]??.492)/depth;
    const {kit}=gauge(g);
    const kind=g==="logs"&&timber?sortAt(timber.stock,offset+i+.5,logs):"";
    emit(kit+kind,x,rise*level,z,scale,i++);
  }
}
function openGround(camp,L){
  if(!camp)return null;
  // Re-site the racks together if the player has built on part of the
  // starting ground. Check the corners too, not just the centre tent.
  for(const [u,v] of [[0,0],[0,2],[0,-2],[3,0],[-3,0],[3,2],[-3,2],[3,-2],[-3,-2]]){
    const x=camp[0]+u,z=camp[1]+v;
    let clear=true;
    for(let X=Math.floor(x-1.48);X<=Math.floor(x+1.48);X++)
      for(let Z=Math.floor(z-.505);Z<=Math.floor(z+.505);Z++)
        if(L.name(X,Z))clear=false;
    if(clear)return [x,z];
  }
  return null;
}
// One common projection for the map, the roof-off view and the stock sheet.
// A warehouse can shelter the base ration but never adds to food capacity.
export function townStores(R,delta={},L) {
  const town=R.w.town(), houses=depots(R,town), held={...R.haul.kept()};
  for(const g in delta)held[g]=Math.max(0,(held[g]||0)+delta[g]);
  const allocation=allocateStorage(R,{town,held,pack:false});
  const open=houses.length?null:L?openGround(R.w.camp,L):R.w.camp;
  const shares=new Map(allocation.warehouses.map(s=>[s.id,s]));
  const yards=houses.length ? yardShares(held,houses,null,undefined,houses.map(b=>shares.get(b.id)))
    : yardShares(allocation.camp.goods,[],open);
  return {...allocation.food,yards,warehouses:houses.length,allocation};
}

function paintGranary(sites,q,floor) {
  const {S,L}=sites, {b}=q, f=b.foot, k=f?.[5]&&coreOf(f[5]);
  if(!b.foot||!q.count||!Number.isFinite(b.x)||!Number.isFinite(b.y))return;
  const x=b.x-f[0]+(k?k.i+k.w/2:f[2]/2),z=b.y-f[1]+(k?k.j+k.d/2:f[3]/2);
  const [u,v]=S.project(x,L.heightAt(x,z),z), margin=Math.max(200,2*S.cam.z);
  if(u < -margin||v < -margin||u>S.w+margin||v>S.h+margin)return;
  const yaw=(f[4]||0)*Math.PI/2, c=Math.cos(yaw),s=Math.sin(yaw);
  const ground=sites.ground({x0:b.x-f[0],y0:b.y-f[1],plan:f[5]||"11/11"})+(k?.up||0)*floor;
  // Keep the same cache key while a different shelf is being consumed.
  const {yard}=rackPlan(q);
  if(!yard.length)return;
  S.laid.heap("g"+b.id,[x,z,ground,yaw,...yard.map(p=>p.kit)].join("/"),add=>{
    placeLots(yard,true,(kit,a,h,d)=>add(kit,x+c*a+s*d,ground+h,z-s*a+c*d,yaw,.42,1));
  });
}
export function paintStock(sites,floor,delta={}) {
  const {R,S,L}=sites;
  if(R.free)return;
  let plan=townStores(R,delta,L);
  /* what the refugees brought lies where they put it, and is carried from there into the first store that stands (camp-stock.js, camp-moving.js) */
  const own=R.opening?.journey, seen=own&&emptying(R,plan,delta,d=>townStores(R,d,L)); if(seen)plan=seen.plan;
  for(const q of plan.granaries)paintGranary(sites,q,floor);
  if(own)seen.camp?campYard(sites,seen.camp):mark(S,false);
  for(const {x,z,b,yaw,up,bays} of plan.yards){
    if(own&&!b)continue;
    const [u,v]=S.project(x,L.heightAt(x,z),z), margin=Math.max(200,2.2*S.cam.z);
    if(u < -margin||v < -margin||u>S.w+margin||v>S.h+margin)continue;
    const c=Math.cos(yaw),s=Math.sin(yaw), f=b?.foot;
    const ground=b?sites.ground({x0:b.x-f[0],y0:b.y-f[1],plan:f[5]||Array(f[3]).fill("1".repeat(f[2])).join("/")})+.03+up*floor:null;
    for(const bay of bays){
      const wood=bay.g==="logs"&&R.timber?KINDS.map(k=>Math.floor(R.timber.stock[k]||0)).join():"";
      const sig=[x,z,yaw,ground,bay.shown,bay.offset,wood,wood?bay.total:0].join("/");
      S.laid.heap("rack/"+(b?.id||"camp")+"/"+bay.g,sig,add=>{
        placeRack(bay,!!b,R.timber,(kit,a,h,d,scale,i)=>{
          const X=x+c*a+s*d, Z=z-s*a+c*d;
          add(kit,X,(ground??L.heightAt(X,Z)+.006)+h,Z,yaw,i*.618%1,scale);
        });
      },true);
    }
  }
  return plan.warehouses;
}
export function yardLine(R) {
  if(R.free||!R.haul?.kept)return "";
  const {yards,warehouses,granaries}=townStores(R);
  const totals=new Map();
  for(const q of yards) for(const {g,count,shown} of q.bays){
    const t=totals.get(g)||[0,0]; t[0]+=shown;t[1]+=count;totals.set(g,t);
  }
  return (warehouses?"Warehouse yards · sheltered beams and planks · iron and finished wares inside":"Open camp")+
    (granaries.length?" · "+granaries.reduce((n,q)=>n+q.count,0)+" food in granaries":"")+
    " · "+Array.from(totals,([g,[shown,total]])=>shown+" "+g+(total>shown?" (+"+(total-shown)+" in reserve)":"")).join(" · ");
}

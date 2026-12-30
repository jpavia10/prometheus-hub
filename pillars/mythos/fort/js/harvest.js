/* One strip drives the people and the camera. The harvest at the field
   edge belongs to the field yard until the hauler actually collects it. */
import { CROPS, STAGE } from "./fields.js";
import { TYPES } from "./pieces.js";
import { PIECE } from "./goods.js";
import { MAT as M } from "./build.js";
import { parcelKit } from "./granary.js";
import { FIELDRIG } from "./fieldkit.js";
import { lane, Way } from "./fieldcrew.js";

const pi=Math.PI;
const seed=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)};
export const fieldSeed=f=>seed(f.x0*3.1+f.y0*7.7);

// The same line over the field that the people on it walk (fieldcrew.js), for
// the camera: where hand r of the crew is, or null when no tile there is his.
export function fieldLane(f,N,r=0){
  const {s,p,i,k}=N, team=f.ph!=="reap", m=s.R.length;
  if(r>=m)return null;
  const v=lane(p,f.dir,r,team?{nest:1,bulge:f.ph==="plough"?.45:.38}:{});
  v.way=v.way||new Way(v.P);
  const o=v.way.at(v.from[i]+k*v.span[i],{i:0}), row=Math.floor(f.dir?o.x:o.z);
  if(!s.turn && !s.T.some(t=>t[1-f.dir]===row && t[f.dir]===s.a))return null;
  return {x:o.x,z:o.z,angle:o.a};
}

const ears={
  wheat:["#bf8334","#ffda83",1], rye:["#987144","#c59d67",1.16],
  barley:["#b5762c","#eca751",.92], oats:["#bf9a55","#f8e1ab",1.06]
};
const fibre=["flax","hemp","tops"];
export const HARVEST_PARTS={...FIELDRIG};
function sheaf(B,crop,n){
  const [straw,ear,len]=ears[crop], radius=.031*Math.sqrt(n/PIECE);
  const count=B.lod?4:n*2+3;
  const stalk={m:M.PLANK,c:straw,ao:1},heads={...stalk,c:ear};
  for(let i=0;i<count;i++){
    const a=i*2.4, r=radius*Math.sqrt((i+.4)/count),x=Math.cos(a)*r,y=Math.sin(a)*r;
    const p=(k,z)=>[x*k,radius+y*k*.78,z*len];
    const at=p(.55,.004), end=p(.94,.059+seed(i)*.011);
    const w=(B.lod?.018:.009)*Math.sqrt(n/PIECE);
    B.bar(p(.95,-.077+seed(i+2)*.012),at,w,stalk);
    B.bar(at,end,w,stalk);
    B.bar(end,p(1,.089+seed(i+6)*.012),w*1.44,heads);
    if(!B.lod && (crop==="rye"||crop==="barley"))B.bar(p(1,.086),p(1.12,.108),.0016,heads);
  }
  for(const z of [-.018,.016])B.log([0,radius,z],[0,radius,z+.006],radius*.91,
    {m:M.CLOTH,c:"#79502c",ao:1});
}
for(const crop of Object.keys(ears))for(let n=1;n<=PIECE;n++)
  HARVEST_PARTS["cut_"+crop+"_"+n]=B=>sheaf(B,crop,n);

// Linked lengths of raised timber keep the cut ears off the wet earth.
const plank={m:M.PLANK,c:"#9e673f",ao:1},foot={...plank,c:"#613e27"};
HARVEST_PARTS.harvestSkid=B=>{
  for(const u of [-.35,0,.35])B.box(u,-.014,0,.048,.037,.233,foot);
  for(let n=-2;n<=2;n++)B.box(0,.023,n*.048,.842,.012,.044,{...plank,c:n%2?"#b78452":"#a57042"});
  for(const side of [-1,1]){
    B.box(side*.415,.034,0,.016,.016,.234,foot);
    B.fine(()=>{for(const z of [-.091,.091])B.cyl(side*.35,.035,z,.004,.003,6,{m:M.METAL,c:"#524138"});});
  }
};
export function rowsUsed(lots){
  return Math.min(4,Math.ceil(lots.reduce((s,[,n])=>s+Math.ceil(n/PIECE),0)/8));
}
export function fieldSkid(F,f){
  const y=F.R.yards?.get("field|"+f.id);
  if(!y)return null;
  const rows=rowsUsed(pileLots(y));
  return rows?{x:y.x,z:y.y,rows}:null;
}

// Partition whole units. A nearly empty final bundle has fewer stems.
// Additional stock beyond the display area remains in the readout.
export function harvestLots(y){
  const lots=[];
  let remaining=Math.max(0,y?.goods?.food||0);
  for(const [kind,count] of Object.entries(y?.kinds||{})){
    const n=Math.min(remaining,Math.max(0,count));
    if(n>=1 && (ears[kind]||kind==="beans"||kind==="greens"))lots.push([kind,Math.floor(n)]);
    remaining-=n;
  }
  for(const g of fibre)if(y?.goods?.[g]>=1)lots.push([g,Math.floor(y.goods[g])]);
  return lots;
}
// The yard owns a sheaf from the moment it is cut (fields.js), but it still
// stands in its stook until somebody carries it in. What is seen out there,
// or on a shoulder, is not drawn a second time on the pile.
const OUT=new WeakMap();
export function stillOut(y,crop,sheaves){
  if(!y)return;
  const o=OUT.get(y);
  if(!sheaves){if(o)OUT.delete(y);return;}
  if(o){o.crop=crop;o.n=sheaves;}else OUT.set(y,{crop,n:sheaves});
}
export function pileLots(y){
  const lots=harvestLots(y), o=y&&OUT.get(y);
  if(!o)return lots;
  const ware=CROPS[o.crop]?.ware, all=ware?Object.values(ware).reduce((a,b)=>a+b,0):1;
  return lots.map(([k,n])=>[k,n-Math.round(o.n*PIECE*(ware?(ware[k]||0)/all:k===o.crop?1:0))]).filter(([,n])=>n>=1);
}
export function harvestStack(lots){
  const pieces=[],reserve={}, rows=rowsUsed(lots);
  for(const [kind,total] of lots){
    let left=total;
    while(left>0 && pieces.length<96){
      const n=Math.min(PIECE,left), grain=!!ears[kind], raw=fibre.includes(kind);
      const kit=grain?"cut_"+kind+"_"+n:raw?"p_"+kind:parcelKit(kind,n);
      const i=pieces.length%32,layer=Math.floor(pieces.length/32);
      pieces.push({kind,n,kit,u:(i%8-3.5)*.1,v:(Math.floor(i/8)-(rows-1)*.5)*.245,
        h:.036+layer*.064,a:(Math.floor(i/8)%2)*pi+(seed(i+11)-.5)*.09,k:raw?Math.cbrt(n/PIECE):1});
      left-=n;
    }
    if(left)reserve[kind]=left;
  }
  return {pieces,reserve};
}
export function layHarvest(Q,L,id,y){
  const lots=pileLots(y);
  if(!lots.length)return;
  Q.heap(id,[y.x,y.y,...lots].join("/"),add=>{
    const {pieces}=harvestStack(lots), rows=rowsUsed(lots);
    const top=Array.from({length:rows},(_,i)=>{
      const z=y.y+(i-(rows-1)*.5)*.245;
      const h=Math.max(...[-.38,0,.38].map(u=>L.heightAt(y.x+u,z)));
      add("harvestSkid",y.x,h,z,0,.4);
      return h;
    });
    pieces.forEach((p,i)=>add(p.kit,y.x+p.u,top[Math.floor(i/8)%4]+p.h,y.y+p.v,p.a,.43,p.k));
  });
}

// Repack the same bundles on the cart. The outbound reservation has no
// visible cargo while the load still belongs to the field.
export function cropCart(h){
  if(!h.harvestFrom || !h.load || !["back","put"].includes(h.st))return null;
  const {pieces}=harvestStack(harvestLots({goods:h.load,kinds:h.cropLoad}));
  return pieces.map((p,i)=>[p.kind,(i%3-1)*.081,((i%6<3)?-1:1)*.103,
    .106+Math.floor(i/6)*.065,p.kit,p.k*.95,i]);
}

export function fieldCarrier(R,f,prior){
  const source="field|"+f.id;
  const busy=h=>h?.harvestFrom===source && (h.st==="back"||h.st==="put") && h.load;
  const hands=R.haul?.hands||[];
  if(busy(prior)&&hands.includes(prior))return prior;
  return hands.find(h=>h.cart&&busy(h))||hands.find(busy);
}

export function fieldView(F,f,focus,side,carrier){
  const yaw=(f.dir?pi/2:0)-.37+side*pi/2;
  if(focus===0){
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    return {x:f.x0+f.w/2,z:f.y0+f.d/2,yaw,wide:c*f.w+s*f.d+.5,tall:(s*f.w+c*f.d)*.84+.8,lift:.05};
  }
  if(focus===3 && carrier){
    const h=carrier, cart=h.cart&&Number.isFinite(h.bx)&&Number.isFinite(h.by);
    return {x:cart?(h.bx+h.x)/2:h.x,z:cart?(h.by+h.y)/2:h.y,yaw,wide:cart?1.72:1.04,tall:cart?1.32:.95,lift:.12};
  }
  if(focus>=2){
    const [x,z]=F.yard(f);
    const rows=fieldSkid(F,f)?.rows||0;
    return {x,z,yaw,wide:rows>2?1.48:1.20,tall:rows>2?1.23:.9,lift:.09};
  }
  const N=F.now(f);
  if(N){
    for(let r=0;r<N.p.n;r++){
      const p=fieldLane(f,N,r);
      if(p){
        const plough=f.ph==="plough", d=plough?.13:0;
        return {x:p.x+d*Math.sin(p.angle),z:p.z+d*Math.cos(p.angle),yaw,
          wide:plough?1.42:1.07,tall:plough?1.15:.88,lift:.12};
      }
    }
  }
  // Always look at a planted tile, even for L-shaped fields with empty centres.
  const t=f.tiles[Math.floor(f.tiles.length/2)];
  return {x:t[0]+.5,z:t[1]+.5,yaw,wide:1.35,tall:1.14,lift:f.crop==="hemp"?.16:.08};
}

export function fieldLabel(R,f,focus,carrier){
  const F=R.fields, y=R.yards?.get("field|"+f.id);
  if(focus===3){
    if(!carrier)return ["Waiting for pickup","The camera follows a load when it leaves"];
    const b=R.blocks().get(carrier.store), dest=b?TYPES[b.type]?.label:"Camp";
    const cargo=harvestLots({goods:carrier.load,kinds:carrier.cropLoad}).map(([k,n])=>n+" "+k).join(" · ");
    return [carrier.st==="put"?"Unloading at "+dest:(carrier.cart?"Cart to ":"Porter to ")+dest,
      cargo||"Less than one unit"];
  }
  if(focus===2){
    const lots=harvestLots(y),text=lots.map(([g,n])=>n+" "+g).join(" · ");
    let loaded=0;
    for(const h of R.haul?.hands||[])if(h.harvestFrom===y?.k && y && (h.st==="back"||h.st==="put"))
      loaded+=Object.values(h.load||{}).reduce((s,n)=>s+n,0);
    const total=lots.reduce((s,[,n])=>s+n,0);
    const reserve=total>96*PIECE || (lots.length>1&&lots.reduce((s,[,n])=>s+Math.ceil(n/PIECE),0)>96);
    return [text||"No harvest awaiting pickup",(reserve?"Some in reserve · ":"")+
      (loaded>=1?Math.floor(loaded)+" in transit":text?"At the field edge":"No loads in transit")];
  }
  const phase={plough:"Ploughing",sow:"Sowing",reap:"Harvesting",rest:"Fallow"}[f.ph];
  const plan=F.plan(f),stage=F.stage(f);
  const task=plan?phase+" · "+Math.floor(f.t/plan.W*100)+"%":
    phase||STAGE(f.crop,stage)+" · Stage "+(stage+1)+" of 5";
  const note=f.ph==="rest"?"Soil recovering":f.want!==f.crop?"Next choice · "+CROPS[f.want].name:
    f.turn?"Crop rotation on":"Single crop";
  return [task,"Soil "+Math.round(100*f.soil)+"% · "+note];
}

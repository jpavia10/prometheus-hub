/* Mill and bakehouse work samples a batch already paid for by Trades.
   No frame timer, synthetic inventory, recipe constants or save fields. */
import { MAT as M, tone } from "./build.js";
import { CORE_K } from "./estate.js";
import { localRig, timberOrigin } from "./milldrive.js";


const tau=2*Math.PI, unit=n=>Math.min(1,Math.max(0,n)), ease=n=>unit(n)**2*(3-2*unit(n));
const wood={m:M.PLANK,c:"#99572d",ao:1},dark={...wood,c:"#512e1f"},light={...wood,c:"#d39c55"};
const iron={m:M.METAL,c:"#433d34",ao:1},brass={...iron,c:"#dfa744"},flour={m:M.PLASTER,c:"#fff1c9",ao:1};
const bun={m:M.HAY,c:"#e49e41",ao:1}, stone={m:M.ASHLAR,c:"#b6ab93",ao:1};
const wait={still:"Waiting for workers",enough:"Demand met",full:"Waiting for pickup",wait:"Waiting for supplies"};
export const FOOD_WORK = {
  windmill:["Windmill","Stones","Post mill","Raised mill","Tower mill"],
  watermill:["Watermill","Stones","Mill race","Wheel house","Water mill"],
  bakery:["Bakery","Oven","Clay oven","Brick oven","Twin ovens"]
};
export const foodShop=type=>Object.hasOwn(FOOD_WORK,type);
export const stoneFloor=type=>type==="windmill"?1:0;

export function breadWork(R,y){
  const {b,run}=y, oven=b.type==="bakery";
  const input=run?.need?.flour?"flour":"grain";
  const halt=R.stopped?.[b.id]?"Production paused":R.fires?.shut(b.id)?"Closed by fire":
    R.instant?"Instant mode":!(R.trades?.pace(y)>0)?"Waiting for workers":"";
  const p=run?.T>0 && Number.isFinite(run.t)?unit(run.t/run.T):0;
  const active=!!run&&!halt&&p<1;
  let stage=halt||(!run&&(wait[y.why]||"Waiting for a batch"));
  if(!run&&!halt&&y.why==="wait")stage=oven?(R.has?.windmill||R.has?.watermill?"Waiting for flour":"Waiting for flour or grain"):"Waiting for grain";
  if(!run&&!halt&&!oven&&!R.has?.bakery)stage="A bakery would use the flour";
  if(!stage)stage=oven?(p<.18?input==="flour"?"Kneading dough":"Working coarse dough":p<.32?"Loading the hearth":p<.74?"Baking":p<.88?"Drawing the bread":"Cooling on the board"):
    p<.1?"Feeding grain":p<.84?"Grinding grain":p<.94?"Clearing the stones":"Bagging flour";
  return {p,active,stage,input,charge:run?.need?.[input]||0,output:run?.out?.[oven?"food":"flour"]||0};
}
export function foodLabel(R,y){
  const q=breadWork(R,y), oven=y.b.type==="bakery", g=oven?"food":"flour";
  const ready=Math.floor(y.goods?.[g]||0), batch=q.output+(oven?" rolls":" flour");
  const detail=y.run?q.charge+" "+q.input+" → "+batch+" · "+Math.floor(q.p*100)+"%":
    Object.entries(y.tray||{}).filter(([,n])=>n>=1).map(([k,n])=>Math.floor(n)+" "+k).join(" · ");
  return [q.stage,(detail?detail+" · ":"")+ready+" awaiting pickup"];
}

// The porter only has a load after take(). A request is not a delivery.
// Trays exclude paid inputs. A batch has no finished output until receipt.
export function foodStock(R,y){
  const oven=y.b.type==="bakery", output=oven?"food":"flour";
  const inbound={};
  for(const h of R.trades?.hands||[]){
    if(h.y!==y.k || (h.st!=="bring"&&h.st!=="tip") || !(h.n>0))continue;
    inbound[h.g]=(inbound[h.g]||0)+h.n;
  }
  const amount=goods=>["grain","flour"].filter(g=>goods?.[g]>=1)
    .map(g=>Math.floor(goods[g])+" "+g).join(" + ");
  const ready=Math.floor(y.goods?.[output]||0), supplies=amount(y.tray);
  const incoming=amount(inbound), reserved=amount(y.run?.need);
  return [ready+" "+(oven?(ready===1?"roll":"rolls"):"flour")+" awaiting pickup",
    [supplies?supplies+" on hand":"Tray empty",reserved&&reserved+" in use",incoming&&incoming+" inbound"].filter(Boolean).join(" · ")];
}

// Focus on the working face. The machinery cannot be seen through the
// water wheel or through the back of the oven. Full rotations stay in Yard.
export function foodAngle(type,focus,side) {
  if(!focus)return -.24+side*Math.PI/2;
  if(type==="bakery")return (focus===1?[.57,1.14,-.43,.06]:[-.52,.03,.63,-1.05])[side];
  if(focus===2)return (type==="windmill"?[.94,1.42,.33,1.91]:[.18,-.46,.71,-.93])[side];
  if(type==="watermill")return [-.33,-1.31,-2.35,3.12][side];
  return -.38+side*Math.PI/2;
}

// Tooth centres share a pitch. The pinion starts in the opposite gap.
// An eccentric on the runner spindle shakes the shoe twice per turn.
const bigX=-.118, pitch=.0049, bigN=24, smallN=12, smallX=bigX+pitch*(bigN+smallN), z=-.044;
export function stonePose(p){
  const t=unit((p-.025)/.92);
  const turn=tau*6*t, spindle=Math.PI/smallN-turn*bigN/smallN;
  return {turn,spindle,shoe:.007*Math.sin(2*spindle),
    feed:1-ease((p-.07)/.75),meal:ease((p-.14)/.78),flow:p>.07&&p<.82};
}
function gear(B,n,metal){
  const r=n*pitch, rim=r-.011;
  B.lathe(0,0,[[rim-.011,-.012],[rim,-.012],[rim,.012],[rim-.011,.012],[rim-.011,-.012]],n,metal?iron:dark);
  for(let i=0;i<n;i++){
    B.at(0,0,0,tau*i/n,()=>{
      B.box(0,-.009,r-.002,.013,.018,.021,metal?brass:light);
      if(!(i%(n/6))){
        B.box(0,-.008,rim/2,.012,.016,rim,metal?iron:wood);
        B.cyl(0,.009,rim-.005,.003,.005,6,brass);
      }
    });
  }
  B.cyl(0,-.016,0,.021,.034,10,iron);
  B.cyl(0,.017,0,.013,.012,8,brass);
}
function runner(B) {
  B.lathe(0,0,[[.017,0],[.106,0],[.106,.027],[.100,.032],[.020,.032],[.017,.027],[.017,0]],28,stone);
  B.lathe(0,0,[[.107,.006],[.107,.012]],28,iron);
  for(let i=0;i<12;i++)B.at(0,0,0,tau*i/12,()=>{
    B.bar([0,.032,.021],[.022,.032,.094],.003,{...stone,c:"#6f6350"});
    B.bar([.012,.032,.052],[.006,.032,.089],.002,{...stone,c:"#8c7862"});
  });
  B.box(0,.032,0,.012,.006,.056,iron);
  B.cyl(0,.037,0,.009,.009,6,brass);
}
export function stoneBed(r){
  const B=r.B, cx=(r.x0+r.x1)/2, cz=(r.z0+r.z1)/2;
  B.at(cx,r.y,cz,0,()=>{
    for(const s of [-1,1]){
      B.box(-.023,0,z+.093*s,.50,.019,.024,dark);
      B.box(s*.185,0,z,.03,.02,.23,wood);
    }
    B.cyl(bigX,0,z,.038,.032,10,iron);
    B.cyl(bigX,.032,z,.014,.179,8,{m:M.LOG,c:"#945329"});
    for(const h of [.106,.181])B.cyl(bigX,h,z,.019,.012,10,brass);
    // Bedstone and runner together enclose the stone nut beneath them.
    for(const s of [-1,1])for(const t of [-1,1])B.box(smallX+s*.073,.013,z+t*.074,.022,.067,.022,dark);
    B.cyl(smallX,.077,z,.120,.015,24,wood);
    B.cyl(smallX,.092,z,.108,.023,24,{...stone,c:"#797266"});
    // The raised hopper stands to the side so the runner remains visible.
    const x=smallX+.167;
    for(const s of [-1,1]){
      B.box(x,.006,z+s*.045,.014,.188,.015,dark);
      B.bar([x,.095,z+s*.045],[x-.043,.158,z+s*.045],.008,light);
    }
    for(let i=0;i<4;i++)B.at(x,.157,z,i*tau/4,()=>{
      B.poly([[-.026,0,.026],[.026,0,.026],[.073,.052,.073],[-.073,.052,.073]],i%2?wood:light);
      B.poly([[-.073,.052,.073],[.073,.052,.073],[.026,0,.026],[-.026,0,.026]],dark);
      B.box(0,.049,.072,.152,.009,.009,wood);
    });
    B.box(x,.155,z,.052,.006,.052,dark);
    // Flour leaves the gap between stones and falls into the meal bin.
    for(const s of [-1,1])B.bar([smallX+s*.023,.115,z+.107],[smallX+s*.023,.082,z+.166],.009,wood);
    B.poly([[smallX-.023,.080,z+.166],[smallX+.023,.080,z+.166],[smallX+.023,.112,z+.107],[smallX-.023,.112,z+.107]],light);
    B.box(smallX,0,z+.182,.144,.012,.111,dark);
    for(const s of [-1,1]){
      B.box(smallX+s*.067,.008,z+.182,.01,.060,.11,wood);
      B.box(smallX,.008,z+.182+s*.05,.134,.058,.008,wood);
      B.box(smallX,.047,z+.182+s*.055,.144,.009,.004,iron);
    }
  });
  r.uses.push([cx-.27,cz+.067,Math.PI*.68,5,r.y,"work"]);
}
export const GRIST_PARTS={
  gristDrive:B=>gear(B,bigN,false),
  gristNut:B=>gear(B,smallN,true),
  gristRunner:runner,
  gristShoe(B) {
    B.box(0,0,0,.147,.005,.03,light);
    for(const s of [-1,1])B.box(0,0,s*.016,.15,.014,.004,wood);
    B.box(-.059,-.016,0,.005,.017,.006,iron);
  },
  gristFeed(B) {
    B.box(0,0,0,.121,.004,.121,bun);
    for(let i=0;i<32;i++){
      const r=.049*Math.sqrt((i+1)/32),a=2.4*i;
      B.box(r*Math.cos(a),.003,r*Math.sin(a),.008,.006,.012,{...bun,c:tone(bun.c,i%3===0?1.24:.84)});
    }
  },
  gristKernel:B=>B.box(0,0,0,.004,.003,.006,bun),
  gristDust:B=>B.box(0,0,0,.004,.005,.004,flour),
  gristMeal:B=>B.box(0,0,0,.12,.006,.087,flour),
};
export function drawStones(R,o,T) {
  const b=o.b;
  if(!["windmill","watermill"].includes(b.type)||o.f!==stoneFloor(b.type))return;
  const y=R.yards?.get(b.id), q=y&&breadWork(R,y);
  const [x,h,v,yaw]=o.at, m=o.I.main;
  if(!m)return;
  const base=m.base+o.f*m.st+.012;
  const put=localRig(T,{x,h,z:v,yaw});
  const part=(name,u,a,d,angle=0,k=1)=>put("grist"+name,(m.x+u)*o.k,(base+a)*o.k,(m.z+d)*o.k,0,k*o.k,angle);
  const p=stonePose(q?.p||0);
  part("Drive",bigX,.048,z,p.turn);
  part("Nut",smallX,.048,z,p.spindle);
  part("Runner",smallX,.116,z,p.spindle);
  part("Shoe",smallX+.096,.161,z+p.shoe);
  if(!q?.charge)return;
  if(p.feed>0)part("Feed",smallX+.167,.161+.04*p.feed,z,0,.37+.62*p.feed);
  if(p.meal>0)part("Meal",smallX,.012+.043*p.meal,z+.182);
  if(!q.active)return;
  if(p.flow)for(let i=0;i<12;i++){
    const s=(i/12+q.p*24)%1;
    part("Kernel",smallX+.145-.135*s,.166-.011*s*s,z+p.shoe+.005*Math.sin(i*13));
  }
  if(q.p>.14&&q.p<.92)for(let i=0;i<15;i++){
    const s=(i/15+q.p*31)%1;
    part("Dust",smallX+.012*Math.sin(5*i),.119-.042*s-(.054-.043*p.meal)*s*s,z+.11+.077*s);
  }
}

// Match the bakery's fitted orientation and scale, including tighter streets.
export function foodOrigin(b,S){
  if(b.foot){
    const small=b.type==="bakery";
    const o=timberOrigin(b,S.land,small);
    if(small&&o)o.k=CORE_K;
    return o;
  }
  const plot=S.land.plots.find(p=>p.owner==="joseph");
  if(!plot||b.type!=="bakery")return null;
  const x=b.x+.5,z=b.y+.5;
  return {x,z,h:S.land.heightAt(x,z),...S.poise(plot,b.type,b.x,b.y,b.rotation||0)};
}

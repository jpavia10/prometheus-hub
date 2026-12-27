/* The construction clock follows the order in which the building account
   draws down its materials. Neither drawing a site nor opening its card can
   advance the simulation. The worker and main thread get identical inputs. */
import { sum, USE } from "./goods.js";
const foundation = ["stone","ashlar","brick","lime"];
const framing = ["logs","beams","planks","rooftile"];
const first = [...foundation,...framing];
const courses = [...first, ...USE.filter(g=>!first.includes(g))];
export const sequence = w => w?.bond ? courses : USE;

// A face, a joint and a resource unit are different things. Use the actual
// cost of the masonry to time the foundation, then the timber available for
// framing and covering, preserving the builder's order within each trade.
export function matchBill(parts,ST,box,finish){
  const need=box.bill, total=need&&sum(need);
  if (!total || box.plain || /[a-z]/.test(box.plan) || !parts.length) return;
  const masonry=foundation.reduce((n,g)=>n+(need[g]||0),0);
  const wood=framing.reduce((n,g)=>n+(need[g]||0),0);
  if(!masonry || !wood || !box.bond && masonry!==(need.stone||0))return;
  const footing=parts.findIndex(t=>t.stage===ST.footing);
  const frame=parts.findIndex(t=>t.stage===ST.sill || t.stage===ST.frame);
  if(footing<0 || frame<=footing)return;
  const roof=parts.findIndex(t=>t.stage===ST.roof);
  const base=.04+.96*masonry/total;
  if (base>=finish-.035) return;
  const spans=[[0,parts[0].in0],[footing,.04],[frame,base]];
  if(roof>frame){
    // Split timber can cover a roof when there are no sawn planks.
    const cover=(need.planks||0)+(need.rooftile||0);
    const share=Math.max(.19,Math.min(.43,cover/wood));
    spans.push([roof,finish-(finish-base)*share]);
  }
  spans.push([parts.length,finish]);
  for(let k=0;k<spans.length-1;k++){
    const [start,a]=spans[k],[end,b]=spans[k+1];
    if(start===end)continue;
    const from=parts[start].in0,to=parts[end]?.in0??finish;
    for(let i=start;i<end;i++)
      parts[i].in0=a+(b-a)*(parts[i].in0-from)/Math.max(1e-8,to-from);
  }
}

// Tag one long wall plate on each storey, facing the receiving yard. Lift
// the real member with travelling slings. Never substitute a proxy timber.
export function platesFor(N,up,secs){
  if(!N?.q.carried||!N.q.yard||secs<12)return [];
  const {x,y}=N.q.yard, tiers=new Map();
  for(const t of up){
    if(!t.plate)continue;
    const P=N.B.p;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let v=t.v0*3;v<t.v1*3;v+=3){
      x0=Math.min(x0,P[v]);x1=Math.max(x1,P[v]);
      z0=Math.min(z0,P[v+2]);z1=Math.max(z1,P[v+2]);
    }
    const dx=x1-x0,dz=z1-z0,len=Math.max(dx,dz);
    if(len<.42 || len>2.3 || t.lo<.18)continue;
    // The yard might be across a single-storey wing. Only lift from the
    // outside of a wall with a clear line all the way down to the ground.
    const cell=(a,b)=>N.p.at(Math.floor(t.x-N.q.x0+a*.3), Math.floor(t.z-N.q.y0+b*.3));
    const a=dx>dz?0:cell(-1,0)?1:-1, b=dx>dz?(cell(0,-1)?1:-1):0;
    if(cell(a,b)||!cell(-a,-b))continue;
    const tier=Math.round(t.lo/.33);
    const score=Math.hypot(t.x+a*.35-x,t.z+b*.35-y)-.22*len;
    if(tiers.has(tier)&&tiers.get(tier).score<=score)continue;
    tiers.set(tier,{t,score,a,b,len});
  }
  const list=Array.from(tiers.values());
  for(const {t,a,b} of list){
    t.how="tackle"; t.ang=Math.atan2(a,b); t.w=Math.max(t.w,8);
    t.ord[t.g===undefined?3:4]=9;
  }
  return list;
}

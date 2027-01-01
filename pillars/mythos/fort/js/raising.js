/* The construction clock follows the order in which the building account
   draws down its materials. Neither drawing a site nor opening its card can
   advance the simulation. The worker and main thread get identical inputs. */
import { sum, USE } from "./goods.js"; import { madeOf } from "./made.js";
const foundation = ["stone","ashlar","brick","lime"];
const framing = ["logs","beams","planks","rooftile"];
const first = [...foundation,...framing];
const courses = [...first, ...USE.filter(g=>!first.includes(g))];
export const sequence = w => w?.bond ? courses : USE;

// Only the freestanding, player-owned yards have an open lifting face.
// Custom extensions, subdivision jobs and old unbonded saves retain their order.
export const yardFrame = q => !!(q?.bond && !madeOf(q.plain?.key) && q.carried && q.bill &&
  /^big_(sawmill|lumber|warehouse)yard:[1-5]$/.test(q.plain?.key) &&
  !q.plain.list && !q.plain.draw && !/[a-z]/.test(q.plan));

// Open sheds can have no wall polygons. Use the short sections occupied
// by their posts for pathfinding, instead of fencing off every tile.
export function openBays(N){
  if(N.feet.length)return;
  const a=Math.sin(N.q.plain.yaw), b=Math.cos(N.q.plain.yaw);
  for(const t of N.parts){
    if(t.member!=="post")continue;
    const sign=(t.x-N.ox)*a+(t.z-N.oz)*b<-.55?-1:1;
    N.feet.push({x:t.x,z:t.z,a:a*sign,b:b*sign,tx:b,tz:-a,len:.14,k:"p"+N.feet.length});
  }
}

export function orderFrame(parts,ST,yaw){
  // Seats before uprights, then knee braces, ties and the exposed bearer.
  // A sloping face is boarded from its low edge, never in camera order.
  const step={post:1,brace:2,tie:3,bearer:4};
  for(const t of parts){
    const pass=step[t.member] || (t.stage===ST.frame?5:0);
    if(t.member) t.ang=yaw;
    if(pass)t.lift=pass;
    if(t.stage===ST.roof || t.stage===ST.footing) t.row=Math.round(t.lo*60);
    t.ord=[t.stage,pass,t.row,t.lo,...t.ord];
  }
}

// Use the measured span and centre of the model's actual bearing piece.
// The shear legs and the workers need a clear strip in front of it.
export function yardLift(N,up,secs,free){
  const q=N.q, t=up.find(t=>t.member==="bearer");
  if(!t || !q.yard || secs<12 || !((q.bill.logs||0)+(q.bill.beams||0)))return [];
  // A sliver of sawn timber at the very end of an otherwise hand-hewn
  // order cannot accommodate a separate lift before the site clears.
  if(q.bill.beams && beamGate(q.bill)>.93)return [];
  const a=Math.sin(t.ang),b=Math.cos(t.ang),P=N.B.p;
  let lo=Infinity,hi=-Infinity;
  for(let i=t.v0*3;i<t.v1*3;i+=3){
    const u=P[i]*b-P[i+2]*a;
    lo=Math.min(lo,u);hi=Math.max(hi,u);
  }
  const len=hi-lo;
  if(len<.42 || len>3 || t.lo<.18)return [];
  for(let u=-len/2;u<=len/2+.001;u+=.1){
    const x=Math.floor(t.x+a*.39+b*u),z=Math.floor(t.z+b*.39-a*u);
    if(!N.p.at(x-q.x0,z-q.y0) && !free(x,z))return [];
  }
  t.how="tackle";
  return [{t,a,b,len}];
}

const masonry=need=>foundation.reduce((s,k)=>s+(need[k]||0),0);
const beamGate=need=>.04+.96*(masonry(need)+(need.logs||0))/sum(need);

// Remap the ordered pieces within their share of the original paid clock.
// A log-only bill includes hewing on site. A grow job has already spent
// part of its clock stripping the old building, which must stay stripped.
export function timeFrame(parts,ST,box,finish,secs){
  const need=box.bill,total=sum(need);
  if(!total || !parts.length)return;
  const stone=masonry(need);
  const logs=need.logs||0,beams=need.beams||0;
  if(!logs && !beams && !need.planks && !need.rooftile)return;
  const start=parts[0].in0, base=.04+.96*stone/total;
  const after=Math.max(start,base), room=finish-after;
  if(room<=.01)return;
  const at=pred=>parts.findIndex(pred);
  const foot=at(t=>t.stage===ST.footing), frame=at(t=>t.stage>=ST.frame);
  const lift=at(t=>t.how==="tackle"), roof=at(t=>t.stage===ST.roof);
  const anchors=[[0,start]];
  const mark=(i,t)=>{
    if(i===0)anchors[0][1]=Math.max(start,t);
    else if(i>anchors.at(-1)[0] && i<parts.length)anchors.push([i,t]);
  };
  if(base>start+.002)mark(foot,start<.04?.04:start+(base-start)*.08);
  const framing=base>start+.002?base:start+room*.055;
  mark(frame,framing);
  const endWood=.04+.96*(stone+logs+beams)/total;
  const when=logs&&beams&&lift>=0 ? Math.max(framing,beamGate(need)) : framing;
  const panel=Math.max(when+(finish-when)*.32,
    (need.planks||need.rooftile) && endWood<finish-.005
      ? Math.max(endWood,framing+(finish-framing)*.56)
      : framing+(finish-framing)*.72);
  if(lift>=0){
    const begin=Math.max(when,framing+.32*(panel-framing));
    mark(lift,begin);
    mark(lift+1,begin+Math.min(3.4/secs,(panel-begin)*.59));
  }
  mark(roof,panel);
  anchors.push([parts.length,finish]);
  remap(parts,anchors,finish);
}

function remap(parts,spans,finish){
  for(let k=0;k<spans.length-1;k++){
    const [start,a]=spans[k],[end,b]=spans[k+1];
    if(start===end)continue;
    const from=parts[start].in0,to=parts[end]?.in0??finish;
    for(let i=start;i<end;i++)
      parts[i].in0=a+(b-a)*(parts[i].in0-from)/Math.max(1e-8,to-from);
  }
}

// A face, a joint and a resource unit are different things. Use the actual
// cost of the masonry to time the foundation, then the timber available for
// framing and covering, preserving the builder's order within each trade.
export function matchBill(parts,ST,box,finish){
  const need=box.bill, total=need&&sum(need);
  if (!total || box.plain && !box.made || /[a-z]/.test(box.plan) || !parts.length) return;
  const masonry=foundation.reduce((n,g)=>n+(need[g]||0),0);
  const wood=framing.reduce((n,g)=>n+(need[g]||0),0);
  if(!masonry || !wood || !box.bond && masonry!==(need.stone||0))return;
  const footing=parts.findIndex(t=>t.stage===ST.footing);
  // Walls of stone or cob are masons' work like the footing under them:
  // the timber begins with the first piece that is neither.
  const laid=t=>t.how==="lay" || t.how==="cob";
  const frame=parts.findIndex(t=>t.stage>=ST.sill && !laid(t));
  if(footing<0 || frame<=footing)return;
  const roof=parts.findIndex(t=>t.stage===ST.roof);
  const base=.04+.96*masonry/total;
  if (base>=finish-.035) return;
  const spans=[[0,parts[0].in0],[footing,.04],[frame,base]];
  if(roof>frame){
    // Split timber can cover a roof when there are no sawn planks.
    const cover=(need.planks||0)+(need.rooftile||0);
    // A building that still gets a fence, a porch or a yard after its roof says how much of the work that is (made.js, late).
    const share=Math.max(box.late||.19,Math.min(.43,cover/wood));
    spans.push([roof,finish-(finish-base)*share]);
  }
  spans.push([parts.length,finish]);
  remap(parts,spans,finish);
}

// Tag one long wall plate on each storey, facing the receiving yard. Lift
// the real member with travelling slings. Never substitute a proxy timber.
export function platesFor(N,up,secs,busy=()=>false){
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
    // The legs need clear ground. A wall behind the stacks is only
    // chosen when every other one is worse.
    const reach=Math.min(.47,len*.39);
    const blocked=[-1,1].some(s=>[.06,.33,.39].some(d=>
      busy(t.x+a*d+b*s*reach,t.z+b*d-a*s*reach)));
    const score=Math.hypot(t.x+a*.35-x,t.z+b*.35-y)-.22*len+(blocked?2.2:0);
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

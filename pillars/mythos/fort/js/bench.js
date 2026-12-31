import {MAT as M} from "./build.js";
import {FOOT} from "./pieces.js";
// Two opposed pulls per cycle. The feed pauses on each reversal. Withdraw
// the blade clear of the bark before bringing the next length onto the dog.
export const BENCH={x:.30,z:-.06,y:.225,r:.05};
// The camp's yard: the landing with its two skids, the tackle's posts, the
// grindstone and the log they sit on. The model (woodlanding.js, woodyard.js)
// and the crew (campcrew.js, woodsmen.js) both go by this one table.
export const SITE={
  w:FOOT.lumber[0], d:FOOT.lumber[1],
  skids:[-.505,.135], v:[.337,.953], h:[.094,.044], land:.627,
  posts:[-.88,.51], beam:.522, drum:.20,
  stone:[.76,.29], seat:{u:[.50,1.04],v:.672},
};
// Its two racks: how many lie across and up, and how large each is (yardstock.js).
export const CAMP={logs:{x:-1.203,z:.600,h:.062,c:20,pitch:.0207,rise:.0205,l:21}, firewood:{x:-1.2,z:-.42,h:.022,c:28,pitch:.0308,rise:.0282,l:8,r:2,step:.214}};
export function stroke(t){
  const beat=((t*1.14)%9+9)%9, phase=beat*Math.PI*2;
  const ease=v=>v*v*(3-2*v), cutting=beat<8;
  const feed=cutting?(beat-Math.sin(phase)/(2*Math.PI))/8:1-ease(beat-8);
  return {phase,cutting,slide:cutting ? .034*Math.sin(phase):0,depth:.104*feed,
    velocity:cutting?Math.cos(phase):0};
}
export function crossSaw(B){
  const metal={m:M.METAL,c:"#b9bdba",ao:1};
  B.box(0,.006,0,.005,.034,.33,metal);
  for(const d of [-1,1]){
    B.bar([0,-.023,d*.16],[0,.054,d*.17],.014,{m:M.PLANK,c:"#734326"});
    B.bar([-.042,-.018,d*.165],[.042,-.018,d*.165],.012,{m:M.PLANK,c:"#ae7741"});
    B.fine(()=>{
      for(let n=-10;n<10;n++){
        const z=.015*n;
        const p=[[d*.002,-.009,z],[d*.002,-.019,z+.008],[d*.002,-.009,z+.015]];
        B.poly(d>0?p:p.reverse(),metal);
      }
    });
  }
}
export function workBench(T,put,x,h,z,yaw,t,sd,crew){
  const {phase,cutting,slide,depth,velocity}=stroke(t+sd*4);
  const S=Math.sin(yaw),C=Math.cos(yaw), y=h+BENCH.y+BENCH.r+.015-depth;
  T.push(T.kit("crossSaw"),[x+S*slide,y,z+C*slide,yaw],[0,sd,0,1]);
  for(let i=0;i<2;i++){
    const side=i?1:-1, offset=side*.230;
    put(i?"man":"bearded",x+S*offset,z+C*offset,h,yaw+(i?Math.PI:0),27,
      side*(phase+1),sd,[.18,.088,.035],null,1,crew[i]);
  }
  if(cutting&&Math.abs(velocity)>.34)for(let i=0;i<3;i++){
    const fall=(t*3.7+i/3)%1,side=Math.sign(velocity);
    const d=side*(.035+fall*.09);
    T.push(T.kit("sawChip"),[x+S*d+C*(i-1)*.018,y-.007-fall*fall*.15,z+C*d-S*(i-1)*.018,yaw+fall*9],[0,sd,0,1]);
  }
}
export function sawChip(B){B.box(0,0,0,.008,.005,.018,{c:"#e6bf80",ao:1});}

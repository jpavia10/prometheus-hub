/* The camp landing. Gangs already own each load until they finish stacking.
   Draw that very load on the tackle, then let the yard ledger take over. */
import { glide } from "./gait.js";
import { MAT as M } from "./build.js";
import { sortAt, BARK } from "./timber.js";
import { workBench, BENCH } from "./bench.js";
import { timberOrigin, localRig } from "./milldrive.js";

const tau=Math.PI*2, oak={m:M.LOG,c:"#875632"}, dark={m:M.PLANK,c:"#593523"};
const iron={m:M.METAL,c:"#414047"}, rope={m:M.LOG,c:"#dab272"};
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const posts=[-.88,.51], center=-.185;
const height=l=>l>3?1.027:.667;
const logRig=kind=>B=>{
  const color=BARK[kind] || {c:"#936445",end:"#d8ab68"};
  B.log([-.44,0,0],[.44,0,0],.048,color);
  B.fine(()=>{
    for(const s of [-1,1]){
      B.log([.441*s,0,0],[.443*s,0,0],.027,{end:color.heart||"#b78042",m:M.PLANK,c:color.c});
      B.bar([s*.28,.032,0],[s*.26,.064,-.01],.02,{...oak,c:color.c});
    }
  });
};
export const LANDING_PARTS={
  ...Object.fromEntries(["","oak","pine","ash","yew","birch"].map(k=>["yardBolt"+(k?"_"+k:""),logRig(k)])),
  yardFire(B){for(let j=0;j<4;j++)B.log([-.23,0,j*.048],[.23,0,j*.048],.023,oak);},
  millSpinCable(B){B.box(0,0,0,.007,.001,.007,{...rope,s1:1});},
  millSpinDrum(B){
    B.log([0,0,-.048],[0,0,.048],.044,rope);
    for(const s of [-1,1])B.log([0,0,s*.046],[0,0,s*.065],.065,iron);
    for(let i=0;i<6;i++)B.bar([0,0,.07],[.092*Math.sin(i*tau/6),.092*Math.cos(i*tau/6),.07],.014,oak);
    B.log([0,0,.07],[0,0,.086],.017,rope);
  },
  yardBench(B){
    B.log([-.57,0,0],[-.004,0,0],.05,oak);
    B.log([.004,0,0],[.45,0,0],.05,oak);
  },
};

// Rough timber skids give way to a capstan and finally a braced lifting gantry.
export function landing(B,l){
  for(const x of [-.505,.135]){
    B.bar([x,.094,.337],[x,.044,.953],.047,oak);
    B.box(x,.018,.36,.076,.064,.081,dark);
    for(const z of [.42,.86])B.box(x,.047,z,.028,.105,.03,iron);
  }
  for(const z of [-.73,-.054]){
    B.box(-1.203,.026,z,.478,.036,.053,oak);
    for(const x of [-1.427,-.984])B.box(x,.024,z,.028,.476,.038,dark);
  }
  if(l<2){
    B.mid(()=>{
      for(const z of [.48,.65,.82])B.log([-.574,.091,z],[.195,.091,z],.022,oak);
    });
    return;
  }
  const h=height(l);
  for(const x of posts){
    if(l>3)B.box(x,.023,.522,.158,.154,.185,{m:M.ASHLAR,c:"#988473"});
    B.box(x,.03,.522,.074,h+.012,.088,dark);
    B.bar([x,.066,.94],[x,h*.71,.522],.035,oak);
    const s=x>0?-1:1;
    B.bar([x,h-.23,.522],[x+.205*s,h,.522],.04,oak);
    B.box(x,h-.112,.522,.083,.041,.095,iron);
    B.mid(()=>B.box(x,.188,.522,.09,.06,.103,iron));
  }
  B.box(center,h,.522,1.522,.063,.082,oak);
  for(const x of [center-.3,center+.3]){
    B.box(x,h-.063,.522,.061,.133,.094,iron);
    B.log([x,h-.018,.557],[x,h-.018,.59],.024,rope);
  }
  if(l>3){
    B.box(center,h+.087,.522,1.535,.026,.131,dark);
    for(const s of posts){
      B.cone(s,h+.105,.522,.064,.143,6,{m:M.METAL,c:"#a26938"});
      B.bar([s,.61,.522],[s,.94,.245],.039,dark);
    }
    for(let i=0;i<10;i++)B.box(center+(i-4.5)*.145,h+.046,.522,.056,.042,.11,iron);
  }
}

// Start exactly where the ox team has stopped. Turn the short way to line up
// with the skids. Higher grades take up the slack, lift, traverse, then lower.
export function unloading(g,origin,length,ground,k) {
  const dx=g.x-g.bx, dz=g.y-g.by, yaw=Math.atan2(dx,dz), off=.12-length/2;
  const target=origin.yaw+Math.PI/2, turn=target-yaw;
  const high=g.b.level>=2, reach=ease((k-.03)/.84);
  const lift=high?ease(k/.33)*(1-ease((k-.68)/.32)):0;
  const a=origin.yaw, x=origin.x+Math.cos(a)*center+Math.sin(a)*.627,
    z=origin.z-Math.sin(a)*center+Math.cos(a)*.627;
  return {
    x:mix(g.bx+Math.sin(yaw)*off,x,reach),z:mix(g.by+Math.cos(yaw)*off,z,reach),
    h:mix(ground+.008+.052*length,origin.h+.166,reach)+lift*(g.b.level>3?.441:.24),
    a:yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*reach,
    length:mix(length,.88,reach),lift
  };
}

export function line(T,from,to){
  const [x,y,z]=from, dx=to[0]-x, dy=to[1]-y, dz=to[2]-z;
  const d=Math.hypot(dx,dy,dz);
  if(d>.001)T.push(T.kit("millSpinCable"),[x,y,z,Math.atan2(-dz,dx)],
    [d-.001,.42,-Math.atan2(Math.hypot(dx,dz),dy),1]);
}

export function landLoad(T,L,g,name,length,k){
  const o=timberOrigin(g.b,L);
  if(!o)return false;
  const a=unloading(g,o,length,L.heightAt(g.bx,g.by),k);
  const s=Math.sin(a.a), c=Math.cos(a.a);
  T.push(T.kit(name),[a.x+s*a.length/2,a.h-.052*a.length,a.z+c*a.length/2,a.a],[0,-.01-g.sd,0,a.length]);
  if(g.b.level>=2){
    for(const side of [-1,1]){
      const u=center+.30*side,v=.522, d=a.length*side*.32;
      line(T,[a.x+d*s,a.h,a.z+d*c],
        [o.x+Math.cos(o.yaw)*u+Math.sin(o.yaw)*v,o.h+height(g.b.level)-.018,o.z-Math.sin(o.yaw)*u+Math.cos(o.yaw)*v]);
    }
  }
  return true;
}

// Keep the number of instances bounded. The left-hand rack belongs only to
// this camp. The first length, when present, goes on the bench between the dogs.
export function campStock(rig,y){
  const n=y.goods.logs||0;
  if(n>0)rig("yardBench",BENCH.x,BENCH.y,BENCH.z);
  const count=Math.min(20,Math.max(0,Math.ceil(n/12)-1));
  for(let i=0;i<count;i++){
    const kind=sortAt(y.woods,(i+.5)*n/count,n);
    rig("yardBolt"+kind,-1.205+(i%4-1.5)*.099,.112+Math.floor(i/4)*.098,-.387,0,1,Math.PI/2);
  }
  const fire=Math.min(5, Math.ceil((y.goods.firewood||0)/8));
  for(let i=0;i<fire;i++)rig("yardFire",-.533,.055+i*.048,-.647);
}

export function campWork(c,T,put,shown,stackTime){
  const {realm:R,L,S}=c;
  for(const y of R.yards?.values()||[]){
    const b=y.b;
    if(b?.type!=="lumber" || !b.foot || S.sites?.hides(b.x,b.y))continue;
    const o=timberOrigin(b,L);
    if(!o || !shown(S.project(o.x,o.h,o.z),3*S.cam.z))continue;
    const rig=localRig(T,o);
    campStock(rig,y);
    if(b.level>=2){
      const g=R.fellers.gangs.find(g=>g.id===b.id&&g.st==="stack"&&g.job!=="split");
      const k=g?g.t/stackTime:0;
      const rise=ease(k/.33)*(1-ease((k-.68)/.32));
      rig("millSpinDrum",posts[1],.32,.61,tau*rise*(b.level>3?1.65:1));
    }
    if(!(y.goods.logs>0 && y.sawTime>0 && R.work>0))continue;
    const crew=[0,1].map(i=>c.part(b.id+"/bench/"+i,p=>p.w===b.id,p=>!p.w && R.people.age(p)>=16));
    if(crew.some(p=>p==null))continue;
    const s=Math.sin(o.yaw), q=Math.cos(o.yaw);
    workBench(T,put,o.x+q*BENCH.x+s*BENCH.z,o.h,o.z+q*BENCH.z-s*BENCH.x,o.yaw,glide(y,R).sawTime,0,crew);
  }
}

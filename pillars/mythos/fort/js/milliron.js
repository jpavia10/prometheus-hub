/* The headrig. One instanced mesh per rigid part, shared by every running mill.
   Spins are around local Z before the building's quarter turn. */
import { MAT as M } from "./build.js";
import { DRIVE as D, cutting } from "./milldrive.js";

const oak={m:M.LOG,c:"#905436"}, heart={m:M.PLANK,c:"#ce8c4e"}, walnut={m:M.PLANK,c:"#553325"};
const iron={m:M.METAL,c:"#35343a"}, bronze={m:M.METAL,c:"#c78a40"}, steel={m:M.METAL,c:"#c6d3d7"};
const tau=Math.PI*2;
const hub=(B,r,z,d,o)=>B.log([0,0,z],[0,0,z+d],r,{...o,end:o.c});
const point=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
function rim(B,r,z,n,w,o) {
  for(let i=0;i<n;i++) B.bar(point(tau*i/n,r,z),point(tau*(i+1)/n,r,z),w,o);
}
function gear(k){
  return B=>{
    const n=D.teeth[k], r=D.pitch*n;
    rim(B,r-.042,0,n,.056,k===2?iron:walnut);
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      B.bar(point(a,r-.03,0),point(a,r+.018,0),.047,k===2?bronze:heart);
      if(!(i%3)) B.log(point(a,r-.046,.028),point(a,r-.046,.036),.009,bronze);
    }
    for(let i=0;i<6;i++) B.bar([0,0,0],point(tau*i/6,r-.04,0),.039,oak);
    hub(B,.074,-.04,.08,iron);hub(B,.046,.04,.018,bronze);
  };
}
export const MILL_PARTS = {
  millSpinDrive:gear(0),millSpinIdler:gear(1),millSpinPinion:gear(2),
  millSpinWheel(B) {
    // Double shrouds, locked spokes, eighteen individual buckets.
    for (const z of [-.116,.116]) {
      rim(B,.389,z,18,.042,walnut);
      rim(B,.411,z,18,.012,iron);
      for(let i=0;i<9;i++) {
        const a=i*tau/9;
        B.bar(point(a,.045,z),point(a,.389,z),.037,oak);
        B.log(point(a,.36,z),point(a,.36,z*1.19),.014,bronze);
      }
    }
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      for(let j=0;j<3;j++){
        const r=.371+j*.038;
        B.bar(point(a-.07*j,r,-.115),point(a-.07*j,r,.115),.041,j===2?heart:oak);
      }
    }
    hub(B,.082,-.143,.286,walnut);
    hub(B,.061,.143,.045,iron);
    hub(B,.033,.188,.012,bronze);
  },
  millSpinCrank(B) {
    B.bar([0,-.058,0],[0,D.throw,0],.04,iron);
    B.log([0,-.055,-.022],[0,-.055,.021],.041,bronze);
    B.log([0,D.throw,-.015],[0,D.throw,.06],.021,bronze);
    hub(B,.033,-.025,.05,iron);
  },
  millSpinRod(B) {
    B.bar([0,0,0],[0,D.rod,0],.027,heart);
    for (const i of [0,1]) {
      const y=i*D.rod;
      B.log([0,y,-.014],[0,y,.014],.025,iron);
      B.log([0,y,.014],[0,y,.023],.013,bronze);
      B.box(0,y+(i?-.049:.03),0,.036,.019,.034,iron);
    }
  },
  millGate(B) {
    B.box(0,0,0,.235,.154,.032,walnut);
    B.box(0,.059,.021,.159,.034,.02,bronze);
  },
  millSpill(B){
    const water={m:M.GLASS,c:"#8bc8cb"};
    for(let i=0;i<8;i++){
      const t=i/8, v=(i+1)/8;
      B.bar([.083*t,-.403*t*t,.065*t],[.083*v,-.403*v*v,.065*v],.061,water);
    }
  },
  millDrop(B){ B.box(0,0,0,.016,.035,.018,{m:M.GLASS,c:"#c6edf4"}); },
  millSash(B) {
    B.log([0,0,.227],[0,0,.362],.015,iron);
    for (const y of [0,-.35]) {
      B.box(0,y-.015,0,.053,.030,.48,walnut);
      for(const s of [-1,1])B.box(0,y-.018,s*.215,.057,.036,.041,bronze);
    }
    for (const s of [-1,1]) {
      B.box(0,-.35,s*.205,.04,.35,.03,heart);
      const z=s*.026;
      B.box(0,-.34,z,.047,.326,.005,steel);
      for(let j=0;j<16;j++){
        const y=-.329+j*.019;
        const face=[[.023,y,z],[.032,y-.006,z],[.023,y+.014,z]];
        B.poly(face,iron);B.poly(face.slice().reverse(),iron);
      }
    }
  },
  millDog(B) {
    for(const s of [-1,1]){
      B.box(0,-.08,s*.093,.915,.035,.035,walnut);
      for(const i of [-1,1])B.box(i*.38,-.063,s*.092,.025,.079,.024,iron);
    }
    // Three flitches held together by the dogs. Two kerfs line up with the blades.
    for(const s of [-1,0,1]) {
      const z=s*.052;
      B.box(0,-.045,z,.92,.09,.046,s?oak:heart);
      for(const x of [-.46,.46])B.box(x,-.045,z,.003,.09,.046,heart);
      B.box(0,.045,z,.90,.002,.038,s?heart:{m:M.PLANK,c:"#e1b270"});
    }
  },
  millRaw(B) {B.log([-.333,0,0],[.333,0,0],.054,oak);},
  millBeam(B) {B.box(0,0,0,.66,.055,.075,heart);},
  millBoard(B) {B.box(0,0,0,.66,.021,.105,{m:M.PLANK,c:"#e6b878"});},
};

export function driveMill(rig,run,powered=true) {
  const p=cutting(run);
  rig("millSpinWheel",D.wheel,D.axle,.456,p.wheel);
  rig("millSpinDrive",D.wheel,D.axle,.075,p.wheel);
  rig("millSpinIdler",D.idler,D.axle,.075,p.idler);
  rig("millSpinPinion",D.crank,D.axle,.075,p.pinion);
  rig("millSpinCrank",D.crank,D.axle,.818,p.pinion);
  rig("millSpinRod",D.crank,p.head,.857,p.angle);
  rig("millSash",D.crank,p.head,.495);
  rig("millGate",-1.35,run&&powered?1.373:1.277,.572);
  if (!run) return;
  if(powered){
    for(const z of [.529,.581])rig("millSpill",-1.35,1.304,z);
    for(let i=0;i<7;i++){
      const k=(p.phase/Math.PI+i/7)%1;
      rig("millDrop",-1.35+.083*k,1.324-.41*k*k,.55+.069*k+.049*Math.sin(31*i),0,.46+k*.36);
    }
  }
  rig("millDog",p.carriage,D.bed,.495);
  if(powered&&p.biting) for(let i=0;i<5;i++){
    const f=(p.phase/Math.PI+i*.2)%1;
    rig("sawChip",D.crank-.06-f*.094,.238-f*f*.19,.495+Math.sin(i*5)*f*.15,0,.84,7*f);
  }
}

// One bundle per eight incoming logs / four output pieces, bounded by the
// physical rack. The building card, not the illustration, carries exact counts.
export function millStock(rig,y) {
  for(const [kind,name,x,step,width,thick] of [
    ["logs","millRaw",-.84,8,.116,.101],
    ["beams","millBeam",.04,4,.091,.057],
    ["planks","millBoard",.93,4,.114,.023],
  ]) {
    const raw=kind==="logs", n=(raw?y.tray:y.goods)[kind] || 0;
    const total=Math.min(raw?12:kind==="beams"?18:30, Math.ceil(n/step));
    for(let i=0;i<total;i++){
      const layer=Math.floor(i/3);
      rig(name,x,.072+(raw?.055:0)+thick*layer,-.434+(i%3-1)*width,0,1);
    }
  }
}

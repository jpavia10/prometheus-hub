import { unloadTrip } from "./opening-founding.js";
import { FOLK, THINGS, WAGONS } from "./camp.js";
/* Section 3 / Priority 1 — Live 3D Renderer for Opening Refugee Convoy,
   Unloading Staging Piles, Named Settlers, and Validated Clearing Preview.
   Uses the existing WebGL2 instanced pipeline (T.kit, T.crew, T.under, crowd.put)
   so every wagon, horse, settler, and staged supply pile is visibly rendered in 3D. */

const CLOTH = [
  [.44, .34, .24],
  [.30, .38, .44],
  [.46, .28, .24],
  [.32, .40, .28],
  [.48, .42, .30],
  [.36, .30, .40],
];

const HORSE_COATS = [
  [.20, .10, .05, 0],
  [.11, .06, .035, 0],
  [.30, .24, .17, 0],
  [.16, .07, .035, 0],
];

const SPECIES_MODEL = {
  human: ["man", "woman"],
  elf: ["woman", "man"],
  dwarf: ["bearded", "farmer"],
  halfling: ["farmer", "woman"],
};

const SPECIES_SCALE = {
  human: 1.0,
  elf: 1.04,
  dwarf: 0.84,
  halfling: 0.72,
};

function fr(x) {
  return x - Math.floor(x);
}

const wagons = ["bolster","wagon","tipper"];
const goods = [
  ["logs","s_logs",.24,.16,32], ["beams","s_beams",.64,.22,16],
  ["planks","s_planks",1.11,.21,16], ["stone","s_stone",.27,.99,16],
  ["food","p_food",1.23,.91,12], ["firewood","s_logs",.70,1.13,10],
  ["iron","s_iron",.30,1.47,12], ["gold","p_coffer",1.43,1.57,25]
];
const mix=(x,y,u)=>x+(y-x)*u;
const unit=x=>Math.max(0,Math.min(1,x));

/* Stock comes from the same ledger as the wagon cargo. Once founded, the
   remaining camp stock shrinks with spending until a warehouse takes over. */
function stockpile(R,T,site,H,k,complete) {
  if (complete && R.has?.warehouse) return;
  const op=R.opening, st=site.stagingArea;
  for (const [commodity,model,x,y,batch] of goods) {
    const n=complete ? Math.min(R.res[commodity] || 0, op.ledger.locationQty({kind:"warehouse",id:"main"},commodity))
      : op.ledger.locationQty({kind:"yard",id:st.id},commodity);
    if (!n) continue;
    for(let i=0;i<Math.ceil(n/batch);i++){
      const food = commodity==="food", sc = food ? 1.48 : .94;
      const X=st.x0+x+(food?i%3*.13:0),Y=st.y0+y+(food?Math.floor(i/3)%3*.13:i%2*.34);
      const lift=food?Math.floor(i/9)*.09:Math.floor(i/2)*.107;
      T.push(T.kit(model),[X,H(X,Y)+lift,Y,.08],[0,.27,0,k*sc]);
      if (!lift) T.push(T.under,[X,H(X,Y),Y,.17*k],[.36,0,0,0]);
    }
  }
}

export function drawOpeningConvoy(crowd,T,size,big,t,put,shown) {
  const R=crowd?.realm, op=R?.opening;
  if (!op || op.established) return false;
  const complete=op.phase==="camp_complete";
  const V=crowd.S, H=(x,y)=>crowd.L.heightAt(x,y), k=big;
  const site=op.selectedSite||op.previewSite;
  const progress=unit(op.campBuildProgressSec/op.campBuildRequiredSec);
  const build=op.phase==="unloading_and_building";
  if(complete && (!op.journey || !site || !V.camp ||
    !shown(V.project(site.x+.5,H(site.x,site.y),site.y+.5),6*V.cam.z))) return false;

  for(const [i,w] of op.wagons.entries()){
    const [x,y]=w.pos,h=H(x,y);
    if(!shown(V.project(x,h,y),250)) continue;
    const moving=w.state==="approaching"||w.state==="pathing_to_site";
    const yaw=mix(w.heading??Math.PI/2, WAGONS[i%3][2],unit(progress*4));
    const dx=Math.sin(yaw),dy=Math.cos(yaw),sd=fr(i*.37+.17);
    const rig=wagons[i%3], roll=moving ? Math.sin(t*3+i*5)*.01 : 0;
    T.push(T.kit(rig),[x,h,y,yaw+roll],[0,sd,0,k]);
    T.push(T.under,[x,h,y,.32*k],[.42,0,0,0]);
    // Visible layers on the open timber and stone wagons come off on delivery.
    const layers=Math.ceil(3*(1-w.unloadProgress));
    if(i!==1)for(let j=0;j<layers;j++){
      const load=i===2?"s_stone":["s_logs","s_beams","s_planks"][j];
      T.push(T.kit(load),[x,h+(.128+.058*j)*k,y,yaw+roll],[0,.28,0,k*.74]);
    }
    for (const side of [-1,1]){
      const hx=x+(dx*.46+dy*side*.096)*k, hy=y+(dy*.46-dx*side*.096)*k;
      T.push(T.crew("horse"),[hx,H(hx,hy),hy,yaw],
        [moving?13:12,t*3+i*7+side,sd+side*.2,size*.96],HORSE_COATS[(i*2+(side>0?1:0))%4]);
      T.push(T.under,[hx,H(hx,hy),hy,.15*k],[.38,0,0,0]);
    }
  }
  if(site && (build||complete)) stockpile(R,T,site,H,k,complete);
  for(const [i,ref] of op.refugees.entries()){
    const wi=i%op.wagons.length, w=op.wagons[wi], row=Math.floor(i/op.wagons.length);
    const sd=fr(i*.377+.13), model=(SPECIES_MODEL[ref.species]||SPECIES_MODEL.human)[i%2];
    let yaw=w.heading??Math.PI/2, gear, act=w.state==="approaching"||w.state==="pathing_to_site"?1:0;
    const side=[-.26,.32,-.36][row%3], tail=[.26,-.04,-.44][row%3];
    let x=w.pos[0]+Math.sin(yaw)*tail+Math.cos(yaw)*side;
    let y=w.pos[1]+Math.cos(yaw)*tail-Math.sin(yaw)*side;
    if((build||complete)&&site){
      const trip = op.journey ? unloadTrip(op.journey,wi) : {fraction:fr(t*.3),going:true,trip:0};
      if (!progress && row===trip.trip) {
        const X=site.stagingArea.x0+.34+row*.45,Y=site.stagingArea.y0+.43+wi*.54;
        yaw=Math.atan2(X-x,Y-y)+(trip.going?0:Math.PI);
        x=mix(x,X,trip.fraction); y=mix(y,Y,trip.fraction);
        act=trip.going?6:1;
        if(trip.going) gear=[wi===0?"carrylog":"carrysack"];
      }
      if(progress>0) {
        const [fx,fy,face,rest]=FOLK[i%FOLK.length];
        const [,a,b]=THINGS[1+wi%3], angle=row*2.094+.4;
        const reach=unit(progress*8), settle=unit((progress-.81)*6);
        const X=site.x+.5+mix(a+Math.sin(angle)*.61,fx,settle);
        const Y=site.y+.5+mix(b+Math.cos(angle)*.61,fy,settle);
        yaw=settle===1?face:reach<1?Math.atan2(X-x,Y-y):angle+Math.PI;
        x=mix(x,X,reach);y=mix(y,Y,reach);
        act=settle===1?rest:reach<1||settle>0?1:4;
        if(act===4)gear=["hammer"];
      }
    }
    const h=H(x,y);
    if(shown(V.project(x,h,y),125))put(model,x,y,h,yaw,act,t*(act===1||act===6?5.8:3.4)+i*2.1,sd,
      CLOTH[i%CLOTH.length],gear,SPECIES_SCALE[ref.species]||1);
  }
  return true;
}

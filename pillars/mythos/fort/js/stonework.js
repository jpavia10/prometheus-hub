/* A painted quarry is part of a shared shipping yard. Only Realm.gain knows
   how much stone was credited. Its receipts, not time or remaining stock,
   drive these temporary poses. Loading a town starts the machinery at rest. */
export const quarryKey = b => 'quarry|'+(b.x>>2)+'|'+(b.y>>2);
export const QUARRY_NAMES = ['Splitting floor','Travelling gantry','Slewing crane'];
export const quarryGrade = b => b.level>=5?3:b.level>=3?2:1;
// The chips and lifted block represent a larger cut at a better yard.
export const lotSize = b => quarryGrade(b)+1;
export const quarryOrigin = (b,L) => {
  const x=b.x+.5,z=b.y+.5;
  return {x,z,h:L.heightAt(x,z),yaw:((b.rotation||0)&3)*Math.PI/2};
};

// Keep a separate phase per tile, including through work stoppages and
// changes of grade. Rebuild the sharing weights only at the normal census.
export function quarryFaces(R){
  const previous=R.quarries, faces=R.quarries=new Map();
  for(const b of R.w.town()){
    if(b.type!=='quarry'||R.works?.[b.id]?.k==='up')continue;
    const y=R.yards.get(quarryKey(b));
    const q=previous?.get(b.id)||{turn:0};
    Object.assign(q,{b,rate:0});
    faces.set(b.id,q);
    if(y){ y.faces=[]; y.weight=0; }
  }
  for(const s of R.slots){
    if(s.b.type!=='quarry')continue;
    const q=faces.get(s.b.id);
    const y=R.yards.get(quarryKey(s.b));
    if(!q || !y)continue;
    y.faces.push(q);
    y.weight+=s.l;
    q.weight=s.l;
  }
  for(const q of faces.values()){
    const y=R.yards.get(quarryKey(q.b));
    if(y?.weight && y.faces.includes(q))q.rate=y.make.stone*q.weight/y.weight;
  }
}

export function quarryReceipt(y,amount){
  if(!(amount>0 && y.weight>0))return;
  for(const q of y.faces) q.turn=(q.turn+amount*q.weight/y.weight/lotSize(q.b))%1;
}

const ease=u=>u<0?0:u>1?1:u*u*(3-2*u);
const span=(t,a,b)=>ease((t-a)/(b-a));
export const MAST=-.085, REACH=.344, ARC=.935, FACE=REACH*Math.sin(ARC), TRACK=MAST+REACH*Math.cos(ARC);
export const BED=.103, LOAD=.121, BRIDLE=.093;

// The gantry trolley travels on rails. The long jib pivots about the kingpost.
// Lower before releasing the sling, then retract the hook before returning.
export function quarryPose(grade,t){
  const jib=grade===3, bare=grade===1;
  const up=span(t,.30,.47), land=span(t,.69,.82);
  const cross=span(t,.47,.69), back=span(t,.88,1), swing=cross-back;
  const reach=bare?span(t,.30,.82):cross;
  const tilt=jib?ARC*(2*swing-1):0;
  const rise=bare?0:(jib?.338:.204)*(up-land);
  const free=span(t,.84,.88)-span(t,.977,1);
  const x=bare?FACE*(2*reach-1):jib?REACH*Math.sin(tilt):FACE*(swing*2-1);
  const z=jib?MAST+REACH*Math.cos(tilt):TRACK;
  const top=jib?.824:.653;
  const hook=BED+LOAD+BRIDLE+rise+free*.106;
  const line=top-hook;
  const loaded=t<.84;
  const stage=t<.30?'Splitting stone':bare?(t<.82?'Rolling to the landing':'Clearing the skids'):
    t<.47?'Lifting the block':t<.69?(jib?'Swinging to the landing':'Traversing the rail'):
    t<.82?'Lowering onto the skids':t<.88?'Releasing the sling':'Returning the hook';
  return {tilt,x,z,top,hook,line,stage,loaded,rise,blockX:loaded?x:FACE,
    blockZ:loaded?z:TRACK,drum:(hook-BED-LOAD-BRIDLE)/.036,stroke:t/.30*Math.PI*8};
}

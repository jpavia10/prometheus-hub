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
  for(const q of y.faces){
    const credit=amount*q.weight/y.weight;
    q.turn=(q.turn+credit/lotSize(q.b))%1;
    const site=q.cell?.site;
    if(site)site.transport=((site.transport||0)+credit/(site.cells.length*Math.max(5,site.route.length*.7)))%1;
  }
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

export function pitStock(site){
  return site.yards.reduce((n,y)=>n+(y.goods.stone||0),0);
}
export function pitStage(q){
  const c=q?.cell;
  if(!c || c.site.cells.length===1)return q?.turn||0;
  return (q.turn+c.offset)%1;
}

// One template for the bed, both rails, the wagon and its camera. Distances
// follow the middle of the track. The local entry always faces north.
// Turning east describes every corner after rotating the piece in the map.
const QUARTER=Math.PI/2;
export const PIT_RADIUS=.40, PIT_GAUGE=.134, PIT_AXLE=.063, PIT_STUB=.15;
export const PIT_LEAD=.5-PIT_RADIUS, PIT_ARC=PIT_RADIUS*QUARTER;
export function railPoint(kind,s){
  if(kind!=="pitBend" || s<=PIT_LEAD)return {x:0,z:s-.5,yaw:0};
  const d=s-PIT_LEAD;
  if(d>=PIT_ARC)return {x:PIT_RADIUS+d-PIT_ARC,z:0,yaw:QUARTER};
  const yaw=d/PIT_RADIUS;
  return {x:PIT_RADIUS*(1-Math.cos(yaw)),z:PIT_RADIUS*(Math.sin(yaw)-1),yaw};
}

// The yard has one shuttle. The other edges of the access tree are walking
// routes. Laying rail on all of them would create unused, impassable forks.
export function layTram(route){
  const dir=(a,b)=>!b?-1:b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;
  let length=0;
  if(route.length<2)return 0;
  for(let i=0;i<route.length;i++){
    const c=route[i],a=dir(c,route[i-1]),b=dir(c,route[i+1]);
    const end=a<0 || b<0, bend=!end && Math.abs(a-b)!==2;
    const start=end?Math.max(a,b):bend?((a+1)%4===b?a:b):Math.min(a,b);
    const short=end && c.head && i===0;
    const kind=short?"pitStub":end?"pitEnd":bend?"pitBend":"pitRail";
    const span=short?PIT_STUB:end?.5:bend?2*PIT_LEAD+PIT_ARC:1;
    const mask=(a<0?0:1<<a)|(b<0?0:1<<b);
    c.track={kind,yaw:-start*QUARTER,reverse:a!==start,at:length,span,mask};
    if(short)c.headYaw=c.track.yaw+Math.PI;
    length+=span;
  }
  return length;
}
export function tramPoint(site,distance){
  const route=site.tram;
  let lo=0,hi=route.length;
  while(lo+1<hi){
    const mid=(lo+hi)>>>1;
    if(route[mid].track.at<=distance)lo=mid;
    else hi=mid;
  }
  const c=route[lo],t=c.track,u=distance-t.at;
  const p=railPoint(t.kind,t.reverse?t.span-u:u);
  const sin=Math.sin(t.yaw),cos=Math.cos(t.yaw);
  return {x:c.x+.5+p.x*cos+p.z*sin,z:c.y+.5-p.x*sin+p.z*cos};
}

export function pitCargo(site){
  return site.grade>=2 && site.route.length>1 && site.transport<.5 ?
    Math.min(6,Math.floor(pitStock(site))) : 0;
}
export function pitCart(site,L){
  if(site.grade<2 || !site.trackLength)return null;
  const d=(.5-.5*Math.cos(site.transport*2*Math.PI))*site.trackLength;
  // The centre of the truck sits on the chord between its two axles. Both
  // wheels stay on their rails through the change from straight to curve.
  const a=tramPoint(site,d-PIT_AXLE),b=tramPoint(site,d+PIT_AXLE);
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5,h=L.heightAt(x,z)+.067;
  return {x,z,h,yaw:Math.atan2(b.x-a.x,b.z-a.z),load:pitCargo(site)};
}

/* A mine, unlike the smelter, has no batch. The realm books positive receipts
   once a second. Show the last paid movement over the following second. The
   display counter stays on the unsaved yard and never contributes to stock. */
export function windingAt(y,t){
  const h=y?.winding;
  if(!h)return 0;
  const f=h.still??Math.max(0,Math.min(1,t-h.at));
  return (h.from+h.travel*f)%1;
}

export function oreReceipt(y,g,n,t){
  if(!(n>0)||y.b.type!=="mine"||(g!=="ore"&&g!=="iron"))return;
  const h=y.winding;
  const from=h?(h.from+h.travel)%1:0;
  y.winding={from,at:t,travel:n/(.65+.22*(y.b.level||1)),g};
}

export function holdHoist(y,t,hold){
  const h=y.winding;
  if(!h)return;
  if(hold)h.still??=Math.max(0,Math.min(1,t-h.at));
  else if(h.still!==undefined){h.at=t-h.still;delete h.still}
}

const span=(t,a,b)=>{
  const p=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return p*p*(3-2*p);
};
export const headHeight=l=>[0,.72,.94,1.06,1.22,1.40][l];
export const pulleyRadius=l=>[0,.031,.105,.115,.125,.135][l];
export function pitMotion(l,t){
  const low=l===1, H=headHeight(l), r=pulleyRadius(l);
  const lift=span(t,0,.37)-span(t,.54,.93);
  const tip=span(t,.37,.443)-span(t,.463,.54);
  const wagon=span(t,.07,.55)-span(t,.70,.99);
  const dump=span(t,.55,.61)-span(t,.63,.70), spill=span(t,.602,.66);
  const height=.046+(H-.267)*lift;
  const stage=t<.37?"Winding up":t<.54?"Tipping the bucket":
    !low&&t<.70?"Emptying the ore cart":t<.93?"Lowering the bucket":"Filling the bucket";
  return {height,wheel:(height-.046)/r,tip,unload:span(t,.439,.54),loaded:t<.445||t>.96,
          cart:.17+.986*wagon,dump,spill,full:t<.61||t>.985,stage};
}

export function mineState(R,b){
  const y=R.yards?.get(b.id);
  const good=y?.make?.ore>0?"ore":y?.make?.iron>0?"iron":(y?.winding?.g||"iron");
  const rate=y?.make?.[good]||0;
  const why=R.stopped?.[b.id]?"Production paused":R.fires?.shut(b.id)?"Closed by fire":
    R.instant?"Instant mode":!rate?"Waiting for workers":R.res[good]>=R.cap[good]?"Stores full":
    R.pileFull(y)?"Waiting for pickup":!y.winding?"Waiting for first load":"";
  const turn=windingAt(y,R.t);
  const pose=pitMotion(b.level||1,turn);
  return {pose,turn,y,good,rate:why?0:rate,why};
}

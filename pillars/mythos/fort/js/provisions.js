/* A projection of the one town account. No inventory is stored here.
   Haul.kept() includes paid orders still waiting for pickup. It excludes
   production piles, the mill tray and freight already on the road. Never
   add those back, and never call the mutating Realm.pantry() from a draw. */
import { PIECE } from "./goods.js";
import { HOLDS, ROOM, bulk, grown } from "./realm.js";

const whole = n => Number.isFinite(n) ? Math.max(0,Math.floor(n)) : 0;
export const sumStock = items => Object.values(items).reduce((n,v)=>n+v,0);
const add = (o,g,n) => { if(n>0)o[g]=(o[g]||0)+n; };

// One parcel occupies the same space in either store. Bulk construction
// goods keep their individual gauges in stockyard.js and freight.js.
const forms = new Map();
function register(names,form,bay,units=PIECE) {
  for (const g of names.split(" ")) forms.set(g,{form,bay,units});
}
register("food reserved flour salt","sack",0);
register("grain wheat rye barley oats beans","grain",0);
register("fruit greens grapes eggs bread","tray",0);
register("venison mutton ham fish smoked","cool",0);
register("honey lard medicine","jar",0);
register("cheese","wheel",0);
register("beer cider mead wine milk","cask",0);
register("barrels water","cask",2);
register("gold","lock",1,100);
register("silver jewels","lock",1);
register("iron","ingots",1,30);
register("tools arms arrows mail bows shoes","case",1);
register("cloth clothes wool flax leather linen hides blankets hemp rope","bale",2);
const other = {form:"case",bay:2,units:PIECE};
export const parcelFor = g => forms.get(g)||other;

// The census counts the old building during an upgrade. A plot under
// construction and a removed or moving store cannot receive a share.
export function usable(R,b) {
  const job=R.works?.[b.id];
  if(!job)return b;
  if(job.k==="grow")return job.was;
  if(job.k==="up"||job.k==="move"||job.k==="down"||job.hands&&!job.eta)return null;
  return b;
}
export function capacity(b,kind) {
  return Math.round((HOLDS[b.type]?.[kind]||0)*ROOM(b.level||1)*grown(bulk(b)));
}

// Attribute only whole, identified units. Hunger and direct purchases
// can change res.food before the next reconciliation. Never manufacture
// a missing variety, or turn an aggregate reservation back into grain.
export function foodLots(R,kept) {
  const n=whole(kept), available=Math.min(n,whole(R.res?.food??n));
  const parts=Object.entries(R.larder||{}).filter(([,v])=>Number.isFinite(v)&&v>0)
    .sort(([a],[b])=>a<b?-1:a>b?1:0);
  const total=parts.reduce((s,[,v])=>s+v,0);
  const ratio=total>0 ? Math.min(1,Math.max(0,R.res?.food??n)/total) : 0;
  const lots={};
  let remaining=available;
  for(const [g,v] of parts){
    const q=Math.min(remaining,whole(v*ratio));
    add(lots,g,q); remaining-=q;
  }
  add(lots,"food",remaining);
  add(lots,"reserved",n-available);
  return lots;
}

// Divide finite lots by cumulative quotas. Each site has an integer limit,
// even with mixed last sacks. A unit can never fall between two sites.
function divide(lots,sinks) {
  let left=sumStock(lots);
  const rest={...lots};
  for(const site of sinks){
    let demand=Math.min(left,site.count), seen=0, taken=0;
    site.stock={};
    if(!demand)continue;
    for(const g in rest){
      seen+=rest[g];
      const n=Math.floor(demand*seen/left)-taken;
      taken+=n; rest[g]-=n; add(site.stock,g,n);
    }
    left-=taken;
  }
}
export function provisionPlan(R,kept,town=R.w.town()) {
  const lots=foodLots(R,kept.food), count=sumStock(lots), granaries=[];
  let capacityHere=0, keepSpace=0;
  for(const site of town){
    if(site.type!=="granary" && site.type!=="keep")continue;
    const b=usable(R,site);
    if(!b)continue;
    const cap=capacity(b,"food");
    if(b.type==="keep"){keepSpace+=cap;continue;}
    if(!b.foot)continue;
    granaries.push({b:site,level:b.level||1,cap});
    capacityHere+=cap;
  }
  // Buildings first, then the rest of the census capacity. Excess stays
  // visible in the account. It cannot silently expand a building's racks.
  const limit=whole(R.cap?.food??Math.max(count,capacityHere));
  const amount=Math.min(count,capacityHere,limit);
  let prev=0;
  for(const q of granaries){
    q.count=Math.floor(amount*(prev+q.cap)/capacityHere)-Math.floor(amount*prev/capacityHere);
    prev+=q.cap;
  }
  const base={count:Math.min(Math.max(0,limit-capacityHere-keepSpace),count-amount)};
  const keep={count:Math.min(count-amount-base.count,keepSpace,Math.max(0,limit-amount-base.count))};
  const excess={count:count-amount-base.count-keep.count};
  divide(lots,[...granaries,base,keep,excess]);
  return {granaries,base,keep,excess,count,reserved:lots.reserved||0,loose:Math.max(0,(kept.food||0)-count)};
}

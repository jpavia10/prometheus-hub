// The yard is the sole physical owner until a lift finishes. Keep both historic
// limits. Input trays, goods being made and booked pickups are distinct states.
import { sum, ALL } from "./goods.js";
import { isSurface } from "./pieces.js";

export const PILE = 420, FULL = 260;
export const outputKey = b => isSurface(b.type) ? b.type+"|"+(b.x>>2)+"|"+(b.y>>2) : b.id;

export function outputYard(R,b) {
  const field = b.type==="farm" && R.fields?.at?.(b.x,b.y);
  return R.yards?.get(field ? "field|"+field.id : outputKey(b)) || R.yards?.get(b.id);
}
export function roomForOutput(y) {
  const n=(y.capacity ?? (y.tray ? FULL : PILE))-sum(y.goods);
  return n>1e-8 ? n : 0;
}
export function bindOutput(y) {
  if (y.internalStore) return;
  // Haul.gather may replace goods with the remainder. Never cache the object.
  const store = {
    get goods(){return y.goods},
    get capacity(){return y.capacity},
    get full(){return !roomForOutput(y)},
    get halted(){return !!this.haltReason},
    get haltReason(){
      if (this.full) return "Full — production paused until carriers clear space.";
      if (y.nextLoad>roomForOutput(y)+1e-8)
        return "Waiting for pickup — the next batch needs "+Math.ceil(y.nextLoad)+" spaces.";
      return "";
    }
  };
  Object.defineProperties(y,{
    capacity:{value:y.tray ? FULL : PILE},
    internalStore:{value:store},
    full:{get:()=>store.full},
    halted:{get:()=>store.halted},
    haltReason:{get:()=>store.haltReason}
  });
}

// v1 includes output in res so older readers can still count it. These receipts
// identify the part to move back out of res, never a second source of stock.
export function outputReceipts(R) {
  const list=[];
  for (const y of R.yards?.values() || []) {
    if (y.internalStore && sum(y.goods)>0)
      list.push([y.k,y.b.type,{...y.goods},y.kinds ? {...y.kinds} : null]);
  }
  return list;
}
export function restoreOutput(R,cropShares) {
  if (!R.savedOutputs) return;
  const later=[], seen=new Set();
  for (const row of R.savedOutputs) {
    if (!Array.isArray(row)) continue;
    const [key,type,goods,kinds]=row;
    if (seen.has(key) || !goods || typeof goods!=="object") continue;
    seen.add(key);
    // Fields are constructed after the haulers in the live game.
    if (type==="farm" && !R.fields && String(key).startsWith("field|")) {later.push(row);continue}
    const y=R.yards.get(key);
    if (!y || y.b.type!==type) continue;
    for (const g of Object.keys(goods)) {
      if (!ALL.includes(g) || !Number.isFinite(goods[g])) continue;
      // One relief load can stand beside blocked timber. It must stay
      // there on reload, even if the normal rack is already full.
      const relief=type==="lumber" && (g==="logs" || g==="firewood");
      const n=Math.min(goods[g],R.res[g],relief ? Infinity : roomForOutput(y));
      if (!(n>0)) continue;
      R.res[g]-=n;
      y.goods[g]=(y.goods[g]||0)+n;
      if(g==="food" && y.kinds && R.larder) {
        for(const [k,q] of Object.entries(cropShares(kinds,n))) {
          const amount=Math.min(q,R.larder[k]||0);
          if(amount>0){y.kinds[k]=(y.kinds[k]||0)+amount;R.larder[k]-=amount}
        }
      }
    }
  }
  R.savedOutputs=later.length ? later : null;
}

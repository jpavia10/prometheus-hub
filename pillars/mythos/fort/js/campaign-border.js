/* The existing raid clock, odds and ceiling govern scheduled bands.
   These are outlaws, independent of foreign diplomatic relations.
   Approach choice, spacing and road handoff distance are provisional. */
import { PASSES } from "./kingdom-land.js";
import { along } from "./routes.js";

const roads=PASSES.slice(0,2).map(p=>{
  const d=[0];
  for(let i=1;i<p.length;i++)d.push(d.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  return {p,d,L:d.at(-1)};
});
export function muster(R,centre,plan,size){
  let radius=34;
  for(const b of R.w.town())radius=Math.max(radius,Math.hypot(b.x-centre[0],b.y-centre[1])+34);
  radius=Math.min(330,radius);
  for(let n=0;n<2;n++){
    const road=(R.raid.n+n)%2,path=roads[road];
    for(let d=480;d>=14;d-=2){
      const [x,y]=along(path,d);
      if(Math.hypot(x-centre[0],y-centre[1])>radius)continue;
      const q=R.q(x,y);
      if(q<0||R.map()[q]!==0)continue;
      if(!R.route(x,y,centre[0],centre[1],1,0,0))break;
      const id="raid-"+(R.raid.n+1);
      R.campaign.approach={id,road,d,plan,at:R.t,due:R.raid.at,
        army:Array.from({length:size},(_,i)=>({id:id+"-"+i,role:i===0?"scout":"raider"}))};
      return;
    }
  }
}
export function column(j,now){
  const path=roads[j.road];
  const progress=Math.min(1,Math.max(0,(now-j.at)/Math.max(.1,j.due-j.at)));
  return along(path,path.L+(j.d-path.L)*progress);
}
export function drawColumn(R,T,K,big){
  const j=R.campaign?.approach;
  if(!j||R.peace||R.t<j.at||R.t>j.due||j.due!==R.raid.at)return;
  const [x,y,dx,dy]=column(j,R.t);
  const {S}=T;
  const focus=S.eye?[S.eye.at[0],S.eye.at[2]]:[S.cam.x,S.cam.y];
  if(Math.hypot(x-focus[0],y-focus[1])>Math.max(100,2*Math.max(S.w,S.h)/S.cam.z))return;
  for(let i=0;i<j.army.length;i++){
    const side=i===0?0:((i-1)%3-1)*.38,behind=i===0?0:1.7+Math.floor((i-1)/3)*.55;
    const a=x+dx*behind+dy*side,b=y+dy*behind-dx*side;
    T.push(T.crew("raider"),[a,T.also.deck(a,b),b,Math.atan2(-dx,-dy)],
      [1,R.t*5+i,0,K*big],[.14,.06,.02,0]);
  }
}

// Only persist combat facts. A scene swap must never serialize path
// callbacks, renderer objects, or decorative inhabitants of the camp.
// Realm already persists the combatants and the siege. Keep only the
// additional marching orders keyed to those same people.
const fields=["hx","hy","far","sorcerer","leave","busy","loot","cd","marchId"];
export function battleOf(R){
  if(!R.campaign)return {};
  const orders=R.siege?R.men.filter(m=>m.side&&m.raid&&m.hp>0).map(m=>({
    id:m.id,...Object.fromEntries(fields.filter(k=>m[k]!==undefined).map(k=>[k,m[k]]))
  })):[];
  return {front:{orders,gates:R.gates}};
}
export function resumeBattle(R,save){
  if(!save?.front||!save.campaign)return;
  // Realm normally grants at least four minutes on restart. A border
  // crossing is continuous play. Keep its grace period after offline time.
  if(Date.now()-save.at<120000)R.raid={...save.raid};
  const j=R.campaign.approach;
  if(j&&j.due!==R.raid.at){j.at+=R.raid.at-j.due;j.due=R.raid.at;}
  R.gates=save.front.gates||{};R.nav=null;
  if(!R.siege)return;
  for(const row of save.front.orders){
    const m=R.by(row.id);
    if(!m?.side||!m.raid)continue;
    for(const k of fields)if(Object.hasOwn(row,k))m[k]=row[k];
    if(!m.busy)R.prowl(m);
  }
}

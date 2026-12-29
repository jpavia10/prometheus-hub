// The physical store is a view of paid-for town inventory. A closed crate
// represents a package, never a second source of resources.
import { townStores } from "./stockyard.js";
import { parcelFor, sumStock } from "./provisions.js";
import { pantryModels, parcelKit, rackPlan, placeLots, shelfBoards } from "./granary.js";
import { CALL } from "./goods.js";
import { MAT as M } from "./build.js";
import { hasPainting, paintedGood } from "./plates.js";

const titles = ["Provisions","Tools and valuables","Dry wares"];
export const roomFor = g => parcelFor(g).bay;
export function storeFor(R,b) {
  if (!b || !["warehouse","granary"].includes(b.type) || R.free || !R.haul?.kept) return null;
  const plan=townStores(R);
  if(b.type==="granary"){
    const q=plan.granaries.find(q=>q.b.id===b.id);
    return q&&{...q,...rackPlan(q),plan};
  }
  const site=plan.yards.find(y=>y.b?.id===b.id);
  return site&&{...site,plan};
}
const oak={m:M.PLANK,c:"#845a38",ao:1}, dark={...oak,c:"#533621"};
const band={m:M.METAL,c:"#50473d",ao:1}, linen={m:M.CLOTH,c:"#c9ad7f",ao:1};
export const storeModels={
  ...pantryModels,
  bin_sack(B){
    B.lathe(0,0,[[.026,0],[.038,.014],[.037,.039],[.016,.058],[.012,.060],[.019,.067],[0,.066]],9,linen);
    B.lathe(0,0,[[.016,.056],[.016,.061]],9,dark);
  },
  bin_cask(B){
    B.lathe(0,0,[[.028,0],[.034,.032],[.028,.065],[0,.065]],10,oak);
    for(const h of [.009,.049]) B.lathe(0,0,[[.032,h],[.032,h+.006]],10,band);
  },
  bin_bale(B){
    for(let n=0;n<3;n++)B.box(0,n*.019,0,.076,.019,.079,{...linen,c:["#637584","#b98159","#cbb386"][n],taper:.002});
    for(const x of [-.022,.022])B.box(x,0,0,.006,.059,.081,dark);
  },
  bin_case(B){
    B.box(0,0,0,.075,.063,.079,oak);
    for(const x of [-.027,.027])B.box(x,0,0,.008,.065,.081,dark);
    B.box(0,.037,.04,.024,.014,.002,{...linen,c:"#e0c68d"});
  },
  bin_lock(B){
    B.box(0,0,0,.072,.047,.083,dark);
    for(const x of [-.024,.024])B.box(x,0,0,.009,.05,.085,band);
    B.box(0,.023,.043,.011,.015,.005,{...band,c:"#cc9e42"});
  },
  bin_loaf(B){
    B.blob(0,.012,0,.018,{c:"#d6a050",sq:.67,seed:1,tiny:1});
    B.box(0,.021,0,.004,.002,.022,{...oak,c:"#ffe29f"});
  }
};
export function storeRack(B) {
  for (const y of [.012,.1]) B.box(0,y,0,.68,.012,.11,oak);
  for (const x of [-.344,.344]) for(const z of [-.05,.05])
    B.box(x,0,z,.014,.187,.015,dark);
  B.bar([-.344,.025,-.05],[.344,.173,-.05],.009,dark);
  B.box(0,.174,-.05,.697,.014,.012,oak);
}
export function cupboard(B){
  for (const y of [.01,.076,.14]) B.box(0,y,0,.25,.009,.076,oak);
  for(const x of [-.126,.126])B.box(x,0,0,.01,.207,.076,dark);
  B.box(0,0,-.036,.25,.207,.005,dark);
  B.box(0,.201,0,.27,.009,.083,oak);
}
// The room fitter picks clear walls and records their coordinates. A
// warehouse rack has 7 places on each of 2 shelves. Dense iron stacks
// use the same individual ingots as a cart. Other wares travel in packages.
export function warehouseShelves(inside,floors) {
  const rows = [[],[],[]];
  const items=Object.keys(inside).filter(g=>inside[g]>0).sort();
  // One place per kind on the first circuit keeps a big grain delivery
  // from hiding the town's entire supply of flour or milk.
  for(let pass=0;pass<floors*28;pass++) {
    let full=true;
    for(const g of items){
      const group=rows[roomFor(g)], unit=parcelFor(g).units, n=inside[g]-pass*unit;
      if (n<=0 || group.length>=floors*28)continue;
      full=false;group.push([g,Math.min(unit,n)]);
    }
    if(full)break;
  }
  return rows;
}
export function fillBays(inside,anchors,floor,emit) {
  const rows=warehouseShelves(inside,floor+1),visited={};
  for(const p of anchors) {
    const room=p.bay;
    if (room==null)continue;
    let i=visited[room]??floor*28;
    for(let j=0;j<14;j++,i++) {
      const entry=rows[room][i];
      if(!entry)break;
      const [g,n]=entry, u=(j%7-3)*.094, h=j>=7?.112:.024;
      if(g==="iron"){
        for(let k=0;k<n;k++)
          emit(p,"p_iron",u+(k%3-1)*.022,h+Math.floor(k/6)*.012,Math.floor(k/3)%2?.022:-.022,.6);
      } else emit(p,parcelKit(g,n),u,h,0,1);
    }
    visited[room]=i;
  }
}
export function fillHome(stock,p,emit) {
  // Six named cubbies. Only put out what the family actually has.
  const n=(g,cap)=>Math.min(cap,Math.floor(stock[g]||0));
  for(let i=0;i<n("food",6);i++)emit(p,"bin_loaf",-.095+i%3*.039,.085+Math.floor(i/3)*.021,.01,1);
  for(let i=0;i<n("water",2);i++)emit(p,"bin_cask",.032+i*.056,.085,0,.78);
  for(let i=0;i<n("firewood",10);i++)emit(p,"yard_firewood",-.099+i%5*.018,.019+Math.floor(i/5)*.014,.013,.7);
  if(n("tools",1))emit(p,"bin_case",.057,.019,0,.80);
  if(n("clothes",1))emit(p,"bin_bale",-.062,.149,0,.8);
  if(n("blankets",1))emit(p,"bin_bale",.049,.149,0,.82);
}
export function furnish(R,o,anchors,T) {
  if(!anchors?.length)return;
  const [x,y,z,a]=o.at,c=Math.cos(a),s=Math.sin(a),k=o.k;
  function put(p,name,u,h,v,scale){
    const X=p.x+Math.cos(p.a)*u+Math.sin(p.a)*v, Z=p.z-Math.sin(p.a)*u+Math.cos(p.a)*v;
    T.push(T.kit(name),[x+k*(c*X+s*Z),y+k*(p.y+h),z+k*(c*Z-s*X),a+p.a],[0,.43,0,k*scale]);
  }
  if(o.b.type==="granary"){
    const q=storeFor(R,o.b);
    if(q){
      const add=(name,u,h,v)=>put(anchors[0],name,u,h,v,1);
      shelfBoards(q.rows[o.f],add);
      placeLots(q.rows[o.f],false,add);
    }
  } else if(o.b.type==="warehouse") {
    const q=storeFor(R,o.b);
    if(q)fillBays(q.inside,anchors,o.f,put);
  } else if(o.f===0) {
    const home=R.homes?.byId?.get(o.b.id);
    if(home)fillHome(home,anchors[0],put);
  }
}

const names={fruit:"apples",food:"mixed food",reserved:"awaiting pickup",greens:"greens"};
const units=n=>n.toLocaleString("en-US");
function stockGroup(el,label,part,inspect){
  if(!part.length)return [];
  const row=([g,n])=>{
    const plate=hasPainting(g);
    const mark=plate?el("canvas",{width:56,height:56,"aria-hidden":"true"}):"";
    if(mark)paintedGood(g,mark);
    const action=inspect&&plate;
    return el(action?"button":"div",{class:"bin-row",...(action?{type:"button",onclick:()=>inspect(g)}:{})},mark,el("span",{},names[g]||CALL[g]||g),el("b",{},units(n)));
  };
  return [el("h3",{},label),el("div",{class:"bin-grid"},...part.map(row))];
}
function grainList(el,q,inspect) {
  const {plan:p}=q;
  const section=(name,entries)=>{
    const tally={};
    for(const {g,n} of entries)tally[g]=(tally[g]||0)+n;
    return stockGroup(el,name+" · "+units(sumStock(tally)),Object.entries(tally),inspect);
  };
  const elsewhere=p.count-q.count-p.keep.count-p.base.count-p.excess.count;
  const more=[[elsewhere,"in other granaries"],[p.base.count,"in base stores"],[p.keep.count,"in the keep"],
    [p.excess.count,"over capacity"],[p.reserved,"of the town total awaiting pickup"]]
    .filter(([n])=>n).map(([n,label])=>units(n)+" "+label);
  return [
    el("h3",{},units(q.count)+" of "+units(q.cap)+" food"),
    el("p",{},"This granary’s share of town stores. Each container holds up to ten units. The last can be partly full."),
    ...section("Loading skids",q.yard), ...section("Receiving floor",q.rows[0]), ...section("Loft",q.rows[1]),
    ...stockGroup(el,"Bulk reserve",Object.entries(q.reserve),inspect),
    el("p",{},"Town stores · "+units(p.count)+" whole units"+(more.length?" · "+more.join(" · "):"")),
    el("p",{},"Harvests awaiting collection and goods on the road are counted at their destination only after delivery. Flour and cellar goods are stored separately.")
  ];
}
export function stockList(el,store,inspect){
  if(store.b?.type==="granary")return grainList(el,store,inspect);
  const parts=[[],[],[],[],[]],reserve=[];
  for (const {g,shown,count} of store.bays) {
    parts[g==="beams"||g==="planks"?1:0].push([g,shown]);
    if(count>shown)reserve.push([g,count-shown]);
  }
  const l=store.b?.level||1, shown={};
  for(const row of warehouseShelves(store.inside,l>3?3:l>1?2:1)){
    for(const [g,n] of row)shown[g]=(shown[g]||0)+n;
  }
  for(const [g,n] of Object.entries(store.inside)){
    if(shown[g])parts[2+roomFor(g)].push([g,shown[g]]);
    if(n>(shown[g]||0))reserve.push([g,n-(shown[g]||0)]);
  }
  parts.push(reserve);
  const labels=["Open yard","Drying shed",...titles,"Bulk reserve"];
  return [
    el("p",{},"This warehouse’s share of town stores, including orders awaiting pickup. Containers hold up to ten units. Gold travels in hundreds. Food held in granaries is counted there."),
    ...parts.flatMap((part,i)=>stockGroup(el,labels[i],part,inspect))
  ];
}

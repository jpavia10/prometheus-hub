// The physical store is a view of paid-for town inventory. A closed crate
// represents a package, never a second source of resources.
import { townStores } from "./stockyard.js";
import { parcelFor, sumStock } from "./provisions.js";
import { pantryModels, parcelKit, rackPlan, placeLots, shelfBoards } from "./granary.js";
import { warehouseManifest } from "./inventory.js";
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
// The painted rail and threshold identify the same room from either side.
// All sellable items are added later from the allocation, even at level 5.
const rail = ["#934536","#26635f","#395578"];
const gilt = {m:M.METAL,c:"#daa356"};
export function storeRack(B,k,bay=0) {
  for (const y of [.012,.1]) B.box(0,y,0,.68,.012,.11,oak);
  for (const x of [-.344,.344]) for(const z of [-.05,.05])
    B.box(x,0,z,.014,.187,.015,dark);
  B.bar([-.344,.025,-.05],[.344,.173,-.05],.009,dark);
  B.box(0,.174,-.05,.697,.014,.012,oak);
  if(B.lod===2)return;
  const trim={...oak,c:rail[bay]};
  B.box(0,.093,.055,.70,.019,.008,trim);
  for(const side of [-1,1]){
    const x=side*.339;
    B.box(x,0,.056,.019,.203,.016,trim);
    for(const y of [.021,.104,.189])B.box(x,y,.065,.021,.013,.004,gilt);
    B.bar([x,.04,-.048],[x,.178,.05],.009,dark);
  }
  if(!B.lod)for(let i=-3;i<=3;i++)
    B.box(i*.094,.098,.059,.028,.008,.004,{c:"#e0c282"});
}
// A clear receiving lane, dressed threshold and distinct fittings. There
// is a real opening between the low rails, wide enough for a loaded porter.
export function receivingLane(B,bay,grade,floor) {
  const trim={m:M.PLANK,c:rail[bay]};
  const metal={m:M.METAL,c:"#493e31"};
  B.box(0,.001,.03,.266,.004,.734,{...oak,c:grade>2?"#926439":"#856344"});
  for(const side of [-1,1]){
    B.box(.121*side,.005,.03,.019,.003,.734,trim);
    B.box(.142*side,.001,.03,.009,.009,.734,dark);
    B.box(side*.201,0,.393,.023,.132,.025,dark);
    B.box(side*.201,.124,.393,.028,.014,.031,gilt);
    B.box(side*.201,.06,.432,.017,.02,.097,trim);
  }
  B.box(0,.001,.488,.27,.006,.075,trim);
  for(let i=0;i<=bay;i++)B.box(.033*(i-bay/2),.007,.488,.013,.003,.045,gilt);
  if(B.lod===2)return;
  for(let i=0;i<11;i++)B.box(0,.005,-.28+i*.064,.223,.0015,.002,dark);
  // Counter for the tally clerk. Each room has its own tools.
  if(floor)return;
  B.box(.179,.001,-.323,.084,.09,.151,dark);
  B.box(.179,.091,-.323,.105,.011,.163,trim);
  if (bay===1) {
    // Brass beam balance with suspended pans in the strongroom.
    B.box(.179,.097,-.323,.014,.102,.014,gilt);
    B.box(.179,.189,-.323,.01,.01,.152,gilt);
    for(const s of [-1,1]){
      const z=-.323+s*.057;
      B.lathe(.179,z,[[.002,.128],[.03,.138],[.03,.142],[0,.139]],10,gilt);
      for(const a of [-1,1])B.bar([.179,.19,z],[.179+a*.027,.141,z],.0027,metal);
    }
  } else if (bay===0) {
    // Open inspection sieve on the provisions counter.
    B.lathe(.18,-.321,[[0,.105],[.034,.105],[.043,.13],[.039,.13],[.032,.109],[0,.109]],12,oak);
    B.box(.18,.118,-.386,.013,.009,.061,dark);
  } else {
    // Winding frame for cloth and rope.
    for (const z of [-.377,-.269])B.box(.178,.099,z,.011,.069,.011,oak);
    B.box(.178,.151,-.323,.012,.012,.157,metal);
    for(const a of [0,Math.PI/2])B.bar([.178-.043*Math.cos(a),.158-.043*Math.sin(a),-.254],
      [.178+.043*Math.cos(a),.158+.043*Math.sin(a),-.254],.007,gilt);
  }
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
  const pairs=anchors.reduce((n,p)=>{n[p.bay]=(n[p.bay]||0)+1;return n;},{});
  for(const p of anchors) {
    const room=p.bay;
    if (room==null)continue;
    // Fill opposing racks in pairs. A light load can be seen from either doorpost.
    const rack=visited[room]||0, stride=pairs[room];
    for(let j=0;j<14;j++) {
      const i=floor*28+rack+j*stride;
      const entry=rows[room][i];
      if(!entry)break;
      const [g,n]=entry, u=(j%7-3)*.094, h=j>=7?.112:.024;
      if(g==="iron"){
        for(let k=0;k<n;k++)
          emit(p,"p_iron",u+(k%3-1)*.022,h+Math.floor(k/6)*.012,Math.floor(k/3)%2?.022:-.022,.6);
      } else emit(p,parcelKit(g,n),u,h,0,1);
    }
    visited[room]=rack+1;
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
function stockGroup(el,label,part,inspect,pooled=false){
  if(!part.length)return [];
  const row=([g,n])=>{
    const plate=hasPainting(g);
    const mark=plate?el("canvas",{width:56,height:56,"aria-hidden":"true"}):"";
    if(mark)paintedGood(g,mark);
    const action=inspect&&plate;
    return el(action?"button":"div",{class:"bin-row",...(action?{type:"button",onclick:()=>inspect(g)}:{})},mark,el("span",{},pooled&&g==="food"?"Food":names[g]||CALL[g]||g),el("b",{},units(n)));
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
    el("p",{},"Whole units stored here. Each container holds up to ten units. Mixed food includes portions of different foods."),
    ...section("Loading skids",q.yard), ...section("Receiving floor",q.rows[0]), ...section("Loft",q.rows[1]),
    ...stockGroup(el,"Bulk reserve",Object.entries(q.reserve),inspect),
    el("p",{},"Town stores · "+units(p.count)+" whole units"+(p.loose>=.01?" + "+units(Math.floor(p.loose*100)/100)+" loose":"")+(more.length?" · "+more.join(" · "):"")),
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
  const l=store.share?.level||store.b?.level||1, shown={};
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
    ...warehouseCapacity(el,store),
    el("p",{},"Includes paid orders until pickup. Reserve covers goods beyond the visible racks."),
    ...parts.flatMap((part,i)=>stockGroup(el,labels[i],part,inspect))
  ];
}

export function bayCapacity({share}){
  if(!share)return [];
  const {goods,capacity}=share;
  const wood=["logs","beams","planks"].reduce((n,g)=>n+(goods[g]||0),0);
  return [["Wood",wood,capacity.res.wood],["Stone",goods.stone||0,capacity.res.stone],
    ["Iron",goods.iron||0,capacity.res.iron]].filter(row=>row[2]>0);
}
function warehouseCapacity(el,store){
  const base=sumStock(store.share?.shelter||{});
  return [el("h3",{},"Storage used"),
    ...bayCapacity(store).map(([label,qty,max])=>el("div",{class:"bay-cap"},el("span",{},label),
      el("meter",{min:0,max,value:qty,"aria-label":label+" stored"}),el("b",{},units(qty)+" / "+units(max)))),
    ...(base?[el("p",{},units(base)+" of the camp’s food units are sheltered here.")]:[])];
}

// Town figures describe distinct stages. Over-cap stock is a warning
// about existing goods, never another quantity added to the total.
export function stockSheet(el,store,inspect,R) {
  const body=el("div",{});
  const local=()=>{
    const s=storeFor(R,store.b);
    if(!s){body.replaceChildren(el("p",{},"This store has closed."));return;}
    const m=warehouseManifest(R,s.plan.allocation).byId.get(s.b.id);
    const items=stockList(el,s,inspect);
    if(m){
      const cargo=list=>{
        const t={};
        for(const q of list)t[q.commodity]=(t[q.commodity]||0)+q.quantity;
        return Object.entries(t);
      };
      const inbound=cargo(m.incoming.filter(q=>q.from!=="return")),outbound=cargo(m.outgoing);
      const refunds=cargo(m.incoming.filter(q=>q.from==="return"));
      items.push(...stockGroup(el,"Returning after deliveries",refunds,inspect,true),
        ...stockGroup(el,"Arriving here",inbound,inspect,true),
        ...stockGroup(el,"Collected here",outbound,inspect,true),
        ...stockGroup(el,"Awaiting pickup · included in stock",Object.entries(m.reserved),inspect,true));
    }
    body.replaceChildren(...items);
  };
  local();
  const read=()=>{
    const {audit:a,buildings}=warehouseManifest(R);
    const section=(key,label)=>{
      const entries=Object.entries(a[key]).filter(([,n])=>n>=.01)
        .map(([g,n])=>[g,Math.round(n*100)/100]);
      return stockGroup(el,label,entries,inspect,true);
    };
    body.replaceChildren(el("div",{class:"bay-caption"},el("h3",{},"Across town"),
      el("button",{type:"button",onclick:read},"Refresh")),
      el("p",{},"Snapshot of town goods. Reserved orders remain in storage until a carrier collects them."),
      ...section("overflow","Above capacity · included below"),
      ...section("reserved","Reserved for pickup"),
      ...section("inTransit","On the road"),
      ...section("staged","Delivered to building sites"),
      ...section("production","At fields and workplaces"),
      ...section("heaps","On the ground"),
      ...section("stored","Available to spend"),
      ...buildings.filter(b=>b.id==="camp" || b.capacity.res.gold).flatMap(b=>
        stockGroup(el,(b.type==="camp"?"Camp":b.type==="townhall"?"Town hall":b.type[0].toUpperCase()+b.type.slice(1))+" · included in stores",Object.entries(b.stored),inspect,true)));
  };
  const tab=(name,open)=>el("button",{type:"button",onclick:()=>show(open),"aria-pressed":String(!open)},name);
  const here=tab(store.b.type==="granary"?"This granary":"This warehouse",false);
  const town=tab("Town deliveries",true);
  function show(open){
    here.setAttribute("aria-pressed",String(!open));
    town.setAttribute("aria-pressed",String(open));
    if(open)read();
    else local();
  }
  return [el("div",{class:"bay-switch",role:"group","aria-label":"Stock view"},here,town),body];
}

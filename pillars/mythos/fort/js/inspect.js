/* Inspect without changing the simulation, selection, placement or the underlying sheet. */
import { CALL, WARE, WOOD } from "./goods.js";
import { TYPES } from "./pieces.js";
import { ASFOOD } from "./trades.js";
import { U } from "./realm.js";
import { returnCargo } from "./inventory.js";
import { handCap } from "./haul.js";
import { artUrlFor, entityArtUrlFor, goodArtUrlFor, loadDetailManifest, unitEntityId } from "./detailpanel.js";

const title = s => s.replace(/^./, c => c.toUpperCase());
const goodsName = g => title(CALL[g] || g);
const number = n => Math.floor(n).toLocaleString("en-US");
const notes = {
  wood:"Timber, beams and planks share a storage limit. The building account lists the pieces actually sent.",
  stone:"Builders use stone from quarries and loose stone gathered by hand.",
  food:"The town’s provisions feed households and soldiers.",
  iron:"Iron supplies workshops, weapons and construction.",
  gold:"Used in trade, training and construction.",
  logs:"Timber comes from the woods. The saw cuts it into beams and planks.",
  beams:"Sawn timbers support the frames of buildings.",
  planks:"Sawn boards for floors and fittings."
};

// Unlike trades.have(), reading a detail page must never rebalance the pantry.
export function available(R,g) {
  if (ASFOOD[g]) return Math.min(R.res.food || 0, ASFOOD[g].reduce((n,k)=>n+(R.larder?.[k]||0),0));
  return R.res[g] || 0;
}
export function stockFacts(R,g) {
  const cap=R.cap?.[g], limit=handCap(g);
  const waiting=Object.values(R.works || {}).reduce((n,w)=>n+Math.max(0,(w.need?.[g]||0)-(w.got?.[g]||0)),0);
  const yard=[...(R.yards?.values()||[])].reduce((n,y)=>n+(y.goods?.[g]||0),0);
  return [
    ["Available in town",number(available(R,g))],
    Number.isFinite(cap) && ["Capacity",number(cap)],
    waiting>0 && ["Committed, due on site",number(waiting)],
    yard>=1 && ["At workshop doors",number(yard)],
    g!=="wood" && ["Per porter",limit ? number(limit) : "Cart only"],
    Number.isFinite(R.rate?.[g]) && ["Estimated rate",R.rate[g].toLocaleString("en-US",{maximumFractionDigits:1,signDisplay:"exceptZero"})+" / min"]
  ].filter(Boolean);
}
export function installInspection(C, repositionNotice=()=>{}) {
  const {el,R}=C;
  const modal=el("dialog",{id:"plate-view","aria-labelledby":"plate-name"});
  // The shared status element can move into any open dialog. Replace only
  // this section so changing an illustration never removes that element.
  const section=el("section",{});
  modal.append(section);
  document.body.append(modal);
  const close=()=>modal.close();
  let turn=0;
  modal.addEventListener("close",()=>{if (!modal.open) { turn++; section.replaceChildren(); repositionNotice(); }});
  modal.addEventListener("click",e=>{if(e.target===modal)close();});
  modal.addEventListener("keydown",e=>e.stopPropagation());
  const button=(text,onclick,attrs={})=>el("button",{type:"button",class:"plate-action",onclick,...attrs},text);
  function show(name,kind,image,copy="",rows=[],links=[],body=null) {
    const token=++turn;
    const art=el("div",{class:"plate-picture",hidden:true});
    const render=src=>{
      if(token!==turn || !src) return;
      const img=el("img",{alt:name,decoding:"async"});
      img.onload=()=>{if(token===turn)art.hidden=false;};
      img.onerror=()=>{art.hidden=true;};
      art.replaceChildren(img);img.src=src;
    };
    if(typeof image==="function")loadDetailManifest().then(m=>render(image(m)));
    else render(image);
    const back=button("×",close,{class:"plate-close","aria-label":"Close details"});
    section.replaceChildren(back,art,el("div",{class:"plate-copy"},
      el("small",{},kind),el("h2",{id:"plate-name"},name),copy?el("p",{},copy):null,
      rows.length?el("dl",{},...rows.flatMap(([k,v])=>[el("dt",{},k),el("dd",{},v)])):null,
      links.length?el("div",{class:"plate-links"},...links):null,body));
    if(!modal.open) { modal.showModal(); repositionNotice(); }
    modal.scrollTop=0;
    back.focus({preventScroll:true});
  }
  function index(items,head,kind,inspect,extra=null) {
    const search=el("input",{type:"search",placeholder:"Search "+kind.toLowerCase(),"aria-label":"Search "+kind.toLowerCase()});
    const list=el("div",{class:"plate-list"});
    const filter=()=>{
      const q=search.value.trim().toLowerCase();
      const matches=items.filter(([key,label])=>(label+" "+key).toLowerCase().includes(q));
      list.replaceChildren(...matches.map(([key,label])=>button(label,()=>inspect(key,filterBack),{"data-entry":key})));
      matches.forEach(([,,value],i)=>{if(value!=null)list.children[i].append(el("b",{},value));});
      if(!matches.length) list.append(el("p",{},"No match. Try a shorter name."));
    };
    let scroll=0;
    function filterBack(){
      show(head,kind,null,"",[],[],body);
      modal.scrollTop=scroll;
      search.focus({preventScroll:true});
    }
    const body=el("div",{},search,extra ? extra(filterBack) : null,list);
    list.addEventListener("click",()=>{scroll=modal.scrollTop;},true);
    search.oninput=filter;
    filter();filterBack();
  }
  C.inspectGood=(g,back,backText="All goods")=>{
    const related=g==="wood"?WOOD:WOOD.includes(g)?["wood",...WOOD.filter(k=>k!==g)]:[];
    const links=related.map(k=>button(goodsName(k)+" · "+number(available(R,k)),()=>C.inspectGood(k,back,backText)));
    if(back)links.unshift(button(backText,back));
    show(goodsName(g),"Town stores",m=>goodArtUrlFor(g,m),[notes[g],WARE[g]?.from,WARE[g]?.to].filter(Boolean).join(" "),stockFacts(R,g),links);
  };
  C.inspectHeap=(heap)=>{
    const entries=Object.entries(heap?.goods||{}).filter(([,n])=>n>0.01).sort((a,b)=>b[1]-a[1]);
    if(!entries.length)return false;
    const [top]=entries[0];
    const rows=entries.map(([g,n])=>[goodsName(g)+" in this stack",number(n)]);
    rows.push(["Total pieces",number(entries.reduce((a,[,n])=>a+n,0))]);
    const links=entries.map(([g,n])=>button(goodsName(g)+" · "+number(n),()=>C.inspectGood(g,()=>C.inspectHeap(heap),"This stack")));
    show(goodsName(top)+" stack","On the ground",m=>goodArtUrlFor(top,m),
      [notes[top],WARE[top]?.from,WARE[top]?.to].filter(Boolean).join(" ")+" Haulers will carry this to the stores or a building site.",rows,links);
    return true;
  };
  C.allGoods=async()=>{
    const manifest=await loadDetailManifest();
    if(!manifest?.goods)return C.toast("The goods list didn't load. Reopen it to retry.");
    index(manifest.goods.map(({id,label})=>[id,label||goodsName(id),number(available(R,id))]),"Goods on hand","Goods",C.inspectGood);
  };
  C.inspectUnit=(u,m,back)=>{
    const k=U[u],stats=[];
    if(!k)return;
    if(m)stats.push(["Health",Math.ceil(m.hp)+" / "+m.max]);
    if(k.at)stats.push(["Trains at",TYPES[k.at]?.label||title(k.at)]);
    for(const [key,label] of [["hp","Base health"],["dmg","Attack"],["arm","Armour"],["reach","Reach"],["v","Speed"]])
      if(Number.isFinite(k[key]))stats.push([label,String(k[key])]);
    if(k.time) stats.push(["Training time",k.time+" s"]);
    if(k.cost) stats.push(["Training cost",Object.entries(k.cost).filter(([,n])=>n>0).map(([g,n])=>number(n)+" "+goodsName(g).toLowerCase()).join(", ")]);
    const actions=back?[button("All units",back)]:[];
    if(k.gear?.length && !k.foe && !k.hero && !k.lord) actions.push(button("Weapons",()=>C.inspectGood("arms",()=>C.inspectUnit(u,m,back),"Unit details")));
    show(k.name,k.hero||k.lord?"Heroes":k.foe?"Opponents":"Army",a=>entityArtUrlFor(unitEntityId(u),a),k.say,stats,actions);
  };
  C.unitButton=(u,m)=>button("Inspect "+U[u].name,()=>C.inspectUnit(u,m),{class:"inspect-unit","data-unit":u});
  C.allUnits=()=>index(Object.entries(U).map(([u,k])=>[u,k.name,k.hero||k.lord?"Hero":k.foe?"Foe":TYPES[k.at]?.label]),
    "Units and heroes","Units",(u,back)=>C.inspectUnit(u,null,back),
    back=>button("Militia illustration",()=>show("Militia","Army reference",a=>entityArtUrlFor("unit_militia",a),
      "An illustration of the town guard. Militia has no separate training order in this town.",[],[button("Unit guide",back)]),{id:"militia-art"}));
  C.haulDetails=()=>{
    const H=R.haul, carts=(H?.hands || []).filter(h=>h.cart && h.st!=="idle");
    const rows=[["Carts working",carts.length+" / "+(H?.carts()||0)]];
    let hasRefund=false;
    const list=o=>Object.entries(o||{}).map(([g,n])=>number(n)+" "+goodsName(g).toLowerCase()).join(", ")||"Empty";
    for (const h of carts) {
      const phase=({go:"Fetching",load:"Loading",carry:"Delivering",drop:"Unloading",take:"Collecting",lift:"Loading",back:"Returning",put:"Unloading"})[h.st]||"On route";
      const prefix=carts.length>1?"Cart "+h.id+" · ":"";
      if (!h.drops?.length) {
        rows.push([prefix+phase,list(h.load)]);
        continue;
      }
      for (const [i,d] of h.drops.entries()) {
        const b=R.about(d.id,R.works[d.id]);
        const name=TYPES[b?.type]?.label || "Site";
        rows.push([prefix+(i?"Next":phase)+" · "+name,list(d.load)]);
      }
      const refund=returnCargo(h);
      if(refund){
        hasRefund=true;
        rows.push([prefix+"Back to storage",list(refund)]);
      }
    }
    const copy=hasRefund?"The cart finishes its deliveries first. You can use the returned goods once there’s room to store them."
      : carts.length?"Loads are listed in stop order.":"The carts are waiting for a load.";
    show("Hauling","Building works",a=>entityArtUrlFor("haul_cart",a),copy,rows);
  };
  C.shipDetails=()=>show("Trading ship","Waterways",a=>entityArtUrlFor("trade_ship",a),"Ships pass along the waterways. The town’s own shipments are listed under caravans.");
  // Image buttons are separate from build, trade and recruitment actions.
  document.addEventListener("click",e=>{
    const wrap=e.target.closest(".dp-art-wrap");
    const img=wrap?.querySelector("img");
    if(!img)return;
    const type=wrap.dataset.artType, entity=wrap.dataset.artEntity;
    const openLevel=(level,manifest)=>{
      const levels=Object.keys(manifest?.items?.[type]?.levelArt||{}).filter(i=>manifest.items[type].levelArt[i].artStatus==="ready");
      const actions=levels.length>1 ? levels.map((i,n)=>button("Level "+(n+1),()=>openLevel(i,manifest),{"aria-pressed":String(+i===+level),"data-level":i})):[];
      show(img.alt,actions.length?"Building levels":"The Fort",artUrlFor(type,manifest,level)||img.src,"",[],actions);
    };
    if(entity||!type) show(img.alt,"The Fort",img.src);
    else loadDetailManifest().then(m=>openLevel(wrap.dataset.artLevel,m));
  });
  loadDetailManifest();
}

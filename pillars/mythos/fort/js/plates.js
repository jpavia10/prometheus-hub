// Gemini's illustrations. Live floor plans and quantities still come from the game.
const ROOT = new URL("../art/gemini/", import.meta.url);
const chapters = ("Kilns and masonry|Dairy and preservation|Glass and ink|Inside the fort|Towers|The garrison|Road and river|Townsfolk|Civic life|Trades and markets|Fields and mills|Homes|Defences|Sacred places|Rooms and workshops|Soldiers|People at work|Officers|Wildlife|Materials|Orchards and crops|Trees|Street furniture|The valley|Life in town|In the streets|Settlements|Ruins|Arrival|Cartography|Goods and signs|Winter|Craftspeople|Public works|Trade goods|Movement|Building surfaces|Lifting gear|Rooflines|Fields|Undergrowth|Herds|On campaign|Siege engines|Arms|Tools|Beds|Furnishings|Clothes|Portraits|Merchant camps|The fire bearer|Banners and towns|Journeys|Weathering|Fire and dust|Before and after|The chronicle|The valley in paint|Interface fittings|Feast days|Street and trade").split("|");
let request;
export function entry(index, type, view="levels"){
  const key=({masonry:"masonsyard",forge:"blacksmith"})[type]||type;
  if(view==="inside"){
    const room=({house:"poor_house",townhouse:"poor_house",cottage:"poor_house",manor:"rich_manor"})[key]||key;
    for(const g of [4,15])if(index[g].includes(room))return [g,index[g].indexOf(room)];
  }
  for(const suffix of [view,"levels","build"]){
    for(const g of [1,2,3,6,9,10,11,12,13,14,34,44]){
      const i=index[g].indexOf(key+"_"+suffix);
      if(i!==-1)return [g,i];
    }
  }
  return type?[27,0]:[61,index[61].indexOf("harvest")];
}
export function bookButton(el,type,view) {
  return el("button",{class:type?"act plate-link":"row plate-cover",type:"button",onclick:()=>openBook(el,type,view)},
    type?view==="inside"?"Room studies":"Builder’s plates":el("span",{},el("b",{},"The workshop book"),el("small",{},"Gemini’s illustrated guide · 62 chapters")));
}
async function openBook(el,type,view){
  const close=el("button",{type:"button",class:"act",onclick:()=>d.close()},"Close");
  const text=el("p",{"aria-live":"polite"},"Opening the workshop book…");
  const d=el("dialog",{id:"plates","aria-label":"The workshop book"},el("header",{},el("strong",{},"The workshop book"),close),text);
  d.addEventListener("close",()=>d.remove(),{once:true});
  d.addEventListener("keydown",e=>e.stopPropagation());
  document.body.append(d);d.showModal();
  try{
    request??=fetch(new URL("index.json",ROOT)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
    const index=await request;if(!d.open)return;
    let [group,i]=entry(index,type,view);
    const picture=el("div",{class:"plate-image",role:"img"});
    const pick=el("select",{"aria-label":"Chapter",onchange:()=>{group=Number(pick.value);i=0;draw();}},
      ...chapters.map((s,j)=>el("option",{value:j+1},(j+1)+" · "+s)));
    const flip=n=>{i=(index[group].length+i+n)%index[group].length;draw()};
    const prev=el("button",{type:"button",class:"act",onclick:()=>flip(-1)},"Previous");
    const next=el("button",{type:"button",class:"act",onclick:()=>flip(1)},"Next");
    d.append(pick,picture,el("footer",{},prev,text,next));
    function draw(){
      const names=index[group],page=Math.floor(i/9),cell=i%9,rows=Math.min(3,Math.ceil((names.length-page*9)/3));
      const name=names[i].replaceAll("_"," "), title=/^\d+$/.test(name)?chapters[group-1]:name[0].toUpperCase()+name.slice(1);
      text.textContent=title+" · "+(i+1)+" / "+names.length;pick.value=group;
      prev.disabled=next.disabled=names.length===1;
      const src=new URL(group+"-"+page+".webp",ROOT), img=new Image();
      picture.setAttribute("aria-label",title);
      picture.style.backgroundImage="none";
      const token=picture.dataset.page=group+"/"+i;
      img.onload=()=>{
        if(token!==picture.dataset.page)return;
        picture.style.backgroundImage='url("'+src+'")';
        picture.style.backgroundSize="300% "+rows*100+"%";
        picture.style.backgroundPosition=(cell%3)*50+"% "+Math.floor(cell/3)*100/Math.max(1,rows-1)+"%";
      };
      img.onerror=()=>{if(token===picture.dataset.page)text.textContent="Plate unavailable offline."};
      img.src=src;
    }
    draw();
  }catch{request=null;text.textContent="The workshop book is unavailable. Reopen it when connected."}
}
// The painted goods replace the default game icon only after successful decode.
// Keep the canvas and its labels, including the engine's offline fallback.
const marks={
  logs:[1,0],beams:[1,1],planks:[1,2],charcoal:[1,3],stone:[1,4],ashlar:[1,5],
  brick:[1,6],rooftile:[1,7],ore:[1,8],iron:[1,9],coal:[1,10],silver:[1,11],
  gold:[2,0],salt:[2,1],lime:[2,2],glass:[2,3],tools:[2,4],arms:[2,5],mail:[2,6],shoes:[2,7],
  hemp:[2,8],leaf:[2,9],cloth:[2,10],linen:[2,10],clothes:[2,11],blankets:[2,10],firewood:[1,0],
  wool:[3,0],hides:[3,1],leather:[3,2],boots:[3,3],saddles:[3,4],feathers:[3,5],
  arrows:[3,6],food:[3,8],flour:[3,9],bread:[3,10],cheese:[3,11],
  smoked:[4,0],eggs:[4,2],beer:[4,4],barrels:[4,5],wine:[4,7],glass:[4,11]
};
const tiles=new Map();
export const hasPainting=g=>!!marks[g];
export function paintedGood(g,c){
  if(!marks[g]||typeof Image==="undefined"||!c.getContext)return;
  const [sheet,cell]=marks[g];
  if(!tiles.has(sheet)){
    const img=new Image();img.src=new URL(sheet===2?"31-0.webp":"31_"+sheet+".webp",ROOT);
    tiles.set(sheet,img.decode().then(()=>img).catch(()=>null));
  }
  tiles.get(sheet).then(img=>{
    if(!img)return;
    const ctx=c.getContext("2d");if(!ctx)return;
    // The second 4:3 sheet is centred in its 540×320 atlas cell.
    const h=sheet===2?img.height/9:img.height/3, w=sheet===2?h:img.width/4;
    const left=sheet===2?(img.width-4*w)/2:0;
    ctx.save();ctx.clearRect(0,0,c.width,c.height);
    ctx.beginPath();ctx.arc(c.width/2,c.height/2,c.width/2,0,Math.PI*2);ctx.clip();
    ctx.drawImage(img,left+cell%4*w,Math.floor(cell/4)*h,w,h,0,0,c.width,c.height);ctx.restore();
  });
}

import { pressLabel, pressCamera } from "./presshouse.js";
import { fieldView, fieldLabel, fieldCarrier } from "./harvest.js";
import { CROPS } from "./fields.js";
import { foodShop, FOOD_WORK, foodOrigin, foodLabel, foodStock, foodAngle, stoneFloor } from "./grist.js";
import { mineState } from "./winding.js";
import { SHOPS, metalShop, metalLabel } from "./ironwork.js";
import { quarryOrigin, quarryKey, quarryPose, quarryGrade, pitStage, pitStock, pitCart, QUARRY_NAMES } from "./stonework.js";
/* Camera-only view of the actual plot. Never step the realm, move a worker,
   or fabricate a job for the sake of the close-up. */
import { buildReadout, incomingLoad } from "./foreman.js";
import { TYPES } from "./pieces.js";
import { timberOrigin } from "./milldrive.js";
import { GANGS } from "./woods.js";
import { rank } from "./grades.js";
import { RECIPE } from "./trades.js";

const job = {out:"Heading into the woods", chop:"Chopping", fall:"Tree falling", trim:"Trimming branches",
  split:"Splitting firewood", hitch:"Hitching the team", drag:"Hauling home", stack:"Unloading", rest:"Resting at camp"};
const waits = {still:"Waiting for workers",pickup:"Waiting for pickup",full:"Waiting for pickup",enough:"Plenty in stock",warm:"Firewood stocked",
  wait:"Waiting for logs",none:"No tree in reach"};
const counts = x => Math.max(0,Math.floor(x||0)).toLocaleString("en-US");

export function watchLabel(R,b,g){
  const y=R.yards?.get(b.id), paused=R.stopped?.[b.id], run=y?.run;
  const closed=paused?"Production paused":R.fires?.shut(b.id)?"Closed by fire":"";
  if(b.type==="mine"){
    const {pose,good,rate,why}=mineState(R,b);
    return [why||pose.stage,rate.toFixed(1)+" "+good+"/min   ·   "+counts(y?.goods[good])+" awaiting pickup"];
  }
  if(b.type==="winery")return y?pressLabel(R,y):[closed||"Waiting for workers",""];
  if(foodShop(b.type))return y?foodLabel(R,y):[closed||"Waiting for workers",""];
  if(metalShop(b.type))return y?metalLabel(R,y):[closed||"Waiting for workers",""];
  if(b.type==="quarry"){
    const q=R.quarries?.get(b.id), yard=R.yards?.get(quarryKey(b));
    const doing=closed||R.quarryWait(q);
    const cell=q?.cell,site=cell?.site;
    if(site&&site.cells.length>1){
      const active=site.cells.filter(c=>c.face&&!R.quarryWait(c.face));
      const rate=active.reduce((s,c)=>s+c.face.rate,0);
      const head=site.heads[0];
      const phase=active.length ? (head.face && !R.quarryWait(head.face) ?
        quarryPose(head.machine,pitStage(head.face)).stage : "Working the cut") : doing;
      return [phase,rate.toFixed(1)+" stone/min across "+site.cells.length+" tiles · "+counts(pitStock(site))+" awaiting pickup"];
    }
    const stage=doing||quarryPose(cell?.machine||quarryGrade(b),q.turn).stage;
    const rate=doing?0:q.rate;
    return [stage,rate.toFixed(1)+" stone/min here   ·   "+counts(site?pitStock(site):yard?.goods.stone)+" awaiting pickup in yard"];
  }
  if(b.type==="sawmill"){
    const n=RECIPE.sawmill.need.logs;
    const idle=!y || R.trades.pace(y)<=0 ? "Waiting for workers" : "";
    const pct=run?Math.min(100,Math.floor(100*run.t/run.T)):0;
    const doing=run?"Sawing "+run.need.logs+" logs · "+pct+"%":waits[y?.why] ||
      (y?.tray?.logs>=n?"Logs ready":"Waiting for logs");
    return [closed||idle||doing, counts(y?.tray?.logs)+" logs ready   ·   "+counts(y?.goods?.beams)+" beams   ·   "+counts(y?.goods?.planks)+" planks"];
  }
  const species=g?.tree?.k;
  const type=g?.job==="split"?"firewood":species;
  const load=type && ["chop","trim","drag","stack"].includes(g.st)?" · "+type:"";
  const reason=g?.why==="full"?"Timber stores full":waits[g?.why];
  const action=g ? (g.st==="rest"&&reason || job[g.st] || "On duty")+load : "Waiting for the crew";
  return [closed||action,counts(y?.goods?.logs)+" logs in yard   ·   "+counts(y?.goods?.firewood)+" firewood"];
}

export function watchTimber({R,S,peek,b,el,wake,done,testDraw,perch,setPaused,construction=false}){
  const field=!construction && b.type==="farm" && R.fields?.at(b.x,b.y);
  const quarry=b.type==="quarry", mill=b.type==="sawmill", [level]=rank(b.type,b.level||1);
  const press=!construction&&b.type==="winery";
  const food=press?["Press House","Press","Vineyard press","Cellar press","Estate press"]:!construction&&foodShop(b.type)&&FOOD_WORK[b.type], oven=b.type==="bakery";
  const mine=b.type==="mine",smith=!construction&&(mine||metalShop(b.type));
  const metal=smith&&({mine:["Mine","Shaft"],forge:["Forge","Bellows"],smithy:["Smithy","Anvil"],charcoal:["Burner","Clamp"]})[b.type];
  const titles=food?food.slice(2):mine&&!construction?["Pit windlass","Winding tower","Deep mine"]:smith?SHOPS[b.type]:quarry?QUARRY_NAMES:mill?["Saw pit","Twin saw pits","Frame saw"]:["Woodcutters’ camp","Timber yard","Hoist yard"];
  const site=()=>S.sites?.jobs.get(b.id);
  const pit=()=>quarry && R.quarries?.get(b.id)?.cell?.site;
  const stretch=construction&&quarry&&R.works[b.id]?.tiles;
  const footprint=stretch&&(()=>{
    const X=stretch.map(t=>t.x),Z=stretch.map(t=>t.y),x=Math.min(...X),z=Math.min(...Z);
    return [b.x-x,b.y-z,Math.max(...X)-x+1,Math.max(...Z)-z+1,0];
  })();
  const [i,j,w,d,face]=footprint||b.foot||[];
  const origin=construction ? {
    x:b.x-i+w/2,z:b.y-j+d/2,yaw:(face||0)*Math.PI/2,
    h:site()?.g ?? S.land.heightAt(b.x+.5,b.y+.5)
  } : field?{x:b.x+.5,z:b.y+.5,yaw:0,h:0}:food?foodOrigin(b,S):quarry?quarryOrigin(b,S.land):timberOrigin(b,S.land);
  const cam=S.cam, previous={x:cam.x,y:cam.y,z:cam.z,yaw:cam.yaw};
  const button=(name,fn)=>el("button",{type:"button",onclick:fn},name);
  const status=el("b"),stock=el("span");
  const exit=button("Back to map",()=>view.close());
  const tabs=el("div",{class:"wt-tabs",role:"group","aria-label":"View"});
  const crop=el("strong",{},field?CROPS[field.crop].name:"");
  const complex=quarry&&!construction&&pit()?.cells.length>1;
  const title=field?el("div",{class:"wt-heading"},el("small",{},"Field · "+field.tiles.length+(field.tiles.length===1?" tile":" tiles")),crop):el("div",{class:"wt-heading"},el("small",{},(construction?"Build":food?food[0]:smith?metal[0]:quarry?"Quarry":mill?"Sawmill":"Lumber camp")+"   ·   Level "+level),
    el("strong",{},construction?TYPES[b.type].label:complex?pit().cells.length+" tiles · "+QUARRY_NAMES[pit().heads[0].machine-1]:titles[level-1]));
  const view=el("dialog",{id:"wood-watch","aria-label":construction?"Watch construction":"Watch work"},
    el("header",{},title,exit),
    el("section",{},el("div",{class:"wt-readout"},status,stock),tabs));
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const crews=()=>R.fellers?.gangs.filter(g=>g.id===b.id)||[];
  let focus=0,side=0,lastUpdate=0;
  let cut=null, cropHand=null;
  function lowerRoof(){
    if(cut && peek?.on===cut)peek.drop();
    cut=null;
  }
  function select(i){
    if(food&&!oven&&!press){
      if(i!==1)lowerRoof();
      else if(!cut){
        if(!peek?.open(b,stoneFloor(b.type)))return;
        cut=peek.on;
      }
    }
    if(food)side=0;
    focus=i;
    for(const [k,tab] of [...tabs.children].entries())tab.setAttribute("aria-pressed",String(k===i));
    frame(0,true);testDraw?.();wake(500);
  }
  const hoist=construction && button("Hoist",()=>select(2));
  tabs.append(button(field?"Field":construction||quarry?"Site":mill?"Mill":"Yard",()=>select(0)));
  if(construction){
    tabs.append(button("Delivery",()=>select(1)),hoist);
    hoist.hidden=true;
  }
  else if(field)tabs.append(button("Rows",()=>select(1)),button("Harvest",()=>select(2)),button("Follow",()=>select(3)));
  else if(food)tabs.append(button(food[1],()=>select(1)),button("Stock",()=>select(2)));
  else if(smith)tabs.append(button(metal[1],()=>select(1)));
  else if(quarry){
    tabs.append(button((pit()?.grade||b.level)<3?"Skids":"Hoist",()=>select(1)));
    if(complex){
      tabs.append(button("Landing",()=>select(2)));
      if(pit().grade>=2)tabs.append(button("Cart",()=>select(3)));
    }
  }
  else if(mill)tabs.append(button("Saw",()=>select(1)));
  else {
    // An unstaffed or just-built camp can have no gang until the next tick.
    const n=GANGS(b.level||1);
    for(let j=1;j<=n;j++)tabs.append(button(n===1?"Follow crew":"Crew "+j,()=>select(j)));
  }
  // Saved grade 2 already has rails even though the card still shows step 1.
  if(!construction&&mine&&b.level>1)tabs.append(button("Cart",()=>select(2)));
  let control;
  if(food&&setPaused&&!R.free&&!R.instant){
    control=button("Pause",()=>{
      if(!R.blocks().has(b.id))return;
      setPaused(!R.stopped?.[b.id]);
      frame(0,true);testDraw?.();wake(500);
    });
    control.setAttribute("aria-label","Pause production");
    tabs.after(control);
    view.classList.add("food-watch");
  }
  const turn=button("Turn",()=>{side=(side+1)%4;frame(0,true);testDraw?.();wake(500)});
  view.firstChild.insertBefore(turn,exit);
  function frame(dt,force=false){
    if(!view.open)return;
    if((construction?!R.works[b.id]:!R.blocks().has(b.id))||(complex&&!pit())||(field && R.fields.at(b.x,b.y)!==field)){view.close();return}
    const task=construction && R.works[b.id];
    const work=task && site()?.job;
    // A worker may still be compiling the site when its card first opens.
    const beam=work?.lifts?.find(l=>l.b>task.t/task.T) || work?.lifts?.at(-1);
    if(construction){
      hoist.hidden=!beam;
      tabs.children[1].hidden=!work?.box?.yard;
      if(focus && tabs.children[focus].hidden){select(0);return;}
    }
    const cart=complex&&focus===3&&pitCart(pit(),S.land);
    if(complex&&focus===3&&!cart){select(0);return;}
    const carrier=construction && focus===1 && task && incomingLoad(R.haul,b.id);
    const team=field||construction||food||mill||quarry||smith?[]:crews(), g=team[focus-1]||team.find(a=>a.st!=="rest")||team[0];
    const follow=!mill && focus>0 && g && g.st!=="stack" && g.st!=="rest";
    // Look back from the camp side so the trunk does not mask the cutters.
    // A single bearing per trip keeps the camera steady around bends.
    const yard=R.yards.get(b.id);
    const look=construction && focus===2 ? beam.turn-.16 : follow&&g.tree&&yard ? Math.atan2(yard.x-g.tree.x,yard.y-g.tree.y)+.18 : origin.yaw-.24;
    // Face the winding wheel when the crane is selected. Looking down the
    // jib hides its swing behind the mast for much of the cut.
    if(field)cropHand=focus===3?fieldCarrier(R,field,cropHand):null;
    const plot=field&&fieldView(R.fields,field,focus,side,cropHand);
    const angle=press&&pressCamera(focus,side);
    const yaw=complex&&focus===2 ? pit().dock.dockYaw-.44+side*Math.PI/2 : plot?plot.yaw:press?origin.yaw+angle.yaw:food?origin.yaw+foodAngle(b.type,focus,side):look+side*Math.PI/2+(quarry&&level===3?1.39:mine&&focus===1?-.26:0);
    const X=Math.sin(yaw), Z=Math.cos(yaw);
    const high=level===3&&mill;
    let x=origin.x,z=origin.z;
    let wide=3.85,tall=high?3.12:2.59, lift=high?.58:.38;
    if(construction){
      const angle=yaw-origin.yaw, c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
      wide=w*c+d*s+.78;
      tall=(d*c+w*s)*.64+(b.type==="warehouse"||high?2.25:1.68);
      lift=b.type==="warehouse" || high ? .55 : .33;
      if(focus===1){
        const pad=work.box.yard;
        if(carrier){
          const {x:cx,y:cz,bx,by,cart}=carrier;
          x=cart&&Number.isFinite(bx)?(cx+bx)/2:cx;
          z=cart&&Number.isFinite(by)?(cz+by)/2:cz;
          wide=cart?2.35:1.45;tall=cart?1.86:1.26;
        }else{
          // Keep the apron and the site together between trips.
          wide=Math.max(3.4,Math.hypot(pad.x-x,pad.y-z)+2.7);
          tall=wide*.76;
          x=(x+pad.x)/2;z=(z+pad.y)/2;
        }
        lift=.22;

      }else if(focus===2){
        x=beam.x+Math.sin(beam.turn)*.16;
        z=beam.z+Math.cos(beam.turn)*.16;
        wide=Math.max(1.6,(side%2 ? .75 : beam.len)+.52);
        tall=beam.y+.88+(side%2?beam.len*.65:0);
        lift=beam.y*.5+.1;
      }
    }else if(plot){
      ({x,z,wide,tall,lift}=plot);
    }else if(press){
      x+=Math.cos(origin.yaw)*angle.u+Math.sin(origin.yaw)*angle.v;
      z+=Math.cos(origin.yaw)*angle.v-Math.sin(origin.yaw)*angle.u;
      ({wide,tall,lift}=angle);
    }else if(food){
      const water=b.type==="watermill", k=origin.k||1;
      if(focus){
        const stock=focus===2, m=cut?.I.main;
        const [u,v]=stock ? (oven?[-.14,.33]:water?[.085,.56]:[.795,.355]) :
          oven?[b.level>3 ? .222 : .276,.319]:[m.x,m.z+.03];
        x+=k*(Math.cos(origin.yaw)*u+Math.sin(origin.yaw)*v);
        z+=k*(Math.cos(origin.yaw)*v-Math.sin(origin.yaw)*u);
        wide=(stock ? (oven ? .85 : .82) : oven ? .58 : .74)*k;
        tall=(stock ? .59 : oven ? .63 : .69)*k;
        lift=stock ? .113*k : oven ? .129*k : m.base+cut.f*m.st+.095;
      }else{
        wide=oven?1.65*k:water?2.86:3.02;
        tall=oven?1.92*k:water?2.75:3.9;
        lift=oven?.41*k:water?.57:1.05;
      }
    }else if(mine){
      const shaft=focus===1, cart=focus===2;
      const u=shaft?.93:0,v=shaft?.50:cart?.75:0;
      x+=u*Math.cos(origin.yaw)+v*Math.sin(origin.yaw);
      z+=v*Math.cos(origin.yaw)-u*Math.sin(origin.yaw);
      wide=shaft?1.39:cart?1.27:4.15;
      tall=shaft?(level===1?1.18:level===2?1.58:1.92):cart?1.45:3.15;
      lift=shaft?(level===1?.30:level===2?.59:.74):cart?.16:.50;
    }else if(smith){
      const close=focus===1, forge=b.type==="forge", shop=b.type==="smithy";
      const u=close?(forge?-.32:shop?.34:.22):0;
      const v=close?(forge?.37:shop?.40:.25):0;
      x+=u*Math.cos(origin.yaw)+v*Math.sin(origin.yaw);
      z+=v*Math.cos(origin.yaw)-u*Math.sin(origin.yaw);
      wide=close?(forge?1.47:shop?1.06:1.35):shop?3.94:2.69;
      tall=close?(forge?1.29:shop?.86:1.48):shop?2.97:2.35;
      lift=close?(forge?.22:shop?.19:.31):.32;
    }else if(quarry && pit()?.cells.length>1){
      const site=pit(), {x0,x1,y0,y1,width,depth}=site.bounds;
      if(!focus){
        x=(x0+x1+1)/2;z=(y0+y1+1)/2;
        wide=Math.abs(Z)*width+Math.abs(X)*depth+.59;
        tall=(Math.abs(X)*width+Math.abs(Z)*depth)*S.sp+1.59;
        lift=.22;
      }else if(cart){
        x=cart.x;z=cart.z;wide=1.75;tall=1.34;lift=.138;
      }else{
        const t=focus===1?site.heads[0]:site.dock;
        x=t.x+.5+(focus===2?.25*Math.sin(t.dockYaw):0);
        z=t.y+.5+(focus===2?.25*Math.cos(t.dockYaw):.03);
        wide=focus===1?1.69:1.29;tall=focus===1?1.62:1.18;lift=focus===1?.32:.11;
      }
      lift+=S.land.heightAt(x,z)-origin.h;
    }else if(quarry){
      const close=focus===1;
      wide=close?1.24:1.72;
      tall=(level===3?1.53:level===2?1.26:.91)*(close?1:1.5);
      lift=(level===3?.312:level===2?.226:.09)-(close?.012:0);
      if(close)z+=.048;
    }else if(follow){
      const byTree=g.tree&&["chop","fall","trim","split","hitch"].includes(g.st);
      x=byTree?g.tree.x:g.x;
      z=byTree?g.tree.y:g.y;
      if(g.st==="drag"){x=(x+g.bx)/2;z=(z+g.by)/2;}
      if(byTree){
        const size=Math.max(1.5,g.tree.s*(g.tree.g||1));
        const room=g.dir*size*(g.st==="chop"?.06:.16);
        x+=Z*room;z-=X*room;
        wide=Math.max(2.65,size*1.42);tall=size*1.18;lift=.28*size;
      } else {
        wide=3.2;tall=2.46;lift=.35;
      }
    }else if(mill && focus===1){
      const offset=level===1?.02:high?.37:.13;
      x+=Math.cos(origin.yaw)*offset+Math.sin(origin.yaw)*.47;
      z+=Math.cos(origin.yaw)*.47-Math.sin(origin.yaw)*offset;
      wide=high?1.71:level===1?1.51:2.55;tall=high?1.58:1.38;lift=high?.51:.28;
    }
    const zoom=Math.min(field&&focus?840:food&&focus?1040:smith&&focus>0?760:380,innerWidth/wide,Math.max(80,innerHeight-144)/tall);
    if(!field && !follow && !(construction && focus===1))lift+=origin.h-S.land.heightAt(x,z);
    const fraction=force||reduce?1:1-Math.exp(-dt*8);
    cam.yaw=yaw;cam.z+=(zoom-cam.z)*fraction;
    // Leave room above the stock strip on a short screen.
    const back=lift*1.22-8/zoom;
    cam.x+=(x-X*back-cam.x)*fraction;
    cam.y+=(z-Z*back-cam.y)*fraction;
    lastUpdate-=dt;
    if(force||lastUpdate<=0){
      if(control){
        const action=R.stopped?.[b.id]?"Resume":"Pause";
        if(control.textContent!==action){
          control.textContent=action;
          control.setAttribute("aria-label",action+" production");
        }
      }
      if(field && crop.textContent!==CROPS[field.crop].name)crop.textContent=CROPS[field.crop].name;
      const [activity,amount]=field?fieldLabel(R,field,focus,cropHand):food&&focus===2&&yard?(press?pressLabel(R,yard,true):foodStock(R,yard)):construction?buildReadout(R,b.id,work,carrier):watchLabel(R,b,g);
      const display=cart&&pit().cells.some(c=>!R.quarryWait(c.face))?
        (cart.load?cart.load+" stone to the landing":pit().transport<.5?"To the landing":"Returning to the cut"):activity;
      if(status.textContent!==display)status.textContent=display;
      if(stock.textContent!==amount)stock.textContent=amount;
      lastUpdate=.16;
    }
    S.view();
  }
  view.addEventListener("close",()=>{
    // Voice puts the shared toast in the foremost dialog. Return it to its
    // parent before removing this temporary view, even on Escape/back.
    delete document.body.dataset.wood;
    perch();
    lowerRoof();
    Object.assign(cam,previous);S.view();view.remove();done();wake(700);
  },{once:true});
  document.body.append(view);
  document.body.dataset.wood="";
  view.showModal(); select(0);
  return {frame};
}

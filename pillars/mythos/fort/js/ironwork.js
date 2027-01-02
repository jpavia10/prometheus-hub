import { GRADE } from "./kit.js";
/* Presentation only. A pose is a sample of the reserved batch in Trades.
   Never advance the job here, even for a worker, a close-up or a spark. */
const unit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>unit(x)**2*(3-2*unit(x));
const tau=Math.PI*2;
export const SHOPS={
  charcoal:["Earth clamp","Twin kilns","Charcoal yard"],
  forge:["Clay bloomery","Stone bloomery","Ironworks"],
  smithy:["Tool smith","Bladesmith","Armourer"]
};
export const metalShop=type=>Object.hasOwn(SHOPS,type);
export const FUELS=["coal","charcoal","firewood","logs"];
const tasks={tools:"tool heads",arms:"blades",mail:"mail rings",shoes:"horseshoes",arrows:"arrowheads"};
const waits={still:"Waiting for workers",full:"Waiting for pickup",enough:"Demand met",wait:"Waiting for supplies"};
export const FURNACE={x:-.64,z:.37,hinge:-.375,base:.137,handle:.40,stand:.45};
export const ANVIL_TOP=.189;
export const BLOW=.76;
export const SMITH_BELLOWS={x:.92+.36,z:.24,a:Math.PI*.5+.2,hinge:-.145,base:.218};

export function heatOf(R,y){
  const {id,type}=y.b, run=y.run;
  const stop=R.stopped?.[id]?"Production paused":R.fires?.shut(id)?"Closed by fire":
    R.instant?"Instant mode":!(R.trades.pace(y)>0)?"Waiting for workers":"";
  const progress=run?.T>0 && Number.isFinite(run.t)?unit(run.t/run.T):0;
  const product=Object.keys(run?.out||{})[0];
  const fuel=FUELS.find(g=>run?.need?.[g]>0);
  const active=!!run && !stop && progress<1;
  const p={progress,product,fuel,active,stage:stop||(!run&&(waits[y.why]||"Awaiting a batch"))};
  if(type==="charcoal"){
    p.cover=smooth(progress/.18);
    p.burn=smooth((progress-.12)/.10)*(1-smooth((progress-.72)/.16));
    p.rake=smooth((progress-.84)/.16);
    p.stage ||= progress<.16?"Stacking billets":progress<.78?"Tending the vents":progress<.88?"Banking the clamp":"Raking out charcoal";
  }else if(type==="forge"){
    const blast=unit((progress-.12)/.62);
    p.charge=smooth(progress/.12);
    p.pump=.09+.19*(.5-.5*Math.cos(tau*12*blast));
    p.air=blast>0&&blast<1?Math.max(0,-Math.sin(tau*12*blast)):0;
    p.draw=smooth((progress-.78)/.15);
    p.cool=smooth((progress-.93)/.07);
    p.stage ||= progress<.12?"Charging the furnace":progress<.74?"Working the bellows":progress<.78?"Taking the tongs":progress<.93?"Drawing the bloom":"Cooling the iron";
  }else{
    const turns=unit((progress-.13)/.59)*12;
    const f=turns%1;
    p.take=smooth(progress/.13);
    p.strike=turns>0&&turns<12;
    p.lift=smooth((f-.07)/.50)*(1-smooth((f-.57)/.19))+
      .12*smooth((f-BLOW)/.07)*(1-smooth((f-.83)/.14));
    p.impact=active&&p.strike&&f>=BLOW ? (f-BLOW)/(1-BLOW) : -1;
    p.finish=smooth((progress-.72)/.10);
    p.grind=product==="arms"&&y.b.level>1;
    p.wheel=p.grind?3*tau*unit((progress-.82)/.12):0;
    p.quench=smooth((progress-(p.grind?.94:.82))/(p.grind?.06:.18));
    const pumpCycle=progress<.13?2*tau*unit(progress/.13):turns*tau*.5;
    p.bellows=active?.07+.20*(.5-.5*Math.cos(pumpCycle)):.06;
    p.blast=active?Math.max(0,-Math.sin(pumpCycle)):0;
    p.ember=active?(progress<.13?.85+.15*p.blast:progress<.78?.62+.30*p.blast:.35*(1-p.quench)):(run?.18:0);
    p.stage ||= progress<.13?"Heating the iron":progress<.72?"Hammering "+tasks[product]:
      p.grind&&progress<.94?"Grinding the edge":"Quenching "+tasks[product];
  }
  return p;
}

const goods=bag=>Object.entries(bag||{}).filter(([,n])=>n>=1).map(([g,n])=>Math.floor(n)+" "+g).join(" · ");
export function metalLabel(R,y){
  const p=heatOf(R,y), run=y.run;
  const title=p.stage+(run?" · "+Math.floor(p.progress*100)+"%":"");
  const basket=goods(y.goods);
  const batch=run?goods(run.need)+" → "+goods(run.out):
    goods(y.tray)?"On hand · "+goods(y.tray):"";
  const master=y.b.type==="smithy"&&R.kit?.master();
  const credit=master&&master.w===y.b.id?
    GRADE[R.kit.grade()]+" "+R.people.name(master)+" · "+Math.floor(R.kit.skill.get(master.id)||0)+" made":"";
  return [title,[batch,basket&&"Pickup · "+basket,credit].filter(Boolean).join("   |   ")||"Tray empty"];
}

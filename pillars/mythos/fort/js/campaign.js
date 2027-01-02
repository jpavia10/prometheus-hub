/* Campaign owns time and location, not a scene. Territory views point to
   authoritative records. No duplicate gold, workers or buildings in a save. */
import { HEARTHVALE } from "./hearthvale.js";
import { Council, DAY } from "./kingdom-council.js";
import { makeTrade } from "./kingdom-trade.js";
import { newState, HOME } from "./campaign-store.js";

export const homeSide=(j,t)=>((t-j.at)<j.duration/2)===(j.direction==="out");
const cameraOf=({x,y,z,yaw,pitch})=>({x,y,z,yaw,pitch});

export class Campaign {
  constructor(R,storage){
    this.R=R;
    R.onDamage=(reason,{x,y,b})=>this.remember(b?[b]:R.w.get(x,y).filter(b=>b.type==="gate"),reason);
    this.state=R.campaign??=newState(storage.slot==="sandbox");
    this.state.home.geography=HEARTHVALE;
    this.council=new Council(R.otherLands,R.t);
    this.trade=makeTrade(this.council,R);
    this.foreign=new Map(this.council.realms.map(r=>[r.land.id,r]));
    const home=this.state.home;
    this.territories=new Map([[HOME,{
      id:HOME,record:home, get buildings(){return R.w.town();},get households(){return R.people;},
      get population(){return R.folk;},get military(){return R.men;},get inventory(){return R.res;},
      get chronicle(){return R.annals;},get diplomacy(){return R.otherLands;},
    }]]);
    for(const {land,c} of this.council.realms)this.territories.set(land.id,{
      id:land.id,record:land,get buildings(){return c.settlement.buildings;},get households(){return c.households;},
      get population(){return c.population;},get military(){return c.soldiers;},get inventory(){return c.stock;},
      get chronicle(){return c.chronicle;},get diplomacy(){return land;},
    });
    this.setTraveller();
  }
  get active(){return this.state.active;}
  get passage(){return this.state.journey;}
  get destination(){return this.foreign.get(this.passage?.landId||this.active);}
  get remaining(){return this.passage?Math.max(0,this.passage.at+this.passage.duration-this.R.t):0;}
  get founded(){return this.R.opening?.established||this.R.opening?.phase==="camp_complete";}
  get alert(){
    const R=this.R;
    if(R.siege)return "Home is under attack";
    if(R.fires?.on)return "Fire at home";
    if(R.raid?.said)return "Raiders are approaching home";
    if(R.res.food<1)return "Food is running out at home";
    return "";
  }
  note(event,landId){
    this.state.chronicle.push({event,landId,at:this.R.t});
  }
  setTraveller(){
    const m=this.R.hero?.m;
    if(!m)return;
    m.abroad=!!this.passage||this.active!==HOME;
    m.unseen=m.abroad;
    if(m.abroad){m.st="stand";m.path=null;m.aim=0;}
  }
  // Passengers and cargo stay on the manifest until the other end of
  // the route. Leaving the atlas or loading the game cannot reset a leg.
  start(id,cam,order=false){
    const r=this.foreign.get(id), back=this.active!==HOME;
    if(!this.founded||this.passage||!r||(back&&this.active!==id))return false;
    if(!back&&(this.R.siege||this.R.hero?.m?.spent>0))return false;
    if(back&&order)return false;
    if(!back&&(this.state.order||order&&!this.trade.pack(r,this.state)))return false;
    if(!back)this.state.home.camera=cameraOf(cam);
    this.state.journey={landId:id,at:this.R.t,duration:r.land.travelDays*DAY,
      direction:back?"back":"out",mode:r.map.p.gate==="sea"?"ship":"caravan",
      kind:"expedition",people:[this.R.hero?.m?.id??"lord"],cargo:{},army:[]};
    this.note(back?"left-capital":"left-home",id);
    this.setTraveller();
    return true;
  }
  // Commit destination before releasing the current renderer. On failure the
  // voyage is still recoverable on the original side of the boundary.
  advance(commit){
    const {R,state}=this, j=this.passage;
    this.council.advance(R.t);
    if(this.founded)this.trade.advance(R.t);
    if(!j){
      const order=state.order;
      if(order?.phase==="landing")this.trade.unload(this.foreign.get(order.landId),state);
      return;
    }
    const next=homeSide(j,R.t)?HOME:j.landId;
    if(this.active!==next){
      if(R.siege&&next!==HOME)return;
      const from=this.active;
      state.active=next;
      try{
        if(!commit())throw Error("The crossing could not be saved.");
      }catch(e){state.active=from;throw e;}
      return "cross";
    }
    if(this.remaining>0)return;
    if(this.active===HOME)this.trade.unload(this.destination,state);
    else{
      this.trade.exchange(this.destination,state);
      R.otherLands.visitLand(j.landId,{day:Math.floor(R.t/DAY)});
      const v=state.visits[j.landId]??={count:0};
      v.count++;v.arrived=R.t;
    }
    this.note(this.active===HOME?"returned":"visited",j.landId);
    state.journey=null;
    this.setTraveller();
    return "arrived";
  }
  // Keep the complete footprint and all extension data for reconstruction.
  // A blueprint is a recipe, never an automatic placement or free material.
  remember(blocks,reason){
    for(const b of blocks){
      const entry={block:structuredClone(b),reason,at:this.R.t};
      const i=this.state.blueprints.findIndex(r=>r.block.id===b.id);
      if(i<0)this.state.blueprints.push(entry);
      else this.state.blueprints[i]=entry;
    }
  }
}

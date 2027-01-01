/* One atomic campaign per slot. Mine still speaks its compact tile codec,
   Realm still owns simulation saves. Both live inside the same revision.
   No cloud credentials, prototype keys or six-town saves are modified. */
import { KEY, decode } from "./store.js";
import { SAVE } from "./realm.js";
import { HEARTHVALE, ORIGINAL } from "./hearthvale.js";
import { DEFAULT_NEIGHBOR_LANDS } from "./other-lands-influence.js";

export const VERSION=1, HOME="joseph";
export const SLOTS=["home","second","third","sandbox"];
export const campaignKey=(guest,slot)=>(guest?"ph.guest.":"ph.")+"fort.campaign."+slot+".current";
const oldIds=new Map([["land_astra_mark","rivergate"],["land_duet_vale","lantern_vale"],
  ["land_claude_ridge","ironwood"],["land_glass_spire","glass_reach"]]);
const known=new Map(DEFAULT_NEIGHBOR_LANDS.map(l=>[l.id,l]));
const fail=reason=>{throw new Error("Campaign "+reason+". The original has been left in place.");};
export const slotFrom=url=>SLOTS.includes(url.get("campaign"))?url.get("campaign"):"home";

function validateFort(fort){
  if(!fort)return;
  const data=decode(JSON.stringify(fort));
  if(data.up.size!==fort.up.length)fail("has duplicate or unsupported buildings");
  for(const b of data.up.values()) if(![b.x,b.y].every(v=>Number.isInteger(v)&&v>=2125&&v<2875))
    fail("contains an invalid site");
}
function checkLand(id){
  if(id!==undefined&&id!==ORIGINAL&&id!==HEARTHVALE)fail("requires a different home landscape");
}
function validateRealm(realm,slot) {
  if(!realm)return;
  if(realm.v!==1 || !Number.isFinite(realm.t) || realm.t<0 || !realm.res ||
    !Array.isArray(realm.men))fail("has an unreadable home");
  const state=realm.campaign;
  if(!state||state.version!==VERSION)fail("requires another version");
  if(Boolean(state.sandbox)!==(slot==="sandbox"))fail("belongs to a different game mode");
  if(state.active!==HOME && !known.has(state.active))fail("has an unknown destination");
  checkLand(state.home?.geography);
  if(!state.home||state.home.id!==HOME||!state.visits||typeof state.visits!=="object"||
     !Object.values(realm.res).every(Number.isFinite))fail("has an invalid home record");
  if(!Array.isArray(state.chronicle) || !Array.isArray(state.blueprints))fail("is incomplete");
  const lands=realm.liveSystems?.otherLands?.lands;
  if(!Array.isArray(lands)||lands.length!==known.size||new Set(lands.map(([id])=>id)).size!==known.size)
    fail("has an incomplete atlas");
  for(const [id,l] of lands){
    if(!known.has(id)||id!==l.id)fail("has an unknown kingdom");
    const c=l.country;
    if(!c&&state.active===id)fail("has no settlement at the destination");
    if(!c)continue; // New game, before the first council tick.
    if(c.version!==1 || !Array.isArray(c.sites) || c.sites.length!==4 || !c.stock ||
      !Number.isInteger(c.day) || !Object.values(c.stock).every(n=>Number.isFinite(n)&&n>=0))
      fail("has unreadable stores");
    if(!c.settlement){
      if(state.migratedFrom!=="pre-campaign")fail("has a missing settlement");
      continue;
    }
    if(!Array.isArray(c.people)||!Array.isArray(c.households)||!Array.isArray(c.settlement.buildings)||
      c.people.length!==c.population||!c.homes?.length||!Array.isArray(c.chronicle)||
      c.settlement.buildings.some(b=>b.owner!==id||!Number.isInteger(b.x)||!Number.isInteger(b.y))||
      c.sites.some(s=>!Number.isInteger(s.at)||s.at<0||s.at>=96*96||!Object.hasOwn(c.stock,s.good)))
      fail("has an incomplete settlement");
    const ids=new Set(c.people.map(p=>p.id));
    const members=c.households.flatMap(h=>h.members);
    if(ids.size!==c.population||members.length!==c.population||new Set(members).size!==ids.size||
       !members.every(id=>ids.has(id)))fail("has an incomplete household");
    if(c.convoy&&(!["outbound","offering","unloading","return"].includes(c.convoy.phase)||
      !c.convoy.people?.every(p=>ids.has(p))||!(c.convoy.days>0)||!Number.isFinite(c.convoy.at)||
      !(c.convoy.units>=0)||!Object.hasOwn(c.stock,c.convoy.good)))fail("has an invalid shipment");
  }
  const a=state.approach;
  if(a&&(![0,1].includes(a.road)||!Number.isFinite(a.d)||!(a.due>a.at)||!Number.isFinite(a.due)||
    !a.plan||!Number.isFinite(a.plan.delay)||!Array.isArray(a.army)||a.army.length<2||
    a.army.length>a.plan.ceiling||a.army.some(m=>!m?.id)))fail("has an invalid approach");
  const front=realm.front;
  if(front){
    const ids=new Set((realm.raiders||[]).filter(row=>row[6]).map(row=>row[0]));
    if(!Number.isFinite(realm.raid?.at)||!Array.isArray(front.orders)||
      new Set(front.orders.map(m=>m.id)).size!==front.orders.length||
      front.orders.some(m=>!Number.isSafeInteger(m.id)||!ids.has(m.id)||
        (m.hx!==undefined&&![m.hx,m.hy].every(Number.isFinite))))fail("has invalid marching orders");
  }
  const q=state.order;
  if(q && (!known.has(q.landId)||!["purse","bought","landing"].includes(q.phase)||
    !["wood","iron","food","stone"].includes(q.good)||!Number.isSafeInteger(q.cost)||q.cost<1||
    !Number.isSafeInteger(q.units)||q.units<1||!Array.isArray(q.tracked)||!q.cargo||
    q.tracked.some(t=>!["treasury","warehouse"].includes(t.kind)||!(t.qty>0))||
    q.tracked.reduce((n,t)=>n+t.qty,0)>q.cost||
    Object.keys(q.cargo).length!==1||(q.phase==="purse"?q.cargo.gold!==q.cost:
      q.cargo[q.good==="wood"?"logs":q.good]!==q.units)||
    (q.phase==="landing"?(!Number.isFinite(q.at)||state.active!==HOME||state.journey):
      (state.journey?.landId||state.active)!==q.landId)))fail("has an invalid purchase");
  const j=state.journey;
  if(j && (!known.has(j.landId)||!["out","back"].includes(j.direction)||
      !Array.isArray(j.people)||!Array.isArray(j.army)||!j.cargo||!Object.values(j.cargo).every(n=>Number.isFinite(n)&&n>=0)||
      !Number.isFinite(j.at)||!(j.duration>0)||!Number.isFinite(j.duration)))fail("has an invalid journey");
  if(state.active!==HOME&&j&&state.active!==j.landId)fail("has an inconsistent route");
}
export function newState(sandbox=false,geography=HEARTHVALE){
  return {version:VERSION,active:HOME,sandbox,journey:null,chronicle:[],blueprints:[],
    home:{id:HOME,geography,culture:"Refugees",ruler:"lord",camera:null},
    visits:{},migratedFrom:null};
}
// Explicit import only. Preserve the source, refuse to strand a caravan or
// convert a change list whose missing shared pieces cannot be reconstructed.
export function migrateCampaign(source,slot){
  const out=structuredClone(source);
  if(out?.v!==1||(!out.realm&&!out.fort))fail("backup is unreadable");
  validateFort(out.fort);
  const r=out.realm;
  if(r&&!r.campaign){
    if(slot==="sandbox")fail("cannot import a normal town into the sandbox");
    if(Object.keys(r.ventures?.runs||{}).length)fail("has a caravan on an old road");
    r.campaign={...newState(false,ORIGINAL),migratedFrom:"pre-campaign"};
    delete r.tribute;delete r.ventures;delete r.envoys;
    const diplomacy=r.liveSystems?.otherLands;
    if(diplomacy){
      const rename=id=>oldIds.get(id)??id;
      diplomacy.lands=diplomacy.lands.map(([key,land])=>{
        const id=rename(key);
        delete land.isTemporaryAlterEgo;
        const merged={...land,...known.get(id),spawned:false}; if(merged.country?.convoy) merged.country={...merged.country,convoy:{people:[],army:[],...merged.country.convoy,people:merged.country.convoy.people||[]}}; return [id,merged];
      });
      for(const item of [...diplomacy.inTransit||[],...diplomacy.edgeEvents||[]])
        if(item.landId)item.landId=rename(item.landId);
    }else{
      r.liveSystems??={version:1};
      r.liveSystems.otherLands={lands:DEFAULT_NEIGHBOR_LANDS.map(l=>[l.id,{...l}])};
    }
  }
  validateRealm(r,slot);
  return out;
}

export function campaignStore(storage,guest=false,slot="home"){
  if(!SLOTS.includes(slot))fail("slot does not exist");
  // The owner's optional sync has a single remote file. Never share it
  // with guest accounts, alternate campaigns or experimental saves.
  const syncEnabled=!guest&&slot==="home";
  const syncKey=k=>k==="fort-sync-key"||k==="fort-sync-memo";
  const key=campaignKey(guest,slot),prefix=key.slice(0,-"current".length);
  let raw=storage.getItem(key);
  const data=raw===null?{version:VERSION,revision:0,fort:null,realm:null}:JSON.parse(raw);
  if(data?.version!==VERSION||!Number.isSafeInteger(data.revision))fail("requires another version");
  validateFort(data.fort);validateRealm(data.realm,slot);
  // Only a tile-only draft needs the top-level fallback. Once the
  // simulation exists its home record always decides, including imports.
  checkLand(data.geography);
  const geography=()=>data.realm
    ? data.realm.campaign.home.geography??ORIGINAL
    : data.geography??(data.fort?.up?.length?ORIGINAL:HEARTHVALE);
  function replace(fort,realm,land=geography()){
    if(storage.getItem(key)!==raw)fail("has changed in another tab");
    const next={...data,revision:data.revision+1,fort,realm,geography:realm?undefined:land};
    const text=JSON.stringify(next);
    storage.setItem(key,text);
    if(storage.getItem(key)!==text)fail("could not be verified");
    raw=text;Object.assign(data,next);
  }
  return {
    slot,syncEnabled,temporary:!!storage.temporary, vaultName:prefix+"backups",
    get geography(){return geography();},
    get travelling(){return !!data.realm?.campaign?.journey;},
    get active(){return data.realm?.campaign?.active||HOME;},
    get revision(){return data.revision;},
    get hasLegacy(){return syncEnabled&&!!(storage.getItem(SAVE)||storage.getItem(KEY));},
    legacy(){if(!syncEnabled)fail("cannot import from this slot");return {v:1,fort:JSON.parse(storage.getItem(KEY)),realm:JSON.parse(storage.getItem(SAVE))};},
    getItem(k){
      if(k===KEY||k===SAVE){const v=k===KEY?data.fort:data.realm;return v?JSON.stringify(v):null;}
      if(syncKey(k))return syncEnabled?storage.getItem(k):null;
      return storage.getItem(prefix+k);
    },
    setItem(k,v){
      if(syncKey(k)){if(!syncEnabled)fail("cannot sync this slot");storage.setItem(k,v);return;}
      if(k===KEY){const fort=JSON.parse(v);validateFort(fort);replace(fort,data.realm);}
      else if(k===SAVE){
        const realm=JSON.parse(v);realm.campaign??=newState(slot==="sandbox",geography());
        validateRealm(realm,slot);replace(data.fort,realm);
      }else storage.setItem(prefix+k,v);
    },
    removeItem(k){
      if(k===KEY)replace(null,data.realm);
      else if(k===SAVE)replace(data.fort,null);
      else if(syncKey(k)){if(syncEnabled)storage.removeItem(k);}
      else storage.removeItem(prefix+k);
    },
    replaceTown(map,realm){
      const fort=JSON.parse(map);validateFort(fort);validateRealm(realm,slot);
      replace(fort,realm?structuredClone(realm):null,fort?.up?.length?ORIGINAL:HEARTHVALE);
    },
  };
}

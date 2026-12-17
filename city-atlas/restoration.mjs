// Opt-in post-decode upgrade. Keep the base painting, route and camera owned
// by viewer.js. The Hub manifest pins the pack, even for a loopback mirror.
import {assetKey, cacheVariant, pickVariant, validateManifest} from '../kit/media/media.mjs';
const origin='https://jpavia10.github.io';
const base=origin+'/prometheus-media-worlds/';
const pin='92a9fb69b7756cc6a5f40761fb7372e1d52028dee7e444d13471dc84341daff2';
const name='prometheus-atlas-preview-v1';
const cap=8; // Unpinned preview entries only. At most 8 × 3 MiB in one tab.
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');

export async function indexRows(manifest) {
  if(validateManifest(manifest).length)throw Error('Invalid media manifest');
  const rows=manifest.assets.filter(a=>a.id.startsWith('worlds/remaster-'));
  if(rows.length!==51||hex(await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(JSON.stringify(rows))))!==pin)throw Error('Unrecognized restoration');
  return new Map(rows.map(a=>[a.atlas.id,a]));
}
let listing;
async function catalog(signal){
  if(listing)return listing;
  const r=await fetch(new URL('../kit/media/manifest.json',import.meta.url),{signal,
    mode:'same-origin',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(!r.ok||!r.headers.get('content-type')?.startsWith('application/json'))throw Error('Missing catalog');
  const rows=await indexRows(await r.json());
  signal.throwIfAborted();
  return listing=rows;
}

export function selection(row,device) {
  if(!row||device.saveData||device.metered)return null;
  // Use the short side for a rotated handset, even at 3x DPR.
  const width=device.touch?Math.min(device.width,device.height):device.width;
  return pickVariant(row,{...device,width});
}
const device=()=>({width:innerWidth,height:innerHeight,touch:matchMedia('(pointer: coarse)').matches,
  dpr:devicePixelRatio||1,saveData:navigator.connection?.saveData,
  metered:navigator.connection?.metered,effectiveType:navigator.connection?.effectiveType});

// The exterior preview and the interior viewer share a single verified reader.
// A direct room request can use the low tier on a constrained connection.
// Exterior upgrades and background downloads stay disabled in that case.
export async function readAsset(row,v,signal,{cachedOnly=false}={}){
  const full=/^worlds\/full-[a-z0-9-]+@1$/.test(row.id)&&row.mime==="image/webp"&&v.width===8192&&v.height===4096;
  const cues=row.id==='worlds/interior-cues@2' && row.mime==='application/json';
  const room=/^worlds\/interior-[a-z0-9-]+@1$/.test(row.id) && row.mime==='image/webp';
  if(!cues && !['image/webp','image/jpeg'].includes(row.mime))throw Error('Unsupported media type');
  if(cues && v.bytes>32768)throw Error('Cue map too large');
  const extension=cues?'.json':row.mime==='image/webp'?'.webp':'.jpg';
  const relative='a/'+v.sha256+extension;
  if(v.url!==base+relative||v.bytes>(full?8:3)*1024*1024)throw Error('Unapproved media address');
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  if(!local&&location.origin!==origin)throw Error('Unsupported preview host');
  const key=assetKey({...v,access:'public'});
  // Reverify warm data with the same bounded byte reader as network data.
  // This namespace never touches legacy media, user data or pinned downloads.
  let cache,stored,bytes;
  try{cache=await caches.open(full?'prometheus-8k-v1':cues?'prometheus-interior-cues-v1':room?'prometheus-interior-plates-v1':name);stored=await cache.match(key);}catch{/* Volatile preview only. */}
  const read=async (url,options)=>{
    if(url!==v.url)throw Error('Unexpected URL');
    const constrained=navigator.connection?.saveData||navigator.connection?.metered;
    const lightRequest=full||cues || (room && v.quality==='low' && v.bytes<=180000);
    if(!stored&&(cachedOnly||navigator.onLine===false||(constrained&&!lightRequest)))
      throw Error('Offline or constrained');
    const response=stored||await fetch(local?'/prometheus-media-worlds/'+relative:url,
      {...options,mode:'same-origin'});
    if(response.headers.get('content-type')?.split(';')[0]!==row.mime)throw Error('Wrong media type');
    return response;
  };
  try{
    await cacheVariant(v,{mime:row.mime,signal,allowedOrigins:[origin],fetcher:read,
      cache:{match:()=>null,put:async(_,response)=>{bytes=await response.blob();}}});
  }catch(e){
    if(stored&&!signal.aborted)await cache.delete(key).catch(()=>{});
    throw e;
  }
  signal.throwIfAborted();
  async function remember(){
    try{
      if(!stored&&cache){
        const keys=await cache.keys(),limit=cues?1:cap;
        signal.throwIfAborted();
        for(const old of keys.slice(0,Math.max(0,keys.length-limit+1)))await cache.delete(old);
        signal.throwIfAborted();
        await cache.put(key,new Response(bytes,{headers:{'Content-Type':row.mime}}));
      }
    }catch(error){
      signal.throwIfAborted();
      // Exterior upgrades keep their already decoded fallback on quota failure.
      // A room has no underlying drawing, so keep the verified volatile frame.
      if(!room&&!cues&&!full)throw error;
    }
  }
  return {bytes,remember,stored};
}

export async function acquire(row,v,signal,options){
  const {bytes,remember,stored}=await readAsset(row,v,signal,options);
  const url=URL.createObjectURL(bytes);
  const image=new Image();image.decoding='async';image.src=url;
  try {
    await image.decode();
    signal.throwIfAborted();
    if(image.naturalWidth!==v.width||image.naturalHeight!==v.height||v.width!==2*v.height)
      throw Error('Frame mismatch');
    await remember();
    signal.throwIfAborted();
    return {url,image,source:stored?'cache':'network',release:()=>URL.revokeObjectURL(url)};
  }catch(e){URL.revokeObjectURL(url);throw e;}
}

// At most one in-flight upgrade. A direct route through a district should
// not download the district during its intermediate animation.
export function attach({current,present}){
  const status=document.documentElement.dataset;
  let pending,timer,shown,selected;
  // Owner-visible preview status (D4): the dataset alone read as "preview
  // broken" on the city (no remaster row) and hid silent fallbacks.
  let chip=document.getElementById?.('worlds-preview-status');
  if(!chip&&document.createElement&&document.body){
    chip=document.createElement('div');
    chip.id='worlds-preview-status';
    chip.setAttribute('role','status');
    chip.setAttribute('aria-live','polite');
    chip.style.cssText='position:fixed;z-index:6;left:50%;transform:translateX(-50%);'+
      'top:calc(env(safe-area-inset-top,0px) + 64px);pointer-events:none;'+
      'background:#0b131bee;border:1px solid #cba56588;border-radius:20px;'+
      'color:#f7d697;font:500 13px system-ui,sans-serif;letter-spacing:.03em;'+
      'padding:8px 14px;white-space:nowrap;max-width:94vw';
    chip.hidden=true;
    document.body.append(chip);
  }
  const label=text=>{
    if(!chip)return;
    if(text){chip.textContent=text;chip.hidden=false;}
    else chip.hidden=true;
  };
  function stop(){
    clearTimeout(timer);pending?.abort();pending=null;
  }
  function release(){
    stop();shown?.release();shown=null;selected=null;
    delete status.restoration;
    label(null);
  }
  function consider(){
    const {id,base:frame}=current();
    if(selected===frame)return;
    release();
    if(!frame)return;
    if(id==='city'){label('Worlds preview · enter a district');return;}
    selected=frame;
    const options=device();
    if(options.saveData||options.metered||/2g|3g/.test(options.effectiveType)){
      status.restoration='constrained';
      label('Remaster unavailable — original plate');return;
    }
    label('Worlds preview · loading remaster…');
    const run=pending=new AbortController();
    status.restoration='base';
    async function upgrade(){
      if(run.signal.aborted||document.hidden||current().base!==frame)return;
      if(current().moving){timer=setTimeout(upgrade,180);return;}
      const deadline=setTimeout(()=>run.abort(),4400);
      let next;
      try{
        const row=(await catalog(run.signal)).get(id);
        const v=selection(row,device());
        if(!v){label('Remaster unavailable — original plate');return;}
        next=await acquire(row,v,run.signal);
        run.signal.throwIfAborted();
        if(current().base!==frame||current().moving||document.hidden||device().saveData)return;
        present(next.image);
        shown=next;next=null;
        status.restoration=id+'/'+v.quality+'/'+shown.source;
        label(null);
      }catch{
        if(selected===frame){
          status.restoration='fallback';
          label('Remaster unavailable — original plate');
        }
      }finally{
        clearTimeout(deadline);next?.release();
      }
    }
    timer=setTimeout(upgrade,150);
  }
  return {consider,stop,release};
}

// Default V4.2 catalogue. An explicit visit requests one 8K frame at any
// viewport size. The earlier media tiers remain available for recovery.
export async function fullRows(manifest){
  if(validateManifest(manifest).length)throw Error("Invalid manifest");
  const rows=manifest.assets.filter(row=>row.id.startsWith("worlds/full-"));
  const hash=hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(rows))));
  if(rows.length!==94||hash!=="aa41aed60cd231c8b95be2fb76f4719c65c9d67cce2f35cbd5a1b5a68ebe9bf2")throw Error("Full-size catalogue mismatch");
  return new Map(rows.map(r=>[r.id,r]));
}
let fullIndex;
export async function fullFrame(key,parent){
  const controller=new AbortController(),signal=controller.signal;
  const abort=()=>controller.abort();
  const timeout=setTimeout(abort,18000);
  try{
    parent?.throwIfAborted();
    /* 2026-12-17: a phone on Save-Data, a metered link or 2G/3G never downloads an 8192 px frame (2-3 MB each); every caller
       falls back to its own smaller verified picture. The interior proof (living_media "save") found the full frame requested. */
    const link=globalThis.navigator?.connection;
    if(link&&(link.saveData||link.metered||/2g|3g/.test(link.effectiveType||"")))throw Error("Full frame withheld on a constrained connection");
    parent?.addEventListener("abort",abort,{once:true});
    if(!fullIndex){
      const response=await fetch(new URL("../kit/media/manifest.json",import.meta.url),
        {signal,mode:"same-origin",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
      if(!response.ok)throw Error("Catalogue unavailable");
      fullIndex=await fullRows(await response.json());
    }
    const row=fullIndex.get("worlds/full-"+key+"@1"),variant=row?.variants[0];
    if(variant?.width!==8192||variant.height!==4096)throw Error("Full frame unavailable");
    const frame=await acquire(row,variant,signal);
    return {...frame,quality:"ultra"};
  }finally{
    clearTimeout(timeout);parent?.removeEventListener("abort",abort);
  }
}

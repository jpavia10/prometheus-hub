// Disposable integration trial only. A pinned snapshot of Worlds #1 on loopback.
// The content-addressed key and identity are always the canonical HTTPS ones.
import {cacheVariant, pickVariant, validateManifest} from '../../kit/media/media.mjs';
const packHash='ad4a6a1a06d6586f41990c5f466b84a2b866e3e3986be6f55d89d594906c272f';
const site='https://jpavia10.github.io', base=site+'/prometheus-media-worlds/';
const packPath='/__prompacks/worlds/';
const pinned='worlds/atlas-exterior-aether@1';
export async function courtyard(signal){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||navigator.connection?.saveData)return null;
 const local=path=>fetch(packPath+path,{signal,mode:'same-origin',credentials:'omit',
   redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
 const manifest=await local('pack.json');
 if(!manifest.ok||!manifest.body||!manifest.headers.get('content-type')?.startsWith('application/json'))throw Error('Missing local sample');
 const reader=manifest.body.getReader(),raw=new Uint8Array(16384);
 let count=0;
 try{
   while(true){const {value,done}=await reader.read();if(done)break;
     if(count+value.length>raw.length)throw Error('Oversize pack');
     raw.set(value,count);count+=value.length;
   }
 }finally{await reader.cancel().catch(()=>{})}
 const bytes=raw.subarray(0,count);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(digest!==packHash)throw Error('Unexpected pack');
 const pack=JSON.parse(new TextDecoder().decode(bytes)),row=pack.assets.find(a=>a.id===pinned);
 const origins=[site];
 if(pack.pack!=='worlds'||pack.base!==base||row?.mime!=='image/webp'||
    validateManifest({media:1,origins,packs:[{id:'worlds',base}],assets:[row]}).length)throw Error('Unapproved sample');
 const variant=pickVariant(row,{width:innerWidth,dpr:devicePixelRatio,
    effectiveType:navigator.connection?.effectiveType,saveData:navigator.connection?.saveData});
 if(!variant)return null;
 const path='a/'+variant.sha256+'.webp';
 const fetcher=async url=>{
   if(url!==base+path)throw Error('Unexpected address');
   const r=await local(path);
   if(r.headers.get('content-type')?.split(';')[0]!==row.mime)throw Error('Unexpected media');
   return r;
 };
 let blob;
 const cache={match:()=>null,put:async(key,r)=>{blob=await r.blob()}};
 await cacheVariant(variant,{cache,signal,allowedOrigins:origins,mime:row.mime,fetcher});
 const src=URL.createObjectURL(blob);
 try{
   const test=new Image();test.src=src;await test.decode();
   if(signal.aborted||test.naturalWidth!==variant.width||test.naturalHeight!==variant.height)throw Error('Invalid art');
   return src;
 }catch(e){URL.revokeObjectURL(src);throw e}
}

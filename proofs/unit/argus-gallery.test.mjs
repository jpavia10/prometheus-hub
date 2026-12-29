import test from "node:test";
import assert from "node:assert/strict";
import {metadata,photoRef,photoId,filterPage,urlPool,PAGE_SIZE,exactPhoto,supportedRaster,openArchive,ringCandidates,scanIndex} from "../../pillars/argus/gallery-core.mjs";
test("large metadata collection can be navigated beyond first 400 without loading image bytes",()=>{
 const rows=Array.from({length:2401},(_,i)=>metadata({id:"p"+i,caption:"Photo "+i,pillar:i%2?"Hearth":"Other",pairId:"album",tags:["proof"]}));
 const result=filterPage(rows,{page:100});
 assert.equal(result.total,2401);assert.equal(result.pages,101);assert.equal(result.items.length,1);assert.equal(result.items[0].id,"p2400");
 assert.equal(filterPage(rows,{source:"Hearth",album:"album",tag:"proof"}).total,1200);
 assert.equal(filterPage(rows,{query:"Photo 2400"}).items[0].id,"p2400");
 assert.equal(filterPage(rows,{page:-100}).page,0);
});
test("record reference round-trip preserves encoded identifiers, rejects invalid and foreign references",()=>{
 for(const id of ["p123","space and slash/","a@b","%value"])assert.equal(photoId("#rec="+encodeURIComponent(photoRef(id))),id);
 assert.equal(photoId("#rec="+encodeURIComponent("titan/coin/C01")),null);
 assert.equal(photoId("#rec=%broken"),null);
 assert.equal(photoId("#rec="+encodeURIComponent("argus/photo/p@rev")),null);
});
test("metadata projection never retains raw binary payload",()=>{
 const row={id:"p1",blob:new Blob(["proof"]),caption:"Fixture",width:100,height:100};
 const m=metadata(row);assert.equal(m.hasBlob,true);assert.equal(m.bytes,5);assert.equal(Object.hasOwn(m,"blob"),false);
 assert.equal(metadata({id:""}),null);
});
test("URL pool bounds object URLs, releases once and clears on navigation",()=>{
 let serial=0;const revoked=[];
 const pool=urlPool({createObjectURL:()=>"blob:"+(++serial),revokeObjectURL:u=>revoked.push(u)},PAGE_SIZE);
 for(let i=0;i<PAGE_SIZE;i++)pool.add({});
 assert.throws(()=>pool.add({}));assert.equal(pool.size(),PAGE_SIZE);
 pool.release("blob:1");pool.release("blob:1");pool.clear();pool.clear();
 assert.equal(pool.size(),0);assert.equal(revoked.length,PAGE_SIZE);assert.equal(new Set(revoked).size,PAGE_SIZE);
});

test("exact photo lookup refuses ambiguous string and numeric identities in one read transaction",async()=>{
 function archive(rows){
  let calls=0;
  return {get calls(){return calls;},transaction(name,mode){assert.equal(name,"photos");assert.equal(mode,"readonly");calls++;const tx={objectStore:()=>({get:key=>({result:rows.get(key)})})};queueMicrotask(()=>tx.oncomplete());return tx;}};
 }
 const numeric={id:42,caption:"Numeric"},textual={id:"42",caption:"Textual"};
 const ambiguous=archive(new Map([[42,numeric],["42",textual]]));
 await assert.rejects(exactPhoto(ambiguous,"42"),/Conflicting/);assert.equal(ambiguous.calls,1);
 const single=archive(new Map([[42,numeric]]));assert.equal(await exactPhoto(single,"42"),numeric);assert.equal(single.calls,1);
 assert.equal(await exactPhoto(single,"missing"),null);
});
test("local preview accepts only supported raster MIME types",()=>{
 assert.equal(supportedRaster(new Blob(["raster"],{type:"image/png"})),true);
 assert.equal(supportedRaster(new Blob(["svg"],{type:"image/svg+xml"})),false);
 assert.equal(supportedRaster(new Blob(["html"],{type:"text/html"})),false);
 assert.equal(supportedRaster(new Blob(["unknown"])),false);
});
test("late open after a blocked archive request closes the unclaimed database",async()=>{
 const req={};let closes=0;
 const p=openArchive({open:()=>req});
 req.onblocked();await assert.rejects(p,/busy/);
 req.result={close(){closes++;}};req.onsuccess();
 assert.equal(closes,1);
});

test("explicit protected legacy labels are not exposed in the gallery or exact lookup",async()=>{
 const policy=globalThis.ArgusPhotoPolicy;
 const protectedRow={id:"hidden",pillar:"Midas Ledger",caption:"SYNTHETIC PROTECTED",blob:new Blob(["fixture"],{type:"image/png"})};
 assert.equal(metadata(protectedRow),null);
 assert.equal(metadata({id:"hidden2",pillar:" MIDAS ",caption:"SYNTHETIC PROTECTED"}),null);
 assert.equal(policy.allowPhoto({id:"ordinary",pillar:"Hearth"}),true);
 const original={title:"Argus",titan:{example:"synthetic"},midas:{example:"synthetic"}},before=JSON.stringify(original);
 assert.deepEqual(policy.publicCorpus(original),{title:"Argus",titan:{example:"synthetic"}});
 assert.equal(policy.allowPhoto({id:"coin",pillar:"Titan Reliquary"}),true);
 assert.ok(metadata({id:"coin",pillar:"Titan",caption:"coin"}));
 assert.equal(JSON.stringify(original),before);
 const db={transaction(){const tx={objectStore:()=>({get:key=>({result:key==="hidden"?protectedRow:undefined})})};queueMicrotask(()=>tx.oncomplete());return tx;}};
 assert.equal(await exactPhoto(db,"hidden"),null);
});

test("signature ring uses bounded preview candidates without retaining original bytes",()=>{
 const rows=Array.from({length:60},(_,i)=>({id:String(i),hasBlob:true,width:80,height:60,bytes:400}));
 rows.unshift({id:"huge",hasBlob:true,width:100000,height:100000,bytes:400},{id:"unknown",hasBlob:true,width:null,height:10,bytes:400},{id:"oversized",hasBlob:true,width:80,height:60,bytes:33*1024*1024},{id:"empty",hasBlob:false,width:80,height:60,bytes:null});
 const selected=ringCandidates(rows);
 assert.equal(selected.length,24);assert.equal(selected[0].id,"0");assert.equal(selected.at(-1).id,"23");
});
test("metadata scan aborts before accessing a stale cursor value",async()=>{
 let reads=0,aborts=0;const req={result:{get value(){reads++;throw Error("stale row accessed");}}};
 const tx={objectStore:()=>({openCursor:()=>req}),abort(){aborts++;this.onabort();}};
 const result=scanIndex({transaction:()=>tx},50000,()=>false);
 req.onsuccess();await assert.rejects(result,/could not be read/);
 assert.equal(reads,0);assert.equal(aborts,1);
});

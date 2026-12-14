import test from "node:test";
import assert from "node:assert/strict";
import {metadata,photoRef,photoId,filterPage,urlPool,PAGE_SIZE} from "../../pillars/argus/gallery-core.mjs";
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

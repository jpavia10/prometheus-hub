import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path=new URL('../../pillars/mythos/fort/art/gemini/',import.meta.url);
const sheets=JSON.parse(readFileSync(new URL('index.json',path)));
const allow=JSON.parse(readFileSync(new URL('../../tools/fort/gemini-sources.json',import.meta.url)));
test("each approved illustration appears once in GA-01 to GA-62 with its packed texture",()=>{
 const seen=new Set();
 for(let g=1;g<=62;g++){
  assert.ok(sheets[g].length);
  for(const [i,key] of sheets[g].entries()){
   const id='GA-'+g+'_'+key;
   assert.match(allow[id],/^[a-f0-9]{64}$/);
   assert.ok(!seen.has(id));seen.add(id);
   if(i%9===0){
    const bytes=readFileSync(new URL(g+'-'+i/9+'.webp',path));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.readUInt16LE(26)&16383,1620);
    assert.equal(bytes.readUInt16LE(28)&16383,320*Math.min(3,Math.ceil((sheets[g].length-i)/3)));
   }
  }
 }
 assert.equal(seen.size,671);
 assert.equal(seen.size,Object.keys(allow).length);
});
import {entry} from '../../pillars/mythos/fort/js/plates.js';
test("the book opens to the chosen building and view",()=>{
 for(const [type,view,g,name] of [["warehouse","levels",10,"warehouse_levels"],["house","inside",15,"poor_house"],["manor","inside",15,"rich_manor"],["lumber","build",11,"lumber_build"],["market","levels",10,"market_levels"]]){
   const [chapter,n]=entry(sheets,type,view);
   assert.equal(chapter,g);
   assert.equal(sheets[g][n],name);
 }
});

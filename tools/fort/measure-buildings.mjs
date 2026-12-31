/* How tall every ceiling and door is beside a person, how large every main room is, and what ground each building stands on. node tools/fort/measure-buildings.mjs [out.json]
   Joseph, 30 Dec 2026: "they all need to be compared and contrasted against each other" (docs/agents/handoffs/fort-scale-brief-20261230.md). Doors that are drawn as arches or by hand are not found: they show as null. */
const at=new URL('../../pillars/mythos/fort/js/',import.meta.url).href; const imp=(f)=>import(at+f);
const {Mesh}=await imp('build.js'),{model}=await imp('draw.js'),{TYPES,isBuilding}=await imp('pieces.js').then(async m=>({...m,isBuilding:m.isBuilding})),{insideOf}=await imp('inside.js'); await imp('army.js'); const F=await imp('folk.js').catch(()=>({})); const W=await imp('people.js').catch(()=>({}));
import fs from 'node:fs'; const src=fs.readFileSync(new URL(at+'army.js'),'utf8'); const m=/import \{[^}]*FOLK[^}]*\} from "\.\/([a-z-]+\.js)"/.exec(src); const FO=(await imp(m[1])).FOLK;
const tall=(o)=>{let t=0;for(let i=1;i<o.p.length;i+=3)t=Math.max(t,o.p[i]);return t};
const people={}; for(const k of ['man','woman','man0','man1','woman0','farmer','knight','lord','spear']) if(FO[k]) people[k]=+(tall(FO[k]())*.262).toFixed(3); console.log('people, true size, tiles:',JSON.stringify(people));
const scene=await imp('scene.js'); const out=[];
const types=Object.keys(TYPES).filter(t=>TYPES[t]&&scene.drawnWith);
for(const t of types){ for(const l of [1,3,5]){ let keys; try{ const foot=TYPES[t].size||TYPES[t].foot||null; keys=[...scene.drawnWith({type:t,level:l,x:0,y:0,rotation:0,foot:foot?[0,0,foot[0],foot[1]]:undefined},{plots:[],tile:()=>0,heightAt:()=>0})]; }catch(e){keys=[]}
  const key=keys.find(k=>/^(big_|home_)/.test(k))||[`big_${t}:${l}`,`${t}:${l}`].find(k=>{try{const B=new Mesh(2);model(B,k);return B.idx.length>30}catch(_){return false}}); if(!key) continue;
  const B=new Mesh(0); const doors=[]; const od=B.door; B.door=function(w,h,o){const a=this.pt([0,0,0]),b=this.pt([0,h,0]),c=this.pt([w,0,0]);doors.push([Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]),Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),a[1]]);return od.call(this,w,h,o)}; try{model(B,key)}catch(e){continue}
  let x0=9,x1=-9,z0=9,z1=-9,y1=0;for(let i=0;i<B.p.length;i+=3){x0=Math.min(x0,B.p[i]);x1=Math.max(x1,B.p[i]);z0=Math.min(z0,B.p[i+2]);z1=Math.max(z1,B.p[i+2]);y1=Math.max(y1,B.p[i+1])}
  let I=null;try{I=insideOf(key,t,model)}catch(_){}
  let room=null; if(I&&I.main) room=[I.main.w,I.main.d];
  const g=doors.filter(d=>d[2]<.2).sort((a,b)=>b[1]-a[1])[0];
  out.push({t,l,key,w:+(x1-x0).toFixed(2),d:+(z1-z0).toFixed(2),h:+y1.toFixed(2),floors:I?I.floors:0,storey:I?+I.storey.toFixed(3):null,door:g?g.slice(0,2).map(v=>+v.toFixed(3)):null,room:room&&room.map(v=>+v.toFixed(2))}); } }
fs.writeFileSync(process.argv[2]||'measure.json',JSON.stringify({people,out})); for(const o of out) console.log([o.t+':'+o.l,o.w+'x'+o.d,'h'+o.h,'fl'+o.floors,'st'+o.storey,'door '+(o.door||'-'),'room '+(o.room||'-')].join(' | '));

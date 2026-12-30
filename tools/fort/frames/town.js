/* a busy, grown town round the keep: every kind of building he is likely to have, on real footprints, with streets, fields, a pit, woods and a wall */
async()=>{const F=window.__fort,{C,S,W}=F,R=C.R;const P=await import('./js/pieces.js');const {footFor,TYPES,FOOT}=P;const L=W.land;
const taken=new Set(),out=[];let n=0;const key=(x,y)=>x+','+y;const ok=(x,y)=>!taken.has(key(x,y))&&L.heightAt(x+.5,y+.5)>-.8;
const put=(type,x,y,level=2,rot=0)=>{if(!TYPES[type])return false;const f=footFor(type,rot);const T=[];if(f){for(let j=0;j<f[3];j++)for(let i=0;i<f[2];i++)T.push([x+i,y+j])}else T.push([x,y]);if(!T.every(t=>ok(...t)))return false;for(const t of T)taken.add(key(...t));out.push({id:'t'+(n++),owner:'joseph',type,x:f?x+f[0]:x,y:f?y+f[1]:y,rotation:rot,level,placed_by:'joseph',placed_at:'2026-12-01T00:00:00Z',...(f?{foot:f}:{})});return true};
const cx=2500,cy=2500,HALF=26;
for(let i=-HALF;i<=HALF;i++){for(const k of[-20,-10,0,10,20]){put('road',cx+i,cy+k,2);put('road',cx+k,cy+i,2)}}
const big=['keep','townhall','chapel','market','warehouse','granary','barracks','tavern','smithy','lumber','sawmill','lumber','sawmill','bakery','weaver','school','library','healer','bank','stable','clocktower','theater','brewery','mill','windmill','warehouse','bathhouse','masonry','cooper','inn','manor','magetower','firehouse','apothecary','townhouse','workshop','butcher','tannery','greenhouse','range'].filter(t=>TYPES[t]);
const lots=[];for(let j=-HALF;j<HALF;j++)for(let i=-HALF;i<HALF;i++)lots.push([i,j]);lots.sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1])||a[0]-b[0]);
let k=0;const place=(t,lv)=>{for(const [i,j] of lots)if(put(t,cx+i,cy+j,lv,(i+j)&3&0))return true;return false};
for(const t of big)place(t,2+(k++%4));
for(let i=0;i<46;i++)place(['house','cottage','roundhouse','townhouse','house'][i%5],1+(i%5));
for(let i=0;i<14;i++)place(['lantern','well','fountain','garden','statue','banner'][i%6],2);
for(let j=0;j<8;j++)for(let i=0;i<12;i++)put('farm',cx-HALF+i,cy+HALF+2+j,1);
for(let j=0;j<5;j++)for(let i=0;i<6;i++)put('quarry',cx+4+i,cy+HALF+3+j,3);
for(let j=0;j<5;j++)for(let i=0;i<5;i++)put('orchard',cx+14+i,cy+HALF+3+j,1);
const Q=HALF+13;for(let i=-Q;i<=Q;i++){for(const [x,y] of[[cx+i,cy-Q],[cx+i,cy+Q],[cx-Q,cy+i],[cx+Q,cy+i]])put(Math.abs(i)%13===0&&Math.abs(i)<Q?'tower':'wall',x,y,2)}
R.free=true;R.instant=true;F.lay(out);C.count();R.instant=R.free=false;R.census();
for(const g of['logs','beams','planks','stone','iron','gold','food','firewood','cloth','tools','rope','bricks'])if(g in R.res)R.res[g]=2500;
return {pieces:R.w.town().length,beds:R.beds,types:[...new Set(out.map(b=>b.type))].length}}

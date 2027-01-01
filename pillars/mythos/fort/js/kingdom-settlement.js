/* Civil records, independent of the renderer. Layouts, households, cultural
   variations and the four starting kingdoms are provisional. The same sites
   and the same roads feed both the atlas and the walkable settlement. */
import { footFor } from "./pieces.js";

export const ORIGIN = 2500, STRIDE = 7;
export const localXY = (x,y) => [ORIGIN+(x-48)*STRIDE, ORIGIN+(y-48)*STRIDE];
export const siteType = { food:"farm", wood:"lumber", iron:"mine", stone:"quarry" };
const names = ["Ada","Oren","Mara","Eda","Tobin","Nell","Elin","Giles","Ivo","Mira","Ansel","Tessa"];
const kin = ["Reed","Fenn","Marsh","Flint","Thorne","Wren","Lark","Bell","Stone","Linden","Vale","Holt","Wells","Ash","Finch","Oak","Brook","Hart","Snow","Rowan"];

function household(c,id,index) {
  return {id:id+"-family-"+index, home:c.homes[index % c.homes.length], name:kin[index%kin.length], members:[]};
}
export function resident(c,land,born=false) {
  const i=c.people.length, seed=land.id.length;
  const family=born ? c.households.reduce((a,b)=>b.members.length<a.members.length?b:a)
    : c.households[Math.floor(i/4)] || household(c,land.id,c.households.length);
  if(!family.members.length) c.households.push(family);
  const id=land.id+"-person-"+i;
  family.members.push(id);
  const p={id,household:family.id,name:names[(i*5+seed)%names.length]+" "+family.name,
    born:born?c.day:-(18+(i*13+seed)%43)*365,role:"resident"};
  c.people.push(p);
  if(born) {
    c.population++;
    c.chronicle.push({day:c.day,event:"birth",person:id});
  }
}
export function assignWork(c) {
  let guard=c.soldiers, builders=c.builders||0;
  const tasks=c.sites.flatMap(s=>Array(s.workers).fill(s.good));
  const abroad=new Set(c.convoy?.people);
  for(const p of c.people) {
    p.role=abroad.has(p.id)?"merchant":c.day-p.born<16*365?"child":guard>0?(guard--,"guard"):
      builders>0?(builders--,"builder"):tasks.pop()||"resident";
  }
}
export function establish(c,land,map,xy) {
  if(c.settlement){
    // Repair the founding charter's hall across the north road, including
    // campaigns already written by fort212–215. Preserve all other sites.
    const hall=c.settlement.buildings.find(b=>b.type==="townhall");
    if(hall?.x===ORIGIN&&hall.y===ORIGIN-6)hall.x-=3;
    return;
  }
  const id=land.id;
  c.geography=id+"-1";
  c.chronicle=[{day:c.day,event:"charter",population:c.population}];
  const buildings=[];
  const add=(type,x,y,r=0,site=null)=>{
    const key=id+"-"+buildings.length;
    const b={id:key,owner:id,type,x:ORIGIN+x,y:ORIGIN+y,rotation:r,level:1};
    const foot=footFor(type,r);
    if(foot)b.foot=foot;
    if(site)b.site=site;
    buildings.push(b);
    return key;
  };
  const main={rivergate:"market",lantern_vale:"chapel",ironwood:"barracks",glass_reach:"manor"}[id];
  add("townhall",-3,-6);
  add(main,7,-5);
  add("inn",-5,-3);
  add("well",2,2);
  add("warehouse",-10,-4);
  add("granary",-5,4,2);
  add("market",6,5,2);
  add("stable",11,-4);
  c.homes=[];
  for(const y of [-11,10]) for(let i=-5;i<=5;i++){
    if(i===0)continue;
    const type=["cottage","house","townhouse","house"][(i+6+map.p.seed+(y>0?1:0))%4];
    c.homes.push(add(type,3*i,y,y>0?2:0));
  }
  for(let d=-18;d<=18;d++){
    add("road",d,0);
    if(d)add("road",0,d);
    if(d)add("road",d,-9);
    if(d)add("road",d,8);
  }
  for(const s of c.sites){
    const [x,y]=localXY(...xy(s.at));
    add(siteType[s.good],x-ORIGIN,y-ORIGIN,0,s.good);
  }
  c.settlement={id:id+"-capital",name:map.p.capital,buildings};
  c.households=[];c.people=[];
  for(let i=0;i<c.population;i++)resident(c,land);
  assignWork(c);
}

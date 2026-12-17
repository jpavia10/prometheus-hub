// Run from a Hub checkout using Node 22+. Pass a local Worlds checkout for offline use.
// Output is a starting inventory. Keep observations separate, keyed by asset ID and SHA.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {fullRows} from '../../city-atlas/restoration.mjs';
import {interiorRows} from '../../city-atlas/interiors/media.mjs';
import {actionHref} from '../../city-atlas/interiors/navigation.mjs';
import {ROOM_IDS,roomFor} from '../../city-atlas/interiors/registry.mjs';
import {getSceneProfile} from '../../city-atlas/atmosphere/catalog.mjs';
import {registeredMotion} from '../../city-atlas/atmosphere/site-motion.mjs';

const read=path=>JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8'));
const atlas=read('city-atlas/atlas.json'),manifest=read('kit/media/manifest.json');
const full=await fullRows(manifest);
const cues=(await interiorRows(manifest)).get('worlds/interior-cues@2').variants[0];
const bytes=process.argv[2] ? readFileSync(resolve(process.argv[2],'a',cues.sha256+'.json'))
  : new Uint8Array(await (await fetch(cues.url,{redirect:'error'})).arrayBuffer());
assert.equal(createHash('sha256').update(bytes).digest('hex'),cues.sha256);
const {rooms,logicalSize}=JSON.parse(new TextDecoder().decode(bytes));
assert.deepEqual(logicalSize,[1774,887]);
const base='https://jpavia10.github.io/prometheus-hub/';
const scenes=[];
function add(kind,id,place){
  const inside=kind==='interior', city=kind==='city';
  const profile=getSceneProfile(inside?'interior:'+id:id);
  const key=city?'city':(inside?'inside-':'outside-')+id;
  const row=full.get('worlds/full-'+key+'@1'), art=row.variants[0];
  assert.equal(row.access,'public');
  assert.deepEqual([art.width,art.height],[8192,4096]);
  if(inside) assert.ok(roomFor(id)&&rooms[id]);
  const neutral=profile.privacy==='neutral-private-threshold'||Boolean(inside&&roomFor(id).neutral);
  const route=inside?'city-atlas/interiors/?room='+id:'?arrival=skip&place='+place+(kind==='exterior'?'&pillar='+id:'');
  let destination;
  if(inside){
    const place=atlas.pillars[id],path=place.route||place.placeholderRoute;
    const type=!place.route?'placeholder':place.route.startsWith('https:')?'gateway':'local';
    const actions=roomFor(id).objects.flatMap(([x,y,label,,fragment])=>{
      const href=actionHref(place,fragment);
      return href?[{label,x,y,url:new URL(href,new URL(route,base)).href}]:[];
    });
    destination={type,url:new URL(path,base).href,actions};
    if(type!=='gateway'){
      const html=readFileSync(new URL('../../'+path+'index.html',import.meta.url),'utf8');
      assert.equal(html.includes('data-placeholder='),type==='placeholder',id);
      if(type==='placeholder')destination.proposed=html.match(/<h2 id="future">([^<]+)/)?.[1];
    }
  }
  scenes.push({id:row.id,kind,district:place,route:base+route,art:art.url,sha256:art.sha256,
    logicalSize:city?[2896,1448]:logicalSize,neutral,
    destination,registered:neutral?null:inside?rooms[id]:registeredMotion(id),visualReview:'uninspected'});
}
add('city','city','city');
for(const d of atlas.districts)add('district',d.id,d.id);
for(const d of atlas.districts)for(const id of d.pillars){
  assert.equal(atlas.pillars[id].district,d.id);
  add('exterior',id,d.id);
  add('interior',id,d.id);
}
assert.equal(ROOM_IDS.length,42);
assert.deepEqual(new Set(scenes.map(s=>s.id)),new Set(full.keys()));
assert.equal(scenes.length,94);
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:import.meta.dirname,encoding:'utf8'}).trim();
console.log(JSON.stringify({revision,cuesSha256:cues.sha256,
  note:'Source registrations only. Inspect the plate first. Preserve neutral boundaries. Record observations separately.',
  scenes},null,2));

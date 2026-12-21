import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ROOM_IDS, roomFor } from '../../city-atlas/interiors/registry.mjs';
import '../../lab/transitions/astra/routes.js';

const source = path => readFileSync(new URL('../../'+path, import.meta.url), 'utf8');
const atlas = JSON.parse(source('city-atlas/atlas.json'));
const routes = globalThis.AstraRoutes;
const bridge = source('lab/transitions/astra/bridge.js');
const neutral = ['midas', 'titan', 'continuity'];
const original = ['athenaeum', 'dionysia'];
function load(pathname='/', search='', storage=new Map(), level='') {
  const window={AstraRoutes:routes};
  const dom={
    window, location:{pathname,search}, URLSearchParams,
    document:{documentElement:{hasAttribute:()=>false},getElementById:()=>null},
    localStorage:{getItem:k=>k.endsWith('.level')?level:null},
    sessionStorage:{
      get length(){return storage.size},
      key:i=>[...storage.keys()][i],
      setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)
    },
    performance:{getEntriesByType:()=>[]}
  };
  runInNewContext(bridge,dom);
  return window.__ptxPaint;
}
test('the real parser exposes all public rooms and all districts in both directions',()=>{
  const paint=load();
  const ids=ROOM_IDS.filter(id=>!roomFor(id).neutral);
  assert.equal(ids.length,39);
  assert.equal(atlas.districts.length,9);
  for(const d of atlas.districts){
    assert.ok(paint.district(d.id),d.id);
    for(const id of d.pillars){
      assert.equal(paint.supports(id),ids.includes(id),id);
      assert.equal(!!load('/city-atlas/interiors/','?room='+id),ids.includes(id),id);
    }
  }
  assert.deepEqual(ROOM_IDS.filter(id=>roomFor(id).neutral).sort(),neutral.slice().sort());
  for(const id of [...neutral,'constructor','__proto__','tostring','unknown','city']){
    assert.ok(!routes.room(id)&&!routes.district(id)&&!paint.supports(id),id);
  }
  assert.equal(load('/','?transitions=off'),undefined);
  assert.equal(load('/','',new Map(),'direct'),undefined);
});
test('camera positions follow the atlas, each silhouette stays inside its own painting',()=>{
  const masks=new Set(), beats=new Set();
  for(const k of ROOM_IDS){
    if(original.includes(k)||neutral.includes(k))continue;
    const shot=routes.room(k),p=atlas.pillars[k];
    assert.equal(shot.district,p.district,k);
    const scale=(coords,width)=>coords.map(n=>Math.round(n*width/1774));
    assert.deepEqual(shot.aim,scale(p.focus,900),k);
    assert.deepEqual(shot.land,scale(p.exterior.focus,900),k);
    assert.deepEqual(shot.focus,scale(roomFor(k).entry,1100),k);
    const [l,t,r,b,form]=shot.gate;
    assert.ok(l>=0&&l<r&&r<=450&&t>=0&&t<b&&b<=225,k);
    assert.ok(['vault','pair','arch','open','round','oval','half','left','right','drape','ajar'].includes(form),k);
    for(const field of [shot.outer,shot.inner]){
      const [kind,x,y,w]=field;
      assert.ok(['stars','brass','glass','sun','rain','paper','fire','petal','leaf','sea'].includes(kind),k);
      assert.ok(x>=0&&x<=450&&y>=0&&y<=225&&w>0&&w<=225,k);
    }
    for(const point of shot.mask.split(',')){
      const [x,y]=point.split(' ').map(Number);
      assert.ok(x>=0&&x<=450&&y>=0&&y<=225,k);
    }
    masks.add(shot.mask);beats.add(shot.beat);
  }
  assert.equal(masks.size,37);
  assert.equal(beats.size,37);
});
test('visiting every door keeps one tab-local pair and preserves unrelated storage',()=>{
  const prefix='prometheus.ptx.astra.';
  const storage=new Map([['other','intact'],[prefix+'settings','intact']]);
  const paint=load('/','',storage);
  for(const id of ROOM_IDS.filter(door=>paint.supports(door))){
    paint.hasRoom(id);
    for(const field of ['in','out','door'])storage.set(prefix+field+'.'+id,'plate');
    assert.equal(storage.size,6);
    assert.equal(storage.get(prefix+'active'),id);
    assert.equal(storage.get('other'),'intact');
    assert.equal(storage.get(prefix+'settings'),'intact');
  }
  const before=[...storage];
  for(const k of neutral)assert.equal(paint.hasRoom(k),false);
  assert.deepEqual([...storage],before);
});
test('cold taps can recover only the paired public exterior, and door panels remain in the registered gate',()=>{
  for(const k of ROOM_IDS.filter(id=>!neutral.includes(id))){
    assert.equal(atlas.pillars[k].exterior.image,'city-atlas/exteriors/'+k+'.webp');
    const shot=routes.room(k);
    if(!shot?.panels)continue;
    const [l,t,r,b]=shot.gate;
    assert.equal(shot.panels.length,2);
    for(const panel of shot.panels){
      for(const [x,y] of panel)assert.ok(x>=l-1&&x<=r+1&&y>=t-1&&y<=b+1,k);
    }
    assert.ok(Math.max(...shot.panels[0].map(p=>p[0])) < Math.min(...shot.panels[1].map(p=>p[0])));
  }
  const {gate,panels}=routes.room('observatory');
  assert.equal(gate[1],132,'the fixed star fan must not swing with the doors');
  assert.equal(panels.length,2);
  assert.equal(routes.room('aether').gate[4],'left');
});
test('a doorway cut travels with the threshold only when it is well formed',()=>{
  const prefix='prometheus.ptx.astra.', id='mythos';
  const src='data:image/webp;base64,AAAA';
  const bounds=[-200,0,1664];
  const note=JSON.stringify({k:id,back:false,bounds,t:Date.now()});
  const room=(near,plate='data:image/jpeg;base64,AAAA')=>{
    const storage=new Map([[prefix+'move',note],[prefix+'out.'+id,plate]]);
    if(near!==undefined)storage.set(prefix+'near.'+id,near);
    const window={AstraRoutes:routes,innerWidth:384,innerHeight:832};
    const element={style:{},append(){},animate(){},set src(v){},set alt(v){}};
    const dom={
      window, location:{pathname:'/city-atlas/interiors/',search:'?room='+id}, URLSearchParams,
      innerWidth:384, innerHeight:832, Date, JSON, Number, Array, Math,
      document:{documentElement:{hasAttribute:()=>false},getElementById:()=>null,
        createElement:()=>({...element,style:{}}),body:{append(){}}},
      Image:function(){return {style:{}}}, addEventListener(){}, setTimeout:()=>0, clearTimeout(){},
      AbortController, matchMedia:()=>({matches:false}),
      localStorage:{getItem:()=>null},
      sessionStorage:{get length(){return storage.size},key:i=>[...storage.keys()][i],
        setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.has(k)?storage.get(k):null,removeItem:k=>storage.delete(k)},
      performance:{getEntriesByType:()=>[]}
    };
    runInNewContext(bridge,dom);
    return window.__ptxPaint.move;
  };
  const good=JSON.stringify({box:[310,0,159,344],source:8192,src});
  assert.deepEqual(room(good).near.box,[310,0,159,344]);
  assert.equal(room(undefined).near,null);
  for(const plate of [null,'https://example.com/other.webp','data:text/html;base64,AAAA']){
    const move=room(undefined,plate);
    assert.equal(move.img.src,'../exteriors/mythos.webp');
    assert.equal(move.other,null);
  }
  for(const bad of ['{',JSON.stringify({box:[900,0,300,344],source:8192,src}),
    JSON.stringify({box:[310,0,159,344],source:8192,src:'https://example.com/x.webp'}),
    JSON.stringify({box:[310,0,159],source:8192,src})])assert.equal(room(bad).near,null,bad);
});
test('the doorway cut leaves with the rest of the pair when another door becomes active',()=>{
  const prefix='prometheus.ptx.astra.';
  const storage=new Map();
  const paint=load('/','',storage);
  paint.hasRoom('mythos');
  storage.set(prefix+'near.mythos','cut');storage.set(prefix+'out.mythos','plate');
  storage.set(prefix+'view.mythos','camera');
  paint.hasRoom('odyssey');
  assert.ok(!storage.has(prefix+'near.mythos')&&!storage.has(prefix+'out.mythos')&&!storage.has(prefix+'view.mythos'));
  assert.equal(storage.get(prefix+'active'),'odyssey');
});

test('browser Back restores only the matching public picture and never replays the move',()=>{
  const src='data:image/webp;base64,AAAA', bounds='[-550,-90,2100]';
  function back({room=false, active='presence', saved='presence', door=bounds, source=src}={}){
    const store={active,'door.presence':door,'view.presence':door,'out.presence':source,'in.presence':source};
    const window={AstraRoutes:routes}, events={}, pictures=[];
    const view={prepend:image=>pictures.push(image)};
    let lock=false;
    const dom={
      window, URLSearchParams, innerWidth:384, innerHeight:832, AbortController,
      location:room?{pathname:'/city-atlas/interiors/',search:'?room=presence'}:
        {pathname:'/',search:'?place=agora&pillar=presence&entry=1'},
      history:{state:{prometheusAtlas:2,place:'agora',pillar:saved,entry:true}},
      performance:{getEntriesByType:()=>[{type:'back_forward'}]},
      document:{documentElement:{hasAttribute:()=>false},body:{append:image=>pictures.push(image)},
        getElementById:k=>k==='view'?view:k==='pk-lock'&&lock},
      Image:function(){return {style:{},remove(){pictures.splice(pictures.indexOf(this),1)}}},
      sessionStorage:{getItem:k=>store[k.slice('prometheus.ptx.astra.'.length)]??null,removeItem(){}},
      localStorage:{getItem:()=>null},
      setTimeout:()=>1, clearTimeout(){}, addEventListener:(k,f)=>{events[k]=f}
    };
    runInNewContext(bridge,dom);
    assert.equal(window.__ptxPaint.move,undefined);
    return {pictures, notify(value){lock=value;events['pk:lock']()}};
  }
  const atlas=back();
  assert.equal(atlas.pictures[0].src,src);
  assert.equal(atlas.pictures[0].style.position,'fixed');
  atlas.notify(false);
  assert.equal(atlas.pictures.length,1);
  atlas.notify(true);
  assert.equal(atlas.pictures.length,0);
  assert.equal(back({room:true}).pictures[0].src,src);
  assert.equal(back({source:'https://example.com/elsewhere'}).pictures[0].src,'city-atlas/exteriors/presence.webp');
  for(const options of [{saved:'foundry'},{active:'foundry'},{door:'[10,0,2000]'},
      {door:'[0,0,384]'},{room:true,source:'https://example.com/other'}]){
    assert.equal(back(options).pictures.length,0);
  }
});

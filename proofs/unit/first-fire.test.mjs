/* Deterministic lifecycle and routing tests. Real pixels and native dialog
   behaviour are checked by tools/review/first_fire.py in Chromium. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(file,'utf8');
const dir = 'city-atlas/first-fire/';
const key = 'prometheus.atlas.firstFire.v2';
const arrival = read(dir+'arrival.js');

function harness({reduce=false,seen=false,fail=false,deny=false,save=false,search='',legacy=false,automated=true,referrer='',navType='navigate'}={}) {
  const storage = new Map(), frames = [], timers = new Map(), calls = [], state={};
  let id = 0, count = 0;
  if(seen) storage.set(key,'1');
  class Target {
    constructor() { this.handlers = {}; this.style={}; this.dataset={}; this.children={}; }
    setAttribute(k,v) {this[k]=v;}
    getAttribute(k) {return this[k];}
    addEventListener(name,f,{signal}={}) {this.handlers[name]=(...a)=>{if(!signal?.aborted)f(...a);};}
    fire(name,extra={}) {this.handlers[name]?.({preventDefault(){},stopImmediatePropagation(){},...extra});}
    querySelector(name) {return this.children[name]??=new Target();}
    showModal(){this.open=true;}
    close(){this.open=false;}
    remove(){this.removed=true;}
    focus(){calls.push('focus');}
  }
  const media=new Target(), world=new Target(),document=new Target();
  media.matches=reduce;
  document.referrer=referrer;
  document.body={append(d){state.modal=d;}};
  document.createElement=()=>new Target();
  document.getElementById=()=>world;
  const window=new Target();
  window.__prometheusLegacyRoute=legacy;
  window.FirstFireScene={ duration:18,still:12.08, create(c,images){
    assert.equal(images.city.naturalWidth,2896);
    return {paint(t,v){calls.push([t,c.width,c.height,v.x]);return .7;},dispose(){calls.push('dispose');}};
  }};
  const context = {
    URLSearchParams,AbortController,window,document,navigator:{connection:{saveData:save},webdriver:automated},URL,
    matchMedia:()=>media,location:{search,hash:'',origin:'https://jpavia10.github.io'},history:{state:null},performance:{now:()=>0,getEntriesByType:()=>[{type:navType}]},
    innerWidth:390,innerHeight:844,devicePixelRatio:3,localStorage:{
      getItem(k){if(deny)throw Error();return storage.get(k);},
      setItem(k,v){if(deny)throw Error();storage.set(k,v);}
    },
    Image:class {async decode(){count++;if(fail)throw Error('test');}},
    requestAnimationFrame(fn){frames.push(fn);return frames.length;},cancelAnimationFrame(){},
    setTimeout(fn,n){timers.set(++id,[fn,n]);return id;},clearTimeout(id){timers.delete(id);}
  };
  runInNewContext(arrival,context);
  return {api:window.FirstFire,storage,media,document,state,timers,calls,context,window,
    count:()=>count,tick:t=>frames.shift()?.(t),
    play:(args={})=>window.FirstFire.play({city:{naturalWidth:2896},camera:()=>({x:1448}),...args})};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('city must be decoded, the lock owns boot, legacy shortcuts still bypass the city',()=>{
  const viewer=read('city-atlas/viewer.js');
  assert.ok(viewer.indexOf('await frame.decode()')<viewer.indexOf('FirstFire?.play'));
  assert.match(viewer,/addEventListener\('pk:lock',start/);
  const h=harness();assert.equal(h.play({city:{}}),false);
  for (const [search,hash] of [['?home=reactor','#/'],['?now=2026',''],['?legacy',''],['','#/money'],['?arrival=play','#/system']]) {
    let result;
    const location={search,hash,replace:s=>{result=s;}};
    runInNewContext(read('city-atlas/route.js'),{window:{},URLSearchParams,location});
    assert.equal(result,'legacy.html'+search+hash);
  }
});

test('first visit tracks the clock and current view, disposes, and replays on demand',async()=>{
  const h=harness();h.api.prepare(null);assert.ok(h.play());await flush();
  assert.equal(h.count(),8);assert.equal(h.play(),false);assert.equal(h.api.active,true);
  h.tick(15);h.tick(4015);assert.deepEqual(h.calls[1],[4,1053,2279,1448]);
  h.context.innerWidth=3440;h.context.innerHeight=1440;h.context.devicePixelRatio=1;h.tick(6415);
  assert.deepEqual(h.calls[2],[6.4,3440,1440,1448]);
  h.tick(11215);assert.ok(h.api.active);h.tick(18016); assert.equal(h.api.active,false);assert.equal(h.timers.size,0);
  assert.deepEqual(h.calls.slice(-2),['dispose','focus']);assert.equal(h.storage.get(key),'1');
  assert.equal(h.play(),false);assert.equal(h.play({manual:true}),true);
  h.state.modal.querySelector('.ff-leave').fire('click');await flush();
  assert.equal(h.api.active,false);assert.equal(h.timers.size,0);
});

test('skip works during decode, through Escape, Space and popstate, even with blocked storage',async()=>{
  for(const exit of ['Escape',' ','skip','back','motion']){
    let h=harness({deny:true}),done=0;
    assert.ok(h.play({onExit:()=>done++}));
    if(exit==='skip')h.state.modal.querySelector('.ff-leave').fire('click');
    else if(exit==='back')h.window.fire('popstate');
    else if(exit==='motion')h.media.fire('change',{matches:true});
    else h.document.fire('keydown',{key:exit});
    await flush();h.tick(1);
    assert.equal(done,1);assert.ok(h.state.modal.removed);assert.equal(h.api.active,false);
  }
});

test('no automatic sequence on reduced motion, save-data, legacy, skip, saved district, or second visit',async()=>{
  for (const opts of [{reduce:true},{save:true},{legacy:true},{search:'?arrival=skip'},{seen:true}]){
    const h=harness(opts); h.api.prepare(null);assert.equal(h.play(),false);assert.equal(h.count(),0);
  }
  const h=harness({reduce:true,search:'?arrival=play'});assert.equal(h.play(),false);
  h.api.prepare({prometheusAtlas:1,place:'sanctum'});assert.equal(h.count(),0);
  assert.ok(h.play({manual:true}));await flush();h.tick(400);h.tick(900);
  assert.equal(h.calls.length,1);assert.equal(h.calls[0][0],12.08);assert.equal(h.count(),4);
  assert.equal(h.state.modal.dataset.phase,'still');
  h.state.modal.querySelector('.ff-leave').fire('click');assert.equal(h.api.active,false);
  const d=harness();d.context.history.state={prometheusAtlas:1,place:'harbor'};
  d.api.prepare(d.context.history.state);assert.equal(d.play(),false);assert.equal(d.count(),0);
});

test('a missing or stalled layer releases the city and does not mark the sequence complete',async()=>{
  for (const fail of [true,false]){
    const h=harness({fail});assert.ok(h.play());
    if(!fail)[...h.timers.values()][0][0]();
    await flush();assert.equal(h.api.active,false);assert.equal(h.storage.has(key),false);
    assert.equal(h.timers.size,0);
  }
});

test('every required file exists locally and the offline shell includes the silent version',()=>{
  const sw=read('sw.js');
  for(const name of ['bronze.webp','gate.webp','title.webp','glints.webp','arrival.js','arrival.css','scene.js','origin.webp','titan.webp','opal.webp','score.js']){
    assert.ok(existsSync(dir+name));
    assert.ok(sw.includes('./'+dir+name));
  }
  assert.ok(existsSync('city-atlas/scenes/harbor.jpg') && sw.includes('./city-atlas/scenes/harbor.jpg'));
  assert.doesNotMatch(read(dir+'scene.js'),/function (arcades|fracture|marble)\(/);
  assert.ok(!/https?:|fetch\(|sendBeacon/.test(arrival+read(dir+'scene.js')));
});

test('the new performance has one independent local bit and an 18 second clock',async()=>{
  const h=harness();h.storage.set('prometheus.atlas.firstFire.v1','1');
  assert.ok(h.play());await flush();h.tick(50);
  assert.ok([...h.timers.values()].some(([,ms])=>ms===22000));
  h.tick(18050);assert.equal(h.storage.get(key),'1');
  assert.equal(h.storage.get('prometheus.atlas.firstFire.v1'),'1');
  const scope={};runInNewContext(read(dir+'scene.js'),scope);
  assert.equal(scope.FirstFireScene.duration,18);
  assert.equal(scope.FirstFireScene.still,12.08);
});

test('Data Saver caps even an explicit arrival link and manual replay is a still',async()=>{
  const h=harness({save:true,search:'?arrival=play'});
  h.api.prepare(null);assert.equal(h.play(),false);assert.equal(h.count(),0);
  h.play({manual:true});await flush();h.tick(0);
  assert.equal(h.count(),4);assert.equal(h.state.modal.dataset.phase,'still');
  h.state.modal.querySelector('.ff-leave').fire('click');
});
test('skip in each act, including alignment, drops the frame and the timer',async()=>{
  for(const t of [450,4620,5860,7650,10350,12350,15650,17600]){
    const h=harness();h.play();await flush();h.tick(0);h.tick(t);
    h.state.modal.querySelector('.ff-leave').fire('click');
    assert.equal(h.api.active,false);assert.equal(h.timers.size,0);
    assert.deepEqual(h.calls.slice(-2),['dispose','focus']);
  }
});
test('late sound opt-in, mute, resume on picture time and cancellation',async()=>{
  const h=harness(),events=[];let synth;
  h.context.Worker=class {constructor(){synth=this;}postMessage(){}terminate(){events.push('terminated');}};
  h.context.AudioContext=class {
    state='running';
    createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){}}};}
    createBuffer(){return {duration:18,copyToChannel(){}};}
    createBufferSource(){return {start(_,offset){events.push(offset);},connect(){},disconnect(){},stop(){events.push('stop');}};}
    async resume(){} async suspend(){} async close(){events.push('closed');}
  };
  let now=100;h.context.performance.now=()=>now;
  h.play();await flush();h.tick(100);assert.equal(synth,undefined);
  const mute=h.state.modal.querySelector('.ff-audio');
  mute.fire('click');await flush();now=4800;
  synth.onmessage({data:{mix:[[],[]],rate:32000}});
  mute.fire('click');now=10500;mute.fire('click');await flush();
  h.state.modal.querySelector('.ff-leave').fire('click');
  assert.deepEqual(events,['terminated',4.7,'stop',10.4,'stop','closed']);
});
test('stereo stems are 18 seconds and the master retains headroom',()=>{
  const scope={module:{}};runInNewContext(read(dir+'score.js'),scope);
  const {rate,music,fx,mix}=scope.module.exports(true);
  for(const pair of [music,fx,mix]){
    assert.equal(pair[0].length,18*rate);assert.notDeepEqual(pair[0],pair[1]);
    for(const a of pair)assert.ok(a.every(x=>x<.9&&x>-.9));
  }
});

test('the real reduced-motion renderer uses the four decoded gate layers only',()=>{
  const scope={};runInNewContext(read(dir+'scene.js'),scope);
  const gradient={addColorStop(){}};
  const ctx=new Proxy({drawImage(im){assert.ok(im,'static replay attempted a missing layer');}},
    {get(o,k){return o[k]||(()=>gradient);}});
  const make=(w,h)=>({width:w,height:h,getContext:()=>ctx});
  const assets={gate:{},bronze:{},glints:{},title:{},city:{}};
  const scene=scope.FirstFireScene.create(make(390,844),assets,make);
  assert.equal(scene.paint(scope.FirstFireScene.still),1);
  scene.dispose();
});

test('arrival=skip sets the seen bit so app return does not replay (D2)',async()=>{
  const h=harness({search:'?arrival=skip'});
  h.api.prepare(null);
  assert.equal(h.storage.get(key),'1');
  assert.equal(h.play(),false);
  // A later plain visit sharing the same storage must not play automatically,
  // while an explicit play link still does.
  const back=harness();back.storage.set(key,h.storage.get(key));
  assert.equal(back.play(),false);
  const explicit=harness({search:'?arrival=play'});explicit.storage.set(key,'1');
  assert.ok(explicit.play());await flush();
  explicit.state.modal.querySelector('.ff-leave').fire('click');
});

test('popstate, pagehide and tab-hide exits remember; asset failure does not (D2)',async()=>{
  for(const exit of ['popstate','pagehide','hidden']){
    const h=harness();assert.ok(h.play());await flush();
    if(exit==='hidden'){h.context.document.hidden=true;h.document.fire('visibilitychange');}
    else h.window.fire(exit);
    assert.equal(h.api.active,false,exit);
    assert.equal(h.storage.get(key),'1',exit);
  }
  const failed=harness({fail:true});assert.ok(failed.play());await flush();
  assert.equal(failed.storage.has(key),false);
});

test('a real person sees First Fire on every fresh open, even after it played before (18 Dec)',async()=>{
  const again=harness({automated:false,seen:true});
  again.api.prepare(null);assert.ok(again.play());await flush();
  again.state.modal.querySelector('.ff-leave').fire('click');assert.equal(again.api.active,false);
  const reload=harness({automated:false,seen:true,navType:'reload'});
  assert.ok(reload.play());await flush();reload.state.modal.querySelector('.ff-leave').fire('click');
  const outside=harness({automated:false,seen:true,referrer:'https://www.google.com/'});
  assert.ok(outside.play());await flush();outside.state.modal.querySelector('.ff-leave').fire('click');
});

test('coming back from inside the app does not replay it (18 Dec)',()=>{
  for (const opts of [
    {referrer:'https://jpavia10.github.io/prometheus-hub/pillars/kin/'},
    {referrer:'https://jpavia10.github.io/prometheus-hub/city-atlas/interiors/?room=athenaeum'},
    {navType:'back_forward'},
    {search:'?arrival=skip'},
    {reduce:true},{save:true}
  ]) {
    const h=harness({automated:false,...opts});h.api.prepare(null);
    assert.equal(h.play(),false,JSON.stringify(opts));assert.equal(h.count(),0);
  }
  const d=harness({automated:false});d.context.history.state={prometheusAtlas:2,place:'harbor'};
  d.api.prepare(d.context.history.state);assert.equal(d.play(),false);
  const explicit=harness({automated:false,navType:'back_forward',search:'?arrival=play'});
  assert.ok(explicit.play());
});

/* Astra atlas viewer, adapted for Prometheus Hub. No private data is read or written. */
(async function boot(){
if(window.__prometheusLegacyRoute)return;
let started=false;
const start=async()=>{if(started)return;started=true;try{
window.FirstFire?.prepare(history.state);
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+' unavailable');return r.json()};
const [atlas,seals]=await Promise.all([get('city-atlas/atlas.json'),get('city-atlas/seals.json')]);
const images=Object.fromEntries([atlas.city,...atlas.districts].map(d=>[d.id,d.image]));
const $=s=>document.getElementById(s),world=$('world'),plates=$('plates'),pins=$('pins'),drawer=$('drawer'),rail=$('rail'),info=$('info'),head=$('head'),query=$('query');
const D=Object.fromEntries(atlas.districts.map(d=>[d.id,d])),P=atlas.pillars;
const glyphs={back:'M20 12H4m7-7-7 7 7 7',list:'M2 5h20M2 12h20M2 19h20',layers:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',home:'M4 20h16M6 16h12M7 16V9m5 7V9m5 7V9M2 8h20L12 2Z',adjust:'M2 5h20M2 12h20M2 19h20M7 3v4m9 3v4m-8 3v4',target:'M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4m11-4a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',arrow:'M5 19 19 5M8 5h11v11'};
function icon(d){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+(glyphs[d]||d.path||d)+'"/></svg>'}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
let W=innerWidth,H=innerHeight,mobile=()=>W/H<1.35,busy=false,place='city',active=null,view,cityView,prior,frame,hold,motion=matchMedia('(prefers-reduced-motion: reduce)').matches,rotation=true,visible=true,zoomLabels=true,firstVisit=true,drawerMode='map',msgTimer,controls=[];
const size=k=>k==='city'?[2896,1448]:[1774,887],fit=k=>Math.min(W/size(k)[0],H/size(k)[1]),base=k=>mobile()?H/size(k)[1]:fit(k);
let art={},bgUrl=k=>images[k];
function load(k){if(!art[k]){const im=new Image();im.className='plane';im.alt=k==='city'?'Prometheus · City of the First Fire':D[k].name;im.width=size(k)[0];im.height=size(k)[1];im.style.width=im.width+'px';im.style.height=im.height+'px';im.src=bgUrl(k);art[k]=im}return art[k]}
function constrain(v,k=place){let [w,h]=size(k),s=clamp(v.s,fit(k),Math.max(base(k)*4,2.5)),rx=Math.max(0,(w-W/s)/2),ry=Math.max(0,(h-H/s)/2);
return {s,x:w/2+clamp(v.x-w/2,-rx,rx),y:h/2+clamp(v.y-h/2,-ry,ry)}}
function reset(k){let [w,h]=size(k);return constrain({s:base(k),x:(k!=='city'&&mobile()?D[k].match.district[0]:w/2),y:h/2},k)}
const screen=(v,x,y)=>[W/2+(x-v.x)*v.s,H/2+(y-v.y)*v.s];
function draw(im,v,angle=0){im.style.transform='translate('+W/2+'px,'+H/2+'px) rotate('+angle+'deg) scale('+v.s+') translate('+(-v.x)+'px,'+(-v.y)+'px)'}
function here(){return place==='city'&&Math.abs(view.s-fit(place))<.0001&&W>=870&&H>435}
function message(msg){clearTimeout(msgTimer);$('hint').textContent=msg;$('hint').classList.add('on');msgTimer=setTimeout(()=>$('hint').classList.remove('on'),3000)}
function button(kind,name,action,x,y,html,k){let b=document.createElement('button');b.className=kind;b.setAttribute('aria-label',name);b.title=name;b.dataset.go=action;b.innerHTML=html;controls.push({b,x,y,k});pins.append(b);return b}
function makePins(){
 controls=[];pins.replaceChildren();
 if(place==='city'){
 atlas.districts.forEach((d,i)=>{
 let [x,y]=d.labelCenter;
 let svg='<img alt="" draggable="false" style="display:block;width:100%;pointer-events:none" src="data:image/svg+xml;base64,'+btoa(seals[i])+'">';
 let b=button('seal',d.name,'go/'+d.id,x,y,svg,d);b.setAttribute('data-district',d.id);
 });
 for(const [x,y,cmd,title] of [[70,49,'menu','District directory'],[2528,46,'search','Search'],[2627,46,'layers','Toggle emblems'],[2728,46,'book','Pillar directory'],[2819,46,'settings','View settings'],[1446,1377,'home','Center the city']])button('command',title,cmd,x,y,'',null);
 }else{
 for(const id of D[place].pillars){const p=P[id], [x,y]=p.focus;
 let b=button('marker',p.name+' · '+p.landmark,'see/'+id,x,y,'<i>'+icon(p)+'</i><span>'+p.name+'</span>',p);b.setAttribute('data-pillar',id)}
 }
}
function position(){
 const city=place==='city',stem=clamp(264*view.s,137,360),ss=stem/264;
 pins.classList.toggle('named',!city&&zoomLabels&&view.s>.77&&W>=640);
 for(let {b,x,y,k} of controls){let [u,v]=screen(view,x,y),c=b.classList.contains('command');let side=Math.max(44,75*view.s);
 if(city&&!c){
 b.style.width=stem+'px';b.style.height=(116*ss)+'px';v-=30*ss;
 }else if(c){b.style.width=side+'px';b.style.height=side+'px'}
 else {b.style.setProperty('--dot',clamp(30+view.s*12,36,58)+'px');b.classList.toggle('on',active===k.id)}
 b.style.left=u+'px';b.style.top=v+'px';
 b.hidden=(c&&!here()&&y<90)||(!visible&&!c&&!active)||(active&&!city&&active!==k.id)||u<-90||u>W+90||v<-40||v>H+40;
 }
 head.hidden=here()&&!active; 
 if(!city&&active){const node=pins.querySelector('.on');if(node){let r=node.getBoundingClientRect(),f=info.getBoundingClientRect();if(r.bottom>f.top&&r.left<f.right&&r.right>f.left)node.hidden=true}}
}
function update(){
 document.body.classList.toggle('inside',place!=='city');document.body.classList.toggle('clear',!visible&&!active);
 let d=D[place];$('tourname').innerHTML=d?d.name+'<small>'+d.pillars.length+' PILLARS</small>':'';
 $('back').innerHTML=icon(d?'back':'target')+'<span>'+(active?d.name:d?'City':'Recenter')+'</span>';
 $('back').setAttribute('aria-label',active?'Return to '+d.name:d?'Back to city':'Recenter city');
 $('labels').innerHTML=icon('layers');$('catalog').innerHTML=icon('list');
 $('labels').setAttribute('aria-pressed',visible);
 rail.hidden=!d||!!active||!visible;rail.replaceChildren();
 info.hidden=!active;
 if(d&&!active){
 d.pillars.forEach(id=>{let p=P[id],b=document.createElement('button');b.innerHTML=icon(p)+p.name;b.dataset.pick=id;b.onclick=()=>focusPillar(id);rail.append(b)})
 }
 if(active){
 info.classList.toggle('right',P[active].focus[0]<=887);
 let p=P[active],link=p.route?'<a class="action" href="'+p.route+'">Open '+p.name+' '+icon('arrow')+'</a>':'<span class="muted">Planned pillar · No app link yet</span>';
 info.innerHTML='<div class="eyebrow">'+d.name+' &nbsp; / &nbsp; '+p.landmark+'</div><div class="title">'+icon(p)+p.name+'</div><p>'+p.description+'</p><div class="actions">'+link+'<button id="out">Back to district</button></div>';
 $('out').onclick=back;
 }
 makePins();position();draw(frame,view);$('backdrop').style.backgroundImage='url("'+bgUrl(place)+'")';
}
function tween(duration,step){return new Promise(resolve=>{let t0=performance.now();function run(t){let s=motion?1:Math.min(1,(t-t0)/duration);step(Math.max(0,s));if(s<1)requestAnimationFrame(run);else resolve()}requestAnimationFrame(run)})}
const mixView=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),s:Math.exp(lerp(Math.log(a.s),Math.log(b.s),t))});
async function travel(next){
 if(busy||next===place)return;
 busy=true;let entering=next!=='city',district=entering?next:place,d=D[district],m=d.match,from=place;
 if(entering)cityView={...view};const c=entering?view:constrain(cityView||reset('city'),'city'),dst=entering?reset(next):view;
 let ci=load('city'),di=load(district);try{await di.decode()}catch(e){if(!di.naturalWidth){delete art[district];busy=false;message('Scene unavailable · try again');return}}
 world.classList.add('depart');head.hidden=true;rail.hidden=true;info.hidden=true;$('hint').classList.remove('on');
 const [sx,sy]=screen(dst,...m.district),ratio=m.districtSpan/m.citySpan;
 const q0=dst.s*ratio;
 const minScale=Math.max(sx/m.city[0],sy/m.city[1],(W-sx)/(2896-m.city[0]),(H-sy)/(1448-m.city[1]));
 const q=Math.max(q0,minScale*1.03);
 const incoming={s:q/ratio,x:m.district[0]-(sx-W/2)*ratio/q,y:m.district[1]-(sy-H/2)*ratio/q};
 const match={s:q,x:m.city[0]-(sx-W/2)/q,y:m.city[1]-(sy-H/2)/q};
 plates.replaceChildren(ci,di);
 const render=t=>{
 const phase=entering?t:1-t,move=smooth(phase/.6),fade=smooth((phase-.51)/.24);
 let camera=mixView(c,match,move),a=(rotation&&!motion?m.rollDegrees:0)*Math.pow(Math.sin(Math.PI*phase),2);
 draw(ci,camera,a);draw(di,mixView(incoming,dst,smooth((phase-.67)/.33)),a);di.style.opacity=fade;ci.style.opacity=1;
 const blur=2.7*Math.sin(Math.PI*fade);ci.style.filter=blur>.03?'blur('+Math.min(3,blur/camera.s)+'px)':'';
 };
 render(0);await tween(1140,render);
 place=next;active=null;prior=null;view=constrain(entering?dst:c);frame=entering?di:ci;plates.replaceChildren(frame);frame.style.opacity=1;frame.style.filter='';ci.style.filter='';world.classList.remove('depart');visible=true;update();busy=false;
 if(entering&&mobile()&&firstVisit){message('Pan to explore · Tap a seal or a name');firstVisit=false}
}
async function glide(to,duration=650){
 busy=true;let start=view;to=constrain(to);
 await tween(duration,t=>{view=mixView(start,to,smooth(t));draw(frame,view);position()});view=to;busy=false;position()
}
function pillarView(p){
 let [x,y]=p.focus;let s=Math.max(base(place)*1.93,Math.min(W*.45/p.hitRect[2],base(place)*2.55));
 const side=H<=540&&W>640;
 if(!side)s=Math.min(base(place)*2.9,Math.max(s,Math.min(285,H*.42)/(887-y)));
 return constrain({s,x:x-(side?(x>887?1:-1)*W*.19/s:0),y:y+(H*.128)/s})
}
async function focusPillar(id){if(busy||!P[id]||P[id].district!==place)return;const p=P[id];if(!active)prior={...view};active=id;visible=true;update();await glide(pillarView(p),715);position();if(!routing)recordHistory()}
async function leavePillar(){if(!active||busy)return;active=null;let to=prior||reset(place);prior=null;update();await glide(to,520)}
async function go(id,pid){if(busy||routing)return;await navigate(id,pid)}
async function navigate(id,pid){if(id!=='city'&&!D[id])return;routing=true;try{if(drawer.open)drawer.close();if(active)await leavePillar();if(place!=='city'&&place!==id)await travel('city');if(place!==id)await travel(id);if(pid&&place===id)await focusPillar(pid)}finally{routing=false;recordHistory()}}
async function back(){if(busy||routing)return;if(active)await leavePillar();else if(place!=='city')await travel('city');else{visible=true;update();await glide(reset('city'),450)}recordHistory()}
async function action(cmd){
 if(busy)return;
 if(cmd.startsWith('go/'))return go(cmd.slice(3));
 if(cmd.startsWith('see/'))return focusPillar(cmd.slice(4));
 if(cmd==='layers'){visible=!visible;update();if(!visible)message('Press L or use the directory to show emblems');return}
 if(cmd==='home'){if(here()&&visible){message('Select a district to enter');return}return back()}
 openDirectory(cmd)
}
function drawRows(){
 const rows=$('rows');rows.replaceChildren();const q=query.value.trim().toLowerCase();
 function add(name,g,tail,f,sub=''){const b=document.createElement('button');b.className=sub;b.innerHTML=icon(g)+'<span>'+name+'</span><b>'+tail+'</b>';b.onclick=f;rows.append(b)}
 function toggle(label,value,cb){const l=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=value;box.onchange=()=>cb(box.checked);l.append(box,document.createTextNode(label));rows.append(l)}
 if(place==='city' && window.FirstFire && window.FirstFireScene && 'replay the first fire'.includes(q)){
   add('Replay The First Fire','M4 10a8.2 8.2 0 1 1 1 6M4 4v6h6M10 8l6 4-6 4Z',motion?'Still':'',()=>{
     drawer.close();
     if(!window.FirstFire.play({city:frame,camera:()=>view,manual:true,reduced:motion}))message('Intro unavailable');
   });
 }
 const utilities=[['Classic deck','home','legacy.html'],['Calendar, deadlines & focus','list','legacy.html#/time'],['Money console','adjust','legacy.html#/money'],['System, backup, privacy & settings','adjust','legacy.html#/system']];
 for(const [name,g,href] of utilities)if(!q||name.toLowerCase().includes(q))add(name,g,'↗',()=>location.assign(href));
 if(!q){if(place!=='city')add('Return to city','home','↗',()=>go('city'));
 add('Recenter view','target','0',async()=>{drawer.close();if(active)await leavePillar();await glide(reset(place))});
 toggle('Show emblems',visible,v=>{visible=v;update()});
 if(drawerMode==='settings'){
 toggle('Show names when space allows',zoomLabels,v=>{zoomLabels=v;position()});
 toggle('Slight camera rotation',rotation,v=>rotation=v);
 toggle('Reduce motion',motion,v=>motion=v);
 add('Fit whole panorama','layers','',async()=>{drawer.close();if(active)await leavePillar();await glide({...reset(place),s:fit(place)})});
 const msg=document.createElement('p');msg.className='copy';msg.textContent='Drag to pan. Pinch or scroll to zoom. Select a district, then a landmark. Escape takes you back. D opens the directory. L toggles emblems. The arrow keys move the view.';rows.append(msg);
 add('Browse the city','list','9 districts',()=>openDirectory('menu'));return;
 }
 add('View settings','adjust','',()=>openDirectory('settings'));
 if(drawerMode==='menu')add('Browse every pillar','list','42',()=>openDirectory('book'));
 }
 let n=0;
 for(let d of atlas.districts){
 const group=d.name.toLowerCase().includes(q),hit=d.pillars.filter(id=>{let p=P[id];return group||[p.name,p.id,p.registryName,p.description,p.landmark].join(' ').toLowerCase().includes(q)});
 if(!hit.length)continue;
 n++;add(d.name,d,d.pillars.length+'  ›',()=>go(d.id),'section');
 if(drawerMode!=='menu'||q)for(let id of hit){let p=P[id];add(p.name,p,p.route?'›':'Planned',()=>go(d.id,id),'sub')}
 }
 if(!n&&!rows.children.length)rows.textContent='No matching places. Try another name.'
}
function openDirectory(kind='menu'){
 if(busy)return;drawerMode=kind;query.value='';query.hidden=kind==='settings';$('heading').textContent=kind==='settings'?'View settings':kind==='menu'?'The nine districts':'Pillar directory';
 drawRows();if(!drawer.open)drawer.showModal();drawer.scrollTop=0;if(kind==='search')query.focus();else $('close').focus()
}
query.oninput=drawRows;$('close').onclick=()=>drawer.close();drawer.addEventListener('click',e=>{if(e.clientX<drawer.getBoundingClientRect().left)drawer.close()});
$('back').onclick=back;$('catalog').onclick=()=>openDirectory('menu');$('labels').onclick=()=>action('layers');
function refocus(x,y,s,orig=view){
 const px=orig.x+(x-W/2)/orig.s,py=orig.y+(y-H/2)/orig.s;
 s=clamp(s,fit(place),Math.max(base(place)*4,2.5));
 paint({s,x:px-(x-W/2)/s,y:py-(y-H/2)/s})
}
function paint(p){view=constrain(p);draw(frame,view);position()}
function hit(x,y){
 const u=view.x+(x-W/2)/view.s,v=view.y+(y-H/2)/view.s;if(!visible)return;
 if(place==='city'){
 let best=null,dist=Infinity;
 for(let d of atlas.districts){
 let [a,b]=d.match.city,[c,f]=d.labelCenter;
 let r=Math.min(Math.hypot((u-a)/(d.match.citySpan*.64+28),(v-b)/100),Math.hypot((u-c)/103,(v-f+26)/43));
 if(r<=1&&r<dist){dist=r;best=d.id}
 }
 if(best)go(best)
 }else if(!active){
 for(let id of D[place].pillars){let [a,b,w,h]=P[id].hitRect;if(u>=a&&u<=a+w&&v>=b&&v<=b+h){focusPillar(id);break}}
 }
}
const pointers=new Map();let pan=null,moved=false,target=null;
function startPan(){
 let p=[...pointers.values()],a=p[0],b=p[1]||a;
 pan={x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),orig:{...view}}
}
world.addEventListener('pointerdown',e=>{
 if(busy||e.button!==0)return;
 const b=e.target.closest('[data-go]');if(!pointers.size){moved=false;target=b?b.dataset.go:null}else moved=true;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});world.setPointerCapture(e.pointerId);startPan();
});
world.addEventListener('pointermove',e=>{
 if(busy||!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 let p=[...pointers.values()],a=p[0],b=p[1]||a,x=(a.x+b.x)/2,y=(a.y+b.y)/2,o=pan.orig;
 if(!moved&&Math.hypot(x-pan.x,y-pan.y)<6)return;moved=true;world.classList.add('drag');
 let s=clamp(pan.d?o.s*Math.hypot(a.x-b.x,a.y-b.y)/pan.d:o.s,fit(place),Math.max(base(place)*4,2.5));
 paint({s,x:o.x+(pan.x-W/2)/o.s-(x-W/2)/s,y:o.y+(pan.y-H/2)/o.s-(y-H/2)/s})
});
function release(e){
 if(!pointers.delete(e.pointerId))return;
 if(pointers.size){startPan();return}
 world.classList.remove('drag');if(!moved&&e.type==='pointerup'&&!busy){if(target)action(target);else hit(e.clientX,e.clientY)}
}
world.addEventListener('pointerup',release);world.addEventListener('pointercancel',release);
world.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('[data-go]');if(b)action(b.dataset.go)}});
world.addEventListener('wheel',e=>{e.preventDefault();if(busy)return;refocus(e.clientX,e.clientY,view.s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)))},{passive:false});
document.addEventListener('keydown',e=>{
 if(drawer.open||busy||e.ctrlKey||e.metaKey||e.altKey)return;
 let k=e.key.toLowerCase();
 if(k==='escape')back();else if(k==='d')openDirectory();else if(k==='/'){e.preventDefault();openDirectory('search')}
 else if(k==='l')action('layers');else if(k==='0')glide(reset(place));else if(k==='+'||k==='='||k==='-')refocus(W/2,H/2,view.s*(k==='-'?.8:1.25));
 else if(k.startsWith('arrow')){e.preventDefault();let h=88/view.s;paint({...view,x:view.x+(k==='arrowright'?h:k==='arrowleft'?-h:0),y:view.y+(k==='arrowdown'?h:k==='arrowup'?-h:0)})}
});
let resizeTimer;function adapt(){if(busy){resizeTimer=setTimeout(adapt,100);return}
 let r=view.s/base(place);W=innerWidth;H=innerHeight;cityView=undefined;prior=undefined;view=active?pillarView(P[active]):constrain({...view,s:base(place)*r});update()}
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(adapt,90)});
frame=load(place);plates.append(frame);view=reset(place);update();
await frame.decode();
document.getElementById('atlas-shell').inert=false;
document.getElementById('atlas-boot').hidden=true;
let routing=false,restoring=false,pendingHistory=null;
const historyState=()=>({prometheusAtlas:1,place,pillar:active});
function recordHistory(){if(restoring||routing)return;const old=history.state,now=historyState();if(old?.prometheusAtlas&&old.place===now.place&&old.pillar===now.pillar)return;history.pushState(now,'')}
const saved=history.state;
history.replaceState({prometheusAtlas:1,place:'city',pillar:null},'');
async function restoreHistory(s){if(busy||routing){pendingHistory=s;return}restoring=true;try{await navigate(s?.prometheusAtlas?s.place:'city',s?.pillar||null)}finally{restoring=false}}
window.addEventListener('popstate',e=>{restoreHistory(e.state)});
setInterval(()=>{if(pendingHistory&&!busy&&!routing){let s=pendingHistory;pendingHistory=null;restoreHistory(s)}},100);
if(saved?.prometheusAtlas&&D[saved.place]){await restoreHistory(saved);history.replaceState(historyState(),'')}
else {
const welcome=()=>{if(mobile()&&place==='city')message('Drag to explore · Tap a district');};
if(!window.FirstFire?.play({city:frame,camera:()=>view,reduced:motion,onExit:welcome}))welcome();
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});


}catch(e){document.getElementById('atlas-status').textContent='City unavailable. Use the classic deck.';console.error('Atlas startup',e)}};
window.addEventListener('pk:lock',start,{once:true});
// The existing lock script emits pk:lock after a successful unlock or when no gate is set.
if(document.readyState==='complete'&&(!localStorage.getItem('prometheus.lock.hash')||sessionStorage.getItem('prometheus.lock.open')==='1'))start();
})();

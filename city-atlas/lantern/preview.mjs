import {mount,profiles,variants} from './light.mjs';

// The isolated art sampler emits immutable public fixtures, never user state.
export function fixture(variant,revision) {
  const phase=variant==='rain'?'dusk':variant==='snow'?'day':variant;
  return Object.freeze({version:1,revision,instantMs:0,zone:'UTC',phase,season:'neutral',
    timeMode:'preview',weather:variant==='rain'||variant==='snow'?variant:'clear',
    source:'artistic',observedAtMs:null,variant,mode:'explore',motionAllowed:true,tier:'high',
    ambience:'quiet',intensity:.84,muted:true,effectIds:Object.freeze(['window','air','precipitation']),
    seedDay:'1970-01-01'});
}

// Only these capabilities cross the scene boundary. The director owns
// its preferences and clock. The sampler uses identical snapshots.
export function readerFacade(reader){
  if(typeof reader?.snapshot!=='function'||typeof reader?.subscribe!=='function')throw TypeError('WorldReader required');
  const copy=s=>Object.freeze({version:s?.version,variant:s?.variant,phase:s?.phase,
    mode:s?.mode,tier:s?.tier,ambience:s?.ambience,motionAllowed:s?.motionAllowed,
    intensity:s?.intensity,effectIds:Object.freeze(variantsOf(s))});
  function variantsOf(s){
    return profiles.city.allowedEffects.filter(id=>Array.isArray(s?.effectIds)&&s.effectIds.includes(id));
  }
  return Object.freeze({snapshot:()=>copy(reader.snapshot()),
    subscribe:fn=>reader.subscribe(s=>fn(copy(s)))});
}
export function preview({root,readView,home,openApp,initial,emblem,reader}){
  const el=(tag,cls,parent)=>{
    const node=document.createElement(tag);node.className=cls;parent.append(node);return node;
  };
  const css=el('style','hl-style',document.head);
  css.textContent=''+
    '#hl-field,#hl-field *{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}'+
    '#hl-field .hl-multiply{mix-blend-mode:multiply}#hl-field canvas{mix-blend-mode:screen}'+
    '#hl-field .hl-wind{height:200%;bottom:auto}'+
    '.hl-strip{position:fixed;display:flex;gap:6px;z-index:3;right:max(14px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));font:13px system-ui}'+
    '.hl-strip[hidden],.hl-home[hidden],body:has(.depart) .hl-home,body:has(.depart) .hl-strip{display:none}'+
    '.hl-home,.hl-strip button,.hl-strip select{display:inline-flex;align-items:center;justify-content:center;min-height:48px;min-width:48px;gap:9px;border:1px solid #deb97580;border-radius:24px;background:#0b111bf2;color:#ffe6ae;padding:1px 16px;box-shadow:0 3px 15px #10070b44;font:13px system-ui}'+
    '.hl-strip select{padding-right:9px}.hl-home svg,.hl-strip svg{width:18px;height:18px}'+
    '.hl-home{position:fixed;z-index:3;transform:translate(-50%,0);white-space:nowrap;letter-spacing:.04em}'+
    '.hl-home:after{content:"";background:linear-gradient(#ffda89,transparent);height:22px;width:1px;position:absolute;left:50%;top:100%}'+
    '.hl-home:is(:hover,:focus-visible),.hl-strip :focus-visible{outline:2px solid #ffde95;outline-offset:2px}'+
    'body.inside .hl-strip{bottom:max(88px,calc(env(safe-area-inset-bottom) + 76px))}'+
    '@media(max-width:720px){.hl-strip{bottom:max(56px,calc(54px + env(safe-area-inset-bottom)));right:10px}.hl-strip button,.hl-strip select{font-size:12px;padding:2px 12px}}'+
    'body:has(.hl-strip:not([hidden])) #hint{bottom:calc(122px + env(safe-area-inset-bottom));width:max-content;max-width:calc(100vw - 34px);text-align:center;white-space:normal}'+
    'body.inside:has(.hl-strip:not([hidden])) #hint{bottom:calc(154px + env(safe-area-inset-bottom))}'+
    '@media(max-height:520px){body:has(.hl-strip:not([hidden])) #hint,body.inside:has(.hl-strip:not([hidden])) #hint{bottom:calc(90px + env(safe-area-inset-bottom))}}'+
    '@media(max-height:520px){.hl-strip,body.inside .hl-strip{top:64px;bottom:auto;right:8px}}'+
    'body:has(#first-fire) .hl-strip,body:has(#first-fire) .hl-home{display:none}'+
    '.depart #hl-field .hl-windows{visibility:hidden}'+
    'body:has(#first-fire) #hl-field>*{opacity:0!important;transition:none}'+
    '@media(prefers-reduced-motion:no-preference){body:not(:has(#first-fire)) #hl-field[data-motion=on]>*{transition:opacity .72s ease-in-out}}';
  const shell=root.parentElement,field=document.createElement('div');
  field.id='hl-field';field.setAttribute('aria-hidden','true');root.insertBefore(field,document.getElementById('glass'));
  const grade=el('div','hl-multiply',field);
  el('div','hl-old',grade);el('div','hl-now',grade);
  const light=el('canvas','hl-windows',field),wet=el('canvas','hl-wind',field);
  const strip=el('div','hl-strip',shell),marker=el('button','hl-home',shell);
  const shortcut=el('button','hl-shortcut',strip),select=el('select','hl-grading',strip);
  marker.type=shortcut.type='button';marker.hidden=strip.hidden=true;
  select.hidden=!!reader;select.setAttribute('aria-label','Artistic lighting preview');
  for(const id of variants)select.add(new Option('Art · '+id,id));
  select.value=variants.includes(initial)?initial:'dusk';
  const markup=emblem+'<span>Home · Hearth</span>';marker.innerHTML=markup;
  function navigate(){if(readView().id==='hearth')openApp();else home();}
  shortcut.onclick=marker.onclick=navigate;
  select.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();};
  let state=fixture(select.value,0),pending,active,life,current,revision=0;
  const watching=new Set();
  const world=readerFacade(reader??{snapshot:()=>state,subscribe(fn){
    watching.add(fn);fn(state);return ()=>watching.delete(fn);
  }});
  if(!reader)select.onchange=()=>{
    clearTimeout(pending);
    pending=setTimeout(()=>{
      state=fixture(select.value,++revision);
      for(const fn of watching){try{fn(state);}catch{field.hidden=true;locateHome(null);}}
    },250);
  };
  function locateHome(pos){
    const {id,w,h,show}=readView();
    const [x,y,,height]=pos||[];
    const top=y-73-Math.min(67,height*.37);
    // Do not cover the city district target, head controls or rail.
    const on=pos&&x>92&&x<w-92&&top>80&&top<h-222&&show&&
      !(id==='city'&&w/h<1.5)&&!(id==='city'&&readView().view.s<.86);
    marker.hidden=!on;
    if(on){marker.style.left=x+'px';marker.style.top=top+'px';}
    shortcut.hidden=!!on&&id!=='hearth';
    shortcut.style.display=shortcut.hidden?'none':'inline-flex';
    if(shortcut.dataset.scene!==id){
      shortcut.dataset.scene=id;
      shortcut.innerHTML=id==='hearth'?emblem+'<span>Open Hearth ↗</span>':markup;
    }
    if(pos){light.dataset.x=x;light.dataset.y=y;}
  }
  function project(){
    const {id,show}=readView(),profile=profiles[id];
    strip.hidden=!profile||!show;
    if(!show)marker.hidden=true;
    if(!profile){marker.hidden=true;field.hidden=true;current=null;life?.abort();active=null;return;}
    if(profile!==current){
      life?.abort();active=null;current=profile;
      const controller=life=new AbortController();
      mount(field,{profile,world,signal:controller.signal,audioFocus:null,
        assets:{glass:grade,layer:light,weather:wet,readView,locateHome}})
        .then(scene=>{if(!controller.signal.aborted){active=scene;visibility();}})
        .catch(()=>{field.hidden=true;locateHome(null);});
    }else active?.project();
  }
  function visibility(){if(document.hidden||document.getElementById('first-fire'))active?.pause();else active?.resume();}
  document.addEventListener('visibilitychange',visibility);
  // The field may be occluded by the arrival for 18 seconds.
  const observer=new MutationObserver(visibility);
  observer.observe(document.body,{childList:true});
  function dispose(){
    clearTimeout(pending);observer.disconnect();life?.abort();document.removeEventListener('visibilitychange',visibility);
    for(const e of [field,css,strip,marker])e.remove();
  }
  project();
  return Object.freeze({project,dispose});
}

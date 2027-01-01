/* Prometheus on public GitHub Pages. This is a browser privacy screen, not
   server authorization or encryption of the repository or the local stores.
   No owner password, unwrapped signing key or guest URL ships in this file. */
(() => {
  'use strict';
  const identity = {"salt":"lo608hi-ojEk_u4qoTQv8g","iv":"A-xjEtC0-RjAVHOr","pub":"BLrf-WQYEuQiSfliLcrPLlF-CTSX6bVxAndgVCLIwkkhxj5xO_sPQmqZznS4RAiMbuB1gwuKgNBo9OKoopFlKAY","sealed":"psT_pO_LjUNXLkbqGm1dpv45WIL7zQ1e0TAZ6wu7jhkGeaIS-ttxkcrrt6a-6mUC-R5A98kPBnC53Y707_LsAPldzp_eFlmcYlEpoV3dDT94xOL0OyiIR5b6YD5xX9ZoG0nwWwF36KiDeSYZl6HTqPiHS6jn1sayfk0WgMbxZ5l4nStv0lzxWDev75AASjvRLlMyvI7xX60hXA"};
  const root = new URL('../',document.currentScript.src);
  const path = location.pathname.slice(root.pathname.length).replace(/index\.html$/,'');
  const cover = document.getElementById('hub-curtain');
  // Unpublished source checkouts keep their original local-only passcode.
  // The deployed tree and the local /prometheus-hub/ integration test use
  // this same gate. No query, fragment or automation flag grants access.
  if (root.pathname==='/' && location.protocol==='http:' &&
      ['localhost','127.0.0.1','[::1]','prometheus.test'].includes(location.hostname)) {
    cover.remove();
    return;
  }
  const week = 7*24*60*60*1000;
  const prefix = 'ph.entry.v1.'+root.pathname+'.';
  const paths = {fort:'pillars/mythos/fort/',kin:'pillars/kin/'};
  const scope = path===paths.fort?'fort':
    [paths.kin,paths.kin+'album/',paths.kin+'tree/'].includes(path)?'kin':null;
  addEventListener('hashchange',()=>{if(location.hash.startsWith('#invite='))location.reload();});
  const command = location.hash.startsWith('#invite=');
  const invite = command ? location.hash.slice(8) : null;
  const encoder = new TextEncoder();
  const encode = bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const decode = text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const signer = {name:'ECDSA',namedCurve:'P-256'};
  const algorithm = {name:'ECDSA',hash:'SHA-256'};
  const message = (role,issued)=>encoder.encode(JSON.stringify(['prometheus-hub-v1',root.href,role,issued]));
  const forOwner = issued=>Number.isSafeInteger(issued)&&issued>0&&issued<=Date.now()&&Date.now()-issued<week;
  const proof = value=>typeof value==='string'&&/^[\w-]{86}$/.test(value);
  async function verify(role,issued,signature) {
    if(!proof(signature))return false;
    const key=await crypto.subtle.importKey('raw',decode(identity.pub),signer,false,['verify']);
    return crypto.subtle.verify(algorithm,key,decode(signature),message(role,issued));
  }
  async function unlock(password){
    const source=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
    const aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt:decode(identity.salt),iterations:600000,hash:'SHA-256'},
      source,{name:'AES-GCM',length:256},false,['unwrapKey']);
    const key=await crypto.subtle.unwrapKey('pkcs8',decode(identity.sealed),aes,
      {name:'AES-GCM',iv:decode(identity.iv)},signer,false,['sign']);
    const sign=async (role,issued=0)=>encode(await crypto.subtle.sign(algorithm,key,message(role,issued)));
    const issued=Date.now();
    const pass={issued,signature:await sign('owner',issued),kin:await sign('kin'),fort:await sign('fort')};
    if(!await verify('owner',issued,pass.signature))throw Error('Invalid enrollment');
    return pass;
  }

  let local,tab;
  try{local=window.localStorage;tab=window.sessionStorage;}catch{}
  const get=(storage,key)=>{try{return storage.getItem(prefix+key);}catch{return null;}};
  const drop=(storage,key)=>{try{storage.removeItem(prefix+key);}catch{}};
  function keep(storage,key,value){
    storage.setItem(prefix+key,value);
    if(get(storage,key)!==value)throw Error('Storage unavailable');
  }
  const ownerText=get(local,'owner');
  let owner;
  try{owner=JSON.parse(ownerText);}catch{}
  const signedIn=forOwner(owner?.issued)&&proof(owner?.signature);
  const guestTab=get(tab,'guest')==='1';
  const role=!guestTab&&signedIn?'owner':scope;
  const ticket=role==='owner'?owner.signature:scope&&get(local,scope);
  const issued=role==='owner'?owner.issued:0;
  const ready=fn=>document.addEventListener('DOMContentLoaded',fn,{once:true});
  const abs=path=>new URL(path,root).href;
  function reload(quiet=true){
    cover.remove();
    document.documentElement.style.setProperty('display','none','important');
    if(quiet)try{keep(tab,'quiet',location.href);}catch{}
    location.reload();
  }
  // Do not parse the application as a live document when a visitor has no
  // pass. An inert template also suppresses inline handlers and module boot.
  if(command||!role||!proof(ticket)||!crypto.subtle){
    if(command)history.replaceState(null,'',location.pathname+location.search);
    document.write('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Prometheus</title><body><main id="pk-lock"></main><template id="closed-hub">');
    ready(()=>{
      document.getElementById('closed-hub')?.remove();
      const script=document.createElement('script');
      script.src=abs('deck/entrance.js');
      script.onload=()=>window.showEntrance({root,path,invite,scope,verify,unlock,enter,quiet:takeQuiet()});
      script.onerror=()=>{document.getElementById('pk-lock').textContent='Prometheus is locked. Reconnect and reload to try again.';};
      document.head.append(script);
      cover.remove();
    });
    return;
  }

  function takeQuiet(){
    const quiet=get(tab,'quiet')===location.href;
    drop(tab,'quiet');
    return quiet;
  }
  function enter(kind,value){
    if(kind==='owner'){
      keep(local,'owner',JSON.stringify(value));
      drop(tab,'guest');
    }else{
      keep(tab,'guest','1');
      keep(local,kind,value);
    }
    reload();
  }

  function closeAll(){
    drop(local,'owner');drop(local,'kin');drop(local,'fort');drop(tab,'guest');
    reload();
  }
  function share(kind){
    if(role!=='owner'||!Object.hasOwn(paths,kind)||!forOwner(issued)||get(local,'owner')!==ownerText)return null;
    return abs(paths[kind])+'#invite='+owner[kind];
  }
  function check(){
    if(role==='owner' ? !forOwner(issued)||get(local,'owner')!==ownerText :
        get(local,role)!==ticket){reload();return false;}
    return true;
  }
  if(role==='owner'){
    // A user-adjusted clock or a suspended tab must not extend the deadline.
    function expire(){
      if(check())setTimeout(expire,Math.max(1,Math.min(60000,issued+week-Date.now()+1)));
    }
    expire();
  } else {
    // Bind guest stores before any application code reads them, including
    // Kin's household planner, the shared kit and the Fort's save system.
    // This is namespacing, not an origin boundary.
    const ns='ph.visit.'+role+'.';
    function partition(storage){
      const keys=()=>Object.keys(storage).filter(k=>k.startsWith(ns));
      return Object.freeze({
        get length(){return keys().length;},
        key:i=>keys()[i]?.slice(ns.length)??null,
        getItem:k=>storage.getItem(ns+k),
        setItem:(k,v)=>storage.setItem(ns+k,v),
        removeItem:k=>storage.removeItem(ns+k),
        clear:()=>keys().forEach(k=>storage.removeItem(k))
      });
    }
    try{
      Object.defineProperty(window,'localStorage',{value:partition(local)});
      Object.defineProperty(window,'sessionStorage',{value:partition(tab)});
    }catch{
      drop(local,role);reload();return;
    }
    addEventListener('storage',event=>{
      check();
      if(!event.key?.startsWith(ns))event.stopImmediatePropagation();
    },true);
    ready(()=>{
      if(role==='fort'){
        document.querySelectorAll('a[href="../"]').forEach(a=>a.remove());
        const manifest=document.querySelector('link[rel="manifest"]');
        if(manifest)manifest.href=abs(paths.fort+'guest.webmanifest');
        if('serviceWorker' in navigator)navigator.serviceWorker.register(abs('sw.js'),{scope:abs(paths.fort)}).catch(()=>{});
      }
      if(role==='kin'){
        document.querySelectorAll('header.bar a.back, .foot a[href*="github.com"]').forEach(a=>a.remove());
        const title=document.querySelector('header.bar .name');
        if(title)title.textContent='Kin · Guest';
      }
    });
  }
  addEventListener('pageshow',check);
  addEventListener('focus',check);
  addEventListener('storage',check);
  document.addEventListener('visibilitychange',check);
  const justEntered=takeQuiet();
  window.HubAccess=Object.freeze({role,share,lock:closeAll,justEntered});
  // A stale, edited or incorrectly scoped ticket never lifts the curtain.
  verify(role,issued,ticket).catch(()=>false).then(ok=>{
    if(!ok){if(get(local,role)===(role==='owner'?ownerText:ticket))drop(local,role);reload();return;}
    if(check())cover.remove();
  });
})();

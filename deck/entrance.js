'use strict';
/* Only runs in the closed document. Film, still, skip and media failure
   all finish at the same password prompt. No pillar or atlas boot here. */
window.showEntrance=async function({root,path,invite,scope,verify,unlock,enter,quiet}){
  const page=document.getElementById('pk-lock');
  const url=file=>new URL(file,root).href;
  function asset(file){
    const css=file.endsWith('.css');
    const node=document.createElement(css?'link':'script');
    if(css){node.rel='stylesheet';node.href=url(file);}else node.src=url(file);
    return new Promise((ok,no)=>{node.onload=ok;node.onerror=no;document.head.append(node);});
  }
  const theme=asset('deck/entrance.css').catch(()=>{});
  page.innerHTML='<p class="opening" role="status">Prometheus</p>';
  let error='';
  if(!window.crypto?.subtle)error='Open the secure HTTPS address in your browser to unlock.';
  else if(invite!==null){
    if(scope && await verify(scope,0,invite).catch(()=>false)){
      try{enter(scope,invite);return;}
      catch{error='Allow site storage to save your guest access on this device.';}
    }else error='This invitation does not open this page. Ask for a new link.';
  }
  await theme;
  page.innerHTML=`<div id="entry-city"></div>
    <form id="entry-form" hidden>
      <div class="entry-mark"><img src="${url('city-atlas/first-fire/bronze.webp')}" alt=""></div>
      <h1>Prometheus</h1>
      <label for="pk-lock-in">Hub password</label>
      <div class="entry-field">
        <input type="password" id="pk-lock-in" autocomplete="current-password" required autocapitalize="off" spellcheck="false" aria-describedby="pk-lock-err">
        <button type="button" id="entry-reveal" aria-controls="pk-lock-in" aria-pressed="false">Show</button>
      </div>
      <div role="alert" id="pk-lock-err"></div>
      <button type="submit" id="pk-lock-go">Unlock</button>
      <p>Stay unlocked for 7 days in this browser.</p>
    </form>`;
  const form=document.getElementById('entry-form'),input=document.getElementById('pk-lock-in');
  const reveal=document.getElementById('entry-reveal'),submit=document.getElementById('pk-lock-go');
  const notice=document.getElementById('pk-lock-err');
  notice.textContent=error;
  reveal.onclick=()=>{
    const show=input.type==='password';
    input.type=show?'text':'password';reveal.textContent=show?'Hide':'Show';
    reveal.setAttribute('aria-pressed',String(show));input.focus();
  };
  // No named controls, even if a browser submits without JavaScript.
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled||!input.value)return;
    submit.disabled=true;submit.textContent='Unlocking…';notice.textContent='';
    let accepted=false;
    try{
      const result=unlock(input.value);
      input.value='';input.type='password';reveal.textContent='Show';reveal.setAttribute('aria-pressed','false');
      const pass=await result;
      accepted=true;
      enter('owner',pass);
    }catch{
      notice.textContent=accepted?'Allow site storage, then try again.':
        !window.crypto?.subtle?'A secure browser connection is required.':'Incorrect password. Try again.';
      input.focus();submit.disabled=false;submit.textContent='Unlock';
    }
  };
  function prompt(){
    form.hidden=false;
    page.classList.add('waiting');
    if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  }
  const params=new URLSearchParams(location.search);
  if(path||quiet||error||location.hash||params.has('place')||params.get('arrival')==='skip'||
      matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData)return prompt();
  let timer;
  try{
    const intro='city-atlas/first-fire/';
    const city=new Image();city.src=url('city-atlas/scenes/city.jpg');
    const load=Promise.all([asset(intro+'arrival.css'),asset('city-atlas/camera.js'),
      asset(intro+'scene.js'),asset(intro+'arrival.js'),city.decode()]);
    await Promise.race([load,new Promise((_,no)=>{timer=setTimeout(no,4500);})]);
    window.FirstFire.prepare(history.state);
    if(!window.FirstFire.play({city,camera:()=>({x:1448,y:724,s:AtlasCamera.cover(2896,1448,innerWidth,innerHeight)}),onExit:prompt}))prompt();
  }catch{prompt();}finally{clearTimeout(timer);}
};

/* The First Fire · plays on every fresh open, opt-in sound and no history entries. */
(() => {
  'use strict';
  const src = 'city-atlas/first-fire/';
  const seenKey = 'prometheus.atlas.firstFire.v2';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ask = new URLSearchParams(location.search).get('arrival');
  const bundle = window.FirstFireBundle || {};
  const read = key => { try { return localStorage.getItem(key)==='1'; } catch { return false; } };
  const rememberSeen = () => { try { localStorage.setItem(seenKey,'1'); } catch {} };
  let active = null, initial;
  // Joseph, 18 Dec 2026: First Fire plays on every fresh open of the hub, not
  // once per device. It is not replayed when the page is reached from inside
  // the app (back from a pillar or room, or a link from another page on this
  // site). Automated review browsers keep the old once-per-device bit so the
  // proofs that pre-set it still land on the city directly.
  const automated = !!navigator.webdriver;
  function returning() {
    try { if (performance.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward') return true; } catch {}
    try { if (document.referrer && new URL(document.referrer).origin === location.origin) return true; } catch {}
    return false;
  }
  function shouldPlay(state) {
    if (window.__prometheusLegacyRoute || location.hash || ask==='skip' || motion.matches) return false;
    if (state?.prometheusAtlas && state.place !== 'city') return false;
    if (navigator.connection?.saveData) return false;
    if (ask==='play') return true;
    return automated ? !read(seenKey) : !returning();
  }
  function artwork(still=false) {
    const layers=['bronze','gate','glints','title'];
    if (!still) layers.push('origin','titan','world','opal','arcade');
    return Promise.all(layers.map(async name => {
      const image = new Image();
      image.decoding = 'async';image.fetchPriority='low';
      image.src = bundle[name] || src+name+'.webp';
      await image.decode();
      return [name,image];
    })).then(Object.fromEntries).catch(()=>null);
  }
  // Called only by the existing atlas unlock path. Start transfers alongside the city.
  function prepare(state) {
    // An explicit skip is a completed choice: remember it so returning from
    // an app (plain URL) does not replay the ceremony (D2).
    if (ask==='skip') rememberSeen();
    if (shouldPlay(state) && window.FirstFireScene) initial = artwork();
  }
  const svg = paths => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
  function play({city,camera,manual=false,reduced=false,onExit=()=>{}}) {
    if (active || !window.FirstFireScene || !city?.naturalWidth || document.hidden ||
        (!manual && (reduced || !shouldPlay(history.state)))) {
      initial=null;
      return false;
    }
    const dialog=document.createElement('dialog');
    if (!dialog.showModal) return false;
    const still = reduced || motion.matches || !!navigator.connection?.saveData;
    dialog.id='first-fire';
    dialog.setAttribute('aria-label','Prometheus · The First Fire');
    dialog.innerHTML = '<canvas aria-hidden="true"></canvas><span class="ff-wick" aria-hidden="true"></span>'+
      '<button type="button" autofocus class="ff-leave">'+(still?'Enter city':'Skip')+
      svg('<path d="M3 12h17m-6-6 6 6-6 6"/>')+'</button>'+
      '<button type="button" class="ff-audio" aria-pressed="false" hidden aria-label="Intro sound" title="Intro sound">'+
      svg('<path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="wave-mark" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="muted-mark" d="m16 10 5 5m0-5-5 5"/>')+'</button>';
    const canvas=dialog.querySelector('canvas'), leave=dialog.querySelector('.ff-leave');
    const voice=dialog.querySelector('.ff-audio');
    const life=new AbortController();
    const watch=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{capture,signal:life.signal});
    let raf, timeout, renderer, track, start, last, slow=0, factor=1, done=false;
    function finish(remember=true) {
      if(done) return;
      done=true;
      active=null;
      clearTimeout(timeout); cancelAnimationFrame(raf);
      life.abort();
      releaseAudio();
      if(dialog.open) dialog.close();
      dialog.remove();
      canvas.width=canvas.height=1;
      renderer?.dispose();
      if(remember) rememberSeen();
      document.getElementById('world')?.focus({preventScroll:true});
      onExit();
    }
    // No audio context, worker or preference until an explicit tap. On a
    // slow device the worker can finish late. Always start on picture time.
    let synth,ac,master,buffer,playing=false,serial=0;
    function releaseAudio(){
      serial++;
      synth?.terminate();synth=null;
      if(ac) {
        try{track?.stop();}catch{}
        ac.close().catch(()=>{});
      }
      track=ac=master=buffer=null;
    }
    function unavailable(){
      releaseAudio();playing=false;voice.hidden=true;voice.setAttribute('aria-pressed','false');
    }
    function rescore(){
      if(done||!playing||!ac||!buffer||start==null||track||ac.state!=='running')return;
      const offset=Math.max(0,(performance.now()-start)/1000);
      if(offset>=buffer.duration)return;
      track=ac.createBufferSource();track.buffer=buffer;
      track.connect(master);
      master.gain.setValueAtTime(0,ac.currentTime);
      master.gain.linearRampToValueAtTime(1,ac.currentTime+.028);
      track.start(0,offset);
    }
    function toggle(){
      playing=!playing;
      const generation=++serial;
      voice.setAttribute('aria-pressed',String(playing));
      try{
        if(!playing){
          if(track){track.stop();track.disconnect();track=null;}
          if(ac)ac.suspend().catch(()=>{});
          return;
        }
        if(!ac){
          ac=new AudioContext();
          master=ac.createGain();master.connect(ac.destination);
          synth=new Worker(bundle.synth || src+'score.js');
          synth.onerror=unavailable;
          synth.onmessage=({data})=>{
            if(done||!ac)return;
            try{
              buffer=ac.createBuffer(2,data.mix[0].length,data.rate);
              for(let c=0;c<2;c++)buffer.copyToChannel(data.mix[c],c);
              synth.terminate();synth=null;rescore();
            }catch{unavailable();}
          };
          synth.postMessage('play');
        }
        ac.resume().then(()=>{if(generation===serial)rescore();}).catch(()=>{if(generation===serial)unavailable();});
      }catch{unavailable();}
    }
    function resize() {
      const w=Math.max(1,innerWidth), h=Math.max(1,innerHeight);
      // At most ~5.3 MP on wide screens or 2.4 MP on small touch screens.
      const budget=w<760?2400000:5300000;
      const ratio=Math.min(3,devicePixelRatio||1,Math.sqrt(budget/w/h),4416/Math.max(w,h))*factor;
      const x=Math.round(w*ratio),y=Math.round(h*ratio);
      if (canvas.width!==x || canvas.height!==y) {canvas.width=x;canvas.height=y;}
    }
    function tick(now) {
      if(done) return;
      try {
        if(start==null) {start=now;last=now;rescore();}
        const t=still ? window.FirstFireScene.still : Math.max(0,(now-start)/1000);
        if(t>=window.FirstFireScene.duration) return finish();
        if(now-last>40) slow++; else slow=Math.max(0,slow-1);
        if(slow>=8 && !still && t<15.6) {
          const floor=innerWidth>2400?.44:.60;
          factor=Math.max(floor,factor*.80);slow=0;
        }
        // Reacquire full backing resolution on the settled city, before fade.
        if(t>=16.87)factor=1;
        last=now;
        resize();
        canvas.style.opacity=String(renderer.paint(t,{...camera(),cssW:Math.max(1,canvas.clientWidth||innerWidth),cssH:Math.max(1,canvas.clientHeight||innerHeight)}));
        dialog.dataset.phase=still?'still':'playing';
        if (!still) raf=requestAnimationFrame(tick);
      } catch { finish(false); }
    }
    active=finish;
    try {
      document.body.append(dialog);
      dialog.showModal();
      watch(leave,'click',()=>finish());
      watch(dialog,'cancel',e=>{e.preventDefault();finish();});
      watch(document,'keydown',e=>{
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        e.stopImmediatePropagation();
        if(e.key==='Escape' || (e.key===' ' && e.target!==voice)){
          e.preventDefault(); finish();
        }
      },true);
      watch(window,'popstate',()=>finish());
      watch(window,'pagehide',()=>finish());
      watch(document,'visibilitychange',()=>{if(document.hidden)finish();});
      watch(motion,'change',e=>{if(e.matches)finish();});
      watch(window,'resize',()=>{if(still&&renderer)tick(performance.now());});
      timeout=setTimeout(()=>finish(false),4600);
      const ready=initial || artwork(still); initial=null;
      ready.then(assets=>{
        if(done) return;
        if(!assets) return finish(false);
        renderer=window.FirstFireScene.create(canvas,{...assets,city});
        clearTimeout(timeout);
        if(!still) {
          timeout=setTimeout(()=>finish(false),(window.FirstFireScene.duration+4)*1000);
          if (typeof AudioContext!=='undefined' && typeof Worker!=='undefined') {
            voice.hidden=false;watch(voice,'click',toggle);
          }
        }
        raf=requestAnimationFrame(tick);
      }).catch(()=>finish(false));
      return true;
    } catch {finish(false);return false;}
  }
  window.FirstFire={prepare,play,get active(){return !!active;}};
})();

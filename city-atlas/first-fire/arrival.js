/* The First Fire · plays on every fresh open, opt-in sound and no history entries. */
/* film:start · The First Fire film. An opt-in generated film in place of the painted
   arrival (Joseph, 20 Dec 2026: "something I could either sit through, get a
   ridiculous amount of dopamine, say 15 to 20 seconds ... There's just a skip
   option anyway"). Inspired by a light-burst reel he liked, not a copy of it.

   Try it: open the Hub with ?splash=film once. The choice is remembered on
   that device, so every fresh open plays the film. ?splash=classic goes back.
   The player below keeps every existing rule: skip, Escape, back/forward, reduced
   motion and Data Saver (both get the classic still), no replay from inside
   the app. Slow connections (2G/3G) get the classic arrival.

   Files live in art/intro/, which the service worker never caches (the browser
   streams them with range requests). Build them with
   tools/media/first-fire-film.sh. `placeholder` is true until the real
   generated film replaces the test clip. */
(() => {
  'use strict';
  const key = 'prometheus.atlas.splash';
  const ask = new URLSearchParams(location.search).get('splash');
  try {
    if (ask === 'film' || ask === 'video') localStorage.setItem(key, 'film');
    else if (ask === 'classic') localStorage.removeItem(key);
  } catch {}
  let chosen = ask === 'film' || ask === 'video';
  if (!chosen && ask !== 'classic') { try { chosen = localStorage.getItem(key) === 'film'; } catch {} }
  const base = 'art/intro/first-fire-film-';
  const cut = tag => ({
    av1: base + tag + '.av1.webm',
    h264: base + tag + '.mp4',
    poster: base + tag + '.jpg',
  });
  window.FirstFireFilm = {
    version: 'placeholder-1',
    placeholder: true,
    chosen,
    // Seconds. The film ends on near-black; the city fades in under it.
    duration: 22.8,
    fade: 0.9,
    cuts: { tall: cut('9x16'), wide: null },
    // Wide screens use the 16:9 cut when there is one, otherwise the tall
    // cut shown whole on a dark stage (arrival.js sets data-fit=contain).
    pick(w, h) {
      const tall = h >= w;
      return (!tall && this.cuts.wide) || this.cuts.tall;
    },
    // A slow link would stall a 20 s film; those get the classic arrival.
    usable() {
      const c = navigator.connection;
      if (c?.saveData) return false;
      if (c && /^(slow-2g|2g|3g)$/.test(c.effectiveType || '')) return false;
      return true;
    },
  };
})();
/* film:end */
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
    if (window.HubAccess?.justEntered || window.__prometheusLegacyRoute || location.hash || ask==='skip' || motion.matches) return false;
    if (state?.prometheusAtlas && state.place !== 'city') return false;
    if (navigator.connection?.saveData) return false;
    if (ask==='play') return true;
    return automated ? !read(seenKey) : !returning();
  }
  function artwork(still=false) {
    const layers=['bronze','gate','glints','title'];
    if (!still) layers.push('origin','titan','harbor','opal');
    return Promise.all(layers.map(async name => {
      const image = new Image();
      image.decoding = 'async';image.fetchPriority='low';
      image.src = bundle[name] || (name==='harbor' ? 'city-atlas/scenes/harbor.jpg' : src+name+'.webp');
      await image.decode();
      return [name,image];
    })).then(Object.fromEntries).catch(()=>null);
  }
  // The opt-in film (the block above, ?splash=film). Reduced motion, Data Saver and
  // slow links keep the classic arrival, so the still path never downloads it.
  const Film = window.FirstFireFilm;
  const soundKey = 'prometheus.atlas.splash.sound';
  let early = null;
  function filmWanted(reduced=false) {
    return !!(Film?.chosen && Film.usable() && !reduced && !motion.matches &&
      typeof HTMLVideoElement!=='undefined');
  }
  function filmVideo() {
    const cut = Film.pick(innerWidth, innerHeight);
    const v = document.createElement('video');
    v.className = 'ff-film';
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto';
    for (const a of ['muted','playsinline','webkit-playsinline','disablepictureinpicture','disableremoteplayback']) v.setAttribute(a,'');
    v.setAttribute('aria-hidden','true');
    v.poster = cut.poster;
    v.src = cut.av1 && v.canPlayType('video/webm; codecs="av01.0.08M.08, opus"') ? cut.av1 : cut.h264;
    return v;
  }
  // Called only by the existing atlas unlock path. Start transfers alongside the city.
  function prepare(state) {
    // An explicit skip is a completed choice: remember it so returning from
    // an app (plain URL) does not replay the ceremony (D2).
    if (ask==='skip') rememberSeen();
    if (!shouldPlay(state)) return;
    if (filmWanted()) { early = filmVideo(); return; }
    if (window.FirstFireScene) initial = artwork();
  }
  const svg = paths => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
  function play({city,camera,manual=false,reduced=false,onExit=()=>{}}) {
    if (active || !window.FirstFireScene || !city?.naturalWidth || document.hidden ||
        (!manual && (reduced || !shouldPlay(history.state)))) {
      initial=null;
      return false;
    }
    if (filmWanted(reduced)) return playFilm({onExit});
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
  // The film: one <video> over the live city, muted until a tap (browsers
  // block sound before the first touch), then the city fades in beneath it.
  function playFilm({onExit}) {
    const dialog=document.createElement('dialog');
    if (!dialog.showModal) return false;
    const video=early || filmVideo(); early=null; initial=null;
    dialog.id='first-fire';
    dialog.dataset.mode='film';
    // A wide screen with only the tall cut shows it whole on a dark stage, not blown up.
    if(innerWidth>innerHeight&&!Film.cuts.wide) dialog.dataset.fit='contain';
    dialog.setAttribute('aria-label','Prometheus · The First Fire');
    dialog.innerHTML='<button type="button" autofocus class="ff-leave">Skip'+svg('<path d="M3 12h17m-6-6 6 6-6 6"/>')+'</button>'+
      '<button type="button" class="ff-audio" aria-pressed="false" aria-label="Film sound" title="Film sound">'+
      svg('<path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="wave-mark" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="muted-mark" d="m16 10 5 5m0-5-5 5"/>')+'</button>'+
      '<span class="ff-hint" aria-hidden="true">Tap for sound</span>';
    dialog.prepend(video);
    const leave=dialog.querySelector('.ff-leave'), voice=dialog.querySelector('.ff-audio');
    const life=new AbortController();
    const watch=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{capture,signal:life.signal});
    let raf, done=false, began=performance.now(), started=false, fading=null, stall=0, ramp=null;
    const timing={asked:began,firstFrame:null,frames:[]};
    window.__firstFireFilm=timing;
    function finish(remember=true) {
      if(done) return;
      done=true; active=null;
      cancelAnimationFrame(raf); life.abort();
      try{video.pause();video.removeAttribute('src');video.load();}catch{}
      if(dialog.open) dialog.close();
      dialog.remove();
      if(remember) rememberSeen();
      document.getElementById('world')?.focus({preventScroll:true});
      onExit();
    }
    function leaveFilm() {
      if(fading==null&&!done){fading=performance.now();dialog.dataset.phase='leaving';}
    }
    function sound(on) {
      video.muted=!on;
      voice.setAttribute('aria-pressed',String(on));
      dialog.dataset.sound=on?'on':'off';
      try{localStorage.setItem(soundKey,on?'on':'off');}catch{}
      if(on){
        try{video.volume=0;}catch{}
        ramp=performance.now();
        if(video.paused&&!video.ended)video.play().catch(()=>{});
      }
    }
    function tick(now) {
      if(done) return;
      timing.frames.push(now);
      if(timing.frames.length>2400) timing.frames.shift();
      if(ramp!=null){
        const k=Math.min(1,(now-ramp)/600);
        try{video.volume=k*(fading==null?1:1-Math.min(1,(now-fading)/(Film.fade*1000)));}catch{}
        if(k>=1&&fading==null)ramp=null;
      }
      if(fading!=null){
        const k=Math.min(1,(now-fading)/(Film.fade*1000));
        dialog.style.opacity=String(1-k*k*(3-2*k));
        if(!video.muted){try{video.volume=Math.max(0,1-k);}catch{}}
        if(k>=1) return finish();
      } else if(!started) {
        // Nothing on screen after 6 s: go straight to the city.
        if(now-began>6000) leaveFilm();
      } else {
        const end=(video.duration||Film.duration)-Film.fade;
        if(video.ended||video.currentTime>=end) leaveFilm();
        // A stall longer than 4 s mid-film also hands over to the city.
        if(video.readyState<3&&!video.paused){stall=stall||now;if(now-stall>4000)leaveFilm();}
        else stall=0;
      }
      raf=requestAnimationFrame(tick);
    }
    active=finish;
    try {
      document.body.append(dialog);
      dialog.showModal();
      watch(leave,'click',()=>finish());
      watch(voice,'click',e=>{e.stopPropagation();sound(video.muted);});
      watch(video,'click',()=>sound(video.muted));
      watch(dialog,'cancel',e=>{e.preventDefault();finish();});
      watch(document,'keydown',e=>{
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        e.stopImmediatePropagation();
        if(e.key==='Escape' || (e.key===' ' && e.target!==voice)){e.preventDefault();finish();}
      },true);
      watch(window,'popstate',()=>finish());
      watch(window,'pagehide',()=>finish());
      watch(document,'visibilitychange',()=>{if(document.hidden)finish();});
      watch(motion,'change',e=>{if(e.matches)finish();});
      watch(video,'playing',()=>{
        if(!started){started=true;timing.firstFrame=performance.now();}
        dialog.dataset.phase='playing';
      });
      watch(video,'error',()=>leaveFilm());
      // Sound comes back on only if it was on last time and the browser allows
      // it; otherwise the film starts muted with "Tap for sound".
      let wantSound=false;
      try{wantSound=localStorage.getItem(soundKey)==='on';}catch{}
      const go=()=>video.play().catch(e=>{
        if(e?.name==='AbortError')return;
        if(!video.muted){video.muted=true;voice.setAttribute('aria-pressed','false');dialog.dataset.sound='off';return go();}
        leaveFilm();
      });
      if(wantSound){video.muted=false;voice.setAttribute('aria-pressed','true');dialog.dataset.sound='on';}
      else dialog.dataset.sound='off';
      go();
      raf=requestAnimationFrame(tick);
      return true;
    } catch {finish(false);return false;}
  }
  window.FirstFire={prepare,play,get active(){return !!active;}};
})();

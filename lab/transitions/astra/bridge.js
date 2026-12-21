// Parser-time bridge. Painted public routes participate unless the device has opted out.
// No history manipulation or navigation waits. An absent adapter, failed decode or
// cancelled navigation must leave an ordinary, usable document.
(() => {
  'use strict';
  const q = new URLSearchParams(location.search);
  const choice=q.get('transitions');
  if (choice === 'off' || document.documentElement.hasAttribute('data-ptx-candidate')) return;
  try {
    if (choice !== 'on' && localStorage.getItem('prometheus.ptx') === '0') return;
    if (localStorage.getItem('prometheus.ptx.level') === 'direct') return;
  } catch { return; }
  const supports = id => id === 'dionysia' || id === 'athenaeum' || !!window.AstraRoutes?.room(id);
  const district = id => id === 'theatre' || id === 'acropolis' || !!window.AstraRoutes?.district(id);
  const prefix = 'prometheus.ptx.astra.';
  const get = key => { try { return sessionStorage.getItem(prefix + key); } catch { return null; } };
  const set = (key, value) => {
    try { sessionStorage.setItem(prefix + key, value); return true; } catch { return false; }
  };
  const locked = () => {
    try {
      return document.getElementById('pk-lock') || localStorage.getItem('prometheus.lock.hash') &&
        sessionStorage.getItem('prometheus.lock.open') !== '1';
    } catch { return true; }
  };
  if (locked()) return;
  const room = q.get('room'), id = room || q.get('pillar');
  if (location.pathname.includes('/city-atlas/interiors/') && !supports(room)) return;
  const light = () => navigator.connection?.saveData || navigator.connection?.metered ||
    /2g|3g/.test(navigator.connection?.effectiveType);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // One pair of public plates per tab. A late warm-up from a place we
  // already left cannot evict the next door, even after BFCache restore.
  const retain = k => {
    if (get('active') === k) return;
    try {
      for (let i=sessionStorage.length-1; i>=0; i--) {
        const name=sessionStorage.key(i);
        if (!name?.startsWith(prefix)) continue;
        const match=/^(?:in|out|door|view|near)\.([a-z-]+)$/.exec(name.slice(prefix.length));
        if (match && match[1] !== k && supports(match[1])) sessionStorage.removeItem(name);
      }
      set('active',k);
    } catch { /* storage unavailable */ }
  };
  const file = (key, blob) => {
    if (!blob || blob.size > 950000) return;
    const reader = new FileReader();
    reader.onload = () => { if (!locked() && key.split('.')[1] === get('active')) set(key, reader.result); };
    reader.readAsDataURL(blob);
  };
  const valid = url => typeof url === 'string' && url.length < 1300000 &&
    /^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(url);
  const rect = el => {
    const {left, top, width} = el.getBoundingClientRect();
    return [left, top, width];
  };
  const camera = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) &&
    a[2] >= innerWidth - 2 && a[2] < 60000;
  const covers = a => camera(a) && a[0]<=1 && a[1]<=1 &&
    a[0]+a[2]>=innerWidth-1 && a[1]+a[2]/2>=innerHeight-1;
  function stillImage(src, [x,y,w]) {
    const img = new Image();
    img.alt = ''; img.decoding = 'sync'; img.src = src;
    img.style.cssText = 'position:absolute;pointer-events:none;max-width:none;will-change:transform;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+w/2+'px';
    return img;
  }
  // 21 Dec 2026 (Claude): the push through a doorway magnifies the stored plate up to 11x past
  // its own pixels on a DPR 3 phone, so its JPEG blocks show. A second, denser cut of the doorway
  // alone is taken from the best plate on the page (the 8K once it has replaced the installed one).
  // The box is the window the threshold camera shows at 1.3x the door's on-screen size, in the
  // threshold's 1100 x 550 frame; every closer frame of the push stays inside it.
  const aims = {dionysia:[542,290], athenaeum:[637,259]};
  const doorway = (k, image, doorWidth) => {
    const r = window.AstraRoutes?.room(k), g = r?.gate;
    const aim = g ? [(g[0]+g[2])/2*1100/450, (g[1]+g[3])/2*1100/450] : aims[k];
    const shown = doorWidth || image.getBoundingClientRect?.().width || Math.max(innerWidth, innerHeight*2);
    if (!aim || !(shown > 0)) return null;
    const s = 1.3*shown/1100, w = Math.min(1100, innerWidth/s), h = Math.min(550, innerHeight/s);
    const fit = (v, room) => Math.max(0, Math.min(room, v));
    return [fit(aim[0]-w/2, 1100-w), fit(aim[1]-h/2, 550-h), w, h].map(n => Math.round(n*10)/10);
  };
  const cut = text => {
    try {
      const n = JSON.parse(text);
      const ok = n && valid(n.src) && Array.isArray(n.box) && n.box.length === 4 && n.box.every(Number.isFinite) &&
        n.box[0] >= 0 && n.box[1] >= 0 && n.box[2] > 20 && n.box[3] > 20 && n.box[0]+n.box[2] <= 1100.5 &&
        n.box[1]+n.box[3] <= 550.5 && Number.isFinite(n.source);
      return ok ? n : null;
    } catch { return null; }
  };
  const encode = (canvas, done) => canvas.toBlob(blob => {
    if (blob?.type === 'image/webp') done(blob); else canvas.toBlob(done, 'image/jpeg', .9);
  }, 'image/webp', .86);
  const sharpen = (k, image, doorWidth) => {
    if (room || light() || still() || (cut(get('near.' + k))?.source || 0) >= image.naturalWidth) return;
    const f = image.naturalWidth / 1100, box = doorway(k, image, doorWidth);
    if (!box) return;
    const [x, y, w, h] = box, scale = Math.min(1, 1700 / (Math.max(w, h) * f));
    if (f * scale < 1774/1100*1.25) return;   // no denser than the plate already kept
    const width = Math.round(w*f*scale), height = Math.round(h*f*scale);
    const store = blob => {
      if (!blob || blob.size > 700000) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (locked() || get('active') !== k || !valid(reader.result)) return;
        set('near.' + k, JSON.stringify({box, source:image.naturalWidth, src:reader.result}));
      };
      reader.readAsDataURL(blob);
    };
    const run = async () => {
      // The decoded 8K plate may be waiting for the approach to finish
      // before replacing the live image. Its final door width is known.
      if ((!image.isConnected && !doorWidth) || !image.naturalWidth || locked() || get('active') !== k) return;
      try {
        const c = document.createElement('canvas');
        c.width = width; c.height = height;
        // Decode only the doorway, off the main thread where the browser can.
        let picture = image;
        try {
          picture = await createImageBitmap(image, x*f, y*f, w*f, h*f,
            {resizeWidth:width, resizeHeight:height, resizeQuality:'high'});
          c.getContext('2d').drawImage(picture, 0, 0);
          picture.close();
        } catch { c.getContext('2d').drawImage(image, x*f, y*f, w*f, h*f, 0, 0, width, height); }
        encode(c, store);
      } catch { /* the full plate still carries the journey */ }
    };
    if (window.requestIdleCallback) requestIdleCallback(run, {timeout:300}); else setTimeout(run, 120);
  };
  const bridge = window.__ptxPaint = {
    // Defer ambient canvases until after the composited move. Links, artwork,
    // controls, accessibility, and the actual page load never wait for it.
    whenClear(fn) {
      const signal = bridge.move?.signal;
      if (!signal || signal.aborted) fn();
      else signal.addEventListener('abort',fn,{once:true});
    },
    supports, district, light, still,
    // Before the door opens, prepare a bounded copy of public art, never a screenshot
    // or UI content. No canvas work, encoding or storage of pixels on the tap path.
    prepare(k, image, doorWidth) {
      if (!supports(k) || locked() || !image?.naturalWidth) return;
      retain(k);
      const key = (room ? 'in.' : 'out.') + k;
      sharpen(k, image, doorWidth);
      if (valid(get(key))) return;
      setTimeout(() => {
        if (!image.naturalWidth || locked()) return;
        try {
          const c = document.createElement('canvas');
          c.width = Math.min(light() ? 1280 : 2304, image.naturalWidth);
          c.height = c.width / 2;
          c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
          c.toBlob(blob => file(key, blob), 'image/jpeg', .83);
        } catch { /* no readable art: normal link */ }
      });
    },
    hasRoom(k) { if (!supports(k)) return false; retain(k); return valid(get('in.' + k)); },
    warm(k, blob) { if (supports(k) && !light() && !locked()) file('in.' + k, blob); },
    depart(k, back) {
      if (!supports(k) || locked()) return false;
      if (back && bridge.arrival?.pending) return false;
      retain(k);
      const scene = window.__ptxAtlasView?.readView();
      const plate = back ? document.getElementById('plane') : scene?.id === k && scene.plate;
      if (!plate || plate.hidden || (!back && !plate.naturalWidth)) return false;
      const bounds = rect(plate);
      if (!camera(bounds)) return false;
      const note = { k, back, bounds, t: Date.now() };
      if (!set('move', JSON.stringify(note))) return false;
      if (!back) set('door.' + k, JSON.stringify(bounds));
      // Keep the native link in charge. Let the visible painting emerge even if
      // the document request is slow, then undo if the link is cancelled.
      const selectors = back ? '#room header,#room footer,#marks' : '#head,#pins,#info,#rail';
      for (const el of document.querySelectorAll(selectors)) {
        el.animate?.([{opacity:1},{opacity:0, offset:.12},{opacity:0,offset:.85},{opacity:1}], 1100);
      }
      return true;
    }
  };
  if (!supports(id) || locked()) return;
  // Keep only public painting bounds for Back from an app. No app content,
  // location, input, or screenshot is read or stored.
  if (room) window.addEventListener?.('pagehide', () => {
    const plane = document.getElementById('plane');
    if (!plane || locked() || get('active') !== id) return;
    const bounds = rect(plane);
    if (covers(bounds)) set('view.' + id, JSON.stringify(bounds));
  });
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav?.type === 'reload') return;
    // Browser Back can reconstruct the atlas instead of resuming its document.
    // Paint the exact last doorway underneath the shell while the atlas loads.
    // Never intercept history, replay an entrance or keep a stale move armed.
    if (nav?.type === 'back_forward') {
      sessionStorage.removeItem(prefix + 'move');
      if (get('active') !== id) return;
      if (room) {
        // Returning from an application. Start the normal room preview
        // immediately, without re-playing the door or covering controls.
        const source = get('in.' + id);
        if (!valid(source)) return;
        const bounds = JSON.parse(get('view.' + id));
        const cover = covers(bounds) ? stillImage(source, bounds) : null;
        if (cover) document.getElementById('view')?.prepend(cover);
        const preview = new Image();
        preview.decoding = 'sync'; preview.src = source;
        bridge.arrival = {cover, preview, pending:!!cover};
        return;
      }
      const state = history.state;
      if (state?.prometheusAtlas !== 2 || !state.entry || state.pillar !== id ||
          q.get('entry') !== '1' || q.get('place') !== state.place) return;
      const door = JSON.parse(get('door.' + id));
      if (!covers(door)) return;
      const picture = get('out.' + id);
      const img = stillImage(valid(picture) ? picture : 'city-atlas/exteriors/'+id+'.webp', door);
      // This copy lives directly on body. Absolute overflow here can
      // enlarge the mobile layout viewport before the camera is measured.
      img.style.position = 'fixed';
      img.className = 'ptx-door-restore';
      const ctrl = new AbortController();
      const clear = () => {
        clearTimeout(cap); ctrl.abort(); img.remove(); bridge.restored = null;
      };
      const cap = setTimeout(clear, 2600);
      img.onerror = clear;
      bridge.restored = {door, other:img.src, clear};
      const options = {signal:ctrl.signal}, width = innerWidth;
      addEventListener('pagehide', clear, options);
      addEventListener('resize', () => { if (innerWidth !== width) clear(); }, options);
      for (const type of ['pk:lock','storage']) addEventListener(type, () => { if (locked()) clear(); }, options);
      document.body.append(img);
      return;
    }
    const n = JSON.parse(get('move'));
    sessionStorage.removeItem(prefix + 'move');
    if (!n || n.k !== id || n.back !== !room || !camera(n.bounds) ||
        !(Date.now() - n.t >= 0 && Date.now() - n.t < 8000)) return;
    // A fast tap can beat canvas encoding. Only this registered exterior
    // may substitute for the tab copy. Never accept a URL from storage.
    const exterior = (room ? '../exteriors/' : 'city-atlas/exteriors/') + id + '.webp';
    const stored = get((room ? 'out.' : 'in.') + id);
    const source = valid(stored) ? stored : room ? exterior : null;
    if (!source) return;
    const door = JSON.parse(get('door.'+id));
    const plate = get((room ? 'in.' : 'out.')+id);
    const other = valid(plate) ? plate : room ? null : exterior;
    const root = document.createElement('div'), img = stillImage(source, n.bounds);
    root.className = 'ptx-paint';
    root.style.cssText = 'position:fixed;inset:0;overflow:hidden;contain:strict;z-index:2147483000;pointer-events:none';
    const [x,y] = n.bounds;
    // The room owns this non-interactive copy independently of the skippable
    // animation. Skipping before its module loads must not lose the painting.
    if (room) {
      const cover = stillImage(source, n.bounds);
      const preview = other ? new Image() : null;
      if (preview) { preview.decoding='async'; preview.src=other; }
      bridge.arrival = {cover, preview, pending:true};
      document.getElementById('view')?.prepend(cover);
    }
    root.append(img);
    document.body.append(root);
    const ctrl = new AbortController();
    const stop = reason => {
      if (ctrl.signal.aborted) return;
      if (bridge.move) bridge.move.ended=reason;
      root.remove(); bridge.end?.(reason); ctrl.abort();
      // Drop the decoded pictures and their animations even in the back/forward cache.
      root.replaceChildren(); img.removeAttribute('src');
      bridge.move=null; bridge.end=null;
    };
    const listen = (type, fn) => addEventListener(type,fn,{capture:true,signal:ctrl.signal});
    listen('keydown', e => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopImmediatePropagation(); stop('key');
    });
    listen('pointerdown', e => {
      // A real button finishes on click, including keyboard activation.
      // Removing it on pointerdown retargets pointerup at the page beneath.
      if (e.target.closest?.('a,button')) {
        if (!root.contains(e.target)) stop('navigation');
        return;
      }
      e.preventDefault(); e.stopImmediatePropagation(); stop('tap');
    });
    listen('pagehide', () => stop('pagehide'));
    const width=innerWidth; listen('resize', () => {if(innerWidth!==width)stop('resize');});
    listen('storage', () => { if (locked()) stop('lock'); });
    listen('pk:lock', () => { if (locked()) stop('lock'); });
    img.onerror=()=>stop('decode');
    const cap = setTimeout(() => stop('hard-cap'), 2600); // 2150 before the paint hold (21 Dec)
    ctrl.signal.onabort = () => clearTimeout(cap);
    bridge.move = {...n, door:camera(door) ? door : null, other, near:cut(get('near.'+id)),
      deadline:(performance.now?.()||0)+1800,
      root, img, stop, signal:ctrl.signal};
    if (!light() && !still()) {
      // Start the existing dynamic module chain in parallel on an actual
      // painted navigation only. No wait, extra player or second clock.
      for (const path of ['threshold.mjs','optics.mjs','../adapter/adapter.mjs',
                          '../adapter/runtime.mjs','../player.mjs','../plan.mjs']) {
        const hint = document.createElement('link');
        hint.rel = 'modulepreload'; hint.href = new URL(path, document.currentScript.src);
        document.head.append(hint);
      }
      // On a warm entrance carry the visible door forward immediately.
      // The player samples this exact camera when its textures are ready.
      if (room && other && img.animate) {
        img.style.transformOrigin = (innerWidth/2-x)+'px '+(innerHeight/2-y)+'px';
        bridge.move.lead = img.animate([{transform:'scale(1)'},{transform:'scale(1.055)'}],
          {duration:1050, easing:'cubic-bezier(.3,0,.5,1)', fill:'forwards'});
      }
    }
  } catch { /* denied storage or malformed note */ }
})();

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
        const match=/^(?:in|out|door)\.([a-z-]+)$/.exec(name.slice(prefix.length));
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
    prepare(k, image) {
      if (!supports(k) || locked() || !image?.naturalWidth) return;
      retain(k);
      const key = (room ? 'in.' : 'out.') + k;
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
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav?.type === 'reload') return;
    const n = JSON.parse(get('move'));
    sessionStorage.removeItem(prefix + 'move');
    if (!n || n.k !== id || n.back !== !room || !camera(n.bounds) ||
        !(Date.now() - n.t >= 0 && Date.now() - n.t < 8000)) return;
    const source = get((room ? 'out.' : 'in.') + id);
    if (!valid(source)) return;
    const door = JSON.parse(get('door.'+id));
    const other = get((room ? 'in.' : 'out.')+id);
    const root = document.createElement('div'), img = new Image();
    root.className = 'ptx-paint';
    root.style.cssText = 'position:fixed;inset:0;overflow:hidden;contain:strict;z-index:2147483000;pointer-events:none';
    const [x,y,w] = n.bounds;
    img.alt = ''; img.src = source;
    img.style.cssText = 'position:absolute;max-width:none;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+w/2+'px';
    root.append(img);
    document.body.append(root);
    const ctrl = new AbortController();
    const stop = reason => {
      if (ctrl.signal.aborted) return;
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
      if (e.target.closest?.('a,button') && !root.contains(e.target)) { stop('navigation'); return; }
      e.preventDefault(); e.stopImmediatePropagation(); stop('tap');
    });
    listen('pagehide', () => stop('pagehide'));
    const width=innerWidth; listen('resize', () => {if(innerWidth!==width)stop('resize');});
    listen('storage', () => { if (locked()) stop('lock'); });
    listen('pk:lock', () => { if (locked()) stop('lock'); });
    img.onerror=()=>stop('decode');
    const cap = setTimeout(() => stop('hard-cap'), 2150);
    ctrl.signal.onabort = () => clearTimeout(cap);
    bridge.move = {...n, door:camera(door) ? door : null, other:valid(other) ? other : null,
      root, img, stop, signal:ctrl.signal};
  } catch { /* denied storage or malformed note */ }
})();

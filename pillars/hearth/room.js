/* Hearth's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the house at night in the snow, every window lit. Each window
   stands for one of the house's rooms (the attic gable, the great room, the bedrooms, the studio over the garage, the office, the guest
   room, the side door to the foyer, the garage and the mudroom door), and the deck rails for the two decks and the master balcony.
   Tap a window to look inside: your own photos of that room (data/house-config.json, media/stills) are drawn on the painted glass, and
   the card under the painting says how far its renovation has come and what is in it. Tap it again to open the room. Swipe across the
   house to walk from room to room. The deck rails carry a line of light as long as the work done on them (the deck's eight stages).
   Reads Hearth's own records through window.HEARTH; writes nothing.
   It also hosts the house-in-section drawing (stage.js) inside the House tab. */
(function () {
  "use strict";
  const PK = window.PK, H = window.HEARTH; if (!PK || !PK.place || !H) return;
  const { h } = PK, W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const uv = (x, y) => [x / W, y / HT], R = (x0, y0, x1, y1) => [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monY = (s) => { const d = new Date(String(s).slice(0, 10) + "T12:00:00"); return isNaN(d) ? "" : `${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const go = (sel, tab) => { if (tab) H.show(tab); requestAnimationFrame(() => { const el = document.querySelector(sel); if (!el) return; if (el.tagName === "DETAILS") el.open = true; el.scrollIntoView({ block: "start", behavior: STILL ? "auto" : "smooth" }); }); };

  /* ---------- the painted windows and rails (painting px, traced 22 Dec 2026 on art/worlds/world_hearth.webp) ---------- */
  const WINDOWS = [
    { room: "attic", q: R(517, 328, 570, 402) },
    { room: "living", q: R(243, 520, 476, 700) },
    { room: "violet-room", q: R(570, 517, 650, 587) },
    { room: "master-bed", q: R(717, 518, 810, 578) },
    { room: "kitchen", q: R(570, 675, 650, 735) },
    { room: "studio", q: R(245, 828, 475, 960) },
    { room: "office", q: R(552, 820, 695, 955) },
    { room: "guest-bed", q: R(730, 820, 860, 955) },
    { room: "foyer", q: R(900, 822, 968, 985) },
    { room: "garage", q: R(255, 1062, 470, 1220) },
    { room: "mudroom", q: R(575, 1050, 665, 1220) },
  ];
  const RAILS = [
    { room: "master-deck", q: R(680, 578, 870, 632), y: 580 },
    { room: "deck2", q: R(60, 688, 900, 760), y: 692 },
    { room: "deck1", q: R(70, 918, 510, 990), y: 922 },
  ];
  const PLACES = [...WINDOWS, ...RAILS];
  const HOUSE = R(60, 320, 975, 1230);   // hit order: a window before the rail in front of it
  const ORDER = ["attic", "living", "violet-room", "master-bed", "master-deck", "kitchen", "deck2", "studio", "office", "guest-bed", "foyer", "deck1", "garage", "mudroom"];
  const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const scr = (S, P) => P.map((p) => S.at(p[0], p[1]));
  /* a finger is wider than the attic window on a phone: the nearest place within 24 px counts too */
  const placeAt = (x, y, S) => {
    const hit = PLACES.find((p) => inside(x, y, scr(S, p.q))); if (hit) return hit;
    let best = null, bd = 24;
    for (const p of PLACES) { const q = scr(S, p.q), dx = Math.max(q[0][0] - x, 0, x - q[1][0]), dy = Math.max(q[0][1] - y, 0, y - q[2][1]), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = p; } }
    return best;
  };
  const placeOf = (id) => PLACES.find((p) => p.room === id) || null;

  /* ---------- what Hearth knows ---------- */
  const rooms = () => { try { return H.rooms(); } catch (_) { return []; } };
  const room = (id) => rooms().find((r) => r.id === id) || null;
  const photosOf = (id) => H.photos().filter((p) => p.roomId === id).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const imgs = new Map();
  function img(p) { let im = imgs.get(p.id); if (!im) { im = new Image(); im.decoding = "async"; im.src = p.thumb || p.src; imgs.set(p.id, im); } return im; }

  let sel = null, pi = 0, shownAt = -9, swipe = 0, dragging = false, PL = null;
  function choose(id, S) {
    if (sel === id) return; sel = id; pi = 0; shownAt = S ? S.t : 0;
    const p = id && photosOf(id)[0]; if (p) img(p);
    if (PL) PL.refresh();
  }
  function step(d, S) { const i = sel ? ORDER.indexOf(sel) : (d > 0 ? -1 : ORDER.length); choose(ORDER[(i + d + ORDER.length) % ORDER.length], S); }
  function openRoom(id) {
    H.show("house"); H.inspectRoom(id);
    /* straight to it: a smooth scroll this long is easily cut short by the page settling */
    requestAnimationFrame(() => { const v = document.getElementById("h-room-view"); if (v && !v.hidden) settle(v); });
  }
  /* The 3D house above the room view grows as it loads, which pushed the room off the screen (probe 93b477c, phone: top 759 of 832).
     Keep the room under the tabs while the page settles, for a moment, unless the person scrolls themselves. */
  function settle(v) {
    const tabs = document.querySelector(".pk-tabs, .tabs, [role=tablist]"), off = () => { if (!tabs) return 72; const cs = getComputedStyle(tabs); return Math.max(72, (cs.position === "sticky" ? parseFloat(cs.top) || 0 : 0) + tabs.offsetHeight + 12); };
    const put = () => scrollBy(0, v.getBoundingClientRect().top - off());
    put(); let mine = true; const stop = () => { mine = false; };
    addEventListener("wheel", stop, { once: true, passive: true }); addEventListener("touchstart", stop, { once: true, passive: true });
    const ro = new ResizeObserver(() => { if (mine && Math.abs(v.getBoundingClientRect().top - off()) > 24) put(); }); ro.observe(document.body);
    setTimeout(() => { mine = false; ro.disconnect(); removeEventListener("wheel", stop); removeEventListener("touchstart", stop); }, 2500);
  }

  /* the photo cut to the window's own shape */
  const view = document.createElement("canvas"), vg = view.getContext("2d");
  function cut(im, q) {
    const ww = Math.hypot((q[1][0] - q[0][0]) * W, (q[1][1] - q[0][1]) * HT), wh = Math.hypot((q[3][0] - q[0][0]) * W, (q[3][1] - q[0][1]) * HT), A = ww / wh;
    view.width = 480; view.height = Math.round(480 / A);
    const iw = im.naturalWidth, ih = im.naturalHeight; if (!iw) return false;
    let sw = iw, sh = iw / A; if (sh > ih) { sh = ih; sw = ih * A; }
    vg.drawImage(im, (iw - sw) / 2, (ih - sh) * 0.45, sw, sh, 0, 0, view.width, view.height);
    /* warm it into the night: the photo is a lamp-lit room seen from the snow */
    vg.globalCompositeOperation = "multiply"; vg.fillStyle = "rgba(255,214,168,1)"; vg.fillRect(0, 0, view.width, view.height);
    vg.globalCompositeOperation = "source-over"; return true;
  }
  const path = (g, P) => { g.beginPath(); P.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  const flicker = (t, k) => 0.5 + 0.22 * Math.sin(t * 1.7 + k * 2.3) + 0.16 * Math.sin(t * 4.1 + k * 5.1) + 0.12 * Math.sin(t * 9.3 + k);

  /* snow falling in front of the house + soft cached bokeh flake for foreground depth */
  const SNOW = Array.from({ length: 70 }, (_, i) => { const r = PK.ink.rand(9001 + i); return { x: r(), y: r(), z: 0.4 + r() * 0.9, w: r() * 6.28 }; });
  const FLAKE = (() => { const c = document.createElement("canvas"); c.width = c.height = 24; const ctx = c.getContext("2d"), r = ctx.createRadialGradient(12, 12, 0, 12, 12, 12); r.addColorStop(0, "rgba(255,252,245,.95)"); r.addColorStop(0.35, "rgba(225,238,255,.55)"); r.addColorStop(1, "rgba(215,232,255,0)"); ctx.fillStyle = r; ctx.fillRect(0, 0, 24, 24); return c; })();

  function nextRoom() { const d = H.deckStages(); if (d.next) return d.room; const r = rooms().find((x) => x.open > 0); return r ? r.id : null; }

  const scene = {
    label: "The house at night. Each lit window is a room: tap it to look inside, tap again to open it. Swipe across the house to walk room to room. The deck rails light up as the work on them gets done.",
    init() { const n = nextRoom(); if (n) { const p = photosOf(n)[0]; if (p) img(p); } },
    grab(x, y, S) { return inside(x, y, scr(S, HOUSE)); },   // anywhere on the house: a swipe walks room to room
    hover(x, y, S) { S.canvas.style.cursor = placeAt(x, y, S) ? "pointer" : "default"; },
    drag(x, y, dx, dy, S, held) { if (!held) return; dragging = true; swipe += dx; },
    release(x, y, S) { if (dragging && Math.abs(swipe) > 40) step(swipe < 0 ? 1 : -1, S); dragging = false; swipe = 0; },
    tap(x, y, S) {
      const p = placeAt(x, y, S);
      if (!p) { if (sel) { sel = null; if (PL) PL.refresh(); } return; }
      if (sel === p.room) return openRoom(p.room);
      choose(p.room, S);
    },
    draw(g, S) {
      const t = S.t, nx = nextRoom(), all = rooms();
      /* every window breathes like a lamp or a fire inside; the room with the next step glows a little more */
      g.save(); g.globalCompositeOperation = "lighter";
      WINDOWS.forEach((w, k) => {
        const q = scr(S, w.q), r = all.find((x) => x.id === w.room), f = S.still ? 0.5 : flicker(t, k);
        path(g, q); g.fillStyle = `rgba(255,176,96,${((S.still ? 0.26 : 0.05 + 0.08 * f) + (r && r.open ? 0.03 : 0)) * S.fade})`; g.fill();   /* still (reduced motion): a steady warm lamp in every window */
        if (w.room === nx && sel !== w.room) {
          const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2, rad = Math.max(q[1][0] - q[0][0], q[2][1] - q[1][1]) * 0.9, a = S.still ? 0.18 : 0.1 + 0.1 * (0.5 + 0.5 * Math.sin(t * 2));
          const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, `rgba(255,200,120,${a * S.fade})`); gr.addColorStop(1, "rgba(255,200,120,0)");
          g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        }
      });
      g.restore();

      /* the deck rails: a line of light as long as the work done on that deck */
      for (const rl of RAILS) {
        const r = all.find((x) => x.id === rl.room); if (!r || r.pct == null) continue;
        const q = scr(S, rl.q), y = S.at(0, rl.y / HT)[1], x0 = q[0][0], x1 = q[1][0], lit = x0 + (x1 - x0) * clamp(r.pct / 100, 0, 1), on = sel === rl.room;
        g.save(); g.lineCap = "round";
        const nextHere = rl.room === nx && !on && !S.still, pulse = nextHere ? 0.5 + 0.5 * Math.sin(t * 2.2) : 0;
        if (nextHere) { g.shadowColor = "rgba(255,200,110,.8)"; g.shadowBlur = 14 * pulse; }
        g.strokeStyle = `rgba(244,212,148,${(on ? 0.35 : 0.18 + 0.4 * pulse) * S.fade})`; g.lineWidth = on ? 3 : 2 + pulse; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.shadowBlur = 0;
        if (lit > x0 + 1) { g.shadowColor = "rgba(255,200,110,.9)"; g.shadowBlur = on ? 16 : 10; g.strokeStyle = `rgba(255,214,140,${0.95 * S.fade})`; g.lineWidth = on ? 4 : 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(lit, y); g.stroke();
          if (!S.still) { const sp = x0 + ((t * 0.18) % 1) * (lit - x0); g.fillStyle = "rgba(255,240,210,.9)"; g.beginPath(); g.arc(sp, y, on ? 3.5 : 2.5, 0, 7); g.fill(); } }
        g.restore();
      }

      /* the room you chose: its own photo on the glass, or the window lit brighter; a fine gold line round it */
      if (sel) {
        const pl = placeOf(sel), r = room(sel), q = scr(S, pl.q), fa = S.still ? 1 : clamp((t - shownAt) / 0.9, 0, 1), ps = photosOf(sel);
        const isWin = WINDOWS.includes(pl);
        if (isWin && ps.length) {
          if (!S.still && t - shownAt > 6 && ps.length > 1) { shownAt = t - 0.9; pi++; }
          const p = ps[pi % ps.length], im = img(p);
          if (im.complete && cut(im, pl.q)) { g.globalAlpha = 0.95 * fa * S.fade; PK.onQuad(g, view, q, 8, (k) => -0.18 * Math.exp(-k * 8) - 0.12 * Math.exp(-(1 - k) * 8)); g.globalAlpha = 1; }
        } else if (isWin) { g.save(); g.globalCompositeOperation = "lighter"; path(g, q); g.fillStyle = `rgba(255,190,110,${0.22 * fa * S.fade})`; g.fill(); g.restore(); }
        else { g.save(); g.globalCompositeOperation = "lighter"; path(g, q); g.fillStyle = `rgba(255,200,120,${0.1 * fa * S.fade})`; g.fill(); g.restore(); }
        g.save(); g.shadowColor = "rgba(255,206,130,.85)"; g.shadowBlur = 12; g.strokeStyle = `rgba(244,212,148,${0.9 * fa * S.fade})`; g.lineWidth = 2; path(g, q); g.stroke(); g.restore();
        if (r) label(g, S, q, r, isWin && ps.length ? ps[pi % ps.length] : null);
      }

      /* snow: crisp distant flakes plus soft warm-lit foreground bokeh */
      if (!S.still) {
        g.fillStyle = "rgba(240,246,255,.75)";
        for (const f of SNOW) {
          f.y += S.dt * 0.03 * f.z; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
          const x = (f.x + 0.012 * Math.sin(t * 0.6 + f.w)) * S.w, y = f.y * S.h;
          if (f.z > 0.96) { const s = 2.6 + (f.z - 0.96) * 10; g.globalAlpha = (0.34 + 0.28 * f.z) * S.fade; g.drawImage(FLAKE, x - s, y - s, s * 2, s * 2); }
          else { g.globalAlpha = (0.24 + 0.36 * f.z) * S.fade; g.beginPath(); g.arc(x, y, 0.6 + f.z * 1.05, 0, 7); g.fill(); }
        }
        g.globalAlpha = 1;
      }
    },
  };

  /* the room's name and state, in a pill beside its window, kept on the screen */
  function label(g, S, q, r, p) {
    const l1 = r.name, l2 = [r.pct == null ? "no work planned" : `${r.pct}% renovated`, r.items ? plural(r.items, "item") : null, p ? monY(p.date) : null].filter(Boolean).join(" · ");
    g.font = `600 15px ${SERIF}`; const w1 = g.measureText(l1).width; g.font = "500 13px system-ui, -apple-system, Segoe UI, sans-serif"; const w2 = g.measureText(l2).width;
    const bw = Math.min(S.w - 16, Math.max(w1, w2) + 26), bh = 46, cx = (q[0][0] + q[1][0]) / 2, top = Math.min(q[0][1], q[1][1]), bot = Math.max(q[2][1], q[3][1]);
    let x = clamp(cx - bw / 2, 8, S.w - bw - 8), y = top - bh - 10; if (y < 8) y = bot + 10;
    g.fillStyle = "rgba(10,9,14,.78)"; g.beginPath(); g.roundRect(x, y, bw, bh, 12); g.fill(); g.strokeStyle = "rgba(244,212,148,.45)"; g.lineWidth = 1; g.stroke();
    g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fbf1dd"; g.font = `600 15px ${SERIF}`; g.fillText(l1, x + 13, y + 15);
    g.fillStyle = "#f4d494"; g.font = "500 13px system-ui, -apple-system, Segoe UI, sans-serif"; let s = l2; while (s.length > 4 && g.measureText(s).width > bw - 26) s = s.slice(0, -2); g.fillText(s === l2 ? s : s.trimEnd() + "…", x + 13, y + 33);
  }

  /* ---------- the next thing ---------- */
  function now() {
    if (sel) {
      const r = room(sel); if (r) {
        const n = photosOf(r.id).length;
        const sub = [r.pct == null ? "No renovation planned" : `${r.pct}% renovated`, r.open ? plural(r.open, "open step") : null, r.items ? plural(r.items, "item") + " recorded" : "Nothing recorded in it yet", n ? plural(n, "photo") : null].filter(Boolean).join(" · ");
        return { kicker: r.floor, title: r.name, sub, progress: r.pct ? r.pct / 100 : 0, action: "Open the room", go: () => openRoom(r.id), also: { label: "Whole house", go: () => { sel = null; if (PL) PL.refresh(); } } };
      }
    }
    /* the steps are open under the card: the gold button is the next step itself */
    const f = H.deskOpen && H.deskOpen() && H.focus ? H.focus() : null;
    if (f && f.next) return { kicker: `${f.room || "The house"} · ${f.word} ${f.next.n} of ${f.total}`, title: f.next.title, sub: f.next.date ? `Aiming for ${monY(f.next.date)}` : f.title, progress: f.total ? f.done / f.total : 0, action: "Mark it done", go: () => H.markNext(), also: { label: "Close", go: () => H.closeDesk() } };
    if (f) return { kicker: f.title, title: f.total ? `Every ${f.word} is done` : "No steps yet", sub: f.total ? `${f.total} of ${plural(f.total, f.word)} done` : "Add the first one under this card.", progress: f.total ? 1 : 0, action: "Close", go: () => H.closeDesk() };
    const d = H.deckStages();
    if (d.next) return { kicker: "Next on the house", title: d.next.name, sub: `The large deck · stage ${d.done + 1} of ${d.total}`, progress: d.done / d.total, action: "Open the stages", go: () => { if (!H.openNext || !H.openNext(1)) go("#h-jobbook", "phases"); }, also: { label: "Rooms", go: () => go("#h-floors", "house") } };
    const hs = H.house();
    if (hs.next) return { kicker: "Next on the house", title: hs.next.replace(/^[^:]+:\s*/, ""), sub: hs.next.split(":")[0], action: "Open the steps", go: () => { if (!H.openNext || !H.openNext()) go("#p-phases", "phases"); }, also: { label: "Rooms", go: () => go("#h-floors", "house") } };
    return { kicker: "Nothing open", title: "Every project is done", sub: "Add the next one when you have it in mind.", action: "Add a project", go: () => { go("#h-proj-fold", "phases"); setTimeout(() => { const f = document.querySelector("#h-proj input[name=title]"); if (f) f.focus({ preventScroll: true }); }, 350); } };
  }

  /* ---------- the shelves ---------- */
  function card(g, w, ht, r) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2b1d12"); bg.addColorStop(1, "#0d0a09"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const ph = photosOf(r.id)[0], im = ph && img(ph);
    if (im && im.complete && im.naturalWidth) {
      /* the room itself, darkened, with how far its work has come over it and a bar along the foot */
      const A = w / ht; let sw = im.naturalWidth, sh = sw / A; if (sh > im.naturalHeight) { sh = im.naturalHeight; sw = sh * A; }
      g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, w, ht);
      const sh2 = g.createLinearGradient(0, 0, w * 0.7, 0); sh2.addColorStop(0, "rgba(10,7,5,.86)"); sh2.addColorStop(1, "rgba(10,7,5,.1)"); g.fillStyle = sh2; g.fillRect(0, 0, w, ht);
      g.fillStyle = "#f4d494"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `600 ${r.pct == null ? 34 : 64}px ${SERIF}`; g.fillText(r.pct == null ? "No work" : r.pct + "%", 26, ht * 0.56);
      g.font = `italic 500 22px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(r.pct == null ? "planned yet" : r.pct ? "done" : "not started yet", 28, ht * 0.56 + 32);
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, ht - 8, w, 8); g.fillStyle = "#f4d494"; g.fillRect(0, ht - 8, w * (r.pct || 0) / 100, 8);
      return;
    }
    /* a lit window: the room's progress fills it from the sill up */
    const ww = w * 0.34, wh = ht * 0.56, x = w - ww - 26, y = (ht - wh) / 2, pct = r.pct || 0;
    g.fillStyle = "rgba(255,190,110,.12)"; g.fillRect(x, y, ww, wh);
    if (pct) { const gr = g.createLinearGradient(0, y + wh, 0, y); gr.addColorStop(0, "rgba(255,196,120,.9)"); gr.addColorStop(1, "rgba(255,150,70,.55)"); g.fillStyle = gr; g.fillRect(x, y + wh * (1 - pct / 100), ww, wh * pct / 100); }
    g.strokeStyle = "#5a3d22"; g.lineWidth = 6; g.strokeRect(x, y, ww, wh); g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.moveTo(x, y + wh / 2); g.lineTo(x + ww, y + wh / 2); g.lineWidth = 4; g.stroke();
    g.fillStyle = "#f4d494"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `600 ${r.pct == null ? 34 : 64}px ${SERIF}`; g.fillText(r.pct == null ? "No work" : r.pct + "%", 26, ht * 0.56);
    g.font = `italic 500 22px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(r.pct == null ? "planned yet" : "renovated", 28, ht * 0.56 + 32);
  }
  function upkeep(g, w, ht, m) {
    const late = m.date < PK.day(), bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, late ? "#3a1f16" : "#1d2a33"); bg.addColorStop(1, "#0b0d10"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const d = new Date(m.date + "T12:00:00"); g.textAlign = "center"; g.fillStyle = "#f4d494"; g.font = `600 92px ${SERIF}`; g.fillText(String(d.getDate()), w / 2, ht * 0.6);
    g.font = `italic 500 24px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(`${MON[d.getMonth()]} ${d.getFullYear()}`, w / 2, ht * 0.6 + 34);
  }
  function camera(g, w, ht) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1c2430"); bg.addColorStop(1, "#090b10"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.save(); g.translate(w / 2, ht / 2); g.scale(w / 160, w / 160); g.strokeStyle = "#f4d494"; g.lineWidth = 6; g.lineJoin = "round";
    g.stroke(new Path2D("M-44 -22h22l8 -12h28l8 12h22v54h-88z M0 6m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0")); g.restore();
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2a1c12"); bg.addColorStop(1, "#0b0909"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#f4d494"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const ERA = { "2024-baseline": "as bought", "2025-26-progress": "the work since" };
  const TOOLS = [
    ["section", "The house in section", "Every room, filled as it gets done", "#h-section", "house", "M-34 -6l34 -26 34 26 M-28 -6v40h56v-40 M-28 10h56 M0 -6v40"],
    ["phases", "Renovations", "Every project, room by room", "#p-phases", "phases", "M-30 30l44 -44 M6 -26l16 -8 8 8 -8 16z M-34 34l8 -2 -6 -6z"],
    ["jobbook", "The deck job book", "Stages, materials, specs and the permit", "#h-jobbook", "phases", "M-30 -30h52v60h-52z M-18 -14h28 M-18 0h28 M-18 14h18"],
    ["inv", "What's in the house", "Appliances and furniture, with what each is worth", "#p-inv", "inv", "M-32 -10h64v40h-64z M-24 -10v-16h48v16 M-8 6h16"],
    ["upkeep", "Upkeep", "The jobs that come round every season", "#p-upkeep", "upkeep", "M0 0m-30 0a30 30 0 1 0 60 0a30 30 0 1 0 -60 0 M0 -18v18l12 10"],
    ["3d", "The house in 3D", "Walk through it or see it as a doll's house", "#h-3d-host", "house", "M0 -32l32 16v32l-32 16 -32 -16v-32z M0 -32v64 M-32 -16l32 16 32 -16"],
  ];
  function shelves() {
    const all = rooms(), ph = H.photos(), want = H.wanted(), today = PK.day();
    const working = all.filter((r) => r.projects.length).sort((a, b) => (b.open > 0) - (a.open > 0) || (b.pct || 0) - (a.pct || 0));
    const pics = ph.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const maint = H.maint().slice().sort((a, b) => a.date.localeCompare(b.date));
    const name = (id) => { const r = all.find((x) => x.id === id); return r ? r.name : "The house"; };
    return [
      working.length ? { id: "work", title: "Rooms with work going", note: "Your projects, by how far they've come", shape: "wide", items: working.map((r) => { const ph = photosOf(r.id)[0], im = ph && img(ph); if (im && !im.complete) im.addEventListener("load", () => PL && PL.refresh(), { once: true }); return { id: r.id, title: r.name, sub: r.projects.map((p) => p.title).join(" · "), art: { sig: "w" + r.id + r.pct + (im && im.complete ? "p" : ""), draw: (g, w, ht) => card(g, w, ht, r) }, open: () => openRoom(r.id) }; }) } : null,
      pics.length ? { id: "photos", title: "Inside the house", note: "Your own photos, newest first", shape: "wide", items: pics.map((p) => ({ id: p.id, title: name(p.roomId), sub: [monY(p.date), ERA[p.era]].filter(Boolean).join(" · "), art: { src: p.thumb || p.src }, open: () => H.openPhoto(p) })) } : null,
      maint.length ? { id: "upkeep", title: "Around the house, coming up", note: "Each one moves to its next date when you tick it", shape: "square", items: maint.map((m) => ({ id: m.id, title: m.title, sub: m.date < today ? `Was due ${monY(m.date)}` : m.cadence, art: { sig: "m" + m.id + m.date + (m.date < today), draw: (g, w, ht) => upkeep(g, w, ht, m) }, open: () => go("#h-maint", "upkeep") })) } : null,
      { id: "rooms", title: "Every room", note: "Top floor to the garage", shape: "square", items: all.map((r) => { const p = photosOf(r.id)[0]; return { id: r.id, title: r.name, sub: `${r.floor} · ${r.pct == null ? "no work planned" : r.pct + "% renovated"}`, art: p ? { src: p.thumb || p.src } : { sig: "r" + r.id + r.pct, draw: (g, w, ht) => card(g, w, ht, r) }, open: () => openRoom(r.id) }; }) },
      want.length ? { id: "wanted", title: "Photos still to take", note: "So every room has a picture", shape: "square", items: want.map((x, i) => ({ id: "w" + i, title: name(x.roomId), sub: x.need, art: { sig: "cam", draw: camera }, open: () => openRoom(x.roomId) })) } : null,
      { id: "tools", title: "The house's tools", shape: "square", items: TOOLS.map(([id, t, s, sel2, tab, d]) => ({ id, title: t, sub: s, art: { sig: "d" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => go(sel2, tab) })) },
    ];
  }

  /* ---------- the house in section (stage.js) lives in the House tab now ---------- */
  window.HEARTH_SECTION_MOUNT = function (o) {
    const frame = document.querySelector("#h-section .h-section-frame"); if (!frame) return null;
    const cv = h("canvas", { role: "img", "aria-label": o.label || "The house in section" }); frame.append(cv);
    const g = cv.getContext("2d"), cs = getComputedStyle(document.body), S = { w: 1, h: 1, dpr: 1, t: 0, dt: 0.016, still: true, ptr: { x: -1, y: -1 }, canvas: cv, layer: frame, data: null, accent: cs.getPropertyValue("--accent").trim() || "#ffb36b", accent2: cs.getPropertyValue("--accent-2").trim() || "#f4d494", tick: 0 };
    const size = () => { const r = cv.getBoundingClientRect(); S.w = Math.max(1, r.width); S.h = Math.max(1, r.height); S.dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(S.w * S.dpr); cv.height = Math.round(S.h * S.dpr); };
    const draw = () => { if (!S.data) return; g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, S.w, S.h); try { o.draw(g, S, PK.ink); } catch (e) { console.error("[section]", e); } };
    const refresh = () => { try { S.data = o.data ? o.data(S) : null; } catch (_) { S.data = null; } size(); draw(); };
    cv.addEventListener("click", (e) => { const r = cv.getBoundingClientRect(); if (o.tap) { o.tap(e.clientX - r.left, e.clientY - r.top, S); draw(); } });
    addEventListener("resize", () => { size(); draw(); }); addEventListener("pk:store", refresh);
    new ResizeObserver(() => { size(); draw(); }).observe(cv);
    refresh(); return { S, refresh };
  };

  PL = PK.place({ scene, now, shelves, desk: { title: "Everything in the house", note: "Your rooms, your projects, what you own and the seasonal jobs" } });
  addEventListener("hearth:photos", () => { if (PL) PL.refresh(); });
  addEventListener("pk:store", () => { if (PL) PL.refresh(); });
  addEventListener("hearth:desk", () => { if (PL) PL.refresh(); });
  window.__hearthRoom = { choose: (id) => choose(id, PL && PL.scene ? PL.scene.S : null), sel: () => sel, at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), places: PLACES, step: (d) => step(d, PL && PL.scene ? PL.scene.S : null) };
})();

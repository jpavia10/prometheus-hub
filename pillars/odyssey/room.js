/* Odyssey's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is a cabin with a long window over the sea, a suitcase on the
   floor and a little house on the sill. The window is the thing you use: your own trip photos (photos.js) are in it, drawn exactly on
   the painted glass, a slow drift on each and the next one fading in. Drag across the glass for another trip, tap it to open that trip's
   file at that photo. Tap the suitcase to file a new trip; tap the little house for home base and the house checks before you leave.
   The house and the suitcase handle stand in front of the glass, so they are drawn again over the photo from the painting itself.
   Reads the trips in this browser (prometheus.odyssey.trips) and the photos and routes Odyssey ships; writes nothing.
   It also hosts the travel globe (stage.js) inside the tools, as "Your travel world". */
(function () {
  "use strict";
  const PK = window.PK, O = window.ODYSSEY_APP; if (!PK || !PK.place || !O) return;
  const { h } = PK, W = 1080, H = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const uv = (x, y) => [x / W, y / H], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const d12 = (s) => new Date(s + "T12:00:00"), monY = (s) => { const d = d12(s); return `${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const today = PK.day(), plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  /* a tool can sit in a section a phone hides until it is picked (kit/kit.js): open its section, then bring it to the top */
  const scrollTo = (sel) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };

  /* ---------- the painted window, the suitcase and the little house (painting px, traced 22 Dec 2026) ---------- */
  const GLASS = [uv(-4, 524), uv(936, 622), uv(790, 995), uv(-4, 1069)];
  const HOUSE = [[639, 1032], [650, 1000], [671, 984], [706, 935], [740, 927], [776, 955], [786, 995], [802, 1010], [826, 1040], [782, 1052], [660, 1052]].map(([x, y]) => uv(x, y));
  const HANDLE = [[[359, 966], [427, 966], [427, 984], [359, 984]], [[358, 978], [373, 978], [373, 1072], [358, 1072]], [[412, 978], [428, 978], [428, 1072], [412, 1072]]].map((p) => p.map(([x, y]) => uv(x, y)));
  const CASE = [uv(330, 1095), uv(515, 1095), uv(515, 1330), uv(330, 1330)];
  const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const scr = (S, P) => P.map((p) => S.at(p[0], p[1]));
  const painting = new Image(); painting.decoding = "async"; painting.src = "../../art/worlds/world_odyssey.webp";

  /* ---------- the trips in the window: the ones with photos, newest first ---------- */
  const withPhotos = () => O.trips().filter((t) => O.photos(t.id).length).sort((a, b) => b.start.localeCompare(a.start));
  let ti = 0, pi = 0, since = 0, fadeFrom = null, fadeAt = -9, dragX = 0, dragging = false;
  const trip = () => { const l = withPhotos(); return l.length ? l[((ti % l.length) + l.length) % l.length] : null; };
  const photo = () => { const t = trip(); if (!t) return null; const ps = O.photos(t.id); return ps[((pi % ps.length) + ps.length) % ps.length]; };
  const imgs = new Map();
  function img(p) { let im = imgs.get(p.id); if (!im) { im = new Image(); im.decoding = "async"; im.src = "photos/" + p.id + ".webp"; imgs.set(p.id, im); if (imgs.size > 8) imgs.delete(imgs.keys().next().value); } return im; }
  function show(dt, dp, S) { const was = photo(); if (dt) { ti += dt; pi = 0; } else pi += dp; const now = photo(); if (!now || (was && now.id === was.id)) return; fadeFrom = was; fadeAt = S ? S.t : 0; since = S ? S.t : 0; img(now); const t = trip(), ps = t ? O.photos(t.id) : []; if (ps.length > 1) img(ps[(pi + 1) % ps.length]); if (PL) PL.refresh(); }

  /* the photo cut to the window's shape, drifting slowly (a canvas the size of the glass, made each frame from the loaded photo) */
  const view = document.createElement("canvas"); view.width = 840; view.height = 400; const vg = view.getContext("2d");
  function cut(g, im, drift) {
    const A = 840 / 400, iw = im.naturalWidth, ih = im.naturalHeight; if (!iw) return false;
    let sw = iw, sh = iw / A; if (sh > ih) { sh = ih; sw = ih * A; } const z = 1 + 0.08 * drift; sw /= z; sh /= z;
    const sx = (iw - sw) * (0.5 + 0.35 * Math.sin(drift * 2.1)), sy = (ih - sh) * (ih > iw ? 0.3 : 0.5);
    g.drawImage(im, sx, sy, sw, sh, 0, 0, 840, 400); return true;
  }
  /* a photo on the glass: clipped to the glass's own outline, in strips fine enough that the slant shows no seams (a wide screen needs many) */
  /* drawn whole onto a layer first and only then faded, so the strips' small overlaps never show as lines */
  const layer = document.createElement("canvas"), lg = layer.getContext("2d");
  function onGlass(g, pic, q, shade, alpha, S) {
    const w = Math.round(S.w * S.dpr), ht = Math.round(S.h * S.dpr); if (layer.width !== w || layer.height !== ht) { layer.width = w; layer.height = ht; }
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, w, ht); lg.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    const n = Math.round(clamp(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 8, 24, 140));
    lg.save(); lg.beginPath(); q.forEach((v, k) => (k ? lg.lineTo(v[0], v[1]) : lg.moveTo(v[0], v[1]))); lg.closePath(); lg.clip(); PK.onQuad(lg, pic, q, n, shade); lg.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha; g.drawImage(layer, 0, 0); g.restore();
  }
  function overGlass(x, y, S) { return inside(x, y, scr(S, GLASS)); }
  function overHouse(x, y, S) { return inside(x, y, scr(S, HOUSE)); }
  function overCase(x, y, S) { const q = scr(S, CASE); return x > q[0][0] && x < q[1][0] && y > q[0][1] - 110 && y < q[2][1]; }
  /* a piece of the painting drawn again exactly where it is, clipped to its own outline */
  function again(g, S, poly) {
    if (!painting.complete || !painting.naturalWidth) return; const P = scr(S, poly), u0 = poly[0][0], v0 = poly[0][1], a = S.at(u0, v0), b = S.at(u0 + 0.05, v0), c = S.at(u0, v0 + 0.05);
    g.save(); g.beginPath(); P.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
    const sx = (b[0] - a[0]) / (0.05 * W), sy = (c[1] - a[1]) / (0.05 * H); g.setTransform(sx * S.dpr, 0, 0, sy * S.dpr, (a[0] - u0 * W * sx) * S.dpr, (a[1] - v0 * H * sy) * S.dpr);
    g.drawImage(painting, 0, 0); g.restore(); g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  }

  const scene = {
    label: "The window shows your trips in your own photos: drag across it for another trip, tap it to open that trip. Tap the suitcase to file a new trip, the little house for home base.",
    init(S) { const p = photo(); if (p) img(p); },
    grab(x, y, S) { return overGlass(x, y, S) && !overHouse(x, y, S); },
    hover(x, y, S) { S.canvas.style.cursor = overGlass(x, y, S) || overHouse(x, y, S) || overCase(x, y, S) ? "pointer" : "default"; },
    drag(x, y, dx, dy, S, held) { if (!held) return; dragging = true; dragX += dx; },
    release(x, y, S) { if (dragging && Math.abs(dragX) > 36) show(dragX < 0 ? 1 : -1, 0, S); dragging = false; dragX = 0; },
    tap(x, y, S) {
      if (overHouse(x, y, S)) return scrollTo("#o-home");
      if (overGlass(x, y, S)) { const t = trip(), p = photo(); if (t) O.openTrip(t.id, p && p.id); return; }
      if (overCase(x, y, S)) return scrollTo("#o-form");
    },
    draw(g, S) {
      const p = photo(); if (!p) return; const im = img(p), t = S.t;
      if (!S.still && t - since > 7.5) { since = t; show(0, 1, S); }
      const drift = S.still ? 0.4 : ((t - since) / 7.5);
      const q = scr(S, GLASS), wob = dragging ? clamp(dragX / 300, -0.3, 0.3) : 0;
      const shade = (k) => -0.22 * Math.exp(-k * 9) - 0.18 * Math.exp(-(1 - k) * 7);
      const fa = S.still ? 1 : clamp((t - fadeAt) / 1.1, 0, 1);
      if (fadeFrom && fa < 1 && img(fadeFrom).complete && cut(vg, img(fadeFrom), 1)) onGlass(g, view, q, shade, 0.94 * S.fade, S);
      if (im.complete && cut(vg, im, drift + wob)) onGlass(g, view, q, shade, 0.94 * fa * S.fade, S);
      g.globalAlpha = S.fade;
      /* the glass: a pale sheen high up and a slow reflection crossing it */
      g.save(); g.beginPath(); q.forEach((v, k) => (k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.clip();
      const top = Math.min(q[0][1], q[1][1]), bot = Math.max(q[2][1], q[3][1]), sh = g.createLinearGradient(0, top, 0, bot); sh.addColorStop(0, "rgba(220,240,245,.16)"); sh.addColorStop(0.5, "rgba(220,240,245,0)"); sh.addColorStop(1, "rgba(10,30,40,.18)"); g.fillStyle = sh; g.fillRect(q[0][0], top, q[1][0] - q[0][0], bot - top);
      if (!S.still) { const span = q[1][0] - q[0][0], x = q[0][0] + ((t * 0.035) % 1.4 - 0.2) * span, r = g.createLinearGradient(x - 60, 0, x + 60, 0); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.5, "rgba(255,255,255,.07)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.transform(1, 0, -0.35, 1, 0, 0); g.fillRect(x - 60 + top * 0.35, top, 120, bot - top); }
      g.restore();
      /* what stands in front of the glass, from the painting itself */
      again(g, S, HOUSE); for (const hd of HANDLE) again(g, S, hd);
      const tr = trip(), cap = `${p.cap}`, when = monY(p.at), x0 = Math.max(q[3][0] + 14, 12), y0 = innerWidth > innerHeight * 1.05 ? Math.max(q[0][1], 64) + 14 : Math.min(q[3][1], q[2][1]) - 46;   /* a wide screen: up in the glass, clear of the card */
      g.font = "500 13px system-ui, -apple-system, Segoe UI, sans-serif"; const maxW = Math.min(innerWidth - 24, (q[2][0] - x0) * 0.62); let c1 = cap; while (c1.length > 4 && g.measureText(c1).width > maxW - 24) c1 = c1.slice(0, -2); if (c1 !== cap) c1 = c1.trimEnd() + "…";
      const w1 = Math.max(g.measureText(c1).width, g.measureText(tr ? `${tr.name.split(/ — | – /)[0]} · ${when}` : when).width) + 24;
      g.fillStyle = "rgba(6,13,19,.72)"; g.beginPath(); g.roundRect(x0, y0, w1, 40, 10); g.fill();
      g.fillStyle = "#fbf1dd"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(c1, x0 + 12, y0 + 13); g.fillStyle = "#f4d494"; g.fillText(tr ? `${tr.name.split(/ — | – /)[0]} · ${when}` : when, x0 + 12, y0 + 29);
    },
  };

  /* ---------- the next thing ---------- */
  function ahead() { return O.trips().filter((t) => t.end >= today).sort((a, b) => a.start.localeCompare(b.start))[0] || null; }
  function now() {
    const nx = ahead(), tr = trip();
    const file = { label: "File a trip", go: () => scrollTo("#o-form") };
    if (nx && nx.start <= today) { const d = Math.round((d12(today) - d12(nx.start)) / 864e5) + 1; return { kicker: "You're away", title: nx.name, sub: `Day ${d} of ${O.nights(nx) + 1} · home ${O.longDate(nx.end)}`, progress: d / (O.nights(nx) + 1), action: "Open the trip file", go: () => O.openTrip(nx.id) }; }
    if (nx) { const n = Math.round((d12(nx.start) - d12(today)) / 864e5); return { kicker: "Your next trip", title: nx.name, sub: `Leaves ${O.longDate(nx.start)} · ${n === 0 ? "today" : n === 1 ? "tomorrow" : "in " + n + " days"} · ${plural(O.nights(nx), "night")}`, action: "Get ready to go", go: () => O.openTrip(nx.id), also: file }; }
    if (tr) { const n = O.photos(tr.id).length; return { kicker: "In the window", title: tr.name, sub: `${O.span(tr)} · ${plural(O.nights(tr) + 1, "day")} · ${plural(n, "photo")}`, action: "Open this trip", go: () => { const p = photo(); O.openTrip(tr.id, p && p.id); }, also: file }; }
    return { kicker: "Nowhere yet", title: "File your first trip", sub: "Dates, where to, and who's coming. Odyssey writes the packing list and the house checks.", action: "File a trip", go: () => scrollTo("#o-form") };
  }

  /* ---------- the shelves ---------- */
  const daySeed = Math.floor(Date.now() / 864e5);
  function road(g, w, ht, r) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#1a3140"); bg.addColorStop(1, "#0a141c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const pts = [[34, ht - 40], [w * 0.36, ht * 0.62], [w * 0.55, ht * 0.7], [w - 40, ht * 0.3]];
    g.strokeStyle = "rgba(244,212,148,.25)"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); g.stroke();
    g.strokeStyle = "#f4d494"; g.lineWidth = 2.5; g.setLineDash([10, 9]); g.stroke(); g.setLineDash([]);
    for (const [x, y, k] of [[pts[0][0], pts[0][1], 7], [pts[3][0], pts[3][1], 9]]) { g.fillStyle = "#fbf1dd"; g.beginPath(); g.arc(x, y, k, 0, 7); g.fill(); }
    g.fillStyle = "#fbf1dd"; g.font = `600 44px ${SERIF}`; g.textAlign = "right"; g.fillText(String(r.miles), w - 26, ht - 34); g.font = `italic 500 20px ${SERIF}`; g.fillStyle = "#f4d494"; g.fillText("miles there and back", w - 26, ht - 12);
  }
  function soon(g, w, ht, t) {
    const n = Math.max(0, Math.round((d12(t.start) - d12(today)) / 864e5)), bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2a3a2a"); bg.addColorStop(1, "#0b1510"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#f4d494"; g.textAlign = "left"; g.font = `600 ${n > 99 ? 64 : 84}px ${SERIF}`; g.fillText(t.start <= today ? "Now" : String(n), 26, ht * 0.62);
    g.font = `italic 500 24px ${SERIF}`; g.fillStyle = "#fbf1dd"; g.fillText(t.start <= today ? "you're away" : n === 1 ? "day to go" : "days to go", 30, ht * 0.62 + 34);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#183041"); bg.addColorStop(1, "#08121c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#f4d494"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["form", "File a new trip", "Packing list and house checks, made from it", "#o-form", "M-30 -18h60v44h-60z M-12 -18v-10h24v10 M-30 2h60"],
    ["lockup", "Before you leave the house", "Water, heat, pets, mail", "#o-lockup-v2", "M-34 4l34 -30 34 30 M-24 -4v34h48v-34 M-6 30v-16h12v16"],
    ["atlas", "Every place you've been", "On one map, each trip in its colour", "#o-atlas", "M-36 -22l24 -8 24 8 24 -8v52l-24 8 -24 -8 -24 8z M-12 -30v52 M12 -22v52"],
    ["globe", "Your travel world", "The globe turns from trip to trip", "#o-globe", "M0 0m-32 0a32 32 0 1 0 64 0a32 32 0 1 0 -64 0 M-32 0h64 M0 -32c18 18 18 46 0 64 M0 -32c-18 18 -18 46 0 64"],
    ["home", "Home base", "Where every trip starts and ends", "#o-home", "M-30 6l30 -26 30 26 M-22 0v28h44v-28"],
  ];
  function shelves() {
    const trips = withPhotos(), all = O.trips(), OD = window.ODYSSEY_DATA;
    const best = trips.map((t, k) => { const ps = O.photos(t.id); return { t, p: ps[(daySeed + k * 3) % ps.length] }; }).sort((a, b) => ((a.t.id.length * 7 + daySeed) % 5) - ((b.t.id.length * 7 + daySeed) % 5)).slice(0, 12);
    const upcoming = all.filter((t) => t.end >= today).sort((a, b) => a.start.localeCompare(b.start));
    return [
      upcoming.length ? { id: "ahead", title: "Coming up", shape: "wide", items: upcoming.map((t) => ({ id: t.id, title: t.name, sub: `${O.span(t)} · ${plural(O.nights(t), "night")}`, art: { sig: "a" + t.id + today, draw: (g, w, ht) => soon(g, w, ht, t) }, open: () => O.openTrip(t.id) })) } : null,
      trips.length ? { id: "trips", title: "Trips you've taken", note: "Your own photos, newest first", shape: "wide", items: trips.map((t) => ({ id: t.id, title: t.name.split(/ — | – /)[0], sub: `${monY(t.start)} · ${plural(O.nights(t) + 1, "day")}`, art: { src: "photos/t/" + O.photos(t.id)[0].id + ".webp" }, open: () => O.openTrip(t.id) })) } : null,
      best.length ? { id: "photos", title: "A photo from each trip", note: "Different ones every day", shape: "square", items: best.map(({ t, p }) => ({ id: p.id, title: p.cap, sub: t.name.split(/ — | – /)[0], art: { src: "photos/t/" + p.id + ".webp" }, open: () => O.openTrip(t.id, p.id) })) } : null,
      OD && OD.routes && OD.routes.length ? { id: "routes", title: "Close to home", note: "The runs you make from the mountain", shape: "wide", items: OD.routes.map((r) => ({ id: r.dest, title: r.dest, sub: r.inferred ? "Worked out from your notes" : "Your route", art: { sig: "r" + r.dest + r.miles, draw: (g, w, ht) => road(g, w, ht, r) }, open: () => scrollTo("#o-routes") })) } : null,
      { id: "tools", title: "Before you go", shape: "square", items: TOOLS.map(([id, t, s, sel, d]) => ({ id, title: t, sub: s, art: { sig: "d" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => scrollTo(sel) })) },
    ];
  }

  /* ---------- the globe (stage.js) lives with the tools now ---------- */
  const globeBox = h("section.glass.span-12.o-globe", { id: "o-globe", "aria-label": "Your travel world" }, h("h2", null, "Your travel world"), h("p.stat-s", null, "Every trip on a globe, in the order you took them. Tap it for the next trip."), h("div.o-globe-frame"));
  const grid = document.querySelector("#app .grid"); if (grid) grid.append(globeBox);   /* last, so the trip files and the index keep their sections */
  window.ODYSSEY_GLOBE_MOUNT = function (o) {
    const frame = globeBox.querySelector(".o-globe-frame"), cv = h("canvas", { role: "img", "aria-label": o.label || "Your travel world" }); frame.append(cv);
    const g = cv.getContext("2d"), cs = getComputedStyle(document.body), S = { w: 1, h: 1, dpr: 1, t: 0, dt: 0.016, still: STILL, ptr: { x: -1, y: -1 }, canvas: cv, layer: frame, data: null, accent: cs.getPropertyValue("--accent").trim() || "#9fd4d0", accent2: cs.getPropertyValue("--accent-2").trim() || "#f4d494", tick: 0 };
    let raf = 0, seen = false, last = 0;
    const size = () => { const r = cv.getBoundingClientRect(); S.w = Math.max(1, r.width); S.h = Math.max(1, r.height); S.dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(S.w * S.dpr); cv.height = Math.round(S.h * S.dpr); };
    const frameOnce = () => { g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, S.w, S.h); try { o.draw(g, S, PK.ink); } catch (e) { console.error("[globe]", e); } };
    const loop = (t) => { raf = 0; if (!seen || document.hidden) return; S.dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; S.t += S.dt; frameOnce(); if (!STILL) raf = requestAnimationFrame(loop); };
    const refresh = () => { try { S.data = o.data ? o.data(S) : null; } catch (e) { S.data = null; } if (STILL || !raf) frameOnce(); };
    cv.addEventListener("click", (e) => { const r = cv.getBoundingClientRect(); if (o.tap) { o.tap(e.clientX - r.left, e.clientY - r.top, S); refresh(); } });
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: "80px" }).observe(cv);
    addEventListener("resize", () => { size(); frameOnce(); }); addEventListener("pk:store", refresh);
    /* the globe can be mounted in a section that is not showing yet (1 x 1): size it when its section opens */
    if (window.ResizeObserver) new ResizeObserver(() => { size(); frameOnce(); }).observe(cv);
    size(); if (o.init) o.init(S, PK.ink); refresh(); window.__odysseyGlobe = { S, section: globeBox, canvas: cv }; return { S, refresh };
  };

  const PL = PK.place({ scene, now, shelves, desk: { title: "Your trips and the house", note: "Every trip file, the routes, the atlas and the checks before you go" } });
  window.__odyRoom = { trip, photo, next: () => show(1, 0, PL && PL.scene ? PL.scene.S : null), at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), glass: GLASS, house: HOUSE };
})();

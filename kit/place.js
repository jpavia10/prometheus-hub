/* Place (docs/architecture/PLACE.md; Claude, 21 Dec 2026): the layout for a pillar that opens as a place instead of a page of panels. It replaces, for the pillars
   that ask for it with <body data-place>, the crest, the boxed stage and the row of counters:

     the painting, whole          kit/world.js, with the painted object itself alive (the scene, drawn exactly on it)
     one thing to do next         the main button; it remembers where you were
     shelves                      things already here to open, before anything of yours is added
     your things                  the pillar's own #app, every tool as it was

   The page holds each part's room from the first paint:
     <section class="hero">…</section>
     <section class="pk-stage" data-stage-slot …>…</section>
     <section class="place-now" data-place-now></section>
     <section class="place-shelves" data-place-shelves></section>
     <main id="app">
   body[data-focus="0.5"] is the height of the painted object in its painting (0 top, 1 bottom); body[data-band="0.4"] is where that
   height goes on the screen. A wide screen shows only a band of the painting.

   PK.place({
     scene:   { label, data?, init?(S,I), draw(g,S,I), tap?(x,y,S), grab?(x,y,S), drag?(x,y,dx,dy,S), release?(x,y,S) },
     now():   { kicker, title, sub?, progress? (0..1), action, go(), also?: { label, go() } },
     shelves(): [{ id, title, note?, shape: "book"|"wide"|"square", items: [{ id, title, sub?, tag?, progress?, art, open() }] }],
     desk:    { title, note? }
   }) -> { refresh() }
   art is { src } for a picture or { draw(g, w, h, I) } for one drawn here, once, when it first comes into view.
   In a scene: S.at(u, v) is where that point of the painting is on the screen now; S.per(n) is n of the painting's width in px.
   PK.leaf(g, picture, n, edge, shade) draws a picture bent along its width (a page, a curtain, a canvas on an easel). */
(function () {
  "use strict";
  const PK = window.PK; if (!PK || !document.body.hasAttribute("data-place")) return;
  const { h } = PK, body = document.body, embed = document.documentElement.classList.contains("is-embed");
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- the bar: one line over the painting ---------- */
  const bar = $(".bar"), back = bar && $("a.back:not(.cal-room)", bar), wb = bar && $(".pk-world-btn", bar);
  if (back) { back.classList.add("place-back"); back.setAttribute("aria-label", "Back to the city"); }
  const core = $(".pk-dock .pk-core span"); if (core) { core.textContent = "City"; core.parentNode.setAttribute("aria-label", "Back to the city"); }
  if (wb) { const word = () => { const on = body.classList.contains("pk-world-peek"); wb.setAttribute("aria-label", on ? "Show the page again" : "See only the painting"); const t = on ? "Back" : "View"; if (wb.textContent !== t) wb.textContent = t; }; word(); new MutationObserver(word).observe(body, { attributes: true, attributeFilter: ["class"] }); }
  const lede = $(".hero .lede"), foot = $(".foot");
  if (lede && foot) { const more = $(".hero .pk-more"); if (more) more.remove(); lede.classList.remove("lede"); foot.before(h("details.place-about", null, h("summary", null, "About this room"), lede)); }

  const solid = () => body.classList.toggle("place-down", (scrollY || 0) > innerHeight * 0.4); addEventListener("scroll", solid, { passive: true }); solid();

  /* ---------- where the painting is ---------- */
  const W = 1080, H = 1935, focus = parseFloat(body.dataset.focus) || 0.5;
  function flat(u, v) {        // the same framing with no living painting (no WebGL, or not here yet)
    const s = Math.max(innerWidth / W, innerHeight / H), f = innerHeight / (H * s), band = Math.min(focus / f, parseFloat(body.dataset.band) || 0.4);
    return [u * W * s + (innerWidth - W * s) / 2, (v - focus) * H * s + band * innerHeight - (scrollY || 0) * 0.23, W * s];
  }
  const at = (u, v) => (window.PKWorld && PKWorld.project ? PKWorld.project(u, v, PKWorld.depth(u, v)) : flat(u, v));
  const setFlat = () => { const [, y] = flat(0, 0); body.style.setProperty("--place-bg-y", Math.round(y) + "px"); };
  setFlat(); addEventListener("resize", setFlat, { passive: true });

  /* PK.leaf: a picture drawn in n upright strips between two curves. edge(t) -> [topX, topY, bottomX, bottomY] at t from 0 to 1 along
     its width; shade(t) -> -1 (dark) .. 1 (lit). Strips overlap by a hair so no line shows between them. */
  PK.leaf = function (g, pic, n, edge, shade) {
    const pw = pic.width, ph = pic.height, sw = pw / n, E = []; for (let i = 0; i <= n; i++) E.push(edge(i / n));
    for (let i = 0; i < n; i++) {
      const a = E[i], b = E[i + 1], px = Math.max(0.6, Math.hypot(b[0] - a[0], b[1] - a[1])), lap = 1.6 + Math.hypot((b[2] - b[0]) - (a[2] - a[0]), (b[3] - b[1]) - (a[3] - a[1])), w = Math.min(sw * (i < n - 1 ? 1 + lap / px : 1), pw - i * sw);   // strips overlap by as much as their slants differ, so no gap shows at the foot
      g.save(); g.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw, (a[2] - a[0]) / ph, (a[3] - a[1]) / ph, a[0], a[1]); g.drawImage(pic, i * sw, 0, w, ph, 0, 0, w, ph); g.restore();
    }
    if (!shade) return;
    /* the light on it, in one pass: a gradient from one edge to the other inside its outline. A leaf folded over itself is shaded strip by strip. */
    const ink = (s) => (s < 0 ? `rgba(24,12,4,${Math.min(0.85, -s).toFixed(3)})` : `rgba(255,240,205,${Math.min(0.6, s).toFixed(3)})`), mid = E.map((e) => (e[0] + e[2]) / 2), span = mid[n] - mid[0], way = Math.sign(span);
    if (Math.abs(span) > 4 && mid.every((m, i) => !i || (m - mid[i - 1]) * way > 0)) {
      const gr = g.createLinearGradient(mid[0], 0, mid[n], 0); for (let i = 0; i <= n; i++) gr.addColorStop(Math.max(0, Math.min(1, (mid[i] - mid[0]) / span)), ink(shade(i / n)));
      g.beginPath(); E.forEach((e, i) => (i ? g.lineTo(e[0], e[1]) : g.moveTo(e[0], e[1]))); for (let i = n; i >= 0; i--) g.lineTo(E[i][2], E[i][3]); g.closePath(); g.fillStyle = gr; g.fill(); return;
    }
    for (let i = 0; i < n; i++) { const a = E[i], b = E[i + 1], s = shade((i + 0.5) / n); if (Math.abs(s) < 0.01) continue; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[2], b[3]); g.lineTo(a[2], a[3]); g.closePath(); g.fillStyle = ink(s); g.fill(); }
  };
  /* a picture on a flat thing seen at an angle: four corners of the painting, clockwise from the top left */
  PK.onQuad = function (g, pic, q, n, shade) { const L = (a, b, t) => a + (b - a) * t; PK.leaf(g, pic, n || 12, (t) => [L(q[0][0], q[1][0], t), L(q[0][1], q[1][1], t), L(q[3][0], q[2][0], t), L(q[3][1], q[2][1], t)], shade); };

  PK.place = function (o) {
    const now = $("[data-place-now]"), shelves = $("[data-place-shelves]"), main = $("#app");
    let scene = null;
    if (o.scene && !embed && PK.stage) {
      const init = o.scene.init, draw = o.scene.draw;
      scene = PK.stage({ data: () => 1, ...o.scene, bare: true, readouts: null,
        init(S, I) { S.at = at; S.per = (n) => at(0, focus)[2] * n; if (init) init(S, I); },
        draw(g, S, I) { const past = Math.max(0, Math.min(1, (scrollY || 0) / (innerHeight * 0.55))); if (past >= 1 || body.classList.contains("pk-world-peek") && o.scene.hideInView) return; g.globalAlpha = 1 - past; S.fade = 1 - past; draw(g, S, I); g.globalAlpha = 1; } });
    }

    /* with motion turned off a scene draws once; its own pictures may land after that, so it is drawn again as they do */
    if (scene && scene.S.still) for (const ms of [250, 700, 1500, 3000, 6000]) setTimeout(() => { try { scene.frame(); } catch (_) { /* its next change will */ } }, ms);

    /* ---------- the next thing ---------- */
    function paintNow() {
      if (!now || !o.now) return; const n = o.now(); if (!n) { now.hidden = true; return; } now.hidden = false;
      const sig = JSON.stringify([n.kicker, n.title, n.sub, n.progress > 0, n.action, n.also && n.also.label]);
      if (now.dataset.sig === sig) { now.__n = n; const b = $(".place-bar > span", now); if (b) { b.style.width = `${Math.round(n.progress * 1000) / 10}%`; b.parentNode.setAttribute("aria-valuenow", String(Math.round(n.progress * 100))); } return; }   // only the bar moved: the button under a finger stays the same button
      now.dataset.sig = sig; now.__n = n;
      const had = now.contains(document.activeElement);
      now.replaceChildren(h("div.place-card", null,
        h("p.place-kicker", null, n.kicker || ""), h("h2.place-title", null, n.title), n.sub ? h("p.place-sub", null, n.sub) : null,
        n.progress > 0 ? h("span.place-bar", { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(n.progress * 100)), "aria-label": "How far you are" }, h("span", { style: `width:${Math.round(n.progress * 1000) / 10}%` })) : null,
        h("div.place-acts", null, h("button.place-go", { type: "button", onclick: () => now.__n.go() }, n.action), n.also ? h("button.place-also", { type: "button", onclick: () => now.__n.also.go() }, n.also.label) : null)));
      if (had) $(".place-go", now).focus({ preventScroll: true });
    }

    /* ---------- the shelves ---------- */
    const see = "IntersectionObserver" in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { see.unobserve(e.target); if (e.target.__art) { e.target.__art(); e.target.__art = null; } } }, { rootMargin: "300px 500px" }) : null;
    const open = new Map(), drawn = new Map();
    function artOf(key, a, shape) {
      if (!a) return h("span.place-art");
      if (a.src) return h("img.place-art", { src: a.src, alt: "", loading: "lazy", decoding: "async" });
      let c = drawn.get(key); if (c && c.__sig === a.sig) return c;
      c = h("canvas.place-art", { "aria-hidden": "true" }); c.__sig = a.sig; drawn.set(key, c);
      const [w, ht] = shape === "book" ? [240, 360] : shape === "wide" ? [480, 270] : [320, 320]; c.width = w; c.height = ht;
      const run = () => { try { a.draw(c.getContext("2d"), w, ht, PK.ink); } catch (e) { console.error("[place art]", key, e); } };
      if (see) { c.__art = run; see.observe(c); } else run();
      return c;
    }
    function paintShelves() {
      if (!shelves || !o.shelves) return; let list = (o.shelves() || []).filter((s) => s && s.items && s.items.length);
      /* his things first (22 Dec 2026, second-room brief): the sourced reference shelf goes last, under the plain name of what it opens */
      /* before the answers are fetched (kit/refs.js loads them when asked), the shelf still offers them: one card that opens "Look it up" */
      if (!list.some((s) => s.id === "refs") && document.querySelector('script[type="text/x-pk-refs"]'))
        list.push({ id: "refs", title: "Look it up", shape: "square", items: [{ id: "search", title: "Search the answers", sub: "From manuals, laws and official pages", art: { sig: "lookup", draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(3, w / 40); g.lineCap = "round"; g.beginPath(); g.arc(w * 0.46, ht * 0.44, w * 0.17, 0, Math.PI * 2); g.moveTo(w * 0.58, ht * 0.57); g.lineTo(w * 0.72, ht * 0.71); g.stroke(); } },
          open: () => { if (window.PK_REFS && PK_REFS.load) PK_REFS.load(); const box = document.getElementById("look-it-up"); if (box) { if (PK.reveal) PK.reveal(box); else box.scrollIntoView({ block: "start" }); const q = box.querySelector("input"); if (q) setTimeout(() => q.focus({ preventScroll: true }), 400); } } }] });
      const refs = list.filter((s) => s.id === "refs"); list = list.filter((s) => s.id !== "refs").concat(refs.map((s) => ({ ...s, title: "Look it up", note: "Answers with the page each came from", items: s.items.map((i) => ({ ...i, sub: String(i.sub || "").replace(/^(\d+) sourced lines?( · )?/, (m, n, dot) => `${n} answer${n === "1" ? "" : "s"}${dot || ""}`) })) })));
      const sig = JSON.stringify(list.map((s) => [s.id, s.title, s.note, s.shape, s.items.map((i) => [i.id, i.title, i.sub, i.tag, i.progress, i.on, i.art && (i.art.src || i.art.sig)])]));
      open.clear(); list.forEach((s) => s.items.forEach((i) => open.set(s.id + "/" + i.id, i.open)));
      if (shelves.dataset.sig === sig) return; shelves.dataset.sig = sig;
      const at0 = {}; shelves.querySelectorAll(".place-row").forEach((r) => { at0[r.dataset.shelf] = r.scrollLeft; });
      const f = document.activeElement, fk = f && shelves.contains(f) ? f.dataset.item : null;
      shelves.replaceChildren(...list.map((s) => h("section.place-shelf", { "aria-label": s.title, "data-shape": s.shape || "square" },
        h("header", null, h("h2", null, s.title), s.note ? h("p", null, s.note) : null),
        h("ul.place-row", { "data-shelf": s.id }, ...s.items.map((i) => h("li", null,
          h("button.place-item" + (i.on ? ".on" : ""), { type: "button", "data-item": s.id + "/" + i.id, "aria-pressed": i.on === undefined ? null : String(!!i.on) }, h("span.place-frame", null, artOf(s.id + "/" + i.id, i.art, s.shape), i.tag ? h("i.place-tag", null, i.tag) : null, i.progress > 0 ? h("span.place-bar", null, h("span", { style: `width:${Math.min(100, Math.round(i.progress * 100))}%` })) : null),
            h("b", null, i.title), i.sub ? h("span.place-isub", null, i.sub) : null)))))));
      shelves.querySelectorAll(".place-row").forEach((r) => { if (at0[r.dataset.shelf]) r.scrollLeft = at0[r.dataset.shelf]; });
      shelves.querySelectorAll('[aria-pressed="null"]').forEach((b) => b.removeAttribute("aria-pressed"));
      if (fk) { const b = shelves.querySelector(`[data-item="${CSS.escape(fk)}"]`); if (b) b.focus({ preventScroll: true }); }
    }
    if (shelves) shelves.addEventListener("click", (e) => { const b = e.target.closest("[data-item]"), go = b && open.get(b.dataset.item); if (go) go(b); });

    if (o.desk && main) main.before(h("header.place-desk", null, h("h2", null, o.desk.title), o.desk.note ? h("p", null, o.desk.note) : null));
    let q = 0; const refresh = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; paintNow(); paintShelves(); }); };
    paintNow(); paintShelves();
    addEventListener("pk:store", refresh); addEventListener("pk:bus", refresh); addEventListener("pk:refs", refresh); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh);   // the reference files are listed after the room's own script addEventListener("storage", refresh); addEventListener("focus", refresh); document.addEventListener("visibilitychange", refresh);
    return { refresh, scene, now: paintNow };
  };

  /* The older "cockpit" decks (kit/*-cockpit.js) mount at the very top of #app, so the gold button used to land on a simulator with
     made-up numbers instead of the pillar's own tools (22 Dec 2026, second-room brief: "'Example' sliders in Garage, Agora, Bastion and
     Icarus: use his real numbers or remove them"; the fresh-eyes review found the same in the rest). On a place: the decks built on example
     numbers are not shown; the ones that are toys or read his own records (the keyboard, the arcade, the focus sound, the trip radar, the
     AI board, the health rings) stay; every other deck moves to the end of the tools
     in one closed fold, "Something to play with", where it still works and still opens from a link. */
  const DROP = /^(garage|selling|bastion|icarus|hearth|aether|quartermaster|atlas|aegis|hermes|polis|records|argus|observatory|foundry)$/, pillarId = body.dataset.pillar || "", KEEP = /^(mythos|kin|ambrosia|demeter|artemis|continuity|privacy)$/;
  function tidyDecks() {
    const app = $("#app"); if (!app || KEEP.test(pillarId)) return;
    const decks = [...app.querySelectorAll(":scope > .pk-cockpit-deck")]; if (!decks.length) return;
    if (DROP.test(pillarId)) { decks.forEach((d) => d.remove()); return; }
    let fold = $(":scope > details.place-more", app);
    if (!fold) { fold = h("details.place-more", null, h("summary", null, h("b", null, "Something to play with"), h("span", null, "A toy that goes with this room"))); app.append(fold); }
    decks.forEach((d) => fold.append(d));
    const look = $(":scope > .pk-lookup", app); if (look) app.append(look);
  }
  if ($("#app") && !embed) { tidyDecks(); new MutationObserver(tidyDecks).observe($("#app"), { childList: true }); addEventListener("load", tidyDecks); }

  /* A pillar's older picture (its stage.js) kept with the tools (22 Dec 2026): PK.inset(frame, o) draws the same { label, data, draw,
     tap, init } in a canvas of its own inside frame, animating only while it is on screen. A place points PK.stage's first call here. */
  PK.inset = function (frame, o) {
    const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
    const cv = h("canvas", { role: "img", "aria-label": o.label || "" }); frame.append(cv);
    const g = cv.getContext("2d"), cs = getComputedStyle(body), S = { w: 1, h: 1, dpr: 1, t: 0, dt: 0.016, still: STILL, ptr: { x: -1, y: -1 }, canvas: cv, layer: frame, data: null, accent: cs.getPropertyValue("--accent").trim() || "#f4d494", accent2: cs.getPropertyValue("--accent-2").trim() || "#9fd4d0", tick: 0 };
    let raf = 0, seen = false, last = 0;
    const size = () => { const r = cv.getBoundingClientRect(); S.w = Math.max(1, r.width); S.h = Math.max(1, r.height); S.dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(S.w * S.dpr); cv.height = Math.round(S.h * S.dpr); };
    const frameOnce = () => { if (S.data == null) return; g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, S.w, S.h); try { o.draw(g, S, PK.ink); } catch (e) { console.error("[inset]", e); } };
    const loop = (t) => { raf = 0; if (!seen || document.hidden) return; S.dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; S.t += S.dt; frameOnce(); if (!STILL) raf = requestAnimationFrame(loop); };
    const reads = o.readouts ? h("div.pk-inset-reads") : null; if (reads) frame.append(reads);
    let said = "";
    const tell = () => { if (!reads) return; let L = []; try { L = S.data == null ? [] : (o.readouts(S.data, S) || []).filter(Boolean); } catch (_) { L = []; } const k = JSON.stringify(L); if (k === said) return; said = k; reads.replaceChildren(...L.map((r) => { return h("div.pk-read" + (r.tone ? "." + r.tone : ""), null, h("b", null, String(r.v)), h("span", null, String(r.k))); })); };   // the numbers the old picture carried under it
    const refresh = () => { try { S.data = o.data ? o.data(S) : 1; } catch (_) { S.data = null; } tell(); if (STILL || !raf) frameOnce(); };
    cv.addEventListener("click", (e) => { const r = cv.getBoundingClientRect(); if (o.tap) { o.tap(e.clientX - r.left, e.clientY - r.top, S); refresh(); } });
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: "80px" }).observe(cv);
    new ResizeObserver(() => { size(); frameOnce(); }).observe(cv);
    addEventListener("pk:store", refresh);
    size(); if (o.init) o.init(S, PK.ink); refresh(); return { S, refresh };
  };
})();

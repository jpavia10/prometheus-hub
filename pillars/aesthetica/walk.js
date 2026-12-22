/* Walking the gallery's own exhibitions (21 Dec 2026): one painting at a time, whole. Pinch, double-tap or drag to go close, swipe to the
   next. Each painting has a few things to look at; tap one and you are taken to it. "Let it play" does that by itself. "Colours" finds
   the painting's own colours, shows where each one lives and copies it. window.AESTHETICA.stroll(room, work). */
(function () {
  "use strict";
  const A = window.AESTHETICA, G = window.AESTHETICA_SHOWS; if (!A || !G) return;
  const { h, toast } = PK, S = PK.store("aesthetica"), STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search), ROOT = "../../";
  let box = null, room = null, at = 0, work = null, img = null, fit = { s: 1, x: 0, y: 0 }, v = { z: 1, x: 0, y: 0 }, area = { x: 0, y: 0, w: 1, h: 1 }, look = -1, anim = 0, playing = 0, tones = null, opener = null, pushed = false;
  const el = {}, clamp = (a, b, c) => Math.max(b, Math.min(c, a)), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const icon = (d) => { const s = h("span.ae-ic", { "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; return s; };

  function build() {
    if (box) return; el.glow = h("div.ae-glow"); el.plane = h("div.ae-plane"); el.find = h("canvas.ae-find", { "aria-hidden": "true" });
    el.count = h("p.ae-where"); el.title = h("h2.ae-name", { tabindex: "-1" }); el.looks = h("ol.ae-looks"); el.tones = h("div.ae-tones", { hidden: "" });
    el.back = h("button.ae-tb", { type: "button", onclick: () => close() }, "‹ Back"); el.play = h("button.ae-tb", { type: "button", "aria-pressed": "false", onclick: () => (playing ? stop() : play()) }, "Let it play");
    el.prev = h("button.ae-step.prev", { type: "button", "aria-label": "The painting before", onclick: () => { stop(); go(-1); } }, icon('<path d="m15 5-7 7 7 7"/>')); el.next = h("button.ae-step.next", { type: "button", "aria-label": "The next painting", onclick: () => { stop(); go(1); } }, icon('<path d="m9 5 7 7-7 7"/>'));
    el.col = h("button.ae-act", { type: "button", "aria-expanded": "false", onclick: () => colours() }, "Its colours"); el.hang = h("button.ae-act", { type: "button", onclick: () => hang() }, "Hang it in yours"); el.end = h("div.ae-end", { hidden: "" });
    el.stage = h("div.ae-view", { tabindex: "0", role: "group", "aria-label": "The painting. Arrow keys go to the next and the one before, plus and minus go close and back." }, el.plane);
    el.text = h("section.ae-text", null, el.count, el.title, el.looks, el.tones, h("div.ae-actrow", null, el.col, el.hang), el.end);
    box = h("div.ae-stroll", { role: "dialog", "aria-modal": "true", "aria-label": "The gallery", hidden: "" }, el.glow, el.stage, el.prev, el.next, h("div.ae-top", null, el.back, el.play), el.text); document.body.append(box); gestures();
    addEventListener("resize", () => { if (!box.hidden) { measure(); place(look >= 0 ? target(work.looks[look]) : { z: 1 }, 0); } });
    addEventListener("popstate", () => { if (!box.hidden) { pushed = false; close(true); } });
    document.addEventListener("keydown", (e) => {
      if (box.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "ArrowRight") { e.preventDefault(); stop(); go(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); stop(); go(-1); }
      else if (e.key === "+" || e.key === "=") zoomAt(1.5, area.x + area.w / 2, area.y + area.h / 2, 260); else if (e.key === "-") zoomAt(1 / 1.5, area.x + area.w / 2, area.y + area.h / 2, 260); else if (e.key === "0") { focusLook(-1); place({ z: 1 }, 400); }
      else if (e.key === "Tab") { const f = [...box.querySelectorAll("button:not([hidden]):not(:disabled), .ae-view")].filter((b) => b.offsetParent !== null); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    });
  }

  /* ---------- where the painting stands ---------- */
  function measure() {
    const W = innerWidth, Hh = innerHeight, side = W >= 860, t = el.text.getBoundingClientRect(); area = side ? { x: 0, y: 0, w: W - t.width - 24, h: Hh } : { x: 0, y: 56, w: W, h: Math.max(180, t.top - 62) }; const pad = side ? 44 : 10;
    const s = Math.min((area.w - pad * 2) / work.w, (area.h - (side ? 88 : 12)) / work.h); fit = { s, w: work.w * s, h: work.h * s }; el.plane.style.width = fit.w + "px"; el.plane.style.height = fit.h + "px";
  }
  function show() { el.plane.style.transform = `translate3d(${v.x}px,${v.y}px,0) scale(${v.z})`; if (v.z < 1.04) box.classList.remove("quiet"); }
  const most = () => Math.max(4, 1.6 / fit.s);
  function hold(q) {                                             /* never let the painting slip off its place */
    const w = fit.w * q.z, hh = fit.h * q.z, cx = area.x + area.w / 2, cy = area.y + area.h / 2, full = { l: 0, t: 0, r: area.x + area.w, b: innerHeight };
    const x = w <= area.w ? cx - w / 2 : clamp(q.x, full.r - w - area.w * 0.25, full.l + area.w * 0.25), y = hh <= area.h ? cy - hh / 2 : clamp(q.y, area.y + area.h - hh - area.h * 0.15, area.y + area.h * 0.15); return { z: q.z, x, y };
  }
  function target(l) { if (!l) return { z: 1 }; const z = clamp(area.w / (fit.w * l.z), 1.15, most()); return { z, x: area.x + area.w / 2 - l.x * fit.w * z, y: area.y + area.h / 2 - l.y * fit.h * z }; }
  function place(q, ms) {
    const to = hold({ x: 0, y: 0, ...q }), a = { ...v }; cancelAnimationFrame(anim); if (!ms || STILL) { v = to; show(); return; }
    const t0 = performance.now(), ca = [(area.x + area.w / 2 - a.x) / a.z, (area.y + area.h / 2 - a.y) / a.z], cb = [(area.x + area.w / 2 - to.x) / to.z, (area.y + area.h / 2 - to.y) / to.z], far = Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) / Math.max(fit.w, fit.h), dip = 1 - Math.min(0.32, far * 0.5);
    const step = (now) => { const t = clamp((now - t0) / ms, 0, 1), e = ease(t), z = Math.exp(Math.log(a.z) + (Math.log(to.z) - Math.log(a.z)) * e) * (1 - (1 - dip) * Math.sin(Math.PI * e) * (a.z > 1.1 && to.z > 1.1 ? 1 : 0)), x = ca[0] + (cb[0] - ca[0]) * e, y = ca[1] + (cb[1] - ca[1]) * e; v = { z, x: area.x + area.w / 2 - x * z, y: area.y + area.h / 2 - y * z }; if (t >= 1) v = to; show(); if (t < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step);
  }
  function zoomAt(k, px, py, ms) { const z = clamp(v.z * k, 1, most()), r = z / v.z, q = { z, x: px - (px - v.x) * r, y: py - (py - v.y) * r }; if (z <= 1.01) focusLook(-1); if (ms) place(q, ms); else { v = hold(q); show(); } }
  function focusLook(i) { look = i; [...el.looks.children].forEach((c, k) => c.firstChild.setAttribute("aria-pressed", String(k === i))); }

  /* ---------- a painting ---------- */
  const url = (w) => ROOT + w.file, cache = new Map();
  function fetchArt(w) { let p = cache.get(w.id); if (!p) { const i = new Image(); i.decoding = "async"; i.alt = ""; i.src = url(w); p = i.decode().then(() => i); p.catch(() => cache.delete(w.id)); cache.set(w.id, p); if (cache.size > 6) cache.delete(cache.keys().next().value); } return p; }
  function hangUp(dir) {
    const list = room.works; work = G.work(list[at]); S.set("stroll", { room: room.id, work: work.id, day: PK.day(), done: at === list.length - 1 }); if (A.refresh) A.refresh();
    el.count.textContent = list.length > 1 ? `${room.title} · ${at + 1} of ${list.length}` : room.title; el.title.textContent = work.title; look = -1; el.prev.hidden = at === 0; el.next.hidden = at === list.length - 1; tones = null; el.tones.hidden = true; el.looks.hidden = false; el.col.setAttribute("aria-expanded", "false"); el.col.textContent = "Its colours"; el.find.classList.remove("on");
    el.looks.replaceChildren(...work.looks.map((l, i) => h("li", null, h("button.ae-look", { type: "button", "aria-pressed": "false", onclick: () => { stop(); if (look === i) { focusLook(-1); place({ z: 1 }, 700); } else { focusLook(i); place(target(l), 1100); } } }, l.t))));
    const k = G.ROOMS.findIndex((r) => r.id === room.id), nx = G.ROOMS[(k + 1) % G.ROOMS.length]; el.end.hidden = !(at === list.length - 1 && k >= 0); el.end.replaceChildren(h("button.ae-act.gold", { type: "button", onclick: () => { stop(); open(nx.id, nx.works[0]); } }, `Next room: ${nx.title}`));
    const thumb = `thumbs/${work.id}.webp`; el.glow.style.backgroundImage = `url(${thumb})`; img = h("img.ae-art", { alt: `${work.title}. ${work.looks[0].t}`, draggable: "false" }); const low = h("img.ae-art.low", { alt: "", src: thumb, draggable: "false" }), mine = work; el.plane.replaceChildren(low, img, el.find);
    const shape = low; shape.style.objectFit = "cover"; measure(); v = { z: 1, x: 0, y: 0 }; place({ z: 1 }, 0); el.plane.animate && !STILL && dir && el.plane.animate([{ opacity: 0, translate: `${dir * 60}px 0` }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" });
    fetchArt(work).then((i) => { if (work !== mine) return; img.src = i.src; img.classList.add("on"); if (list[at + 1]) fetchArt(G.work(list[at + 1])).catch(() => {}); }).catch(() => { if (work === mine) toast(navigator.onLine ? "This painting didn't arrive. Try again." : "You're offline, and this painting hasn't been opened here yet."); });
  }
  function go(d) { const n = at + d; if (n < 0 || n >= room.works.length) { place({ z: 1 }, 260); return false; } at = n; hangUp(d); return true; }

  /* ---------- hands ---------- */
  function gestures() {
    const P = new Map(), s = el.stage; let mode = null, base = null, p0 = null, lastTap = 0, vel = [0, 0], lt = 0, tapT = 0;
    const two = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    s.addEventListener("pointerdown", (e) => { if (e.button) return; stop(); cancelAnimationFrame(anim); try { s.setPointerCapture(e.pointerId); } catch (_) { /* a synthetic pointer */ } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { mode = v.z > 1.03 ? "pan" : "swipe"; p0 = [e.clientX, e.clientY, performance.now()]; base = { ...v }; vel = [0, 0]; lt = performance.now(); } else if (P.size === 2) { mode = "pinch"; base = { ...v, m: two() }; } });
    s.addEventListener("pointermove", (e) => {
      if (!P.has(e.pointerId)) return; const was = P.get(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
      if (mode === "pinch" && P.size === 2) { const m = two(), z = clamp(base.z * m.d / base.m.d, 0.8, most()), r = z / base.z; v = { z, x: m.x - (base.m.x - base.x) * r, y: m.y - (base.m.y - base.y) * r }; if (look >= 0) focusLook(-1); show(); return; }
      if (P.size > 1) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1], n = performance.now(), dt = Math.max(1, n - lt); lt = n; vel = [vel[0] * 0.6 + (e.clientX - was[0]) / dt * 0.4, vel[1] * 0.6 + (e.clientY - was[1]) / dt * 0.4];
      if (mode === "pan") { v = { z: v.z, x: base.x + dx, y: base.y + dy }; if (Math.hypot(dx, dy) > 8 && look >= 0) focusLook(-1); show(); } else if (mode === "swipe") { const end = dx > 0 ? at === 0 : at === room.works.length - 1, k = end ? 0.25 : 1; v = { ...base, x: base.x + dx * k, y: base.y + Math.max(0, dy) * 0.35 }; show(); }
    });
    const up = (e) => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (mode === "pinch") { if (P.size) { const r = [...P.values()][0]; mode = "pan"; p0 = [r[0] + 99, r[1], 0]; base = { ...v, x: v.x + 99 }; if (v.z > 1.04) box.classList.add("quiet"); else { mode = null; place({ z: 1 }, 260); } return; } if (v.z <= 1.02) place({ z: 1 }, 260); else { place(v, 220); box.classList.add("quiet"); } mode = null; return; }
      if (P.size || !mode) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1], still = Math.hypot(dx, dy) < 9, n = performance.now(); const m = mode; mode = null;
      if (still && e.type === "pointerup") { clearTimeout(tapT); if (n - lastTap < 320) { lastTap = 0; if (v.z > 1.2) { focusLook(-1); place({ z: 1 }, 420); } else { const k = Math.min(most(), Math.max(2.4, area.h / fit.h)); zoomAt(k, e.clientX, e.clientY, 420); setTimeout(() => { if (v.z > 1.04) box.classList.add("quiet"); }, 430); } } else { lastTap = n; tapT = setTimeout(() => { if (v.z > 1.03) box.classList.toggle("quiet"); }, 330); } if (m === "swipe" && v.z < 1.03) place({ z: 1 }, 160); return; }
      if (m === "swipe") { if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) { if (go(dx < 0 ? 1 : -1)) return; } else if (dy > 120 && dy > Math.abs(dx) * 1.5) { close(); return; } place({ z: 1 }, 260); }
      else if (m === "pan") place({ z: v.z, x: v.x + vel[0] * 180, y: v.y + vel[1] * 180 }, 420);
    };
    s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up);
    s.addEventListener("wheel", (e) => { e.preventDefault(); stop(); zoomAt(e.deltaY < 0 ? 1.16 : 1 / 1.16, e.clientX, e.clientY); }, { passive: false });
  }

  /* ---------- by itself ---------- */
  let lock = null, hanging = false;
  function play() { let i = -1; playing = 1; el.play.textContent = "Pause"; el.play.setAttribute("aria-pressed", "true"); if (navigator.wakeLock) navigator.wakeLock.request("screen").then((l) => { lock = l; }).catch(() => {}); const step = () => { if (!playing) return; i++; if (i < work.looks.length) { focusLook(i); place(target(work.looks[i]), 2600); playing = setTimeout(step, 7600); } else if (at < room.works.length - 1) { focusLook(-1); place({ z: 1 }, 1500); playing = setTimeout(() => { if (!playing) return; go(1); i = -1; playing = setTimeout(step, 3400); }, 2600); } else { focusLook(-1); place({ z: 1 }, 1500); stop(); } }; step(); }
  function stop() { if (!playing) return; clearTimeout(playing); playing = 0; el.play.textContent = "Let it play"; el.play.setAttribute("aria-pressed", "false"); if (lock) { lock.release().catch(() => {}); lock = null; } }

  /* ---------- its colours ---------- */
  const hex = (c) => "#" + c.map((q) => Math.round(q).toString(16).padStart(2, "0")).join("");
  function sample(i) { const w = 150, hh = Math.max(8, Math.round(w * work.h / work.w)), c = document.createElement("canvas"); c.width = w; c.height = hh; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0, w, hh); return g.getImageData(0, 0, w, hh); }
  function palette(d) {                                          /* seven middles, spread out first, then settled; then the most different six, dark to light */
    const px = []; for (let i = 0; i < d.data.length; i += 4 * 5) px.push([d.data[i], d.data[i + 1], d.data[i + 2]]); const far = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2, vivid = (a) => Math.max(...a) - Math.min(...a);
    const mid = [px.reduce((m, p) => (vivid(p) > vivid(m) ? p : m), px[0])]; while (mid.length < 7) mid.push(px.reduce((m, p) => { const q = Math.min(...mid.map((c) => far(c, p))) * (1 + vivid(p) / 200); return q > m[1] ? [p, q] : m; }, [px[0], -1])[0]); let C = mid.map((c) => c.slice());
    for (let k = 0; k < 9; k++) { const s = C.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0, bd = 1e12; C.forEach((c, i) => { const q = far(c, p); if (q < bd) { bd = q; b = i; } }); s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++; } C = C.map((c, i) => (s[i][3] ? s[i].slice(0, 3).map((q) => q / s[i][3]) : c)); }
    while (C.length > 6) { let b = [0, 1, 1e12]; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const q = far(C[i], C[j]); if (q < b[2]) b = [i, j, q]; } C.splice(b[1], 1); } return C.sort((a, b) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11 - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11));
  }
  function colours() {
    const on = el.tones.hidden; stop(); el.tones.hidden = !on; el.looks.hidden = on; el.col.setAttribute("aria-expanded", String(on)); el.col.textContent = on ? "What to look at" : "Its colours"; el.find.classList.remove("on"); if (!on) { measure(); place({ z: 1 }, 300); return; } const mine = work; focusLook(-1); measure(); place({ z: 1 }, 500);
    fetchArt(work).then((i) => { if (work !== mine) return; const d = sample(i), C = palette(d); tones = { d, C };
      el.tones.replaceChildren(h("div.ae-sw", { role: "group", "aria-label": "Colours in this painting" }, ...C.map((c) => { const x = hex(c); return h("button", { type: "button", style: `background:${x}`, "aria-label": `Copy ${x} and show where it is`, onclick: (e) => pick(c, e.currentTarget) }); })), h("p.ae-tone", { role: "status" }, "Tap a colour to copy it and see where it lives.")); });
  }
  function pick(c, b) {
    const { d } = tones, x = hex(c), cv = el.find; cv.width = d.width; cv.height = d.height; const g = cv.getContext("2d"), o = g.createImageData(d.width, d.height); for (let i = 0; i < d.data.length; i += 4) { const q = Math.sqrt(2 * (d.data[i] - c[0]) ** 2 + 4 * (d.data[i + 1] - c[1]) ** 2 + 3 * (d.data[i + 2] - c[2]) ** 2), k = clamp((q - 60) / 70, 0, 1); o.data[i] = 7; o.data[i + 1] = 11; o.data[i + 2] = 15; o.data[i + 3] = k * 216; } g.putImageData(o, 0, 0); cv.classList.add("on");
    [...b.parentNode.children].forEach((s) => s.classList.toggle("on", s === b)); const say = (t) => { el.tones.querySelector(".ae-tone").textContent = t; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(x).then(() => say(`${x} copied. The lit parts are where it lives.`), () => say(`${x}. The lit parts are where it lives.`)); else say(`${x}. The lit parts are where it lives.`);
  }
  async function hang() {                                        /* a copy of the painting joins his own exhibition, with its name and first line as the label */
    const r = A.current(), w = work; if (!r || hanging) return; hanging = true;
    try { const b = await (await fetch(url(w))).blob(), had = new Set(A.works().map((x) => x.id)), ids = await A.addFiles([new File([b], w.title + ".webp", { type: "image/webp" })], r.id), id = ids && ids[0]; if (id && !had.has(id)) A.label(id, { title: w.title, caption: w.looks[0].t, maker: "From the gallery" }); toast(`“${w.title}” hangs in “${r.title}”.`); if (A.refresh) A.refresh(); } catch (_) { toast("That didn't work just now. Try again."); }
    hanging = false;
  }

  /* ---------- in and out ---------- */
  function open(rid, wid, by) {
    build(); room = G.ROOMS.find((r) => r.id === rid) || { id: "one", title: "On the floor", works: [wid] }; at = Math.max(0, room.works.indexOf(wid)); const was = !box.hidden; if (!was) { opener = by || document.activeElement; box.hidden = false; box.classList.remove("quiet"); document.body.classList.add("ae-strolling"); const sh = document.querySelector(".shell"); if (sh) sh.inert = true; try { history.pushState({ ae: 1 }, ""); pushed = true; } catch (_) { pushed = false; } if (!STILL && box.animate) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }
    hangUp(was ? 1 : 0); el.text.scrollTop = 0; el.title.focus({ preventScroll: true });
  }
  function close(popped) { if (!box || box.hidden) return; stop(); box.hidden = true; document.body.classList.remove("ae-strolling"); const sh = document.querySelector(".shell"); if (sh) sh.inert = false; if (!popped && pushed) { pushed = false; history.back(); } if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; if (A.refresh) A.refresh(); }
  A.stroll = open; A.strolling = () => (box && !box.hidden ? { room: room.id, work: work.id, z: v.z, look } : null); A.closeStroll = close;
})();

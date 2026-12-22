/* Academia's lesson, over the painting (21 Dec 2026). Loaded with pictures.js the first time a lesson is opened (shelf.js). The painting
   stays in view above: each question you get right lays a piece of the bridge, one you miss comes round again before the end, and when the
   last one is right the crown closes. A sitting is saved after every answer (prometheus.academia.sitting), so a reload comes back to the
   same question; what you know and when it comes back is prometheus.academia.review (review.js). */
(function () {
  "use strict";
  const { h } = PK, A = window.ACADEMIA, R = window.ACADEMIA_REVIEW, S = PK.store("academia"), $ = (s, r) => (r || document).querySelector(s), html = document.documentElement;
  let box = null, sit = null, seen = 0, from = null, band = null, y0 = 0;
  /* pictures.js is fetched beside this file and may land after it, so it is looked up when a picture is drawn, never kept from here */
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const figure = (pic, live) => { const d = h("div.ac-pic"); d.innerHTML = `<svg viewBox="0 0 360 210" role="${live ? "group" : "img"}" aria-label="${live ? "A picture to tap" : "A picture"}">${window.ACADEMIA_PICTURES.make(pic)}</svg>`; if (/^(greek|staff|note|notes|rows|clock)(:|$)/.test(pic)) d.classList.add("on-slate"); if (!live) d.querySelectorAll(".hit").forEach((e) => e.remove()); return d; };

  /* ---------- hearing it: a voice for the Spanish, a plucked string for the notes ---------- */
  let ac = null; const HZ = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.26, F5: 698.46, G5: 783.99 };
  const canHear = (x) => x && (/^note:/.test(x) ? "AudioContext" in window : "speechSynthesis" in window);
  function hear(x) {
    if (/^note:/.test(x)) { ac = ac || new AudioContext(); if (ac.resume) ac.resume(); const f = HZ[x.slice(5)], t = ac.currentTime + 0.02; [1, 2, 3, 4].forEach((n) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * n; o.type = "sine"; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 / (n * n), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + 1.7 / Math.sqrt(n)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.8); }); return; }
    const u = new SpeechSynthesisUtterance(x), v = speechSynthesis.getVoices().filter((q) => /^es/i.test(q.lang)); u.lang = "es-MX"; const best = v.find((q) => /MX|US|419/.test(q.lang)) || v[0]; if (best) u.voice = best; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  const hearBtn = (x) => (canHear(x) ? h("button.ac-hear", { type: "button", onclick: () => hear(x) }, "Hear it") : null);

  /* ---------- the sheet ---------- */
  function mount(title) {
    if (box) { $(".ac-lt", box).textContent = title; return; }
    y0 = scrollY; html.classList.add("ac-open"); document.body.classList.add("ac-learning"); scrollTo(0, 0); band = document.body.dataset.band; document.body.dataset.band = innerWidth < 860 ? "0.165" : "0.22"; dispatchEvent(new Event("resize"));
    box = h("div.ac-learn", { role: "dialog", "aria-modal": "true", "aria-label": title }, h("header", null, h("button.ac-x", { type: "button", onclick: () => close() }, "‹ Back"), h("span.ac-lt", null, title), h("span.ac-left", { "aria-live": "polite" })), h("div.ac-sheet"));
    document.body.append(box); addEventListener("keydown", key); addEventListener("popstate", pop); if (!/^#(lesson|today)/.test(location.hash)) history.pushState({ acLearn: 1 }, "", sit && sit.lesson ? "#lesson=" + sit.lesson : "#today");
  }
  const pop = () => { if (!/^#(lesson|today)/.test(location.hash)) close(true); };
  function close(quiet) {
    if (!box) return; if ("speechSynthesis" in window) speechSynthesis.cancel(); box.remove(); box = null; html.classList.remove("ac-open"); document.body.classList.remove("ac-learning"); document.body.dataset.band = band; dispatchEvent(new Event("resize")); removeEventListener("keydown", key); removeEventListener("popstate", pop);
    if (!quiet && /^#(lesson|today)/.test(location.hash)) { if (history.state && history.state.acLearn) history.back(); else history.replaceState(null, "", location.pathname + location.search); } scrollTo(0, y0); A.refresh(); if (from && from.isConnected) from.focus({ preventScroll: true });
  }
  function key(e) {
    if (!box) return; if (e.key === "Escape") { e.preventDefault(); close(); return; } if (e.key === "Enter" && !e.target.closest("button,input,.hit")) { const b = $(".ac-next,.ac-checkit:not(:disabled)", box); if (b) { e.preventDefault(); b.click(); } }
    if (/^[1-4]$/.test(e.key) && !e.target.closest("input")) { const b = box.querySelectorAll(".ac-choice:not(:disabled)")[+e.key - 1]; if (b) b.click(); }
    if (e.key === "Tab") { const f = [...box.querySelectorAll("button:not(:disabled),input,.hit")].filter((x) => x.getClientRects().length), i = f.indexOf(document.activeElement); if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  }
  const show = (...kids) => { const s = $(".ac-sheet", box); s.replaceChildren(...kids.filter(Boolean)); s.scrollTop = 0; if (!still()) { s.classList.remove("in"); void s.offsetWidth; s.classList.add("in"); } };
  const left = () => { const n = sit.queue.length; $(".ac-left", box).textContent = n ? (n === 1 ? "last one" : `${n} to go`) : ""; };

  /* ---------- a sitting ---------- */
  async function open(o, el) {
    from = el || null; sit = o.sitting || null;
    if (!sit) sit = { kind: o.kind, lesson: o.lesson || null, title: o.title, queue: o.ids.slice(), all: o.ids.length, done: 0, day: A.today(), intro: !!o.intro };
    mount(sit.title); left(); try { await Promise.all([...new Set(sit.queue.map((id) => id.split(":")[0]).concat(sit.lesson || []))].map(A.lesson)); } catch (_) { PK.toast("That lesson didn't load. Check the connection and try again."); close(); return; } if (!box) return;
    save(); if (sit.intro && sit.lesson) teach(0); else ask();
  }
  const save = () => { S.set("sitting", sit); A.refresh(); };
  function teach(k) {
    const L = A.have(sit.lesson), s = L.intro[k]; if (!s) { sit.intro = false; save(); ask(); return; }
    show(h("div.ac-body" + (s.pic ? ".pics" : ""), null, s.pic ? figure(s.pic) : null, h("div.ac-words2", null, h("h2.ac-teach", null, s.h), h("p.ac-say", null, s.p))), h("div.ac-foot2", null, h("button.place-go.ac-next", { type: "button", onclick: () => teach(k + 1) }, k < L.intro.length - 1 ? "Next" : "Ask me about it"))); $(".ac-next", box).focus({ preventScroll: true });
  }
  function told(ok, c) {
    if (ok) return ["Yes.", "That's it.", "Right."][sit.done % 3]; if (c.t === "order" || c.t === "match") return "Not quite."; const a = R.answer(c); return (c.t === "tap" ? `It's the one ringed in gold: ${a}.` : `It's ${a}.`).replace(/([.!?])\.$/, "$1");
  }
  function ask() {
    left(); if (!sit.queue.length) { finish(); return; } const id = sit.queue[0], [lid] = id.split(":"), L = A.have(lid), c = L.byId[id]; if (!c) { sit.queue.shift(); ask(); return; }
    seen = performance.now(); const seed = id + sit.day + sit.queue.length, foot = h("div.ac-foot2"), body = h("div.ac-body" + (c.pic ? ".pics" : "")), words = h("div.ac-words2"), hr = (L.hear || {})[id.split(":")[1]] || (/^note:/.test(c.pic || "") ? c.pic : null);
    words.append(h("h2.ac-ask" + (c.q.length > 90 ? ".long" : c.q.length < 12 ? ".big" : ""), { id: "ac-q" }, c.q)); let over = false;
    const end = (ok, mark) => {
      if (over) return; over = true; if (mark) mark(ok); const secs = (performance.now() - seen) / 1000, st = S.get("review", {}) || {}, day = A.today(), was = st[id], again = (sit.missed || []).includes(id);
      if (!(ok && again) && (!ok || !was || was.due <= day)) { st[id] = R.next(was, ok ? (secs < 7 ? 5 : 4) : 2, day); S.set("review", st); }          // a second try today doesn't push it further off
      const line = told(ok, c); sit.queue.shift(); if (ok) sit.done++; else { sit.missed = [...new Set([...(sit.missed || []), id])]; sit.queue.splice(Math.min(sit.queue.length, 4), 0, id); } if (!sit.queue.length) A.closing(); save(); left(); if (navigator.vibrate && !still()) navigator.vibrate(ok ? 12 : [10, 60, 10]);
      foot.replaceChildren(h("div.ac-told" + (ok ? ".ok" : ""), { role: "status" }, h("b", null, line), " ", c.why, ok ? "" : " It comes round again in a moment."), h("div.ac-row2", null, hearBtn(hr), h("button.place-go.ac-next", { type: "button", onclick: ask }, sit.queue.length ? "Next" : "Finish"))); foot.hidden = false; $(".ac-next", foot).focus({ preventScroll: true }); const s = $(".ac-sheet", box); if (s.scrollHeight > s.clientHeight + 2) s.scrollTo({ top: s.scrollHeight, behavior: still() ? "auto" : "smooth" });
    };
    if (c.t === "tap") {
      const f = figure(c.pic, true), svg = $("svg", f), hits = [...svg.querySelectorAll(".hit")];
      const pick = (e) => { if (over) return; const ok = R.right(c, e.dataset.p); hits.forEach((x) => { if (c.a.includes(x.dataset.p)) x.classList.add("yes"); }); if (!ok) e.classList.add("no"); end(ok); };
      hits.forEach((e, i) => { e.setAttribute("tabindex", "0"); e.setAttribute("role", "button"); e.setAttribute("aria-label", `Place ${i + 1}`); e.addEventListener("keydown", (k) => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); k.stopPropagation(); pick(e); } }); });
      svg.addEventListener("click", (e) => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 360, y = (e.clientY - r.top) / r.height * 210, near = hits.filter((q) => q.tagName === "circle").map((q) => [q, Math.hypot(x - q.getAttribute("cx"), y - q.getAttribute("cy")), +q.getAttribute("r")]).filter((q) => q[1] < Math.max(q[2] + 6, 24)).sort((a, b) => a[1] - b[1])[0], t = near ? near[0] : e.target.closest(".hit"); if (t) pick(t); }); body.append(f);
    } else if (c.pic) body.append(figure(c.pic));
    if (c.t === "choose") {
      const list = R.shuffle([c.a, ...c.x], seed), short = list.every((x) => x.length < 17); words.append(h("div.ac-choices" + (short && list.length > 2 ? ".two" : ""), { role: "group", "aria-labelledby": "ac-q" }, ...list.map((x) => h("button.ac-choice", { type: "button", onclick: (e) => { const b = e.currentTarget; end(R.right(c, x), () => words.querySelectorAll(".ac-choice").forEach((o) => { o.disabled = true; o.classList.add(o.textContent === c.a ? "yes" : o === b ? "no" : "rest"); })); } }, x))));
    }
    if (c.t === "type") {
      const num = /^\d+$/.test(c.a[0]), i = h("input.ac-type", { type: "text", inputmode: num ? "numeric" : "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-labelledby": "ac-q", enterkeyhint: "done" }), lock = (ok) => { i.readOnly = true; i.blur(); i.classList.add(ok ? "yes" : "no"); }, go = () => { if (over || !i.value.trim()) { i.focus(); return; } end(R.right(c, i.value), lock); };
      i.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); go(); } }); words.append(i); foot.append(h("div.ac-row2", null, h("button.place-also", { type: "button", onclick: () => end(false, lock) }, "Tell me"), h("button.place-go.ac-checkit", { type: "button", onclick: go }, "Check")));
    }
    if (c.t === "order" || c.t === "match") {
      const want = c.t === "order" ? c.a : c.a.map((p) => p[1]), tags = c.t === "order" ? c.a.map((_, i) => String(i + 1)) : c.a.map((p) => p[0]), slots = c.a.map(() => null), pool = R.shuffle(want, seed + "p"), sl = h("ol.ac-slots" + (c.t === "match" ? ".pairs" : "")), pl = h("div.ac-pool", { role: "group", "aria-label": "What to place" });
      const go = h("button.place-go.ac-checkit", { type: "button", onclick: () => { const ans = c.t === "order" ? slots.slice() : c.a.map((p, i) => [p[0], slots[i]]); end(R.right(c, ans), () => { words.querySelectorAll(".ac-slot").forEach((b, i) => { b.disabled = true; const ok = slots[i] === want[i]; b.classList.add(ok ? "yes" : "no"); if (!ok) b.append(h("span.ac-was", null, want[i])); }); pl.remove(); }); } }, "Check");
      const draw = () => { sl.replaceChildren(...slots.map((v, i) => h("li", null, h("span.ac-tag", null, tags[i]), h("button.ac-slot" + (v ? ".full" : i === slots.indexOf(null) ? ".nextup" : ""), { type: "button", "aria-label": `${tags[i]}: ${v || "empty"}`, onclick: () => { if (over || !v) return; slots[i] = null; draw(); } }, v || "")))); pl.replaceChildren(...pool.filter((x) => !slots.includes(x)).map((x) => h("button.ac-chip", { type: "button", onclick: () => { slots[slots.indexOf(null)] = x; draw(); const n = $(".ac-chip", pl) || go; n.focus({ preventScroll: true }); } }, x))); foot.hidden = slots.includes(null); };
      words.append(h("p.ac-how", null, c.t === "order" ? "Tap them in order. Tap one again to take it back." : "Tap the match for the one that is lit."), sl, pl); foot.append(go); draw();
    }
    if (hr && !/^note:/.test(hr) && c.q === hr) words.append(hearBtn(hr) || ""); body.append(words); show(body, foot); const f = c.t === "type" ? $(".ac-type", box) : null; if (f && innerWidth > 700) f.focus({ preventScroll: true });
  }
  function finish() {
    const miss = (sit.missed || []).length, next = A.after(sit); $(".ac-left", box).textContent = "";
    show(h("div.ac-body", null, h("div.ac-words2", null, h("h2.ac-teach", null, "The bridge holds."), h("p.ac-say", null, miss ? `${miss === 1 ? "One of them" : miss + " of them"} took a second try, so ${miss === 1 ? "it comes" : "they come"} back tomorrow. The rest wait longer each time you get them right.` : "All of it right the first time. Each one comes back a little later than the last time, just before you'd forget it."), h("p.ac-say.soft", null, "Try rolling the stone ball across."))), h("div.ac-foot2", null, h("div.ac-row2", null, h("button.place-also", { type: "button", onclick: () => close() }, "That's enough"), next ? h("button.place-go", { type: "button", onclick: () => A.start(next.id) }, next.label) : null)));
  }
  window.ACADEMIA_LEARN = { open, close, get sit() { return sit; }, get on() { return !!box; } };
})();

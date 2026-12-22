/* Daedalus's guides, full screen (21 Dec 2026): one step to a screen in large type, a clock where waiting matters, and a clear place to
   stop. Loaded the first time one is opened (shelf.js). Where you are is kept (prometheus.daedalus.guide), so a reload, or a restart of
   the very router you are fixing, comes back to the same step with its clock still right; what cured it is kept too (prometheus.daedalus.fixed). */
(function () {
  "use strict";
  const { h } = PK, A = window.DAEDALUS, G = new Map((window.DAEDALUS_GUIDES || []).map((g) => [g.id, g])), U = window.DAEDALUS_UPKEEP, S = PK.store("daedalus"), $ = (s, r) => (r || document).querySelector(s), html = document.documentElement;
  let box = null, g = null, at = 0, trail = [], until = 0, tick = 0, from = null, wake = null, ac = null, hash = "";
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches, save = () => { S.set("guide", { id: g.id, step: at, trail, until, at: new Date().toISOString() }); A.refresh(); }, clock = (s) => { s = Math.max(0, Math.ceil(s)); const H = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), q = String(s % 60).padStart(2, "0"); return H ? `${H}:${String(m).padStart(2, "0")}:${q}` : `${m}:${q}`; };
  const awake = async (on) => { try { if (on && !wake && navigator.wakeLock) wake = await navigator.wakeLock.request("screen"); else if (!on && wake) { wake.release(); wake = null; } } catch (_) { wake = null; } };
  function chime() { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); try { ac = ac || new AudioContext(); const t = ac.currentTime + 0.05; [659.26, 880].forEach((f, i) => { const o = ac.createOscillator(), n = ac.createGain(); o.frequency.value = f; n.gain.setValueAtTime(0, t + i * 0.28); n.gain.linearRampToValueAtTime(0.18, t + i * 0.28 + 0.01); n.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.28 + 1.2); o.connect(n).connect(ac.destination); o.start(t + i * 0.28); o.stop(t + i * 0.28 + 1.3); }); } catch (_) { /* no sound */ } }

  function mount(title, art, hs) {
    if (box) close(true); hash = hs; html.classList.add("da-open");
    box = h("div.da-fix", { role: "dialog", "aria-modal": "true", "aria-label": title }, h("header", null, h("button.da-x", { type: "button", onclick: () => close() }, "‹ Back"), h("span.da-ft", null, title), h("span")), h("div.da-line", { "aria-hidden": "true" }, h("i")), h("div.da-page", null, h("img.da-plate", { src: `thumbs/${art}.webp`, alt: "" }), h("div.da-step")), h("div.da-btns"));
    document.body.append(box); addEventListener("keydown", key); addEventListener("popstate", pop); if (location.hash !== hash) history.pushState({ daFix: 1 }, "", hash);
  }
  const pop = () => { if (location.hash !== hash) close(true); };
  function close(quiet) { if (!box) return; clearInterval(tick); tick = 0; awake(false); box.remove(); box = null; html.classList.remove("da-open"); removeEventListener("keydown", key); removeEventListener("popstate", pop); if (!quiet && location.hash === hash) { if (history.state && history.state.daFix) history.back(); else history.replaceState(null, "", location.pathname + location.search); } A.refresh(); if (from && from.isConnected) from.focus({ preventScroll: true }); }
  function key(e) { if (e.key === "Escape") { e.preventDefault(); close(); } if (e.key === "Tab" && box) { const f = [...box.querySelectorAll("button:not(:disabled),a[href],summary")].filter((x) => x.getClientRects().length), i = f.indexOf(document.activeElement); if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } }
  const btn = (t, fn, main) => h("button." + (main ? "place-go" : "place-also"), { type: "button", onclick: fn }, t);
  function put(kids, btns, o = {}) { const s = $(".da-step", box); s.replaceChildren(...kids.filter(Boolean)); s.className = "da-step" + (o.cls ? " " + o.cls : ""); if (!still()) { void s.offsetWidth; s.classList.add("in"); } const b = $(".da-btns", box); b.replaceChildren(...btns.filter(Boolean)); b.className = "da-btns" + (o.stack ? " stack" : ""); $(".da-line i", box).style.width = Math.round((o.done || 0) * 100) + "%"; $(".da-page", box).scrollTop = 0; const t = $("h2", s); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }

  /* ---------- a guide ---------- */
  const go = (to) => { const i = to === "next" ? at + 1 : g.steps.findIndex((s) => s.id === to); if (to === "fixed") return fixed(); if (to === "stop" || i < 0 || i >= g.steps.length) return close(); if (String(to).startsWith("guide:")) return open(to.slice(6)); trail = trail.concat(at).slice(-30); at = i; until = 0; save(); paint(); };
  const step = (to) => (String(to).startsWith("guide:") ? open(to.slice(6)) : go(to));
  function open(id, el, resume) { const n = G.get(id); if (!n) return; if (el) from = el; g = n; const k = S.get("guide", null); if (resume && k && k.id === id && k.step < n.steps.length) { at = k.step; trail = Array.isArray(k.trail) ? k.trail.filter((x) => x < n.steps.length) : []; until = k.until || 0; } else { at = 0; trail = []; until = 0; } mount(n.title, n.id, "#fix=" + id); save(); paint(); }
  function back() { clearInterval(tick); tick = 0; if (!trail.length) return close(); at = trail[trail.length - 1]; trail = trail.slice(0, -1); until = 0; save(); paint(); }
  function paint() {
    clearInterval(tick); tick = 0; if (!box) return; const s = g.steps[at], last = at === 0 ? (S.list("fixed").filter((x) => x.id === g.id).slice(-1)[0] || null) : null, foot = at ? h("button.da-prev", { type: "button", onclick: back }, "Go back a step") : null, done = Math.min(0.96, (trail.length + 1) / (trail.length + 1 + Math.max(0, g.steps.length - 1 - at) * 0.7)), kids = [s.stop && !s.calm ? h("p.da-stopline", null, g.urgent && s.id !== "newone" ? "Do this now" : "Stop here") : null, h("h2", null, s.h), h("p.da-p", null, s.p)];
    if (last && last.how) kids.push(h("p.da-last", null, `Last time (${new Date(last.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}) this fixed it: ${last.how}`)); if (s.stop || at === 0) kids.push(source(g.src));
    if (s.wait) return waiting(s, kids, foot, done);
    if (s.pick) return put([...kids, foot], s.pick.map(([t, to], i) => btn(t, () => step(to), i === 0)), { stack: true, done });
    if (s.stop) return put([...kids, foot], [btn("Done", () => { S.set("guide", null); close(); }, true)], { cls: s.calm ? "" : "stop", done: 1 });
    if (s.link) kids.push(h("a.da-link", { href: s.link.href }, s.link.t));
    if (s.try) return put([...kids, foot], [btn("That fixed it", fixed), btn("Not yet", () => go(s.to || "next"), true)], { done });
    put([...kids, foot], [btn("Done, next", () => go(s.to || "next"), true)], { done });
  }
  function waiting(s, kids, foot, done) {
    const C = 2 * Math.PI * 88, ring = h("div.da-clock", { role: "timer", "aria-label": s.wait.t }); ring.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle class="run" cx="100" cy="100" r="88" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><b></b><span></span>`; const t = $("b", ring), l = $("span", ring), run = $(".run", ring);
    const draw = () => { const left = until ? (until - Date.now()) / 1000 : s.wait.s; t.textContent = clock(left); run.style.strokeDashoffset = String(C * (1 - Math.max(0, left) / s.wait.s)); l.textContent = until ? (left > 0 ? s.wait.t : "Time's up") : s.wait.t; return left; }, next = btn("Next", () => go(s.to || "next"), true), skip = btn("Skip the wait", () => go(s.to || "next"));
    const end = () => { clearInterval(tick); tick = 0; awake(false); $(".da-btns", box).replaceChildren(next); ring.classList.add("up"); }, start = (fresh) => { if (fresh) { until = Date.now() + s.wait.s * 1000; save(); try { ac = ac || new AudioContext(); if (ac.resume) ac.resume(); } catch (_) { /* no sound */ } } if (s.wait.s < 3600) awake(true); $(".da-btns", box).replaceChildren(s.wait.s >= 3600 ? next : skip); tick = setInterval(() => { if (!box) return; if (draw() <= 0) { end(); chime(); } }, 250); draw(); };
    put([...kids, ring, foot], [skip, btn("Start the clock", () => start(true), true)], { done }); if (draw() <= 0) end(); else if (until) start(false);
  }
  const source = (src) => (src && src.length ? h("details.da-src", null, h("summary", null, "Where this comes from"), h("ul", null, ...src.map(([t, u]) => h("li", null, h("a", { href: u, target: "_blank", rel: "noopener" }, t))))) : null);
  function fixed() {
    clearInterval(tick); tick = 0; awake(false); const s = g.steps[at], how = s.h.replace(/\?$/, ""), rec = { id: g.id, at: new Date().toISOString(), how: s.pick || s.stop ? "" : how }; S.set("fixed", S.list("fixed").concat(rec).slice(-60)); S.set("guide", null); if (A.scene) A.scene.wind(0.9); const dev = A.devices().filter((d) => !d.retired);
    put([h("h2", null, "Good. That's fixed."), h("p.da-p", null, rec.how ? `Next time, this guide will remind you what worked: ${how.charAt(0).toLowerCase() + how.slice(1)}.` : "If it comes back, the guide is here."), dev.length ? h("p.da-p.soft", null, "You can also note it in a device's history.") : null], [dev.length ? btn("Note it on a device", () => { close(); A.logFix(g.title, rec.how); }) : null, btn("Done", () => close(), true)], { done: 1 });
  }

  /* ---------- a job from the upkeep list ---------- */
  function job(id, el) {
    const j = U.LIST.find((x) => x.id === id); if (!j) return; if (el) from = el; mount(j.title, "up-" + id, "#keep=" + id); const today = PK.ink.today(), draw = () => {
      const s = U.state(S.get("upkeep", {}) || {}, today).find((x) => x.id === id), did = s.last === today, say = (d) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
      put([h("h2", null, j.title), h("p.da-p.soft", null, `${j.often}, about ${j.mins} minutes. ` + (did ? `Done today. Next: ${say(s.next)}.` : s.last ? `Last done ${say(s.last)}${s.state === "due" ? ", so it's time again." : `; next ${say(s.next)}.`}` : "")), h("ol.da-how", null, ...j.how.map((t) => h("li", null, t))), h("p.da-says", null, `“${j.src.says}” `, h("a", { href: j.src.href, target: "_blank", rel: "noopener" }, j.src.t), j.from === "mine" ? " How often is only a suggestion." : ""),
        j.guide ? h("button.da-prev", { type: "button", onclick: () => open(j.guide) }, `Something wrong? ${G.get(j.guide).title}`) : null],
      did ? [btn("Not done after all", () => { S.set("upkeep", U.unmark(S.get("upkeep", {}) || {}, id, today)); draw(); }), btn("Close", () => close(), true)] : [btn("Done today", () => { S.set("upkeep", U.mark(S.get("upkeep", {}) || {}, id, today)); if (A.scene) A.scene.wind(0.9); draw(); }, true)], { done: did ? 1 : 0 });
    }; draw();
  }
  window.DAEDALUS_FIX = { open, job, close, get on() { return !!box; }, get at() { return g && { id: g.id, step: at, until }; } };
})();

/* Athenaeum reading room: the optional "interior" layer of the Athenaeum journey (Grok, 15 Dec 2026).
   Chain: city -> exterior approach -> threshold -> (#86 journey: passage, interior preview, open) -> THIS optional room -> the app.
   The app is already loaded and usable underneath. This layer is OFFERED (a small pill) after the arrival ends or is skipped; it never
   plays by itself, never delays anything, and every control in it is a plain link or button. Esc, the close button or any room link
   hands straight back to the app.
   It reads the WorldSnapshotV1 view the adapter already has (time phase, weather, tier, motion) through opts.atmosphere(); it does
   not own an atmosphere, time, weather or audio engine and no camera. No media: one procedural 2D canvas drawn on the first frame.
   Interior status: PLANNED PLACEHOLDER. The picture is procedural; the real interior art is not built (the room says so). */

import { interiorUnlocked } from "../adapter/interior-lifecycle.mjs";

export const HALL_KEY = "prometheus.ptx.athenaeum.hall"; // "offer" (default) | "off": the only thing persisted
/** The five rooms are the app's own views (real hash routes in pillars/athenaeum/js/app.js). Links are plain anchors. */
export const ROOMS = Object.freeze([
  Object.freeze({ id: "sky", href: "#", label: "The Sky", line: "Follow the stars." }),
  Object.freeze({ id: "chronicle", href: "#chronicle", label: "The Chronicle", line: "Walk it in order." }),
  Object.freeze({ id: "index", href: "#index", label: "The Index", line: "Browse by name." }),
  Object.freeze({ id: "library", href: "#library", label: "The Library", line: "Walk the stacks." }),
  Object.freeze({ id: "shelf", href: "#shelf", label: "The Shelf", line: "What you keep close." }),
]);
export const SECRET = Object.freeze({ id: "desk", href: "#new", label: "The Writing Desk", line: "A loose page, left on the floor." });

const SHAFT = { dawn: [255, 190, 150], day: [255, 232, 180], dusk: [255, 150, 96], night: [150, 178, 255], rain: [150, 176, 210], snow: [226, 236, 255] };
export function hallPref(storage, key = HALL_KEY) { try { return storage.getItem(key) === "off" ? "off" : "offer"; } catch { return "offer"; } }
export function setHallPref(storage, v, key = HALL_KEY) { try { if (v === "off") storage.setItem(key, "off"); else storage.removeItem(key); return true; } catch { return false; } }

/** WorldSnapshotV1-derived atmosphere (from runtime.mjs atmosphereOf) -> what this room draws. Pure; null/garbage = neutral night. */
export function look(atm) {
  const a = atm && typeof atm === "object" ? atm : {};
  const variant = Object.hasOwn(SHAFT,a.variant) ? a.variant : "night";
  const w = ["rain", "snow", "fog", "cloudy", "clear"].includes(a.weather) ? a.weather : "unknown";
  const animate = a.motionAllowed === true && ["medium","high"].includes(a.tier) && a.mode !== "scene-free";
  return Object.freeze({ variant, shaft: SHAFT[variant], weather: w, tint: typeof a.tint === "string" && /^rgba\(\d{1,3},\d{1,3},\d{1,3},[\d.]+\)$/.test(a.tint) ? a.tint : null,
    animate, particles: animate ? 36 : 0, source: a.source || "fallback" });
}
/** Discovery of the hidden loose page: the lantern must linger near it. Returns the new { ms, found }. Pure. */
export function moteStep(st, near, dtMs, needMs = 700) {
  if (st.found) return st;
  const ms = near ? st.ms + dtMs : Math.max(0, st.ms - dtMs * 2);
  return ms >= needMs ? { ms: needMs, found: true } : { ms, found: false };
}

const CSS_FRAME = ".ptx-hall.h-frame nav a{border-radius:4px;border:5px solid rgba(120,78,44,.95);width:clamp(130px,18vw,200px);height:clamp(96px,22vh,170px);background:rgba(30,18,10,.55);box-shadow:inset 0 0 0 1px rgba(255,214,150,.25)}.ptx-hall.h-frame nav a:hover,.ptx-hall.h-frame nav a:focus-visible{border-color:#d9a05b;background:rgba(70,40,16,.55)}@media (max-aspect-ratio:1/1){.ptx-hall.h-frame nav a{width:42vw;height:clamp(92px,17vh,150px)}}";
const CSS_BENCH = ".ptx-hall.h-bench nav a{border-radius:6px;width:clamp(130px,18vw,200px);height:clamp(84px,20vh,150px);border-color:rgba(255,170,90,.5);background:rgba(20,12,8,.4)}.ptx-hall.h-bench nav a:hover,.ptx-hall.h-bench nav a:focus-visible{border-color:#ffb066;background:rgba(60,30,10,.4)}@media (max-aspect-ratio:1/1){.ptx-hall.h-bench nav a{width:42vw;height:clamp(84px,14vh,130px)}}";
const CSS = ".ptx-hall{position:fixed;inset:0;z-index:9000;background:#05070e;color:#eef1f7;font:400 15px/1.35 Outfit,system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;touch-action:none}" +
  ".ptx-hall canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.ptx-hall .h-tint{position:absolute;inset:0;pointer-events:none}" +
  ".ptx-hall header,.ptx-hall footer{position:relative;z-index:2;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:max(12px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 10px max(16px,env(safe-area-inset-left))}" +
  ".ptx-hall footer{padding:10px max(16px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}" +
  ".ptx-hall .h-note{margin:0;font-size:12px;letter-spacing:.04em;opacity:.78;max-width:46ch}" +
  ".ptx-hall button,.ptx-hall .h-back{min-height:44px;min-width:44px;padding:0 16px;border-radius:22px;border:1px solid rgba(238,225,196,.45);background:rgba(8,12,24,.72);color:#f3efe4;font:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}" +
  ".ptx-hall :focus-visible,.ptx-pill:focus-visible{outline:2px solid #ffe2a8;outline-offset:3px}" +
  ".ptx-hall nav{touch-action:pan-y;position:relative;z-index:2;flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center}" +
  ".ptx-hall ul{list-style:none;margin:0;padding:8px 16px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center;max-width:1200px}" +
  ".ptx-hall nav a{display:flex;flex-direction:column;justify-content:flex-end;box-sizing:border-box;width:clamp(120px,17vw,190px);height:clamp(110px,30vh,260px);padding:10px;border-radius:999px 999px 10px 10px;border:1px solid rgba(238,225,196,.4);color:#f6f1e4;text-decoration:none;text-align:center;background:rgba(6,9,18,.28)}" +
  ".ptx-hall nav a b{font-weight:600;font-size:15px}.ptx-hall nav a span{font-size:12px;opacity:.8}.ptx-hall nav a:hover,.ptx-hall nav a:focus-visible{border-color:#ffe2a8;background:rgba(40,30,12,.3)}" +
  "@media (max-aspect-ratio:1/1){.ptx-hall nav a{width:42vw;height:clamp(96px,17vh,170px)}}" +
  ".ptx-hall .h-mote{position:absolute;z-index:3;width:44px;height:44px;padding:0;border-radius:50%;border:0;background:transparent}.ptx-hall .h-mote i{display:block;width:10px;height:10px;margin:auto;border-radius:50%;background:#ffe7b0;box-shadow:0 0 14px 4px rgba(255,220,150,.7);opacity:.0;transition:opacity .4s}" +
  ".ptx-hall .h-mote[data-found] i{opacity:1}.ptx-hall .h-mote:focus-visible i{opacity:1}" +
  ".ptx-hall .h-room{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vw,420px);padding:18px;border-radius:16px;background:rgba(8,12,24,.94);border:1px solid rgba(238,225,196,.5)}.ptx-hall .h-room[hidden]{display:none}.ptx-hall .h-room h2{margin:0 0 6px;font-size:18px}.ptx-hall .h-room p{margin:0 0 12px}" +
  ".ptx-hall .h-say{position:relative;z-index:2;margin:0;padding:0 64px;min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:14px}.ptx-hall label{display:inline-flex;gap:8px;align-items:center;min-height:44px;font-size:13px}" +
  ".ptx-pill{position:fixed;z-index:8990;left:max(14px,env(safe-area-inset-left));bottom:max(76px,calc(env(safe-area-inset-bottom) + 64px));min-height:44px;padding:0 16px;border-radius:22px;border:1px solid rgba(238,225,196,.5);background:rgba(8,12,24,.82);color:#f3efe4;font:500 14px/1 Outfit,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer}";

/** Station factory for apps whose views are kit tabs: returns onRoom(id, doc) that presses the tab behind a room (extra maps an id, e.g. the secret room, to a tab). True = handled (the room cancels the anchor). */
export function pressTabs(rooms, extra = {}) { const tabs = Object.assign(Object.fromEntries(rooms.map((r) => [r.id, r.tab])), extra); return (id, doc) => { const t = tabs[id], b = t && doc.getElementById(t); if (!b || typeof b.click !== "function") return false; b.click(); b.focus?.({preventScroll:true}); return true; }; }

/** Offer the reading room. Returns { open, close, dispose, state }. Safe to call when the doc is not the Athenaeum (returns null). */
export function offerRoom(cfg, { win = window, doc = document, atmosphere = () => null, subscribeAtmosphere = null, offerMs = 25000, autoOpen = false, mayOpen = () => true } = {}) {
  const ROOMS = cfg.rooms, SECRET = cfg.secret;
  const allowed = () => { try { return interiorUnlocked(win, doc) && mayOpen() === true; } catch { return false; } };
  const readAtmosphere = () => {try{return atmosphere();}catch{return null;}};
  if (!allowed() || readAtmosphere()?.mode === "scene-free" || !doc.body || doc.querySelector("[data-ptx-hall]") || doc.querySelector(".ptx-pill")) return null;
  if (hallPref(win.localStorage, cfg.prefKey) === "off") return null;
  const st = { open: false, pill: null, root: null, opened: 0, found: false, tour: -1 };
  let off = []; const on = (t, ty, fn, o) => { t.addEventListener(ty, fn, o); off.push(() => t.removeEventListener(ty, fn, o)); };
  let raf = 0, timer = 0, rotationTimer = 0, inerted = [], opener = null, disposed = false;
  const guardOff = [];
  const mk = (tag, props = {}, kids = []) => { const e = doc.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === "text") e.textContent = v; else if (k === "cls") e.className = v; else e.setAttribute(k, v); } for (const c of kids) e.append(c); return e; };
  const pill = mk("button", { type: "button", cls: "ptx-pill", "aria-label": cfg.pillLabel, text: cfg.pill });
  const sty = mk("style", { "data-ptx-hall-style": "" }); sty.textContent = CSS;
  st.pill = pill; sty.textContent += CSS_BENCH + CSS_FRAME + "body:has(#pk-lock) .ptx-hall,body:has(#pk-lock) .ptx-pill{display:none!important}"; doc.head.append(sty); doc.body.append(pill);
  timer = win.setTimeout(() => { if (!st.open) dispose(); }, offerMs);
  const guard = () => { if (!allowed()) dispose(); };
  const guardOn = (t, ty, f) => { t.addEventListener(ty, f); guardOff.push(() => t.removeEventListener(ty, f)); };
  guardOn(win, "storage", guard); guardOn(win, "pk:lock", guard); guardOn(win, "pagehide", dispose);
  const observer = typeof win.MutationObserver === "function" ? new win.MutationObserver(guard) : null;
  observer?.observe(doc.body, { childList: true });

  function open() {
    if (st.open || disposed || doc.hidden) return;
    if (!allowed()) { dispose(); return; }
    st.open = true; st.opened++; st.found = false; st.tour = -1; win.clearTimeout(timer); opener = doc.activeElement; pill.hidden = true;
    try {
    const initial=readAtmosphere();if(initial?.mode==="scene-free"){dispose();return;}
    const motionQuery=win.matchMedia?.("(prefers-reduced-motion: reduce)");
    let lk=look(initial),animate=lk.animate&&!motionQuery?.matches;
    const canvas = mk("canvas", { "aria-hidden": "true" }), tint = mk("div", { cls: "h-tint", "aria-hidden": "true" });
    if (lk.tint) tint.style.background = lk.tint;
    const close = mk("button", { type: "button", "data-act": "close", text: "Back to the app" });
    const head = mk("header", {}, [mk("p", { cls: "h-note", text: cfg.note }), close]);
    const links = ROOMS.map((r) => mk("li", {}, [mk("a", { href: r.href, "data-room": r.id }, [mk("b", { text: r.label }), mk("span", { text: r.line })])]));
    const nav = mk("nav", { "aria-label": cfg.navLabel }, [mk("ul", {}, links)]);
    const mote = mk("button", { type: "button", cls: "h-mote", "aria-label": cfg.secretAria }, [mk("i", { style: "background:rgb(" + (cfg.moteRgb || "255,231,176") + ");box-shadow:0 0 14px 4px rgba(" + (cfg.moteRgb || "255,231,176") + ",.7)" })]);
    const room = mk("div", { cls: "h-room", role: "group", "aria-label": SECRET.label, hidden: "" }, [mk("h2", { text: SECRET.label }), mk("p", { text: cfg.secretText }),
      mk("a", { href: SECRET.href, cls: "h-back", "data-room": SECRET.id, text: cfg.secretLink }), mk("button", { type: "button", "data-act": "room-close", text: "Close", style: "margin-left:8px" })]);
    const say = mk("p", { cls: "h-say", role: "status", "aria-live": "polite" });
    const tour = mk("button", { type: "button", "data-act": "tour", text: cfg.tourLabel });
    const pref = mk("input", { type: "checkbox", id: "ptx-hall-pref" }); pref.checked = hallPref(win.localStorage, cfg.prefKey) !== "off";
    const foot = mk("footer", {}, [tour, mk("label", { for: "ptx-hall-pref" }, [pref, cfg.offerLabel]), mk("button", { type: "button", cls: "h-back", "data-act": "app", text: "Go to the app" })]);
    const root = mk("div", { cls: "ptx-hall h-" + cfg.shape, "data-ptx-hall": cfg.id, role: "dialog", "aria-modal": "true", "aria-label": cfg.dialog }, [canvas, tint, head, nav, mote, room, say, foot]);
    st.root = root; doc.body.append(root);
    for (const el of [...doc.body.children]) if (el !== root && el !== pill && !el.matches("script,style,#pk-lock")) { if (!el.hasAttribute("inert")) { el.setAttribute("inert", ""); inerted.push(el); } }

    const ctx = canvas.getContext("2d"); let W = 0, H = 0, dpr = 1, lx = 0.5, ly = 0.8, lampTarget = null, t0 = win.performance.now(), mote_ = { ms: 0, found: false }, motePos = { x: 0.5, y: 0.9 };
    const seed = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
    const makeParts=()=>Array.from({ length: animate?lk.particles:0 }, (_, i) => ({ x: seed(i), y: seed(i + 50), v: 0.2 + seed(i + 99) * 0.5 }));
    let parts=makeParts();
    root.dataset.ptxMotion=animate?"animated":"still";root.dataset.ptxVariant=lk.variant;
    function size() { const r = root.getBoundingClientRect(); dpr = Math.min(2, win.devicePixelRatio || 1); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); canvas.width = W * dpr; canvas.height = H * dpr;
      const sr_ = rect(say); motePos = { x: Math.max(0.5, 1 - 40 / W), y: Math.min(0.97, (sr_.y + sr_.h / 2) / H) }; mote.style.left = Math.round(motePos.x * W - 22) + "px"; mote.style.top = Math.round(motePos.y * H - 22) + "px"; }
    const rect = (el) => { const b = el.getBoundingClientRect(), r = root.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; };
    function draw(tms) {
      if (!ctx) return; const u = Math.min(W, H); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, cfg.bg[0]); bg.addColorStop(1, cfg.bg[1]); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const lxp = lx * W, lyp = ly * H; cfg.paint({ ctx, W, H, u, lk, parts, lxp, lyp, nav, rect, seed, doc, animate, tms, t0 });
      // the lantern
      const g = ctx.createRadialGradient(lxp, lyp, 0, lxp, lyp, u * 0.3); g.addColorStop(0, "rgba(" + cfg.lamp + ",0.5)"); g.addColorStop(1, "rgba(" + cfg.lamp + ",0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // the loose page: only once found, or when the lantern is near it
      const mx = motePos.x * W, my = motePos.y * H, k = mote_.found ? 1 : Math.min(1, mote_.ms / 700) * 0.9;
      if (k > 0) { const mg = ctx.createRadialGradient(mx, my, 0, mx, my, u * 0.05); mg.addColorStop(0, "rgba(" + (cfg.moteRgb || "255,236,190") + "," + k + ")"); mg.addColorStop(1, "rgba(" + (cfg.moteRgb || "255,236,190") + ",0)"); ctx.fillStyle = mg; ctx.fillRect(mx - u * 0.06, my - u * 0.06, u * 0.12, u * 0.12); }
    }
    let last = win.performance.now();
    function step(tms) {
      raf = 0;
      if (!st.open || disposed || doc.hidden) return;
      if (!allowed()) { dispose(); return; }
      const dt = Math.min(100, tms - last); last = tms;
      if (lampTarget) { lx += (lampTarget.x - lx) * 0.12; ly += (lampTarget.y - ly) * 0.12; }
      markFound(dt); draw(tms); raf = animate && !doc.hidden ? win.requestAnimationFrame(step) : 0;
    }
    function markFound(dt) { const u = Math.min(W, H), near = Math.hypot(lx * W - motePos.x * W, ly * H - motePos.y * H) < u * 0.12; const n = moteStep(mote_, near, dt); if (n.found && !mote_.found) { mote.setAttribute("data-found", ""); say.textContent = cfg.found; } mote_ = n; st.found = n.found; }
    const redraw = () => { if (!raf && st.open && !disposed && !doc.hidden) { raf = win.requestAnimationFrame(animate ? step : (t) => { raf = 0; if (st.open && !disposed && allowed() && !doc.hidden) { markFound(120); draw(t); } }); } };
    // Subscribe to the existing world projection; no local time/weather engine.
    function refreshLook(value=readAtmosphere()){
      if(disposed||!st.open)return;
      if(!allowed()||value?.mode==="scene-free"){dispose();return;}
      const next=look(value),moving=next.animate&&!motionQuery?.matches;
      const changed=next.variant!==lk.variant||next.weather!==lk.weather||next.tint!==lk.tint||next.particles!==lk.particles||moving!==animate;
      if(!changed)return;
      win.cancelAnimationFrame(raf);raf=0;lk=next;animate=moving;parts=makeParts();last=win.performance.now();
      tint.style.background=lk.tint||"";root.dataset.ptxMotion=animate?"animated":"still";root.dataset.ptxVariant=lk.variant;
      redraw();
    }
    const aim = (e) => { const r = root.getBoundingClientRect(); lampTarget = null; lx = (e.clientX - r.left) / r.width; ly = (e.clientY - r.top) / r.height; redraw(); };
    on(root, "pointermove", aim, { passive: true }); on(root, "pointerdown", aim, { passive: true });
    on(win, "resize", () => { size(); redraw(); }); on(win, "orientationchange", () => { win.clearTimeout(rotationTimer); rotationTimer = win.setTimeout(() => { if (st.open && !disposed) { size(); redraw(); } }, 120); });
    on(doc, "visibilitychange", () => { if (doc.hidden) { win.cancelAnimationFrame(raf); raf = 0; } else { last = win.performance.now(); refreshLook(); redraw(); } });
    if(motionQuery?.addEventListener)on(motionQuery,"change",()=>refreshLook());
    else if(motionQuery?.addListener){const f=()=>refreshLook();motionQuery.addListener(f);off.push(()=>motionQuery.removeListener(f));}
    on(root, "focusin", (e) => { if (e.target === mote) { mote_ = { ms: 700, found: true }; st.found = true; mote.setAttribute("data-found", ""); say.textContent = cfg.found; } redraw(); });
    on(mote, "click", () => { mote_ = { ms: 700, found: true }; st.found = true; mote.setAttribute("data-found", ""); room.hidden = false; (room.querySelector("a")).focus(); redraw(); });
    on(root, "click", (e) => {
      const t = e.target.closest && e.target.closest("[data-act],a[data-room]"); if (!t) return;
      if (!allowed()) { e.preventDefault(); dispose(); return; }
      if (t.matches("a[data-room]")) {
        const id = t.getAttribute("data-room"); close_(true); // remove inert before pressing an application tab
        if (cfg.onRoom) { try { if (cfg.onRoom(id, doc) === true) e.preventDefault(); } catch {} }
        return;
      }
      if (t.getAttribute("data-act") === "app" || t.getAttribute("data-act") === "close") { close_(false); return; }
      if (t.getAttribute("data-act") === "room-close") { room.hidden = true; mote.focus(); }
      if (t.getAttribute("data-act") === "tour") { st.tour = (st.tour + 1) % (ROOMS.length + 1); if (st.tour === ROOMS.length) { st.tour = -1; tour.textContent = cfg.tourLabel; say.textContent = cfg.done; lampTarget = { x: 0.5, y: 0.8 }; } else { const a = nav.querySelectorAll("a")[st.tour], r = rect(a), rr = ROOMS[st.tour]; tour.textContent = "Next room"; say.textContent = rr.label + ": " + rr.line; lampTarget = { x: (r.x + r.w / 2) / W, y: (r.y + r.h / 2) / H }; a.focus({ preventScroll: true }); } redraw(); if (animate && !raf) raf = win.requestAnimationFrame(step); }
    });
    on(pref, "change", () => { setHallPref(win.localStorage, pref.checked ? "offer" : "off", cfg.prefKey); });
    on(doc, "keydown", (e) => {
      if (!allowed()) { dispose(); return; }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (!room.hidden) { room.hidden = true; mote.focus(); } else close_(false); }
      if (e.key === "Tab") {
        const items = [...root.querySelectorAll("button,a[href],input")].filter(el => !el.disabled && !el.closest("[hidden]") && el.getClientRects().length);
        const first = items[0], last = items.at(-1);
        if (first && (e.shiftKey ? doc.activeElement === first || !root.contains(doc.activeElement) : doc.activeElement === last || !root.contains(doc.activeElement))) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      }
    }, true);
    size(); draw(win.performance.now()); // first frame: synchronous, procedural, no media, no shader
    if (animate) raf = win.requestAnimationFrame(step);
    (nav.querySelector("a")).focus({ preventScroll: true });
    if(typeof subscribeAtmosphere==="function"){
      const unsubscribe=subscribeAtmosphere(refreshLook);
      if(typeof unsubscribe==="function"){if(disposed||!st.open)unsubscribe();else off.push(unsubscribe);}
    }
    } catch { dispose(); }
  }
  function close_(navigating) {
    if (!st.open) return; st.open = false; win.cancelAnimationFrame(raf); raf = 0; win.clearTimeout(rotationTimer);
    for (const f of off.splice(0)) f(); for (const el of inerted.splice(0)) el.removeAttribute("inert");
    if (st.root) { st.root.remove(); st.root = null; } pill.hidden = false;
    if (!navigating) { try { (opener && opener.isConnected && opener !== doc.body && opener !== doc.documentElement ? opener : pill).focus({ preventScroll: true }); } catch {} }
    if (!disposed) on(pill, "click", open); // re-arm
  }
  function dispose() {
    if (disposed) return; disposed = true; observer?.disconnect();
    for (const f of guardOff.splice(0)) f();
    win.clearTimeout(timer); win.clearTimeout(rotationTimer); close_(true);
    for (const f of off.splice(0)) f(); pill.remove(); sty.remove();
  }
  on(pill, "click", open);
  if (autoOpen) open();
  return { get state() { return { open: st.open, opened: st.opened, found: st.found, root: st.root }; }, open, close: () => close_(false), dispose };
}

/** Shared by every room: draw helper arguments g = { ctx, W, H, u, lk, parts, lxp, lyp, nav, rect, seed, doc, animate, tms, t0 }. */
function athenaeumPaint(g) {
  const { ctx, W, H, u, lk, parts, lxp, lyp, nav, rect, seed, doc, animate, tms, t0 } = g; const [sr, sg, sb] = lk.shaft;
      // the oculus and the shaft of the hour's light falling from it (colour from the world snapshot's phase)
      const ox = W / 2, oy = H * 0.1, or = u * 0.09;
      const sh = ctx.createLinearGradient(0, oy, 0, H); sh.addColorStop(0, "rgba(" + sr + "," + sg + "," + sb + ",0.32)"); sh.addColorStop(1, "rgba(" + sr + "," + sg + "," + sb + ",0)");
      ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(ox - or, oy); ctx.lineTo(ox + or, oy); ctx.lineTo(ox + or * 3.2, H); ctx.lineTo(ox - or * 3.2, H); ctx.fill();
      ctx.strokeStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(ox, oy, or, or * 0.45, 0, 0, 7); ctx.stroke();
      const T = animate ? (tms - t0) / 1000 : 0;
      if (lk.weather === "rain" || lk.weather === "snow") { ctx.fillStyle = ctx.strokeStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.55)"; for (const p of parts) { const y = (p.y + T * p.v * (lk.weather === "rain" ? 0.9 : 0.25)) % 1, x = ox + (p.x - 0.5) * or * (2 + 4 * y) * 1.4;
        if (lk.weather === "rain") { ctx.beginPath(); ctx.moveTo(x, oy + y * (H - oy)); ctx.lineTo(x - 2, oy + y * (H - oy) + 10); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x + Math.sin(T + p.x * 9) * 6, oy + y * (H - oy), 1.8, 0, 7); ctx.fill(); } } }
      if (lk.weather === "fog") { ctx.fillStyle = "rgba(200,210,225,0.08)"; ctx.fillRect(0, H * 0.35, W, H * 0.65); }
      // arches and shelves behind each plain-link door, warmed by the lantern
      
      for (const a of nav.querySelectorAll("a")) { const r = rect(a); if (r.w < 4) continue; const near = Math.max(0, 1 - Math.hypot(r.x + r.w / 2 - lxp, r.y + r.h / 2 - lyp) / (u * 0.55)) + (doc.activeElement === a || a.matches(":hover") ? 0.5 : 0);
        ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, [r.w / 2, r.w / 2, 10, 10]); else ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); ctx.fillStyle = "rgba(14,20,38," + (0.7).toFixed(2) + ")"; ctx.fillRect(r.x, r.y, r.w, r.h);
        for (let i = 1; i < 6; i++) { const y = r.y + r.h * (0.18 + i * 0.13); ctx.strokeStyle = "rgba(130,104,70," + (0.35 + near * 0.5) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
          for (let j = 0; j < 9; j++) { const bx = r.x + 6 + j * (r.w - 12) / 9, bh = 8 + seed(i * 9 + j + r.x) * 14; ctx.fillStyle = "rgba(" + (150 + seed(j + i) * 60 | 0) + "," + (110 + seed(j) * 50 | 0) + ",80," + (0.25 + near * 0.55) + ")"; ctx.fillRect(bx, y - bh, (r.w - 12) / 9 - 3, bh); } }
        ctx.restore(); }
}
export const ATHENAEUM = Object.freeze({ id: "athenaeum", prefKey: HALL_KEY, shape: "arch", bg: ["#0a1020", "#05070e"], lamp: "255,226,170", pill: "Reading room", pillLabel: "Open the Athenaeum reading room (optional)", dialog: "Athenaeum reading room",
  navLabel: "Athenaeum rooms (plain links into the app)", note: "Reading room. Planned interior: this picture is a procedural placeholder, the real interior art is not built yet.", rooms: ROOMS, secret: SECRET,
  secretAria: "A loose page on the floor (hidden room: the writing desk)", secretText: "A secondary room, found by lingering. Planned placeholder: no art yet. It opens the app's capture sheet for a new idea.", secretLink: "Capture a new idea",
  found: "You found a loose page: a hidden room.", done: "That is every room. Pick one, or go to the app.", tourLabel: "Guided look", offerLabel: "Offer this room after arriving", paint: athenaeumPaint, onRoom: null });
export const offerHall = (o) => offerRoom(ATHENAEUM, o);

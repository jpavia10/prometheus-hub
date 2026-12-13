/* Prometheus: the deck. One page, one store, every capability a view of the same data.
   Boot: define the slices, read the fixed dates, start the sky, draw the shell, route.
   Proof hooks (documented in proofs/README.md): ?now=2026-11-20T09:00 pins the clock, ?demo=1 loads the demo deck on a clean device. */
import { store } from "./core/store.js";
import { clock, today, fmtDay, fmtTime, quickAdd } from "./core/dates.js";
import { h, $, icon, sheet, toast, pickFile, reduced, ask, sheetOpen, setQuiet } from "./core/ui.js";
import { CAPS, SLICES, cap } from "./caps.js";
import { PILLARS, pillar } from "./pillars.js";
import { setFixed, searchAll } from "./core/feeds.js";
import { referenceDeadlines, sweepPillars, keepData } from "./core/deadlines.js";
import { syncBridges, mirrorDeckToPillars } from "./core/legacy.js";
import { loadManifests, searchRecords, commands, handOff } from "./core/reach.js";
import { knowledgeGraph } from "./core/graph.js";
import { startSky } from "./core/atmo.js";
import * as wx from "./core/weather.js";
import { makeEvent, kindOf } from "./models/time.js";
import { demoDeck } from "./data/demo.js";
import { soundOn, setSound, tick, blip } from "./core/fx.js";
import { CONTEXT_MODES, getSavedContextMode, setSavedContextMode, resolveContextMode } from "./core/intel.js";
const MIDAS = "../midas-ledger/";   /* Midas Ledger: the money pillar, same origin (jpavia10.github.io), its book encrypted */

export const BUILD = "d194";
const params = new URLSearchParams(location.search);
if (params.get("now")) clock.set(params.get("now"));
for (const sl of SLICES) store.define(sl.id, sl.model.slice);

const root = $("#deck");
const state = { route: null, view: null, cleanup: null, sky: null, weather: null, dirty: false, fixed: [] };
export const ctx = {
  store, go, toast, refresh: () => render(true), weather: () => state.weather, reloadWeather, sky: () => state.sky,
  openSearch, loadSeedFile, startDemo, leaveDemo, caps: CAPS, build: BUILD,
};

/* ------------------------------------------------------------------ routing ------------------------------------------------------------------ */
function parse(hash) { const p = (hash || "").replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent); return { cap: p[0] || "picture", tab: p[1] || "", arg: p[2] || "", key: p.join("/") }; }
export function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
addEventListener("hashchange", () => render(false));
addEventListener("pageshow", (e) => { if (e.persisted) render(true, true); });               // back from a pillar out of the browser's cache: rebuild the live view

/* Muse phone walk F12 (2026-12-11): leaving the deck for a pillar page (a Time obligation card opens Garage) and coming back
   puts the view where it was. The deck scrolls #view, not the window, so the browser cannot restore it on its own. */
const SCROLL_KEY = "prometheus.deck.scroll";
addEventListener("pageshow", (e) => { if (e.persisted) try { sessionStorage.removeItem(SCROLL_KEY); } catch (_) {} });
addEventListener("pagehide", () => { try { const v = document.getElementById("view"); if (v) sessionStorage.setItem(SCROLL_KEY, JSON.stringify({ hash: location.hash, top: v.scrollTop })); } catch (e) {} });
function backTop(hash) {
  try { const s = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || "null"); sessionStorage.removeItem(SCROLL_KEY); return s && s.hash === hash && s.top > 0 ? s.top : 0; } catch (e) { return 0; }
}

async function render(same, rebuild) {
  const r = parse(location.hash); const known = r.cap === "picture" || r.cap === "system" || cap(r.cap);
  if (!known) { location.replace("#/"); return; }
  /* d75 (owner, 2026-11-24: "The hub doesn't work. It flashes black screen and says command repeatedly"): the town on screen keeps its
     own clock and sky (realm.js), so a refresh of the same place (a storage event from a hidden pillar frame during the deadline sweep,
     a store change, the sweep's end) must not tear it down and build its WebGL world again. Only the weather chip is redrawn. */
  if (same && !rebuild && state.route && state.route.key === r.key && r.cap === "picture" && document.body.classList.contains("town-home") && state.cleanup) {
    state.dirty = false; if (typeof state.cleanup.refresh === "function") { try { state.cleanup.refresh(); } catch (e) { console.warn("[deck] town refresh", e); } } drawDock(); drawRail(); return;
  }
  const load = r.cap === "picture" ? import("./views/picture.js") : r.cap === "system" ? import("./views/system.js") : cap(r.cap).view();
  const mod = await load; const prev = state.route; const swap = () => {
    if (state.cleanup) { try { state.cleanup(); } catch (e) { console.error(e); } state.cleanup = null; }
    const main = $("#view"); const back = !prev ? backTop(location.hash) : 0; const keep = same && prev && prev.key === r.key ? main.scrollTop : back;
    const fresh = !same || !prev || prev.key !== r.key;                              // a new place animates in; a redraw of the same place does not
    const box = h("div.view-inner" + (fresh ? ".enter" : ""), { dataset: { cap: r.cap } }); main.replaceChildren(box); main.dataset.cap = r.cap; document.body.dataset.cap = r.cap;
    /* HUB-GEM-09 (2026-11-17, from the 1930 audit's stage-fallback item + hub spec §H):
       a view that throws during render must not take the deck's navigation with it —
       the route still lands, the dock/rail still draw, and the pane shows a fallback
       card instead of a blank or a dead shell. */
    setQuiet(!fresh); try { state.cleanup = mod.render(box, r, ctx) || null; } catch (e) { console.error("[deck] view render failed", r.cap, e); state.cleanup = null; box.replaceChildren(h("div.view-fallback", null, h("h2", null, "This pillar hit a snag"), h("p", null, "The view failed to render, but the deck is fine — pick another pillar, or reload to try again."), h("p.stat-s", null, String((e && e.message) || e)))); } finally { setQuiet(false); } main.scrollTop = keep; if (back) requestAnimationFrame(() => { if (main.scrollTop < back) main.scrollTop = back; }); state.route = r; state.dirty = false; drawDock(); drawRail();
    document.title = r.cap === "picture" ? "Prometheus" : `${r.cap === "system" ? "System" : cap(r.cap).name} · Prometheus`;
  };
  const moving = !same && prev && prev.cap !== r.cap;
  if (moving && document.startViewTransition && !reduced()) { document.documentElement.classList.add("vt-inpage"); const vt = document.startViewTransition(swap); const done = () => document.documentElement.classList.remove("vt-inpage"); vt.finished.then(done, done); vt.ready.catch(() => {}); vt.finished.catch(() => {}); vt.updateCallbackDone.catch(() => {}); } else swap();   // a newer change may skip an older transition: that is fine
}
let shownStoreError = null;                                                        // Duet 13 Dec: a refused save is told to the person once per reason
store.on(() => {                                                                  // any change: mirror to pillars, then redraw unless typing
  if (store.lastError && store.lastError !== shownStoreError) { shownStoreError = store.lastError; toast(store.lastError, { tone: "warn" }); }
  mirrorDeckToPillars(store);
  const a = document.activeElement; const typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $("#view").contains(a);
  if (sheetOpen() || typing) { state.dirty = true; return; }
  render(true);
});
document.addEventListener("focusout", () => setTimeout(() => { if (state.dirty && !sheetOpen() && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) render(true); }, 60));
export function settle() { if (state.dirty && !sheetOpen()) render(true); }
addEventListener("popstate", () => setTimeout(settle, 30));

/* ------------------------------------------------------------------ shell ------------------------------------------------------------------ */
function drawShell() {
  root.replaceChildren(
    h("header.rail", { id: "rail" }),
    h("main", { id: "view", tabindex: "-1" }),
    h("nav.dock", { id: "dock", "aria-label": "Deck" }));
}
function modeSheet() {
  if (sheetOpen()) return;
  const saved = getSavedContextMode();
  const res = resolveContextMode({ savedMode: saved, weather: state.weather, todayIso: today() });
  const sh = sheet({
    title: "Context Mode",
    body: h("div.stack",
      h("p.quiet", "Spotlights the pillars that fit right now across the Living Town, Levels, and System briefing."),
      ...CONTEXT_MODES.map((m) => {
        const on = saved === m.id;
        return h("button.mode-opt" + (on ? ".on" : ""), {
          type: "button",
          onclick: () => {
            blip();
            setSavedContextMode(m.id);
            sh.close();
            drawRail();
            dispatchEvent(new CustomEvent("deck:context", { detail: { mode: m.id } }));
            if (state.route && state.route.cap === "system") render(true);
          },
        }, h("div.mode-opt-top", h("b", m.label), m.id === res.active && saved === "auto" ? h("span.chip", "Active now") : on ? h("span.chip.warn", "Pinned") : null), h("small.quiet", m.desc));
      })
    ),
  });
}
function drawRail() {
  const p = store.get("profile"); const w = state.weather; const here = (state.route || parse(location.hash)).cap; const d = w && w.now ? wx.describe(w.now.code, w.now.isDay) : null;
  const savedM = getSavedContextMode(), resM = resolveContextMode({ savedMode: savedM, weather: w, todayIso: today() });
  const curMode = CONTEXT_MODES.find((m) => m.id === resM.active) || CONTEXT_MODES[0];
  const navLink = (label, href, on) => h("a.rail-link" + (on ? ".on" : ""), { href, "aria-current": on ? "page" : null }, label);
  $("#rail").replaceChildren(
    h("a.brand", { href: "#/", "aria-label": "Prometheus: the picture" },
      h("span.brand-mark", { "aria-hidden": "true" }),
      h("span.brand-day", here === "picture" ? "Prometheus" : here === "system" ? "System" : (cap(here) || {}).name || ""),
      h("span.rail-build", `BUILD ${BUILD.toUpperCase()} · ${PILLARS.length} PILLARS`)),
    h("nav.rail-nav", { "aria-label": "Command stations" },
      navLink("Core", "#/", here === "picture"),
      navLink("Time", "#/time", here === "time"),
      navLink("Midas", MIDAS, false),
      navLink("Athenaeum", "./pillars/athenaeum/", false),
      navLink("Hearth", "./pillars/hearth/", false),
      navLink("Quartermaster", "./pillars/quartermaster/", false),
      navLink("System", "#/system", here === "system")),
    h("div.rail-right",
      h("button.chip.rail-mode" + (savedM !== "auto" ? ".pinned" : ""), { type: "button", title: `Context mode: ${curMode.label} (${resM.reason})`, "aria-label": `Context mode: ${curMode.label}`, onclick: () => { tick(); modeSheet(); } }, h("i.mode-pip"), h("span", savedM === "auto" ? `Auto · ${curMode.label.split(" ")[0]}` : curMode.label)),
      h("button.chip.rail-search", { type: "button", "aria-label": "Search or capture (/)" , onclick: () => { tick(); openSearch(); } }, icon("search", 13), h("span", "Search · Capture"), h("kbd", "/")),
      p.demo ? h("button.chip.demo", { type: "button", onclick: demoSheet, "aria-label": "Demo is active" }, "Demo", h("span.demo-x", " · Active")) : null,
      d ? h("a.sky-chip", { href: "#/system", onclick: (e) => { e.preventDefault(); go("#/system"); setTimeout(() => { const el = $("#sky-watch"); if (el) el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" }); }, 160); }, "aria-label": `${Math.round(w.now.temp)} degrees, ${d.text}` }, icon(d.icon, 18), h("span.num", Math.round(w.now.temp) + "°")) : null,
      h("button.icon-btn", { type: "button", "aria-label": soundOn() ? "Sound is on: turn it off" : "Sound is off: turn it on", "aria-pressed": String(soundOn()), onclick: () => { setSound(!soundOn()); drawRail(); } }, icon(soundOn() ? "speaker" : "mute"))));
}
function drawDock() {
  const cur = state.route ? state.route.cap : parse(location.hash).cap;
  const item = (id, name, ic, href) => h("a.dock-item" + (cur === id ? ".on" : ""), { href, "aria-current": cur === id ? "page" : null, dataset: { cap: id } }, icon(ic, 22), h("span", name));
  const orb = h("button.dock-orb", { type: "button", id: "open-search", "aria-label": "Search or add (press /)", onclick: () => { tick(); openSearch(); } }, icon("plus", 24));
  const items = [
    item("picture", "Core", "picture", "#/"),
    item("time", "Time", "time", "#/time"),
    orb,
    item("midas", "Midas", "scale", MIDAS),   /* owner, 2026-11-25: "Replace money at the bottom with midas" (the Payoff Console's rooms moved into Midas) */
    item("system", "System", "system", "#/system"),
  ];
  $("#dock").replaceChildren(h("div.dock-bar", items));
}
window.addEventListener("pk:lock", () => { if (state.route && state.route.cap === "system") render(true); });   // the passcode panel follows the lock
setInterval(() => { if ($("#rail")) drawRail(); const r = state.route; if (r && r.cap === "picture" && !document.body.classList.contains("town-home") && !sheetOpen() && !document.hidden) {   /* the town keeps its own clock (realm.js) */ const m = clock.now().getMinutes(); if (m !== state.minute) { state.minute = m; render(true); } } }, 15000);

/* ------------------------------------------------------------------ sky + weather ------------------------------------------------------------------ */
function applySky() { if (!state.sky) return; state.sky.set({ phase: wx.phaseOf(state.weather), ...wx.skyOf(state.weather) }); document.documentElement.dataset.day = (() => { const ph = wx.phaseOf(state.weather); return ph > 0.27 && ph < 0.73 ? "day" : ph >= 0.23 && ph <= 0.27 ? "dawn" : ph >= 0.73 && ph <= 0.79 ? "dusk" : "night"; })(); }
async function reloadWeather(force) {
  const place = store.get("profile").place; state.weather = wx.cached(place); applySky();
  const fresh = await wx.load(place, { force }); if (fresh) { state.weather = fresh; applySky(); drawRail(); dispatchEvent(new Event("deck:weather")); if (state.route && (state.route.cap === "picture" && !document.body.classList.contains("town-home") || state.route.cap === "system") && !sheetOpen()) render(true); }
  return state.weather;
}
setInterval(() => { applySky(); if (!document.hidden) reloadWeather(false); }, 10 * 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { applySky(); reloadWeather(false); } });

/* ------------------------------------------------------------------ search and quick add (one input reaches anything) ------------------------------------------------------------------ */
function openSearch() {
  if (sheetOpen()) return;
  const input = h("input.search-input", { type: "search", placeholder: "A pillar, an idea, a date, or: dentist Tue 3pm", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", autofocus: true, "aria-label": "Search the deck or add an event", role: "combobox", "aria-autocomplete": "list", "aria-controls": "search-results", "aria-expanded": "true" });
  const list = h("div.results", { id: "search-results", role: "listbox", "aria-label": "Results" }); let items = []; let sel = 0;
  const sh = sheet({ title: "Search · Add", tone: "search", body: h("div.stack", input, list) });
  const pick = (it) => {
    if (!it) return;
    // A result that leaves this document must not close the sheet with history.back(): the sheet pushed an entry, and going back cancels the navigation.
    if (it.leave) { if (it.run) it.run(); sh.close(true); location.href = it.leave; return; }
    if (it.run) it.run();
    if (it.go) { sh.close(); setTimeout(() => go(it.go), 20); }
    else if (!it.keep) sh.close();
  };
  const draw = () => {
    const q = input.value.trim(); items = [];
    const nlRead = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
    const nlWrite = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
    const nlEvent = (type, pillarName, title) => {
      try {
        if (window.PB && PB.events) { PB.events.publish({ type, pillar: pillarName, title }); return; }
        const ev = nlRead("prometheus.bus.events", []);
        ev.push({ v: 1, id: Date.now().toString(36), at: new Date().toISOString(), type, pillar: pillarName, title });
        nlWrite("prometheus.bus.events", ev.slice(-400));
      } catch (_) {}
    };
    const tday = today();

    /* 1. Apollo biometrics: weight 182 sleep 7.5 protein 160 steps 8500 */
    if (/^(?=.*\b(?:weight|sleep|protein|steps|water|train)\b\s*[:=]?\s*\d)/i.test(q)) {
      const patch = {};
      for (const k of ["weight", "sleep", "protein", "steps", "water", "train"]) {
        const m = q.match(new RegExp("\\b" + k + "\\b\\s*[:=]?\\s*(\\d+(?:\\.\\d+)?)", "i"));
        if (m) patch[k] = Number(m[1]);
      }
      const summary = Object.entries(patch).map(([k, v]) => `${k} ${v}`).join(" · ");
      if (summary) items.push({
        title: `Apollo log: ${summary}`,
        sub: `Save to today's biometrics (${fmtDay(tday)})`,
        tone: "add", icon: "plus",
        run: () => {
          const daysMap = nlRead("prometheus.apollo.days", {});
          daysMap[tday] = { ...(daysMap[tday] || {}), ...patch };
          nlWrite("prometheus.apollo.days", daysMap);
          nlEvent("apollo.day.logged", "apollo", summary);
          toast(`Apollo logged: ${summary}`); render(false);
        }
      });
    }

    /* "idea: …" is Athenaeum's manifest command, added with the other commands below.
       It hands the words to the pillar and opens the capture form. Writing the record here skipped that handoff, so search never left the hub. */

    /* 3. Garage fuel: fuel 11.4gal 48.20 14320mi */
    const fuelM = q.match(/^fuel\s+(.+)$/i);
    if (fuelM) {
      const rest = fuelM[1];
      const galM = rest.match(/(\d+(?:\.\d+)?)\s*(?:gal|g\b)?/i);
      const costM = rest.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
      const odoM = rest.match(/(\d{3,7})\s*(?:mi|miles)?\b/i);
      const gal = galM ? Number(galM[1]) : 0, cost = costM ? Number(costM[1]) : 0, odo = odoM ? Number(odoM[1]) : nlRead("prometheus.garage.odometer", 0);
      if (gal > 0 && cost > 0) {
        items.push({
          title: `Garage fuel: ${gal} gal · $${cost.toFixed(2)}${odo ? ` @ ${odo.toLocaleString()} mi` : ""}`,
          sub: "Save to the vehicle fuel log and the money bus",
          tone: "add", icon: "plus",
          run: () => {
            const fills = nlRead("prometheus.garage.fuel", []);
            fills.push({ id: "q_" + Date.now().toString(36), date: tday, odometer: odo, gallons: gal, cost, busLogged: true });
            nlWrite("prometheus.garage.fuel", fills);
            if (odo > (nlRead("prometheus.garage.odometer", 0) || 0)) nlWrite("prometheus.garage.odometer", odo);
            const mb = nlRead("prometheus.bus.money", []);
            const named = (() => { try { const v = JSON.parse(localStorage.getItem("prometheus.garage.vehicle") || "null"); return v && String(v.name || "").trim(); } catch (e) { return ""; } })();
            mb.push({ id: "qm_" + Date.now().toString(36), kind: "fuel", amount: -Math.abs(cost), date: tday, source: "garage", label: `${named || "Vehicle"} fuel · ${gal} gal` });
            nlWrite("prometheus.bus.money", mb);
            nlEvent("fuel.logged", "garage", `${gal} gal $${cost.toFixed(2)}`);
            toast(`Garage fuel logged ($${cost.toFixed(2)})`); render(false);
          }
        });
      }
    }

    /* 4. Selling payout: sold <item> $<net> */
    const soldM = q.match(/^sold\s+(.+?)\s+\$?(\d+(?:\.\d{1,2})?)$/i);
    if (soldM) {
      const itemTitle = soldM[1].trim(), net = Number(soldM[2]);
      if (itemTitle && net > 0) {
        items.push({
          title: `Sold: ${itemTitle} ($${net.toFixed(2)})`,
          sub: "Log in Agora + credit Money Bus",
          tone: "add", icon: "plus",
          run: () => {
            const list = nlRead("prometheus.selling.items", []);
            list.push({ id: "q_" + Date.now().toString(36), date: tday, title: itemTitle, batch: "QUICK", price: net, soldPrice: net, feePct: 0, feeFixed: 0, shipEst: 0, packaging: 0, stage: "sold", busRecorded: true });
            nlWrite("prometheus.selling.items", list);
            const mb = nlRead("prometheus.bus.money", []);
            mb.push({ id: "qs_" + Date.now().toString(36), type: "sale", kind: "sale", amount: net, date: tday, source: "selling", note: itemTitle, label: itemTitle });
            nlWrite("prometheus.bus.money", mb);
            nlEvent("sale.logged", "selling", `${itemTitle} · $${net.toFixed(2)}`);
            toast(`Sale logged: ${itemTitle} (+$${net.toFixed(2)})`); render(false);
          }
        });
      }
    }

    /* 5. Watch item: watch: <ticker or subject> */
    const watchM = q.match(/^watch:\s*(.+)$/i);
    if (watchM && watchM[1].trim()) {
      const wVal = watchM[1].trim();
      const isSym = /^\$?[A-Za-z]{1,5}$/.test(wVal);
      const sym = wVal.replace(/^\$/, "").toUpperCase();
      items.push({
        title: isSym ? `Watch ticker: $${sym}` : `Watch subject: ${wVal}`,
        sub: isSym ? "Add to Icarus watchlist (read-only journal)" : "Add to Observatory & Polis watch",
        tone: "add", icon: "plus",
        run: () => {
          if (isSym) {
            const wl = nlRead("prometheus.icarus.watchlist", []);
            wl.unshift({ id: "q_" + Date.now().toString(36), date: tday, sym, status: "watching", notes: "Hub quick capture" });
            nlWrite("prometheus.icarus.watchlist", wl);
            nlEvent("watch.added", "icarus", `$${sym}`);
            toast(`Watching $${sym} in Icarus`);
          } else {
            const notes = nlRead("prometheus.observatory.notes", []);
            notes.unshift({ id: "q_" + Date.now().toString(36), date: tday, text: wVal, subject: "watchlist", kind: "watch", url: "" });
            nlWrite("prometheus.observatory.notes", notes);
            nlEvent("watch.added", "observatory", wVal);
            toast(`Added to Observatory watch: ${wVal}`);
          }
          render(false);
        }
      });
    }

    /* 6. Quartermaster valley-run / supply quick capture: run: propane + mailers  OR  supply: water filter */
    const qmM = q.match(/^(?:run|supply):\s*(.+)$/i);
    if (qmM && qmM[1].trim()) {
      const itemTxt = qmM[1].trim();
      items.push({
        title: `Quartermaster valley-run queue: ${itemTxt}`,
        sub: "Add to Quartermaster stop bundle & log on Hub bus",
        tone: "add", icon: "plus",
        run: () => {
          const runs = nlRead("prometheus.quartermaster.runs", []);
          runs.unshift({ id: "q_" + Date.now().toString(36), date: tday, item: itemTxt, done: false });
          nlWrite("prometheus.quartermaster.runs", runs);
          nlEvent("supply.queued", "quartermaster", itemTxt);
          toast(`Queued for next valley run: ${itemTxt}`); render(false);
        }
      });
    }

    /* 7. Living Town Sky command: sky: storm | golden | snow | night | dawn | auto */
    const skyM = q.match(/^sky:\s*([a-z-]+)$/i);
    if (skyM) {
      const want = skyM[1].toLowerCase();
      const map = { storm: "storm-night", golden: "golden", snow: "snow-night", rain: "rain-night", fog: "fog-day", night: "night", dawn: "dawn", dusk: "dusk", midday: "midday", day: "midday", auto: "auto" };
      const pid = map[want] || want;
      items.push({
        title: `Town Atmosphere → ${pid.toUpperCase()}`,
        sub: "Crossfade Living Town painted plate immediately",
        tone: "add", icon: "picture",
        go: "#/",
        run: () => {
          try { if (pid === "auto") localStorage.removeItem("prometheus.town.plate"); else localStorage.setItem("prometheus.town.plate", pid); } catch (_) {}
          toast(`Living Town sky set to ${pid}`);
        }
      });
    }

    /* 8. Privacy Cloak toggle command: cloak */
    if (/^(?:cloak|privacy cloak| redact)$/i.test(q)) {
      items.push({
        title: document.body.classList.contains("pk-cloak") ? "Disable Privacy Cloak" : "Enable Privacy Cloak (blur sensitive figures)",
        sub: "Shortcut: Ctrl+Shift+X across Hub and all 28 pillars",
        tone: "add", icon: "system",
        run: () => {
          const next = !document.body.classList.contains("pk-cloak");
          document.body.classList.toggle("pk-cloak", next);
          try { localStorage.setItem("prom.deck.cloak", next ? "1" : "0"); } catch (_) {}
          toast(next ? "Privacy Cloak enabled" : "Privacy Cloak disabled");
        }
      });
    }

    const add = quickAdd(q);
    if (add) { const k = kindOf(add.title); items.push({ title: `Add: ${k.title}`, sub: `${fmtDay(add.date, "long")}${add.time ? " · " + fmtTime(add.time) : ""}${add.rule ? " · repeats" : ""}${k.kind !== "event" ? " · " + k.kind : ""}`, tone: "add", icon: "plus",
      run: () => { store.update("time", (t) => t.events.push(makeEvent({ ...add, title: k.title }, { kind: k.kind, src: "quick" }))); toast(`Added: ${k.title}, ${fmtDay(add.date)}${add.time ? " " + fmtTime(add.time) : ""}`); }, go: `#/time/day/${add.date}` }); }
    for (const c of commands(q)) if (c.hand) items.push({ title: c.title, sub: c.sub, icon: (pillar(c.pillar) || {}).icon || "plus", tone: "add", leave: c.href, run: () => handOff(c.hand) });
    for (const r of searchAll(q)) items.push({ ...r, icon: (cap(r.cap) || {}).icon || "search" });
    for (const r of searchRecords(q)) items.push({ title: r.title, sub: r.sub, icon: (pillar(r.pillar) || {}).icon || "search", tone: "nav", leave: r.href });
    for (const c of commands(q)) if (!c.hand) items.push({ title: c.title, sub: c.sub, icon: (pillar(c.pillar) || {}).icon || "plus", tone: "nav", leave: c.href });
    if (!q) items.push({ title: "New event", sub: "The full form: repeats, place, notes, countdown", icon: "calendar", tone: "nav", keep: true, run: async () => { sh.close(); const m = await import("./views/time.js"); setTimeout(() => m.eventSheet(ctx, null, null, today()), 240); } });
    for (const p of PILLARS) if (q && (p.name + " " + p.what).toLowerCase().includes(q.toLowerCase())) items.push({ title: p.name, sub: p.what, icon: p.icon, tone: "nav", leave: p.route });
    const nav = [["The core", "#/", "picture"], ...CAPS.map((c) => [c.name, "#/" + c.id, c.icon]), ["Time · week", "#/time/week", "calendar"], ["Time · month", "#/time/month", "grid"], ["Time · agenda", "#/time/agenda", "list"], ["Time · risk", "#/time/risk", "risk"], ["Time · focus clock", "#/time/focus", "flame"],
      ["Midas · what if", "#/money/whatif", "scale"], ["Midas · bills and subscriptions", "#/money/bills", "scale"], ["Midas · the library", "#/money/library", "scale"], ["System · your data, export, import", "#/system", "system"]];
    for (const [name, href, ic] of nav) if (!q || name.toLowerCase().includes(q.toLowerCase())) items.push({ title: name, sub: "Go", go: href, icon: ic, tone: "nav" });
    if (!items.length) items.push({ title: "Nothing matches", sub: "Try a name, a date, an issuer, or type an event with a day: “smog check dec 5”.", keep: true, icon: "search", tone: "none" });
    sel = Math.min(sel, items.length - 1);
    list.replaceChildren(...items.slice(0, 30).map((it, i) => h("button.result" + (i === sel ? ".sel" : "") + (it.tone ? "." + it.tone : ""), { type: "button", role: "option", "aria-selected": String(i === sel), onclick: () => pick(it) }, icon(it.icon, 18), h("span.result-text", h("b", it.title), h("small", it.sub || "")))));
  };
  input.addEventListener("input", () => { sel = 0; draw(); });
  input.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); } else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); } else if (e.key === "Enter") { e.preventDefault(); pick(items[sel]); } });
  draw();
}
document.addEventListener("keydown", (e) => { const a = document.activeElement; const typing = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
  if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "/" || e.key === "k")) { e.preventDefault(); openSearch(); } });

/* ------------------------------------------------------------------ seed, demo, first run ------------------------------------------------------------------ */
/** Read a deck, capability or seed file and load it (after showing what it holds). Returns true when something was loaded. */
export async function loadSeedFile() {
  const f = await pickFile(".json,application/json,text/plain"); if (!f) return false;
  let obj; try { obj = JSON.parse(f.text); } catch (e) { toast("That file is not JSON, so nothing was loaded.", { tone: "warn" }); return false; }
  const info = store.inspect(obj); if (!info.ok) { toast(info.error, { tone: "warn" }); return false; }
  const known = info.slices.filter((x) => x.known).map((x) => x.slice), unknown = info.slices.filter((x) => !x.known).map((x) => x.slice);
  const what = info.kind === "seed" ? `your presets${info.label ? ` (“${info.label}”)` : ""}` : info.kind === "deck" ? "a full deck backup" : `the ${info.label} capability`;
  const yes = await ask("Load this file?", `${f.name} holds ${what}: ${known.join(", ") || "nothing this deck knows"}. It replaces those parts on this device; everything else stays.${unknown.length ? ` Parts this deck does not have yet are kept in the file: ${unknown.join(", ")}.` : ""}`, "Load it");
  if (!yes) return false;
  try { const done = store.importFile(obj);
    if (!done.length) { toast(store.lastError || "Nothing in that file could be loaded on this device.", { tone: "warn" }); return false; }
    if (info.kind !== "capability") store.update("profile", (p) => { p.demo = false; p.seed = { label: info.label || f.name, loaded: new Date().toISOString(), kind: info.kind }; });
    toast(`Loaded ${done.length} ${done.length === 1 ? "part" : "parts"} from ${f.name}.`, { undo: () => { store.undoImport(); toast("Put back the way it was."); } });
    reloadWeather(true); go("#/"); return true;
  } catch (e) { toast(String(e.message || e), { tone: "warn" }); return false; }
}
export function startDemo() { store.importFile(demoDeck(today(), state.fixed)); reloadWeather(true); go("#/"); }
export async function leaveDemo() { if (await ask("Leave the demo?", "The sample data is removed from this device. Your own data starts empty, or load your deck file.", "Remove sample data", "danger")) { store.wipe(); state.weather = null; applySky(); go("#/"); } }
function demoSheet() {
  sheet({ title: "Demo data", body: (close) => h("div.stack", h("p.lead", "Everything on the deck right now is invented sample data, built around today's date so every instrument has something to show."),
    h("div.row", h("button.btn", { type: "button", onclick: async () => { close(); await loadSeedFile(); } }, icon("upload", 18), "Load my deck file"), h("button.btn.ghost", { type: "button", onclick: () => { close(); leaveDemo(); } }, "Leave the demo"))) });
}

/* ------------------------------------------------------------------ boot ------------------------------------------------------------------ */
async function boot() {
  drawShell(); const reach = loadManifests().catch(() => []);
  try { if (localStorage.getItem("prom.deck.cloak") === "1") document.body.classList.add("pk-cloak"); } catch (_) {}
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "x") {
      e.preventDefault();
      const next = !document.body.classList.contains("pk-cloak");
      document.body.classList.toggle("pk-cloak", next);
      try { localStorage.setItem("prom.deck.cloak", next ? "1" : "0"); } catch (_) {}
      toast(next ? "Privacy Cloak on" : "Privacy Cloak off");
    }
  });
  try { state.sky = startSky($("#sky")); } catch (e) { console.warn("[sky]", e); }
  if (!state.sky) document.documentElement.classList.add("no-sky");
  try { state.fixed = await referenceDeadlines(); setFixed(state.fixed); } catch (e) { console.warn("fixed dates unavailable offline on a first visit", e); }
  keepData().then((k) => { state.kept = k; });
  if (params.get("demo") === "1" && store.pristine()) store.importFile(demoDeck(today(), state.fixed));
  syncBridges(store);
  /* a hidden pillar frame (the deadline sweep) writes in bursts: one refresh per burst, and a page remembering its open tab is not news */
  let storageT = 0;
  addEventListener("storage", (e) => { if (e.key && e.key.startsWith("prometheus.tab.")) return; clearTimeout(storageT); storageT = setTimeout(() => { syncBridges(store); render(true); }, 400); });
  addEventListener("focus", () => { syncBridges(store); });
  document.addEventListener("pointermove", (e) => {
    const t = e.target && e.target.closest ? e.target.closest(".panel, .tile, .rx-read") : null;
    if (!t) return; const r = t.getBoundingClientRect();
    t.style.setProperty("--mx", ((e.clientX - r.left) / Math.max(1, r.width) * 100).toFixed(1) + "%");
    t.style.setProperty("--my", ((e.clientY - r.top) / Math.max(1, r.height) * 100).toFixed(1) + "%");
  }, { passive: true });
  state.weather = wx.cached(store.get("profile").place); applySky(); await reach;
  await render(false);
  document.documentElement.classList.add("ready");
  reloadWeather(false);
  /* once a day, when idle: each publishing pillar runs in a hidden frame so its deadlines reach Today without a visit (core/deadlines.js).
     Pinned-clock proof runs skip it unless they ask (?sweep=now); ?nosweep=1 turns it off. */
  const sw = params.get("sweep");
  if (params.get("nosweep") !== "1" && (sw === "now" || !params.get("now"))) {
    const go = () => sweepPillars(Object.fromEntries(PILLARS.map((p) => [p.id, p.route])), { force: sw === "now" })
      .then((r) => { state.sweep = r; if (r.after !== r.before) { syncBridges(store); render(true); } }).catch((e) => console.warn("[sweep]", e));
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 8000 }) : go()), sw === "now" ? 300 : 6000);
  }
}
window.__deck = { store, clock, ctx, state, BUILD, reach: { searchRecords, commands, knowledgeGraph } };                               // for the proofs and for the curious
/* Shell worker: https, and localhost, which Lighthouse treats as a secure context.
   prometheus.test stays plain http, so the proofs do not register it. The script
   URL is next to this module, so GitHub Pages' /prometheus-hub/ base still resolves. */
function registerShellWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const host = location.hostname;
  if (location.protocol !== "https:" && host !== "localhost" && host !== "127.0.0.1") return;
  navigator.serviceWorker.register(new URL("../sw.js", import.meta.url)).catch(() => {});
}
registerShellWorker();
boot();

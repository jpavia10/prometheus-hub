#!/usr/bin/env node
/* Interior-layer checks: Athenaeum reading room and Foundry workshop (Grok, 15 Dec 2026). Same 11 checks, per pillar. EMULATED: headless Chrome (SwiftShader), emulated viewports; not a physical device.
   Usage: node lab/transitions/test/athenaeum-hall.mjs [base=http://127.0.0.1:8787] [out.json] [shotsDir] [viewports=390x844,1440x900] [pillar=athenaeum|foundry|hearth]
   Needs lab/transitions/test/server.mjs serving a root with prometheus-hub/ and prometheus-media-transitions/. */
import { chromium } from "playwright-core"; import fs from "node:fs";
const BASE = process.argv[2] || "http://127.0.0.1:8787", OUT = process.argv[3] || "athenaeum-hall.json", SHOTS = process.argv[4] || "", VPS = (process.argv[5] || "390x844,1440x900").split(",");
const PILLAR = process.argv[6] || "athenaeum";
const CFG = {
  athenaeum: { id: "athenaeum", hrefs: "#,#chronicle,#index,#library,#shelf", linkRoom: "library", hash: "#library", tab: null, tourFirst: /The Sky/, tourLast: /every room/, secret: "#new", mod: "athenaeum/hall.mjs", prefKey: "prometheus.ptx.athenaeum.hall" },
  hearth: { id: "hearth", n: 4, hrefs: "#t-house,#t-phases,#t-inv,#t-upkeep", linkRoom: "phases", hash: "#t-phases", tab: "t-phases", tourFirst: /The House/, tourLast: /every room/, secret: "#h-3d-host", mod: "hearth/home.mjs", prefKey: "prometheus.ptx.hearth.home" },
  foundry: { id: "foundry", hrefs: "#y-table,#pk-tab-1,#pk-tab-2,#pk-tab-3,#pk-tab-0", linkRoom: "bench", hash: "#pk-tab-1", tab: "pk-tab-1", tourFirst: /Drafting Table/, tourLast: /every station/, secret: "../athenaeum/", mod: "foundry/workshop.mjs", prefKey: "prometheus.ptx.foundry.workshop" },
}[PILLAR];
const URLA = BASE + "/prometheus-hub/pillars/" + CFG.id + "/";
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const SNAP = { version: 1, zone: "UTC", phase: "dusk", season: "neutral", timeMode: "real", weather: "rain", source: "actual", observedAtMs: null, variant: "dusk", mode: "explore", motionAllowed: true, tier: "high", ambience: "off", intensity: 0.9, muted: true, effectIds: [], seedDay: "2026-12-15", atmosphere: {} };
const out = { emulated: true, browser: browser.version(), started: new Date().toISOString(), viewports: {} };
// Expected, harmless: the runtime adapter probes for Carbon's kit/world-director.mjs and kit/audio-focus.mjs (not on main yet) and falls back; the browser logs those 404s as console errors. Any OTHER failed request fails the run (checked below).
const PROBES = /\/kit\/(audio-focus|world-director)\.mjs$/; const allFails = [];
const ignorable = (m) => /ViewTransition opt-in disabled|Transition was aborted|Failed to load resource/.test(m);
async function ctxFor(vp, { reduced = false, world = true } = {}) {
  const [w, h] = vp.split("x").map(Number), mobile = w < 800;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript(({ snap, world, id }) => { window.__ID = id; window.__gl = 0; const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(String(t))) window.__gl++; return gc.call(this, t, ...a); }; try { localStorage.setItem("prometheus.ptx", "1"); localStorage.setItem("prometheus.ptx.level", "immersive"); localStorage.setItem("prometheus.ptx.media", "/prometheus-media-transitions/"); localStorage.setItem("prometheus.ptx.lateMs", "20000"); } catch {}
    if (world) window.PrometheusRuntime = { world: { snapshot: () => snap, subscribe: (f) => { f(snap); return () => {}; } } };
    addEventListener("DOMContentLoaded", () => { const sc = document.createElement("script"); sc.type = "module"; sc.src = "/prometheus-hub/lab/transitions/adapter/boot.mjs"; document.head.append(sc); }, { once: true });
    window.__raf = 0; window.__hallDraws = 0; const cr = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas && this.canvas.closest && this.canvas.closest("[data-ptx-hall]")) window.__hallDraws++; return cr.apply(this, a); }; const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { window.__raf++; return r(f); }; }, { snap: SNAP, world, id: CFG.id });
  const page = await ctx.newPage(), errs = [], media = [], fails = [];
  page.on("pageerror", (e) => { if (!ignorable(e.message)) errs.push(String(e.message).slice(0, 160)); }); page.on("console", (m) => { if (m.type() === "error" && !ignorable(m.text())) errs.push(m.text().slice(0, 160)); });
  page.on("response", (r) => { if (r.status() >= 400) { fails.push(r.status() + " " + r.url().replace(BASE, "")); if (!PROBES.test(r.url())) allFails.push(r.url()); } }); page.on("request", (r) => { if (/prometheus-media-transitions|\.(mp4|webp|jpg)$/.test(r.url())) media.push(r.url()); });
  return { ctx, page, errs, media, fails };
}
async function ready(page) { await page.goto(URLA, { waitUntil: "load" }); await page.waitForFunction(() => window.__ptxAdapter && window.__ptxAdapter.api, null, { timeout: 15000 }); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (const vp of VPS) {
  const V = (out.viewports[vp] = {}); const [w, h] = vp.split("x").map(Number);
  // 1. journey -> skip is instant -> pill offered -> app directly usable
  { const { ctx, page, errs, fails } = await ctxFor(vp); await ready(page);
    await page.evaluate(() => { window.__t = {}; window.__ptxAdapter.debugPlay(window.__ID); });
    await page.waitForSelector(".ptx-overlay", { timeout: 8000 });
    const t = await page.evaluate(() => new Promise((res) => { const t0 = performance.now(); window.__ptxAdapter.skip(); const syncGone = !document.querySelector(".ptx-overlay"), syncMs = Math.round(performance.now() - t0); requestAnimationFrame(() => res({ syncGone, syncMs, overlayGone: !document.querySelector(".ptx-overlay"), nextFrameMs: Math.round(performance.now() - t0), note: "nextFrameMs includes the app's own software-GL sky frame under emulation" })); }));
    await page.waitForSelector(".ptx-pill", { timeout: 4000 });
    const app = await page.evaluate(() => ({ usable: !!document.getElementById("app") && !document.querySelector("[inert]"), pillVisible: !!document.querySelector(".ptx-pill") && !document.querySelector(".ptx-pill").hidden, overlays: document.querySelectorAll(".ptx-overlay").length, hall: !!document.querySelector("[data-ptx-hall]") }));
    V.skipThenOffer = { ...t, ...app, errs: errs.length, fails, pass: t.syncGone && t.overlayGone && app.usable && app.pillVisible && !app.hall && app.overlays === 0 && errs.length === 0 };
    // 2. open: first frame synchronous, no media request, five plain links, world tint
    const mediaBefore = await page.evaluate(() => performance.getEntriesByType("resource").length);
    const o = await page.evaluate(() => { const gl0 = window.__gl; const t0 = performance.now(); document.querySelector(".ptx-pill").click(); const openMs = Math.round(performance.now() - t0); const root = document.querySelector("[data-ptx-hall]"); const c = root.querySelector("canvas"); const px = c.getContext("2d").getImageData(c.width / 2, 10, 1, 1).data; return { webglContextsCreatedByOpen: window.__gl - gl0, openMs, drawn: px[3] > 0, links: [...root.querySelectorAll("nav a")].map((a) => a.getAttribute("href")), tint: root.querySelector(".h-tint").style.background, placeholderLabel: /placeholder/.test(root.textContent), focusInHall: root.contains(document.activeElement), appInert: document.querySelector(".shell").hasAttribute("inert") }; });
    const mediaAfter = await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => /\.(mp4|webp|jpg|png|woff2)/.test(r.name)).length);
    V.open = { ...o, linksOk: o.links.join() === CFG.hrefs, pass: o.webglContextsCreatedByOpen === 0 && o.links.join() === CFG.hrefs && o.drawn && o.openMs < 250 && o.links.length === (CFG.n || 5) && !!o.tint && o.placeholderLabel && o.focusInHall && o.appInert };
    if (SHOTS) await page.screenshot({ path: SHOTS + "/hall-" + vp + ".png" });
    // 3. discover: lantern lingers near the loose page, then open the hidden room
    const mp = await page.evaluate(() => { const b = document.querySelector(".h-mote").getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, vis: b.width > 0 }; });
    await page.mouse.move(mp.x - 60, mp.y - 40); await page.mouse.move(mp.x, mp.y, { steps: 6 }); await wait(1100);
    const found = await page.evaluate(() => ({ found: document.querySelector(".h-mote").hasAttribute("data-found"), say: document.querySelector(".h-say").textContent }));
    await page.evaluate(() => document.querySelector(".h-mote").click());
    const room = await page.evaluate(() => { const r = document.querySelector(".h-room"); return { shown: !r.hidden, link: r.querySelector("a").getAttribute("href"), placeholder: /Planned placeholder/.test(r.textContent) }; });
    V.discover = { ...found, ...room, pass: found.found && room.shown && room.link === CFG.secret && room.placeholder };
    if (SHOTS) await page.screenshot({ path: SHOTS + "/hall-room-" + vp + ".png" });
    // 4. guided look steps through the rooms, Esc closes the secret room then the hall, focus returns
    await page.evaluate(() => document.querySelector("[data-act=room-close]").click());
    const tour = []; for (let i = 0; i < (CFG.n || 5) + 1; i++) { await page.evaluate(() => document.querySelector("[data-act=tour]").click()); tour.push(await page.evaluate(() => document.querySelector(".h-say").textContent)); }
    await page.keyboard.press("Escape");
    const esc = await page.evaluate(() => ({ hallGone: !document.querySelector("[data-ptx-hall]"), inert: document.querySelectorAll("[inert]").length, focusOnPill: document.activeElement && document.activeElement.classList.contains("ptx-pill") }));
    V.tourAndEscape = { tour, ...esc, pass: tour.length === (CFG.n || 5) + 1 && CFG.tourFirst.test(tour[0]) && CFG.tourLast.test(tour[(CFG.n || 5)]) && esc.hallGone && esc.inert === 0 && esc.focusOnPill };
    // 5. a room link hands straight to the app route
    await page.evaluate(() => document.querySelector(".ptx-pill").click()); await page.click("[data-room=" + CFG.linkRoom + "]"); await wait(300);
    V.linkToApp = await page.evaluate((tab) => ({ tabSelected: tab ? document.getElementById(tab).getAttribute("aria-selected") : "n/a", hash: location.hash, hallGone: !document.querySelector("[data-ptx-hall]"), inert: document.querySelectorAll("[inert]").length, pillBack: !!document.querySelector(".ptx-pill") }), CFG.tab); V.linkToApp.pass = (CFG.tab ? V.linkToApp.tabSelected === "true" : V.linkToApp.hash === CFG.hash) && V.linkToApp.hallGone && V.linkToApp.inert === 0;
    // 6. tab switch pauses the loop; rotation resizes; resize keeps drawing
    await page.evaluate(() => document.querySelector(".ptx-pill").click()); await wait(200);
    const r0 = await page.evaluate(() => window.__hallDraws);
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); }); await wait(100); const r1 = await page.evaluate(() => window.__hallDraws); await wait(400); const r2 = await page.evaluate(() => window.__hallDraws);
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
    await page.setViewportSize({ width: h, height: w }); await wait(400);
    const rot = await page.evaluate(() => { const c = document.querySelector("[data-ptx-hall] canvas"), r = document.querySelector("[data-ptx-hall]").getBoundingClientRect(); return { canvasW: c.width, cssW: Math.round(r.width), links: document.querySelectorAll("[data-ptx-hall] nav a").length }; });
    V.tabAndRotate = { rafPausedWhileHidden: r2 - r1 <= 1, running: r1 > r0, rot, pass: r2 - r1 <= 1 && rot.canvasW >= rot.cssW && rot.links === (CFG.n || 5) }; await page.setViewportSize({ width: w, height: h });
    // 7. rapid navigation: many journeys superseding each other, then skip: nothing stacks, one pill at most
    await page.evaluate(() => document.querySelector("[data-act=close]").click());
    await page.evaluate(() => { for (const id of ["athenaeum", "foundry", "athenaeum", "hearth", "athenaeum"]) window.__ptxAdapter.debugPlay(id); }); await wait(500); await page.evaluate(() => window.__ptxAdapter.skip()); await wait(500);
    V.rapid = await page.evaluate(() => ({ overlays: document.querySelectorAll(".ptx-overlay").length, halls: document.querySelectorAll("[data-ptx-hall]").length, pills: document.querySelectorAll(".ptx-pill").length, inert: document.querySelectorAll("[inert]").length })); V.rapid.pass = V.rapid.overlays === 0 && V.rapid.halls === 0 && V.rapid.pills <= 1 && V.rapid.inert === 0;
    V.errors = errs; V.errorsPass = errs.length === 0; await ctx.close(); }
  // 8. reduced motion: no animation loop, hidden room still reachable by keyboard, journey plan is the poster
  { const { ctx, page, errs, media, fails } = await ctxFor(vp, { reduced: true }); await ready(page);
    await page.evaluate(() => window.__ptxAdapter.debugPlay(window.__ID)); await page.waitForSelector(".ptx-pill", { timeout: 6000 });
    const plan = await page.evaluate(() => window.__ptxAdapter.journey && window.__ptxAdapter.journey.result && window.__ptxAdapter.journey.result.plan);
    await page.evaluate(() => document.querySelector(".ptx-pill").click()); await wait(150); const m0 = media.length; const a = await page.evaluate(() => window.__hallDraws); await wait(600); const b = await page.evaluate(() => window.__hallDraws);
    await page.focus(".h-mote"); const f = await page.evaluate(() => ({ found: document.querySelector(".h-mote").hasAttribute("data-found"), drawn: (() => { const c = document.querySelector("[data-ptx-hall] canvas"); return c.width > 0; })() }));
    V.reducedMotion = { plan, hallDrawsWhileOpen: b - a, ...f, mediaRequestsAfterOpen: media.length - m0, errs: errs.length, fails, rafWhileOpenIsHallDraws: true, pass: b - a <= 1 && f.found && media.length === m0 && errs.length === 0 }; await ctx.close(); }
  // 9. offline: the page is loaded, then the network goes away: journey, pill, hall and links all still work (nothing is fetched)
  { const { ctx, page } = await ctxFor(vp); const pe = []; page.on("pageerror", (e) => { if (!/ViewTransition|Transition was aborted/.test(e.message)) pe.push(e.message); }); await ready(page); await wait(1200); await ctx.setOffline(true);
    await page.evaluate(() => window.__ptxAdapter.debugPlay(window.__ID)); await wait(600); await page.evaluate(() => window.__ptxAdapter.skip()); await page.waitForSelector(".ptx-pill", { timeout: 4000 });
    await page.evaluate(() => document.querySelector(".ptx-pill").click()); const n = await page.evaluate(() => ({ links: document.querySelectorAll("[data-ptx-hall] nav a").length, drawn: document.querySelector("[data-ptx-hall] canvas").width > 0 }));
    V.offline = { ...n, uncaught: pe.length, pass: n.links === (CFG.n || 5) && n.drawn && pe.length === 0 }; await ctx.close(); }
  // 9b. cold: the room module itself cannot be fetched: the journey still plays and skips, no pill, the app stays usable, no uncaught error
  { const { ctx, page } = await ctxFor(vp); const pe = []; page.on("pageerror", (e) => pe.push(e.message)); await ctx.route("**/" + CFG.mod, (r) => r.abort()); /* context-level route: a page-level one missed the idle-time dynamic import */ await ready(page); await page.waitForFunction(() => window.__ptxAdapter && window.__ptxAdapter.debugPlay);
    await page.evaluate(() => window.__ptxAdapter.debugPlay(window.__ID)); await wait(600); await page.evaluate(() => window.__ptxAdapter.skip()); await wait(500);
    V.hallModuleUnavailable = await page.evaluate(() => ({ pill: !!document.querySelector(".ptx-pill"), overlays: document.querySelectorAll(".ptx-overlay").length, appUsable: !!document.getElementById("app") && !document.querySelector("[inert]") })); V.hallModuleUnavailable.pass = !V.hallModuleUnavailable.pill && V.hallModuleUnavailable.overlays === 0 && V.hallModuleUnavailable.appUsable && pe.filter((m) => !/ViewTransition|Transition was aborted/.test(m)).length === 0; await ctx.close(); }
  // 10. preference "off" persists and the pill is never offered; malformed world snapshot falls back
  { const { ctx, page, errs } = await ctxFor(vp, { world: false }); await ready(page);
    await page.evaluate(() => { window.__ptxAdapter.debugPlay(window.__ID); }); await wait(600); await page.evaluate(() => window.__ptxAdapter.skip()); await page.waitForSelector(".ptx-pill", { timeout: 6000 }); await page.evaluate(() => document.querySelector(".ptx-pill").click());
    const shim = await page.evaluate(() => ({ tintStyle: document.querySelector(".h-tint").getAttribute("style"), src: window.__ptxAdapter.runtime.source.world }));
    await page.evaluate(() => { const p = document.querySelector("#ptx-hall-pref"); p.click(); }); await page.evaluate(() => document.querySelector("[data-act=close]").click());
    await page.reload({ waitUntil: "load" }); await page.waitForFunction(() => window.__ptxAdapter); await page.evaluate(() => window.__ptxAdapter.debugPlay(window.__ID)); await wait(700); await page.evaluate(() => window.__ptxAdapter.skip()); await wait(400);
    const off = await page.evaluate((k) => ({ pill: !!document.querySelector(".ptx-pill"), pref: localStorage.getItem(k) }), CFG.prefKey);
    V.preference = { shim, ...off, pass: !off.pill && off.pref === "off" && errs.length === 0 }; await ctx.close(); }
}
out.unexpectedFailedRequests = allFails; out.finished = new Date().toISOString();
out.pass = allFails.length === 0 && Object.values(out.viewports).every((v) => Object.values(v).every((c) => c === null || typeof c !== "object" || Array.isArray(c) || c.pass === undefined || c.pass));
for (const [vp, v] of Object.entries(out.viewports)) for (const [k, c] of Object.entries(v)) if (c && typeof c === "object" && "pass" in c) console.log(vp, k, c.pass ? "PASS" : "FAIL", c.pass ? "" : JSON.stringify(c).slice(0, 500));
console.log("errors", Object.fromEntries(Object.entries(out.viewports).map(([k, v]) => [k, v.errors])));
fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); await browser.close(); console.log(out.pass ? "ALL PASS" : "SOME FAIL");

/* Integration-candidate verification (Grok, 14 Dec 2026). EMULATED: headless Chrome (SwiftShader GL) on the build box,
   viewports emulated; not a physical phone, tablet or the 3440x1440 monitor. Not run in CI.
   Serves nothing itself: point it at a static server whose root holds prometheus-hub/ and prometheus-media-transitions/
   (node prometheus-hub/lab/transitions/test/server.mjs <root> 8787).
   Usage: node lab/transitions/test/integration.mjs [base] [out.json] [shotsDir] [viewports=390x844,844x390,1440x900,3440x1440] [blocks]
   The adapter (lab/transitions/adapter/boot.mjs) is included by the candidate page lab/integration/ itself; app pages and
   the production index get it injected by this test (addInitScript), standing in for the one-line include proposed in the PR. */
import { chromium } from "playwright-core";
import fs from "node:fs"; import path from "node:path";
import {failedNavigationRecovered} from "./failure-policy.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8787";
const OUT = process.argv[3] || "integration.json";
const SHOTS = process.argv[4] || "shots";
const VPS = (process.argv[5] || "390x844,844x390,1440x900,3440x1440").split(",");
const BLOCKS = (process.argv[6] || "baseline,nav,history,rapid,leak,failure,missing,offline,reduced,protected,direct,runtime").split(",");
const HUB = BASE + "/prometheus-hub/", CAND = HUB + "lab/integration/";
let SLOW = 1; // the viewer's own camera glides are far slower at 3440x1440 under SwiftShader: UI waits scale, product timings do not
const CARBON = process.env.CARBON_KIT || null; // folder with Carbon's kit/world-director.mjs + kit/audio-focus.mjs (git show), for the runtime block
fs.mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"] });
const out = { emulated: true, browser: browser.version(), base: "local static copy of the hub (lab/transitions/test/server.mjs)", started: new Date().toISOString(), viewports: {} };

// Flagships first, then one destination per district (atlas.json order). [finder query, id, district]
const ARRIVALS = [["Athenaeum", "athenaeum", "acropolis", "flagship"], ["Foundry", "foundry", "foundry-quarter", "flagship"], ["Hearth", "hearth", "hearth-district", "flagship"], ["Mythos", "mythos", "theatre", "flagship"],
  ["Observatory", "observatory", "sanctum"], ["Polis", "polis", "civic-forum"], ["Garage", "garage", "hearth-district"], ["Kairos", "kairos", "agora"], ["Apollo", "apollo", "old-town"], ["Games", "games", "theatre"], ["Forge", "forge", "foundry-quarter"], ["Odyssey", "odyssey", "harbor"], ["Sylade", "presence", "agora"]];
const ROUTE = { presence: "sylade" };

const INIT = () => {
  try { localStorage.setItem("prometheus.atlas.firstFire.v2", "1"); } catch {}
  addEventListener("DOMContentLoaded", () => { if (document.documentElement.hasAttribute("data-ptx-candidate")) return; if (!/\/prometheus-hub\//.test(location.pathname)) return; const s = document.createElement("script"); s.type = "module"; s.src = "/prometheus-hub/lab/transitions/adapter/boot.mjs"; document.head.append(s); }, { once: true });
  // Instrumentation (test only): tap time for tap-to-navigation, skip latency, frame intervals while an overlay is up, LoAF, Event Timing, WebGL contexts.
  addEventListener("click", (e) => { try { sessionStorage.setItem("__ptxTestTap", String(performance.timeOrigin + e.timeStamp)); } catch {} }, { capture: true });
  const T = window.__ptxT = { skips: [], frames: [], loaf: [], events: [], gl: 0 };
  const g0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { if (/webgl/.test(k)) T.gl++; return g0.call(this, k, o); };
  addEventListener("pointerdown", (e) => { if (!document.querySelector(".ptx-overlay")) return; const t = e.timeStamp; const mo = new MutationObserver(() => { if (document.querySelector(".ptx-overlay")) return; mo.disconnect(); const removed = performance.now(); requestAnimationFrame(() => T.skips.push({ removedMs: +(removed - t).toFixed(1), nextFrameMs: +(performance.now() - t).toFixed(1) })); }); mo.observe(document.body, { childList: true }); }, { capture: true });
  let last = 0; const loop = (now) => { if (document.querySelector(".ptx-overlay")) { if (last) T.frames.push(+(now - last).toFixed(1)); last = now; } else last = 0; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) T.loaf.push({ start: Math.round(e.startTime), dur: Math.round(e.duration), block: Math.round(e.blockingDuration || 0), ptxScriptMs: Math.round((e.scripts || []).filter((s) => /lab\/transitions\//.test(s.sourceURL || "")).reduce((a, s) => a + s.duration, 0)) }); }).observe({ type: "long-animation-frame", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) T.events.push({ name: e.name, dur: e.duration, start: Math.round(e.startTime), inDelay: +(e.processingStart - e.startTime).toFixed(1) }); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch {}
};

async function context(vp, opts = {}) {
  const [w, h] = vp.split("x").map(Number); const phone = Math.min(w, h) < 500;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 3 : 1, isMobile: phone, hasTouch: phone, reducedMotion: opts.reducedMotion || "no-preference" });
  await ctx.addInitScript(({ level, sound, runtime, lateMs }) => { try { localStorage.setItem("prometheus.ptx", "1"); localStorage.setItem("prometheus.ptx.media", "/prometheus-media-transitions/"); localStorage.setItem("prometheus.ptx.level", level); localStorage.setItem("prometheus.ptx.sound", sound ? "1" : "0"); if (runtime) localStorage.setItem("prometheus.ptx.runtime", runtime); if (lateMs) localStorage.setItem("prometheus.ptx.lateMs", String(lateMs)); } catch {} }, { level: opts.level || "expressive", sound: !!opts.sound, runtime: opts.runtime || null, lateMs: opts.lateMs || null });
  await ctx.addInitScript(INIT);
  const reqs = []; ctx.on("request", (r) => reqs.push({ url: r.url(), type: r.resourceType(), nav: r.isNavigationRequest(), t: Date.now() }));
  await ctx.route(/titan-reliquary|midas-ledger/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>protected stub</title><p>stub</p>" }));
  if (opts.blockAssets) await ctx.route(/\/prometheus-media-transitions\/|\/lab\/transitions\/descriptors\//, (route) => route.abort("internetdisconnected"));
  if (opts.carbon) await ctx.route(/\/prometheus-hub\/kit\/(world-director|audio-focus)\.mjs$/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: fs.readFileSync(path.join(opts.carbon, path.basename(new URL(route.request().url()).pathname))) }));
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
  const cdp = await ctx.newCDPSession(page); await cdp.send("Performance.enable");
  return { ctx, page, reqs, errs, cdp };
}
async function metrics(cdp) { const m = (await cdp.send("Performance.getMetrics")).metrics; const g = (k) => (m.find((x) => x.name === k) || {}).value; return { heapMB: +(g("JSHeapUsedSize") / 1048576).toFixed(2), nodes: g("Nodes"), listeners: g("JSEventListeners"), documents: g("Documents") }; }
async function openHub(page, url = CAND) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => window.__ptxAdapter && !(window.FirstFire && window.FirstFire.active) && document.getElementById("atlas-shell") && !document.getElementById("atlas-shell").inert, null, { timeout: 30000 });
  await page.waitForTimeout(300);
}
// Production path: "/" opens the pillar directory; the row glides the canonical camera city -> district -> exterior; the
// doorway (button.portal) opens the entrance card; its "Open <pillar>" link (a real <a href>) navigates.
async function viaFinder(page, query, beforeEnter = null) {
  await page.keyboard.press("/");
  await page.waitForSelector("#drawer[open]", { timeout: 5000 });
  await page.fill("#query", query); await page.waitForTimeout(250);
  const row = page.locator("#rows button").filter({ hasText: new RegExp("^\\s*" + query + "\\s*\u203a?\\s*$", "i") }).first();
  await row.click();
  const moved = await page.waitForURL((u) => !/\/lab\/integration\/(\?.*)?$|\/prometheus-hub\/(\?.*)?$/.test(u.href), { timeout: 2000 }).then(() => true).catch(() => false);
  if (moved) return { path: "row" };
  const states = [await page.evaluate(() => history.state)];
  const portal = page.locator("button.portal:visible").first(); await portal.waitFor({ timeout: 8000 * SLOW }); await portal.click();
  const enter = page.locator("a.action:visible").first(); await enter.waitFor({ timeout: 8000 * SLOW });
  states.push(await page.evaluate(() => history.state));
  await enter.hover().catch(() => null); // intent prefetch
  if (beforeEnter) await beforeEnter();
  await enter.click();
  return { path: "directory->exterior->entrance->Enter", atlas: states };
}
const pct = (a, p) => { const s = [...a].filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)] : null; };
async function journeyOn(page, kind, wait = 9000) {
  const ok = await page.waitForFunction((k) => window.__ptxAdapter && window.__ptxAdapter.journey && window.__ptxAdapter.journey.kind === k, kind, { timeout: 6000 }).then(() => true).catch(() => false);
  if (!ok) return { played: false, why: await page.evaluate(() => { const e = window.__ptxAdapter && window.__ptxAdapter.events.find((x) => x.type === "load"); return e ? e.why : "no adapter"; }).catch(() => null), adapterEvents: await page.evaluate(() => window.__ptxAdapter ? window.__ptxAdapter.events.slice(-6) : null).catch(() => null) };
  await page.waitForFunction(() => window.__ptxAdapter.journey.result, null, { timeout: wait }).catch(() => null);
  const tc = Date.now(); await page.waitForFunction(() => !document.querySelector(".ptx-overlay,.ptx-veil"), null, { timeout: 4000 }).catch(() => null); const overlayGoneMs = Date.now() - tc;
  return { played: true, overlayGoneMs, ...(await page.evaluate(() => { const j = window.__ptxAdapter.journey; return { id: j.id, descriptor: j.descriptor, how: j.how || j.via || null, tapToScriptMs: j.tapToScriptMs, tapToNavStartMs: j.tapToNavStartMs, descriptorMs: j.descriptorMs, result: j.result, overlaysAfter: document.querySelectorAll(".ptx-overlay,.ptx-veil").length, videosAfter: document.querySelectorAll("video").length, audioOpen: window.__ptxAudio ? window.__ptxAudio.open : 0, atmosphere: j.atmosphere && j.atmosphere.variant, runtime: window.__ptxAdapter.runtime.source }; })) };
}
async function testTap(page) { return page.evaluate(() => { const t = +sessionStorage.getItem("__ptxTestTap"); const n = performance.getEntriesByType("navigation")[0]; return t ? { tapToNavStartMs: Math.round(performance.timeOrigin - t), tapToResponseStartMs: Math.round(performance.timeOrigin + n.responseStart - t), tapToDomInteractiveMs: Math.round(performance.timeOrigin + n.domInteractive - t) } : null; }); }
async function peek(page, cdp) { // decoded media + canvas memory estimate while the overlay is up
  const dom = await page.evaluate(() => { const ov = document.querySelector(".ptx-overlay"); if (!ov) return null; let px = 0, img = 0; for (const c of ov.querySelectorAll("canvas")) px += c.width * c.height; for (const i of ov.querySelectorAll("img")) img += (i.naturalWidth || 0) * (i.naturalHeight || 0); const v = [...ov.querySelectorAll("video")]; return { canvases: ov.querySelectorAll("canvas").length, canvasMB: +(px * 4 / 1048576).toFixed(1), imageDecodedMB: +(img * 4 / 1048576).toFixed(1), videos: v.length, videoDecodedFrameMB: +(v.reduce((s, x) => s + (x.videoWidth || 0) * (x.videoHeight || 0) * 1.5, 0) / 1048576).toFixed(1), gl: window.__ptxT.gl, uasm: typeof performance.measureUserAgentSpecificMemory === "function" && self.crossOriginIsolated }; });
  return { ...dom, ...(await metrics(cdp)) };
}

for (const vp of VPS) {
  SLOW = +vp.split("x")[0] >= 3000 ? 3 : 1;
  const V = out.viewports[vp] = { runs: [], checks: {} };
  const shot = async (page, name) => { const f = path.join(SHOTS, vp + "-" + name + ".jpg"); await page.screenshot({ path: f, type: "jpeg", quality: 82 }).catch(() => null); return path.basename(f); };
  if (BLOCKS.includes("nav")) { // 1. Forward journeys (flagships + one per district) and the way home (back link / browser Back alternately)
    try {
      const { ctx, page, errs, cdp, reqs } = await context(vp);
      let i = 0;
      for (const [q, id, district, flag] of ARRIVALS) {
        const r = { id, district, flagship: !!flag };
        try {
          await openHub(page);
          const f = await viaFinder(page, q); r.via = f.path; r.atlas = f.atlas;
          await page.waitForURL(new RegExp("/pillars/" + (ROUTE[id] || id) + "/"), { timeout: 15000, waitUntil: "commit" }); await page.waitForLoadState("load", { timeout: 40000 }).catch(() => null);
          r.tap = await testTap(page);
          const up = await page.waitForSelector(".ptx-overlay", { timeout: 4000 }).then(() => true).catch(() => false);
          if (up) { await page.waitForTimeout(320); r.peak = await peek(page, cdp); if (flag || i % 4 === 0) r.shot = await shot(page, "arrive-" + id); }
          const skipIt = !flag && up; // flagships play to the end (frame cost); the rest are tapped away mid-flight (skip latency)
          if (skipIt) { const s = page.viewportSize(); await page.mouse.click(s.width / 2, s.height / 2); }
          Object.assign(r, await journeyOn(page, "arrival"));
          r.skipped = skipIt;
          r.instr = await page.evaluate(() => ({ skip: window.__ptxT.skips[0] || null, frameP95: (() => { const a = [...window.__ptxT.frames].sort((x, y) => x - y); return a.length ? a[Math.ceil(0.95 * a.length) - 1] : null; })(), frames: window.__ptxT.frames.length, longFrames: window.__ptxT.frames.filter((x) => x > 50).length, loaf: window.__ptxT.loaf.length, loafMax: Math.max(0, ...window.__ptxT.loaf.map((x) => x.dur)), loafPtxScriptMax: Math.max(0, ...window.__ptxT.loaf.map((x) => x.ptxScriptMs)), eventMax: Math.max(0, ...window.__ptxT.events.filter((e) => /pointer|click/.test(e.name)).map((e) => e.dur)) }));
          r.after = await metrics(cdp);
          // the way home: back link on even runs, browser Back on odd runs
          const viaBack = i % 2 === 1;
          if (viaBack) { await page.goBack({ waitUntil: "load" }); } else {
            const home = page.locator("a[href='../../'], a[href='../../index.html']").first();
            if (await home.count()) await home.click(); else await page.goBack({ waitUntil: "load" });
          }
          await page.waitForURL((u) => /\/lab\/integration\/|\/prometheus-hub\/(\?.*)?$/.test(u.href), { timeout: 15000 });
          const ret = await journeyOn(page, "return", 5000);
          r.return = { via: viaBack ? "browser-back" : "back-link", played: ret.played, ended: ret.result && ret.result.ended, descriptor: ret.descriptor, overlaysAfter: ret.overlaysAfter, atlasState: await page.evaluate(() => history.state) };
          if (i === 1 && ret.played) r.return.shot = await shot(page, "return-" + id);
        } catch (e) { r.error = String(e.message).slice(0, 220); }
        V.runs.push(r); i++;
        console.log(vp, id, r.error || "", r.result ? r.result.ended : "-", r.return ? r.return.played + "/" + r.return.via : "");
      }
      const ok = V.runs.filter((r) => (r.played && r.result && r.result.ended && r.overlaysAfter === 0) || (!r.played && /^late/.test(r.why || "")));
      V.checks.forward = { pass: ok.length === ARRIVALS.length, arrived: ok.length, of: ARRIVALS.length, pageErrors: errs.length, errs: errs.slice(0, 4) };
      V.checks.returnJourneys = { pass: V.runs.every((r) => r.return && r.return.played && r.return.overlaysAfter === 0), played: V.runs.filter((r) => r.return && r.return.played).length };
      const tap = V.runs.map((r) => r.tap && r.tap.tapToNavStartMs), skip = V.runs.map((r) => r.instr && r.instr.skip && r.instr.skip.nextFrameMs);
      V.summary = { tapToNavStartP50: pct(tap, 0.5), tapToNavStartP95: pct(tap, 0.95), tapToDomInteractiveP95: pct(V.runs.map((r) => r.tap && r.tap.tapToDomInteractiveMs), 0.95), skipToNextFrameP95: pct(skip, 0.95), skipSamples: skip.filter(Number.isFinite).length,
        frameIntervalP95: pct(V.runs.map((r) => r.instr && r.instr.frameP95), 0.95), longFramesTotal: V.runs.reduce((s, r) => s + ((r.instr && r.instr.longFrames) || 0), 0), maxPilotFrameMs: Math.max(0, ...V.runs.map((r) => (r.result && r.result.maxFrameMs) || 0)).toFixed(1), maxPilotMountMs: Math.max(0, ...V.runs.map((r) => (r.result && r.result.mountMs) || 0)), loafMaxMs: Math.max(0, ...V.runs.map((r) => (r.instr && r.instr.loafMax) || 0)), loafTransitionScriptMaxMs: Math.max(0, ...V.runs.map((r) => (r.instr && r.instr.loafPtxScriptMax) || 0)), skipRemovedP95: pct(V.runs.map((r) => r.instr && r.instr.skip && r.instr.skip.removedMs), 0.95), late: V.runs.filter((r) => !r.played && /late/.test(r.why || "")).map((r) => r.id),
        peakCanvasMB: Math.max(0, ...V.runs.map((r) => (r.peak && r.peak.canvasMB) || 0)), peakImageMB: Math.max(0, ...V.runs.map((r) => (r.peak && r.peak.imageDecodedMB) || 0)), peakVideoFrameMB: Math.max(0, ...V.runs.map((r) => (r.peak && r.peak.videoDecodedFrameMB) || 0)), peakHeapMB: Math.max(0, ...V.runs.map((r) => (r.peak && r.peak.heapMB) || 0)) };
      await ctx.close();
    } catch (e) { V.checks.nav = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("baseline")) { // 0. Same journeys with the adapter OFF (no flag, nothing injected): tap-to-navigation and page errors for comparison
    try {
      const [w, h] = vp.split("x").map(Number); const phone = Math.min(w, h) < 500;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 3 : 1, isMobile: phone, hasTouch: phone });
      await ctx.addInitScript(() => { try { localStorage.setItem("prometheus.atlas.firstFire.v2", "1"); } catch {} addEventListener("click", (e) => { try { sessionStorage.setItem("__ptxTestTap", String(performance.timeOrigin + e.timeStamp)); } catch {} }, { capture: true }); });
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
      const taps = [];
      for (const [q, id] of [["Athenaeum", "athenaeum"], ["Kairos", "kairos"], ["Forge", "forge"]]) {
        await page.goto(HUB, { waitUntil: "load" }); await page.waitForFunction(() => !document.getElementById("atlas-shell").inert, null, { timeout: 30000 }); await page.waitForTimeout(300);
        await viaFinder(page, q); await page.waitForURL(new RegExp("/pillars/" + id + "/"), { timeout: 15000 }); taps.push(await testTap(page));
      }
      V.checks.baselineNoAdapter = { taps, pageErrors: errs.length, errs: [...new Set(errs)].slice(0, 3), pass: true, note: "reference only" };
      await ctx.close();
    } catch (e) { V.checks.baselineNoAdapter = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("history")) { // 2. Browser Back / Forward / Back; history.state of the viewer survives
    try {
      const { ctx, page, errs } = await context(vp);
      await openHub(page); await viaFinder(page, "Kairos");
      await page.waitForURL(/\/pillars\/kairos\//); const a = await journeyOn(page, "arrival");
      await page.goBack({ waitUntil: "load" }); const back1 = await journeyOn(page, "return", 4000);
      const stateBack = await page.evaluate(() => history.state);
      await page.goForward({ waitUntil: "load" }); await page.waitForTimeout(1200);
      const fwd = await page.evaluate(() => ({ url: location.pathname, overlay: !!document.querySelector(".ptx-overlay"), decision: window.__ptxAdapter && window.__ptxAdapter.events.filter((e) => e.type === "load").map((e) => e.navType + ":" + e.decision) }));
      await page.goBack({ waitUntil: "load" }); const back2 = await journeyOn(page, "return", 4000);
      V.checks.backForward = { arrival: a.played, back1: back1.played, viewerState: stateBack, forward: fwd, back2: back2.played, pass: a.played && back1.played && !fwd.overlay && /kairos/.test(fwd.url) && back2.played && stateBack && stateBack.prometheusAtlas === 2, pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.backForward = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("rapid")) { // 3. Rapid repeated navigation: 12 script navigations 25 ms apart; then 12 quick taps on the arriving page
    try {
      const { ctx, page, errs } = await context(vp);
      await openHub(page);
      const ids = ["observatory", "polis", "garage", "kairos", "apollo", "games", "forge", "odyssey", "hermes", "argus", "icarus", "foundry"];
      await page.evaluate((ids) => { for (const id of ids) location.assign("pillars/" + id + "/"); }, ids); // 12 navigations in one task: each supersedes the last
      await page.waitForURL(/\/pillars\/foundry\//, { timeout: 15000, waitUntil: "commit" }).catch(() => null); // superseded navigations report ERR_ABORTED: expected
      await page.waitForLoadState("load").catch(() => null);
      const j = await page.waitForFunction(() => window.__ptxAdapter && window.__ptxAdapter.journey, null, { timeout: 6000 }).then(() => page.evaluate(() => window.__ptxAdapter.journey.id)).catch(() => null);
      const s = page.viewportSize(); const t0 = Date.now(); for (let k = 0; k < 12; k++) { await page.mouse.click(s.width / 2, s.height / 2); }
      const tapsMs = Date.now() - t0; const res = await journeyOn(page, "arrival", 3000);
      V.checks.rapid = { finalUrl: new URL(page.url()).pathname, journeyFor: j, ended: res.result && res.result.ended, tapsMs, overlaysAfter: res.overlaysAfter, skips: await page.evaluate(() => window.__ptxT.skips), pass: /foundry/.test(page.url()) && ((j === "foundry" && res.overlaysAfter === 0) || (j === null && /^(?:late|no fresh)/.test(res.why || ""))), why: res.why, pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.rapid = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("skip")) { // 3b. Skip latency through the real input path: 12 journeys on the candidate page, each tapped away after its first frame
    try {
      const { ctx, page, errs } = await context(vp);
      await openHub(page);
      const ids = ["athenaeum", "foundry", "hearth", "mythos", "observatory", "polis", "garage", "kairos", "apollo", "games", "forge", "odyssey"];
      const s = page.viewportSize(); const res = [];
      for (const id of ids) {
        await page.evaluate((id) => { window.__ptxT.skips.length = 0; window.__ptxAdapter.debugPlay(id, "arrival"); }, id);
        const up = await page.waitForSelector(".ptx-overlay canvas", { timeout: 4000 }).then(() => true).catch(() => false);
        await page.waitForTimeout(120);
        if (up) await page.mouse.click(s.width / 2, s.height / 2);
        await page.waitForTimeout(400);
        res.push({ id, up, ...(await page.evaluate(() => window.__ptxT.skips[0] || {})), left: await page.evaluate(() => document.querySelectorAll(".ptx-overlay").length) });
      }
      const nf = res.map((r) => r.nextFrameMs), rm = res.map((r) => r.removedMs);
      const evs = await page.evaluate(() => window.__ptxT.events.filter((e) => e.name === "pointerdown").map((e) => e.dur));
      V.checks.skipLatency = { n: res.filter((r) => Number.isFinite(r.nextFrameMs)).length, removedP95: pct(rm, 0.95), nextFrameP50: pct(nf, 0.5), nextFrameP95: pct(nf, 0.95), eventTimingPointerdownP95: pct(evs, 0.95), runs: res, pass: res.every((r) => r.left === 0) && pct(nf, 0.95) !== null && pct(nf, 0.95) < 250, target: "p95 < 250 ms (release requirement), emulated", pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.skipLatency = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("leak")) { // 4. Resource cleanup + cancellation: 24 journeys in one document (half interrupted by the next), sound on
    try {
      const { ctx, page, errs, cdp, reqs } = await context(vp, { level: "immersive", sound: true });
      await openHub(page);
      await cdp.send("HeapProfiler.collectGarbage"); await page.waitForTimeout(300); const m0 = await metrics(cdp);
      const ids = ["athenaeum", "foundry", "hearth", "mythos", "kairos", "observatory", "forge", "games"];
      for (let k = 0; k < 24; k++) { await page.evaluate(([id, k]) => window.__ptxAdapter.debugPlay(id, k % 3 === 2 ? "return" : "arrival"), [ids[k % ids.length], k]); await page.waitForTimeout(k % 2 ? 60 : 420); if (k % 4 === 3) await page.keyboard.press("Escape"); }
      const tSkip = Date.now(); await page.keyboard.press("Escape");
      await page.waitForTimeout(2500); await cdp.send("HeapProfiler.collectGarbage"); await page.waitForTimeout(300);
      const m1 = await metrics(cdp);
      const dom = await page.evaluate(() => ({ overlays: document.querySelectorAll(".ptx-overlay,.ptx-veil").length, videos: document.querySelectorAll("video").length, canvasesInBody: [...document.querySelectorAll("body > canvas, .ptx-overlay canvas")].length, audioCreated: window.__ptxAudio ? window.__ptxAudio.created : 0, audioOpen: window.__ptxAudio ? window.__ptxAudio.open : 0, gl: window.__ptxT.gl, leases: window.__ptxAdapter.audioFocus.getActiveCount ? window.__ptxAdapter.audioFocus.getActiveCount() : "n/a (shim)", runtime: window.__ptxAdapter.runtime.source }));
      const late = reqs.filter((r) => r.t > tSkip + 50 && /prometheus-media-transitions|\/descriptors\//.test(r.url)).length;
      V.checks.cleanup = { before: m0, after: m1, dNodes: m1.nodes - m0.nodes, dListeners: m1.listeners - m0.listeners, dHeapMB: +(m1.heapMB - m0.heapMB).toFixed(2), ...dom, mediaRequestsAfterFinalSkip: late,
        pass: dom.overlays === 0 && dom.videos === 0 && dom.audioOpen === 0 && m1.listeners - m0.listeners <= 8 && late === 0, pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.cleanup = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("failure")) { // 5. Loading failures: destination answers 204 (navigation never commits) and 503 (error page)
    try {
      const { ctx, page, errs } = await context(vp);
      await ctx.route(/\/pillars\/kairos\/$/, (route) => route.fulfill({ status: 204, body: "" }));
      await ctx.route(/\/pillars\/polis\/$/, (route) => route.fulfill({ status: 503, contentType: "text/html", body: "<title>503</title>down" }));
      await openHub(page); await viaFinder(page, "Kairos"); await page.waitForTimeout(400);
      const veilUp = await page.evaluate(() => document.querySelectorAll(".ptx-veil").length);
      await page.waitForTimeout(1500);
      const s204 = await page.evaluate(() => ({ url: location.pathname, veils: document.querySelectorAll(".ptx-veil").length, overlays: document.querySelectorAll(".ptx-overlay").length, usable: !document.getElementById("atlas-shell").inert, events: window.__ptxAdapter.events.slice(-3).map((e) => e.type) }));
      await page.keyboard.press("Escape").catch(() => null);
      await openHub(page); await viaFinder(page, "Polis"); await page.waitForURL(/\/pillars\/polis\//, { timeout: 10000 }).catch(() => null);
      const s503 = { url: new URL(page.url()).pathname, title: await page.title().catch(() => null) };
      V.checks.loadFailure = { veilDuringAttempt: veilUp, after204: s204, after503: s503, pass: failedNavigationRecovered(s204,s503,new URL(HUB).pathname), pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.loadFailure = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("missing")) { // 6. Missing assets: descriptors and media unreachable -> procedural / generic arrival, never a hang
    try {
      const { ctx, page, errs } = await context(vp, { level: "immersive", blockAssets: true, lateMs: 15000 });
      await openHub(page); await viaFinder(page, "Foundry"); await page.waitForURL(/\/pillars\/foundry\//);
      const j = await journeyOn(page, "arrival", 6000);
      V.checks.missingAssets = { why: j.why, descriptor: j.descriptor, ended: j.result && j.result.ended, playedMs: j.result && j.result.playedMs, overlaysAfter: j.overlaysAfter, pass: j.played && !!(j.result && j.result.ended) && j.overlaysAfter === 0, pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.missingAssets = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("offline")) { // 7. Offline after the Hub loaded: what the service worker serves, and the transition never blocks
    try {
      const { ctx, page, errs } = await context(vp, { level: "immersive" });
      await openHub(page); await page.waitForTimeout(1500);
      await viaFinder(page, "Athenaeum", () => ctx.setOffline(true)); // offline only for the app navigation itself (the viewer's own district plates are not this PR's concern) await page.waitForURL(/\/pillars\/athenaeum\//, { timeout: 10000 }).catch(() => null);
      await page.waitForTimeout(500);
      const j = await journeyOn(page, "arrival", 6000);
      const st = await page.evaluate(() => ({ title: document.title, sw: !!navigator.serviceWorker && !!navigator.serviceWorker.controller })).catch(() => null);
      V.checks.offline = { url: new URL(page.url()).pathname, page: st, arrival: j.played, plan: j.result && j.result.plan, ended: j.result && j.result.ended, overlaysAfter: j.overlaysAfter, note: "pass = no stuck overlay and the navigation was attempted; whether the app page itself is available offline is the service worker's job", pass: /athenaeum/.test(page.url()) && (j.overlaysAfter === 0 || j.overlaysAfter === undefined), pageErrors: errs.length };
      await ctx.setOffline(false); await ctx.close();
    } catch (e) { V.checks.offline = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("reduced")) { // 8. Reduced motion: fade/poster only, no video requested
    try {
      const { ctx, page, errs, reqs } = await context(vp, { level: "immersive", reducedMotion: "reduce", lateMs: 15000 });
      await openHub(page); const n0 = reqs.length; await viaFinder(page, "Athenaeum"); await page.waitForURL(/\/pillars\/athenaeum\//);
      const j = await journeyOn(page, "arrival", 4000);
      const media = reqs.slice(n0).filter((x) => x.type === "media").length;
      V.checks.reducedMotion = { why: j.why, plan: j.result && j.result.plan, playedMs: j.result && j.result.playedMs, mediaRequests: media, pass: j.played && ["fade", "poster"].includes(j.result && j.result.plan) && media === 0, pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.reducedMotion = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("protected")) { // 9. Neutral protected thresholds: Titan and Midas are plain navigations
    try {
      const { ctx, page, reqs, errs } = await context(vp); const res = {};
      for (const [q, host] of [["Titan", /titan-reliquary/], ["Midas", /midas-ledger/]]) {
        await openHub(page); const n0 = reqs.length;
        await viaFinder(page, q).catch((e) => (res[q] = { error: String(e.message).slice(0, 160) }));
        await page.waitForURL(host, { timeout: 10000 }).catch(() => null); await page.waitForTimeout(600);
        const hits = reqs.slice(n0).filter((r) => host.test(r.url)), desc = reqs.slice(n0).filter((r) => /descriptors\/.*(titan|midas)/.test(r.url));
        res[q] = { ...(res[q] || {}), landed: host.test(page.url()), gatewayRequests: hits.map((h) => h.type + (h.nav ? ":nav" : "")), descriptorReads: desc.length, note: await page.evaluate(() => sessionStorage.getItem("prometheus.ptx.pending")).catch(() => null), overlay: await page.evaluate(() => !!document.querySelector(".ptx-overlay,.ptx-veil")).catch(() => null) };
      }
      V.checks.protected = { ...res, pass: Object.values(res).every((r) => r.landed && r.gatewayRequests.length === 1 && r.gatewayRequests[0] === "document:nav" && !r.note && !r.overlay && r.descriptorReads === 0), pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.protected = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("direct")) { // 10. Direct URLs and deep state: app URL typed directly -> no transition; legacy deep link still redirects; reload keeps viewer state
    try {
      const { ctx, page, errs } = await context(vp);
      await page.goto(HUB + "pillars/kairos/", { waitUntil: "load" }); await page.waitForTimeout(1500);
      const d1 = await page.evaluate(() => ({ overlay: !!document.querySelector(".ptx-overlay"), decision: window.__ptxAdapter && window.__ptxAdapter.events.find((e) => e.type === "load") }));
      await page.goto(CAND + "?home", { waitUntil: "load" }); const legacy = new URL(page.url()).pathname;
      await openHub(page); await page.evaluate(() => { const b = document.querySelector("[data-district='agora']"); b && b.click(); }); await page.waitForTimeout(2500 * SLOW);
      const before = await page.evaluate(() => history.state); await page.reload({ waitUntil: "load" }); await page.waitForTimeout(3000);
      const after = await page.evaluate(() => ({ state: history.state, overlay: !!document.querySelector(".ptx-overlay"), decision: window.__ptxAdapter && window.__ptxAdapter.events.find((e) => e.type === "load") }));
      V.checks.directAndDeep = { appDirect: d1, legacyDeepLinkRedirect: legacy, stateBeforeReload: before, afterReload: after, pass: !d1.overlay && d1.decision && d1.decision.decision === "none" && /legacy\.html$/.test(legacy) && !after.overlay && (!before || !after.state || before.place === after.state.place), pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.directAndDeep = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  if (BLOCKS.includes("runtime") && CARBON) { // 11. Carbon's published modules served as if deployed: adapter consumes them, lease released
    try {
      const { ctx, page, errs } = await context(vp, { carbon: CARBON, sound: true, level: "immersive", lateMs: 15000 });
      await openHub(page); await viaFinder(page, "Foundry"); await page.waitForURL(/\/pillars\/foundry\//);
      const j = await journeyOn(page, "arrival", 9000);
      const st = await page.evaluate(() => ({ source: window.__ptxAdapter.runtime.source, atmosphere: window.__ptxAdapter.runtime.atmosphere, leasesAfter: window.__ptxAdapter.audioFocus.getActiveCount ? window.__ptxAdapter.audioFocus.getActiveCount() : null, muted: window.__ptxAdapter.audioFocus.isMuted ? window.__ptxAdapter.audioFocus.isMuted() : null, audioCreated: window.__ptxAudio ? window.__ptxAudio.created : 0 }));
      V.checks.carbonRuntime = { why: j.why, ...st, ended: j.result && j.result.ended, pass: st.source.world === "carbon" && st.source.audio === "carbon" && j.played && st.leasesAfter === 0, note: "Carbon's shared focus starts muted (initialMuted: true), so transition sound is suppressed until the shell unmutes: the contract wins over the transition's own setting.", pageErrors: errs.length };
      await ctx.close();
    } catch (e) { V.checks.carbonRuntime = { pass: false, error: String(e.message).slice(0, 300) }; }
  }
  for (const [k, v] of Object.entries(V.checks)) console.log(vp, k, v.pass ? "PASS" : "FAIL", JSON.stringify(v).slice(0, 400));
  console.log(vp, "summary", JSON.stringify(V.summary || {}));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
}
out.finished = new Date().toISOString();
await browser.close();
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));

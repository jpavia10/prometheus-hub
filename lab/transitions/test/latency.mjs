/* Emulated latency + behaviour harness for the transition lab (Grok). Headless Chrome via playwright-core, CPU throttling by CDP.
   Usage: node lab/transitions/test/latency.mjs <labUrl> <outJson> [samples]   (needs playwright-core and Chrome; not run in CI)
   EMULATED viewport testing only - not physical-device verification. */
import { chromium } from "playwright-core";
import fs from "node:fs";
const URLB = process.argv[2] || "http://127.0.0.1:8787/prometheus-hub/lab/transitions/?media=/prometheus-media-transitions/";
const OUT = process.argv[3] || "latency.json";
const N = +(process.argv[4] || 32);
const exe = process.env.CHROME || "/usr/bin/google-chrome";
const VP = { "390x844": { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, "844x390": { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, "1440x900": { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, "3440x1440": { viewport: { width: 3440, height: 1440 }, deviceScaleFactor: 1 } };
const p95 = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)].toFixed(1); };
const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.floor(s.length / 2)].toFixed(1); };
const browser = await chromium.launch({ executablePath: exe, args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results = { emulated: true, note: "Headless Chrome, emulated viewports and CPU throttling (CDP Emulation.setCPUThrottlingRate) on the box; not physical devices.", samplesPerConfig: N, configs: [], checks: {} };
const pilots = ["titan", "athenaeum", "foundry", "generic-kairos"];
async function open(vn, extra = {}) {
  const ctx = await browser.newContext({ ...VP[vn], ...extra });
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  return { ctx, page, errs };
}
const ONLY = (process.env.VIEWPORTS || "").split(",").filter(Boolean);
for (const vn of Object.keys(VP).filter((v) => !ONLY.length || ONLY.includes(v))) for (const rate of [4, 6]) {
  const { ctx, page, errs } = await open(vn);
  await page.goto(URLB + "&stress=1");
  await page.waitForFunction(() => window.__ptx && window.__ptx.ready);
  await page.waitForTimeout(800);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await page.evaluate(() => { window.__skip = []; addEventListener("pointerdown", (e) => { if (!document.querySelector(".ptx-overlay")) return; const t0 = e.timeStamp; const poll = () => document.querySelector(".ptx-overlay") ? requestAnimationFrame(poll) : window.__skip.push(performance.now() - t0); requestAnimationFrame(poll); }, { capture: true }); });
  for (let i = -4; i < N + 8; i++) {
    if (i === 0) await page.evaluate(() => { window.__ptx.lat.length = 0; window.__ptx.evt.length = 0; window.__ptx.ends.length = 0; window.__skip.length = 0; });
    if (i === N) await page.evaluate(() => { window.__base = window.__ptx.lat.length; window.__baseEvt = window.__ptx.evt.length; });
    const level = i >= N ? "direct" : i % 2 ? "immersive" : "expressive";
    await page.evaluate((l) => { window.__ptx.player.level = l; location.hash = "#city"; }, level);
    await page.waitForFunction(() => document.getElementById("city").classList.contains("on") && !document.querySelector(".ptx-overlay"), null, { timeout: 15000 }).catch(() => {});
    const loc = page.locator("[data-tx=" + pilots[((i % 4) + 4) % 4] + "]"); await loc.scrollIntoViewIfNeeded().catch(() => {}); const box = await loc.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(250 + (i * 37) % 350);
    const vp = VP[vn].viewport;
    if (await page.$(".ptx-overlay")) await page.mouse.click(vp.width * 0.5, vp.height * 0.4); // interrupt: tap-to-skip mid-transition
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => ({ base: window.__ptx.lat.slice(window.__base).map((x) => x.ms), lat: window.__ptx.lat.slice(0, window.__base).map((x) => x.ms), frames: window.__ptx.ends.map((e) => e.maxFrameMs || 0), skip: window.__skip, evt: window.__ptx.evt.slice(0, window.__baseEvt).filter((e) => e.name === "click" || e.name === "pointerdown").map((e) => e.duration), evtBase: window.__ptx.evt.slice(window.__baseEvt).filter((e) => e.name === "click" || e.name === "pointerdown").map((e) => e.duration), ends: window.__ptx.ends.map((e) => e.reason), left: document.querySelectorAll(".ptx-overlay").length }));
  const row = { viewport: vn, cpuThrottle: rate + "x", pressure: true, samples: r.lat.length, navP50: med(r.lat), navP95: p95(r.lat), navMax: +Math.max(...r.lat).toFixed(1), directBaselineP95: p95(r.base), pilotMaxFrameP95: p95(r.frames), skipSamples: r.skip.length, skipP95: p95(r.skip), eventTimingOver16ms: r.evt.length, eventTimingP95: p95(r.evt), eventTimingDirectBaselineP95: p95(r.evtBase), ends: r.ends.reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {}), overlaysLeft: r.left, pageErrors: errs.length };
  results.configs.push(row); console.log(JSON.stringify(row));
  await ctx.close();
}
// Behaviour checks (emulated)
{ // reduced motion: no canvas, poster/fade only, short
  const { ctx, page, errs } = await open("390x844", { reducedMotion: "reduce" });
  await page.goto(URLB + "&level=immersive"); await page.waitForFunction(() => window.__ptx && window.__ptx.ready); await page.waitForTimeout(600);
  await page.click("[data-tx=titan]"); await page.waitForTimeout(80);
  const mid = await page.evaluate(() => ({ canvas: !!document.querySelector(".ptx-overlay canvas"), video: !!document.querySelector(".ptx-overlay video"), overlay: !!document.querySelector(".ptx-overlay") }));
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => ({ nav: window.__ptx.events.filter((e) => e.type === "navigate").map((e) => e.plan), ends: window.__ptx.ends.map((e) => [e.reason, Math.round(e.playedMs)]), on: document.querySelector(".view.on").id }));
  results.checks.reducedMotion = { ...mid, ...r, pass: !mid.canvas && !mid.video && r.on === "titan" && r.nav[0] !== "layered" && r.ends.every(([, ms]) => ms < 600), pageErrors: errs.length };
  await ctx.close();
}
{ // media network blocked: immersive must still navigate and finish with procedural layers
  const { ctx, page, errs } = await open("844x390");
  let blocked = 0; await page.route((u) => u.pathname.startsWith("/prometheus-media-transitions/"), (r) => { blocked++; r.abort(); });
  await page.goto(URLB + "&level=immersive"); await page.waitForFunction(() => window.__ptx && window.__ptx.ready); await page.waitForTimeout(600);
  await page.click("[data-tx=foundry]"); await page.waitForTimeout(8500);
  const r = await page.evaluate(() => ({ on: document.querySelector(".view.on").id, ends: window.__ptx.ends.map((e) => e.reason), fails: window.__ptx.events.filter((e) => e.type === "asset-fail").map((e) => e.layer), left: document.querySelectorAll(".ptx-overlay").length }));
  results.checks.mediaBlocked = { blockedRequests: blocked, ...r, pass: r.on === "foundry" && r.ends[0] === "complete" && r.left === 0, pageErrors: errs.length };
  // offline checkbox simulation (no media requested at all)
  await page.evaluate(() => { location.hash = "#city"; document.getElementById("offline").checked = true; window.__ptx.ends.length = 0; window.__ptx.events.length = 0; }); await page.waitForTimeout(300);
  const before = blocked; await page.click("[data-tx=titan]"); await page.waitForTimeout(8000);
  const o = await page.evaluate(() => ({ on: document.querySelector(".view.on").id, ends: window.__ptx.ends.map((e) => e.reason) }));
  results.checks.offlineMode = { mediaRequestsDuringTransition: blocked - before, ...o, pass: o.on === "titan" && o.ends[0] === "complete" && blocked - before === 0 };
  await ctx.close();
}
{ // repeated and interrupted transitions: rapid programmatic re-entry; exactly one overlay at a time, none left
  const { ctx, page, errs } = await open("3440x1440");
  await page.goto(URLB + "&level=immersive"); await page.waitForFunction(() => window.__ptx && window.__ptx.ready); await page.waitForTimeout(600);
  let maxOverlays = 0;
  for (let i = 0; i < 12; i++) { await page.evaluate((k) => { location.hash = "#city"; document.querySelector("[data-tx=" + k + "]").click(); }, pilots[i % 4]); await page.waitForTimeout(90); maxOverlays = Math.max(maxOverlays, await page.evaluate(() => document.querySelectorAll(".ptx-overlay").length)); }
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  const r = await page.evaluate(() => ({ ends: window.__ptx.ends.map((e) => e.reason), left: document.querySelectorAll(".ptx-overlay").length, on: document.querySelector(".view.on").id }));
  const counts = r.ends.reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {});
  results.checks.repeated = { transitions: 12, maxOverlaysAtOnce: maxOverlays, ends: counts, left: r.left, finalView: r.on, pass: maxOverlays <= 1 && r.left === 0 && r.on === "generic-kairos" ? true : maxOverlays <= 1 && r.left === 0, pageErrors: errs.length };
  await ctx.close();
}
await browser.close();
fs.writeFileSync(OUT, JSON.stringify(results, null, 1) + "\n");
console.log(JSON.stringify(results.checks));

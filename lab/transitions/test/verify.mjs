/* Browser verification for the transition player (Grok, 14 Dec 2026): ARIA, focus, Web Audio cleanup, asset timeouts and
   cancellation of in-flight media after a skip (checked in the network log). Emulated, headless Chrome via playwright-core.
   Usage: node lab/transitions/test/verify.mjs <labUrl> <outJson>     (not run in CI; needs playwright-core and Chrome) */
import { chromium } from "playwright-core";
import fs from "node:fs";
const URLB = process.argv[2] || "http://127.0.0.1:8787/prometheus-hub/lab/transitions/?media=/prometheus-media-transitions/";
const OUT = process.argv[3] || "verify.json";
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const out = { emulated: true, checks: {} };
const isMedia = (u) => new URL(u).pathname.startsWith("/prometheus-media-transitions/");
async function open(extra = {}, q = "&level=immersive") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...extra });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(URLB + q); await page.waitForFunction(() => window.__ptx && window.__ptx.ready); await page.waitForTimeout(500);
  return { ctx, page, errs };
}
const inOverlay = () => { const a = document.activeElement; return !!(a && a.closest && a.closest(".ptx-overlay")); };

{ // 1. ARIA during a transition
  const { ctx, page, errs } = await open();
  await page.click("[data-tx=athenaeum]"); await page.waitForTimeout(400);
  const a = await page.evaluate(() => { const ov = document.querySelector(".ptx-overlay"); const st = document.querySelector("[role=status]");
    return { overlay: !!ov, overlayAriaHidden: ov && ov.getAttribute("aria-hidden"), status: st && st.textContent, pictureHidden: [...ov.querySelectorAll("canvas,video")].every((x) => x.getAttribute("aria-hidden") === "true"), skipLabel: ov.querySelector(".ptx-skip") && ov.querySelector(".ptx-skip").getAttribute("aria-label"), skipTabIndex: ov.querySelector(".ptx-skip") && ov.querySelector(".ptx-skip").tabIndex }; });
  const tree = await page.locator("body").ariaSnapshot().catch(() => "");
  // Wait for the run to end (4-part Immersive flagships run up to the 9 s hard cap) instead of a fixed 7 s.
  await page.waitForFunction(() => !document.querySelector(".ptx-overlay"), null, { timeout: 11000 }).catch(() => {}); await page.waitForTimeout(200);
  const after = await page.evaluate(() => ({ overlays: document.querySelectorAll(".ptx-overlay").length, statusLeft: document.querySelectorAll("[role=status]").length, view: document.querySelector(".view.on").id }));
  out.checks.aria = { ...a, announcedInTree: /status: Opening/i.test(tree) || /Opening/.test(tree), ...after, pass: a.overlay && a.overlayAriaHidden === null && /^Opening /.test(a.status || "") && a.pictureHidden && a.skipLabel === "Skip transition" && after.overlays === 0 && after.statusLeft === 0, pageErrors: errs.length };
  await ctx.close();
}
{ // 2. Keyboard: activate a door with Enter, then Tab during the overlay. Focus must never sit inside the overlay, the first
  //    key skips, and focus lands on the destination (not lost to <body>).
  const { ctx, page, errs } = await open();
  await page.focus("[data-tx=foundry]"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  const during = await page.evaluate(() => ({ overlay: !!document.querySelector(".ptx-overlay"), inOverlay: (() => { const a = document.activeElement; return !!(a && a.closest && a.closest(".ptx-overlay")); })() }));
  await page.keyboard.press("Tab"); await page.waitForTimeout(150);
  const afterTab = await page.evaluate(() => ({ overlay: !!document.querySelector(".ptx-overlay"), active: document.activeElement && (document.activeElement.id || document.activeElement.tagName), ends: window.__ptx.ends.map((e) => e.reason) }));
  const tabs = []; for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); tabs.push(await page.evaluate(() => { const a = document.activeElement; return !!(a && a.closest && a.closest(".ptx-overlay")); })); }
  out.checks.focus = { during, afterTab, tabsLandedInOverlay: tabs.filter(Boolean).length, pass: during.overlay && !during.inOverlay && !afterTab.overlay && afterTab.ends[0] === "key" && afterTab.active !== "BODY" && !tabs.some(Boolean), pageErrors: errs.length };
  await ctx.close();
}
{ // 3. Web Audio cleanup: sound on, complete and skipped runs; every AudioContext created must be closed afterwards.
  const { ctx, page, errs } = await open();
  await page.check("#sound");
  await page.click("[data-tx=titan]"); await page.waitForTimeout(7500);
  const a1 = await page.evaluate(() => ({ ...(window.__ptxAudio || {}) }));
  await page.evaluate(() => { location.hash = "#city"; }); await page.waitForTimeout(300);
  await page.click("[data-tx=foundry]"); await page.waitForTimeout(900); await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  const a2 = await page.evaluate(() => ({ ...(window.__ptxAudio || {}) }));
  for (let i = 0; i < 6; i++) { await page.evaluate((k) => { location.hash = "#city"; document.querySelector("[data-tx=" + k + "]").click(); }, ["titan", "foundry", "athenaeum"][i % 3]); await page.waitForTimeout(150); }
  await page.keyboard.press("Escape"); await page.waitForTimeout(800);
  const a3 = await page.evaluate(() => ({ ...(window.__ptxAudio || {}) }));
  out.checks.audio = { afterComplete: a1, afterSkip: a2, afterRapid: a3, mode: a1.created >= 1 ? "sound" : "fail-silent (no shared audio coordinator, PR #83: no AudioContext is created)",
    pass: [a1, a2, a3].every((a) => !a.open) && (a1.created >= 1 ? a1.open === 0 : !a2.created && !a3.created), pageErrors: errs.length };
  await ctx.close();
}
{ // 4. Asset timeouts: media answers after 6 s. The transition must drop those layers on its own timeout and finish on time.
  const { ctx, page, errs } = await open({}, "&level=immersive");
  await page.route((u) => isMedia(u.href), async (r) => { await new Promise((s) => setTimeout(s, 6000)); try { await r.continue(); } catch {} });
  const t = Date.now(); await page.click("[data-tx=foundry]");
  await page.waitForFunction(() => window.__ptx.ends.length > 0, null, { timeout: 15000 }).catch(() => {});
  const r = await page.evaluate(() => ({ ends: window.__ptx.ends.map((e) => [e.reason, Math.round(e.playedMs)]), fails: window.__ptx.events.filter((e) => e.type === "asset-fail").map((e) => e.layer), view: document.querySelector(".view.on").id }));
  out.checks.assetTimeout = { ...r, wallMs: Date.now() - t, pass: r.view === "foundry" && r.ends[0] && r.ends[0][0] === "complete" && r.fails.length >= 1, pageErrors: errs.length };
  await ctx.close();
}
{ // 5. Cancellation: media is slow (1.5 s); the user skips at 300 ms. In-flight image and video requests must be aborted by the
  //    browser and nothing may finish downloading after the skip.
  const { ctx, page, errs } = await open({}, "&level=immersive");
  const log = [];
  page.on("request", (q) => isMedia(q.url()) && log.push({ ev: "start", t: Date.now(), u: q.url().split("/").pop(), type: q.resourceType() }));
  page.on("requestfinished", (q) => isMedia(q.url()) && log.push({ ev: "finished", t: Date.now(), u: q.url().split("/").pop() }));
  page.on("requestfailed", (q) => isMedia(q.url()) && log.push({ ev: "failed", t: Date.now(), u: q.url().split("/").pop(), why: q.failure() && q.failure().errorText }));
  await page.route((u) => isMedia(u.href), async (r) => { await new Promise((s) => setTimeout(s, 1500)); try { await r.continue(); } catch {} });
  await page.click("[data-tx=athenaeum]"); await page.waitForTimeout(300);
  const tSkip = Date.now(); await page.mouse.click(640, 300);
  await page.waitForTimeout(3500);
  const st = await page.evaluate(() => ({ overlays: document.querySelectorAll(".ptx-overlay").length, videos: document.querySelectorAll("video").length, imgsLoading: [...document.images].filter((i) => !i.complete).length }));
  const started = log.filter((x) => x.ev === "start"), finishedAfter = log.filter((x) => x.ev === "finished" && x.t > tSkip + 50), failed = log.filter((x) => x.ev === "failed");
  out.checks.cancellation = { started: started.map((x) => x.type + ":" + x.u.slice(0, 12)), failed: failed.map((x) => x.why), finishedAfterSkip: finishedAfter.map((x) => x.u.slice(0, 12)), ...st, pass: started.length >= 1 && finishedAfter.length === 0 && st.overlays === 0 && st.videos === 0, pageErrors: errs.length };
  await ctx.close();
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
for (const [k, x] of Object.entries(out.checks)) console.log(k, x.pass ? "PASS" : "FAIL", JSON.stringify(x).slice(0, 600));
await browser.close();

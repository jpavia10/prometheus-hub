#!/usr/bin/env node
/* Destination sweep + key-frame capture for the transition lab (Grok, 14 Dec 2026). Emulated: headless Chrome (SwiftShader),
   emulated viewports; not a physical device. Moves the mouse during playback (pointermove only, never a click) so the
   optional interaction runs; never taps, so every run must end "complete" with the destination view showing.
   Usage: node lab/transitions/test/sweep-destinations.mjs <labUrl> <outDir> <level> <ids comma|all|flagships|district> <viewports comma> [shotMs comma]
   e.g.   node ... http://127.0.0.1:8788/prometheus-hub/lab/transitions/ /tmp/out immersive flagships phone,uw 1200,3200,5600,7000 */
import { chromium } from "playwright-core";
import fs from "node:fs";
const [URLB, OUT, LEVEL = "immersive", IDS = "flagships", VPS = "phone,uw", SHOTS = ""] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const VP = { phone: { width: 390, height: 844, dsf: 3, m: true }, land: { width: 844, height: 390, dsf: 3, m: true }, desk: { width: 1440, height: 900, dsf: 1, m: false }, uw: { width: 3440, height: 1440, dsf: 1, m: false } };
const FLAG = ["titan", "athenaeum", "foundry", "hearth", "mythos"];
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const shots = SHOTS ? SHOTS.split(",").map(Number) : [];
const results = [], errors = [];
for (const vn of VPS.split(",")) {
  const vp = VP[vn]; const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dsf, isMobile: vp.m, hasTouch: vp.m });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(vn + " pageerror " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errors.push(vn + " console " + m.text()); });
  await page.goto(URLB + "?media=/prometheus-media-transitions/&level=" + LEVEL); await page.waitForFunction(() => window.__ptx && window.__ptx.ready);
  const all = await page.$$eval("#pick42 option", (o) => o.map((x) => x.value));
  const ids = IDS === "all" ? all : IDS === "flagships" ? FLAG : IDS === "district" ? all.filter((x) => !FLAG.includes(x)) : IDS.split(",");
  for (const id of ids) {
    await page.goto(URLB + "?media=/prometheus-media-transitions/&level=" + LEVEL); await page.waitForFunction(() => window.__ptx && window.__ptx.ready);
    await page.selectOption("#pick42", id); await page.waitForTimeout(300);
    const box = await page.locator("#pick-go").boundingBox();
    const t = Date.now(); await page.click("#pick-go");
    const moving = (async () => { if (vp.m) return; for (let i = 0; i < 40; i++) { await page.mouse.move(vp.width * (0.5 + 0.4 * Math.sin(i / 4)), vp.height * (0.5 + 0.3 * Math.cos(i / 5))).catch(() => {}); await page.waitForTimeout(90); } })();
    for (const ms of shots) { const w = ms - (Date.now() - t); if (w > 0) await page.waitForTimeout(w); await page.screenshot({ path: OUT + "/" + [id, vn, LEVEL, String(ms).padStart(4, "0")].join("_") + ".jpg", type: "jpeg", quality: 74 }); }
    await moving;
    await page.waitForFunction(() => window.__ptx.ends.length > 0, null, { timeout: 12000 }).catch(() => {});
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const e = window.__ptx.ends[0] || {}; return { end: e.reason, playedMs: Math.round(e.playedMs || 0), maxFrameMs: e.maxFrameMs != null ? +e.maxFrameMs.toFixed(1) : null, governor: e.governor || null, nav: window.__ptx.lat.map((x) => Math.round(x.ms))[0], overlay: !!document.querySelector(".ptx-overlay"), caption: !!document.querySelector(".ptx-caption"), on: document.querySelector(".view.on").id, firstFrame: (window.__ptx.events.find((x) => x.type === "navigate") || {}).plan }; });
    results.push({ id, vp: vn, level: LEVEL, ...r, pass: r.end === "complete" && !r.overlay && r.on === "any" });
  }
  await ctx.close();
}
await browser.close();
const out = { emulated: true, note: "headless Chrome + SwiftShader software GPU, emulated viewports; not physical devices", level: LEVEL, results, errors };
fs.writeFileSync(OUT + "/sweep-" + LEVEL + "-" + IDS.replace(/,/g, "_").slice(0, 40) + "-" + VPS.replace(/,/g, "_") + ".json", JSON.stringify(out, null, 1));
const fails = results.filter((r) => !r.pass);
console.log(LEVEL, IDS, VPS, "pass", results.length - fails.length + "/" + results.length, "maxNavMs", Math.max(...results.map((r) => r.nav || 0)), "maxFrameMs", Math.max(...results.map((r) => r.maxFrameMs || 0)), "errors", errors.length, errors.slice(0, 4).join(" | "));
for (const f of fails) console.log("FAIL", JSON.stringify(f));

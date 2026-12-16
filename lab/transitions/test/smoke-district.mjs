import { chromium } from "playwright-core";
import fs from "node:fs";
const OUT = "/workspace/renaissance-v41/grok-evidence/screens-district/"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const VP = { phone: { width: 390, height: 844, dsf: 3, m: true }, land: { width: 844, height: 390, dsf: 3, m: true }, uw: { width: 3440, height: 1440, dsf: 1, m: false } };
const SAMPLE = ["observatory", "academia", "polis", "garage", "kairos", "apollo", "dionysia", "forge", "odyssey"];
const URLB = "http://127.0.0.1:8787/prometheus-hub/lab/transitions/?media=/prometheus-media-transitions/&level=";
const errors = [], results = [];
const mode = process.argv[2] || "shots";
for (const [vn, vp] of Object.entries(VP)) {
  if (mode === "shots" && vn === "land") continue;
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dsf, isMobile: vp.m, hasTouch: vp.m });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(vn + " pageerror " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) errors.push(vn + " console " + m.text()); });
  const ids = mode === "shots" ? SAMPLE : (await (async () => { await page.goto(URLB + "immersive"); await page.waitForFunction(() => window.__ptx && window.__ptx.ready); return page.$$eval("#pick42 option", (o) => o.map((x) => x.value)); })());
  if (mode === "sweep" && vn !== "phone") { await ctx.close(); continue; }
  for (const id of ids) {
    await page.goto(URLB + (mode === "shots" ? "immersive" : "expressive"));
    await page.waitForFunction(() => window.__ptx && window.__ptx.ready);
    await page.selectOption("#pick42", id); await page.waitForTimeout(350);
    const t = Date.now(); await page.click("#pick-go");
    if (mode === "shots") for (const ms of [500, 1300, 1900]) { const w = ms - (Date.now() - t); if (w > 0) await page.waitForTimeout(w); await page.screenshot({ path: OUT + [id, vn, String(ms).padStart(4, "0")].join("_") + ".jpg", type: "jpeg", quality: 72 }); }
    await page.waitForTimeout(mode === "shots" ? 1500 : 2800);
    const r = await page.evaluate(() => ({ ends: window.__ptx.ends.map((e) => e.reason), lat: window.__ptx.lat.map((x) => Math.round(x.ms)), overlay: !!document.querySelector(".ptx-overlay"), on: document.querySelector(".view.on").id, firstFrame: window.__ptx.events.filter((e) => e.type === "end").map((e) => e.playedMs && Math.round(e.playedMs)) }));
    results.push({ id, vp: vn, ...r, pass: r.ends[0] === "complete" && !r.overlay && r.on === "any" });
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync("/workspace/renaissance-v41/grok-evidence/district-" + mode + "-20261214.json", JSON.stringify({ emulated: true, note: "headless Chrome, SwiftShader, emulated viewports", results, errors }, null, 1));
console.log(mode, "pass", results.filter((r) => r.pass).length + "/" + results.length, "maxNav", Math.max(...results.map((r) => r.lat[0] || 0)), "errors", errors.length, errors.slice(0, 5).join(" | "));
for (const r of results.filter((r) => !r.pass)) console.log("FAIL", JSON.stringify(r));

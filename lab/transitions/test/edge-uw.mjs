import { chromium } from "playwright-core";
import fs from "node:fs";
const OUT = "/workspace/renaissance-v41/grok-evidence/edge-uw/"; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [W, H, vn] of [[3440, 1440, "uw"], [844, 390, "land"]]) {
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
for (const pilot of ["hearth", "mythos"]) for (const level of ["immersive", "expressive"]) {
  await page.goto("http://127.0.0.1:8787/prometheus-hub/lab/transitions/?media=/prometheus-media-transitions/&level=" + level);
  await page.waitForFunction(() => window.__ptx && window.__ptx.ready); await page.waitForTimeout(400);
  const t = Date.now(); await page.click("[data-tx=" + pilot + "]");
  for (let ms = 150; ms <= (level === "immersive" ? 3300 : 1500); ms += 150) { const w = ms - (Date.now() - t); if (w > 0) await page.waitForTimeout(w); await page.screenshot({ path: OUT + [pilot, level, vn, String(ms).padStart(4, "0")].join("_") + ".png" }); }
  await page.waitForTimeout(800);
}
await ctx.close(); }
await browser.close();

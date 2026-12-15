/* Foundry first-frame bench (Grok, 14 Dec 2026). EMULATED headless Chrome (SwiftShader), fresh browser (and context) per run so the
   WebGL shader is compiled cold every time. Plays Foundry through the integration candidate's debug entry and records the
   player's own stats: mountMs (pilot setup), firstFrameMs (request to first frame), maxFrameMs, and which seam drew.
   Usage: node lab/transitions/test/foundry-firstframe.mjs [base] [out.json] [runs=4] [viewports=1440x900,390x844] */
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = process.argv[2] || "http://127.0.0.1:8788", OUT = process.argv[3] || "foundry-firstframe.json", RUNS = +(process.argv[4] || 4), VPS = (process.argv[5] || "1440x900,390x844").split(",");
const launch = () => chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-shader-disk-cache"] });
const out = { emulated: true, coldBrowserPerRun: true, started: new Date().toISOString(), runs: [] };
for (const vp of VPS) for (const level of ["expressive", "immersive"]) for (let i = 0; i < RUNS; i++) {
  const [W, H] = vp.split("x").map(Number);
  const browser = await launch(); out.browser = browser.version(); // a new browser per run: no in-process shader cache
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.addInitScript((level) => { try { localStorage.setItem("prometheus.atlas.firstFire.v2", "1"); localStorage.setItem("prometheus.ptx.sound", "0"); localStorage.setItem("prometheus.ptx.level", level); localStorage.setItem("prometheus.ptx.runtime", "shim"); } catch {}
    window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: "longtask", buffered: true }); } catch {}
    new MutationObserver(() => { const o = document.querySelector(".ptx-overlay"); if (o && o.dataset.ptxGl) window.__gl = o.dataset.ptxGl; }).observe(document, { subtree: true, attributes: true, childList: true, attributeFilter: ["data-ptx-gl"] }); }, level);
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
  await page.goto(BASE + "/prometheus-hub/lab/integration/", { waitUntil: "load" });
  await page.waitForFunction(() => window.__ptxAdapter && !document.getElementById("atlas-shell").inert, null, { timeout: 30000 });
  await page.waitForTimeout(400); await page.evaluate(() => { window.__lt.length = 0; });
  await page.evaluate(() => window.__ptxAdapter.debugPlay("foundry"));
  await page.waitForFunction(() => window.__ptxAdapter.journey && window.__ptxAdapter.journey.result && window.__ptxAdapter.journey.result.ended, null, { timeout: 15000 }).catch(() => {});
  const r = await page.evaluate(() => ({ ...(window.__ptxAdapter.journey && window.__ptxAdapter.journey.result || {}), gl: window.__gl || "n/a", longTasks: window.__lt.slice() }));
  out.runs.push({ vp, level, run: i, ended: r.ended, mountMs: r.mountMs, firstFrameMs: r.firstFrameMs && +r.firstFrameMs.toFixed(1), maxFrameMs: r.maxFrameMs && +r.maxFrameMs.toFixed(1), gl: r.gl, longTasks: r.longTasks, errors: errs.length });
  await ctx.close(); await browser.close();
}
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
out.summary = {}; for (const vp of VPS) for (const level of ["expressive", "immersive"]) { const rs = out.runs.filter((r) => r.vp === vp && r.level === level);
  out.summary[vp + " " + level] = { mountMs: rs.map((r) => r.mountMs), firstFrameMs: rs.map((r) => r.firstFrameMs), medFirstFrame: med(rs.map((r) => r.firstFrameMs)), maxFrameMs: Math.max(...rs.map((r) => r.maxFrameMs || 0)), maxLongTask: Math.max(0, ...rs.flatMap((r) => r.longTasks)), gl: [...new Set(rs.map((r) => r.gl))], ended: rs.map((r) => r.ended) }; }
fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
for (const [k, v] of Object.entries(out.summary)) console.log(k, JSON.stringify(v));

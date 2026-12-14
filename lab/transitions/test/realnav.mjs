/* Real-navigation test for the opt-in transition hook (Grok, 14 Dec 2026). Serves nothing itself: point it at a static
   server whose root holds prometheus-hub/ and prometheus-media-transitions/ (lab/transitions/test/server.mjs does this).
   The hook is injected by the test (addInitScript) because it is NOT wired into index.html or the pillar pages yet.
   Usage: node lab/transitions/test/realnav.mjs [base] [out.json]   needs playwright-core + Chrome; not run in CI. */
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = process.argv[2] || "http://127.0.0.1:8787";
const OUT = process.argv[3] || "realnav.json";
const HUB = BASE + "/prometheus-hub/";
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const out = { emulated: true, base: "local static copy of the hub", runs: [], checks: {} };
const PROTECTED_HOSTS = [/titan-reliquary/, /midas-ledger/];

async function context(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 }, reducedMotion: opts.reducedMotion || "no-preference" });
  await ctx.addInitScript(({ hook, level }) => {
    try { localStorage.setItem("prometheus.ptx", "1"); localStorage.setItem("prometheus.ptx.media", "/prometheus-media-transitions/"); localStorage.setItem("prometheus.ptx.level", level); } catch {}
    const inject = () => { if (document.querySelector("script[data-ptx-test]")) return; const s = document.createElement("script"); s.type = "module"; s.src = hook; s.dataset.ptxTest = "1"; document.head.append(s); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inject, { once: true }); else inject();
  }, { hook: "/prometheus-hub/lab/transitions/hook.mjs", level: opts.level || "expressive" });
  const reqs = [];
  ctx.on("request", (r) => reqs.push({ url: r.url(), type: r.resourceType(), nav: r.isNavigationRequest() }));
  await ctx.route(/titan-reliquary|midas-ledger/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>protected stub</title><p>stub</p>" }));
  if (opts.blockAssets) await ctx.route(/\/prometheus-media-transitions\/|\/lab\/transitions\/descriptors\//, (route) => route.abort("internetdisconnected"));
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  return { ctx, page, reqs, errs };
}
async function openHub(page, preview = false) {
  await page.goto(HUB + (preview ? "?finder=preview" : ""), { waitUntil: "load" });
  await page.waitForFunction(() => window.__ptxHook !== undefined || localStorage.getItem("prometheus.ptx") !== "1", null, { timeout: 10000 }).catch(() => null);
  await page.waitForTimeout(1500);
  const skip = page.getByRole("button", { name: "Skip" });
  if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => null);
  await page.waitForFunction(() => !(window.FirstFire && window.FirstFire.active) && !document.getElementById("atlas-shell").inert, null, { timeout: 30000 });
  await page.waitForTimeout(400);
}
// Production path: "/" opens the pillar directory, the row glides to the exterior, the doorway button (button.portal)
// opens the entrance, and its "Open <pillar>" link (a.action, a real <a href>) navigates.
// Preview path (?finder=preview): the City Finder row calls location.assign directly (caught via the Navigation API).
async function viaFinder(page, query, id, preview = false) {
  await page.keyboard.press("/");
  await page.waitForSelector("#drawer[open]", { timeout: 5000 });
  await page.fill("#query", query); await page.waitForTimeout(300);
  const exact = page.locator("#rows .finder-primary").filter({ has: page.locator(".finder-name", { hasText: new RegExp("^\\s*" + query + "\\s*$", "i") }) }).first();
  const row = (preview && await exact.count()) ? exact : page.locator("#rows button").filter({ hasText: new RegExp("^\\s*" + query + "\\s*\u203a?\\s*$", "i") }).first(); // pillar row, not the district row
  let t = Date.now();
  await row.click();
  const moved = await page.waitForURL((u) => !/\/prometheus-hub\/(\?.*)?$/.test(u.href), { timeout: 2500 }).then(() => true).catch(() => false);
  if (!moved) {
    const portal = page.locator("button.portal:visible").first();
    await portal.waitFor({ timeout: 8000 }); await portal.click();
    const enter = page.locator("a.action:visible").first();
    await enter.waitFor({ timeout: 8000 });
    t = Date.now(); await enter.click();
  }
  return t;
}
async function arrival(page, id, wait = 9000) {
  await page.waitForURL(new RegExp("/pillars/" + id + "/"), { timeout: 15000 });
  const got = await page.waitForFunction(() => window.__ptxArrival || (window.__ptxHook && window.__ptxHook.none), null, { timeout: 8000 }).then(() => true).catch(() => false);
  if (!got) return { url: page.url(), arrival: false };
  const a = await page.evaluate(() => ({ id: window.__ptxArrival.id, descriptor: window.__ptxArrival.descriptor, clickToScriptMs: window.__ptxArrival.clickToScriptMs, overlayNow: !!document.querySelector(".ptx-overlay") }));
  await page.waitForFunction(() => window.__ptxArrival.result, null, { timeout: wait }).catch(() => null);
  await page.waitForTimeout(600); // the overlay fades for 280 ms after the result before it is removed
  const r = await page.evaluate(() => ({ result: window.__ptxArrival.result || null, overlayAfter: document.querySelectorAll(".ptx-overlay").length, statusLeft: document.querySelectorAll(".ptx-overlay [role=status]").length, title: document.title }));
  return { url: new URL(page.url()).pathname, arrival: true, ...a, ...r };
}

{ // 1. Finder -> flagship and generic destinations, real pillar pages, then back to the Hub each time (repeated navigation)
 try {
  const { ctx, page, reqs, errs } = await context();
  const SAMPLE = process.env.REALNAV_SAMPLE ? process.env.REALNAV_SAMPLE.split(",").map((x) => x.split(":")) : null; // e.g. "Observatory:observatory,Polis:polis" (one per district)
  for (const [q, id] of SAMPLE || [["Athenaeum", "athenaeum"], ["Foundry", "foundry"], ["Hearth", "hearth"], ["Mythos", "mythos"], ["Kairos", "kairos"], ["Athenaeum", "athenaeum"], ["Foundry", "foundry"]]) {
    await openHub(page);
    const t = await viaFinder(page, q, id).catch((e) => { out.runs.push({ q, error: String(e.message).slice(0, 200) }); return null; });
    if (t === null) continue;
    const r = await arrival(page, id);
    out.runs.push({ via: "directory->exterior->Enter link", q, wallMs: Date.now() - t, ...r });
  }
  for (const [q, id] of [["Athenaeum", "athenaeum"], ["Foundry", "foundry"]]) {
    await openHub(page, true);
    const t = await viaFinder(page, q, id, true).catch((e) => { out.runs.push({ q, preview: true, error: String(e.message).slice(0, 200) }); return null; });
    if (t === null) continue;
    out.runs.push({ via: "city-finder-preview(location.assign)", q, wallMs: Date.now() - t, ...(await arrival(page, id)) });
  }
  out.checks.finder = { pass: out.runs.length === (SAMPLE ? SAMPLE.length : 7) + 2 && out.runs.every((r) => r.arrival && r.overlayAfter === 0 && r.result && r.result.ended), pageErrors: errs.length, errs: errs.slice(0, 5) };
  await ctx.close();
 } catch (e) { out.checks["block1"] = { pass: false, error: String(e.message).slice(0, 300) }; console.log("block1 error", String(e.message).slice(0, 200)); }
}
{ // 2. Interruption: a key during the arrival skips at once and focus never enters the overlay
 try {
  const { ctx, page, errs } = await context({ level: "immersive" });
  await openHub(page); await viaFinder(page, "Athenaeum", "athenaeum");
  await page.waitForURL(/\/pillars\/athenaeum\//); await page.waitForFunction(() => window.__ptxArrival && document.querySelector(".ptx-overlay"), null, { timeout: 8000 }).catch(() => null);
  const before = await page.evaluate(() => !!document.querySelector(".ptx-overlay"));
  const t = Date.now(); await page.keyboard.press("Tab"); await page.waitForFunction(() => !document.querySelector(".ptx-overlay"), null, { timeout: 3000 }).catch(() => null);
  const skipMs = Date.now() - t;
  const tabs = []; for (let i = 0; i < 5; i++) { await page.keyboard.press("Tab"); tabs.push(await page.evaluate(() => { const a = document.activeElement; return !!(a && a.closest && a.closest(".ptx-overlay")); })); }
  const res = await page.evaluate(() => window.__ptxArrival.result);
  out.checks.interrupt = { overlayBefore: before, skipMs, result: res, focusInOverlay: tabs.filter(Boolean).length, pass: before && skipMs < 1000 && res && res.ended === "key" && !tabs.some(Boolean), pageErrors: errs.length };
  await ctx.close();
 } catch (e) { out.checks["block2"] = { pass: false, error: String(e.message).slice(0, 300) }; console.log("block2 error", String(e.message).slice(0, 200)); }
}
{ // 3. Protected gateways: Titan and Midas stay plain navigations; no arrival note, no extra requests to them
 try {
  const { ctx, page, reqs, errs } = await context();
  const res = {};
  for (const [q, host] of [["Titan", /titan-reliquary/], ["Midas", /midas-ledger/]]) {
    await openHub(page);
    const n0 = reqs.length;
    await viaFinder(page, q, q.toLowerCase()).catch((e) => (res[q] = { error: String(e.message).slice(0, 160) }));
    await page.waitForURL(host, { timeout: 10000 }).catch(() => null);
    await page.waitForTimeout(800);
    const hits = reqs.slice(n0).filter((r) => host.test(r.url));
    const note = await page.evaluate(() => sessionStorage.getItem("prometheus.ptx.pending")).catch(() => null);
    res[q] = { ...(res[q] || {}), landed: host.test(page.url()), requestsToGateway: hits.map((h) => h.type + (h.nav ? ":nav" : "")), note, overlay: await page.evaluate(() => !!document.querySelector(".ptx-overlay")).catch(() => null) };
  }
  out.checks.gateways = { ...res, pass: Object.values(res).every((r) => r.landed && r.requestsToGateway.length === 1 && r.requestsToGateway[0] === "document:nav" && !r.note && !r.overlay), pageErrors: errs.length };
  await ctx.close();
 } catch (e) { out.checks["block3"] = { pass: false, error: String(e.message).slice(0, 300) }; console.log("block3 error", String(e.message).slice(0, 200)); }
}
{ // 4. Assets unreachable (descriptor + media requests aborted as if offline): arrival still completes procedurally, no hang
 try {
  const { ctx, page, reqs, errs } = await context({ level: "immersive", blockAssets: true });
  await openHub(page); const t = await viaFinder(page, "Foundry", "foundry");
  const r = await arrival(page, "foundry", 6000);
  out.checks.assetsOffline = { ...r, wallMs: Date.now() - t, pass: r.arrival && r.result && r.result.ended && r.overlayAfter === 0, pageErrors: errs.length };
  await ctx.close();
 } catch (e) { out.checks["block4"] = { pass: false, error: String(e.message).slice(0, 300) }; console.log("block4 error", String(e.message).slice(0, 200)); }
}
{ // 5. Reduced motion: still arrives, no video requested
 try {
  const { ctx, page, reqs, errs } = await context({ level: "immersive", reducedMotion: "reduce" });
  await openHub(page); const n0 = reqs.length; await viaFinder(page, "Athenaeum", "athenaeum");
  const r = await arrival(page, "athenaeum", 4000);
  const media = reqs.slice(n0).filter((x) => x.type === "media").length;
  out.checks.reducedMotion = { ...r, mediaRequests: media, pass: r.arrival && r.result && r.overlayAfter === 0 && media === 0, pageErrors: errs.length };
  await ctx.close();
 } catch (e) { out.checks["block5"] = { pass: false, error: String(e.message).slice(0, 300) }; console.log("block5 error", String(e.message).slice(0, 200)); }
}
{ // 6. Hook disabled (default): no arrival at all, navigation unchanged
 try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => { const s = document.createElement("script"); s.type = "module"; s.src = "/prometheus-hub/lab/transitions/hook.mjs"; document.addEventListener("DOMContentLoaded", () => document.head.append(s), { once: true }); });
  const page = await ctx.newPage(); await openHub(page);
  await viaFinder(page, "Athenaeum", "athenaeum"); await page.waitForURL(/\/pillars\/athenaeum\//); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => ({ hook: !!window.__ptxHook, arrival: !!window.__ptxArrival, overlay: !!document.querySelector(".ptx-overlay") }));
  out.checks.disabledByDefault = { ...r, pass: !r.hook && !r.arrival && !r.overlay };
  await ctx.close();
 } catch (e) { out.checks["block6"] = { pass: false, error: String(e.message).slice(0, 300) }; console.log("block6 error", String(e.message).slice(0, 200)); }
}
await browser.close();
for (const r of out.runs) console.log("run", JSON.stringify(r));
for (const [k, v] of Object.entries(out.checks)) console.log(k, v.pass ? "PASS" : "FAIL", JSON.stringify(v));
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));

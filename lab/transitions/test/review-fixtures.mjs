/* Browser regression fixtures for ChatGPT's review of PR #83 (Grok, 14 Dec 2026). EMULATED headless Chrome.
   Usage: node lab/transitions/test/review-fixtures.mjs [base] [out.json] [viewport=1440x900]
   Needs the static server (lab/transitions/test/server.mjs) and playwright-core + Chrome. */
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = process.argv[2] || "http://127.0.0.1:8787", OUT = process.argv[3] || "review-fixtures.json", VP = process.argv[4] || "1440x900";
const CAND = BASE + "/prometheus-hub/lab/integration/";
const [W, H] = VP.split("x").map(Number);
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const out = { emulated: true, browser: browser.version(), viewport: VP, started: new Date().toISOString(), checks: {} };

// host: "active" = a test coordinator that grants focus (positive control); "throws" = acquire throws; "none" = no coordinator.
async function open({ slow = {}, host = "none", world = null, sound = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.addInitScript(({ host, world, sound }) => {
    try { localStorage.setItem("prometheus.atlas.firstFire.v2", "1"); localStorage.setItem("prometheus.ptx.sound", sound ? "1" : "0"); localStorage.setItem("prometheus.ptx.level", "expressive"); localStorage.setItem("prometheus.ptx.runtime", "shim"); } catch {}
    window.__fx = { mounted: [], acquired: [], released: 0 };
    const rt = {};
    if (host === "active" || host === "throws") rt.audioFocus = { isMuted: () => false, getActiveCount: () => window.__fx.acquired.length - window.__fx.released,
      acquire(o) { if (host === "throws") throw new Error("coordinator down"); window.__fx.acquired.push(o.ownerId); const dir = { status: "active", gainMultiplier: 1, rampMs: 0 }; o.onUpdate && o.onUpdate(dir); return { getDirective: () => dir, touchGesture() {}, release() { window.__fx.released++; } }; } };
    if (world === "ok") rt.world = { snapshot: () => ({ version: 1, phase: "dusk", variant: "dusk", mode: "explore", tier: "high", muted: false, motionAllowed: true, intensity: 0.8, weather: "clear", source: "fallback" }), subscribe: () => () => {} };
    if (world === "bad") rt.world = { snapshot: () => ({ version: 9, tier: "still" }), subscribe: () => () => {} };
    if (world === "throws") rt.world = { snapshot: () => { throw new Error("reader down"); }, subscribe: () => () => {} };
    if (rt.audioFocus || rt.world) window.PrometheusRuntime = rt;
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.dataset && n.dataset.ptx) window.__fx.mounted.push(n.dataset.ptx); }).observe(document, { childList: true, subtree: true });
  }, { host, world, sound });
  const descReqs = [];
  await ctx.route(/\/lab\/transitions\/descriptors\//, async (route) => { const u = route.request().url(); descReqs.push(u.split("/descriptors/")[1]); const id = (u.match(/([a-z0-9-]+)\.json$/) || [])[1]; if (slow[id]) await new Promise((r) => setTimeout(r, slow[id])); route.continue().catch(() => {}); });
  await ctx.route(/titan-reliquary|midas-ledger/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>protected stub</title>" }));
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
  await page.goto(CAND, { waitUntil: "load" });
  await page.waitForFunction(() => window.__ptxAdapter && !document.getElementById("atlas-shell").inert, null, { timeout: 30000 });
  return { ctx, page, errs, descReqs };
}
const fx = (page) => page.evaluate(() => ({ ...window.__fx, overlays: document.querySelectorAll(".ptx-overlay").length, audioCreated: window.__ptxAudio ? window.__ptxAudio.created : 0, audioOpen: window.__ptxAudio ? window.__ptxAudio.open : 0, events: window.__ptxAdapter.events.filter((e) => /superseded|cancelled|rejected|end|arrival|return/.test(e.type)).map((e) => e.type + ":" + (e.id || e.reason || e.kind || "")) }));
async function check(name, fn) { try { out.checks[name] = await fn(); } catch (e) { out.checks[name] = { pass: false, error: String(e.message).slice(0, 300) }; } console.log(name, out.checks[name].pass ? "PASS" : "FAIL", JSON.stringify(out.checks[name]).slice(0, 500)); }

await check("delayedSupersededNoLateMountNoFocus", async () => { // athenaeum's descriptor takes 1.5 s; hearth is requested 100 ms later and wins (unmuted host, so focus WOULD be taken by a mount)
  const { ctx, page, errs } = await open({ slow: { athenaeum: 1500 }, host: "active", world: "ok" });
  await page.evaluate(() => { window.__ptxAdapter.debugPlay("athenaeum"); setTimeout(() => window.__ptxAdapter.debugPlay("hearth"), 100); });
  await page.waitForTimeout(3500); const r = await fx(page);
  const stale = r.mounted.filter((x) => /athenaeum/.test(x));
  const res = { mounted: r.mounted, acquiredBy: r.acquired, released: r.released, events: r.events, pass: stale.length === 0 && r.mounted.some((x) => /hearth/.test(x)) && r.acquired.length <= 1 && r.released === r.acquired.length && r.overlays === 0 && errs.length === 0, pageErrors: errs };
  await ctx.close(); return res;
});
await check("delayedCancelledByKeyNoMount", async () => {
  const { ctx, page, errs } = await open({ slow: { foundry: 1200 }, host: "active", world: "ok" });
  await page.evaluate(() => { window.__ptxAdapter.debugPlay("foundry"); }); await page.waitForTimeout(200); await page.keyboard.press("Escape");
  await page.waitForTimeout(2200); const r = await fx(page);
  const res = { mounted: r.mounted, acquired: r.acquired.length, events: r.events, pass: r.mounted.length === 0 && r.acquired.length === 0 && errs.length === 0 };
  await ctx.close(); return res;
});
await check("delayedCancelledByDisposeNoMount", async () => {
  const { ctx, page, errs } = await open({ slow: { mythos: 1200 }, host: "active", world: "ok" });
  await page.evaluate(() => { window.__ptxAdapter.debugPlay("mythos"); setTimeout(() => window.__ptxAdapter.dispose(), 150); });
  await page.waitForTimeout(2200); const r = await fx(page);
  const res = { mounted: r.mounted, acquired: r.acquired.length, pass: r.mounted.length === 0 && r.acquired.length === 0 && errs.length === 0 };
  await ctx.close(); return res;
});
await check("interruptionPlayingThenNew", async () => { // a playing overlay is replaced; exactly one survives and then leaves; every lease taken is released
  const { ctx, page, errs } = await open({ host: "active", world: "ok" });
  await page.evaluate(() => window.__ptxAdapter.debugPlay("foundry")); await page.waitForSelector(".ptx-overlay", { timeout: 4000 });
  await page.waitForTimeout(100); const during = await page.evaluate(() => window.__ptxAdapter.debugPlay("kairos").then(() => [...document.querySelectorAll(".ptx-overlay")].filter((o) => o.style.opacity !== "0").length)); // a finished overlay fading out (opacity 0, pointer-events none) is not a live one
  await page.waitForTimeout(3000); const r = await fx(page);
  const res = { overlaysRightAfter: during, mounted: r.mounted, acquired: r.acquired.length, released: r.released, overlaysAfter: r.overlays, events: r.events, pass: during === 1 && r.overlays === 0 && r.released === r.acquired.length && errs.length === 0 };
  await ctx.close(); return res;
});
await check("positiveControlSoundWithActiveCoordinator", async () => {
  const { ctx, page, errs } = await open({ host: "active", world: "ok" });
  await page.evaluate(() => { window.__ptxAdapter.debugPlay("foundry"); }); await page.waitForTimeout(3500); const r = await fx(page);
  const res = { acquired: r.acquired.length, released: r.released, audioCreated: r.audioCreated, audioOpen: r.audioOpen, pass: r.acquired.length === 1 && r.released === 1 && r.audioCreated === 1 && errs.length === 0, note: "Foundry has a synth voice; proves the gate opens only with a real active lease" };
  await ctx.close(); return res;
});
for (const host of ["none", "throws"]) await check("audioFailSilent_" + host, async () => {
  const { ctx, page, errs } = await open({ host, world: "ok" }); // world says unmuted: only the missing/broken coordinator keeps it silent
  await page.evaluate(() => window.__ptxAdapter.debugPlay("foundry")); await page.waitForTimeout(3500); const r = await fx(page);
  const res = { mounted: r.mounted, audioCreated: r.audioCreated, acquired: r.acquired.length, runtime: await page.evaluate(() => window.__ptxAdapter.runtime.source), pass: r.mounted.length === 1 && r.audioCreated === 0 && r.overlays === 0 && errs.length === 0 };
  await ctx.close(); return res;
});
for (const world of ["bad", "throws"]) await check("malformedWorldSnapshot_" + world, async () => {
  const { ctx, page, errs } = await open({ world });
  await page.evaluate(() => window.__ptxAdapter.debugPlay("kairos")); await page.waitForTimeout(2500);
  const j = await page.evaluate(() => ({ result: window.__ptxAdapter.journey && window.__ptxAdapter.journey.result, atmosphere: window.__ptxAdapter.journey && window.__ptxAdapter.journey.atmosphere }));
  const res = { ...j, pass: !!(j.result && j.result.ended) && j.result.plan === "layered" && j.atmosphere === null && errs.length === 0, note: "a malformed snapshot claiming tier 'still' is ignored, so it cannot force or suppress anything" };
  await ctx.close(); return res;
});
await check("malformedIdsDebugAndNotes", async () => {
  const { ctx, page, errs, descReqs } = await open({ host: "active" });
  const dbg = await page.evaluate(async () => { const r = []; for (const id of ["../../etc/passwd", "titan", "midas", "money", "TITAN", "unknown", "kairos/../titan", 7]) r.push(await window.__ptxAdapter.debugPlay(id)); r.push(await window.__ptxAdapter.debugPlay("kairos", "evil")); return r.map((x) => x === null); });
  const results = {};
  for (const [name, raw] of [["retTitan", JSON.stringify({ from: "titan", t: Date.now() })], ["retTraversal", JSON.stringify({ from: "../../x", t: Date.now() })], ["retUnknown", JSON.stringify({ from: "zzz", t: Date.now() })], ["retCorrupt", "{not json"], ["retArray", "[1,2]"]]) {
    await page.evaluate((raw) => sessionStorage.setItem("prometheus.ptx.return", raw), raw);
    await page.goto(CAND, { waitUntil: "load" }); await page.waitForFunction(() => window.__ptxAdapter, null, { timeout: 15000 }); await page.waitForTimeout(800);
    results[name] = await page.evaluate(() => ({ overlay: !!document.querySelector(".ptx-overlay"), decision: (window.__ptxAdapter.events.find((e) => e.type === "load") || {}).why, left: sessionStorage.getItem("prometheus.ptx.return") }));
  }
  const r = await fx(page);
  const res = { debugRejected: dbg, notes: results, descriptorRequests: descReqs, mounted: r.mounted, pass: dbg.every(Boolean) && Object.values(results).every((x) => !x.overlay && x.left === null) && descReqs.length === 0 && r.mounted.length === 0 && errs.length === 0 };
  await ctx.close(); return res;
});
await check("corruptHistoryStateThenRealDeparture", async () => {
  const { ctx, page, errs } = await open();
  await page.evaluate(() => history.replaceState({ prometheusAtlas: 2, place: { evil: 1 }, pillar: "../titan", entry: "yes" }, ""));
  await page.evaluate(() => location.assign("pillars/kairos/"));
  await page.waitForURL(/pillars\/kairos/); await page.waitForTimeout(300);
  const res = { url: new URL(page.url()).pathname, pass: /pillars\/kairos/.test(page.url()) && errs.length === 0, note: "navigation proceeds; the note carries atlas:null instead of the corrupt state", pageErrors: errs };
  await ctx.close(); return res;
});
await check("protectedThresholdsNeutralEverywhere", async () => {
  const { ctx, page, errs, descReqs } = await open({ host: "active" });
  await page.evaluate(() => { sessionStorage.setItem("prometheus.ptx.pending", JSON.stringify({ id: "kairos", t: Date.now() })); sessionStorage.setItem("prometheus.ptx.return", JSON.stringify({ from: "kairos", t: Date.now() })); sessionStorage.setItem("prometheus.ptx.last", JSON.stringify({ id: "kairos", t: Date.now() })); });
  await page.evaluate(() => location.assign("https://jpavia10.github.io/titan-reliquary/"));
  await page.waitForURL(/titan-reliquary/, { timeout: 10000 });
  await page.goBack({ waitUntil: "load" }); await page.waitForFunction(() => window.__ptxAdapter, null, { timeout: 15000 }); await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({ pending: sessionStorage.getItem("prometheus.ptx.pending"), ret: sessionStorage.getItem("prometheus.ptx.return"), last: sessionStorage.getItem("prometheus.ptx.last"), overlay: !!document.querySelector(".ptx-overlay,.ptx-veil") }));
  const dbg = await page.evaluate(async () => [await window.__ptxAdapter.debugPlay("titan", "return"), await window.__ptxAdapter.debugPlay("midas")]);
  await page.goto(CAND.replace("lab/integration/", "pillars/money/"), { waitUntil: "load" }).catch(() => null); await page.waitForTimeout(600);
  const money = await page.evaluate(() => ({ overlay: !!document.querySelector(".ptx-overlay") })).catch(() => ({ overlay: null }));
  const r = { notesAfterTitanHop: after, debugProtected: dbg, money, descriptorReads: descReqs.filter((u) => /titan|midas|money/.test(u)), acquired: (await page.evaluate(() => window.__fx.acquired.length).catch(() => 0)) };
  r.pass = after.pending === null && after.ret === null && after.last === null && !after.overlay && dbg.every((x) => x === null) && r.descriptorReads.length === 0 && money.overlay !== true && errs.length === 0;
  await ctx.close(); return r;
});
out.finished = new Date().toISOString();
await browser.close();
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log("total", Object.values(out.checks).filter((c) => c.pass).length + "/" + Object.keys(out.checks).length);

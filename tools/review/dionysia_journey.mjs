// Browser walk of Dionysia's first workflow (V4.2): from the velvet circle's projector (#open) open two synthetic clips; in the
// program reorder them and write a note; play, seek, pause; reload and come back at the same moment; the silver screen (#screen)
// resumes there after leaving and returning; "Start from the beginning"; the end of a clip starts the next; remove with undo;
// export (no video in it); offline reload resumes. Make the clips with ffmpeg (see the handoff note), serve the repo, then:
//   node tools/review/dionysia_journey.mjs http://127.0.0.1:8390/ DIR-WITH-harbour-reel.webm-AND-test-card.webm OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", IN = process.argv[3], OUT = process.argv[4] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=dionysia&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const vt = (page) => page.evaluate(() => Math.round(window.DIONYSIA.video.currentTime * 10) / 10);

async function run(vp, tag) {
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/dionysia/", { waitUntil: "load" });
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase("prometheus-dionysia"); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  // the projector: open two clips
  step(tag + ": room object 2 (the projector)", await room(page, 2));
  await page.waitForSelector("#dy-add");
  step(tag + ": arrived", { hash: await page.evaluate(() => location.hash), focus: await page.evaluate(() => document.activeElement && document.activeElement.id), roomLink: await page.locator(".dy-room").count() });
  const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#dy-add")]);
  await fc.setFiles([IN + "/harbour-reel.webm", IN + "/test-card.webm"]);
  await page.waitForFunction(() => window.DIONYSIA.clips().length === 2 && window.DIONYSIA.clips().every((c) => c.duration), null, { timeout: 30000 });
  await page.click('.tab[data-tab="program"]');
  const items0 = await page.locator(".dy-item .dy-titleinput").evaluateAll((x) => x.map((i) => i.value));
  // reorder: the test card first; a note on the reel
  await page.locator(".dy-item", { has: page.locator('input[value="test card"]') }).locator('button[aria-label$=" up"]').click();
  const reel = page.locator(".dy-item", { has: page.locator('input[value="harbour reel"]') });
  await reel.locator(".dy-noteinput").fill("Watch the second half for the light on the water.");
  await reel.locator(".dy-noteinput").blur();
  step(tag + ": program", { before: items0, after: await page.locator(".dy-item .dy-titleinput").evaluateAll((x) => x.map((i) => i.value)), posters: await page.locator(".dy-thumb[style*='data:image']").count() });
  await page.screenshot({ path: `${OUT}/${tag}-1-program.png` });
  // play the reel, seek to 21 s, pause
  await reel.locator(".dy-acts .btn").first().click();
  await page.waitForFunction(() => !window.DIONYSIA.video.paused, null, { timeout: 10000 });
  await page.evaluate(() => { const v = window.DIONYSIA.video; v.currentTime = 21; });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.DIONYSIA.video.pause());
  const left = await vt(page);
  step(tag + ": played, sought, paused", { title: await page.locator(".dy-title").innerText(), note: await page.locator(".dy-note").innerText(), at: left, next: await page.locator(".dy-next").innerText() });
  await page.screenshot({ path: `${OUT}/${tag}-2-screen.png` });
  // reload: the same clip at the same moment
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.DIONYSIA.now && window.DIONYSIA.video.readyState >= 1, null, { timeout: 10000 });
  step(tag + ": reload", { title: await page.locator(".dy-title").innerText(), at: await vt(page), resumed: await page.locator(".dy-resume").innerText() });
  // leave for the town, come back through the silver screen
  await page.goto(BASE, { waitUntil: "load" });
  step(tag + ": room object 1 (the silver screen)", await room(page, 1));
  await page.waitForFunction(() => window.DIONYSIA && window.DIONYSIA.now && window.DIONYSIA.video.readyState >= 1, null, { timeout: 10000 });
  step(tag + ": back through the room", { title: await page.locator(".dy-title").innerText(), at: await vt(page) });
  // from the beginning
  await page.click("#dy-restart");
  step(tag + ": start from the beginning", { at: await vt(page) });
  // the end of the reel starts the next clip (the test card is first, so the reel is last: move it up first)
  await page.click('.tab[data-tab="program"]');
  await page.locator(".dy-item", { has: page.locator('input[value="harbour reel"]') }).locator('button[aria-label$=" up"]').click();
  await page.click('.tab[data-tab="screen"]');
  await page.evaluate(() => { const v = window.DIONYSIA.video; v.currentTime = v.duration - 0.6; return v.play(); });
  await page.waitForFunction(() => window.DIONYSIA.now && document.querySelector(".dy-title").textContent === "test card", null, { timeout: 15000 });
  await page.waitForTimeout(500);
  step(tag + ": the end starts the next", { now: await page.locator(".dy-title").innerText(), playing: await page.evaluate(() => !window.DIONYSIA.video.paused), reelWatched: await page.evaluate(() => { const c = window.DIONYSIA.clips().find((x) => x.title === "harbour reel"); return window.DIONYSIA.heads()[c.id] >= c.duration - 5; }) });
  await page.evaluate(() => window.DIONYSIA.video.pause());
  // remove with undo
  await page.click('.tab[data-tab="program"]');
  await page.locator(".dy-item").last().locator("button", { hasText: "Remove" }).click();
  const n1 = await page.locator(".dy-item").count();
  await page.click(".dy-undo button");
  step(tag + ": remove and undo", { n1, n2: await page.locator(".dy-item").count(), blobs: await page.evaluate(() => new Promise((r) => { const q = indexedDB.open("prometheus-dionysia"); q.onsuccess = () => { const t = q.result.transaction("clips").objectStore("clips").count(); t.onsuccess = () => r(t.result); }; })) });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#dy-export")]);
  const file = OUT + `/${tag}-program.json`; await dl.saveAs(file);
  const raw = readFileSync(file, "utf8"), exp = JSON.parse(raw);
  step(tag + ": export", { schema: exp.schema, clips: exp.clips.length, notes: exp.clips.filter((c) => c.note).length, bytes: raw.length, noVideo: !/data:|blob:/.test(raw) });
  // offline: the page and the clip in this browser
  await page.click('.tab[data-tab="screen"]');
  await page.evaluate(() => { const v = window.DIONYSIA.video; v.currentTime = 9; v.pause(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  await page.waitForFunction(() => window.DIONYSIA && window.DIONYSIA.now && window.DIONYSIA.video.readyState >= 1, null, { timeout: 10000 }).catch(() => {});
  step(tag + ": offline", { title: await page.locator(".dy-title").innerText().catch(() => ""), at: await vt(page).catch(() => null) });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

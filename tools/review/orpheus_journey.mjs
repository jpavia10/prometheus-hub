// Browser walk of Orpheus's first workflow (V4.2): from the harp terrace's lute (#open) open three synthetic tracks (an MP3 with
// ID3 tags, an OGG named "Artist - Title", an M4A); arrange the queue (move, play next); choose a track, play, seek, pause; reload
// and the harp (#play) brings back the selected track at its moment; next and previous; the end of a track plays the next;
// repeat; remove with undo; the shared media focus is taken while playing; export (no audio); offline reload.
// Make the tones with ffmpeg (handoff note), serve the repo, then: node tools/review/orpheus_journey.mjs BASE IN-DIR OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", IN = process.argv[3], OUT = process.argv[4] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=orpheus&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const at = (page) => page.evaluate(() => Math.round(window.ORPHEUS.audio.currentTime * 10) / 10);
const now = (page) => page.evaluate(() => { const c = window.ORPHEUS.tracks().find((t) => t.id === window.ORPHEUS.cur); return c ? c.title : null; });
const titles = (page) => page.locator("#or-queue .or-tt b").allInnerTexts();

async function run(vp, tag) {
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/orpheus/", { waitUntil: "load" });
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase("prometheus-orpheus"); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  step(tag + ": room object 2 (the lute)", await room(page, 2));
  await page.waitForSelector("#or-add");
  step(tag + ": arrived", { hash: await page.evaluate(() => location.hash), focus: await page.evaluate(() => document.activeElement && document.activeElement.id), roomLink: await page.locator(".or-room").count() });
  const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#or-add")]);
  await fc.setFiles([IN + "/01 - morning.mp3", IN + "/Low Bell - Evening Tone.ogg", IN + "/night-tone.m4a"]);
  await page.waitForFunction(() => window.ORPHEUS.tracks().length === 3 && window.ORPHEUS.tracks().every((t) => t.duration), null, { timeout: 30000 });
  const t0 = await page.evaluate(() => window.ORPHEUS.order().map((id) => { const t = window.ORPHEUS.tracks().find((x) => x.id === id); return `${t.artist ? t.artist + " · " : ""}${t.title}`; }));
  // arrange: night tone up one; choose Morning Tone; put Evening Tone next
  await page.locator("#or-queue .or-row", { hasText: "night-tone" }).locator('button[aria-label$=" up"]').click();
  await page.locator("#or-queue .or-row", { hasText: "Morning Tone" }).locator(".or-pick").click();
  await page.waitForFunction(() => !window.ORPHEUS.audio.paused, null, { timeout: 10000 });
  await page.locator("#or-queue .or-row", { hasText: "Evening Tone" }).locator('button[aria-label^="Play"]').click();
  step(tag + ": queue", { opened: t0, arranged: await titles(page), playing: await now(page), lease: await page.evaluate(() => window.ORPHEUS.lease) });
  await page.screenshot({ path: `${OUT}/${tag}-1-queue.png` });
  // seek and pause
  await page.evaluate(() => { window.ORPHEUS.audio.currentTime = 14.2; });
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.ORPHEUS.audio.pause());
  const left = await at(page);
  // reload, then come back through the harp
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.ORPHEUS.cur && window.ORPHEUS.audio.readyState >= 1, null, { timeout: 10000 });
  const r1 = { track: await now(page), at: await at(page), note: await page.locator(".or-resume").innerText() };
  await page.goto(BASE, { waitUntil: "load" });
  step(tag + ": room object 1 (the harp)", await room(page, 1));
  await page.waitForFunction(() => window.ORPHEUS && window.ORPHEUS.cur && window.ORPHEUS.audio.readyState >= 1, null, { timeout: 10000 });
  step(tag + ": the selected track comes back", { left, reload: r1, viaHarp: { track: await now(page), at: await at(page), focus: await page.evaluate(() => document.activeElement && document.activeElement.id) } });
  await page.screenshot({ path: `${OUT}/${tag}-2-listening.png` });
  // next / previous, then the end of a track plays the one after it
  await page.click("#or-playbtn"); await page.waitForTimeout(300);
  await page.click('button[aria-label="Next track"]'); await page.waitForTimeout(500);
  const afterNext = await now(page);
  await page.click('button[aria-label="Previous track"]'); await page.waitForTimeout(500);
  const afterPrev = await now(page);
  await page.evaluate(() => { const a = window.ORPHEUS.audio; a.currentTime = a.duration - 0.5; return a.play(); });
  await page.waitForFunction((t) => { const c = window.ORPHEUS.tracks().find((x) => x.id === window.ORPHEUS.cur); return c && c.title !== t; }, afterPrev, { timeout: 10000 });
  step(tag + ": next, previous, end plays the next", { afterNext, afterPrev, afterEnd: await now(page), upNext: await page.locator(".or-upnext li").allInnerTexts() });
  // repeat this track
  await page.click("#or-repeat"); await page.click("#or-repeat");
  const rep = await page.locator("#or-repeat").innerText();
  const before = await now(page);
  await page.evaluate(() => { const a = window.ORPHEUS.audio; a.currentTime = a.duration - 0.4; return a.play(); });
  await page.waitForTimeout(1500);
  step(tag + ": repeat this track", { rep, before, after: await now(page), at: await at(page) });
  await page.click("#or-repeat");
  await page.evaluate(() => window.ORPHEUS.audio.pause());
  // remove and undo
  await page.click('.tab[data-tab="queue"]');
  const n0 = await page.locator("#or-queue .or-row").count();
  await page.locator("#or-queue .or-row").last().locator('button[aria-label^="Remove"]').click();
  const n1 = await page.locator("#or-queue .or-row").count();
  await page.click(".or-undo button");
  step(tag + ": remove and undo", { n0, n1, n2: await page.locator("#or-queue .or-row").count(), order: await titles(page) });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#or-export")]);
  const file = OUT + `/${tag}-queue.json`; await dl.saveAs(file);
  const raw = readFileSync(file, "utf8"), exp = JSON.parse(raw);
  step(tag + ": export", { schema: exp.schema, tracks: exp.tracks.length, selected: !!exp.selected, bytes: raw.length, noAudio: !/data:|blob:/.test(raw) });
  // offline
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  await page.waitForFunction(() => window.ORPHEUS && window.ORPHEUS.cur && window.ORPHEUS.audio.readyState >= 1, null, { timeout: 10000 }).catch(() => {});
  step(tag + ": offline", { track: await now(page).catch(() => null), tracks: await page.evaluate(() => window.ORPHEUS.tracks().length).catch(() => 0) });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

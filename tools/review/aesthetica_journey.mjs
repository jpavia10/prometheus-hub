// Browser walk of Aesthetica's first workflow (V4.2): from the tessera workshop's pigment study (#open) add four synthetic pictures
// to the collection (an SVG is refused); name the exhibition; give a work its wall label; hang three in an order, move one;
// walk it full screen (keys, swipe on the phone, the label toggles, Esc); reload: the order and "Continue the walk at …" are
// kept; the peacock (#walk) reopens the walk at the same work; a second exhibition; take down with undo; export (no pictures);
// offline reload. Make the pictures with ffmpeg (handoff note), serve the repo, then: node tools/review/aesthetica_journey.mjs BASE IN OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", IN = process.argv[3], OUT = process.argv[4] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=aesthetica&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const seq = (page) => page.evaluate(() => { const r = window.AESTHETICA.current(); return r.works.map((id) => window.AESTHETICA.works().find((w) => w.id === id).title); });
const wallNow = (page) => page.evaluate(() => ({ open: !document.querySelector(".ae-wall").hidden, title: (document.querySelector(".ae-plaque b") || {}).textContent, count: document.querySelector(".ae-count").textContent, loaded: document.querySelector(".ae-pic").naturalWidth > 0 }));

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/aesthetica/", { waitUntil: "load" });
  await page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase("prometheus-aesthetica"); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  step(tag + ": room object 2 (the pigment study)", await room(page, 2));
  await page.waitForSelector("#ae-addc");
  step(tag + ": arrived", { hash: await page.evaluate(() => location.hash), focus: await page.evaluate(() => document.activeElement && document.activeElement.id), roomLink: await page.locator(".ae-room").count() });
  const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#ae-addc")]);
  await fc.setFiles(["harbour dusk.jpg", "shell-study.png", "weave_pattern.webp", "card.png", "bad.svg"].map((f) => IN + "/" + f));
  await page.waitForFunction(() => window.AESTHETICA.works().length === 4, null, { timeout: 20000 });
  await page.waitForTimeout(300);
  const refused = await page.locator(".toast").allInnerTexts().catch(() => []);
  // a wall label for the harbour
  const harbour = page.locator(".ae-work", { hasText: "harbour dusk" });
  await harbour.locator(".ae-labelbox summary").click();
  await harbour.locator('input[name="maker"]').fill("A. Painter");
  await harbour.locator('input[name="year"]').fill("2024");
  await harbour.locator('textarea[name="caption"]').fill("The light leaves the water last.");
  await harbour.locator('button[type="submit"]').click();
  step(tag + ": collection", { works: await page.evaluate(() => window.AESTHETICA.works().map((w) => w.title)), refusedSvg: refused.some((t) => /SVG/.test(t)), label: await page.evaluate(() => { const w = window.AESTHETICA.works().find((x) => x.title === "harbour dusk"); return [w.maker, w.year, w.caption]; }) });
  // name the exhibition, hang three from the collection, move one
  await page.click('.tab[data-tab="sequence"]');
  await page.fill("#ae-title", "Water and Pattern"); await page.locator("#ae-title").blur();
  await page.locator(".ae-from summary").click();
  for (const t of ["shell-study", "harbour dusk", "weave pattern"]) await page.locator(".ae-tile", { hasText: t }).click();
  const before = await seq(page);
  await page.locator(".ae-item", { hasText: "harbour dusk" }).locator('button[aria-label$=" earlier"]').click();
  step(tag + ": sequenced", { title: await page.evaluate(() => window.AESTHETICA.current().title), before, after: await seq(page) });
  await page.screenshot({ path: `${OUT}/${tag}-1-sequence.png` });
  // the walk
  await page.click("#ae-walk");
  await page.waitForFunction(() => document.querySelector(".ae-pic").naturalWidth > 0, null, { timeout: 10000 });
  const w0 = await wallNow(page);
  if (tag === "phone") { const b = await page.locator(".ae-wall").boundingBox(); await page.touchscreen.tap(b.width / 2, b.height / 2); await page.mouse.move(b.width * 0.8, b.height * 0.4); await page.evaluate(() => { const el = document.querySelector(".ae-wall"); const ev = (t, x) => el.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: 300, pointerType: "touch", bubbles: true })); ev("pointerdown", 320); ev("pointerup", 120); }); }
  else await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  const w1 = await wallNow(page);
  await page.keyboard.press("i");
  const labelHidden = await page.evaluate(() => document.querySelector(".ae-wall").classList.contains("no-label"));
  await page.keyboard.press("i");
  await page.screenshot({ path: `${OUT}/${tag}-2-walk.png` });
  await page.keyboard.press("Escape");
  step(tag + ": walked", { first: w0, second: w1, labelHidden, closed: await page.evaluate(() => document.querySelector(".ae-wall").hidden), focus: await page.evaluate(() => document.activeElement && document.activeElement.id) });
  // reload: the order and where the walk stopped
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#ae-walk");
  step(tag + ": reload", { order: await seq(page), button: await page.locator("#ae-walk").innerText() });
  // the peacock reopens the walk at the same work
  await page.goto(BASE, { waitUntil: "load" });
  step(tag + ": room object 1 (the peacock)", await room(page, 1));
  await page.waitForFunction(() => document.querySelector(".ae-pic") && document.querySelector(".ae-pic").naturalWidth > 0, null, { timeout: 10000 });
  step(tag + ": the walk reopens", await wallNow(page));
  await page.keyboard.press("End"); await page.waitForTimeout(300);
  const end = await wallNow(page);
  await page.keyboard.press("Escape");
  // a second exhibition, then back to the first
  await page.click("#ae-new"); await page.fill("#ae-title", "Cards"); await page.locator("#ae-title").blur();
  await page.locator(".ae-from summary").click(); await page.locator(".ae-tile", { hasText: "card" }).click();
  await page.selectOption(".ae-select", { label: "Water and Pattern" });
  step(tag + ": two exhibitions", { end, rooms: await page.evaluate(() => window.AESTHETICA.rooms().map((r) => `${r.title}: ${r.works.length}`)), current: await page.evaluate(() => window.AESTHETICA.current().title) });
  // take down with undo
  await page.locator(".ae-item").first().locator("button", { hasText: "Take down" }).click();
  const n1 = (await seq(page)).length;
  await page.click(".ae-undo button");
  step(tag + ": take down and undo", { n1, back: await seq(page) });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#ae-export")]);
  const file = OUT + `/${tag}-exhibitions.json`; await dl.saveAs(file);
  const raw = readFileSync(file, "utf8"), exp = JSON.parse(raw);
  step(tag + ": export", { schema: exp.schema, works: exp.works.length, rooms: exp.rooms.length, bytes: raw.length, noPictures: !/data:|blob:/.test(raw) });
  // offline
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.goto(BASE + "pillars/aesthetica/#walk", { waitUntil: "load" }).catch((e) => step(tag + ": offline load error", String(e)));
  await page.waitForFunction(() => document.querySelector(".ae-pic") && document.querySelector(".ae-pic").naturalWidth > 0, null, { timeout: 10000 }).catch(() => {});
  step(tag + ": offline", await wallNow(page).catch(() => null));
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

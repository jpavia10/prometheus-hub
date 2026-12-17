// Browser walk of Elysium's first workflow (V4.2): from the still garden's garden (#views) choose a view and its motion; from the
// water (#sound) let the sound in with a mix and change a layer; keep the place; "Just the view" hides everything and a key brings
// it back; the lamp (#rest) arrives quiet, a reload stays quiet, the first tap lets the sound back in and the next brings the
// controls; a kept place restores its view and mix; forget with undo; reduced motion starts still; offline reload; no numbers.
// Serve the repo, then: node tools/review/elysium_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
/* the painting's mean brightness and its detail (spread of brightness): a flat colour has none */
const lit = (page) => page.evaluate(() => { const c = document.querySelector(".el-canvas"), o = document.createElement("canvas"); o.width = 64; o.height = 64; const g = o.getContext("2d"); g.drawImage(c, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, v = []; for (let i = 0; i < d.length; i += 4) v.push((d[i] + d[i + 1] + d[i + 2]) / 3); const m = v.reduce((a, b) => a + b, 0) / v.length; return { mean: Math.round(m), detail: Math.round(Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)) }; });
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=elysium&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };

async function run(vp, tag) {
  const browser = await chromium.launch({ args: ["--autoplay-policy=user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/elysium/", { waitUntil: "load" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  // the garden: choose a view and its motion
  step(tag + ": room object 3 (the garden)", await room(page, 3));
  await page.waitForSelector('.el-view[data-view="aether"]');
  step(tag + ": first motion", { motion: await page.evaluate(() => window.ELYSIUM.prefs.motion), roomLink: await page.locator(".el-room").count() });
  await page.click('.el-view[data-view="aether"]');
  await page.evaluate(() => window.ELYSIUM.view.ready);
  await page.click('[data-motion="drift"]');
  await page.uncheck('input[data-k="mist"]');
  await page.locator(".el-framebox").scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
  step(tag + ": view chosen", { view: await page.evaluate(() => window.ELYSIUM.prefs.view), caption: await page.locator(".el-caption").innerText(), webgl: await page.evaluate(() => window.ELYSIUM.view.webgl), brightness: await lit(page), motion: await page.evaluate(() => window.ELYSIUM.prefs.motion) });
  await page.locator(".el-framebox").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/${tag}-1-view.png` });
  // the water: the sound
  step(tag + ": room object 2 (the water)", await room(page, 2));
  await page.waitForSelector("#el-play");
  const before = await page.evaluate(() => window.ELYSIUM.sound.playing);
  await page.click('[data-mix="water"]');
  await page.waitForFunction(() => window.ELYSIUM.sound.layers.length >= 3, null, { timeout: 15000 });
  await page.focus("#el-l-river"); for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  step(tag + ": sound", { before, after: await page.evaluate(() => window.ELYSIUM.sound), button: await page.locator("#el-play").innerText(), mix: await page.evaluate(() => window.ELYSIUM.prefs.mix), river: await page.inputValue("#el-l-river") });
  await page.screenshot({ path: `${OUT}/${tag}-2-sound.png` });
  // keep the place
  await page.click('.tab[data-tab="views"]');
  await page.fill(".el-name", "Morning water");
  await page.click("#el-keep");
  step(tag + ": kept", await page.locator(".el-chip").allInnerTexts());
  // just the view, then a key
  await page.click("#el-quiet");
  await page.waitForTimeout(600);
  const q = await page.evaluate(() => { const c = document.querySelector(".el-canvas").getBoundingClientRect(), top = document.elementFromPoint(8, 8), mid = document.elementFromPoint(innerWidth / 2, innerHeight - 20); return { quiet: document.body.classList.contains("el-quiet"), full: Math.round(c.width) === innerWidth && Math.round(c.height) === innerHeight, top: top && top.className, bottom: mid && mid.className, hint: document.querySelector(".el-hint").textContent }; });
  q.painting = await lit(page);
  await page.screenshot({ path: `${OUT}/${tag}-3-quiet.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  step(tag + ": just the view, then Escape", { ...q, after: await page.evaluate(() => ({ quiet: document.body.classList.contains("el-quiet"), focus: document.activeElement && document.activeElement.id, playing: window.ELYSIUM.sound.playing })) });
  // the lamp: arrive quiet; reload stays quiet; first tap: the sound; second tap: the controls
  step(tag + ": room object 1 (the lamp)", await room(page, 1));
  await page.waitForTimeout(700);
  const a1 = await page.evaluate(() => ({ quiet: document.body.classList.contains("el-quiet"), playing: window.ELYSIUM.sound.playing, hint: document.querySelector(".el-hint").textContent }));
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(800);
  const a2 = await page.evaluate(() => ({ quiet: document.body.classList.contains("el-quiet"), view: window.ELYSIUM.prefs.view }));
  await page.mouse.click(vp.width / 2, vp.height / 2);
  await page.waitForFunction(() => window.ELYSIUM.sound.playing, null, { timeout: 15000 });
  const a3 = await page.evaluate(() => ({ quiet: document.body.classList.contains("el-quiet"), playing: window.ELYSIUM.sound.playing }));
  await page.waitForTimeout(600);
  await page.mouse.click(vp.width / 2, vp.height / 2);
  await page.waitForTimeout(200);
  step(tag + ": lamp, reload, tap, tap", { arrived: a1, reloaded: a2, firstTap: a3, secondTap: await page.evaluate(() => ({ quiet: document.body.classList.contains("el-quiet"), playing: window.ELYSIUM.sound.playing })) });
  // a kept place restores its view and mix
  await page.click('.el-view[data-view="hearth"]'); await page.click('[data-mix]:not([data-mix="water"])', { trial: true }).catch(() => {});
  await page.click('.tab[data-tab="sound"]'); await page.click('[data-mix="rain"]'); await page.click('.tab[data-tab="views"]');
  const mid = await page.evaluate(() => ({ view: window.ELYSIUM.prefs.view, mix: window.ELYSIUM.prefs.mix }));
  await page.locator(".el-chip .btn", { hasText: "Morning water" }).click();
  step(tag + ": kept place restores", { before: mid, after: await page.evaluate(() => ({ view: window.ELYSIUM.prefs.view, mix: window.ELYSIUM.prefs.mix, river: window.ELYSIUM.prefs.layers.river })) });
  await page.locator(".el-chip .el-x").first().click();
  const gone = await page.locator(".el-chip").count();
  await page.click(".el-undo button");
  step(tag + ": forget and undo", { gone, back: await page.locator(".el-chip").count() });
  // stop the sound; no numbers anywhere in the signature's readouts
  await page.click('.tab[data-tab="sound"]'); await page.click("#el-play");
  step(tag + ": sound off", { playing: await page.evaluate(() => window.ELYSIUM.sound.playing), wanted: await page.evaluate(() => window.ELYSIUM.prefs.sound), reads: await page.evaluate(() => [...document.querySelectorAll(".pk-stage-reads *")].map((x) => x.textContent).filter(Boolean).slice(0, 6)) });
  // offline
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  await page.click('.tab[data-tab="views"]'); await page.locator(".el-framebox").scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
  step(tag + ": offline", { tabs: await page.locator(".tab").count(), view: await page.evaluate(() => window.ELYSIUM && window.ELYSIUM.prefs.view), brightness: await lit(page) });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

// Browser walk of Archimedes's first workflow (V4.2): from the lifting mill's screw (#screw) read the flow, record a trial, raise
// the screw with the keyboard, record again; reload (the bench keeps the setting and the pair); the outflow (#trials) compares the
// two (curves overlaid, the changed setting, the flow difference); reset with undo; the balance (#balance): drag the pivot and the
// effort on the beam, read the torque and the effort that balances it, record two and compare; set a model back to a trial; remove
// with undo; export; offline reload. Serve the repo, then: node tools/review/archimedes_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const meas = (page, k) => page.locator(`#app section:not([hidden]) dd[data-m="${k}"]`).innerText();

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/archimedes/", { waitUntil: "load" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  // the screw
  await page.goto(BASE + "city-atlas/interiors/?room=archimedes&object=1", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": room object 1 (the screw)", await page.getAttribute("#open", "href"));
  await page.click("#open");
  await page.waitForSelector("#ar-screw-angle");
  const f30 = await meas(page, "Flow");
  step(tag + ": arrived", { hash: await page.evaluate(() => location.hash), flow: f30, roomLink: await page.locator(".ar-room").count() });
  await page.fill("#ar-screw .ar-name", "Thirty degrees");
  await page.click("#ar-record-screw");
  await page.focus("#ar-screw-angle");
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
  const f40 = await meas(page, "Flow");
  step(tag + ": raised by keyboard", { angle: await page.inputValue("#ar-screw-angle"), flow: f40 });
  await page.locator(".ar-viewbox:visible").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/${tag}-1-screw.png` });
  await page.fill("#ar-screw .ar-name", "Forty degrees");
  await page.click("#ar-record-screw");
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#ar-screw-angle");
  step(tag + ": reload keeps the bench", { angle: await page.inputValue("#ar-screw-angle"), picks: await page.evaluate(() => window.ARCHIMEDES.bench().picks.length) });
  // the outflow: compare
  await page.goto(BASE + "city-atlas/interiors/?room=archimedes&object=2", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": room object 2 (the outflow)", await page.getAttribute("#open", "href"));
  await page.click("#open");
  await page.waitForSelector("#ar-compare .ar-table");
  step(tag + ": compared", {
    title: await page.locator("#ar-compare .ar-h").innerText(),
    curves: await page.locator("#ar-compare polyline").count(),
    changed: await page.locator("#ar-compare tr.changed th").allInnerTexts(),
    flow: await page.locator("#ar-compare tbody tr", { hasText: "Flow" }).innerText(),
  });
  await page.locator("#ar-compare").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/${tag}-2-compare.png` });
  // reset the screw, undo, reset
  await page.click('.tab[data-tab="screw"]');
  await page.click("#ar-reset-screw");
  const afterReset = await page.inputValue("#ar-screw-angle");
  await page.click(".ar-undo button");
  const afterUndo = await page.inputValue("#ar-screw-angle");
  await page.click("#ar-reset-screw");
  step(tag + ": reset, undo, reset", { afterReset, afterUndo, now: await page.inputValue("#ar-screw-angle") });
  // the balance: drag the pivot and the effort on the beam
  await page.goto(BASE + "city-atlas/interiors/?room=archimedes&object=3", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": room object 3 (the balance)", await page.getAttribute("#open", "href"));
  await page.click("#open");
  await page.waitForSelector("#ar-lever-pivot");
  const before = { tips: await meas(page, "Which way it tips"), need: await meas(page, "Effort that would balance it") };
  await page.fill("#ar-lever .ar-name", "Pivot at 0.8 m");
  await page.click("#ar-record-lever");
  const cv = page.locator("#ar-lever canvas"); await cv.evaluate((e) => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(700);
  const box = await cv.boundingBox(), X = (m) => box.x + box.width * (0.08 + 0.84 * m / 2), Y = box.y + box.height * 0.46;
  step(tag + ": the beam is under the pointer", await page.evaluate(([x, y]) => document.elementFromPoint(x, y).tagName, [X(0.8), Y]));
  const drag = async (from, to) => { await page.mouse.move(X(from), Y); await page.mouse.down(); await page.mouse.move(X(to), Y, { steps: 6 }); await page.mouse.up(); };
  await drag(0.8, 0.6);
  const pv = await page.inputValue("#ar-lever-pivot");
  await page.waitForTimeout(200);
  const after = { pivot: pv, tips: await meas(page, "Which way it tips"), torque: await meas(page, "Torque at level"), need: await meas(page, "Effort that would balance it") };
  step(tag + ": drag the pivot", { before, after });
  await page.waitForTimeout(tag === "phone" ? 100 : 3200);
  await page.screenshot({ path: `${OUT}/${tag}-3-balance.png` });
  await page.fill("#ar-lever .ar-name", "Pivot at 0.6 m");
  await page.click("#ar-record-lever");
  await page.click('.tab[data-tab="trials"]');
  await page.waitForSelector("#ar-compare .ar-table");
  step(tag + ": balance compared", { title: await page.locator("#ar-compare .ar-h").innerText(), changed: await page.locator("#ar-compare tr.changed th").allInnerTexts(), torque: await page.locator("#ar-compare tbody tr", { hasText: "Torque" }).innerText() });
  // set the screw back to "Forty degrees"
  await page.locator(".ar-trial", { hasText: "Forty degrees" }).locator("button", { hasText: "Set the model to this" }).click();
  step(tag + ": set the model to a trial", { tab: await page.evaluate(() => location.hash), angle: await page.inputValue("#ar-screw-angle") });
  // remove and undo
  await page.click('.tab[data-tab="trials"]');
  const n0 = await page.locator(".ar-trial").count();
  await page.locator(".ar-trial").first().locator("button", { hasText: "Remove" }).click();
  const n1 = await page.locator(".ar-trial").count();
  await page.locator(".ar-undo button").last().click();
  step(tag + ": remove and undo", { n0, n1, n2: await page.locator(".ar-trial").count() });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#ar-export")]);
  const file = OUT + `/${tag}-trials.json`; await dl.saveAs(file);
  const exp = JSON.parse(readFileSync(file, "utf8"));
  step(tag + ": export", { schema: exp.schema, trials: exp.trials.length, models: [...new Set(exp.trials.map((t) => t.model))] });
  // offline
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  step(tag + ": offline", { tabs: await page.locator(".tab").count(), trials: await page.locator(".ar-trial").count() });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

// Browser walk of Demeter's first workflow (V4.2): from the hillside nursery's herb bed (#bed) add a bed; from the potting bench
// (#plant) record a planting with days to harvest; from the water course (#care) log a feed for that planting and water the bed;
// the bed shows what grows, when it was last watered and fed, the ready date and its dated history; "Watered today"; harvest with
// undo; remove an entry with undo; reload on the bed; export; offline. Serve the repo, then:
//   node tools/review/demeter_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=demeter&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const facts = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".de-facts dt")].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/demeter/", { waitUntil: "load" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  step(tag + ": room object 1 (the herb bed)", await room(page, 1));
  await page.waitForSelector("#de-addbed");
  await page.fill('input[name="name"]', "Herb bed"); await page.fill('input[name="place"]', "By the kitchen door"); await page.selectOption('select[name="light"]', "full");
  await page.click("#de-addbed");
  await page.waitForSelector(".de-bed");
  step(tag + ": bed added", { name: await page.locator(".de-name").innerText(), hash: await page.evaluate(() => location.hash.slice(0, 5)) });
  // the potting bench: a planting ten days ago, 60 days to harvest
  step(tag + ": room object 3 (the potting bench)", await room(page, 3));
  await page.waitForSelector("#de-plantform");
  await page.fill('#de-plantform input[name="plant"]', "Basil"); await page.fill('#de-plantform input[name="variety"]', "Genovese");
  await page.selectOption('#de-plantform select[name="method"]', "seedling"); await page.fill('#de-plantform input[name="date"]', day(-10));
  await page.fill('#de-plantform input[name="count"]', "6"); await page.fill('#de-plantform input[name="days"]', "60");
  await page.click("#de-plantsave");
  await page.waitForSelector(".de-bed");
  // the water course: feed the basil three days ago, water the bed two days ago
  step(tag + ": room object 2 (the water course)", await room(page, 2));
  await page.waitForSelector("#de-careform");
  await page.selectOption('#de-careform select[name="planting"]', { label: "Basil · Genovese" }); await page.selectOption('#de-careform select[name="type"]', "feed");
  await page.fill('#de-careform input[name="date"]', day(-3)); await page.fill('#de-careform input[name="amount"]', "1 can"); await page.click("#de-caresave");
  await page.waitForSelector(".de-bed");
  await page.click("#de-carebtn");
  await page.selectOption('#de-careform select[name="type"]', "water"); await page.fill('#de-careform input[name="date"]', day(-2)); await page.click("#de-caresave");
  await page.waitForSelector(".de-bed");
  step(tag + ": the bed", { facts: await facts(page), growing: await page.locator(".de-pl").allInnerTexts().then((x) => x.map((t) => t.split("\n").slice(0, 3).join(" | "))), history: await page.locator(".de-ev .de-evmain b").allInnerTexts() });
  await page.screenshot({ path: `${OUT}/${tag}-1-bed.png` });
  // watered today, then harvest with undo
  await page.locator(".de-bhead button", { hasText: "Watered today" }).click();
  const w = (await facts(page))["Last watered"];
  await page.locator(".de-pl button", { hasText: "Harvested" }).click();
  const growingAfter = await page.locator(".de-pl").count();
  await page.click(".de-undo button");
  step(tag + ": watered today, harvest and undo", { lastWatered: w, growingAfterHarvest: growingAfter, growingAfterUndo: await page.locator(".de-pl").count() });
  // remove an entry with undo; reload on the bed
  await page.locator(".de-ev").first().locator("button").click();
  const n1 = await page.locator(".de-ev").count();
  await page.click(".de-undo button");
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector(".de-bed");
  step(tag + ": remove and undo, reload", { n1, n2: await page.locator(".de-ev").count(), name: await page.locator(".de-name").innerText() });
  await page.screenshot({ path: `${OUT}/${tag}-2-history.png` });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#de-export")]);
  const file = OUT + `/${tag}-garden.json`; await dl.saveAs(file);
  const exp = JSON.parse(readFileSync(file, "utf8"));
  step(tag + ": export", { schema: exp.schema, beds: exp.beds.length, plantings: exp.plantings.length, care: exp.care.length });
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  step(tag + ": offline", { bed: await page.locator(".de-name").innerText().catch(() => "missing") });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

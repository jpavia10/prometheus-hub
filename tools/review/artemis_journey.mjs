// Browser walk of Artemis's first workflow (V4.2): from the stable courtyard's dog (#companions) add two companions and choose one;
// from the grooming station (#care) record a weighing, a vaccine with its next date and a walk; the stable door (#timeline) shows
// the chosen companion's private timeline by month with age, weight change and what is due; switch companions; remove with undo;
// reload keeps the choice; nothing reaches another pillar; export asks first; offline. Serve the repo, then:
//   node tools/review/artemis_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=artemis&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const facts = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".at-facts dt")].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/artemis/", { waitUntil: "load" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  step(tag + ": room object 1 (the courtyard dog)", await room(page, 1));
  for (const [name, kind, breed, born] of [["Fern", "dog", "Spaniel", "2021-04-12"], ["Moss", "cat", "Tabby", "2018"]]) {
    await page.click('.tab[data-tab="companions"]'); await page.click("#at-add");
    await page.fill('input[name="name"]', name); await page.selectOption('select[name="kind"]', kind); await page.fill('input[name="breed"]', breed); await page.fill('input[name="born"]', born);
    await page.click("#at-save"); await page.waitForSelector(".at-head");
  }
  await page.click('.tab[data-tab="companions"]');
  await page.locator(".at-card", { hasText: "Fern" }).click();
  step(tag + ": two added, Fern chosen", { name: await page.locator(".at-name").innerText(), private: await page.locator(".at-private").count() });
  // the grooming station: a weighing two months ago, another today, a vaccine with its next date, a walk
  step(tag + ": room object 3 (the grooming station)", await room(page, 3));
  await page.waitForSelector("#at-careform");
  const rec = async (type, date, o = {}) => { await page.click('.tab[data-tab="care"]'); await page.selectOption('#at-careform select[name="type"]', type); await page.fill('#at-careform input[name="date"]', date); for (const [k, v] of Object.entries(o)) await page.fill(`#at-careform [name="${k}"]`, v); await page.click("#at-caresave"); await page.waitForSelector(".at-head"); };
  await rec("weight", day(-60), { weight: "17.2" });
  await rec("vaccine", day(-20), { detail: "Rabies booster", due: day(345) });
  await rec("weight", day(-1), { weight: "18.4" });
  await rec("walk", day(0), { detail: "River path, 40 minutes" });
  step(tag + ": Fern's timeline", { facts: await facts(page), dues: await page.locator(".at-dues li").allInnerTexts(), months: await page.locator(".at-month h4").allInnerTexts(), first: await page.locator(".at-ev .at-evmain b").first().innerText() });
  await page.screenshot({ path: `${OUT}/${tag}-1-timeline.png` });
  // the stable door: the timeline again; switch to Moss and back
  step(tag + ": room object 2 (the stable door)", await room(page, 2));
  await page.waitForSelector(".at-head");
  const fernAgain = await page.locator(".at-name").innerText();
  await page.selectOption("#at-switch", { label: "Moss" });
  const moss = { name: await page.locator(".at-name").innerText(), empty: await page.locator(".at-tl .fine").innerText().catch(() => "") };
  await page.reload({ waitUntil: "load" }); await page.waitForSelector(".at-head");
  const kept = await page.locator(".at-name").innerText();
  await page.selectOption("#at-switch", { label: "Fern" });
  step(tag + ": the door, switch, reload keeps the choice", { fernAgain, moss, afterReload: kept });
  // remove with undo
  const n0 = await page.locator(".at-ev").count();
  await page.locator(".at-ev").first().locator("button").click();
  const n1 = await page.locator(".at-ev").count();
  await page.click(".at-undo button");
  step(tag + ": remove and undo", { n0, n1, n2: await page.locator(".at-ev").count() });
  // private: no other pillar's storage or the hub's search holds Fern
  const leak = await page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith("prometheus.artemis.") && (localStorage.getItem(k) || "").includes("Fern")));
  page.once("dialog", (d) => d.accept());
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#at-export")]);
  const file = OUT + `/${tag}-artemis.json`; await dl.saveAs(file);
  const exp = JSON.parse(readFileSync(file, "utf8"));
  step(tag + ": private, export asks first", { otherKeysHoldingFern: leak, schema: exp.schema, companions: exp.companions.length, care: exp.care.length });
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  step(tag + ": offline", { name: await page.locator(".at-name").innerText().catch(() => "missing") });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

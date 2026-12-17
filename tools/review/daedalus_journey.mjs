// Browser walk of Daedalus's first workflow (V4.2): from the inventor's mill's mechanical bird (#devices) add a device (a note
// with a Wi-Fi password is refused, then saved without it); inspect it; from the mill gearing (#service) log an update and a
// repair (an update without its version is refused); the dossier shows the version, last service, age and warranty; retire it;
// from the parts tray (#history) find it again by part of its serial and bring it back with its history; reload on its dossier;
// remove an event with undo; export (no credential in it); offline reload. Serve the repo, then:
//   node tools/review/daedalus_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=daedalus&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const toast = async (page) => { await page.waitForTimeout(150); return (await page.locator(".toast").allInnerTexts().catch(() => [])).slice(-1)[0] || ""; };
const facts = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".da-facts dt")].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/daedalus/", { waitUntil: "load" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  step(tag + ": room object 1 (the mechanical bird)", await room(page, 1));
  await page.waitForSelector("#da-add");
  await page.click("#da-add");
  await page.fill('input[name="name"]', "Hall router"); await page.selectOption('select[name="kind"]', "router");
  await page.fill('input[name="make"]', "Netgear"); await page.fill('input[name="model"]', "RAX40"); await page.fill('input[name="serial"]', "4NX-2231-77");
  await page.fill('input[name="room"]', "Hall"); await page.fill('input[name="bought"]', "2022-03-14"); await page.fill('input[name="warranty"]', "2025-03-14");
  await page.fill('textarea[name="notes"]', "Guest network on. wifi password: hunter22");
  await page.click('.da-form button[type="submit"]');
  const refused = await toast(page);
  await page.fill('textarea[name="notes"]', "Guest network on.");
  await page.click('.da-form button[type="submit"]');
  await page.waitForSelector(".da-dossier");
  step(tag + ": add, a password refused", { refused, hash: await page.evaluate(() => location.hash.slice(0, 9)), facts: await facts(page), stored: await page.evaluate(() => JSON.stringify(localStorage).includes("hunter22")) });
  // the mill gearing: log an update (refused without its version) and a repair
  step(tag + ": room object 2 (the mill gearing)", await room(page, 2));
  await page.waitForSelector("#da-svc");
  await page.fill('#da-svc input[name="date"]', "2025-02-01"); await page.selectOption('#da-svc select[name="type"]', "update");
  await page.click("#da-svc-save"); const noVersion = await toast(page);
  await page.fill('#da-svc input[name="version"]', "1.1.4"); await page.fill('#da-svc input[name="what"]', "Firmware update"); await page.click("#da-svc-save");
  await page.waitForSelector(".da-dossier");
  await page.click("#da-log");
  await page.fill('#da-svc input[name="date"]', "2024-06-30"); await page.selectOption('#da-svc select[name="type"]', "repair");
  await page.fill('#da-svc input[name="what"]', "New power brick"); await page.fill('#da-svc input[name="by"]', "Corner shop"); await page.click("#da-svc-save");
  await page.waitForSelector(".da-dossier");
  step(tag + ": services", { noVersion, facts: await facts(page), timeline: await page.locator(".da-ev .da-evmain b").allInnerTexts() });
  await page.screenshot({ path: `${OUT}/${tag}-1-dossier.png`, fullPage: false });
  // retire; the parts tray finds it by part of its serial; bring it back
  await page.click("#da-retire");
  const listAfter = await page.evaluate(() => { document.querySelector("#da-back").click(); return document.querySelectorAll(".da-list .da-card").length; });
  step(tag + ": room object 3 (the parts tray)", await room(page, 3));
  await page.waitForSelector("#da-q");
  const retiredShown = await page.locator(".da-found .da-card").allInnerTexts();
  await page.fill("#da-q", "2231 77");
  const found = await page.locator(".da-found .da-card b").allInnerTexts();
  await page.locator(".da-found .da-card").first().click();
  await page.waitForSelector("#da-restore");
  const before = await page.locator(".da-ev").count();
  await page.click("#da-restore");
  step(tag + ": retired, found by serial, brought back", { listAfterRetire: listAfter, retiredShown: retiredShown.map((t) => t.split("\n")[0]), found, eventsKept: before, back: await page.locator("#da-retire").count() });
  // reload on its dossier
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector(".da-dossier");
  step(tag + ": reload on the dossier", { name: await page.locator(".da-name").innerText(), events: await page.locator(".da-ev").count(), last: (await facts(page))["Last service"] });
  // remove an event with undo
  await page.locator(".da-ev").first().locator("button").click();
  const n1 = await page.locator(".da-ev").count();
  await page.click(".da-undo button");
  step(tag + ": remove and undo", { n1, n2: await page.locator(".da-ev").count() });
  await page.screenshot({ path: `${OUT}/${tag}-2-history.png` });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#da-export")]);
  const file = OUT + `/${tag}-ledger.json`; await dl.saveAs(file);
  const raw = readFileSync(file, "utf8"), exp = JSON.parse(raw);
  step(tag + ": export", { schema: exp.schema, devices: exp.devices.length, events: exp.events.length, noPassword: !raw.includes("hunter22") });
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  step(tag + ": offline", { dossier: await page.locator(".da-name").innerText().catch(() => "missing") });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

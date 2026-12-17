// Browser walk of Ambrosia's first workflow (V4.2): from the bread oven's cookbook (#recipes) write a recipe; from the bread board
// (#scale) scale a copy for six (the preview shows each line beside the original) and keep it; the original is unchanged; cook the
// copy: next by key or swipe, tick an ingredient, start a timer from the step; reload and the oven (#cook) brings back the same
// step, ticks and running timer; finish; remove with undo; export; offline. Serve the repo, then:
//   node tools/review/ambrosia_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=ambrosia&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const cookState = (page) => page.evaluate(() => ({ open: !document.querySelector(".am-cook").hidden, no: document.querySelector(".am-stepno").textContent, step: document.querySelector(".am-step").textContent, ticked: [...document.querySelectorAll(".am-tick input")].filter((i) => i.checked).length, timers: [...document.querySelectorAll(".am-timer")].map((t) => t.textContent) }));

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/ambrosia/", { waitUntil: "load" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  step(tag + ": room object 1 (the cookbook)", await room(page, 1));
  await page.waitForSelector(".am-empty");
  await page.locator(".am-empty button").click();
  await page.fill('#am-form input[name="title"]', "Soda bread"); await page.fill('#am-form input[name="serves"]', "4");
  await page.fill('#am-form textarea[name="ingredients"]', "2 1/2 cups flour\n1 tsp baking soda\n1½ cups buttermilk\n200 g butter\na pinch of salt");
  await page.fill('#am-form textarea[name="steps"]', "Heat the oven to 200 °C.\nMix the dry ingredients, then the buttermilk.\nBake for 25-30 minutes.\nCool on a rack for 10 min.");
  await page.click("#am-save");
  await page.waitForSelector(".am-view");
  const original = await page.locator(".am-ings li").allInnerTexts();
  step(tag + ": written", { title: await page.locator(".am-title").innerText(), original, note: await page.locator(".am-copynote").innerText() });
  // the bread board: scale a copy for six
  step(tag + ": room object 3 (the bread board)", await room(page, 3));
  await page.waitForSelector("#am-by");
  await page.fill("#am-by", "6"); await page.locator("#am-by").dispatchEvent("input");
  const preview = await page.locator(".am-preview li b").allInnerTexts();
  await page.screenshot({ path: `${OUT}/${tag}-1-scale.png` });
  await page.click("#am-keepcopy");
  await page.waitForSelector(".am-view");
  const copy = { title: await page.locator(".am-title").innerText(), ings: await page.locator(".am-ings li").allInnerTexts(), note: await page.locator(".am-copynote").innerText() };
  await page.locator(".am-copynote button").click();
  step(tag + ": scaled copy kept, original unchanged", { preview, copy, originalNow: await page.locator(".am-ings li").allInnerTexts(), same: JSON.stringify(original) === JSON.stringify(await page.locator(".am-ings li").allInnerTexts()), cards: await page.evaluate(() => window.AMBROSIA.recipes().map((r) => r.title)) });
  // cook the copy
  await page.evaluate(() => { const c = window.AMBROSIA.recipes().find((r) => r.scaledFrom); window.AMBROSIA.open(c.id); });
  await page.click("#am-cook");
  await page.waitForSelector(".am-cook:not([hidden])");
  if (tag === "phone") { await page.evaluate(() => { const el = document.querySelector(".am-cook"); const ev = (t, x) => el.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: 400, pointerType: "touch", bubbles: true })); ev("pointerdown", 330); ev("pointerup", 100); ev("pointerdown", 330); ev("pointerup", 100); }); }
  else { await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); }
  await page.locator(".am-ingbox summary").click();
  await page.locator(".am-tick input").first().check();
  await page.locator(".am-timerbtn").first().click();
  await page.waitForTimeout(1200);
  const c1 = await cookState(page);
  await page.screenshot({ path: `${OUT}/${tag}-2-cook.png` });
  // reload, then the oven brings it back
  await page.reload({ waitUntil: "load" });
  await page.goto(BASE, { waitUntil: "load" });
  step(tag + ": room object 2 (the oven)", await room(page, 2));
  await page.waitForSelector(".am-cook:not([hidden])");
  await page.locator(".am-ingbox summary").click();
  const c2 = await cookState(page);
  step(tag + ": cooking, then back at the stove", { before: c1, after: c2, wakeLockAsked: await page.evaluate(() => "wakeLock" in navigator) });
  // finish
  await page.click("#am-next");                                  // the last step
  const last = await page.locator("#am-next").innerText();
  page.once("dialog", (d) => d.accept());
  await page.click("#am-next");                                  // Finish
  await page.waitForSelector(".am-cook[hidden]", { state: "attached" });
  step(tag + ": finished", { last, cooking: await page.evaluate(() => localStorage.getItem("prometheus.ambrosia.cooking")), view: await page.locator(".am-title").innerText() });
  // remove with undo
  await page.locator(".am-vhead button", { hasText: "Remove" }).click();
  const n1 = await page.evaluate(() => window.AMBROSIA.recipes().length);
  await page.click(".am-undo button");
  step(tag + ": remove and undo", { n1, n2: await page.evaluate(() => window.AMBROSIA.recipes().length) });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#am-export")]);
  const file = OUT + `/${tag}-recipes.json`; await dl.saveAs(file);
  const exp = JSON.parse(readFileSync(file, "utf8"));
  step(tag + ": export", { schema: exp.schema, recipes: exp.recipes.length, copies: exp.recipes.filter((r) => r.scaledFrom).length });
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  step(tag + ": offline", { title: await page.locator(".am-title").innerText().catch(() => "missing") });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

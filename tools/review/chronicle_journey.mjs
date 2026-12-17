// Browser walk of Chronicle's first workflow (V4.2): with a synthetic device in Daedalus and a synthetic person in Kin already on the
// device, the story book (#write) drafts a memory, says how it reads "when", and keeps the draft across a reload; the keepsake chest
// (#attach) attaches both records as sources (references, resolved when shown); keeping it opens the memory with its sources linked;
// two more memories are kept; the three skies (#periods) find them by decade and by year, by keyboard; the read view survives a
// reload; remove with undo; nothing reaches another pillar; export asks first; offline. Serve the repo, then:
//   node tools/review/chronicle_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const room = async (page, n) => { await page.goto(BASE + `city-atlas/interiors/?room=chronicle&object=${n}`, { waitUntil: "load" }); await page.waitForSelector("#open:not([hidden])"); const href = await page.getAttribute("#open", "href"); await page.click("#open"); return href; };
const SEED = { "prometheus.daedalus.devices": [{ id: "d-walk", name: "Hallway router (sample)", kind: "network", room: "Hall" }], "prometheus.kin.people": [{ id: "p-walk", name: "Ada Sample" }] };

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/chronicle/", { waitUntil: "load" });
  await page.evaluate((seed) => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v)); }, SEED);
  // the story book: write, see "when" understood, leave and come back to the draft
  step(tag + ": room object 1 (the story book)", await room(page, 1));
  await page.waitForSelector("#ch-form");
  await page.fill('#ch-form input[name="title"]', "The first bike");
  await page.fill('#ch-form input[name="when"]', "june 1998");
  const whenSays = await page.locator(".ch-when").innerText();
  await page.fill('#ch-form input[name="place"]', "Grandmother's street");
  await page.fill('#ch-form textarea[name="text"]', "A red bike and a long hill.\n\nShe held the saddle until the corner.");
  await page.waitForTimeout(700);
  await page.reload({ waitUntil: "load" }); await page.waitForSelector("#ch-form");
  step(tag + ": draft written, when understood, kept across a reload", { whenSays, title: await page.inputValue('#ch-form input[name="title"]'), when: await page.inputValue('#ch-form input[name="when"]'), kicker: await page.locator("#ch-form .kicker").innerText() });
  // the keepsake chest: attach the two records already on the device
  step(tag + ": room object 2 (the keepsake chest)", await room(page, 2));
  await page.waitForSelector("#ch-q");
  const offered = await page.locator(".ch-cand").count();
  await page.fill("#ch-q", "router"); await page.locator(".ch-cand", { hasText: "Hallway router" }).click();
  await page.click("#ch-attach"); await page.fill("#ch-q", "ada"); await page.locator(".ch-cand", { hasText: "Ada Sample" }).click();
  const sources = await page.locator("#ch-form .ch-src").evaluateAll((li) => li.map((x) => x.dataset.ref));
  step(tag + ": two sources attached by reference", { offered, sources, titleStill: await page.inputValue('#ch-form input[name="title"]') });
  await page.click("#ch-keep");
  await page.waitForSelector(".ch-read");
  const read1 = { title: await page.locator(".ch-title").innerText(), when: await page.locator(".ch-read .ch-whenl").innerText(), links: await page.locator(".ch-read .ch-src a").evaluateAll((a) => a.map((x) => [x.textContent, x.getAttribute("href")])), hash: await page.evaluate(() => location.hash) };
  step(tag + ": kept, read with its sources linked", read1);
  await page.screenshot({ path: `${OUT}/${tag}-1-memory.png` });
  // two more memories, and one the page refuses until "when" makes sense
  const write = async (title, when, text) => {
    await page.click('.tab[data-tab="write"]'); await page.waitForSelector("#ch-form");
    await page.fill('#ch-form input[name="title"]', title); await page.fill('#ch-form input[name="when"]', when); await page.fill('#ch-form textarea[name="text"]', text);
    await page.click("#ch-keep");
  };
  await write("Bread on Sundays", "last summer", "Flour on the table, the radio on.");
  await page.waitForTimeout(200);
  const refused = { toast: await page.locator(".toast, [role=status].toast, #toast").last().innerText().catch(() => ""), stillWriting: await page.locator("#ch-form").isVisible() };
  await page.fill('#ch-form input[name="when"]', "about 1994"); await page.click("#ch-keep"); await page.waitForSelector(".ch-read");
  await write("The bus at seven", "2003", "Cold mornings and the same seat.");
  await page.waitForSelector(".ch-read");
  step(tag + ": an unclear when is refused, then two more kept", refused);
  // the three skies: find by period, by keyboard
  step(tag + ": room object 3 (the three skies)", await room(page, 3));
  await page.waitForSelector(".ch-decades");
  const decades = await page.locator(".ch-decades button").allInnerTexts();
  await page.locator('[data-decade="1990"]').focus(); await page.keyboard.press("Enter");
  await page.waitForSelector(".ch-years");
  const in1990s = await page.locator(".ch-card b").allInnerTexts();
  const years = await page.locator(".ch-years button").allInnerTexts();
  await page.locator('[data-year="1998"]').focus(); await page.keyboard.press("Enter");
  const in1998 = await page.locator(".ch-card b").allInnerTexts();
  await page.locator('[data-year="1995"]').click();
  const in1995 = await page.locator(".ch-card b").allInnerTexts();
  await page.locator('.ch-decades button', { hasText: "All" }).click();
  await page.fill("#ch-find", "saddle");
  const byWord = await page.locator(".ch-card b").allInnerTexts();
  step(tag + ": found by decade, year and word", { decades, in1990s, years, in1998, in1995, byWord });
  await page.screenshot({ path: `${OUT}/${tag}-2-periods.png` });
  await page.locator(".ch-card", { hasText: "The first bike" }).click(); await page.waitForSelector(".ch-read");
  await page.reload({ waitUntil: "load" }); await page.waitForSelector(".ch-read");
  step(tag + ": the read view survives a reload", { title: await page.locator(".ch-title").innerText(), hash: await page.evaluate(() => location.hash) });
  // remove with undo
  await page.click("#ch-edit"); await page.waitForSelector("#ch-form");
  const n0 = await page.evaluate(() => CHRONICLE.memories().filter((m) => !m.draft).length);
  await page.locator("#ch-form button", { hasText: "Remove" }).click();
  const n1 = await page.evaluate(() => CHRONICLE.memories().filter((m) => !m.draft).length);
  await page.click(".ch-undo button");
  const n2 = await page.evaluate(() => CHRONICLE.memories().filter((m) => !m.draft).length);
  step(tag + ": remove and undo", { n0, n1, n2, backInForm: await page.inputValue('#ch-form input[name="title"]') });
  // private: no other storage holds the memory; the sources are references, not copies
  const leak = await page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith("prometheus.chronicle.") && (localStorage.getItem(k) || "").includes("saddle")));
  const stored = await page.evaluate(() => CHRONICLE.memories().find((m) => m.title === "The first bike").sources);
  page.once("dialog", (d) => d.accept());
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#ch-export")]);
  const file = OUT + `/${tag}-chronicle.json`; await dl.saveAs(file);
  const exp = JSON.parse(readFileSync(file, "utf8"));
  step(tag + ": private, references only, export asks first", { otherKeysHoldingTheMemory: leak, stored, schema: exp.schema, memories: exp.memories.length, drafts: exp.memories.filter((m) => m.draft).length });
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.goto(BASE + "pillars/chronicle/#periods", { waitUntil: "load" }).catch((e) => step(tag + ": offline load error", String(e)));
  step(tag + ": offline", { cards: await page.locator(".ch-card").count().catch(() => -1) });
  await ctx.setOffline(false);
  step(tag + ": width", await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

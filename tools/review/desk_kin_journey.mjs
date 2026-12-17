// Browser walk for FX-20261216-CLAUDE-JOURNEYS, DELIVERY item 3 (Athenaeum's Question Desk and Kin). No private data is read:
// Athenaeum runs on its shipped example editions, Kin on its shipped records. Serve the repo (python3 -m http.server 8377), then:
// node tools/review/desk_kin_journey.mjs http://127.0.0.1:8377/ /tmp/out
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8377/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };

async function desk(page, tag) {
  await page.goto(BASE + "pillars/athenaeum/#questions", { waitUntil: "load" });
  await page.waitForSelector("#questions .qd-route", { timeout: 30000 });
  const routes = page.locator("#questions .qd-route");
  step(tag + ": desk paths", await routes.count());
  // first passage
  await routes.nth(0).click();
  await page.waitForSelector("#questions .qd-page.current .qd-clip");
  const t1 = await page.locator("#questions .qd-page.current h2").innerText();
  await page.click("#questions .qd-page.current .qd-clip");
  await page.locator("#questions .qd-slip textarea").first().fill("Why the harbour matters to the question.");
  // second passage from another path
  await page.click("#questions .qd-back");
  await routes.nth(1).click();
  await page.waitForSelector("#questions .qd-page.current .qd-clip");
  const t2 = await page.locator("#questions .qd-page.current h2").innerText();
  await page.click("#questions .qd-page.current .qd-clip");
  step(tag + ": clipped", [t1, t2]);
  // compare the two
  const picks = page.locator("#questions .qd-slip .qd-pick");
  await picks.nth(0).click(); await page.locator("#questions .qd-slip .qd-pick").nth(1).click();
  await page.click("#questions .qd-pairbtn");
  await page.waitForSelector("#questions .qd-passage");
  step(tag + ": compared passages", await page.locator("#questions .qd-passage").count());
  step(tag + ": relationship shown", (await page.locator("#questions .qd-why h3").first().innerText()));
  await page.screenshot({ path: `${OUT}/${tag}-desk-compare.png` });
  // open the first in context
  await page.locator("#questions .qd-passage .qd-ctx").first().click();
  await page.waitForSelector("#questions mark.qd-here");
  step(tag + ": in context", { title: await page.locator("#questions .qd-page.current h2").innerText(), marked: (await page.locator("#questions mark.qd-here").innerText()).slice(0, 60) });
  await page.screenshot({ path: `${OUT}/${tag}-desk-context.png` });
  const where = await page.locator("#questions .qd-page.current h2").innerText();
  // reload: the same investigation comes back
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#questions .qd-slip", { timeout: 30000 });
  step(tag + ": resumed", { slips: await page.locator("#questions .qd-slip").count(), note: await page.locator("#questions .qd-slip textarea").first().inputValue(),
    reading: await page.locator("#questions .qd-page.current h2").innerText().catch(() => ""), same: (await page.locator("#questions .qd-page.current h2").innerText().catch(() => "")) === where });
}

async function kin(page, tag) {
  await page.goto(BASE + "pillars/kin/", { waitUntil: "load" });
  const tab = page.locator('.pk-tabs [aria-controls="ln-tree"]');
  if (await tab.count()) await tab.first().click();
  await page.waitForSelector("#ln-tree .ln-fampill", { timeout: 30000 });
  // start from a branch: a family on the tree
  const fam = page.locator("#ln-tree .ln-fampill").first();
  const fid = await fam.getAttribute("data-fam");
  await fam.focus(); await page.keyboard.press("Enter");   /* the tree answers pointer and keyboard, not click */
  await page.waitForSelector("#ln-dossier .ln-kick >> text=A family");
  const famTitle = await page.locator("#ln-dossier h3").first().innerText();
  step(tag + ": family", { fid, famTitle });
  // a member of that family with records: open them (the sheet)
  const members = await page.evaluate((fid) => { const L = window.KIN_LINEAGE, f = (L.families || []).find((x) => x.id === fid) || {}; return (f.partners || []).concat(f.children || []).filter((p) => L.events.some((e) => e.who.includes(p))); }, fid);
  const pid = members[0];
  await page.locator(`#ln-dossier [data-go="${pid}"]`).first().click();
  await page.waitForSelector(".ln-sheet:not([hidden]) [data-fstep=open]");
  await page.click(".ln-sheet:not([hidden]) [data-fstep=open]");
  await page.waitForSelector(".ln-sheet:not([hidden]) .ln-follow");
  const first = await page.locator(".ln-sheet .ln-follow .ln-kick").innerText();
  const total = await page.locator(".ln-sheet .ln-fpos").innerText();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(150);
  const second = await page.locator(".ln-sheet .ln-follow .ln-kick").innerText();
  step(tag + ": follow", { pid, total, first, second, sources: await page.locator(".ln-sheet .ln-follow .ln-fsrc li").count(), lit: await page.locator(".ln-sheet .jr-dot.jr-on").count() });
  await page.screenshot({ path: `${OUT}/${tag}-kin-follow.png` });
  // in the tree, then back to the same family
  await page.click('.ln-sheet [data-sheet="tree"]');
  await page.waitForSelector(`#ln-dossier [data-backfam="${fid}"]`);
  await page.click(`#ln-dossier [data-backfam="${fid}"]`);
  await page.waitForTimeout(200);
  step(tag + ": back to the family", (await page.locator("#ln-dossier h3").first().innerText()) === famTitle);
  await page.reload({ waitUntil: "load" });
  if (await tab.count()) await tab.first().click();
  await page.waitForSelector("#ln-dossier h3");
  step(tag + ": family focus after reload", (await page.locator("#ln-dossier h3").first().innerText()) === famTitle);
}

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await desk(page, tag);
  await kin(page, tag);
  step(tag + ": no sideways scroll", (await page.evaluate(() => document.documentElement.scrollWidth)) <= vp.width);
  step(tag + ": errors", errors.filter((e) => !/ViewTransition|Transition was aborted/.test(e)));
  await browser.close();
  return errors.filter((e) => !/ViewTransition|Transition was aborted/.test(e)).length;
}
let bad = 0;
bad += await run({ width: 390, height: 844 }, "phone");
bad += await run({ width: 1440, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));
process.exit(bad ? 1 : 0);

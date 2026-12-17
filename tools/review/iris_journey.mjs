// Browser walk of Iris's first workflow (V4.2): two synthetic versions on the bench, wipe (drag and keys), flip, difference,
// zoom, provenance, a decision that needs a reason, record and export, the Decisions list, "Check the files", and the harbor
// painter's loft (#compare). Serve the repo, then: node tools/review/iris_journey.mjs http://127.0.0.1:8390/ DIR-WITH-harbour-v1.png-AND-v2.png OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", IN = process.argv[3], OUT = process.argv[4] || ".";
mkdirSync(OUT, { recursive: true });
const A = IN + "/harbour-v1.png", Bf = IN + "/harbour-v2.png";
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "city-atlas/interiors/?room=iris&object=1", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": room object 1", await page.getAttribute("#open", "href"));
  await page.click("#open");
  await page.waitForSelector("#ir-open-a");
  step(tag + ": arrived", await page.evaluate(() => location.hash));
  for (const [w, f] of [["a", A], ["b", Bf]]) {
    const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click(`#ir-open-${w}`)]);
    await fc.setFiles(f);
    await page.waitForFunction((w) => window.IRIS.slot[w], w);
  }
  step(tag + ": both open", await page.locator(".ir-about").innerText());
  await page.locator('[data-slot="a"] .ir-prov summary').click();
  await page.fill('[data-slot="a"] [data-prov="tool"]', "Synthetic render, test 1");
  await page.fill('[data-slot="a"] [data-prov="source"]', "A harbour at dusk, sun high");
  // wipe by drag, then by keys
  await page.locator(".ir-stage").scrollIntoViewIfNeeded();
  const box = await page.locator(".ir-stage").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 5 }); await page.mouse.up();
  const w1 = await page.evaluate(() => window.IRIS.wipe);
  await page.focus(".ir-stage"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Shift+ArrowRight");
  const w2 = await page.evaluate(() => window.IRIS.wipe);
  step(tag + ": wipe drag then keys", { drag: Math.round(w1 * 100), keys: Math.round(w2 * 100) });
  // zoom with keys: both layers share the transform
  await page.keyboard.press("+"); await page.keyboard.press("+");
  const t = await page.evaluate(() => [...document.querySelectorAll(".ir-plane")].map((p) => p.style.transform));
  step(tag + ": matched zoom", { z: await page.evaluate(() => window.IRIS.view.z), same: t[0] === t[1] });
  await page.screenshot({ path: `${OUT}/${tag}-1-wipe-zoomed.png` });
  await page.keyboard.press("0");
  await page.keyboard.press("f"); await page.keyboard.press(" ");
  step(tag + ": flip", await page.locator(".ir-badge").innerText());
  await page.keyboard.press("d");
  step(tag + ": difference", await page.evaluate(() => getComputedStyle(document.querySelector(".ir-lb")).mixBlendMode));
  await page.screenshot({ path: `${OUT}/${tag}-2-difference.png` });
  await page.keyboard.press("w");
  // decision: a reason is required for A
  await page.check('input[name=choice][value=a]');
  await page.click('.ir-decide button[value=keep]');
  step(tag + ": reason required", await page.locator(".ir-err").innerText());
  await page.fill('.ir-decide textarea[name=reason]', "The lower sun lights the water better.");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click('.ir-decide button[value=export]')]);
  const path = OUT + `/${tag}-decision.json`; await dl.saveAs(path);
  const rec = JSON.parse(await (await import("node:fs/promises")).readFile(path, "utf8"));
  step(tag + ": exported", { schema: rec.schema, choice: rec.decision.choice, viewed: rec.decision.viewed, tool: rec.decision.a.tool, picture: JSON.stringify(rec).includes("data:image") });
  // the Decisions list, then check the files again (opened the other way round)
  await page.click('.tab[data-tab="decisions"]');
  await page.waitForSelector(".ir-d");
  await page.screenshot({ path: `${OUT}/${tag}-3-decisions.png` });
  const [fc1] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".ir-d button", { hasText: "Check the files" }).first().click()]);
  await fc1.setFiles(Bf);
  await page.waitForFunction(() => window.IRIS.slot.a);
  const [fc2] = await Promise.all([page.waitForEvent("filechooser"), page.click("#ir-open-b")]);
  await fc2.setFiles(A);
  await page.waitForFunction(() => window.IRIS.slot.b);
  step(tag + ": check the files", await page.locator(".ir-about").innerText());
  // reload: the decision is still there; the pictures are not
  await page.goto(BASE + "pillars/iris/#decisions", { waitUntil: "load" });
  await page.waitForSelector(".ir-d");
  step(tag + ": after reload", { decisions: await page.locator(".ir-d").count(), stored: await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("prometheus.iris."))) });
  step(tag + ": no sideways scroll", (await page.evaluate(() => document.documentElement.scrollWidth)) <= vp.width);
  step(tag + ": errors", errors);
  await browser.close();
  return errors.length;
}
let bad = 0;
bad += await run({ width: 390, height: 844 }, "phone");
bad += await run({ width: 1440, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));
process.exit(bad ? 1 : 0);

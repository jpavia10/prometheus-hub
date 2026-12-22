// Browser walk of Kin as a place (22 Dec 2026), by real touch on a phone and by mouse on a desktop. Only shipped family records and made-up planner dates.
// Serve the repo (python3 -m http.server 8377), then: node tools/review/kin_journey.mjs http://127.0.0.1:8377/ /tmp/out
// Wipe the frost, meet who is there, walk to a relative and come Back, flick a lamp, open the month, add a planner date and see it kept apart,
// open a paper and a picture from the shelves, reload to someone else at the window, both desk sections, and motion turned off.
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8377/", OUT = process.argv[3] || "."; mkdirSync(OUT, { recursive: true });
const log = [], step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };

async function run(vp, tag) {
  const phone = tag === "phone", browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: "block" }), page = await ctx.newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  const cd = await ctx.newCDPSession(page), url = BASE + "pillars/kin/?today=2027-02-09";
  const ready = async () => { await page.waitForFunction(() => window.KINSCENE && window.KINSCENE.who, null, { timeout: 30000 }); await page.waitForTimeout(900); };
  const at = (x, y) => page.evaluate(([a, b]) => KINSCENE.spot(a, b), [x, y]);
  const drag = async (pts) => {
    const go = async (k, p) => (phone ? cd.send("Input.dispatchTouchEvent", { type: { down: "touchStart", move: "touchMove", up: "touchEnd" }[k], touchPoints: k === "up" ? [] : [{ x: p[0], y: p[1] }] }) : k === "down" ? (await page.mouse.move(...p), page.mouse.down()) : k === "move" ? page.mouse.move(...p) : page.mouse.up());
    await go("down", await at(...pts[0])); for (let i = 1; i < pts.length; i++) for (let j = 1; j <= 9; j++) { await go("move", await at(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * j / 9, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * j / 9)); await page.waitForTimeout(12); } await go("up");
  };
  const tap = async (sel) => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); return phone ? l.tap() : l.click(); }, tapAt = async (x, y) => { const p = await at(x, y); return phone ? page.touchscreen.tap(...p) : page.mouse.click(...p); };
  await page.goto(url + "&window=bill-mary", { waitUntil: "load" }); await ready();
  const before = await page.locator(".place-title").innerText(); await page.screenshot({ path: `${OUT}/${tag}-1-room.png` });
  await drag([[570, 560], [745, 590], [580, 625], [750, 660], [575, 695], [745, 725]]); await page.waitForFunction(() => document.body.classList.contains("kin-there"), null, { timeout: 8000 }); await page.waitForTimeout(1500);
  const seen = await page.evaluate(() => ({ who: KINSCENE.who.id, clear: +KINSCENE.clear.toFixed(2), title: document.querySelector(".place-title").textContent, go: document.querySelector(".place-go").textContent, caption: document.querySelector(".kin-cap").textContent, scrolled: scrollY }));
  step(tag + ": wiped the frost", { before, ...seen }); assert.equal(seen.who, "bill-mary"); assert.equal(seen.go, "Meet Bill"); assert.match(seen.caption, /Bill and Mary.*1930s/); assert.equal(seen.scrolled, 0); await page.screenshot({ path: `${OUT}/${tag}-2-window.png` });
  await tapAt(553 + 55, 458 + 188); await page.waitForTimeout(800); const met = await page.evaluate(() => [location.hash, document.querySelector(".kf h2").textContent, document.querySelectorAll(".kf-print").length]); step(tag + ": tapped a face", met); assert.deepEqual(met.slice(0, 2), ["#P-marytt", "Mary Tennessee Tippens"]);
  await page.screenshot({ path: `${OUT}/${tag}-3-person.png` }); await tap(".kf .kf-kin .kf-face"); await page.waitForTimeout(700); const next = await page.evaluate(() => location.hash); assert.notEqual(next, "#P-marytt"); await page.goBack(); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => location.hash), "#P-marytt"); await page.goBack(); await page.waitForTimeout(400); step(tag + ": walked to a relative and back", next); assert.equal(await page.evaluate(() => KINPAGES.open), null);
  await page.evaluate(() => { scrollTo(0, 0); KINSCENE.stepUp(false); }); await page.waitForFunction(() => KINSCENE.near < 0.01); await drag([[352, 500], [230, 490]]); await page.waitForTimeout(250); const sw = await page.evaluate(() => KINSCENE.lamp.map((l) => +(Math.abs(l.a) + Math.abs(l.v)).toFixed(2))); step(tag + ": flicked a lamp", sw); assert.ok(sw[0] > 0.1); await page.screenshot({ path: `${OUT}/${tag}-4-lamp.png` });
  await tapAt(250, 700); await page.waitForTimeout(700); const fam = await page.locator(".kf-days .kf-event .fam").count(); assert.equal(await page.locator(".kf-days .kf-event .home").count(), 0); await page.screenshot({ path: `${OUT}/${tag}-5-month.png` }); await tap(".kf .kf-src"); await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => document.body.dataset.kinMode), "household"); await page.fill("#k-item [name=title]", "Test: school play"); await page.fill("#k-item [name=date]", "2027-02-18"); await tap("#k-item button[type=submit]"); await page.waitForTimeout(400); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400); await tapAt(250, 700); await page.waitForTimeout(700);
  const kept = await page.evaluate(() => [...document.querySelectorAll(".kf-event")].filter((e) => /school play/.test(e.textContent)).map((e) => e.querySelector("small").textContent)); step(tag + ": month, family days and planner days", { family: fam, added: kept }); assert.ok(fam >= 4); assert.deepEqual(kept, ["On your planner"]); await page.goBack(); await page.waitForTimeout(400);
  await tap('[data-item="papers/draft-1917"]'); await page.waitForTimeout(700); assert.equal(await page.evaluate(() => KINPAGES.viewing), "draft-1917"); await page.keyboard.press("Escape"); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => KINPAGES.viewing), null);
  await tap('[data-item="stories/culberson"]'); await page.waitForTimeout(600); step(tag + ": a story", await page.evaluate(() => [location.hash, document.querySelectorAll(".kf-ch").length])); assert.equal(await page.evaluate(() => document.querySelectorAll(".kf-ch").length), 6); await page.goBack(); await page.waitForTimeout(400);
  await tap('#kin-workspaces [data-mode="lineage"]'); await page.waitForTimeout(500); assert.ok(await page.locator("#ln-tree").isVisible()); await page.goto(url, { waitUntil: "load" }); await ready(); const other = await page.evaluate(() => KINSCENE.who.id); step(tag + ": next time", other); assert.notEqual(other, "bill-mary");
  await page.goto(url + "&still=1&window=joe", { waitUntil: "load" }); await ready(); const still = await page.evaluate(() => ({ clear: KINSCENE.clear, there: document.body.classList.contains("kin-there"), wide: document.documentElement.scrollWidth })); step(tag + ": motion off", still); assert.ok(still.clear > 0.5 && still.there && still.wide <= vp.width); await page.screenshot({ path: `${OUT}/${tag}-6-still.png` });
  step(tag + ": errors", errors); await browser.close(); assert.deepEqual(errors, []);
}
await run({ width: 384, height: 832 }, "phone"); await run({ width: 1440, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1)); console.log("KIN_JOURNEY_OK");

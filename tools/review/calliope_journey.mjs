// Browser walk of Calliope's first workflow (FX-20261216-CLAUDE-JOURNEYS CHECK-2). Synthetic text only.
// Serve the repo (python3 -m http.server 8377), then: node tools/review/calliope_journey.mjs http://127.0.0.1:8377/ /tmp/out
// Direct entry, open a local text, type and light, mark a passage (tap and keyboard), close, reload, resume at the same
// block, the loggia's lectern book (#read) and back, Marks, and offline use after one visit. Phone 390x844 and desktop 1440x900.
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.argv[2] || "http://127.0.0.1:8377/";
const OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const words = ["lantern", "river", "harbour", "ferry", "salt", "evening", "quiet", "rope", "tide", "window", "stone", "letter", "gull", "lamp", "oar", "mist"];
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const sentence = () => { const n = 8 + Math.floor(rnd() * 10); const w = Array.from({ length: n }, () => words[Math.floor(rnd() * words.length)]); w[0] = w[0][0].toUpperCase() + w[0].slice(1); return w.join(" ") + "."; };
const para = () => Array.from({ length: 3 + Math.floor(rnd() * 4) }, sentence).join(" ");
const md = ["# The Ferryman's Almanac (synthetic)", "", ...[1, 2, 3].flatMap((c) => [`## Chapter ${c}`, "", ...Array.from({ length: 14 }, () => para() + "\n")])].join("\n");
const file = OUT + "/ferryman-almanac.md";
writeFileSync(file, md);
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_|favicon/.test(m.text())) errors.push(m.text()); });
  // 1. direct entry: the empty desk
  await page.goto(BASE + "pillars/calliope/", { waitUntil: "load" });
  await page.waitForSelector("#cal-open");
  step(tag + ": empty desk", (await page.locator("#cal-desk .cal-shelf h2").innerText()));
  await page.screenshot({ path: `${OUT}/${tag}-1-desk-empty.png` });
  // 2. open a local text
  const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#cal-pick")]);
  await fc.setFiles(file);
  await page.waitForSelector(".cal-reader:not([hidden]) .cal-p");
  step(tag + ": opened", { title: await page.locator(".cal-rtitle b").innerText(), blocks: await page.locator(".cal-text [data-b]").count(), hash: await page.evaluate(() => location.hash) });
  // 3. type and light: larger twice, lamplight, serif kept
  await page.click('[data-r="type"]');
  await page.click('[data-r="larger"]'); await page.click('[data-r="larger"]');
  await page.click('[data-light="lamp"]');
  step(tag + ": type", await page.evaluate(() => ({ size: getComputedStyle(document.querySelector(".cal-text")).fontSize, light: document.querySelector(".cal-reader").dataset.light })));
  await page.click('[data-r="type"]');
  // 4. go to chapter 2 with the keyboard, then read on a little
  await page.focus(".cal-reader");
  await page.keyboard.press("]"); await page.keyboard.press("]");
  await page.waitForTimeout(200);
  await page.evaluate(() => { document.querySelector(".cal-reader").scrollBy(0, 420); });
  await page.waitForTimeout(700);
  const at = await page.evaluate(() => window.CALLIOPE.here());
  step(tag + ": reading at", at);
  // 5. mark a passage by tapping it
  const target = at.b + 1;
  await page.locator(`.cal-text [data-b="${target}"]`).click();
  await page.waitForSelector(".cal-sel:not([hidden])");
  await page.screenshot({ path: `${OUT}/${tag}-2-reader-passage.png` });
  await page.click('[data-r="mark"]');
  await page.waitForSelector(`.cal-text [data-b="${target}"].cal-marked`);
  // and one more with the keyboard
  await page.focus(".cal-reader"); await page.keyboard.press("b");
  await page.waitForTimeout(300);
  const marks = await page.evaluate(() => JSON.parse(localStorage.getItem("prometheus.calliope.marks") || "[]").map((m) => m.b));
  step(tag + ": marks", marks);
  await page.waitForTimeout(600);
  const before = await page.evaluate(() => window.CALLIOPE.here());
  // 6. close with Escape: the desk says where you are
  await page.keyboard.press("Escape");
  await page.waitForSelector(".cal-reader[hidden]", { state: "attached" });
  step(tag + ": continue card", (await page.locator(".cal-continue").innerText()).replace(/\s+/g, " "));
  await page.screenshot({ path: `${OUT}/${tag}-3-desk-continue.png` });
  // 7. reload and resume at the same block
  await page.reload({ waitUntil: "load" });
  await page.click("[data-resume]");
  await page.waitForSelector(".cal-reader:not([hidden]) .cal-p");
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => window.CALLIOPE.here());
  step(tag + ": resumed at the same block after reload", { before, after, same: before.b === after.b && Math.abs(before.f - after.f) < 0.15 });
  step(tag + ": prefs kept", await page.evaluate(() => ({ size: getComputedStyle(document.querySelector(".cal-text")).fontSize, light: document.querySelector(".cal-reader").dataset.light })));
  await page.screenshot({ path: `${OUT}/${tag}-4-resumed.png` });
  await page.keyboard.press("Escape");
  // 8. the loggia: the lectern book opens #read, at the same place; Back returns to the room
  await page.goto(BASE + "city-atlas/interiors/?room=calliope&object=1", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  const href = await page.getAttribute("#open", "href");
  step(tag + ": room object 1 opens", href);
  await page.screenshot({ path: `${OUT}/${tag}-5-loggia.png` });
  await page.click("#open");
  await page.waitForSelector(".cal-reader:not([hidden]) .cal-p");
  await page.waitForTimeout(500);
  const fromRoom = await page.evaluate(() => window.CALLIOPE.here());
  step(tag + ": from the lectern, same block", fromRoom.b === after.b);
  step(tag + ": back link to the loggia", await page.locator(".cal-room").count());
  await page.keyboard.press("Escape");   // closes the book; arrived by a link, so the desk stays
  await page.waitForTimeout(300);
  step(tag + ": closed onto the desk", await page.evaluate(() => location.pathname.endsWith("/pillars/calliope/") && location.hash === ""));
  await page.click(".cal-room");
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": back in the room at the same object", await page.evaluate(() => location.search.includes("object=1") && document.querySelector('#objects button[aria-pressed="true"]').textContent));
  // 9. Marks tab, room's Muse (#marks)
  await page.goto(BASE + "pillars/calliope/#marks", { waitUntil: "load" });
  await page.waitForSelector("#cal-marks .cal-mark");
  step(tag + ": marks tab", await page.locator("#cal-marks .cal-mark").count());
  await page.screenshot({ path: `${OUT}/${tag}-6-marks.png` });
  await page.locator("#cal-marks .cal-mark button", { hasText: "Go to the passage" }).first().click();
  await page.waitForSelector(".cal-reader:not([hidden]) .cal-flash");
  step(tag + ": go to the passage", await page.evaluate(() => window.CALLIOPE.here().b));
  await page.keyboard.press("Escape");
  // 10. offline after one visit: the worker serves the room, IndexedDB the text
  await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.goto(BASE + "pillars/calliope/", { waitUntil: "load" });
  await page.click("[data-resume]");
  await page.waitForSelector(".cal-reader:not([hidden]) .cal-p", { timeout: 15000 });
  await page.waitForTimeout(500);
  step(tag + ": offline resume works", await page.evaluate(() => window.CALLIOPE.here().b));
  await ctx.setOffline(false);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  step(tag + ": no sideways scroll", wide <= vp.width);
  step(tag + ": errors", errors);
  await browser.close();
  return errors.length;
}
let bad = 0;
bad += await run({ width: 390, height: 844 }, "phone");
bad += await run({ width: 1440, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));
process.exit(bad ? 1 : 0);

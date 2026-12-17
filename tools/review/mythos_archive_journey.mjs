// Browser walk of the Mythos V4.2 archive-to-table journey (FX-20261216-CLAUDE-JOURNEYS CHECK-1). Synthetic data only.
// Serve the repo (python3 -m http.server 8377), then: node tools/review/mythos_archive_journey.mjs http://127.0.0.1:8377/ /tmp/out
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync, mkdirSync } from "node:fs";

const BASE = process.argv[2] || "http://127.0.0.1:8377/";
const OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const ARCH = { schema: "mythos-private-archive/1",
  transcripts: [{ id: "tx-night", title: "Night ferry session", messages: [{ role: "player", content: "fact: The ferry was cut loose at midnight" }, { role: "teller", content: "The river takes it gently." }], extra: { mood: 3 } }],
  prompts: [{ id: "pr-1", name: "The lantern question", prompt: "fact: Mara asked the river a question" }] };
const archPath = OUT + "/private-archive.json";
writeFileSync(archPath, JSON.stringify(ARCH));
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem("seeded")) { localStorage.clear(); sessionStorage.setItem("seeded", "1"); } } catch (_) {} });
  await page.goto(BASE + "pillars/mythos/", { waitUntil: "load" });
  // a synthetic lore entry, typed in through the page's own form
  await page.fill('#my-pane-lore input[name="title"]', "The Drowned Bell");
  await page.fill('#my-pane-lore textarea[name="body"]', "fact: The drowned bell rings when someone lies");
  await page.locator('#my-pane-lore form button[type="submit"]').first().click();
  await page.waitForSelector('[data-entry] .my-title');
  step(tag + ": lore entry added", await page.locator("[data-entry] .my-title").first().textContent());
  // 1. lore entry -> draft
  await page.locator('[data-entry] button', { hasText: "Use in the table" }).first().click();
  await page.waitForSelector("#my-pane-table:not([hidden])");
  // a world to play in: the example world
  const ex = page.locator('[data-act="example"]');
  if (await ex.count()) { await ex.first().click(); }
  await page.waitForSelector(".lt-draft:not([hidden])");
  step(tag + ": draft banner", (await page.locator(".lt-draft").innerText()).replace(/\s+/g, " "));
  step(tag + ": composer holds", await page.inputValue("#lt-action"));
  await page.screenshot({ path: `${OUT}/${tag}-1-draft-from-lore.png`, fullPage: false });
  // 2. preview + confirm
  await page.click(".lt-go");
  await page.waitForSelector(".lt-confirm");
  await page.click(".lt-confirm");
  await page.waitForSelector(".lt-turn .lt-src-btn");
  step(tag + ": chip", (await page.locator(".lt-turn .lt-src-btn").last().innerText()).replace(/\s+/g, " "));
  step(tag + ": draft cleared", await page.evaluate(() => localStorage.getItem("prometheus.mythos.draft")));
  await page.locator(".lt-turn .lt-src-btn").last().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/${tag}-2-turn-names-source.png` });
  // 3. path back to the lore entry
  await page.locator(".lt-turn .lt-src-btn").last().click();
  await page.waitForSelector("#my-pane-lore:not([hidden]) .my-card.my-found");
  step(tag + ": back on lore wall, found", await page.locator(".my-card.my-found .my-title").innerText());
  await page.screenshot({ path: `${OUT}/${tag}-3-back-to-source.png` });
  // 4. reload: the table still shows the sourced turn
  await page.goto(BASE + "pillars/mythos/#table", { waitUntil: "load" });
  await page.waitForSelector(".lt-turn .lt-src-btn");
  step(tag + ": after reload, chip", (await page.locator(".lt-turn .lt-src-btn").last().innerText()).replace(/\s+/g, " "));
  // 5. archive transcript -> draft (nothing imported)
  const entriesBefore = await page.evaluate(() => localStorage.getItem("prometheus.mythos.entries"));
  const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#import")]);
  await fc.setFiles(archPath);
  await page.waitForSelector("dialog[open] .my-arch-rows");
  await page.screenshot({ path: `${OUT}/${tag}-4-archive-records.png` });
  await page.locator('dialog[open] li[data-record="tx-night"] button').click();
  await page.waitForSelector(".lt-draft:not([hidden])");
  step(tag + ": archive draft banner", (await page.locator(".lt-draft").innerText()).replace(/\s+/g, " "));
  step(tag + ": entries unchanged by draft", entriesBefore === await page.evaluate(() => localStorage.getItem("prometheus.mythos.entries")));
  // the transcript's first line is a valid turn; keep only it
  await page.fill("#lt-action", "fact: The ferry was cut loose at midnight");
  await page.click(".lt-go"); await page.waitForSelector(".lt-confirm"); await page.click(".lt-confirm");
  await page.waitForFunction(() => document.querySelectorAll(".lt-turn .lt-src-btn").length >= 2);
  // 6. path back to the archive record: choose the file again, fingerprint check
  const [fc2] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".lt-turn .lt-src-btn").last().click()]);
  await fc2.setFiles(archPath);
  await page.waitForSelector("dialog[open] .my-arch-check:not([hidden])");
  const check = await page.locator("dialog[open] .my-arch-check").innerText();
  step(tag + ": archive check (fingerprint changes if the transcript was edited)", check);
  await page.screenshot({ path: `${OUT}/${tag}-5-archive-source-check.png` });
  await page.keyboard.press("Escape");
  // 7. branch from turn 1 in Map & history, then reload the branch and the original
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem("prometheus.mythos.worlds")));
  const origId = await page.evaluate(() => window.MYTHOS_TABLE.world.id);
  await page.click('[data-act="atlas"]');
  const firstTurnRev = await page.evaluate(() => window.MYTHOS_TABLE.world.log.find((e) => e.kind === "turn" && e.source).rev);
  await page.locator(`.lt-rev[data-rev="${firstTurnRev}"]`).click();
  await page.locator('[data-act="branch"]').click();
  await page.waitForFunction((id) => window.MYTHOS_TABLE.world && window.MYTHOS_TABLE.world.id !== id, origId);
  const branchId = await page.evaluate(() => window.MYTHOS_TABLE.world.id);
  step(tag + ": branched", await page.evaluate(() => window.MYTHOS_TABLE.world.origin));
  await page.screenshot({ path: `${OUT}/${tag}-6-branch.png` });
  // play and undo on the branch
  await page.fill("#lt-action", "fact: The branch goes its own way");
  await page.click(".lt-go"); await page.waitForSelector(".lt-confirm"); await page.click(".lt-confirm");
  await page.waitForSelector(".lt-turn");
  await page.click(".lt-undo");
  await page.waitForSelector(".lt-undo-note");
  step(tag + ": undo on branch", await page.locator(".lt-undo-note").last().innerText());
  // reload either branch
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.MYTHOS_TABLE && window.MYTHOS_TABLE.world);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("prometheus.mythos.worlds")));
  const o1 = before.worlds.find((w) => w.id === origId), o2 = after.worlds.find((w) => w.id === origId);
  step(tag + ": original byte-identical after branch, play, undo, reload", JSON.stringify(o1) === JSON.stringify(o2));
  step(tag + ": worlds on device", after.worlds.map((w) => `${w.name} rev ${w.rev}`));
  step(tag + ": branch reloaded", !!after.worlds.find((w) => w.id === branchId));
  step(tag + ": errors", errors);
  await browser.close();
  return errors.length;
}
let bad = 0;
bad += await run({ width: 390, height: 844 }, "phone");
bad += await run({ width: 1440, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));
process.exit(bad ? 1 : 0);

// Shared helpers for the V4.2 task-level walks of the older apps (DELIVERY "Existing applications still need task-level proof").
// Each walk enters an app from its room object, does the app's real task with synthetic data, cancels where the app offers it,
// reloads, and returns to the room with the same object chosen. A failure is recorded for that app and the walk goes on.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
export const { chromium } = createRequire(import.meta.url)("playwright");

export function walk(name) {
  const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
  mkdirSync(OUT, { recursive: true });
  const rows = [];
  const record = (row) => { rows.push(row); console.log((row.pass ? "PASS " : "FAIL ") + row.app + " (" + row.tag + ")  ::  " + row.detail); };
  const save = () => writeFileSync(`${OUT}/${name}.json`, JSON.stringify(rows, null, 1));
  return { BASE, OUT, rows, record, save };
}

/* a phone with touch and reduced motion, or a desktop; blocked third-party hosts so nothing leaves the machine */
export async function device(browser, tag, BASE) {
  const phone = tag === "phone";
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 }, hasTouch: phone, isMobile: phone,
    reducedMotion: phone ? "reduce" : "no-preference", acceptDownloads: true, timezoneId: "America/Los_Angeles" });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  page.errors = [];
  /* Chromium reports a page-to-page transition it abandons (a link taken a moment after the page appears) as a page error from its
     own navigation code; no script of ours raises or can catch it, and nothing visible happens. Counted apart and reported. */
  page.transitionAborts = 0;
  page.on("pageerror", (e) => { if (/Transition was aborted because of invalid state/.test(String(e))) { page.transitionAborts++; return; } page.errors.push(page.url().replace(BASE, "") + " :: " + String(e).slice(0, 140)); });
  /* confirmations: accepted unless a step sets page.dialogMode = "dismiss"; every message is kept so a walk can check what was asked */
  page.dialogMode = "accept"; page.dialogs = [];
  page.on("dialog", (d) => { page.dialogs.push(d.message().slice(0, 160)); return page.dialogMode === "dismiss" ? d.dismiss() : d.accept(); });
  return { ctx, page };
}

/* open a room object and take its link; returns the app's address */
export async function fromRoom(page, BASE, room, n) {
  await page.goto(BASE + `city-atlas/interiors/?room=${room}&object=${n}`, { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  await page.click("#open");
  await page.waitForLoadState("load");
  await page.waitForTimeout(900);
  return page.url().replace(BASE, "");
}

/* back to the room by the page's own link; the same object must still be chosen */
export async function backToRoom(page, n) {
  const link = page.locator('header.bar a[href*="city-atlas/interiors/"]').first();
  await link.waitFor({ state: "attached", timeout: 6000 });
  const label = (await link.innerText()).trim();
  await link.click();
  await page.waitForSelector("#objects button");
  const pressed = await page.evaluate(() => [...document.querySelectorAll("#objects button")].findIndex((b) => b.getAttribute("aria-pressed") === "true") + 1);
  return { label, same: pressed === n, pressed };
}

/* open the section that holds an element (the kit's tabs and generated sections), so a phone sees it */
export const reveal = (page, sel) => page.evaluate((q) => { const el = document.querySelector(q); if (el && window.PK && PK.reveal) PK.reveal(el); return !!el; }, sel);
export const toastText = (page) => page.evaluate(() => [...document.querySelectorAll(".toast")].map((t) => t.textContent).join(" | "));

export const pageHealth = (page) => page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth + 1, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) }));
export const count = (page, key) => page.evaluate((k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return Array.isArray(v) ? v.length : v ? Object.keys(v).length : 0; } catch (_) { return -1; } }, key);

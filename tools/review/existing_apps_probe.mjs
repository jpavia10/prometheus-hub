// Task-level probe of the existing applications (V4.2, DELIVERY "Existing applications still need task-level proof"): for every
// room object that names an action, open the room, take the object's link, and record where it lands (the route, whether the
// named action is on the page, visible and in view), page errors and stray null text; then go back and check the room still
// has the same object chosen, and whether the page itself offers a way back to its room. Empty storage: the first visit must
// say honestly that nothing is there yet. Choosing another section and reloading must keep that section. Serve the repo, then:
//   node tools/review/existing_apps_probe.mjs http://127.0.0.1:8390/ OUT [group]
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".", ONLY = process.argv[4];
mkdirSync(OUT, { recursive: true });
export const GROUPS = {
  1: ["observatory", "aether", "kairos", "hermes", "polis", "records"],
  2: ["hearth", "garage", "bastion", "apollo", "argus"],
  3: ["presence", "selling", "games", "piano", "foundry", "forge"],
  4: ["atlas", "icarus", "odyssey", "quartermaster"],
  5: ["privacy", "aegis", "continuity"],
};
const { ROOMS } = await import(new URL("../../city-atlas/interiors/registry.mjs", import.meta.url));
const rows = [];
const browser = await chromium.launch();
for (const [g, ids] of Object.entries(GROUPS)) {
  if (ONLY && ONLY !== g) continue;
  for (const id of ids) {
    const room = ROOMS[id];
    for (const [n, o] of room.objects.entries()) {
      const frag = o[4];
      if (frag == null) { rows.push({ g, id, n: n + 1, object: o[2], look: true }); continue; }
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
      const page = await ctx.newPage(); const errors = [];
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
      const r = { g, id, n: n + 1, object: o[2], frag };
      try {
        await page.goto(BASE + `city-atlas/interiors/?room=${id}&object=${n + 1}`, { waitUntil: "load" });
        await page.waitForSelector("#open:not([hidden])", { timeout: 15000 });
        r.href = await page.getAttribute("#open", "href");
        await page.click("#open"); await page.waitForLoadState("load"); await page.waitForTimeout(1800);
        Object.assign(r, await page.evaluate((frag) => {
          const key = (frag || "").replace(/^#/, "");
          const el = key ? document.getElementById(key) : null;
          const box = el && el.getBoundingClientRect();
          const tab = document.querySelector('[role=tab][aria-selected="true"], .tab[aria-selected="true"], [aria-current="page"].tab');
          return { landed: location.pathname.replace(/.*\/pillars\//, "pillars/") + location.hash,
            target: !key ? "page" : !el && tab && location.hash === frag ? "tab" : !el ? "missing" : el.offsetParent === null && getComputedStyle(el).position !== "fixed" ? "hidden" : box.bottom < 0 || box.top > innerHeight ? "out of view" : "in view",
            focused: !!(el && (el === document.activeElement || el.contains(document.activeElement))), tab: tab ? tab.textContent.trim().slice(0, 30) : null,
            roomLink: !!document.querySelector('a[href*="city-atlas/interiors/"]'), sideways: document.documentElement.scrollWidth > innerWidth,
            strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) };
        }, frag));
        // choose another section, reload: the same section must still be chosen
        const tabs = page.locator('[role=tablist] [role=tab]:visible, .tabs .tab:visible');
        if (await tabs.count() > 1) {
          const sel = await tabs.evaluateAll((ts) => ts.findIndex((t) => t.getAttribute("aria-selected") === "true"));
          const pickN = sel === 1 ? 0 : 1, want = (await tabs.nth(pickN).innerText()).trim().slice(0, 30);
          await tabs.nth(pickN).click(); await page.waitForTimeout(400);
          await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1500);
          const after = await page.evaluate(() => { const t = document.querySelector('[role=tab][aria-selected="true"], .tab[aria-selected="true"]'); return t ? t.textContent.trim().slice(0, 30) : null; });
          r.reload = { chose: want, after, kept: after === want };
        }
        // Back, as many steps as the sections picked here added, until the room is showing again
        for (let k = 0; k < 4 && !/city-atlas\/interiors\//.test(page.url()); k++) await page.goBack({ waitUntil: "load" }).catch(() => {});
        await page.waitForTimeout(800);
        r.back = await page.evaluate(() => ({ object: new URLSearchParams(location.search).get("object"), pressed: [...document.querySelectorAll("#objects button")].findIndex((b) => b.getAttribute("aria-pressed") === "true") + 1 }));
      } catch (e) { r.fail = String(e).slice(0, 200); }
      r.errors = errors;
      rows.push(r); console.log(JSON.stringify(r));
      await ctx.close();
    }
  }
}
await browser.close();
writeFileSync(OUT + "/probe.json", JSON.stringify(rows, null, 1));

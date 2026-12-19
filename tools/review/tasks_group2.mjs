// V4.2 task-level walk, group 2 (DELIVERY): Hearth, Garage, Bastion, Apollo and Argus. From each room object through the house
// inspection, the service entry, the reserve scenario, the meal entry or the photo inspection, with cancellation and reload; photos
// stay private (a synthetic photo carrying GPS is ingested and must be stored without it). Serve the repo, then:
//   node tools/review/tasks_group2.mjs http://127.0.0.1:8390/ OUT PHOTO.jpg
import { chromium, walk, device, fromRoom, backToRoom, pageHealth, count, reveal, toastText } from "./tasks_common.mjs";
const { BASE, record, save } = walk("tasks-group2");
const PHOTO = process.argv[4];
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const APPS = {
  async hearth(page) {
    const at = await fromRoom(page, BASE, "hearth", 1);
    await page.waitForSelector("#h-room-q", { state: "attached" }); await reveal(page, "#h-room-q");
    await page.fill("#h-room-q", "Kitchen"); await page.waitForTimeout(400);
    const btn = page.locator("button.h-room-card", { hasText: "Kitchen" }).first();
    need(await btn.count() > 0, "filtering the rooms by name finds no Kitchen");
    await btn.click(); await page.waitForTimeout(500);
    const shown = await page.evaluate(() => document.body.innerText.includes("Kitchen"));
    need(shown, "inspecting the Kitchen shows nothing about it");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(800);
    const kept = { filter: await page.inputValue("#h-room-q").catch(() => ""), tab: await page.getAttribute("#t-house", "aria-selected") };
    need(kept.tab === "true", "the house is not the open section after reload");
    return { at, kept };
  },
  async garage(page) {
    const at = await fromRoom(page, BASE, "garage", 2);
    await page.waitForSelector("#g-log", { state: "attached" }); await reveal(page, "#g-log");
    const before = await page.evaluate(() => localStorage.getItem("prometheus.garage.history"));
    const fill = async (date) => { await page.selectOption("#g-log-sel", { index: 1 }); await page.fill('#g-log [name="date"]', date); await page.fill('#g-log [name="odometer"]', "12345"); await page.fill('#g-log [name="notes"]', "Synthetic service (fixture)"); };
    await fill(day(30)); page.dialogMode = "dismiss"; await page.click("#g-log button[type=submit]"); await page.waitForTimeout(500);
    need(page.dialogs.length > 0, "a service dated in the future was logged without asking");
    need(await page.evaluate(() => localStorage.getItem("prometheus.garage.history")) === before, "cancelling the question still logged the service");
    page.dialogMode = "accept"; await fill(day(0)); await page.click("#g-log button[type=submit]"); await page.waitForTimeout(500);
    const after = await page.evaluate(() => localStorage.getItem("prometheus.garage.history"));
    need(after !== before && after.includes("Synthetic service (fixture)"), "today's service was not logged");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(600);
    need(await page.evaluate(() => (localStorage.getItem("prometheus.garage.history") || "").includes("Synthetic service (fixture)")), "the logged service is lost on reload");
    return { at, asked: page.dialogs[0] };
  },
  async bastion(page) {
    const at = await fromRoom(page, BASE, "bastion", 3);
    await page.waitForSelector("#b-scen", { state: "attached" }); await reveal(page, "#b-scen");
    const box = page.locator("#b-scen input[type=checkbox]").first();
    const label = (await page.locator("#b-scen input[type=checkbox]").first().evaluate((e) => (e.closest("label") || e.parentElement).textContent.trim())).slice(0, 40);
    const was = await box.isChecked();
    await box.click(); await page.waitForTimeout(300);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(600); await reveal(page, "#b-scen");
    need(await page.locator("#b-scen input[type=checkbox]").first().isChecked() === !was, `the reviewed item "${label}" is not kept across a reload`);
    await page.locator("#b-scen input[type=checkbox]").first().click(); await page.waitForTimeout(300);
    need(await page.locator("#b-scen input[type=checkbox]").first().isChecked() === was, "unticking does not undo the review");
    return { at, item: label };
  },
  async apollo(page) {
    const at = await fromRoom(page, BASE, "apollo", 1);
    await page.click("#t-data"); await page.waitForSelector("#fd-date");
    const n0 = await count(page, "prometheus.apollo.meals");
    const add = async () => { await page.fill("#fd-date", day(0)); for (const [k, v] of [["name", "Synthetic oatmeal"], ["amount", "1"], ["unit", "bowl"], ["kcal", "300"], ["source", "Synthetic label"]]) await page.fill("#fd-manual-" + k, v); await page.getByRole("button", { name: "Add portion to draft" }).click(); };
    await add(); await page.click("#fd-clear"); await page.waitForTimeout(300);
    need(await count(page, "prometheus.apollo.meals") === n0, "clearing the draft still saved a meal");
    await add(); await page.click("#fd-save"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.apollo.meals") === n0 + 1, "confirming the meal did not save it");
    await page.reload({ waitUntil: "load" }); await page.click("#t-data"); await page.fill("#fd-date", day(0)); await page.waitForTimeout(400);
    need((await page.locator("#fd-history").innerText()).includes("Synthetic oatmeal"), "the confirmed meal is not in the history after reload");
    return { at };
  },
  async argus(page) {
    const at = await fromRoom(page, BASE, "argus", 2);
    await page.waitForSelector("#g-form", { state: "attached" }); await reveal(page, "#g-form");
    await page.fill('#g-form [name="caption"]', "Synthetic deck photo (fixture)");
    await page.setInputFiles('#g-form [name="files"]', PHOTO);
    await page.click("#g-form button[type=submit]"); await page.waitForTimeout(2500);
    const stored = await page.evaluate(() => new Promise((ok) => {
      const rq = indexedDB.open("prometheus-argus");
      rq.onerror = () => ok({ error: "no database" });
      rq.onsuccess = () => { const db = rq.result; const names = [...db.objectStoreNames]; if (!names.length) return ok({ error: "no stores" });
        const tx = db.transaction(names, "readonly"), out = [];
        let left = names.length;
        for (const n of names) { const all = tx.objectStore(n).getAll(); all.onsuccess = async () => { for (const r of all.result) out.push(r); if (!--left) {
          const blobs = out.flatMap((r) => Object.values(r || {}).filter((v) => v instanceof Blob));
          const texts = await Promise.all(blobs.map(async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let i = 0; i < Math.min(u.length, 4000); i++) s += String.fromCharCode(u[i]); return s; }));
          ok({ records: out.length, blobs: blobs.length, gps: texts.some((t) => /SyntheticCam|GPS|\u0088\u0025/.test(t) || t.includes("\u0088%")), caption: JSON.stringify(out).includes("Synthetic deck photo") }); } }; }
      };
    }));
    need(stored.records > 0 && stored.caption, `the photo was not kept on the device: ${JSON.stringify(stored)}`);
    need(!stored.gps, "the stored photo still carries its camera or GPS metadata");
    await page.reload({ waitUntil: "load" }); await page.click("#t-all"); await page.waitForTimeout(800);
    need((await page.locator("body").innerText()).includes("Synthetic deck photo"), "the photo is not in the album after reload");
    return { at, stored };
  },
};
const ROOMOBJ = { hearth: 1, garage: 2, bastion: 3, apollo: 1, argus: 2 };

const browser = await chromium.launch();
for (const tag of ["phone", "desktop"]) {
  for (const [app, fn] of Object.entries(APPS)) {
    const { ctx, page } = await device(browser, tag, BASE);
    let left = 0; ctx.on("request", (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) left++; });
    try {
      await page.goto(BASE + `pillars/${app}/`, { waitUntil: "load" }); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      const info = await fn(page);
      const health = await pageHealth(page);
      const back = await backToRoom(page, ROOMOBJ[app]);
      const ok = back.same && !health.sideways && !health.strayNull && !page.errors.length;
      record({ app, tag, pass: ok, detail: JSON.stringify({ ...info, health, back, offDevice: left, errors: page.errors.slice(0, 2), transitionAborts: page.transitionAborts }) });
    } catch (e) { record({ app, tag, pass: false, detail: String(e.message || e).split("\n")[0].slice(0, 240) + (page.errors.length ? " | errors " + page.errors.slice(0, 2).join(" ; ") : "") }); }
    await ctx.close();
  }
}
await browser.close();
save();

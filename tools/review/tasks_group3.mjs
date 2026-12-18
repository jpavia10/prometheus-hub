// V4.2 task-level walk, group 3 (DELIVERY): Sylade, Marketplace, Games, Piano, Foundry and Forge. Profile-only scope, the order flow,
// title detail, practice, a build to design, and handing out and finding an assignment, each from its room object with synthetic
// data, cancellation where offered, reload and return; the direct route keeps working. Serve the repo, then:
//   node tools/review/tasks_group3.mjs http://127.0.0.1:8390/ OUT
import { chromium, walk, device, fromRoom, backToRoom, pageHealth, count, reveal } from "./tasks_common.mjs";
const { BASE, record, save } = walk("tasks-group3");
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const keys = (page) => page.evaluate(() => Object.keys(localStorage).sort());

const APPS = {
  async presence(page) {
    const before = await keys(page);
    const at = await fromRoom(page, BASE, "presence", 1);
    need(/pillars\/sylade\//.test(at), "the room did not open Sylade");
    const text = await page.locator("body").innerText();
    need(/Sylade/i.test(text), "the profile is not shown");
    const forms = await page.evaluate(() => [...document.querySelectorAll("main form, #app form")].filter((f) => f.offsetParent).length);
    const wrote = (await keys(page)).filter((k) => !before.includes(k) && !/^prometheus\.(bus|hub|lock|city|deck)|^pk[:.]|^prom\./.test(k));
    need(forms === 0, `a profile page offers ${forms} form(s) that could take private data`);
    need(!wrote.length, `opening the profile wrote private keys: ${wrote.join(", ")}`);
    await page.goto(BASE + "pillars/sylade/", { waitUntil: "load" });
    need(/Sylade/i.test(await page.locator("body").innerText()), "the direct route does not open the profile");
    await fromRoom(page, BASE, "presence", 1);
    return { at, forms, wrote };
  },
  async selling(page) {
    const at = await fromRoom(page, BASE, "selling", 2);
    await page.waitForSelector("#s-form", { state: "attached" }); await reveal(page, "#s-form");
    await page.fill('#s-form [name="title"]', "Synthetic print (fixture)"); await page.fill('#s-form [name="price"]', "20");
    await page.click("#s-form button[type=submit]"); await page.waitForTimeout(400);
    const stage = () => page.evaluate(() => (JSON.parse(localStorage.getItem("prometheus.selling.items") || "[]").find((x) => /Synthetic print/.test(x.title)) || {}).stage);
    need(!!(await stage()), "the item was not staged");
    await page.getByRole("tab", { name: "Inventory Pipeline", exact: true }).click();
    const card = page.locator("#s-list .item").filter({ hasText: "Synthetic print (fixture)" }).first();
    const steps = [];
    for (let k = 0; k < 4 && (await stage()) !== "sold"; k++) {
      const next = card.locator("button").filter({ hasText: /^→ / }).first();
      if (!(await next.count())) break;
      const label = (await next.innerText()).trim(); steps.push(label);
      await next.click(); await page.waitForTimeout(300);
      const dialog = page.getByRole("dialog");
      if (await dialog.count() && await dialog.first().isVisible()) {
        const was = await stage();
        await dialog.first().getByRole("button", { name: "Cancel", exact: true }).click(); await page.waitForTimeout(200);
        need((await stage()) === was, `cancelling "${label}" still moved the item`);
        await next.click(); await page.waitForTimeout(300);
        await page.getByRole("dialog").first().getByRole("button", { name: "Confirm", exact: true }).click(); await page.waitForTimeout(300);
      }
    }
    need((await stage()) === "sold", `the order flow did not reach sold (steps ${steps.join(", ")}, stage ${await stage()})`);
    await page.reload({ waitUntil: "load" });
    need((await stage()) === "sold", "the sale is lost on reload");
    return { at, steps };
  },
  async games(page) {
    const at = await fromRoom(page, BASE, "games", 2);
    await page.waitForSelector("#g-re-form", { state: "attached" }); await reveal(page, "#g-re-form");
    await page.fill('#g-re-form [name="game"]', "Synthetic Quest"); await page.fill('#g-re-form [name="note"]', "Find the north gate (fixture)");
    await page.click("#g-re-form button[type=submit]"); await page.waitForTimeout(400);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(500);
    need((await page.locator("body").innerText()).includes("Find the north gate"), "the checkpoint is lost on reload");
    await page.goto(BASE + "pillars/games/#game=anno117", { waitUntil: "load" }); await page.waitForTimeout(800);
    need(await page.locator("#gd-title").isVisible().catch(() => false), "a title's direct link does not open its detail");
    const title = await page.locator("#gd-title").innerText();
    await fromRoom(page, BASE, "games", 2);
    return { at, title };
  },
  async piano(page) {
    const at = await fromRoom(page, BASE, "piano", 2);
    await page.waitForSelector("#p-log", { state: "attached" }); await reveal(page, "#p-log");
    const n0 = await count(page, "prometheus.piano.sessions");
    await page.fill('#p-log [name="minutes"]', "20"); await page.fill('#p-log [name="focus"]', "Synthetic scales");
    await page.click("#p-log button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.piano.sessions") === n0 + 1, "the practice session was not logged");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(500);
    need((await page.locator("body").innerText()).includes("Synthetic scales"), "the session is not shown after reload");
    return { at };
  },
  async foundry(page) {
    const at = await fromRoom(page, BASE, "foundry", 2);
    await page.waitForSelector("#y-form", { state: "attached" }); await reveal(page, "#y-form");
    const n0 = await count(page, "prometheus.foundry.projects");
    await page.fill('#y-form [name="title"]', "Synthetic shelf bracket"); await page.fill('#y-form [name="next"]', "Sketch the load path");
    await page.click("#y-form button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.foundry.projects") === n0 + 1, "the build was not started");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(500);
    need((await page.locator("body").innerText()).includes("Synthetic shelf bracket"), "the build is not shown after reload");
    const design = page.locator('a[href*="design/"]').first();
    need(await design.count() > 0, "a build offers no way to its design");
    return { at, design: await design.getAttribute("href") };
  },
  async forge(page) {
    const at = await fromRoom(page, BASE, "forge", 2);
    await page.waitForSelector("#f-form", { state: "attached" }); await reveal(page, "#f-form");
    const n0 = await count(page, "prometheus.forge.assignments");
    await page.selectOption('#f-form [name="ai"]', { index: 1 });
    await page.fill('#f-form [name="title"]', "Synthetic task: check a fixture"); await page.fill('#f-form [name="due"]', day(7)); await page.fill('#f-form [name="pillar"]', "forge");
    await page.click("#f-form button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.forge.assignments") === n0 + 1, "the assignment was not handed out");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(600);
    need((await page.locator("body").innerText()).includes("Synthetic task: check a fixture"), "the assignment cannot be found after reload");
    return { at };
  },
};
const ROOMOBJ = { presence: 1, selling: 2, games: 2, piano: 2, foundry: 2, forge: 2 };
const ROUTE = { presence: "sylade" };

const browser = await chromium.launch();
for (const tag of ["phone", "desktop"]) {
  for (const [app, fn] of Object.entries(APPS)) {
    const { ctx, page } = await device(browser, tag, BASE);
    let left = 0; ctx.on("request", (r) => { if (!r.url().startsWith(BASE) && !/^(blob|data):/.test(r.url())) left++; });
    try {
      await page.goto(BASE + `pillars/${ROUTE[app] || app}/`, { waitUntil: "load" }); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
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

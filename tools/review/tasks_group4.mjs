// V4.2 task-level walk, group 4 (DELIVERY): Atlas, Icarus, Odyssey and Quartermaster. Dated entries, the journal (no trades: the page
// can't place one and nothing leaves the device), an itinerary, and stock history (a recount cancelled, then kept, with its before
// and after in the observation history), each from its room object with reload and return. The receipt workshop stays a
// simulation: its cancellation, replay and item isolation are proved by tools/review/quartermaster_workshop.py. Serve the repo, then:
//   node tools/review/tasks_group4.mjs http://127.0.0.1:8390/ OUT
import { chromium, walk, device, fromRoom, backToRoom, pageHealth, count, reveal } from "./tasks_common.mjs";
const { BASE, record, save } = walk("tasks-group4");
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const APPS = {
  async atlas(page) {
    const at = await fromRoom(page, BASE, "atlas", 2);
    await page.waitForSelector("#a-date", { state: "attached" }); await reveal(page, "#a-date");
    const n0 = await count(page, "prometheus.atlas.dates");
    await page.fill('#a-date [name="title"]', "Synthetic training day"); await page.selectOption('#a-date [name="kind"]', "training"); await page.fill('#a-date [name="date"]', day(14));
    await page.click("#a-date button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.atlas.dates") === n0 + 1, "the dated entry was not added");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(500);
    need((await page.locator("body").innerText()).includes("Synthetic training day"), "the dated entry is not shown after reload");
    return { at };
  },
  async icarus(page) {
    const at = await fromRoom(page, BASE, "icarus", 2);
    /* only what the journal itself asks for: the room's public artwork (the media site) is fetched before the journal opens */
    const sent = []; const watch = (r) => { if (!r.url().startsWith(BASE) && !/^(blob|data):/.test(r.url())) sent.push(r.url().slice(0, 100)); };
    page.on("request", watch);
    await page.waitForSelector("#i-form", { state: "attached" }); await reveal(page, "#i-form");
    const n0 = await count(page, "prometheus.icarus.trades");
    for (const [k, v] of [["date", day(-1)], ["sym", "SYNTH"], ["qty", "1"], ["entry", "10"], ["exit", "11"], ["why", "Fixture journal entry"]]) { const f = page.locator(`#i-form [name="${k}"]`); if (await f.count()) await f.fill(v); }
    await page.click("#i-form button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.icarus.trades") === n0 + 1, "the journal entry was not kept");
    const orderButtons = await page.evaluate(() => [...document.querySelectorAll("button, a")].filter((b) => b.offsetParent && /\b(buy now|sell now|place (an )?order|execute|submit order|trade now)\b/i.test(b.textContent)).map((b) => b.textContent.trim()));
    need(!orderButtons.length, `the journal offers to trade: ${orderButtons.join(", ")}`);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(500);
    need(await page.evaluate(() => document.body.textContent.includes("SYNTH")), "the journal entry is not rendered after reload");
    page.off("request", watch);
    need(!sent.length, `the journal sent requests off the device: ${sent.join(", ")}`);
    return { at, sentOffDevice: 0 };
  },
  async odyssey(page) {
    const at = await fromRoom(page, BASE, "odyssey", 3);
    await page.waitForSelector("#o-form", { state: "attached" }); await reveal(page, "#o-form");
    const n0 = await count(page, "prometheus.odyssey.trips");
    await page.fill('#o-form [name="name"]', "Synthetic weekend"); await page.fill('#o-form [name="dest"]', "Fixture Town"); await page.fill('#o-form [name="start"]', day(30)); await page.fill('#o-form [name="end"]', day(32));
    await page.click("#o-form button[type=submit]"); await page.waitForTimeout(500);
    need(await count(page, "prometheus.odyssey.trips") === n0 + 1, "the trip was not filed");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(600);
    need(await page.evaluate(() => document.body.textContent.includes("Synthetic weekend")), "the itinerary is not rendered after reload");
    return { at };
  },
  async quartermaster(page) {
    const at = await fromRoom(page, BASE, "quartermaster", 1);
    await page.waitForSelector("#qm-stock-form", { state: "attached" }); await reveal(page, "#qm-stock-form");
    const f = (n, v) => page.fill(`#qm-stock-form [name="${n}"]`, v);
    await f("name", "Synthetic water filter"); await f("onHand", "2"); await f("par", "4");
    for (const n of ["category", "location", "corridor", "unit"]) { const el = page.locator(`#qm-stock-form [name="${n}"]`); if (await el.count() && (await el.evaluate((e) => e.tagName)) !== "SELECT" && !(await el.inputValue())) await el.fill("fixture"); }
    await page.click("#qm-stock-form button[type=submit]"); await page.waitForTimeout(600);
    const row = () => page.evaluate(() => (JSON.parse(localStorage.getItem("prometheus.quartermaster.stock") || "[]").find((x) => /Synthetic water filter/.test(x.name)) || null));
    const r0 = await row();
    need(r0 && r0.onHand === 2, `the stock item was not registered: ${JSON.stringify(r0)}`);
    const adjust = page.locator(".qm-stock-row, li, tr, .kv, article").filter({ hasText: "Synthetic water filter" }).getByRole("button", { name: "Adjust count" }).first();
    await adjust.click(); await page.waitForSelector("#qm-stock-edit[open]");
    await page.click("#qm-stock-edit-cancel"); await page.waitForTimeout(200);
    need(JSON.stringify(await row()) === JSON.stringify(r0), "cancelling the recount changed the stock");
    await adjust.click(); await page.waitForSelector("#qm-stock-edit[open]");
    await page.fill('#qm-stock-edit-form [name="count"]', "3"); await page.fill('#qm-stock-edit-form [name="reason"]', "Fixture recount");
    await page.click('#qm-stock-edit-form button[type=submit]'); await page.waitForTimeout(600);
    const r1 = await row(), last = (r1.stockAudit || []).slice(-1)[0] || {};
    need(r1.onHand === 3 && last.before === 2 && last.after === 3 && /Fixture recount/.test(last.reason || ""), `the recount left no history: ${JSON.stringify(last)}`);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(600);
    need(((await row()).stockAudit || []).length === (r1.stockAudit || []).length, "the stock history is lost on reload");
    return { at, history: last };
  },
};
const ROOMOBJ = { atlas: 2, icarus: 2, odyssey: 3, quartermaster: 1 };

const browser = await chromium.launch();
for (const tag of ["phone", "desktop"]) {
  for (const [app, fn] of Object.entries(APPS)) {
    const { ctx, page } = await device(browser, tag, BASE);
    let left = 0; ctx.on("request", (r) => { if (!r.url().startsWith(BASE) && !/^(blob|data):/.test(r.url())) left++; });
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

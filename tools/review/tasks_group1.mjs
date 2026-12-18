// V4.2 task-level walk, group 1 (DELIVERY): Observatory, Aether, Kairos, Hermes, Polis and Records. From each room object to the
// real task with synthetic data: reach the chart, the forecast, the day, the draft, the event or the source; keep the selection
// across a reload; say honestly when data is missing; return to the same object. Serve the repo, then:
//   node tools/review/tasks_group1.mjs http://127.0.0.1:8390/ OUT
import { chromium, walk, device, fromRoom, backToRoom, pageHealth, count, reveal, toastText } from "./tasks_common.mjs";
const { BASE, OUT, record, save } = walk("tasks-group1");
const need = (ok, msg) => { if (!ok) throw new Error(msg); };

const APPS = {
  async observatory(page) {
    const at = await fromRoom(page, BASE, "observatory", 3);
    await page.waitForSelector("#o-subjects", { state: "attached" });
    await reveal(page, "#o-add");
    await page.fill("#o-add input[name=name]", "Synthetic tidal storage");
    await page.click("#o-add button[type=submit]");
    need((await page.locator("#o-subjects").innerText()).includes("Synthetic tidal storage"), "the added subject is not listed");
    need((await page.locator("#o-chart").innerHTML()).includes("Synthetic tidal storage"), "the added subject is not on the chart");
    await reveal(page, "#o-filter"); await page.click('#o-filter [data-filter="verified"]');
    await page.reload({ waitUntil: "load" }); await page.waitForSelector("#o-subjects", { state: "attached" });
    const kept = await page.getAttribute('#o-filter [data-filter="verified"]', "aria-pressed");
    need(kept === "true", `the chosen signal filter is lost on reload (verified aria-pressed ${kept})`);
    const sig = (await page.locator("#o-signals, #o-filter + *").first().innerText().catch(() => "")).slice(0, 80);
    await reveal(page, "#o-subjects");
    const row = page.locator(".o-subj", { hasText: "Synthetic tidal storage" });
    await row.getByRole("button", { name: "Drop" }).click();
    need(!(await page.locator("#o-subjects").innerText()).includes("Synthetic tidal storage"), "Drop did not remove the subject");
    const undo = page.locator(".toast").getByRole("button", { name: /undo/i });
    need(await undo.count() > 0, "Drop removed the subject with no way to undo it");
    await undo.first().click();
    need((await page.locator("#o-subjects").innerText()).includes("Synthetic tidal storage"), "Undo did not bring the subject back");
    return { at, emptySignals: sig };
  },
  async aether(page) {
    const at = await fromRoom(page, BASE, "aether", 2);
    need(await page.getAttribute('.tab[data-tab="pass"]', "aria-selected") === "true", "the room's pass object did not open Pass & Telemetry");
    await page.click("#ae-fetch"); await page.waitForTimeout(800);
    const none = await toastText(page);
    need(/Set a location/.test(none), `with no place saved, Fetch should ask for a location: "${none.slice(0, 120)}"`);
    await page.evaluate(() => localStorage.setItem("prom.deck.profile", JSON.stringify({ data: { place: { lat: 10, lon: 10, name: "Synthetic" } } })));
    await page.reload({ waitUntil: "load" });
    const wx0 = await page.evaluate(() => localStorage.getItem("prometheus.aether.wx"));
    await page.click("#ae-fetch"); await page.waitForTimeout(2500);
    const after = await toastText(page);
    need(/unreachable|offline|preserved/i.test(after), `a failed fetch is not reported honestly: "${after.slice(0, 120)}"`);
    need(await page.evaluate(() => localStorage.getItem("prometheus.aether.wx")) === wx0, "a failed fetch changed the stored reading");
    await page.click('.tab[data-tab="solar"]');
    await page.fill('#ae-cfg [name="arrayW"]', "850"); await page.click("#ae-cfg button[type=submit]");
    await page.reload({ waitUntil: "load" });
    need(await page.getAttribute('.tab[data-tab="solar"]', "aria-selected") === "true", "the solar tab is lost on reload");
    need(await page.inputValue('#ae-cfg [name="arrayW"]') === "850", "the array size is lost on reload");
    return { at, failedFetch: after.slice(0, 90) };
  },
  async kairos(page) {
    const at = await fromRoom(page, BASE, "kairos", 1);
    const n0 = await count(page, "prometheus.kairos.events");
    await reveal(page, "#k-nl");
    await page.fill("#k-nl", "Synthetic appointment tomorrow 2pm"); await page.click("#k-parse");
    await page.waitForSelector("#k-draft:visible");
    await page.click("#k-draft-cancel");
    need(await count(page, "prometheus.kairos.events") === n0, "cancelling the draft still saved an event");
    await page.click("#k-parse"); await page.click("#k-draft button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.kairos.events") === n0 + 1, "confirming the draft did not save one event");
    const chosen = await page.getAttribute('[role=tab][aria-selected="true"]', "id").catch(() => null);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(600);
    need(await page.getAttribute('[role=tab][aria-selected="true"]', "id").catch(() => null) === chosen, `the section in use (${chosen}) is not the one open after reload`);
    await page.click("#t-week"); await page.waitForTimeout(300);
    need((await page.locator("body").innerText()).includes("Synthetic appointment"), "the saved event is not in the week after reload");
    return { at };
  },
  async hermes(page) {
    const at = await fromRoom(page, BASE, "hermes", 1);
    const n0 = await count(page, "prometheus.hermes.mail");
    await page.fill('#m-form [name="from"]', "Synthetic sender"); await page.fill('#m-form [name="about"]', "Synthetic notice about a fixture");
    await page.click("#m-form button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.hermes.mail") === n0 + 1, "the message was not added");
    await page.reload({ waitUntil: "load" });
    await page.click("#t-board");
    need((await page.locator("body").innerText()).includes("Synthetic notice about a fixture"), "the message is not on the board after reload");
    return { at };
  },
  async polis(page) {
    const at = await fromRoom(page, BASE, "polis", 2);
    await page.waitForSelector("#po-nform");
    await page.fill('#po-nform [name="topic"]', "Synthetic hearing AB-0"); await page.fill('#po-nform [name="text"]', "Synthetic note, not a statement of actual law.");
    await page.click("#po-nform button[type=submit]"); await page.waitForTimeout(400);
    need((await page.locator("body").innerText()).includes("Synthetic hearing AB-0"), "the note is not shown");
    await page.reload({ waitUntil: "load" });
    need(await page.getAttribute('.tab[data-tab="ballot"]', "aria-selected") === "true", "the notebook is not the open section after reload");
    need((await page.locator("body").innerText()).includes("Synthetic hearing AB-0"), "the note is lost on reload");
    return { at };
  },
  async records(page) {
    const at = await fromRoom(page, BASE, "records", 2);
    await page.fill('#r-form [name="title"]', "Synthetic warranty card"); await page.fill('#r-form [name="where"]', "Drawer 2 (fixture)");
    await page.click("#r-form button[type=submit]"); await page.waitForTimeout(400);
    need((await count(page, "prometheus.records.docs")) >= 1, "the document was not registered");
    await page.reload({ waitUntil: "load" });
    await page.getByRole("tab", { name: "Register", exact: true }).click();
    need((await page.locator("body").innerText()).includes("Synthetic warranty card"), "the document is not found after reload");
    return { at };
  },
};
const ROOMOBJ = { observatory: 3, aether: 2, kairos: 1, hermes: 1, polis: 2, records: 2 };

const browser = await chromium.launch();
for (const tag of ["phone", "desktop"]) {
  for (const [app, fn] of Object.entries(APPS)) {
    const { ctx, page } = await device(browser, tag, BASE);
    try {
      await page.goto(BASE + `pillars/${app}/`, { waitUntil: "load" }); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      const info = await fn(page);
      const health = await pageHealth(page);
      const back = await backToRoom(page, ROOMOBJ[app]);
      const ok = back.same && !health.sideways && !health.strayNull && !page.errors.length;
      record({ app, tag, pass: ok, detail: JSON.stringify({ ...info, health, back, errors: page.errors.slice(0, 2), transitionAborts: page.transitionAborts }) });
    } catch (e) { record({ app, tag, pass: false, detail: String(e.message || e).split("\n")[0].slice(0, 240) + (page.errors.length ? " | errors " + page.errors.slice(0, 2).join(" ; ") : "") }); }
    await ctx.close();
  }
}
await browser.close();
save();

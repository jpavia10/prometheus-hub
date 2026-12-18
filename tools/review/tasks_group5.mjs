// V4.2 task-level walk, group 5 (DELIVERY): Privacy, Aegis and Continuity, synthetic negative tests only. Nothing secret is ever logged
// (every console line is checked for the synthetic canaries); the vault refuses a wrong passphrase and a damaged file without changing
// anything and keeps its stale-write guard; two open tabs adding policies never overwrite each other; each app is entered from its
// room object and returned to. Serve the repo, then:
//   node tools/review/tasks_group5.mjs http://127.0.0.1:8390/ OUT
import { writeFileSync } from "node:fs";
import { chromium, walk, device, fromRoom, backToRoom, pageHealth, count, reveal, toastText } from "./tasks_common.mjs";
const { BASE, OUT, record, save } = walk("tasks-group5");
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const CANARY = "SYNTHETIC-RUNBOOK-CANARY", PASS = "fixture-passphrase-7731", MAIL = "canary.fixture@example.invalid";
const BAD = OUT + "/damaged.vault.json";
writeFileSync(BAD, JSON.stringify({ format: "prometheus.continuity.vault", v: 1, salt: "AAAA", iv: "AAAA", ct: "not-a-ciphertext" }));

const APPS = {
  async privacy(page) {
    const at = await fromRoom(page, BASE, "privacy", 3);
    await page.waitForSelector("#v-acct-form", { state: "attached" }); await reveal(page, "#v-acct-form");
    need(await page.locator("#v-acct-form input[type=password]").count() === 0, "the account inventory asks for a password");
    const n0 = await count(page, "prometheus.privacy.accounts");
    await page.fill('#v-acct-form [name="service"]', "Synthetic Mail"); await page.fill('#v-acct-form [name="email"]', MAIL);
    await page.click("#v-acct-form button[type=submit]"); await page.waitForTimeout(400);
    need(await count(page, "prometheus.privacy.accounts") === n0 + 1, "the account was not inventoried");
    const keys = await page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem("prometheus.privacy.accounts") || "[]").slice(-1)[0]) || {}));
    need(!keys.some((k) => /pass|secret|token|pin|otp|code/i.test(k)), `an account row carries a secret field: ${keys.join(", ")}`);
    await page.reload({ waitUntil: "load" });
    need(await page.evaluate((m) => document.body.textContent.includes("Synthetic Mail"), MAIL), "the account is lost on reload");
    return { at, fields: keys };
  },
  async aegis(page, ctx) {
    const at = await fromRoom(page, BASE, "aegis", 2);
    await page.waitForSelector("#g-pol", { state: "attached" });
    const other = await ctx.newPage(); other.errors = []; other.on("pageerror", (e) => other.errors.push(String(e)));
    await other.goto(BASE + "pillars/aegis/#g-pol", { waitUntil: "load" }); await other.waitForTimeout(500);
    const add = async (p, carrier) => { await reveal(p, "#g-pol"); await p.fill('#g-pol [name="carrier"]', carrier); await p.fill('#g-pol [name="covers"]', "Synthetic cover (fixture)"); await p.fill('#g-pol [name="premium"]', "40"); await p.click("#g-pol button[type=submit]"); await p.waitForTimeout(400); };
    await add(page, "Synthetic Mutual A");
    await add(other, "Synthetic Mutual B");                                  // the second tab never reloaded after the first one wrote
    const carriers = await page.evaluate(() => JSON.parse(localStorage.getItem("prometheus.aegis.policies") || "[]").map((p) => p.carrier));
    need(carriers.includes("Synthetic Mutual A") && carriers.includes("Synthetic Mutual B"), `a stale tab overwrote a policy: ${carriers.join(", ")}`);
    await other.close();
    await page.reload({ waitUntil: "load" });
    need(await page.evaluate(() => document.body.textContent.includes("Synthetic Mutual B")), "the other tab's policy is not shown after reload");
    return { at, carriers };
  },
  async continuity(page, ctx) {
    const at = await fromRoom(page, BASE, "continuity", 1);
    await page.waitForSelector("#co-plain", { state: "attached" }); await reveal(page, "#co-plain");
    await page.fill("#co-plain", CANARY + "\nCall the plumber first."); await page.fill("#co-pass", PASS);
    await page.click("#co-btn-seal"); await page.waitForTimeout(1500);
    const sealed = await page.evaluate(() => localStorage.getItem("prometheus.continuity.vault"));
    need(sealed && !sealed.includes("SYNTHETIC-RUNBOOK") && !sealed.includes("plumber"), "the vault was not sealed, or its words are stored in the clear");
    await page.click("#co-btn-lock").catch(() => {}); await page.waitForTimeout(300);
    need(!(await page.inputValue("#co-plain")).includes(CANARY), "locking left the runbook in the editor");
    await page.fill("#co-pass", "wrong-passphrase-0000"); await page.click("#co-btn-unlock"); await page.waitForTimeout(1500);
    const wrong = await page.evaluate(() => document.body.innerText.match(/passphrase does not open this vault/i) ? "refused" : "");
    need(wrong === "refused" && !(await page.inputValue("#co-plain")).includes(CANARY), "a wrong passphrase was not refused cleanly");
    need(await page.evaluate(() => localStorage.getItem("prometheus.continuity.vault")) === sealed, "a wrong passphrase changed the vault");
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click("#co-btn-load")]);
    await chooser.setFiles(BAD); await page.waitForTimeout(1200);
    const said = await toastText(page);
    need(/nothing was changed/i.test(said), `a damaged vault file was not refused: "${said.slice(0, 120)}"`);
    need(await page.evaluate(() => localStorage.getItem("prometheus.continuity.vault")) === sealed, "a damaged file changed the vault");
    /* stale write: unlock here, change the vault in another tab, then try to seal here */
    await page.fill("#co-pass", PASS); await page.click("#co-btn-unlock"); await page.waitForTimeout(1500);
    need((await page.inputValue("#co-plain")).includes(CANARY), "the right passphrase does not open the vault");
    const other = await ctx.newPage(); await other.goto(BASE + "pillars/continuity/", { waitUntil: "load" }); await other.waitForTimeout(500);
    await other.fill("#co-pass", PASS); await other.click("#co-btn-unlock"); await other.waitForTimeout(1500);
    await other.fill("#co-plain", CANARY + "\nThe other tab's newer runbook."); await other.fill("#co-pass", PASS); await other.click("#co-btn-seal"); await other.waitForTimeout(1500);
    const newer = await page.evaluate(() => localStorage.getItem("prometheus.continuity.vault"));
    await other.close();
    await page.fill("#co-plain", CANARY + "\nThis tab's stale edit."); await page.fill("#co-pass", PASS); await page.click("#co-btn-seal"); await page.waitForTimeout(1500);
    const after = await page.evaluate(() => localStorage.getItem("prometheus.continuity.vault"));
    need(after === newer, "a stale tab sealed over the vault another tab had just changed");
    return { at, staleGuard: (await toastText(page)).slice(0, 100) };
  },
};
const ROOMOBJ = { privacy: 3, aegis: 2, continuity: 1 };

const browser = await chromium.launch();
for (const tag of ["phone", "desktop"]) {
  for (const [app, fn] of Object.entries(APPS)) {
    const { ctx, page } = await device(browser, tag, BASE);
    const logs = []; ctx.on("console", (m) => logs.push(m.text()));
    ctx.on("page", (p) => p.on("console", (m) => logs.push(m.text())));
    page.on("console", (m) => logs.push(m.text()));
    try {
      await page.goto(BASE + `pillars/${app}/`, { waitUntil: "load" }); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      const info = await fn(page, ctx);
      const leaked = logs.filter((l) => l.includes(CANARY) || l.includes(PASS) || l.includes(MAIL) || l.includes("wrong-passphrase-0000"));
      need(!leaked.length, `a secret reached the console: ${String(leaked[0] || "").slice(0, 80)}`);
      const health = await pageHealth(page);
      const back = await backToRoom(page, ROOMOBJ[app]);
      const ok = back.same && !health.sideways && !health.strayNull && !page.errors.length;
      record({ app, tag, pass: ok, detail: JSON.stringify({ ...info, consoleLines: logs.length, leaked: 0, health, back, errors: page.errors.slice(0, 2), transitionAborts: page.transitionAborts }) });
    } catch (e) { record({ app, tag, pass: false, detail: String(e.message || e).split("\n")[0].slice(0, 240) + (page.errors.length ? " | errors " + page.errors.slice(0, 2).join(" ; ") : "") }); }
    await ctx.close();
  }
}
await browser.close();
save();

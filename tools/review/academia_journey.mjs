// Browser walk of Academia's first workflow (V4.2): a synthetic passage marked in Calliope and a clipping at Athenaeum's
// question desk are in this browser; from the bridge lesson's sketch (#make) choose the Calliope mark, keep the suggested words,
// save and practise; answer one blank wrong; reload mid-session and resume on the same exercise; practise the missed word from
// the fresco (#missed) and clear it; make a typed exercise with its citation; remove one with undo; export; keyboard only on the
// card; offline reload. Serve the repo, then: node tools/review/academia_journey.mjs http://127.0.0.1:8390/ OUT
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://127.0.0.1:8390/", OUT = process.argv[3] || ".";
mkdirSync(OUT, { recursive: true });
const log = [];
const step = (k, v) => { log.push([k, v]); console.log("STEP", k, typeof v === "string" ? v : JSON.stringify(v)); };
const PASSAGE = "In December 1903 the Wright brothers flew four times at Kitty Hawk; what mattered most was the patient learning between the flights.";
const SEED = {
  "prometheus.calliope.shelf": [{ id: "s1", textId: "t-synthetic", title: "Notes on Early Flight (synthetic)", fileName: "flight.txt", kind: "txt", blocks: 12 }],
  "prometheus.calliope.marks": [{ id: "m1", textId: "t-synthetic", b: 3, quote: PASSAGE, at: "2026-12-17T08:00:00Z", chapter: "Chapter 2" }],
  "prometheus.athenaeum.desk": { slips: [{ id: "q1", ref: "idea/x", title: "Practice and memory (synthetic)", meta: "", locator: "idea/x#p2", quote: "Recall is strengthened by retrieval, not by rereading.", note: "", at: "2026-12-17T08:05:00Z" }] },
};

async function run(vp, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: tag === "phone", isMobile: tag === "phone", reducedMotion: tag === "phone" ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + "pillars/academia/", { waitUntil: "load" });
  const before = await page.evaluate((seed) => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v)); return Object.keys(seed).map((k) => localStorage.getItem(k)); }, SEED);
  // the room: the sketch opens #make
  await page.goto(BASE + "city-atlas/interiors/?room=academia&object=2", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": room object 2 (the sketch)", await page.getAttribute("#open", "href"));
  await page.click("#open");
  await page.waitForSelector(".ac-srcrow");
  step(tag + ": arrived", { hash: await page.evaluate(() => location.hash), sources: await page.locator(".ac-seg .btn").allInnerTexts() });
  await page.screenshot({ path: `${OUT}/${tag}-1-sources.png`, fullPage: false });
  await page.click(".ac-srcrow .btn");
  await page.waitForSelector(".ac-words");
  const chosen = await page.$$eval(".ac-w.on", (b) => b.map((x) => x.textContent));
  // add one more word by tap and take one away
  await page.locator(".ac-w", { hasText: /^patient$/ }).click();
  await page.locator(".ac-w.on").first().click();
  const final = await page.$$eval(".ac-w.on", (b) => b.map((x) => x.textContent));
  step(tag + ": words to recall", { suggested: chosen, final });
  await page.screenshot({ path: `${OUT}/${tag}-2-choose-words.png` });
  await page.click("#ac-save");
  await page.waitForSelector(".ac-blank");
  const words = await page.evaluate(() => { const ex = JSON.parse(localStorage.getItem("prometheus.academia.exercises"))[0]; const tk = ACADEMIA_PRACTICE.tokens(ex.text); return { cite: ex.cite, words: ex.blanks.map((i) => tk[i].t) }; });
  step(tag + ": saved with its citation", words.cite);
  // answer every blank right except the last; keyboard only (Enter moves on, checks at the last)
  const n = await page.locator(".ac-blank").count();
  for (let k = 0; k < n; k++) { await page.keyboard.type(k === n - 1 ? "wrongword" : words.words[k].toUpperCase()); await page.keyboard.press("Enter"); }
  await page.waitForSelector("#ac-next");
  step(tag + ": checked", await page.locator(".ac-result p").innerText());
  await page.screenshot({ path: `${OUT}/${tag}-3-checked.png` });
  // a second exercise, typed with its source, so a session has two
  await page.click('.tab[data-tab="make"]');
  await page.locator(".ac-seg .btn", { hasText: "Type or paste" }).click();
  await page.fill('input[name=ctitle]', "Lecture notes (synthetic)");
  await page.fill('input[name=loc]', "Week 3");
  await page.fill('textarea[name=text]', "Spaced retrieval in 1885: Ebbinghaus measured forgetting with nonsense syllables.");
  await page.click(".ac-typed button[type=submit]");
  await page.waitForSelector("#ac-save");
  await page.click("#ac-save");
  await page.waitForSelector(".ac-blank");
  // start "everything" and reload in the middle: it resumes on the same exercise
  await page.click("text=Stop for now");
  await page.locator(".ac-home .btn", { hasText: "Practise everything" }).click();
  await page.waitForSelector(".ac-blank");
  await page.keyboard.press("Enter");                         // blank 1 -> 2 without answering
  const t1 = await page.locator(".ac-card .ac-h").innerText(), k1 = await page.locator(".ac-card .kicker").innerText();
  await page.locator(".ac-blank").first().fill("x"); await page.click("#ac-check"); await page.waitForSelector("#ac-next"); await page.click("#ac-next");
  const t2 = await page.locator(".ac-card .ac-h").innerText(), k2 = await page.locator(".ac-card .kicker").innerText();
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector(".ac-card");
  step(tag + ": resume after reload", { first: [t1, k1], beforeReload: [t2, k2], afterReload: [await page.locator(".ac-card .ac-h").innerText(), await page.locator(".ac-card .kicker").innerText()] });
  await page.click("text=Stop for now");
  // the fresco: #missed, practise only the missed words, answer them right
  await page.goto(BASE + "city-atlas/interiors/?room=academia&object=3", { waitUntil: "load" });
  await page.waitForSelector("#open:not([hidden])");
  step(tag + ": room object 3 (the fresco)", await page.getAttribute("#open", "href"));
  await page.click("#open");
  await page.waitForSelector("#ac-missed");
  const missedLabel = await page.locator("#ac-missed").innerText();
  const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
  await page.screenshot({ path: `${OUT}/${tag}-4-missed.png` });
  await page.click("#ac-missed");
  let rounds = 0;
  while (await page.locator(".ac-card").count() && rounds < 6) {
    const ask = await page.evaluate(() => [...document.querySelectorAll(".ac-blank")].map((b) => { const exs = JSON.parse(localStorage.getItem("prometheus.academia.exercises")); const h = document.querySelector(".ac-card .ac-h").textContent; const ex = exs.find((x) => x.title === h); return ACADEMIA_PRACTICE.tokens(ex.text)[+b.dataset.i].t; }));
    const blanks = page.locator(".ac-blank");
    for (let k = 0; k < ask.length; k++) await blanks.nth(k).fill(ask[k]);
    await page.click("#ac-check"); await page.waitForSelector("#ac-next"); await page.click("#ac-next"); rounds++;
  }
  step(tag + ": missed practised", { label: missedLabel, focusedOnArrival: focused, rounds, now: await page.locator(".ac-home .sub").innerText(), missedButton: await page.locator("#ac-missed").count() });
  // the list: open the source link, remove and undo
  await page.click('.tab[data-tab="list"]');
  await page.waitForSelector(".ac-ex");
  const src = await page.locator(".ac-ex a.btn").first().getAttribute("href").catch(() => null);
  const nBefore = await page.locator(".ac-ex").count();
  await page.locator(".ac-ex").first().locator("button", { hasText: "Remove" }).click();
  const nGone = await page.locator(".ac-ex").count();
  await page.click(".ac-undo button");
  const nBack = await page.locator(".ac-ex").count();
  step(tag + ": list, source link, remove and undo", { src, nBefore, nGone, nBack, attemptsKept: await page.evaluate(() => JSON.parse(localStorage.getItem("prometheus.academia.attempts")).length) });
  await page.screenshot({ path: `${OUT}/${tag}-5-list.png` });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#ac-export")]);
  const file = OUT + `/${tag}-practice.json`; await dl.saveAs(file);
  const exp = JSON.parse(readFileSync(file, "utf8"));
  step(tag + ": export", { schema: exp.schema, exercises: exp.exercises.length, attempts: exp.attempts.length });
  // sources untouched
  const after = await page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), Object.keys(SEED));
  step(tag + ": Calliope and Athenaeum untouched", after.every((v, i) => v === before[i]));
  // offline: the service worker serves the page and its code
  await page.goto(BASE + "pillars/academia/", { waitUntil: "load" });
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch((e) => step(tag + ": offline reload error", String(e)));
  step(tag + ": offline", { tabs: await page.locator(".tab").count(), home: await page.locator(".ac-home .sub").innerText().catch(() => "missing") });
  await ctx.setOffline(false);
  // the stage signature and the page fits
  step(tag + ": stage + width", await page.evaluate(() => ({ reads: [...document.querySelectorAll(".pk-stage-reads *")].map((x) => x.textContent).filter(Boolean).slice(0, 6), sideways: document.documentElement.scrollWidth > innerWidth, strayNull: /\b(null|undefined|NaN)\b/.test(document.body.innerText) })));
  step(tag + ": errors", errors);
  await browser.close();
}
/* Every lesson on a clean device (21 Dec 2026): from its shelf item, and the first one from the gold button, with pictures.js held back so
   it lands after the lesson player (the order that once left an empty panel); its first question is answered and accepted. */
async function lessons() {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, hasTouch: true, isMobile: true, reducedMotion: "reduce", serviceWorkers: "block" }), page = await ctx.newPage(), errors = [], bad = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.route("**/academia/pictures.js", async (r) => { await new Promise((ok) => setTimeout(ok, 500)); await r.continue(); });
  await page.goto(BASE + "pillars/academia/", { waitUntil: "load" }); const ids = await page.evaluate(() => ACADEMIA_LESSONS.map((l) => l.id)); let done = 0;
  for (const id of ["", ...ids]) {
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto("about:blank"); await page.goto(BASE + "pillars/academia/", { waitUntil: "load" });
    const b = page.locator(id ? `.place-shelves [data-item$="/${id}"]` : ".place-now .place-go").first(); await b.scrollIntoViewIfNeeded(); await b.click(); const name = id || "Start";
    try {
      await page.waitForSelector(".ac-sheet .ac-teach", { timeout: 8000 }); const pics = await page.evaluate((k) => { const L = ACADEMIA.have(k || ACADEMIA_LEARN.sit.lesson); return [!!L.intro[0].pic, !!document.querySelector(".ac-pic svg > *")]; }, id); if (pics[0] !== pics[1]) bad.push(name + ": no picture");
      while (await page.locator(".ac-teach").count()) await page.click(".ac-next");
      const c = await page.evaluate(() => { const q = ACADEMIA_LEARN.sit.queue[0]; return ACADEMIA.have(q.split(":")[0]).byId[q]; });
      if ((await page.locator("#ac-q").innerText()) !== c.q) bad.push(name + ": wrong question");
      if (c.t === "choose") await page.evaluate((a) => [...document.querySelectorAll(".ac-choice")].find((x) => x.textContent === a).click(), c.a);
      else if (c.t === "type") { await page.fill(".ac-type", c.a[0]); await page.click(".ac-checkit"); }
      else if (c.t === "tap") { await page.locator(`.hit[data-p="${c.a[0]}"]`).focus(); await page.keyboard.press("Enter"); }
      else { for (const x of c.t === "order" ? c.a : c.a.map((p) => p[1])) await page.evaluate((t) => [...document.querySelectorAll(".ac-chip")].find((e) => e.textContent === t).click(), x); await page.click(".ac-checkit"); }
      await page.waitForSelector(".ac-told.ok", { timeout: 4000 }); done++;
    } catch (e) { bad.push(name + ": " + String(e).split("\n")[0].slice(0, 120)); }
  }
  step("lessons: opened and answered on a clean device", { opened: ids.length + 1, answered: done, bad, errors: errors.slice(0, 4) }); await browser.close(); if (bad.length || errors.length) process.exitCode = 1;
}
await lessons();
await run({ width: 390, height: 844 }, "phone");
await run({ width: 1366, height: 900 }, "desktop");
writeFileSync(OUT + "/journey.json", JSON.stringify(log, null, 1));

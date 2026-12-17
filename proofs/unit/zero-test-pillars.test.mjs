import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function evalBrowserScript(relPath, extra = {}) {
  const ctx = { window: {}, globalThis: {}, console, Date, JSON, Math, Object, Array, Number, String, Boolean, RegExp, Map, Set, Error, ...extra };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(readFileSync(resolve(ROOT, relPath), "utf8"), ctx);
  return ctx;
}

test("selling/calc.js computes verified eBay, Poshmark, and Swappa marketplace fees accurately", () => {
  const { SELLING } = evalBrowserScript("pillars/selling/calc.js");
  assert.ok(SELLING && SELLING.FEES && typeof SELLING.feeFor === "function");
  assert.equal(SELLING.FEES.ebay.pct, 13.6);
  // eBay $100: 13.6% + $0.40 = $14.00
  assert.equal(SELLING.feeFor(SELLING.FEES.ebay, 100), 14);
  // Poshmark under $15 flat $2.95 vs >= $15 at 20%
  assert.equal(SELLING.feeFor(SELLING.FEES.poshmark, 10), 2.95);
  assert.equal(SELLING.feeFor(SELLING.FEES.poshmark, 50), 10);
  // Swappa $100: 6.49% + $0.49 = $6.98
  assert.equal(SELLING.feeFor(SELLING.FEES.swappa, 100), 6.98);
});

test("hermes/billers.js loads 97 verified billers with domains and fraud/support metadata", () => {
  const { BILLERS } = evalBrowserScript("pillars/hermes/billers.js");
  assert.equal(BILLERS.length, 97);
  for (const b of BILLERS) {
    assert.ok(b.b && Array.isArray(b.d) && b.d.length >= 1, `Invalid biller entry: ${JSON.stringify(b)}`);
  }
  const chase = BILLERS.find((b) => b.b === "Chase");
  assert.ok(chase && chase.ph && chase.pu && chase.d.includes("chase.com"));
});

test("games/games-data.js loads verified game library with quotes and dates", () => {
  const { GAMES_DATA } = evalBrowserScript("pillars/games/games-data.js");
  assert.ok(Array.isArray(GAMES_DATA.games) && GAMES_DATA.games.length >= 15);
  const wow = GAMES_DATA.games.find((g) => g.title === "World of Warcraft");
  assert.ok(wow && wow.status === "playing" && wow.hisTake.length > 10);
});

test("polis/kern-rules.js loads sourced Kern County ordinances with code sections and URLs", () => {
  const { POLIS_KERN_RULES } = evalBrowserScript("pillars/polis/kern-rules.js");
  assert.ok(Array.isArray(POLIS_KERN_RULES) && POLIS_KERN_RULES.length >= 20);
  for (const r of POLIS_KERN_RULES) {
    assert.ok(r.topic && r.rule && r.url && r.url.startsWith("http"), `Unsourced rule: ${JSON.stringify(r)}`);
  }
});

test("Mythos keeps private seeds off Pages and merges dated archive records once by id", () => {
  const { MythosArchive: A } = evalBrowserScript("pillars/mythos/archive.js");
  assert.throws(() => readFileSync(resolve(ROOT, "pillars/mythos/canon-data.js")), {code:"ENOENT"});
  for (const path of ["sw.js","pillars/mythos/index.html","pillars/mythos/app.js"])
    assert.doesNotMatch(readFileSync(resolve(ROOT,path),"utf8"), /canon-data[.]js|MYTHOS_CANON/);
  const entries = Array.from({length:8}, (_,i)=>({id:"fixture"+i,title:"Story "+i,updated:"2024-01-01",future:{i}}));
  const data = A.inspect({schema:"mythos-private-archive/1",entries});
  const local = {...entries[0],title:"Local edit"};
  const {merged} = A.plan("entries",JSON.stringify([local]),data.entries);
  assert.equal(merged.length,8);
  assert.equal(merged[0].title,local.title);
  assert.equal(merged[7].future.i,7);
  assert.equal(A.plan("entries",JSON.stringify(merged),entries).extra.length,0);
  assert.throws(()=>A.plan("entries","broken",entries));
  assert.throws(()=>A.plan("entries",null,[local,local]));
  assert.throws(()=>A.plan("worlds",null,[]));
});

test("sylade (presence) pillar.json manifest is valid and keeps zero private leakage contract", () => {
  const pj = JSON.parse(readFileSync(resolve(ROOT, "pillars/sylade/pillar.json"), "utf8"));
  assert.equal(pj.id, "sylade");
  assert.equal(pj.state, "live");
  assert.equal(pj.route, "pillars/sylade/");
  assert.ok(pj.signature.toLowerCase().includes("zero private leakage"));
});

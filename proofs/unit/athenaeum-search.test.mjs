// Athenaeum's search finds what a person can read (22 Dec 2026): searching the example set for "vault" used to list 10 ideas whose
// visible words never say "vault" (the match was in hidden placeholder notes and import bookkeeping), so every result looked wrong.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = (file) => { const w = {}; new Function("window", "globalThis", readFileSync(new URL("../../pillars/athenaeum/" + file, import.meta.url), "utf8"))(w, w); return w; };
const { VAULT } = load("vault.js"), IDEAS = load("ideas-seed.js").ATHENAEUM_IDEAS;
const placeholder = (t) => /^Example note\b/.test(String(t || ""));
const visible = (i) => [i.title, placeholder(i.body) ? "" : i.body, ...(i.tags || []), ...(i.chain || []).filter((c) => !placeholder(c.text)).map((c) => c.text)].join(" ").toLowerCase();

test("every idea a search returns shows the words searched for", () => {
  for (const q of ["vault", "chatgpt", "extraction", "history", "titan", "ai", "energy"]) {
    const hits = VAULT.search(IDEAS, q);
    for (const i of hits) assert.ok(visible(i).includes(q), `"${q}" returned "${i.title}", which never shows it`);
    assert.equal(hits.length, IDEAS.filter((i) => visible(i).includes(q)).length, `"${q}" misses an idea that shows it`);
  }
  assert.equal(VAULT.search(IDEAS, "vault").length, 0);
});

test("a refinement he typed is found; a placeholder note is not; a shelf entry is searched whole", () => {
  const mine = { id: "x", title: "Second readers for every audit", body: "Blind audits.", tags: ["ai"], created: "2026-11-13", chain: [{ date: "2026-11-13", text: "The second reader must not see the first reader's notes.", by: "owner" }, { date: "2026-11-14", text: "Example note. linked idea vault reader" }] };
  assert.deepEqual(VAULT.search([mine], "first reader").map((i) => i.id), ["x"]);
  assert.deepEqual(VAULT.search([mine], "vault"), []);
  assert.deepEqual(VAULT.search([{ title: "SPQR", author: "Mary Beard", kind: "book", chain: "Rome → Republic → Empire" }], "beard").length, 1);
  assert.equal(VAULT.search(IDEAS, "").length, IDEAS.length);
});

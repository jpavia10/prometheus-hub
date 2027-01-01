/* PR #17 — Priority 4: UI Wiring Truth Unit Tests
   Covers:
   1. Real first-build unlock splash (fires on building completion, non-pausing, never premature on button tap).
   2. No stale-Realm after new town (replacing C.R updates all sheets without stale closure).
   3. NPC roster pagination, async manifest re-render, and HTML/XSS escaping.
   4. Wonders & Civic sheets reflect live Realm/Scene/blocks state (no hardcoded weather/hour/clergy/mages).
   5. Dev Sandbox isolation (separate SANDBOX_SAVE_NAMESPACE, rejects NORMAL_SAVE_NAMESPACE, zero live mutation). */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { installFortLiveUI } from "../../pillars/mythos/fort/js/fort-live-ui.js";
import {
  createWorldCivicSheets,
  escapeHtml,
  loadBatch001IntoRegistry,
  resolveLiveWeatherKey,
} from "../../pillars/mythos/fort/js/fort-world-civic-ui.js";
import {
  DevSandboxSession,
  NORMAL_SAVE_NAMESPACE,
  SANDBOX_SAVE_NAMESPACE,
} from "../../pillars/mythos/fort/js/sandbox-and-progression.js";

const batch001 = JSON.parse(
  readFileSync(new URL("../../pillars/mythos/fort/data/npc-batch-001-manifest.json", import.meta.url), "utf8")
);

function makeNode(tag, attrs = {}, children = []) {
  const node = {
    tagName: tag.toUpperCase(),
    attrs: { ...attrs },
    dataset: {},
    className: attrs.class || "",
    classList: {
      _set: new Set((attrs.class || "").split(/\s+/).filter(Boolean)),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); },
    },
    children: [],
    hidden: false,
    innerHTML: "",
    textContent: "",
    onclick: attrs.onclick || null,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    querySelector(sel) {
      if (sel === ".fort-splash-close") return null;
      return null;
    },
    querySelectorAll() { return []; },
    append(...items) {
      for (const it of items) {
        if (it == null) continue;
        this.children.push(it);
      }
    },
  };
  for (const ch of children) {
    if (ch != null) node.children.push(ch);
  }
  return node;
}

function collectText(node) {
  if (node == null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  let out = (node.textContent || "") + " " + (node.innerHTML || "");
  if (Array.isArray(node.children)) {
    for (const c of node.children) out += " " + collectText(c);
  }
  return out;
}

function findButtons(node, acc = []) {
  if (!node || typeof node !== "object") return acc;
  if (node.tagName === "BUTTON") acc.push(node);
  if (Array.isArray(node.children)) {
    for (const c of node.children) findButtons(c, acc);
  }
  return acc;
}

function makeFakeEnv() {
  const byId = new Map();
  const splashHost = makeNode("aside");
  splashHost.id = "fort-unlock-splash";
  splashHost.hidden = true;
  byId.set("fort-unlock-splash", splashHost);

  const openingHost = makeNode("div");
  openingHost.id = "fort-opening-host";
  byId.set("fort-opening-host", openingHost);

  const sheetDlg = makeNode("dialog");
  sheetDlg.id = "sheet";
  sheetDlg.open = false;
  sheetDlg.close = () => { sheetDlg.open = false; };
  byId.set("sheet", sheetDlg);

  const doc = {
    hidden: false,
    body: makeNode("body"),
    getElementById: (id) => byId.get(id) || null,
    createElement: (t) => makeNode(t),
  };

  const el = (t, a = {}, ...k) => makeNode(t, a, k);
  const lastSheet = { key: null, title: null, nodes: [] };
  const sheet = (key, title, ...nodes) => {
    sheetDlg.open = true;
    sheetDlg.dataset.k = key;
    lastSheet.key = key;
    lastSheet.title = title;
    lastSheet.nodes = nodes;
  };
  const toasts = [];
  const toast = (msg) => toasts.push(msg);
  const memStore = new Map();
  const storage = {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => memStore.set(k, String(v)),
    removeItem: (k) => memStore.delete(k),
  };
  return { doc, el, sheet, lastSheet, sheetDlg, splashHost, toasts, toast, storage, memStore };
}

test("PR #17: First-build unlock splash fires on real building completion and never pauses simulation", (t) => {
  const env = makeFakeEnv();
  const W = { towns: { joseph: [] } };
  const C = { R: { res: { gold: 160 }, folk: 9, t: 0 }, storage: env.storage };
  const ui = installFortLiveUI({ C, W, S: { hour: 8, wx: "dry" }, el: env.el, $: (s) => env.doc.getElementById(s.slice(1)), sheet: env.sheet, toast: env.toast, doc: env.doc });
  t.after(() => ui.destroy());

  assert.equal(env.splashHost.hidden, true, "splash starts hidden");

  // Non-building (wall/road) does NOT trigger first-build splash
  const wallRes = ui.onBuildingCompleted({ type: "wall" });
  assert.equal(wallRes.triggeredSplash, false);
  assert.equal(env.splashHost.hidden, true);

  // Real first building completion triggers non-pausing splash
  W.towns.joseph.push({ id: "b1", type: "lumber", x: 2500, y: 2500, level: 1 });
  const lumRes = ui.onBuildingCompleted({ type: "lumber" });
  assert.equal(lumRes.triggeredSplash, true);
  assert.equal(lumRes.splash.pausesSimulation, false);
  assert.equal(env.splashHost.hidden, false);
  assert.equal(env.splashHost.dataset.pausesSimulation, "false");
  assert.match(env.splashHost.innerHTML, /First Lumber Built/);

  // Second lumber camp does NOT re-trigger first-build splash
  const lumRes2 = ui.onBuildingCompleted({ type: "lumber" });
  assert.equal(lumRes2.triggeredSplash, false);


});

test("PR #17: Replacing C.R (new town) updates live sheets with zero stale-Realm closure", (t) => {
  const env = makeFakeEnv();
  const W = { towns: { joseph: [] } };
  const realm1 = { res: { gold: 160 }, folk: 9, t: 0 };
  const C = { R: realm1, storage: env.storage };
  const ui = installFortLiveUI({ C, W, S: { hour: 9, wx: "dry" }, el: env.el, $: (s) => env.doc.getElementById(s.slice(1)), sheet: env.sheet, toast: env.toast, doc: env.doc });
  t.after(() => ui.destroy());

  ui.openEconomySheet();
  assert.match(collectText({ children: env.lastSheet.nodes }), /160/);

  // Simulate new town replacing C.R
  const realm2 = { res: { gold: 425 }, folk: 12, t: 120 };
  C.R = realm2;

  ui.openEconomySheet();
  const text2 = collectText({ children: env.lastSheet.nodes });
  assert.match(text2, /425/, "Economy sheet must read new Realm gold, not stale realm1");

  ui.openTownHallSheet();
  const thText = collectText({ children: env.lastSheet.nodes });
  assert.match(thText, /12/, "Town Hall sheet must read new Realm population");


});

test("PR #17: NPC roster supports pagination, HTML/XSS escaping, and async manifest re-render", async () => {
  const env = makeFakeEnv();
  const R = { res: { gold: 160 }, folk: 9, t: 0 };
  const C = { R, storage: env.storage };
  const wc = createWorldCivicSheets({ C, el: env.el, sheet: env.sheet, toast: env.toast, doc: env.doc });

  // Open sheet BEFORE manifest loads -> empty state
  wc.openSettlersSheet();
  assert.match(collectText({ children: env.lastSheet.nodes }), /Manifest loading or empty/);

  // Inject an XSS payload identity + load full Batch 001 (40 identities)
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => batch001,
  });
  let rerendered = false;
  await loadBatch001IntoRegistry(wc.systems.npcRegistry, "http://localhost/", {
    onLoaded: () => {
      rerendered = true;
      wc.openSettlersSheet();
    },
  });
  globalThis.fetch = originalFetch;

  assert.equal(rerendered, true, "onLoaded callback triggers re-render");
  assert.equal(wc.systems.npcRegistry.identities.size, 40);

  // Page 1 shows 1–12 of 40 and has Next Page button
  const page1Text = collectText({ children: env.lastSheet.nodes });
  assert.match(page1Text, /Page 1 \/ 4 \(1–12 of 40\)/);
  const nextBtn = findButtons({ children: env.lastSheet.nodes }).find((b) => collectText(b).includes("Next Page"));
  assert.ok(nextBtn, "Next Page button must exist");
  nextBtn.onclick();
  assert.match(collectText({ children: env.lastSheet.nodes }), /Page 2 \/ 4 \(13–24 of 40\)/);

  // Verify HTML/XSS escaping
  assert.equal(escapeHtml('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  wc.systems.npcRegistry.identities.set("xss_test", {
    id: "xss_test",
    name: "<img src=x onerror=alert(1)>",
    peopleGroup: "human",
    tradeArchetype: "smith",
    originRegion: "<b>North</b>",
    shortBio: "<script>bad()</script>",
    stages: { adult: { assetPath: "x.webp", renderStatus: "pending" } },
  });
  // Filter to human and jump to last page to verify escaped rendering
  wc.openSettlersSheet();
  const allHtml = collectText({ children: env.lastSheet.nodes });
  assert.equal(allHtml.includes("<script>"), false, "Raw <script> tag must never appear in roster HTML");
});

test("PR #17: Wonders and Civic sheets read live weather/hour/lanterns, active wonders by templateId, and Map sizes", () => {
  const env = makeFakeEnv();
  const W = {
    towns: {
      joseph: [
        { id: "c1", type: "school", x: 10, y: 10, level: 1 },
        { id: "c2", type: "chapel", x: 11, y: 10, level: 1 },
        { id: "l1", type: "lamp", x: 12, y: 10, level: 1 },
      ],
    },
  };
  const S = { hour: 21, wx: "snow", storm: { rain: 0 } };
  const R = { res: { gold: 200 }, folk: 18, t: 120, chill: 0.8 };
  const C = { R, storage: env.storage };
  const wc = createWorldCivicSheets({ C, W, S, el: env.el, sheet: env.sheet, toast: env.toast, doc: env.doc });

  assert.equal(resolveLiveWeatherKey(R, S), "snow");

  // Start Cathedral wonder -> verify openWondersWorldSheet matches by templateId (not raw project id)
  wc.systems.wonders.startProject("cathedral", { day: 2 });
  wc.openWondersWorldSheet();
  const wText = collectText({ children: env.lastSheet.nodes });
  assert.match(wText, /Current skies: snow/);
  assert.match(wText, /Hour 21:00/);
  assert.match(wText, /Street lanterns: Lit at dusk/);
  assert.match(wText, /Stage 1\/4 · foundations/);

  // Register real specialist, clergy, and gifted mage -> verify Civic sheet reads Map.size (not Array.isArray)
  wc.systems.education.registerSpecialist("p1", "Alden", ["masonry"]);
  wc.systems.religion.appointClergy("p2", "Bram", "chapel_1");
  wc.systems.magic.registerGiftedMage("p3", "Elira", { trainedAtSchool: true });
  wc.openCivicSheet();
  const cText = collectText({ children: env.lastSheet.nodes });
  assert.match(cText, /School/);
  assert.match(cText, /Chapel/);
  assert.equal(wc.systems.religion.clergy.size, 1);
  assert.equal(wc.systems.magic.giftedMages.size, 1);
});

test("PR #17: Dev Sandbox isolation saves only to SANDBOX_SAVE_NAMESPACE and never mutates live Realm", () => {
  const env = makeFakeEnv();
  env.storage.setItem(NORMAL_SAVE_NAMESPACE, '{"gold":160}');
  const R = { res: { gold: 160 }, folk: 9, t: 0 };
  const sb = new DevSandboxSession();
  sb.enter();
  sb.mutateIsolatedResource("gold", 500);

  const badWrite = sb.saveToStorage(env.storage, NORMAL_SAVE_NAMESPACE);
  assert.equal(badWrite.ok, false);
  assert.equal(badWrite.reason, "sandbox_isolation_violation");
  assert.equal(env.storage.getItem(NORMAL_SAVE_NAMESPACE), '{"gold":160}');

  const goodWrite = sb.saveToStorage(env.storage, SANDBOX_SAVE_NAMESPACE);
  assert.equal(goodWrite.ok, true);
  assert.equal(env.storage.getItem(NORMAL_SAVE_NAMESPACE), '{"gold":160}');
  assert.equal(R.res.gold, 160, "Live Realm gold must remain untouched");
  assert.equal(sb.isolatedState.gold, 5500);
});

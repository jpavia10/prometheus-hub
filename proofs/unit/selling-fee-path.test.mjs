import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

function mountSellingApp() {
  const calcCode = fs.readFileSync("pillars/selling/calc.js", "utf8");
  const appCode = fs.readFileSync("pillars/selling/app.js", "utf8");

  const makeEl = (tag, init = {}) => {
    const listeners = {};
    const el = {
      tag,
      value: init.value ?? "",
      defaultValue: init.value ?? "",
      innerHTML: "",
      dataset: {},
      style: {},
      children: [],
      append(...nodes) { this.children.push(...nodes); },
      appendChild(n) { this.children.push(n); return n; },
      addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
      dispatch(ev, extra = {}) {
        const event = { target: this, preventDefault() {}, ...extra };
        for (const fn of listeners[ev] || []) fn(event);
      },
      select() {},
    };
    return el;
  };

  const fields = {
    title: makeEl("input", { value: "" }),
    batch: makeEl("input", { value: "" }),
    price: makeEl("input", { value: "" }),
    feePct: makeEl("input", { value: "" }),
    feeFixed: makeEl("input", { value: "0" }),
    shipEst: makeEl("input", { value: "0" }),
    packaging: makeEl("input", { value: "0" }),
  };
  const presetSelect = makeEl("select", { value: "" });
  const form = Object.assign(makeEl("form"), fields, {
    reset() {
      for (const k of Object.keys(fields)) fields[k].value = fields[k].defaultValue;
      presetSelect.value = "";
    },
  });
  const supFields = { name: makeEl("input"), qty: makeEl("input"), min: makeEl("input") };
  const supForm = Object.assign(makeEl("form"), supFields, { reset() {} });

  const nodes = {
    "#app": makeEl("div"),
    "#s-form": form,
    "#s-fee-preset": presetSelect,
    "#s-preview": makeEl("div"),
    "#s-copy-box": makeEl("textarea"),
    "#s-copy-btn": makeEl("button"),
    "#s-sup-form": supForm,
    "#s-sup-list": makeEl("div"),
    "#s-batches": makeEl("div"),
    "#s-list": makeEl("div"),
    "#s-sum": makeEl("div"),
    "#s-drift": makeEl("div"),
    "#s-stale": makeEl("div"),
    "#s-goal": makeEl("div"),
    "#export": makeEl("button"),
    "#import": makeEl("button"),
    "#sc-p": makeEl("input"),
    "#sc-sh": makeEl("input"),
    "#sc-dim": makeEl("input"),
    "#sc-lb": makeEl("input"),
    "#sc-out": makeEl("div"),
  };

  const added = [];
  const toasts = [];
  const mem = new Map();
  const storeObj = {
    list: (k) => (k === "items" ? [...added] : []),
    get: (k) => mem.get(k),
    set: (k, v) => { mem.set(k, v); return true; },
    add: (k, rec) => { const item = { id: "id-" + (added.length + 1), ...rec }; if (k === "items") added.push(item); return item; },
    remove: () => {},
    dump: () => "{}",
    load: () => {},
  };

  const sandbox = {
    console,
    Math,
    Number,
    String,
    Object,
    Array,
    Date,
    JSON,
    RegExp,
    Promise,
    fetch: () => Promise.resolve({ ok: false }),
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
    document: { execCommand: () => {} },
    PK: {
      $: (sel) => nodes[sel] || null,
      h: (tag, attrs, ...children) => ({ tag, attrs, children }),
      money: (n) => "$" + Number(n || 0).toFixed(2),
      day: () => "2026-12-20",
      toast: (msg) => toasts.push(msg),
      store: () => storeObj,
      download: () => {},
      pickFile: async () => null,
      field: () => {},
      G: { line: () => [] },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(calcCode, sandbox, { filename: "pillars/selling/calc.js" });
  vm.runInContext(appCode, sandbox, { filename: "pillars/selling/app.js" });
  return { SELLING: sandbox.SELLING, form, fields, presetSelect, nodes, added, toasts };
}

test("calc.js preserves existing records/presets and does not invent 10% for missing feePct", () => {
  const { SELLING } = mountSellingApp();
  const plain = (r) => ({ fee: r.fee, net: r.net });
  // Existing records & preset rules stay identical
  assert.deepEqual(plain(SELLING.net({ price: 100, feeRule: "ebay", shipping: 0, packaging: 0 })), { fee: 14, net: 86 });
  assert.deepEqual(plain(SELLING.net({ price: 100, feePct: 10, shipping: 5, packaging: 1 })), { fee: 10, net: 84 });
  assert.deepEqual(plain(SELLING.net({ price: 100, fee: 12, shipping: 8, packaging: 0 })), { fee: 12, net: 80 });
  // Explicit 0% is valid
  assert.deepEqual(plain(SELLING.net({ price: 100, feePct: 0, shipping: 5, packaging: 0 })), { fee: 0, net: 95 });
  // Missing or blank feePct must NOT fabricate a 10% fee or net
  assert.deepEqual(plain(SELLING.net({ price: 100, shipping: 0, packaging: 0 })), { fee: null, net: null });
  assert.deepEqual(plain(SELLING.net({ price: 100, feePct: "", shipping: 0, packaging: 0 })), { fee: null, net: null });
});

test("preset -> Custom clears dataset.rule without silently selecting presets[0]", () => {
  const { form, fields, presetSelect } = mountSellingApp();
  // Pick preset index 1 (Mercari: 10%, $0 fixed, rule: mercari)
  presetSelect.value = "1";
  presetSelect.dispatch("change");
  assert.equal(String(fields.feePct.value), "10");
  assert.equal(form.dataset.rule, "mercari");

  // Switch back to Custom fee (value "")
  presetSelect.value = "";
  presetSelect.dispatch("change");
  assert.equal(form.dataset.rule, undefined);
  assert.notEqual(String(fields.feePct.value), "13.6", "must not overwrite with presets[0] (eBay 13.6%)");
});

test("blank fee does not fabricate preview net or submit; explicit 0% works; reset clears preset state", () => {
  const { form, fields, presetSelect, nodes, added, toasts } = mountSellingApp();

  // 1. Blank fee with price = 100: preview must NOT show $0.00 fee / $100.00 net
  fields.title.value = "Synthetic Camera";
  fields.price.value = "100";
  fields.feePct.value = "";
  fields.price.dispatch("input");
  assert.doesNotMatch(nodes["#s-preview"].innerHTML, /Projected net:.*\$100\.00/);
  assert.match(nodes["#s-preview"].innerHTML, /Enter a Fee %|platform preset/i);

  // 2. Submit with blank fee must be blocked (no item added)
  form.dispatch("submit");
  assert.equal(added.length, 0);
  assert.ok(toasts.some((m) => /fee/i.test(m)), "expected toast explaining missing fee");

  // 3. Explicit 0% fee previews honestly and submits feePct: 0
  fields.feePct.value = "0";
  fields.feePct.dispatch("input");
  assert.match(nodes["#s-preview"].innerHTML, /Projected fee:.*\$0\.00.*Projected net:.*\$100\.00/);
  form.dispatch("submit");
  assert.equal(added.length, 1);
  assert.equal(added[0].feePct, 0);
  assert.equal(added[0].feeRule, undefined);

  // 4. Preset submit + reset clears feePct, dataset.rule, presetSelect, and preview
  fields.title.value = "Synthetic Lens";
  fields.price.value = "100";
  presetSelect.value = "0";
  presetSelect.dispatch("change");
  assert.equal(form.dataset.rule, "ebay");
  form.dispatch("submit");
  assert.equal(added.length, 2);
  assert.equal(added[1].feeRule, "ebay");
  assert.equal(added[1].feePct, 13.6);
  assert.equal(fields.feePct.value, "");
  assert.equal(form.dataset.rule, undefined);
  assert.equal(presetSelect.value, "");
  assert.equal(nodes["#s-preview"].innerHTML, "");
});

test("feeFor returns 0 on non-positive prices, net rejects blank actual fees, and transitions guard missing fields/bus", () => {
  const { SELLING } = mountSellingApp();
  for (const key of ["ebay", "mercari", "facebook", "poshmark", "swappa"]) {
    assert.equal(SELLING.feeFor(SELLING.FEES[key], 0), 0, `${key} must not charge a fee on $0`);
    assert.equal(SELLING.feeFor(SELLING.FEES[key], -5), 0, `${key} must not charge a fee on negative price`);
  }
  const blankActual = SELLING.net({ price: 100, fee: "", shipping: 0, packaging: 0 });
  assert.equal(blankActual.fee, null);
  assert.equal(blankActual.net, null);
  const zeroActual = SELLING.net({ price: 100, fee: 0, shipping: 5, packaging: 0 });
  assert.equal(zeroActual.fee, 0);
  assert.equal(zeroActual.net, 95);

  const soldErr = SELLING.orderTransition({ id: "i1", stage: "listed" }, "sold", null, "2026-12-28");
  assert.equal(soldErr.ok, false);
  const shipErr = SELLING.orderTransition({ id: "i1", stage: "sold", soldPrice: 50 }, "shipped", undefined, "2026-12-28");
  assert.equal(shipErr.ok, false);
  const busErr = SELLING.payoutPlan({ id: "i1", stage: "shipped", orderVersion: 1, orderId: "order:i1", soldPrice: 50, feeActual: 5, shipActual: 4, packagingActual: 1 }, null);
  assert.equal(busErr.ok, false);
  assert.equal(busErr.error, "Payout ledger is unavailable.");
});

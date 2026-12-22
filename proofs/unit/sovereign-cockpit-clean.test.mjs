import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const SRC_PATH = path.resolve(process.cwd(), "kit/sovereign-cockpit.js");
const SRC = fs.readFileSync(SRC_PATH, "utf8");
const SELLING_CALC_PATH = path.resolve(process.cwd(), "pillars/selling/calc.js");
const SELLING_CALC = fs.existsSync(SELLING_CALC_PATH) ? fs.readFileSync(SELLING_CALC_PATH, "utf8") : "";

const LOADING_PILLARS = [
  "selling",
  "atlas",
  "aegis",
  "hermes",
  "privacy",
  "polis",
  "records",
  "argus",
  "icarus",
  "continuity"
];

function makeDomEnv(pillar, storageInit = {}, opts = {}) {
  const store = new Map(Object.entries(storageInit));
  const canvasTexts = [];

  class FakeClassList {
    constructor(el) { this.el = el; this.set = new Set(); }
    add(...cls) { cls.forEach((c) => c && this.set.add(c)); this.el._className = [...this.set].join(" "); }
    remove(...cls) { cls.forEach((c) => this.set.delete(c)); this.el._className = [...this.set].join(" "); }
    contains(c) { return this.set.has(c); }
    toggle(c, force) {
      const on = force !== undefined ? !!force : !this.set.has(c);
      if (on) this.set.add(c); else this.set.delete(c);
      this.el._className = [...this.set].join(" ");
      return on;
    }
  }

  class FakeNode {
    constructor(tag, nodeType = 1) {
      this.tagName = (tag || "").toUpperCase();
      this.nodeType = nodeType;
      this.children = [];
      this.attrs = {};
      this.dataset = {};
      this.style = {};
      this._text = "";
      this._className = "";
      this.classList = new FakeClassList(this);
      this.value = "";
      this.disabled = false;
      this.parentNode = null;
      this._listeners = {};
    }
    get className() { return this._className; }
    set className(v) {
      this._className = String(v || "");
      this.classList.set = new Set(this._className.split(/\s+/).filter(Boolean));
    }
    get textContent() {
      if (this.nodeType === 3) return this._text;
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map((c) => c.textContent).join("");
    }
    set textContent(v) {
      this._text = String(v ?? "");
      this.children = [];
    }
    get firstChild() { return this.children[0] || null; }
    setAttribute(k, v) {
      if (!/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(String(k))) {
        const err = new Error(`InvalidCharacterError: Failed to execute 'setAttribute' on 'Element': '${k}' is not a valid attribute name.`);
        err.name = "InvalidCharacterError";
        throw err;
      }
      this.attrs[k] = String(v);
      if (k === "value") this.value = String(v);
    }
    getAttribute(k) { return this.attrs[k] ?? null; }
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
    insertBefore(child, ref) {
      child.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    }
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); }
    querySelector(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children) {
          if (cls && c.classList && c.classList.contains(cls)) return c;
          if (!cls && c.tagName === sel.toUpperCase()) return c;
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    }
    getBoundingClientRect() { return { width: 520, height: 180, left: 0, top: 0 }; }
    getContext() {
      return {
        setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
        arc() {}, roundRect() {}, rect() {}, fill() {}, stroke() {}, fillRect() {},
        strokeRect() {}, setLineDash() {}, save() {}, restore() {}, translate() {},
        scale() {}, closePath() {},
        fillText(txt) { canvasTexts.push(String(txt)); },
        strokeText(txt) { canvasTexts.push(String(txt)); }
      };
    }
  }

  const app = new FakeNode("div");
  app.attrs.id = "app";
  const body = new FakeNode("body");
  body.dataset.pillar = pillar;
  body.appendChild(app);
  const docEl = new FakeNode("html");
  const timers = [];

  const document = {
    documentElement: docEl,
    body,
    getElementById(id) { return id === "app" ? app : null; },
    createElement(tag) { return new FakeNode(tag, 1); },
    createTextNode(t) { const n = new FakeNode("", 3); n._text = String(t); return n; }
  };

  const localStorage = {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); }
  };

  const windowObj = {
    document,
    localStorage,
    devicePixelRatio: 1,
    addEventListener() {},
    removeEventListener() {}
  };

  const sandbox = {
    window: windowObj,
    document,
    localStorage,
    console,
    Math, Date, Number, String, Array, Object, JSON, RegExp,
    parseInt, parseFloat, isNaN, isFinite,
    setTimeout(fn) { timers.push(fn); return timers.length; },
    clearTimeout() {}
  };

  if (opts.loadSellingCalc && SELLING_CALC) {
    vm.runInNewContext(SELLING_CALC, sandbox, { filename: "pillars/selling/calc.js" });
  }
  vm.runInNewContext(SRC, sandbox, { filename: "kit/sovereign-cockpit.js" });
  while (timers.length) timers.shift()();

  function collectText(node) {
    let out = [];
    if (node.nodeType === 3) out.push(node._text);
    else {
      if (node._text) out.push(node._text);
      for (const [k, v] of Object.entries(node.attrs || {})) {
        if (k === "aria-label" || k === "title") out.push(v);
      }
      for (const c of node.children) out = out.concat(collectText(c));
    }
    return out;
  }

  return {
    deck: app.querySelector(".pk-cockpit-deck"),
    domText: collectText(app).join(" "),
    canvasText: canvasTexts.join(" "),
    allText() { return collectText(app).join(" ") + " " + canvasTexts.join(" "); }
  };
}

for (const pillar of LOADING_PILLARS) {
  test(`sovereign-cockpit mounts cleanly on ${pillar} without InvalidCharacterError`, () => {
    const env = makeDomEnv(pillar, {}, { loadSellingCalc: pillar === "selling" });
    assert.ok(env.deck, `Expected .pk-cockpit-deck to mount on ${pillar}`);
  });
}

test("retired money pillar builder is removed from sovereign-cockpit", () => {
  const env = makeDomEnv("money");
  assert.equal(env.deck, null, "Retired money pillar should not mount");
});

test("selling cockpit derives Nov 2026 fees from SELLING.FEES and removes PirateShip/stale 13.25% rates", () => {
  const env = makeDomEnv("selling", {}, { loadSellingCalc: true });
  const all = env.allText();
  assert.doesNotMatch(all, /PirateShip|13\.25|~13%|10% \+ Pmt/i);
  // At $120 sale, $11 example shipping:
  // FB 10% ($12.00) -> $97.00; Mercari 10% ($12.00) -> $97.00; eBay 13.6% + $0.40 ($16.72) -> $92.28
  assert.match(all, /\$97\.00/);
  assert.match(all, /\$92\.28/);
});

test("records cockpit reads doc.due (matching pillars/records/app.js) in addition to doc.expires", () => {
  const soon = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const env = makeDomEnv("records", {
    "prometheus.records.docs": JSON.stringify([
      { id: "r1", title: "TK Packet", category: "school", due: soon }
    ])
  });
  assert.match(env.domText, /1 tracked renewal\(s\) falling inside the next 90 days/);
});

test("privacy cockpit uses 6-item S24_CHECKS denominator matching pillars/privacy/app.js", () => {
  const env = makeDomEnv("privacy", {
    "prometheus.privacy.s24": JSON.stringify({ "0": true, "1": true, "2": true })
  });
  const all = env.allText();
  assert.match(all, /3\/6/);
  assert.doesNotMatch(all, /\/50/);
});

test("polis cockpit starts at 0% on empty localStorage and reads prometheus.polis.wuiV1", () => {
  const emptyEnv = makeDomEnv("polis");
  assert.match(emptyEnv.canvasText, /PRC §4291: 0%/);
  const savedEnv = makeDomEnv("polis", {
    "prometheus.polis.wuiV1": JSON.stringify({
      z0_ember: true, z0_vents: true, z0_wood: true,
      z1_clean: true, z1_chimney: true,
      z2_mow: false
    })
  });
  assert.match(savedEnv.canvasText, /PRC §4291: 67%/);
});

test("argus removes 35.12°N wrong coordinate and continuity matches 250k PBKDF2-SHA256", () => {
  const argus = makeDomEnv("argus");
  assert.doesNotMatch(argus.allText(), /35\.12/);
  const cont = makeDomEnv("continuity");
  assert.match(cont.allText(), /250k PBKDF2-SHA256/);
  assert.doesNotMatch(cont.allText(), /600k PBKDF2-SHA256/);
});

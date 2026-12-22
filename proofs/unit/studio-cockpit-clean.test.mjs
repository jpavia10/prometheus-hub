import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const SRC_PATH = path.resolve(process.cwd(), "kit/studio-cockpit.js");
const SRC = fs.readFileSync(SRC_PATH, "utf8");

function makeDomEnv(pillar, storageInit = {}) {
  const store = new Map(Object.entries(storageInit));
  const canvasTexts = [];
  const listeners = [];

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
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      child.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    }
    addEventListener(ev, fn) {
      (this._listeners[ev] ||= []).push(fn);
    }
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
    getBoundingClientRect() { return { width: 520, height: 184, left: 0, top: 0 }; }
    getContext() {
      return {
        setTransform() {},
        clearRect() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        roundRect() {},
        rect() {},
        fill() {},
        stroke() {},
        fillRect() {},
        strokeRect() {},
        setLineDash() {},
        save() {},
        restore() {},
        translate() {},
        scale() {},
        closePath() {},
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
    addEventListener(ev, fn) { listeners.push([ev, fn]); },
    removeEventListener() {},
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    performance: { now: () => 1000 }
  };

  const sandbox = {
    window: windowObj,
    document,
    localStorage,
    console,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    JSON,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    performance: windowObj.performance,
    requestAnimationFrame: windowObj.requestAnimationFrame,
    cancelAnimationFrame: windowObj.cancelAnimationFrame,
    setTimeout(fn) { timers.push(fn); return timers.length; },
    clearTimeout() {},
    setInterval() { return 1; },
    clearInterval() {}
  };

  vm.runInNewContext(SRC, sandbox, { filename: "kit/studio-cockpit.js" });
  while (timers.length) {
    const fn = timers.shift();
    fn();
  }

  function collectAllText(node) {
    let out = [];
    if (node.nodeType === 3) out.push(node._text);
    else {
      if (node._text) out.push(node._text);
      for (const [k, v] of Object.entries(node.attrs || {})) {
        if (k === "aria-label" || k === "title") out.push(v);
      }
      for (const c of node.children) out = out.concat(collectAllText(c));
    }
    return out;
  }

  return {
    app,
    deck: app.querySelector(".pk-cockpit-deck"),
    domText: collectAllText(app).join(" "),
    canvasText: canvasTexts.join(" ")
  };
}

for (const pillar of ["piano", "games", "apollo", "mythos", "observatory", "kairos"]) {
  test(`studio-cockpit mounts cleanly on ${pillar} without InvalidCharacterError`, () => {
    const env = makeDomEnv(pillar);
    assert.ok(env.deck, `Expected .pk-cockpit-deck to mount on ${pillar}`);
  });
}

test("apollo cockpit removes invented 4,632 ft altitude, Na+ electrolyte, and Zone-2 BPM claims", () => {
  const emptyEnv = makeDomEnv("apollo");
  assert.ok(emptyEnv.deck, "Apollo cockpit must mount when empty");
  assert.match(emptyEnv.canvasText, /No Apollo day logged yet/);
  assert.doesNotMatch(emptyEnv.domText + " " + emptyEnv.canvasText, /4,632|Na\+|electrolyte|132.?146|Zone-2/i);

  const loggedEnv = makeDomEnv("apollo", {
    "prometheus.apollo.days": JSON.stringify([
      { date: "2026-12-21", sleep: 7.5, train: 30, water: 6 }
    ]),
    "prometheus.apollo.goals": JSON.stringify({ sleep: 7.5, train: 30, water: 8 })
  });
  assert.ok(loggedEnv.deck, "Apollo cockpit must mount when logged");
  const all = loggedEnv.domText + " " + loggedEnv.canvasText;
  assert.doesNotMatch(all, /4,632|Na\+|electrolyte|132.?146|Zone-2/i);
  assert.match(all, /7\.5\/7\.5 h/);
  assert.match(all, /30\/30 min/);
  assert.match(all, /6\/8 cups/);
});

test("observatory cockpit labels default Bayesian inputs as example calculator", () => {
  const env = makeDomEnv("observatory");
  assert.ok(env.deck, "Observatory cockpit must mount");
  assert.match(env.domText, /Example Calculator/);
  assert.match(env.domText, /Example Prior %:/);
  assert.match(env.domText, /Example Evidence LR:/);
  assert.doesNotMatch(env.domText, /Live Bayesian/);
});

test("kairos cockpit counts only open (!done) deadlines matching pillars/kairos/app.js", () => {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const iso = today.toISOString().slice(0, 10);
  const env = makeDomEnv("kairos", {
    "prometheus.bus.deadlines": JSON.stringify([
      { date: iso, title: "Open task", done: false },
      { date: iso, title: "Completed task", done: true }
    ])
  });
  assert.ok(env.deck, "Kairos cockpit must mount");
  assert.match(env.domText, /1 open cross-pillar bus deadline/);
});

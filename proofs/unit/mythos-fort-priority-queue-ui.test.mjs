/* fort124: Priority Queue UI controls, rank badges, Pause/Resume, and tap-safe live updates */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { worksPage, worksLive } from "../../pillars/mythos/fort/js/ledger.js";

function makeEl() {
  return function el(tag, attrs = {}, ...children) {
    const node = {
      tag,
      attrs: { ...attrs },
      className: attrs.class || "",
      dataset: {},
      style: { vars: {}, setProperty(k, v) { this.vars[k] = v; } },
      children: [],
      textContent: "",
      onclick: attrs.onclick || null,
      disabled: !!attrs.disabled,
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          if (!n || typeof n !== "object") return;
          if (sel === ".row.work[data-id]" && n.className.includes("row") && n.className.includes("work") && n.dataset.id) out.push(n);
          else if (sel === "small" && n.tag === "small") out.push(n);
          for (const c of n.children || []) walk(c);
        };
        walk(this);
        return out;
      },
      querySelector(sel) {
        const find = (n) => {
          if (!n || typeof n !== "object") return null;
          if (sel === ".goalsay" && n.className.includes("goalsay")) return n;
          if (sel === ".crewsay" && n.className.includes("crewsay")) return n;
          if (sel === ".q-rank" && n.className.includes("q-rank")) return n;
          if (sel === ".hold" && n.className.includes("hold")) return n;
          if (sel === ".first" && n.className.includes("first")) return n;
          if (sel === "em" && n.tag === "em") return n;
          if (sel === "i" && n.tag === "i") return n;
          for (const c of n.children || []) { const r = find(c); if (r) return r; }
          return null;
        };
        return find(this);
      },
    };
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith("data-")) node.dataset[k.slice(5)] = String(v);
    }
    for (const c of children) {
      if (c == null) continue;
      if (typeof c === "string") {
        node.textContent += c;
        node.children.push(c);
      } else {
        node.children.push(c);
      }
    }
    return node;
  };
}

test("fort124: worksPage renders rank badges (#1, #2), Do first, and Pause/Resume controls and updates in-place via worksLive", () => {
  const el = makeEl();
  const w1 = { k: "up", t: 5, T: 20, hands: 1, eta: 0, pri: 0, held: 0 };
  const w2 = { k: "up", t: 0, T: 30, hands: 0, eta: 0, pri: 0, held: 0 };
  const R = {
    free: false, crew: 2, has: {}, works: { a: w1, b: w2 },
    hands: () => 2,
    about: (id) => ({ id, type: id === "a" ? "house" : "warehouse", x: 10, y: 10 }),
    goal: () => ({ say: "Build a granary", now: 0, n: 1 }),
  };
  const order = () => Object.entries(R.works).sort((x, y) => (y[1].pri || 0) - (x[1].pri || 0));
  let heldCalls = 0, firstCalls = 0;
  const nodes = worksPage({
    el, R, order,
    name: (id) => (id === "a" ? "House" : "Warehouse"),
    go: () => {},
    first: (id, w) => { firstCalls++; w.pri = 10; w.held = 0; },
    hold: (id, w) => { heldCalls++; w.held = w.held ? 0 : 1; },
  });
  const root = el("div", {}, ...nodes);
  const rows = root.querySelectorAll(".row.work[data-id]");
  assert.equal(rows.length, 2, "two work rows rendered");
  assert.equal(rows[0].querySelector(".q-rank").textContent, "#1");
  assert.equal(rows[1].querySelector(".q-rank").textContent, "#2");
  assert.equal(rows[0].querySelector(".first").disabled, true, "top active row disables Do first");
  assert.equal(rows[1].querySelector(".first").disabled, false, "second row enables Do first");
  const holdBtn = rows[0].querySelector(".hold");
  assert.equal(holdBtn.textContent, "Pause");
  assert.equal(holdBtn.getAttribute("aria-pressed"), "false");
  // Trigger Pause
  holdBtn.onclick();
  assert.equal(heldCalls, 1);
  assert.equal(w1.held, 1);
  // worksLive updates row in-place without returning false (no DOM rebuild!)
  assert.equal(worksLive(root, R, order), true, "worksLive updates in place when order unchanged");
  assert.equal(holdBtn.textContent, "Resume");
  assert.equal(holdBtn.getAttribute("aria-pressed"), "true");
  // Trigger Do first on row 2
  rows[1].querySelector(".first").onclick();
  assert.equal(firstCalls, 1);
  assert.equal(w2.pri, 10);
  // Now order changed -> worksLive returns false so sheet re-sorts cleanly
  assert.equal(worksLive(root, R, order), false, "worksLive signals re-render only when row order changes");
});

test("fort124: main.js guards #card .job and #sheet-b live refreshes against rebuilding under an active tap", () => {
  const main = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(main, /if \(j && chosen && !j\.matches\(":active"\)\)/, "#card .job refresh guarded with !j.matches(':active')");
  assert.match(main, /!\(b && b\.matches\(":active"\)\) && !worksLive/, "worksSheet live refresh guarded with !b.matches(':active')");
  const css = fs.readFileSync("pillars/mythos/fort/fort.css", "utf8");
  assert.match(css, /\.row\.work \.first,\.row\.work \.hold\{[^}]*min-height:44px/, "priority queue buttons enforce 44px touch height");
});

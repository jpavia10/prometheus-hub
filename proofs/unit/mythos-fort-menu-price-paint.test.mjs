/* fort118: Menu tray price must restore base per-tile cost immediately after painting (never stay shifted to stroke total). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Menu } from "../../pillars/mythos/fort/js/menu.js";
import { costOf } from "../../pillars/mythos/fort/js/realm.js";
import { goodsOf } from "../../pillars/mythos/fort/js/goods.js";

function makeEl(tag, attrs = {}, ...kids) {
  const node = {
    tag,
    attrs: { ...attrs },
    className: attrs.class || "",
    hidden: !!attrs.hidden,
    textContent: "",
    children: [],
    classList: {
      set: new Set((attrs.class || "").split(/\s+/).filter(Boolean)),
      add(...c) { c.forEach((x) => this.set.add(x)); node.className = [...this.set].join(" "); },
      remove(...c) { c.forEach((x) => this.set.delete(x)); node.className = [...this.set].join(" "); },
      toggle(c, on) { if (on === undefined) on = !this.set.has(c); on ? this.set.add(c) : this.set.delete(c); node.className = [...this.set].join(" "); },
      contains(c) { return this.set.has(c); },
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        this.children.push(typeof it === "string" || typeof it === "number" ? { text: String(it) } : it);
      }
    },
    replaceChildren(...items) { this.children = []; this.append(...items); },
    querySelectorAll() { return []; },
  };
  node.append(...kids);
  return node;
}

function textOf(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (node.text !== undefined) return node.text;
  return (node.textContent || "") + (node.children || []).map(textOf).join(" ");
}

test("fort118: commitBulk in main.js passes null sum to hintLine so base price restores after paint", () => {
  const src = fs.readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
  const m = src.match(/function commitBulk\(up, tileList\) \{[\s\S]*?\n\}/);
  assert.ok(m, "commitBulk function found in main.js");
  assert.equal(m[0].includes("talOf(up)"), false, "commitBulk must not pass talOf(up) into hintLine after paint");
  assert.ok(m[0].includes("null, true"), "commitBulk restores base unit price while keeping Undo");
});

test("fort118: menu.tell shows stroke total during drag and restores exact base price on post-paint commit", () => {
  const wallBase = goodsOf(costOf("wall", 1), "wall", 1);
  const wallStroke = { stone: wallBase.stone * 10 };
  const fakeMenu = {
    el: makeEl,
    hint: makeEl("div"),
    put1: makeEl("button"),
    cost: makeEl("div", { class: "m-cost" }),
    faces: {
      bill: (g, o) => makeEl("span", { class: "bill" }, Object.entries(g).map(([k, v]) => `${v} ${o && o.names ? o.names(k) : k}`).join(", ")),
    },
    realm: () => ({ free: false, res: { stone: 9999, wood: 9999, food: 9999, iron: 9999, gold: 9999 } }),
    poor: Menu.prototype.poor,
  };

  // 1. Live drag shows 10-tile stroke total
  Menu.prototype.tell.call(fakeMenu, "wall", { word: "10 tiles marked out.", ghost: false, sum: 10, goods: wallStroke, how: "Drag to lay a line" });
  const dragText = textOf(fakeMenu.cost);
  assert.ok(dragText.includes("240"), `during drag shows stroke total (240), got: ${dragText}`);
  assert.ok(dragText.includes("all 10 together"), `during drag labels stroke count, got: ${dragText}`);

  // 2. Post-paint commit passes sum: null and base goods -> restores 24 stone base price per tile
  Menu.prototype.tell.call(fakeMenu, "wall", { word: "10 tiles marked out.", ghost: false, sum: null, goods: wallBase, how: "Drag to lay a line" });
  const postText = textOf(fakeMenu.cost);
  assert.ok(postText.includes("24") && postText.includes("a tile"), `after paint restores base price (24 stone a tile), got: ${postText}`);
  assert.equal(postText.includes("240"), false, `after paint must not retain stroke total, got: ${postText}`);
  assert.equal(postText.includes("together"), false, `after paint must not retain multi-tile label, got: ${postText}`);
});

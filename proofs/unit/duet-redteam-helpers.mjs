/* Shared helpers for Claude Duet's red team (DUET-3, 2026-12-12): a fake Web Storage that can refuse writes, a fake IndexedDB, and a
   loader that runs a browser module in a fresh vm context (the same approach as hub-redteam-store.test.mjs). */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boundedResource } from '../../deck/core/boot-resources.js';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export function storage(seed = {}, fail = () => false) {
  const m = new Map(Object.entries(seed));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null,
    setItem(k, v) { if (fail(k, String(v))) throw Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), _map: m };
}
export function load(file, names, globals) {
  const src = fs.readFileSync(path.join(root, file), 'utf8').replace(/\bexport\s+(?=(const|function|async function)\b)/g, '');
  // The VM exercises real storage logic; provide the exact new resource dependency.
  const moduleSrc = file === 'deck/core/reach.js' ? src.replace('import {boundedResource} from "./boot-resources.js";', '') : src;
  const ctx = vm.createContext({boundedResource,  console, setTimeout, clearTimeout, Promise, ...globals });
  return vm.runInContext(moduleSrc + '\n;({' + names + '})', ctx, { filename: file });
}
/* IndexedDB that opens and records every put; or, with refuse, fails to open (blocked, private mode, quota) */
export function fakeIndexedDB({ refuse = false, puts = [] } = {}) {
  return { open() {
    const r = {};
    setTimeout(() => {
      if (refuse) { r.error = new Error('The browser refused to open the archive'); if (r.onerror) r.onerror(); return; }
      r.result = { objectStoreNames: { contains: () => true }, close() {},
        transaction() { const t = { objectStore: () => ({ put: (rec) => puts.push(rec) }) }; setTimeout(() => t.oncomplete && t.oncomplete()); return t; } };
      if (r.onsuccess) r.onsuccess();
    });
    return r;
  } };
}

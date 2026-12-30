import test from "node:test";
import assert from "node:assert/strict";
const { Mine } = await import("../../pillars/mythos/fort/js/store.js");

const memStorage = () => { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v) }; };
const plot = { owner: "joseph", x0: 0, y0: 0, w: 600, h: 600 };

test("fort101: daily snapshot failure does not mark primary second copy as refused", async () => {
  const kv = new Map();
  const vault = {
    get: async (k) => kv.get(k),
    put: async (k, v) => { if (k.startsWith("day-")) throw new Error("quota"); kv.set(k, v); },
    keys: async () => [...kv.keys()],
    drop: async (k) => kv.delete(k),
  };
  const m = new Mine({ storage: memStorage(), vault, plot, now: () => "2026-12-26T20:00:00.000Z" });
  m.write(true);
  await m.vaultDone;
  assert.equal(m.second, true);
  assert.equal(m.secondError, "");
  assert.ok(kv.has("joseph"));
});

test("fort101: quota failure on primary second copy prunes old day-* snapshots and retries cleanly", async () => {
  const kv = new Map([["day-2026-12-01", "old1"], ["day-2026-12-02", "old2"]]);
  let quotaCleared = false;
  const vault = {
    get: async (k) => kv.get(k),
    put: async (k, v) => {
      if (k === "joseph" && !quotaCleared) {
        const err = new Error("quota exceeded"); err.name = "QuotaExceededError"; throw err;
      }
      kv.set(k, v);
    },
    keys: async () => [...kv.keys()],
    drop: async (k) => { kv.delete(k); if (![...kv.keys()].some((x) => x.startsWith("day-"))) quotaCleared = true; },
  };
  const m = new Mine({ storage: memStorage(), vault, plot, now: () => "2026-12-26T20:00:00.000Z" });
  m.write(true);
  await m.vaultDone;
  assert.equal(m.second, true);
  assert.ok(kv.has("joseph"));
  assert.equal(kv.has("day-2026-12-01"), false);
});

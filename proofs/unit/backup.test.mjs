import test from "node:test";
import assert from "node:assert/strict";
import { backupAll, previewRestore, restoreAll, rollbackRestore, EXCLUDED_EXTERNAL } from "../../deck/core/reach.js";

function installMockStorage(initialLocal = {}, initialSession = {}) {
  const mk = (seed) => {
    const m = new Map(Object.entries(seed).map(([k, v]) => [k, String(v)]));
    return {
      get length() { return m.size; },
      key(i) { return Array.from(m.keys())[i] ?? null; },
      getItem(k) { return m.has(k) ? m.get(k) : null; },
      setItem(k, v) { m.set(String(k), String(v)); },
      removeItem(k) { m.delete(String(k)); },
      clear() { m.clear(); },
      _dump() { return Object.fromEntries(m.entries()); },
    };
  };
  globalThis.localStorage = mk(initialLocal);
  globalThis.sessionStorage = mk(initialSession);
}

test("unified backupAll preserves prometheus.*, prom.deck.*, hearth.* and Argus photo blobs while excluding external sites", () => {
  const samplePhotos = [
    {
      id: "argus-photo-1",
      pillar: "Hearth",
      caption: "Deck East After L-Flashing",
      at: "2026-11-13T18:00:00.000Z",
      dhash: "a1b2c3d4e5f60718",
      grade: 94,
      pairId: "deck-east",
      pairRole: "after",
      width: 1200,
      height: 900,
      blobDataUrl: "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAACwAgCdASoBAAEALsA=",
    },
  ];
  installMockStorage({
    "prometheus.athenaeum.ideas": JSON.stringify([{ id: "idea-1", title: "Solar Tracker" }]),
    "prom.deck.profile": JSON.stringify({ name: "Joseph" }),
    "hearth.deck.stages.v1": JSON.stringify({ stage: 3 }),
    "prometheus.argus.idbSnapshot": JSON.stringify(samplePhotos),
    "unrelated.browser.pref": "keep-me",
  });

  const archive = backupAll();
  assert.equal(archive.format, "prometheus-device");
  assert.equal(archive.schema, "prometheus-backup");
  assert.equal(archive.v, 2);
  assert.equal(archive.idbCount, 1);
  assert.deepEqual(archive.excludedExternal, EXCLUDED_EXTERNAL);
  assert.ok(archive.integrity.startsWith("fnv2:"));
  assert.equal(archive.keys["unrelated.browser.pref"], undefined);
  assert.equal(archive.idb["prometheus-argus/photos"][0].blobDataUrl, samplePhotos[0].blobDataUrl);

  // Wipe prometheus stores (keeping unrelated key) and restore from archive
  installMockStorage({
    "unrelated.browser.pref": "still-here",
    "prometheus.athenaeum.ideas": JSON.stringify([{ id: "old", title: "Before Wipe" }]),
  });

  const preview = previewRestore(archive);
  assert.ok(preview.add.includes("prom.deck.profile"));
  assert.ok(preview.add.includes("hearth.deck.stages.v1"));
  assert.ok(preview.change.includes("prometheus.athenaeum.ideas"));
  assert.equal(preview.idbCount, 1);
  assert.deepEqual(preview.excludedExternal, ["titan", "midas"]);

  const restored = restoreAll(archive);
  assert.equal(restored.rollbackSaved, true);
  assert.equal(globalThis.localStorage.getItem("unrelated.browser.pref"), "still-here");
  assert.equal(JSON.parse(globalThis.localStorage.getItem("prometheus.athenaeum.ideas"))[0].title, "Solar Tracker");
  assert.equal(JSON.parse(globalThis.localStorage.getItem("prometheus.argus.idbSnapshot"))[0].blobDataUrl, samplePhotos[0].blobDataUrl);

  // Verify rollback restores prior state cleanly
  const rolledBack = rollbackRestore();
  assert.ok(rolledBack >= 1);
  assert.equal(JSON.parse(globalThis.localStorage.getItem("prometheus.athenaeum.ideas"))[0].title, "Before Wipe");
});

test("previewRestore rejects malformed backups and tampered integrity checksums", () => {
  installMockStorage({ "prometheus.kairos.events": "[]" });
  assert.throws(() => previewRestore(null), /not a valid/i);
  assert.throws(() => previewRestore({ format: "unknown", keys: {} }), /not a valid/i);

  const valid = backupAll();
  valid.keys["prometheus.kairos.events"] = '[{"id":"tampered"}]';
  assert.throws(() => previewRestore(valid), /integrity check failed/i);
});

test("kit/bus.js PB.dumpAll and PB.loadAll handle extended namespaces and Argus photo blobs", async () => {
  installMockStorage({
    "prometheus.kairos.events": JSON.stringify([{ id: "e1" }]),
    "prom.deck.profile": JSON.stringify({ name: "Joseph" }),
    "hearth.deck.stages.v1": JSON.stringify({ active: true }),
    "prometheus.argus.idbSnapshot": JSON.stringify([{ id: "p1", blobDataUrl: "data:image/png;base64,iVBOR==" }]),
  });
  await import("../../kit/bus.js");
  const device=globalThis.localStorage;device.setItem("prometheus.midas.summary","protected-current");device.setItem("tr_fixture","titan-current");
  const originalGet=device.getItem.bind(device);device.getItem=k=>{assert.ok(!["prometheus.midas.summary","tr_fixture"].includes(k));return originalGet(k);};
  const dump = globalThis.PB.dumpAll();
  assert.equal(dump.keys["prometheus.midas.summary"],undefined);assert.equal(dump.keys.tr_fixture,undefined);
  const legacy={format:"prometheus-device",keys:{"prometheus.midas.summary":"overwrite","tr_fixture":"overwrite","kin.asked":"[]"}};
  assert.equal(globalThis.PB.verifyBackup(legacy).protectedSkipped,2);assert.equal(globalThis.PB.loadAll(legacy),1);
  assert.equal(originalGet("prometheus.midas.summary"),"protected-current");assert.equal(originalGet("tr_fixture"),"titan-current");
  assert.equal(dump.format, "prometheus-device");
  assert.equal(dump.schema, "prometheus-backup");
  assert.deepEqual(dump.excludedExternal, ["titan", "midas"]);
  assert.equal(dump.idb["prometheus-argus/photos"].length, 1);

  globalThis.localStorage.clear();
  const count = globalThis.PB.loadAll(dump);
  assert.equal(count, 4);
  assert.equal(JSON.parse(globalThis.localStorage.getItem("hearth.deck.stages.v1")).active, true);
});

test("backupAll retains Kin keys and skips Titan and Midas before reading protected device values", () => {
  installMockStorage({
    "kin.asked": JSON.stringify(["Q12"]),
    "kin.lineage.view": "tree",
    "tr_atmo_v1": "afterhours",
    "titan.answers": JSON.stringify({ "q-c351-date": "1923" }),
    "midas.vault": "ciphertext",
    "midas-ledger.key": "x",
    "prometheus.midas.summary": "Midas canary",
    "prometheus.titan.fixture": "Titan canary",
    "prometheus-hub.titan.cache": "Titan alias",
  });
  const device=globalThis.localStorage, protectedKeys=["tr_atmo_v1","titan.answers","midas.vault","midas-ledger.key","prometheus.midas.summary","prometheus.titan.fixture","prometheus-hub.titan.cache"];
  const get=device.getItem.bind(device);device.getItem=k=>{assert.ok(!protectedKeys.includes(k),"protected value read: "+k);return get(k);};
  const archive = backupAll();
  for (const k of ["kin.asked", "kin.lineage.view"]) assert.ok(k in archive.keys,k+" backed up");
  for (const k of protectedKeys) assert.equal(archive.keys[k],undefined,k+" stays out");
  const old={format:"prometheus-device",excludedExternal:["midas"],keys:Object.fromEntries([...protectedKeys.map(k=>[k,"must not overwrite"]),["kin.asked","[]"]])};
  const original=device._dump();const pv=previewRestore(old);assert.equal(pv.protectedSkipped,protectedKeys.length);assert.deepEqual(pv.excludedExternal,["titan","midas"]);assert.deepEqual(pv.change,["kin.asked"]);
  restoreAll(old);rollbackRestore();assert.deepEqual(device._dump(),original);
  globalThis.sessionStorage.setItem("prometheus.backup.rollback",JSON.stringify({keys:Object.fromEntries(protectedKeys.map(k=>[k,"old protected value"])),added:protectedKeys}));assert.equal(rollbackRestore(),0);assert.deepEqual(device._dump(),original);
  assert.deepEqual(archive.excludedExternal, ["titan", "midas"]);
  assert.deepEqual(EXCLUDED_EXTERNAL, ["titan", "midas"]);
});

test("bridge aliases and alias variants stay out of both adapters, unread and unrestorable", async () => {
  const protectedKeys = ["prometheus.bridge.titan","prometheus.bridge.midas","prometheus.bridge.titan.cache","prometheus.MIDAS.summary","prometheus.Titan.cache","hearth.titan.x","kin.midas.x","prometheus.tr_foo","prometheus.tr.foo","prometheus..titan.x","prometheus.continuity.vault","prometheus.vault.state"];
  installMockStorage(Object.fromEntries([...protectedKeys.map(k=>[k,"CANARY-"+k]),["prometheus.bridge.hearth","ordinary"],["prometheus.kairos.events","[]"],["kin.asked","[]"]]));
  const device=globalThis.localStorage, get=device.getItem.bind(device);
  device.getItem=k=>{assert.ok(!protectedKeys.includes(k),"protected read "+k);return get(k);};
  const archive=backupAll();
  for(const k of protectedKeys) assert.equal(archive.keys[k],undefined,k);
  assert.equal(archive.keys["prometheus.bridge.hearth"],"ordinary");
  await import("../../kit/bus.js?bridge=1");
  const dump=globalThis.PB.dumpAll();
  for(const k of protectedKeys) assert.equal(dump.keys[k],undefined,k+" bus");
  assert.equal(dump.keys["prometheus.bridge.hearth"],"ordinary");
  const legacy={format:"prometheus-device",keys:Object.fromEntries([...protectedKeys.map(k=>[k,"overwrite"]),["kin.asked","[]"],["unrelated.pref","x"]])};
  const pv=previewRestore(legacy);
  assert.equal(pv.protectedSkipped,protectedKeys.length+1,"honest skipped count incl unrelated");
  assert.equal(globalThis.PB.verifyBackup(legacy).protectedSkipped,protectedKeys.length+1);
  restoreAll(legacy); globalThis.PB.loadAll(legacy);
  for(const k of protectedKeys) assert.equal(get(k),"CANARY-"+k,k+" not overwritten");
});
test("embedded bridge envelopes and protected-source bus titles are scrubbed on export and restore", async () => {
  const envelope=JSON.stringify({schema:"prometheus-bridge",source:"midas",summary:{spendable:12345}});
  installMockStorage({
    "prometheus.aegis.state":JSON.stringify({summary:JSON.parse(envelope),note:"keep"}),
    "prometheus.bus.events":JSON.stringify([{source:"midas",title:"MIDAS-TITLE-CANARY"},{source:"garage",title:"Service"}]),
    "prometheus.kairos.events":"[]",
  });
  const archive=backupAll();
  assert.ok(!JSON.stringify(archive).includes("12345"),"bridge summary scrubbed");
  assert.ok(!JSON.stringify(archive).includes("MIDAS-TITLE-CANARY"),"protected bus title neutralized");
  assert.ok(JSON.stringify(archive).includes("keep")&&JSON.stringify(archive).includes("Service"));
  await import("../../kit/bus.js?bridge=2");
  const dump=globalThis.PB.dumpAll();
  assert.ok(!JSON.stringify(dump).includes("12345")&&!JSON.stringify(dump).includes("MIDAS-TITLE-CANARY"));
  const legacy={format:"prometheus-device",keys:{"prometheus.aegis.state":JSON.stringify({summary:JSON.parse(envelope)}),"prometheus.bus.events":JSON.stringify([{source:"titan",title:"TITAN-TITLE-CANARY"}])}};
  restoreAll(legacy);
  assert.ok(!globalThis.localStorage.getItem("prometheus.aegis.state").includes("12345"));
  assert.ok(!globalThis.localStorage.getItem("prometheus.bus.events").includes("TITAN-TITLE-CANARY"));
});

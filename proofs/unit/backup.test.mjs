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
  assert.deepEqual(preview.excludedExternal, ["titan", "midas", "continuity"]);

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
  assert.deepEqual(dump.excludedExternal, ["titan", "midas", "continuity"]);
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
  const original=device._dump();const pv=previewRestore(old);assert.equal(pv.protectedSkipped,protectedKeys.length);assert.deepEqual(pv.excludedExternal,["titan", "midas", "continuity"]);assert.deepEqual(pv.change,["kin.asked"]);
  restoreAll(old);rollbackRestore();assert.deepEqual(device._dump(),original);
  globalThis.sessionStorage.setItem("prometheus.backup.rollback",JSON.stringify({keys:Object.fromEntries(protectedKeys.map(k=>[k,"old protected value"])),added:protectedKeys}));assert.equal(rollbackRestore(),0);assert.deepEqual(device._dump(),original);
  assert.deepEqual(archive.excludedExternal, ["titan", "midas", "continuity"]);
  assert.deepEqual(EXCLUDED_EXTERNAL, ["titan", "midas", "continuity"]);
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

/* V4.1 Continuity backup boundary (round 8 Track A): synthetic canaries only.
   The whole Continuity namespace, camel-case aliases, and the raw quarantine key are
   outside BOTH generic adapters; ordinary controls (vaulted) still round-trip. */
const CONT_PROTECTED = [
  "prometheus.continuity.vault", "prometheus.continuity.vaultPrev", "prometheus.continuity.sections",
  "prometheus.continuity.binderSeedV1", "prometheus.continuity.legacySetup",
  "prometheus.continuity.VaultPrev", "prometheus.continuity.VAULTPREV", "prometheus.continuity.prevVault",
  "prometheus.continuity.vaultBackup", "prometheus.continuity.decryptedText", "prometheus.continuity.plaintext",
  "prometheus.continuity.passphrase", "prometheus.continuity.unexpectedPlaintext", "prometheus.vaultPrev",
  "prometheus.continuity", "prometheus.bridge.continuity", "prometheus.bridge.vault",
  "prometheus.health.quarantine", "prometheus-hub.continuity.vaultPrev", "prom.deck.continuity.vaultPrev",
  "hearth.continuity.vaultPrev", "kin.continuity.vault", "prometheus.continuityx.vault",
];
const CONT_ORDINARY = ["prometheus.kairos.events", "prometheus.vaulted.x", "prometheus.continuity.vaulted", "kin.asked"];

test("continuity namespace and aliases stay out of both adapters, unread, unrestorable, absent from rollback", async () => {
  const seed = Object.fromEntries([...CONT_PROTECTED, ...CONT_ORDINARY].map((k) => [k, "CANARY-" + k]));
  installMockStorage(seed);
  const device = globalThis.localStorage, get = device.getItem.bind(device), read = [];
  device.getItem = (k) => { read.push(k); return get(k); };
  const archive = backupAll();
  assert.deepEqual(archive.excludedExternal, ["titan", "midas", "continuity"]);
  for (const k of CONT_PROTECTED) {
    assert.equal(archive.keys[k], undefined, k + " reach export");
    assert.ok(!read.includes(k), k + " unread by reach export");
  }
  for (const k of CONT_ORDINARY) assert.equal(archive.keys[k], "CANARY-" + k, k + " ordinary control kept");
  await import("../../kit/bus.js?cont=1");
  read.length = 0;
  const dump = globalThis.PB.dumpAll();
  assert.deepEqual(dump.excludedExternal, ["titan", "midas", "continuity"]);
  for (const k of CONT_PROTECTED) {
    assert.equal(dump.keys[k], undefined, k + " bus export");
    assert.ok(!read.includes(k), k + " unread by bus export");
  }
  for (const k of CONT_ORDINARY) assert.equal(dump.keys[k], "CANARY-" + k, k + " bus ordinary control kept");
  // legacy/hostile archive cannot overwrite or delete protected keys via either adapter or rollback
  const legacy = { format: "prometheus-device", keys: Object.fromEntries([...CONT_PROTECTED, ...CONT_ORDINARY].map((k) => [k, "LEGACY-" + k])) };
  const pv = previewRestore(legacy);
  assert.equal(pv.protectedSkipped, CONT_PROTECTED.length, "honest protectedSkipped");
  assert.equal(globalThis.PB.verifyBackup(legacy).protectedSkipped, CONT_PROTECTED.length);
  restoreAll(legacy);
  const snap = globalThis.sessionStorage.getItem("prometheus.backup.rollback") || "";
  for (const k of CONT_PROTECTED) assert.ok(!snap.includes(JSON.stringify("CANARY-" + k)) && !snap.includes(JSON.stringify(k) + ":"), k + " absent from rollback snapshot");
  globalThis.PB.loadAll(legacy);
  for (const k of CONT_PROTECTED) assert.equal(get(k), "CANARY-" + k, k + " not overwritten");
  globalThis.sessionStorage.setItem("prometheus.backup.rollback", JSON.stringify({
    keys: Object.fromEntries(CONT_PROTECTED.map((k) => [k, "PLANTED-" + k])), added: CONT_PROTECTED,
  }));
  assert.equal(rollbackRestore(), 0, "hostile rollback writes nothing protected");
  for (const k of CONT_PROTECTED) assert.equal(get(k), "CANARY-" + k, k + " survives hostile rollback");
});

test("embedded continuity payloads, envelopes, records/bus titles and argus captions are scrubbed on export and restore", async () => {
  installMockStorage({
    "prometheus.bus.events": JSON.stringify([{ type: "continuity.sealed", pillar: "continuity", title: "BUS-TITLE-CANARY" }, { type: "kairos", pillar: "kairos", title: "Keep me" }]),
    "prometheus.records.index": JSON.stringify([{ ref: "continuity:section", title: "REC-TITLE-CANARY", locator: "LOCATOR-CANARY" }]),
    "prometheus.aegis.state": JSON.stringify({ continuity: { vault: "AEGIS-CANARY" }, vault: { ct: "CT-CANARY" }, env: { ct: "ENV-CT", salt: "ENV-SALT", iv: "ENV-IV" }, note: "keep" }),
    "prometheus.argus.idbSnapshot": JSON.stringify([{ id: "p1", caption: "CAPTION-CANARY", blobDataUrl: "data:image/png;base64,iVBOR==" }]),
    "prometheus.kairos.events": "[]",
  });
  const archive = backupAll();
  await import("../../kit/bus.js?cont=2");
  const dump = globalThis.PB.dumpAll();
  for (const canary of ["BUS-TITLE-CANARY", "REC-TITLE-CANARY", "LOCATOR-CANARY", "AEGIS-CANARY", "CT-CANARY", "ENV-CT", "CAPTION-CANARY"]) {
    assert.ok(!JSON.stringify(archive).includes(canary), canary + " absent from reach archive");
    assert.ok(!JSON.stringify(dump).includes(canary), canary + " absent from bus dump");
  }
  assert.ok(JSON.stringify(archive).includes("Keep me") && JSON.stringify(archive).includes("keep"), "ordinary embedded values kept");
  const legacy = { format: "prometheus-device", keys: { "prometheus.aegis.state": JSON.stringify({ continuity: { vault: "RESTORE-CANARY" } }) } };
  restoreAll(legacy); globalThis.PB.loadAll(legacy);
  assert.ok(!globalThis.localStorage.getItem("prometheus.aegis.state").includes("RESTORE-CANARY"), "restore scrubs embedded continuity");
});

test("cross-adapter integrity: tampered checksum/integrity archives are refused by the other adapter", async () => {
  installMockStorage({ "prometheus.kairos.events": "[]", "prometheus.continuity.vaultPrev": "CURRENT-PREV" });
  await import("../../kit/bus.js?cont=3");
  const dump = globalThis.PB.dumpAll();
  const tamperedBus = JSON.parse(JSON.stringify(dump));
  tamperedBus.keys["prometheus.continuity.vaultPrev"] = "TAMPERED-PREV";
  assert.throws(() => globalThis.PB.loadAll(tamperedBus), /checksum/i, "bus refuses own tampered checksum");
  assert.throws(() => previewRestore(tamperedBus), /checksum/i, "reach refuses tampered bus checksum");
  const archive = backupAll();
  const tamperedReach = JSON.parse(JSON.stringify(archive));
  tamperedReach.keys["prometheus.continuity.vaultPrev"] = "TAMPERED-PREV";
  assert.throws(() => globalThis.PB.loadAll(tamperedReach), /integrity/i, "bus refuses tampered reach integrity");
  assert.equal(globalThis.localStorage.getItem("prometheus.continuity.vaultPrev"), "CURRENT-PREV");
  // untampered cross-adapter archives still load
  assert.ok(globalThis.PB.loadAll(archive) >= 1);
  assert.ok(previewRestore(dump).same.length + previewRestore(dump).change.length >= 1);
});

test("kit store: continuity dump/load allowlist, honest write failure, quarantine keeps no raw protected bytes", async () => {
  const { readFileSync } = await import("node:fs");
  const vm = await import("node:vm");
  const kitSrc = readFileSync(new URL("../../kit/kit.js", import.meta.url), "utf8");
  const start = kitSrc.indexOf("/** Quarantine for corrupted");
  const end = kitSrc.indexOf("\n  function download", start);
  assert.ok(start >= 0 && end > start, "kit quarantine/store markers present");
  const storeSrc = kitSrc.slice(start, end);
  const freshStore = () => {
    const ctx = vm.createContext({ localStorage: globalThis.localStorage, window: globalThis, CustomEvent: globalThis.CustomEvent, console });
    vm.runInContext(`const toast=()=>{};\n${storeSrc}\nglobalThis.__store=store;`, ctx);
    return ctx.__store("continuity");
  };
  installMockStorage({
    "prometheus.continuity.vault": JSON.stringify({ ct: "KIT-VAULT-CT" }),
    "prometheus.continuity.vaultPrev": JSON.stringify({ vault: { ct: "KIT-PREV-CT" } }),
    "prometheus.continuity.sections": JSON.stringify([{ name: "Section" }]),
    "prometheus.continuity.unexpectedPlaintext": JSON.stringify("KIT-UNKNOWN"),
  });
  const dump = freshStore().dump();
  assert.deepEqual(Object.keys(dump.data), ["sections"], "meta dump carries declared metadata only");
  assert.ok(!JSON.stringify(dump).includes("KIT-VAULT-CT") && !JSON.stringify(dump).includes("KIT-PREV-CT"));
  assert.throws(() => freshStore().load({ pillar: "continuity", data: { vaultPrev: { vault: {} }, plaintext: "x", "vault.extra": "y" } }), /not.*import|unknown|refused/i);
  assert.equal(globalThis.localStorage.getItem("prometheus.continuity.vaultPrev"), JSON.stringify({ vault: { ct: "KIT-PREV-CT" } }), "load wrote nothing on refusal");
  assert.equal(globalThis.localStorage.getItem("prometheus.continuity.plaintext"), null);
  // write failure surfaces instead of false success
  installMockStorage({});
  const device = globalThis.localStorage, set = device.setItem.bind(device);
  device.setItem = (k, v) => { if (k === "prometheus.continuity.sections") throw new Error("QuotaExceeded"); set(k, v); };
  assert.throws(() => freshStore().load({ pillar: "continuity", data: { sections: [{ name: "x" }] } }), /save|quota|write/i);
  // quarantine: corrupt protected raw is hashed, never copied; oversized dedupes by hash
  const big = "QUAR-BIG-CANARY" + "x".repeat(9000);
  installMockStorage({
    "prometheus.continuity.vault": "{corruptQUAR-VAULT-CANARY",
    "prometheus.continuity.sections": big,
  });
  const S = freshStore();
  S.get("vault", null); S.list("sections"); S.list("sections");
  const q = JSON.parse(globalThis.localStorage.getItem("prometheus.health.quarantine") || "[]");
  assert.ok(!JSON.stringify(q).includes("QUAR-VAULT-CANARY") && !JSON.stringify(q).includes("QUAR-BIG-CANARY"), "no raw protected bytes in quarantine");
  assert.equal(q.filter((x) => x.key === "prometheus.continuity.sections").length, 1, "oversized raw deduped");
  assert.ok(q.every((x) => typeof x.hash === "string" && x.hash.length >= 8), "quarantine entries carry a hash");
});


test("generic Continuity store loader cannot replace vault without the app authentication path",async()=>{
 const {readFile}=await import("node:fs/promises"),{default:vm}=await import("node:vm");
 const source=await readFile(new URL("../../kit/kit.js",import.meta.url),"utf8");
 const start=source.indexOf("  function store(pillar) {"),end=source.indexOf("  function download(",start);
 const rules=source.slice(source.indexOf("  const STORE_KEYS ="),start);
 const device=new Map([["prometheus.continuity.vault","original"]]);const localStorage={getItem:k=>device.get(k)??null,setItem:(k,v)=>device.set(k,v)};
 const ctx=vm.createContext({localStorage,window:{dispatchEvent(){}},CustomEvent:function(){},toast(){},quarantine(){},isProtectedKey:()=>false});
 const store=vm.runInContext(rules+source.slice(start,end)+"\nstore",ctx);
 assert.throws(()=>store("continuity").load({pillar:"continuity",data:{vault:{ct:"fixture"},sections:[]}}),/refused/);
 assert.equal(device.get("prometheus.continuity.vault"),"original");assert.equal(device.has("prometheus.continuity.sections"),false);
});

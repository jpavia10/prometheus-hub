/* Synapse (SYN-01R): the opt-in, read-only record graph over the manifests Reach has loaded and the PLinks store.
   Kept out of reach.js so reach.js stays import-free: proofs/unit/hub-redteam-store.test.mjs loads it as a classic script. */
import { createRecordGraph } from "../../kit/record-graph.mjs";
import { manifests } from "./reach.js";
/** Opt-in, local read-only graph using the existing manifest and PLinks storage contracts. Call after loadManifests() resolves. */
export function knowledgeGraph(allowedStores = []) {
  return createRecordGraph({ manifests: manifests(), allowedStores, read: (key) => {
    const storage = typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null;
    if (!storage) throw new Error("storage unavailable");
    return storage.getItem(key);
  } });
}

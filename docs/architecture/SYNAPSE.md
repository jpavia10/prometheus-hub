# SYNAPSE 01 — read-only record graph

Status: proposed implementation for independent review; not merged or deployed.
Baseline: `e753532254aa03d87f5153bfc96f9f46086569c7` in `jpavia10/prometheus-hub` (main observed during the Dec 8, 2026 review).

## Why this exists

Prometheus already has a canonical registry, pillar manifests, PB events/deadlines, PLinks, PSearch and Reach. This increment does not replace them. It gives Reach a deliberately small graph reader for the existing Athenaeum idea → Foundry build → Forge assignment workflow, using authoritative browser records and existing `prometheus.bus.links` rows. No canonical records or link rows are rewritten. The browser shell is unchanged visually; the graph is available through Reach and the existing `window.__deck.reach` proof hook.

## Contract

`knowledgeGraph(allowedStores)` in `deck/core/graph.js`, after `loadManifests()` has resolved. `allowedStores` is required for meaningful access; the default is deny. `SYNAPSE_SOURCES` exports the three reviewed store keys in `kit/record-graph.mjs`. `graph.resolve({pillar,store,id})` returns a projected title, archive flag, kind, local route and resolution state. `graph.trace(ref,{maxDepth,maxNodes,maxEdges})` traverses the two existing typed link kinds in both directions and retains their direction. `recordDeepLink` indicates whether the existing manifest has a real record route; Foundry and Forge only have application-level routes today. Unknown link types and external endpoints are not traversed. A duplicate identifier in the same store is ambiguous; different stores may use the same ID. String and safe integer IDs are normalized to strings consistent with the existing PLinks contract. IDs are qualified by pillar and store, not title. The only projection is local, in memory, requested on demand; no persisted index or copy of record bodies. Each call sees current storage, with one read per touched key; not a transactional snapshot across tabs. Query bounds: 0–4 hops, 1–100 nodes, 1–200 edges; source arrays capped at 20,000 rows, link array at 10,000 rows and raw input at 12 Mi characters. Limits and unavailable/malformed stores produce explicit status. Depth is an intentional traversal boundary, not an exhaustive component count. No external calls, new dependencies or new storage keys.

## Security boundary

This is not a vault, authentication mechanism or privacy guarantee. Same-origin scripts can access existing localStorage independently of this reader. Even titles and IDs can be sensitive. The API is for local contextual navigation, not export to AI or public telemetry. It deliberately excludes all other stores, raw record bodies, link labels, arbitrary metadata and protected apps. Do not feed output to a model, write it to logs, attach it to a public issue, or persist it without an explicit reviewed export policy. A future vault needs separate security design and independent adversarial review. No sensitive owner data is used in tests.

## Integration and checks

Apply the provided `synapse-01.patch` on a new review branch from current main after checking baseline drift. If a hunk conflicts, port the small Reach import/API, proof hook, and service-worker asset/cache additions manually; do not overwrite intervening changes. Run `node --test proofs/unit/record-graph*.test.mjs`, `node --test proofs/unit/links.test.mjs proofs/unit/shared-infra.test.mjs`, registry validation, all unit tests and repository browser/cache checks. Inspect the real browser flow using synthetic records in a disposable profile. Verify service worker offline cache and existing navigation. No production deployment until Claude reviews. Tests in this handoff are local targeted tests, not a full repository regression run. The runtime consumer and visual treatment are intentionally deferred pending approval of this contract.

## Next milestones — gates, not autonomous scope

1. **SYN-01 (this package):** Claude checks graph adapter compatibility with actual manifests and existing PLinks behavior; merge only after repo checks. No competing store.
2. **SYN-02:** add a small existing-style related-records panel in Foundry, with real bidirectional navigation. Show source owner, missing/ambiguous status, and only valid existing deep links. Validate rename/update/delete behavior on one actual synthetic workflow and mobile. Do not change hub artwork or navigation.
3. **SYN-03:** inventory manifest sources and legacy IDs; explicitly select additional non-sensitive local record types, one workflow at a time. Reconcile ownership and deep links before widening. Extend existing PLinks contract only through a compatibility migration reviewed by Claude.
4. **SYN-04:** define opt-in context packets with per-field authorization, preview/redaction, size budgets, provenance and explicit user action. No private or protected exports by default. Review with Muse and Claude before implementation.
5. **SYN-05:** independently design vault isolation, encryption, backup/recovery and optional Drive synchronization. Same hostname paths are not different browser origins. No secrets in public repos. No recurring costs. No migration until threat model and recovery tested.

Current exclusions: Titan, Midas, other sensitive stores, Renaissance UI, unrelated Argus patch, private data migration, external synchronization, automatic AI calls. Separate branches for unrelated changes. Work may perform browser proofs or a bounded independent implementation only after the integration lead agrees on the contract.

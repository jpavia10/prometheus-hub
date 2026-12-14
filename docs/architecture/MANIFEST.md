<!-- doc-status: current; normative: yes -->
# Pillar manifests, the event log, the canonical registry, and unified backup

Architecture Stage 2 of `docs/CHARTER.md`. Active across every local pillar (`MANIFESTS` in `deck/core/reach.js`) and validated by `tools/registry/validate.mjs`, which prints the current counts (`localPillars`, `completeManifests`); this page does not repeat numbers that change.

## 1. Canonical Registry (`pillars.json`)
`pillars.json` (`schemaVersion: 4`) is the single authoritative list of the ecosystem:
- the local pillars (`pillars/<id>/`)
- the external protected pillars (`titan`, `midas`)
- the desktop Hub entry (`hub`)
- paused or retired entries (`fleet`, `money`; excluded from active destinations)

Run `node tools/registry/validate.mjs` to fail CI/checks on duplicate IDs, route collisions, missing HTML/manifest/stage files, active `fleet` leaks, or external pillar boundary violations.

## 2. Pillar Manifests (`pillars/<id>/pillar.json`)
Every local pillar ships a manifest (`manifest: 1`, `id`, `name`, `state`, `route`, `mission`, `signature`, `owns`, `publishes`, `search`, `commands`) read by `deck/core/reach.js`. V4.1: shared Reach search permits only public-class destinations (Sylade/presence and Elysium), manifest/search/collection/row `visibility:"public"`, an owned local key in that destination's namespace, and fields in the collection's explicit `publicFields` allowlist. Missing/unknown/private/encrypted/protected classifications fail closed before title or snippet inspection. No current public collection is promoted. Owner-local record search and route/command navigation remain available. Other event, graph and backup surfaces require their separate audit.

Each local manifest also declares three arrays. A pillar is complete only when all three are present and well formed:

- `records`: the pillar's real record lists, each `{ collection, key, kind, title }` plus optional status and storage rules. The full contract (how a record is named, relationships, visibility) is `docs/architecture/RECORDS.md`. Every `search` key is listed here, every record key is in `owns`, and a pillar that `owns` storage keys declares at least one record. Sylade owns none, so its `records` array is empty on purpose.
- `commands`: actions the hub may offer. Each entry is `{ id, label, open }` (`open` may be `""`, `words` is optional). Every local pillar declares at least one. Sylade's command only opens the presence page.
- `events`: event types the pillar publishes. Each entry is `{ type, pillar }` and `pillar` is that manifest's `id`. Every string in `publishes` appears here. A pillar that publishes nothing (Sylade) declares an empty `events` array.

`node tools/registry/validate.mjs` prints `N/N complete` when every local manifest passes this check.

## 3. Shared Event Log (`kit/bus.js` + `deck/core/reach.js`)
`PB.events.publish({ type, pillar, ref, title })` appends concise event pointers (max `400`) without leaking private bodies, financial totals, or secret strings. Every stored event carries the envelope `{ type, pillar, at, v }` with `v` equal to `1`, plus `id`, `ref`, and `title`.

Rows saved before that envelope existed are migrated in place the next time `kit/bus.js` loads or `PB.events.list()` / `publish()` runs. A row is migrated only when `type`, `pillar`, `at`, or `v` is missing. `type` falls back to `kind`, then `"event"`. `pillar` falls back to `source`, then `"hub"`. `at` falls back to a `YYYY-MM-DD` date at noon UTC, then the epoch. `v` becomes `1`. Rows that already have the envelope are not rewritten.

`dumpAll` and `loadAll` copy each `localStorage` string unchanged, so a backup still restores byte for byte (BACKUP-1). `SAY` in `deck/core/reach.js` formats events across all active local pillars.

## 4. Whole-Device Backup & Restore (`deck/core/reach.js` + `kit/bus.js`)
- Covers all `prometheus.*`, `prometheus-hub.*`, `prom.deck.*`, and `hearth.*` `localStorage` keys **plus** Argus IndexedDB photo payloads (`prometheus-argus/photos`, preserved with `blobDataUrl` and metadata).
- Computes an integrity checksum (`integrity`), records a session rollback snapshot (`prometheus.backup.rollback`) before writing, never deletes keys absent from the backup file, and explicitly lists external protected sites in `excludedExternal: ["titan", "midas"]`.

### V4.1 protected backup boundary
Both `deck/core/reach.js` and `kit/bus.js` exclude `titan.*`, `tr_*`, `midas.*` and known protected aliases under `prometheus.*`, `prometheus-hub.*`, and `prom.deck.*`. Export enumerates keys but does not read their values. Old imports and rollback snapshots skip these keys and show a protected skip count. Original files are not modified. The shared backup retains ordinary Hub and Kin state and Argus photos. This is a policy guard, not origin isolation. Decrypted vault-state, all historical aliases, direct cross-store readers and other consumers require separate audits.

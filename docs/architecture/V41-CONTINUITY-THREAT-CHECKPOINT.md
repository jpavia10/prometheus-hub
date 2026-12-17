# Continuity V4.1 threat-model checkpoint — HOLD

Package 11-CONTINUITY-01, reviewed baseline main `ca0c7e6492b81697f394365674452413d7a15367`. No edit pilot or security acceptance is authorized by this review. Package 11-CONTINUITY-06 remains blocked. This is a source review with a submitted synthetic browser proof, not a security-owner signoff.

## Scope and established format

- `pillars/continuity/app.js` blob `f3b52c5671303ea6a5f0d9623331da789dc51bc7`: `deriveKey`, `encryptText`, `envelopeProblem`, `decryptVault`, seal/unlock/lock, download/load, previous-vault restore, generic import and idle/visibility lifecycle.
- Version 1 envelope: PBKDF2-SHA256, new seals use 250,000 iterations, 16-byte random salt, 12-byte random IV, AES-256-GCM, nonextractable derived key, ciphertext with authentication tag, updatedAt. Current reader accepts 100,000–2,000,000 iterations. Do not change cipher, KDF, passphrase semantics or old-format compatibility without independent review.
- `kit/kit.js` blob `ae5e9c9000f31c93c747ada9ac627cd67183c9e9`: generic store writes, dump/load and raw quarantine.
- Main `kit/bus.js` and `deck/core/reach.js` backup adapters; Muse's candidate #79 expands segment-aware protected-key rules but does not by itself prove all Continuity keys are excluded.
- `pillars/continuity/pillar.json`, `stage.js`, `index.html` and bundled local scripts: plaintext checklist metadata, manifest/search and local page presentation. Do not copy or print actual owner locators or seed contents.
- Browser boundary: same-origin code, extensions, compromised device, offline password guessing, OS swap and browser memory are residual risks; JS clearing references is not forensic erasure. No security claim for a weak or lost passphrase.

## Release blockers

| ID | Severity | Source evidence and failure | Required mitigation/proof |
|---|---|---|---|
| C01 | High | Load handler validates envelope shape, saves candidate ciphertext before authenticating it. Generic import does the same. Structurally valid tampered ciphertext can replace current vault. | Authenticate candidate with explicit passphrase before any replacement; verify exact readback; keep old bytes on wrong passphrase, altered tag, truncated or unsupported envelope. |
| C02 | High | `envelopeProblem` does not reject extra fields; generic `S.load` accepts arbitrary property names and writes each independently. Plaintext or unrelated data can be persisted in an envelope/unknown key, including through generic import. | Strict allowlisted version-1 envelope and import format; no extra keys; no arbitrary owner-key writes; explicit authentication and validation before commit. Never silently normalize existing unreviewed data. |
| C03 | High | `scrubPlaintextRam` calls `lockVault` only when unlockedText is nonnull; a pending unlock while locked can finish after hidden event. No explicit pagehide/bfcache lock handler in app.js. | Invalidate pending operations on every lock, visibility event and pagehide. Test delayed unlock, delayed seal, explicit lock and cached page restoration. |
| C04 | High | Seal increments vaultOp but never checks its generation after encryption/decryption awaits. Recovery writes restore prior envelope without an exact expected-current comparison; another tab or newer operation may be overwritten. | Single owner write boundary with exact raw snapshots, authenticated precommit, stale refusal and verified readback. No blind rollback; preserve previous encrypted bytes and fail closed when locking/storage cannot be trusted. |
| C05 | High | Generic store dump/load and two Hub backup adapters have distinct ownership and restoration rules. Main backup excludes Titan/Midas, not Continuity. Muse #79 segment rules match vault but not the camel-case vaultPrev key. Generic quarantine may duplicate raw malformed owner values. | Dedicated encrypted-only transfer path and explicit allow/deny rules for the entire protected vault namespace including previous envelope, malformed payloads, embedded copies and quarantine. Coordinate with Muse; test both backup adapters and rollback compatibility. |
| C06 | High, privacy scope needs owner review | Checklist section titles/locators are plaintext by design, rendered and exported independently of vault unlock, and listed in manifest records/search. Bundled seed is described as derived from owner records. Locked stage also exposes status/count. | Owner classify nonsecret locators explicitly; no protected binder titles, counts or contents in shared indexing/thresholds. Do not migrate, erase or publish private records. Neutral gateway; separate approved public metadata from encrypted binder. |
| C07 | Medium | UI claims “zero-knowledge,” “wipe memory,” and estimates strength from character-class pool; these overstate local browser guarantees and cannot determine actual entropy of a chosen phrase. | Truthful local-encryption language, no time-to-crack promise, explain limits and recovery. |
| C08 | Medium | `paint` copies unlockedText into the textarea on repaint; other checklist/metadata events may discard unsaved edits. Generic import ignores individual store write results. | Explicit dirty-state policy, cancel/save warning, no false success on failed writes, safe recovery drill. |

## Acceptance sequence

1. Independent reviewer reproduces baseline findings using synthetic data and exact revision. Do not open owner vaults or ask for their passphrase.
2. Review proposed corrections before any crypto/persistence change. Preserve v1 readability and byte-compatible rollback. Use the actual source code in disposable origins.
3. Exercise valid encrypted transfer, wrong key, tampered ciphertext, extra fields, unknown import keys, lock while pending, pagehide, stale concurrent writes, storage failure and restore.
4. Inspect locked DOM (including input values), localStorage/sessionStorage, IndexedDB, Cache Storage, URLs, network, logs and exported public files for synthetic sentinel leakage. A missing storage surface is recorded as absent, not assumed tested against production data.
5. Both Hub backup paths, global search/records/event bus and neutral transition entry must be verified. No cross-pillar plaintext, no owner record access and no public fixture of real data.
6. Security owner signs exact revision before any redesign or production release. No automatic approval from passing test totals.

Current decision: **HOLD**. The documented flaws are source-confirmed candidates for independent reproduction; zero-critical-risk predicate is not met. The audit does not authorize any changes to the real vault, existing encrypted format, personal binder data, or protected Titan/Kin/Midas internals.

## Draft-only lifecycle correction candidate

The diagnostic branch now includes a narrow proposed mitigation for C03 and the pre-write portion of C04: hidden/pagehide/persisted pageshow always invalidate the operation generation and clear the editor, including when an unlock is still pending; a seal finishing encryption after cancellation exits before storage writes. The synthetic initialization script now executes rather than merely defining an arrow function. No cipher/KDF, envelope format, seed, or owner vault was changed. Post-write verification races, cross-tab writes, import authentication and schemas, backup scope, and independent acceptance remain unresolved. **HOLD remains; this candidate is for synthetic review, not production authorization.**


## Combined held checkpoint — exact candidate ancestry

Reconcile main 23b8b795 with #116 (82ae70d7 backup boundary) and #123 (b20ff7ed9 app, lifecycle, presentation and validation), preserving their complete exact blobs and #99's diagnostic workflow. These are synthetic review changes only. The old full-browser fixture failed because it did not enter the required candidate passphrase before file replacement or previous-vault recovery. It now supplies distinct fixture-only passphrases, keeps both negative and positive assertions, and no longer crashes on a missing previous button. The dedicated checkpoint adds authenticated replacement/recovery positive controls and a multi-key metadata quota-failure rollback test. The latter specifically checks the interaction between #116's throwing generic loader and #123's import handler; a failure is a blocker, not waived. No actual owner vault, seed file, or records accessed. No merge to main, migration, new crypto format, or security acceptance. C06 owner classification and browser-origin residual risks remain open.


## Combined checkpoint result and exact import rollback correction

Run 49610973300 passed 80/81 checks: all five former failures corrected; the newly added later-metadata-write quota fixture exposed partial persistence because generic `S.load` threw before the app's rollback. This change replaces only the app import write sequence with an allowlisted raw-byte transaction: capture before authentication; metadata first, previous encrypted copy before vault last; exact readback; restore earlier own writes only; preserve absent keys as absent; refuse stale or unreadable storage; retain recovery copy if vault bytes are ambiguous. Generic Continuity store.load no longer accepts vault replacement. This is not atomic across tabs and cannot guarantee rollback under arbitrary storage failure; ambiguous outcomes are reported without clobbering a newer value. Existing encryption, format, passphrase rules and owner records unchanged. Five pure synthetic transaction tests and the expanded browser quota fixture verify the actual path. Security-owner approval, dedicated seal/recovery CAS, C06 classification and independent threat review remain HOLD.

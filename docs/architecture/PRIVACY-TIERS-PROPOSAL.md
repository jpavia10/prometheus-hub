# Privacy tiers and the Midas fold-in: proposal (open decision, 13 Dec 2026)

Status: **proposal only. No code, data or repository has moved.** Joseph decides; ChatGPT reviews before Astra designs for it.

## Joseph's ask, in his words

- "I think Midas is unnecessarily separated ... except for maybe Titan."
- "I don't really care if it's public or not ... We'll figure out a way to encrypt it, or just set a basic password."
- "There's going to be different layers of privacy ... money ... super encrypted ... my personal like biography type stuff would be somewhat encrypted versus like some of the kin stuff. There could be like a basic view and then the advanced view."
- "A master password for like me, like admin level everything, and then the access at different levels with different passwords maybe."

## What protects private data today (checked 13 Dec)

| Where | What actually protects it |
|---|---|
| Midas (`jpavia10/midas-ledger`, public repo and Pages) | The real book is AES-256-GCM ciphertext (PBKDF2-SHA256, 600k iterations) committed inside `index.html`. Encryption is the only protection: the ciphertext and its whole history are public forever, so the password's strength is the real lock (anyone can guess offline). "Remember on this device" keeps the raw key in `localStorage`. |
| Shared origin | Hub, Titan, Midas and the media repos all serve from `jpavia10.github.io`. Browsers isolate by origin, not by repo, so every one of these pages can read the others' `localStorage` and IndexedDB. **Separate repos give no browser privacy today.** |
| Hub Continuity | Real WebCrypto vault (PBKDF2-SHA256 250k + AES-256-GCM), kept on the device. |
| Hub Kin | `pillars/kin/people-seed.js` (living household, from his own notes) and `pillars/kin/lineage/` (40 MB of researched family history, census images) are **committed to the public hub repo**, so they are public now. Historical records are reasonable as public; living people are not. |
| "Basic password" on a static page | Protects nothing: everything committed is downloadable without running the page. |

So encryption is not "transcended" by the new system: on a public static site it is the only thing that can keep a committed secret. The better move is to **stop committing private data at all**, and use encryption only for what leaves the device (backups, sync).

## Recommendation: four audience tiers, a password for each, one master over all (settled with Joseph 13 Dec)

Tiers are named by **who may see them**, not by strength. Every tier except Public is local-only and encrypted at rest.

| Tier | Who | Holds (default) | Stored | Unlocked by |
|---|---|---|---|---|
| **Only me** | Joseph | Midas money book, biography and journal, Continuity binder, account and document notes | IndexedDB on his devices, AES-256-GCM with its own tier key | Master passphrase, or his fingerprint (a passkey) on an enrolled device |
| **Family** | people he chooses | living household and close family in Kin, family plans, shared memories | same, own tier key | The Family password; master also opens it |
| **Guests** | visitors he hands a device or link to | curated showcase: Titan highlights, chosen Kin stories, Hearth | same, own tier key | The Guests password; master also opens it |
| **Public** | anyone | everything else: the town, design, historical lineage, Athenaeum, media | committed to the public repos | nothing needed |

**Keys (envelope design).** Each tier has a random 256-bit data key. Each data key is wrapped (AES-KW or AES-GCM) by the master key, and separately by that tier's own password. Opening a lower tier never reveals a higher one, because the Family password only unwraps the Family key; Only-me has no password but the master (and his fingerprint). Changing a tier's password re-wraps one small key, so it is quick, but it only stops the old password working on *this* device's copy. It does not withdraw access from anyone who already holds an old export or has the tier key in an unlocked session. To truly withdraw access, rotate the tier's data key and re-encrypt its records; even then, anything already seen or exported cannot be recalled. (Corrected 13 Dec after ChatGPT's review.) The master key comes from the master passphrase (PBKDF2-SHA256 600k now; Argon2id if a vetted WASM build is added later). **Fingerprint (Joseph confirmed 13 Dec).** Everyday unlocking uses a passkey: the Hub page asks the browser for a WebAuthn credential, and the phone shows its own fingerprint prompt (Face ID on devices that use it). The fingerprint never leaves the phone; the passkey's PRF output wraps the tier key. Where a browser or device has no passkey or PRF support, the passphrase is the fallback. Enrol each device once with the master passphrase.

**Unlock policy (to confirm with Joseph).** Fingerprint is a convenience *or* path, not a second factor: the master passphrase alone opens everything, and an enrolled passkey alone opens the tiers it was enrolled for. Enrolment only after a master unlock. The passkey must use user verification and real PRF output, with domain separation per device; the phone may accept its screen PIN instead of a fingerprint, so the UI says "your device unlock", not "fingerprint verified". Where PRF is missing, the passphrase is the fallback, never a fake biometric screen. Only-me has no separate password: Joseph's master opens it (his words: "a master password for like me, like admin level everything").

**Threat model, plainly.** Encryption at rest protects data on a lost device, in backups and in Drive. It does not protect against hostile or buggy code running on the same origin while a tier is unlocked: Hub, Titan, Midas and the media pages all share `jpavia10.github.io`, so any of them could read unlocked data. Mitigations: strict CSP, no third-party scripts in vault code, pinned local dependencies, lock on inactivity and on leaving the tab, no keys persisted raw. The stronger option, a separate origin for the vault (still static, still no backend), stays open.

**Parameters.** PBKDF2-HMAC-SHA256 at 600k or more, unique random salt per password, versioned parameters calibrated on his phone; AES-KW for wrapping (or AES-GCM with a fresh nonce and the tier and version bound as associated data); recovery code of at least 128 random bits; backups are versioned, authenticated, and rejected whole if tampered before anything is written.

**Recovery.** At setup the Hub shows a one-time **recovery code** (random) that also wraps the master key. Keep it in a password manager or on paper, **not in Google Drive**: several AIs can read his Drive, and the code opens everything. (Encrypted export files in Drive are fine; the code that opens them is not.) Lose the master passphrase: open with the recovery code and set a new one. Lose both: the private tiers cannot be recovered by anyone. That is the price of nothing private ever leaving his control, and the setup screen must say so plainly.

**Sync and backup.** An encrypted export file per tier (or all tiers under the master) that he can keep in his own Drive and import on another device. No server, no account, no new paid service. A family member sees the Family tier on their own device by importing the Family export there and typing the Family password. Nothing private is ever committed to `prometheus-hub`, `midas-ledger`, `titan-reliquary` or the media repos; the money guard grows to block it.

**Later, if wanted.** Per-person passkeys for family members would let him withdraw one person without changing the Family password. Not needed to start.

## Basic and advanced views in the town (for Astra)

- **Basic view** is the default: the town as anyone sees it. Private places still exist on the map but read as quiet, closed buildings (shutters, a dim lamp), with no counts, names or numbers leaking through.
- **Advanced view** follows an unlock: one gesture (passkey) or the passphrase, from a single lock in the town square. The town wakes in layers: Family places light first, then Only-me places (Midas vault, biography). The current tier always shows in one small, unmistakable badge, and one tap locks everything again.
- Auto-lock after inactivity and on leaving the tab; nothing private is drawn into thumbnails, share images, service-worker caches or transition stills.
- Each pillar declares its tier in `pillars.json` (`"privacy": "public" | "guests" | "family" | "me"`), so the registry, the guard and the town all read one source.

## Midas: fold into the Hub, keep its strength

1. New pillar `pillars/midas` built with the Hub kit, design system and a town door; registry entry moves from external-protected to a local pillar with `"privacy": "me"`.
2. Money data lives only in the Only-me tier on the device. Import once on his device: decrypt the current vault there with his password, or read `LEDGER.md` locally. No real figures ever enter the hub repo.
3. `midas-ledger` stops publishing new ciphertext; its Pages becomes a short redirect to the Hub door. The old ciphertext stays in public history, so if that password is reused anywhere, he should change it there.
4. Same origin as today, so nothing is lost on isolation; the tier key, not the repo, becomes the wall.

## Titan: stays separate for now

145 MB of collection, photos and authoritative data; classic Titan must be preserved; DUET-4 fixes and DUET-4b are in flight; pulling it in would swell the Hub's precache. Share the design system, the door and the tier model (a Titan "collection valuations" field could be Only-me later). Revisit after DUET-4b.

## Kin, now

Living-household data in `people-seed.js` is in the public repo today. Under this proposal it moves to the Family tier (seeded on the device, not committed) and the public lineage keeps only historical, sourced research. Removing it from git history is a separate, deliberate step for Joseph to decide.

## Decisions for Joseph

1. Confirm the shape above: a password per audience tier, master passphrase plus fingerprint for him, recovery code kept off Drive (he has said yes to each part; the remaining call is which pillars sit in which tier).
2. Fold Midas into the Hub as above, and when.
3. Titan stays separate until after DUET-4b.
4. Move living-household Kin data out of the public repo, and whether to scrub history.

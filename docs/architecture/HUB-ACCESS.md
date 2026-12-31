# Hub password and invitations

A fresh city visit plays The First Fire and then asks for the Hub password. Skip, Escape, reduced motion, Save-Data, a failed scene and direct links all reach the password check. After a successful entry, this browser remembers access for seven days from that moment. Opening another tab or returning tomorrow does not extend the deadline. Use **Lock now** in the city directory or the classic System panel to end the session on this browser. A separately configured legacy device passcode remains independent.

## Share one place

Open the city directory (book icon or D). Select **Share Kin** or **Share the Fort**. The device opens its share sheet where available. Otherwise the Hub copies the link or offers a manual copy. The link contains a signed invitation in its fragment. A recipient can forward it. These invitations last until the enrollment is rotated.

- **Kin** includes the family records, album, tree, planner, research and other Kin tools. The guest sees published material. The owner's locally entered notes and planner changes are not transferred. Links to third-party source files retain their own permissions.
- **The Fort** starts from the published world. Each guest plays and saves in their browser. Guest storage and its backup database are separate from the owner's. The guest menu omits account sync and submission to the shared world. Open online first and allow the game cache to finish before going offline. The base game supports offline play. Some optional audio and detailed artwork may need an initial connection. Save a backup before clearing site data.
- The game invitation and the in-game owner save-transfer feature are different. A game invitation contains no town or account credential.

## Boundary and rotation

GitHub Pages serves public files. This browser lock limits casual navigation. Anyone can still read the repository, published assets and history, change their own copy of the page, or inspect storage on a device they control. Guest namespacing is a guard against mixing data within the application. Pages under the same origin share a browser security boundary. Keep private records and credentials out of published files. A private deployment needs authorization on the server and removal of sensitive originals from publicly accessible sources.

Use a unique high-entropy password. The public enrollment allows offline password guessing. On a trusted machine with Node 24, run `node tools/access/enroll.mjs` in an interactive terminal. Enter the password twice at its hidden prompts. Publish the updated enrollment with a new worker cache version and verify a clean browser. Rotation invalidates owner and guest signatures once the new code is loaded. It cannot erase copies, revoke cached offline versions instantly, or revoke an individual recipient.

The browser uses Web Crypto with PBKDF2-SHA256 (600,000 iterations), AES-GCM key wrapping and ECDSA P-256. It retains only signed grants in the browser, outside the Hub backup key set. A user who cannot access storage cannot unlock. A clean device has no enrollment or password-reset control.

## Checks

Run `node --test proofs/unit/hub-entrance.test.mjs` and `python3 tools/review/hub_access.py` from the repository root. The latter runs Chromium with an ephemeral enrollment and a private loopback server under the production path. It exercises the password, fixed expiry, cross-tab locking, scoped invitations, Kin workspaces, Fort building and offline reload. Use `HUB_CHROMIUM` for an existing executable if needed.

Loopback development at the root of an HTTP server keeps its original device passcode behavior for the existing proof suite. A loopback server at the project path runs the full lock. The live proof first checks the anonymous published routes. Its remaining application checks substitute an ephemeral verification key in the test browser. The test key cannot open production. There is no published test password, query override or WebDriver exception for access.

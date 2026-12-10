# Recover Argus photos offline

Use Node 22.7+ with its default ES module detection, or Node 24. No installation or network is needed. Work on a private device. Extracted photos and the metadata inventory are plaintext.

    node tools/recovery/photos.mjs backup.json
    node tools/recovery/photos.mjs backup.json recovered-photos

The first command checks the supplied device backup and counts readable byte payloads. The second writes them to a new directory. Inventory entries retain Argus IDs, captions and before/after pair associations, with SHA-256 of each recovered file. Filenames are generated locally. A checksum mismatch stops extraction. An older archive without a checksum is labeled accordingly. Exit 0 indicates all listed payloads decoded, 1 an error, and 2 partial recovery. This checks bytes, not image decodability or photo authenticity.

The tool prefers the canonical Argus photo array in the archive, then the legacy snapshot, then the legacy metadata list. It cannot infer missing photographs from an archive containing no inventory. It never writes to browser storage.

The System page's "Back up everything" now reads the live photo archive first (DUR-01, 2026-12-10; found by ChatGPT, patch by Codex, ported by Claude). If the archive cannot be read, the backup stops with a message instead of quietly saving without the pictures. A single photo whose bytes cannot be read is kept as text only, and the message after the backup says how many; this tool lists those as incomplete. Without photo storage in the browser, the backup uses the local mirror as before. The v2 format and the restore path are unchanged (a new `idbBytes` count sits beside `idbCount`). The local mirror of the same rows is left out of new exports so the file does not hold every photo twice. No data migration is needed.

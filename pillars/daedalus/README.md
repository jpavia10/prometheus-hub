# Daedalus · Workshop

Live since 17 Dec 2026 (V4.2, FX-20261216-CLAUDE-JOURNEYS). Permanent address: `pillars/daedalus/`.

**First workflow:** inspect a device, associate a service event and recover its history without credentials.

- **Devices** (`#devices`, `#device=<id>`): name, kind, make, model, serial, where it is, bought, warranty, notes. A dossier shows
  its facts with what they add up to (age, warranty state, the version it runs, the last service) and its history, newest first.
  Edit; retire (the history stays, a "Retired" event is logged); bring back into use.
- **Log a service** (`#service`): set up, updated (with the version), repaired, battery, reset, warranty claim, checked, note;
  a date, what was done, by whom. It joins the device's history; remove an event with undo.
- **Find a history** (`#history`): every word of the search must match the name, make, model, serial or place (spaces, colons
  and hyphens in a serial don't matter); retired devices are found too.
- **No credentials:** any field that names a password, passcode, PIN, Wi-Fi key, API key, secret, token or recovery code with a
  value, holds a private key, an access key or a long unbroken token is refused with the reason (`devices.js` `secrets()`).
- Export and import: `daedalus-ledger/1`; an import is checked by the same rules and adds by id, never replaces.

Room (the inventor's mill): the mechanical bird `#devices`, the mill gearing `#service`, the parts tray `#history`.

Files: `devices.js` (pure, `proofs/unit/daedalus-devices.test.mjs`), `app.js`, `app.css`, `stage.js` (signature: the gear
train), `pillar.json`. Journey walk: `tools/review/daedalus_journey.mjs`.

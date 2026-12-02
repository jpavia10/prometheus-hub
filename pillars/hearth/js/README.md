# Hearth 3D dollhouse (js/)

The 3D model of the house on Hearth's House tab. It is one card on the page (`#h-3d-host`), not the page.

- `config.js`, `materials.js`, `geometry-exterior.js`, `geometry-interior.js`, `overlays.js`, `camera.js`, `viewer3d.js`:
  Gemini's modular viewer (Drive drop `hearth-pillar-upgrade-v16-reconstruction-20261201.zip`, merged 2 Dec 2026).
  `window.HearthViewer3D.mount(host, config, { onSelectRoom })` returns `{ selectRoom, setMode, setFloor, highlightDeckPart, updateRoomMeta, dispose }`.
- `../data/house-config.json`: the house the model is built from (rooms, openings, Rev 7 deck, MEP points, safety systems).
- `three-global.js`: the hub's own Three.js (`kit/vendor/three`, r170) on `window.THREE`, so the model works offline.
- `../house3d.js`: mounts the model and ties it to the page (a room picked in 3D opens below; Focus 3D / Walk 3D move the camera).

Status (owner, 2 Dec 2026): incomplete, rated 8 out of 100. Improve it here, piece by piece.

**For any AI sending a Hearth 3D upgrade:** change only the files in this folder and `data/house-config.json`.
`index.html`, `app.js`, `app.css` and the rest of `pillars/hearth/` are the page (deck job book, permits, snow load,
code checklists, inventory, upkeep) and are not replaced by a 3D drop. Keep the mount API above.

Not in the repo: the 25 walkthrough photos the drop's photo library used (`media/stills/`). They show the house inside
and out and stay in Drive (Hephaestus Hearth / incoming) until the owner decides whether they go on the public site.
`house-config.json` still lists them under `photos`; nothing on the page loads them.

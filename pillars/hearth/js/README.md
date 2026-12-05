# Hearth 3D dollhouse (js/)

The 3D model of the house on Hearth's House tab. It is one card on the page (`#h-3d-host`), not the page.

- `config.js`, `materials.js`, `geometry-exterior.js`, `geometry-interior.js`, `overlays.js`, `camera.js`, `viewer3d.js`:
  Gemini's modular viewer (Drive drop `hearth-pillar-upgrade-v16-reconstruction-20261201.zip`, merged 2 Dec 2026).
  `window.HearthViewer3D.mount(host, config, { onSelectRoom })` returns `{ selectRoom, setMode, setFloor, highlightDeckPart, updateRoomMeta, rebuild, dispose }`.
- `../data/house-config.json`: the house the model is built from (rooms, openings, Rev 7 deck, MEP points, safety systems).
- `three-global.js`: the hub's own Three.js (`kit/vendor/three`, r170) on `window.THREE`, so the model works offline.
- `../house3d.js`: mounts the model and ties it to the page (a room picked in 3D opens below; Focus 3D / Walk 3D move the camera).

Status (owner, 2 Dec 2026): incomplete, rated 8 out of 100. Improve it here, piece by piece.
What the next 3D drop must pass: step 2 of `../docs/HEARTH_PLAN.md` (HEA-GEM-37 passed it on 4 Dec 2026; the open items are listed there).
Hearth itself calls `rebuild()` when a room is measured or added (`../house3d.js`), so keep that working.

**For any AI sending a Hearth 3D upgrade:** change only the files in this folder and `data/house-config.json`.
`index.html`, `app.js`, `app.css` and the rest of `pillars/hearth/` are the page (deck job book, permits, snow load,
code checklists, inventory, upkeep) and are not replaced by a 3D drop. Keep the mount API above.

The 25 walkthrough photos from the same drop are in `../media/stills/` (owner, 2 Dec 2026: "I dont care whats public").
`house-config.json` lists them under `photos` (room, date, era, caption) and the photos still wanted under `missingPhotos`;
the page shows them on each room's page and in "Photos of the house" on the House tab (app.js, `paintPhotos`).

## Before you send a 3D drop (5 Dec 2026)
- Start from the current `main` (`git pull`), never from your own earlier zip or branch: v17-v19 were built on d149 and undid step 2 of
  `docs/HEARTH_PLAN.md`; Claude had to port them by hand.
- A position is data: a new piece of furniture, tree, light or deck board run goes into `data/house-config.json` (`fixtures`, `lot`,
  `exterior`, `lighting`) and its shape into js/. `grep` must find no house coordinates in `js/geometry-*.js`.
- Keep `rebuild(config)`, walk collision and the thumb pad, the 1024 px shadow map, and `proofs/unit/hearth-3d-v19.test.mjs` passing.
- Say the draw calls and triangles (`api._debug()` gives both) for Exterior and Dollhouse next to your pictures.


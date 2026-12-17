# V4.1 pillar foundations

The accepted proposals reserve working, labeled landing routes: 11 since Calliope and Iris were promoted on 17 Dec 2026 (V4.2; each entry moved from `docs/pillars/proposed.json` to `pillars.json` and `deck/pillars.js` by `tools/registry/promote.py`). `docs/pillars/proposed.json` is the proposal authority; `city-atlas/atlas.json` carries only the placeholder route projection. `route:null` remains the truthful indicator of no live app in the atlas. Existing registry, Finder and storage manifests are untouched. No package or interior counts as complete. No private data is collected.

Promotion replaces the placeholder in place; do not create another app directory. Remove placeholder metadata when approved registry/city route promotion happens. Until then the city directory says Placeholder. Existing app routes, camera and art are unchanged except the two viewer labels. Integrator must reconcile this tiny viewer/SW patch with Astra's experimental branch.

Evidence: run `node --test proofs/unit/placeholder-foundations.test.mjs`, then registry, full unit and real phone/ultrawide browser gates. No live release implied.

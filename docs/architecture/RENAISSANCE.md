# Prometheus V4.2 • production map

> **V4.2 • 16 December 2026** — [Open delivery backlog and agent assignments](DELIVERY.md). Claude starts with FX-20261216-CLAUDE-JOURNEYS. The separate world inventory can proceed independently. This and the production map supersede older counts and conflicting release instructions.

Owner reset, 16 December 2026. Use the V4.1 manual for architecture. V4.2 supersedes release holds for reversible changes and gives priority to a working city, Kin, Athenaeum and Mythos. Check current main, the exact PR head and the deployed response. Never infer deployment from a branch, visual acceptance from tests or private device contents from source.

| Work | Authoritative entry | Boundary |
|---|---|---|
| Routes | `pillars.json` and local `pillars/<id>/pillar.json` | 42 atlas places include planned places. Validate the registry with `node tools/registry/validate.mjs`. Resolve real apps by route. |
| City | `index.html`, `city-atlas/atlas.json`, `viewer.js`, `camera.js` | `legacy.html` remains available. Use `?living=off` for still presentation. |
| Atmosphere | `kit/world-director.mjs`, `lab/integration/city-host.mjs`, `city-scene.mjs`, `city-atlas/atmosphere/site-motion.mjs` | These lab imports ship. Keep motion registered to the plate. No delayed full-frame color wash. |
| Rooms | `city-atlas/interiors/{registry,navigation,media,room}.mjs`, `lab/transitions/adapter/` | Read-only environment, typed handoff, direct app path and return. Interior compositor is separate from the outdoor renderer. |
| Media | Worlds repo `pack.json` and content-addressed `a/`, Hub projection `kit/media/manifest.json` | Keep source art and ZIP records on private Drive. Never embed private links. |
| Lineage | `pillars/kin/lineage/` and `workspaces.js` | Household and ancestry stay separate. Preserve uncertain relationships, citations and source images. |
| Knowledge | [Athenaeum API](ATHENAEUM-KNOWLEDGE.md), `pillars/athenaeum/js/question-desk.mjs` | Read via openKnowledge. The original editor owns changes. |
| World Forge | `pillars/mythos/#table`, `table-engine.js`, `capabilities.json`, `table-stage.js`, `archive.js` | Engine state is authoritative. Private imports preview locally. Existing IDs win. No automatic seed or paid inference. |
| Boundaries | [Records](RECORDS.md), [gateways](V41-PROTECTED-GATEWAY-BASELINE.md), `kit/bus.js` | Titan and Midas are links only. Fleet paused. Continuity vault writes use browser locks, authenticated envelopes and verified storage. Stock adjustments require an exclusive lock. The receipt workshop stays synthetic and isolated from live counts. |
| Release | `sw.js`, `DEPLOY_STAMP.txt`, `.github/workflows/`, `proofs/unit/`, `tools/review/` | Check cold and warm loads. Browser fixtures use synthetic data. |

## City artwork decisions

V4.2 uses one 8192 × 4096 WebP per requested scene on every screen. The 94 full-size records in Worlds and the Hub manifest are pinned by fullRows in city-atlas/restoration.mjs. Retain smaller offline recovery files. The 42 interior masters are archival enlargements of 1774 × 887 originals. The archived labelled master and the current text-free underlay have different pixels. Reject shifted buildings, camera, coastline, ships, UI or labels. Preserve original stills where registered art is unavailable.

Eight light studies include predawn, sunrise, morning, noon, afternoon, sunset (original), twilight and night. Six weather choices are clear, overcast, fog, rain, snow and thunderstorm. Separate base, autumn and winter ground cover. These are design targets. Prefer authored relighting and seasonal plates, with local fire, moving reflections, depth-aware precipitation and adjustable intensity. Keep the sky, ground and foreground distinct. Do not multiply every combination by default. Weather previews must never write a real observation.

## Agent entry and scope

Read this page, the relevant module, its tests and the current Forge inbox. `docs/agents/claims/` tracks reservations. `docs/agents/exchange/tasks/` holds event histories, `index.json` is derived. `docs/agents/queues.json` and pillar equivalents feed generated QUEUE pages. Check for supersession before acting. Skip media binaries, archival screenshots, generated queues, review proofs and historical handoffs in broad scans. Inspect them for migrations, evidence or asset work. Keep active lab imports and all protected boundaries visible in review.

The eight unaccepted V4.1 offers in [#77](https://github.com/jpavia10/prometheus-hub/pull/77) remain available in its exact parent `8970d3cf7997b24c8da4803142b9f27d3133fada`. No inbox dispatch. Carbon rebase and transition interface work was overtaken by #120 and the outdoor renderer. The merge gate changed under V4.2. Duet integrated in #117 and #127. The table handoff uses #table. Catalogue and transition review requests reference historical branches. Retain the media size proposal for a fresh measurement before assigning optimization.

**Muse handoff** — Trace the live import graph from the registry, HTML, dynamic routes and worker. Compare each generated queue mirror with its source. Identify contradictory routing guidance, repeated generated reports and abandoned synthetic fixtures. Submit a scoped correction with byte comparisons, callers, offline tests and the existing cleanup ledger. Exclude owner records, original art, active renderer work, security code and historical evidence without an exact replacement. No scheduling or quota work.

# The ten shared capabilities: where each stands (12 Dec 2026)

A capability is shared behaviour, not a place: it owns no records. It reads the records and experiences pillars publish
(manifests, PRec/PLinks, the experience registry) and writes back only through the owning pillar. Honest status:

| Capability | What it is | Built on | Status today |
|---|---|---|---|
| Time Machine | See any pillar's records as they were on a date | record-graph, history.js | Design. ChatGPT's `snapshot()` (public events only) is a sketch. |
| Scenario Engine | "What if" models with drafts that never overwrite records | Archimedes owns simulations | Design. ChatGPT's `scenario()` (flooring packs) is a toy example. |
| Discovery Engine | Explained links between records across pillars | record-graph (Synapse), PLinks | **Partly live**: Synapse builds-from / handoff-to edges on main. |
| Director Mode | One control for scene, motion, sound across the Hub | Aetherium, town contract time | Aetherium lab (this round) supplies scene and sound control. |
| Creator Mode | Make media and compositions | Iris Atelier, Aetherium compositions | Aetherium saved compositions (lab). Iris not built. |
| Expedition Mode | A guided route through several pillars | town contract trails and connections | Geography ready (town contract v1); runtime not built. |
| Universal Workbench | Open any record or experience from anywhere | experience registry (search index not built) | Registry and resolve() on main; UI not built. |
| Personal Intelligence | Answers from his own records, local first | records (search index not built) | Not started; no AI service without his yes. |
| Exhibition Mode | Present records and experiences as an exhibit | Aesthetica, experience registry | Not started; borrowable() feeds it. |
| Evolution Timeline | How a project, pillar or idea changed | work-trace.mjs, history.js | Partly: work-trace on main (ChatGPT, HUB-GPT-11). |

None of these is called complete until a pillar uses it on a real screen with phone and desktop shots.

## Build plan: four engines behind ten modes (Muse's review, accepted 12 Dec)

- **Time engine**: Time Machine, Evolution Timeline.
- **Scenario engine**: Scenario Engine, Expedition Mode.
- **Discovery engine**: Discovery Engine, Personal Intelligence (opt-in per pillar, shows its sources, never writes; private
  records are filtered when suggestions are made, not when they are drawn).
- **Presentation engine**: Director Mode, Exhibition Mode, Creator Mode, and Aetherium.
- **Universal Workbench** is the shell they mount in. Every engine is read-only against pillar stores; writes go through the
  owning pillar. Packs and exports never contain anything derived from private records.

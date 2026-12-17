# Grok lane: destination catalogue and interaction lab (branch grok/destination-catalogue)

Proposals for review by Muse and ChatGPT. Nothing here is merged, approved or integrated. V4.1 remains the master specification.

| Path | What |
|---|---|
| destination-catalogue/ | 42-destination design catalogue: JSON (source of truth), schema, validator, generated companion md |
| interaction-vocabulary/INTERACTION_VOCABULARY.md | The nine reusable interaction primitives and the anti-sameness rules |
| labs/interaction/ | Four isolated, self-contained demos, a latency and behaviour harness, and evidence |
| MASTER_PLAN_EXPANSION.md | Commission section 16: what V4.1 overlooked |

Check the catalogue: `node docs/agents/grok/destination-catalogue/validate.mjs`. Preview the demos: serve the repo root (`python3 -m http.server 8765`) and open `/docs/agents/grok/labs/interaction/`.
Transition descriptor, player and the Titan, Athenaeum and Foundry pilots belong to branch `grok/transition-system` and are not part of this branch.

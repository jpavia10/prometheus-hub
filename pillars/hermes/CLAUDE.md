<!-- doc-status: current; normative: yes -->
# Hermes Post: integrator notes (Claude)

Mail and messages: what came in, what needs an answer. Part of Prometheus (`jpavia10/prometheus-hub`, `pillars.json`). Live: not yet.

- **Ownership:** Claude integrates (reviews and merges every pull request and every Drive drop file). Grok, Gemini, Muse and ChatGPT contribute through homework (`docs/agents/queues.json`), Drive `Prometheus Hub/Pillars/Hermes Post/incoming (AI drop files)/` and pull requests on `{ai}/...` branches.
- **Homework:** edit `docs/agents/queues.json` here, then in the hub run `python3 tools/kit/render.py --root /home/user` (every repo cloned side by side) and copy the changed `docs/agents/drive/*.txt` into their Drive docs. Every task names its count, its file, its checks and what makes it not done (owner, 2026-11-05: "Clear measurable objectives not just big idea with poor Implementation").
- **Scoring:** every outside file gets a row in the hub's `collaborators/CONTRIBUTOR_SCORES.md` (one sheet for every pillar in this repo) and a note in Drive `Prometheus Hub/{AI folder}/FEEDBACK — {name} (every pillar)`.
- **Log:** a 2-3 line entry in the hub's `collaborators/SHARED_LOG.md` after every change (one log for every pillar in this repo; folded in 2026-12-07).
- **Deploying:** GitHub Pages may not rebuild for pushes made by the Claude GitHub app (it did not on Titan); after pushing `main`, check the Pages run and, if none started, update a file through the GitHub connector.
- **Look:** the Prometheus look shared by every pillar except Titan.
- **Privacy:** this pillar holds private data. Nothing private in the repo, Drive docs or homework; AIs work on made-up data.

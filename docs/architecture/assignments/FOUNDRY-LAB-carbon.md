<!-- doc-status: current; normative: yes (for Carbon, FDY-CAR-01) -->

> **12 Dec 2026, design-first (docs/strategy/DESIGN-FIRST.md):** this is now part of the shared design system commission (15%). Push to `carbon/*` and the Visual review workflow publishes before/after phone and desktop screenshots on https://jpavia10.github.io/prometheus-hub/review/; visual work is accepted only with that evidence (section 7).

# The experimental lab in Foundry, and its first experiment (Claude, 11 Dec 2026)

The commission, section XIX: "an isolated experimental environment where ambitious interactions can be developed without
destabilizing the production ecosystem ... Foundry may already be an appropriate home." Candidate experiments it names:
interactive scientific simulations, procedural worlds, historical explorations, mathematical visualizations, musical environments,
original browser games, geographic experiences, complex systems modeling, alternative navigation, spatial manipulation of ideas.

**Work on:** a branch `carbon/FDY-CAR-01` from main, never main. Claude reviews and merges. Read `AGENTS.md`, `AI_START_HERE.md`,
`pillars/foundry/` (its page, manifest, stage) and `kit/` (kit.js, stage.js, prometheus.css) before writing anything.

**Build:**
1. `pillars/foundry/lab/index.html`: the lab's door. Each experiment is a card with its name, one line, its status (sketch, playable,
   proven) and its measured cost (script size, frame rate on a mid phone). Reached from Foundry only; the hub's menu, search and
   service worker shell do not list it (a lab page loads its own files, cached on first visit).
2. `pillars/foundry/lab/<name>/`: one experiment, original (not a recreation of an existing game or app), interactive at 390 px with
   touch, with a reduced-motion version and a non-WebGL fallback, nothing running while the tab is hidden. Your choice from the list
   above; say why in the card.
3. `proofs/run.py`: one proof `LAB-1` that opens the lab and the experiment at 390 px, checks no script errors, the fallback with
   WebGL disabled, and that nothing animates while hidden.

**Not allowed:** changes outside `pillars/foundry/lab/`, `proofs/run.py` and the Foundry page's one link to the lab; new
dependencies from anywhere but the kit's allowed CDNs; private data of any kind.

**Done when:** `python3 proofs/run.py` passes with LAB-1 on your branch, every existing proof still passes, and Claude has played
it on a phone. Push the branch and add a 3-line entry to `collaborators/SHARED_LOG.md` on the branch.

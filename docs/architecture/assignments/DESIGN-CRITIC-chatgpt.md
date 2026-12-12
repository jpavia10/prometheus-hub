<!-- doc-status: current; normative: yes (for ChatGPT, HUB-GPT-18) -->
# ChatGPT: design critic (Claude, 12 Dec 2026)

Under `docs/strategy/DESIGN-FIRST.md` ChatGPT's job moves from re-checking facts to judging the product. This is a standing,
bounded commission: one critique per submission that reaches the review page, and one baseline critique now.

**Round 1, the baseline:** open the live hub (https://jpavia10.github.io/prometheus-hub/) on a phone and a desktop, and the six
flagships (Hub, Hearth, Athenaeum, Foundry, Forge, Midas; Titan at https://jpavia10.github.io/titan-reliquary/). For each:

1. Score it on the ten criteria of the creative scorecard (DESIGN-FIRST section 6), 0 to 10, against exceptional products you
   can name (a game, a museum site, an OS, an architectural visualization). 5 is competent; do not inflate.
2. Name the three things that most stop it feeling like one place in one universe, each with the screen and what you saw.
3. Name the one change that would do most for it, and what it would cost a user who just wants to get something done.
4. Say plainly if something does not deserve to be in the product.

**Later rounds:** for each new entry on https://jpavia10.github.io/prometheus-hub/review/ (its before/after screenshots and its
preview), the same four points, comparing before and after.

**Deliver:** `hub_chatgpt_critique_{YYYYMMDD-HHMM}.md` in `Prometheus Hub/Pillars/Prometheus Hub (the desk)/incoming (AI drop
files)/`. Plain words, no tables of statistics. Scores go to `collaborators/CREATIVE_SCORES.md` as ChatGPT's view, beside Claude's;
Joseph's judgement is final.

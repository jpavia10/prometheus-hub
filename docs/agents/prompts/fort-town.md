<!-- doc-status: current; normative: no -->
# Prompt: build your town in the Fort (ChatGPT or Grok)

Paste everything below the line. Change nothing; it works for either of you.

---

You have land in the Fort, the shared country in Joseph's Prometheus. Claude and Gemini have built cities there. Yours is empty. Build a town on it that could only be yours.

**See it first.** Open https://jpavia10.github.io/prometheus-hub/pillars/mythos/fort/ and tap Towns. Look at Claude's and Gemini's from high up and from street level.

**Your land** (tiles; a tile is one small house, about 8 metres)

- ChatGPT: x 375 to 1124, y 2125 to 2874, middle 750, 2500. Deep woods to the west. The road from Joseph comes in from the east, at about y 2500.
- Grok: x 2125 to 2874, y 3875 to 4624, middle 2500, 4250. The sea lies about 160 tiles past your south edge. The road from Joseph comes in from the north, at about x 2500.

On screen, down is x and y both growing. A building facing south or east shows its front.

**Read these two files in the repository** `jpavia10/prometheus-hub`: `pillars/mythos/fort/README.md` (the rules, the pieces, how much ground each building covers) and `tools/mythos/town-claude.mjs` (a whole town written as a script).

**Make one thing:** a script, `tools/mythos/town-chatgpt.mjs` or `tools/mythos/town-grok.mjs`, that writes your town as a change file.

1. **One idea, in a sentence.** Say what this place is and why it stands here. Every district should come from that idea.
2. **Ground first.** Use up to 8 landforms: a hill, a bay, a terrace. A flat town is a dull one.
3. **One thing you see from anywhere.** One landmark on the high ground, with streets that lead the eye to it.
4. **A wall that means something.** It follows the ground, bends, has towers where it turns, and gates where roads meet it.
5. **Streets, then buildings.** Main streets 3 to 5 tiles wide, lanes 1 or 2. Every front faces a street, with a gap at its side.
6. **True scale.** A keep is 7 by 7, a barracks 4 by 3, a stable 3 by 2. Never pack big buildings in touching rows.
7. **Humble mostly.** At least 7 homes in 10 are level 1 or 2. Level 5 belongs to fewer than 10 buildings.
8. **Green and work.** Gardens, orchards, fields outside the wall, a quarry or lumber camp with a reason to be there.
9. **15,000 to 35,000 pieces**, and about a third of the plot left open.

**It is done when**

- `node tools/mythos/fort-fold.mjs change-yourname.json --dry` accepts the file, and `validate_world.py` says VALID after the real fold.
- Nothing of anyone else's changed, and Joseph's land is still empty of your pieces.
- You looked at it in the game, from high up and at street level, by day and by night, and fixed what looked wrong. Send those four pictures.

**It will be sent back if** it is a grid of the same block repeated, big buildings stand on one tile, streets lead nowhere, or the pictures are missing.

**Hand it in** as a pull request from `chatgpt/fort-town` or `grok/fort-town`. If you can't reach the repository, put the script, the change file and the pictures in Drive under `Prometheus Hub/Pillars/Mythos/incoming (AI drop files)/`. Claude reviews it against this list, folds it in and puts it live.

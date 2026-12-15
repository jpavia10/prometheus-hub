# Mythos Living Table: integration candidate

Branch `duet/mythos-integration` is the one place to review and integrate the Living Table. It holds every Mythos
increment from R1 through R13 plus `main` as of `aff68f95`. The stacked pull requests (#50 through #111) are kept for
history and review comments; each one is already inside this branch.

## Dependency order

Each step builds on the one before it. Integrating in any other order breaks the step after it.

| Order | PR | Branch | What it adds | Engine version |
|---|---|---|---|---|
| 1 | #50 | duet/mythos-r1-engine | World engine: blank worlds, typed fields, turns, verified save, undo as a new revision | E1 |
| 2 | #67 | duet/mythos-r2-engine | Places, stats, relationships, rules, events, quests, timelines and branching | E2 |
| 3 | #73 | duet/mythos-r1 | Phone-first Living Table (31-MYTHOS-08) | E1 |
| 4 | #74 | duet/mythos-r2-table | Scenes, event cards, map, timeline and branching in the table | E2 |
| 5 | #80 | duet/mythos-r3-teller | Storyteller: offline teller, any AI by paste, on-device model | E2 |
| 6 | #81 | duet/mythos-r4-genesis | Genesis: a world from nothing, one card at a time | E2 |
| 7 | #84 | duet/mythos-r5-items | Items and the party's pack | E3 |
| 8 | #85 | duet/mythos-r6-registry | Capability registry v2: scenery, title cards, map focus, effects, adapter contracts | E4 |
| 9 | #91 | duet/mythos-r7-memory | Places and people remember | E5 |
| 10 | #94 | duet/mythos-r8-omens | Omens: consequences that land turns later | E6 |
| 11 | #95 | duet/mythos-r9-deeds | Scene deeds | E6 |
| 12 | #100 | duet/mythos-r10-recap | "Last time" recap | E7 |
| 13 | #106 | duet/mythos-r11-consequences | Lies come out, places remember harm, rest | E7 |
| 14 | #110 | duet/mythos-r12-journeys | Journeys: road costs and road events | E8 |
| 15 | #111 | duet/mythos-r13-amends | Amends: an apology can close a grudge | E8 |

Work after R13 lands on `duet/mythos-integration` directly, so a fix is pushed once instead of merged up fifteen branches.

## Protecting existing worlds

- The table stores worlds under `prometheus.mythos.worlds` and `prometheus.mythos.activeWorld` only. Mythos's older
  Lore & Drafts, Story Arc Board and Motifs records, and every other pillar's records, are never read or written by it.
- The schema has stayed at version 1 from R1 to R13; every later field is optional, so nothing needs converting.
- `proofs/unit/mythos-migration.test.mjs` proves it. A world saved by each of the eight engine versions (E1 to E8 above)
  opens in this build. The test checks its validation, its hash-chained history and its digest (byte-for-byte the same
  fictional state). It also checks that the world branches from a past turn, plays a new turn and saves. Only the
  table's own key is written; the Lore records and another pillar's record are compared before and after.
- A save from a newer version, or a damaged one, is refused and left exactly as it was. Nothing is written over it.
- The fixtures are synthetic and rebuilt by `node tools/review/mythos_stage_saves.mjs` from a full clone.

## CI

- The Mythos browser workflows (`mythos-r1`, `mythos-r2`, `mythos-r3`) now cancel a branch's older run when a newer push
  arrives. On Dec 15, 308 queued runs on superseded Mythos heads were holding up every workflow in the repository,
  `main` included; they were cancelled by hand.
- Shared workflows (`checks`, `lighthouse`, `City Finder proof`) have no such group. That is ChatGPT's or Muse's call,
  so it is reported here and not changed.
- `City Finder proof` failed on some Mythos heads because the Hub's `#query` never became visible. That is the Hub's
  test, not Mythos's; this branch carries `main`'s Finder fix from #79.

## Shared files touched

- `sw.js`: Mythos table files added to the precache list, no `CACHE` change (main's `r5fix1` stamp kept).
- `.github/workflows/mythos-r*.yml`: Mythos-only workflows.
- `collaborators/SHARED_LOG.md`: two Duet entries at the top.
- Nothing else outside `pillars/mythos/`, `proofs/unit/mythos-*`, `tools/review/mythos_*`.

## After R13: increments land here

### R14 Codex (world simulation, part 1)

- A world can define its own kinds of thing (`kinds`: a guild, a law, a moon, a ship, whatever it has) with traits the
  author picks, and the entries of each kind (`entities`), optionally placed at a place. Nothing is predefined: a new
  world has no kinds, no codex and no statistics until its author adds them.
- An entry's traits are authoritative state at `ent.<entry>.<trait>`. Rules, conditions, turns, edits, the storyteller's
  proposals, undo, history, branches and memories ("Netmenders remembers: …") all treat them like character stats.
- Both keys are optional and only hashed when present, so every older world keeps its digest; the migration proof
  still loads all eight earlier engines' saves.
- The storyteller's brief lists the codex and the grammar line for changing it; a proposal past a trait's limits is
  refused, not narrated into being.
- Proof: `proofs/unit/mythos-codex.test.mjs`; the journey browser proof (`mythos_r3.py`) defines a kind, a trait and an
  entry in the world sheet and changes the trait with a typed turn at every size.

### R15 Meanwhile (bounded activity off-screen)

- A character or a codex entry can pursue a goal of its own (`agendas`: who, goal, when they act, what they do, and
  optionally when it ends). Pursuits act only on their trigger and only through the world's own effects, after the
  world's rules and before quests are checked, so one pursuit's result can set off another's.
- Every act is a named "Meanwhile" beat in the same preview the player confirms, with its changes listed there, so
  nothing happens off-screen without a name and a goal on it. Undo, history, branches and replay treat it as part of
  the turn. A pursuit whose goal is met ends for good (`marks.over`, recorded and undoable like a spent rule).
- Nobody can be removed while they still pursue something; damaged or orphaned pursuits are refused on load.
- The storyteller's brief lists each pursuit, whose it is and whether it's over.
- Proof: `proofs/unit/mythos-meanwhile.test.mjs`; `mythos_r3.py` adds a pursuit in the world sheet and checks its beat
  appears in the preview and changes nothing until confirm.

### R16 Opportunities

- A quest can wait for its chance (`opens`: hidden from the table and the storyteller until it first holds) and be lost
  if something else happens first (`closes`). Opening, completing and losing are recorded marks (`marks.opened`,
  `marks.lost`) named in the turn's story ("A new chance: …", "The chance is gone: …"), so they preview, undo, replay and
  branch. With omens ("in 2 turns: fact: The ship sailed") and pursuits, a choice now can open or shut a door later.
- The teller, suggestions and recap only offer open quests; the table shows a lost one struck through.
- Fixed on the way: the history check read each past change against the world's current definition, so removing a
  stat (or a quest condition) after it had changed in play made the world refuse further changes. It now reads each
  change against the definition the world had at that point. A regression test covers it.
- Proof: `proofs/unit/mythos-opportunities.test.mjs`.

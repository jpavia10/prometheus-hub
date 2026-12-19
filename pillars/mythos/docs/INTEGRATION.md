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

### R17 Capability manifest and the world's own environment

- `manifest(world, registry, { providers })` tells a storyteller, from the world itself, what it can do there: the verbs
  the engine reads for this world as it stands (no "go to" without places, no stat moves without stats, only "choose N"
  while an event waits), the values a change can move with their bounds, the names it may use, which cues play now and
  which only stand in with a fallback, and what no answer can do (invent things, change the world by narration, use
  real-world weather, commit). A blank world offers only facts, omens and dice: no setting, stats or places are assumed.
  The storyteller's brief takes its grammar from the manifest and adds `can` and `cannot`; the prompt points to them.
- The table's environment is the invented world's own. The stage sends Carbon the world's scene marked
  `owner: "mythos", fictional: true`, and gives the shared atmosphere back (`PK_ATMOSPHERE.release({ owner: "mythos" })`
  when Carbon offers it, and the sound bed to silence) when the scene ends, when the player leaves the table tab, and on
  `pagehide`, so Prometheus returns to its real-world context. Returning to the table restores the world's scene. Nothing
  in Mythos reads real weather, time or place.
- For Carbon to confirm: the two contract additions above (`owner`/`fictional` on `setScene`, optional `release`) are
  proposals in `capabilities.json`; Mythos calls `release` only if it exists.
- Proof: `proofs/unit/mythos-manifest.test.mjs` (every offered verb is read by the engine; withheld ones are refused),
  `proofs/unit/mythos-environment.test.mjs` (runs the stage against a recording stand-in for Carbon).

### R18 Once-only events and the synthetic campaign

- An event can be marked "once": it happens the first time it can and never again. The mark (`marks.seen`) is recorded
  like any change, so it previews, undoes, replays and branches; editing the event to repeat, or removing it, forgets it.
- A pursuit that reaches its "until" now says only that it is over ("Tollkeepers: the pursuit is over (…)"), since its end
  can mean success or giving up.
- `tools/review/mythos_campaign.mjs` plays one invented world through the whole loop: a blank world, defined by the
  player; people introduced; exploration, discovery, a decision with interpersonal and delayed consequences, resources
  spent, travel, a pursuit and an opportunity that opens and is won or lost; an apology whose outcome is the dice's;
  save, close, reopen, play on, undo; and a branch from the decision that plays the other choice. The transcript is
  `docs/CAMPAIGN.md`. It saves only under `prometheus.mythos.sandbox.*` (`SANDBOX` in the engine), never the player's
  worlds.
- Proof: `proofs/unit/mythos-campaign.test.mjs` (including a device that already holds a player's world, which is
  byte-for-byte unchanged afterwards) and `proofs/unit/mythos-encounters.test.mjs`.

### R19 Ripples

A journey and the party's deeds now ripple into what the party knows, how places and groups regard it, and how long ago
things happened. All three are parts a world opts into; a blank world has none of them (no reputation, no clock, nothing
to learn), and a world that doesn't use them plays, hashes and records byte for byte as under R18 (proved against the
R18 engine's own record hashes, the eight migration fixtures and the unchanged campaign transcript).

- **Knowledge** (`knowledge: [{ id, name, text?, learned? }]`, ops `add/update/removeKnowledge`). Something the party can
  come to know. It is learned only through the world itself: a rule, event, choice, pursuit or foretold change that says
  `learn <name>`, or the first turn its `learned` condition holds (a discovery, e.g. `Old Shrine remembers prayed`).
  The player or a storyteller saying `learn …` (directly, in a roll's branch or as an omen) is refused. Conditions read
  `knows <name>` and `doesn't know <name>`, so quests can open, events appear and rules fire because of what was learned.
  Each learning is a recorded mark (`known.<id>`, `marks.known`) with a "learned" beat in the story.
- **Standing** (`standings: [{ id, who, label?, value, min?, max?, deeds?: [{ on, by, text? }] }]`, ops
  `add/update/removeStanding`). How a place or codex entry regards the party, read as `<Who> standing` (or its own
  label, e.g. `Netmenders fear`). It moves by the deeds its author named, read only from what the turn recorded:
  `taking [<item>] from <place>`, `<place or name> remembers [<words>]`, `choosing <choice>`, `completing <quest>`,
  `losing <quest>`, `arriving at <place>`, `leaving <place>`, `learning <something>`, or an event's title. Each deed
  answers once a turn, clamped to the limits, with a "standing" beat that names the cause ("Old Shrine standing −2: the
  Silver Bell was taken from Old Shrine."). The action's own deeds ripple right after arrival, so the world's rules
  answer them in the same turn; deeds of the world's reactions (a quest won or lost, an event's effects) ripple last.
  The world's own rules and events may also move a standing, and the author may correct it by an edit; the player and
  storyteller can't (`Old Shrine standing +3` is refused). A place or entry holding a standing can't be removed first.
- **Time** (`turns since <happening> >= N`, any comparison). The happenings are the same words as the deeds above. The
  engine keeps the turn a happening last took place (`marks.time`, path `time.<kind>.<id>`) only for happenings some
  condition of the world watches; dropping the last such condition lets the time go (kept in the define's record, so
  history still walks back). Time crosses thresholds by itself, so `when turns since leaving Home >= 2` fires on its own
  turn, and a quest can be lost three turns after a secret is learned. Branches keep each happening's age. A world's clock
  stays its own field moved by its own journey rule; nothing imposes a calendar. Author edits didn't stamp time
  here; since R22 they do (see R22).
- Every ripple is an ordinary recorded change: it previews without committing, undoes as a new revision, replays to the
  same record hashes, branches, and verifies through `verifyHistory`/`stateAt`. Damaged parts (unknown keys, a deed that
  can't be read or moves nothing, a standing outside its limits or named like something else, knowledge or a time the
  world doesn't have or doesn't watch, a time from an unplayed turn, an altered record) are refused when the world is read.
- The manifest marks standings in `values` with `follows: "deeds"` and adds what can't be done ("move a standing" and
  "make the party learn something" by saying so) only when the world has them. The storyteller's brief adds `knows`
  (only what has been learned), `standings` (value, limits and the deeds that move them) and `since` (how many turns ago
  each watched happening last took place), each only when present.
- For the table (not changed here): label the new beat kinds (`learned`, `standing`) in the chronicle; show
  `known.<id>` changes as "known / not yet" and `time.<…>` changes as "turn N" (or hide them); and add world-sheet
  forms for knowledge (name, text, learned-when) and standings (holder, label, limits, deed lines like
  `taking from Old Shrine: -2`).
- Proof: `proofs/unit/mythos-ripples.test.mjs`.

### R20 What an apology means

- Deeds between two people (an apology, comfort, kindness, a lie) are staked on how they stand with each other: bonds
  and memories. They no longer win coin or spend supplies by chance; a material stake appears only when the player names
  it ("Mara bargains with Ilo for Coin"). Lies keep their own logic (found out now or foretold), unchanged.
- The offline storyteller reads an apology against what the world recorded, and says why line by line:
  - the wrong, from the partner's memories: being deceived is harder to forgive than being let down (+1), and more than
    one unmended wrong since they were last at peace adds to the bar;
  - first offence or repeat: an apology after earlier amends were broken again is 2 harder; accepted, it is remembered
    as "made amends again" and the bond doesn't rise; refused, the bond falls by 1. A refused first apology breaks
    nothing;
  - acceptance and the bond: after a deep rift (a bond at -3 or lower, or on a higher floor) an accepted apology only
    begins the repair ("began to make amends"), the grudge stays open, and the next sincere try is 2 easier and can close
    it. A softened grudge weighs 1, not 2, on other deeds between them;
  - circumstances: owning up within a turn of the wrong is 1 easier and leaving it ten turns or more is 1 harder (the
    turn is read from the kept log; undone turns don't count); saying it where it happened is 1 easier; still holding the
    item the wrong was about is 2 harder; giving that item back is 3 easier, and any other item offered with the words
    is 1 easier. Either changes hands only if the apology is accepted;
  - nothing to forgive (no wrong remembered, already forgiven, only ever trusted, or no one named) is story only.
- Everything is ordinary grammar ("check Heart vs N with Mara then give the Lantern to Ilo, Ilo remembers: Mara made
  amends at Gull Dock, Mara and Ilo Trust +1 else …"), deterministic for the same world, revision and intent, and a bond
  is never pushed past its own limits.
- The people-in-scene offers follow the meaning: "Make amends with Ilo", "Give back the Lantern and make amends with
  Ilo", "Try again to make amends with Ilo" (after a begun repair), "Make amends with Ilo once more" (after broken
  amends). The model brief says the same in a sentence.
- Remembered wrongs now also include betrayal, being lied to, cheated, tricked, robbed, stolen from and abandoned.
- The engine is unchanged. `tell()` keeps up to 14 lines of `why` (was 8) so the reasons are never cut.
- Proof: `proofs/unit/mythos-apology.test.mjs`. Two assertions in `mythos-amends.test.mjs` changed: a reopened grudge
  after amends is offered as "Make amends with Ilo once more", and an apology with nothing to forgive is story only
  (it used to be staked like a kindness). `docs/CAMPAIGN.md` is regenerated: the apology there no longer pays Coin.

### R21 Ripples on the table

- The chronicle and the preview label R19's beats in the table's own language: "Learned" (amber, ✧) and "Standing rises",
  "Standing falls" or "Standing holds" (green, ember or lavender), read from the beat the engine wrote. The timeline names
  them too, and the preview's note says when the world's answer includes what the party learns or how others regard it.
- Change chips and outcome cards read `known.<id>` as "not yet → known", `time.<…>` as "not yet → turn N" (dashed and dim,
  since it is bookkeeping), and `stand.<id>` as a number with its meter when the standing has limits. Looking back at a
  revision lists each standing then and now, and how many things were known.
- The stage shows each standing (holder's sigil, value, meter; it ticks and flares when it moves and holds still under
  reduced motion) and a "The party knows" strip with only what has been learned. A secret not yet learned never appears on the
  stage.
- The world sheet lists what can be learned (known or not yet, how it is learned), each standing with its limits and
  deeds, and "Turns since" for each watched happening that has taken place. The author can correct a standing or what is
  known by hand (a recorded, undoable edit, as R19 allows); play still can't.
- Two new forms: "Add something to learn" (name, learned when, text) and "Add a standing" (held by a place or codex
  entry, name, start, limits, deed lines such as `taking from Old Shrine: -2 — The keeper frowns.`). Redefining keeps
  every deed and its words. The Rule, Event, Quest, Pursuit and Knowledge forms show a hint naming the conditions this
  world's own ripples offer (`knows …`, `doesn't know …`, `<Who> standing >= 1`, `turns since … >= 3`, `learn …`).
- A blank world stays blank: the sections, strips and hints appear only once the world has knowledge, a standing or
  something that happens; the standing form appears only once there is a place or codex entry to hold one.
- The engine's behaviour is unchanged. It exports two formatting helpers for the sheet, `deedLines(deeds)` and
  `readDeedLines(text)`; `define()` still reads and checks every deed.
- Proof: `proofs/unit/mythos-ripples-table.test.mjs` (deed lines round-trip, a sheet-defined standing plays and keeps its
  deeds on redefine, every engine beat kind has a table label, a blank world offers none of it).

### R22 Rest

- **On rest.** A world can answer the party resting. A rule's or a pursuit's when, or an event's when, may be `on rest`
  (also `every rest`, `after a rest`, `on camp`, `when the party rests`, `when we make camp`); it reads in `readTrigger` as
  `{ kind: "rest" }`, beside `journey`. The action is `rest` (also `the party rests a while`, `we make camp for the
  night`, `take a rest`, `camp`): the party stays where it is for the turn, so time passes as on any turn (every-N rules,
  omens and `turns since` move on). The world answers in the usual order (omens, rules, pursuits, quests, events), and
  every answer is named: the action's own `rest` beat ("The party rests at Ash Camp."), a rest rule's line, or its name
  when it has none ("Mending sleep, as the party rests."), the pursuit's "Meanwhile" and the event. A rest event can only
  be drawn on a rest, as a journey event only on the road. Resting and travelling in one turn is refused, and so is
  resting while an event waits for an answer.
- **Only where it's declared.** `rest` is a verb only in a world with at least one rest trigger: `manifest()` offers
  `rest` then (never while an event waits), `suggestActions` offers "Rest" (`kind: "rest"`, with `cost` from the rest
  rules' own words, `restCost(world)`), and the brief adds `rest: { does, brings? }`. Anywhere else "rest" stays the
  story's own words, so a blank world gains nothing and older worlds play, hash and record as before. A world's own
  field or trait that reads the same (a yes-or-no field called "We rest") is read as itself first. A storyteller may
  propose `rest` as an effect, but a rest told as narration is set aside like any narrated change.
  `capabilities.json` lists presentation cues only, not triggers, so it is unchanged.
- **Hand edits keep time.** When an author's edit makes a happening some condition watches take place (the party set
  down somewhere or taken away, a quest marked done, lost or open, something marked known), the edit records that
  happening's time with the turn already played (the edit lands after it), using the same test a turn uses, and a
  `time` beat says so ("Set by hand: turns since arriving at Mill count from turn 1."). So `turns since …` reads the same
  whether the party walked there on turn 1 or the author put it there after turn 1. The edit's own change stays first in
  `changes` (commit and replay recompute it); the time changes follow, undo with it, replay, branch and verify. An edit
  that touches nothing watched is recorded exactly as before (no extra change, no `story`). Edit entries may now carry
  `story`. What stays as it was, on purpose: an edit sets nothing else off (no rules, pursuits, quests, discoveries,
  events or standings answer it), so a correction is never a deed and never moves a standing; an event's time is kept
  only when it is drawn, so marking a once-only event as happened by hand keeps no time (its effects never ran); taking
  something back by hand ("not known") is not a happening; and time itself still can't be hand-edited.
- One R19 assertion changed: in `mythos-ripples.test.mjs` the world that watches `turns since arriving at Home` now keeps
  `arrive.p-home: 0` from the author placing the party there before turn 1.
- For the table (not changed here): label the `rest` and `time` beat kinds; show a hand edit's `story` (its time lines)
  under "Set by hand"; and offer the "Rest" suggestion where the world has one.
- Not done: resting is not itself a happening or a deed, so `turns since resting` and a standing that answers a rest
  can't be written yet; a rest always lasts one turn.
- Proof: `proofs/unit/mythos-rest.test.mjs`. `docs/CAMPAIGN.md` is unchanged.

### Merge of R21 and R22 (rest on the table)
- Rest beats read "Rest" and a hand edit's kept time reads "Kept time"; a hand edit now shows the beats it records.
- The stage offers a Rest button, with what a rest costs, only in a world whose rules, pursuits or events answer a rest. A tap previews; nothing changes until confirmed. A blank world is offered none.


### R23 Rest as a deed

- **Resting is a happening.** `readHappening` reads `resting` (also `camping`, `making camp`, `a rest`, `the last rest`)
  as a rest anywhere, key `rest`, and `resting at <place>` (or `in`) as a rest at that place, key `rest.<place>`. So
  `turns since resting >= 2` and `turns since resting at Old Shrine == 1` are ordinary conditions: the time is kept in
  `marks.time` (paths `time.rest`, `time.rest.<place>`) only when some condition watches it, crosses thresholds on its own
  turn, branches with its age and is let go when nothing watches it, exactly as for arriving, leaving, learning and
  completing. An event whose title is "Resting" keeps meaning itself (its title is read first), so no older world changes
  meaning. The brief's `since` names it ("resting at Old Shrine").
- **Resting is a deed.** A standing's deed line may be `resting at <place>: +1 — The keeper nods.` (or `resting`). It
  answers once on a turn whose action is a rest (at that place, for `resting at`), in the first ripple with the action's
  other deeds, so the world's rules, pursuits, quests and events can answer the new standing that same turn, and its beat
  names the cause: "Old Shrine standing +1: the party rested at Old Shrine. The keeper nods." The second ripple (the
  reactions' deeds) never counts the rest again.
- **Using rest makes rest a verb.** A world that watches `turns since resting …` or has a rest deed answers a rest even
  with no rest rule, pursuit or event, so `manifest()` offers `rest`, `suggestActions` offers "Rest" (with no cost when no
  rest rule says one) and the brief adds `rest`. Anywhere else nothing changes: a blank world stays blank and a world that
  uses none of it plays, hashes and records byte for byte as before (the R18 proof and `CAMPAIGN.md` are unchanged).
- **Hand edits can't fake a rest.** A rest takes place only on a turn whose action was a rest. An author's edit (putting
  the party at the shrine, say) keeps no rest time and moves no standing, and `time.rest…` can't be hand-edited. A world
  record holding a rest time for a place that isn't there, or for a turn not yet played, is refused when read.
- **A rest lasts one turn, on purpose.** Each turn is one recorded entry with its own seed, dice, omens, every-N rules,
  pursuits, event draw and standings, and undo, `stateAt`, `branch` and `timeline` all count turns by entries. Folding
  three rests into one entry would break that (an every-2-turns rule or an omen due on the middle turn would have no turn
  of its own), and binding later turns to a rest promised earlier would leave an event drawn on the first night with
  nowhere to be answered. So in a world that answers a rest, `rest 3`, `rest for three turns` or `camp for two nights` is
  refused with the reason ("A rest lasts one turn, so the world can answer each turn on its own: rest, then rest again
  next turn."); resting three times is three turns, each with its own named answers. In any other world those words stay
  the story's own.
- For the table (not changed here): a `time.rest…` chip reads like any other time chip; the standing form's deed hint can
  add `resting at <place>`.
- Proof: `proofs/unit/mythos-rest-deed.test.mjs`. No existing assertion changed; `capabilities.json` is unchanged.

### R24 Promises

- **The world allows promises when it has kinds of promise.** `promiseKinds: [{ id, name, kept?, broken?, text? }]` is
  defined like any item (`addPromiseKind` / `updatePromiseKind` / `removePromiseKind`, up to 8). `kept` and `broken` are
  the author's consequences, read like an event's effects, where only `{to}` (who is owed the promise) and `{by}` (who
  made it) stand in for names; a clause without them must read when the kind is saved. With no kinds a blank world stays
  blank: no verb, no brief section, no state, and "promise …" stays the story's own words. A world without promises
  hashes and records byte for byte as before (the R18 proof and `CAMPAIGN.md` are unchanged).
- **Making one.** A told action, a choice's or event's effect, or a storyteller's proposed effect:
  `[<Name>] promise(s)|swear(s)|vow(s) <Who> to <what> | that <condition> by turn N | within N turns [as <kind>]`.
  The promisee may be a character, a place or a codex entry; the owner is the party or a named character. `that …` takes
  any condition; `to bring/give/return <Item>` reads as `<Who> has <Item>`, `to come/go to <Place>` as `at <Place>`,
  `to learn X` as `knows X`. The kind defaults to the first. Refused with the reason: an unknown owner, promisee or kind,
  a goal the world can't check (and `turns since …`), no due turn, a due turn not after this one, a condition that
  already holds, a promise to oneself, consequences that don't read for this promise (a standing the promisee lacks,
  `{by}` with the party), more than 8 open, and a promise made by keeping or breaking another.
- **Record.** `marks.vows[id] = "open|kept@T|broken@T|<due>|<kind>|<by>|<to>|<condition>|<words>"`, path `vow.<id>`
  (beats `promise`, `kept`, `broken`). Up to 24 are kept; past that the oldest settled one is let go as a recorded change.
  Undo, replay, `stateAt`, `verifyHistory` treat it like any change; a branch keeps each promise's distance to its due
  turn. Vows can't be hand-edited, and an author's change can't remove the owner, promisee or kind of an open promise,
  or make its condition unreadable.
- **Judging.** From the turn after it is made, each turn after quests: kept the first turn its condition holds (beat
  "Promise kept: Mara promised Sefa to bring the Ledger page, and now Sefa has Ledger page."), broken when its due turn
  ends without it ("… by turn 6, and turn 6 ended without it."). Only the kind's own consequences run. Quests are looked
  at again on that turn, so conditions `[<Who>] kept|broke|owes a promise to <Who>` can open or close a quest the same
  turn, and events still answer after. The turn count never runs back, so an undo that reopens a promise past its turn
  lets the next turn break it ("turn 6 went by without it").
- **Teller.** A broken promise is a wrong in `ties()` (let down), ordered by its turn with remembered wrongs and not
  counted twice when the author's consequence also wrote a memory, so `apology()` weighs it, `offers()` suggests amends,
  and a held item the promise named is the thing to give back. `loom()` passes a told promise to the engine or gives its
  reason; `prompt()` adds a line on promises when the brief has them.
- **Brief / manifest.** Only when the world has kinds: the verb above, two `cannot` lines (keeping or breaking a promise
  by saying so; promising what can't be checked), and `brief.promises { kinds, open[{by,to,what,kind,due,turnsLeft,
  keptWhen}], settled }`. `fromSuggestion` validates a proposed promise and sets aside narration that would make one.
- **Table.** A "Promises" strip on the stage (open promises with due turn and turns left, the last few kept/broken,
  a fresh highlight that is off under reduced motion), a Promises section in the sheet listing kinds and every promise,
  a "kind of promise" define form, `BEAT` labels Promised / Promise kept / Promise broken, `vow.` chips in plain words, and
  hints for the new conditions.
- **Not done.** A promise can't be made inside a roll or check branch, and its condition can't use `turns since`; there is
  no standing deed for keeping a promise (use a kind's `kept` consequence); a promise made this turn is never judged
  until the next.
- Proof: `proofs/unit/mythos-promises.test.mjs`. No existing assertion changed; `capabilities.json` is unchanged.

### R25 Trade

- **Goods in the world's own things.** A market (`markets: [{ id, who, text?, goods, restock?, prices? }]`) belongs to a
  place or a codex entry (`who`; an entry trades where it stands). Each good is `{ id, what, side, price, in, stock?, max? }`:
  `what` is a countable field id or `item.<id>`, `side` is `offers` (the market sells it) or `wants` (it buys it), and the
  price is a whole number of another of the world's own countables (`in`). There is no built-in currency: Coin, Favours or
  Lamp oil are just fields the author made. The world sheet writes goods as lines (`sells Lamp oil for 2 Coin, stock 3`,
  `buys the Ledger page for 3 Coin`) that round-trip through `goodsLines` / `readGoodsLines`; an edit keeps each good's id
  and its current stock (clamped to a new limit). Up to 24 markets, 12 goods and 8 price lines each.
- **Told actions, checked by the engine.** `buy [N] <Good> [at|from <Market>]`, `sell [N] <Good> [at|to <Market>]` and
  `trade N <Thing> for <Good> [at|with <Market>]` (also `purchase`, `barter`, number words) are read in a world that has a
  market, before ordinary effects. The deal is all or nothing and refused with a reason when the party isn't there ("Oska
  trades at Old Pier, and the party isn't there."), nothing trades here, the good isn't dealt in ("Market doesn't sell
  Ledger page (it buys it)."), stock runs short ("Market has only 1 Lamp oil left."), the party can't pay ("Lamp oil costs
  2 Coin at Market, and the party has 1."), an offered amount isn't the price, or a field's or item's own limit would be
  crossed. A good is never moved to or from a place it isn't at. A trade beat (`kind: "trade"`) names the deal, the
  market and what is left: "Bought Lamp oil at Market for 2 Coin. Market has 1 left." A trade is the party's own act now,
  so it can't be foretold, set on an omen or left to a roll; a rule's own `buy …` effect keeps its old meaning.
- **Prices move only by the author's lines.** `prices: [{ by, when, side?, what? }]`, written as
  `[Good] [buying|selling] price -1 when Market standing >= 2`, shift a price while the condition holds (R19 standings or
  any other condition), never below 0. The beat says why: "(usually 2 Coin each: 1 less while Market standing >= 2)".
  Without such a line a standing changes nothing.
- **Stock refills on the author's schedule.** `restock` is a trigger (`every 4 turns`, `on rest`, any rule trigger); it
  refills every limited good to its `max` after the turn's rules, with a beat ("Market restocks: Lamp oil (2)."). A
  market that restocks on rest makes the world answer a rest, so rest is offered. Stock lives at path `stock.<goodId>`,
  hand-editable within its limit ("Market Lamp oil for sale"), recorded and undone like any change.
- **Offered only where it exists.** `manifest()` lists the three trade verbs and what can't be told (prices, stock and
  what a market deals in are the market's own) only for a world with a market; `suggestActions` offers Buy/Sell for
  what the party can do here; `modelBrief` adds `trade` (who, where, here, sells/buys with price and stock, restock,
  price lines); `fromSuggestion` takes a storyteller's trade effect only if the engine would, and sets aside trade
  words in narration. Nothing a market depends on (its place or entry, the fields and items it deals in or prices in) can
  be removed first; a damaged record (stock over its limit, a good naming nothing) is refused when read.
- **Stable for everyone else.** `stateOf` and `digest` add `markets` only when a world has one, so worlds without trade
  hash, record and replay byte for byte as before (the R18 proof passes; `CAMPAIGN.md` is unchanged). Undo, `stateAt`,
  `branch` (which now copies markets), replay and `verifyHistory` cover trades like any change.
- **Table.** At a place with a market (or where a trading entry stands) the stage shows a market panel: each good, its
  price (with the base price and why when it moved), stock, what the party has, and Buy/Sell buttons that use the
  existing `data-go` → `previewAction` path, so nothing changes until the turn is confirmed; refused deals show their
  reason and buttons are disabled while a turn waits. Trade beats read "Bought", "Sold" or "Restocked" (the BEATS label
  is "Trade"); the inspector lists markets and stock chips read "N left". The world sheet's "Add trade to a place" form
  (shown once there is a place or entry and a countable) edits goods, restock, price lines and a note. Under
  `prefers-reduced-motion` the panel's gain/loss tick has no transition.
- Not done: trading isn't a standing deed or a happening (no `selling to <place>` deed, no `turns since trading`); each
  good has one price in one countable, with no lot sizes; an item lying at the place can't be bought into; the teller
  loom doesn't propose trades on its own.
- Proof: `proofs/unit/mythos-trade.test.mjs`. No existing assertion changed; `capabilities.json` is unchanged.

### R28 The storyteller offers trades and promises

- **Offers.** `offers(world, charId)` now adds, only in a world that has them and only when they apply right now:
  - **Buy / Sell** at a market where the party is, read from `tradeHere` (so only goods the party can afford, that are
    in stock, at the price the engine computes): label "Buy Rope for 2 Coin", intent the engine's own action
    (`buy Rope at Market`), kind `buy` or `sell`, and why ("Market sells Rope for 2 Coin, 2 left; the party has 6 Coin.").
  - **A promise** of one of the world's own kinds to someone or somewhere present (another person of the party, the
    place the party is at, or a codex entry standing there), at most two, in the engine's exact grammar:
    `Mara promises Sefa to bring the Ledger page within 3 turns [as <kind>]` ("as" only when the world has more than one
    kind). The goal is one the world can check that doesn't hold yet: bringing them an item (people only), coming to
    another place (people only), or learning something not yet known. Each kind is tried in order and the first whose
    consequences read for that promise is used. No second promise is offered to someone the person already owes one.
  - Every such intent passes `readPromise` and is previewed with `step()` before it is offered. The person's own offers
    still come first; one trade and one promise are kept within the limit (the table shows four), the rest follow if
    there is room. Nothing is offered while an event waits.
- **The loom reads them.** A told trade (`readTrade`) goes to the engine as it is, with the engine's trade beat as the
  reason ("Bought the Rope at Market for 2 Coin. Market has 1 left.") and narration "The party buys Rope at Market.", or
  the engine's refusal as the error. A told promise is now read before travel, so "promises Sefa to come to Quay" is a
  promise, not a journey.
- **Prompt.** When the brief has `trade`, one line says a trade can be proposed as an effect in the grammar's forms,
  only with a market marked "here", at its own price, never in narration, foretold or in a roll (as the manifest's
  `cannot` says). No other prompt change.
- **Unchanged.** A world without markets or kinds of promise gets the very same loom, offers and prompt as before
  (compared with the teller before this change), `table-engine.js` and `table.js` are unchanged, and `CAMPAIGN.md` is unchanged.
- **Found, not fixed (engine):** in a world with a bond but no whole-number stats the loom falls back to
  `roll d20 vs N then Mara and Sefa Trust +1, …`, and the engine splits a roll's branch on " and ", so the preview is
  refused ("\"Mara\" isn't a change I can read after the roll"). A check (`check <Stat> vs N with …`) reads it fine.
- Proof: `proofs/unit/mythos-offers.test.mjs` (every offered action previews ok and commits; refused deals keep the
  engine's words; nothing offered away from a market, when the party can't pay, when stock is gone, when a goal already
  holds, while an event waits, or in a blank world or one without markets or kinds of promise). `mythos_r3.py` adds a
  section in a fresh world: no market panel and no Promises strip while blank; a market and a kind of promise defined
  through the sheet's forms; the storyteller's "Buy Rope for 2 Coin" offer previews; a promise previews and shows on the
  strip with its turns left; Buy on the panel previews with nothing changed, then pays 2 Coin and the stock drops; arriving
  keeps the promise ("Promise kept"). No existing assertion changed.

### R26 Laws and customs

- **Only what an author writes.** `laws: [{ id, name, who?, forbids | expects, at?, witness?, broken?, honoured?, text? }]`
  (ops `addLaw` / `updateLaw` / `removeLaw`, up to 24, each naming 1 to 6 deeds). `who` is a place or a codex entry (a
  guild, a temple); left out, the whole world holds it. A blank world has no law, no custom and no authority: no brief
  section, no stage note, no state, and "the old law is broken" stays the story's own words.
- **Deeds in the world's own terms.** The R19 deed words (`taking [<item>] from <place>`, `<place> remembers <words>`,
  `choosing <choice>`, `completing` / `losing <quest>`, `arriving at`, `leaving`, `resting [at <place>]`, `learning
  <something>`, an event's title) plus two that only laws read: `trading [at <place or market>]` and `breaking a promise
  [to <Who>]`. A deed is read only from what the turn recorded, as for standings. Anything a law names must be in the
  world: an unknown place, holder, deed, witness condition or consequence is refused with the reason when the law is
  saved; a law can't answer another law; a consequence can't make a promise. A place or entry holding a law, or a place
  it applies at, can't be removed first, and nothing a law reads can be removed from under it.
- **Where it applies.** The places in `at`; else the place that holds it; else where the codex entry holding it stands;
  else (a world law, or an entry that stands nowhere) everywhere. A deed counts when the party was or is in one of
  those places on that turn.
- **Seen or unseen.** `witness` is any condition ("not Night", "Keepers Watch >= 1"), read after the deed. A deed done
  while it doesn't hold breaks and honours nothing, and an `unseen` beat says so ("Unseen: the Silver Bell was taken
  from Old Shrine. Shrine Law holds only when not Night, so it isn't broken.").
- **Breaking and honouring.** A law that `forbids` is broken by doing any of its deeds where it applies. A custom that
  `expects` is honoured the first time one of its deeds is done during a stay where it applies (each turn, for one that
  holds everywhere), and broken when the party leaves those places without having honoured it; a custom that holds
  everywhere can't be left, so it can't carry `broken`, and a law that forbids can't carry `honoured`. The beat names the
  law, the deed and the author's consequence: "Shrine Law is broken: the Silver Bell was taken from Old Shrine. What
  follows: Keepers Wrath +2; fact: The keepers bar the shrine." (beat kinds `breach`, `honoured`, `unseen`). Only the
  author's `broken` / `honoured` effects run, in the world's own effect grammar (fields, traits, standings, facts,
  memories, learning, omens).
- **Factions answer real breaches.** A condition `<Law> is broken` holds on the turn it was broken; as a rule's or
  pursuit's `when` it acts on every turn it is broken (not only the first), so "Keepers: when Shrine Law is broken,
  Keepers Wrath +1" is a faction reacting to what was done. `breaking <Law>` is a happening (`turns since breaking
  Shrine Law == 1` brings an event the next turn; time path `time.law.<id>`) and a standing's deed (`breaking Shrine
  Law: -2`). Quests can open on either. Laws are judged right after the action's own deeds (so standings, rules,
  pursuits, quests and events answer the same turn) and again after the world's reactions, which catches a promise
  broken at its due turn or an event's deed; a breach found then is answered by standings that turn and by `turns since`
  on later turns. All verdicts of a pass are reached before any consequence runs, so one law's consequences never break
  another.
- **Record.** `marks.broke[<law>]` = the turn it was last broken (path `broke.<id>`), `marks.honoured` = customs honoured
  during the current stay (path `honoured.<id>`), both ordinary recorded changes: they preview, undo, replay, verify and
  rebuild through `stateAt`; a branch keeps a breach's age. Neither can be hand-edited, and a hand edit never breaks or
  honours anything. A record naming a law that isn't there, a breach from an unplayed turn, or an honour on a law that
  isn't a custom with a place is refused when the world is read. A definition change forgets breaches of removed laws and
  honours that no longer fit.
- **Saying so changes nothing.** The player's `break the Shrine Law` / `the Guest Custom is honoured` is refused with the
  reason; a storyteller's narration that says it is set aside, and as an effect it is refused. A storyteller's proposed
  deed (`get the Silver Bell`) is judged by the world like the player's.
- **Brief / manifest.** Only in a world with laws: one `cannot` line, and `brief.laws [{ name, heldBy, forbids|expects,
  where, here, seenOnlyWhen?, broken?, honoured?, text?, lastBrokenTurnsAgo? }]`. `lawsHere(world)` lists the laws that
  hold where the party is. A law whose deed is a rest makes rest a verb (R23's rule). The teller's prompt adds one line
  when the brief has laws.
- **Stable for everyone else.** `stateOf` adds `laws` and `normMarks` adds `broke` / `honoured` only when present, so
  worlds without laws hash, record and replay byte for byte as before (the R18 proof passes; `CAMPAIGN.md` is unchanged).
- **Table.** BEAT labels "Law broken", "Custom honoured", "Unseen" (ember, green, dimmed); `broke.` / `honoured.` chips
  read "broken on turn N" / "honoured". The world sheet has a "Laws and customs" section (holder, where, deeds, witness,
  consequences, last breach) and an "Add a law or custom" form (name, held by: the whole world or a place or entry,
  forbids/expects, deeds one per line, applies at, seen only when, when broken, when honoured, text), shown once the world
  has something a deed can name; Edit fills it back. The Rule, Event, Quest, Pursuit and Knowledge hints add "<Law> is
  broken" and "turns since breaking <Law>". On the stage a quiet "Held here" note lists the laws and customs where the
  party is (what each forbids or expects, who holds it, when it is seen, honoured, how long ago broken); a law just
  broken glows once, and not at all under `prefers-reduced-motion`.
- Not done: a law reads only the party's deeds (not a character's own, nor a faction's against another); `trading at`
  and `breaking a promise` aren't standing deeds; there is no "is honoured" condition and no fine or penalty beyond the
  author's effects; a custom is honoured once a stay, with no count of how often.
- Proof: `proofs/unit/mythos-laws.test.mjs`. No existing assertion changed; `capabilities.json` is unchanged.

### R27 Fictional environment

- **Author-defined tracks, nothing by default.** A world may have up to 8 `tracks` (`addTrack` / `updateTrack` /
  `removeTrack`, ITEMS kind `Track`): a time of day, a season, the weather, a tide, whatever the author names. Each is a
  `cycle` (states in order, wrapping) or a weighted `table` (a seeded draw by `weight`), with up to 12 states. A state
  can last its own number of turns (`lasts`), carry a line the beat speaks ("Night falls") and up to 4 presentation
  cues. A track moves `every` N turns, may spend `journey` turns on a journey and `rest` turns on a rest, and may also
  move on up to 4 `on` triggers (any rule trigger: `on rest`, `every 3 turns`, `when at Cove`…). A blank world has no
  tracks, no day, night or season, and its manifest says nothing about them.
- **Recorded like any change.** A track's state lives at path `env.<trackId>` as `<stateId>@<sinceTurn>`; every move is
  a change with an `environment` beat that names its cause: "Night falls: 1 turn has passed since Dusk.", "Time of day
  turns from Day to Dusk: 2 turns have passed since Day; the journey took 3 turns.", "Weather holds at Clear: the party
  rested, drawn 2 of 4.", "Weather turns from Clear to Storm: so the rule “Bell” says." Draws use their own seeded stream
  (`mix(seed, world, rev, "env", track, n)`), so turn dice are untouched and the same world and actions give the same
  record. Undo, `stateAt`, `branch` (which copies tracks and keeps each state's age), `replay` and `verifyHistory`
  cover tracks. The author can set a track by hand (an edit, undoable); setting it to the state it is in changes nothing.
- **Read by conditions, moved only by the world.** Conditions read `<Track> is [not] <State>` (also `=` / `!=`) anywhere
  a condition is read; the track moves before the turn's rules, so "while Time of day is Night: Oil -1" fires the turn
  night falls. A rule's own effect may move a track (`advance Weather`, `Weather turns to Storm`, `set Tide to High`),
  but a told action, a told effect, an omen and a storyteller's narration or effects can't: "Weather follows the world's
  own time and rules, so it can't be changed by saying so." `manifest()` lists tracks, their states, how they move and
  the condition that reads them, plus that line under `cannot`, only for a world with tracks; `modelBrief` adds
  `environment`; `fromSuggestion` sets aside narration that reads as a track change.
- **Presentation from the world, never from outside it.** A state's cues must be registry cues of kind weather
  (`weather`), light (`light.mood`, `light.candle`), scenery (`backdrop.scene`) or ambience (`atmosphere.scene`), with
  only the settings and limits the registry gives; `define` refuses anything else when it has the registry (the table
  always passes it), with a reason ("Tide, Slack: dice.tumble isn't weather, light, scenery or ambience."). `present()`
  adds the current states' cues before the world's own presentation cues, so they go through the same resolution
  (first cue of an id wins, planned cues fall back) and the stage plays them through its existing fictional-environment
  path. Neither the engine, the stage nor the table reads `navigator.geolocation`, a clock-based day/night or a weather
  service; a proof runs both with a trapped `navigator` and `fetch`.
- **Stable for everyone else.** `stateOf` adds `tracks` only when a world has them, so worlds without tracks hash,
  record and replay byte for byte as before (the R18 proof passes; `CAMPAIGN.md` is unchanged).
- **Table.** The stage shows an environment strip ("The world around": each track's state, its line, and when it next
  changes), with a soft glow on a track that just moved; the glow is off under `prefers-reduced-motion`. Environment
  beats are labelled "The world turns" ("It holds" for a draw that kept the state). The world sheet has an Environment
  section (each track, its states and how it moves, Redefine, and Edit to set it by hand from its states) and an "Add an
  environment track" form whose states are written one to a line (`Night, lasts 3, weight 2, cue light.mood tone=dark —
  Night falls`), round-tripping through `stateLines` / `readStateLines`. Redefining keeps state ids by name and refuses
  removing the state a track is in. The ripple hint offers "<Track> is <State>" and a rule effect for a track.
- **Hooks (one line each outside the R27 block in table-engine.js):** `stateOf`, `PRIOR_KEYS`, `PATH`, `BEATS`, `work`,
  `slot`, `readCond`, `restful`, `readList`, `checkModel`, `checkScripts`, `validateInner`, `step` (env context, refusing
  told env effects, `envTurn` before discoveries), `readOmenChange`, `proposeEdit`, `ITEMS` / `defineItem` / `define`, `branch`, `present`,
  `manifest`, `modelBrief`, `fromSuggestion`, exports (`readEnvEffect`, `environmentOf`, `envCueErrors`, `stateLines`,
  `readStateLines`). In table.js: the inspector section, `BEAT.environment`, the strip in `renderScene`, the Track form
  in `DEFS`, and `define` called with the registry.
- **For Carbon (report only; `capabilities.json` and `capabilities.js` are unchanged).** Tracks can name
  `atmosphere.scene`, which is planned for Carbon and falls back to the table's own weather today. For it to carry a
  track's scene, Carbon would need to publish its `preset` vocabulary (it is a free string in the registry now, so the
  engine can only check its length) and implement `PK_ATMOSPHERE.release`, so a world's night or storm is handed back
  when the scene ends. `sound.ambience` is kind `sound`, so a track can't name it; if Carbon audio wants track-driven
  ambient beds, the registry would need to say whether `sound.ambience` counts as ambience.
- Not done: environment changes aren't foretold by omens; a journey's time is per track, not per road; the teller loom
  doesn't mention tracks on its own; a track's `on` triggers move it at most once a turn (the first that fires), and an
  edge trigger (`when …`) compares the state before the turn with the state after the turn's own effects, before rules.
- Proof: `proofs/unit/mythos-environment-tracks.test.mjs`. No existing assertion changed.

### Fix: a roll can move a bond between two people
- Found while building R28: a roll's branch split on every "and", so "roll d20 vs 12 then Mara and Sefa Trust +1" was refused and the storyteller's bond offers failed in worlds without whole-number stats.
- A roll's branch now keeps a part whole when it reads whole (a change, a memory, an omen) and splits on "and" only otherwise. "Coin +1 and Oil -1" still splits as before, so history recorded earlier replays the same.
- Proof: `proofs/unit/mythos-roll-bond.test.mjs` (fails on the old engine, passes now).

### R29: the sample campaign uses every system
- Hollowmere now goes on after the reopen and undo: the player widens the world (a Tide track, a standing for the Glass Market and the Low Quay, a kind of promise, a market whose oil is 1 Coin cheaper while the Market thinks well of the party, a law the Tollkeepers can only enforce at slack water, a Lock key and what it teaches). The party promises, rests by the brazier, keeps its word, buys the oil the storyteller offers at the engine's price, and takes the key at flood, unseen.
- A second branch from the widened world breaks its word, takes the key at slack water in sight of the watch and pays the full price. The two worlds then disagree on standings, the promise, the breach and Coin, and the original's history is unchanged.
- Everything is still saved under the sandbox keys only. Market goods are given fixed ids so the campaign stays identical run to run.
- Engine untouched. Proof: `proofs/unit/mythos-campaign.test.mjs` (two new tests; the reopen test now reads the state right after the undo, since the campaign plays on). `pillars/mythos/docs/CAMPAIGN.md` regenerated.

### R30: minds
- **What a person knows.** In a world with knowledge (R19), each person (one of the party's characters, or a codex entry) can know things of their own, kept in `marks.minds: { <person id>: [knowledge id] }` at the mark path `mind.<person>.<knowledge>` (label "Sefa knows The Tide's Hour"). A condition reads `Sefa knows The Tide's Hour` or `Sefa doesn't know …`, beside the party's own `knows …`; the party's knowledge and a person's are separate. A world where no one knows anything of their own keeps no `minds`, so it reads, plays and hashes as before. A blank world (no knowledge) has no verb, no brief line and no state, and "Ana tells Bo about the sea" stays the story's own words.
- **Learning.** The world teaches a person with `<Name> learns <something>` (also `discovers` / `uncovers`) in an event choice, the branches of a choice's check, a rule, a foretold change a rule writes, a pursuit, or a kind of promise's consequences (`{to} learns …`). Each is a `learned` beat ("Sefa learns The Tide's Hour."). Said by the player or the storyteller, it is refused in plain words ("What Sefa knows comes only from the world itself … so it can't be learned by saying so."). A player's own roll or check whose branch would teach a person or hold a telling is refused whichever way the dice fall.
- **Telling.** `Mara tells Sefa about The Tide's Hour` (`tell Sefa about …` when the party tells what it knows) is a turn's own action, checked against the world as the turn has left it so far. The teller must know it, the one told must not, and both must be present: the party's own people always are, and a codex entry is where it stands (anywhere, in a world without places), so "go to Lighthouse; Sefa tells Old Bren about …" works. Each refusal has its reason ("Mara doesn't know The Tide's Hour, so there's nothing to tell. The party does: \"tell Sefa about The Tide's Hour\".", "Old Bren isn't where the party is (Old Bren is at Lighthouse) …", "Sefa already knows …", "A telling is to someone else."). A telling is a `told` beat ("Sefa tells Mara about The Tide's Hour."). It can't be foretold, left to a roll or written into a rule, event or law; the world teaches with "learns" instead. A standing's or a law's deed can be `telling <someone|anyone> about <something|anything>`, read only from what the turn recorded.
- **The storyteller.** Narration that reads as a telling or a learning is set aside. An effect `<Name> learns …` (also foretold or in a roll) is refused, and `set Sefa knows …` or `fact: Sefa knows …` teaches no one. The only way is an effect in the telling form, which the engine checks like the player's. The offline loom reads a telling ("Mara draws Sefa aside and speaks quietly.") and sends it to the engine as is.
- **Shown.** `manifest()` and `modelBrief()` carry `minds: [{ who, knows: [names] }]` (every character, then codex entries that know something; names only, no ids), the verb `<Name> tells <Name> about <something>` and one `cannot` line, all only when the world has knowledge. The prompt adds one line when the brief has `minds`. On the table, each person's token and each codex entry under "Also here" shows "Knows …" (four at most, then "and N more"), the Knowledge sheet shows "Also known by …", an edit of `mind.*` shows "knows" / "not yet", and the beat is labelled "Told". `offers()` proposes up to two "Tell <person here> about <thing>" offers, each previewed with `step()` and only when it would be accepted, keeping one within the four shown. `capabilities.json` / `.js` are unchanged.
- **History.** Learning, telling and an edit of `mind.*` are recorded changes with a prior, so undo, replay, `stateAt`, `branch` and `verifyHistory` carry them. Removing a person or a thing to know forgets it (recorded in the definition's prior, so earlier states still rebuild). Damaged minds are refused when a world is read: a mind of no one, of something not in the world, repeated, out of order, empty, not a list, or a recorded telling altered.
- **Not done.** Motivations or agendas driven by what a person knows. A person telling the party (the party still learns only as R19 says; R33 adds it, opt-in). A telling as a happening for "turns since" (R33 adds it). A world's own rules can teach but can't hold a telling. The deed list in the "isn't a deed this world can notice" error text doesn't name the new deed.
- **Behaviour changes in worlds with knowledge.** "the party learns X" said by the player, and "<Name> learns X" said by the player, are now refused instead of being narration. A player's narration that happens to read as a telling of a known thing between named people is now a telling, so an old log with such words would replay differently. A party "learn X" inside a roll branch is now refused with the learned-only reason instead of "isn't a change I can read".
- Proof: `proofs/unit/mythos-minds.test.mjs` (15 tests). Its first test replays a knowledge, standing and law world, with no one taught, against digests and record hashes taken from the R29 engine (fd699c06); the other 14 fail on that engine. The R18 digests in `mythos-ripples.test.mjs` still match. `CAMPAIGN.md` is unchanged. Full suite 732/732; SW precache audit clean.

### R31: motives
- **What a motive is.** A world may define `motives: [{ id, who, aim: "wants" | "fears", what, weight?, unless?, when?, does?, text? }]` (op `addMotive` / `updateMotive` / `removeMotive`; the input also takes `motive: "wants the Lock key"`). `who` is a person: one of the party's characters or a codex entry. `what` must name what the world has: an item ("wants the Lock key": that person holds it; only the party's own people hold items), something to learn ("wants to learn The sluice hours", or the bare name: that person knows it, R30), or a condition ("fears Tollkeepers standing <= -2", "wants that fact: the gate is open"). In a motive's own words a bare `knows …`, `doesn't know …` or `has …` is its holder's (`the party knows …` stays the party's). `weight` is 1 to 9 (1 is the default and isn't stored). Up to 40 motives, 6 to a person, never the same aim twice (in any words). Everything is read against the world when defined and whenever the world is read, and removing a person, a standing or a thing to learn that a motive names is refused until the motive goes. A world without motives keeps no `motives` and no `marks.ended`, so it reads, plays and hashes exactly as before.
- **State and conditions.** A motive is `open` while what it names doesn't hold, `quiet` (set aside) while its `unless` holds ("unless knows The sluice hours"), and `ended` for good, recorded in `marks.ended` at the mark path `motive.<id>` (label "Orrin wants the Lock key (ended)"), from the turn what it names comes about ("met" in between, after a definition or an edit). Any condition can read `Orrin wants the Lock key`, `Orrin fears …`, `Orrin doesn't want …` (true while that motive is open; the same aim in other words reads too, "Orrin wants to have the Lock key"), so a pursuit can run `while Orrin wants the Lock key`. A motive's own aim and `unless` can't read another motive.
- **Ending.** After the world's pursuits and again after the event draw, each motive whose aim holds ends, with a `resolved` beat: "Orrin no longer wants the Lock key: Orrin now holds the Lock key.", "Sefa no longer wants to learn The sluice hours: Sefa now knows The sluice hours.", "What Orrin feared has come: Tollkeepers standing <= -2." A motive set aside this turn by its `unless`, or taken up again, says so ("Orrin sets aside wanting the Lock key, for now: Orrin knows The sluice hours.").
- **Acting.** A motive with `does` (an effect list in the world's grammar, where a telling is its holder's own, "Orrin tells Sefa about The sluice hours", and no promise) is acted on, after the pursuits: on its own `when` (a trigger, as a pursuit's; every turn when it has none), only while open, and only when every telling in it would be accepted now (R30's checks: the teller knows, the one told doesn't, both present). Each person acts on at most one motive a turn, and at most 3 people a turn (who comes first moves on by one person each turn). When a person has more than one ready, the world draws one, weighted, from `rng(mix(seed, world id, rev, "motive", person))`, so the same world, action and seed always draw the same. The `motive` beat says who, which motive and what: "Orrin wants that Sefa knows The sluice hours, and acts on it: Orrin tells Sefa about The sluice hours." (or "…, so <text>." with the author's line), with "(drawn from 2 of Orrin's motives, weighing 1 in 2)" when it was drawn. A telling a motive makes is a `told` beat and a deed like any, judged by the world's laws and answered by its standings after the reactions. Nothing happens that the author didn't write.
- **The storyteller.** A motive can't be given, changed or ended by saying so: a turn's or a storyteller's "Orrin no longer wants the Lock key", "gives up on …", "stops fearing …", "Sefa now fears …", or "Sefa wants <something the world has>" with no such motive, is refused ("What Orrin wants or fears is the world's own, written by its author; …"), and narration that reads so is set aside. Restating a motive someone holds, or wanting what the world doesn't have ("Sefa wants a warm meal"), stays the story's words. `motive.*` isn't a value a storyteller can move. A motive ends only when the world itself makes its aim hold (a hand-over the engine checks, previewed). The offline loom may add "Orrin still wants …" for the actor's strongest open motive, read from the brief, in prose only.
- **Shown.** `manifest()` carries `motives: [{ who, motive, state }]` and one `cannot` line; `modelBrief()` carries `motives: [{ who, motive, state, weight?, unless?, does? }]` (names only, no ids), only in a world with motives; the prompt adds one line when the brief has them. On the table, each person's token and each codex entry under "Also here" shows "Wants …" / "Fears …" (open motives, strongest first, two at most, then "and N more"); the sheet lists motives with their state, how they act and an Edit that ends one by hand; a "Add a motive" form; the beats are labelled "Motive" and "Wish fulfilled" / "Fear come true" / "Set aside"; an edit of `motive.*` shows "ended" / "open". `capabilities.json` / `.js` are unchanged and there are no new files.
- **History.** Ending a motive, a motive's acts and an edit of `motive.*` are recorded changes; definitions keep `motives` in their prior. Undo, replay, `stateAt`, `branch` and `verifyHistory` carry them. Removing a motive forgets that it ended; changing who holds it or what it is about makes it not ended. Damaged motives are refused when a world is read: no one's, neither wanting nor fearing, about nothing the world has, a bad weight, an unknown part, a `does` that can't be read or tells for someone else, a motive inside a motive, an empty list, repeated ids, `ended` for a motive not in the world, repeated, out of order or not a list, and a recorded ending or motive beat altered.
- **Not done.** A motive held by the party as a whole. A codex entry wanting to hold an item (only the party's people hold items; write it as a condition). A motive's ending as a happening for "turns since" or a deed. `offers()` proposing anything from motives. Motives in the sample campaign (`CAMPAIGN.md` unchanged). An item whose own name starts with "The" still can't be moved by "get The …" (the item grammar drops a leading article); a motive's `what` finds such an item by its full name.
- **Behaviour changes in worlds with motives only.** The refusals above apply only where a world defines a motive; elsewhere "Orrin no longer wants …" stays narration. Worlds without motives are unchanged.
- Proof: `proofs/unit/mythos-motives.test.mjs` (13 tests). Its first test replays a town with knowledge, a telling, a standing, a pursuit and items, with no motives, against digests and record hashes taken from the R30 engine (c2b4042a); the other 12 fail on that engine. `CAMPAIGN.md` is unchanged. Full suite 745/745; SW precache audit clean.

### R32: the campaign uses minds and motives
- **Hollowmere plays on.** After the key is taken at flood, the player adds three things (fixed ids `ru-marks`, `mo-orrin`, `mo-toll`): a rule that teaches Sefa the sluice hours at the Low Quay ("Sefa learns The sluice hours", once), Orrin wanting to learn the sluice hours, and the Tollkeepers fearing `Tollkeepers Standing <= -3`, acting when `Archive Law is broken` and set aside once `fact: The Tollkeepers bar the lower locks` holds, with `does: fact: The Tollkeepers bar the lower locks`. The party goes back through the market to the quay, where the world teaches Sefa; then the turn "Sefa tells Orrin about The sluice hours" is a checked telling (a `told` beat), and Orrin's wish ends the same turn ("Orrin no longer wants to learn The sluice hours: Orrin now knows The sluice hours."). The law was never broken in sight in this world, so the Tollkeepers' fear stays open and never acts.
- **The hasty night diverges.** The same three definitions go into the branch from the widened world right after it is made. There the key is taken at slack water in sight of the watch, so the Tollkeepers act on their fear that turn, as written ("Tollkeepers fears Tollkeepers Standing <= -3, so they bar the lower locks before more is lost."), and their own `unless` sets the fear aside at once, so it acts once. At the market, "Sefa tells Orrin about The sluice hours" is refused (Sefa doesn't know yet; nothing is committed); at the quay the world teaches Sefa, but no one tells Orrin, so his wish stays open. The two worlds then disagree on who knows what (Orrin), on both motives' states and on the barred locks.
- **The table.** `tools/review/mythos_r3.py` builds a small world of its own through the page (new-world form, the character form, the Knowledge, Rule and Motive sheet forms, typed turns) and proves, at each size: Mara's token shows "Knows The Tide's Hour" once a rule teaches her (`minds_knows_shown_ok`); Sefa's shows "Wants to learn The Tide's Hour" (`motives_wants_shown_ok`); "Mara tells Sefa about The Tide's Hour" previews and logs a "Told" beat (`minds_told_ok`); Sefa's wish ends with "Wish fulfilled", and Mara's own motive (`does: fact: The lamps are lit`) acts by itself on the next turn with a "Motive" beat and is fulfilled by it (`motives_beat_ok`). The scene there is hit-tested for clipped controls (`minds_clipped`).
- Still saved under the sandbox keys only, and deterministic (every defined thing has a fixed id; two runs give identical digests). Engine untouched. Proof: `proofs/unit/mythos-campaign.test.mjs` (one new test; every earlier assertion unchanged). `CAMPAIGN.md` regenerated; the transcript now also prints who knows what, the motives and a refused telling where the campaign notes them. Full suite 746/746; SW precache audit clean.

### Wording: motive beats read for a person and a group alike
- "Tollkeepers fears …, so they …" read wrong for a group. A motive's beat now reads "Tollkeepers, fearing <what>: <what they do>." (and "Orrin, wanting …: …"), with any draw note before the colon. A set-aside reads "<who>: fearing <what> is set aside for now, because <condition>.", and a motive written as "that fact: The lamps are lit" reads "that the lamps are lit" in the story. Motives are new in R31, so no saved history carries the old words.
- Proof: the R31 and R32 tests now expect these words. 746/746.

### R33: a person tells the party
- **Opt-in, one thing at a time.** A thing to learn (R19 `knowledge`) may carry `tellable: true` ("Can be told to the party" on the Knowledge form; anything but a tick leaves it out, as `once` does, and a stored value other than `true` is refused when a world is read). Only such a thing can be told to the party. A world with nothing tellable reads, plays and hashes exactly as before: there "ask Orrin about …" stays the story's own words, and "Orrin tells the party about …" is refused with R30's words.
- **Telling the party.** `Orrin tells the party about The toll rate`, or the party's own turn `ask Orrin about The toll rate` (also "we ask …"), is a checked telling: the teller knows it, the party doesn't yet, and the teller is where the party is (R30's presence rule). Refusals are plain: "Orrin doesn't know The sluice hours, so there's nothing to tell.", "The party already knows The toll rate.", "Orrin isn't where the party is (Orrin is at Lock), so nothing can be told by Orrin now.", and, for something not marked tellable, R30's "… so Mara can't teach the party The keeper's name by telling it.". The party then knows it exactly as R19 learns: the `known.<id>` mark, a `learned` beat ("Learned: The toll rate. Two coins a hull.") right after the `told` beat ("Orrin tells the party about The toll rate." / "The party asks Orrin about The toll rate, and Orrin tells the party."), so `knows …`, a quest that opens on or wants it, "turns since learning …", and a standing's or a law's `learning …` all answer it the same turn. A standing's or a law's deed can also be `telling the party about <something|anything>`, and `telling anyone about …` now includes the party.
- **A happening.** `turns since telling <someone|the party|anyone> about <something|anything> >= N`, read after an event's own title, kept under the time key `tell.<to>.<what>` (`@` the party, `*` anyone or anything). It is stamped only from tellings a turn actually made (the action's or a motive's), never from a hand edit of `known.*` or `mind.*`, and `time.*` can't be edited by hand. The same form works for tellings between people (R30) in any world with knowledge.
- **Motives.** A motive's `does` may hold its holder's own telling of the party ("Wren tells the party about The sluice hours", with `what: that the party knows The sluice hours`), checked as any telling; it acts only when the telling would be accepted now, and the motive then ends. An `ask` form, someone else's telling or something not tellable in `does` is refused when the motive is defined.
- **The storyteller.** Only the checked form teaches the party: an effect `Orrin tells the party about …` (or `ask …`) goes to `step()` and is refused there if Orrin doesn't know it, isn't here, or the party knows it. Narration that reads as either is set aside; `learn …` / `the party learns …` stay refused; prose and facts teach no one. Neither form can be foretold, left to a roll or written into a rule or event.
- **Shown.** `manifest()` and `modelBrief()` add the verbs `<Name> tells the party about <something>` and `ask <Name> about <something>`, `minds[].canTell` (names a present person could tell the party now) and an amended `cannot` line, all only in a world with something tellable; the prompt adds one line then. `offers()` adds up to two "Ask <person here> about <thing>" offers (kind `ask`, previewed with `step()` first, sharing the telling's kept place within the cap of four). The Knowledge sheet shows "· can be told". The beat is R30's `told` (labelled "Told"); `.lt-deed.lt-k-ask` styles the offer.
- **History.** Telling the party is the recorded change `known.<id>` (and any `time.tell.*` stamp), so undo, replay, `stateAt`, `branch` (a telling keeps its age) and `verifyHistory` carry it.
- **Fix: an item line for a change that didn't happen.** A world's own effect held at its limit (a rule's "use Flask" with none left) printed "The last Flask is used." with no change. Now, like a number held at its limit ("Lamp oil -1" at 0, which prints no line of its own and no change), it says nothing; the rule's own text is still printed as written. A player's own turn is unchanged (its "use" with none left is still refused). Old saved stories keep their words; histories still verify.
- **Not done.** A teller named in "turns since" ("turns since Orrin told …"). The party telling the party, or a person telling the party what isn't marked tellable. A codex entry walking to the party to tell it. `offers()` offering a character to ask themselves (each character's offers ask others only). The "isn't something whose time this world keeps" error text still doesn't list telling. A rule's own text line still prints when its every change was held at a limit (left as is: it is the author's line).
- **Behaviour changes in existing worlds.** None in a world with nothing tellable (the fixture below). In any world with knowledge, `turns since telling <person> about …` is now a readable happening (it was refused before, so no saved world used it). Worlds whose rules or events "use" an item with none left no longer show that item line.
- Proof: `proofs/unit/mythos-tell-party.test.mjs` (10 tests). Its first test plays a world with knowledge, minds, a standing and a journey rule, nothing tellable, through "ask Orrin about …", a refused telling of the party and an R30 telling, against the digest, record hashes, manifest and brief taken from the 3c6602c9 engine; the other 9 fail on that engine. The R30, R31 and R18 fixtures still match; `CAMPAIGN.md` is unchanged. Full suite 756/756; SW precache audit clean.

### V4.2 From the archive to the table (FX-20261216-CLAUDE-JOURNEYS, CHECK-1)

- A record with an id and words, on the Lore wall or in a private archive file (an entry, a prompt, a transcript in any
  collection), becomes the Living Table's draft with **Use in the table** / **Use as a draft**. Only the draft is written
  (`prometheus.mythos.draft`, `draft.js`); nothing is imported, and the Lore wall and the file stay as they are. A
  repeated id in a file is listed but can't be drafted.
- The composer shows the draft, its origin and how much of it fits (1000 characters, whole words). The turn confirmed
  from it names its source: `{ origin, id, title, file?, sha? }` on the turn's log entry, the SHA-256 over the record's
  full text. The engine accepts no other keys and refuses the whole turn on a bad source; the record hash covers it.
  Worlds without sources verify exactly as before (all eight historic engines' saves).
- The chip on the turn (and the timeline row) leads back: the Lore wall scrolls to the entry, or the archive file is
  asked for again and the record's fingerprint is compared ("exactly the ones the turn was drafted from" or "changed
  since"). Branch, reload and undo work as before; the original world stays byte-identical.
- The draft is cleared only after the turn is saved, and only if it is still the same draft; a damaged draft is shown
  and left until the player discards it.
- Proofs: `proofs/unit/mythos-archive-draft.test.mjs` (8); browser walk `tools/review/mythos_archive_journey.mjs`.

## Fiction and presentation kept apart (V4.2, 18 Dec 2026)

`capabilities.json` is now version 3. Every cue parameter names its role (`roles` explains them):

- **presentation**: how the table looks or sounds (a tone, a strength, a palette, a provider preset). Never read as a fact.
- **story**: words shown as the storyteller's or the world's own text (`ui.banner.text`, `ui.offers.*`). Shown, never written
  into the chronicle and never a fact; an offered move only fills in an ordinary turn to preview.
- **reference**: must name something the world already holds (`map.focus.place`, `refers: "place"`). `resolveCues` checks it
  against the world `present()` and `fromSuggestion()` pass in; a name the world doesn't hold drops the cue with a reason, so no
  cue can bring a place into the story.

Facts live only in the world and change only through a turn the engine reads and the player confirms. Unsupported cues (unknown,
a planned provider that isn't on the page with no fallback, an unheld reference) are dropped with a reason and change nothing;
`proofs/unit/mythos-cue-separation.test.mjs` proves it, and that the table previews, commits and presents a turn with no storyteller
and no provider at all (inference stays optional).


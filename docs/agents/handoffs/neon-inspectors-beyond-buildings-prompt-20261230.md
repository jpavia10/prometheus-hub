# Neon prompt — inspectors beyond buildings · 2026-12-30

Copy-paste prompt for Neon, filed where the fleet reads it. Joseph directed
this the same evening Fort Inspector Part 1 (Checks 1–4) integrated.

---

Neon — Fort Inspector Part 1 is integrated and merged (PR #334, tools only,
baseline 2,432 faults verified exact). Joseph's direction tonight: make
inspectors for the other aspects of the test too, not only first-person
buildings. Same discipline as Part 1: browser-free where possible, baseline
fault counts captured first, fixes verified by fault-count drops against the
baseline, non-regression comparator (improvements pass, worsening fails), unit
tests with deliberately broken examples caught and compliant examples passed,
handoff in the drop folder with overlap warnings. No economy, raid, morale,
movement, or simulation constants changed without Joseph's approval; saves
and the 512 Argus plates preserved; Sebastian checks and integrates; Joseph's
acceptance is his Galaxy after close and reopen, implementation is not
acceptance.

Build these inspectors, in this order:

1. Objective chain completion. Every objective in sequence must be completable
   and its completion verified — a stuck objective (Joseph watched a playtest
   sit at 29/30 wall lengths) gates every later quest, so chain reachability
   is the spine. Flag objectives that cannot complete, complete without their
   condition, or block successors.
2. Production halt/resume and no-baseline/no-worker-no-output. Joseph's core
   design law: no constant stream of resources — the player only gets
   something if someone is doing that task (stone accruing at 4.3/minute with
   nobody gathering is the named defect). Flag any resource accruing with no
   assigned worker performing the task, producers that fail to halt at
   internal capacity, and producers that fail to resume when carriers clear
   space. Blocked-building fallback included: people from a halted building
   should do idle work and finish their current trip before returning.
3. Carrier/hauling routing and closest-resource/pathfinding targets. Flag
   workers who do not choose the closest valid resource (Joseph watched two
   people and two oxen walk past a closer tree), pathfinding that targets
   empty field/air (they chopped nothing), resources appearing from nowhere
   (a tree out of fog), and hauling that does not boot up automatically when
   the production chain needs it. A tree has to exist for you to get wood:
   no wood from air, felled tree removed, regrowth governs supply.
4. Economy conservation. Goods are created only by work, moved only by
   carriers, consumed only by named sinks; flag creation/destruction leaks,
   over-capacity accounting that reads as more than held, and rate-versus-
   halted contradictions in any panel.
5. Raid/defense/garrison rules. Villagers cannot be killed unless they are
   army people; during a raid villagers garrison inside buildings, defensive
   buildings first, destination balancing proximity against defensive
   quality; a building whose assigned person dies has nobody assigned.
   Flag violations of each rule. Defense-rating numbers stay proposal-only
   until Joseph rules on the raid trial.
6. Save/reload integrity. Round-trip at many states — mid-raid,
   mid-construction, mid-trade, mid-haul — not once; flag any field that
   fails to survive, including event history and in-flight cargo.

Read the ledger first (docs/agents/handoffs/fort-feedback-ledger-20261229.md,
Joseph — Direct feedback, 2026-12-30 evening voice harvest) and check what
pushed since before starting. Astra chooses his own work and leads scale;
Duet owns interiors; Claude owns animation and finish. Report baseline fault
counts per inspector with the first drop, even before any fix lands.

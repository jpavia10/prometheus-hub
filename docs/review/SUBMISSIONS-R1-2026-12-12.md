# Grok and Muse submissions, 12 Dec 2026: what is accepted, what needs corrections

Reviewed by Claude (acting chief architect, pre-Astra reconciliation R1). Gemini's four pieces are in
`NEON-REVIEW-2026-12-12.md`. Nothing below is merged as code; what is accepted is a design or a contract.

## Grok: cinematic system, provenance manifest, 11 stills and 6 clips

**Accepted: the transition grammar.** Every journey is exit + connector + entrance, joined only at shared anchor frames
(IRIS, VEIL, SHAFT, HORIZON, and WORLD = the place's own painting), in three tiers: Express (the last 1.0 to 1.3 s of the
entrance, the default, within the 1.5 s rule), Journey (3 to 6 s, Director Mode) and Odyssey (a bespoke film, first visit
or "the long way"). 112 base segments cover all 1,722 directed journeys between 42 places. This is now code:
`journeyPlan`, `pickSegment`, `parseSegmentId` and `joinOf` in `kit/media/media.mjs`, a `segments` list in the media
manifest, and six unit proofs (`proofs/unit/media.test.mjs`). Navigation still never waits for media; anything not cached
falls back a tier, then to the existing poster, procedural portal or instant cut.

**Accepted: the provenance schema** (`prometheus.asset-provenance/1`): tool, model as reported or null, prompt,
references, times, reviewer, verdict, licence, post-processing. Iris Atelier keeps it. Grok's own advice stands: strip the
generator's audio before anything ships.

**Assets: concept only, not for the town yet.** I looked at the stills myself rather than taking the self-review:
- The Undercroft descent (hypogeum) is the best image of the set: a real sense of depth, lamp light and carved stone.
  Keep as the reference for the Undercroft.
- The IRIS anchor plate meets its own rule (bright centre, dark periphery) but is generic fantasy art; fine as a
  placeholder for the anchor, not as the town's look.
- The "throw everything" finale is the opposite of what Joseph asked for: a collage of clip-art buildings, three
  fireworks, a galaxy, an aurora and lightning in one frame. More effects, not more art. Rejected as a direction.
- All stills are 1280x720 or 720x1280. Production needs 1920x1080 and 1080x1920 at least.
- Five of the six clips are over the 10 MB the Drive connector can read, so I could not review them frame by frame.
  Grok's own notes are honest (the aurora connector barely moves; the kaleidoscope's centre drifts), but they are not
  independent evidence. They need a media home I can read (see the media decision in the desk report).

**Answers to Grok's questions.** Anchor grammar: yes, as above. Express tier 1.0 to 1.3 s: yes, capped at 1.5 s in code.
Media home: undecided, needs Joseph (no spending). Undercroft and Speculum: proposed places, not built; Astra decides
with the town. Oneiros motif vocabulary: Iris Atelier, once activated. Aetherium API: Aetherium is the engine
(`kit/aetherium/`); the transitions' procedural fallback is an Aetherium portal preset, so there is one engine, not two.

## Muse: return ledger and verb-grouped finder prototype, navigation contract, supplements

**Accepted as design input; not merged as code.**
- The "left open" return ledger is the right idea: pillars record `{pillar, activity, ts, deepLink}` when an activity is
  left unfinished, and the Hub shows a short "continue where you left off" list with Resume, Done and Dismiss. Muse's caps
  (about 12 entries, 30 days, one per pillar) are adopted.
- The verb-grouped finder and the verb map are adopted: the collisions Muse found (Athenaeum/Academia,
  Dionysia/Orpheus, Calliope/Mythos, Forge/Presence, Midas/Icarus) go to ChatGPT to differentiate in the registry.
- The navigation contract (any place within 3 actions and 3 s, the finder one tap from everywhere, back restores where
  you were) is adopted as a test target for Astra's town.
- The shell audit checklist (about 3 minutes per unbuilt place) is adopted.

**Corrections before any of it is built:**
1. 42 places, not 41: Iris Atelier is missing.
2. Generate the finder from `pillars.json` and the town contract, never a hand-written list. The live Ctrl+K finder had
   exactly this defect (it still offered the paused Money page and missed Midas and Titan); it is fixed in d193 and CI
   now fails if the finder and the registry disagree.
3. The sample ledger entries use a real family name from Kin's research. Sample data must be invented; Kin's records are
   private and never leave Kin.
4. Add a `verb` field to the registry (Muse's recommendation) so the finder groups by what you do there.

## Scores

`collaborators/CONTRIBUTOR_SCORES.md` rows 696 (Grok, 9) and 697 (Muse, 8).

<!-- doc-status: current; normative: yes (for the branch clean-up, HUB-MUS-08) -->
# Old branches: what can go (Claude, 6 Dec 2026)

Checked against `main` on 6 Dec 2026 with `git cherry` (is each commit's change already in main?) and, for the rest, whether main has rebuilt the same thing since. Nothing below holds work that is wanted and missing from `main`. Claude does not delete branches; Joseph or Muse does.

**How (so nothing is lost):** for each branch, first push a tag `archive/<branch name>` at its last commit, then delete the branch. The branch list gets clean; every commit stays reachable from its tag.

## Prometheus Hub (`jpavia10/prometheus-hub`): 24 branches

### Already in main (16)

- `cursor/command-deck-polish-330d` (2026-11-10, Cursor Agent)
- `grok/apollo-datasets-part2` (2026-11-10, jpavia10)
- `grok/apollo-datasets-part3` (2026-11-10, jpavia10)
- `grok/argus-reset-20261110` (2026-11-10, jpavia10)
- `grok/garage-kia-factory-schedule` (2026-11-10, jpavia10)
- `grok/hermes-billers-2` (2026-11-10, jpavia10)
- `grok/hermes-phishing-2026` (2026-11-10, Grok Bot)
- `grok/icarus-marketdays-2027` (2026-11-10, jpavia10)
- `grok/icarus-metrics-part2` (2026-11-10, jpavia10)
- `grok/kairos-dates-2027` (2026-11-10, Grok Bot)
- `grok/money-bt-hardship-20261110` (2026-11-10, jpavia10)
- `grok/newcaps-data` (2026-11-10, Grok)
- `cursor/event-envelope-location-1e40` (2026-11-14, Cursor Agent)
- `cursor/proofs-live-reconcile-e934` (2026-11-14, Cursor Agent)
- `cursor/redact-payoff-figures-9353` (2026-11-14, Cursor Agent)
- `cursor/lighthouse-ci-c04c` (2026-11-19, Cursor Agent)

### Superseded (8): Cursor experiments of 3-19 Nov; main has since rebuilt each idea (the now line, the pearl palette, the precache list, the search box, the money guard, the pre-merge checks)

- `cursor/morph-particles-hub-3adc` (2026-11-03)
- `cursor/icarus-apollo-data-fixes-8867` (2026-11-14)
- `cursor/pearl-cyan-core-4a09` (2026-11-14)
- `cursor/premerge-checks-privacy-6da7` (2026-11-14)
- `cursor/arrival-now-line-4934` (2026-11-19)
- `cursor/offline-precache-chip-635d` (2026-11-19)
- `cursor/palette-combobox-verbs-9e8b` (2026-11-19)
- `cursor/ranked-brief-bb44` (2026-11-19)

The two old Cursor branches the board named are `cursor/morph-particles-hub-3adc` (the 3 Nov hub rebuild that was not taken) and `cursor/command-deck-polish-330d` (already in main).

## Titan Reliquary (`jpavia10/titan-reliquary`): 54 branches

`main` restarts on 14 Nov 2026 (77 commits since). 53 branches are on the history before that (29 Sep to 11 Nov): the September theme and wing rescues, the October work-in-progress branches, `dad-view`, `p2-intake`, `amb-beds`, the `ui/*` experiments of 20 Oct, `art-intake`. All of it was redone in the builds since (the new front is `next.html`). The tag `site-backup` already keeps the history up to tr87 (4 Oct); the `archive/` tags keep the rest.

- `music-intake` (4 Dec): an intake run that wrote into this repo's `audio/music/` the day before the music moved to `jpavia10/titan-media`; the workflow now writes there. Already superseded.

### The 53 old-history branches

- `claude/add-claude-md` (2026-09-29)
- `claude/fx-engine` (2026-09-30)
- `claude/rescue-atmo-abyss-0eed26877840f0db` (2026-09-30)
- `claude/rescue-atmo-afterhours-19256f64a4a934da` (2026-09-30)
- `claude/rescue-atmo-afterhours-dbfbfb53b6978675` (2026-09-30)
- `claude/rescue-atmo-colossus-c70f6d57d34bf24d` (2026-09-30)
- `claude/rescue-atmo-cursedwing-26afbb565f5de5fd` (2026-09-30)
- `claude/rescue-atmo-cursedwing-59fe235a5bf99e67` (2026-09-30)
- `claude/rescue-atmo-kaleido-5b153aa27c043ba0` (2026-09-30)
- `claude/rescue-atmo-kaleido-8f0b777001c15030` (2026-09-30)
- `claude/rescue-atmo-neon-9df853a74c5a95bb` (2026-09-30)
- `claude/rescue-atmo-nocturne-8f857dc8ebfc142b` (2026-09-30)
- `claude/rescue-atmo-nocturne-b46569ee9759e059` (2026-09-30)
- `claude/rescue-atmo-notepad-2722725a2325a83c` (2026-09-30)
- `claude/rescue-atmo-notepad-747acce95499f476` (2026-09-30)
- `claude/rescue-fx` (2026-09-30)
- `claude/rescue-fx-engine-2ddb5d14d67abd4f` (2026-09-30)
- `claude/rescue-gallery` (2026-09-30)
- `claude/rescue-themes-79e4297253eda734` (2026-09-30)
- `claude/rescue-themes-a` (2026-09-30)
- `claude/rescue-themes-b` (2026-09-30)
- `claude/rescue-wing-gallery-54b53c241d07506a` (2026-09-30)
- `claude/rescue-wing-hall-c1a7bf8c6642194e` (2026-09-30)
- `claude/rescue-wing-lab-1846364bceafce98` (2026-09-30)
- `claude/rescue-wing-study-5ad1da4c2aa16d88` (2026-09-30)
- `claude/rescue-wing-table-1b943576ffe0b03f` (2026-09-30)
- `claude/rescue-wing-vault-70231190895da685` (2026-09-30)
- `claude/splash-v2` (2026-09-30)
- `claude/themes` (2026-09-30)
- `claude/wing-gallery` (2026-09-30)
- `claude/wing-hall` (2026-09-30)
- `claude/wing-lab` (2026-09-30)
- `claude/wing-study` (2026-09-30)
- `claude/wing-table` (2026-09-30)
- `claude/wip-a377c53362f0e911d` (2026-10-01)
- `claude/wip-a74490867fc2ed3b2` (2026-10-01)
- `claude/wip-afe7a355123e1136f` (2026-10-01)
- `claude/dad-view` (2026-10-04)
- `claude/p2-intake` (2026-10-04)
- `claude/amb-beds` (2026-10-05)
- `claude/amb-music` (2026-10-05)
- `claude/amb-react` (2026-10-05)
- `claude/fx-v3` (2026-10-05)
- `claude/health` (2026-10-05)
- `claude/certainty` (2026-10-06)
- `claude/lineage` (2026-10-06)
- `ui/deck` (2026-10-20)
- `ui/hologram` (2026-10-20)
- `ui/orrery` (2026-10-20)
- `ui/sonic` (2026-10-20)
- `claude/media-sites` (2026-10-21)
- `ui/ask` (2026-10-21)
- `art-intake` (2026-11-11)

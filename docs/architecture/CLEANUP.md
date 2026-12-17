# Cleanup ledger

All paths below are relative to `docs/agents/grok/transitions/evidence/destinations/`. Recoverable at `fb1ee4e7f2b9cd580e93402d454706aa12a1f7b6`. Each removed report matched exactly one retained file byte for byte. Full-tree reference checks found no filename consumers. No runtime, registry, build, offline, test, migration, agent or evidence index dependency was found. The handoff references the evidence directory. Git history retains both names.

| Removed duplicate | Retained evidence | Bytes |
|---|---|---:|
| dist_sweep-immersive-district-phone.json | sweep-immersive-district-phone.json | 10317 |
| distuw_sweep-immersive-district-uw.json | sweep-immersive-district-uw.json | 10195 |
| expr_sweep-expressive-all-phone_uw.json | sweep-expressive-all-phone_uw.json | 23142 |
| flag2_sweep-immersive-athenaeum_foundry_hearth_mythos-phone_uw.json | sweep-immersive-athenaeum_foundry_hearth_mythos-phone_uw.json | 2352 |
| flag_sweep-immersive-flagships-phone_uw.json | sweep-immersive-flagships-phone_uw-r1.json | 2894 |

The former public Mythos seed (5,153 bytes at `2cac3420`, `pillars/mythos/canon-data.js`) was removed for privacy. Its complete source and parsed records are backed up privately. App boot, worker, HTML and regression checks now use the private archive flow. Historical public copies remain outside this cleanup. No owner store or artwork was deleted.

The public Continuity binder seed was replaced by an empty compatibility script. Preserved the 3,470-byte original privately with matching digest. Confirmed shell, worker and proof references. Source revision e3fa0c75. Browser sections are not migrated or erased.

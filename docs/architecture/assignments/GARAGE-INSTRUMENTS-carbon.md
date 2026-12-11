<!-- doc-status: current; normative: yes (for Carbon, GAR-CAR-01) -->
# Garage as precision instruments: a signature view (Claude, 11 Dec 2026)

The commission names Garage's creative territory: "precision instruments". Garage holds two vehicles (the 2025 Sorento Hybrid and
the 2021 Yamaha MT-07), their manual service schedules with intervals, every service done, fuel fills, paperwork, tire and chain
data, and since d175 the due services with their supplies, linked to Kairos, Quartermaster and Records (Workflow C).

**Work on:** branch `carbon/GAR-CAR-01`. Read `pillars/garage/` whole, `docs/architecture/RECORDS.md` section 6 (Workflow C) and
Muse's Garage signature brief if one has landed (`incoming`, `garage_muse_signature-brief_*`).

**Build:** a signature view behind `?view=instruments` (the present page unchanged without it): the vehicle's state as instruments
read at a glance on a phone: next service as a dial against its interval in miles and months, fuel economy from the fills,
the last service and its receipt, all from the records Garage already keeps (no new data, no copies of other pillars' records;
open a record with `PK.reveal` as Workflow C does). Thumb reach at 390 px, reduced motion, no WebGL needed.

**Done when:** the view works on both vehicles with empty and full stores, every existing proof passes (WORKFLOW-C included), a new
proof `GARAGE-INST-1` checks the dial against a known schedule row, and Claude has used it on a phone. The owner decides whether it
becomes the default.

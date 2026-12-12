# Continuity · Sovereign Vault — signature-experience brief (CON-MUS-06)

Grounded in `pillars/continuity/` at hub head 4c3098c (2026-12-11):
`pillar.json` (collection `section`), `app.js`, `binder-seed.js` (structure
only), `legacy-policies.js`, `small-estate.js`, `stage.js`. This brief names
fields and states only — no locator contents, no section contents, nothing
secret, by design.

## 1. The one interaction

**Turn the seal; the binder is the seal.** Continuity's stage already draws
concentric cryptographic rings; the signature makes those rings *be* the
emergency binder. The outer ring is divided into one arc segment per binder
section, colored by its readiness status — ready, partial, missing. The inner
ring is the vault itself: sealed, unseeded, or unlocked-in-RAM, with its eight
cipher tumblers. The owner's thumb drags the outer ring around; each segment
that crosses the six-o'clock detent names itself in the thumb zone (section
name, status, and — only after a deliberate tap — its non-secret locator).
The one missing segment is findable by touch alone: it is the gap in the ring.
Unlocking is the center of the same object: passphrase field and Unlock live
in the thumb zone under the seal, and a correct passphrase visibly aligns the
tumblers and warms the inner ring; Lock & Wipe is always one thumb-tap away.
The pillar's whole truth — *how ready is the binder, where are the gaps, is
the vault sealed* — is one object the thumb can interrogate in the dark,
which is the actual use case: an emergency, one hand, no patience.

## 2. What it shows

Exact records and fields, structure only:

- **Binder sections** (collection `section`,
  `prometheus.continuity.sections`): `name`, `status`
  (`ready` / `partial` / `missing`), `locator` (non-secret physical locator
  text). Seeded from real records with gaps named honestly — 10 sections
  today, mixed statuses, no fabricated "ready" rows (the seed's stated rule).
  Readiness % = ready ÷ total, as computed today.
- **Vault envelope** (`prometheus.continuity.vault`): `salt` (16 B), `iv`
  (12 B), `ct` (AES-256-GCM ciphertext), key derived by PBKDF2-SHA256 at
  250,000 iterations. The signature surface shows only vault *state*
  (UNSEEDED / SEALED / UNLOCKED IN RAM) — never ciphertext, never plaintext,
  never the passphrase. Plaintext exists only in memory after unlock, as today.
- **Passphrase entropy** readout (bits, computed as the owner types) and the
  recovery-sheet export — existing elements, kept in the unlock sheet.
- **Accounts-after-death reference** (`legacy-policies.js`, 27 rows):
  `service`, `feature`, `after_death`, `set_up_now`, `quote`, `url` — public
  policy research, searchable in its sheet.
- **CA small-estate reference** (`small-estate.js`): `rule`, `value`,
  `code_section`, `url` rows (Probate Code thresholds and forms), marked
  not-second-read in the source — the brief keeps that mark visible.

Left out of the seal surface: locator text (behind a deliberate tap, against
shoulder-surfing), section editing, reference tables, the ICE cover-sheet
print view, drill scheduling. All one tap down in sheets. Nothing secret is
ever rendered on the seal, locked or unlocked.

## 3. The phone layout

390 px, one hand, usable under stress: huge targets, text labels on every
state, nothing conveyed by color alone.

```
┌──────────────────────────────┐
│ Continuity        Prometheus │
│        ╭─────────╮           │
│      ╭─ binder ring ─╮       │  segments = sections,
│     │  ╭─ tumblers ─╮ │      │  gap = missing
│     │  │   SEALED   │ │      │  center = vault state
│      ╰─────────────╯         │
│           ▼ detent           │
├──────────────────────────────┤
│ [Section name] · partial     │  named-segment strip
│ tap to reveal locator        │  (locator hidden until tap)
├──────────────────────────────┤
│ Passphrase [__________]      │  thumb-zone unlock,
│ [Unlock Vault] [Lock & Wipe] │  56px, Lock always present
│ [Binder] [Accounts] [ICE]    │  sheet actions, 48px
└──────────────────────────────┘
```

- Thumb zone: named-segment strip, passphrase field, Unlock, Lock & Wipe,
  sheet actions. Lock & Wipe is never buried — when unlocked it is the
  largest button on screen.
- One tap away (sheets): section detail + status set + locator reveal,
  add-locator form, binder list, accounts-after-death search, small-estate
  reference, ICE cover sheet, recovery-sheet export, drill scheduling.
- Back: sheet dismiss returns to the seal at the same rotation; back from the
  seal exits to the desk. **Unlocked state does not survive navigation**:
  leaving the pillar (or 2 minutes idle, whichever first) wipes plaintext and
  returns the seal to SEALED — stated on screen, not silent.

## 4. Motion and depth

- Ring rotation is direct-manipulation with detents per segment; tumblers
  rotate slowly only while unlocked (existing stage behavior: faster spin
  unlocked, slow sealed) and align with a 400 ms settle on unlock — the one
  celebratory motion, earned by a correct passphrase.
- Depth: two rings at slight scale steps, named segment lifted. Canvas 2D via
  kit stage, DPR ≤2. No WebGL — a vault should not need a GPU.
- Reduced motion: no spin, no settle animation; segment naming by tap or
  prev/next buttons; unlock state change is instant text + ring color + label.
- Without canvas: named-segment strip, unlock controls and sheets carry
  everything; the seal degrades to a static SVG ring with labeled segments
  and the same status text. Crypto is WebCrypto, untouched by presentation.

## 5. The two most common tasks, in taps

Tap counts from the current UI code (tabs: Encrypted Sovereign Vault /
Binder Readiness Checklist / Accounts After Death; vault pane default):

1. **"What's missing from the binder?"**
   Now: readiness % is on the stage readouts (0 taps), but *which* sections
   are partial/missing requires tapping Binder Readiness Checklist (1) and
   scanning the section list. **1 tap + scan.**
   In the brief: the missing segment is the visible gap in the ring and the
   strip names the worst-status section on load (**0 taps**); one drag or
   prev/next tap walks gaps in status order; tap strip opens the section
   sheet (**1 tap** to locator reveal + status set).
2. **Fix a section's status after handling it** (e.g. missing → ready).
   Now: checklist tab (1), scroll to the row, tap "Cycle status" — which
   cycles missing → partial → ready → missing, so missing→ready costs
   **2 taps** on the button and overshooting costs 2 more. **3 taps + scroll,
   error-prone.**
   In the brief: tap the segment (or its strip), tap the target status chip
   directly — ready / partial / missing as three labeled chips.
   **2 taps, deterministic, 0 scrolls.**

(Unlock itself stays passphrase-type + 1 tap in both — deliberately; the gain
is placement: field and Lock in the thumb zone, no scroll, and auto-wipe on
exit. Speeding up passphrase entry is not a goal this pillar should have.)

## 6. Budget

- Largest image: **none added** — seal is canvas paths; 0 KB new imagery.
- Script added: **≤12 KB uncompressed** (ring segments, detents, sheets) over
  today's continuity payload (app.js 31 KB, legacy-policies.js 22 KB,
  small-estate.js 9 KB, binder-seed.js 3 KB, stage.js 2 KB). No new
  dependency; WebCrypto calls unchanged.
- Frame rate: ≤16 segments, ≤40 path ops/frame, **60 fps** during drag on a
  mid phone; idle animation only the existing slow tumbler spin while the
  page is visible, halted off-screen/hidden by kit stage. Under reduced
  motion: zero idle frames.
- Battery: PBKDF2 at 250k iterations is the deliberate cost center and stays
  exactly as-is — one derivation per unlock/seal attempt, never per frame,
  never speculative. No timers except the 2-minute auto-wipe countdown,
  which is a single timeout.

## 7. Three risks and how to test each

1. **Plaintext or passphrase leaks into presentation state** — segment names,
   strip text, sheet DOM, or rotation state must never carry vault contents.
   Test: proof unlocks with a canary plaintext string, rotates the seal,
   opens/closes every sheet, then asserts the canary appears nowhere in
   localStorage/sessionStorage/DOM outside the editor textarea, and is gone
   from memory-visible DOM after Lock & Wipe and after navigation away.
2. **Status color becomes the only signal** — ready/partial/missing by hue
   alone fails in sunlight, grayscale, and color-blind use, in exactly the
   emergency conditions this pillar exists for. Test: screenshot proof in
   forced-colors/grayscale asserting segments remain distinguishable by
   pattern (solid / hatched / gap) and the strip always carries status as
   text.
3. **Auto-wipe surprises or fails** — wiping mid-edit loses work; not wiping
   leaves plaintext alive. Test: proof sets idle timeout short via fixture,
   asserts wipe fires and seal shows SEALED with a visible notice; asserts
   typing in the editor resets the countdown; asserts back-navigation wipes
   immediately regardless of timer.

## 8. How to know it worked (proofs/run.py checks)

1. Seed `prometheus.continuity.sections` with 10 fixture sections
   (mixed statuses) and no vault; load `pillars/continuity/` at 390×844;
   assert readiness % matches ready÷total, center state reads UNSEEDED, and
   the strip names a worst-status section with status as text.
2. Drag the ring one detent; assert named section changes in ring order and
   storage is unchanged; open the sheet, tap the `ready` chip on a `missing`
   section; assert exactly one status write and readiness % recomputes.
3. Seal a fixture vault, reload, unlock with the fixture passphrase; assert
   state UNLOCKED IN RAM and Lock & Wipe is the largest thumb-zone target;
   tap it and assert plaintext is absent from DOM and storage; repeat load
   with `?still=1` and assert prev/next segment buttons work with no running
   animation.

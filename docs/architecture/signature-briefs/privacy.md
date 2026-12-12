# Privacy · CA DROP — signature-experience brief (PRI-MUS-09, Muse, 2026-12-11)

Grounded in `pillars/privacy/pillar.json` (collections: `broker`, `account`; mission: "Shrinking public footprint: California DROP broker removal tracker, credential rotation & S24 Ultra hardening"), `index.html`, `app.js`, `brokers-data.js`, `registry.js`, `google-settings.js`, `google-view.js`, `s24-ref.js` at hub main, 2026-12-11. Current UI: one long page — California DROP 45-day statutory clock, S24 Ultra hardening & Hermes intake, Queued from Hermes Opt-Out, Account Inventory (2FA & >365d rotation), Data Broker Ledger with 6-month recheck cycle. Hard rule carried through every section: **dates and states only — never a DROP ID, never credentials, no personal data, no account details beyond what the records already hold locally.**

## 1. The one interaction

**Watch the footprint shrink: drag the exposure ring closed.** Privacy's signature is a single ring in the thumb zone representing the broker ledger's four states — not started, opt-out sent, confirmed removed, recheck due. Joseph drags his thumb around the ring; as he sweeps, the ring's segments light in sequence and the center readout counts the campaign down: brokers remaining, confirmed removed, rechecks coming due. At the ring's center sits the DROP clock — days left in the 45-day statutory window — because that one deadline governs the whole campaign. The gesture is the mission: a footprint is a perimeter, and his thumb closes it. Releasing on a segment opens exactly those brokers, nothing else. No other pillar's data is a perimeter; no other brief can use this gesture honestly.

## 2. What it shows

Exact records and fields, all already in the pillar:

- `broker` collection (`prometheus.privacy.brokers`, with V2–V4 migration keys), title `name`, status field `state`, search text `state`/`category`. States today, verbatim: `"not started"`, `"opt-out sent"`, `"confirmed removed"`, `"recheck due"`. Record fields: `name`, `state`, `recheck` (date or null), category; seeded ledger of ~40 brokers (`brokers-data.js`), opt-out routing table (`BROKER_OPTOUTS`), 6-month recheck cycle, state segment bar already rendered from counts per state.
- DROP tracker (`prometheus.privacy.drop`): `status`, `submitted`, `checked` dates; 45-day clock computed as submitted + 45 with days-remaining readout; statutory notes already in code (requests at least every 45 days; the Aug 1 pull-start arithmetic labeled as arithmetic, not a statutory date).
- `account` collection (`prometheus.privacy.accounts`), title `service`, titleAlt `site`, search text `user`/`note`; fields: `service`, `email`, `tfa`, `rotated` — used only as counts on this surface (accounts lacking 2FA, rotations older than 365 days), never listed with details on the ring surface.
- Hermes intake (`prometheus.privacy.intake`): queued opt-outs handed over from Hermes, shown as a count badge; S24 hardening checklist state (`prometheus.privacy.s24`); publishes `deadline:privacy`.

Left out of the ring surface: broker names (until a segment is opened), account services/emails, Google settings detail, S24 checklist items. The ring shows counts, states, and dates only — which is also the privacy posture: a shoulder-surfer learns nothing. No DROP ID field exists and none is added; the hero's warning stays verbatim.

## 3. The phone layout

390px, one hand, readable at arm's length and safe in public.

```
┌─────────────────────────────┐
│ Privacy · Shrink the        │
│ Footprint                   │
│ Submitted, tracked,         │  hero, one line
│ rechecked.                  │
│        ╭───────╮            │
│       ╱  23     ╲           │  ring: 4 state segments
│      │ days left │          │  center: DROP 45-day clock
│       ╲ in DROP ╱           │
│        ╰───────╯            │
│ 41 brokers · 18 removed     │  campaign counts, text
│ 3 recheck due · 2 queued    │
│ [Queue opt-out] [Rechecks]  │  thumb-zone actions
│ Ledger · Accounts · S24     │  one-tap shelves
└─────────────────────────────┘
```

- Thumb zone: the ring sweep, Queue opt-out, Rechecks. Each segment is also a labeled button beneath the ring (state name + count) — the sweep accelerates, buttons guarantee.
- One tap away: broker ledger (filterable by state, existing `v-bfilter`), account inventory, S24 hardening, Google settings, Hermes intake queue.
- Back: browser/PWA back from a segment's broker list returns to the ring with that segment still lit; marking a broker's state in the list updates ring counts on return. Header link exits to the desk. Nothing hover-only; segment meaning is never color alone — name and count are always in text.

## 4. Motion and depth

- The sweep follows the thumb around the ring; segments brighten as the thumb passes, center readout counts brokers remaining down/up with the sweep position — motion as perimeter-closing, then stillness. On load, the ring draws once to its true proportions (600ms) and stops; a campaign that is mostly "not started" must look mostly open, honestly.
- Depth is restraint: flat segments, one ember segment only for "recheck due" (the state that demands action), confirmed-removed in the calmest tone. No radar sweep animation, no pulsing — this pillar's temperament is quiet competence, and ambient motion would also leak attention in public.
- Reduced motion: ring appears at final proportions, sweep becomes tap-to-segment with instant readout change.
- Without WebGL: no dependency — SVG arc segments. If SVG fails, the existing state segment bar plus counts carry the same information; the clock readout is text either way.

## 5. The two most common tasks

1. **"Where does the campaign stand / what's due?"** Now: open pillar → read DROP clock section → scroll to broker ledger → read state counts/filter to recheck due (scroll + filter tap). In the brief: ring + counts + clock are the home surface — 0 taps for standing; 1 tap on "Rechecks" (or the ember segment) for the due list. Taps: scroll + 1 → 0–1.
2. **Record progress: mark a broker opt-out sent / confirmed removed, set recheck.** Now: scroll to ledger → find broker (filter/search) → change state control → recheck date handled in the row. In the brief: tap the broker's current-state segment (1) → tap broker (2) → tap new state (3); recheck auto-set to the 6-month cycle date already used by the ledger, editable in the same row. Taps: scroll + find + edit → 3, with the ring visibly closing on return.

## 6. Budget

- Largest image: none. Ring is inline SVG ≤ 4 KB; no photography, no broker logos (logos would also be a data leak of attention).
- Script added: ≤ 10 KB uncompressed for ring sweep + segment routing, reusing state counts, segment bar logic, DROP clock arithmetic, and intake counts in `app.js` (16,374 B today).
- Frame rate: sweep updates segment opacity + center text only; 60 fps trivially, no layout reads per move.
- Battery: zero ambient animation after the one-time draw; nothing polls, nothing runs while hidden; deadline publishing stays event-driven as today.

## 7. Three risks

1. **The ring overstates progress.** Segment proportions must equal ledger counts exactly, including brokers added via Hermes intake mid-session. Test: seed known state counts, queue an intake opt-out, assert ring segments, text counts, and ledger filter counts all agree; proportions sum to the ledger total.
2. **Clock arithmetic misleads.** The 45-day readout must match submitted + 45 and label derived dates as arithmetic where the code already does. Test: seed submitted dates at day 0, 44, 45, 46; readout shows correct days-left/overdue wording and never presents a computed date as a statutory deadline.
3. **Surface leaks detail.** The home surface must show counts/dates/states only — no broker names, no services, no emails — until a deliberate tap. Test: render with seeded records containing distinctive names; assert none appear in the home-surface DOM text; assert no DROP ID or credential field exists anywhere in the pillar's forms.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 384×832, seeded localStorage:

1. Seed 40 brokers across the four states plus a DROP submitted date 23 days ago; assert ring segment proportions match counts, center readout shows 22 days left (45 − 23), and text counts match the ledger.
2. Tap the "recheck due" segment; assert the opened list contains exactly the seeded recheck-due brokers; mark one confirmed removed; return and assert ring counts moved by one.
3. Assert the home surface contains no seeded broker/account names, the Queue opt-out and Rechecks buttons sit in the bottom 40% of the viewport, and with `prefers-reduced-motion` the ring renders final proportions with no running animation.

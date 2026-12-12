# Observatory — signature-experience brief (OBS-MUS-05)

Observatory watches eight subjects Joseph's own ideas keep returning to, and keeps
other people's headlines strictly separate from his verified notes. The signature is
the instrument the pillar is named for: **slew the telescope, lock a star, read what
fell toward it.**

## 1. The one interaction

**Slew and lock.** The dome fills the top of the phone screen: eight subject stars on
the sky's arc, sized by idea count (AI 14, invention 11, automation 8, policy 6,
society 5, safety 5, infrastructure 4, consciousness 3), each labelled with the span
its ideas cover. Joseph drags his thumb across the dome and the whole sky slews with
it — stars parallax at two depths, the telescope reticle stays centred — until a star
crosses the reticle and locks with a soft tick: the star brightens, its name and span
settle under the reticle, and a readout card rises from the bottom of the dome
carrying that subject's canon (strongest idea, its verbatim quote and date) above its
latest signals. Flicking up on a signal in the card keeps it: the observation form
opens prefilled with subject, headline text and source URL, kind set to **open
question** — never verified fact, because a headline is somebody else's claim until
Joseph says otherwise — and he changes the kind himself if he has checked it. The
dome is the index; there is no list to scroll to find a subject, only a sky to slew.

## 2. What it shows

Two collections from pillar.json: `subject` (`prometheus.observatory.subjects` —
seeded once from the Athenaeum canon, fields `id`, `name`, `q`, `ideas`, `from`,
`spanStart`, `spanEnd`, `top`, `topStrength`, `quote`, `quoteDate`) and `note`
(`prometheus.observatory.notes` — his observations, `subject`, `kind` ∈ verified /
opinion / question, `text`, `url`, `at`). Signals (`prometheus.observatory.signals`,
capped at 80, each with subject, headline, URL, `at`, and kind
`unverified-signal`) come only from a Scan he presses, sending each subject's `q`
words to hn.algolia.com and nothing else — the brief keeps that contract untouched:
no scan on open, no scan on slew, the sky he sees before scanning is his canon, not
the internet. The readout card keeps the three layers visually apart as the page
does today: canon quote (his words, dated), signals (unverified, marked), his notes
(kind-labelled). Left out: the Brier-score forecast ledger (below the fold,
unchanged), signal body text (Observatory holds headlines and links, not articles),
and any subject the canon does not contain — adding one stays the existing Watch-it
form, and a new star appears only when he adds it.

## 3. The phone layout

390px portrait. Dome first: full width, ~46% of screen height, reticle centred,
locked subject's name and span directly under it inside the thumb arc. The readout
card overlaps the dome's lower edge and scrolls internally (canon, then signals,
then notes) so the sky never leaves the screen while he reads. The bottom 88px
thumb bar holds **Scan now** (with last-scan time beside it, from `scanned`),
**All / Unverified / Verified** as one cycling filter button showing its current
state, and **Note** (blank observation form). One tap away: Subjects canon readouts,
Your observations, the forecast ledger — all below, as today. Back: lock state is
not history; Android back leaves to the desk, and the last locked subject and filter
restore on return. Tapping a star directly also locks it (the non-drag path, and the
screen-reader path: each star is a button, `aria-label="{name}, {ideas} ideas,
{spanStart} to {spanEnd}"`).

```
┌─────────────────────────────┐
│ Observatory      Prometheus │
│        ·  ✦ AI      ·       │
│   ✦ invention   ⊕ reticle   │  dome — drag to slew,
│      ✦ automation           │  star locks at centre
│  policy ✦    ✦ society      │
│ ── AI · 14 ideas ────────── │  readout card overlaps dome
│ "your ability to recall     │  canon quote, verbatim, dated
│  previous chats…" 2026-01-16│
│ ⚠ signal headline (unver.)  │  flick up to keep as question
│ [Scan now · 2h ago][All ▾]  │  thumb bar, fixed, 88px
│ [Note]                      │
└─────────────────────────────┘
```

## 4. Motion and depth

Slewing is direct: sky rotation follows thumb X 1:1 with slight inertia on release
(≤300ms settle), background stars at 0.4× parallax, subject stars at 1× — depth from
differential motion, not blur. Locking is a 120ms brighten plus reticle contraction;
signals in the card arrive as meteors only in the dome's decoration layer (newest
brightest, as the stage draws today) and never animate inside the readout text.
Reduced motion: no inertia, no parallax, no meteors — drag moves the sky rigidly,
lock is instant, card changes are cuts. Without WebGL: no loss, the dome is canvas
2D; if canvas is unavailable the eight subjects render as a horizontal star strip of
buttons with the same lock behaviour and the same card. The scan pulse indicator
must not animate while hidden; nothing in the dome animates at idle except the
existing slow telescope sweep, which pauses off-screen and on `visibilitychange`.

## 5. The two most common tasks

**Scan for fresh signals and see what landed on a subject.** Now: scroll to Live
Sky, tap *Scan now* (1), wait, then read the undifferentiated signal list or tap a
filter (2) — signals are not grouped by the subject he cares about. In the brief:
tap **Scan now** in the thumb bar (1) from anywhere; when it lands, the locked
star's card shows its new signals first and the dome marks which stars received
meteors. 2 taps + scroll → 1 tap, subject-first.

**Keep a headline as his own observation.** Now: read the signal, scroll to Your
observations, set Subject select (1 tap + choose), set Kind (1 + choose), type the
note, paste the URL, tap *Keep it* — 4+ taps plus retyping what the page already
holds. In the brief: flick up on the signal (1 gesture); the form opens prefilled
(subject, text, url, kind = open question); he edits if he wants and taps *Keep it*
(1). 4 taps + typing → 1 flick + 1 tap, and the kind can never default to verified.

## 6. Budget

Largest image: none — stars, dome and meteors are canvas; no image bytes added.
Script added: ≤7KB minified (slew/lock + card). Data: subjects seed is 5KB shipped;
signals capped at 80 records as today; a scan is 8 requests (one per subject `q`) to
hn.algolia.com, only on his tap, each response trimmed to headline/URL/date before
storage. Frame rate: 60fps slew (one canvas, ≤8 subject stars + ≤120 background
points); idle sweep 30fps cap, paused hidden/off-screen. Battery: zero network and
zero animation loops at idle beyond the pausable sweep; the dome must not scan,
poll, or refresh itself — freshness is his decision, stated by the last-scan time in
the thumb bar.

## 7. Three risks

1. **A kept headline masquerading as verified.** The flick-to-keep path prefills
   kind = open question, and changing it to verified fact must be his explicit tap
   on the kind control. Test: flick-keep a signal, save without touching kind,
   assert the note's `kind` is `question` and it renders under Verified Notes never.
2. **Slew vs. card scroll.** Dragging on the dome slews; dragging on the readout
   card scrolls the card. The boundary is the card's top edge and must be visible.
   Test: vertical drag starting on the card scrolls card content and the locked
   subject is unchanged; horizontal drag on the dome changes the lock.
3. **Canon drift.** Star size and span come from the seeded canon (`ideas`,
   `spanStart`, `spanEnd`); if he adds/drops subjects the dome must reflect the
   store, not the seed, and never resurrect a dropped subject on reload
   (`subjectsSeedV1` seeds once). Test: drop "policy", reload, assert 7 stars and
   no policy in the readout; add a subject, assert it appears with ideas 0 and an
   honest empty canon section.

## 8. How to know it worked

Three checks `proofs/run.py` can make: (1) load Observatory, assert 8 star buttons
exist with aria-labels matching the seed's names/idea counts/spans, and the locked
subject's card contains its `quote` verbatim with `quoteDate`; (2) with network to
hn.algolia.com blocked, assert the page renders canon and last signals with a
visible "scan failed — cached signals kept" state after pressing Scan, and no
request fires before that press; (3) flick-keep (or use the keep button on) a seeded
signal, save, and assert `prometheus.observatory.notes` gains one record with the
signal's subject and URL and `kind` equal to `question`.

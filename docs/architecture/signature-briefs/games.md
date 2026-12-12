# Ludus Arcade — signature-experience brief (GAM-MUS-04)

Ludus holds 16 games in Joseph's own words and one date he is waiting for. The
signature is the thing every console he owns already taught his thumb: **putting the
next game in the slot.**

## 1. The one interaction

**The slot.** Pinned at the top of the page, under the GTA VI countdown marquee, is an
empty console slot the width of the screen, labelled with whatever is next —
`now.nextUp[0]` today ("Anno 117 — the Albion campaign"). Every game tile below it can
be flicked upward with the thumb. The tile travels, shrinks slightly, and seats into
the slot with a soft mechanical settle; the slot's label becomes that game's title and
the tile's own verbatim `hisTake` appears under it in his words, dated by `takeDate`.
Flicking the seated game back down returns it to its shelf. Seating a game writes one
`note` record (`{id, title, note}`) to `prometheus.games.backlog` — the same store the
existing backlog form writes — so the slot is not a new system, it is the backlog with
a body. The countdown stays the beacon above it: GTA VI, 2026-11-18 as shipped in
the dataset, "209.758 GB preloaded" (the stage already reads LIVE once the date
passes; the brief changes neither the date nor that behaviour) — when the seated game *is* the countdown game, the slot frame takes the
countdown's hot badge colour. Choosing what to play tonight becomes one flick instead
of a form, and the page's first screenful always answers "what's next" before he
scrolls.

## 2. What it shows

The shipped dataset (`games-data.js`, read-only truth) and the one record collection,
`note` (`prometheus.games.backlog`). From each game: `title`, `status` (playing 5,
preloaded 1, finished 2, dropped 1, wishlist 1, unknown 6 — "In the mix"), `hisTake`
and `takeDate`, `note`, `platforms`, `coopDad`, `firstMention`/`lastMention`,
`mentions`. From `now`: `countdown {title, date, detail}` and `nextUp[]`. The 10
`takes` (dated verbatim quotes) feed the seated game's quote when its own `hisTake` is
empty. Left out, deliberately: `genre` (present on exactly 1 of 16 games — a field
that sparse cannot carry a shelf), cover art (none exists; tiles keep the generated
hue-and-monogram art from `hueOf`/`mono`, and the brief invents no box art), playtime
hours, ratings, prices — Ludus has none of these and the slot must not imply them.
Statuses are never changed by the slot: seating Cities: Skylines II does not un-drop
it; it only queues it. Unknown stays "In the mix".

## 3. The phone layout

390px portrait. First screenful: countdown marquee (compact, one line of digits), the
slot, then the "Playing now" shelf. The slot sits in the upper thumb arc; tiles below
are full-width rows (monogram block left, title, status chip, one line of `hisTake`)
so a flick can start anywhere on the row. Status filter chips (All / Playing /
Preloaded / Finished / Dropped / Wishlist / In the mix) stick directly under the slot
— filtering never scrolls the slot away. The bottom 88px thumb bar holds **Co-op with
Dad** (jumps to that shelf; 2 games carry `coopDad`), **His takes** (jumps to the
quotes), and **Add** (the existing backlog form, for a game not in the library).
One tap away: everything else on the page — Re-Entry Cards, micro-arcade, gamepad
drift check — below the shelves, unchanged. Back: the slot is state, not a page;
Android back leaves to the desk as today, and the seated game persists in the backlog
store across visits. No dialog, no sheet, nothing to dismiss.

```
┌─────────────────────────────┐
│ Ludus Arcade     Prometheus │
│ GTA VI — {days}d  Preloaded │  countdown marquee, one line
│ ╔═════════════════════════╗ │
│ ║ ▸ Anno 117: Pax Romana  ║ │  THE SLOT — seated game,
│ ║ "I just played anno 117 ║ │  hisTake verbatim under it
│ ║  ad for 2 days instead" ║ │
│ ╚═════════════════════════╝ │
│ [All][Playing][Preloaded]…  │  status chips, sticky
│ ┌──┬ World of Warcraft  ▲  │  tile rows — flick up to seat
│ │Wo│ Playing · 10 messages  │
│ ├──┤ Fortnite           ▲  │
│ │Fo│ Playing · PC           │
│ └──┴ …                      │
│ [Co-op w/ Dad][Takes][Add]  │  thumb bar, fixed, 88px
└─────────────────────────────┘
```

## 4. Motion and depth

The flick is physics-lite: the tile follows the thumb with a 0.9 lag factor, scales to
0.96, and on release either seats (180ms ease-out into the slot rect, slot frame
brightens once) or falls back to its row (160ms). Depth is literal layering — tile
above shelf, slot recessed with an inner shadow — no parallax, no 3D tilt. The
countdown digits tick once per second as today and are the only continuous motion on
the page. Reduced motion: flick still works but the tile cuts to the slot with no
travel, no scale, no frame pulse; the countdown updates without the dot pulse.
Without WebGL: nothing is lost — tiles and slot are DOM; the stage's orbital ring
canvas is decoration and can be omitted on weak devices. If pointer events are
unavailable, every tile keeps a visible "Seat" button as the non-gesture path (also
the screen-reader path, `aria-label="Seat {title} as next session"`).

## 5. The two most common tasks

**Decide / record what to play next.** Now: scroll past the marquee, now-cards,
filters and grid to "Next up + personal backlog", tap the title field (1), type the
title, tap the note field (2), type, tap *Add* (3) — 3 taps plus two typing sessions
for a game the page already knows. In the brief: flick the game's tile up (1 gesture,
no typing); the backlog record is written with the title filled and `note` taken from
the game's existing `note` field, editable later. 3 taps + typing → 1 flick.

**Check where a game stands — status and his last word on it.** Now: tap its status
chip to filter (1) or scroll the full 16-tile grid reading every tile, since tiles
show everything at once and nothing opens. In the brief: the seated/playing shelf is
the first screenful; any game's standing is its row (status chip + `lastMention` +
`hisTake`) with zero taps for the 5 playing games, and 1 chip tap for any other
status. Scroll-hunting 16 full tiles → 0–1 taps.

## 6. Budget

Largest image: none — art is CSS gradients from `hueOf(title)`; the brief adds zero
image bytes and forbids fetching box art. Script added: ≤7KB minified (pointer
tracking + slot state); the dataset is 10KB today and stays shipped, not fetched.
Frame rate: 60fps during the flick, transform-only; the countdown interval is 1s and
must pause on `visibilitychange` hidden (it is the page's only timer). Battery: no
requestAnimationFrame loop outside an active flick; the stage ring canvas pauses when
off-screen or hidden, as the kit stage already should. DOM: 16 tiles + slot — no
virtualisation needed at this library size, and the brief caps shelves at the real
16 rather than designing for a catalogue Ludus does not have.

## 7. Three risks

1. **Flick vs. scroll.** Upward flicks are also how he scrolls down the shelves.
   Rule: the seat gesture engages only on a fast flick (velocity threshold) starting
   on a tile's monogram block or with a 250ms press first; slow drags scroll.
   Test: synthetic slow drag scrolls and seats nothing; fast flick from the monogram
   seats; the "Seat" button always works regardless.
2. **The slot silently rewrites his queue.** Seating must append/replace exactly one
   backlog record and never delete his hand-typed notes. Test: seed backlog with two
   manual notes, seat a game, assert both manual notes survive and exactly one slot
   record exists; seat a second game, assert the slot record is replaced, not stacked.
3. **Invented status.** A dropped or unknown game seated in the slot could read as
   "playing". The slot label must carry the real status chip verbatim ("Dropped",
   "In the mix"). Test: seat Cities: Skylines II, assert the slot shows the Dropped
   chip and the dataset status is unchanged after reload.

## 8. How to know it worked

Three checks `proofs/run.py` can make: (1) load the page, assert the slot label equals
`now.nextUp[0].title` from the shipped dataset and the countdown date reads
2026-11-18; (2) click a tile's Seat button (the non-gesture path), assert
`prometheus.games.backlog` in localStorage gains exactly one record whose `title`
matches the tile and whose `note` matches that game's dataset `note`; (3) with
`prefers-reduced-motion` emulated, seat a game and assert no element in the slot has a
running transition (`transition-duration: 0s`) while the seated title still updates.

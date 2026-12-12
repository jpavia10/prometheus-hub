# Bossa Piano Studio — signature-experience brief (PIA-MUS-05, Muse, 2026-12-11)

Grounded in `pillars/piano/pillar.json` (collection: `session`; mission: "Daily bossa nova practice studio: tempo ladder, syncopated comping, voice recording & ear trainer"), `index.html`, `app.js`, `music.js`, `standards.js`, `progressions.js`, `bossa-ladder.js`, `bossa-view.js`, `follow.js`, `sources.js` at hub main, 2026-12-11. The commission names Piano's territory: musical interaction. Current UI: one long page — Harmonic Studio sequencer/voicings/staff/keyboard, BPM Rung Ladder 50–120, Ear & Interval Trainer, Chord Library, 40 Bossa Standards, Practice Log, WebMIDI bridge + 3-2 clave trainer, Follow-along player.

## 1. The one interaction

**Play the figure: tap "1 + 2" in time and the studio answers with the chord.** Joseph's comping pattern is the pillar's identity — root low, two chord tones up top, "1 plus 2 three times." The signature surface is a two-zone touch instrument occupying the thumb half of the phone: a wide low pad (the root) and a pair of upper pads (the two tones), laid out like the hand shape itself. He taps the bossa figure against the 2-and-4 clave pulse; each tap sounds the actual voicing (synthesized tones, as today), lights the corresponding keys on the keyboard strip above, and writes the note onto the staff. Tap the figure cleanly for the rung's rep count and the ladder rung lights, tempo steps up, and the next chord of the ii–V–I–vi progression deals in. The phone stops being a page about piano and becomes the practice partner that counts clean reps — which is exactly what the ladder already promises ("clean reps earn the next BPM rung") but currently asks him to self-report.

## 2. What it shows

Exact records and fields, all already in the pillar:

- `session` collection (`prometheus.piano.sessions`), title `focus`, titleAlt `date`; practice-log fields today: `date`, `minutes`, `focus`. Published event `piano.session`; rung event `piano.rung`.
- Ladder state: `prometheus.piano.ladder_bpm`, `prometheus.piano.ladder_reps` — BPM rungs 50–120, clean reps per rung (`bossa-ladder.js`, `bossa-view.js`).
- Ear trainer state: `prometheus.piano.ear` (score right/total; chord-quality and 2-note interval choices).
- Musical content already shipped: comping patterns (Standard "1 + a", Sparse "1 + 2"), voicings (Shell, 1st Inversion, Rootless A, Rootless B), voice-led ii–V–I–vi in selectable key, chord library (tap to sound & notate), 40 bossa standards with title/composer/key filter (`standards.js`), progressions (`progressions.js`), 2-and-4 clave toggle, Follow-along MIDI player with left/right-hand toggles, tempo, loop, and Follow-over-MIDI (`follow.js`), Yamaha P-145BT WebMIDI bridge.

Left out of the signature surface: the standards catalogue, ear trainer, sources, and Follow-along library. They remain below/one tap away. The surface shows one progression, one tempo, one rep count — a practice rep is a narrow thing and the screen should be too. No audio files are invented; tones stay synthesized as the lede already states.

## 3. The phone layout

390px, portrait, one thumb (the other hand is on the real piano or holding the phone at the music desk).

```
┌─────────────────────────────┐
│ Bossa Piano Studio          │
│ Root low, two tones up top. │
│ ii–V–I–vi in C · 72 BPM     │  progression + tempo readout
│ ▁▂▅▂ keyboard strip ▅▂▁    │  lit keys = current voicing
│ staff: ♩  ♩ ♩   rep 3/5     │  notes land as tapped
│ ┌─────────┐ ┌─────────┐     │
│ │  tone   │ │  tone   │     │  upper pads = the "2"
│ └─────────┘ └─────────┘     │
│ ┌───────────────────────┐   │
│ │        root           │   │  wide low pad = the "1"
│ └───────────────────────┘   │
│ [Clave 2&4] [Tempo − +]     │  thumb-zone controls
│ Ladder · Standards · Ear    │  one-tap shelves
└─────────────────────────────┘
```

- Thumb zone: the three pads (each ≥72px tall), clave toggle, tempo steppers. Pads mirror the hand: root wide and low, tones split above — the layout teaches the shape before a note sounds.
- One tap away: ladder view (rungs 50–120 with reps), chord library, standards, ear trainer, practice log, Follow-along. Tapping the keyboard strip opens the full Harmonic Studio.
- Back: browser/PWA back from any shelf returns to the pads with progression, key, tempo, and rep count intact (hash state); stopping mid-rep never loses counted reps. Nothing hover-only; pads respond to touchstart, not click, because timing is the content.

## 4. Motion and depth

- Motion is musical time: the clave pulse is a pendulum dot swinging on 2 and 4; pads flash on the figure's syncopated hits when the pattern plays itself (demo), and answer instantly (≤30ms visual) when Joseph taps. A clean rep fills one segment of the rep ring; a rushed/dragged tap shows the timing error as a small left/right offset tick — feedback, not punishment.
- Depth is the keyboard strip: root key sits visually lower/brighter than tone keys, echoing the pad layout, so eye, thumb, and hand shape agree.
- Reduced motion: pendulum becomes a static beat counter (numbers 1-2-3-4, current beat bold); pad flashes become instant state changes; no swing, no ring animation. Timing judgment is unchanged.
- Without WebGL: nothing depends on it — pads, staff, and keyboard are DOM/SVG/canvas 2D as today (`drawStaff`, `buildKeyboard`). Without WebAudio the surface still counts taps against the visual pulse and says plainly that sound is off; without WebMIDI, Follow-along simply doesn't offer the bridge, as now.

## 5. The two most common tasks

1. **Do today's comping drill at the current ladder rung.** Now: open pillar → scroll past hero/stage to the sequencer → tap "Load '1 + 2' in the sequencer" (1) → set tempo (field/stepper) → play along → scroll to ladder/log to record reps and minutes (2–3 more taps + typing). In the brief: pads are the home surface at the saved rung tempo; tap the figure, reps count themselves, rung-up is automatic; session log entry (date/minutes/focus) is pre-filled from the drill and confirmed in 1 tap. Taps: ~4 + scroll + typing → 1 confirm.
2. **Hear a voicing / check a chord.** Now: scroll to Chord Library or Harmonic Studio → tap chord/voicing button (Shell/Rootless A/…) (1–2 taps after scroll). In the brief: the current progression's voicing is already on the pads — one tap on any pad sounds it; swiping the progression readout (or tapping it) steps ii→V→I→vi. Taps: scroll + 1–2 → 1.

## 6. Budget

- Largest image: none added. Keyboard, staff, pads are drawn; no samples — synthesized tones via existing `tone()` WebAudio path.
- Script added: ≤ 14 KB uncompressed for pad instrument + timing judge, reusing `music.js` voicings, `highlightVoicing`, `claveHit`, and ladder state already in `app.js` (48,296 B) and `bossa-ladder.js`.
- Frame rate: pad flash and pendulum are transform/opacity only; 60 fps target, but the hard budget is audio latency — tap-to-tone ≤ 50ms on a mid phone, scheduled on the audio clock, not `setInterval`.
- Battery: audio context and pulse run only while the drill is active; hidden tab suspends both (`visibilitychange`), reps already counted persist. No ambient animation on the home surface beyond the clave pulse, and that stops when the drill stops.

## 7. Three risks

1. **Timing judgment feels unfair.** Touch latency varies; judging "clean" against an absolute grid will fail honest reps. Test: inject taps at known offsets (±40ms, ±80ms, ±150ms) at 60 and 100 BPM; clean window must scale with tempo (e.g. ±12% of beat) and the offset tick must show direction correctly.
2. **Pads teach the wrong shape.** If pad layout drifts from the voicing (rootless voicings have no root), the instrument lies. Test: for Shell/1st Inv/Rootless A/B, assert pad labels and lit keyboard keys match `presentVoicing` output; rootless shows the lowest tone labeled as such, never "root."
3. **Ladder state corruption.** Auto-counted reps write `ladder_reps`/`ladder_bpm`; a double-count or lost rep breaks trust in the one number he climbs. Test: complete a rung, kill/reload mid-next-rung, assert BPM advanced exactly once and partial reps survived; manual log entry still possible and doesn't double-count the session.

## 8. How to know it worked

Three checks `proofs/run.py` can make at 384×832, seeded localStorage:

1. Seed `ladder_bpm=72`, `ladder_reps` at rung threshold −1; simulate the "1 + 2" tap figure on the beat; assert reps increment, rung advances, `piano.rung` fires, and a `session` record is offered pre-filled with today's date.
2. Tap each pad; assert the lit keyboard keys equal the current voicing's notes for the selected key/progression step, and pad targets are ≥72px tall within the bottom half of the viewport.
3. Emulate `prefers-reduced-motion`; assert the pendulum is replaced by the numeric beat counter and tap-to-visual-response still registers — and with the page hidden, assert the audio context is suspended.

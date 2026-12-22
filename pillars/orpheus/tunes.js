/* Orpheus · the harp's music (21 Dec 2026). Pure: no DOM, no sound. window.ORPHEUS_TUNES in the page; require() in Node.
   Every tune here was published before 1929 (or is traditional). The melodies are written out note by note; the accompaniments, where a
   tune has only chords, are this harp's own arrangement and are named so. proofs/unit/orpheus-tunes.test.mjs counts every bar.

   A voice is written in bars: "C4 D4:2 r:.5 | E4+G4:3 |", a note is letter, sharp or flat, octave and (after the colon) its length in
   beats, 1 when not given; r is a rest; + joins notes struck together. The harp has thirty strings, C2 to D6, one to a letter: a sharp
   or flat is the same string, as a harp's pedals do it. */
(function (root, factory) { const a = factory(); if (typeof module === "object" && module.exports) module.exports = a; else root.ORPHEUS_TUNES = a; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const L = "CDEFGAB", SEMI = [0, 2, 4, 5, 7, 9, 11], STRINGS = 30;
  function note(s) { const m = /^([A-G])(#|b)?(\d)$/.exec(s); if (!m) throw Error("not a note: " + s); const l = L.indexOf(m[1]), o = +m[3]; let i = (o - 2) * 7 + l, midi = 12 * (o + 1) + SEMI[l] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); while (i < 0) { i += 7; midi += 12; } while (i >= STRINGS) { i -= 7; midi -= 12; } return { i, midi }; }
  /* voice(text) -> { notes: [{ t, d, i, midi }], bars: [length of each bar in beats], end } */
  function voice(text) {
    const notes = [], bars = []; let t = 0;
    for (const bar of text.split("|")) { const w = bar.trim(); if (!w) continue; const t0 = t; for (const k of w.split(/\s+/)) { const [n, dd] = k.split(":"), d = dd === undefined ? 1 : +dd; if (!(d > 0)) throw Error("no length: " + k); if (n !== "r") for (const x of n.split("+")) notes.push({ t, d, ...note(x) }); t += d; } bars.push(Math.round((t - t0) * 1e6) / 1e6); }
    return { notes, bars, end: t };
  }
  /* chord("Am") -> pitch classes as letters with accidentals, root first */
  const CH = { C: "C E G", D: "D F# A", Dm: "D F A", D7: "D F# A C", E: "E G# B", E7: "E G# B D", Em: "E G B", F: "F A C", G: "G B D", G7: "G B D F", Am: "A C E", A: "A C# E", A7: "A C# E G", Bm: "B D F#", "F#m": "F# A C#", Bb: "Bb D F", C7: "C E G Bb", Gm: "G Bb D" };
  function up(names, from, count) {                              // the chord's notes from a string upward
    const out = []; for (let o = 2; o < 7 && out.length < count; o++) for (const l of L) { const n = names.find((x) => x[0] === l); if (n) { const k = (o - 2) * 7 + L.indexOf(l); if (k >= from && out.length < count) out.push(n + o); } } return out;
  }
  function bass(n) { const k = L.indexOf(n[0]); return n + (k >= 5 ? 2 : k >= 3 ? 2 : 3); }   // A and B low, C to E an octave up, so the hand stays in reach
  /* under("C G7 | F,C", beats, style) -> notes: the harp's own accompaniment for a row of chords, one per bar or shared by commas */
  function under(chords, beats, style) {
    const notes = []; let t = 0;
    for (const bar of chords.trim().split(/\s+/)) { const parts = bar.split(","), len = beats / parts.length;
      for (const c of parts) { const names = (CH[c] || (() => { throw Error("no chord " + c); })()).split(" "), b = bass(names[0]), bi = note(b).i, rest = up(names, bi + 1, 5), step = style === "six" ? 1 : 0.5, n = Math.round(len / step);
        const order = style === "waltz" || style === "six" ? [b, rest[1], rest[2], rest[3], rest[2], rest[1]] : [b, rest[1], rest[2], rest[3], rest[2], rest[3], rest[2], rest[1]];
        for (let k = 0; k < n; k++) notes.push({ t: t + k * step, d: step, ...note(order[k % order.length]) }); t += len; } }
    return { notes, end: t };
  }

  /* ---------- J. S. Bach, Prelude in C, from the first book of the Well-Tempered Clavier (1722): every bar's five notes, in order ---------- */
  const BACH = "C4 E4 G4 C5 E5/C4 D4 A4 D5 F5/B3 D4 G4 D5 F5/C4 E4 G4 C5 E5/C4 E4 A4 E5 A5/C4 D4 F#4 A4 D5/B3 D4 G4 D5 G5/B3 C4 E4 G4 C5/A3 C4 E4 G4 C5/D3 A3 D4 F#4 C5/G3 B3 D4 G4 B4/G3 Bb3 E4 G4 C#5/F3 A3 D4 A4 D5/F3 Ab3 D4 F4 B4/E3 G3 C4 G4 C5/E3 F3 A3 C4 F4/D3 F3 A3 C4 F4/G2 D3 G3 B3 F4/C3 E3 G3 C4 E4/C3 G3 Bb3 C4 E4/F2 F3 A3 C4 E4/F#2 C3 A3 C4 Eb4/Ab2 F3 B3 C4 D4/G2 F3 G3 B3 D4/G2 E3 G3 C4 E4/G2 D3 G3 C4 F4/G2 D3 G3 B3 F4/G2 Eb3 A3 C4 F#4/G2 E3 G3 C4 G4/G2 D3 G3 C4 F4/G2 D3 G3 B3 F4/C2 C3 G3 Bb3 E4";
  const bach = BACH.split("/").map((b) => { const n = b.split(" "), h = [0, 1, 2, 3, 4, 2, 3, 4].map((k) => n[k] + ":.25").join(" "); return h + " " + h; }).join(" | ") +
    " | C2:.25 C3:.25 F3:.25 A3:.25 C4:.25 F4:.25 C4:.25 A3:.25 C4:.25 A3:.25 F3:.25 A3:.25 F3:.25 D3:.25 F3:.25 D3:.25 | C2:.25 B2:.25 G4:.25 B4:.25 D5:.25 F5:.25 D5:.25 B4:.25 D5:.25 B4:.25 G4:.25 B4:.25 D4:.25 F4:.25 E4:.25 D4:.25 | C2+C3+E4+G4+C5:4";

  /* ---------- Satie, Gymnopedie no. 1 (1888): the opening, twice, coming to rest on D ---------- */
  const satieL = (n) => Array.from({ length: n }, (_, i) => (i % 2 ? "D2 A3+C#4+F#4:2" : "G2 B3+D4+F#4:2")).join(" | ");
  const satieT = "r F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 | F#4:3 | r:3 | r:3 | r:3";
  /* ---------- Beethoven, Fur Elise (1810): the first part, twice ---------- */
  const eliseR = "E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:1 r:.5 C4:.5 E4:.5 A4:.5 | B4:1 r:.5 E4:.5 G#4:.5 B4:.5 | C5:1 r:.5 E4:.5 E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:1 r:.5 C4:.5 E4:.5 A4:.5 | B4:1 r:.5 E4:.5 C5:.5 B4:.5";
  const eliseL = "r:1 | r:3 | A2:.5 E3:.5 A3:.5 r:1.5 | E2:.5 E3:.5 G#3:.5 r:1.5 | A2:.5 E3:.5 A3:.5 r:1.5 | r:3 | A2:.5 E3:.5 A3:.5 r:1.5 | E2:.5 E3:.5 G#3:.5 r:1.5";
  const eliseR2 = eliseR.slice(eliseR.indexOf("|") + 1), eliseL2 = eliseL.slice(eliseL.indexOf("|") + 1);
  /* ---------- after Pachelbel's Canon (about 1690): his eight bass notes and first two melodies, with broken chords of our own between ---------- */
  const canonB = "D3:2 A2:2 | B2:2 F#2:2 | G2:2 D2:2 | G2:2 A2:2", canon1 = "F#5:2 E5:2 | D5:2 C#5:2 | B4:2 A4:2 | B4:2 C#5:2", canon2 = "D5:2 C#5:2 | B4:2 A4:2 | G4:2 F#4:2 | G4:2 E4:2";
  const canonA = ["D", "A", "Bm", "F#m", "G", "D", "G", "A"], canonArp = () => { let s = ""; canonA.forEach((c, k) => { const u = up(CH[c].split(" "), 10, 4); s += [u[0], u[1], u[2], u[3]].map((n) => n + ":.5").join(" ") + (k % 2 ? " | " : " "); }); return s; };
  const rests = (n, b) => Array.from({ length: n }, () => "r:" + b).join(" | "), join = (...a) => a.map((x) => x.trim().replace(/\|\s*$/, "")).join(" | ");

  const T = [
    { id: "prelude", title: "Prelude in C", by: "J. S. Bach", year: 1722, beats: 4, bpm: 66, kind: "listen", why: "Two minutes of light through leaves", v: [[bach, 0.8]] },
    { id: "gymnopedie", title: "Gymnopédie No. 1", by: "Erik Satie", year: 1888, beats: 3, bpm: 72, kind: "sleep", why: "The slow opening, twice over", v: [[join(rests(4, 3), satieT, satieT, "D4+F#4+A4+D5:3"), 1], [join(satieL(20), "D2:3"), 0.55]] },
    { id: "canon", title: "Canon in D", by: "after Johann Pachelbel", year: 1690, beats: 4, bpm: 84, kind: "listen", why: "Eight bass notes that hold up everything", own: "Broken chords arranged for this harp", v: [[join(rests(4, 4), canon1, canon2, canon1, rests(4, 4), canon1, "D5+F#5:4"), 1], [join(canonB, canonB, canonB, canonB, canonB, canonB, "D2+D3:4"), 0.7], [join(rests(4, 4), rests(4, 4), canonArp(), canonArp(), canonArp(), canonArp(), "A3+D4:4"), 0.42]] },
    { id: "elise", title: "Für Elise", by: "Ludwig van Beethoven", year: 1810, beats: 3, pickup: 1, bpm: 138, kind: "listen", why: "The part everybody knows", v: [[join(eliseR, "A4:1 r:1 E5:.5 D#5:.5", eliseR2, "A4:3"), 0.95], [join(eliseL, "A2:.5 E3:.5 A3:.5 r:1.5", eliseL2, "A2:.5 E3:.5 A3:.5 E3:.5 A2:1"), 0.6]] },
    { id: "greensleeves", title: "Greensleeves", by: "Traditional", year: 1580, beats: 6, pickup: 1, bpm: 168, kind: "listen", why: "Five hundred years old and still wistful", own: "Arranged for this harp", chords: "Am G Am E Am G Am,E Am C G Am E C G Am,E Am", style: "six",
      tune: "A4 | C5:2 D5 E5:1.5 F5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4 E4:2 A4 | C5:2 D5 E5:1.5 F5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 | A4:6 | G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:2 A4 A4:1.5 G#4:.5 A4 | B4:2 G#4 E4:3 | G5:3 G5:1.5 F#5:.5 E5 | D5:2 B4 G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 G#4:1.5 F#4:.5 G#4 | A4:6" },
    { id: "grace", title: "Amazing Grace", by: "Traditional (New Britain)", year: 1829, beats: 3, pickup: 1, bpm: 76, kind: "play", why: "Slow enough to follow", own: "Arranged for this harp", chords: "G G C G G Em D D G G C G G D G G", style: "waltz",
      tune: "D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | G4:2 E4 | D4:2 D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | D5:3 | D5:2 B4 | D5:2 B4:.5 G4:.5 | B4:2 A4 | G4:2 E4 | D4:2 D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | G4:3 | G4:3" },
    { id: "silent", title: "Silent Night", by: "Franz Gruber", year: 1818, beats: 3, bpm: 84, kind: "season", why: "For the last nights of December", own: "Arranged for this harp", chords: "C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C", style: "waltz",
      tune: "G4:1.5 A4:.5 G4 | E4:3 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | B4:3 | C5:2 C5 | G4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | F5:1.5 D5:.5 B4 | C5:3 | E5:3 | C5 G4 E4 | G4:1.5 F4:.5 D4 | C4:3 | C4:3" },
    { id: "joy", title: "Joy to the World", by: "Lowell Mason", year: 1839, beats: 2, bpm: 84, kind: "season", why: "Loud, if you like", own: "Arranged for this harp", chords: "C C C,G7 C F G C C C C C C C G G C,F C,F C,G7 C", style: "flow",
      tune: "C5 B4:.75 A4:.25 | G4:1.5 F4:.5 | E4 D4 | C4:1.5 G4:.5 | A4:1.5 A4:.5 | B4:1.5 B4:.5 | C5:1.5 C5:.5 | C5:.5 B4:.5 A4:.5 G4:.5 | G4:.75 F4:.25 E4:.5 C5:.5 | C5:.5 B4:.5 A4:.5 G4:.5 | G4:.75 F4:.25 E4:.5 E4:.5 | E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 | G4:1.5 F4:.25 E4:.25 | D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 | F4:1.5 E4:.25 D4:.25 | C4:.5 C5 A4:.5 | G4:.75 F4:.25 E4:.5 F4:.5 | E4 D4 | C4:2" },
    { id: "jingle", title: "Jingle Bells", by: "James Pierpont", year: 1857, beats: 4, bpm: 176, kind: "season", why: "The chorus. The kids will find it", own: "Arranged for this harp", chords: "C C C C F C G G7 C C C C F C G7 C", style: "flow",
      tune: "E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2 | E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4" },
    { id: "auld", title: "Auld Lang Syne", by: "Traditional", year: 1799, beats: 4, pickup: 1, bpm: 92, kind: "season", why: "Ready for midnight on the 31st", own: "Arranged for this harp", chords: "F C F Bb F C Dm,C F F C F Bb F C Dm,C F", style: "flow",
      tune: "C4 | F4:1.5 F4:.5 F4 A4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 F4:.5 A4 C5 | D5:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 D4:.5 D4 C4 | F4:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 D5 | C5:1.5 A4:.5 A4 C5 | D5:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 D4:.5 D4 C4 | F4:4" },
    { id: "ode", title: "Ode to Joy", by: "Ludwig van Beethoven", year: 1824, beats: 4, bpm: 112, kind: "play", easy: 1, why: "Five strings are enough", own: "Arranged for this harp", chords: "C G7 C G7 C G7 C G7,C G7 G7,C G7,C G7 C G7 C G7,C", style: "flow",
      tune: "E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2 | D4 D4 E4 C4 | D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 | C4 D4 G3:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2" },
    { id: "twinkle", title: "Twinkle, Twinkle", by: "Traditional", year: 1761, beats: 4, bpm: 100, kind: "play", easy: 1, why: "The best first tune there is", own: "Arranged for this harp", chords: "C F,C F,C G7,C C,F C,G7 C,F C,G7 C F,C F,C G7,C", style: "flow",
      tune: "C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2" },
    { id: "jacques", title: "Frère Jacques", by: "Traditional", year: 1780, beats: 4, bpm: 116, kind: "play", easy: 1, why: "Everything comes twice", own: "Arranged for this harp", chords: "C C C C C C C,G7 C C,G7 C", style: "flow",
      tune: "C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4:2 | E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | C4 G3 C4:2 | C4 G3 C4:2 | E4 D4 C4:2 | C4:4" },
  ];
  /* tune(id) -> { ...about, notes: [{ t, d, i, midi, v, lead }], end, melody } in time order; lead marks the melody, for playing it yourself */
  function build(x, verses) {
    const notes = []; let end = 0;
    const add = (v, vel, lead) => { for (const n of v.notes) notes.push({ ...n, v: vel, lead }); end = Math.max(end, v.end); };
    if (x.v) x.v.forEach(([s, vel], k) => add(voice(s), vel, k === 0)); else { add(voice(x.tune), 1, true); const u = under(x.chords, x.beats, x.style), off = x.pickup || 0; add({ notes: u.notes.map((n) => ({ ...n, t: n.t + off })), end: u.end + off }, 0.46, false); }
    /* a short tune is played through twice, the second time with its melody doubled an octave higher; its pickup shares the last bar's last beat */
    if (x.tune && verses !== 1) { const one = notes.slice(), off = end - (x.pickup || 0); for (const n of one) { notes.push({ ...n, t: n.t + off, lead: n.lead }); if (n.lead && n.i + 7 < STRINGS) notes.push({ ...n, t: n.t + off, i: n.i + 7, midi: n.midi + 12, v: 0.4, lead: false }); } end += off; }
    notes.sort((a, b) => a.t - b.t || Number(b.lead) - Number(a.lead)); return { ...x, notes, end, seconds: Math.round(end * 60 / x.bpm) };
  }
  /* tune(id) as the harp plays it; tune(id, 1) once through, for playing it yourself */
  const memo = new Map(); const tune = (id, verses) => { const key = id + (verses === 1 ? "/1" : ""); if (!memo.has(key)) { const x = T.find((t) => t.id === id); if (!x) return null; memo.set(key, build(x, verses)); } return memo.get(key); };

  /* ---------- music with no end: slow notes chosen as it goes, from a scale that can't sound wrong ---------- */
  const ENDLESS = [
    { id: "evening", title: "Evening", scale: "C D E G A", roots: "C3 A2 F2 G2 C3 A2 D3 G2", gap: 1.15, why: "Low and warm" },
    { id: "sea", title: "The sea", scale: "D E F G A C", roots: "D2 C3 F2 G2 D2 A2", gap: 0.95, why: "Rolls in, rolls out" },
    { id: "snowfall", title: "Snowfall", scale: "A C D E G", roots: "A2 F2 C3 E2 A2 D3", gap: 1.5, why: "Few notes, a long way apart" },
  ];
  /* endless(id, seed, bar) -> the notes of one eight-beat bar; the same seed and bar always give the same notes */
  function endless(id, seed, bar) {
    const e = ENDLESS.find((x) => x.id === id), names = e.scale.split(" "), roots = e.roots.split(" "); let s = (seed * 7919 + bar * 104729 + 17) >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ladder = up(names, 10, 14), out = [{ t: 0, d: 8, v: 0.55, ...note(roots[bar % roots.length]) }]; let k = 3 + Math.floor(r() * 6), t = r() < 0.5 ? 0.5 : 1;
    while (t < 7.4) { k = Math.max(0, Math.min(ladder.length - 1, k + [-2, -1, -1, 1, 1, 2, 3][Math.floor(r() * 7)] * (r() < 0.12 ? 2 : 1))); if (r() > (id === "snowfall" ? 0.45 : 0.18)) out.push({ t, d: 2, v: 0.34 + r() * 0.3, ...note(ladder[k]) }); if (id === "sea" && r() < 0.14) { for (let j = 1; j < 5 && k + j < ladder.length; j++) out.push({ t: t + j * 0.12, d: 1, v: 0.26 + j * 0.03, ...note(ladder[k + j]) }); t += 1; } t += e.gap * (r() < 0.25 ? 1.5 : 0.75); }
    return out.sort((a, b) => a.t - b.t);
  }
  return { TUNES: T, ENDLESS, STRINGS, note, voice, under, tune, endless };
});

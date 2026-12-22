# Kin · The family

A kitchen on a winter evening. Someone is at the window.

- **The window** is frosted over. Wipe it and one of the family's own photographs is there behind the glass, with who it is and when. Tap a
  face to open that person. The frost grows back in about twenty seconds, and next time it is someone else.
- **The lamps** swing when you flick them, and their light goes with them.
- **The calendar** is this month. A red pin is a day in the family's history (born, married, landed, died); a green one is on your planner.
  Tap it for the whole month, with every date labelled as one or the other.
- **A person** has a page of their own (`#P-ada`): the photograph, what they are to you, their life in order, the papers that prove it, where
  they lived, the people they belong to, and what is still not known. The phone's Back goes back one step at a time.
- **The shelves**: faces, stories, pictures by decade, letters and papers, where they lived, and what is still to find out.
- **The tree** (`tree/`) is walked: one person in the lamplight, parents above, children below, everyone else beside them. Tap to go to
  someone, drag to look further, pinch out for everyone at once with the years down the side. `#P-ada` opens on Ada, `#life-P-ada` on her
  page. "In 3D" loads the older view (`main.js`, `core.js`, `gfx.js`, `globe.js`), and `?view=3d` opens it directly.
- **The album** (`album/`) is a pile of prints on a table, then every picture in chapters, by person, by year or by search, and the show.
- **Below** are the household planner and the family records, each in its own section, with every tool they had.

| File | What it holds |
|---|---|
| `family.js` | The family read once from `lineage/` and put in plain words: names, years, what someone is to you, days of the year |
| `room.js` | Who is at the window, the next thing, the month, the shelves |
| `pages.js` | A person, a story, the month, one picture or paper full size |
| `scene.js` | The window, the lamps and the calendar, drawn on the painting |
| `scene/` | Artwork for the scene. `plate.py` and `visitors.py` make it from the painting and the photographs |
| `lineage/` | The records themselves, and the research tools |
| `tree/walk.js`, `tree/walk.css` | The tree you walk, and everyone at once |
| `album/` | The family album and its show |

**What is said about anyone comes from `lineage/data.js`, `lineage/album.js` or `lineage/stories.js`.** The few lines written for this room
(`SAID` and `DAYS_SAID` in `family.js`) name the record they repeat, and `proofs/unit/kin-place.test.mjs` checks the words against it. In the
window the photographs lose their colour and nothing else; everywhere else they are shown as they are.

What you add stays in this browser. Export makes a copy.

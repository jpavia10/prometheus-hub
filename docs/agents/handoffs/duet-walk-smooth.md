# Walking and entering, smooth

Branch `duet/fort-walk-smooth`, from main. For Sebastian to integrate. No release stamp in it. Joseph's order of 30 December, part 1.

Drawing only. No building, door, stair, room, person's step, rule or number of the game is changed. `homes.js`, `site.js`, `sites.js`, `crowd.js`, `scene.js`, `still.js` and `ruler.js` are untouched.

## What was heavy, and what is done about it

| Where | Cause | Now |
|---|---|---|
| Every picture on foot | A phone held upright sees 19 degrees to each side. The game drew what stood all around him, half a million triangles, and people and carts up to 1,700 tiles off (about 140,000 triangles of them). | It draws what he can see. The lists are made for a little more than that, and again after 1.6 tiles or a quarter turn. People end where the haze ends. Buildings beyond 8 tiles, small things beyond 18, use the plainer model the game already has. |
| At a door, going in, on the stairs | Each step of a swinging door listed the town again and drew all shadows again, 34 to 39 times for a door and a stair. | A door moves only itself. The town is listed again only because he moved. |
| Shadows | Whenever he moved, everything within 45 tiles was drawn into the shadow map, in the same picture as the new lists. | Only what can throw a shadow into his view, with the plainer model beyond the nearest houses, and in the picture after the lists, never both in one. |
| His step | He is moved ten times a second and the camera ran after him, a third of all pictures went forward unevenly. | The camera follows a line between two of those steps. His own movement is unchanged (`realm.js` is not touched). |

`crowd.js` needs no change for this.

## Numbers

The same route each time, at 384 by 832, fort hour 16:00, Joseph's town: down the street, to the door, through it, to the stairs, up them. "Slowest 5%" is the time of a whole frame that 5 in 100 frames are slower than.

| Slowest 5%, ms | street | to the door | through it | to the stairs | up them | whole route |
|---|---|---|---|---|---|---|
| Tavern, before | 59 | 68 | 55 | 65 | 66 | **66** |
| Tavern, now | 30 | 29 | 26 | 31 | 31 | **29** |
| Inn, before | 63 | 71 | 54 | 75 | 76 | **70** |
| Inn, now | 31 | 31 | 30 | 34 | 33 | **32** |
| Warehouse, before | 53 | 75 | 42 | 67 | 68 | **62** |
| Warehouse, now | 23 | 22 | 23 | 28 | 28 | **23** |

| | tavern | inn | warehouse |
|---|---|---|---|
| Triangles in a usual picture | 489k → 194k | 515k → 187k | 477k → 147k |
| Times the town was listed on the way | 94 → 26 | 94 → 30 | 92 → 26 |
| Steps forward that were uneven | 33% → 0 to 2% | same | same |

**These are not from Joseph's phone.** They are a model of a slow phone: the game's own script timed on a test machine and taken three times, plus 0.12 ms a draw and 8 ms for each 100,000 triangles, which is the model of the Fort 179 note. What it draws and how often it lists are counted, not modelled. Read the numbers as "less than half the work", not as frames a second.

**In a real browser** (GitHub's Chromium, 384 by 832, tavern, the walk twice on each version):

| | main | now |
|---|---|---|
| Triangles in a usual picture: street, to the door, through it, to the stairs, up | 537k, 474k, 442k, 524k, 638k | 192k, 221k, 213k, 193k, 210k |
| Most in one picture | 899k | 312k |
| Times the town was listed and the shadows drawn: to the door, up the stairs | 34, 35 | 2, 3 to 4 |
| The page's own work in the slowest 5%, processor held at a quarter | 6.4 to 7.5 ms | 6.5 ms |

That confirms the counts. The drawing itself could not be timed there: without a graphics chip the walk was not through after eight minutes, on either version. The page's own work was light before and is light now; what weighed was the drawing.

**The freezes of 0.12 to 0.26 seconds** that I reported before were made by my own measuring. It built the rooms on the same thread as the picture. In a browser a worker builds them, and with a worker in the measurement they are gone, before and after.

## How to measure it on the Galaxy

"Test the speed on this phone" (on the sheet "Hour and season") now also walks: "Walking, street" and "Walking, through a door". Run it once on the live version and once with this in. Those are the numbers that count.

`tools/fort/walk_speed.py` times the same walk in any real browser.

## The switch to first person that locked the game up (Sebastian's playtest, 31 Dec 2026)

"Walk-as-Lord mode hung page reads/screenshots for minutes." Measured in a walled town at 384 by 832, really drawn, **without a graphics chip**, as a browser in the cloud does it. Two causes, and neither was the switch itself (no new shader programs, 43 ms of script):

1. **The slower it was, the less the game did about it.** `detail.js` took every picture that needed more than 0.26 seconds for a page that had been away, so on a device where every picture needs that long the quality never went down. Now three such pictures among the last eight are the device: it goes to the lightest at once, and to fewer pixels where even that is out of reach. Among eight and not in a row, because a browser shows late pictures in turn with quick ones. It counts them also while he only stands and looks. One or two change nothing, nothing is held against the device, and it climbs back by itself. Where the map is already at its lightest, the street begins there.
2. **Pictures were ordered faster than they were painted.** The game ordered one with every turn of the screen, and on such a device hundreds piled up. Whatever then had to wait for the last of them, a screenshot or a canvas of another size, held the whole page. `Underway` in `detail.js` asks the browser what is painted: never more than two are under way, on a slow device one, and the canvas only changes its size when none is.
3. **The ground was painted seven times for every pixel.** `glsl.js` went through seven possible layers (field, road, trodden earth ...) and most of them were empty; a graphics chip takes neighbouring pixels through together and pays for each round all the same. Now it does only the rounds that have something in them. The picture is the same to the last bit, checked by day, by night, in rain and in snow. Every device is spared this work, on the map as well.

In GitHub's browser, no graphics chip, the same town, from the map into first person and 35 seconds of walking (31 Dec 2026, main at fort186 against `duet/fort-controls` f4c89d9f, which holds this):

| | main, phone 384 by 832 | now | main, 1280 by 720 | now |
|---|---|---|---|---|
| From the button to eye level | 5.1 s | 0.04 s | 20.9 s | 0.08 s |
| Longest the page stood still in one go | 4.9 s | 0.7 s | 5.8 s (16.1 s on the way in) | 2.4 s |
| A screenshot during the walk, three times | 11.9, 10.2, 11.8 s | 0.2, 0.7, 0.7 s | 57.6, 40.9, 34.4 s | 2.2, 2.7, 2.6 s |
| One picture, the middle one | 1.4 s | 0.7 s | 2.7 s | 2.6 s |

At 1280 by 720 it hadn't gone down to fewer pixels yet, because nobody was walking or turning just then. Since the commit after it that is counted too; on the test machine one picture there takes 0.5 instead of 1.1 seconds. Such a device stays slow. It no longer locks up.

Picture: `6-first-person-without-a-graphics-chip.webp`. A phone has a graphics chip and was never this slow; what it gains from the second change isn't measured yet. "Test the speed on this phone" will show it.

**A fault of mine that this turned up, mended:** from 18 tiles away on a wall was drawn with its plainest model, and that one had a slit below the battlement in which the sky stood. The slit is closed in `models.js` (it was there before, farther out in the haze), a test looks for it in every grade of wall, and buildings now keep their better model out to 28 tiles instead of 18. That costs nothing: 75,000 triangles a picture instead of 74,000.

## What stays the same to the eye

The same places drawn before and after, people hidden: 0.05 to 0.17% of the pixels differ clearly. They are edges of far roofs and far leaves where the plainer model is used. Pictures: `artifacts/screenshots/duet-walk/`.

## Checked

- The walk in the real browser found one fault of mine, mended in 31197033: after a walk the map stopped drawing on a slow phone. A test now goes from the map into the street and back.
- `proofs/unit/mythos-fort-sight.test.mjs`, new, 9 tests: nothing he can see is left out (tested by real projection from many places and turns), no shadow is missing, near things whole, lists and shadows never in one picture, he rises with a slope, a swinging door lists nothing.
- all 1,268 of the Fort's unit tests and the offline list's tests pass (main at 4a61f8ba merged in; what came to main after that is notes only).

## Not in here

The rest of `duet/fort-indoors` (604ea0b7) stays there: the warehouse rooms, smaller people, porters, the smoother walk and the buttons. The walk and the buttons come in the next pull request, about the controls. The rooms and the scale are Claude's now, so that branch should not be merged.

## For Claude and Sebastian

- Merge by merge, no rebase. `sw.js` has one new file in its list, `pace.js`.
- When the new buildings come: a door that moves must not set `S.dirty` or `S.shadowDirty` while he is on foot. That was the largest single cause at a door.

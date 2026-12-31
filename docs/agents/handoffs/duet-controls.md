# The controls: like entering an inn

Branch `duet/fort-controls`, on top of `duet/fort-walk-smooth` (pull request 343). For Sebastian to integrate after it. No release stamp in it. Joseph's order of 30 December, part 2: "no sticking on corners, the door opens before he reaches it, and the camera never goes through a wall."

It changes how Lord Joseph moves and where the camera is. No building, door, stair, room, furniture, rule or number of the game is changed. `homes.js`, `site.js`, `sites.js`, `crowd.js`, `scene.js`, `still.js`, `ruler.js` and `realm.js` are untouched.

## What he feels

| | Before | Now |
|---|---|---|
| Moving | He was moved ten times a second, one step at a time, by the same code as the townspeople. | He is moved in every picture, where the thumb points at that moment. He starts and stops within a fifth of a second. |
| Corners, door posts, furniture | He ran straight at an edge and stood there. | He slides along a wall whichever way it runs. An edge he could pass within a hand's breadth he goes round by himself. |
| Doors | A door began to open when he was half a tile away and took .55 seconds. At a run he was there first. | It opens for whoever comes toward it, a second before, and takes .38 seconds. One he only passes stays shut. The house he walks up to is made ready earlier, so there is a door to open. |
| Stairs | He had to meet them exactly. | He is led to their middle, takes the lowest two steps from the side too, and keeps his pace on them. |
| People in his way | They stopped him for good. | They hold him for a third of a second, then he squeezes past. |
| Camera | It could stand in a wall, or look at him through one, most of all in corners. | It is never farther than the last place from which every place to his head is clear. It draws in evenly before something comes between, and goes back slowly. With no room at all it looks out of his own eyes. |
| Button | "Look inside" only. | "Go in", "Go up", "Go down", "Go out", whichever he looks at. He finds the way himself. Joseph asked for these on 31 December ("Put them in"). |

## Measured: the same pretended thumb, before and now

`tools/fort/thumb.mjs` walks him with a thumb that is up to 11 or 14 degrees off and corrects itself eight times a second: in at every door from four sides, over every floor, up and down all stairs, out again, and once round each house close to its walls. All 54 houses that have rooms, with the game's own code.

| | Before (pull request 343) | Now |
|---|---|---|
| Walks | 709 | 752 |
| Never got there | 49 | 0 |
| The door was not open when he came to it | 143 of 176 | 0 |
| Walks with the camera in a wall or behind one | 175 | 0 |
| Houses where all went well | 1 of 54 | 54 of 54 |
| Farthest the camera jumped closer in one picture, looking about | .86 of a tile | .37 |

There are fewer walks before because a floor he could not reach was not walked. The buttons: 208 presses in all houses, all of them arrive.

In the whole game, at the inn: running at the door, it was 55% open when he was a third of a tile away, and is wide open now. Running .13 of a tile beside the opening, he stood at the post for good, and is inside after one second now.

**Not measured on Joseph's phone.** What it feels like under a thumb only he can say.

## The buttons on a building's card

Since fort180 some cards have buttons of words ("Faith & morale", "Treasury") in the same row as the small ones, and the row can't break. On a phone it ran off the right side of the card: "Take down" on all fifteen kinds of buildings with such a button that I looked at, and on the town hall, the market and the bathhouse nearly all the small ones. That is also why FORT-1 has been red in its bathhouse part since then. The words have rows of their own now, above the small buttons. It is one rule in `fort.css`, after `#card .own`; nothing in `main.js` changed. Measured in GitHub's browser at 384 by 832 on 22 kinds of pieces: nothing sticks out, the small buttons stay in one row, cards without buttons of words are as they were.

## Where it is

- `feet.js`, new: sums only. `go` (a step, along walls, round edges), `wants` (does this door open), `room` and `ease` (where the camera may be), `gather` (how he starts and stops).
- `stroll.js`: `walk` moves him, `place` puts the camera. The realm still turns him and swings his legs, but its step is nil for him while he walks as Joseph.
- `indoors.js`: `free` (may he be there), `guide` (stairs and door lanes), `soon` (the next house early), `offer` and `lead` (the button), `roof` and `clear` (room for the camera).

## Checked

- `proofs/unit/mythos-fort-feet.test.mjs`, new, 14 tests, five of them walks through real houses with the thumb.
- All 1,282 of the Fort's unit tests and the offline list's tests pass.
- Pictures: `artifacts/screenshots/duet-controls/`, before on the left, now on the right.

## For Claude

- The thumb asks the game for the house as it is, so it works for new buildings without a change: `node tools/fort/thumb.mjs cottage`. It names the walk, the place and the floor where something is wrong.
- A door wider than .17 and a stair with .16 of free floor at both ends (the ruler) need no leading at all. Then `guide` can go.
- `Visit.step` is kept for the tests that use it.

## The opening's goals lay on a building's card (31 December)

Since Neon's live opening (fort182 to fort184) the panel with the opening's goals stands at the bottom left of a phone, just where a building's card opens, and one layer above it. The card's buttons couldn't be touched: FORT-1 waits thirty seconds for "Take down" and gives up, on main as well. During the walk the same panel shone through under the walk's own buttons. Two rules in `fort.css`: it steps aside while a card is open on a phone, and it goes with all the other panels when he walks, watches the town or watches the woodcutters. It comes back by itself. Nothing of the opening is changed. In GitHub's browser at 384 by 832: before, "Take down" is covered by the panel; now it can be touched. Picture: `5-opening-goals-off-the-card.webp`.

## For Sebastian

- After 343, by merge, no rebase. `sw.js` has one more file in its list, `feet.js`.
- `duet/fort-indoors` (604ea0b7): its smoother walk and its buttons are in here, done anew. Nothing else of it is.

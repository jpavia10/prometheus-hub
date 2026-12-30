# Fort 168 · Home deliveries no longer recount the town

One line in `realm.js`, for Sebastian to verify and integrate. It does not wait on Astra or Duet.

**Result scope: a test browser at phone size (411×839), with the drawing itself skipped. It is not Joseph's phone.**

## Cause

`raise()` walks the haulers' list, `Haul.order()`. That list holds building sites and deliveries: food and firewood for homes (`home:…`) and carts loading for other towns (`v:…`). `raise()` looked each one up as a building, found none, took it for a building that had gone, and called `census()`. That is a full count of every home, worker and store, once for each waiting delivery, on every step of the clock (ten a second). In a saved and reloaded town of 1,066 pieces and 336 people:

| Time after opening | Recounts a second |
| --- | ---: |
| First 10 s | 0 |
| Next 60 s, as deliveries begin | 21 |
| Next 120 s, up to 50 deliveries waiting | 375 |

Joseph's phone test had smooth first views and hitches later. This fits that, but only a new test on his phone can confirm it.

## Change

`raise()` skips entries marked `load`. The carriers already look after them. Nothing in `haul.js`, storage, raids or any constant has changed.

## Before and after

Slowest 5% of frames in the game's own speed test, in ms.

| View | Before, 3 runs | After, 3 runs | Before, processor at ⅓ | After, processor at ⅓ |
| --- | --- | --- | ---: | ---: |
| Whole land | 34, 33, 33 | 17, 17, 17 | 433 | 33 |
| Gemini, whole town | 33, 17, 17 | 17, 17, 17 | 450 | 67 |
| Gemini, streets | 33, 33, 33 | 17, 17, 17 | 233 | 33 |
| Claude, whole town | 17, 17, 17 | 17, 17, 17 | 100 | 33 |
| Claude, close | 33, 17, 17 | 17, 17, 17 | 117 | 33 |
| Woods | 33, 17, 33 | 17, 17, 17 | 417 | 17 |
| Home | 33, 17, 50 | 17, 17, 17 | 650 | 33 |

The "before" runs vary because the number of waiting deliveries does. At a third of the speed the old build falls behind its own clock and then runs up to 15 steps in one frame. That column is a single run each.

The first "after" run put the same line in through the test browser before this branch existed. The others used this branch.

How it was measured: Chrome, 411×839, low detail, 15:00 in summer. The town is laid, saved, the page is reloaded, two game minutes pass, then the game's own speed test runs. WebGL draw calls are counted and dropped, so the times are the page's own work and the graphics card is left out.

## What to check

- `node --test proofs/unit/mythos-fort-recount.test.mjs`: 4 tests, of which 3 fail without the line. The fourth checks that ordinary building still finishes beside a delivery. The whole unit suite passed, 2,527 of 2,527.
- The same town played for 8 game minutes on both builds: 53.1 s of processor time before, 2.3 s after. Stores ended within about 2.2% of each other (timber 4,274 and 4,319, beams 3,570 and 3,492, food 1,268 and 1,266).
- **One side effect.** The constant recounting also kept contentment, and so production, fresh every step. It now updates when something in the town changes, as it did before there were home deliveries. In that run contentment ended at 1.377 against 1.403.
- **Left alone on purpose.** `readyIdle`, just above, also counts deliveries as waiting sites, so builders may be spread thinner than intended. Correcting it would change building speed, so it is Astra's or Joseph's to decide.

## Still open

This is not the whole of the stutter. The renderer still has some heavy frames, and the black flashes have a separate cause. Both follow in another pull request.

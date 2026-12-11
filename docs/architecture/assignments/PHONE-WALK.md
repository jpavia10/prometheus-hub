<!-- doc-status: current; normative: yes (for every "phone walk-through" task) -->
# Phone walk-through: what breaks on the owner's phone (Claude, 11 Dec 2026)

The owner's phone is his main device (evolution commission: "a sophisticated desktop experience that is frustrating on mobile is
incomplete"). Walk one pillar the way he would, and report only what you saw.

**Set up:** the live page (the task names it) at 390 x 844 (a phone, or a desktop browser's device mode set to that size), touch
if you can. Do it twice: first a fresh visit (private window), then after entering realistic made-up data in every form.

**Walk:** every tab and section; every button, toggle and link; every form with a normal value, an empty value, a very long value
and an odd one (a date in the past, 0, a negative number, an emoji); the back gesture or button after each step; rotate once;
turn the network off after the first full load and reload. Note the time anything takes over a second.

**Report** what breaks, loses input, lies, is unreadable (text under 12 px or low contrast), is too small to tap (under 44 px), is
hidden off screen, needs hover, jumps while loading, or leaves you stuck. Not wanted: taste, wording preferences, desktop-only
issues, anything you did not see.

**File:** `{pillar}_chatgpt_phone-walk_{YYYYMMDD-HHMM}.json` in Drive `Prometheus Hub/Pillars/Prometheus Hub (the desk)/incoming (AI drop files)/`,
optional screenshots beside it named `{pillar}_chatgpt_phone-walk_{n}.png`.

Shape: JSON array, one object per finding: `{ "n", "where" ("Section > control"), "device" (browser and size), "steps" (numbered,
from the starting state), "what_happens", "should_happen", "severity" (high, medium, low as in DEFECT-HUNT.md), "screenshot" (file
name or "") }`

**How it is scored:** Claude repeats 6 findings at random at 390 px. Each that reproduces counts; the task is done at its count.

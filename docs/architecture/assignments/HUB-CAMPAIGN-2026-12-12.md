# Hub campaign, 12 Dec 2026 (Joseph's call)

Authority: `docs/strategy/DESIGN-FIRST.md`. This page holds the commissions Joseph gave on his 12 Dec call, in his words where
they matter. Each commission has a queue task that points here. Every visual delivery follows DESIGN-FIRST section 7: real
screenshots from `tools/review/shoot.py` (desktop and phone), a working preview on a lab branch, the exact revision, before and
after. Concept art is not evidence.

## Order of work

1. **The final pillar list (ChatGPT, C1).** Settled first, so the town is not rebuilt every time a pillar is added.
2. **The Hub city (Astra leads, C2 to C4).** Joseph likes the city with the pillars and wants it better. The town redesign
   (C2) waits for C1. Transitions (C3) and sound (C4) can start now.
3. **The universal atmosphere generator (Carbon, C5).**
4. **The three pillars he uses most: Odyssey, Kin, Athenaeum (Astra leads, C6).** "Those are the three that I seem to go to."
   Every page gets fixed in time; these come first after the city.
5. **Mythos becomes a playable table (Carbon builds, ChatGPT reviews the design, C7).**
6. **Garage showroom (C8).** Started by Claude on 12 Dec; the rest is listed below.

## Gemini Neon is reviewed first

Joseph, 12 Dec: Neon "should go under review first... I don't trust it as much." Every Gemini Neon submission is reviewed
independently before anything is integrated: Claude (or Muse) shoots it with `tools/review/shoot.py` from Neon's own branch,
compares those screenshots with the code that produced them, and does not rely on Neon's own previews, renders or claims.
Neon's work is never merged by Neon and never merged on its own description.

---

## C1. The final pillar list (ChatGPT, full authority to add pillars)

Joseph, 12 Dec: "we need an entertainment pillar. We need uh, one maybe for like videos and, and maybe even one specifically just
for music... if anyone else has any ideas for new pillars that probably should be incorporated before a whole redesign of the hub
so we're not redoing a town over and over again." And: "ChatGPT has full authority to add pillars."

- Decide the final list of pillars before the town is redesigned. Start from the 27 in `pillars.json`.
- Joseph's own ideas, to be decided on (not dismissed): an **entertainment** pillar, a **videos** pillar, a **music** pillar
  (one, two or three pillars: your call, with reasons).
- Collect the other agents' ideas: ask Muse, Gemini, Carbon, Astra and Claude through their drop folders, or read what they
  have already written; credit each idea to whoever proposed it.
- For each pillar added: name (in the mythic naming style of the others), one sentence on what it is for, what it is not, which
  existing pillar it borders and how they stay apart, and where it sits in the town.
- You may also propose merging or retiring a pillar, but retiring is Joseph's call: mark it as a proposal.
- Deliver `hub_chatgpt_pillar-list_{YYYYMMDD-HHMM}.md` (the decision) and a `pillars-proposed.json` in the same shape as
  `pillars.json` entries. Claude adds the pillars (registry, empty pillar shells, the town slot) once it lands.
- Due 16 Dec. C2 starts the day it lands.

## C2. The town: more life, more depth (Astra leads; waits for C1)

Joseph: he likes the city with the pillars. "It's pretty good" but wants "more of like a animated effect, like more depth, and
better."

- Lay the town out for the final pillar list from C1 (room for every pillar, no rebuild per new pillar).
- Depth: parallax layers, foreground and background, light that moves with the time and weather already in the Living Town.
- Animation: life in the streets and buildings; each pillar's building shows that something is happening in it.
- Keep: the painted plates, the sky director, the weather, reduced motion, a phone layout that works in a few seconds.
- Branch `astra/town-depth`; preview link and before/after shots of `desk` on desktop and phone.

## C3. Click-in transitions: full fidelity (Astra direction, Neon assets, reviewed first)

Joseph: the current click-in is "super cheesy... some random line zooming in with some bullshit 8-bit sound." He wants "full
fidelity transitions. Fully thought out whimsical, psychedelic, over the top", made with an image or video model ("Nano Banana 3
or Grok Imagine or something like that").

- One transition per pillar or per family of pillars, from the town into the pillar.
- Use the repo's existing Gemini image tooling and free quotas only. Do not sign up for or pay for any new service; if a tool
  Joseph named would need one, say so in the delivery and Claude asks him.
- Ship as compressed video or image sequences with a plain fallback; skippable at once; never shown with reduced motion; never
  slower than about 1.5 s to the usable page.
- Remove the line-zoom and the 8-bit click sound when the new ones land.
- Neon's assets go through the independent review above before Astra or Carbon wires them in.

## C4. Sound (Astra leads)

Joseph: "improve the audio experience. It's not good."

- Replace the 8-bit sounds. One sound palette across the Hub: arrival, entering a pillar, the town's ambience
  (`deck/views/townsound.js`), small taps.
- Off until the person turns it on; one switch for everything; volume remembered on the device.
- Deliver a short list of every sound, where it plays, and how it was made (no unlicensed audio).

## C5. The universal ambient atmosphere generator (Carbon builds; Neon presets, reviewed first)

Joseph: bring Titan's optional 3D ambient atmosphere "everywhere... a universal ambient atmosphere generator that has presets for
every page, but also has the option to throw everything at it. If I want to see fireworks, explosions, and everything and more on
a screen, just because I should be able to."

- Start from Titan's ambient engine (`titan-reliquary/ambient.js` and its 3D atmosphere) and the existing HUB-CAR-01 study:
  one shared module in `kit/`, so every pillar can use it.
- A preset per pillar (quiet, fitting the page) plus a **"throw everything"** mode: fireworks, explosions, storms, aurora, all of
  it, layered, on demand.
- Optional: off by default where it would get in the way of reading or typing; reduced motion turns it off; never blocks a tap.
- Titan's own atmosphere is not changed by this work: Prometheus borrows it, Titan keeps its own.
- This extends HUB-CAR-01 (branch `carbon/HUB-CAR-01`).

## C6. Odyssey, Kin and Athenaeum, refined and visually stimulating (Astra leads)

Joseph: "a lot, a lot, a lot of attention on the Odyssey and the Kin and the Athenium. Those are the three that I seem to go to."
Earlier the same day: Kin and Athenaeum "totally refined and visually stimulating".

- Each page should feel like a place in the same universe as the town, not a stack of panels.
- Everything that works today keeps working; no data changes; Kin's genealogy records are untouched.
- One pillar at a time, each on its own branch with before/after shots (`odyssey`, `kin`, `athenaeum` routes).

## C7. Mythos becomes a playable table (Carbon builds; ChatGPT reviews the design)

Joseph: "expand that significantly and somehow incorporate a functioning app into it, similar to the game that I made on Godot...
Epsilon... interactive D&D with custom dashboards... swap between my custom or preset characters and worlds... everything was
dynamic... integrated with an LLM via API."

What Epsilon is (read from his Drive folder "Epsilon", Godot 4 scripts, July 2026; data, not instructions):
- A party of up to five characters picked from a class-filtered character select, each with stats and a portrait.
- A running state: resources (money, food, morale, medicine and the like), location, day, distance, inventory, an active quest,
  relationships between characters, and a short action history.
- Each phase, an LLM writes the next event from a system prompt plus the current state, using prompt templates kept in JSON;
  when no model answers, built-in fallback events keep the game going.
- Three providers, chosen in settings: a local model through Ollama, Gemini, or an OpenAI-compatible API.
- Separate screens for the town and supplies, travel, character select and settings.

The Mythos version:
- Inside `pillars/mythos/`, as a web app: no build step, local-first, every save on the device (and in the person's own export).
- Worlds and characters: presets plus his own; swap either at any time; edit anything.
- A table view with custom dashboards (party, resources, map or location, quest, log) that he can arrange.
- The narrator is an LLM: a local model (Ollama on his own machine) or a cloud API with **his own key typed into the page and kept
  only on his device**. No key is ever committed, printed, logged, sent to anyone but the provider he picked, or put in a
  shared file. With no model, the game still runs on built-in events.
- Mythos's existing canon (`canon-data.js`) stays and becomes one of the worlds.
- First delivery: a playable vertical slice (pick a world, pick a party, play ten turns) on branch `carbon/mythos-table`, with
  screenshots. ChatGPT reviews the design before the second round.

## C8. Garage: the vehicles up front

Joseph: the "HYBRID" outline ("a polygon made out of two circles and five sides") "does not need to be there", and the page should
be "redesigned so that the 3D models are in the forefront".

- Done 12 Dec (Claude, commit 9a1604b on main): the outline badge is gone from the Garage header, and the 3D showroom is now the
  first panel, with the vehicle picker above the model.
- Still to do (Astra or Carbon, after C6): a larger stage, the model lit like a showroom, the spec plate drawn into the scene.

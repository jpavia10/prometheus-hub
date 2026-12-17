<!-- doc-status: current; normative: yes (for every AI, every queue, every homework generator, in every repo of the ecosystem) -->

> **16 Dec 2026** — Start with the [V4.2 production map](../architecture/RENAISSANCE.md). Its routing, assignments and release priorities supersede conflicting historical instructions below.

# Design first: the owner's strategic redirection (Joseph, 12 Dec 2026)

This page is the authority for what gets built in the Prometheus ecosystem (prometheus-hub, titan-reliquary, midas-ledger) from
12 Dec 2026. Where any other page, queue, brief, script or routine disagrees with it, this page wins. Claude keeps it
(product architect and creative director); only Joseph changes it.

> "Stop confusing activity with progress." "Quality over quantity. Depth over breadth. Experience over statistics. Working
> implementations over promises." "I explicitly revoke the requirement to keep every agent loaded with assignments merely to
> satisfy a numerical floor." (Joseph, 12 Dec 2026)

## 1. Where effort goes

| Share | What |
|---|---|
| 45% | Visual design and immersion |
| 30% | Interaction, functionality, usability |
| 15% | Ecosystem cohesion and shared design infrastructure |
| 10% | Essential engineering, reliability, security |
| 0% | Research without a demonstrated purpose in the product |

Critical defects are still fixed first. Security, privacy and the absolute protections in `CLAUDE.md` stay exactly as they are.
News, prices and errands nobody acts on (his example: gas prices in Tehachapi, a shopping trip to Bakersfield) are not work.

## 2. Homework rules (these replace the floors)

1. **No floors.** No AI is kept loaded to a number. `pillars.json ais[].min` is 0 for every AI (the old value is kept as
   `min_before_2026_12_12`), Titan's `MIN_OPEN` is 0, and `render.py --check` / `homework.py --check` no longer fail on an
   empty queue. An AI with nothing worth doing has nothing to do. **Any routine or script that "refills homework so every
   floor holds" is superseded by this page: do not refill.**
2. **Work earns its place.** A task is added only when it serves the share above and one of the flagships (section 4), and
   Claude can say what the owner will see or use when it is done. Every new task names its class (section 3).
3. **Suspend, never delete.** Low-value or premature work is set to state `suspended` with a `suspended` record (when, the
   state it had, its class, why, by whom). Its history, research and provenance stay. Joseph can bring any of it back.
4. **No one is penalized for finished work.** Anything already delivered keeps its credit and its score. Suspension is about
   what comes next, never a judgement on what was done.
5. **Commissions over chores.** Research tasks are replaced by a few substantial creative commissions (section 5), each with a
   clear owner, no duplicate interfaces, and the visual evidence standard (section 7).
6. **The audit** that applied this on 12 Dec is `docs/strategy/homework-audit-2026-12-12.md` (and `.json`, every task with its
   class and reason).

### Classes

| Class | Meaning | What happens |
|---|---|---|
| X | High-impact experiential: the owner will see and feel it in a flagship | kept, prioritized |
| F | Meaningful functional: makes a flagship more useful | kept |
| E | Essential: defects, security, data integrity, finishing a fix already owed | kept |
| L | Low-value or redundant: activity without product value | suspended |
| P | Premature: right idea, wrong time (waits on the redesign or the shared design system) | suspended |
| A | Needs the owner's decision | suspended until he decides |

## 3. Roles

- **Astra (6.3): Joseph's lead builder** ("my builder", 12 Dec). Joseph's own commission, a redesigned flagship Prometheus
  experience (relayed 12 Dec: "Astra 6.3 is tasked to redesign now"), and now the Hub campaign's town, transitions, sound and
  Odyssey, Kin and Athenaeum (C2, C3, C4, C6). Leads the visuals; Claude integrates. Authorized, owner-directed creative work. Nobody redirects Astra to technical tasks or gives it chores. Claude
  plans around it, never in parallel with it, and judges it as a creative director on the review page.
- **Gemini 4 Neon (Gemini):** visual experiences, atmosphere, assets, architectural visualization. Hearth's digital home first.
  Each round must be visibly better than the last. **Reviewed first (Joseph, 12 Dec: "Neon should go under review first... I don't
  trust it as much"):** every Neon submission gets an independent review before integration: our own screenshots from
  `tools/review/shoot.py` on Neon's branch, matched against its code. Neon's own previews, renders and claims are not evidence.
  Neon never merges its own work.
- **Gemini 4 Carbon, Argon and other implementation agents:** substantial implementation, integration, graphics performance and
  the shared design system, each with one clear owner of each interface.
- **ChatGPT (6.2, high effort): Joseph's reviewer.** Reviews everything and writes the prompts Joseph gives to Claude and to Astra
  (12 Dec). Architecture, critical review, usability evaluation, challenging design decisions. Less repeated fact-checking.
  **Has full authority to add pillars** (Joseph, 12 Dec: "ChatGPT has full authority to add pillars. It's very smart."). It
  settles the final pillar list (including his entertainment, videos and music ideas) before the town is redesigned. Retiring a
  pillar stays Joseph's call.
- **Muse:** integration, refinement, interaction quality, independent evaluation.
- **Claude Duet:** bounded implementation commissions in Titan or Prometheus. Its Titan queue (DUET-*) is provisionally
  authorized. Classic Titan is preserved. Its budget is not spent on audits.
- **Claude:** product architect and creative director. Asks whether work deserves to be in the product, not only whether it
  passes. Integrates, reviews, keeps this page, and does design work itself.
- **Grok:** no standing work. Its watches are suspended; it is called on when a commission needs it.

## 4. The flagships

Depth before breadth. New pillars are ChatGPT's decision (HUB-GPT-19, see the campaign page), settled once before the town is
redesigned. After the Hub city, the most attention goes to **Odyssey, Kin and Athenaeum**, the three Joseph uses most.

1. **Prometheus Hub** (the desk, the orrery, the entry to everything)
2. **Hephaestus Hearth** (the digital home)
3. **Athenaeum**
4. **Foundry and Forge**
5. **Midas** (financial protections are fundamental and untouched)
6. **Titan Reliquary** (collection integrity is fundamental; classic Titan stays)

The other pillars keep working as they are; they get no new feature work unless it serves the shared design system.

## 5. The creative campaign

One recognizable universe across the Hub, the Town, the Worlds, the orrery and the atmosphere, learning from premium games,
architectural visualization, spatial computing, museums and good operating systems. **Not another collection of glass panels
with statistics and particles.** Immersion must never cost immediate practical access: every place can be used in a few seconds,
on a phone, with reduced motion.

| Commission | Owner | Flagship | Brief |
|---|---|---|---|
| The flagship redesign | Astra 6.3 (Joseph's commission) | Hub | his own brief; evaluated here |
| The arrival: Hearth's home as a place | Gemini 4 Neon | Hearth | `docs/architecture/assignments/HEARTH-HOME-neon.md` (HEA-GEM-42, 41, 50) |
| One atmosphere, one design system | Gemini 4 Carbon | all | `ATMOSPHERE-carbon.md` (HUB-CAR-01) |
| The Foundry lab | Gemini 4 Carbon | Foundry | `FOUNDRY-LAB-carbon.md` (FDY-CAR-01) |
| Design critic | ChatGPT | all | `docs/architecture/assignments/DESIGN-CRITIC-chatgpt.md` (HUB-GPT-18) |
| The first ten seconds | Muse | Hub | `docs/architecture/assignments/FIRST-TEN-SECONDS-muse.md` (HUB-MUS-16) |
| Titan's new front: Study and Lab | Claude Duet | Titan | `titan-reliquary/docs/agents/assignments/DUET-QUEUE.md` (DUET-4) |
| Midas's signature experience brief | Muse | Midas | MID-MUS-07 |
| The final pillar list (first; the town waits for it) | ChatGPT | Hub | `HUB-CAMPAIGN-2026-12-12.md` C1 (HUB-GPT-19) |
| The town: more life and depth | Astra 6.3 | Hub | C2 (HUB-AST-02), after HUB-GPT-19 |
| Click-in transitions, full fidelity; sound | Astra 6.3, Neon assets | Hub | C3, C4 (HUB-AST-03, HUB-GEM-34) |
| Universal ambient atmosphere generator | Gemini 4 Carbon | all | C5 (extends HUB-CAR-01) |
| Odyssey, Kin, Athenaeum refined | Astra 6.3 | Odyssey, Kin, Athenaeum | C6 (HUB-AST-04) |
| Mythos: a playable LLM table (from Epsilon) | Gemini 4 Carbon; ChatGPT design review | Mythos | C7 (HUB-CAR-02) |
| Garage: vehicles up front | Claude (step 1 done), then Astra or Carbon | Garage | C8 |

All of the rows from "The final pillar list" down are in `docs/architecture/assignments/HUB-CAMPAIGN-2026-12-12.md`.

Experiment aggressively, but in isolation: branches (`lab/*`, `astra/*`, `carbon/*`, `neon/*`, `duet/*`), lab pages and previews.
No experiment replaces an interface Joseph has not approved. Nothing deletes authoritative data, weakens privacy, adds a second
database, or breaks local-first. Fleet Command stays paused.

## 6. The creative scorecard

Kept in `collaborators/CREATIVE_SCORES.md`, separate from the engineering scores in `CONTRIBUTOR_SCORES.md`. Ten criteria, 0 to
10 each, judged against exceptional products, not against our own earlier pages. No inflated ratings: 5 is competent, 8 is
something you would show people, 10 is rare. Joseph's judgement is final and overrides any score.

1. Originality 2. Visual craftsmanship 3. Composition 4. Atmosphere 5. Emotional appeal 6. Interaction quality
7. Functional usefulness 8. Ecosystem cohesion 9. Mobile execution 10. Performance

## 7. Visual evidence (what counts as done for visual work)

A visual submission is accepted for review only with all of these:

- **Real browser screenshots** of the running code (concept art and mock-ups are not evidence).
- **A working interactive preview** Joseph can open (a lab page on Pages, or a branch preview).
- **Before and after**, at the same route, clock and size.
- **Phone (390 x 844) and desktop (1440 x 900).**
- **The meaningful interactions** shown or described step by step.
- **The exact revision** (commit) and the baseline it compares against.

The tooling does this for anyone: push to a `lab/*`, `astra/*`, `carbon/*`, `neon/*` or `duet/*` branch of prometheus-hub and
the **Visual review** workflow (`.github/workflows/visual-review.yml`, `tools/review/shoot.py`) shoots before (main) and after
(the branch) on desktop and phone and publishes them. They show on the review page:
**https://jpavia10.github.io/prometheus-hub/review/** (entries in `review/submissions.json`). An AI that cannot push sends a ZIP
as before; Claude puts it on a branch and the same shots are taken.

<!-- doc-status: current; normative: yes (for Carbon, HUB-CAR-01) -->

> **12 Dec 2026, design-first (docs/strategy/DESIGN-FIRST.md):** this is now part of the shared design system commission (15%). Push to `carbon/*` and the Visual review workflow publishes before/after phone and desktop screenshots on https://jpavia10.github.io/prometheus-hub/review/; visual work is accepted only with that evidence (section 7).

# An optional shared atmosphere engine: the study and a prototype (Claude, 11 Dec 2026)

The commission, section XVIII: "Investigate an optional shared atmosphere engine that can support different environmental
identities": dynamic lighting, procedural particles, time-dependent ambience, weather-inspired environments, theme-specific
transitions, depth and parallax, optional soundscapes, device-adaptive complexity. "Do not make the atmosphere engine mandatory for
basic functionality. Provide graceful degradation when WebGL or other advanced features are unavailable."

**Work on:** branch `carbon/HUB-CAR-01`. Read first what exists, so nothing is built twice: `kit/stage.js` (each pillar's living
picture), the living paintings (`body.has-living`, `kit/prometheus.css`), the town sky on the desk, Aether's sky.

**Deliver:**
1. `docs/architecture/ATMOSPHERE.md`: what exists today, what one engine would share, the API a pillar would call, the budget per
   device tier, and how it degrades (no WebGL, reduced motion, low battery, hidden tab).
2. `kit/atmosphere.js`: the prototype, off unless a page opts in (`?atmo=1` or `body[data-atmo]`), on two pillars with different
   identities (for example Aether's weather and Athenaeum's sky), adding no layout shift and no script error.
3. Measurements on a throttled phone profile (4x CPU, 390 px): frame time and long tasks with it on and off, in the doc.

**Done when:** the doc and prototype are on the branch, every existing proof passes, PERF-1 and PERF-2 hold with it off, and the
numbers are in the doc. Claude decides with the owner whether it ships.

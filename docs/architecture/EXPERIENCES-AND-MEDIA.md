# Experiences and media (12 Dec 2026)

## Experiences: one owner, many views
Records already have one owner and read access by reference (RECORDS.md, SYNAPSE.md). Experiences now work the same way.
`kit/experience/registry.mjs` (pure, tested in `proofs/unit/experience-registry.test.mjs`):

- **Identity**: `<owner>/<slug>`; the owner is a live or accepted-proposed pillar, or `hub`. Kinds: environment, model,
  reconstruction, simulation, procedural, architecture, transition, atmosphere, audio, exhibition, visualization, game.
- **Versioning**: semver plus a monotonic revision. References pin `@1.2.0`, `@^1`, `@~1.2` or take the latest.
- **Permission**: `share: "all"`, or a `views` map that grants named pillars a mode (`backdrop`, `inset`, ...). A private
  experience (built on private records, e.g. anything of Kin's) resolves only inside its owner and can name no public media.
- **Lifecycle**: draft, review, approved, deprecated (resolves with a warning and `replacedBy`), retired (needs a successor or a note).
  A proposed pillar's experiences stay draft or review until the pillar is promoted; lab previews may load drafts.
- **Dependencies**: must exist, satisfy their range, not be retired, not be another pillar's private experience, no cycles;
  `resolve()` returns them in load order.
- **Catalog**: `kit/experience/catalog.json` lists the real ones on main (the town, its sound, the deck sky, the intro,
  Athenaeum's sky, Odyssey's globe); every live pillar's signature visual is added from pillars.json.
- No new database: the catalog is a static file; borrowing never copies records or scenes.

## Media: big libraries, small app
`kit/media/media.mjs` (tested in `proofs/unit/media.test.mjs`), manifest `kit/media/manifest.json`:

- **Where**: three free public repos, approved by Joseph on 12 Dec 2026 ("Yes, public repos"), served from the Hub's own
  origin `https://jpavia10.github.io` so there is no cross-site fetch: `prometheus-media-transitions` (transition films,
  anchor plates, posters), `prometheus-media-worlds` (world paintings, depth and light maps, plates, 3D models) and
  `prometheus-media-audio` (ambience beds, stems, music). Each pack's `base` must be its own repo's folder, and the
  validator refuses a file that lives anywhere else. Publish with `tools/media/publish.mjs`, which writes the file, the
  repo's `pack.json` and this manifest together; each media repo checks its own files on every push. Public means:
  nothing personal or private, nothing from Kin, Titan or Midas records, no keys, a licence and source for every file.
  No paid generation or hosting without Joseph's yes.
- **Ids and integrity**: `<pack>/<name>@<revision>`, immutable; every file and segment carries SHA-256 and size and is verified
  before it is cached (content-addressed keys, so shared files are stored once). Files over 32 MB must be split into hashed
  segments; caching is resumable segment by segment.
- **Quality variants**: low, standard, high, ultra, chosen from screen size, device pixel ratio, connection and Save-Data.
- **Prefetch**: only on an unmetered connection, never on Save-Data, manual or off; transitions to the places one step away
  first (from the town contract's connections), then the current district pack; capped at 20% of free storage and 64 MB
  (512 MB in cinematic mode).
- **Eviction**: least recently used first; the pack in use and pinned packs are kept.
- **Transitions**: navigation happens at once (`maxBlockMs: 0`), every transition is skippable. Order: verified video, then
  poster, then a procedural Aetherium portal, then instant. Reduced motion: a still poster crossfade or instant. Audio stays
  off until asked. Titan and Midas remain plain links.
- **Private media** never enters a manifest, a cache key, a URL or a service-worker precache.

## Journeys: exit + connector + entrance (Grok's grammar, adopted 12 Dec)
`journeyPlan()` in `kit/media/media.mjs` builds a transition from short segments listed in the manifest's `segments`:

- **Ids**: `PX.{TYPE}.{subject}.{anchorIn}-{anchorOut}.{variant}.{season}.{style}.v{n}`. Types ENT (entrance, must end on
  WORLD = the place's own painting, so the page swaps in under the last frame), EXT (exit, starts on WORLD), CON (district
  connector, subject `a~b` in alphabetical order), BES (bespoke film for one pair), LOOP, HND, SPC.
- **Anchors**: IRIS (ember sphere, dark edges), VEIL (mist or snow filling the frame), SHAFT, HORIZON, WORLD. Same anchor:
  hard cut. IRIS, SHAFT, HORIZON with each other: 6-frame blend. VEIL with anything: 10-frame dissolve. Otherwise no join.
- **Tiers**: express (default, the last 1.0 to 1.3 s of the entrance, never over 1.5 s), journey (exit + connector +
  entrance, trimmed to 6 s), odyssey (a bespoke film or the full chain, up to 15 s).
- **Variants**: weather, night, nocturne (1 to 4 AM) and first visit pick the variant; season and the person's style
  narrow it; ties use a seed of the day, so the town varies day to day but holds within one. Missing, uncached or
  unjoinable segments fall back a tier, then to `transitionPlan`. Reduced motion never plays video.
- Adding variety is adding rows. Astra and Iris Atelier produce segments to this contract; no code changes per film.

## Who makes the media
Iris Atelier (accepted 12 Dec) owns prompts, variants, approvals and provenance for generated media. Generation with Nano
Banana or Grok Imagine runs only when Joseph authorizes it; the pipeline above does not depend on any one generator.

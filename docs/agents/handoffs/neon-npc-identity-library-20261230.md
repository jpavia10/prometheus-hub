NEON — FORT NPC IDENTITY LIBRARY: 500 IDENTITIES × 5 AGES, START NOW

Joseph wants this worked on immediately. He does not care that it is ambitious. Do not reduce the scope, do not wait for a smaller assignment, and do not deliver only a plan.

Generate 500 unique NPC identities for the Fort. Each identity must have five portraits:
1. Child
2. Teenager
3. Young adult
4. Adult
5. Old age

Total: 2,500 portraits. All five must read as the same person aging, not five unrelated people.

This replaces the current placeholder-grade NPC pictures that look like three colors.

Joseph's design rationale: each identity is a durable, expandable record, not a disposable portrait. The schema must allow later expansion of metadata, biography, traits, relationships, history, voice, model variables, and other variables as AI improves, without breaking identity IDs or existing saves.

First metadata pass — Joseph confirmed all of these from the start, not as a later add-on:
- Personality traits and temperament
- Family and background
- Skills and aptitudes
- Fears and desires
- Biography seed
- Relationships seed / social tendencies
- Broad role suitability
- Voice/model expansion fields reserved in schema, even if initially empty
These fields must be structured metadata, not only prose, so future systems can query and expand them.

Peoples and bodies:
- Not only humans. Include humans, elves, dwarves, and any other peoples that genuinely fit the Fort world.
- Humans should remain the majority unless your first batch proposes a better distribution for Joseph to judge.
- Species must differ in more than ears or beards: height, build, facial structure, posture, hair, clothing culture, and aging pattern.
- Record each identity's species, sex/gender presentation, adult height, build, hair, eyes, skin tone, distinguishing marks, temperament, and suitable broad role families in metadata.
- Height/proportion metadata must be usable later by the character-model and first-person scale work. Do not change gameplay constants.

Consistency requirements:
- One coherent art style and theme across the entire library.
- Consistent bust-portrait framing, camera distance, eye line, head scale, lighting direction, background treatment, proportions, and color grading.
- Backgrounds must belong to the same medieval Fort world and remain subordinate to the face. Use a controlled family of backgrounds rather than random scenes.
- Clothing should show culture, species, age, and social level without locking the person into one job. Avoid modern objects, text, logos, watermarks, and profession props that would make the portrait unusable when reassigned.
- Child and teenager portraits must be clearly age-appropriate and modest.
- Aging must preserve identity through facial structure, eyes, hairline/hair-color progression, ears, nose, scars/moles, beard pattern where applicable, and other stable features.
- Teenager and young adult must be distinct intermediate stages, not shrunken adults. Old age must show real aging, not gray hair pasted onto the adult.
- No real people, celebrities, copyrighted characters, or recognizable likenesses.
- Avoid duplicate faces, near-duplicate identities, distorted hands, extra fingers, melted ears, asymmetric eyes, and other generation defects. Reject and regenerate failures.

Quality and size:
- Joseph wants 8K-level quality/detail, but not huge rendered files. These portraits will mostly be compressed thumbnails in game and will also live in the Argus asset album.
- Generate masters with enough detail to remain sharp when compressed, then deliver optimized game/Argus versions. State exact master, panel, and thumbnail dimensions/formats based on phone performance and Argus browsing. Do not deliver literal 8K files for all 2,500 portraits unless you can justify storage and loading cost.
- The library must be browsable/filterable in Argus by identity, species, age stage, sex/gender presentation, height/build, and batch, without loading thousands of full-size images at once.
- Do not dump unoptimized binaries into the GitHub repo. Provide a storage/index plan Sebastian can integrate, with lazy loading and safe fallback if an image fails.

Immediate production:
- Start now with Batch 001: 40 complete identities × 5 ages = 200 portraits, spanning species, sexes/gender presentations, skin tones, heights, builds, and social levels.
- Include a short style bible with Batch 001: framing, proportions, palette, lighting, backgrounds, species design, clothing rules, and aging rules.
- Deliver Batch 001 contact sheets grouped by identity so Joseph can judge child/teenager/young-adult/adult/old continuity at a glance, plus individual files and metadata manifest.
- Do not sit idle after Batch 001. Continue into the next batches toward the full 500 identities while Joseph reviews, unless he tells you to stop or redirect. If he corrects the style, regenerate affected work rather than defending it.
- Work in numbered batches with contact sheets and QA reports. Joseph can say continue between batches.
- Maintain a manifest with stable IDs, for example npc_0001_child, npc_0001_teen, npc_0001_young_adult, npc_0001_adult, npc_0001_old, plus identity metadata, file paths, dimensions, file sizes, hashes, batch number, and QA status.
- Run duplicate/near-duplicate checks and identity-continuity QA. Report accepted, rejected, and regenerated counts per batch.
- Include an integration note: how the game assigns an identity, swaps portraits as the NPC ages, avoids duplicate living identities where appropriate, and falls back safely if an image fails to load.
- Include the Argus album integration note: source/filter fields, thumbnail strategy, paging/lazy loading, and how Sebastian verifies the rendered grid on Joseph's phone.

Acceptance standard:
- A player tapping a building should see assigned people who look like distinct inhabitants of the same world.
- The same identity must remain recognizable across childhood, adolescence, young adulthood, adulthood, and old age.
- Species, height, and build differences must be visible and recorded, not implied.
- Portraits must stay sharp and readable as compressed thumbnails.
- The library must work in game and in Argus without loading thousands of full-size images at once.

Deliver Batch 001 first, then keep going. Put batches, contact sheets, manifest, and handoffs in the Drive drop folder. Sebastian integrates; Joseph gives visual acceptance.

# Living city and the interior atlas

## Integration handoff · 16 December 2026

Hub #120 is the same shared preview candidate. It incorporates main at `6a42f8465bf2d28910171cbd56320aaeb9d2f277` through `f4ce973cfddde5cedf3e4f925877ad04b67f386d`. This handoff updates the December 15 reconciliation. The opt-in root now mounts the host with the existing atlas camera, Carbon compositor and Grok transitions. The ordinary root still boots without it. Do not release the earlier Hub-hosted drafts at `d6daca2`, `f4ce973` or `2ed2962`.

The V4.1 manual SHA-256 is `32693e0d89ce6d35012d4a4352f5ece1247c58987d51957e8929a96f8e99b88c`. Under G0 the only new media source is [Worlds #3](https://github.com/jpavia10/prometheus-media-worlds/pull/3) at `9c418a20616433ba864a7837ef7a817b307d7d5b`. That tree passed [the pack check](https://github.com/jpavia10/prometheus-media-worlds/actions/runs/49868201526). All 96 rows match the Hub catalog. Previous atlas files remain unchanged. The 84 Hub draft files were removed from the tip after comparing their digests to Worlds. No legacy plate was removed.

## Reproduce locally

Check out Worlds at the revision above and set WORLDS to its absolute path. The review server maps only hashed JPEG, WebP and JSON filenames in that sibling checkout. The deployed reader permits only the Pages origin or a loopback mirror. No credentials, external proxy, opaque responses or redirects. An unrelated preview origin gets the room shell and existing links.

```sh
node --test proofs/unit/*.test.mjs
python3 tools/review/living_media.py
python3 tools/review/living_city_offline.py
python3 tools/review/living_city.py
python3 tools/review/living_object_routes.py
python3 tools/review/question_desk.py
python3 tools/review/theatre_masks.py
python3 tools/review/atlas_pack.py --pack "$WORLDS" --verify
```

Set CAPTURE to a private directory for review images. CHROMIUM optionally selects an installed executable for the browser checks. Use a clean browser profile. Never publish captures of personal application data.

- Open `/?living=preview&arrival=skip&light=dusk`. Open a district, approach an entrance and choose Step inside. The direct application route remains available. Removing the preview parameter restores the ordinary entry.
- Open `/city-atlas/interiors/?room=athenaeum` for the first interactive pilot. Try the writing desk, stacks, chronology, zoom, arrow keys, Escape, return path and Gallery. The full roster here is a review program. Application availability comes from the atlas.
- Open `/review/interiors/?room=archimedes` to inspect the screw, outflow and balance. Compare exposes the original exterior. Drag the divider, adjust light, pan and hide the controls.
- Real room and app integration demos from Grok remain under lab. The 42 new scenes are 2D illustrations. Only Hearth's separate existing model offers actual 3D. Its illustration is an imagined threshold and does not document the owner's home.
- Mythos objects preview clear, rain and snow at a fixed fictional hour. Gallery → Story sky applies one of seven documented visual cues. No save, player fact, model action or real-world weather enters this sample. #117 and #127 remain separate and held. Titan, Midas and Continuity stay neutral.

## Local evidence for the routing change

| Work | Observed | Scope |
|---|---:|---|
| Original exterior masters | 51/51 | #37. Owner readback, independent access review open |
| Atlas | 48/51 active, 3 neutral | Plus the separate city. 9 districts and 42 building routes |
| Original interiors and enlargements | 42/42 each | 1774 × 887 native, 8192 × 4096 interpolated. Private SHA-256 receipts |
| Authored interior records | 42/42 | 39 renderable, 3 intentionally still. Visual placement still needs individual review |
| Staged runtime images | 126/126 | 30,171,586 bytes across three sizes, plus 14,120 active mask bytes. The prior 11,124-byte map is retained for rollback |
| Room navigation | 42/42 | 390 × 844, 844 × 390, 1440 × 900 and 3440 × 1440 browser emulation |
| App destinations | 26/42 | 62 actions opened and returned at both 390 and 1440. Separate full-journey run covered 22 atlas returns |
| Published new interiors | 0/42 | No production enablement or acceptance claimed |

The room index describes 125 inspection targets. A description, working deep link or backstage demonstration does not establish completion of a pillar. Three gateways and thirteen proposed destinations have no room-to-app action. Existing registry warnings about unregistered directories remain separate from the 42-place art roster.

Local Chromium checks exercised the real service worker, motion preference, pan, image resampling, six lighting choices, sound opt-in and mute, offline reload after rotation, missing artwork and return to the entrance. The gallery checked all 42 pictures, rapid selection and a limit of eight warm images plus one cue map. Fault tests cover Save-Data, damaged image and cue bytes, MIME errors, a changed manifest, cache corruption, storage quota denial and redirect refusal. Unit run for the migration passed 577 of 577. No physical phone, OLED, final frame-rate or independent art verdict.

## Reading and editing in Athenaeum

Open the third object in the Athenaeum room. Pick a question, examine a source, pin it and compare another passage. Escape closes comparison first and restores list focus and scroll when leaving the passage. The native editor now checks the stored result of capture and append. A stale draft stays open if the underlying idea has changed. No migration is required.

The local browser run exercised the 62 app actions in both layouts and returned to the selected objects. The dedicated desk check passed in the four viewports above and in an installed, offline worker with the painting unavailable. It creates and revises one synthetic idea, checks the unchanged origin and other records, then discards the profile. 581 unit checks passed locally. Broader sign-off remains open.

## The illustrated table and the held Living Table

In the paired checkouts open `city-atlas/interiors/?room=mythos`. The three objects, the Gallery control and the existing Living Table stage can use the same director. Only the first two are shipped in this preview. The Living Table remains in its own reviews.

The room publishes a narrow `window.PK_ATMOSPHERE` interface after a verified image and authored cues load. Its frozen `getCapabilities()` result describes a single 2D environment, labels, seven presets, available effects, manual controls and empty sound and mutation lists. The district sound button remains under the visitor's control. The cue interface does not advertise a synthesizer or a story soundtrack.

The caller passes an accepted world's `atmosphere.scene` cue to `setScene({owner:"mythos",fictional:true,preset:"storm",intensity:0.45})`. The preset means rain at night. There is no lightning or thunder claim. Blank or zero intensity releases the visual. `release({owner:"mythos"})` restores the selected object's preview. The port refuses unknown presets and other owners. A story hour uses UTC without device solar bands or real observations. Leaving, locking or disposing invalidates the room projection. No real-world date is inferred from the placeholder instant. A room never accepts a save or a proposed model action.

### Reproduction with the unmerged engine

With the R33 commit available locally, run the following from the Hub root. The test checks the SHA-256 of all three inputs before loading them in an empty profile. Nothing from that branch is distributed by this Hub revision.

```sh
export MYTHOS_FIXTURE="$(mktemp -d)"
for file in table-engine.js table-stage.js capabilities.json
do
  git show "56acb66b0b9ee8fef2d9d5e0b2273201cc4e48bd:pillars/mythos/$file" > "$MYTHOS_FIXTURE/$file"
done
python3 tools/review/mythos_table.py
```

In Chromium the actual stage played cues from a synthetic cycle. Rejected and stale steps left the sky unchanged. Committed rain, snow and night, undo, export/import, release, resume and the fallback without Carbon passed in all four layouts. This exercises the pure engine and the stage in an isolated fixture. It does not test the full held app, its repository of saves or external model calls. #117 and #127 stay gated.

### Theatre weather

Worlds supplies the v2 map. Browser checks compare the actual pixels with and without the aperture layer after a zoom and a keyboard pan. They also check the Mythos view in portrait and ultrawide. The 14 image pairs had zero sampled differences outside the traced openings with a three-logical-pixel edge allowance. Hand-chosen pixels check the arch, foreground wall, bridge, boat and submerged areas. Sampling does not certify the whole contour. The cloud layer uses a tiled texture of at most 576 × 144 pixels and the existing compositor lifecycle. Still mode retains the grade and suppresses drift. The complete local unit run passed 586 of 586.

## Promotion and rollback

1. Independent review of image-to-effect registration, cutouts and interaction on the exact candidate. The roster alone does not attest artistic quality.
2. Integration authority reviews Worlds first. After authorized publication, compare all 44 new manifest rows and 128 response digests on Pages with both checkouts. Check real host headers and offline behavior. A passing local fixture run does not satisfy that gate.
3. Recheck main, all workflows and release approval on the final Hub revision. Keep the preview explicit until a separate adoption decision. Check normal and opt-in entry in a new profile and an upgraded worker after authorized deployment.
4. Failure of art retains text and links. Failure of effects retains the still. Remove the preview parameter for normal navigation. A rollback release restores the last verified root and bumps the worker stamp, leaving immutable media, archives and user data intact.

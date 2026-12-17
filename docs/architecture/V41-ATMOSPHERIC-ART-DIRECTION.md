# Prometheus Renaissance V4.1 — Atmospheric Art Direction & Pilot Specification

**Creative Lead:** Neon (coordinated with Carbon technical architecture)  
**Forge Exchange Commission:** `FX-20261214-NEON-ATMO-PILOTS`  
**Governing Priorities:** 45% visual craftsmanship & immersion · 30% meaningful interaction · 15% ecosystem cohesion · 10% essential engineering  
**Artwork Stewardship:** Astra's 51 remastered paintings (`prometheus-media-worlds`, PR #48) and Hub interim plates are preserved untouched. **No 8K masters are claimed or fabricated**; all masks below are logical-space architectural metadata derived by direct inspection of the verified runtime plates in `city-atlas/`.

---

## 1. Core Visual Philosophy: Physically Plausible Architecture, Never Flat Filters

A flat blue multiply wash at night or a flat translucent white screen for snow destroys architectural relief, muddies stone and copper textures, and makes every district feel identical. Instead, every scene is composed from **six coordinated optical layers** in logical scene space (`2896×1448` for City, `1774×887` for Districts & Exteriors):

1. **Sky-Segmented Ambient Grade:** Sky polygons (`skyPolygon`) and architectural bodies receive distinct color temperatures and luminance curves. Covered or porticoed exteriors (`foundry`, `athenaeum`) restrict sky grading strictly to visible open-air pockets so stone columns and timber beams never take on artificial sky color.
2. **Directional Solar / Lunar Rim Illumination:** Each district obeys Prometheus's shared sun/moon convention (warm east/harbor horizon light at dawn, high crisp Mediterranean zenith at day, warm amber western wash at golden/blue-hour dusk, cool silver-slate sky fill with preserved stone relief at night).
3. **Texture-Modulated Emissive Architecture:** Emissive window apertures, lanterns, fireplaces, ovens, lighthouses, and forge furnaces are multiplied against the live decoded painting (`plate`) in logical space. Mullions, green shutters, wrought-iron balcony rails, foliage branches, and carved bronze doors naturally occlude and break up light across both interim plates and 4K/2K `prometheus-media-worlds` remasters.
4. **Material Response (Rain Wetness & Snow Accumulation):**
   - *Rain:* Darkens porous stone/timber midtones selectively, drops ambient sky fill, and activates elongated specular reflections across segmented water basins and rain-wet courtyards (`waterZones` / `ripples`), paired with wind-angled dual-depth rain sheets.
   - *Snow:* Lifts cool sky-bounce shadows slightly (snow reflects diffuse zenith light rather than flattening contrast) and traces selective horizontal accumulation strictly along measured eaves, roof ridges, parapets, balustrades, and stone steps (`frostPaths`), while warming interior hearth/window contrast.
5. **Depth-Aware Atmospheric Perspective & Living Motion:**
   - Valley mist (`hearth-district`), drifting sea fog hugging the waterline (`harbor`, `city`), warm chimney & forge smoke wisps (`hearth`, `hearth-district`, `foundry-quarter`), astronomical starfield clipped strictly to clear high-altitude night sky (`observatory`, `sanctum`, `city`), subtle water ripple glints (`harbor`, `odyssey`, `foundry`, `acropolis` waterfall, `sanctum` reflecting pool), and wind-responsive foliage shimmer (`foliageZones`).
6. **Mode & Accessibility Discipline:**
   - Every visual layer sits *behind* semantic controls and typography; UI controls are never tinted.
   - `Work` mode enforces calm stillness (intensity capped `<= 0.35`, zero moving particles/smoke/pulse).
   - `prefers-reduced-motion: reduce` freezes all motion layers immediately while retaining legible static lighting.
   - `titan`, `midas`, and `continuity` carry `privacy: "neutral-private-threshold"` and stay visually neutral.

---

## 2. Six Visual State Palettes & Lighting Roles

| Variant | Sky & Ambient Character | Directional Illumination | Emissive Role & Interior/Exterior Contrast | Material / Motion Signature |
|---|---|---|---|---|
| **Dawn** | Soft rose-apricot horizon warming into cool slate-violet zenith | Low warm directional rim (`#ffb880`) grazing domes & eaves | Fading domestic embers & early harbor/bakery lanterns (`0.38`) | Dewy morning mist along valleys & harbor waterline |
| **Day** | Crisp Mediterranean clarity; minimal neutral grade | Clean high solar contrast preserving painted brushwork | Subtle shaded interior depth only (`0.12`, home outline legible) | Crisp water sparkles, gentle sunlit foliage breeze |
| **Dusk** | Golden-to-blue-hour transition (`#e9b29b` warm low -> `#555582` cool zenith) | Long amber raking light contrasting with indigo shadows | **Signature warm-vs-cool contrast** (`0.90`): amber windows, glowing Hearth fireplace, furnace embers | Gentle non-identifying Home lantern breathing (`4.2s`, `<= 0.12` delta) in Explore |
| **Night** | Deep slate-indigo moonlit sky (`#1b2948`) preserving architectural silhouettes | Cool lunar silver rim (`#a8c2f4`) on copper domes, stone cornices & sails | Maximum cozy architectural warmth (`1.00`): distinct `'hearth-amber'`, `'scholarly-gold'`, `'furnace-ember'`, `'astronomical-brass'`, `'harbor-beacon'` | Clear zenith starfield clipped to sky polygons; calm reflections on water |
| **Rain** | Moody cool storm-slate overcast, phase-modulated brightness | Diffused cool sky fill with specular wet highlights | Warm glowing shelters (`0.92`) reflecting vertically on wet stone & water | Wind-angled dual-depth rain streaks, animated wet-surface specular shimmer |
| **Snow** | Luminous cool silver-blue winter overcast (`#c2d6ec` -> `#8da3c0`) | Soft cool zenith bounce keeping timber & stone shadows legible | Warm inviting refuge windows & fireplace glow (`0.76`) | Drifting dual-depth snow + selective `frostPaths` on eaves, roofs, steps |

---

## 3. Representative Artistic Pilots & Verified Source Provenance

All **20 bespoke pilot scene masks** (1 City Overview + all 9 Districts + 10 Contrasting Exteriors) in `city-atlas/atmosphere/pilot-masks.mjs` were traced by direct visual inspection of logical-grid renders of the verified runtime plates below (zero guessed UVs; zero regeneration of Astra's plates). The remaining 32 public exteriors inherit conservative horizon-and-district atmospheric baselines via `deriveBaselineMask(profile)` without fabricated window masks, while `titan`, `midas`, and `continuity` remain `neutral-private-threshold`:

| Pilot Scene | Logical Size | Inspected Runtime Plate | Plate SHA-256 (first 16 hex) | Architectural Focus & Mask Layers |
|---|---|---|---|---|
| `city` | `2896×1448` | `city-atlas/scenes/city.jpg` | `0ac8e4814fce...` | Panoramic sky & crescent moon, Hearth balcony anchor (`387, 588`), district illumination clusters, Foundry chimneys, Harbor lighthouse (`2763, 855`) Fresnel sweep, harbor & river water polygons |
| `hearth-district` | `1774×887` | `city-atlas/scenes/hearth-district.jpg` | `06a398e4a0f0...` | Hearth stone house balcony (`770, 282`), chimney smoke vent (`626, 108`), courtyard fireplace & baker's oven (`1170, 678`), Bastion tower torch, garden terraces, valley mist |
| `hearth` *(Flagship)* | `1774×887` | `city-atlas/exteriors/hearth.webp` | `9d8a76772939...` | Open balcony casement & wrought-iron rail subtraction (`897, 176`), arched open Hearth doorway with live fireplace flicker (`892, 590`), wall lantern (`1135, 476`), maple & hydrangea foliage, fountain basin, chimney vent (`1396, 22`) |
| `sanctum` | `1774×887` | `city-atlas/scenes/sanctum.jpg` | `142b55801fb3...` | Hilltop copper observatory dome & telescope, sky starfield ridge, warm celestial doorway & armillary window, Elysium reflecting pool (`1315..1625, 446..512`), olive groves, clear-sky meteor glint |
| `observatory` | `1774×887` | `city-atlas/exteriors/observatory.webp` | `8885fb63f081...` | Copper dome & projecting brass telescope, high-altitude clear starfield & meteor glint clipped strictly to open sky, celestial brass doors, armillary window, clerestory arches, olive & wisteria canopy |
| `harbor` | `1774×887` | `city-atlas/scenes/harbor.jpg` | `b9e69243f168...` | Vast harbor water basin (`730..1774, 335..887`) with flagship & rotating lighthouse Fresnel sweep (`1728, 186`), marine sea fog band, counting-house loggia & warehouse lanterns |
| `odyssey` | `1774×887` | `city-atlas/exteriors/odyssey.webp` | `0911a5f868fd...` | Flagship stern cabin windows & brass portholes, hanging stern lantern (`1550, 256`), distant lighthouse sweep & pier pavilion reflections across right harbor waves |
| `foundry-quarter` | `1774×887` | `city-atlas/scenes/foundry-quarter.jpg` | `bbead6786f0a...` | Three brick chimneys (`440, 108`, `532, 102`, `612, 118`) with drifting smoke plumes & cooling micro-embers, roaring forge furnace (`542, 505`) casting amber bellows flicker, workshop arch lanterns, canal reflections |
| `foundry` | `1774×887` | `city-atlas/exteriors/foundry.webp` | `8308e249fca8...` | Covered timber shipyard drydock (zero artificial sky wash), glowing brick arch lanterns (`184, 216`, `1260, 278`), furnace ember drift, drydock canal water shimmer |
| `acropolis` | `1774×887` | `city-atlas/scenes/acropolis.jpg` | `fbe2b934562a...` | Athenaeum temple colonnade warm stacks glow, amphitheater lamps, right waterwheel & cascading waterfall spray (`1645, 440`), lower workshop portico, mountain sky |
| `athenaeum` | `1774×887` | `city-atlas/exteriors/athenaeum.webp` | `46f403db98f6...` | Open bronze double doors (`996..1068`) revealing warm glowing library interior, flanking carved bookshelves & oil lamps (`576, 422`), brass filigree transoms, left-only sky pocket (`0..155, 0..382`) |
| `civic-forum` | `1774×887` | `city-atlas/scenes/civic-forum.jpg` | `dcf9e8a839a99314...` | Grand civic temple portico (`808..864`), campanile glowing archway (`1170..1220`), central fountain spray (`712, 558`), eastern sunset bay horizon, mountain valley mist & gliding coastal birds |
| `agora` | `1774×887` | `city-atlas/scenes/agora.jpg` | `1b9b5b02671de457...` | Clock tower & belfry (`242..346`), artisan arcade arches, speaker's temple portico, under-awning warm market lanterns, left harbor canal arch, spreading umbrella pine & jacaranda canopies |
| `old-town` | `1774×887` | `city-atlas/scenes/old-town.jpg` | `11300c855e2a71ad...` | Terracotta Kin triple-arch loggia & Tree-of-Life doorway, painter's colonnade & glowing brazier (`712, 712`), thermal bathhouse steaming emerald pool (`1395..1774, 595..718`), jacaranda & jasmine vines |
| `theatre` | `1774×887` | `city-atlas/scenes/theatre.jpg` | `70ec28b1f29555b7...` | Four stage proscenium fire braziers (`648..938`) with live flame flicker, Venetian emerald canal (`1135..1774, 345..710`), illuminated canal scriptorium, musicians' balcony & harpsichord workshop |
| `kairos` | `1774×887` | `city-atlas/exteriors/kairos.webp` | `b4bb0b9c96092bf9...` | Monumental stone brass sundial clock tower, wrought-iron pier lantern (`1298, 418`), warm artisan workshop archway, distant stone bridge lanterns & canal water, wisteria & aqueduct valley birds |
| `elysium` | `1774×887` | `city-atlas/exteriors/elysium.webp` | `b04c3dcd7f07874b...` | Open bronze temple doors with warm inner sanctuary lamp (`1076, 495`), expansive lotus reflecting pool (`445..1774, 692..887`), alpine sunset valley mist, oleander & olive grove |
| `mythos` | `1774×887` | `city-atlas/exteriors/mythos.webp` | `02a5bc8b6baf8d9e...` | Star-draped storytelling loggia, foreground iron wall lantern (`236, 232`), storyteller's lamp (`818, 466`) & backlit Pegasus shadow screen, foreground bronze fire brazier (`1632, 622`) |
| `kin` | `1774×887` | `city-atlas/exteriors/kin.webp` | `f0aa17cabd63fcf1...` | Arched passageway iron lantern (`312, 236`), open shuttered family doorway sconce (`742, 412`), spreading purple jacaranda canopy, distant fountain arch & sunlit coastal sea |
| `bastion` | `1774×887` | `city-atlas/exteriors/bastion.webp` | `611ace4b83fce051...` | Crenelated mountain stone gatehouse, wrought-iron gate lantern (`862, 378`), upper guardroom embrasure, rainwater stair runoff channel (`1085..1225, 625..887`), aqueduct valley mist & mountain birds |

---

## 4. Asset & Memory Budget Compliance (V4.1 §4.2)

- Declarative hybrid logical masks (`pilot-masks.mjs`) + district color grades (`grades.mjs`) + 94-scene catalog (`catalog.mjs`): **~40 KB total uncompressed JS** (`< 0.1%` of the `56 MB` 94-scene mask cap and well under the `64 KB` grade preset budget).
- **Zero new raster binary plates added to `prometheus-hub`.** Any future high-resolution WebP mask exceptions are tracked under Forge commission `FX-20261214-NEON-WORLDS-PACK-MASKS` and routed exclusively to `jpavia10/prometheus-media-worlds`.

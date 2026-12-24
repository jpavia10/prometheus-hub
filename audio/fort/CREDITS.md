# The Fort's music: who made it and the licence

Every track here is from **0 A.D.**, the free historical strategy game by **Wildfire Games** (http://www.wildfiregames.com/, https://play0ad.com/),
licensed under **Creative Commons Attribution-ShareAlike 3.0**: http://creativecommons.org/licenses/by-sa/3.0/. The licence text that came with
them is `binaries/data/mods/public/audio/LICENSE.txt` in https://github.com/0ad/0ad, where the originals are (`audio/music/*.ogg`, fetched 23 Dec 2026).

Changed here: each file was made quieter to one even level, a silent opening trimmed, and saved again as Opus in WebM. These changed files are
offered under the same licence, CC BY-SA 3.0. The game around them is not part of that licence.

The composer, Omri Lahav, writes that as much of the music as possible was recorded by live musicians (play0ad.com, Music Blog 6). Named there or
in the album's notes: Shir-Ran Yinon (fiddle, viola), Marta Mc'Cave (flute), Avior Rokah (trumpet), Jeff Willet (taiko and percussion), Yotam Ronen (tin
whistles), Avital Rom (Celtic harp), Omri Lahav (low whistle, guitars, bodhran, fife). Some parts are sampled, not played. Where the composer of a single track is not named in what we
read, it is listed as the 0 A.D. music team (Allan Brown, Sam Gossner, Boris Hansen, Omri Lahav, Jeff Willet, Mike Skalandunas, Shlomi Nogay).

| file | track | by | when it plays |
|---|---|---|---|
| `sunrise` | Sunrise | Omri Lahav | early morning |
| `highland-mist` | Highland Mist | Omri Lahav | day |
| `old-warhorse` | An Old Warhorse Goes to Pasture | Omri Lahav | day |
| `harvest-festival` | Harvest Festival | Omri Lahav | day |
| `waters-edge` | Water's Edge | Omri Lahav | day |
| `celtica` | Celtica | Omri Lahav | day |
| `seasons-change` | As Seasons Change | the 0 A.D. music team | day |
| `tavern` | Tavern in the Mist | Mike Skalandunas | evening |
| `harvest-moon` | Harvest Moon | the 0 A.D. music team | evening |
| `nocturne` | Albian Nocturne | the 0 A.D. music team | night |
| `mountain-idyll` | Mountain Idyll | the 0 A.D. music team | night |
| `midwinter` | Midwinter | the 0 A.D. music team | winter |
| `solstice` | Solstice Festival | the 0 A.D. music team | winter |
| `calm-before-storm` | Calm Before the Storm | the 0 A.D. music team | raiders on the road |
| `taiko-1`, `taiko-2` | Taiko | Jeff Willet | the fight |
| `victorious` | You Are Victorious! | Omri Lahav | a raid beaten |

## The sounds of work and battle (`sounds/`)

From the same place and under the same licence, CC BY-SA 3.0 (`audio/resource`, `audio/attack`, `audio/actor` and `audio/interface` there). Changed here: a few takes
of each were trimmed, made mono, set to one loudness and joined in one Opus file for each kind (`tools/audio/fort_sounds.py` names every original; `js/takes.js`
says where each take starts). `wood` and `stone` are building, `axe`, `pick`, `iron`, `dig` and `leaf` the trades, `bow`, `arrow`, `sword`, `spear` and `fall` the fight,
`hoof` the carts, `sheep` the pasture, `done` a building that is finished. The war horn, the drum and water are made by the page and belong to nobody.

## The sounds of beasts and workshops, and what goes on and on

Found on freesound.org by Muse (FM-3, 24 December 2026), each with its page. Changed here: trimmed, made mono, set to one loudness and joined in one Opus file for each
kind; the five long ones (`loop-mill`, `loop-tavern`, `loop-market`, `loop-fire`, `loop-cart`) are cut to a part that can go round and round (`tools/audio/fort_sounds.py`).
The kinds: `pig`, `hens`, `goat`, `cow`, `donkey`, `dog`, `camel`, `ox`, `anvil`, `bellows`, `quench`, `chisel`, `loom`.
Those marked CC BY ask for this credit; the others are in the public domain and are named out of thanks. The fire is a large open fire, not a kiln.

| recording | by | licence |
|---|---|---|
| `pig-1` | [egomassive](https://freesound.org/people/egomassive/sounds/536746/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `pig-2` | [JarredGibb](https://freesound.org/people/JarredGibb/sounds/233184/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `pig-3` | [Jofae](https://freesound.org/people/Jofae/sounds/352698/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `hens-1` | [D4XX](https://freesound.org/people/D4XX/sounds/607245/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `hens-2` | [Breviceps](https://freesound.org/people/Breviceps/sounds/456803/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `hens-3` | [esperri](https://freesound.org/people/esperri/sounds/118960/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `cow-1` | [felix.blume](https://freesound.org/people/felix.blume/sounds/163727/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `cow-2` | [calebmills99](https://freesound.org/people/calebmills99/sounds/867553/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `cow-3` | [Mystikuum](https://freesound.org/people/Mystikuum/sounds/401636/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `goat-1` | [saha213131](https://freesound.org/people/saha213131/sounds/683259/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `goat-2` | [Kinoton](https://freesound.org/people/Kinoton/sounds/581240/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `goat-3` | [jsbarrett](https://freesound.org/people/jsbarrett/sounds/200333/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `camel-1` | [craigsmith](https://freesound.org/people/craigsmith/sounds/437937/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `camel-2` | [craigsmith](https://freesound.org/people/craigsmith/sounds/675449/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `camel-3` | [schots](https://freesound.org/people/schots/sounds/693564/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `donkey-1` | [craigsmith](https://freesound.org/people/craigsmith/sounds/675411/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `donkey-2` | [felix.blume](https://freesound.org/people/felix.blume/sounds/705300/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `donkey-3` | [Garuda1982](https://freesound.org/people/Garuda1982/sounds/539505/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `dog-1` | [SpaceJoe](https://freesound.org/people/SpaceJoe/sounds/485961/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `dog-2` | [aunrea](https://freesound.org/people/aunrea/sounds/495658/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `dog-3` | [magnus589](https://freesound.org/people/magnus589/sounds/184575/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `bellows-1` | [Benboncan](https://freesound.org/people/Benboncan/sounds/64380/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `bellows-2` | [designerschoice](https://freesound.org/people/designerschoice/sounds/848899/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `bellows-3` | [LarsErikErtzgaardRingen](https://freesound.org/people/LarsErikErtzgaardRingen/sounds/609757/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `anvil-1` | [ldezem](https://freesound.org/people/ldezem/sounds/386129/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `anvil-2` | [draftcraft](https://freesound.org/people/draftcraft/sounds/434339/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `anvil-3` | [Duasun](https://freesound.org/people/Duasun/sounds/321889/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `loom-1` | [PMBROWNE](https://freesound.org/people/PMBROWNE/sounds/427796/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `loom-2` | [YleArkisto](https://freesound.org/people/YleArkisto/sounds/368577/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `loom-3` | [mar1o](https://freesound.org/people/mar1o/sounds/164117/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `ox-team-1` | [craigsmith](https://freesound.org/people/craigsmith/sounds/437078/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ox-team-2` | [plotzki](https://freesound.org/people/plotzki/sounds/36139/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ox-team-3` | [felix.blume](https://freesound.org/people/felix.blume/sounds/173121/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `quench-1` | [ldezem](https://freesound.org/people/ldezem/sounds/386212/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `quench-2` | [jokallset](https://freesound.org/people/jokallset/sounds/395864/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `quench-3` | [JasonElrod](https://freesound.org/people/JasonElrod/sounds/85482/) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `chisel-1` | [Artiom_Constantinov](https://freesound.org/people/Artiom_Constantinov/sounds/841053/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `chisel-2` | [achats57](https://freesound.org/people/achats57/sounds/812116/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `chisel-3` | [craigsmith](https://freesound.org/people/craigsmith/sounds/487084/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `kiln-fire` | [theoneandtruelybitch](https://freesound.org/people/theoneandtruelybitch/sounds/698209/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `water-mill` | [borralbi](https://freesound.org/people/borralbi/sounds/342821/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `cart` | [craigsmith](https://freesound.org/people/craigsmith/sounds/437092/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `market-crowd` | [craigsmith](https://freesound.org/people/craigsmith/sounds/675026/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `tavern-crowd` | [Dokuta_Gerovv](https://freesound.org/people/Dokuta_Gerovv/sounds/661686/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

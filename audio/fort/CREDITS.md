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

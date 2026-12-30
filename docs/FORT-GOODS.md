# The Fort: goods, trades, vices and traders

Agreed with Joseph on 23 December 2026, 17:59 to 18:08. "Make sure everything you said, add it. Everything, all the vices, all the more I'd add ... nothing I disagree with in the last several responses. Keep working on building all these buildings that we need to the standards that we've already set. Keep shipping frequently so I can keep testing updates."

**The rule:** nothing is added to fill a list. Every good is made from something, is seen being made and carried, is used by somebody, and running short of it is felt. The top bar stays at five numbers; a tap opens what is inside each, and one page shows the whole web: what feeds what, and what holds things up.

**The standard for every building** (Joseph, 23 Dec, on a chimney and a thatched ridge with no texture): "Stuff like that is unacceptable, especially when the roof has that much detail on it." No bare face on anything. `tools/fort/bare.mjs` lists them; the unit test keeps the list empty.

## Built so far (kept up to date with each release)
Timber, beams and planks, with real trees, a sawmill and foresters. Hemp, cloth, clothes, smokeleaf. Grain, flour, bread. Beer, cider, mead, grapes, wine. Ore, charcoal, iron, tools, weapons, horseshoes, armor, and a master smith. Ham, lard, eggs, feathers, wool, hides, leather, boots, saddles, candles and arrows. Coal, silver and salt from deep in a mine. Every one of them is made by people he can watch, is counted, and is used by somebody. Three traders come with ten goods that cannot be made here, and a caravanserai hosts them. A mages' tower, whose mages can wake a felled wood, call rain, and strike raiders with lightning. Rope, flax, linen thread, bows and bowstrings. Clay, pots, bricks, roof tiles, sand, glass, lime, squared blocks, three dyes and medicine. Barrels that keep the drink, furniture for the homes, a gaming house, and a firehouse. Lord Joseph lives in the town, and the game opens on him. Roofs lift off, and there are rooms with people in them. Sebastian, Sylade and Prometheus live in the town and work in it, and the raiders' chief is a man with a name. Lord Joseph holds court before his door. The seasons turn with the town's year, and firewood keeps the homes warm in winter. Fires break out now and then, and the town puts them out with buckets. The raiders' camp can be won over with help, and then it leaves him alone. The bathhouse has a fire that wants wood, and whoever has bathed works better. His dead lie in a graveyard, each under a stone of their own. Hawks bring small game and see raiders by day; hounds help the hunters and smell raiders at night. Smoked fish and meat from a smokehouse, milk and cheese from a dairy with goats, and salt boiled from brine at a saltworks (Duet, 25 Dec, FD-11, `js/cellars.js`): in the cold a quarter of what the town eats comes out of the smoke, children drink the milk, and with an empty granary they live on smoked food and cheese before anybody goes hungry. Jewels from a goldsmith and books from a scriptorium (Duet, 25 Dec, FD-12, `js/finery.js`): couples wear the rings and the traders buy the rest, a strongroom from level 4 holds more gold and halves what robbers find, and with a school or a library people learn to read, so the clerks bring in more gold. Oak, pine, ash and yew (Duet, 25 Dec, FD-16, `js/timber.js`): the woodcutters go for the kind that is short, oak gives a beam more in five and pine a plank more, tools with ash handles last a fifth longer, and the best bows are of yew. Five people of the other towns (Duet, 25 Dec, FD-18, `js/envoys.js`): a lamplighter, a beekeeper, a harbor pilot, a surveyor and a fool, each found at work in their own town at any hour, and beside the first cart when their town sends its goods. Street lamps of five levels (`js/lamps.js`): oak and then twisted iron, a lantern on a ring, and a candle that can be seen burning behind horn or leaded glass. A grown town (Duet, 25 Dec, FD-22, `tools/fort/weeks.mjs grown`): every kind of building, 60 homes, 28 days; an absence is lived through in turns of twenty minutes, every place gets one pair of hands before another gets its second, and the baths, hawks, hounds, smoke, rings and books each give more than they take from level 2 on (`tools/fort/weigh.mjs`). Whoever sits in a tub has his hat off (`js/bathers.js`). The market built again (Duet, 25 Dec, FD-24, `js/market.js`, with the house kit `js/frame.js`): patched stalls around a pair of scales on a post, then a fourth stall and striped cloth, then a square of stone with a butter cross, then a hall on posts with a long room above, then the hall on round arches with a bell, a bay window, his flame and sword on green and gold, and a stone cross with four spouts. Its stone and wood are measured from the new drawing (`js/bills.js`), so a first market takes less than a fifth of what it took. The other eleven of the twelve weakest buildings, built again (Duet, 25 Dec, FD-24): the granary on stone toadstools, the post mill and the baker's shop (`js/mills.js`); the lumber yard with its saw pit and the wheelwright's workshop (`js/woodyard.js`); the forge with its furnace and the brewery with its coppers (`js/hearths.js`); the stable with a stall for every horse (`js/horses.js`); the chapel from boards and straw to a spire (`js/minster.js`); the library, one tall eight-sided reading room (`js/bookhouse.js`); and the mine, a bank of earth and rock with ore running through it (`js/delve.js`). What each takes in stone and wood is measured from the drawing (`js/bills.js`). Seven more, built again as they could have stood about 1300 (Duet, 25 Dec, FD-24): the warehouse, from a barn of crooked poles to a merchants' store with three gables that hoist (`js/storehouse.js`); the greenhouse, from oiled linen on poles to a winter garden of tall pointed windows, with no dome (`js/glasshouse.js`); the bank, from a strong house to a palace of brick with a hall of pointed arches, with a money changer's table before the door (`js/countinghouse.js`); the barracks, from a log house behind stakes to a great hall between two towers (`js/muster.js`); the archery range, from a lean-to with geese to the archers' guildhall (`js/butts.js`); the clock tower with its works, its weights and four dials, painted blue and gilt from the fourth level on, that show the real time (`js/belltower.js`); and the lighthouse, five fire towers on one rock, never red and white (`js/pharos.js`). A new town can be begun, with the old one set aside, and a town can have a name (Duet, 25 Dec, FD-23, `js/anew.js`); the stores' page says what filled and what emptied each store lately and how many beds there are, and the builders say what they are waiting for. The Beacon, the wonder Joseph chose, in ten stages over several real weeks (Duet, 30 Dec, FD-35, `js/wonder.js`): it takes only what the town can spare, about 200,000 goods in some 1,250 cartloads, stone, squared blocks and lime above all, then beams, planks, iron, rope, tools, glass and gold leaf; what nobody in town makes is done another way with more of what there is.

## Goods

| Family | Raw | Made from it | Finished, and who uses it |
|---|---|---|---|
| Wood | timber | beams, planks (sawmill), charcoal (burner's clamp) | barrels (ale, wine, salt fish), bows, furniture (homes feel better), carts |
| Metal | iron ore, coal | bars (smelter), steel | nails (building), **tools** (all work faster; they wear out), swords, spears, armor (a soldier carries a real one), horseshoes |
| Earth | clay, stone, sand | brick, roof tile (kiln), lime | pottery (food keeps), glass (windows) |
| Field | wheat, rye, barley, beans, roots | flour (mill), malt | bread (bakery), **beer** |
| Vine and tree | grapes, apples | must | **wine**, **cider** |
| Hemp | stalks, tops | fiber, then rope and cloth | **tunics**, cloaks; **smokeleaf** |
| Flax | stalks, soaked in a pond | linen thread | **bowstrings** (waxed with beeswax), linen cloth |
| Beasts | wool, milk, hides, eggs, feathers, lard, wax, meat | yarn, wool cloth, leather | cloaks, boots, saddles (riders), cheese, ham, bacon, candles, arrows (archers) |
| Water | fish, **salt** (pans on the shore) | | smoked and salted fish and meat keep through winter |
| Hedge and wood | honey, herbs, dyes, peat, firewood | | **mead**, medicine (the healer), colored cloth, heat for homes in winter |
| Fine | silver | | jewelry; paper and books (library, school) |

Hemp: "detailed hemp crops that basically look like weed": tall stalks, jagged fingered leaves, fat tops when ripe. "Make like tunics and stuff like that, like clothes, and then also like in RimWorld they call it smoke leaf, and you can just smoke it."

Pigs: modeled, never placed. They eat scraps and acorns and give ham, bacon, lard and leather. Hens are in gardens but give nothing: eggs, feathers, meat.

**The blacksmith** is a trade of its own ("we definitely need a blacksmith, like a deep"): smelting ore, forging bars, then a bench each for tools, weapons, armor and horseshoes. A master smith is one of the named people; he gets better with the years and his best pieces carry his name.

## Rope, flax and bows (Joseph, 24 Dec, 00:26)
"Bowstrings are often made from flax. I think I'd prefer that route over rope for a bow. However, for a siege, likely would need a rope. Carts and ships would need ropes and rigging ... Mines and quarries, yes. Definitely add it, but it looks like now we need to add the crop flax and an artisan to craft bowstrings." **Built 24 Dec 2026** (`js/ropery.js`), but for the rope of cranes, ships and siege engines.
- **Ropewalk**, 5 by 2, a trade of its own: hemp into rope. Used by cranes on the larger building levels, the mine's winch, the quarry's sledges, carts, ships' rigging, ballistas and catapults. So hemp must be shared between clothes and rope.
- **Flax** is a crop: blue flowers, pulled up by the roots, soaked, then spun at the weaver into linen thread.
- **Bowyer**, 2 by 2: bows from yew and ash, and an artisan who twists linen thread into bowstrings and waxes them. No rope in a bow. Drawings: Gemini's list, GA-33.

## Vices
Each lifts the mood at a price. A few people get hooked, and that is part of who they are.

| Vice | What it does | Its price |
|---|---|---|
| Beer, wine, mead, cider | an evening at the tavern | a slow morning after too much |
| Smokeleaf | evenings on a bench, at the tavern, round a fire | slower work the next morning |
| Dice (built, 24 Dec) | cheap fun | some gamble away their wages |
| The Red Lantern, a brothel (Joseph, 24 Dec, 00:35) | an evening out for grown men and women | wages gone, jealousy at home, now and then an illness the healer has to see to |
| Poppy | the healer's painkiller | some don't want to stop |
| Henbane ale | wild nights | bad mornings |
| Hashish | from the East, or from his own hemp | as smokeleaf, more so |
| Kola nut | from the South: wakes people up, work goes faster | they sleep badly |
| Coffee, tobacco | much later in Europe: rare goods from far away | |

**The Red Lantern**, 3 by 2, opens at dusk. Only grown-ups work there or go in, nobody works there against their will, and the woman who keeps it knows everybody's secrets, so she hears of trouble early. Looking inside shows the parlor; the doors upstairs stay closed. Nothing explicit is ever shown. Drawings: Gemini's list, GA-66. **Built 24 Dec 2026** (`js/vices.js`), before the drawings came.

## Traders
"One that comes from the east ... another one that comes from the south, and another one that comes from like the northwest. Like one can be like a Viking vibe, one can be like a African vibe." They really arrive, set up in the town for a while, and leave. Each buys what his own country lacks.

- **East**, by the Silk Road: silk, pepper, cinnamon, porcelain, tea, paper, incense, jade, hashish. A string of two-humped camels.
- **South**, from the empire of Mali, the richest place on earth in the early 1300s: gold, slabs of salt, ivory, ebony, indigo cloth, kola nuts, manuscripts from Timbuktu. Riders in indigo and one-humped camels.
- **Northwest**, Norse, by longship: furs, amber, walrus ivory, tar, stockfish, whale oil, mead horns, a hunting falcon.
- **A fourth, rare, not yet** ("we don't have to add this part right now ... like a extraterrestrial, like we could add like a Easter egg"): one night, from above.

**The caravanserai** (Joseph, 18:10): "I want to be a little bit more hospitable ... a building for the trader to arrive at, so they don't have to set up like some little bullshit camp ... I'm gonna host them, you know, like welcome, you know, free food." A walled court with a great gate: beasts led in, unloaded and watered, guest rooms round the upper floor, a long table and a kitchen. The Norse tie up at the quay and walk up to it. The welcome is paid from his own stores (bread, meat, beer, wine) and he chooses how well: plain bread to a feast. Well hosted, they stay longer, come oftener, bring the rare goods and give better prices; badly hosted, they camp outside and leave early. It upgrades like the rest: more rooms, a bathhouse, a garden court, gifts from each of the three countries on its walls.

**Proposed by Claude; Joseph, 18:12: "Those are all excellent ideas."** Lord Joseph walks over and bargains at the table, face to face. Well hosted, now and then somebody asks to stay: a papermaker from the East, a goldsmith from Mali, a Norse shipbuilder, each a named person who teaches a craft that can't be learned any other way. Traders bring news of the road (bandits, a town in trouble, a ruin) and living things to raise: a pair of camels, a falcon, indigo seed.

## Added by Claude at Joseph's invitation (18:12: "I actually like it when you add these"; 18:13: "Everything you said in the last 2 prompts have been approved")
- **Generations.** A game year is a real week. A child learns a parent's trade and takes it over; the old die and are buried, and their families remember them. **Built 24 Dec 2026** (`js/graves.js`).
- **The chronicle.** A scribe in the library writes down what really happened, and only that: storms, caravans lost, who fell and who was saved, who came to stay. **Built 24 Dec 2026** (`js/annals.js`, `js/book.js`): a parchment book, opened from the library or from his people, illustrated with his own buildings on gold.

Put last by Joseph, 18:13 ("put the holiday stuff on the back end, because I'd rather build a strong foundation and adapt first instead of having to redo things that we change"): **Christmas in the Fort**, on the real date every year: a Yule fire on the square, greenery and candles on the doors, one long table, singing after dark.

## Approved by Joseph at 18:14 ("All of those are approved. The mine one is very interesting.")
- **See inside.** A tap lifts the roof: real rooms with the people who live and work there. Right after the first trades.
- **His court.** Now and then somebody brings him a quarrel or a wish; he decides, and it is remembered. The steward settles it when he is away, so it is never a chore. **Built 24 Dec 2026** (`js/court.js`): weddings, quarrels, wishes, apprentices, the bereaved, and one child with a question.
- **The mine goes down.** Tunnels to look into, deeper as they dig; one day something old.
- **A bandit chief with a name** who remembers him, comes back smarter, or offers to ride for him. *Built 24 Dec: all three, in that order.* His camp stands outside Joseph's land. *Built 24 Dec (Duet, `js/bandits.js`): seven raiders, each with a face, worn gear and a weapon. The camp is three tents at first; after four raids two of them put up a wall of logs, one length after another, with one gate, a lookout and a wagon they took; after eight they move to an old watchtower with everything they have. Nobody walks through that wall.*
- **Peace with the camp** (Joseph, 24 Dec, 11:27: "make a way to make them not attack like peacefully"): *Built 24 Dec (Duet, `js/peace.js`).* The camp's card shows how far they trust him, 0 to 100, starting at 10. He sends food for as many as live there, firewood and clothes (worth twice as much in winter), or a healer with medicine: real goods from his stores, carried to a cart, which two of his people drive there and back under a white cloth. A cart brings 8 to 20 trust, a second one the same day half. From 25 they raid half as often, from 50 not at all; then only strangers from farther off come, a third as often as raids did. Trust sinks 3 a day, 2 for each who falls in a raid, and 60 when he attacks them; a raider his healers mend and send home brings 10. At 50 their chief comes to the gate, and they share bread and salt. At 80 they send word a quarter of an hour before strangers come, sell furs and game at his market, and now and then a family asks to live in his town (his court). His steward can keep sending what they need, also while he is away, when the stores can spare it.
- **Walking the town** at street level as Lord Joseph. **Built 24 Dec 2026** (`js/stroll.js`, `js/eye.js`): from his card, "Walk as him"; the left thumb walks, the right one looks round; W A S D and the mouse on a computer.
- **Fire** and the bucket line (built, 24 Dec): only while he is there; slate makes it rare.

## Forestry, from the tree up (Joseph, 18:15)
"You might have to add a little bit more depth to the forestry ... it's probably still lacking in a way." Checked in the code and true: no tree was ever felled. Timber appeared at the lumber camp, and `realm.js saw()` turned it into beams and planks inside the stores, unseen.
- **Real trees fall.** Two woodcutters choose one, chop, it cracks and comes down; they trim it; oxen drag the trunk home. A stump stays.
- **The wood is alive.** Cut too much and the land is bare. A forester plants saplings and they grow back over the years.
- **Kinds:** oak (beams, ships, great halls), pine (planks), ash (tool handles, spears), yew (bows; rare). Built, 25 Dec (FD-16), but for the ships and the spears.
- **A sawmill to watch.** A pit with one man above and one below; later a water wheel. Planks dry in stacks before they are used.
- **Nothing wasted.** Branches to firewood (built, 24 Dec) and charcoal, bark to the tanner.
Joseph, 18:18: "implement all of that stuff you talked about for the forestry chain, and then a little bit more detail on top of it, because it's a big aspect of these type of games." More on top: a notch cut on the side it will fall to, a shout before it goes, birds going up, the crown shaking its leaves off; children gather sticks and mushrooms, charcoal clamps smoke for days, bee trees are left standing; old giants that a town would miss; the forester marks what may be cut, and he sets on the map which wood is spared.
This is the first chain built: the mine, the forge and every building lean on it.

## Mining and stone (Joseph, 18:14)
"We could have the mining and stone gathering adjusted ... when you're mining, stone should be a byproduct of mining as well. Like, you should get stone from doing that, obviously."
- Every cart from the mine is ore **and** stone. It is tipped at the top and sorted; the ore goes to the smelter, the rest to the stone pile. Cutting a new tunnel gives nearly all stone, a vein more ore.
- Two kinds of stone, as with timber: **rough stone** (from the mine, or lying about) for foundations, wall cores, roads and lime; **blocks**, squared by a mason at the quarry, for the fine work of higher levels.
- Going deeper takes timber props, then torches, then a wheel to lift the water.
- Depth decides what is found: iron, then coal, then silver and salt.

## Mages, and Joseph's spells
"At some point we're gonna add like mages ... At least let's get the building set to where they're gonna come from. But there's gonna be spells" (18:17). A **mages' tower**: a library, a practice court, stranger with each level; they are trained there as soldiers are at the barracks. Today the only magic is the healers' four arts (`arts.js`).
1. **Forest growth** (Joseph, 18:18): "increase the growth speed of a forest for a certain region with a cool animation." Light sinks into the ground, then roots, saplings and full trees rise in a ring that spreads. Dear, so foresters still matter. "It doesn't have to be built right now." **Built 24 Dec 2026** with roots of light (`js/spells.js`, `js/quicken.js`): 5 gold a tree, a candle for every five.
2. **Lightning** (Claude, 24 Dec 2026, after Muse's notes on "Storm", FM-2: aimed, instant, readable on a phone). From tower level 3. A ring on the ground, a pillar of light from the tower, and 6, 9 or 13 bolts that find raiders. 150 gold and 6 candles; then the mages rest. While raiders are coming a button offers it. **Built** (`js/skies.js`, `js/tempest.js`).
3. **Rain** (Claude, the same day). From level 2. It rains for about three minutes, with puddles, and fields come on by a third. 60 gold and 4 candles. **Built.**

## Water: leave it alone (Joseph, 18:19)
"I want to make sure you don't go into that water and waterfall too much, because you might fuck up the game like you did last time. You need to do it yourself, not take inspiration from that random thing." So: the sea, the rivers and the falls stay as they are. Nothing from the water and waterfall reels filed in Drive `Sebastian/` is used. If the water is ever improved it is Claude's own work, and he sees a picture before it goes in.

## What Sebastian has filed
Drive `Sebastian/`, read 23 Dec: an island through its seasons, a list of ten drawing techniques, a zoom from one village to a whole region, and a dark isometric painting (a robed figure with a green staff, gnarled autumn trees, mist over ivied ruins, a torchlit court), which is the reference for mages and for night. The 26 spell reels were not there; Joseph has a prompt asking for them, to go in `Sebastian/FOR CLAUDE - inspiration/`.

## Lord Joseph
Modeled from two photographs he sent, used only to look at: dark green hooded cloak with a brown leather clasp, cream tunic, russet trousers, tall buckled boots laced up the side, dark swept hair, short beard. A longsword. Hood up in rain, down in sun. He has a day of his own. **The game opens on him**, close in, wherever he is ("Whenever I boot into the game, it should always zoom in to wherever he is. So it encourages development of a living world with depth"). The photographs are never put in the game or the repository.

## Order
1. No bare faces, anywhere.
2. The first chains, whole and seen: forestry and the sawmill; mill and bakery; brewery and tavern; hemp (rope, cloth, tunics, smokeleaf); smelter and blacksmith.
3. Lord Joseph, and the game opening on him.
4. Livestock, tanner, kiln, salt, candles, medicine, dyes; what cold and wear do.
5. The three traders and the caravanserai. 6. The rest of the vices. 7. The web page of goods. Each part ships as soon as it plays.

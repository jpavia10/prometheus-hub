// Public art only. Coordinates refer to the native 1774 × 887 plate.
// Planes are authored occlusion hints, never measured depth or 3-D geometry.
// Each target has a logical anchor, a reader label and either an existing app
// fragment or a local exhibit. The atlas remains authoritative for app status.
const deepFreeze = x => {
  if (x && typeof x === "object") { Object.values(x).forEach(deepFreeze); Object.freeze(x); }
  return x;
};
const interior = (title, foreground, distance, openings, objects, cues={}) => ({
  title, foreground, distance, openings, objects, entry:objects[0].slice(0,2),
  exit:[887,887], focal:objects[0].slice(0,2),
  reflective:[], foliage:[], lamps:[], pools:[], glints:[], flows:[],
  ...cues
});
export const ROOMS = deepFreeze({
  athenaeum:interior("The question desk","Carved desk and codex","Stairs and mountain loggia",
    "M1047 430V256Q1065 157 1091 206V431Z M1166 331V196Q1188 100 1234 101L1260 151V328Z M1354 143L1464 124L1601 68V443H1354Z",[
    [834,581,"Write an idea","Open a blank page in Athenaeum.", "#new"],
    [230,309,"Browse the stacks","Explore the library by subject.", "#library"],
    [460,361,"Follow the stars","Explore ideas and their connections.", ""],
    [978,376,"Walk the chronology","Follow events in order.", "#chronicle"]
  ],{lamps:[[1134,566,10,38]],reflective:["inkpot","polished writing desk"],audio:[1134,566]}),
  academia:interior("The bridge lesson","Model and tablets","Terraced seating and teaching wall",
    "M50 305V174L178 201V257L119 329Z M528 205L693 164V416L535 408Z M796 183L894 172V407H798Z",[
    [883,508,"The span","Trace the arc toward its supports. Each end must resist an outward push."],
    [1034,655,"The sketch","Find the triangular braces. Which shapes would change if a joint could pivot?"],
    [1430,238,"The fresco","Follow the swallows to the upper benches. Which seat offers the clearest view of the model?"]
  ],{foliage:[[603,162,73,42,"maple"]],reflective:["bronze dividers"],audio:[600,164]}),
  archimedes:interior("The lifting mill","Crank, screw and spillway","Waterwheel and valley",
    "M693 90H939V345H693Z M1388 338V229Q1454 79 1598 70L1484 229L1436 336Z",[
    [869,423,"The screw","Trace the spiral uphill. Turning it carries pockets of water along the inclined trough."],
    [1238,648,"The outflow","Watch where the small stream meets the pool. Follow the lines of reflected daylight."],
    [275,206,"The balance","A longer arm gives the same weight greater leverage. Compare the distances from the pivot."]
  ],{pools:["M1178 650 L1774 697 V887 L1292 872 L796 790 L953 724 Z"],glints:[[1228,677,80,176],[1432,696,118,183],[1656,710,83,161]],flows:[[1194,381,1243,643,10],[1511,354,1441,568,23]],reflective:["pool","brass screw"],audio:[1236,643]}),
  aesthetica:interior("The tessera workshop","Unfinished peacock mosaic","Colonnade and weaving alcove",
    "M1296 192Q1340 100 1396 77L1511 127L1681 195V321L1634 453L1453 436L1365 362Z",[
    [963,637,"The peacock","Look at the direction of the small stones. Their changing angles draw the curve of the neck."],
    [1500,638,"Pigment study","Compare the ochre and blue bowls with the bird. Which color draws your attention first?"],
    [247,280,"The loom","Follow the repeating leaf motif from the woven border to the floor."]
  ],{foliage:[[1491,108,93,39,"garden"]],reflective:["glazed tesserae"],audio:[1408,300]}),
  observatory:interior("The meridian dome","Star disk, oil lamp and instrument","Open cupola and hillside",
    "M904 0H1100L1157 90L1111 130L1110 181L1219 232L1040 242Z M557 523V390Q616 196 722 372V522Z M773 526V379Q851 234 932 376V526Z M980 527V375Q1069 220 1148 381V527Z",[
    [904,642,"Chart a subject","Explore the subject constellation in Observatory.", "#o-chart"],
    [1465,318,"Inspect signals","View the signal desk. Scanning stays a separate choice.", "#o-filter"],
    [443,414,"Choose a subject","Open the subject list and its evidence.", "#o-subjects"]
  ],{lamps:[[560,646,11,53]],reflective:["enamel sky chart","brass tube"],audio:[561,647]}),
  aether:interior("The wind chamber","Compass rose, pendulum and glass instruments","Rain shaft beyond the mountain pass",
    "M639 584V333Q676 178 875 150L876 428L798 492L803 584Z M895 150Q1098 168 1128 343V579H961L959 502L896 426Z M430 178Q452 127 493 217V309H430Z",[
    [884,532,"Read the sky","See the saved observation and its source. The painted sky is artistic.", "#ae-world-condition"],
    [364,449,"Check the pass","Open Pass & Telemetry in Aether.", "#pass"],
    [1394,194,"Solar instruments","Open the solar and autonomy workspace.", "#solar"]
  ],{foliage:[[1580,357,90,130,"garden"]],reflective:["brass pendulum","rain gauges","wet stone"],audio:[1010,310]}),
  elysium:interior("The still garden","Daybed, lamp and linen","Citrus trees and reflecting basin",
    "M210 375L274 242L243 138L403 66Q529 123 523 225V425L286 439Z",[
    [869,577,"Rest","Pause by the lamp. Hide the controls for a quiet view."],
    [1535,647,"Water","Follow the fountain across the pool."],
    [380,282,"Garden","Look out across the valley under the lemon trees."]
  ],{lamps:[[873,572,7,37]],pools:["M970 485L1165 476L1774 593V810H1524L1266 661L1211 580L1095 551Z"],glints:[[1620,585,132,184],[1411,551,73,143],[1530,572,58,193]],flows:[[1668,432,1632,576,6]],foliage:[[133,104,123,77,"garden"]],reflective:["pool","polished stone"],audio:[1632,576]}),
  polis:interior("The council floor","Relief map and sealed scroll","Open council colonnade",
    "M239 225Q260 105 344 216V310H239Z M473 264Q495 175 543 255V418H473Z M880 0H1410L1430 19L1002 87Z",[
    [1014,604,"City model","Open the civic watchlist and its sources.", ""],
    [398,716,"Sealed petition","Follow a public proposal through its sources and dates.", ""],
    [1444,433,"The rostrum","Look for the line of sight from the furthest chair to the speaker."]
  ],{lamps:[[555,639,13,69]],reflective:["bronze relief","polished limestone"],audio:[556,638]}),
  records:interior("The registry arcade","Open file drawer","Vine-framed mountain arch",
    "M243 117H342V290H210V185Z M1548 296L1596 252L1680 279V362L1548 386Z",[
    [869,512,"Index drawer","Open the document register.", ""],
    [441,413,"Reading stand","Compare the stand with the press at the far end of the arcade."],
    [1381,359,"Book press","Follow the screw from the handle to the flat platen."]
  ],{lamps:[[682,315,9,29]],reflective:["reading stand","brass pulls"],audio:[675,322]}),
  privacy:interior("The blue gate","Citrus and shadow","Enclosed courtyard","",[
    [891,468,"Blue gate","Open the privacy workspace.", ""],
    [309,642,"Fountain","Find the reflection of the carved spout inside the basin."],
    [1500,684,"The brass key","The key is decorative. Access settings live in the application."]
  ],{foliage:[[1279,148,146,72,"garden"]],pools:["M209 650L330 628L484 643L414 665L270 667Z"],glints:[[338,641,83,18]],flows:[[300,454,300,640,3]],reflective:["fountain"],audio:[300,640]}),
  continuity:interior("The bell chamber","Closed chest","Sheltered stair",
    "M1388 537V185Q1517 -67 1717 148V528Z",[
    [753,525,"Closed chest","Continue to existing vault access.", ""],
    [310,227,"Tower bell","The bell is decorative. This room has no connection to stored records."]
  ],{reflective:["bronze bell"],neutral:true}),
  aegis:interior("The sun seal","Bound registers","Medallion door",
    "M62 255L234 184V493L62 536Z M765 25H1110L1096 74H790Z",[
    [928,421,"Sun medallion","Open Aegis to review coverage.", ""],
    [194,710,"Blue register","Check the policy terms inside the application.", ""],
    [418,620,"Ochre register","Review warranties inside the application.", ""]
  ],{reflective:["bronze door"],audio:[172,381]}),
  hearth:interior("The miniature house","Armchair and architectural model","Stair and garden threshold",
    "M589 249Q677 83 860 191V346L807 464H600Z",[
    [991,453,"House model","Open the house view in Hearth. The model here is fictional.", "#t-house"],
    [1323,628,"Project folios","Review the phases of your renovations.", "#t-phases"],
    [232,473,"Hearth fire","Open upkeep and maintenance.", "#t-upkeep"]
  ],{lamps:[[244,516,111,147]],reflective:["tea bowl","polished table"],audio:[240,485]}),
  garage:interior("The wheelwright","Carriage wheel and tool bench","Carriage house doors",
    "M1529 152V69H1746V394H1529Z M1016 70H1099V147H1016Z",[
    [825,439,"Service wheel","Open the vehicle service workspace.", ""],
    [1487,609,"Maintenance book","Inspect the maintenance log inside Garage.", ""],
    [167,314,"Carriage","Follow the brass coachwork and the grain of the wheel. The carriage is illustrative."]
  ],{lamps:[[1717,581,7,22]],reflective:["brass hub","lantern glass"],audio:[1544,409]}),
  bastion:interior("The watch house","Preparedness chest","Mountain lookout",
    "M602 165H725V405H602Z M819 169H962V403H819Z M1044 187H1184V400H1044Z",[
    [871,661,"Supply chest","Check preparedness in Bastion.", ""],
    [159,284,"Pass map","Explore the illustrated terrain. The sky here is decorative."],
    [1435,213,"Wall lantern","Notice how the light falls on the reserve jars."]
  ],{lamps:[[1436,224,8,32],[1109,633,9,26]],reflective:["water flask","lantern glass"],audio:[874,325]}),
  demeter:interior("The hillside nursery","Raised herb bed","Vine lattice and hill temples",
    "M857 234L1070 166V369H859Z M1158 207Q1217 95 1301 174V416H1158Z",[
    [848,517,"Herb bed","Compare the changing patches of sunlight under the olive branches."],
    [293,646,"Water course","Trace the rill through three levels of the garden."],
    [1538,541,"Potting bench","Find the sieve, basket and book at the edge of the terrace."]
  ],{pools:["M145 866L215 701H319L237 866Z"],glints:[[225,721,43,119]],flows:[[325,523,306,568,14],[299,609,288,680,15]],foliage:[[949,96,208,58,"garden"]],reflective:["rill"],audio:[291,671]}),
  ambrosia:interior("The bread oven","Floured table and cookbook","Copper shelves and open window",
    "M214 177L405 89V465H213Z",[
    [766,557,"Cookbook","Follow the small sketches across the open pages."],
    [1662,395,"Oven","Look into the firebox from the worktable."],
    [437,651,"Bread board","Compare the golden crust with the cut lemon."]
  ],{lamps:[[1659,449,171,148]],reflective:["hanging copper","glazed mixing bowls"],audio:[1628,443]}),
  artemis:interior("The stable courtyard","Stable doors and grooming tray","Olive grove and city wall",
    "M691 318Q718 162 876 98L995 192V427H689Z",[
    [912,575,"Courtyard dog","Look toward the dog in the sunlit courtyard. The animals are fictional."],
    [350,282,"Stable door","Find the carved horse below the half door."],
    [1534,541,"Grooming station","Compare the brushes and embossed brass plaques."]
  ],{foliage:[[1135,165,142,70,"garden"]],reflective:["brass nameplates"],audio:[908,268]}),
  kairos:interior("The hour keeper","Daybook and pendulum weights","Marble loggia and valley",
    "M109 134Q156 54 216 148V591L115 613Z M258 120Q310 34 371 89V564L258 590Z M440 123Q497 20 552 110V475H478V541H440Z",[
    [990,639,"Daybook","Review the week and find space for a commitment.", "#t-week"],
    [1282,247,"Sun clock","Choose a focus for the present hour.", "#t-now"],
    [908,437,"Pendulum","Check approaching deadlines.", "#t-due"]
  ],{reflective:["translucent clock face","polished brass"],foliage:[[95,93,82,57,"garden"]],audio:[444,325]}),
  hermes:interior("The dispatch house","Sealed envelope, pen and oil lamp","Courier gate and sorting shelves",
    "M800 235Q944 -64 1084 140V469H803Z M1413 98H1517V347H1413Z",[
    [838,708,"Sealed letter","Add a message to the triage queue.", "#t-add"],
    [207,268,"Pigeonholes","Search the message lanes.", "#t-search"],
    [1589,382,"Courier","Review messages waiting for action.", "#t-board"]
  ],{lamps:[[1352,669,19,62]],reflective:["oil lamp","wax seal"],foliage:[[649,48,116,42,"garden"]],audio:[1520,220]}),
  presence:interior("The public voice","Marble rostrum and golden laurel","Arcade, forum and distant citadel",
    "M402 0H1276L1290 188L1007 176L850 89L761 132L578 101L398 124Z M1552 283Q1573 235 1599 294V382H1552Z",[
    [883,476,"Rostrum","Open Sylade to review your public presence.", ""],
    [1680,281,"Marble bust","Notice the face framed by the dark arcade."],
    [229,186,"Civic standard","Compare the woven laurel border with the relief on the lectern."]
  ],{reflective:["gilt laurel"],audio:[587,362]}),
  selling:interior("The merchant’s stall","Nested weights and balance","Arcaded market and fountain",
    "M591 111L1151 81L1214 125L1225 229L933 244L829 194L609 235Z",[
    [885,427,"Brass balance","Open the selling workspace.", ""],
    [341,714,"Inventory book","Review items inside Selling.", ""],
    [1161,399,"Fountain","Follow the two thin curtains of water behind the balance."]
  ],{lamps:[[1434,306,10,16]],pools:["M1098 442H1215L1277 447L1113 451Z"],glints:[[1160,444,51,6]],flows:[[1118,364,1112,435,4],[1204,365,1215,439,4]],reflective:["scale pans","bronze weights","fountain"],audio:[1160,426]}),
  kin:interior("The jacaranda court","Branching album and family table","Courtyard tree and sea arch",
    "M330 463V247Q388 47 481 174V456Z M540 454V222Q579 139 692 176L621 315L563 411Z",[
    [894,506,"Family table","Enter Kin through the existing family archive.", ""],
    [689,747,"Branching album","Follow the illustrated branches. The album contains no family records."],
    [1570,231,"Fresco","Trace the golden fruit back to its roots."]
  ],{lamps:[[161,421,11,39]],foliage:[[535,56,172,45,"garden"],[1120,86,141,58,"garden"]],reflective:["lacquered boxes"],audio:[450,250]}),
  chronicle:interior("The stair of hours","Open book and keepsake chest","Three stained-glass skies",
    "M34 420V124L108 142L200 230V418Z M284 389V203Q315 101 376 217V408Z",[
    [888,539,"Story book","Compare the landscape across the two illuminated pages."],
    [213,611,"Keepsake chest","Find the little sailboat among the keepsakes."],
    [899,244,"Three skies","Follow the island from first light to moonrise."]
  ],{reflective:["stained glass","gilt book edges"],audio:[214,286]}),
  apollo:interior("The thermal court","Pool steps and bronze rail","Cypress arch and painted runners",
    "M614 448V273Q698 -36 895 209V389L802 382L651 390Z M1077 428V300L1113 316V423Z",[
    [797,567,"Pool steps","Open today’s view in Apollo.", "#t-today"],
    [336,553,"Water jug","Review trends in the existing workspace.", "#t-trend"],
    [216,307,"Runners","Open your history and goals.", "#t-hist"]
  ],{pools:["M971 548L1141 523L1164 639L1304 633L1318 513L1417 523L1421 588L1498 589L1506 521L1774 525V887H661L789 819L973 705Z"],
    glints:[[1480,621,217,216],[1682,568,70,157],[1106,667,163,197]],flows:[[1703,439,1697,530,3]],reflective:["thermal pool","handrail"],audio:[1695,528]}),
  argus:interior("The portrait arcade","Album, lens and camera","Picture gallery and sea balcony",
    "M1078 153Q1257 -47 1446 165V507H1156V366L1012 306Z",[
    [873,642,"Landscape album","Browse the album and its clusters.", "#t-all"],
    [1574,394,"Bellows camera","Open the ingest and scrub tools.", "#t-add"],
    [1054,657,"Magnifier","Inspect image metadata in Argus.", "#t-exif"]
  ],{reflective:["lens","gallery floor","gilt frames"],foliage:[[956,383,62,64,"garden"]],audio:[1205,316]}),
  dionysia:interior("The velvet circle","Film projector and theatre masks","Stage and open mountain arcade",
    "M476 124L704 67V354L583 301L473 334Z M317 247Q365 91 409 254V396H317Z",[
    [1089,337,"Silver screen","Follow the sightline from the seats to the proscenium."],
    [1573,427,"Projector","Trace the path between the two film reels."],
    [183,755,"Theatre masks","Compare the two gilded expressions."]
  ],{lamps:[[792,284,7,26],[792,363,7,26],[792,430,7,24],[1382,281,8,25],[1382,366,7,24],[1382,451,7,21]],reflective:["mask gilding","projector lenses"],audio:[1096,452]}),
  orpheus:interior("The harp terrace","Gilded harp, lute and candle","Arcade above the river",
    "M1153 197Q1181 13 1299 119V455H1168Z M1388 162Q1498 30 1637 122V391H1388Z",[
    [881,453,"Harp","Follow the change in string length across the soundboard."],
    [211,667,"Lute","Trace the grain of the pear-shaped body."],
    [1509,491,"River","Look under the last arch for the reflections of the bridge."]
  ],{lamps:[[93,411,7,26]],pools:["M1421 475L1587 465L1600 573L1417 555Z"],glints:[[1493,495,63,56]],foliage:[[499,77,81,49,"garden"]],reflective:["gilded wood","river"],audio:[1498,485]}),
  calliope:interior("The poet’s loggia","Illuminated book on a lectern","Water gate and domed hill",
    "M967 181Q1083 -73 1242 100L1246 158L1084 111L969 164Z M1330 143Q1432 -20 1543 49V163L1341 184Z",[
    [894,458,"Illuminated book","Follow the bird’s outline into the gilded border."],
    [83,233,"Muse","Find the leaf motif repeated across the niche."],
    [1547,513,"Moored boat","Follow the mooring line across the reflection."]
  ],{pools:["M1333 520L1463 505L1474 545L1593 610L1384 650L1336 639Z"],glints:[[1393,530,47,97]],reflective:["canal","illuminated page"],audio:[1404,588]}),
  games:interior("The games loggia","Stone board and ebony knight","Theatre, pool and pergola",
    "M755 114H1140V277L901 272L744 332Z M482 171H526V226H486Z",[
    [885,504,"Strategy board","Choose the next game from the collection.", ""],
    [1570,267,"Puzzle cabinet","Leave a note for your next session.", "#g-re-form"],
    [1306,403,"Waterfall","Watch the narrow stream behind the board."]
  ],{lamps:[[106,164,16,61]],pools:["M1068 418L1256 414L1343 446L1340 551L1182 450L1074 446Z"],glints:[[1304,447,44,46]],flows:[[1312,313,1298,440,9]],foliage:[[743,79,66,52,"garden"]],reflective:["game board","pool"],audio:[1297,445]}),
  mythos:interior("The world in miniature","Relief world, lamp and storyteller’s chair","A fictional island beneath the stars",
    "M189 463V216Q230 -80 461 160V459Z",[
    [892,462,"The world table","Clear night over the table. Open the existing Mythos application.", ""],
    [339,298,"Call rain","Preview rain beyond the arch. Your story stays untouched."],
    [759,365,"Mountain snow","Preview a fictional snowfall without changing any save."]
  ],{lamps:[[464,524,17,55]],reflective:["enamel sea","lamp"],audio:[356,314],fiction:["clear","rain","snow"]}),
  piano:interior("The painted keyboard","Gilded piano and music stand","Cloister and narrow waterway",
    "M432 218V119Q514 -13 591 87V287L507 307Z M1339 99L1496 46V153H1343Z",[
    [859,560,"Keyboard","Open the piano practice desk.", ""],
    [293,433,"Score","Record your latest practice session.", "#p-log"],
    [956,293,"Painted lid","Compare the painted citadel with the view through the arch."]
  ],{lamps:[[113,420,11,36]],reflective:["lacquered lid","polished keys"],audio:[784,562]}),
  foundry:interior("The shipwright’s loft","Ribbed hull model and drawing board","Slipway to the harbor",
    "M1181 160V83L1321 135V350L1181 370Z M1374 109L1544 64L1730 135V424L1629 377L1571 406L1543 463L1374 410Z",[
    [883,536,"Model hull","Review the projects on the workbench.", ""],
    [719,657,"Drafting table","Capture the first idea for an invention.", "#y-form"],
    [323,278,"Oak frames","Follow the same curve on the full-size hull."]
  ],{lamps:[[914,424,24,41]],pools:["M1434 464L1574 454L1593 496L1732 502V573L1664 564L1656 531L1598 532L1578 581Z"],glints:[[1530,476,46,27],[1681,509,38,17]],reflective:["harbor","dividers"],audio:[1675,519]}),
  forge:interior("The iron vine","Wrought vine on a steel anvil","Arched workshop and smoking hearth",
    "M791 186Q866 -25 968 125V374H792Z M1030 99L1244 41V377H1029Z M1411 3H1474V147H1411Z",[
    [878,502,"Iron vine","Review current assignments and handoffs.", ""],
    [1547,387,"Workbench ledger","Draft an assignment in Forge.", "#f-form"],
    [316,392,"Firebox","Look for warm reflected light on the edge of the anvil."]
  ],{lamps:[[316,454,159,165]],reflective:["anvil","bronze scrollwork"],audio:[316,402]}),
  daedalus:interior("The inventor’s mill","Mechanical bird with silk wings","Mill gearing and harbor doorway",
    "M826 166L1229 109V409L1094 460L1043 391L846 415Z",[
    [869,503,"Mechanical bird","Follow the brass pivot between the two wings."],
    [246,242,"Mill gearing","Compare the direction of the two adjoining cogs."],
    [1309,695,"Parts tray","Find the gears that echo the wheels above."]
  ],{lamps:[[1412,596,8,29]],reflective:["lantern glass","brass ribs"],audio:[909,318]}),
  atlas:interior("The paymaster’s counter","Abacus and locked register","Shipping arcade and ridge",
    "M1097 123L1196 8H1392L1352 269L1097 249Z M695 65L871 6V129L812 160L782 125L693 160Z",[
    [878,452,"Abacus","Open Atlas to review pay periods.", ""],
    [340,207,"Calendar wheel","Record a date to remember in Atlas.", "#a-date"],
    [914,676,"Closed register","Records stay in the application."]
  ],{lamps:[[519,372,9,32]],reflective:["calendar brass","beads"],audio:[1120,274]}),
  iris:interior("The harbor painter","Palette, easel and brass lantern","Casement windows and harbor",
    "M183 48Q328 129 339 214V435H215Z M1466 77H1501V200H1466Z M1522 58H1582V158H1522Z",[
    [873,379,"Landscape","Compare the painted bay with the view through the arch."],
    [1343,310,"Oil studies","Follow the changing light in the two small studies."],
    [1556,599,"Projection lantern","Notice where the window light falls across the lens."]
  ],{foliage:[[90,128,38,75,"garden"]],reflective:["projection lens","window glass"],audio:[199,358]}),
  titan:interior("The bronze treasury","Velvet-lined display and loupe","Marble threshold and bronze doors",
    "M161 414V214Q238 121 306 241V428Z M1451 432V203L1588 129V488Z",[
    [893,660,"Display case","Illustrative medallions only. Return to the entrance for Classic Titan."],
    [1548,718,"Loupe","The collection remains in its own application."],
    [887,393,"Bronze doors","Use the established gateway at the entrance."]
  ],{neutral:true,reflective:["display glass","brass loupe","polished stone"]}),
  midas:interior("The laurel doors","Closed ledger on green marble","Sealed doors and harbor arcade",
    "M1443 516V238Q1514 -52 1666 156V495Z",[
    [889,412,"Laurel doors","Return to the entrance for the existing private Midas gateway."],
    [261,650,"Closed ledger","This illustrative ledger contains no financial records."]
  ],{neutral:true,reflective:["bronze doors","marble floor"]}),
  icarus:interior("The signal tower","Telescope and watch desk","Open sea and pennant rack",
    "M325 427V214Q387 -3 487 158V410Z M604 248V188Q684 22 763 185V266Z M1143 454V178Q1200 6 1300 149V437Z",[
    [852,317,"Telescope","Open the journal summary.", "#t-sum"],
    [306,551,"Watch desk","Record an observation in the journal.", "#t-log"],
    [1596,499,"Signal flags","Review the rules and costs.", "#t-rules"]
  ],{lamps:[[1666,210,12,36]],pools:["M1147 361H1316V457H1147Z M939 403H1050V459H939Z"],glints:[[1245,393,59,45],[996,428,32,22]],reflective:["telescope","sea"],audio:[1226,412]}),
  odyssey:interior("The navigator’s cabin","Chart, dividers and globe","Masts and island harbor",
    "M872 78H1010V189H872Z M656 102H835V192H656Z M1171 84H1271V192H1171Z",[
    [894,571,"Chart table","Plan a trip and check what the house needs while you are away.", ""],
    [200,332,"Globe","Browse the places you have visited.", "#o-atlas"],
    [1670,593,"Logbook","Add a place to your atlas.", "#o-form"]
  ],{lamps:[[342,179,12,36]],pools:["M709 355H1044V402H709Z M1073 355H1264V392H1073Z"],glints:[[851,361,101,27],[1160,360,47,16]],reflective:["cabin glass","water"],audio:[952,285]}),
  quartermaster:interior("The receiving hall","Merchant’s scale, open crate and ledger","Dockside hoist and departing ship",
    "M1281 328V196Q1436 -48 1601 74L1506 108L1405 139L1381 337Z",[
    [887,420,"Scale","Check supplies currently on hand.", "#t-stock"],
    [460,756,"Ledger","Use the supply calculator.", "#t-calc"],
    [1511,597,"Delivery cart","Review supply runs and deliveries.", "#t-runs"]
  ],{pools:["M1266 434H1539V476H1384V496H1270Z"],glints:[[1331,448,47,32]],reflective:["bronze weights","harbor"],audio:[1341,448]}),
});
export const ROOM_IDS=Object.freeze(Object.keys(ROOMS));
export const roomFor = id => Object.hasOwn(ROOMS,id) ? ROOMS[id] : null;
export function describeRoom(id, base){
  const r=roomFor(id);
  if(!r||r.neutral||base?.id!=="interior:"+id||base.privacy!=="decor-public")return null;
  const allowedEffects=["window",...(r.openings?["precipitation","stars"]:[]),
    ...(r.pools.length?["water"]:[]),...(r.lamps.length?["signs-of-life"]:[]),
    ...(r.foliage.length?["foliage"]:[])];
  const profile={...base,status:"art-preview",logicalSize:[1774,887],assetRef:"plates/"+id+".webp",
    staticFallback:"plates/"+id+"-low.webp",maxIntensity:.55,allowedEffects,
    maskRefs:{hybrid:"registry.mjs#"+id},actionRefs:r.objects.map((_,i)=>id+"/"+i)};
  const mask={role:base.districtId==="sanctum"?"astronomical-brass":"scholarly-gold",
    audioAnchor:r.audio||r.entry,skyPolygon:r.openings,panes:[],windows:[],fogBands:[],smokeVents:[],
    candles:r.lamps.map(([x,y])=>[x,y-5,5]),foliageZones:r.foliage,ripples:r.glints,
    waterZones:r.pools.map(path=>({path})),flows:r.flows,
    signsOfLife:r.lamps.map(([x,y,w,h])=>({kind:"fire-flicker",x,y:y-h*.45,radius:h*1.4,wick:[x,y,w,h]}))};
  return deepFreeze({profile,mask});
}

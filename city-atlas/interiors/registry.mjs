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

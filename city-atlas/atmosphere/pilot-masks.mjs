/* Prometheus Renaissance V4.1 — Pixel-Verified Pilot Scene Architectural Masks
 * Derived directly from logical-space inspection (2896x1448 City, 1774x887 Districts/Exteriors)
 * of the verified runtime plates in city-atlas/ (zero guessed UVs; zero regeneration of Astra's art).
 *
 * Backward-compatible with city-atlas/lantern/masks.mjs: every pilot preserves deeply frozen
 * `panes`, `candles`, `spill`, `ripples`, and `frost`, plus rich composable layers:
 *   - `skyPolygon`: SVG path clipping sky-only tinting & astronomical stars strictly to real sky
 *   - `waterZones`: segmented harbor/river/pool/wet-stone basins for animated reflection ripples
 *   - `foliageZones`: canopy bounds `[x, y, rx, ry, kind]` for breeze shimmer & seasonal tinting
 *   - `fogBands`: depth-aware atmospheric mist bands `[x, y, rx, ry, density]`
 *   - `smokeVents`: deterministic chimney/forge vents `[x, y, radius, riseHeight, tint]`
 *   - `role`: primary lighting color-temperature role from grades.mjs
 */

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export const PILOT_MASKS = deepFreeze({
  // 1. CITY OVERVIEW (2896 x 1448) — preserves exact Astra Hearth balcony anchor [387, 588]
  city: {
    role: "hearth-amber",
    skyPolygon: "M0 0 H2896 V378 L2580 356 L2300 280 L1950 220 L1560 190 L1180 205 L780 185 L420 175 L0 265 Z",
    panes: ["M380 564L386 565V607H380Z M389 565L395 566V610H389Z"],
    windows: [
      // Sanctum copper dome oculus & arcade windows
      "M435 268H452V284H435Z M460 270H476V286H460Z",
      // Acropolis library colonnade warm strip
      "M1525 320H1675V352H1525Z",
      // Foundry Quarter glowing brick arches
      "M1480 915H1565V985H1480Z M1635 905H1740V990H1635Z M1815 918H1910V988H1815Z",
      // Harbor counting-house loggia
      "M2235 450H2355V486H2235Z",
    ],
    candles: [
      [384, 607, 2.2], [412, 715, 2.2], [254, 1075, 6], [638, 1215, 9], [2763, 855, 6],
      [84, 1113, 18], [1514, 970, 3], [1801, 990, 3], [1221, 1007, 3], [2456, 1075, 3],
      [658, 1050, 3], [842, 1015, 3], [1929, 1098, 3], [1976, 1125, 4], [724, 913, 3], [852, 912, 3],
    ],
    spill: ["M373 616L404 617L410 627L371 621Z", 378, 616, 32, 12],
    ripples: [
      [2696, 414, 98, 80], [1230, 1154, 44, 100], [1599, 1187, 45, 105],
      [1348, 1262, 49, 91], [278, 1250, 46, 65], [2708, 671, 79, 93],
    ],
    waterZones: [
      { path: "M740 1070 H2896 V1448 H740 Z", reflectionY: 1085, chop: 0.72 },
      { path: "M820 560 H1250 V1060 H820 Z", reflectionY: 640, chop: 0.45 },
      { path: "M2420 385 H2896 V1070 H2420 Z", reflectionY: 410, chop: 0.8 },
    ],
    foliageZones: [
      [310, 620, 150, 120, "maple"],
      [410, 1030, 195, 145, "garden"],
      [960, 1345, 220, 95, "garden"],
    ],
    fogBands: [
      [1480, 310, 1200, 150, 0.34],
      [2350, 940, 640, 175, 0.44],
      [880, 690, 520, 130, 0.28],
    ],
    smokeVents: [
      [1455, 738, 14, 110, "#d8d4ce"],
      [1495, 748, 12, 95, "#d8d4ce"],
    ],
    frost: "M204 507L288 506L455 554 M368 790L469 802 M725 797L813 762L898 795 M2100 480L2253 422L2354 472",
  },

  // 2. HEARTH DISTRICT (1774 x 887) — preserves exact Astra balcony & rail [770, 282]
  "hearth-district": {
    role: "hearth-amber",
    skyPolygon: "M1280 0 H1774 V115 L1540 80 L1380 45 Z",
    panes: [
      "M749 245L770 248V296H749Z M754 302H770V344H754Z",
      "M774 247H784V263H774Z M774 265H784V283H774Z M774 285H784V296H774Z M774 303H784V344H774Z",
    ],
    rail: [748, 297, 344, 5.1, 1.1, 0.011],
    windows: [
      "M649 435H659V459H649Z M663 435H677V457H663Z M650 461H659V471H650Z",
      "M902 404H913V421H902Z M917 404H934V421H917Z M902 424H913V445H902Z M917 424H934V459H917Z",
      "M921 255H930V284H921Z M933 255H942V284H933Z",
      // Bastion watchtower upper window & bakery arch
      "M272 68H294V96H272Z",
      "M1126 638H1195V702H1126Z",
    ],
    candles: [
      [754, 293, 3.2], [655, 453, 2.7], [847, 425, 5.5], [919, 447, 2.8], [757, 464, 3],
      [976, 625, 6.5], [1170, 678, 9], [553, 292, 4], [556, 113, 3], [270, 218, 5.2],
    ],
    spill: ["M755 510L787 512L804 533L852 551L855 565L745 564L716 554L751 533Z", 764, 521, 99, 48],
    ripples: [[781, 533, 75, 34], [824, 566, 92, 14], [1088, 796, 129, 50], [956, 765, 73, 43]],
    waterZones: [
      { path: "M705 512 H875 V580 H705 Z", reflectionY: 525, chop: 0.25, wetOnly: true },
      { path: "M1380 735 H1465 V815 H1380 Z", reflectionY: 750, chop: 0.35 },
    ],
    foliageZones: [
      [590, 360, 145, 95, "maple"],
      [625, 520, 115, 72, "garden"],
      [1235, 250, 210, 95, "garden"],
      [1650, 740, 125, 130, "citrus"],
    ],
    fogBands: [
      [1520, 145, 280, 90, 0.3],
      [840, 210, 420, 95, 0.22],
    ],
    smokeVents: [[626, 108, 12, 92, "#ebe5dc"]],
    frost: "M676 163L743 158L945 185L1039 219 M765 650L1173 505L1427 617 M403 309L612 367 M640 591L833 572",
  },

  // 3. HEARTH EXTERIOR (1774 x 887) — JOINT FLAGSHIP LIVING HEARTH
  hearth: {
    role: "hearth-amber",
    skyPolygon: "M960 0 H1774 V168 L1560 115 L1250 52 L980 6 Z",
    panes: [
      "M845 90L896 97V303L867 303L868 248L846 231Z",
      "M905 104L921 100V144L905 147Z M924 100L943 96V142L924 144Z M905 151L921 149V193L905 192Z M924 148L943 145V195L924 193Z M905 199L921 201V259L905 262Z M924 201L943 202V257L924 260Z M905 265L921 263V307L905 306Z M924 263L943 261V309L924 307Z",
    ],
    rail: [841, 185, 305, 17.5, 3, 0.094],
    windows: [
      "M576 483L604 501V535H570V504Z M620 439H656V482H620Z M620 487H656V535H620Z M570 541H606V570H570Z M621 541H656V564H621Z",
      "M1271 447H1291V491H1271Z M1302 447H1332V492H1302Z M1271 495H1291V541H1271Z M1302 496H1332V542H1302Z M1302 546H1332V591H1302Z",
      "M1283 142L1296 144V179L1283 178Z M1304 145L1325 148V184L1304 182Z M1304 187L1325 189V226L1304 223Z M1304 229L1325 231V262L1304 258Z",
      // Open arched Hearth doorway interior cavity (strictly inside jamb & open wooden door leaf)
      "M855 440 Q895 402 934 442 V728 H855 Z",
    ],
    candles: [
      [883, 183, 5], [625, 503, 4.7], [1135, 476, 11], [886, 584, 11.5], [1311, 583, 4], [940, 551, 3.2],
    ],
    spill: ["M842 725L943 722L943 745L1024 763L1058 776L1176 875L1180 887H880L839 775Z", 899, 758, 214, 148],
    ripples: [[925, 772, 124, 38], [1019, 813, 171, 74], [1170, 820, 94, 67]],
    waterZones: [
      { path: "M418 818 H545 V887 H418 Z", reflectionY: 830, chop: 0.42 },
      { path: "M780 742 H1290 V887 H780 Z", reflectionY: 755, chop: 0.22, wetOnly: true },
    ],
    foliageZones: [
      [350, 315, 290, 165, "maple"],
      [410, 635, 210, 95, "garden"],
      [660, 105, 115, 95, "ivy"],
      [1175, 275, 130, 115, "wisteria"],
      [1650, 190, 120, 90, "cypress"],
    ],
    fogBands: [[1610, 180, 210, 75, 0.28]],
    smokeVents: [[1396, 22, 14, 68, "#f0e7db"]],
    frost: "M595 619L688 618 M732 321L1133 340 M830 765L1041 756 M1134 797L1205 794 M1241 610L1373 606 M488 0L1235 66 M1245 45L1565 112",
  },

  // 4. SANCTUM DISTRICT (1774 x 887)
  sanctum: {
    role: "astronomical-brass",
    skyPolygon: "M0 0 H1774 V165 L1460 118 L1190 92 L910 86 L620 75 L465 40 L290 20 L0 85 Z",
    panes: ["M326 364H368V476H326Z", "M432 356H472V454H432Z"],
    windows: [
      "M326 245H362V292H326Z M432 246H466V294H432Z M235 375H264V442H235Z",
      "M1182 260H1262V396H1182Z",
      "M1402 685H1468V765H1402Z",
    ],
    candles: [
      [348, 412, 6.2], [452, 405, 5.5], [1222, 336, 7], [652, 466, 4.5], [1432, 725, 5],
    ],
    spill: ["M308 475L388 475L405 520L292 520Z", 348, 494, 68, 32],
    ripples: [[1395, 468, 175, 42], [1510, 480, 140, 35]],
    waterZones: [{ path: "M1315 446 H1625 V512 H1315 Z", reflectionY: 454, chop: 0.3 }],
    foliageZones: [
      [140, 310, 140, 210, "olive"],
      [690, 260, 180, 125, "cypress"],
      [1010, 330, 115, 110, "olive"],
    ],
    fogBands: [
      [1520, 250, 290, 95, 0.36],
      [810, 130, 380, 68, 0.2],
    ],
    smokeVents: [[1690, 560, 10, 75, "#e8e2d8"]],
    frost: "M240 165L515 168 M585 288L895 292 M1095 162L1345 164 M1330 510L1630 512",
  },

  // 5. OBSERVATORY EXTERIOR (1774 x 887) — High-altitude clarity & astronomical lighting
  observatory: {
    role: "astronomical-brass",
    skyPolygon: "M1085 0 H1774 V335 L1540 250 L1340 185 L1175 110 Z M280 0 H540 L450 115 L320 90 Z",
    panes: [
      "M698 518H724V785H698Z",
      "M624 446 Q702 400 780 446 V506 H624 Z",
    ],
    windows: [
      "M954 472 Q1004 432 1054 472 V698 H954 Z",
      "M1134 508 Q1158 486 1182 508 V684 H1134 Z",
      "M442 504 Q470 478 498 504 V668 H442 Z",
      "M710 256 Q742 234 774 256 V308 H710 Z",
      "M946 268 Q972 250 998 268 V318 H946 Z",
    ],
    candles: [
      [712, 665, 8.5], [702, 468, 6.2], [998, 590, 10], [1156, 595, 5.5], [742, 282, 4.8], [972, 294, 4.2],
    ],
    spill: ["M615 792L815 792L885 885H545Z", 712, 832, 165, 62],
    ripples: [[680, 825, 180, 48], [990, 835, 155, 42]],
    waterZones: [{ path: "M535 795 H1145 V887 H535 Z", reflectionY: 805, chop: 0.18, wetOnly: true }],
    foliageZones: [
      [180, 260, 180, 250, "olive"],
      [690, 360, 290, 72, "wisteria"],
      [1355, 290, 75, 145, "cypress"],
      [1520, 360, 120, 130, "cypress"],
    ],
    fogBands: [[1545, 345, 260, 95, 0.34]],
    smokeVents: [],
    frost: "M475 150L1060 155 M560 325L1140 345 M1260 445L1755 545 M340 795L1140 798",
  },

  // 6. HARBOR DISTRICT (1774 x 887) — Water, reflections, fog & distant illumination
  harbor: {
    role: "harbor-beacon",
    skyPolygon: "M0 0 H1774 V265 L1620 240 L1410 218 L1130 225 L920 135 L680 75 L350 95 L0 120 Z",
    panes: ["M1714 166H1742V208H1714Z", "M1066 135H1112V192H1066Z"],
    windows: [
      "M512 192H556V268H512Z M588 192H634V268H588Z M658 194H702V268H658Z",
      "M110 578H168V664H110Z M280 520H342V604H280Z",
      "M1600 282H1675V324H1600Z",
    ],
    candles: [
      [1728, 186, 11], [1088, 165, 6.5], [1632, 304, 5.5], [138, 622, 8.5],
      [310, 560, 7.5], [534, 232, 5.2], [610, 232, 5.2], [1485, 452, 4.5],
    ],
    spill: ["M1660 348H1774V625H1630Z", 1712, 468, 95, 145],
    ripples: [
      [1710, 395, 115, 220], [1630, 515, 165, 260], [1390, 540, 240, 170],
      [1130, 580, 195, 160], [1510, 730, 210, 130],
    ],
    waterZones: [
      { path: "M730 335 H1774 V887 H1030 L1020 710 L730 690 Z", reflectionY: 348, chop: 0.85 },
    ],
    foliageZones: [
      [360, 225, 110, 115, "cypress"],
      [755, 210, 125, 110, "olive"],
    ],
    fogBands: [
      [1260, 320, 540, 105, 0.52],
      [1640, 345, 240, 95, 0.45],
    ],
    smokeVents: [],
    frost: "M12 475L545 452 M485 110L742 128 M1045 122L1135 125 M1695 162L1762 162",
  },

  // 7. ODYSSEY EXTERIOR (1774 x 887) — Harbor flagship, lanterns & waves
  odyssey: {
    role: "harbor-beacon",
    skyPolygon: "M1430 0 H1774 V445 L1555 435 L1460 325 Z M750 185 H1080 V340 H750 Z",
    panes: ["M1536 226H1564V286H1536Z", "M1248 250H1292V302H1248Z"],
    windows: [
      "M1442 232H1474V322H1442Z M1480 238H1514V322H1480Z",
      "M1640 412H1705V462H1640Z",
      "M1708 232H1734V272H1708Z",
    ],
    candles: [
      [1550, 256, 9.5], [1270, 276, 8], [1720, 252, 8.5], [1668, 438, 6.2],
      [1126, 466, 3.2], [1222, 466, 3.2], [1304, 468, 3.2], [1366, 468, 3.2],
    ],
    spill: ["M1510 492H1774V850H1460Z", 1645, 650, 145, 195],
    ripples: [[1640, 505, 185, 225], [1565, 675, 195, 165], [1490, 560, 110, 140]],
    waterZones: [{ path: "M1425 480 H1774 V887 H1410 Z", reflectionY: 490, chop: 0.9 }],
    foliageZones: [],
    fogBands: [[1580, 455, 240, 88, 0.44]],
    smokeVents: [],
    frost: "M15 165L695 288 M815 415L1010 418 M1580 402L1720 405",
  },

  // 8. FOUNDRY QUARTER (1774 x 887) — Industrial lighting, furnace warmth & chimney smoke
  "foundry-quarter": {
    role: "furnace-ember",
    skyPolygon: "M0 0 H1774 V145 L1460 65 L1120 80 L760 55 L420 75 L0 95 Z",
    panes: ["M504 474H582V538H504Z", "M108 510H152V598H108Z"],
    windows: [
      "M558 402H598V450H558Z M836 322H876V366H836Z M1314 348H1356V392H1314Z",
      "M1462 96H1586V194H1462Z",
      "M100 264H142V348H100Z",
    ],
    candles: [
      [542, 505, 14], [578, 422, 6.5], [855, 342, 6], [1330, 368, 6.5],
      [1158, 444, 5.2], [128, 554, 7.5], [1520, 138, 7],
    ],
    spill: ["M475 530H685V618H455Z", 558, 570, 125, 52],
    ripples: [[1345, 728, 195, 135], [1035, 745, 215, 120], [1565, 738, 165, 125]],
    waterZones: [{ path: "M585 705 H1774 V887 H585 Z", reflectionY: 718, chop: 0.62 }],
    foliageZones: [
      [875, 105, 220, 80, "olive"],
      [35, 420, 62, 115, "wisteria"],
    ],
    fogBands: [
      [780, 115, 340, 82, 0.36],
      [1180, 745, 520, 90, 0.28],
    ],
    smokeVents: [
      [440, 108, 18, 130, "#d9cfc6"],
      [532, 102, 22, 145, "#d9cfc6"],
      [612, 118, 16, 120, "#d9cfc6"],
    ],
    frost: "M355 245L1475 240 M15 162L218 228 M1245 78L1550 18",
  },

  // 9. FOUNDRY EXTERIOR (1774 x 887) — Covered brick-arch shipyard & canal shimmer
  foundry: {
    role: "furnace-ember",
    skyPolygon: "M0 0 H1 V1 H0 Z", // Covered shipyard drydock: zero artificial sky tint
    panes: ["M164 176H206V254H164Z", "M1240 248H1282V312H1240Z"],
    windows: ["M46 392H106V476H46Z", "M1336 395H1396V476H1336Z"],
    candles: [[184, 216, 12], [1260, 278, 9.5], [76, 434, 8.5], [1366, 435, 5.5]],
    spill: ["M115 245H285V455H115Z", 195, 335, 105, 115],
    ripples: [[290, 805, 275, 70], [1425, 815, 265, 65]],
    waterZones: [
      { path: "M0 778 H640 V887 H0 Z", reflectionY: 790, chop: 0.55 },
      { path: "M1165 796 H1774 V887 H1165 Z", reflectionY: 808, chop: 0.55 },
    ],
    foliageZones: [],
    fogBands: [[880, 195, 420, 125, 0.22]],
    smokeVents: [[76, 410, 14, 115, "#e6cbb0"]],
    frost: "M665 655L1095 655 M20 755L615 758 M1185 768L1750 772",
  },

  // 10. ACROPOLIS DISTRICT (1774 x 887) — Library temple, amphitheater & cascading waterwheel
  acropolis: {
    role: "scholarly-gold",
    skyPolygon: "M0 0 H1774 V145 L1460 102 L1190 92 L980 28 L660 45 L320 68 L0 58 Z",
    panes: ["M1018 195H1074V342H1018Z", "M715 192H975V320H715Z"],
    windows: [
      "M1105 198H1185V325H1105Z",
      "M148 268H495V342H148Z",
      "M1035 588H1545V712H1035Z",
      "M598 638H656V748H598Z",
    ],
    candles: [
      [1046, 265, 9], [845, 262, 8], [1142, 262, 6.5], [312, 305, 6], [1268, 650, 7.5], [625, 695, 5],
    ],
    spill: ["M855 342H1185V452H820Z", 1025, 392, 195, 62],
    ripples: [[1645, 405, 115, 125], [1585, 465, 85, 78]],
    waterZones: [{ path: "M1560 352 H1735 V538 H1560 Z", reflectionY: 365, chop: 0.92 }],
    foliageZones: [
      [910, 325, 95, 62, "olive"],
      [1275, 320, 95, 65, "olive"],
      [1520, 195, 145, 72, "cypress"],
      [110, 560, 125, 165, "garden"],
    ],
    fogBands: [
      [1390, 125, 340, 72, 0.3],
      [1645, 475, 125, 68, 0.36],
    ],
    smokeVents: [],
    frost: "M775 110L1255 112 M1385 225L1655 228 M845 552L1590 482 M65 215L535 235",
  },

  // 11. ATHENAEUM EXTERIOR (1774 x 887) — Scholarly portico & inviting golden interior
  athenaeum: {
    role: "scholarly-gold",
    skyPolygon: "M0 0 H155 V382 L88 375 L0 365 Z",
    panes: [
      "M996 258H1068V692H996Z",
      "M552 195H622V565H552Z",
      "M1502 115H1635V658H1502Z",
    ],
    windows: [
      "M345 225H405V622H345Z",
      "M565 78H625V165H565Z",
      "M1512 4H1622V92H1512Z",
    ],
    candles: [
      [1032, 545, 12.5], [1042, 368, 9], [576, 422, 9.5], [1562, 355, 10],
      [374, 435, 7], [595, 120, 5.5], [1566, 48, 6.2],
    ],
    spill: ["M845 692H1225L1295 820H765Z", 1032, 745, 225, 72],
    ripples: [[1025, 755, 225, 68], [585, 765, 145, 52]],
    waterZones: [{ path: "M420 715 H1480 V887 H420 Z", reflectionY: 728, chop: 0.16, wetOnly: true }],
    foliageZones: [
      [512, 505, 85, 85, "olive"],
      [1465, 488, 95, 95, "olive"],
      [165, 535, 52, 58, "olive"],
    ],
    fogBands: [[72, 235, 110, 120, 0.25]],
    smokeVents: [],
    frost: "M120 705L1680 712 M110 778L1705 782 M100 845L1720 848",
  },
});

export const PILOT_IDS = Object.freeze(Object.keys(PILOT_MASKS));

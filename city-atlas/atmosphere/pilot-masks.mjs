/* Prometheus Renaissance V4.1 — Pixel-Verified Scene Architectural Masks (20 Bespoke + 42-Destination Universal Baseline)
 * Derived directly from logical-space inspection (2896x1448 City, 1774x887 Districts & Exteriors)
 * of the verified runtime plates in city-atlas/ (zero guessed UVs; zero regeneration of Astra's art).
 *
 * Wave 2 expands bespoke pixel-verified coverage to:
 *   - 1 City Overview (`city`)
 *   - All 9 Districts (`hearth-district`, `sanctum`, `harbor`, `foundry-quarter`, `acropolis`,
 *                      `civic-forum`, `agora`, `old-town`, `theatre`)
 *   - 10 Contrasting Exteriors (`hearth`, `observatory`, `odyssey`, `foundry`, `athenaeum`,
 *                               `kairos`, `elysium`, `mythos`, `kin`, `bastion`)
 *   - Plus `deriveBaselineMask(profile)` universal atmospheric fallback for the remaining
 *     non-private active exteriors (keeping `titan`, `midas`, `continuity` strictly neutral).
 *
 * Backward-compatible with city-atlas/lantern/masks.mjs: every pilot preserves deeply frozen
 * `panes`, `candles`, `spill`, `ripples`, and `frost`, plus composable V4.1 layers:
 *   - `depthPlanes`: { horizonY, midgroundY, aerialStrength, sunAzimuthDeg } for three-plane atmospheric depth
 *   - `signsOfLife`: bounded deterministic living-world actors (V4.1 §4.1: <= 4 low / <= 12 high, 0 in Work/reduced-motion)
 *   - `audioAnchor`: [x, y] logical coordinate for camera-coupled spatial stereo panning & distance filtering
 *   - `skyPolygon`, `waterZones`, `foliageZones`, `fogBands`, `smokeVents`, `role`
 */

import {
  RECONCILED_EXTERIOR_MASKS as RAW_RECONCILED_EXTERIOR_MASKS,
  REMASTER_MANIFEST_PIN,
  REMASTER_PROVENANCE as RAW_REMASTER_PROVENANCE,
} from "./scene-masks-51.mjs";

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export { REMASTER_MANIFEST_PIN };
export const REMASTER_PROVENANCE = deepFreeze(RAW_REMASTER_PROVENANCE);
export const RECONCILED_EXTERIOR_MASKS = deepFreeze(RAW_RECONCILED_EXTERIOR_MASKS);

export const PILOT_MASKS = deepFreeze({
  // 1. CITY OVERVIEW (2896 x 1448) — preserves exact Astra Hearth balcony anchor [387, 588]
  city: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 360, midgroundY: 820, aerialStrength: 0.44, sunAzimuthDeg: 76 },
    audioAnchor: [1448, 760],
    skyPolygon: "M0 0 H2896 V378 L2580 356 L2300 280 L1950 220 L1560 190 L1180 205 L780 185 L420 175 L0 265 Z",
    panes: ["M380 564L386 565V607H380Z M389 565L395 566V610H389Z"],
    windows: [
      "M435 268H452V284H435Z M460 270H476V286H460Z",
      "M1525 320H1675V352H1525Z",
      "M1480 915H1565V985H1480Z M1635 905H1740V990H1635Z M1815 918H1910V988H1815Z",
      "M2235 450H2355V486H2235Z",
    ],
    candles: [
      [384, 607, 2.2], [412, 715, 2.2], [254, 1075, 6], [638, 1215, 9], [2763, 855, 6],
      [84, 1113, 18], [1514, 970, 3], [1801, 990, 3], [1221, 1007, 3], [2456, 1075, 3],
      [658, 1050, 3], [842, 1015, 3], [1929, 1098, 3], [1976, 1125, 4], [724, 913, 3], [852, 912, 3],
    ],
    spill: ["M373 616L404 617L410 627L371 621Z", 378, 616, 32, 12],
    // Atlas city.jpg, source 2896 × 1448. Separate channels leave dry gaps
    // at the bridge piers, quays, moored hulls, center seal and lighthouse.
    ripples: [
      [2696, 416, 90, 90], [2700, 675, 49, 92], [2688, 866, 36, 98],
      [1116, 818, 24, 57], [1007, 948, 15, 50], [808, 1190, 24, 45],
      [1114, 1170, 37, 96], [1220, 1195, 31, 92], [1350, 1274, 52, 78],
      [1591, 1170, 44, 165], [1848, 1280, 33, 80], [2108, 1300, 65, 94],
      [2418, 1068, 38, 59], [2846, 764, 36, 175],
    ],
    waterZones: [
      { path: "M910 651 L931 602 L962 604 L955 655 L1023 678 L922 678 Z M1002 809 L1119 812 L1177 831 L1178 864 L1000 855 Z M1000 951 L1053 949 L1053 1004 L995 1019 Z M1072 941 L1150 937 L1153 1008 L1071 1005 Z", chop: .32 },
      { path: "M2615 411 L2896 411 V516 L2810 508 L2815 463 L2590 461 Z M2620 462 L2770 462 L2786 496 L2673 504 Z M2705 643 L2782 620 L2777 679 L2726 676 L2682 699 L2679 787 L2656 788 L2643 706 Z M2810 747 H2896 V1000 L2810 1014 Z M2611 858 L2717 843 L2712 974 L2637 973 Z", chop: .65 },
      { path: "M768 1179 L813 1160 L830 1189 L864 1195 L828 1245 L768 1210 Z M977 1156 L1024 1147 L1054 1169 L1103 1174 L1160 1132 L1296 1151 L1305 1191 L1282 1244 L1427 1275 L1470 1231 L1450 1171 L1680 1164 L1711 1240 L1710 1284 L1896 1285 L1926 1215 L1960 1256 L2008 1301 L2150 1298 L2138 1408 L1520 1448 L1520 1362 L1126 1362 L1038 1303 L960 1280 Z M2389 999 L2451 985 L2472 1093 L2418 1130 L2373 1112 Z", chop: .62 },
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
      [1382, 788, 14, 110, "#d8d4ce"],
      [1425, 782, 12, 95, "#d8d4ce"],
    ],
    signsOfLife: [
      { kind: "fire-flicker", x: 96, y: 1107, radius: 72, wick: [95, 1130, 73, 99], tint: "#ff9f39" },
      { kind: "lighthouse-beam", x: 2763, y: 855, range: 360, spreadDeg: 18, speed: 0.42 },
      { kind: "distant-birds", x: 1840, y: 215, span: 480, count: 4 },
      { kind: "meteor-glint", x: 1220, y: 120, span: 540 },
    ],
    frost: "M204 507L288 506L455 554 M368 790L469 802 M725 797L813 762L898 795 M2100 480L2253 422L2354 472",
  },

  // 2. HEARTH DISTRICT (1774 x 887) — preserves exact Astra balcony & rail [770, 282]
  "hearth-district": {
    role: "hearth-amber",
    depthPlanes: { horizonY: 145, midgroundY: 440, aerialStrength: 0.3, sunAzimuthDeg: 255 },
    audioAnchor: [780, 410],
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
    signsOfLife: [
      { kind: "fire-flicker", x: 1170, y: 678, radius: 48, tint: "#ffb862" },
      { kind: "distant-birds", x: 1520, y: 65, span: 240, count: 3 },
    ],
    frost: "M676 163L743 158L945 185L1039 219 M765 650L1173 505L1427 617 M403 309L612 367 M640 591L833 572",
  },

  // 3. HEARTH EXTERIOR (1774 x 887) — JOINT FLAGSHIP LIVING HEARTH
  hearth: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 168, midgroundY: 490, aerialStrength: 0.22, sunAzimuthDeg: 248 },
    audioAnchor: [895, 565],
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
    signsOfLife: [
      { kind: "fire-flicker", x: 892, y: 590, radius: 74, tint: "#ffae54" },
      { kind: "fire-flicker", x: 1135, y: 476, radius: 42, tint: "#ffd28a" },
      { kind: "distant-birds", x: 1480, y: 62, span: 230, count: 2 },
    ],
    frost: "M595 619L688 618 M732 321L1133 340 M830 765L1041 756 M1134 797L1205 794 M1241 610L1373 606 M488 0L1235 66 M1245 45L1565 112",
  },

  // 4. SANCTUM DISTRICT (1774 x 887)
  sanctum: {
    role: "astronomical-brass",
    depthPlanes: { horizonY: 165, midgroundY: 460, aerialStrength: 0.36, sunAzimuthDeg: 80 },
    audioAnchor: [1420, 470],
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
    signsOfLife: [
      { kind: "distant-birds", x: 1080, y: 74, span: 360, count: 3 },
      { kind: "meteor-glint", x: 940, y: 52, span: 420 },
    ],
    frost: "M240 165L515 168 M585 288L895 292 M1095 162L1345 164 M1330 510L1630 512",
  },

  // 5. OBSERVATORY EXTERIOR (1774 x 887)
  observatory: {
    role: "astronomical-brass",
    depthPlanes: { horizonY: 295, midgroundY: 560, aerialStrength: 0.34, sunAzimuthDeg: 78 },
    audioAnchor: [860, 520],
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
    signsOfLife: [
      { kind: "meteor-glint", x: 1460, y: 112, span: 280 },
      { kind: "distant-birds", x: 1480, y: 145, span: 220, count: 2 },
    ],
    frost: "M475 150L1060 155 M560 325L1140 345 M1260 445L1755 545 M340 795L1140 798",
  },

  // 6. HARBOR DISTRICT (1774 x 887)
  harbor: {
    role: "harbor-beacon",
    depthPlanes: { horizonY: 255, midgroundY: 515, aerialStrength: 0.42, sunAzimuthDeg: 70 },
    audioAnchor: [1320, 560],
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
    signsOfLife: [
      { kind: "lighthouse-beam", x: 1728, y: 186, range: 520, spreadDeg: 16, speed: 0.48 },
      { kind: "distant-birds", x: 1220, y: 130, span: 360, count: 4 },
    ],
    frost: "M12 475L545 452 M485 110L742 128 M1045 122L1135 125 M1695 162L1762 162",
  },

  // 7. ODYSSEY EXTERIOR (1774 x 887)
  odyssey: {
    role: "harbor-beacon",
    depthPlanes: { horizonY: 435, midgroundY: 615, aerialStrength: 0.36, sunAzimuthDeg: 74 },
    audioAnchor: [1540, 580],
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
    signsOfLife: [
      { kind: "lighthouse-beam", x: 1720, y: 252, range: 340, spreadDeg: 18, speed: 0.52 },
      { kind: "distant-birds", x: 1580, y: 155, span: 190, count: 3 },
    ],
    frost: "M15 165L695 288 M815 415L1010 418 M1580 402L1720 405",
  },

  // 8. FOUNDRY QUARTER (1774 x 887)
  "foundry-quarter": {
    role: "furnace-ember",
    depthPlanes: { horizonY: 140, midgroundY: 485, aerialStrength: 0.34, sunAzimuthDeg: 250 },
    audioAnchor: [640, 540],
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
    signsOfLife: [
      { kind: "fire-flicker", x: 542, y: 505, radius: 92, tint: "#ff8c38" },
      { kind: "ember-drift", x: 542, y: 495, spread: 85, rise: 145, count: 6 },
      { kind: "ember-drift", x: 532, y: 102, spread: 45, rise: 85, count: 4 },
    ],
    frost: "M355 245L1475 240 M15 162L218 228 M1245 78L1550 18",
  },

  // 9. FOUNDRY EXTERIOR (1774 x 887)
  foundry: {
    role: "furnace-ember",
    depthPlanes: { horizonY: 165, midgroundY: 505, aerialStrength: 0.16, sunAzimuthDeg: 265 },
    audioAnchor: [290, 480],
    skyPolygon: "M0 0 H1 V1 H0 Z",
    panes: ["M164 176H206V254H164Z", "M1240 248H1282V312H1240Z"],
    windows: ["M46 392H106V476H46Z", "M1336 395H1396V476H1336Z"],
    // Hand-checked against the painting (Dec 18): the old first candle crossed the lantern frame; 1366,435 lit nothing.
    candles: [[188, 214, 7], [17, 319, 5], [73, 424, 5], [1258, 274, 6], [1336, 375, 5]],
    spill: ["M115 245H285V455H115Z", 195, 335, 105, 115],
    ripples: [[290, 805, 275, 70], [1425, 815, 265, 65]],
    waterZones: [
      { path: "M0 778 H640 V887 H0 Z", reflectionY: 790, chop: 0.55 },
      { path: "M1165 796 H1774 V887 H1165 Z", reflectionY: 808, chop: 0.55 },
    ],
    foliageZones: [],
    fogBands: [[880, 195, 420, 125, 0.22]],
    smokeVents: [[76, 410, 14, 115, "#e6cbb0"]],
    signsOfLife: [
      { kind: "fire-flicker", x: 188, y: 214, radius: 68, tint: "#ff9242" },
      { kind: "ember-drift", x: 76, y: 425, spread: 58, rise: 120, count: 5 },
    ],
    frost: "M665 655L1095 655 M20 755L615 758 M1185 768L1750 772",
  },

  // 10. ACROPOLIS DISTRICT (1774 x 887)
  acropolis: {
    role: "scholarly-gold",
    depthPlanes: { horizonY: 145, midgroundY: 465, aerialStrength: 0.34, sunAzimuthDeg: 245 },
    audioAnchor: [1580, 440],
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
    signsOfLife: [
      { kind: "waterfall-spray", x: 1645, y: 440, rx: 78, ry: 72 },
      { kind: "distant-birds", x: 1280, y: 68, span: 280, count: 3 },
    ],
    frost: "M775 110L1255 112 M1385 225L1655 228 M845 552L1590 482 M65 215L535 235",
  },

  // 11. ATHENAEUM EXTERIOR (1774 x 887)
  athenaeum: {
    role: "scholarly-gold",
    depthPlanes: { horizonY: 365, midgroundY: 660, aerialStrength: 0.18, sunAzimuthDeg: 260 },
    audioAnchor: [1032, 545],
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
    signsOfLife: [
      { kind: "fire-flicker", x: 1032, y: 545, radius: 72, tint: "#ffd68a" },
    ],
    frost: "M120 705L1680 712 M110 778L1705 782 M100 845L1720 848",
  },

  // --- WAVE 2 PIXEL-VERIFIED EXPANSION (4 REMAINING DISTRICTS + 5 CONTRASTING EXTERIORS) ---

  // 12. CIVIC FORUM DISTRICT (1774 x 887) — Grand pedimented hall, campanile & eastern sunset sea
  "civic-forum": {
    role: "scholarly-gold",
    depthPlanes: { horizonY: 205, midgroundY: 465, aerialStrength: 0.42, sunAzimuthDeg: 78 },
    audioAnchor: [712, 585],
    skyPolygon: "M540 0 H1774 V210 L1460 198 L1255 190 L1220 25 L1170 25 L1140 165 L1020 120 L820 82 L650 85 Z",
    panes: [
      "M808 266 H864 V390 H808 Z",
      "M1170 385 Q1195 362 1220 385 V470 H1170 Z",
    ],
    windows: [
      "M168 375 H228 V452 H168 Z M245 375 H302 V452 H245 Z M314 378 H366 V452 H314 Z",
      "M1182 105 H1212 V152 H1182 Z M1182 192 H1212 V242 H1182 Z",
      "M1402 642 Q1442 608 1482 642 V755 H1402 Z",
      "M1215 805 H1245 V865 H1215 Z",
    ],
    candles: [
      [1158, 435, 5.5], [1232, 438, 5.5], [1195, 412, 7.5],
      [835, 345, 8.5], [765, 365, 5], [910, 365, 5],
      [1442, 675, 8], [1382, 725, 6], [1225, 835, 7.5],
    ],
    spill: ["M1145 470 H1250 L1278 528 H1120 Z", 1196, 495, 75, 32],
    ripples: [[712, 595, 110, 26], [1590, 255, 165, 45], [560, 640, 145, 48]],
    waterZones: [
      { path: "M598 565 H825 V628 H598 Z", reflectionY: 582, chop: 0.55 },
      { path: "M1245 205 H1774 V330 H1245 Z", reflectionY: 215, chop: 0.72 },
      { path: "M350 515 H1080 V740 H350 Z", reflectionY: 540, chop: 0.22, wetOnly: true },
    ],
    foliageZones: [
      [1150, 680, 165, 115, "olive"],
      [960, 775, 145, 95, "wisteria"],
      [1415, 295, 75, 145, "cypress"],
      [1300, 315, 65, 125, "cypress"],
      [185, 105, 175, 85, "cypress"],
    ],
    fogBands: [
      [490, 115, 380, 65, 0.36],
      [1520, 235, 290, 58, 0.34],
    ],
    smokeVents: [],
    signsOfLife: [
      { kind: "waterfall-spray", x: 712, y: 558, rx: 46, ry: 28 },
      { kind: "distant-birds", x: 1440, y: 96, span: 290, count: 4 },
    ],
    frost: "M605 168 L825 98 L1045 170 M15 198 L415 268 M480 495 L985 498 M102 820 L745 705",
  },

  // 13. AGORA DISTRICT (1774 x 887) — Clock tower, speaker's portico & sunlit saffron market awnings
  agora: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 130, midgroundY: 365, aerialStrength: 0.28, sunAzimuthDeg: 245 },
    audioAnchor: [960, 540],
    skyPolygon: "M0 0 H150 V72 L85 45 L0 28 Z",
    panes: [
      "M242 118 H346 V178 H242 Z",
      "M485 385 Q535 352 585 385 V575 H485 Z",
      "M598 388 Q642 356 686 388 V565 H598 Z",
    ],
    windows: [
      "M780 175 H982 V298 H780 Z",
      "M1065 218 H1155 V278 H1065 Z",
      "M1325 568 H1445 V642 H1325 Z M1530 568 H1645 V638 H1530 Z",
    ],
    candles: [
      [418, 452, 6.5], [482, 462, 7.5], [305, 275, 9], [898, 265, 7],
      [1385, 595, 8.5], [1560, 585, 8], [255, 488, 5.5],
    ],
    spill: ["M465 572 H715 L745 640 H445 Z", 585, 602, 130, 38],
    ripples: [[48, 465, 52, 75], [685, 695, 195, 78]],
    waterZones: [
      { path: "M0 365 H112 V585 H0 Z", reflectionY: 400, chop: 0.55 },
      { path: "M420 585 H1080 V845 H420 Z", reflectionY: 615, chop: 0.18, wetOnly: true },
    ],
    foliageZones: [
      [1380, 125, 360, 125, "olive"],
      [505, 175, 145, 95, "wisteria"],
      [185, 385, 65, 120, "wisteria"],
    ],
    fogBands: [
      [210, 85, 240, 55, 0.24],
      [890, 110, 310, 58, 0.22],
    ],
    smokeVents: [],
    signsOfLife: [
      { kind: "distant-birds", x: 560, y: 155, span: 260, count: 4 },
      { kind: "fire-flicker", x: 1385, y: 595, radius: 54, tint: "#ffd07a" },
    ],
    frost: "M150 96 L385 96 M405 322 L755 362 M1105 452 L1745 415 M25 655 L825 845",
  },

  // 14. OLD TOWN DISTRICT (1774 x 887) — Tree-of-life terracotta Kin facade, painter arcade & thermal bathhouse
  "old-town": {
    role: "hearth-amber",
    depthPlanes: { horizonY: 190, midgroundY: 455, aerialStrength: 0.34, sunAzimuthDeg: 72 },
    audioAnchor: [1560, 640],
    skyPolygon: "M1380 0 H1774 V192 L1620 175 L1510 105 L1420 45 Z",
    panes: [
      "M982 108 H1135 V208 H982 Z",
      "M1022 292 H1108 V402 H1022 Z",
    ],
    windows: [
      "M704 318 H760 V406 H704 Z",
      "M112 58 H198 V182 H112 Z",
    ],
    candles: [
      [1032, 168, 7.5], [1108, 175, 6.5], [998, 330, 5.5],
      [428, 558, 9.0], [712, 712, 9.5], [478, 325, 8.5], [732, 345, 6], [1460, 520, 8.5],
    ],
    spill: ["M1005 402 H1125 L1155 478 H980 Z", 1065, 435, 78, 38],
    ripples: [[1560, 650, 165, 42], [1645, 265, 115, 55], [915, 720, 125, 68]],
    waterZones: [
      { path: "M1395 595 H1774 V718 H1395 Z", reflectionY: 615, chop: 0.42 },
      { path: "M1495 198 H1774 V385 H1495 Z", reflectionY: 215, chop: 0.72 },
      { path: "M760 560 H1120 V887 H760 Z", reflectionY: 600, chop: 0.2, wetOnly: true },
    ],
    foliageZones: [
      [600, 165, 195, 115, "wisteria"],
      [105, 580, 115, 225, "garden"],
      [835, 345, 85, 95, "citrus"],
      [1280, 475, 155, 85, "ivy"],
    ],
    fogBands: [
      [1580, 608, 155, 42, 0.48],
      [1610, 210, 165, 55, 0.28],
    ],
    smokeVents: [
      [1545, 628, 26, 75, "#eef4f6"],
      [1655, 618, 22, 68, "#eef4f6"],
      [712, 705, 8, 52, "#f2d6b3"],
    ],
    signsOfLife: [
      { kind: "fire-flicker", x: 712, y: 712, radius: 52, tint: "#ffb860" },
      { kind: "distant-birds", x: 1620, y: 88, span: 190, count: 3 },
    ],
    frost: "M18 258 L615 475 M905 42 L1235 95 M1335 322 L1685 325 M920 715 L1715 865",
  },

  // 15. THEATRE DISTRICT (1774 x 887) — Proscenium fire braziers, Venetian canal & harpsichord gallery
  theatre: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 160, midgroundY: 460, aerialStrength: 0.26, sunAzimuthDeg: 290 },
    audioAnchor: [1420, 520],
    skyPolygon: "M1515 0 H1645 V55 H1515 Z",
    panes: [
      "M742 308 H885 V458 H742 Z",
      "M1135 322 H1225 V452 H1135 Z M1242 325 H1322 V448 H1242 Z",
      "M1355 142 H1585 V208 H1355 Z",
    ],
    windows: [
      "M145 145 H335 V248 H145 Z",
      "M552 108 H725 V215 H552 Z",
      "M118 588 H152 V638 H118 Z",
    ],
    candles: [
      [648, 425, 9], [785, 412, 12], [878, 458, 10.5], [938, 432, 10],
      [1058, 595, 9], [1358, 512, 7.5], [132, 622, 9.5], [212, 165, 7],
    ],
    spill: ["M620 455 H965 L1015 545 H575 Z", 795, 495, 195, 48],
    ripples: [[1360, 560, 165, 95], [1545, 455, 145, 85], [1480, 345, 115, 55]],
    waterZones: [
      { path: "M1135 345 H1774 V710 H1135 Z", reflectionY: 385, chop: 0.58 },
    ],
    foliageZones: [
      [1015, 88, 225, 110, "olive"],
      [1455, 45, 295, 85, "wisteria"],
      [1655, 505, 115, 110, "olive"],
      [755, 765, 115, 110, "garden"],
      [495, 655, 105, 85, "wisteria"],
    ],
    fogBands: [
      [1510, 325, 210, 75, 0.28],
      [1340, 520, 190, 62, 0.22],
    ],
    smokeVents: [
      [785, 398, 9, 55, "#f5dbb8"],
      [938, 418, 8, 48, "#f5dbb8"],
    ],
    signsOfLife: [
      { kind: "fire-flicker", x: 785, y: 412, radius: 56, tint: "#ffae4c" },
      { kind: "fire-flicker", x: 878, y: 458, radius: 50, tint: "#ffb658" },
      { kind: "fire-flicker", x: 938, y: 432, radius: 48, tint: "#ffb658" },
      { kind: "fire-flicker", x: 648, y: 425, radius: 44, tint: "#ffb658" },
    ],
    frost: "M635 215 L815 148 L995 218 M1045 282 L1345 278 M12 465 L395 572 M1380 342 L1720 345",
  },

  // 16. KAIROS EXTERIOR (1774 x 887) — Agora brass sundial clock tower & iron lantern arcade
  kairos: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 225, midgroundY: 465, aerialStrength: 0.3, sunAzimuthDeg: 252 },
    audioAnchor: [888, 380],
    skyPolygon: "M0 0 H455 V135 L335 160 L215 190 L85 170 L0 185 Z",
    panes: [
      "M1276 382 H1322 V454 H1276 Z",
      "M1398 335 Q1508 262 1620 342 V725 H1398 Z",
    ],
    windows: [
      "M28 385 H92 V442 H28 Z M115 388 H168 V442 H115 Z M198 392 H248 V442 H198 Z M278 392 H325 V442 H278 Z",
      "M1412 342 H1512 V418 H1412 Z",
    ],
    candles: [
      [1298, 418, 12.5], [1435, 378, 8], [1458, 375, 7], [1538, 520, 6.5],
      [65, 415, 5], [145, 415, 5], [228, 418, 5],
    ],
    spill: ["M1380 715 H1665 L1715 845 H1345 Z", 1520, 775, 165, 55],
    ripples: [[95, 635, 95, 42], [310, 785, 95, 55]],
    waterZones: [
      { path: "M0 545 H225 V710 H0 Z", reflectionY: 575, chop: 0.45 },
      { path: "M215 685 H425 V887 H215 Z", reflectionY: 710, chop: 0.2, wetOnly: true },
    ],
    foliageZones: [
      [545, 295, 155, 210, "wisteria"],
      [1285, 65, 175, 95, "wisteria"],
      [1305, 595, 95, 95, "citrus"],
      [75, 240, 85, 110, "cypress"],
    ],
    fogBands: [[210, 215, 210, 58, 0.26]],
    smokeVents: [],
    signsOfLife: [
      { kind: "fire-flicker", x: 1298, y: 418, radius: 52, tint: "#ffc770" },
      { kind: "distant-birds", x: 240, y: 112, span: 210, count: 3 },
    ],
    frost: "M1195 155 L1745 215 M625 765 L1145 765 M12 342 L385 348",
  },

  // 17. ELYSIUM EXTERIOR (1774 x 887) — Sanctum temple sanctuary & lotus reflecting pool
  elysium: {
    role: "astronomical-brass",
    depthPlanes: { horizonY: 290, midgroundY: 565, aerialStrength: 0.36, sunAzimuthDeg: 72 },
    audioAnchor: [1120, 760],
    skyPolygon: "M1245 0 H1774 V275 L1560 250 L1410 230 L1375 125 Z M245 0 H455 V125 L340 135 L250 110 Z",
    panes: ["M1018 338 H1094 V598 H1018 Z"],
    windows: [
      "M78 335 Q138 285 198 335 V555 H78 Z M242 355 Q290 315 338 355 V555 H242 Z",
    ],
    candles: [[1076, 495, 11.5], [1052, 435, 8.5], [295, 488, 6]],
    spill: ["M965 595 H1165 L1215 695 H915 Z", 1060, 642, 135, 42],
    ripples: [[965, 765, 295, 78], [1345, 775, 265, 72], [655, 795, 195, 62]],
    waterZones: [
      { path: "M445 692 H1774 V887 H445 Z", reflectionY: 705, chop: 0.28 },
    ],
    foliageZones: [
      [165, 95, 245, 145, "olive"],
      [510, 445, 165, 130, "citrus"],
      [145, 675, 175, 185, "garden"],
      [1515, 365, 75, 185, "cypress"],
    ],
    fogBands: [[1585, 345, 210, 68, 0.38]],
    smokeVents: [],
    signsOfLife: [
      { kind: "fire-flicker", x: 1076, y: 495, radius: 56, tint: "#ffd98c" },
      { kind: "distant-birds", x: 1540, y: 138, span: 220, count: 3 },
      { kind: "meteor-glint", x: 1520, y: 92, span: 240 },
    ],
    frost: "M645 12 L1410 145 M655 622 L1495 612 M22 252 L425 275",
  },

  // 18. MYTHOS EXTERIOR (1774 x 887) — Star-draped storytelling loggia, Pegasus shadow screen & brazier
  mythos: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 295, midgroundY: 560, aerialStrength: 0.25, sunAzimuthDeg: 255 },
    audioAnchor: [818, 466],
    skyPolygon: "M1375 0 H1774 V265 L1625 250 L1525 245 L1390 190 Z",
    panes: [
      "M205 182 H274 V276 H205 Z",
      "M798 440 H838 V488 H798 Z",
    ],
    windows: [
      "M1052 168 H1128 V232 H1052 Z",
    ],
    candles: [
      [236, 232, 14], [818, 466, 12.5], [1008, 385, 8.5], [1076, 198, 9.5], [1108, 196, 8.5], [1632, 622, 16],
    ],
    spill: ["M675 495 H915 L965 625 H625 Z", 795, 555, 145, 58],
    ripples: [[785, 795, 215, 55]],
    waterZones: [
      { path: "M425 715 H1225 V887 H425 Z", reflectionY: 735, chop: 0.16, wetOnly: true },
    ],
    foliageZones: [
      [1615, 115, 195, 135, "wisteria"],
      [315, 295, 110, 225, "wisteria"],
      [1455, 285, 85, 255, "cypress"],
      [335, 625, 105, 135, "garden"],
    ],
    fogBands: [[1580, 395, 185, 65, 0.22]],
    smokeVents: [[1632, 608, 13, 85, "#f5d7b0"]],
    signsOfLife: [
      { kind: "fire-flicker", x: 1632, y: 622, radius: 82, tint: "#ffa848" },
      { kind: "fire-flicker", x: 818, y: 466, radius: 64, tint: "#ffc86c" },
      { kind: "fire-flicker", x: 236, y: 232, radius: 58, tint: "#ffca72" },
    ],
    frost: "M1265 512 L1615 745 M435 722 L1195 725 M435 798 L1215 802",
  },

  // 19. KIN EXTERIOR (1774 x 887) — Jacaranda family courtyard, archway iron lantern & sea breeze
  kin: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 485, midgroundY: 645, aerialStrength: 0.24, sunAzimuthDeg: 85 },
    audioAnchor: [1065, 560],
    skyPolygon: "M1400 290 H1774 V495 H1400 Z",
    panes: [
      "M282 198 H345 V268 H282 Z",
      "M692 318 H788 V578 H692 Z",
    ],
    windows: [
      "M1105 335 H1212 V458 H1105 Z",
      "M242 420 H365 V565 H242 Z",
    ],
    candles: [[312, 236, 14.5], [742, 412, 11], [308, 495, 6]],
    spill: ["M215 585 H425 L465 825 H185 Z", 315, 705, 125, 95],
    ripples: [[332, 542, 45, 20], [1685, 528, 75, 25], [315, 765, 115, 55]],
    waterZones: [
      { path: "M1595 495 H1774 V565 H1595 Z", reflectionY: 505, chop: 0.6 },
      { path: "M288 518 H378 V565 H288 Z", reflectionY: 528, chop: 0.38 },
      { path: "M185 685 H1700 V887 H185 Z", reflectionY: 715, chop: 0.18, wetOnly: true },
    ],
    foliageZones: [
      [1285, 155, 425, 175, "wisteria"],
      [1615, 365, 145, 125, "citrus"],
      [115, 225, 115, 265, "garden"],
      [575, 225, 110, 245, "garden"],
    ],
    fogBands: [[1565, 465, 185, 52, 0.22]],
    smokeVents: [],
    signsOfLife: [
      { kind: "fire-flicker", x: 312, y: 236, radius: 56, tint: "#ffca72" },
      { kind: "fire-flicker", x: 742, y: 412, radius: 46, tint: "#ffc468" },
    ],
    frost: "M1385 522 L1755 548 M205 685 L520 688",
  },

  // 20. BASTION EXTERIOR (1774 x 887) — Mountain stone gatehouse, crenelated wall & iron lantern
  bastion: {
    role: "hearth-amber",
    depthPlanes: { horizonY: 315, midgroundY: 565, aerialStrength: 0.4, sunAzimuthDeg: 78 },
    audioAnchor: [862, 415],
    skyPolygon: "M1195 0 H1774 V335 L1540 285 L1365 255 L1255 155 Z",
    panes: [
      "M836 338 H886 V408 H836 Z",
      "M755 162 H805 V232 H755 Z",
    ],
    windows: ["M1155 215 H1198 V275 H1155 Z"],
    candles: [[862, 378, 15.5], [778, 198, 6.5], [1176, 245, 5.2]],
    spill: ["M775 415 H945 L975 645 H725 Z", 862, 525, 95, 95],
    ripples: [[1155, 765, 65, 95], [845, 755, 165, 65]],
    waterZones: [
      { path: "M1085 625 H1225 V887 H1085 Z", reflectionY: 645, chop: 0.55 },
      { path: "M545 645 H1115 V887 H545 Z", reflectionY: 670, chop: 0.2, wetOnly: true },
    ],
    foliageZones: [
      [155, 125, 225, 185, "olive"],
      [1495, 85, 245, 115, "olive"],
      [625, 365, 145, 135, "garden"],
      [1655, 675, 125, 165, "citrus"],
      [1295, 215, 75, 135, "cypress"],
    ],
    fogBands: [[1525, 325, 255, 72, 0.38]],
    smokeVents: [],
    signsOfLife: [
      { kind: "fire-flicker", x: 862, y: 378, radius: 66, tint: "#ffb85a" },
      { kind: "distant-birds", x: 1515, y: 152, span: 210, count: 3 },
    ],
    frost: "M575 128 L1245 148 M495 212 L845 278 M1165 292 L1395 322 M645 628 L1115 632 M1225 462 L1735 472",
  },
});

export const PILOT_IDS = Object.freeze(Object.keys(PILOT_MASKS));
export const ALL_RECONCILED_MASKS = deepFreeze({ ...PILOT_MASKS, ...RECONCILED_EXTERIOR_MASKS });
export const RECONCILED_IDS = Object.freeze(Object.keys(ALL_RECONCILED_MASKS));

const ROLE_BY_PALETTE = Object.freeze({
  aegean: "hearth-amber",
  hearth: "hearth-amber",
  sanctum: "astronomical-brass",
  acropolis: "scholarly-gold",
  civic: "scholarly-gold",
  agora: "hearth-amber",
  oldtown: "hearth-amber",
  theatre: "hearth-amber",
  foundry: "furnace-ember",
  harbor: "harbor-beacon",
});

const baselineCache = new Map();

/**
 * Derive a conservative, honest universal atmospheric baseline mask for any non-pilot
 * active scene (all remaining 32 public exteriors out of 42) without fabricating
 * unverified window coordinates. Keeps protected private thresholds strictly null.
 */
export function deriveBaselineMask(profile) {
  if (!profile || profile.privacy === "neutral-private-threshold") return null;
  if (ALL_RECONCILED_MASKS[profile.id]) return ALL_RECONCILED_MASKS[profile.id];
  if (baselineCache.has(profile.id)) return baselineCache.get(profile.id);

  const [lw, lh] = profile.logicalSize || [1774, 887];
  const skyFrac = Math.max(0.06, Math.min(0.32, Number(profile.sky) || 0.16));
  const skyY = Math.round(lh * skyFrac);
  const horizonY = Math.round(lh * Math.min(0.38, skyFrac + 0.08));
  const midgroundY = Math.round(lh * 0.58);
  const role = ROLE_BY_PALETTE[profile.paletteId] || "hearth-amber";

  const derived = deepFreeze({
    role,
    derivedBaseline: true,
    depthPlanes: {
      horizonY,
      midgroundY,
      aerialStrength: profile.kind === "interior" ? 0.12 : 0.26,
      sunAzimuthDeg: profile.paletteId === "harbor" || profile.paletteId === "sanctum" || profile.paletteId === "civic" ? 76 : 250,
    },
    audioAnchor: [Math.round(lw * 0.5), Math.round(lh * 0.56)],
    skyPolygon: `M0 0 H${lw} V${skyY} H0 Z`,
    panes: [],
    windows: [],
    candles: [],
    spill: null,
    ripples: [],
    waterZones: [],
    foliageZones: [],
    fogBands: [[Math.round(lw * 0.5), horizonY, Math.round(lw * 0.42), Math.round(lh * 0.09), 0.24]],
    smokeVents: [],
    signsOfLife: [],
    frost: "",
  });

  baselineCache.set(profile.id, derived);
  return derived;
}

/** Return visually verified scene mask when available (49 public plates), otherwise baseline (null for private thresholds). */
export function getSceneMask(profileOrId, catalogById = null) {
  const id = typeof profileOrId === "string" ? profileOrId : profileOrId?.id;
  if (!id) return null;
  if (ALL_RECONCILED_MASKS[id]) return ALL_RECONCILED_MASKS[id];
  const profile = typeof profileOrId === "object" ? profileOrId : catalogById?.[id];
  return deriveBaselineMask(profile);
}

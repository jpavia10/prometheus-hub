// Lit lanterns, lamps and fires on the 42 pillar exteriors, in each painting's native 1774 x 887 pixels.
// Placed by eye on 18 Dec 2026 from review sheets, then snapped to the brightest warm pixel of each flame
// and checked again on close crops. The scene-mask candles were not used: many sit on people or stone.
// Lamps: [x, y, radius, kind]; kind is lantern (flame behind glass, fast flicker), lamp (slow breathing)
// or twinkle (tiny far light). Fires: [x, base y, width, height] of the painted flame, drawn as live fire.
// Titan, Midas and Continuity are protected thresholds and never mount scene motion, so they have none.
// Foundry's lanterns live with the district data in site-motion.mjs.
export const EXTERIOR_LIGHTS = Object.freeze({
  "academia":{lamps:[[1079,196,6,"lantern"],[873,198,5.7,"lantern"],[1257,181,2,"lantern"],[651,180,2,"lantern"]]},
  "aegis":{lamps:[[531,243,5,"lantern"],[1331,327,4.9,"lantern"],[1417,349,5,"lantern"],[1498,348,6,"lantern"]]},
  "ambrosia":{fires:[[1353,369,12,23],[1331,377,10,16]],lamps:[[463,130,4,"lantern"],[838,244,3,"lantern"]]},
  "archimedes":{lamps:[[480,264,4,"lantern"]]},
  "argus":{lamps:[[817,193,4,"lantern"],[879,284,3,"lantern"],[903,424,3,"lantern"],[881,445,3,"lantern"]]},
  "artemis":{lamps:[[919,251,4,"lantern"],[1417,181,4,"lantern"]]},
  "athenaeum":{lamps:[[582,420,4,"lantern"],[1044,359,3,"lantern"],[1006,506,3,"lantern"]]},
  "atlas":{fires:[[1615,339,40,27]],lamps:[[353,177,5,"lantern"],[725,259,4,"lantern"],[1662,189,3,"lantern"],[1531,234,3,"lantern"],[1723,360,2.5,"twinkle"],[1196,202,2,"twinkle"]]},
  "bastion":{lamps:[[865,376,4,"lantern"]]},
  "chronicle":{lamps:[[642,418,4,"lantern"],[1167,425,4,"lantern"],[1046,131,3,"lantern"]]},
  "daedalus":{lamps:[[185,234,5,"lantern"],[1398,205,4,"lantern"],[1185,258,3,"lantern"]]},
  "demeter":{lamps:[[1472,297,4,"lantern"]]},
  "dionysia":{fires:[[377,561,48,59],[1329,560,39,57]],lamps:[[921,484,3,"lantern"],[329,187,3,"lantern"],[1482,408,3,"lantern"],[1603,414,3,"lantern"],[1690,514,2,"twinkle"],[1727,559,2,"twinkle"]]},
  "elysium":{lamps:[[1077,496,3,"lantern"]]},
  "forge":{fires:[[573,426,60,32]],lamps:[[301,152,5,"lantern"],[1743,186,4,"lantern"],[859,232,4,"lantern"]]},
  "games":{fires:[[220,196,31,40]],lamps:[[722,162,3,"lantern"],[820,122,3,"lantern"],[805,199,3,"lantern"],[899,242,3,"lantern"],[649,106,3,"lantern"],[1192,92,2,"twinkle"],[1128,86,2,"twinkle"],[994,236,2,"twinkle"]]},
  "garage":{lamps:[[782,201,4,"lantern"],[885,336,3,"lantern"],[986,301,3,"lantern"],[1745,263,2,"twinkle"]]},
  "hearth":{fires:[[890,588,13,16]],lamps:[[1138,474,4,"lantern"],[639,510,2.6,"lantern"],[941,550,3,"lantern"],[138,232,2,"twinkle"]]},
  "hermes":{lamps:[[379,379,4,"lantern"],[1150,355,4,"lantern"],[1548,241,2.5,"twinkle"],[1756,400,2,"twinkle"],[1673,400,2,"twinkle"]]},
  "icarus":{lamps:[[300,409,4,"lantern"],[718,504,4,"lantern"],[250,475,3,"lantern"],[347,547,3,"lantern"],[488,500,3,"lantern"]]},
  "iris":{lamps:[[555,217,4,"lantern"]]},
  "kairos":{lamps:[[1297,429,4,"lantern"],[124,413,2,"twinkle"],[230,414,2,"twinkle"]]},
  "kin":{lamps:[[301,232,4,"lantern"],[745,399,2.6,"lantern"],[732,405,2.6,"lantern"]]},
  "mythos":{fires:[[1642,623,30,27]],lamps:[[245,230,4,"lantern"],[819,470,4,"lantern"],[1078,200,2.5,"twinkle"],[1066,203,2,"twinkle"]]},
  "observatory":{lamps:[[711,701,3,"lantern"]]},
  "odyssey":{lamps:[[1546,252,4,"lantern"],[1721,264,4,"lantern"],[1262,281,3,"lantern"],[1278,281,2.5,"twinkle"],[1680,431,2.5,"twinkle"]]},
  "orpheus":{lamps:[[952,204,4,"lantern"],[734,360,3,"lantern"],[1586,409,4,"lantern"],[185,661,5,"lamp"],[1689,98,2,"twinkle"],[1767,235,2,"twinkle"],[329,192,3,"lantern"]]},
  "piano":{fires:[[400,159,10,11]],lamps:[[1468,218,2,"twinkle"],[1592,206,2,"twinkle"],[1685,209,2,"twinkle"],[1737,217,2,"twinkle"]]},
  "polis":{lamps:[[752,359,4,"lantern"],[1221,362,4,"lantern"],[1030,361,3,"lantern"],[1008,407,3,"lantern"]]},
  "privacy":{lamps:[[258,367,4,"lantern"]]},
  "quartermaster":{lamps:[[565,351,4,"lantern"],[672,290,4,"lantern"],[75,230,4,"lantern"],[514,479,3,"lantern"],[765,325,4,"lantern"],[720,405,2.5,"twinkle"],[1600,318,2,"twinkle"],[698,414,3,"lantern"]]},
  "records":{lamps:[[915,247,4,"lantern"],[1386,284,4,"lantern"],[478,284,4,"lantern"],[1289,374,3,"lantern"],[541,375,3,"lantern"],[917,354,3,"lantern"],[1277,439,2.5,"twinkle"]]},
  "selling":{lamps:[[1542,187,4,"lantern"]]}
});

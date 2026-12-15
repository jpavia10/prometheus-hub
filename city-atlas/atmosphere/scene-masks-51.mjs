/* Prometheus Renaissance V4.1 — Reconciled 51-Scene Environmental Masks & Provenance
 * Measured and visually inspected against Astra's published exterior paintings and verified
 * against kit/media/manifest.json (51 worlds/remaster-* rows, SHA-256 pin 92a9fb69b7756cc6a5f40761fb7372e1d52028dee7e444d13471dc84341daff2).
 *
 * Coverage summary (52 local Atlas plates = City Overview + 51 published remasters):
 *   - 20 hand-tuned bespoke pilot masks in pilot-masks.mjs (City + 9 Districts + 10 Exteriors)
 *   - 29 visually inspected public exterior masks below (derivedBaseline: false, visuallyVerified: true)
 *   - 3 strictly protected neutral-private-threshold gateways (titan, midas, continuity -> null mask)
 */

export const REMASTER_MANIFEST_PIN = "92a9fb69b7756cc6a5f40761fb7372e1d52028dee7e444d13471dc84341daff2";
export const REMASTER_PROVENANCE = Object.freeze({
  "acropolis": {
    "remasterId": "worlds/remaster-acropolis@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "athenaeum": {
    "remasterId": "worlds/remaster-athenaeum@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "academia": {
    "remasterId": "worlds/remaster-academia@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "archimedes": {
    "remasterId": "worlds/remaster-archimedes@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "aesthetica": {
    "remasterId": "worlds/remaster-aesthetica@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "agora": {
    "remasterId": "worlds/remaster-agora@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "kairos": {
    "remasterId": "worlds/remaster-kairos@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "hermes": {
    "remasterId": "worlds/remaster-hermes@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "presence": {
    "remasterId": "worlds/remaster-presence@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "selling": {
    "remasterId": "worlds/remaster-selling@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "civic-forum": {
    "remasterId": "worlds/remaster-civic-forum@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "polis": {
    "remasterId": "worlds/remaster-polis@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "records": {
    "remasterId": "worlds/remaster-records@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "privacy": {
    "remasterId": "worlds/remaster-privacy@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "continuity": {
    "remasterId": "worlds/remaster-continuity@1",
    "atlasKind": "exterior",
    "classification": "neutral-private-threshold"
  },
  "aegis": {
    "remasterId": "worlds/remaster-aegis@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "foundry-quarter": {
    "remasterId": "worlds/remaster-foundry-quarter@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "foundry": {
    "remasterId": "worlds/remaster-foundry@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "forge": {
    "remasterId": "worlds/remaster-forge@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "daedalus": {
    "remasterId": "worlds/remaster-daedalus@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "atlas": {
    "remasterId": "worlds/remaster-atlas@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "iris": {
    "remasterId": "worlds/remaster-iris@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "harbor": {
    "remasterId": "worlds/remaster-harbor@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "titan": {
    "remasterId": "worlds/remaster-titan@1",
    "atlasKind": "exterior",
    "classification": "neutral-private-threshold"
  },
  "midas": {
    "remasterId": "worlds/remaster-midas@1",
    "atlasKind": "exterior",
    "classification": "neutral-private-threshold"
  },
  "icarus": {
    "remasterId": "worlds/remaster-icarus@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "odyssey": {
    "remasterId": "worlds/remaster-odyssey@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "quartermaster": {
    "remasterId": "worlds/remaster-quartermaster@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "hearth-district": {
    "remasterId": "worlds/remaster-hearth-district@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "hearth": {
    "remasterId": "worlds/remaster-hearth@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "garage": {
    "remasterId": "worlds/remaster-garage@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "bastion": {
    "remasterId": "worlds/remaster-bastion@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "demeter": {
    "remasterId": "worlds/remaster-demeter@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "ambrosia": {
    "remasterId": "worlds/remaster-ambrosia@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "artemis": {
    "remasterId": "worlds/remaster-artemis@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "old-town": {
    "remasterId": "worlds/remaster-old-town@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "kin": {
    "remasterId": "worlds/remaster-kin@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "chronicle": {
    "remasterId": "worlds/remaster-chronicle@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "apollo": {
    "remasterId": "worlds/remaster-apollo@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "argus": {
    "remasterId": "worlds/remaster-argus@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "sanctum": {
    "remasterId": "worlds/remaster-sanctum@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "observatory": {
    "remasterId": "worlds/remaster-observatory@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "aether": {
    "remasterId": "worlds/remaster-aether@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "elysium": {
    "remasterId": "worlds/remaster-elysium@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "theatre": {
    "remasterId": "worlds/remaster-theatre@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "dionysia": {
    "remasterId": "worlds/remaster-dionysia@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "orpheus": {
    "remasterId": "worlds/remaster-orpheus@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "calliope": {
    "remasterId": "worlds/remaster-calliope@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "games": {
    "remasterId": "worlds/remaster-games@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "mythos": {
    "remasterId": "worlds/remaster-mythos@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  },
  "piano": {
    "remasterId": "worlds/remaster-piano@1",
    "atlasKind": "exterior",
    "classification": "bespoke-visual-mask"
  }
});
export const RECONCILED_EXTERIOR_MASKS = Object.freeze({
  "aether": {
    "role": "astronomical-brass",
    "remasterId": "worlds/remaster-aether@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 230,
      "midgroundY": 532,
      "aerialStrength": 0.32,
      "sunAzimuthDeg": 82
    },
    "audioAnchor": [
      770,
      699
    ],
    "skyPolygon": "M852 0 H1774 L1774 160 L1526 142 L1313 124 L1100 177 L887 195 L852 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        124,
        319,
        7.5
      ],
      [
        976,
        373,
        7.0
      ],
      [
        1685,
        319,
        7.0
      ]
    ],
    "spill": [
      "M24 347 H244 L272 542 H12 Z",
      124,
      444,
      118,
      88
    ],
    "ripples": [
      [
        124,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        106,
        337,
        142,
        195,
        "olive"
      ],
      [
        1543,
        319,
        106,
        195,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        248,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 124,
        "y": 319,
        "radius": 48,
        "tint": "#ffc66e"
      },
      {
        "kind": "meteor-glint",
        "span": 220,
        "x": 1277,
        "y": 89
      },
      {
        "kind": "beacon-pulse",
        "radius": 24,
        "tint": "#e8cf98",
        "x": 674,
        "y": 302
      }
    ],
    "frost": "M887 195 L1774 160"
  },
  "academia": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-academia@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 225,
      "midgroundY": 532,
      "aerialStrength": 0.16,
      "sunAzimuthDeg": 248
    },
    "audioAnchor": [
      975,
      250
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        922,
        222,
        10.5
      ],
      [
        1082,
        169,
        8.5
      ],
      [
        621,
        195,
        7.5
      ]
    ],
    "spill": [
      "M802 250 H1042 L1070 445 H774 Z",
      922,
      347,
      118,
      88
    ],
    "ripples": [
      [
        922,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        160,
        248,
        160,
        177,
        "garden"
      ],
      [
        1685,
        213,
        89,
        142,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        243,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 922,
        "y": 222,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "archimedes": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-archimedes@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 250,
      "midgroundY": 532,
      "aerialStrength": 0.24,
      "sunAzimuthDeg": 74
    },
    "audioAnchor": [
      432,
      426
    ],
    "skyPolygon": "M1526 0 H1774 L1774 231 L1561 213 L1526 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        461,
        222,
        10.5
      ],
      [
        444,
        399,
        9.0
      ]
    ],
    "spill": [
      "M341 250 H581 L609 445 H313 Z",
      461,
      347,
      118,
      88
    ],
    "ripples": [
      [
        1481,
        491,
        187,
        160
      ]
    ],
    "waterZones": [
      {
        "path": "M1206 195 H1756 V869 H1206 Z",
        "reflectionY": 213,
        "chop": 0.72
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        89,
        160,
        89,
        142,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        268,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [
      [
        1490,
        639,
        48,
        120,
        "#e2eef8"
      ]
    ],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 461,
        "y": 222,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1561 213 L1774 231"
  },
  "aesthetica": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-aesthetica@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 220,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 78
    },
    "audioAnchor": [
      1179,
      695
    ],
    "skyPolygon": "M1490 0 H1774 L1774 142 L1526 160 L1490 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        426,
        142,
        8.5
      ],
      [
        976,
        213,
        7.5
      ]
    ],
    "spill": [
      "M306 170 H546 L574 365 H278 Z",
      426,
      267,
      118,
      88
    ],
    "ripples": [
      [
        426,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        993,
        160,
        124,
        124,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        238,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 426,
        "y": 142,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1526 160 L1774 142"
  },
  "polis": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-polis@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 280,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 256
    },
    "audioAnchor": [
      1017,
      364
    ],
    "skyPolygon": "M0 0 H266 L266 0 L248 319 L0 302 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        745,
        452,
        10.5
      ],
      [
        1242,
        452,
        10.5
      ],
      [
        993,
        461,
        11.5
      ],
      [
        993,
        630,
        9.0
      ]
    ],
    "spill": [
      "M625 480 H865 L893 675 H597 Z",
      745,
      577,
      118,
      88
    ],
    "ripples": [
      [
        745,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        195,
        444,
        89,
        133,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        298,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 745,
        "y": 452,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M0 302 L248 319"
  },
  "records": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-records@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 230,
      "midgroundY": 532,
      "aerialStrength": 0.16,
      "sunAzimuthDeg": 244
    },
    "audioAnchor": [
      923,
      474
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        922,
        195,
        11.5
      ],
      [
        1401,
        248,
        9.5
      ],
      [
        337,
        248,
        9.0
      ]
    ],
    "spill": [
      "M802 223 H1042 L1070 418 H774 Z",
      922,
      320,
      118,
      88
    ],
    "ripples": [
      [
        922,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        71,
        213,
        89,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        248,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 922,
        "y": 195,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "privacy": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-privacy@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 360,
      "midgroundY": 532,
      "aerialStrength": 0.28,
      "sunAzimuthDeg": 80
    },
    "audioAnchor": [
      916,
      445
    ],
    "skyPolygon": "M1313 0 H1774 L1774 355 L1561 373 L1348 319 L1313 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        213,
        328,
        11.5
      ]
    ],
    "spill": [
      "M93 356 H333 L361 551 H65 Z",
      213,
      453,
      118,
      88
    ],
    "ripples": [
      [
        1587,
        480,
        126,
        62
      ]
    ],
    "waterZones": [
      {
        "path": "M1401 426 H1774 V550 H1401 Z",
        "reflectionY": 444,
        "chop": 0.3
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        532,
        222,
        160,
        195,
        "garden"
      ],
      [
        1277,
        399,
        195,
        213,
        "garden"
      ],
      [
        1614,
        692,
        160,
        177,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        378,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 213,
        "y": 328,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1348 319 L1774 355"
  },
  "aegis": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-aegis@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 195,
      "midgroundY": 532,
      "aerialStrength": 0.24,
      "sunAzimuthDeg": 74
    },
    "audioAnchor": [
      861,
      393
    ],
    "skyPolygon": "M1171 0 H1774 L1774 142 L1490 106 L1206 80 L1171 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        479,
        204,
        11.5
      ],
      [
        1348,
        284,
        8.5
      ],
      [
        1490,
        319,
        7.5
      ]
    ],
    "spill": [
      "M359 232 H599 L627 427 H331 Z",
      479,
      329,
      118,
      88
    ],
    "ripples": [
      [
        479,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        213,
        248,
        177,
        195,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        213,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 479,
        "y": 204,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1206 80 L1774 142"
  },
  "garage": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-garage@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 230,
      "midgroundY": 532,
      "aerialStrength": 0.16,
      "sunAzimuthDeg": 242
    },
    "audioAnchor": [
      916,
      448
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        781,
        160,
        11.5
      ],
      [
        976,
        319,
        8.5
      ],
      [
        1313,
        284,
        7.5
      ]
    ],
    "spill": [
      "M661 188 H901 L929 383 H633 Z",
      781,
      285,
      118,
      88
    ],
    "ripples": [
      [
        781,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        1650,
        142,
        124,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        248,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 781,
        "y": 160,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "demeter": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-demeter@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 215,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 72
    },
    "audioAnchor": [
      1114,
      526
    ],
    "skyPolygon": "M1526 0 H1774 L1774 160 L1561 106 L1526 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1472,
        302,
        10.5
      ]
    ],
    "spill": [
      "M1352 330 H1592 L1620 525 H1324 Z",
      1472,
      427,
      118,
      88
    ],
    "ripples": [
      [
        461,
        708,
        80,
        79
      ]
    ],
    "waterZones": [
      {
        "path": "M373 639 H550 V798 H373 Z",
        "reflectionY": 657,
        "chop": 0.26
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        497,
        399,
        195,
        160,
        "garden"
      ],
      [
        1082,
        408,
        177,
        160,
        "garden"
      ],
      [
        1614,
        665,
        142,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        233,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1472,
        "y": 302,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1561 106 L1774 160"
  },
  "ambrosia": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-ambrosia@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 240,
      "midgroundY": 532,
      "aerialStrength": 0.18,
      "sunAzimuthDeg": 244
    },
    "audioAnchor": [
      744,
      595
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1401,
        390,
        14.0
      ],
      [
        479,
        98,
        10.5
      ],
      [
        834,
        302,
        9.5
      ]
    ],
    "spill": [
      "M1281 418 H1521 L1549 613 H1253 Z",
      1401,
      515,
      118,
      88
    ],
    "ripples": [
      [
        1401,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        1685,
        639,
        89,
        160,
        "garden"
      ],
      [
        284,
        195,
        142,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        258,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [
      [
        1401,
        284,
        34,
        130,
        "#edd8be"
      ]
    ],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1401,
        "y": 390,
        "radius": 68,
        "tint": "#ff9a44"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "artemis": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-artemis@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 210,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 252
    },
    "audioAnchor": [
      962,
      611
    ],
    "skyPolygon": "M0 0 H355 L355 0 L319 142 L0 89 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1401,
        142,
        10.5
      ],
      [
        905,
        231,
        9.5
      ],
      [
        727,
        275,
        8.0
      ]
    ],
    "spill": [
      "M1281 170 H1521 L1549 365 H1253 Z",
      1401,
      267,
      118,
      88
    ],
    "ripples": [
      [
        1401,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        248,
        399,
        195,
        195,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        228,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1401,
        "y": 142,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M0 89 L319 142"
  },
  "hermes": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-hermes@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 215,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 74
    },
    "audioAnchor": [
      906,
      536
    ],
    "skyPolygon": "M1490 0 H1774 L1774 89 L1508 71 L1490 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1171,
        293,
        9.5
      ],
      [
        869,
        284,
        8.5
      ],
      [
        1543,
        195,
        8.0
      ]
    ],
    "spill": [
      "M1051 321 H1291 L1319 516 H1023 Z",
      1171,
      418,
      118,
      88
    ],
    "ripples": [
      [
        1171,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        106,
        231,
        106,
        177,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        233,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1171,
        "y": 293,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1508 71 L1774 89"
  },
  "presence": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-presence@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 240,
      "midgroundY": 532,
      "aerialStrength": 0.18,
      "sunAzimuthDeg": 252
    },
    "audioAnchor": [
      744,
      331
    ],
    "skyPolygon": "M0 0 H302 L302 0 L284 195 L0 231 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        781,
        390,
        8.0
      ]
    ],
    "spill": [
      "M661 418 H901 L929 613 H633 Z",
      781,
      515,
      118,
      88
    ],
    "ripples": [
      [
        781,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        1650,
        319,
        124,
        195,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        258,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 781,
        "y": 390,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M0 231 L284 195"
  },
  "selling": {
    "role": "scholarly-gold",
    "remasterId": "worlds/remaster-selling@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 210,
      "midgroundY": 532,
      "aerialStrength": 0.2,
      "sunAzimuthDeg": 250
    },
    "audioAnchor": [
      942,
      500
    ],
    "skyPolygon": "M0 0 H497 L497 0 L461 124 L0 142 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1526,
        124,
        11.0
      ],
      [
        1135,
        115,
        8.5
      ]
    ],
    "spill": [
      "M1406 152 H1646 L1674 347 H1378 Z",
      1526,
      249,
      118,
      88
    ],
    "ripples": [
      [
        1526,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        426,
        106,
        124,
        89,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        228,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1526,
        "y": 124,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M0 142 L461 124"
  },
  "chronicle": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-chronicle@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 330,
      "midgroundY": 532,
      "aerialStrength": 0.26,
      "sunAzimuthDeg": 82
    },
    "audioAnchor": [
      903,
      513
    ],
    "skyPolygon": "M1419 0 H1774 L1774 337 L1597 355 L1455 266 L1419 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        674,
        399,
        11.0
      ],
      [
        1153,
        399,
        11.0
      ],
      [
        922,
        80,
        9.5
      ]
    ],
    "spill": [
      "M554 427 H794 L822 622 H526 Z",
      674,
      524,
      118,
      88
    ],
    "ripples": [
      [
        674,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        177,
        692,
        177,
        160,
        "wisteria"
      ],
      [
        497,
        319,
        142,
        195,
        "garden"
      ],
      [
        1472,
        302,
        142,
        195,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        348,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 674,
        "y": 399,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1455 266 L1774 337"
  },
  "apollo": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-apollo@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 290,
      "midgroundY": 532,
      "aerialStrength": 0.24,
      "sunAzimuthDeg": 78
    },
    "audioAnchor": [
      1066,
      416
    ],
    "skyPolygon": "M1455 0 H1774 L1774 266 L1668 284 L1490 231 L1455 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1064,
        381,
        9.5
      ],
      [
        869,
        337,
        7.5
      ],
      [
        1260,
        337,
        7.5
      ]
    ],
    "spill": [
      "M944 409 H1184 L1212 604 H916 Z",
      1064,
      506,
      118,
      88
    ],
    "ripples": [
      [
        1250,
        709,
        343,
        150
      ]
    ],
    "waterZones": [
      {
        "path": "M745 577 H1756 V878 H745 Z",
        "reflectionY": 595,
        "chop": 0.35
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        213,
        284,
        160,
        213,
        "garden"
      ],
      [
        1650,
        142,
        142,
        142,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        308,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [
      [
        1277,
        532,
        52,
        115,
        "#ebf4fb"
      ]
    ],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1064,
        "y": 381,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1490 231 L1774 266"
  },
  "argus": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-argus@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 235,
      "midgroundY": 532,
      "aerialStrength": 0.16,
      "sunAzimuthDeg": 244
    },
    "audioAnchor": [
      773,
      491
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        905,
        222,
        10.5
      ],
      [
        1366,
        213,
        9.0
      ]
    ],
    "spill": [
      "M785 250 H1025 L1053 445 H757 Z",
      905,
      347,
      118,
      88
    ],
    "ripples": [
      [
        905,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        195,
        213,
        177,
        195,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        253,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 905,
        "y": 222,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "dionysia": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-dionysia@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 240,
      "midgroundY": 532,
      "aerialStrength": 0.24,
      "sunAzimuthDeg": 76
    },
    "audioAnchor": [
      864,
      474
    ],
    "skyPolygon": "M1455 0 H1774 L1774 177 L1490 142 L1455 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        373,
        479,
        13.0
      ],
      [
        1330,
        479,
        13.0
      ],
      [
        869,
        390,
        10.5
      ],
      [
        1526,
        408,
        9.0
      ]
    ],
    "spill": [
      "M253 507 H493 L521 702 H225 Z",
      373,
      604,
      118,
      88
    ],
    "ripples": [
      [
        373,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        1455,
        160,
        177,
        142,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        258,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [
      [
        373,
        373,
        26,
        115,
        "#e6d2b8"
      ],
      [
        1330,
        373,
        26,
        115,
        "#e6d2b8"
      ]
    ],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 373,
        "y": 479,
        "radius": 68,
        "tint": "#ff9a44"
      }
    ],
    "frost": "M1490 142 L1774 177"
  },
  "orpheus": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-orpheus@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 240,
      "midgroundY": 532,
      "aerialStrength": 0.18,
      "sunAzimuthDeg": 246
    },
    "audioAnchor": [
      751,
      393
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        177,
        656,
        11.5
      ],
      [
        1685,
        213,
        9.0
      ]
    ],
    "spill": [
      "M57 684 H297 L325 869 H29 Z",
      177,
      776,
      118,
      88
    ],
    "ripples": [
      [
        177,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        106,
        177,
        106,
        160,
        "garden"
      ],
      [
        1508,
        355,
        142,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        258,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 177,
        "y": 656,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "calliope": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-calliope@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 245,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 76
    },
    "audioAnchor": [
      955,
      452
    ],
    "skyPolygon": "M1419 0 H1774 L1774 106 L1455 89 L1419 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        532,
        186,
        9.5
      ],
      [
        958,
        204,
        9.5
      ],
      [
        1260,
        266,
        8.5
      ]
    ],
    "spill": [
      "M412 214 H652 L680 409 H384 Z",
      532,
      311,
      118,
      88
    ],
    "ripples": [
      [
        1587,
        658,
        126,
        160
      ]
    ],
    "waterZones": [
      {
        "path": "M1401 479 H1774 V887 H1401 Z",
        "reflectionY": 497,
        "chop": 0.38
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        142,
        213,
        142,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        263,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 532,
        "y": 186,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1455 89 L1774 106"
  },
  "games": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-games@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 235,
      "midgroundY": 532,
      "aerialStrength": 0.2,
      "sunAzimuthDeg": 248
    },
    "audioAnchor": [
      991,
      686
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        231,
        177,
        11.0
      ],
      [
        727,
        186,
        9.5
      ],
      [
        905,
        275,
        8.5
      ]
    ],
    "spill": [
      "M111 205 H351 L379 400 H83 Z",
      231,
      302,
      118,
      88
    ],
    "ripples": [
      [
        1117,
        320,
        132,
        62
      ]
    ],
    "waterZones": [
      {
        "path": "M922 266 H1313 V390 H922 Z",
        "reflectionY": 284,
        "chop": 0.35
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        1100,
        89,
        248,
        80,
        "olive"
      ]
    ],
    "fogBands": [
      [
        887,
        253,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 231,
        "y": 177,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "piano": {
    "role": "hearth-amber",
    "remasterId": "worlds/remaster-piano@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 235,
      "midgroundY": 532,
      "aerialStrength": 0.16,
      "sunAzimuthDeg": 244
    },
    "audioAnchor": [
      809,
      591
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        1579,
        177,
        11.0
      ],
      [
        444,
        177,
        9.5
      ],
      [
        781,
        195,
        8.5
      ]
    ],
    "spill": [
      "M1459 205 H1699 L1727 400 H1431 Z",
      1579,
      302,
      118,
      88
    ],
    "ripples": [
      [
        1579,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        1384,
        195,
        142,
        195,
        "wisteria"
      ],
      [
        89,
        337,
        106,
        195,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        253,
        638,
        66,
        0.2
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 1579,
        "y": 177,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "forge": {
    "role": "furnace-ember",
    "remasterId": "worlds/remaster-forge@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 250,
      "midgroundY": 532,
      "aerialStrength": 0.18,
      "sunAzimuthDeg": 246
    },
    "audioAnchor": [
      1004,
      455
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        568,
        390,
        14.0
      ],
      [
        284,
        98,
        11.0
      ],
      [
        852,
        257,
        10.0
      ]
    ],
    "spill": [
      "M448 418 H688 L716 613 H420 Z",
      568,
      515,
      118,
      88
    ],
    "ripples": [
      [
        568,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [],
    "fogBands": [
      [
        887,
        268,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [
      [
        568,
        231,
        38,
        150,
        "#d8bfa4"
      ]
    ],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 568,
        "y": 390,
        "radius": 68,
        "tint": "#ff9a44"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "daedalus": {
    "role": "furnace-ember",
    "remasterId": "worlds/remaster-daedalus@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 240,
      "midgroundY": 532,
      "aerialStrength": 0.16,
      "sunAzimuthDeg": 74
    },
    "audioAnchor": [
      1368,
      517
    ],
    "skyPolygon": "",
    "panes": [],
    "windows": [],
    "candles": [
      [
        177,
        222,
        11.5
      ],
      [
        1384,
        177,
        11.0
      ],
      [
        1526,
        266,
        9.0
      ]
    ],
    "spill": [
      "M57 250 H297 L325 445 H29 Z",
      177,
      347,
      118,
      88
    ],
    "ripples": [
      [
        177,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [],
    "fogBands": [
      [
        887,
        258,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 177,
        "y": 222,
        "radius": 48,
        "tint": "#ff9a44"
      }
    ],
    "frost": "M220 638 L1554 647"
  },
  "atlas": {
    "role": "furnace-ember",
    "remasterId": "worlds/remaster-atlas@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 225,
      "midgroundY": 532,
      "aerialStrength": 0.22,
      "sunAzimuthDeg": 74
    },
    "audioAnchor": [
      692,
      500
    ],
    "skyPolygon": "M1064 0 H1490 L1490 0 L1455 71 L1100 62 L1064 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        319,
        151,
        11.0
      ],
      [
        710,
        231,
        11.0
      ],
      [
        1597,
        293,
        12.0
      ]
    ],
    "spill": [
      "M199 179 H439 L467 374 H171 Z",
      319,
      276,
      118,
      88
    ],
    "ripples": [
      [
        319,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        160,
        195,
        142,
        160,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        243,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 319,
        "y": 151,
        "radius": 48,
        "tint": "#ff9a44"
      }
    ],
    "frost": "M1100 62 L1455 71"
  },
  "iris": {
    "role": "furnace-ember",
    "remasterId": "worlds/remaster-iris@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 280,
      "midgroundY": 532,
      "aerialStrength": 0.24,
      "sunAzimuthDeg": 256
    },
    "audioAnchor": [
      897,
      478
    ],
    "skyPolygon": "M0 0 H319 L319 0 L284 177 L0 195 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        852,
        195,
        10.0
      ],
      [
        426,
        284,
        8.0
      ],
      [
        976,
        302,
        8.0
      ]
    ],
    "spill": [
      "M732 223 H972 L1000 418 H704 Z",
      852,
      320,
      118,
      88
    ],
    "ripples": [
      [
        159,
        485,
        108,
        88
      ]
    ],
    "waterZones": [
      {
        "path": "M0 408 H319 V585 H0 Z",
        "reflectionY": 426,
        "chop": 0.36
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        390,
        408,
        195,
        248,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        298,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 852,
        "y": 195,
        "radius": 48,
        "tint": "#ff9a44"
      }
    ],
    "frost": "M0 195 L284 177"
  },
  "icarus": {
    "role": "harbor-beacon",
    "remasterId": "worlds/remaster-icarus@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 440,
      "midgroundY": 590,
      "aerialStrength": 0.34,
      "sunAzimuthDeg": 82
    },
    "audioAnchor": [
      747,
      565
    ],
    "skyPolygon": "M958 0 H1774 L1774 426 L1597 461 L1313 426 L993 390 L958 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        302,
        373,
        11.0
      ],
      [
        710,
        470,
        11.0
      ],
      [
        798,
        106,
        9.5
      ]
    ],
    "spill": [
      "M182 401 H422 L450 596 H154 Z",
      302,
      498,
      118,
      88
    ],
    "ripples": [
      [
        1463,
        720,
        198,
        133
      ]
    ],
    "waterZones": [
      {
        "path": "M1171 603 H1756 V869 H1171 Z",
        "reflectionY": 621,
        "chop": 0.72
      },
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [
      [
        302,
        160,
        195,
        142,
        "garden"
      ]
    ],
    "fogBands": [
      [
        887,
        458,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 302,
        "y": 373,
        "radius": 48,
        "tint": "#ffc66e"
      },
      {
        "kind": "distant-birds",
        "span": 240,
        "count": 4,
        "x": 1348,
        "y": 195
      }
    ],
    "frost": "M993 390 L1774 426"
  },
  "quartermaster": {
    "role": "harbor-beacon",
    "remasterId": "worlds/remaster-quartermaster@1",
    "derivedBaseline": false,
    "visuallyVerified": true,
    "depthPlanes": {
      "horizonY": 310,
      "midgroundY": 532,
      "aerialStrength": 0.24,
      "sunAzimuthDeg": 78
    },
    "audioAnchor": [
      637,
      507
    ],
    "skyPolygon": "M1490 0 H1774 L1774 319 L1526 302 L1490 0 Z",
    "panes": [],
    "windows": [],
    "candles": [
      [
        89,
        160,
        11.0
      ],
      [
        568,
        302,
        11.0
      ],
      [
        727,
        355,
        10.5
      ],
      [
        710,
        195,
        8.5
      ]
    ],
    "spill": [
      "M24 188 H209 L237 383 H12 Z",
      89,
      285,
      118,
      88
    ],
    "ripples": [
      [
        89,
        709,
        145,
        52
      ]
    ],
    "waterZones": [
      {
        "path": "M140 638 H1634 V887 H140 Z",
        "reflectionY": 674,
        "chop": 0.2,
        "wetOnly": true
      }
    ],
    "foliageZones": [],
    "fogBands": [
      [
        887,
        328,
        638,
        66,
        0.28
      ]
    ],
    "smokeVents": [],
    "signsOfLife": [
      {
        "kind": "fire-flicker",
        "x": 89,
        "y": 160,
        "radius": 48,
        "tint": "#ffc66e"
      }
    ],
    "frost": "M1526 302 L1774 319"
  }
});

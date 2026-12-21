// Registration in the public atlas. Camera pairs use 900 x 450, aperture,
// local light and silhouette use 450 x 225. No player or images on this path.
// The parser and the module player must agree before a room can take over.
(() => {
  const districts = {
    "sanctum": {aim:[142, 77], land:[201, 117], zoom:3.32, outer:["stars",92,75,120]},
    "civic-forum": {aim:[694, 147], land:[426, 129], zoom:2.71, outer:["sun",218,76,125]},
    "agora": {aim:[412, 175], land:[458, 112], zoom:2.96, outer:["brass",76,72,110]},
    "hearth-district": {aim:[135, 181], land:[393, 184], zoom:3.32, outer:["petal",190,111,146]},
    "old-town": {aim:[667, 227], land:[304, 142], zoom:3.32, outer:["petal",150,70,124]},
    "foundry-quarter": {aim:[530, 293], land:[481, 216], zoom:2.42, outer:["fire",137,132,115]},
    "harbor": {aim:[684, 331], land:[714, 157], zoom:1.91, outer:["sea",341,126,185]},
  };
  const rooms = {
    observatory: {
      district:"sanctum", title:"Observatory", aim:[175, 216], land:[356, 322], zoom:3.3,
      gate:[151,132,205,206,"vault"], focus:[561, 398],
      // The star fan stays in the stone. The bronze leaves are already
      // ajar and the seam falls to the right of the frame's centre.
      panels:[
        [[151.6,139.4],[157.3,136.2],[163.6,133.9],[170.3,132.6],[179,131.8],[178.5,206],[150,206]],
        [[184,132],[191,133.3],[197,135.1],[203.9,139.1],[205,206],[183.4,206]]
      ],
      outer:["stars",178,157,90], inner:["stars",229,163,166], gesture:"orbit",
      mask:"149 172,164 161,207 151,247 152,282 158,307 172,292 183,245 186,193 185,157 180", beat:"Starlight travels around the brass meridian and across the star disk."
    },
    aether: {
      district:"sanctum", title:"Aether", aim:[324, 265], land:[391, 355], zoom:3,
      gate:[177,156,212,199,"left"], focus:[548, 330],
      outer:["brass",177,55,138], inner:["rain",224,89,135], gesture:"swing",
      mask:"223 1,226 1,227 119,237 125,242 135,238 145,225 155,211 148,207 133,211 125,222 119", beat:"Wind crosses the armillary and sets the suspended brass weight swinging."
    },
    elysium: {
      district:"sanctum", title:"Retreat", aim:[621, 178], land:[544, 249], zoom:3.65,
      gate:[251,86,293,151,"open"], focus:[539, 358],
      outer:["sea",280,177,171], inner:["petal",219,142,135], gesture:"ripple",
      mask:"229 118,278 118,420 149,450 145,450 206,383 206", beat:"The pool reflects the portico, then a ripple runs past the daybed."
    },
    academia: {
      district:"acropolis", title:"Learning", aim:[192, 193], land:[495, 127], zoom:3,
      gate:[229,41,263,87,"open"], focus:[548, 315],
      outer:["leaf",240,52,160], inner:["leaf",222,131,133], gesture:"beam",
      mask:"163 130,185 120,219 114,247 119,287 128,283 152,264 151,260 138,245 126,215 124,194 129,182 139,178 152,163 151", beat:"A falling leaf leads the eye onto the span of the model bridge."
    },
    archimedes: {
      district:"acropolis", title:"Science", aim:[782, 168], land:[219, 216], zoom:3.7,
      gate:[70,48,137,151,"ajar"], focus:[539, 262],
      outer:["sea",318,126,157], inner:["sea",276,119,160], gesture:"climb",
      mask:"133 138,262 78,285 75,302 98,169 163,149 161", beat:"A glint climbs the brass screw against the fall of the water."
    },
    aesthetica: {
      district:"acropolis", title:"Design", aim:[652, 338], land:[598, 353], zoom:2.9,
      gate:[229,161,380,211,"oval"], focus:[597, 395],
      outer:["glass",303,179,164], inner:["glass",243,164,135], gesture:"fan",
      mask:"117 188,247 166,264 154,270 141,275 136,283 142,272 145,291 157,291 168,282 176,269 186,302 207,146 195", beat:"The floor rose opens onto a fan of blue and gold peacock tiles."
    },
    polis: {
      district:"civic-forum", title:"Polis", aim:[424, 166], land:[516, 185], zoom:3.75,
      gate:[201,34,297,149,"pair"], focus:[629, 375],
      outer:["fire",260,88,92], inner:["brass",255,153,167], gesture:"orbit",
      mask:"151 158,176 145,240 132,291 135,350 145,376 157,372 170,293 181,210 178,158 169", beat:"Torchlight along the bronze door rolls over the ridges of the relief map."
    },
    records: {
      district:"civic-forum", title:"Records", aim:[172, 215], land:[468, 240], zoom:2.9,
      gate:[175,41,285,183,"arch"], focus:[539, 317],
      outer:["fire",232,66,81], inner:["paper",219,132,110], gesture:"lift",
      mask:"188 122,212 116,236 116,247 128,226 135,201 136", beat:"A draft down the arcade lifts the top sheet in the open drawer."
    },
    privacy: {
      district:"civic-forum", title:"Privacy", aim:[728, 235], land:[465, 226], zoom:3.75,
      gate:[201,54,253,168,"round"], focus:[552, 290],
      outer:["petal",221,99,143], inner:["glass",224,117,105], gesture:"orbit",
      mask:"213 124,214 108,221 100,230 101,234 115,233 127,224 134", beat:"The blue garden gate swings inward and light circles the inner knocker."
    },
    aegis: {
      district:"civic-forum", title:"Aegis", aim:[117, 315], land:[437, 199], zoom:3.5,
      gate:[182,66,251,173,"pair"], focus:[575, 261],
      outer:["brass",217,100,97], inner:["sun",235,107,153], gesture:"fan",
      mask:"191 98,202 74,223 62,250 65,270 81,282 107,273 132,250 149,221 149,198 130", beat:"A small solar emblem becomes a bronze sun with a traveling rim of light."
    },
    kairos: {
      district:"agora", title:"Kairos", aim:[155, 143], land:[450, 292], zoom:2.8,
      gate:[199,101,252,188,"pair"], focus:[614, 396],
      outer:["brass",225,40,99], inner:["brass",261,121,120], gesture:"swing",
      mask:"233 3,237 3,237 94,246 99,250 111,245 124,233 129,221 121,218 108,223 98,233 94", beat:"The sundial gives way to a single arc of the clock pendulum."
    },
    hermes: {
      district:"agora", title:"Hermes", aim:[307, 244], land:[460, 272], zoom:3.4,
      gate:[205,62,269,157,"arch"], focus:[520, 439],
      outer:["paper",226,126,113], inner:["paper",215,179,107], gesture:"lift",
      mask:"175 187,179 167,245 168,253 188", beat:"Air from the courier gate catches the corner of a sealed envelope."
    },
    presence: {
      district:"agora", title:"Sylade", aim:[471, 142], land:[377, 168], zoom:3.5,
      gate:[157,14,212,142,"ajar"], focus:[548, 295],
      outer:["sun",185,95,99], inner:["brass",224,125,122], gesture:"climb",
      mask:"196 135,254 133,241 143,240 202,204 203,204 146", beat:"A cut of afternoon sun climbs the carved laurel on the rostrum."
    },
    selling: {
      district:"agora", title:"Marketplace", aim:[694, 311], land:[478, 254], zoom:2.4,
      gate:[174,75,299,152,"oval"], focus:[549, 265],
      outer:["brass",239,119,112], inner:["brass",224,106,124], gesture:"balance",
      mask:"155 140,175 95,217 89,224 76,234 89,272 94,294 142,281 151,266 152,249 144,266 99,181 99,204 143,187 152,168 153", beat:"The market scales settle under the awning with one last tilt."
    },
    hearth: {
      district:"hearth-district", title:"Hearth", aim:[395, 233], land:[460, 287], zoom:3.1,
      gate:[213,105,263,191,"half"], focus:[614, 281],
      outer:["fire",226,152,83], inner:["fire",235,130,104], gesture:"windows",
      mask:"219 152,219 104,232 98,233 85,269 84,273 99,287 106,288 154", beat:"A fire behind the half-open door catches the windows of the model house."
    },
    garage: {
      district:"hearth-district", title:"Garage", aim:[125, 300], land:[465, 227], zoom:3.7,
      gate:[111,14,316,171,"arch"], focus:[512, 272],
      outer:["fire",198,52,89], inner:["brass",210,116,150], gesture:"orbit",
      mask:"142 103,154 65,177 44,208 38,231 44,245 65,252 108,243 156,223 178,193 186,162 169,144 141", beat:"Lantern light chases the spokes around the wheelwright’s bench."
    },
    bastion: {
      district:"hearth-district", title:"Bastion", aim:[169, 109], land:[493, 214], zoom:3.75,
      gate:[235,68,266,146,"round"], focus:[540, 410],
      outer:["fire",217,98,76], inner:["rain",214,72,175], gesture:"beam",
      mask:"144 147,153 138,282 136,301 151,305 166,147 168", beat:"Storm light moves across the lookout and catches the rim of the open chest."
    },
    demeter: {
      district:"hearth-district", title:"Garden", aim:[657, 149], land:[565, 267], zoom:2.9,
      gate:[245,30,343,205,"half"], focus:[526, 321],
      outer:["leaf",282,105,147], inner:["leaf",213,128,126], gesture:"fan",
      mask:"138 141,156 117,194 122,228 111,249 83,271 107,286 92,297 138,252 144", beat:"The garden gate parts and sunlight combs the rows of lavender."
    },
    ambrosia: {
      district:"hearth-district", title:"Kitchen", aim:[587, 344], land:[377, 302], zoom:3.2,
      gate:[137,22,270,169,"arch"], focus:[475, 345],
      outer:["fire",224,77,104], inner:["paper",192,139,115], gesture:"lift",
      mask:"197 125,208 122,236 124,247 163,198 160", beat:"A warm kitchen draft lifts the right leaf of the cookbook."
    },
    artemis: {
      district:"hearth-district", title:"Animals", aim:[783, 263], land:[488, 310], zoom:2.8,
      gate:[188,112,282,191,"left"], focus:[566, 357],
      outer:["leaf",237,123,114], inner:["sun",227,127,163], gesture:"beam",
      mask:"175 165,213 157,326 162,339 219,165 220,104 198", beat:"The stable gate opens and a path of light crosses the courtyard floor."
    },
    kin: {
      district:"old-town", title:"Kin", aim:[273, 183], land:[163, 246], zoom:2.9,
      gate:[51,24,112,200,"arch"], focus:[554, 314],
      outer:["petal",82,108,103], inner:["petal",227,132,180], gesture:"lift",
      mask:"232 172,262 166,332 168,356 211,243 214", beat:"Jacaranda petals fall from the arch as the album opens under the tree."
    },
    chronicle: {
      district:"old-town", title:"Life story", aim:[539, 166], land:[458, 260], zoom:3.75,
      gate:[200,94,257,174,"pair"], focus:[551, 334],
      outer:["sun",229,120,103], inner:["glass",228,110,140], gesture:"windows",
      mask:"173 107,174 42,191 9,206 41,215 102,219 29,240 1,261 31,264 104,277 27,290 6,302 28,303 105", beat:"Three stained-glass skies kindle in succession above the book."
    },
    apollo: {
      district:"old-town", title:"Apollo", aim:[770, 279], land:[541, 211], zoom:2.9,
      gate:[250,73,285,141,"open"], focus:[494, 352],
      outer:["sea",270,158,169], inner:["sea",223,162,157], gesture:"ripple",
      mask:"150 181,227 138,325 127,450 137,450 225,156 225", beat:"Reflected light drifts from the temple pool onto the thermal steps."
    },
    argus: {
      district:"old-town", title:"Argus", aim:[202, 344], land:[392, 249], zoom:3,
      gate:[164,44,227,176,"arch"], focus:[541, 398],
      outer:["sun",195,119,117], inner:["glass",246,165,104], gesture:"orbit",
      mask:"251 167,251 160,264 157,276 161,274 169,267 172,258 171", beat:"A narrow glint turns on the magnifying lens over the album."
    },
    orpheus: {
      district:"theatre", title:"Music", aim:[124, 111], land:[381, 199], zoom:3.7,
      gate:[154,19,204,158,"open"], focus:[546, 281],
      outer:["brass",179,97,117], inner:["brass",224,110,159], gesture:"strings",
      mask:"196 34,214 37,238 63,267 71,200 157", beat:"A velvet fold draws back and sunlight brushes the harp strings in sequence."
    },
    calliope: {
      district:"theatre", title:"Reading", aim:[601, 196], land:[484, 229], zoom:3.2,
      gate:[188,23,268,152,"arch"], focus:[554, 284],
      outer:["paper",240,111,117], inner:["paper",227,116,122], gesture:"lift",
      mask:"221 98,239 90,277 94,269 136,216 132", beat:"The river breeze lifts the illustrated page on the lectern."
    },
    games: {
      district:"theatre", title:"Games", aim:[717, 376], land:[503, 348], zoom:2.9,
      gate:[131,119,363,192,"oval"], focus:[549, 313],
      outer:["petal",251,163,164], inner:["sun",229,133,145], gesture:"beam",
      mask:"137 146,164 111,293 111,326 148", beat:"A reflection slides along the ranks from the ivory pieces to the ebony knight."
    },
    mythos: {
      district:"theatre", title:"Mythos", aim:[296, 66], land:[306, 227], zoom:3.75,
      gate:[127,28,212,181,"drape"], focus:[553, 286],
      outer:["stars",165,83,124], inner:["stars",226,117,179], gesture:"ripple",
      mask:"109 131,148 112,195 82,237 97,282 91,345 128,317 148,196 144", beat:"Stars follow the curtain into the mountain sky and a tide crosses the island model."
    },
    piano: {
      district:"theatre", title:"Piano", aim:[129, 369], land:[410, 300], zoom:3.1,
      gate:[154,123,251,168,"open"], focus:[533, 347],
      outer:["brass",208,142,122], inner:["brass",218,142,109], gesture:"strings",
      mask:"128 140,300 140,309 149,120 149", beat:"The reflection on the painted lid falls down the keyboard in a silent run."
    },
    foundry: {
      district:"foundry-quarter", title:"Foundry", aim:[477, 214], land:[450, 346], zoom:2.45,
      gate:[165,144,286,214,"open"], focus:[548, 332],
      outer:["sun",224,161,143], inner:["paper",231,135,148], gesture:"beam",
      mask:"164 114,199 122,254 122,278 111,268 143,178 146", beat:"The slipway leads to a miniature hull, each rib catching the harbor light."
    },
    forge: {
      district:"foundry-quarter", title:"Forge", aim:[304, 259], land:[509, 231], zoom:3.4,
      gate:[205,68,303,171,"open"], focus:[544, 311],
      outer:["fire",150,105,136], inner:["fire",221,128,118], gesture:"climb",
      mask:"188 127,202 110,223 111,229 120,251 120,256 116,259 122,243 134,192 133", beat:"Sparks rising from the furnace trace the curled iron vine."
    },
    daedalus: {
      district:"foundry-quarter", title:"Technology", aim:[638, 220], land:[694, 262], zoom:3.1,
      gate:[328,76,407,144,"oval"], focus:[539, 312],
      outer:["brass",367,104,106], inner:["brass",220,124,157], gesture:"wings",
      mask:"104 110,143 105,176 110,217 125,244 119,266 112,293 114,310 121,260 139,232 139,213 132,173 140", beat:"The armillary gleams and both silk wings of the mechanical bird lift."
    },
    atlas: {
      district:"foundry-quarter", title:"Atlas", aim:[66, 279], land:[351, 254], zoom:3.6,
      gate:[124,55,225,133,"open"], focus:[544, 280],
      outer:["fire",186,66,79], inner:["brass",224,115,108], gesture:"strings",
      mask:"191 88,257 88,257 145,191 145", beat:"Sunlight moves over the blue and gold beads in the counting frame."
    },
    iris: {
      district:"foundry-quarter", title:"Atelier", aim:[784, 67], land:[455, 243], zoom:3.1,
      gate:[186,35,266,149,"open"], focus:[541, 235],
      outer:["glass",226,118,134], inner:["glass",222,96,162], gesture:"beam",
      mask:"151 41,299 41,299 138,151 138", beat:"A slant of window light reveals the harbor reflected in the painted canvas."
    },
    icarus: {
      district:"harbor", title:"Icarus", aim:[551, 105], land:[379, 287], zoom:3.3,
      gate:[173,112,204,180,"arch"], focus:[528, 197],
      outer:["fire",181,132,72], inner:["glass",216,80,141], gesture:"climb",
      mask:"174 72,179 67,243 82,248 92,243 98,174 81", beat:"Light off the water runs along the barrel of the tower telescope."
    },
    odyssey: {
      district:"harbor", title:"Odyssey", aim:[707, 178], land:[458, 191], zoom:2.7,
      gate:[204,56,253,116,"open"], focus:[554, 354],
      outer:["sea",231,109,139], inner:["sea",227,145,143], gesture:"orbit",
      mask:"136 153,162 111,277 112,320 152", beat:"The gangway leads to the chart table and a reflection turns around the compass rose."
    },
    quartermaster: {
      district:"harbor", title:"Quartermaster", aim:[155, 313], land:[323, 257], zoom:3.5,
      gate:[100,39,242,178,"arch"], focus:[550, 260],
      outer:["fire",171,76,90], inner:["paper",228,104,126], gesture:"balance",
      mask:"182 125,193 69,213 70,225 61,236 70,254 70,269 125,253 135,238 126,249 75,197 75,209 126,198 134", beat:"Dust crosses the receiving hall and the two pans settle into balance."
    },
  };
  globalThis.AstraRoutes = Object.freeze({
    room: id => Object.hasOwn(rooms,id) ? rooms[id] : undefined,
    district: id => Object.hasOwn(districts,id) ? districts[id] : undefined
  });
})();

/* Colours, the 1:24,000 scale and depression ticks: USGS, "Topographic Map Symbols". The map is drawn from a made-up hill (pictures.js). */
ACADEMIA_LESSON("topo", {
  intro: [
    { h: "Every line is one height", p: "Walk along a contour line and you never go up or down. Cross one and you have climbed, or dropped, by a fixed amount called the interval. Lines close together mean steep; far apart means gentle.", pic: "topo" },
    { h: "Look for shapes", p: "Rings inside rings are a hilltop. Where lines bend into a V that points uphill, there is a valley, often with a stream. Where two hilltops face each other, the low place between them is a saddle: the easiest way across.", pic: "topo" },
  ],
  cards: [
    ["choose", "line", "What does one contour line join?", "Places at the same height", ["Places with the same view", "The shortest walking route", "Places with the same weather"], "Follow it and you stay level all the way."],
    ["tap", "top", "Tap the highest point on this map.", "topo", ["top"], "It has the most rings around it, and the numbers go up towards it.", "The higher of the two hilltops"],
    ["tap", "saddle", "Tap the saddle, the easiest way between the two hills.", "topo", ["saddle"], "It is low compared with the hilltops, but high compared with the valleys on either side.", "The gap between the hilltops"],
    ["tap", "steep", "Tap the steepest ground.", "topo", ["steep"], "The lines are packed together there, so the ground rises fast.", "Where the lines crowd together"],
    ["tap", "stream", "Tap where you would expect to find a stream.", "topo", ["stream"], "The lines bend into Vs that point uphill. Water runs down the middle of them.", "The V-shaped valley"],
    ["choose", "close", "The lines on your route are very close together. Expect…", "a steep climb", ["a lake", "an easy stroll", "thick trees"], "Many lines in a short distance is a lot of height in a short distance."],
    ["choose", "climb", "Lines are 40 feet apart in height. You cross 5 going up. How far have you climbed?", "200 feet", ["45 feet", "40 feet", "2,000 feet"], "5 lines of 40 feet each."],
    ["type", "climb2", "The interval is 20 feet and the trail crosses 6 lines uphill. How many feet up is that?", ["120", "120 feet", "120 ft"], "6 times 20."],
    ["choose", "vee", "The lines make a V that points uphill. What is it?", "A valley", ["A ridge", "A cliff", "A road"], "On a ridge the V points downhill."],
    ["choose", "ticks", "A closed ring has little ticks on its inside. What does that mean?", "A hollow: the ground goes down inside it", ["A hilltop", "A fence", "A forest"], "Without the ticks you would take it for a small hill."],
    ["match", "colours", "What does each colour show on a US Geological Survey map?", [["Brown", "Contour lines"], ["Blue", "Water"], ["Green", "Woods"], ["Black", "Buildings and other things people made"]], "Major roads are often red as well."],
    ["choose", "scale", "On a 1:24,000 map, one inch is how far on the ground?", "2,000 feet", ["24,000 feet", "One mile", "240 feet"], "24,000 inches is 2,000 feet, a bit over a third of a mile."],
    ["choose", "cross", "Why don't contour lines cross?", "One place can't have two heights", ["The printer avoids it", "It would be hard to read", "They do, at rivers"], "They can run together at a cliff, but each is still its own height."],
    ["choose", "decl", "Magnetic north and true north differ by an angle called…", "declination", ["elevation", "inversion", "latitude"], "It depends on where you are and drifts over the years, so a map gives it with a date."],
    ["order", "find", "Put these in order to find where you are.", ["Turn the map so its north faces north", "Pick two landmarks you can see", "Find them on the map", "See where the lines back from them cross"], "Two lines are enough. A third one checks you."],
  ] });

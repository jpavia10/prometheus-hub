/* NASA Science, planet facts (moons counted as of 2025; the card says only "well over a hundred"). */
ACADEMIA_LESSON("planets", {
  intro: [{ h: "Eight worlds going round one star", p: "Four small rocky ones close to the sun, then four giants far out. My Very Excellent Mother Just Served Us Noodles: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.", pic: "planets" }],
  cards: [
    ["tap", "saturn", "Tap Saturn.", "planets", ["saturn"], "Its rings are chunks of ice, some as small as sand and some as big as a house.", "Saturn, with the rings"],
    ["tap", "jupiter", "Tap the biggest planet.", "planets", ["jupiter"], "Jupiter. More than a thousand earths would fit inside it.", "Jupiter"],
    ["tap", "mars", "Tap the red planet.", "planets", ["mars"], "Mars is red because its dust is rusty.", "Mars"],
    ["tap", "earth", "Tap our planet.", "planets", ["earth"], "Earth, third from the sun, and the only one we know has anyone living on it.", "Earth"],
    ["tap", "mercury", "Tap the planet closest to the sun.", "planets", ["mercury"], "Mercury. It is also the smallest, and its year is only 88 days long.", "Mercury"],
    ["tap", "neptune", "Tap the planet farthest from the sun.", "planets", ["neptune"], "Neptune takes 165 of our years to go round once.", "Neptune"],
    ["order", "inner", "Put the four rocky planets in order from the sun.", ["Mercury", "Venus", "Earth", "Mars"], "My Very Excellent Mother."],
    ["order", "outer", "Put the four giants in order, going out.", ["Jupiter", "Saturn", "Uranus", "Neptune"], "Just Served Us Noodles."],
    ["choose", "hot", "Which planet is the hottest?", "Venus", ["Mercury", "Mars", "Jupiter"], "Its thick air traps the heat, like a car in the sun. It is hot enough to melt lead."],
    ["choose", "sun", "What is the sun?", "A star", ["A planet", "A moon", "A comet"], "It looks big only because it is so much closer than the other stars."],
    ["choose", "day", "What makes day and night?", "The earth spinning", ["The sun going round us", "The moon getting in the way", "Clouds"], "We turn once a day. When our side faces the sun, it is day."],
    ["choose", "year", "How long does the earth take to go round the sun?", "One year", ["One day", "One month", "Ten years"], "That is what a year is."],
    ["choose", "side", "Which planet rolls round on its side?", "Uranus", ["Saturn", "Earth", "Venus"], "Something may have knocked it over long ago."],
    ["choose", "spot", "What is Jupiter's Great Red Spot?", "A giant storm", ["A volcano", "A sea", "A crater"], "It is wider than the earth and has been blowing for well over a hundred years."],
    ["choose", "moons", "How many moons does the earth have?", "One", ["None", "Two", "More than a hundred"], "Saturn has well over a hundred, if you count the little ones."],
  ] });

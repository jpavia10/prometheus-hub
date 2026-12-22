/* Star places are J2000 (pictures.js); seasons are for evenings in the northern half of the world. NASA Skywatching; IAU star names. */
ACADEMIA_LESSON("sky", {
  intro: [
    { h: "Start with the Big Dipper", p: "Seven bright stars in the north make a ladle. The two at the front of its bowl point straight at a middling star standing alone: Polaris, the North Star. Face it and you are facing north.", pic: "north" },
    { h: "The rest changes with the season", p: "Orion stands in the south on winter evenings, Leo in spring, the Summer Triangle overhead in summer, and the Great Square of Pegasus in autumn. Each night the same stars rise about four minutes earlier.", pic: "orion" },
  ],
  cards: [
    ["tap", "polaris", "Tap the North Star.", "north", ["polaris"], "The two stars at the front of the Dipper's bowl point to it. It isn't very bright, but it hardly moves all night.", "Polaris"],
    ["tap", "pointers", "Tap either of the two stars that point to the North Star.", "north", ["dubhe", "merak"], "They are Dubhe and Merak, at the front of the Big Dipper's bowl.", "Dubhe and Merak"],
    ["tap", "cass", "Tap Cassiopeia, the crooked W across from the Dipper.", "north", ["cass"], "When the Dipper is low, Cassiopeia is high, so one of them can always show you north.", "Cassiopeia"],
    ["choose", "height", "The North Star stands 35 degrees above the horizon. Where are you?", "About 35 degrees north", ["35 miles from the pole", "On the equator", "About 55 degrees north"], "The height of the North Star is the same as your latitude."],
    ["choose", "still", "Why does the North Star seem to stay put?", "The earth's axis points almost straight at it", ["It is the closest star", "It is the brightest star", "It moves with the moon"], "Everything else seems to wheel round the spot the axis points to."],
    ["tap", "belt", "Tap Orion's Belt.", "orion", ["belt"], "Three stars in a short straight row: nothing else in the sky looks like it.", "The Belt"],
    ["tap", "betel", "Tap Betelgeuse, Orion's red shoulder.", "orion", ["betelgeuse"], "It is a red supergiant, so huge that in the sun's place it would swallow Mars.", "Betelgeuse"],
    ["tap", "sirius", "Follow the Belt down and to the left. Tap the star you reach.", "orion", ["sirius"], "Sirius, the brightest star in the night sky.", "Sirius"],
    ["tap", "nebula", "Tap the place where new stars are being born.", "orion", ["nebula"], "The Orion Nebula is the fuzzy middle of the sword, under the Belt. You can see it without a telescope.", "The Orion Nebula"],
    ["choose", "winter", "When does Orion stand high in the evening?", "Winter", ["Spring", "Summer", "All year"], "By late spring it sets with the sun and is lost until late summer mornings."],
    ["choose", "triangle", "Which three stars make the Summer Triangle?", "Vega, Deneb and Altair", ["Sirius, Rigel and Castor", "Polaris, Dubhe and Merak", "Mars, Venus and Jupiter"], "Vega is the brightest of the three and nearly overhead on summer evenings.", "triangle"],
    ["match", "seasons", "Which season does each belong to, in the evening?", [["Orion", "Winter"], ["Leo", "Spring"], ["Scorpius", "Summer"], ["Pegasus", "Autumn"]], "The night side of the earth faces a different part of the sky as we go round the sun."],
    ["choose", "planet", "A bright point shines steadily and doesn't twinkle. It is probably…", "a planet", ["a dying star", "a comet", "a satellite"], "A planet is near enough to be a tiny disc, so the air blurs it less than it does a star."],
    ["choose", "shooting", "What is a shooting star?", "A bit of rock or dust burning up in the air", ["A star falling", "A planet passing", "A piece of the moon"], "Most are no bigger than a grain of sand."],
    ["order", "far", "Put these in order, nearest first.", ["The moon", "The sun", "Jupiter", "The next nearest star", "The Andromeda Galaxy"], "Light from the moon takes about a second, from the sun 8 minutes, from the next star over 4 years, and from Andromeda about 2.5 million years."],
    ["choose", "milky", "What is the pale band called the Milky Way?", "Our own galaxy, seen from inside", ["Dust in our air", "The tail of a comet", "Light from cities"], "It is so many faint stars that they run together."],
  ] });

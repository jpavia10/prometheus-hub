/* Everyday Latin American Spanish; where Mexico differs from other places the card says so. Real Academia Española dictionary. */
ACADEMIA_LESSON("spanish", {
  intro: [
    { h: "Say it how it's written", p: "Each vowel has one sound: a as in father, e as in bet, i as in ski, o as in or, u as in rule. H is silent, j is a breathy h, ll sounds like y, and ñ is the ny in canyon." },
    { h: "Two words that do half the work", p: "Quiero means I want, and quisiera is the politer I would like. Dónde está means where is. Put any thing after them, add por favor, and you will be understood." },
  ],
  hear: { bano: "¿Dónde está el baño?", cuenta: "La cuenta, por favor.", right: "a la derecha", left: "a la izquierda", cost: "¿Cuánto cuesta?", alto: "Alto", salida: "Salida", signs: "Abierto. Cerrado. Empuje. Jale.", slow: "Más despacio, por favor.", understand: "No entiendo.", want: "Quisiera un café con leche, por favor.", gas: "La gasolinera. Lleno, por favor.", tire: "Una llanta ponchada", numbers: "Cuatro. Siete. Quince. Cincuenta. Cien.", water: "Agua", help: "¡Ayuda!", allergy: "Soy alérgico a las nueces.", near: "¿Está lejos? Está cerca." },
  cards: [
    ["choose", "bano", "¿Dónde está el baño?", "Where is the bathroom?", ["Where is the bank?", "How much is it?", "Is it far?"], "Dónde está means where is."],
    ["choose", "cuenta", "La cuenta, por favor.", "The check, please.", ["The menu, please.", "The room, please.", "A table, please."], "You ask for it; in most places it won't be brought until you do."],
    ["choose", "right", "a la derecha", "to the right", ["to the left", "straight ahead", "at the corner"], "Derecha is right. Derecho, with an o, is straight ahead in much of Latin America."],
    ["type", "left", "How do you say “to the left”?", ["a la izquierda", "izquierda"], "A la izquierda, said ees-KYER-da."],
    ["choose", "cost", "How do you ask what something costs?", "¿Cuánto cuesta?", ["¿Cuándo sale?", "¿Quién es?", "¿Qué hora es?"], "Cuánto is how much, cuándo is when. One letter apart."],
    ["choose", "alto", "You are driving in Mexico and see ALTO on a red sign.", "Stop", ["High bridge", "Slow down", "Hospital"], "Many other countries write PARE or STOP on theirs."],
    ["choose", "salida", "SALIDA over a door means…", "Exit", ["Entrance", "Closed", "Sale"], "Entrada is the way in."],
    ["match", "signs", "Match the sign.", [["Abierto", "Open"], ["Cerrado", "Closed"], ["Empuje", "Push"], ["Jale", "Pull"]], "Jale is said HA-leh, and means pull. In Spain you will see tire instead."],
    ["choose", "slow", "Más despacio, por favor.", "More slowly, please.", ["More spices, please.", "More space, please.", "One more, please."], "Handy when someone answers your careful question at full speed."],
    ["choose", "understand", "No entiendo.", "I don't understand.", ["I don't know.", "I don't have one.", "I don't want to."], "I don't know is no sé."],
    ["order", "want", "Build: I would like a coffee with milk, please.", ["Quisiera", "un café", "con leche", "por favor"], "Quisiera un café con leche, por favor."],
    ["choose", "gas", "Where do you go to fill the car up in Mexico?", "La gasolinera", ["La lavandería", "La farmacia", "La panadería"], "Lleno, por favor means fill it up, please."],
    ["choose", "tire", "In Mexico, “una llanta ponchada” is…", "a flat tire", ["a full tank", "a lost key", "a parking ticket"], "A tire repair shop there is a vulcanizadora, or llantera."],
    ["match", "numbers", "Match the numbers.", [["cuatro", "4"], ["siete", "7"], ["quince", "15"], ["cincuenta", "50"], ["cien", "100"]], "Quince is 15 and cincuenta is 50. They are the pair people mix up."],
    ["type", "water", "How do you say “water”?", ["agua", "el agua"], "It is el agua, but agua is feminine: agua fría, cold water."],
    ["choose", "help", "You need help, now.", "¡Ayuda!", ["¡Salud!", "¡Oye!", "¡Vámonos!"], "Salud is cheers, and what you say when someone sneezes."],
    ["choose", "allergy", "Soy alérgico a las nueces.", "I'm allergic to nuts.", ["I'm fond of nuts.", "I'd like some nuts.", "Are there any nuts?"], "A woman says alérgica. Cacahuates are peanuts in Mexico."],
    ["choose", "near", "¿Está lejos?", "Is it far?", ["Is it open?", "Is it ready?", "Is it safe?"], "Cerca is near. Está cerca means it's close by."],
  ] });

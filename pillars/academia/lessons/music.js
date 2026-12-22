ACADEMIA_LESSON("music", {
  intro: [
    { h: "Five lines, four spaces", p: "The higher a note sits, the higher it sounds. With the curly treble clef, the spaces spell FACE from the bottom up. The lines are E G B D F: Every Good Boy Does Fine.", pic: "staff" },
    { h: "Its shape says how long", p: "A whole note is an open oval with no stem and lasts four beats. Add a stem: a half note, two beats. Fill it in: a quarter note, one beat. Add a flag: an eighth note, half a beat.", pic: "notes" },
  ],
  cards: [
    ["tap", "tapf", "Tap the note in the lowest space.", "staff", ["F4"], "It is F. The spaces go F, A, C, E.", "F, in the bottom space"],
    ["tap", "tapg", "The treble clef curls round one line. Tap the note on it.", "staff", ["G4"], "It is G, the second line up. The clef is also called the G clef.", "G, on the second line"],
    ["tap", "tapc", "Tap middle C.", "staff", ["C4"], "It sits on its own short line just under the staff.", "Middle C, under the staff"],
    ["choose", "n1", "Which note is this?", "A", ["F", "C", "G"], "The second space up: F, A.", "note:A4"],
    ["choose", "n2", "Which note is this?", "B", ["D", "G", "E"], "The middle line: Every Good Boy.", "note:B4"],
    ["choose", "n3", "Which note is this?", "E", ["F", "C", "G"], "The bottom line: Every.", "note:E4"],
    ["choose", "n4", "Which note is this?", "C", ["A", "E", "D"], "The third space up: F, A, C.", "note:C5"],
    ["choose", "n5", "Which note is this?", "D", ["B", "F", "C"], "The fourth line up: Every Good Boy Does.", "note:D5"],
    ["choose", "n6", "Which note is this?", "F", ["E", "D", "G"], "The top line: Fine.", "note:F5"],
    ["type", "n7", "Which note is this? Type its letter.", ["E"], "The top space: F, A, C, E.", "note:E5"],
    ["choose", "half", "How many beats does a half note last in 4/4 time?", "Two", ["One", "Four", "Half"], "Half of a whole note, which lasts four."],
    ["order", "long", "Put these in order, longest first.", ["Whole note", "Half note", "Quarter note", "Eighth note"], "Each lasts half as long as the one before.", ],
    ["choose", "sig", "The two numbers at the start say 3/4. What is that like?", "A waltz: three beats in each bar", ["A march: two beats", "Four beats in each bar", "Play it three times"], "The top number counts the beats in a bar; the bottom one says which note gets a beat."],
    ["choose", "sharp", "What does a sharp (♯) do?", "Raises the note a half step", ["Lowers it a half step", "Makes it louder", "Makes it shorter"], "On a piano that is the very next key to the right, usually a black one."],
    ["choose", "flat", "What does a flat (♭) do?", "Lowers the note a half step", ["Raises it a half step", "Makes it softer", "Ends the tune"], "The next key to the left."],
    ["match", "words", "Match the word to what you do.", [["forte", "Play loudly"], ["piano", "Play softly"], ["allegro", "Play fast"], ["adagio", "Play slowly"]], "They are Italian. The piano's full name, pianoforte, means soft and loud."],
    ["choose", "rest", "What does a rest tell you?", "Stay silent for that long", ["Repeat the bar", "Slow down", "Hold the last note"], "There is one for each length of note."],
  ] });

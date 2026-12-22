(function () {
  const N = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], S = (h, m) => `${h}:${String(m).padStart(2, "0")}`;
  const L = [[3, 0], [7, 30], [10, 15], [4, 45], [1, 0], [8, 15], [5, 30], [11, 45], [2, 10], [6, 20], [9, 40], [12, 55]];
  const say = (h, m) => (m === 0 ? `The long hand is straight up, so it is ${N[h]} o'clock.` : m === 30 ? `Half past ${N[h]}: the long hand has gone halfway round, and the short hand is halfway to ${N[h % 12 + 1]}.` : m === 15 ? `Quarter past ${N[h]}: the long hand is on the 3.` : m === 45 ? `Quarter to ${N[h % 12 + 1]}: the long hand is on the 9, and the short hand is nearly at ${N[h % 12 + 1]}.` : `The long hand is on the ${m / 5}, and each number is five minutes: ${m}. The short hand has passed ${N[h]}.`);
  ACADEMIA_LESSON("clock", {
    intro: [{ h: "Short hand, long hand", p: "The short hand says the hour. The long hand says the minutes, and each number it passes is five of them. Long hand on 3: quarter past. On 6: half past. On 9: quarter to.", pic: "clock:10:10" }],
    cards: [...L.map(([h, m], i) => (i % 4 === 3 ? ["type", `c${h}-${m}`, "What time is it? Type it like 3:20.", [S(h, m)], say(h, m), `clock:${h}:${m}`] : ["choose", `c${h}-${m}`, "What time is it?", S(h, m), [S(h % 12 + 1, m), m % 5 === 0 && m ? S(m / 5 || 12, (h * 5) % 60) : S(12, (h * 5) % 60), S(h, (m + 30) % 60)].filter((x, k, a) => x !== S(h, m) && a.indexOf(x) === k), say(h, m), `clock:${h}:${m}`])),
      ["choose", "hour", "How many minutes are in an hour?", "60", ["12", "100", "24"], "The long hand goes all the way round once: twelve fives."],
      ["order", "day", "Put these in order, starting in the morning.", ["7:00 am", "11:30 am", "2:15 pm", "8:45 pm"], "Am is before noon and pm is after it."]] });
})();
